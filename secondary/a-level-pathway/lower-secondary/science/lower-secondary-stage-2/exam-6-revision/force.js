/* Exam 6 revision: "Start from zero" blocks for Lesson 29 (force, mass and weight, springs) and Lesson 31 (pressure).
   For a student who has never met these ideas. All text uses L(en, es), so no dictionary entry is needed.
   Drawings only read state; reduced motion respected (no continuous animation is used). */
import { $, $$, popIt, L, shuffle, clamp } from "../../../../../../engine/revision-kit.js?v=19";

const fmt = n => { const r = Math.abs(n - Math.round(n)) < 1e-9 ? String(Math.round(n)) : (+n.toFixed(4)).toString(); return isES0() ? r.replace(".", ",") : r; };
const isES0 = () => document.documentElement.lang === "es";
const big = n => fmt(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, isES0() ? "." : ",");
const tag = (c, t) => `<span class="gx-tag" style="--c:${c}">${t}</span>`;
const CF = "#c43a52", CM = "#2f7dd1", CK = "#2f9e4f", CA = "#e08a1e";

function quick(host, qs, done) {
  let right = 0;
  host.innerHTML = qs.map((q, i) => { const o = shuffle(q.o.map((t, k) => [t, k === 0])); return `<div class="frx__q" data-i="${i}"><p><b>${q.q}</b></p><div class="frx__opts">${o.map(([t, ok]) => `<button type="button" class="btn btn--ghost" data-ok="${ok ? 1 : 0}">${t}</button>`).join("")}</div><p class="frx__fb" aria-live="polite"></p></div>`; }).join("");
  $$(".frx__q", host).forEach((box, i) => $$("button", box).forEach(b => b.addEventListener("click", () => {
    const ok = b.dataset.ok === "1"; popIt(b); b.classList.add(ok ? "frx__ok" : "frx__no");
    $(".frx__fb", box).innerHTML = ok ? `<b>${L("Yes!", "¡Sí!")}</b> ${qs[i].why}` : `<b>${L("Not quite.", "Casi.")}</b> ${qs[i].why}`;
    if (ok) { $$("button", box).forEach(x => x.disabled = true); if (++right === qs.length) done && done(); } else b.disabled = true;
  })));
}
function steps(host, items) { return `<ol class="frx__steps">${items.map(t => `<li>${t}</li>`).join("")}</ol>`; }

