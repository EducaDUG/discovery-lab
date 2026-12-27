/* Senses Clinic - focusing and lenses, colour vision, neurons and spinal injury, the smell pathway. */
import { T, C, L, mesh, std, glowSprite, sfx, reduced, shake, rng, canvasTex } from "../../../lab-kit/kit.js?v=1";
import { mountLab, el, btn, meter, loadCredits, shuffle } from "../../../lab-kit/shell.js?v=1";

const V = (x, y, z) => new T.Vector3(x, y, z);
const ball = (r, mat, x = 0, y = 0, z = 0) => mesh(new T.SphereGeometry(r, 26, 18), mat, x, y, z, false);
const cyl = (a, b, h, mat, x = 0, y = 0, z = 0) => mesh(new T.CylinderGeometry(a, b, h, 18), mat, x, y, z, false);
const glassy = (c, o) => new T.MeshPhysicalMaterial({ color: C(c), transparent: true, opacity: o, roughness: .05, clearcoat: 1, depthWrite: false, side: T.DoubleSide });
const tube = (pts, r, mat) => mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 40, r, 8, false), mat, 0, 0, 0, false);
const dark = (st, col) => { st.scene.background = new T.Color(C(col)); };
const opts = (ctx, box, list, onRight) => {
  box.innerHTML = "";
  shuffle(list).forEach(([label, ok, why]) => {
    const b = btn(label, () => { if (!ok) { shake(b); b.disabled = true; ctx.say(why, false); return; } onRight(b, why); }, "ls-opt");
    if (window.__trailer) b.dataset.r = ok ? "1" : "0"; box.append(b);
  });
};

