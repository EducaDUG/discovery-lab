/* Lantern Street Run - driving physics, the four jobs and the HUD. The 3D scene only draws. */
import { initScene } from "./scene.js?v=11";
import { sfx, muteButton } from "../../../../../../engine/game/audio.js?v=22";
import { createMotor } from "../../../../../../engine/game/motor.js?v=22";
import { mysteryCard } from "../../../../../../engine/game/mystery.js?v=22";
import { getLang } from "../../../../../../engine/i18n.js?v=1";

const L = (en, es) => getLang() === "es" ? es : en;
const GEARS = [0, 2, 5, 10, 15];               // m/s
const DIRS = () => [L("North", "Norte"), L("East", "Este"), L("South", "Sur"), L("West", "Oeste")];
const YAW = [0, -Math.PI / 2, Math.PI, Math.PI / 2];
const DX = [0, 1, 0, -1], DZ = [-1, 0, 1, 0];
const ARROW = ["↑", "→", "↓", "←"];
const fmt = n => (Math.round(n * 10) / 10).toLocaleString(getLang() === "es" ? "es-ES" : "en-GB");

export function mkSim(host, api) {
  const st = api.state, save = api.save;
  st.done ||= {}; st.explored ||= {}; st.parks ||= 0; st.runs ||= {}; st.orders ||= 0; st.xp ||= 0; st.graph ||= null; st.q ||= {}; st.fuelRuns ||= {}; st.hellos ||= 0; st.coins ||= 0;

  host.innerHTML = `<div class="ls">
  <div class="ls-view">
    <div class="ls-head">
    <div class="ls-top"><div class="ls-rank"><b></b><div class="ls-xp"><i></i></div></div><div class="ls-chips"></div></div>
    <div class="ls-tools">
      <button type="button" data-cam="chase" aria-pressed="true">🎥 <span>${L("Follow", "Seguir")}</span></button>
      <button type="button" data-cam="driver">👁 <span>${L("Driver", "Conductor")}</span></button>
      <button type="button" data-cam="drone">🛸 <span>${L("Drone", "Dron")}</span></button>
      <button type="button" data-full>⛶ <span>${L("Full screen", "Pantalla completa")}</span></button>
      <span class="ls-mute"></span>
    </div>
    <canvas class="ls-map" width="150" height="220" aria-label="${L("Map of the streets", "Mapa de las calles")}"></canvas>
    <div class="ls-say" role="status" aria-live="polite"></div>
    </div>
    <div class="ls-bottom">
    <div class="ls-dash">
      <div><small>${L("Speed", "Rapidez")}</small><b data-d="speed"></b></div>
      <div><small>${L("Velocity", "Velocidad")}</small><b data-d="vel"></b></div>
      <div><small>${L("Position from start", "Posición desde la salida")}</small><b data-d="pos"></b></div>
      <div><small>${L("Distance driven", "Distancia recorrida")}</small><b data-d="odo"></b></div>
      <div class="ls-fuel"><small>⛽ ${L("Fuel used", "Combustible")}</small><b data-d="fuel"></b><em data-d="eco"></em></div>
    </div>
    <div class="ls-ctrl">
      <button type="button" data-k="l" aria-label="${L("Turn or move left", "Girar o moverse a la izquierda")}">◀</button>
      <button type="button" data-k="down">− ${L("Slower", "Más lento")}</button>
      <button type="button" data-k="stop" class="stop">■ ${L("Stop", "Parar")}</button>
      <button type="button" data-k="up" class="go">+ ${L("Faster", "Más rápido")}</button>
      <button type="button" data-k="r" aria-label="${L("Turn or move right", "Girar o moverse a la derecha")}">▶</button>
      <button type="button" data-k="u">⟲ ${L("Turn around", "Dar la vuelta")}</button>
      <button type="button" data-k="horn">📯 ${L("Horn", "Bocina")}</button>
      <button type="button" data-k="home">⌂ ${L("Back to start", "Volver a la salida")}</button>
    </div>
    </div>
  </div>
  <div class="ls-panel"></div>
  <p class="ls-keys">${L("Keys (click the street first): ↑ faster, ↓ slower, Space stop, hold ← → to steer (near the junction they turn), U turn around, H horn. Drag to look around.", "Teclas (haz clic en la calle primero): ↑ más rápido, ↓ más lento, Espacio parar, mantén ← → para dirigir (cerca del cruce, giran), U dar la vuelta, H bocina. Arrastra para mirar.")}</p>
  </div>`;
  const q = s => host.querySelector(s), view = q(".ls-view"), panel = q(".ls-panel");
  q(".ls-mute").append(muteButton());

  const motor = createMotor();
  const car = { x: 0, z: 0, dir: 0, v: 0, gear: 0, turn: 0, lane: 0, lv: 0, steer: 0, arc: null, spin: null, odo: 0, braking: false, fuel: 0, idle: 9 };
  /* fuel model (ml): the engine burns 1 ml every second it runs, air drag grows with speed², and speeding up costs extra */
  const per100 = v => 100 * (1 / v + .002 * v * v);
  let ecoDist = 0, streak = 0;
  const COINS = [[1.8, -14], [-1.8, -30], [1.8, -52], [-1.8, -68], [0, -84], [1.8, -118], [-1.8, -134], [0, -152], [-1.8, -170], [-22, -98], [-44, -102], [-66, -98], [22, -102], [44, -98], [66, -102]];
  for (let z = -190, i = 0; z > -2100; z -= 48, i++) COINS.push([[-1.9, 1.9, 0][i % 3], z]);
  const taken = COINS.map(() => 0);
  /* obstacles start beyond the timing, fuel and parking zones, so those stay fair tests. 0 crate, 1 cone, 2 rolling barrel, 3 cat */
  const BLOCKS = [], LANES = [-2.2, 0, 2.2];
  for (let z = -175, i = 0; z > -2110; z -= 30, i++) {
    const lane = LANES[(i * 2 + (i % 5 === 0 ? 1 : 0)) % 3], type = [1, 0, 1, 2, 0, 3][i % 6];
    BLOCKS.push({ z, type, home: lane, x: lane, hit: 0, passed: false });
    if (i % 4 === 3) BLOCKS.push({ z: z - 1, type: 1, home: lane === 0 ? 2.2 : 0, x: lane === 0 ? 2.2 : 0, hit: 0, passed: false });
  }
  let bumps = 0, dodged = 0, clock = 0;
  let scene = null, hold = 0, onMove = null;
  let sayT = 0;
  const say = t => { const el = q(".ls-say"); if (el.textContent !== t) { el.textContent = t; clearTimeout(sayT); sayT = setTimeout(() => { el.textContent = ""; }, 4500); } };
  const pos = () => -car.z;
  const posText = () => {
    const n = Math.round(-car.z), e = Math.round(car.x), out = [];
    if (n || !e) out.push(n === 0 ? "0 m" : `${Math.abs(n)} m ${n > 0 ? L("N", "N") : L("S", "S")}`);
    if (e) out.push(`${Math.abs(e)} m ${e > 0 ? "E" : L("W", "O")}`);
    return out.join(" · ");
  };
  const pop = (text, good = true) => { const d = document.createElement("div"); d.className = "ls-pop" + (good ? "" : " bad"); d.textContent = text; view.append(d); setTimeout(() => d.remove(), 1500); };

  /* ---------- controls ----------
     ← → : near the junction they book a smooth curved turn; anywhere else, HOLD to steer across the street. */
  const rightOf = d => (d + 1) % 4;
  const ahead = () => car.dir % 2 ? -car.x * DX[car.dir] : (-100 - car.z) * DZ[car.dir];   // metres to the junction centre
  const clearMoves = () => { car.arc = car.spin = null; car.turn = car.steer = car.lv = 0; };
  function press(k) {
    const i = GEARS.indexOf(car.gear);
    if (k === "up" && i < GEARS.length - 1) { car.gear = GEARS[i + 1]; if (!i) motor.rev(); else sfx.play("click"); }
    if (k === "down" && i > 0) { car.gear = GEARS[i - 1]; sfx.play("click"); }
    if (k === "stop") { car.gear = 0; if (car.v > 4) motor.brake(); }
    if (k === "horn") { motor.horn(); scene?.honk(); }
    if (k === "u") { if (car.arc || car.spin) return; clearMoves(); car.v = 0; car.gear = 0; car.spin = { t: 0, time: 1.3, by: Math.PI, dir: (car.dir + 2) % 4 }; sfx.play("whoosh"); }
    if (k === "home") { clearMoves(); Object.assign(car, { x: 0, z: 0, dir: 0, v: 0, gear: 0, lane: 0 }); scene?.resetView(); sfx.play("whoosh"); }
  }
  function side(s, down) {
    if (!down) { if (car.steer === s) car.steer = 0; return; }
    if (car.arc || car.spin) return;
    const d = ahead();
    if (Math.abs(d) < 4 && car.v < .1) {          // stopped in the junction: pivot smoothly
      car.x = 0; car.z = -100; car.lane = 0; car.spin = { t: 0, time: 1, by: -s * Math.PI / 2, dir: (car.dir + (s > 0 ? 1 : 3)) % 4 }; sfx.play("whoosh");
    } else if (d > 2 && d < 45) { car.turn = s; say(L(`Turning ${s > 0 ? "right" : "left"} at the junction.`, `Girando a la ${s > 0 ? "derecha" : "izquierda"} en el cruce.`)); }
    else car.steer = s;
  }
  host.querySelectorAll("[data-k]").forEach(b => {
    const k = b.dataset.k;
    if (k !== "l" && k !== "r") { b.onclick = () => press(k); return; }
    const s = k === "r" ? 1 : -1;
    b.addEventListener("pointerdown", () => side(s, true));
    ["pointerup", "pointerleave", "pointercancel"].forEach(n => b.addEventListener(n, () => side(s, false)));
    b.onclick = e => { if (e.detail === 0) { side(s, true); setTimeout(() => side(s, false), 350); } };   // keyboard or switch
  });
  host.querySelectorAll("[data-cam]").forEach(b => b.onclick = () => { scene?.setView(b.dataset.cam); host.querySelectorAll("[data-cam]").forEach(o => o.setAttribute("aria-pressed", o === b)); });
  q("[data-full]").onclick = () => { if (document.fullscreenElement) document.exitFullscreen(); else view.requestFullscreen?.(); };
  const KEYS = { ArrowUp: "up", KeyW: "up", ArrowDown: "down", KeyS: "down", ArrowLeft: "l", KeyA: "l", ArrowRight: "r", KeyD: "r", Space: "stop", KeyU: "u", KeyH: "horn" };
  view.addEventListener("keydown", e => {
    const k = KEYS[e.code];
    if (!k || (e.code === "Space" && e.target.tagName === "BUTTON")) return;
    e.preventDefault(); if (e.repeat) return;
    if (k === "l" || k === "r") side(k === "r" ? 1 : -1, true); else press(k);
  });
  addEventListener("keyup", e => { const k = KEYS[e.code]; if (k === "l" || k === "r") side(k === "r" ? 1 : -1, false); });
  addEventListener("blur", () => { car.steer = 0; });

  /* ---------- physics: wall-clock setInterval ---------- */
  let last = performance.now();
  const timer = setInterval(() => {
    if (!host.isConnected) { motor.stop(); return clearInterval(timer); }
    const now = performance.now(), dt = Math.min(.1, (now - last) / 1000); last = now;
    const before = { x: car.x, z: car.z, v: car.v };
    car.braking = car.v > car.gear + .05;
    car.v = car.spin ? 0 : car.braking ? Math.max(car.gear, car.v - 9 * dt) : Math.min(car.gear, car.v + 7 * dt);
    const step = car.v * dt;
    car.odo += step;
    let yaw = YAW[car.dir], yawRate = 0;
    if (car.spin) {                                  // turn around / pivot on the spot
      const p = car.spin; p.t += dt;
      const f = Math.min(1, p.t / p.time), e = f * f * (3 - 2 * f);
      yaw += p.by * e; yawRate = p.by * 6 * f * (1 - f) / p.time;
      if (f >= 1) { car.dir = p.dir; yaw = YAW[car.dir]; car.spin = null; }
    } else {
      // start the curve 9 m before the middle of the junction
      const d = ahead();
      if (car.turn && !car.arc && d <= 9 + step && d > 0) {
        const r = Math.max(4, Math.min(9, d));
        car.arc = { s: car.turn, r, a: 0, lane: car.lane, x: 0 - DX[car.dir] * r, z: -100 - DZ[car.dir] * r };
        car.turn = 0; motor.tyre(car.v);
      }
      if (car.arc) {
        const c = car.arc, R = rightOf(car.dir);
        c.a = Math.min(Math.PI / 2, c.a + step / c.r);
        const fwd = c.r * Math.sin(c.a), across = c.r * (1 - Math.cos(c.a)) * c.s, keep = c.lane * (1 - c.a / (Math.PI / 2));
        car.x = c.x + DX[car.dir] * fwd + DX[R] * (across + keep);
        car.z = c.z + DZ[car.dir] * fwd + DZ[R] * (across + keep);
        yaw -= c.s * c.a; yawRate = -c.s * car.v / c.r;
        if (c.a >= Math.PI / 2) { car.dir = (car.dir + (c.s > 0 ? 1 : 3)) % 4; car.arc = null; car.lane = 0; yaw = YAW[car.dir]; }
      } else {
        const along = car.dir % 2 ? "x" : "z", sign = car.dir % 2 ? DX[car.dir] : DZ[car.dir];
        const [lo, hi] = car.dir % 2 ? [-85, 85] : [-2145, 26];
        car[along] += sign * step;
        if (car[along] < lo || car[along] > hi) { car[along] = Math.max(lo, Math.min(hi, car[along])); car.v = car.gear = 0; say(L("End of the street. Press Turn around.", "Fin de la calle. Pulsa Dar la vuelta.")); }
        // steering has weight: it builds up and eases off, and only works while rolling
        car.lv += (car.steer * Math.min(4, car.v * .8) - car.lv) * Math.min(1, dt * 7);
        car.lane = Math.max(-2.8, Math.min(2.8, car.lane + car.lv * dt));
        if (Math.abs(car.lane) >= 2.8) car.lv = 0;
        yaw -= Math.atan2(car.lv, Math.max(car.v, 6));
        if (car.dir % 2) car.z = -100 + car.lane * DX[car.dir]; else car.x = car.lane * -DZ[car.dir];
      }
    }
    const moving = car.v > .05 || car.gear > 0;
    car.idle = moving ? 0 : car.idle + dt;
    if (car.idle < 6) car.fuel += (moving ? 1 : .5) * dt + .002 * car.v * car.v * step + .04 * Math.max(0, car.v * car.v - before.v * before.v);
    if (car.v >= 4 && Math.abs(car.gear - car.v) < .1 && per100(car.v) <= 32) {
      if ((ecoDist += step) >= 40) { ecoDist = 0; streak++; xp(2); sfx.play("pickup"); pop(`🍃 ${L("Eco streak", "Racha eco")} ×${streak}`); }
    } else if (car.gear === 0 || car.gear === 15) { ecoDist = 0; streak = 0; }
    COINS.forEach(([x, z], i) => {
      if (taken[i] > 0) { if ((taken[i] -= dt) <= 0) scene?.showCoin(i); return; }
      if (car.v > .5 && Math.hypot(car.x - x, car.z - z) < 1.9) { taken[i] = 45; st.coins++; scene?.takeCoin(i); sfx.play("pickup"); xp(2); }
    });
    clock += dt;
    BLOCKS.forEach((o, i) => {
      if (Math.abs(o.z - car.z) > 150) return;
      if (o.type >= 2) o.x = Math.max(-2.6, Math.min(2.6, o.home + Math.sin(clock * (o.type === 3 ? .9 : 1.4) + i) * 1.5));
      if (o.hit > 0) o.hit -= dt;
      else if (car.v > .3 && car.dir % 2 === 0 && Math.abs(car.z - o.z) < 2.1 && Math.abs(car.x - o.x) < 1.4) {
        o.hit = 25; o.passed = true; bumps++; car.fuel += 3; car.v = Math.min(car.v, 2); if (car.gear > 2) car.gear = 2;
        motor.brake(); sfx.play("thud"); pop(L("Bump! Steer round it", "¡Golpe! Esquívalo"), false);
        say(L("Bumping and speeding up again wastes time and fuel.", "Chocar y volver a acelerar gasta tiempo y combustible."));
      }
      const behind = car.dir === 0 ? car.z < o.z - 3 : car.dir === 2 && car.z > o.z + 3;
      if (behind && !o.passed) { o.passed = true; if (++dodged % 5 === 0) { xp(5); sfx.play("pickup"); pop(`✨ ${dodged} ${L("dodged", "esquivados")} +5 XP`); } }
      else if (!behind && o.hit <= 0 && Math.abs(o.z - car.z) > 20) o.passed = false;
      scene?.moveObstacle(i, o.x, o.hit > 0);
    });
    scene?.set({ x: car.x, z: car.z, yaw, yawRate, speed: car.v, braking: car.braking, accel: car.gear - car.v, steer: car.arc ? -car.arc.s : -car.steer, pivot: !!car.spin });
    motor.update(car.v, car.gear - car.v);
    const D = DIRS();
    q('[data-d="speed"]').textContent = `${fmt(car.v)} m/s`;
    let head = `${D[car.dir]} ${ARROW[car.dir]}`;
    if (car.arc) {
      const i = ((Math.round(-yaw / (Math.PI / 4)) % 8) + 8) % 8;
      head = [`${D[0]} ↑`, L("North-east ↗", "Noreste ↗"), `${D[1]} →`, L("South-east ↘", "Sureste ↘"), `${D[2]} ↓`, L("South-west ↙", "Suroeste ↙"), `${D[3]} ←`, L("North-west ↖", "Noroeste ↖")][i];
    }
    q('[data-d="vel"]').textContent = car.v > .05 ? `${fmt(car.v)} m/s ${head}` : "0 m/s";
    { const keepX = car.x, keepZ = car.z; if (!car.arc && car.dir % 2 === 0) car.x = 0; if (!car.arc && car.dir % 2) car.z = -100; q('[data-d="pos"]').textContent = posText(); car.x = keepX; car.z = keepZ; }
    q('[data-d="odo"]').textContent = `${Math.round(car.odo)} m`;
    q('[data-d="fuel"]').textContent = `${Math.round(car.fuel)} ml`;
    { const e = q('[data-d="eco"]'), n = car.v > .5 ? Math.round(per100(car.v)) : 0, steady = Math.abs(car.gear - car.v) < .1;
      e.className = !n ? "" : !steady && car.gear > car.v ? "mid" : n <= 32 ? "good" : n <= 45 ? "mid" : "bad";
      e.textContent = !n ? (car.idle >= 6 ? L("Engine off: saving fuel", "Motor apagado: ahorras") : car.fuel ? L("Idling burns fuel", "Al ralentí se gasta") : L("Ready", "Listo"))
        : !steady && car.gear > car.v ? L("Speeding up costs fuel", "Acelerar gasta más") : `${n} ml / 100 m`; }
    drawMap(); onMove?.(dt, before);
  }, 25);

  /* ---------- map (also the fallback view when 3D is not available) ---------- */
  const map = q(".ls-map"), mc = map.getContext("2d");
  let beaconAt = null;
  function drawMap() {
    const off = Math.min(0, car.z + 90), X = x => 75 + x * .78, Y = z => 190 + (z - off) * .82;
    mc.clearRect(0, 0, 150, 220); mc.strokeStyle = "#6f7fa8"; mc.lineWidth = 9; mc.lineCap = "round";
    mc.beginPath(); mc.moveTo(X(0), Y(26)); mc.lineTo(X(0), Y(-2145)); mc.moveTo(X(-85), Y(-100)); mc.lineTo(X(85), Y(-100)); mc.stroke();
    mc.fillStyle = "#5dffb0"; mc.fillRect(X(0) - 8, Y(0) - 1.5, 16, 3); mc.font = "10px system-ui"; mc.fillStyle = "#fff"; mc.fillText("0 m", X(0) + 10, Y(0) + 3); mc.fillText("N ↑", 6, 14);
    if (beaconAt) { mc.fillStyle = "#39f0ff"; mc.beginPath(); mc.arc(X(beaconAt.x), Y(beaconAt.z), 6, 0, 7); mc.fill(); }
    mc.fillStyle = "#ff7a2a"; BLOCKS.forEach(o => { if (o.hit <= 0) mc.fillRect(X(o.x) - 2, Y(o.z) - 2, 4, 4); });
    mc.save(); mc.translate(X(car.x), Y(car.z)); mc.rotate(car.dir * Math.PI / 2); mc.fillStyle = "#ffd23f"; mc.beginPath(); mc.moveTo(0, -9); mc.lineTo(6, 6); mc.lineTo(-6, 6); mc.fill(); mc.restore();
  }
  const beacon = p => { beaconAt = p; scene?.target(p); };

  initScene(view, { label: L("3D lantern street. Use the arrow keys to drive.", "Calle de farolillos en 3D. Conduce con las flechas."),
    hello: [L("Hello!", "¡Hola!"), L("Hi there!", "¡Buenas!"), L("Good evening!", "¡Buenas noches!"), L("Drive safely!", "¡Buen viaje!")],
    onGreet: () => { st.hellos++; sfx.play("tick"); xp(1); } }).then(s => {
    if (!s) { view.classList.add("flat"); say(L("3D is not available on this device. Drive using the map.", "El 3D no está disponible. Conduce usando el mapa.")); return; }
    scene = s; s.target(beaconAt); s.setCoins(COINS); s.setObstacles(BLOCKS);
  }).catch(err => { console.error(err); view.classList.add("flat"); });

  /* ---------- jobs ---------- */
  const JOBS = [
    { id: "position", icon: "📍", name: L("Position", "Posición") },
    { id: "speed", icon: "⏱️", name: L("Speed", "Rapidez") },
    { id: "fuel", icon: "⛽", name: L("Fuel", "Combustible") },
    { id: "velocity", icon: "🧭", name: L("Velocity", "Velocidad") },
    { id: "graph", icon: "📈", name: L("Graph", "Gráfica") },
    { id: "journey", icon: "🏁", name: L("Long run", "Gran viaje") },
  ];
  let job = JOBS.find(j => !st.done[j.id])?.id || "position";
  function top() {
    const ranks = [L("Learner driver", "Aprendiz"), L("Lantern courier", "Mensajero"), L("Street navigator", "Navegante"), L("Motion master", "Maestro del movimiento")];
    q(".ls-rank b").textContent = `🏮 ${ranks[Math.min(3, Math.floor(st.xp / 60))]} · ${st.xp} XP · 👋 ${st.hellos} · ⭐ ${st.coins}`;
    q(".ls-xp i").style.width = `${Math.min(100, st.xp / 2.4)}%`;
    const c = q(".ls-chips"); c.innerHTML = "";
    JOBS.forEach(j => { const b = document.createElement("button"); b.type = "button"; b.innerHTML = `${st.done[j.id] ? "✅" : j.icon} <span>${j.name}</span>`; b.setAttribute("aria-label", j.name); b.setAttribute("aria-current", j.id === job); b.onclick = () => open(j.id); c.append(b); });
  }
  const xp = n => { st.xp += n; top(); save(); };
  const add = html => { const t = document.createElement("template"); t.innerHTML = html.trim(); const n = t.content.firstElementChild; panel.append(n); return n; };
  /* a question with shuffled options; wrong answers shake and teach, never punish */
  function ask(key, text, right, wrongs, hook, then) {
    add(`<p class="ls-line"><b>${text}</b></p>`);
    const box = add(`<div class="ls-opts"></div>`);
    const opts = [right, ...wrongs].map((t, i) => ({ t, ok: !i })).sort(() => Math.random() - .5);
    const solved = () => { box.querySelectorAll("button").forEach(b => { b.disabled = true; if (b.textContent === right) b.classList.add("ok"); }); then?.(); };
    opts.forEach(o => { const b = document.createElement("button"); b.type = "button"; b.textContent = o.t; box.append(b);
      b.onclick = () => { if (o.ok) { st.q[key] = 1; sfx.play("correct"); xp(8); pop("+8 XP"); solved(); } else { b.classList.add("bad"); sfx.play("wrong"); say(hook); pop(L("Look again", "Mira otra vez"), false); } }; });
    if (st.q[key]) solved();
  }
  function finish(id) {
    if (!st.done[id]) { st.done[id] = st.explored[id] = true; xp(20); sfx.play("win"); pop(L("Job done!", "¡Trabajo hecho!")); scene?.celebrate(); }
    save(); top();
    const next = JOBS.find(j => !st.done[j.id]);
    add(next ? `<button type="button" class="btn btn--signal">${L("Next job", "Siguiente trabajo")}: ${next.icon} ${next.name} ▶</button>`
      : `<div class="ls-fin">🏆 ${L("All six jobs done! You can read position, speed, velocity and a distance-time graph, and drive to save fuel. Now try the quiz below.", "¡Los seis trabajos hechos! Sabes leer posición, rapidez, velocidad y una gráfica distancia-tiempo, y conducir ahorrando combustible. Ahora haz el cuestionario.")}</div>`);
    if (next) panel.lastElementChild.onclick = () => open(next.id);
  }

  function positionJob() {
    const T = [{ z: -40, t: L("40 m north of the start", "40 m al norte de la salida") }, { z: -90, t: L("90 m north of the start", "90 m al norte de la salida") }, { z: 20, t: L("20 m SOUTH of the start", "20 m al SUR de la salida") }];
    add(`<p class="ls-line">${L("Position = how far you are from a start point, AND in which direction. The green line is 0 m.", "La posición indica a qué distancia estás de un punto de partida Y en qué dirección. La línea verde es 0 m.")}</p>`);
    const goal = add(`<p class="ls-goal"></p>`);
    const questions = () => {
      beacon(null); onMove = null;
      ask("p1", L("You drove from 90 m north to 20 m south. How far did the van travel?", "Fuiste de 90 m al norte a 20 m al sur. ¿Qué distancia recorrió la furgoneta?"), "110 m", ["70 m", "20 m", "90 m"],
        L("Count 90 m back to the start, then 20 m more.", "Cuenta 90 m hasta la salida y luego 20 m más."),
        () => ask("p2", L("Where is the van now?", "¿Dónde está ahora la furgoneta?"), L("20 m south of the start", "20 m al sur de la salida"), [L("110 m south of the start", "110 m al sur de la salida"), L("20 m north of the start", "20 m al norte de la salida"), L("90 m south of the start", "90 m al sur de la salida")],
          L("Position is measured from the start line, not from where you were.", "La posición se mide desde la línea de salida, no desde donde estabas."), () => finish("position")));
    };
    const show = () => {
      if (st.parks >= 3) { goal.textContent = L("✅ All three parcels delivered.", "✅ Los tres paquetes entregados."); questions(); return; }
      goal.innerHTML = `📦 ${L("Parcel", "Paquete")} ${st.parks + 1}/3: <b>${L("Stop at", "Para a")} ${T[st.parks].t}</b>`;
      beacon({ x: 0, z: T[st.parks].z });
    };
    onMove = () => {
      if (st.parks < 3 && car.v < .01 && car.gear === 0 && car.dir % 2 === 0 && Math.abs(car.z - T[st.parks].z) <= 3) {
        st.parks++; sfx.play("pickup"); xp(10); pop(L("Delivered! +10 XP", "¡Entregado! +10 XP")); say(L(`Parked at ${posText()}.`, `Aparcado en ${posText()}.`)); show();
      }
    };
    show();
    say(st.parks ? L("Carry on delivering.", "Sigue repartiendo.") : L("Press Faster to set off. Stop inside the blue light.", "Pulsa Más rápido para salir. Para dentro de la luz azul."));
  }

  function speedJob() {
    add(`<p class="ls-line">${L("Speed = distance ÷ time. Time the van between the 20 m and 80 m signs (60 m). Press Back to start, set ONE speed, and do not change it.", "Rapidez = distancia ÷ tiempo. Cronometra la furgoneta entre las señales de 20 m y 80 m (60 m). Pulsa Volver a la salida, elige UNA rapidez y no la cambies.")}</p>`);
    const clock = add(`<p class="ls-goal">⏱️ 0.0 s</p>`);
    const table = add(`<table class="ls-tbl"><thead><tr><th>${L("Run", "Vuelta")}</th><th>${L("Distance", "Distancia")}</th><th>${L("Time", "Tiempo")}</th><th>${L("Speed", "Rapidez")}</th></tr></thead><tbody></tbody></table>`);
    const work = add(`<div></div>`);
    let t = null, gear = 0, t0 = 0;
    const rows = () => { table.tBodies[0].innerHTML = [5, 10, 15].map((g, i) => { const r = st.runs[g]; return `<tr><td>${i + 1}. ${L("set", "a")} ${g} m/s</td><td>60 m</td><td>${r ? fmt(r.time) + " s" : "—"}</td><td>${r?.solved ? g + " m/s" : "?"}</td></tr>`; }).join(""); };
    const calc = () => {
      work.innerHTML = "";
      const g = [5, 10, 15].find(k => st.runs[k] && !st.runs[k].solved);
      if (!g) {
        if (![5, 10, 15].every(k => st.runs[k])) return;
        const keep = [...panel.children];
        ask("s1", L("You go twice as fast over the same 60 m. What happens to the time?", "Vas el doble de rápido en los mismos 60 m. ¿Qué pasa con el tiempo?"), L("It is halved", "Se reduce a la mitad"), [L("It is doubled", "Se duplica"), L("It stays equal", "Se queda igual"), L("It becomes zero", "Se vuelve cero")],
          L("Compare your 5 m/s and 10 m/s times.", "Compara tus tiempos a 5 m/s y 10 m/s."), () => finish("speed"));
        return keep;
      }
      const time = st.runs[g].time;
      work.innerHTML = `<p class="ls-line"><b>${L(`60 m in ${fmt(time)} s. What was the speed?`, `60 m en ${fmt(time)} s. ¿Cuál fue la rapidez?`)}</b></p><div class="ls-opts"></div>`;
      [5, 10, 15].concat(60).sort(() => Math.random() - .5).forEach(v => { const b = document.createElement("button"); b.type = "button"; b.textContent = `${v} m/s`; work.lastElementChild.append(b);
        b.onclick = () => { if (v === g) { st.runs[g].solved = 1; sfx.play("correct"); xp(10); pop("+10 XP"); rows(); calc(); } else { b.classList.add("bad"); sfx.play("wrong"); say(L(`Divide: 60 ÷ ${fmt(time)}.`, `Divide: 60 ÷ ${fmt(time)}.`)); } }; });
    };
    beacon({ x: 0, z: -80 });
    onMove = (dt, was) => {
      t0 += dt;
      if (car.dir !== 0) { t = null; return; }
      if (was.z > -20 && car.z <= -20) { const over = (-20 - car.z) / Math.max(car.v, .1); t = over; gear = car.gear; if (![5, 10, 15].includes(gear) || Math.abs(car.v - gear) > .05) { t = null; say(L("Reach 5, 10 or 15 m/s BEFORE the 20 m sign. Go back to start.", "Llega a 5, 10 o 15 m/s ANTES de la señal de 20 m. Vuelve a la salida.")); } else sfx.play("tick"); }
      else if (t !== null) {
        t += dt;
        if (car.gear !== gear) { t = null; say(L("The speed changed, so that run does not count. Go back to start.", "La rapidez cambió, así que esta vuelta no cuenta. Vuelve a la salida.")); }
        else if (car.z <= -80) { const time = Math.round((t - (-80 - car.z) / gear) * 10) / 10; t = null; st.runs[gear] = { ...st.runs[gear], time }; save(); sfx.play("levelup"); pop(`⏱️ ${fmt(time)} s`); say(L("Timed! Now work out the speed.", "¡Cronometrado! Ahora calcula la rapidez.")); rows(); calc(); }
      }
      if (t !== null) clock.textContent = `⏱️ ${fmt(t)} s`;
    };
    rows(); calc();
    say(L("Back to start, choose a speed, and drive through both signs.", "Vuelve a la salida, elige una rapidez y pasa por las dos señales."));
  }

  function fuelJob() {
    add(`<p class="ls-line">${L("Fuel costs money and burning it adds carbon dioxide to the air. Which speed uses the least? Make a fair test: drive the same 80 m from the start line at 2, 5 and 15 m/s. Press Back to start before each run and do not slow down.", "El combustible cuesta dinero y al quemarlo se emite dióxido de carbono. ¿Con qué rapidez se gasta menos? Haz una prueba justa: recorre los mismos 80 m desde la salida a 2, 5 y 15 m/s. Pulsa Volver a la salida antes de cada vuelta y no frenes.")}</p>`);
    const goal = add(`<p class="ls-goal"></p>`);
    const table = add(`<table class="ls-tbl"><thead><tr><th>${L("Speed", "Rapidez")}</th><th>${L("Time", "Tiempo")}</th><th>${L("Fuel for 80 m", "Combustible en 80 m")}</th></tr></thead><tbody></tbody></table>`);
    const rows = () => {
      const R = st.fuelRuns, max = Math.max(1, ...Object.values(R).map(r => r.ml));
      table.tBodies[0].innerHTML = [2, 5, 15].map(g => { const r = R[g]; return `<tr><td>${g} m/s</td><td>${r ? fmt(r.time) + " s" : "—"}</td><td>${r ? `<span class="ls-bar" style="width:${Math.round(r.ml / max * 60)}%"></span> ${r.ml} ml` : "—"}</td></tr>`; }).join("");
    };
    let asked = false;
    const check = () => {
      rows();
      const left = [2, 5, 15].filter(g => !st.fuelRuns[g]);
      goal.innerHTML = left.length ? `⛽ ${L("Still to test", "Falta probar")}: <b>${left.map(g => g + " m/s").join(", ")}</b>` : L("✅ Fair test complete. Read your table.", "✅ Prueba justa completa. Lee tu tabla.");
      if (left.length || asked) return;
      asked = true;
      ask("f1", L("Which speed used the least fuel over 80 m?", "¿Con qué rapidez se gastó menos en 80 m?"), "5 m/s", ["2 m/s", "15 m/s", L("All the same", "Todas igual")], L("Compare the bars in your table.", "Compara las barras de tu tabla."),
        () => ask("f2", L("Why did the very slow run waste fuel?", "¿Por qué la vuelta muy lenta desperdició combustible?"), L("The engine ran for longer", "El motor funcionó más tiempo"), [L("The road became longer", "La calle se hizo más larga"), L("The van became heavier", "La furgoneta pesaba más"), L("The wind pushed harder", "El viento empujaba más")], L("Look at the time column.", "Mira la columna del tiempo."),
          () => ask("f3", L("Which driving habit saves the most fuel?", "¿Qué forma de conducir ahorra más combustible?"), L("Steady, moderate speed", "Rapidez media y constante"), [L("Fast starts and hard stops", "Arrancar y frenar de golpe"), L("Top speed to arrive early", "Ir a tope para llegar antes"), L("Engine on while parked", "Motor encendido aparcado")], L("Every extra burst of speed costs fuel.", "Cada acelerón gasta combustible."), () => finish("fuel"))));
    };
    let run = null;
    beacon({ x: 0, z: -80 });
    onMove = (dt, was) => {
      if (car.v === 0 && car.gear === 0 && car.dir === 0 && Math.abs(car.z) < .5) { run = { f0: car.fuel, t: 0, top: 0 }; return; }
      if (!run) return;
      if (car.dir !== 0 || car.gear < run.top) { run = null; say(L("You slowed down or turned, so that run does not count. Back to start.", "Frenaste o giraste, así que esta vuelta no cuenta. Vuelve a la salida.")); return; }
      run.top = car.gear; run.t += dt;
      if (car.z <= -80) {
        const g = run.top;
        if ([2, 5, 15].includes(g)) { st.fuelRuns[g] = { time: Math.round(run.t * 10) / 10, ml: Math.round(car.fuel - run.f0) }; save(); sfx.play("levelup"); pop(`⛽ ${st.fuelRuns[g].ml} ml`); check(); }
        else say(L("Test 2, 5 or 15 m/s.", "Prueba 2, 5 o 15 m/s."));
        run = null;
      }
    };
    check();
    say(L("Back to start, choose 2, 5 or 15 m/s and drive to the blue light.", "Vuelve a la salida, elige 2, 5 o 15 m/s y conduce hasta la luz azul."));
  }

  function velocityJob() {
    add(`<p class="ls-line">${L("Velocity is speed WITH a direction. Turn left or right at the junction (100 m north) to face east or west.", "La velocidad es la rapidez CON dirección. Gira en el cruce (100 m al norte) para ir al este o al oeste.")}</p>`);
    const goal = add(`<p class="ls-goal"></p>`), bar = add(`<div class="ls-xp big"><i></i></div>`);
    const O = [[10, 0], [5, 2], [5, 1], [10, 3]], D = DIRS();
    let held = 0;
    const show = () => {
      if (st.orders >= O.length) {
        goal.textContent = L("✅ All four velocities driven.", "✅ Las cuatro velocidades conducidas."); bar.remove(); onMove = null;
        ask("v1", L("Two vans both do 10 m/s. One goes north, one south. Which is true?", "Dos furgonetas van a 10 m/s. Una al norte y otra al sur. ¿Qué es cierto?"), L("Same speed, different velocity", "Igual rapidez, distinta velocidad"), [L("Same speed, same velocity", "Igual rapidez, igual velocidad"), L("Different speed, same velocity", "Distinta rapidez, igual velocidad"), L("Different speed and velocity", "Distintas rapidez y velocidad")],
          L("Velocity includes the direction.", "La velocidad incluye la dirección."),
          () => ask("v2", L("The van turns a corner and stays at 10 m/s. What changes?", "La furgoneta dobla una esquina y sigue a 10 m/s. ¿Qué cambia?"), L("Its velocity changes", "Cambia su velocidad"), [L("Its speed changes", "Cambia su rapidez"), L("Nothing changes", "No cambia nada"), L("Its mass changes", "Cambia su masa")],
            L("The speed number stayed the same. What about the direction?", "El número de la rapidez no cambió. ¿Y la dirección?"), () => finish("velocity")));
        return;
      }
      const [v, d] = O[st.orders];
      goal.innerHTML = `🧭 ${L("Order", "Encargo")} ${st.orders + 1}/4: <b>${v} m/s ${D[d]} ${ARROW[d]}</b>`;
    };
    onMove = dt => {
      if (st.orders >= O.length) return;
      const [v, d] = O[st.orders];
      held = car.dir === d && Math.abs(car.v - v) < .05 ? held + dt : 0;
      bar.firstElementChild.style.width = `${Math.min(100, held / 1.5 * 100)}%`;
      if (held >= 1.5) { held = 0; st.orders++; sfx.play("pickup"); xp(10); pop(L("Velocity matched! +10 XP", "¡Velocidad conseguida! +10 XP")); show(); }
    };
    beacon({ x: 0, z: -100 }); show();
    say(L("Match the speed AND the direction, and hold it.", "Consigue la rapidez Y la dirección, y mantenlas."));
  }

  function graphJob() {
    add(`<p class="ls-line">${L("A distance-time graph shows how far you have gone. Copy the dashed line: 5 m/s for 6 s, STOP for 4 s, then 10 m/s for 6 s.", "Una gráfica distancia-tiempo muestra cuánto has avanzado. Copia la línea discontinua: 5 m/s durante 6 s, PARA 4 s y luego 10 m/s durante 6 s.")}</p>`);
    const g = add(`<canvas class="ls-graph" width="340" height="220" role="img" aria-label="${L("Distance-time graph with a target line", "Gráfica distancia-tiempo con la línea objetivo")}"></canvas>`), c = g.getContext("2d");
    view.append(g);
    const goal = add(`<p class="ls-goal">${L("Ready when you are.", "Cuando quieras.")}</p>`);
    const go = add(`<button type="button" class="btn btn--signal">▶ ${L("Start the graph run", "Empezar la prueba")}</button>`);
    const work = add(`<div></div>`);
    const want = t => t < 6 ? 5 * t : t < 10 ? 30 : 30 + 10 * (t - 10);
    let pts = [], t = -1, o0 = 0, err = 0, n = 0;
    const X = s => 34 + s / 16 * 296, Y = d => 196 - d / 100 * 180;
    function draw() {
      c.clearRect(0, 0, 340, 220); c.font = "11px system-ui"; c.fillStyle = "#dbe4ff"; c.strokeStyle = "rgba(255,255,255,.14)"; c.lineWidth = 1;
      for (let d = 0; d <= 100; d += 20) { c.beginPath(); c.moveTo(X(0), Y(d)); c.lineTo(X(16), Y(d)); c.stroke(); c.fillText(d, 8, Y(d) + 4); }
      for (let s = 0; s <= 16; s += 2) c.fillText(s, X(s) - 3, 210);
      c.fillText(L("time (s)", "tiempo (s)"), 260, 219); c.fillText(L("distance (m)", "distancia (m)"), 4, 10);
      const line = (p, col, dash) => { c.strokeStyle = col; c.lineWidth = 3; c.setLineDash(dash); c.beginPath(); p.forEach(([s, d], i) => i ? c.lineTo(X(s), Y(Math.min(100, d))) : c.moveTo(X(s), Y(d))); c.stroke(); c.setLineDash([]); };
      line([[0, 0], [6, 30], [10, 30], [16, 90]], "#39f0ff", [7, 5]); if (pts.length) line(pts, "#ffd23f", []);
    }
    const questions = () => {
      if (panel.dataset.asked) return; panel.dataset.asked = 1;
      ask("g1", L("On a distance-time graph, what does a flat line show?", "En una gráfica distancia-tiempo, ¿qué indica una línea plana?"), L("The van is not moving", "La furgoneta no se mueve"), [L("The van is going fast", "La furgoneta va rápido"), L("The van is turning left", "La furgoneta gira a la izquierda"), L("The van is going downhill", "La furgoneta baja una cuesta")],
        L("Does the distance change on the flat part?", "¿Cambia la distancia en la parte plana?"),
        () => ask("g2", L("Which part of the dashed line shows the greatest speed?", "¿Qué parte de la línea discontinua muestra la mayor rapidez?"), L("The steepest part", "La parte más inclinada"), [L("The flat middle part", "La parte plana del medio"), L("The very first point", "El primer punto de todos"), L("The gentlest slope", "La pendiente más suave")],
          L("Which part gains the most metres each second?", "¿Qué parte gana más metros cada segundo?"), () => finish("graph")));
    };
    go.onclick = () => { press("home"); pts = []; err = 0; n = 0; t = -3; work.innerHTML = ""; go.disabled = true; view.focus?.(); host.querySelector('[data-k="up"]').focus({ preventScroll: true }); view.scrollIntoView({ block: "center" }); };
    onMove = dt => {
      if (!go.disabled) return;
      const was = t; t += dt;
      if (t < 0) { car.gear = car.v = 0; o0 = car.odo; say(L(`Get ready... ${Math.ceil(-t)}`, `Preparados... ${Math.ceil(-t)}`)); return; }
      if (was < 0) sfx.play("levelup");
      const d = car.odo - o0; pts.push([Math.min(16, t), d]); err += Math.abs(d - want(Math.min(16, t))); n++;
      const next = t < 6 ? L("Drive at 5 m/s", "Conduce a 5 m/s") : t < 10 ? L("STOP and wait", "PARA y espera") : L("Drive at 10 m/s", "Conduce a 10 m/s");
      say(`${next} · ${Math.floor(t)} s`); goal.textContent = next; draw();
      if (t >= 16) {
        go.disabled = false; go.textContent = L("↻ Try again", "↻ Otra vez"); car.gear = 0;
        const off = err / n, stars = off <= 5 ? 3 : off <= 9 ? 2 : off <= 15 ? 1 : 0;
        if (stars > (st.graph?.stars || 0)) { xp((stars - (st.graph?.stars || 0)) * 10); st.graph = { stars, off: Math.round(off) }; save(); }
        goal.textContent = `${"★".repeat(stars)}${"☆".repeat(3 - stars)} ${L(`On average you were ${fmt(off)} m from the line.`, `De media te separaste ${fmt(off)} m de la línea.`)}`;
        if (stars) { sfx.play("win"); questions(); } else say(L("Close! Change speed as soon as the line bends, and try again.", "¡Casi! Cambia de rapidez en cuanto la línea se doble e inténtalo otra vez."));
      }
    };
    beacon(null); draw(); if (st.graph?.stars) questions();
    say(L("Press Start, then use Faster, Slower and Stop.", "Pulsa Empezar y usa Más rápido, Más lento y Parar."));
  }

  function journeyJob() {
    add(`<p class="ls-line">${L("Deliver the last parcel 2,000 m north. Hold ◀ ▶ to steer round cones, crates, barrels and cats. At the end, work out your average speed.", "Entrega el último paquete 2000 m al norte. Mantén ◀ ▶ para esquivar conos, cajas, barriles y gatos. Al final, calcula tu rapidez media.")}</p>`);
    const goal = add(`<p class="ls-goal">${L("Press Back to start, then set off.", "Pulsa Volver a la salida y arranca.")}</p>`), bar = add(`<div class="ls-xp big"><i></i></div>`);
    let run = null, asked = false;
    const ask1 = () => {
      if (asked || !st.trip) return; asked = true;
      const { time, b, ml } = st.trip, avg = Math.round(2000 / time * 10) / 10;
      goal.textContent = `🏁 2000 m · ${fmt(time)} s · ${b} ${L("bumps", "golpes")} · ${ml} ml`;
      ask("j1", L(`You drove 2,000 m in ${fmt(time)} s. What was your average speed?`, `Recorriste 2000 m en ${fmt(time)} s. ¿Cuál fue tu rapidez media?`), `${fmt(avg)} m/s`, [`${fmt(avg * 2)} m/s`, `${fmt(Math.round(avg * 5) / 10)} m/s`, `${fmt(Math.round((avg + 6) * 10) / 10)} m/s`],
        L(`Average speed = total distance ÷ total time = 2000 ÷ ${fmt(time)}.`, `Rapidez media = distancia total ÷ tiempo total = 2000 ÷ ${fmt(time)}.`), () => finish("journey"));
    };
    beacon({ x: 0, z: -2000 });
    onMove = dt => {
      if (car.dir === 0 && car.z > -.5 && car.v < .01) { run = { t: 0, b: bumps, f: car.fuel }; return; }
      if (!run) return;
      if (car.dir % 2 || car.dir === 2) { run = null; return; }
      run.t += dt;
      const m = Math.max(0, Math.round(-car.z));
      bar.firstElementChild.style.width = `${Math.min(100, m / 20)}%`;
      goal.textContent = `📦 ${m} / 2000 m · ${Math.floor(run.t)} s · ${bumps - run.b} ${L("bumps", "golpes")}`;
      if (car.z <= -2000) { st.trip = { time: Math.round(run.t * 10) / 10, b: bumps - run.b, ml: Math.round(car.fuel - run.f) }; run = null; asked = false; panel.querySelectorAll(".ls-opts").forEach(o => { o.previousElementSibling?.remove(); o.remove(); }); delete st.q.j1; save(); sfx.play("win"); scene?.celebrate(); pop(L("Delivered!", "¡Entregado!")); ask1(); }
    };
    ask1();
    say(L("Back to start, then drive north and dodge.", "Vuelve a la salida y conduce al norte esquivando."));
  }

  function open(id) {
    job = id; panel.innerHTML = ""; view.querySelector(".ls-graph")?.remove(); delete panel.dataset.asked; onMove = null; beacon(null);
    const j = JOBS.find(x => x.id === id);
    add(`<h3>${j.icon} ${j.name}</h3>`);
    ({ position: positionJob, speed: speedJob, fuel: fuelJob, velocity: velocityJob, graph: graphJob, journey: journeyJob })[id]();
    if (st.done[id]) { const next = JOBS.find(x => !st.done[x.id]); if (!next) add(`<div class="ls-fin">🏆 ${L("All six jobs done! Try the quiz below.", "¡Los seis trabajos hechos! Haz el cuestionario.")}</div>`); }
    top();
  }
  open(job);

  const bq = (en, es, opts, answer, hookEn, hookEs) => ({ q: L(en, es), options: opts.map(o => L(o[0], o[1])), answer, hook: L(hookEn, hookEs) });
  host.append(mysteryCard({ lang: getLang(), questions: [
    bq("A bike goes 20 m in 4 s. Its speed is...", "Una bici recorre 20 m en 4 s. Su rapidez es...", [["5 m/s", "5 m/s"], ["80 m/s", "80 m/s"], ["16 m/s", "16 m/s"]], 0, "Speed = 20 ÷ 4.", "Rapidez = 20 ÷ 4."),
    bq("Which of these is a velocity?", "¿Cuál de estas es una velocidad?", [["8 metres long", "8 metros de largo"], ["8 m/s to the west", "8 m/s hacia el oeste"], ["8 seconds ago", "Hace 8 segundos"]], 1, "Velocity needs a direction.", "La velocidad necesita una dirección."),
    bq("At 10 m/s, how far do you go in 3 s?", "A 10 m/s, ¿cuánto avanzas en 3 s?", [["13 m", "13 m"], ["7 m", "7 m"], ["30 m", "30 m"]], 2, "Distance = speed × time.", "Distancia = rapidez × tiempo."),
    bq("A position always needs a distance and a...", "Una posición necesita una distancia y una...", [["colour", "color"], ["direction", "dirección"], ["temperature", "temperatura"]], 1, "40 m which way?", "¿40 m hacia dónde?"),
    { type: "order", q: L("Which of these journeys is the {pos} fastest?", "¿Cuál de estos viajes es el {pos} más rápido?"), pos: L("second", "segundo"), items: [L("30 m in 2 s", "30 m en 2 s"), L("30 m in 3 s", "30 m en 3 s"), L("30 m in 6 s", "30 m en 6 s"), L("30 m in 15 s", "30 m en 15 s")], hook: L("Divide the distance by the time.", "Divide la distancia entre el tiempo.") },
    { type: "match", q: L("Which one goes with {a}?", "¿Cuál va con {a}?"), pairs: [[L("speed", "rapidez"), "12 m/s"], [L("velocity", "velocidad"), L("12 m/s south", "12 m/s al sur")], [L("distance", "distancia"), "12 m"]], hook: L("Look at the units and the direction.", "Mira las unidades y la dirección.") },
  ] }));
}
