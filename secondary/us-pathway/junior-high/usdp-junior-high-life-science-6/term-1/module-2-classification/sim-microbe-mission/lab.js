/* Microbe Mission - algae bloom, bacteria dish, fungus kitchen, outbreak town. */
import { T, C, L, mesh, std, glowSprite, glassMat, canvasTex, noiseTex, rng, sfx, reduced } from "../../../lab-kit/kit.js?v=1";
import { mountLab, el, btn, meter, slider, chips, sorter, quizQueue, loadCredits } from "../../../lab-kit/shell.js?v=1";

/* ---------------------------------------------------------- 1. ocean bloom */
function ocean(ctx) {
  const st = ctx.stage3d({ cam: { theta: .5, phi: 1.35, dist: 9, target: [0, 0, 0] }, skyLight: 0x9fe8ff, groundLight: 0x0a2a3a, sun: 1.6, limits: { minDist: 5, maxDist: 14 } });
  let light = ctx.store.light ?? 20, food = ctx.store.food ?? 30, o2 = 0;
  let algae = [], bubbles = [], beam;
  if (st) {
    st.scene.fog = new T.FogExp2(C(0x0b4a63), .045);
    st.scene.background = canvasTex(16, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#5fd0e6"); gr.addColorStop(.45, "#12708f"); gr.addColorStop(1, "#05202f"); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
    const sand = mesh(new T.PlaneGeometry(60, 60), std(0xffffff, 1, 0, { map: noiseTex("#8c7a55", .35, 2600, [8, 8]) }), 0, -3.2, 0, false); sand.rotation.x = -Math.PI / 2; sand.receiveShadow = true; st.scene.add(sand);
    const r = rng(4), weed = [];
    for (let i = 0; i < 26; i++) {
      const g = new T.Group(); g.position.set((r() - .5) * 14, -3.2, (r() - .5) * 8 - 2);
      const mat = std([0x2f8f4e, 0x58a83a, 0x7a8f2a][i % 3], .6);
      for (let k = 0; k < 7; k++) { const leaf = mesh(new T.SphereGeometry(.16, 10, 8), mat, Math.sin(k) * .12, k * .28, 0); leaf.scale.set(.8, 1.7, .25); g.add(leaf); }
      st.scene.add(g); weed.push(g);
    }
    beam = mesh(new T.ConeGeometry(3.6, 9, 32, 1, true), new T.MeshBasicMaterial({ color: 0xcdfaff, transparent: true, opacity: .1, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending }), 0, 1.6, 0, false); st.scene.add(beam);
    const cellMat = new T.MeshPhysicalMaterial({ color: C(0x63d35a), roughness: .25, clearcoat: 1, emissive: C(0x2f9a37), emissiveIntensity: .25, transparent: true, opacity: .92 });
    for (let i = 0; i < 90; i++) {
      const g = new T.Group(); const body = mesh(new T.SphereGeometry(.14, 16, 12), cellMat); body.scale.set(1, 1.35, 1); g.add(body);
      g.add(mesh(new T.SphereGeometry(.05, 8, 8), std(0x1d6b2a, .4), 0, .02, .07, false));
      g.position.set((r() - .5) * 6, (r() - .5) * 3.6, (r() - .5) * 3); g.userData = { p: r() * 6, y: g.position.y }; st.scene.add(g); algae.push(g);
    }
    for (let i = 0; i < 60; i++) { const b = mesh(new T.SphereGeometry(.05 + r() * .04, 10, 8), glassMat(0xdffcff, .55), 0, -9, 0, false); b.userData = { v: .6 + r() }; st.scene.add(b); bubbles.push(b); }
    st.onFrame.push((dt, t) => {
      const n = Math.round(10 + o2 * .8);
      algae.forEach((a, i) => { a.visible = i < n; if (!reduced()) { a.position.y = a.userData.y + Math.sin(t * .8 + a.userData.p) * .12; a.rotation.z = Math.sin(t * .5 + a.userData.p) * .4; } });
      bubbles.forEach((b, i) => {
        if (i >= o2 * .6) { b.visible = false; return; }
        b.visible = true; b.position.y += b.userData.v * dt;
        if (b.position.y > 3.4 || b.position.y < -8) { const a = algae[Math.floor(Math.random() * Math.max(1, n))]; b.position.copy(a.position); }
      });
      weed.forEach((w, i) => w.rotation.z = reduced() ? 0 : Math.sin(t * .7 + i) * .12);
      beam.material.opacity = light / 100 * .2;
    });
  }
  const m = meter(ctx.panel, L("Oxygen made", "Oxígeno producido"));
  const pill = el("span", "ls-pill"); ctx.overlay.append(pill);
  const update = () => {
    o2 = Math.round(Math.min(100, light * (.35 + food / 150)));
    m.set(o2, o2 + "%", light === 0 ? "bad" : "");
    pill.textContent = light === 0 ? L("Night: no light, no oxygen made", "Noche: sin luz no se produce oxígeno") : o2 >= 80 ? L("Huge bloom!", "¡Gran floración!") : L("Algae are photosynthesising", "Las algas hacen fotosíntesis");
    ctx.store.light = light; ctx.store.food = food; ctx.save(); check();
  };
  slider(ctx.panel, L("Sunlight", "Luz solar"), 0, 100, light, v => { light = v; update(); }, v => v + "%");
  slider(ctx.panel, L("Nutrients in the water", "Nutrientes en el agua"), 0, 100, food, v => { food = v; update(); }, v => v + "%");
  const goal = el("p", "ls-note"); ctx.panel.append(goal);
  let quiz = false;
  function check() {
    const g = ctx.store.goal || 0;
    goal.textContent = g === 0 ? L("Goal 1: make at least 80% oxygen.", "Meta 1: produce al menos un 80% de oxígeno.") : g === 1 ? L("Goal 2: switch to night. What happens to the oxygen?", "Meta 2: pasa a la noche. ¿Qué pasa con el oxígeno?") : L("Now use what you saw.", "Ahora usa lo que has visto.");
    if (g === 0 && o2 >= 80) { ctx.store.goal = 1; ctx.save(); ctx.good(L("Lots of light and nutrients: more algae, more oxygen. Algae make over half of the oxygen we breathe.", "Mucha luz y nutrientes: más algas y más oxígeno. Las algas producen más de la mitad del oxígeno que respiramos.")); if (st) st.burst(new T.Vector3(0, 0, 0), 0xaef7ff, 40); check(); }
    else if (g === 1 && light === 0) { ctx.store.goal = 2; ctx.save(); ctx.good(L("No light means no photosynthesis, so no new oxygen.", "Sin luz no hay fotosíntesis y no se produce oxígeno nuevo.")); check(); }
    if ((ctx.store.goal || 0) >= 2 && !quiz) {
      quiz = true;
      quizQueue(ctx, { steps: [
        { q: L("A small fish eats the algae and a tuna eats the fish. What are the algae?", "Un pez pequeño come las algas y un atún come al pez. ¿Qué son las algas?"), options: [
          [L("The base of the ocean food chain", "La base de la cadena alimentaria marina"), true, L("Yes. Algae make the food that the whole chain depends on.", "Sí. Las algas fabrican el alimento del que depende toda la cadena.")],
          [L("The top hunter of the food chain", "El depredador principal de la cadena"), false, L("Who makes food from sunlight? That is where a chain starts.", "¿Quién fabrica alimento con la luz? Ahí empieza la cadena.")],
          [L("A decomposer at the end of it", "Un descomponedor al final de ella"), false, L("Decomposers break down dead matter. Algae make food.", "Los descomponedores deshacen materia muerta. Las algas fabrican alimento.")]] },
        { q: L("Which two everyday products can contain something made from algae?", "¿Qué dos productos cotidianos pueden contener algo hecho de algas?"), options: [
          [L("Ice cream and toothpaste", "Helado y pasta de dientes"), true, L("Correct: algae extracts make both thick and smooth.", "Correcto: los extractos de algas les dan textura.")],
          [L("Window glass and steel nails", "Cristal de ventana y clavos"), false, L("Think of soft, smooth things you might put in your mouth.", "Piensa en cosas suaves que te llevas a la boca.")],
          [L("Cotton shirts and wool socks", "Camisetas de algodón y calcetines"), false, L("Those come from a plant and a sheep.", "Vienen de una planta y de una oveja.")]] },
      ], onDone: () => ctx.done(L("You ran an algae bloom and linked it to your own breathing.", "Has hecho florecer algas y lo has unido con tu respiración.")) });
    }
  }
  update();
}

/* --------------------------------------------------------- 2. bacteria dish */
function dish(ctx) {
  const st = ctx.stage3d({ cam: { theta: 0, phi: .75, dist: 8, target: [0, 0, 0] }, skyLight: 0xffffff, groundLight: 0x223344, limits: { minDist: 5, maxDist: 13 } });
  const bugs = [], count = { help: 0, harm: 0, extreme: 0 }, colors = { help: 0x5ee08a, harm: 0xff6b78, extreme: 0xffb03a };
  if (st) {
    st.scene.background = canvasTex(16, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#15384a"); gr.addColorStop(1, "#050d14"); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
    st.scene.add(mesh(new T.CylinderGeometry(3.3, 3.3, .14, 64), std(0xffffff, .5, 0, { map: noiseTex("#c8b477", .2, 1800) }), 0, -.12, 0));
    st.scene.add(mesh(new T.CylinderGeometry(3.45, 3.45, .7, 64, 1, true), glassMat(0xd8f2ff, .22), 0, .2, 0, false));
    const r = rng(8);
    for (let i = 0; i < 70; i++) {
      const mat = new T.MeshPhysicalMaterial({ color: C(0x9bb8c9), roughness: .3, clearcoat: 1 });
      const g = new T.Group(), kind = i % 3;
      const geo = kind === 0 ? new T.SphereGeometry(.11, 14, 10) : new T.CylinderGeometry(.07, .07, .24, 12);
      g.add(mesh(geo, mat));
      if (kind) { g.add(mesh(new T.SphereGeometry(.07, 10, 8), mat, 0, .12, 0)); g.add(mesh(new T.SphereGeometry(.07, 10, 8), mat, 0, -.12, 0)); g.rotation.z = Math.PI / 2; }
      if (kind === 2) for (let k = 0; k < 6; k++) g.add(mesh(new T.SphereGeometry(.018, 6, 4), mat, Math.sin(k) * .05, -.2 - k * .045, 0, false));
      const a = r() * 6.283, d = Math.sqrt(r()) * 2.9; g.position.set(Math.cos(a) * d, .05, Math.sin(a) * d); g.rotation.y = r() * 6; g.userData = { mat, a: r() * 6, v: .1 + r() * .3 }; st.scene.add(g); bugs.push(g);
    }
    st.onFrame.push((dt, t) => bugs.forEach(b => {
      if (reduced()) return; const u = b.userData; u.a += (Math.random() - .5) * dt * 3;
      b.position.x += Math.cos(u.a) * u.v * dt; b.position.z += Math.sin(u.a) * u.v * dt; b.rotation.y = -u.a;
      if (Math.hypot(b.position.x, b.position.z) > 3) u.a += Math.PI;
    }));
  }
  const tint = k => { const free = bugs.filter(b => !b.userData.used).slice(0, 8); free.forEach(b => { b.userData.used = 1; b.userData.mat.color = C(colors[k]); b.userData.mat.emissive = C(colors[k]); b.userData.mat.emissiveIntensity = .3; }); if (st && free[0]) st.burst(free[0].position, colors[k], 20, 1.4); };
  const items = [
    ["yogurt", L("Bacteria that turn milk into yoghurt", "Bacterias que convierten la leche en yogur"), "help", L("Helpful: they sour the milk into yoghurt.", "Útil: convierten la leche en yogur.")],
    ["strep", L("E. coli O157, a cause of food poisoning", "E. coli O157, causa de intoxicación alimentaria"), "harm", L("Harmful: this strain can cause food poisoning.", "Dañina: esta cepa causa intoxicación alimentaria.")],
    ["nodules", L("Bacteria in root bumps that feed plants nitrogen", "Bacterias en bultos de las raíces que dan nitrógeno"), "help", L("Helpful: they give the plant nitrogen.", "Útil: dan nitrógeno a la planta.")],
    ["compost", L("Bacteria rotting food scraps into soil", "Bacterias que pudren restos y hacen suelo"), "help", L("Helpful: they recycle nutrients.", "Útil: reciclan nutrientes.")],
    ["spring", L("Archaea living in a boiling hot spring", "Arqueas en una fuente termal hirviendo"), "extreme", L("Extreme survivor: archaea can live in boiling or very salty water.", "Superviviente extremo: las arqueas viven en agua hirviendo o muy salada.")],
    ["plaque", L("Mouth bacteria that rot teeth", "Bacterias de la boca que pican los dientes"), "harm", L("Harmful: their acid damages teeth.", "Dañina: su ácido daña los dientes.")],
    ["salt", L("Archaea that turn a salt lake pink", "Arqueas que tiñen de rosa un lago salado"), "extreme", L("Extreme survivor: very few living things cope with that much salt.", "Superviviente extremo: pocos seres aguantan tanta sal.")],
  ].map(([id, name, bin, why]) => ({ id, name, bin, why, img: `photos/${id}.jpg` }));
  sorter(ctx, { items, bins: [["help", L("Helpful", "Útil")], ["harm", L("Harmful", "Dañina")], ["extreme", L("Extreme survivor", "Superviviente extremo")]],
    onPlace: (it, k) => tint(k),
    onDone: () => ctx.done(L("Most bacteria are not germs: many keep us and the soil alive.", "La mayoría no son gérmenes: muchas nos ayudan a vivir a nosotros y al suelo.")) });
  loadCredits(ctx.panel, items.map(i => i.id));
}

/* --------------------------------------------------------- 3. fungus kitchen */
function kitchen(ctx) {
  const st = ctx.stage3d({ cam: { theta: .2, phi: 1.15, dist: 7.5, target: [0, .8, 0] }, skyLight: 0xfff3e0, groundLight: 0x3a2a1c, limits: { minDist: 4, maxDist: 12 } });
  let temp = 20, sugar = true, rise = 0, running = false, clock = 0;
  let dough, holes = [], steam = [];
  if (st) {
    st.scene.background = canvasTex(16, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#4a3426"); gr.addColorStop(1, "#140d09"); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
    st.scene.add(mesh(new T.BoxGeometry(9, .4, 6), std(0xffffff, .55, 0, { map: noiseTex("#8a5a34", .25, 2600, [3, 2]) }), 0, -.2, 0));
    const pts = []; for (let i = 0; i <= 12; i++) { const a = i / 12; pts.push(new T.Vector2(.7 + Math.sin(a * 1.45) * 1.05, a * 1.45)); }
    st.scene.add(mesh(new T.LatheGeometry(pts, 48), glassMat(0xdff6ff, .28), 0, 0, 0, false));
    dough = mesh(new T.SphereGeometry(1.2, 48, 32), std(0xf0dcae, .85, 0, { bumpMap: noiseTex("#808080", .5, 2200), bumpScale: .06 }), 0, .55, 0); st.scene.add(dough);
    const r = rng(14);
    for (let i = 0; i < 60; i++) { const a = r() * 6.283, b = Math.acos(r()); const h = mesh(new T.SphereGeometry(.04 + r() * .07, 10, 8), glassMat(0xfff6dc, .6), 0, 0, 0, false); h.userData.d = new T.Vector3(Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)); st.scene.add(h); holes.push(h); }
    for (let i = 0; i < 14; i++) { const s = glowSprite(0xffffff, .7); s.material.opacity = 0; s.position.set((r() - .5) * 1.6, 2 + r() * 2, (r() - .5)); st.scene.add(s); steam.push(s); }
    st.onFrame.push((dt, t) => {
      const h = .55 + rise / 100 * .75; dough.scale.set(1, h, 1); dough.position.y = .2 + h * .7;
      holes.forEach((o, i) => { o.visible = i < rise * .6; o.position.set(o.userData.d.x * 1.19, dough.position.y + o.userData.d.y * 1.19 * h, o.userData.d.z * 1.19); o.scale.setScalar(1 + (reduced() ? 0 : Math.sin(t * 3 + i) * .15)); });
      steam.forEach((s, i) => { s.material.opacity = temp >= 60 ? .22 : 0; if (!reduced()) { s.position.y += dt * .4; if (s.position.y > 4.2) s.position.y = 2; } });
    });
  }
  const m = meter(ctx.panel, L("Dough height", "Altura de la masa"));
  const pill = el("span", "ls-pill"); ctx.overlay.append(pill);
  slider(ctx.panel, L("Water temperature", "Temperatura del agua"), 0, 80, temp, v => { temp = v; }, v => v + " °C");
  chips(ctx.panel, [["y", L("Add sugar", "Con azúcar")], ["n", L("No sugar", "Sin azúcar")]], k => { sugar = k === "y"; }, "y");
  const seen = ctx.store.seen || (ctx.store.seen = {});
  const tasks = el("p", "ls-note"); ctx.panel.append(tasks);
  let quiz = false;
  const go = btn(L("Mix and wait", "Mezclar y esperar"), () => {
    if (running) return; running = true; rise = 0; clock = 0; go.disabled = true; sfx("pop");
    const speed = !sugar ? .06 : temp < 15 ? .15 : temp >= 55 ? 0 : temp > 42 ? .35 : 1;
    ctx.every(80, () => {
      if (!running) return; clock++; rise = Math.min(100 * speed, rise + 3 * speed); m.set(rise);
      if (clock >= 40) {
        running = false; go.disabled = false;
        const k = !sugar ? "nosugar" : temp >= 55 ? "hot" : temp < 15 ? "cold" : temp >= 25 && temp <= 42 ? "warm" : "cool";
        const msg = { warm: L("Warm and fed: the yeast ferments fast and its carbon dioxide gas puffs up the dough.", "Templada y con azúcar: la levadura fermenta rápido y su dióxido de carbono hincha la masa."), hot: L("Too hot: the yeast is killed, so no gas and no rise.", "Demasiado caliente: la levadura muere, no hay gas ni subida."), cold: L("Cold: the yeast is alive but very slow.", "Fría: la levadura vive pero va muy lenta."), cool: L("It rises slowly. Try a warmer mix.", "Sube despacio. Prueba más templada."), nosugar: L("No sugar, no food for the yeast, so hardly any gas.", "Sin azúcar la levadura no tiene alimento y casi no hay gas.") }[k];
        if (!seen[k] && k !== "cool") { seen[k] = 1; ctx.save(); ctx.good(msg); if (st) st.burst(dough.position, 0xfff1c0, 30); } else ctx.say(msg, k === "warm");
        paint();
      }
    });
  }, "ls-btn");
  ctx.panel.append(go);
  function paint() {
    const need = [["warm", L("make it rise well", "que suba bien")], ["hot", L("find what heat does", "qué hace el calor")], ["nosugar", L("test it without food", "probar sin alimento")]];
    tasks.innerHTML = need.map(([k, t]) => (seen[k] ? "✓ " : "○ ") + t).join(" &nbsp; ");
    if (need.every(([k]) => seen[k]) && !quiz) {
      quiz = true;
      quizQueue(ctx, { steps: [
        { q: L("Fungi do not photosynthesise or swallow food. How do they feed?", "Los hongos no hacen fotosíntesis ni tragan comida. ¿Cómo se alimentan?"), options: [
          [L("They absorb nutrients from what they grow on", "Absorben nutrientes de donde crecen"), true, L("Yes: mould and mushrooms digest outside the body and absorb the result.", "Sí: mohos y setas digieren fuera y absorben el resultado.")],
          [L("They make sugar using light in their caps", "Fabrican azúcar con luz en el sombrero"), false, L("Fungi have no chloroplasts.", "Los hongos no tienen cloroplastos.")],
          [L("They chase and swallow tiny insects", "Persiguen y tragan insectos pequeños"), false, L("Fungi have no mouth.", "Los hongos no tienen boca.")]] },
        { q: L("A fallen log slowly disappears under mushrooms. What job are they doing?", "Un tronco caído desaparece poco a poco bajo las setas. ¿Qué trabajo hacen?"), options: [
          [L("Producers: they build the log bigger", "Productores: hacen crecer el tronco"), false, L("The log is shrinking, not growing.", "El tronco se reduce, no crece.")],
          [L("Decomposers: they recycle dead matter", "Descomponedores: reciclan materia muerta"), true, L("Correct. Without decomposers, dead material would pile up.", "Correcto. Sin ellos se acumularía la materia muerta.")],
          [L("Pollinators: they carry pollen to it", "Polinizadores: le llevan polen"), false, L("Pollen belongs to flowering plants.", "El polen es de las plantas con flor.")]] },
        { q: L("Which medicine did scientists first get from a mould?", "¿Qué medicamento se obtuvo primero de un moho?"), options: [
          [L("Penicillin, an antibiotic against bacteria", "La penicilina, un antibiótico contra bacterias"), true, L("Yes: Penicillium mould gave us penicillin. Antibiotics do not work on viruses.", "Sí: el moho Penicillium nos dio la penicilina. Los antibióticos no sirven contra virus.")],
          [L("A vaccine that stops broken bones", "Una vacuna contra huesos rotos"), false, L("Vaccines train the body against germs.", "Las vacunas entrenan contra gérmenes.")],
          [L("Glucose, a sugar for tired muscles", "Glucosa, azúcar para músculos cansados"), false, L("Glucose comes from food and plants.", "La glucosa viene de alimentos y plantas.")]] },
      ], onDone: () => ctx.done(L("Bread, medicine and recycling: fungi do far more than grow mushrooms.", "Pan, medicinas y reciclaje: los hongos hacen mucho más que setas.")) });
    }
  }
  paint();
}

/* ---------------------------------------------------------- 4. outbreak town */
function town(ctx) {
  const st = ctx.stage3d({ cam: { theta: .4, phi: .8, dist: 13, target: [0, 0, 0] }, limits: { minDist: 8, maxDist: 20 }, shadowRange: 9 });
  const N = 60, r = rng(31), people = [];
  let vax = 0, wash = false, isolate = false, running = false, peak = 0, ticks = 0;
  for (let i = 0; i < N; i++) people.push({ x: (r() - .5) * 9, z: (r() - .5) * 7, a: r() * 6.283, s: "ok", left: 0 });
  const col = { ok: 0x4ea8ff, sick: 0xff5d6c, rec: 0x9aa7b4, vax: 0x5ee08a };
  if (st) {
    st.scene.background = canvasTex(16, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#26506b"); gr.addColorStop(1, "#0c1a25"); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
    const ground = mesh(new T.BoxGeometry(11, .3, 9), std(0xffffff, .9, 0, { map: noiseTex("#8d9a86", .22, 2400, [3, 3]) }), 0, -.16, 0); st.scene.add(ground);
    for (let i = 0; i < 10; i++) { const x = -5 + (i % 5) * 2.5, z = i < 5 ? -4.1 : 4.1, h = .6 + r() * .9; st.scene.add(mesh(new T.BoxGeometry(1.2, h, .6), std([0xd9a26b, 0xc96f6f, 0x7f9fc4][i % 3], .8), x, h / 2, z)); st.scene.add(mesh(new T.ConeGeometry(.85, .45, 4), std(0x6b4b3a, .8), x, h + .22, z)); }
    people.forEach(p => {
      const g = new T.Group(), mat = new T.MeshStandardMaterial({ roughness: .55 });
      g.add(mesh(new T.CylinderGeometry(.11, .15, .36, 14), mat, 0, .2, 0)); g.add(mesh(new T.SphereGeometry(.13, 16, 12), mat, 0, .52, 0));
      const halo = glowSprite(0xff5d6c, .9); halo.position.y = .4; g.add(halo); st.scene.add(g); p.g = g; p.mat = mat; p.halo = halo;
    });
    st.onFrame.push((dt, t) => people.forEach((p, i) => {
      p.g.position.set(p.x, reduced() || !running ? 0 : Math.abs(Math.sin(t * 8 + i)) * .05, p.z);
      p.mat.color = C(col[p.s]); p.halo.visible = p.s === "sick";
    }));
  }
  const sickM = meter(ctx.panel, L("Sick now", "Enfermos ahora")), allM = meter(ctx.panel, L("Ever infected", "Contagiados en total"));
  const pill = el("span", "ls-pill", L("Blue: healthy · Red: sick · Grey: recovered · Green: vaccinated", "Azul: sano · Rojo: enfermo · Gris: recuperado · Verde: vacunado")); ctx.overlay.append(pill);
  const reset = () => {
    const rr = rng(77); people.forEach(p => { p.x = (rr() - .5) * 9; p.z = (rr() - .5) * 7; p.a = rr() * 6.283; p.s = "ok"; p.left = 0; });
    const nv = Math.round(N * vax / 100); for (let i = 0; i < nv; i++) people[(i * 7 + 3) % N].s = "vax";
    people.filter(p => p.s === "ok").slice(0, 2).forEach(p => { p.s = "sick"; p.left = 45; });
    peak = 0; ticks = 0; stats();
  };
  const stats = () => {
    const sick = people.filter(p => p.s === "sick").length, ever = people.filter(p => p.s === "sick" || p.s === "rec").length;
    peak = Math.max(peak, sick); sickM.set(sick / N * 100, String(sick), sick > 15 ? "bad" : sick > 6 ? "warn" : ""); allM.set(ever / N * 100, `${ever}/${N}`, ever > N / 2 ? "bad" : "");
    return { sick, ever };
  };
  slider(ctx.panel, L("People vaccinated", "Personas vacunadas"), 0, 90, 0, v => { vax = v; if (!running) reset(); }, v => v + "%");
  const tg = el("div", "ls-row"); ctx.panel.append(tg);
  const toggle = (label, fn) => { const b = btn(label, () => { const on = b.getAttribute("aria-pressed") !== "true"; b.setAttribute("aria-pressed", String(on)); fn(on); }); b.setAttribute("aria-pressed", "false"); tg.append(b); };
  toggle(L("Hand washing", "Lavado de manos"), v => wash = v); toggle(L("Sick stay home", "Enfermos en casa"), v => isolate = v);
  const tasks = el("p", "ls-note"); ctx.panel.append(tasks);
  let quiz = false;
  const step = () => {
    ticks++;
    const p0 = (wash ? .05 : .11);
    people.forEach(p => {
      const still = isolate && p.s === "sick";
      if (!still) { p.a += (Math.random() - .5) * .9; p.x += Math.cos(p.a) * .16; p.z += Math.sin(p.a) * .16; if (Math.abs(p.x) > 4.8) { p.a = Math.PI - p.a; p.x = Math.sign(p.x) * 4.8; } if (Math.abs(p.z) > 3.6) { p.a = -p.a; p.z = Math.sign(p.z) * 3.6; } }
    });
    const carriers = people.filter(p => p.s === "sick");
    carriers.forEach(c => {
      people.forEach(p => { if (p.s === "ok" && Math.hypot(p.x - c.x, p.z - c.z) < .75 && Math.random() < p0 * (isolate ? .35 : 1)) { p.s = "sick"; p.left = 45; } });
      if (--c.left <= 0) c.s = "rec";
    });
  };
  const go = btn(L("Release the virus", "Soltar el virus"), () => {
    if (running) return; reset(); running = true; go.disabled = true; sfx("zap");
    const id = ctx.every(90, () => {
      if (!running) return; step(); const { sick, ever } = stats();
      if (sick === 0 || ticks > 320) {
        running = false; clearInterval(id); go.disabled = false;
        if (vax === 0 && !wash && !isolate) { if (!ctx.store.base) { ctx.store.base = ever; ctx.save(); ctx.good(L(`With no protection the virus reached ${ever} of ${N} people. It spreads by passing from host to host.`, `Sin protección el virus llegó a ${ever} de ${N} personas. Se propaga de huésped en huésped.`)); } else ctx.say(L(`No protection: ${ever} infected.`, `Sin protección: ${ever} contagiados.`)); }
        else if (ever <= 15) { if (!ctx.store.won) { ctx.store.won = 1; ctx.save(); ctx.good(L(`Only ${ever} infected. With fewer hosts to jump to, the outbreak dies out.`, `Solo ${ever} contagiados. Con menos huéspedes, el brote se apaga.`), 15); } else ctx.say(L(`Only ${ever} infected.`, `Solo ${ever} contagiados.`), true); }
        else ctx.say(L(`${ever} infected. Add more protection and try again.`, `${ever} contagiados. Añade más protección y prueba otra vez.`), false);
        paint();
      }
    });
  }, "ls-btn");
  ctx.panel.append(go);
  function paint() {
    tasks.innerHTML = (ctx.store.base ? "✓ " : "○ ") + L("run it with no protection", "pruébalo sin protección") + " &nbsp; " + (ctx.store.won ? "✓ " : "○ ") + L("keep it to 15 people or fewer", "que no pase de 15 personas");
    if (ctx.store.base && ctx.store.won && !quiz) {
      quiz = true;
      quizQueue(ctx, { steps: [
        { q: L("Why do most scientists say a virus is not alive?", "¿Por qué la mayoría de los científicos dicen que un virus no está vivo?"), options: [
          [L("It is not a cell and cannot copy itself without a host", "No es una célula y no se copia sin un huésped"), true, L("Exactly: no cells, no energy use, no growth, and it needs a host to reproduce.", "Exacto: sin células, sin usar energía, sin crecer y necesita huésped.")],
          [L("It is too small for any microscope to show", "Es demasiado pequeño para cualquier microscopio"), false, L("Electron microscopes can show viruses.", "El microscopio electrónico los muestra.")],
          [L("It only ever infects plants, never people", "Solo infecta plantas, nunca personas"), false, L("You have probably had a cold virus.", "Seguro que has tenido un virus del resfriado.")]] },
        { q: L("How does a vaccine protect you?", "¿Cómo te protege una vacuna?"), options: [
          [L("It trains your body to recognise the germ before you meet it", "Entrena al cuerpo para reconocer el germen antes"), true, L("Yes. Your defences are ready, and you are less likely to pass it on.", "Sí. Tus defensas están listas y es más difícil que contagies.")],
          [L("It washes every virus off your hands and skin", "Elimina los virus de las manos y la piel"), false, L("That is what soap helps with.", "De eso se encarga el jabón.")],
          [L("It kills all bacteria living inside your gut", "Mata todas las bacterias del intestino"), false, L("Vaccines do not do that.", "Las vacunas no hacen eso.")]] },
      ], onDone: () => ctx.done(L("You stopped an outbreak using vaccines and good habits.", "Has frenado un brote con vacunas y buenos hábitos.")) });
    }
  }
  reset(); paint();
}

export function simulation(host, api) {
  mountLab(host, api, { missions: [
    { id: "algae", tab: ["Ocean bloom", "Floración marina"], brief: ["Grow algae with light and nutrients and watch the oxygen rise.", "Cultiva algas con luz y nutrientes y mira subir el oxígeno."], build: ocean },
    { id: "bacteria", tab: ["Bacteria lab", "Laboratorio de bacterias"], brief: ["Sort each real case. Are these microbes helpful, harmful or extreme survivors?", "Clasifica cada caso real. ¿Son microbios útiles, dañinos o supervivientes extremos?"], build: dish },
    { id: "fungi", tab: ["Fungus kitchen", "Cocina de hongos"], brief: ["Yeast is a fungus. Find the conditions that make bread dough rise.", "La levadura es un hongo. Descubre qué hace subir la masa del pan."], build: kitchen },
    { id: "virus", tab: ["Outbreak", "Brote"], brief: ["A virus arrives in town. Run it, then stop it.", "Un virus llega al pueblo. Suéltalo y después frénalo."], build: town },
  ] });
}