/* --------------------------------------------------------- 1. eye clinic */
function eyes(ctx) {
  const st = ctx.stage3d({ cam: { theta: 0, phi: 1.45, dist: 8.5, target: [-.4, 0, 0] }, limits: { minDist: 6, maxDist: 14 } });
  const s = ctx.store; s.n = s.n || 0;
  const P = [
    { who: ["Patient 1: the board at the back is blurry, the book is clear.", "Paciente 1: ve borrosa la pizarra, pero clara la lectura."], focus: -.9, blur: "blur(3px)",
      name: ["Nearsightedness", "Miopía"], lens: "concave", why: ["Nearsighted: light focuses in front of the retina. A concave lens spreads it first.", "Miope: la luz enfoca delante de la retina. Una lente cóncava la abre antes."] },
    { who: ["Patient 2: far hills are clear, but reading is blurry.", "Paciente 2: ve claro a lo lejos, pero borroso al leer."], focus: .9, blur: "blur(3px)",
      name: ["Farsightedness", "Hipermetropía"], lens: "convex", why: ["Farsighted: light would focus behind the retina. A convex lens bends it in sooner.", "Hipermétrope: la luz enfocaría detrás de la retina. Una lente convexa la junta antes."] },
    { who: ["Patient 3: some lines look sharp and others smeared, near and far.", "Paciente 3: unas líneas se ven nítidas y otras corridas, de cerca y de lejos."], focus: 0, astig: true, blur: "blur(1px)",
      name: ["Astigmatism", "Astigmatismo"], lens: "cyl", why: ["Astigmatism: the eye is shaped more like a rugby ball. A cylindrical lens corrects one direction.", "Astigmatismo: el ojo tiene forma parecida a un balón de rugby. Una lente cilíndrica corrige una dirección."] }
  ];
  let rays = new T.Group(), lens, fixed = false;
  const draw = () => {
    if (!st) return;
    rays.clear(); const p = P[Math.min(s.n, 2)], mat = new T.MeshBasicMaterial({ color: 0xffe066 });
    const retina = 1.55;
    (p.astig ? [[.55, 0, 0], [-.55, 0, 0], [0, 0, .55], [0, 0, -.55]] : [[.55, 0, 0], [0, 0, 0], [-.55, 0, 0]]).forEach(([y, , z]) => {
      const f = retina + (fixed ? 0 : p.astig ? (z ? .8 : -.2) : p.focus), end = V(retina, y * (1 - (retina + 1.2) / (f + 1.2)), z * (1 - (retina + 1.2) / (f + 1.2)));
      rays.add(tube([V(-5, y, z), V(-3, y, z), V(-1.2, y, z), end], .022, mat));
    });
    if (lens) { lens.visible = fixed; const k = p.lens; lens.scale.set(k === "concave" ? .12 : k === "convex" ? .42 : .3, 1, k === "cyl" ? .45 : 1); lens.material.color.copy(C(k === "concave" ? 0x7dd3fc : k === "convex" ? 0x86efac : 0xc4b5fd)); }
  };
  if (st) {
    dark(st, 0x0b1426);
    const eye = ball(1.6, glassy(0xbfd8ff, .2)); st.scene.add(eye, ball(.62, glassy(0xffffff, .35), -1.2, 0, 0));
    const ret = mesh(new T.SphereGeometry(1.57, 32, 22, -.75, 1.5, .8, 1.5), std(0xd9605a, .7, 0, { side: T.DoubleSide }), 0, 0, 0, false); ret.rotation.y = Math.PI; st.scene.add(ret, tube([V(1.5, -.3, 0), V(2.2, -.7, 0), V(2.9, -.8, 0)], .14, std(0xe8d39a, .6)), rays);
    lens = ball(1, glassy(0x7dd3fc, .55), -2.5, 0, 0); st.scene.add(lens);
    ctx.label(ret, L("Retina", "Retina"), 1.75);
  }
  const card = el("div", "ls-card"), view = el("div", "ls-card"), row = el("div", "ls-col"); ctx.panel.append(card, view, row);
  view.innerHTML = `<small>${L("What the patient sees", "Lo que ve el paciente")}</small><b style="font-size:2rem;letter-spacing:.2em;line-height:1.3">E F P<br>T O Z D</b>`;
  const chart = view.querySelector("b");
  const finish = () => ctx.done(L("Lenses bend light so that it focuses on the retina.", "Las lentes desvían la luz para que enfoque en la retina."));
  const paint = () => {
    const p = P[s.n]; fixed = false; draw();
    if (!p) { card.innerHTML = `<b>${L("Clinic closed: all seeing clearly!", "¡Consulta cerrada: todos ven bien!")}</b>`; row.innerHTML = ""; fixed = true; draw(); chart.style.filter = ""; return finish(); }
    card.innerHTML = `<b>${L(...p.who)}</b><small>${s.n + 1} / 3</small><span>${L("Which lens will you fit?", "¿Qué lente le pones?")}</span>`;
    chart.style.filter = p.blur; chart.style.transform = p.astig ? "scaleX(1.12)" : ""; chart.style.textShadow = p.astig ? "6px 0 rgba(255,255,255,.45)" : "";
    const LENS = { concave: ["Concave (thinner in the middle)", "Cóncava (fina en el centro)"], convex: ["Convex (thicker in the middle)", "Convexa (gruesa en el centro)"], cyl: ["Cylindrical (curved one way)", "Cilíndrica (curva en una dirección)"] };
    opts(ctx, row, Object.keys(LENS).map(k => [L(...LENS[k]), k === p.lens, L("Look where the yellow rays meet compared with the retina.", "Mira dónde se cruzan los rayos respecto a la retina.")]), b => {
      fixed = true; draw(); chart.style.filter = chart.style.textShadow = chart.style.transform = ""; if (st) st.burst(V(1.5, 0, .4), 0x9dff9d, 30);
      [...row.children].forEach(x => x.disabled = true); ctx.good(`<b>${L(...p.name)}.</b> ${L(...p.why)}`, 12, b);
      s.n++; ctx.save(); row.append(btn(L("Next patient →", "Siguiente paciente →"), paint, "ls-go"));
    });
  };
  paint();
}

