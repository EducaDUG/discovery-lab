/* Critter Island - adaptations, extinction, basic needs and camera-trap science. */
import { getLang } from "../../../../engine/i18n.js?v=10";
import { speakerButton } from "../../../../engine/accessibility.js?v=21";
import { sfx, muteButton } from "../../../../engine/game/audio.js?v=29";
import { loadThree, initScene } from "./ci-scene.js?v=1";

const L = (en, es) => (getLang() === "es" ? es : en);
const reduced = () => { const a = document.documentElement.getAttribute("data-reduced-motion"); return a === "on" || (a !== "off" && matchMedia("(prefers-reduced-motion: reduce)").matches); };
const MISSIONS = () => [["build", "🐾", L("Adapt", "Adáptate")], ["dig", "🦖", L("Extinct", "Extinción")], ["needs", "🐢", L("Basic needs", "Necesidades")], ["trap", "📷", L("Scientists", "Científicos")]];
const RANKS = () => [[0, L("Island Visitor", "Visitante")], [50, L("Critter Carer", "Cuidador de animales")], [130, L("Field Scientist", "Científico de campo")], [210, L("Island Guardian", "Guardián de la isla")]];
/* the helpful choice for each place */
export const GOOD = { snow: { coat: "thick", colour: "white", feet: "wide" }, desert: { coat: "thin", colour: "sand", feet: "wide" }, forest: { coat: "thin", colour: "green", feet: "hoof" } };
const PARTS = () => [["coat", L("Coat", "Pelaje"), [["thick", "🧥 " + L("Thick fur, small ears", "Pelo grueso, orejas cortas")], ["thin", "👂 " + L("Thin fur, big ears", "Pelo fino, orejas grandes")]]], ["colour", L("Colour", "Color"), [["white", "⚪ " + L("White", "Blanco")], ["sand", "🟤 " + L("Sandy", "Arena")], ["green", "🟢 " + L("Green", "Verde")]]], ["feet", L("Feet", "Patas"), [["wide", "🐾 " + L("Wide pads", "Anchas")], ["webbed", "🦆 " + L("Webbed", "Palmeadas")], ["hoof", "🦶 " + L("Small grippy", "Pequeñas")]]]];
const PLACES = () => ({ snow: ["❄️", L("Snowy island", "Isla nevada"), L("Freezing cold, white snow, soft deep snow to walk on.", "Mucho frío, nieve blanca y blanda para caminar.")], desert: ["🏜️", L("Hot desert", "Desierto caluroso"), L("The snow is gone! Very hot, yellow, soft sand.", "¡Ya no hay nieve! Mucho calor, arena amarilla y blanda.")], forest: ["🌳", L("Green forest", "Bosque verde"), L("Rain came. Mild, green, roots and branches to grip.", "Llegó la lluvia. Templado, verde, raíces y ramas para agarrarse.")] });
const ORDER = ["snow", "desert", "forest"];
const FACTS = () => [[L("Lays eggs", "Pone huevos"), "b"], [L("Walks on two legs", "Camina sobre dos patas"), "b"], [L("Is alive today", "Vive hoy"), "bird"], [L("Is extinct", "Está extinto"), "dino"], [L("Has a beak and no teeth", "Tiene pico y no dientes"), "bird"], [L("Had a mouth full of teeth", "Tenía la boca llena de dientes"), "dino"]];
const CASES = () => [["water", L("The pool dried up.", "La charca se ha secado.")], ["food", L("The sea grass has gone.", "Las plantas se han acabado.")], ["shelter", L("The rocks were taken away.", "Se han llevado las rocas.")]];
const NEEDS = () => [["food", "🌿", L("Food", "Comida")], ["water", "💧", L("Water", "Agua")], ["shelter", "⛰️", L("Shelter", "Refugio")], ["space", "🚧", L("Safe space", "Espacio seguro")]];

