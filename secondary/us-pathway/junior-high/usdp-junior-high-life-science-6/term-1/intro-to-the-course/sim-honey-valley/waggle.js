/* "Waggle Dance": decode a honey bee's dance, then fly to the flowers. The code IS the game. */
import { getLang } from "../../../../../../../engine/i18n.js?v=10";
import { fmtDistanceKm } from "../../../../../../../engine/locale.js";
import { sfx, muteButton } from "../../../../../../../engine/game/audio.js?v=22";
import { createStage } from "./scene.js?v=4";
const L = (en, es) => getLang() === "es" ? es : en;

export function mountWaggle(host, sim) {
  host.innerHTML = `<div class="hv-shell hv-panel" style="margin-top:6px"><h3>${L("Bonus game: Waggle Dance", "Juego extra: la danza del meneo")}</h3>
    <p>${L("A forager has found flowers. Read her dance, then fly there. Up on the comb means towards the sun. The longer she waggles, the further it is.", "Una pecoreadora ha encontrado flores. Lee su danza y vuela hasta ellas. Arriba en el panal significa hacia el sol. Cuanto más dura el meneo, más lejos están.")}</p>
    <div class="hv-row"><button type="button" class="hv-btn" data-game-play>${L("Play", "Jugar")}</button><span>${L("Optional: it is not marked.", "Opcional: no puntúa.")}</span></div></div>`;
  host.querySelector("button").addEventListener("click", () => run(host, sim));
}

function run(host, sim) {
  host.innerHTML = `<div class="hv-shell"><div class="hv-main"><div class="hv-stage" data-s></div><div class="hv-panel" data-p></div></div></div>`;
  const box = host.querySelector("[data-s]"), p = host.querySelector("[data-p]");
  const st = createStage(box);
  const hud = document.createElement("div"); hud.className = "hv-hud"; box.append(muteButton(getLang()), hud);
  let round = 0, score = 0, target;
  const DIRS = [40, -90, 135, -35, 180, 90, -140, 0];
  function ask() {
    round++;
    const deg = DIRS[Math.floor(Math.random() * DIRS.length)], km = [0.5, 1, 1.5, 2, 2.5, 3][Math.floor(Math.random() * 6)];
    target = { deg, km, a: deg * Math.PI / 180, d: km };
    st?.danceWorld().dance(target.a, km, (s, on) => { const c = hud.querySelector("[data-clock]"); if (c) c.textContent = `⏱ ${L("waggle", "meneo")} ${s.toFixed(1)} s${on ? "" : " ✔"}`; });
    hud.innerHTML = `<span class="hv-chip" data-clock></span><span class="hv-chip">${L("Flower", "Flor")} ${round}/5</span><span class="hv-chip">${L("Score", "Puntos")} ${score}</span><span class="hv-chip">▲ ${L("sun", "sol")}</span>`;
    const clue = st ? "" : `<p>${L(`The dance points ${deg}° from straight up and each waggle lasts ${km} s.`, `La danza apunta a ${deg}° desde la vertical y cada meneo dura ${km} s.`)}</p>`;
    p.innerHTML = `<h3>${L("Read the dance", "Lee la danza")}</h3>${clue}<p>${L("In this game, 1 second of waggling = 1 km.", "En este juego, 1 segundo de meneo = 1 km.")}</p>
      <label for="wg-a">${L("Direction from the sun", "Dirección respecto al sol")}: <output id="wg-ao"></output></label><input id="wg-a" type="range" min="-180" max="180" step="5" value="0">
      <div style="text-align:center"><svg width="96" height="96" viewBox="-50 -50 100 100" aria-hidden="true"><circle r="42" fill="none" stroke="#ffd678" stroke-width="3"/><text y="-30" text-anchor="middle" fill="#ffd678" font-size="11">☀</text><path id="wg-arrow" d="M0 -26 L9 6 L0 0 L-9 6Z" fill="#fff"/></svg></div>
      <label for="wg-d">${L("Distance", "Distancia")}: <output id="wg-do"></output></label><input id="wg-d" type="range" min="0.5" max="3" step="0.5" value="1">
      <button type="button" class="hv-btn">${L("Fly there", "Volar")}</button><div class="hv-msg" aria-live="polite"></div>`;
    const a = p.querySelector("#wg-a"), d = p.querySelector("#wg-d"), msg = p.querySelector(".hv-msg"), fly = p.querySelector("button");
    const paint = () => { const v = +a.value; p.querySelector("#wg-ao").textContent = v === 0 ? L("towards the sun", "hacia el sol") : `${Math.abs(v)}° ${v > 0 ? L("to the right", "a la derecha") : L("to the left", "a la izquierda")}`; p.querySelector("#wg-do").textContent = fmtDistanceKm(+d.value); p.querySelector("#wg-arrow").setAttribute("transform", `rotate(${v})`); };
    a.addEventListener("input", paint); d.addEventListener("input", paint); paint();
    fly.addEventListener("click", () => {
      fly.disabled = true; sfx.play("swap");
      const guess = { a: +a.value * Math.PI / 180, d: +d.value };
      const land = miss => {
        const pts = miss < 0.15 ? 100 : miss < 0.6 ? 60 : miss < 1.2 ? 30 : 10; score += pts; sfx.play(pts >= 60 ? "correct" : "wrong");
        msg.textContent = (pts === 100 ? L("Straight into the flowers!", "¡Directa a las flores!") : L(`You landed ${fmtDistanceKm(Math.round(miss * 10) / 10)} away. She meant ${target.deg === 180 ? "directly away from the sun" : Math.abs(target.deg) + "° " + (target.deg < 0 ? "left" : "right") + " of the sun"}, ${fmtDistanceKm(target.km)}.`, `Aterrizaste a ${fmtDistanceKm(Math.round(miss * 10) / 10)}. Quería decir ${target.deg === 180 ? "justo de espaldas al sol" : Math.abs(target.deg) + "° a la " + (target.deg < 0 ? "izquierda" : "derecha") + " del sol"}, ${fmtDistanceKm(target.km)}.`)) + ` +${pts}`;
        const b = document.createElement("button"); b.type = "button"; b.className = "hv-btn alt"; b.textContent = round < 5 ? L("Next dance", "Siguiente danza") : L("See result", "Ver resultado");
        b.addEventListener("click", () => round < 5 ? ask() : end()); p.append(b);
      };
      if (st) st.fieldWorld(target, guess, land);
      else { const x = o => [Math.sin(o.a) * o.d, Math.cos(o.a) * o.d], g = x(guess), t = x(target); land(Math.hypot(g[0] - t[0], g[1] - t[1])); }
    });
  }
  function end() {
    sfx.play("win"); if (score > (sim.state.waggleBest || 0)) { sim.state.waggleBest = score; sim.saveState(); }
    p.innerHTML = `<h3>${L("The hive is fed!", "¡La colmena tiene comida!")}</h3><p>${L(`You scored ${score} of 500. Best: ${sim.state.waggleBest || score}.`, `Has logrado ${score} de 500. Récord: ${sim.state.waggleBest || score}.`)}</p>`;
    const b = document.createElement("button"); b.type = "button"; b.className = "hv-btn"; b.textContent = L("Play again", "Jugar otra vez"); b.setAttribute("data-game-play", "");
    b.addEventListener("click", () => { st?.stop(); run(host, sim); }); p.append(b);
  }
  ask();
}