/* ============================================================ Lesson 29 */
export function buildForceIntro(award) {
  const host = $("#forceIntro"); if (!host) return;
  host.innerHTML = `
  <div class="gx-card frx frx--start">
    ${tag(CK, L("Start here: from zero", "Empieza aquí: desde cero"))}
    <h3>${L("Never studied forces? Begin here.", "¿Nunca has estudiado las fuerzas? Empieza aquí.")}</h3>
    <p>${L("Three ideas come first: <b>force</b>, <b>mass versus weight</b>, and how a <b>spring</b> stretches. Try each control: nothing can break.",
      "Primero van tres ideas: la <b>fuerza</b>, la <b>masa frente al peso</b> y cómo se estira un <b>muelle</b>. Prueba cada control: nada se puede romper.")}</p>
    ${steps(host, [L("Force", "Fuerza"), L("Mass and weight", "Masa y peso"), L("Springs and Hooke's law", "Muelles y ley de Hooke"), L("Calculate", "Calcula")])}
  </div>

  <div class="gx-card frx" id="frF">
    ${tag(CF, "1 · " + L("Force", "Fuerza"))}
    <h3>${L("A force is a push or a pull", "Una fuerza es un empujón o un tirón")}</h3>
    <svg class="frx__svg" viewBox="0 0 400 150" role="img" aria-label="${L("A crate being pushed along the floor by an arrow whose length shows the force", "Una caja empujada por una flecha cuya longitud muestra la fuerza")}"><rect width="400" height="150" fill="#eaf2fb"/><rect y="115" width="400" height="35" fill="#9aa7b4"/><g id="frFcrate"><rect x="120" y="60" width="64" height="55" rx="5" fill="#c98b4a" stroke="#7b4f23" stroke-width="3"/><path d="M120 60 L184 115 M184 60 L120 115" stroke="#7b4f23" stroke-width="2" opacity=".5"/></g><g id="frFarrow"></g></svg>
    <label class="frx__sl">${L("Push", "Empuje")}: <b id="frFv" style="color:${CF}">20 N</b><input type="range" id="frFs" min="0" max="50" step="5" value="20" aria-label="${L("Push force in newtons", "Fuerza de empuje en newtons")}"></label>
    <p id="frFsay" class="frx__say" aria-live="polite"></p>
    <p class="frx__key"><b style="color:${CF}">F</b> = ${L("force", "fuerza")} · ${L("unit: the <b>newton</b>, symbol <b>N</b> · measured with a <b>newton meter</b> (a spring balance). Lifting a small apple needs about <b>1 N</b>.", "unidad: el <b>newton</b>, símbolo <b>N</b> · se mide con un <b>dinamómetro</b>. Sostener una manzana pequeña requiere unos <b>1 N</b>.")}</p>
    <p>${L("A force can <b>start or stop</b> movement, <b>change direction</b>, or <b>change shape</b>. Bigger force, bigger effect.", "Una fuerza puede <b>iniciar o detener</b> el movimiento, <b>cambiar la dirección</b> o <b>cambiar la forma</b>. Más fuerza, más efecto.")}</p>
  </div>

  <div class="gx-card frx" id="frW">
    ${tag(CM, "2 · " + L("Mass and weight", "Masa y peso"))}
    <h3>${L("Mass stays. Weight changes.", "La masa se queda. El peso cambia.")}</h3>
    <p>${L("<b>Mass</b> is how much stuff (matter) is in an object, in <b>kilograms (kg)</b>. <b>Weight</b> is the pull of gravity on that mass, so it is a <b>force</b>, in <b>newtons (N)</b>. Gravity is stronger on some worlds, so the same mass can weigh more or less.",
      "La <b>masa</b> es cuánta materia hay en un objeto, en <b>kilogramos (kg)</b>. El <b>peso</b> es la atracción de la gravedad sobre esa masa, así que es una <b>fuerza</b>, en <b>newtons (N)</b>. La gravedad es más fuerte en unos mundos que en otros, así que la misma masa puede pesar más o menos.")}</p>
    <div class="frx__modes" id="frWplace" role="group" aria-label="${L("Choose a world", "Elige un mundo")}">
      <button type="button" data-g="10" aria-pressed="true">${L("Earth", "Tierra")} <small>g = 10</small></button>
      <button type="button" data-g="1.6" aria-pressed="false">${L("Moon", "Luna")} <small>g = 1.6</small></button>
      <button type="button" data-g="3.7" aria-pressed="false">${L("Mars", "Marte")} <small>g = 3.7</small></button>
      <button type="button" data-g="25" aria-pressed="false">${L("Jupiter", "Júpiter")} <small>g = 25</small></button>
    </div>
    <label class="frx__sl">${L("Mass", "Masa")}: <b id="frWm" style="color:${CM}">60 kg</b><input type="range" id="frWs" min="10" max="100" step="10" value="60" aria-label="${L("Mass in kilograms", "Masa en kilogramos")}"></label>
    <div class="frx__bars">
      <div class="frx__bar"><span>${L("Mass", "Masa")}</span><i><b id="frWmb" style="background:${CM}"></b></i><em id="frWmt"></em></div>
      <div class="frx__bar"><span>${L("Weight", "Peso")}</span><i><b id="frWwb" style="background:${CF}"></b></i><em id="frWwt"></em></div>
    </div>
    <p id="frWsay" class="frx__say" aria-live="polite"></p>
    <p class="frx__key"><b>g</b> = ${L("gravitational field strength (how strongly gravity pulls each kilogram), in <b>N/kg</b>. On Earth, g = 10 N/kg.", "intensidad del campo gravitatorio (cuánto tira la gravedad de cada kilogramo), en <b>N/kg</b>. En la Tierra, g = 10 N/kg.")}<br><b>${L("weight = mass × g", "peso = masa × g")}</b></p>
  </div>

  <div class="gx-card frx" id="frS">
    ${tag(CA, "3 · " + L("Springs and Hooke's law", "Muelles y ley de Hooke"))}
    <h3>${L("A spring stretches in proportion to the force", "Un muelle se estira en proporción a la fuerza")}</h3>
    <p>${L("Hang weights on a spring. The pull is the <b>force F</b>. How much longer the spring gets is the <b>extension e</b>. Double the force and the extension doubles: they are <b>directly proportional</b>. A stiffer spring stretches less for the same force. How stiff it is, is called the <b>spring constant k</b>.",
      "Cuelga pesas de un muelle. El tirón es la <b>fuerza F</b>. Lo que se alarga el muelle es la <b>extensión e</b>. Si doblas la fuerza, la extensión se dobla: son <b>directamente proporcionales</b>. Un muelle más rígido se estira menos con la misma fuerza. Su rigidez se llama <b>constante del muelle k</b>.")}</p>
    <div class="frx__modes" id="frSk" role="group" aria-label="${L("Choose a spring", "Elige un muelle")}">
      <button type="button" data-k="25" aria-pressed="false">${L("Soft spring", "Muelle blando")} <small>k = 25 N/m</small></button>
      <button type="button" data-k="50" aria-pressed="true">${L("Medium spring", "Muelle medio")} <small>k = 50 N/m</small></button>
      <button type="button" data-k="100" aria-pressed="false">${L("Stiff spring", "Muelle rígido")} <small>k = 100 N/m</small></button>
    </div>
    <div class="frx__row">
      <svg class="frx__svg frx__svg--tall" viewBox="0 0 220 300" role="img" aria-label="${L("A spring hanging from a bar with a weight; a ruler shows how far it stretches", "Un muelle colgado de una barra con una pesa; una regla muestra cuánto se estira")}"><rect width="220" height="300" fill="#f4f1e6"/><rect x="20" y="8" width="180" height="10" fill="#555"/><g id="frSruler"></g><path id="frSspring" fill="none" stroke="#2f7dd1" stroke-width="4"/><g id="frSmass"></g></svg>
      <div>
        <label class="frx__sl">${L("Force (weight hung on)", "Fuerza (peso colgado)")}: <b id="frSv" style="color:${CF}">4 N</b><input type="range" id="frSs" min="0" max="10" step="1" value="4" aria-label="${L("Force in newtons", "Fuerza en newtons")}"></label>
        <div class="frx__calc" id="frScalc" aria-live="polite"></div>
        <p id="frSsay" class="frx__say"></p>
      </div>
    </div>
    <p class="frx__key"><b>F = k × e</b> · <b style="color:${CF}">F</b> ${L("force (N)", "fuerza (N)")} · <b style="color:${CA}">k</b> ${L("spring constant (N/m): how many newtons to stretch it 1 metre", "constante del muelle (N/m): cuántos newtons hacen falta para estirarlo 1 metro")} · <b style="color:${CM}">e</b> ${L("extension (m): how much <b>longer</b> than its normal length", "extensión (m): cuánto <b>más largo</b> que su longitud normal")}.<br><small>${L("Past the <b>elastic limit</b> (here about 8 N) the spring is damaged and no longer springs back.", "Pasado el <b>límite elástico</b> (aquí unos 8 N) el muelle se estropea y ya no recupera su forma.")}</small></p>
  </div>

  <div class="gx-card frx">
    ${tag(CK, "4 · " + L("How to calculate", "Cómo calcular"))}
    <h3>${L("Four steps, every time", "Cuatro pasos, siempre")}</h3>
    <ol class="frx__how">
      <li>${L("<b>Write</b> what you know, with units.", "<b>Escribe</b> lo que sabes, con unidades.")}</li>
      <li>${L("<b>Write the formula</b>: W = m × g or F = k × e.", "<b>Escribe la fórmula</b>: P = m × g o F = k × e.")}</li>
      <li>${L("<b>Swap in</b> the numbers.", "<b>Sustituye</b> los números.")}</li>
      <li>${L("<b>Answer</b> with the right unit (N, kg, m, N/m).", "<b>Responde</b> con la unidad correcta (N, kg, m, N/m).")}</li>
    </ol>
    <div class="frx__ex"><b>${L("Example 1", "Ejemplo 1")}</b> ${L("A 5 kg bag on Earth. W = m × g = 5 × 10 = <b>50 N</b>.", "Una bolsa de 5 kg en la Tierra. P = m × g = 5 × 10 = <b>50 N</b>.")}</div>
    <div class="frx__ex"><b>${L("Example 2", "Ejemplo 2")}</b> ${L("A spring has k = 50 N/m and is pulled with 3 N. e = F ÷ k = 3 ÷ 50 = <b>0.06 m</b> (6 cm).", "Un muelle tiene k = 50 N/m y se tira con 3 N. e = F ÷ k = 3 ÷ 50 = <b>0,06 m</b> (6 cm).")}</div>
    <div class="frx__ex"><b>${L("Example 3", "Ejemplo 3")}</b> ${L("Find k: a force of 6 N stretches a spring 0.12 m. k = F ÷ e = 6 ÷ 0.12 = <b>50 N/m</b>.", "Halla k: una fuerza de 6 N estira un muelle 0,12 m. k = F ÷ e = 6 ÷ 0,12 = <b>50 N/m</b>.")}</div>
    <p class="frx__tip">${L("Watch the units: extension in <b>cm</b> must be turned into <b>m</b> first (divide by 100).", "Cuidado con las unidades: la extensión en <b>cm</b> hay que pasarla a <b>m</b> antes (divide entre 100).")}</p>
  </div>

  <div class="gx-card frx">
    ${tag("#7a4fd1", L("Quick check", "Compruébalo"))}
    <div id="frQuick"></div>
  </div>`;

  const used = new Set(); const mark = k => { used.add(k); if (used.size >= 3) award && award("forcex"); };

  /* 1 force */
  const fs = $("#frFs"); function drawF() {
    const F = +fs.value; $("#frFv").textContent = F + " N";
    $("#frFcrate").setAttribute("transform", `translate(${F * 2.2},0)`);
    $("#frFarrow").innerHTML = F ? `<line x1="${112 + F * 2.2 - F * 1.9}" y1="88" x2="${116 + F * 2.2}" y2="88" stroke="${CF}" stroke-width="8"/><path d="M${116 + F * 2.2} 74 L${134 + F * 2.2} 88 L${116 + F * 2.2} 102 Z" fill="${CF}"/>` : "";
    $("#frFsay").textContent = F === 0 ? L("No push: the crate stays still.", "Sin empuje: la caja se queda quieta.") : F < 25 ? L(`A gentle ${F} N push moves the crate a little.`, `Un empuje suave de ${F} N mueve un poco la caja.`) : L(`A big ${F} N push: a longer arrow, a bigger effect.`, `Un empuje fuerte de ${F} N: flecha más larga, más efecto.`);
  }
  fs.addEventListener("input", () => { drawF(); mark("F"); }); drawF();

  /* 2 mass / weight */
  let g = 10; const ms = $("#frWs");
  function drawW() {
    const m = +ms.value, W = m * g; $("#frWm").textContent = m + " kg";
    $("#frWmb").style.width = m + "%"; $("#frWwb").style.width = clamp(W / 2500 * 100, 1, 100) + "%";
    $("#frWmt").textContent = m + " kg"; $("#frWwt").textContent = fmt(W) + " N";
    const place = $("#frWplace [aria-pressed=true]").firstChild.textContent.trim();
    $("#frWsay").innerHTML = L(`On ${place} g = ${g} N/kg, so W = m × g = ${m} × ${g} = <b>${fmt(W)} N</b>. The mass is still <b>${m} kg</b>.`, `En ${place} g = ${fmt(g)} N/kg, así que P = m × g = ${m} × ${fmt(g)} = <b>${fmt(W)} N</b>. La masa sigue siendo <b>${m} kg</b>.`);
  }
  $$("#frWplace button").forEach(b => b.addEventListener("click", () => { g = +b.dataset.g; $$("#frWplace button").forEach(x => x.setAttribute("aria-pressed", x === b)); popIt(b); drawW(); mark("W"); }));
  ms.addEventListener("input", () => { drawW(); mark("W"); }); drawW();

  /* 3 spring */
  let k = 50; const ss = $("#frSs"), LIM = 8, REST = 80, PX = 6.2; /* px per cm */
  function drawS() {
    const F = +ss.value, e = F / k * 100, over = F > LIM; $("#frSv").textContent = F + " N";
    const len = REST + e * PX * 0.5 * (50 / k > 1 ? 1 : 1), n = 12; let d = `M110 18 L110 34`; const top = 34, bot = top + len;
    for (let i = 1; i <= n; i++) d += ` L${110 + (i % 2 ? 24 : -24)} ${top + (bot - top) * (i - 0.5) / n}`; d += ` L110 ${bot} L110 ${bot + 14}`;
    const sp = $("#frSspring"); sp.setAttribute("d", d); sp.setAttribute("stroke", over ? "#c43a52" : CM);
    const y = bot + 14, w = 14 + F * 3.2; $("#frSmass").innerHTML = `<rect x="${110 - w / 2}" y="${y}" width="${w}" height="${12 + F * 2}" rx="4" fill="#555"/><text x="110" y="${y + 8 + F + 6}" text-anchor="middle" fill="#fff" font-size="12" font-weight="700">${F} N</text>`;
    let r = ""; for (let c = 0; c <= 20; c += 5) { const yy = top + REST + c * PX * 0.5; r += `<line x1="170" x2="190" y1="${yy}" y2="${yy}" stroke="#444" stroke-width="2"/><text x="196" y="${yy + 4}" font-size="10" fill="#444">${c}</text>`; } r += `<text x="196" y="${top + REST - 8}" font-size="9" fill="#444">cm</text>`;
    $("#frSruler").innerHTML = r + `<line x1="150" x2="190" y1="${top + REST + e * PX * 0.5}" y2="${top + REST + e * PX * 0.5}" stroke="${CM}" stroke-width="3"/>`;
    $("#frScalc").innerHTML = `<b>e = F ÷ k</b><br>e = ${F} ÷ ${k} = <b style="color:${CM}">${fmt(F / k)} m</b> = <b>${fmt(e)} cm</b>`;
    $("#frSsay").innerHTML = over ? L("<b>Past the elastic limit!</b> This spring would stay stretched. Never go past it in an experiment.", "<b>¡Pasado el límite elástico!</b> Este muelle se quedaría estirado. Nunca pases de ahí en un experimento.") : F === 0 ? L("No force: no extension.", "Sin fuerza: sin extensión.") : L(`Try the stiff spring with the same ${F} N: it stretches less.`, `Prueba el muelle rígido con los mismos ${F} N: se estira menos.`);
  }
  $$("#frSk button").forEach(b => b.addEventListener("click", () => { k = +b.dataset.k; $$("#frSk button").forEach(x => x.setAttribute("aria-pressed", x === b)); popIt(b); drawS(); mark("S"); }));
  ss.addEventListener("input", () => { drawS(); mark("S"); }); drawS();

  quick($("#frQuick"), [
    { q: L("A girl has a mass of 40 kg on Earth. What is her mass on the Moon?", "Una niña tiene una masa de 40 kg en la Tierra. ¿Cuál es su masa en la Luna?"), o: [L("40 kg: mass does not change", "40 kg: la masa no cambia"), L("6.4 kg", "6,4 kg"), L("400 kg", "400 kg"), L("0 kg", "0 kg")], why: L("Mass is the amount of matter. It is the same everywhere. Only her weight changes.", "La masa es la cantidad de materia. Es igual en todas partes. Solo cambia su peso.") },
    { q: L("What is the weight of a 3 kg book on Earth (g = 10 N/kg)?", "¿Cuál es el peso de un libro de 3 kg en la Tierra (g = 10 N/kg)?"), o: ["30 N", "3 N", "0.3 N", "13 N"], why: L("W = m × g = 3 × 10 = 30 N.", "P = m × g = 3 × 10 = 30 N.") },
    { q: L("Spring A stretches 4 cm with 2 N. Spring B stretches 2 cm with 2 N. Which is stiffer?", "El muelle A se estira 4 cm con 2 N. El B se estira 2 cm con 2 N. ¿Cuál es más rígido?"), o: [L("Spring B: it stretches less for the same force", "El B: se estira menos con la misma fuerza"), L("Spring A: it stretches more", "El A: se estira más"), L("They are equally stiff", "Son igual de rígidos"), L("You cannot tell", "No se puede saber")], why: L("A bigger spring constant k means a stiffer spring: it needs more force for the same stretch.", "Una constante k mayor significa un muelle más rígido: necesita más fuerza para el mismo estiramiento.") }
  ], () => award && award("forcex"));
}