/* ------------------------------------------------------- 2. colour vision */
function colour(ctx) {
  const s = ctx.store; s.n = s.n || 0;
  const st = ctx.stage3d({ cam: { theta: 0, phi: Math.PI / 2, dist: 7, target: [0, 0, 0] }, limits: { minDist: 5, maxDist: 10 } });
  const PLATES = ["7", "3", "8"];
  let plate, sim = false, tex = [];
  const make = (digit, muted, seed) => canvasTex(512, 512, (g) => {
    const m = document.createElement("canvas"); m.width = m.height = 512; const mg = m.getContext("2d"); mg.font = "bold 380px sans-serif"; mg.textAlign = "center"; mg.textBaseline = "middle"; mg.fillText(digit, 256, 270);
    const a = mg.getImageData(0, 0, 512, 512).data, r = rng(seed), dots = [];
    g.fillStyle = "#f4efe4"; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 9000 && dots.length < 750; i++) {
      const x = r() * 512, y = r() * 512, rad = 5 + r() * 9; if (Math.hypot(x - 256, y - 256) > 245 - rad) continue;
      if (dots.some(d => Math.hypot(d[0] - x, d[1] - y) < d[2] + rad)) continue; dots.push([x, y, rad]);
      const inside = a[(Math.floor(y) * 512 + Math.floor(x)) * 4 + 3] > 100, shade = r() * 14 - 7;
      const hue = muted ? 48 : inside ? 8 : 105, sat = muted ? 45 : 62, light = (muted ? 55 : inside ? 56 : 54) + shade;
      g.fillStyle = `hsl(${hue} ${sat}% ${light}%)`; g.beginPath(); g.arc(x, y, rad, 0, 7); g.fill();
    }
  });
  if (st) {
    dark(st, 0x1a1a22);
    plate = mesh(new T.CircleGeometry(2.3, 64), new T.MeshBasicMaterial({ color: 0xffffff }), 0, 0, 0, false); st.scene.add(plate);
    st.onFrame.push((dt, t) => { if (!reduced()) plate.rotation.y = Math.sin(t * .8) * .12; });
  }
  const show = () => { if (!st) return; const i = Math.min(s.n, 2), key = i + (sim ? "m" : "c"); plate.material.map = tex[key] || (tex[key] = make(PLATES[i], sim, 21 + i)); plate.material.needsUpdate = true; };
  const card = el("div", "ls-card"), sw = el("div", "ls-row"), row = el("div", "ls-col"); ctx.panel.append(card, sw, row);
  const tog = btn(L("See it with red-green colour blindness", "Verlo con daltonismo rojo-verde"), () => { sim = !sim; tog.setAttribute("aria-pressed", String(sim)); tog.innerHTML = sim ? L("Back to typical colour vision", "Volver a la visión habitual") : L("See it with red-green colour blindness", "Verlo con daltonismo rojo-verde"); sfx("pop"); show(); }, "ls-btn");
  sw.append(tog);
  ctx.panel.append(el("p", "ls-credit", L("A model to show the idea, not an eye test.", "Un modelo para mostrar la idea, no una prueba médica.")));
  const finish = () => ctx.done(L("Colour blindness makes some colours hard to tell apart, so good design also uses shapes and words.", "El daltonismo dificulta distinguir algunos colores: un buen diseño usa además formas y palabras."));
  const paint = () => {
    sim = false; tog.setAttribute("aria-pressed", "false"); tog.innerHTML = L("See it with red-green colour blindness", "Verlo con daltonismo rojo-verde");
    if (s.n > 2) {
      card.innerHTML = `<b>${L("A traffic light app for everyone", "Un semáforo para todo el mundo")}</b><span>${L("How should “stop” and “go” be shown?", "¿Cómo mostrar «alto» y «siga»?")}</span>`; sw.hidden = true;
      if (s.design) { row.innerHTML = ""; return finish(); }
      opts(ctx, row, [[L("Colour plus a symbol and a word", "Color más un símbolo y una palabra"), true], [L("Two close shades of green and red only", "Solo dos tonos de verde y rojo"), false, L("Some users could not tell them apart.", "Algunas personas no los distinguirían.")], [L("Brighter red and brighter green only", "Solo un rojo y un verde más brillantes"), false, L("It still relies on colour alone.", "Sigue dependiendo solo del color.")]], b => { s.design = 1; ctx.save(); ctx.good(L("Shapes and words carry the message too.", "Las formas y las palabras también transmiten el mensaje."), 12, b); row.innerHTML = ""; finish(); });
      return;
    }
    show(); card.innerHTML = `<b>${L("Which number is hiding?", "¿Qué número se esconde?")}</b><small>${s.n + 1} / 3</small><span>${L("Then switch the view and compare.", "Luego cambia la vista y compara.")}</span>`;
    const d = PLATES[s.n];
    opts(ctx, row, [d, ...["2", "5", "6", "4"].slice(0, 2)].map(x => [x, x === d, L("Switch back to typical vision and look again.", "Vuelve a la visión habitual y mira otra vez.")]), b => { s.n++; ctx.save(); ctx.good(L("Found it. With red-green colour blindness the dots look much alike.", "Encontrado. Con daltonismo rojo-verde los puntos se parecen mucho."), 8, b); paint(); });
  };
  paint();
}