export function mkSim(host, api) {
  const st = api.state;
  st.explored ??= {}; st.xp ??= 0; st.done ??= {}; st.m ??= "build"; st.lv ??= 0; st.parts ??= { coat: "thin", colour: "green", feet: "hoof" }; st.herd ??= 3; st.dq ??= 0; st.fi ??= 0; st.ci ??= 0; st.fixed ??= false; st.shots ??= 0; st.tq ??= 0;
  const root = document.createElement("div"); root.className = "ci";
  root.innerHTML = `
    <div class="ci-top"><div class="ci-rank"><span aria-hidden="true">🐾</span><div><b id="rname"></b><div class="ci-bar"><i id="xpbar"></i></div><small id="xp"></small></div></div><div class="ci-jobs ci-quests" id="quests" role="group" aria-label="${L("Missions", "Misiones")}"></div><span id="mute"></span></div>
    <div class="ci-game">
      <div><div class="ci-view" id="view"><div class="ci-badge" id="badge"></div></div></div>
      <div class="ci-side"><div class="ci-coach" id="coach" role="status" aria-live="polite"><span aria-hidden="true">🧭</span><span id="say"></span></div><div class="ci-panel" id="panel"></div></div>
    </div>`;
  host.append(root);
  const q = s => root.querySelector(s), view = q("#view"), panel = q("#panel"), coach = q("#coach");
  coach.append(speakerButton(() => q("#say").textContent)); q("#mute").append(muteButton(getLang()));
  let scene = null, saveT = 0, walk = 0;
  const save = () => { clearTimeout(saveT); saveT = setTimeout(() => api.save(), 200); };
  const say = (t, k = "") => { q("#say").textContent = t; coach.className = "ci-coach " + k; };
  const rankOf = () => RANKS().reduce((r, x, i) => st.xp >= x[0] ? i : r, 0);
  const top = () => { const r = rankOf(), RK = RANKS(), a = RK[r][0], b = RK[r + 1] ? RK[r + 1][0] : a; q("#rname").textContent = RK[r][1]; q("#xp").textContent = `⭐ ${st.xp} XP`; q("#xpbar").style.width = (RK[r + 1] ? (st.xp - a) / (b - a) * 100 : 100) + "%";
    q("#quests").innerHTML = MISSIONS().map(([id, ic, n]) => `<button type="button" data-q="${id}" aria-pressed="${id === st.m}">${ic} ${n}${st.done[id] ? " ✅" : ""}</button>`).join(""); };
  const gain = n => { const b = rankOf(); st.xp += n; sfx.play("correct", { streak: b + 1 }); const p = document.createElement("div"); p.className = "ci-pop"; p.textContent = `+${n} XP ⭐`; view.append(p); setTimeout(() => p.remove(), 1300); if (rankOf() > b) sfx.play("levelup"); top(); save(); };
  const nope = (b, msg) => { sfx.play("wrong"); if (b) { b.disabled = true; b.classList.add("no"); } say("💡 " + msg, "bad"); };
  const doneM = (id, msg) => { if (st.done[id]) return; st.done[id] = true; st.explored[id] = true; gain(30); say("🎉 " + msg, "good"); render(); if (MISSIONS().every(m => st.done[m[0]])) setTimeout(finish, 1800); };
  const choices = (arr, attr) => `<div class="ci-choices">${arr.map(([v, t]) => `<button type="button" data-${attr}="${v}">${t}</button>`).join("")}</div>`;
  const on = (attr, fn) => panel.querySelectorAll(`[data-${attr}]`).forEach(b => b.onclick = () => fn(b.dataset[attr], b));

  function world() {
    const m = st.m, env = ORDER[Math.min(st.lv, 2)], c = CASES()[st.ci];
    const need = m === "needs" && c && !st.fixed ? { [c[0]]: false } : {};
    const turtles = m === "needs" && c && !st.fixed ? 3 : 8;
    scene?.set({ view: m, env, parts: { ...st.parts }, herd: st.herd, need, turtles, walk });
    q("#badge").textContent = m === "build" ? `${PLACES()[env][0]} ${PLACES()[env][1]} · 🐾 × ${st.herd}` : m === "needs" ? `🐢 × ${turtles}` : m === "dig" ? "🦖 " + L("Dinosaur", "Dinosaurio") + "  ·  🐤 " + L("Bird", "Ave") : `📷 ${st.shots}/5`;
  }
  /* camera trap: a turtle crosses again and again; snap it between the yellow lines (no penalty for missing) */
  const timer = setInterval(() => { if (st.m !== "trap" || !scene) return; walk = (walk + (reduced() ? .008 : .016)) % 1; scene.set({ walk }); const b = panel.querySelector("#snap"); b?.classList.toggle("on", walk > .36 && walk < .64); }, 60);
  function snap() { if (st.shots >= 5) return; if (walk > .36 && walk < .64) { st.shots++; st.explored.photo = true; gain(4); walk = .7; const f = document.createElement("div"); f.className = "ci-flash"; if (!reduced()) { view.append(f); setTimeout(() => f.remove(), 350); } world(); render(); } else say(L("Wait until the turtle is between the yellow lines.", "Espera a que la tortuga esté entre las líneas amarillas.")); }

  function render() {
    top(); const m = st.m;
    if (m === "build") {
      const env = ORDER[st.lv], P = env && PLACES()[env];
      panel.innerHTML = env ? `<h3>${P[0]} ${P[1]}</h3><p>${P[2]} ${L("Choose the body features that would help here, then let many generations pass.", "Elige los rasgos que ayudarían aquí y deja pasar muchas generaciones.")}</p>${PARTS().map(([k, name, opts]) => `<p class="ci-lab">${name}</p><div class="ci-row">${opts.map(([v, t]) => `<button type="button" data-${k}="${v}" aria-pressed="${st.parts[k] === v}">${t}</button>`).join("")}</div>`).join("")}<p><button type="button" class="btn" id="live">⏩ ${L("Many generations later…", "Muchas generaciones después…")}</button></p>` : `<h3>🐾 ${L("Adapted!", "¡Adaptados!")}</h3><p class="ci-got">✅ ${L("An adaptation is a feature that helps an animal survive. When the place changes, the animals with helpful features have more babies.", "Una adaptación es un rasgo que ayuda a sobrevivir. Cuando el lugar cambia, los animales con rasgos útiles tienen más crías.")}</p>`;
      for (const k of ["coat", "colour", "feet"]) on(k, v => { st.parts[k] = v; st.explored[k] = true; sfx.play("click"); world(); render(); save(); });
      panel.querySelector("#live")?.addEventListener("click", () => {
        const good = Object.entries(GOOD[env]).filter(([k, v]) => st.parts[k] === v).map(x => x[0]);
        if (good.length < 3) { st.herd = Math.max(1, good.length); world(); const bad = PARTS().find(p => !good.includes(p[0])); return nope(null, L(`Only ${good.length} of 3 features help here, so the group shrank. Look again at: ${bad[1]}.`, `Solo ${good.length} de 3 rasgos ayudan aquí y el grupo se redujo. Revisa: ${bad[1]}.`)); }
        st.herd = 8; st.explored["a_" + env] = true; gain(10); st.lv++; world(); render();
        if (st.lv >= 3) doneM("build", L("Your critters adapted to three worlds.", "Tus animales se adaptaron a tres mundos.")); else say(L("The group grew! Now the island is changing…", "¡El grupo creció! Ahora la isla está cambiando…"), "good");
      });
    }
    if (m === "dig") {
      const F = FACTS(), f = F[st.fi];
      let h = `<h3>🦖 ${L("Extinct and living", "Extintos y vivos")}</h3>`;
      if (st.dq === 0) h += `<p><b>${L("A big dinosaur like this is extinct. What does that mean?", "Un dinosaurio así está extinto. ¿Qué significa?")}</b></p>${choices([["a", L("It is asleep for the winter", "Está dormido por el invierno")], ["b", L("There are none left alive anywhere", "No queda ninguno vivo en ningún sitio")], ["c", L("It moved to another country", "Se mudó a otro país")]], "x")}`;
      else if (st.dq === 1) h += `<p><b>${L("About 66 million years ago a giant rock hit Earth. Dust blocked the sunlight. Why did many dinosaurs die out?", "Hace unos 66 millones de años una roca gigante golpeó la Tierra. El polvo tapó el Sol. ¿Por qué se extinguieron muchos dinosaurios?")}</b></p>${choices([["a", L("Plants and food became scarce too fast", "Las plantas y la comida escasearon de golpe")], ["b", L("They decided to stop living there", "Decidieron dejar de vivir allí")]], "y")}`;
      else if (f) h += `<p>${L("Compare the dinosaur with a bird, its living relative. Who does this describe?", "Compara el dinosaurio con un ave, su pariente vivo. ¿A quién describe?")}</p><p class="ci-big">${f[0]}</p>${choices([["dino", "🦖 " + L("Dinosaur", "Dinosaurio")], ["b", "🤝 " + L("Both", "Los dos")], ["bird", "🐤 " + L("Bird", "Ave")]], "f")}<p>${st.fi + 1} / ${F.length}</p>`;
      else h += `<p class="ci-got">✅ ${L("Extinct means gone for ever. Birds are living relatives of some dinosaurs.", "Extinto significa que ya no existe. Las aves son parientes vivos de algunos dinosaurios.")}</p>`;
      panel.innerHTML = h;
      on("x", (v, b) => { if (v !== "b") return nope(b, L("Extinct is much more final than that.", "Extinto es mucho más definitivo.")); st.dq = 1; st.explored.extinct = true; gain(5); render(); });
      on("y", (v, b) => { if (v !== "a") return nope(b, L("Think: what do animals need every day?", "Piensa: ¿qué necesitan los animales cada día?")); st.dq = 2; gain(5); render(); say(L("A fast change can be too much.", "Un cambio rápido puede ser demasiado."), "good"); });
      on("f", (v, b) => { if (v !== f[1]) return nope(b, L("Look at both models again.", "Mira otra vez los dos modelos.")); st.fi++; st.explored.compare = true; gain(4); render(); if (st.fi >= F.length) doneM("dig", L("You compared an extinct animal with a living one.", "Has comparado un animal extinto con uno vivo.")); });
    }
    if (m === "needs") {
      const c = CASES()[st.ci], N = NEEDS();
      panel.innerHTML = `<h3>🐢 ${L("Basic needs", "Necesidades básicas")}</h3>${c ? (!st.fixed ? `<p>${L("These turtles are endangered: only a few are left.", "Estas tortugas están en peligro: quedan muy pocas.")}</p><p class="ci-big">${c[1]}</p><p><b>${L("Look at the beach. Which need is missing? Put it back.", "Mira la playa. ¿Qué necesidad falta? Devuélvela.")}</b></p><div class="ci-row">${N.map(x => `<button type="button" data-n="${x[0]}">${x[1]} ${x[2]}</button>`).join("")}</div><p>${st.ci + 1} / 3</p>` : `<p class="ci-got">✅ ${L("The turtles came back.", "Las tortugas han vuelto.")}</p><button type="button" class="btn" id="nx">➡️ ${L("Next problem", "Siguiente problema")}</button>`) : `<p class="ci-got">✅ ${L("Animals need food, water, shelter and safe space. Without them their numbers fall.", "Los animales necesitan comida, agua, refugio y espacio seguro. Sin ellos quedan menos.")}</p>`}`;
      on("n", (v, b) => { if (v !== c[0]) return nope(b, L("That one is still there. Compare the beach and the clue.", "Eso sigue ahí. Compara la playa con la pista.")); st.fixed = true; st.explored["n_" + v] = true; gain(8); world(); render(); });
      panel.querySelector("#nx")?.addEventListener("click", () => { st.ci++; st.fixed = false; world(); render(); save(); if (st.ci >= 3) doneM("needs", L("You gave the turtles what they need.", "Has dado a las tortugas lo que necesitan.")); });
    }
    if (m === "trap") {
      let h = `<h3>📷 ${L("Study them like a scientist", "Estúdialas como un científico")}</h3>`;
      if (st.shots < 5) h += `<p>${L("Scientists use camera traps so they do not disturb animals. Snap 5 photos while the turtle is between the yellow lines.", "Los científicos usan cámaras trampa para no molestar. Haz 5 fotos cuando la tortuga esté entre las líneas amarillas.")}</p><button type="button" class="btn" id="snap">📸 ${L("Snap!", "¡Foto!")}</button><p class="ci-got">${"🐢".repeat(st.shots) || "…"} ${st.shots}/5</p>`;
      else if (st.tq === 0) h += `<p>📊 ${L("Turtle count", "Recuento de tortugas")}:</p><p>${L("Last year", "Año pasado")}: 🐢🐢🐢🐢🐢🐢🐢🐢 8<br>${L("This year", "Este año")}: 🐢🐢🐢🐢🐢 5</p><p><b>${L("What does the data show?", "¿Qué muestran los datos?")}</b></p>${choices([["a", L("There are fewer turtles now", "Ahora hay menos tortugas")], ["b", L("There are more turtles now", "Ahora hay más tortugas")]], "d")}`;
      else if (st.tq === 1) h += `<p><b>${L("What should the scientists do next?", "¿Qué deberían hacer ahora?")}</b></p>${choices([["a", L("Take the turtles home as pets", "Llevarse las tortugas como mascotas")], ["b", L("Find out what is missing and protect the beach", "Averiguar qué falta y proteger la playa")]], "e")}`;
      else h += `<p class="ci-got">✅ ${L("Scientists count, photograph and track endangered animals so they can help.", "Los científicos cuentan, fotografían y siguen a los animales en peligro para ayudarlos.")}</p>`;
      panel.innerHTML = h;
      panel.querySelector("#snap")?.addEventListener("click", snap);
      on("d", (v, b) => { if (v !== "a") return nope(b, L("Count the turtles in each row.", "Cuenta las tortugas de cada fila.")); st.tq = 1; gain(5); render(); });
      on("e", (v, b) => { if (v !== "b") return nope(b, L("Would that help the wild turtles?", "¿Ayudaría eso a las tortugas salvajes?")); st.tq = 2; gain(5); doneM("trap", L("You worked like a field scientist.", "Has trabajado como un científico de campo.")); });
    }
  }
  function finish() {
    if (view.querySelector(".ci-fin")) return; const f = document.createElement("div"); f.className = "ci-fin";
    f.innerHTML = `<div><span>🏅</span><h3>${L("The island is thriving!", "¡La isla está llena de vida!")}</h3><p>${RANKS()[rankOf()][1]} · ⭐ ${st.xp} XP</p><p>${L("Animals survive with the right features and the things they need. Now do the quiz below!", "Los animales sobreviven con los rasgos adecuados y lo que necesitan. ¡Ahora haz el quiz!")}</p><button type="button" class="btn">${L("Keep exploring", "Seguir explorando")}</button></div>`;
    f.querySelector("button").onclick = () => f.remove(); view.append(f); sfx.play("levelup");
  }
  const go = id => { st.m = id; view.querySelector(".ci-fin")?.remove(); world(); render(); save();
    say({ build: L("Build a critter that can live here.", "Crea un animal que pueda vivir aquí."), dig: L("Meet an extinct animal and a living one.", "Conoce un animal extinto y uno vivo."), needs: L("Something is missing. Find it.", "Falta algo. Encuéntralo."), trap: L("Count without disturbing.", "Cuenta sin molestar.") }[id]); };
  q("#quests").onclick = e => { const b = e.target.closest("[data-q]"); if (b) go(b.dataset.q); };
  render(); say(L("Sailing to the island…", "Navegando hacia la isla…"));
  loadThree().then(ok => { scene = ok ? initScene(view, { reduced }) : null; if (!scene) view.classList.add("flat"); window.__ci = { st, scene, go, snap, at: v => { walk = v; } }; go(st.m); });
}