/* ============================================================ Lesson 31 */
export function buildPressureIntro(award) {
  const host = $("#presIntro"); if (!host) return;
  host.innerHTML = `
  <div class="gx-card frx frx--start">
    ${tag(CK, L("Start here: from zero", "Empieza aquí: desde cero"))}
    <h3>${L("Never studied pressure? Begin here.", "¿Nunca has estudiado la presión? Empieza aquí.")}</h3>
    <p>${L("Pressure answers one question: <b>how hard is a force pressing on each bit of surface?</b> You need two things first: the <b>force</b> and the <b>area</b> it is spread over.",
      "La presión responde a una pregunta: <b>¿con qué intensidad presiona una fuerza en cada trozo de superficie?</b> Primero necesitas dos cosas: la <b>fuerza</b> y el <b>área</b> sobre la que se reparte.")}</p>
    ${steps(host, [L("Force (N)", "Fuerza (N)"), L("Area (m²)", "Área (m²)"), L("Pressure = force ÷ area", "Presión = fuerza ÷ área"), L("Calculate", "Calcula")])}
    <p class="frx__key"><b style="color:${CF}">F</b> ${L("= a push or pull, in newtons (N). Standing still, the force on the ground is your <b>weight</b>.", "= un empujón o tirón, en newtons (N). Quieto, la fuerza sobre el suelo es tu <b>peso</b>.")}<br><b style="color:${CM}">A</b> ${L("= area: how much surface is touching, in <b>square metres (m²)</b>. A sheet of paper is about 0.06 m². <small>1 m² = 10 000 cm².</small>", "= área: cuánta superficie toca, en <b>metros cuadrados (m²)</b>. Un folio mide unos 0,06 m². <small>1 m² = 10 000 cm².</small>")}<br><b style="color:#7a4fd1">P</b> ${L("= pressure, in <b>pascals (Pa)</b>. One pascal is one newton on one square metre.", "= presión, en <b>pascales (Pa)</b>. Un pascal es un newton sobre un metro cuadrado.")}</p>
  </div>

  <div class="gx-card frx" id="frP">
    ${tag("#7a4fd1", L("Pressure Explorer", "Explorador de presión"))}
    <h3>${L("Same weight, different footwear: who sinks?", "Mismo peso, distinto calzado: ¿quién se hunde?")}</h3>
    <div class="frx__row">
      <svg class="frx__svg" viewBox="0 0 300 220" role="img" aria-label="${L("A person standing on soft snow; the footwear sinks deeper when the pressure is higher", "Una persona sobre nieve blanda; el calzado se hunde más cuanto mayor es la presión")}"><rect width="300" height="220" fill="#dff0fb"/><g id="frPsnow"><rect x="0" y="120" width="300" height="100" fill="#fff"/><rect x="0" y="120" width="300" height="3" fill="#b7d3e6"/></g><g id="frPfoot"></g></svg>
      <div>
        <div class="frx__modes" id="frPshoe" role="group" aria-label="${L("Choose footwear", "Elige el calzado")}">
          <button type="button" data-a="0.0005" aria-pressed="false">${L("High heel", "Tacón alto")} <small>0.0005 m²</small></button>
          <button type="button" data-a="0.03" aria-pressed="false">${L("Trainers", "Zapatillas")} <small>0.03 m²</small></button>
          <button type="button" data-a="0.1" aria-pressed="true">${L("Boots", "Botas")} <small>0.1 m²</small></button>
          <button type="button" data-a="0.4" aria-pressed="false">${L("Snowshoes", "Raquetas")} <small>0.4 m²</small></button>
        </div>
        <label class="frx__sl">${L("Force (the person's weight)", "Fuerza (el peso de la persona)")}: <b id="frPfv" style="color:${CF}">600 N</b><input type="range" id="frPfs" min="200" max="1000" step="100" value="600" aria-label="${L("Force in newtons", "Fuerza en newtons")}"></label>
        <div class="frx__bars">
          <div class="frx__bar"><span>F</span><i><b id="frPfb" style="background:${CF}"></b></i><em id="frPft"></em></div>
          <div class="frx__bar"><span>A</span><i><b id="frPab" style="background:${CM}"></b></i><em id="frPat"></em></div>
          <div class="frx__bar"><span>P</span><i><b id="frPpb" style="background:#7a4fd1"></b></i><em id="frPpt"></em></div>
        </div>
        <div class="frx__calc" id="frPcalc" aria-live="polite"></div>
        <p id="frPsay" class="frx__say" aria-live="polite"></p>
      </div>
    </div>
    <p class="frx__tip">${L("Soft snow can only hold about <b>8000 Pa</b> before you sink. Change the force and the footwear, and watch the three bars.", "La nieve blanda solo aguanta unos <b>8000 Pa</b> antes de que te hundas. Cambia la fuerza y el calzado y mira las tres barras.")}</p>
  </div>

  <div class="gx-card frx">
    ${tag(CK, L("How to calculate", "Cómo calcular"))}
    <h3>${L("Four steps, every time", "Cuatro pasos, siempre")}</h3>
    <ol class="frx__how">
      <li>${L("<b>Write</b> the force (N) and the area, in <b>m²</b>. If it is in cm², divide by 10 000.", "<b>Escribe</b> la fuerza (N) y el área, en <b>m²</b>. Si está en cm², divide entre 10 000.")}</li>
      <li>${L("<b>Write the formula</b>: pressure = force ÷ area.", "<b>Escribe la fórmula</b>: presión = fuerza ÷ área.")}</li>
      <li>${L("<b>Swap in</b> the numbers and divide.", "<b>Sustituye</b> los números y divide.")}</li>
      <li>${L("<b>Answer</b> in pascals (Pa).", "<b>Responde</b> en pascales (Pa).")}</li>
    </ol>
    <div class="frx__ex"><b>${L("Example 1", "Ejemplo 1")}</b> ${L("90 N on 0.3 m²: 90 ÷ 0.3 = <b>300 Pa</b>.", "90 N sobre 0,3 m²: 90 ÷ 0,3 = <b>300 Pa</b>.")}</div>
    <div class="frx__ex"><b>${L("Example 2", "Ejemplo 2")}</b> ${L("A 200 N box rests on 500 cm². First 500 cm² = 0.05 m². Then 200 ÷ 0.05 = <b>4000 Pa</b>.", "Una caja de 200 N se apoya en 500 cm². Primero 500 cm² = 0,05 m². Luego 200 ÷ 0,05 = <b>4000 Pa</b>.")}</div>
    <div class="frx__ex"><b>${L("Example 3", "Ejemplo 3")}</b> ${L("Find the force: a pressure of 5000 Pa on 0.2 m². F = P × A = 5000 × 0.2 = <b>1000 N</b>.", "Halla la fuerza: presión de 5000 Pa sobre 0,2 m². F = P × A = 5000 × 0,2 = <b>1000 N</b>.")}</div>
  </div>

  <div class="gx-card frx">
    ${tag("#7a4fd1", L("Quick check", "Compruébalo"))}
    <div id="frPQuick"></div>
  </div>`;

  let A = 0.1, tried = new Set(), moved = false; const fs = $("#frPfs");
  function draw() {
    const F = +fs.value, P = F / A; $("#frPfv").textContent = F + " N";
    $("#frPfb").style.width = F / 10 + "%"; $("#frPab").style.width = clamp(Math.sqrt(A / 0.4) * 100, 3, 100) + "%"; $("#frPpb").style.width = clamp(Math.log10(P) / 6.5 * 100, 3, 100) + "%";
    $("#frPft").textContent = big(F) + " N"; $("#frPat").textContent = fmt(A) + " m²"; $("#frPpt").textContent = big(P) + " Pa";
    const depth = P <= 8000 ? 3 : Math.min(62, 6 + 11 * Math.log2(P / 8000)), w = 22 + Math.sqrt(A / 0.4) * 110, y = 120 - 60 + depth;
    $("#frPfoot").innerHTML = `<rect x="${150 - w / 2}" y="${y}" width="${w}" height="12" rx="3" fill="#7a4fd1"/><rect x="${144}" y="${y - 78}" width="12" height="78" fill="#555"/><circle cx="150" cy="${y - 92}" r="14" fill="#e0b48c"/><text x="150" y="${y - 38}" text-anchor="middle" font-size="11" fill="#fff" font-weight="700" transform="rotate(-90 150 ${y - 38})"></text>`;
    $("#frPcalc").innerHTML = `<b>P = F ÷ A</b><br>P = ${big(F)} ÷ ${fmt(A)} = <b style="color:#7a4fd1">${big(P)} Pa</b>`;
    $("#frPsay").innerHTML = P > 8000 ? L(`<b>${big(P)} Pa is more than the snow can hold: you sink.</b> Spread the force over a bigger area.`, `<b>${big(P)} Pa es más de lo que aguanta la nieve: te hundes.</b> Reparte la fuerza sobre un área mayor.`) : L(`<b>${big(P)} Pa is low enough: you stay on top.</b> The same weight, spread out, presses gently.`, `<b>${big(P)} Pa es poco: te quedas encima.</b> El mismo peso, repartido, presiona suavemente.`);
  }
  $$("#frPshoe button").forEach(b => b.addEventListener("click", () => { A = +b.dataset.a; $$("#frPshoe button").forEach(x => x.setAttribute("aria-pressed", x === b)); popIt(b); tried.add(A); draw(); if (tried.size >= 3 && moved) award && award("presx"); }));
  fs.addEventListener("input", () => { moved = true; draw(); if (tried.size >= 3) award && award("presx"); }); draw();

  quick($("#frPQuick"), [
    { q: L("Which gives the LOWEST pressure for the same force?", "¿Cuál da la presión MÁS BAJA con la misma fuerza?"), o: [L("A large area", "Un área grande"), L("A tiny area", "Un área diminuta"), L("A sharp point", "Una punta afilada"), L("A thin heel", "Un tacón fino")], why: L("P = F ÷ A. A bigger area in the bottom of the fraction makes the pressure smaller.", "P = F ÷ A. Un área mayor abajo en la fracción hace la presión menor.") },
    { q: L("A force of 100 N acts on 0.5 m². What is the pressure?", "Una fuerza de 100 N actúa sobre 0,5 m². ¿Cuál es la presión?"), o: ["200 Pa", "50 Pa", "0.005 Pa", "600 Pa"], why: L("P = F ÷ A = 100 ÷ 0.5 = 200 Pa.", "P = F ÷ A = 100 ÷ 0,5 = 200 Pa.") },
    { q: L("Why can a knife cut better when it is sharp?", "¿Por qué un cuchillo corta mejor cuando está afilado?"), o: [L("The force acts on a tiny area, so the pressure is huge", "La fuerza actúa sobre un área diminuta, así que la presión es enorme"), L("A sharp knife has more force", "Un cuchillo afilado tiene más fuerza"), L("A sharp knife has a larger area", "Un cuchillo afilado tiene un área mayor"), L("Sharpness changes gravity", "El filo cambia la gravedad")], why: L("Same push, much smaller area: P = F ÷ A gets very large.", "Mismo empujón, área mucho menor: P = F ÷ A se hace enorme.") }
  ], () => award && award("presx"));
}