/* --------------------------------------------- 3. neurons and the spine */
function nerves(ctx) {
  const st = ctx.stage3d({ cam: { theta: 0, phi: 1.45, dist: 9.5, target: [0, 0, 0] }, limits: { minDist: 6, maxDist: 15 } });
  const s = ctx.store; s.d = s.d || 0; s.cut = s.cut || [];
  let neuron, dend = [], body, parts = {}, gap, sparks = [];
  if (st) {
    dark(st, 0x120f2b);
    neuron = new T.Group(); st.scene.add(neuron); const m = std(0x8b5cf6, .4, 0, { emissive: C(0x2a1660) });
    neuron.add(ball(.6, m, -1.2, 0, 0), ball(.22, std(0x4c1d95, .5), -1.2, 0, .5), tube([V(-.7, 0, 0), V(.6, .2, 0), V(2, -.1, 0), V(3, 0, 0)], .11, m));
    [[.45, .5], [.45, -.5], [.6, 0]].forEach(([, y]) => neuron.add(tube([V(3, 0, 0), V(3.4, y * .7, 0), V(3.8, y, .1)], .06, m), ball(.13, m, 3.8, y, .1)));
    for (let i = 0; i < 12; i++) { const a = .6 + i / 11 * 5.1, z = (i % 3 - 1) * .5, g = tube([V(-1.2, 0, 0), V(-1.2 + Math.cos(a) * 1, Math.sin(a) * 1, z * .5), V(-1.2 + Math.cos(a + .18) * 1.8, Math.sin(a + .18) * 1.8, z)], .065, m); g.visible = i < 1 + s.d * 2.2; neuron.add(g); dend.push({ g, tip: V(-1.2 + Math.cos(a + .18) * 1.8, Math.sin(a + .18) * 1.8, z) }); }
    for (let i = 0; i < 14; i++) { const p = glowSprite(0x7dffb4, .36); st.scene.add(p); sparks.push({ p, i, k: i / 14 }); }
    body = new T.Group(); body.visible = false; st.scene.add(body);
    const skin = () => std(0x6fd0a0, .5);
    const add = (k, o) => { body.add(o); (parts[k] = parts[k] || []).push(o); };
    add("head", ball(.45, skin(), 0, 2.1, 0)); add("chest", cyl(.55, .45, 1.1, skin(), 0, 1.05, 0)); add("hips", cyl(.45, .4, .55, skin(), 0, .2, 0));
    [-1, 1].forEach(x => { const a = cyl(.14, .12, 1.3, skin(), x * .85, .95, 0); a.rotation.z = x * .28; add("arms", a); add("legs", cyl(.18, .13, 1.7, skin(), x * .28, -.9, 0)); });
    for (let i = 0; i < 11; i++) body.add(cyl(.11, .11, .13, std(0xf5e9c8, .5), 0, 1.65 - i * .15, .55));
    gap = mesh(new T.TorusGeometry(.3, .07, 10, 30), std(0xff4d4d, .4, 0, { emissive: C(0x661111) }), 0, 0, .55, false); gap.rotation.x = 1.57; gap.visible = false; body.add(gap);
    st.onFrame.push(dt => sparks.forEach(u => {
      const active = neuron.visible ? dend.filter(d => d.g.visible) : [];
      u.p.visible = neuron.visible && active.length > 0; if (!u.p.visible) return;
      u.k = (u.k + dt * (reduced() ? .05 : .45)) % 1; const d = active[u.i % active.length];
      if (u.k < .5) u.p.position.copy(d.tip).lerp(V(-1.2, 0, 0), u.k * 2); else u.p.position.set(-1.2 + (u.k - .5) * 8.4, 0, .15);
    }));
  }
  const card = el("div", "ls-card"), row = el("div", "ls-col"), ph = el("div", "ls-photos"); ctx.panel.append(card, row, ph);
  const got = meter(ctx.panel, L("Messages received", "Mensajes recibidos"));
  const CUTS = [["low", .3, ["Lower back", "Zona lumbar"], ["legs", "hips"]], ["mid", 1.05, ["Upper back", "Zona dorsal"], ["legs", "hips", "chest"]], ["neck", 1.7, ["Neck", "Cuello"], ["legs", "hips", "chest", "arms"]]];
  const showBody = () => {
    if (st) { neuron.visible = false; body.visible = true; st.flyTo({ dist: 8 }); }
    ph.innerHTML = `<img src="photos/wheelchair.jpg" alt="${L("A wheelchair", "Una silla de ruedas")}">`; loadCredits(ph, ["wheelchair"]);
    card.innerHTML = `<b>${L("Damage the spinal cord at each level", "Daña la médula a cada altura")}</b><small>${s.cut.length} / 3</small><span>${L("Grey parts can no longer get messages from the brain.", "Las partes grises ya no reciben mensajes del cerebro.")}</span>`;
    row.innerHTML = "";
    CUTS.forEach(([k, y, name, lost]) => row.append(btn(L(...name), b => {
      if (st) { gap.visible = true; gap.position.y = y; Object.entries(parts).forEach(([p, list]) => list.forEach(o => o.material.color.copy(C(lost.includes(p) ? 0x5b6472 : 0x6fd0a0)))); }
      got.set(100 - lost.length * 23); sfx("pop");
      ctx.say(k === "neck" ? L("A neck injury can affect arms, chest and legs.", "Una lesión en el cuello puede afectar brazos, tronco y piernas.") : k === "mid" ? L("Arms still work; the body below the injury does not.", "Los brazos funcionan; lo que está bajo la lesión, no.") : L("Mainly the hips and legs are affected.", "Afecta sobre todo a caderas y piernas."), true);
      if (!s.cut.includes(k)) { s.cut.push(k); ctx.save(); ctx.xp(8, b); card.querySelector("small").textContent = s.cut.length + " / 3"; if (s.cut.length === 3) ask(); }
    }, "ls-btn")));
    if (s.cut.length === 3) ask();
  };
  let asked = false;
  const finish = () => ctx.done(L("Dendrites gather messages; the spinal cord carries them, and it cannot easily repair itself.", "Las dendritas recogen mensajes; la médula los transporta y le cuesta mucho repararse."));
  const ask = () => {
    if (asked) return; asked = true;
    const q = el("div", "ls-col"), t = el("p", "", L("What is a sensible way to protect your spinal cord?", "¿Cómo conviene proteger la médula?")); row.after(t, q);
    if (s.safe) { t.remove(); return finish(); }
    opts(ctx, q, [[L("Check the water is deep before diving in", "Comprobar la profundidad antes de tirarse"), true], [L("Ride without a helmet to see better", "Ir sin casco para ver mejor"), false, L("That raises the risk of injury.", "Eso aumenta el riesgo de lesión.")], [L("Skip the seat belt on short trips", "No ponerse el cinturón en trayectos cortos"), false, L("Crashes happen on short trips too.", "Los accidentes también ocurren en trayectos cortos.")]], b => { s.safe = 1; ctx.save(); [...q.children].forEach(x => x.disabled = true); ctx.good(L("Prevention matters, because the cord is hard to repair.", "Prevenir es clave: la médula cuesta mucho repararla."), 10, b); finish(); });
  };
  const grow = () => {
    card.innerHTML = `<b>${L("Grow this neuron's dendrites", "Haz crecer las dendritas")}</b><small>${s.d} / 5</small><span>${L("Watch how many messages reach the cell body.", "Mira cuántos mensajes llegan al cuerpo celular.")}</span>`;
    row.innerHTML = ""; got.set(10 + s.d * 18);
    const b = btn(L("Grow a branch", "Añadir rama"), () => {
      s.d++; ctx.save(); sfx("pop"); dend.forEach((d, i) => { if (i < 1 + s.d * 2.2 && !d.g.visible) d.g.visible = true; });
      card.querySelector("small").textContent = s.d + " / 5"; got.set(10 + s.d * 18);
      if (s.d >= 5) { ctx.good(L("Many dendrites let one neuron collect messages from many others.", "Muchas dendritas permiten recoger mensajes de muchas neuronas."), 12, b); b.disabled = true; row.append(btn(L("Now the spinal cord →", "Ahora la médula →"), showBody, "ls-go")); }
    }, "ls-btn"); row.append(b);
  };
  if (s.d >= 5) showBody(); else grow();
}

