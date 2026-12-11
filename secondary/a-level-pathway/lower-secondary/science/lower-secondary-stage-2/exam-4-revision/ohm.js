/* Exam 4 revision, Lesson 20: "Start from zero" Ohm's law lesson + Ohm Explorer.
   For a student who has never met current, voltage or resistance. All text uses L(en, es) so no dictionary entry is needed.
   Canvas drawing only reads state; nothing about the lesson depends on animation. Respects reduced motion. */
import { $, $$, el, clamp, popIt, burstOn, L, rafLoop, reduced, shuffle } from "../../../../../../engine/revision-kit.js?v=17";

const C = { I: "#2fb6ff", V: "#ffc233", R: "#ff6b6b" };
const fmt = n => (Math.abs(n - Math.round(n)) < 1e-9 ? String(Math.round(n)) : (+n.toFixed(2)).toString());

/* one shared circuit painter: cell (left), bulb (top), resistor (bottom), electrons that move around the loop */
function paint(ctx, st, t) {
  const W = 400, H = 230, loop = [[50, 45], [350, 45], [350, 185], [50, 185]], LEN = 300 * 2 + 140 * 2;
  const at = d => { d = ((d % LEN) + LEN) % LEN; for (let i = 0; i < 4; i++) { const a = loop[i], b = loop[(i + 1) % 4], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (d <= l) return [a[0] + (b[0] - a[0]) * d / l, a[1] + (b[1] - a[1]) * d / l]; d -= l; } return loop[0]; };
  ctx.clearRect(0, 0, W, H); const bg = ctx.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, "#1b2433"); bg.addColorStop(1, "#0b0f18"); ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  ctx.lineJoin = "round"; ctx.strokeStyle = "#b87333"; ctx.lineWidth = 8; ctx.beginPath(); loop.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath(); ctx.stroke(); ctx.strokeStyle = "#e0a96d"; ctx.lineWidth = 2.5; ctx.stroke();
  const I = st.I, br = clamp(I / 4, 0, 1), pulse = 0.5 + 0.5 * Math.sin(t * 5);
  /* resistor (bottom) : wider zig-zag and redder when R is bigger */
  const rw = 40 + clamp(st.R, 1, 24) * 5, rx = 200 - rw / 2;
  ctx.fillStyle = "#1b2433"; ctx.fillRect(rx - 2, 170, rw + 4, 30);
  ctx.strokeStyle = `rgb(255,${Math.round(200 - st.R * 7)},${Math.round(120 - st.R * 4)})`; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(rx, 185);
  const n = Math.round(4 + st.R / 2); for (let i = 1; i <= n; i++) ctx.lineTo(rx + rw * i / (n + 1), 185 + (i % 2 ? -13 : 13)); ctx.lineTo(rx + rw, 185); ctx.stroke();
  if (st.hl === "R") { ctx.strokeStyle = C.R + "cc"; ctx.lineWidth = 3; ctx.setLineDash([6, 5]); ctx.strokeRect(rx - 8, 160, rw + 16, 50); ctx.setLineDash([]); }
  ctx.fillStyle = "#fff"; ctx.font = "bold 14px sans-serif"; ctx.textAlign = "center"; ctx.fillText(fmt(st.R) + " Ω", 200, 222);
  /* bulb (top) */
  const g = ctx.createRadialGradient(200, 45, 3, 200, 45, 18 + br * 70); g.addColorStop(0, `rgba(255,230,150,${0.25 + br * 0.75})`); g.addColorStop(1, "rgba(255,200,80,0)"); ctx.fillStyle = g; ctx.fillRect(90, 0, 220, 120);
  ctx.fillStyle = `rgba(255,${200 + br * 50},${110 + br * 90},${0.35 + br * 0.65})`; ctx.beginPath(); ctx.arc(200, 45, 18, 0, 6.28); ctx.fill(); ctx.strokeStyle = "#fff8"; ctx.lineWidth = 2.5; ctx.stroke();
  /* cell (left) */
  ctx.fillStyle = "#101826"; ctx.fillRect(30, 85, 40, 70); ctx.fillStyle = "#1f3f8a"; ctx.fillRect(34, 90, 32, 60); ctx.fillStyle = C.V; ctx.fillRect(34, 104, 32, 12);
  ctx.fillStyle = "#fff"; ctx.font = "bold 15px sans-serif"; ctx.fillText("+", 50, 80); ctx.fillStyle = C.V; ctx.fillText(fmt(st.V) + " V", 50, 172);
  if (st.hl === "V") { for (let i = 0; i < 3; i++) { const y = 100 + i * 20, o = ((t * 1.4 + i / 3) % 1); ctx.strokeStyle = `rgba(255,194,51,${1 - o})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(75 + o * 14, y); ctx.lineTo(95 + o * 14, y); ctx.lineTo(89 + o * 14, y - 5); ctx.moveTo(95 + o * 14, y); ctx.lineTo(89 + o * 14, y + 5); ctx.stroke(); } }
  /* electrons */
  const N = 30, sp = I * 60 * (reduced() ? 0.25 : 1); st.phase = (st.phase || 0) + st.dt * sp; let passed = 0;
  for (let i = 0; i < N; i++) { const d = st.phase + i * LEN / N, p = at(d); ctx.fillStyle = "rgba(102,217,255,.95)"; ctx.shadowColor = "#66d9ff"; ctx.shadowBlur = 8; ctx.beginPath(); ctx.arc(p[0], p[1], 4, 0, 6.28); ctx.fill(); }
  ctx.shadowBlur = 0;
  if (st.hl === "I") { /* a counting gate across the top wire */
    ctx.strokeStyle = C.I; ctx.lineWidth = 2.5; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.moveTo(290, 20); ctx.lineTo(290, 72); ctx.stroke(); ctx.setLineDash([]);
    st.count = (st.count || 0) + st.dt * I * 60 / (LEN / N); ctx.fillStyle = "#fff"; ctx.font = "bold 12px sans-serif"; ctx.fillText(L("counted: ", "contados: ") + Math.floor(st.count), 320, 16);
  }
  ctx.textAlign = "left";
}
function mini(canvas, st) { st.t = 0; rafLoop(canvas, (ctx, dt) => { st.dt = dt; st.t += dt; paint(ctx, st, st.t); }); }
function cv(label) { return `<canvas class="fcanvas ohmx__cv" width="400" height="230" aria-label="${label}"></canvas>`; }
function quick(host, qs, done) {
  let right = 0; host.innerHTML = qs.map((q, i) => { const o = shuffle(q.o.map((t, k) => [t, k === 0])); return `<div class="ohmx__q" data-i="${i}"><p><b>${q.q}</b></p><div class="ohmx__opts">${o.map(([t, ok]) => `<button type="button" class="btn btn--ghost" data-ok="${ok ? 1 : 0}">${t}</button>`).join("")}</div><p class="ohmx__fb" aria-live="polite"></p></div>`; }).join("");
  $$(".ohmx__q", host).forEach((box, i) => $$("button", box).forEach(b => b.addEventListener("click", () => {
    const ok = b.dataset.ok === "1"; popIt(b); b.classList.add(ok ? "ohm__ok" : "ohm__no");
    $(".ohmx__fb", box).innerHTML = ok ? `<b>${L("Yes!", "¡Sí!")}</b> ${qs[i].why}` : `<b>${L("Not quite.", "Casi.")}</b> ${qs[i].why}`;
    if (ok) { $$("button", box).forEach(x => x.disabled = true); right++; if (right === qs.length) done && done(); } else b.disabled = true;
  })));
}

export function buildOhmIntro(award) {
  const host = $("#ohmIntro"); if (!host) return;
  const tag = (c, t) => `<span class="gx-tag" style="--c:${c}">${t}</span>`;
  host.innerHTML = `
  <div class="gx-card ohmx ohmx--start">
    ${tag("#2f9e4f", L("Start here: from zero", "Empieza aquí: desde cero"))}
    <h3>${L("Never studied electricity? Begin here.", "¿Nunca has estudiado electricidad? Empieza aquí.")}</h3>
    <p>${L("Three ideas explain almost everything in a circuit. We take them one at a time, then put them together in a formula. Use the controls: you cannot break anything.",
      "Tres ideas explican casi todo en un circuito. Las vemos una a una y luego las juntamos en una fórmula. Usa los controles: no se puede romper nada.")}</p>
    <ol class="ohmx__steps"><li>${L("Current", "Corriente")} <b style="color:${C.I}">I</b></li><li>${L("Voltage", "Voltaje")} <b style="color:${C.V}">V</b></li><li>${L("Resistance", "Resistencia")} <b style="color:${C.R}">R</b></li><li>${L("Put them together: V = I × R", "Júntalas: V = I × R")}</li></ol>
  </div>

  <div class="gx-two ohmx-cards">
    <div class="gx-card ohmx" id="ohmI">
      ${tag(C.I, "1 · " + L("Current: I", "Corriente: I"))}
      <h3>${L("Current is how much charge flows", "La corriente es cuánta carga fluye")}</h3>
      ${cv(L("A circuit loop with electrons moving. A dashed gate counts the electrons passing.", "Un circuito con electrones en movimiento. Una puerta de rayas cuenta los electrones que pasan."))}
      <p>${L("A wire is full of tiny charged particles called <b>electrons</b>. When the circuit is complete they all drift round the loop. <b>Current is how many pass a point every second.</b> Think of cars passing a speed camera: more cars per second = more current.",
        "Un cable está lleno de partículas diminutas con carga llamadas <b>electrones</b>. Cuando el circuito está completo, todas avanzan por el lazo. <b>La corriente es cuántos pasan por un punto cada segundo.</b> Piensa en coches que pasan por un radar: más coches por segundo = más corriente.")}</p>
      <label class="sl">${L("Current", "Corriente")}: <b id="ohmIv" style="color:${C.I}">2 A</b><input type="range" id="ohmIs" min="0" max="6" step="0.5" value="2" aria-label="${L("Current in amps", "Corriente en amperios")}"></label>
      <p class="ohmx__key"><b style="color:${C.I}">I</b> = ${L("current", "corriente")} · ${L("unit: the <b>ampere</b> (amp), symbol <b>A</b> · measured with an <b>ammeter</b>", "unidad: el <b>amperio</b>, símbolo <b>A</b> · se mide con un <b>amperímetro</b>")}<br><small>${L("(The letter I comes from French, “intensité”.)", "(La letra I viene del francés, “intensité”.)")}</small></p>
    </div>
    <div class="gx-card ohmx" id="ohmV">
      ${tag(C.V, "2 · " + L("Voltage: V", "Voltaje: V"))}
      <h3>${L("Voltage is the push", "El voltaje es el empujón")}</h3>
      ${cv(L("A circuit loop. The cell pushes the electrons with yellow arrows.", "Un circuito. La pila empuja los electrones con flechas amarillas."))}
      <p>${L("Electrons do not move on their own: the cell gives them a <b>push</b>. A bigger voltage is a bigger push, so the charge is driven round faster. Think of a water pump: a stronger pump pushes more water through the pipe.",
        "Los electrones no se mueven solos: la pila les da un <b>empujón</b>. Más voltaje es más empuje, así que la carga circula más rápido. Piensa en una bomba de agua: una bomba más fuerte empuja más agua por la tubería.")}</p>
      <label class="sl">${L("Voltage", "Voltaje")}: <b id="ohmVv" style="color:${C.V}">6 V</b><input type="range" id="ohmVs" min="1" max="12" step="1" value="6" aria-label="${L("Voltage in volts", "Voltaje en voltios")}"></label>
      <p class="ohmx__key"><b style="color:${C.V}">V</b> = ${L("voltage", "voltaje")} · ${L("unit: the <b>volt</b>, symbol <b>V</b> · measured with a <b>voltmeter</b>", "unidad: el <b>voltio</b>, símbolo <b>V</b> · se mide con un <b>voltímetro</b>")}<br><small>${L("A torch cell is 1.5 V, a car battery 12 V, UK mains 230 V (dangerous!).", "Una pila de linterna son 1,5 V, una batería de coche 12 V, la red doméstica 230 V (¡peligroso!).")}</small></p>
    </div>
  </div>
  <div class="gx-card ohmx" id="ohmR">
    ${tag(C.R, "3 · " + L("Resistance: R", "Resistencia: R"))}
    <h3>${L("Resistance is anything that gets in the way", "La resistencia es todo lo que estorba")}</h3>
    <div class="ohmx__row">
      <div>${cv(L("A circuit loop. The resistor at the bottom grows wider and redder when resistance is larger.", "Un circuito. La resistencia de abajo se hace más ancha y roja cuando la resistencia es mayor."))}
        <label class="sl">${L("Resistance", "Resistencia")}: <b id="ohmRv" style="color:${C.R}">4 Ω</b><input type="range" id="ohmRs" min="1" max="24" step="1" value="4" aria-label="${L("Resistance in ohms", "Resistencia en ohmios")}"></label></div>
      <div>
        <p>${L("Electrons bump into the atoms of the wire and components. That makes it harder for them to flow. <b>Resistance measures how hard it is for current to flow.</b> A narrow, crowded corridor is high resistance; a wide, empty corridor is low resistance. <b>The same push gives less current when resistance is bigger.</b>",
          "Los electrones chocan con los átomos del cable y de los componentes. Eso les cuesta más fluir. <b>La resistencia mide lo difícil que es que pase la corriente.</b> Un pasillo estrecho y lleno es resistencia alta; un pasillo ancho y vacío es resistencia baja. <b>El mismo empuje da menos corriente cuando la resistencia es mayor.</b>")}</p>
        <p class="ohmx__key"><b style="color:${C.R}">R</b> = ${L("resistance", "resistencia")} · ${L("unit: the <b>ohm</b>, symbol <b>Ω</b> (Greek letter omega)", "unidad: el <b>ohmio</b>, símbolo <b>Ω</b> (letra griega omega)")}</p>
        <p><b>${L("Tap to change the resistance in real life:", "Toca para cambiar la resistencia en la vida real:")}</b></p>
        <div class="ohmx__chg" id="ohmChg"></div>
        <p class="ohmx__fb" id="ohmChgFb" aria-live="polite"></p>
      </div>
    </div>
  </div>

  <div class="gx-card ohmx"><span class="gx-tag">${L("Quick check", "Comprobación rápida")}</span><div id="ohmQuick"></div><p class="ohmx__fb" id="ohmQuickDone" aria-live="polite"></p></div>

  <div class="gx-card ohmx">
    ${tag("#7a4fd1", "4 · " + L("Putting them together", "Juntándolo todo"))}
    <h3>${L("The Ohm Explorer: change one, watch the others", "El Explorador de Ohm: cambia uno y mira los demás")}</h3>
    <p>${L("George Ohm discovered that the three are linked by one rule: <b>V = I × R</b>. In words: <i>voltage = current × resistance</i>. Pick what you want to <b>find</b>, set the other two, and watch the circuit and the numbers.",
      "George Ohm descubrió que las tres están unidas por una regla: <b>V = I × R</b>. En palabras: <i>voltaje = corriente × resistencia</i>. Elige lo que quieres <b>hallar</b>, ajusta las otras dos y mira el circuito y los números.")}</p>
    <div class="ohmx__modes" id="ohmModes" role="group" aria-label="${L("What do you want to find?", "¿Qué quieres hallar?")}">
      <button type="button" data-m="I" aria-pressed="true">${L("Find the current I", "Hallar la corriente I")}</button>
      <button type="button" data-m="V" aria-pressed="false">${L("Find the voltage V", "Hallar el voltaje V")}</button>
      <button type="button" data-m="R" aria-pressed="false">${L("Find the resistance R", "Hallar la resistencia R")}</button>
    </div>
    <div class="ohmx__row">
      <div>${cv(L("The Ohm Explorer circuit.", "El circuito del Explorador de Ohm."))}
        <div class="ohmx__bars" id="ohmBars"></div></div>
      <div>
        <div class="ohmx__eq" id="ohmEq" aria-live="polite"></div>
        <div class="ohmx__tri" id="ohmTri" aria-hidden="true"></div>
        <div id="ohmCtl"></div>
        <div class="ohmx__chg" id="ohmBtns"></div>
        <p class="ohmx__say" id="ohmSay" aria-live="polite"></p>
      </div>
    </div>
    <p><b>${L("Real-life presets", "Ejemplos de la vida real")}</b></p>
    <div class="ohmx__chg" id="ohmPre"></div>
  </div>

  <div class="gx-card ohmx">
    ${tag("#2f7dd1", L("How to calculate", "Cómo calcular"))}
    <h3>${L("Four steps, every time", "Cuatro pasos, siempre")}</h3>
    <ol class="ohmx__how"><li><b>${L("Write the formula", "Escribe la fórmula")}</b> ${L("(rearranged for what you want).", "(despejada para lo que buscas).")}</li><li><b>${L("Substitute", "Sustituye")}</b> ${L("the numbers.", "los números.")}</li><li><b>${L("Calculate.", "Calcula.")}</b></li><li><b>${L("Write the unit", "Escribe la unidad")}</b> (A, V ${L("or", "o")} Ω).</li></ol>
    <div class="gx-table-wrap"><table class="gx-table"><thead><tr><th>${L("Find", "Hallar")}</th><th>${L("Formula", "Fórmula")}</th><th>${L("Worked example", "Ejemplo resuelto")}</th></tr></thead><tbody>
      <tr><th scope="row" style="color:${C.I}">${L("Current", "Corriente")}</th><td>I = V ÷ R</td><td>${L("A 6 V cell, 3 Ω bulb:", "Pila de 6 V, bombilla de 3 Ω:")} I = 6 ÷ 3 = <b>2 A</b></td></tr>
      <tr><th scope="row" style="color:${C.V}">${L("Voltage", "Voltaje")}</th><td>V = I × R</td><td>${L("4 A through 2 Ω:", "4 A por 2 Ω:")} V = 4 × 2 = <b>8 V</b></td></tr>
      <tr><th scope="row" style="color:${C.R}">${L("Resistance", "Resistencia")}</th><td>R = V ÷ I</td><td>${L("12 V and 4 A:", "12 V y 4 A:")} R = 12 ÷ 4 = <b>3 Ω</b></td></tr>
    </tbody></table></div>
    <p class="ohmx__tip">${L("Memory trick: draw a triangle with V on top and I, R below. Cover the one you want: what is left is the calculation.", "Truco: dibuja un triángulo con V arriba e I, R abajo. Tapa lo que buscas: lo que queda es la operación.")}</p>
  </div>`;

  /* ---- three single-idea cards ---- */
  const cards = [["#ohmI", "I"], ["#ohmV", "V"], ["#ohmR", "R"]]; const mst = { V: 6, R: 4, I: 2, hl: "", phase: 0, count: 0, dt: 0 };
  const sI = { V: 6, R: 3, I: 2, hl: "I", phase: 0 }, sV = { V: 6, R: 3, I: 2, hl: "V", phase: 0 }, sR = { V: 6, R: 4, I: 1.5, hl: "R", phase: 0 };
  mini($("#ohmI canvas"), sI); mini($("#ohmV canvas"), sV); mini($("#ohmR canvas"), sR);
  $("#ohmIs").addEventListener("input", e => { sI.I = +e.target.value; $("#ohmIv").textContent = fmt(sI.I) + " A"; });
  $("#ohmVs").addEventListener("input", e => { sV.V = +e.target.value; sV.I = sV.V / sV.R; $("#ohmVv").textContent = fmt(sV.V) + " V"; });
  const setR = v => { sR.R = clamp(v, 1, 24); sR.I = 6 / sR.R; $("#ohmRs").value = sR.R; $("#ohmRv").textContent = fmt(sR.R) + " Ω"; };
  $("#ohmRs").addEventListener("input", e => setR(+e.target.value)); setR(4);
  $("#ohmRs").addEventListener("input", () => {}); /* keeps a plain listener for assistive tech */
  const CH = [
    [L("Longer wire", "Cable más largo"), v => v * 2, 1, L("A longer wire: more atoms to bump into. Resistance goes UP.", "Un cable más largo: más átomos con los que chocar. La resistencia SUBE.")],
    [L("Thicker wire", "Cable más grueso"), v => v / 2, 0, L("A thicker wire is a wider corridor. Resistance goes DOWN.", "Un cable más grueso es un pasillo más ancho. La resistencia BAJA.")],
    [L("Add a bulb in series", "Añadir una bombilla en serie"), v => v + 3, 1, L("Another bulb in the same loop: the current must get through both. Resistance goes UP.", "Otra bombilla en el mismo lazo: la corriente debe pasar por las dos. La resistencia SUBE.")],
    [L("Add a bulb in parallel", "Añadir una bombilla en paralelo"), v => v / 2, 0, L("A second path for the current. Overall resistance goes DOWN.", "Un segundo camino para la corriente. La resistencia total BAJA.")],
    [L("Turn a dimmer down", "Bajar un regulador de luz"), v => v + 4, 1, L("A dimmer switch is a variable resistor. Turned down = more resistance = dimmer bulb.", "Un regulador es una resistencia variable. Bajado = más resistencia = bombilla más tenue.")],
    [L("Swap iron for copper", "Cambiar hierro por cobre"), v => v / 2, 0, L("Copper is a better conductor than iron, so its resistance is lower.", "El cobre conduce mejor que el hierro, así que su resistencia es menor.")]
  ];
  $("#ohmChg").innerHTML = CH.map((c, i) => `<button type="button" class="btn btn--ghost" data-i="${i}">${c[2] ? "▲" : "▼"} ${c[0]}</button>`).join("");
  $$("#ohmChg button").forEach(b => b.addEventListener("click", () => { const c = CH[+b.dataset.i]; popIt(b); setR(c[1](sR.R)); $("#ohmChgFb").innerHTML = c[3] + " " + L("Now R = ", "Ahora R = ") + `<b>${fmt(sR.R)} Ω</b>.`; }));

  quick($("#ohmQuick"), [
    { q: L("What does a bigger voltage do to the electrons?", "¿Qué hace un voltaje mayor a los electrones?"), o: [L("Pushes them harder", "Los empuja con más fuerza"), L("Slows them down", "Los frena"), L("Takes them out of the wire", "Los saca del cable")], why: L("Voltage is the push.", "El voltaje es el empujón.") },
    { q: L("Which letter and unit go with current?", "¿Qué letra y unidad corresponden a la corriente?"), o: ["I, A (amp)", "V, V (volt)", "R, Ω (ohm)"], why: L("Current is I, measured in amps.", "La corriente es I, se mide en amperios.") },
    { q: L("A thinner wire is added to the circuit. What happens to resistance?", "Se pone un cable más fino en el circuito. ¿Qué pasa con la resistencia?"), o: [L("It goes up", "Sube"), L("It goes down", "Baja"), L("Nothing", "Nada")], why: L("A thin wire is a narrow corridor, so there is more resistance.", "Un cable fino es un pasillo estrecho: hay más resistencia.") }
  ], () => { $("#ohmQuickDone").innerHTML = `<b>${L("All three right: you are ready for the formula.", "Las tres bien: ya puedes con la fórmula.")}</b>`; });

  /* ---- the Ohm Explorer ---- */
  const S = { V: 6, R: 3, I: 2, hl: "", mode: "I", phase: 0, count: 0, dt: 0 }; let prev = null; const tried = new Set(["I"]);
  const LIM = { V: [1, 12, 1], I: [0.5, 6, 0.5], R: [1, 24, 1] }, NM = { V: L("voltage", "voltaje"), I: L("current", "corriente"), R: L("resistance", "resistencia") }, UN = { V: "V", I: "A", R: "Ω" };
  const recompute = () => { if (S.mode === "I") S.I = S.V / S.R; else if (S.mode === "V") S.V = S.I * S.R; else S.R = S.V / S.I; };
  const inputs = () => ["V", "I", "R"].filter(k => k !== S.mode);
  function say() {
    const o = S.mode, a = prev; if (!a) { $("#ohmSay").textContent = ""; return; }
    const ch = inputs().find(k => Math.abs(S[k] - a[k]) > 1e-9), d = S[o] - a[o]; if (!ch) return;
    const up = S[ch] > a[ch], oup = d > 1e-9, same = Math.abs(d) < 1e-9;
    const rel = o === "I" ? (ch === "V" ? (up ? L("more push", "más empuje") : L("less push", "menos empuje")) : (up ? L("more resistance", "más resistencia") : L("less resistance", "menos resistencia"))) : "";
    $("#ohmSay").innerHTML = same ? "" : `${NM[ch]} ${up ? L("went up", "subió") : L("went down", "bajó")} (${fmt(a[ch])} → ${fmt(S[ch])} ${UN[ch]}) ${L("so the", "así que")} ${NM[o]} ${oup ? L("went up", "subió") : L("went down", "bajó")} (${fmt(a[o])} → ${fmt(S[o])} ${UN[o]}).`;
  }
  function draw() {
    const o = S.mode, f = k => `<span class="ohmx__n${k === o ? " ohmx__n--out" : ""}" style="color:${C[k]}">${fmt(S[k])}<small> ${UN[k]}</small></span>`;
    $("#ohmEq").innerHTML = `${f("V")}<span class="ohmx__op">=</span>${f("I")}<span class="ohmx__op">×</span>${f("R")}<div class="ohmx__eqlab"><span style="color:${C.V}">${L("voltage", "voltaje")}</span><span></span><span style="color:${C.I}">${L("current", "corriente")}</span><span></span><span style="color:${C.R}">${L("resistance", "resistencia")}</span></div>`;
    const MX = { V: 40, I: 6, R: 24 };
    $("#ohmBars").innerHTML = ["V", "I", "R"].map(k => `<div class="ohmx__bar"><span style="color:${C[k]}">${k}</span><i><b style="width:${clamp(S[k] / MX[k] * 100, 3, 100)}%;background:${C[k]}"></b></i><em>${fmt(S[k])} ${UN[k]}</em></div>`).join("");
    const t = S.mode === "I" ? "I = V ÷ R" : S.mode === "V" ? "V = I × R" : "R = V ÷ I", w = S.mode === "I" ? `${fmt(S.V)} ÷ ${fmt(S.R)}` : S.mode === "V" ? `${fmt(S.I)} × ${fmt(S.R)}` : `${fmt(S.V)} ÷ ${fmt(S.I)}`;
    $("#ohmTri").innerHTML = `<b>${t}</b> → ${w} = <b style="color:${C[S.mode]}">${fmt(S[S.mode])} ${UN[S.mode]}</b>`;
  }
  function controls() {
    $("#ohmCtl").innerHTML = inputs().map(k => `<label class="sl">${L("Set the", "Ajusta el/la")} ${NM[k]} (${k}): <b style="color:${C[k]}" id="ohmo_${k}">${fmt(S[k])} ${UN[k]}</b><input type="range" data-k="${k}" min="${LIM[k][0]}" max="${k === "R" && S.mode === "V" ? 10 : LIM[k][1]}" step="${LIM[k][2]}" value="${S[k]}" aria-label="${NM[k]} (${UN[k]})"></label>`).join("");
    $$("#ohmCtl input").forEach(inp => inp.addEventListener("input", e => { const k = e.target.dataset.k; prev = { ...S }; S[k] = +e.target.value; $("#ohmo_" + k).textContent = fmt(S[k]) + " " + UN[k]; recompute(); S.I = clamp(S.I, 0, 40); sync(); say(); }));
    $("#ohmBtns").innerHTML = S.mode !== "R" ? CH.slice(0, 4).map((c, i) => `<button type="button" class="btn btn--ghost" data-i="${i}">${c[2] ? "▲R" : "▼R"} ${c[0]}</button>`).join("") : "";
    $$("#ohmBtns button").forEach(b => b.addEventListener("click", () => { const c = CH[+b.dataset.i]; popIt(b); prev = { ...S }; S.R = clamp(Math.round(c[1](S.R)), 1, 24); if (S.mode === "I") S.I = S.V / S.R; else S.V = S.I * S.R; controls2(); sync(); say(); $("#ohmSay").innerHTML += " " + c[3]; }));
  }
  const controls2 = () => { $$("#ohmCtl input").forEach(inp => { const k = inp.dataset.k; inp.value = S[k]; $("#ohmo_" + k).textContent = fmt(S[k]) + " " + UN[k]; }); };
  function sync() { draw(); if (S.mode === "R") S.I = clamp(S.I, 0.5, 6); if (tried.size >= 3 && S.moved) award("ohmx"); }
  $$("#ohmModes button").forEach(b => b.addEventListener("click", () => {
    $$("#ohmModes button").forEach(x => x.setAttribute("aria-pressed", x === b ? "true" : "false")); S.mode = b.dataset.m; tried.add(S.mode); S.moved = true;
    if (S.mode === "R") { S.V = clamp(S.V, 1, 12); S.I = clamp(Math.round((+S.I || 2) * 2) / 2, 0.5, 6); } if (S.mode === "V") { S.I = clamp(Math.round((+S.I || 2) * 2) / 2, 0.5, 6); S.R = clamp(S.R, 1, 10); }
    if (S.mode === "I") { S.V = clamp(S.V, 1, 12); S.R = clamp(S.R, 1, 24); }
    prev = null; recompute(); S.R = clamp(S.R, 1, 24); controls(); sync(); $("#ohmSay").textContent = ""; burstOn($("#ohmModes"));
  }));
  const PRE = [[L("Torch bulb", "Bombilla de linterna"), 3, 10], [L("Bike lamp", "Luz de bici"), 6, 12], [L("Phone charger line", "Cable del cargador"), 5, 10], [L("Car headlight", "Faro de coche"), 12, 3]];
  $("#ohmPre").innerHTML = PRE.map((p, i) => `<button type="button" class="btn btn--ghost" data-i="${i}">${p[0]} · ${p[1]} V, ${p[2]} Ω</button>`).join("");
  $$("#ohmPre button").forEach(b => b.addEventListener("click", () => { const p = PRE[+b.dataset.i]; popIt(b); $$("#ohmModes button")[0].click(); prev = { ...S }; S.V = p[1]; S.R = p[2]; S.I = S.V / S.R; controls(); sync(); $("#ohmSay").textContent = `${p[0]}: ${p[1]} V ÷ ${p[2]} Ω = ${fmt(S.I)} A.`; }));
  S.moved = false; recompute(); controls(); draw(); mini($("#ohmModes").parentElement.querySelector("canvas"), S);
}