/* ------------------------------------------------------- 4. smell path */
function smell(ctx) {
  const st = ctx.stage3d({ cam: { theta: 0, phi: 1.45, dist: 9.5, target: [0, 0, 0] }, limits: { minDist: 6, maxDist: 15 } });
  const s = ctx.store; s.n = s.n || 0;
  const NODES = [
    [["Scent particles float in the air", "Partículas de olor flotan en el aire"], -3.6, -.9, 0xf472b6],
    [["They enter the nose and dissolve in mucus", "Entran en la nariz y se disuelven en el moco"], -1.8, .1, 0x34d399],
    [["Sensors in the nose detect them", "Los sensores de la nariz las detectan"], 0, .8, 0xfbbf24],
    [["Signals reach the olfactory bulb", "Las señales llegan al bulbo olfatorio"], 1.8, 1.3, 0x60a5fa],
    [["The brain recognises the smell", "El cerebro reconoce el olor"], 3.6, 1.6, 0xc084fc]
  ];
  const nodes = [], motes = [];
  if (st) {
    dark(st, 0x221726);
    NODES.forEach(([, x, y, c], i) => { const b = ball(.42, std(c, .35), x, y, 0); st.scene.add(b); nodes.push(b); ctx.label(b, String(i + 1), -.75); if (i) { const [, px, py] = NODES[i - 1]; const t = tube([V(px, py, 0), V((px + x) / 2, (py + y) / 2 + .35, 0), V(x, y, 0)], .05, std(0x6b5b73, .7)); st.scene.add(t); } });
    for (let i = 0; i < 24; i++) { const p = glowSprite(0xffc2e2, .26); st.scene.add(p); motes.push({ p, k: i / 24 }); }
    st.onFrame.push((dt, t) => motes.forEach((u, i) => {
      u.k = (u.k + dt * (reduced() ? .02 : .12)) % 1;
      const reach = Math.max(0, s.n - 1), seg = u.k * reach, a = Math.min(Math.floor(seg), Math.max(0, reach - 1)), k = seg - a;
      if (!reach) { u.p.position.set(-3.6 + Math.sin(t + i) * .9, -.9 + Math.cos(t * .7 + i * 2) * .7, .3); return; }
      const A = NODES[a], B = NODES[a + 1]; u.p.position.set(A[1] + (B[1] - A[1]) * k, A[2] + (B[2] - A[2]) * k + Math.sin(k * Math.PI) * .35, .2);
    }));
  }
  const dim = () => nodes.forEach((n, i) => n.scale.setScalar(i < s.n ? 1.15 : .6));
  const card = el("div", "ls-card"), row = el("div", "ls-col"), ph = el("div", "ls-photos"); ctx.panel.append(card, row, ph);
  ph.innerHTML = `<img src="photos/rose.jpg" alt="${L("A rose", "Una rosa")}">`; loadCredits(ph, ["rose"]);
  const finish = () => ctx.done(L("Smell is chemical detection: particles, mucus, sensors, olfactory bulb, brain.", "El olfato detecta sustancias: partículas, moco, sensores, bulbo olfatorio y cerebro."));
  const paint = () => { card.innerHTML = s.n < 5 ? `<b>${L("Trace the smell of a rose", "Sigue el olor de una rosa")}</b><small>${s.n + 1} / 5</small><span>${L("What happens next?", "¿Qué ocurre ahora?")}</span>` : `<b>${L("Mmm, a rose!", "¡Mmm, una rosa!")}</b><span>${NODES.map((n, i) => `${i + 1}. ${L(...n[0])}`).join("<br>")}</span>`; dim(); };
  shuffle([0, 1, 2, 3, 4]).forEach(i => { const b = btn(L(...NODES[i][0]), () => {
    if (i !== s.n) { shake(b); ctx.say(L("Not yet: follow the particle from the flower inwards.", "Todavía no: sigue la partícula desde la flor hacia dentro."), false); return; }
    s.n++; ctx.save(); b.disabled = true; paint(); if (st) st.burst(nodes[i].position, NODES[i][3], 22); ctx.good(`${i + 1}. ${L(...NODES[i][0])}`, 7, b); if (s.n === 5) finish();
  }, "ls-opt"); b.disabled = i < s.n; row.append(b); });
  paint(); if (s.n === 5) finish();
}

export function simulation(host, api) {
  mountLab(host, api, { missions: [
    { id: "eyes", tab: ["Eye clinic", "Consulta de la vista"], brief: ["Three patients, three lenses. Make the light land on the retina.", "Tres pacientes, tres lentes. Haz que la luz caiga en la retina."], build: eyes },
    { id: "colour", tab: ["Colour vision", "Visión del color"], brief: ["See a picture as someone with colour blindness might.", "Mira una imagen como podría verla alguien con daltonismo."], build: colour },
    { id: "nerves", tab: ["Nerve lines", "Líneas nerviosas"], brief: ["Build a neuron's branches, then study a spinal injury.", "Crea las ramas de una neurona y estudia una lesión medular."], build: nerves },
    { id: "smell", tab: ["Follow a smell", "Sigue un olor"], brief: ["Put the journey of a smell in order.", "Ordena el viaje de un olor."], build: smell }
  ] });
}
