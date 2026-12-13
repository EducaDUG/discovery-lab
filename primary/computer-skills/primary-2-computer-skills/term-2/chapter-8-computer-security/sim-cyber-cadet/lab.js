import { mountActivity } from "../../../../../../engine/engine.js?v=33";
import { mysteryCard } from "../../../../../../engine/game/mystery.js?v=25";
import { L, sfx, el, shuffle, mountHQ, photoNotice, photoLabel, credit } from "../cyber-kit.js?v=1";

const RANKS = [[0, L("Recruit", "Recluta")], [60, L("Cadet", "Cadete")], [160, L("Guardian", "Guardián")], [280, L("Cyber Shield", "Ciberescudo")]];

/* ---------------- 1. Secret Vault ---------------- */
const ITEMS = [
  [L("Full name", "Nombre completo"), "📛", true], [L("Home address", "Dirección de casa"), "🏠", true],
  [L("Phone number", "Número de teléfono"), "📱", true], [L("School name", "Nombre del colegio"), "🏫", true],
  [L("Password", "Contraseña"), "🔑", true], [L("Favourite animal", "Animal favorito"), "🦊", false],
  [L("Favourite colour", "Color favorito"), "🎨", false], [L("Best book", "Mejor libro"), "📚", false],
  [L("Photo of you in school uniform", "Foto tuya con el uniforme del cole"), "📸", true], [L("A joke", "Un chiste"), "😂", false],
];
const vault = {
  id: "vault", name: L("Secret Vault", "La caja fuerte"),
  brief: L("Cards fly in one by one. Send private information to the VAULT. Send things that are fine to share to the BILLBOARD.", "Las tarjetas llegan de una en una. Guarda la información privada en la CAJA FUERTE. Lo que se puede compartir va a la CARTELERA."),
  mount(a) {
    const S = a.stage, p = a.st.p.vault || (a.st.p.vault = { i: 0, ok: 0 });
    let door, card, busy = false;
    if (S) {
      S.view3(0, .3, 14, [0, 2, 0]);
      S.box(4, 4.4, 3, 0x4a5a7a, { at: [-4.6, 2.2, -1], metal: .8, rough: .3, to: undefined }).userData.pick = "vault";
      door = S.grp([-4.6, 2.2, .6]); S.cyl(1.55, 1.55, .35, 0x9fb0c8, { to: door, metal: .9, rough: .25 }).rotation.x = Math.PI / 2;
      for (let i = 0; i < 4; i++) S.box(2.3, .16, .2, 0xffd34d, { to: door, at: [0, 0, .28], metal: .8 }).rotation.z = i * Math.PI / 4;
      door.userData.pick = "vault";
      const b = S.grp([4.6, 0, -.6]); S.box(.3, 3, .3, 0x33415f, { to: b, at: [-1.6, 1.5, 0] }); S.box(.3, 3, .3, 0x33415f, { to: b, at: [1.6, 1.5, 0] });
      S.box(4.6, 2.4, .25, 0xf2f6ff, { to: b, at: [0, 3.6, 0], glow: 0x223355 }); b.userData.pick = "board";
      S.label(L("VAULT · private", "CAJA FUERTE · privado"), { at: [-4.6, 5.2, 0], scale: 4, edge: "#ffd34d" });
      S.label(L("BILLBOARD · share", "CARTELERA · compartir"), { at: [4.6, 5.6, 0], scale: 4, edge: "#2bf0a0" });
      S.frame((t) => { if (card) card.position.y = card.userData.y + Math.sin(t * 2) * .12; });
      S.onPick((k) => choose(k === "vault"));
    }
    const q = el("div", "cy-card"), row = el("div", "cy-opts");
    const bv = el("button", "cy-btn", "🔒 " + L("Vault (keep private)", "Caja fuerte (privado)")), bb = el("button", "cy-btn", "📢 " + L("Billboard (OK to share)", "Cartelera (se puede compartir)"));
    bv.type = bb.type = "button"; bv.onclick = () => choose(true); bb.onclick = () => choose(false);
    row.append(bv, bb); a.dock.append(q, row);
    function next() {
      if (p.i >= ITEMS.length) { row.hidden = true; q.innerHTML = `<p class="cy-big">${p.ok}/${ITEMS.length} ${L("sorted right first time.", "bien a la primera.")}</p><p>${L("Name, address, phone, school, password and photos that show them stay private.", "Nombre, dirección, teléfono, colegio, contraseña y las fotos que los muestren son privados.")}</p>`; a.finish("vault"); return; }
      const [n, icon] = ITEMS[p.i];
      q.innerHTML = `<p class="cy-big">${icon} ${n}</p><p>${L("Card", "Tarjeta")} ${p.i + 1}/${ITEMS.length}</p>`;
      if (S) { card = S.label(`${icon} ${n}`, { at: [0, 8, 1.5], scale: 3.6, h: 220 }); card.userData.y = 2.6; S.tween(card, "position", [0, 2.6, 1.5], 600); }
      p.missed = false; busy = false;
    }
    function choose(toVault) {
      if (busy || p.i >= ITEMS.length) return;
      const [n, , priv] = ITEMS[p.i];
      if (toVault !== priv) { p.missed = true; a.bad(priv ? L(`${n} can help a stranger find you. Keep it private.`, `${n} puede ayudar a un desconocido a encontrarte. Es privado.`) : L(`${n} does not say who you are or where to find you. It is fine to share.`, `${n} no dice quién eres ni dónde estás. Se puede compartir.`)); return; }
      busy = true; if (!p.missed) p.ok++;
      a.log(L("Vault", "Caja fuerte"), n, toVault ? L("Kept private", "Privado") : L("Shared", "Compartido"), p.missed ? L("2nd try", "2º intento") : L("Right", "Bien"));
      const to = toVault ? [-4.6, 2.2, 1] : [4.6, 3.6, 0];
      sfx.play("whoosh");
      if (card && S) { const c = card; card = null; S.tween(c, "position", to, 650, () => { c.visible = false; S.burst(to, toVault ? 0xffd34d : 0x2bf0a0); S.punch(); }, 2); if (door && toVault) door.rotation.z += 1.2; }
      p.i++; a.good(toVault ? L("Locked away!", "¡Guardado!") : L("Up on the billboard!", "¡A la cartelera!"), null, 6);
      a.later(next, 800);
    }
    next();
  },
};

/* ---------------- 2. Footprint Trail ---------------- */
const ACTS = [
  ["web", "🌐", L("Visit a website", "Visitar una web")], ["acc", "👤", L("Make an account", "Crear una cuenta")],
  ["pic", "📷", L("Share a photo", "Compartir una foto")], ["com", "💬", L("Post a comment", "Publicar un comentario")],
];
const DRAFTS = [
  [L("\"Our team won today! What a match!\"", "«¡Hoy ha ganado nuestro equipo! ¡Qué partido!»"), true],
  [L("\"Home alone until 8pm, 14 Oak Street!\"", "«¡Solo en casa hasta las 8, calle Roble 14!»"), false],
  [L("\"Sam is so bad at drawing, look at this!\"", "«Sam dibuja fatal, ¡mirad esto!»"), false],
];
const trail = {
  id: "trail", name: L("Footprint Trail", "Rastro de huellas"),
  brief: L("Do things online and watch the footprints appear. Then try to delete them. Finally, decide which posts to send.", "Haz cosas en internet y mira cómo aparecen huellas. Luego intenta borrarlas. Al final decide qué publicaciones enviar."),
  mount(a) {
    const S = a.stage, p = a.st.p.trail || (a.st.p.trail = { acts: [], deleted: false, d: 0 });
    const prints = [];
    if (S) S.view3(.1, .75, 15, [0, .5, 0]);
    function print(k, fresh) {
      if (!S) return;
      const x = -7 + k * 1.35, z = Math.sin(k * 1.1) * 2.2, g = S.grp([x, .08, z]);
      [-.3, .3].forEach((dz, i) => { const f = S.ball(.34, 0x35d0ff, { to: g, at: [i * .45, 0, dz], glow: 0x1479a8 }); f.scale.set(1.3, .18, .75); });
      const act = ACTS.find((q) => q[0] === p.acts[k]);
      g.add(S.label(act[1], { at: [0, 1.1, 0], scale: 1.3, h: 512, size: 300, to: g }));
      prints.push(g); if (fresh) { S.burst([x, .5, z], 0x35d0ff); S.punch(); }
    }
    p.acts.forEach((_, k) => print(k));
    const row = el("div", "cy-opts"), after = el("div");
    ACTS.forEach(([id, icon, label]) => { const b = el("button", "cy-btn", icon + " " + label); b.type = "button"; b.onclick = () => {
      if (p.acts.length >= 10 && p.acts.includes(id)) return a.say(L("That is a long trail already!", "¡Ya hay un rastro muy largo!"));
      p.acts.push(id); sfx.play("pickup"); print(p.acts.length - 1, true); a.say(L(`Footprint ${p.acts.length}: ${label}.`, `Huella ${p.acts.length}: ${label}.`)); a.save(); step();
    }; row.append(b); });
    a.dock.append(row, after);
    let shown = 0;
    function step() {
      const kinds = new Set(p.acts).size;
      if (kinds >= 4 && shown < 1) {
        shown = 1;
        const c = el("div", "cy-card", `<p>${L("All four leave a trail. Now press delete on your photo.", "Las cuatro dejan rastro. Ahora pulsa borrar en tu foto.")}</p>`);
        const del = el("button", "cy-btn cy-go", "🗑️ " + L("Delete my photo", "Borrar mi foto")); del.type = "button";
        del.onclick = () => {
          del.disabled = true; p.deleted = true;
          if (S) { const k = p.acts.indexOf("pic"), g = prints[k]; if (g) { S.tween(g, "scale", [.05, .05, .05], 500, () => S.tween(g, "scale", [1, 1, 1], 600)); S.label(L("A copy is still there!", "¡Queda una copia!"), { at: [g.position.x, 2.6, g.position.z], scale: 3.2, edge: "#ff5d76" }); } }
          sfx.play("wrong"); a.say(L("Deleted from your page, but someone may already have saved or shared a copy.", "Borrada de tu página, pero alguien puede haber guardado o compartido una copia."), "bad");
          a.log(L("Trail", "Rastro"), L("Delete a photo", "Borrar una foto"), L("Pressed delete", "Pulsé borrar"), L("A copy remained", "Quedó una copia"));
          a.later(draft, 1400);
        };
        c.append(del); after.append(c);
        if (p.deleted) { del.disabled = true; draft(); }
      }
    }
    function draft() {
      after.innerHTML = "";
      if (p.d >= DRAFTS.length) { a.finish("trail"); return; }
      const [text, ok] = DRAFTS[p.d];
      const c = el("div", "cy-card", `<p>${L("Think before you post", "Piensa antes de publicar")} (${p.d + 1}/3)</p><p class="cy-big">${text}</p>`), r = el("div", "cy-opts");
      [[true, "✅ " + L("Post it", "Publicar")], [false, "✋ " + L("Don't post", "No publicar")]].forEach(([v, label]) => { const b = el("button", "cy-btn", label); b.type = "button"; b.onclick = () => {
        if (v !== ok) return a.bad(ok ? L("This one is kind and shares nothing private.", "Esta es amable y no comparte nada privado.") : L("Look again: it shows where you are, or it could hurt someone.", "Mira otra vez: dice dónde estás o puede herir a alguien."));
        a.log(L("Trail", "Rastro"), L("Draft post", "Borrador") + " " + (p.d + 1), v ? L("Posted", "Publicado") : L("Not posted", "No publicado"), L("Safe", "Seguro"));
        p.d++; a.good(L("Smart choice.", "Buena decisión."), [0, 3, 0]); a.later(draft, 700);
      }; r.append(b); });
      c.append(r); after.append(c);
    }
    step();
  },
};

/* ---------------- 3. Stranger Radar ---------------- */
const CHATS = [
  ["StarKid77", L("What's your home address? I'll send you a present!", "¿Cuál es tu dirección? ¡Te mando un regalo!"), "ask"],
  ["Maya (" + L("your classmate", "tu compañera") + ")", L("What page is the maths homework?", "¿Qué página son los deberes de mates?"), "safe"],
  ["xX_Pro_Xx", L("Let's meet at the park. Don't tell your parents!", "Quedamos en el parque. ¡No se lo digas a tus padres!"), "meet"],
  ["WINNER-BOT", L("You won 10,000 game coins AND a free phone! Click now!", "¡Has ganado 10.000 monedas Y un móvil gratis! ¡Pincha ya!"), "prize"],
  [L("Grandpa", "El abuelo"), L("See you at dinner on Sunday!", "¡Nos vemos el domingo en la cena!"), "safe"],
  ["CoolGamer", L("Send me a photo or I will be angry with you.", "Mándame una foto o me enfado contigo."), "bad"],
];
const FLAGS = { ask: L("Asks for private information", "Pide información privada"), meet: L("Wants to meet secretly", "Quiere quedar en secreto"), prize: L("Offers an unbelievable prize", "Ofrece un premio increíble"), bad: L("Makes you uncomfortable", "Te hace sentir incómodo") };
const radar = {
  id: "radar", name: L("Stranger Radar", "Radar de desconocidos"),
  brief: L("Messages arrive on the radar. Which are safe, and which are red flags? Name the flag.", "Llegan mensajes al radar. ¿Cuáles son seguros y cuáles son señales de alarma? Di cuál."),
  mount(a) {
    const S = a.stage, p = a.st.p.radar || (a.st.p.radar = { i: 0 });
    let blip;
    const spot = (k) => [Math.cos(k * 1.9) * (2 + (k % 3)), .5, Math.sin(k * 1.9) * (2 + (k % 3))];
    if (S) {
      S.view3(.2, .85, 14, [0, .5, 0]);
      S.cyl(5.2, 5.4, .5, 0x0d3b34, { at: [0, .25, 0] });
      [1.6, 3.2, 4.8].forEach((r) => { S.torus(r, .05, 0x2bf0a0, { at: [0, .53, 0], glow: 0x107a50 }).rotation.x = Math.PI / 2; });
      const sweep = S.grp([0, .56, 0]); S.box(5, .05, .18, 0x7dffc6, { to: sweep, at: [2.5, 0, 0], glow: 0x2bf0a0 });
      S.frame((t) => { sweep.rotation.y = -t * 1.6; if (blip) blip.position.y = 1 + Math.abs(Math.sin(t * 3)) * .4; });
      for (let k = 0; k < p.i; k++) S.ball(.3, CHATS[k][2] === "safe" ? 0x2bf0a0 : 0xff5d76, { at: spot(k), glow: 0x222222 });
    }
    const box = el("div"); a.dock.append(box);
    function show() {
      box.innerHTML = "";
      if (p.i >= CHATS.length) { box.append(el("p", "cy-big", L("The radar is clear.", "El radar está despejado."))); a.ask({ prompt: L("A message worries you. What is the best first step?", "Un mensaje te preocupa. ¿Cuál es el mejor primer paso?"), options: [
        { label: L("Tell a trusted adult", "Contárselo a un adulto de confianza"), ok: true }, { label: L("Keep it a secret", "Guardar el secreto") }, { label: L("Argue with the sender", "Discutir con quien lo envió") } ],
        onRight: () => { a.good(L("Yes. You never have to handle it alone.", "Sí. No tienes que resolverlo sin ayuda."), [0, 3, 0]); a.finish("radar"); } }); return; }
      const [who, text, kind] = CHATS[p.i];
      if (S) blip = S.label("💬 " + who, { at: [spot(p.i)[0], 1.2, spot(p.i)[2]], scale: 2.8 });
      const c = el("div", "cy-card", `<p>${L("Message", "Mensaje")} ${p.i + 1}/${CHATS.length} · <strong>${who}</strong></p><p class="cy-big">“${text}”</p>`), r = el("div", "cy-opts");
      const opts = [["safe", "✅ " + L("Looks safe", "Parece seguro")], ...Object.entries(FLAGS).map(([k, v]) => [k, "🚩 " + v])];
      opts.forEach(([k, label]) => { const b = el("button", "cy-btn", label); b.type = "button"; b.onclick = () => {
        if (k !== kind) { b.classList.add("no"); return a.bad(kind === "safe" ? L("You know this person and nothing private is asked.", "Conoces a esta persona y no pide nada privado.") : L("Read it again: what exactly does the sender want?", "Léelo otra vez: ¿qué quiere exactamente quien lo envía?")); }
        r.querySelectorAll("button").forEach((x) => (x.disabled = true)); b.classList.add("ok");
        a.log(L("Radar", "Radar"), who, kind === "safe" ? L("Safe", "Seguro") : FLAGS[kind], L("Spotted", "Detectado"));
        if (blip) { blip.visible = false; S.ball(.3, kind === "safe" ? 0x2bf0a0 : 0xff5d76, { at: spot(p.i), glow: 0x222222 }); }
        p.i++; a.good(kind === "safe" ? L("Safe message.", "Mensaje seguro.") : L("Red flag caught!", "¡Señal de alarma cazada!"), spot(p.i - 1)); a.later(show, 800);
      }; r.append(b); });
      c.append(r); box.append(c);
    }
    show();
  },
};

/* ---------------- 4. Threat Zoo ---------------- */
const THREATS = [
  { id: "spy", n: "Spyware", es: "Spyware", icon: "👁️", color: 0x8a5cff, clue: L("Nothing looks broken, but something is quietly watching every key you press.", "Parece que todo va bien, pero algo vigila en silencio cada tecla que pulsas."), fix: "av" },
  { id: "ad", n: "Adware", es: "Adware", icon: "📢", color: 0xffb03a, clue: L("Pop-up adverts keep jumping out, again and again.", "Saltan anuncios emergentes una y otra vez."), fix: "web" },
  { id: "ran", n: "Ransomware", es: "Ransomware", icon: "⛓️", color: 0xff4d67, clue: L("Your files are locked with chains and a note asks for money.", "Tus archivos están encadenados y una nota pide dinero."), fix: "bak" },
  { id: "vir", n: L("Virus", "Virus"), es: "Virus", icon: "🦠", color: 0x44d17a, clue: L("Programs crash and copies of something nasty spread and damage the system.", "Los programas fallan y algo dañino se copia y estropea el sistema."), fix: "av" },
];
const FIXES = [["av", "🛡️ " + L("Anti-virus software", "Antivirus")], ["bak", "💾 " + L("A recent backup", "Una copia de seguridad reciente")], ["web", "🔒 " + L("Stick to secure, trusted websites", "Usar webs seguras y de confianza")]];
const threats = {
  id: "threats", name: L("Threat Zoo", "Zoo de amenazas"),
  brief: L("A threat attacks the computer. Watch what it does, name it, then pick the best shield.", "Una amenaza ataca el ordenador. Mira lo que hace, ponle nombre y elige el mejor escudo."),
  mount(a) {
    const S = a.stage, p = a.st.p.threats || (a.st.p.threats = { i: 0 });
    const order = [2, 0, 3, 1];
    const box = el("div"); a.dock.append(box);
    function scene(t) {
      if (!S) return null;
      S.clear(); S.view3(.25, .3, 13, [0, 2.2, 0]);
      S.box(1.2, 1.2, .5, 0x55678f, { at: [0, .6, -.2] }); S.box(3.2, .18, 1.8, 0x55678f, { at: [0, .1, 0] });
      S.box(6, 3.6, .3, 0x1c2744, { at: [0, 2.9, 0], metal: .7 }); S.box(5.6, 3.2, .05, 0x0f6bd8, { at: [0, 2.9, .17], glow: 0x0a3f80 });
      const bits = [];
      if (t.id === "spy") { const eye = S.grp([0, 4, 2]); S.ball(.7, 0xf4f7ff, { to: eye }); S.ball(.3, t.color, { to: eye, at: [0, 0, .55], glow: t.color, gi: .4 }); bits.push((s) => { eye.position.x = Math.sin(s * 1.3) * 3.4; eye.rotation.y = -Math.sin(s * 1.3) * .5; }); }
      if (t.id === "ad") for (let k = 0; k < 6; k++) { const c = S.label(["🎁 FREE!", "💰 WIN!", "🔥 CLICK!"][k % 3], { at: [-3 + (k % 3) * 3, 2 + Math.floor(k / 3) * 1.8, .8 + k * .12], scale: 2.4, bg: "#ffd34d", color: "#3a1d00", edge: "#ff7a00" }); bits.push((s) => { const q = (s * 1.4 + k * .5) % 3; c.visible = q < 2.3; c.scale.set(2.4 * Math.min(1, q * 3), .75 * Math.min(1, q * 3), 1); }); }
      if (t.id === "ran") { for (let k = 0; k < 4; k++) { const f = S.grp([-2.2 + k * 1.45, 2.9, .5]); S.box(.9, 1.15, .12, 0xf1f4ff, { to: f }); S.torus(.55, .09, 0x9aa3b8, { to: f, metal: .95 }).rotation.z = k; S.box(.4, .35, .2, t.color, { to: f, at: [0, -.35, .2] }); bits.push((s) => { f.rotation.z = Math.sin(s * 4 + k) * .06; }); } S.label("💰 " + L("PAY TO UNLOCK", "PAGA PARA ABRIR"), { at: [0, 5.3, .4], scale: 4, edge: "#ff4d67" }); }
      if (t.id === "vir") for (let k = 0; k < 7; k++) { const g = S.grp(); S.ball(.34, t.color, { to: g, glow: 0x0d4f26 }); for (let j = 0; j < 8; j++) { const n = new S.THREE.Vector3(Math.cos(j * 2.4), Math.sin(j * 1.7), Math.sin(j * 2.4)).normalize(); S.ball(.09, 0xc9ffd9, { to: g, at: [n.x * .42, n.y * .42, n.z * .42] }); } bits.push((s) => { g.position.set(Math.sin(s * .7 + k * 2) * 3, 2.9 + Math.cos(s * .9 + k) * 1.6, .9 + Math.sin(s + k) * .5); g.rotation.set(s, s * .7, 0); }); }
      S.frame((s) => bits.forEach((f) => f(s)));
      bits.forEach((f) => f(1));
    }
    function show() {
      box.innerHTML = "";
      if (p.i >= order.length) { a.say(L("All four threats identified!", "¡Las cuatro amenazas identificadas!"), "good"); a.finish("threats"); return; }
      const t = THREATS[order[p.i]]; scene(t);
      box.append(el("div", "cy-card", `<p>${L("Attack", "Ataque")} ${p.i + 1}/4</p><p class="cy-big">${t.clue}</p>`));
      a.ask({ prompt: L("Which threat is it?", "¿Qué amenaza es?"), options: THREATS.map((x) => ({ label: x.icon + " " + x.n, ok: x === t })),
        onRight: () => { a.good(L(`Yes, that is ${t.n}.`, `Sí, es ${t.n}.`), [0, 4, 1], 8);
          a.ask({ prompt: L("Which shield helps most here?", "¿Qué escudo ayuda más en este caso?"), options: FIXES.map(([id, label]) => ({ label, ok: id === t.fix })),
            onRight: (o) => { a.log(L("Zoo", "Zoo"), t.n, o.label.replace(/^\S+ /, ""), L("Blocked", "Bloqueada")); p.i++; a.good(t.id === "ran" ? L("A backup gives your files back without paying.", "Una copia te devuelve los archivos sin pagar.") : L("Shield up!", "¡Escudo activado!"), [0, 3, 1]); S?.punch(); a.later(show, 1300); } }); } });
    }
    show();
  },
};

/* ---------------- 5. Gatekeeper: AuthN, AuthZ, CIA ---------------- */
const VISITORS = [
  { who: L("Ana, a pupil", "Ana, alumna"), pass: true, wants: L("her own homework folder", "su propia carpeta de deberes"), allowed: true },
  { who: L("\"Ana\" with the wrong password", "«Ana» con la contraseña mal"), pass: false, wants: L("Ana's homework folder", "la carpeta de deberes de Ana"), allowed: true },
  { who: L("Leo, a pupil", "Leo, alumno"), pass: true, wants: L("the teachers' marks book", "el cuaderno de notas del profesorado"), allowed: false },
  { who: L("Ms Reed, a teacher", "La profesora Reed"), pass: true, wants: L("the marks book", "el cuaderno de notas"), allowed: true },
  { who: L("A stranger with no account", "Un desconocido sin cuenta"), pass: false, wants: L("the school photos", "las fotos del colegio"), allowed: false },
];
const CIA = [
  ["C", L("A classmate reads your private diary file.", "Un compañero lee tu diario privado.")],
  ["I", L("Someone secretly changes your test score from 6 to 10.", "Alguien cambia en secreto tu nota de 6 a 10.")],
  ["A", L("The class website is down the night before the deadline.", "La web de clase está caída la noche antes de la entrega.")],
  ["C", L("A list of pupils' phone numbers is posted online.", "Se publica en internet una lista con los teléfonos del alumnado.")],
  ["A", L("A power cut means nobody can open the library catalogue.", "Un apagón impide abrir el catálogo de la biblioteca.")],
  ["I", L("A download error scrambles the numbers in a spreadsheet.", "Un error de descarga desordena los números de una hoja de cálculo.")],
];
const CIAN = { C: L("Confidentiality", "Confidencialidad"), I: L("Integrity", "Integridad"), A: L("Availability", "Disponibilidad") };
const gate = {
  id: "gate", name: L("Gatekeeper", "El guardián"),
  brief: L("Guard the castle gate. First check who they are (authentication), then what they are allowed to do (authorisation). Then repair the three CIA pillars.", "Vigila la puerta del castillo. Primero comprueba quién es (autenticación) y después qué puede hacer (autorización). Luego repara los tres pilares CIA."),
  mount(a) {
    const S = a.stage, p = a.st.p.gate || (a.st.p.gate = { i: 0, c: 0 });
    const box = el("div"); a.dock.append(box);
    let doors = [], person, pillars = {};
    function castle() {
      if (!S) return;
      S.clear(); S.view3(0, .28, 15, [0, 2.4, 0]);
      [-5, 5].forEach((x) => { S.cyl(1.4, 1.6, 6, 0x8d93a8, { at: [x, 3, -1], rough: .9 }); S.mesh(new S.THREE.ConeGeometry(1.8, 2, 24), 0x3f57c4, { at: [x, 7, -1] }); });
      [-2.9, 2.9].forEach((x) => S.box(2.6, 4.6, .8, 0x9aa0b4, { at: [x, 2.3, -1], rough: .9 }));
      doors = [-.8, .8].map((x) => S.box(1.55, 4.2, .3, 0x7a4b23, { at: [x, 2.1, -1] }));
    }
    function visitor() {
      box.innerHTML = "";
      if (p.i >= VISITORS.length) return cia();
      const v = VISITORS[p.i];
      if (S) { castle(); person = S.grp([0, 0, 7]); S.cyl(.45, .7, 1.7, [0x35d0ff, 0xff9a3c, 0x2bf0a0, 0xff5d8f, 0x777f92][p.i], { to: person, at: [0, .85, 0] }); S.ball(.42, 0xd9a066, { to: person, at: [0, 2.1, 0] }); S.tween(person, "position", [0, 0, 2], 900); }
      const c = el("div", "cy-card", `<p>${L("Visitor", "Visitante")} ${p.i + 1}/${VISITORS.length}</p><p class="cy-big">${v.who}</p><p>${L("Password check:", "Comprobación de contraseña:")} <strong>${v.pass ? "✅ " + L("correct", "correcta") : "❌ " + L("wrong or none", "mal o ninguna")}</strong><br>${L("Wants to open:", "Quiere abrir:")} <strong>${v.wants}</strong></p>`);
      box.append(c);
      const right = !v.pass ? "authn" : v.allowed ? "in" : "authz";
      const r = el("div", "cy-opts");
      shuffle([["in", L("Let them in", "Dejar pasar")], ["authn", L("Stop: authentication failed (who are you?)", "Alto: falla la autenticación (¿quién eres?)")], ["authz", L("Stop: not authorised (not allowed)", "Alto: sin autorización (no permitido)")]]).forEach(([k, label]) => { const b = el("button", "cy-btn", label); b.type = "button"; b.onclick = () => {
        if (k !== right) { b.classList.add("no"); return a.bad(right === "authn" ? L("We cannot even be sure who this is. That comes first.", "Ni siquiera sabemos quién es. Eso va primero.") : right === "authz" ? L("We know who they are. Is that folder meant for them?", "Sabemos quién es. ¿Esa carpeta es para él o ella?") : L("Right person, and this belongs to them or their job.", "Es quien dice ser y le corresponde acceder.")); }
        r.querySelectorAll("button").forEach((x) => (x.disabled = true)); b.classList.add("ok");
        if (S) { if (right === "in") { S.tween(doors[0], "position", [-2.2, 2.1, -1], 600); S.tween(doors[1], "position", [2.2, 2.1, -1], 600, () => S.tween(person, "position", [0, 0, -4], 900)); } else S.tween(person, "position", [0, 0, 8], 700); }
        a.log(L("Gate", "Puerta"), v.who, label.split(":")[0], L("Correct", "Correcto")); p.i++;
        a.good(right === "in" ? L("Gate open!", "¡Puerta abierta!") : L("Gate stays shut.", "La puerta sigue cerrada."), [0, 3, 0]); a.later(visitor, 1800);
      }; r.append(b); });
      c.append(r);
    }
    function ciaScene() {
      if (!S) return;
      S.clear(); S.view3(0, .25, 14, [0, 2.6, 0]); pillars = {};
      Object.keys(CIAN).forEach((k, i) => { const g = S.grp([(i - 1) * 4.2, 0, 0]); S.cyl(1, 1.15, 4, [0x35d0ff, 0xa97bff, 0xff9a3c][i], { to: g, at: [0, 2, 0], metal: .5 }); S.box(2.5, .4, 2.5, 0xdfe6ff, { to: g, at: [0, 4.2, 0] }); S.label(k + " · " + CIAN[k], { to: g, at: [0, 5.3, 0], scale: 3.6 }); pillars[k] = g; });
      S.onPick(() => a.say(L("Use the buttons below to choose a pillar.", "Usa los botones para elegir un pilar.")));
    }
    function cia() {
      box.innerHTML = "";
      if (!S || !pillars.C) ciaScene();
      if (p.c >= CIA.length) { a.say(L("All three pillars stand firm.", "Los tres pilares se mantienen firmes."), "good"); a.finish("gate"); return; }
      const [k, text] = CIA[p.c], g = pillars[k];
      if (g) { S.tween(g, "scale", [1, .82, 1], 300, () => {}); }
      box.append(el("div", "cy-card", `<p>${L("Alarm", "Alarma")} ${p.c + 1}/${CIA.length}</p><p class="cy-big">🚨 ${text}</p>`));
      a.ask({ prompt: L("Which part of the CIA model is broken?", "¿Qué parte del modelo CIA se ha roto?"), options: Object.keys(CIAN).map((x) => ({ label: x + " · " + CIAN[x], ok: x === k })),
        onRight: () => { if (g) { S.tween(g, "scale", [1, 1, 1], 400); S.burst([g.position.x, 4.5, 0]); } a.log("CIA", L("Alarm", "Alarma") + " " + (p.c + 1), CIAN[k], L("Repaired", "Reparado")); p.c++; a.good(k === "C" ? L("Only allowed people should see it.", "Solo deben verlo quienes tienen permiso.") : k === "I" ? L("Information must stay accurate and unchanged.", "La información debe seguir exacta y sin cambios.") : L("It must be there when you need it.", "Debe estar disponible cuando la necesitas."), null, 8); a.later(cia, 1200); } });
    }
    visitor();
  },
};

/* ---------------- 6. Fortress: layers experiment ---------------- */
const LAYERS = [
  ["lock", "🚪", L("Door lock", "Cerradura"), 0xc58a4a], ["pw", "🔑", L("Password", "Contraseña"), 0xffd34d],
  ["av", "🛡️", L("Anti-virus", "Antivirus"), 0x2bf0a0], ["upd", "🔄", L("Updates", "Actualizaciones"), 0x35d0ff], ["bak", "💾", L("Backup", "Copia"), 0xa97bff],
];
/* 12 attacks, always the same, so every test is fair */
const WAVE = [["lock"], ["pw"], ["av", "upd"], ["lock"], ["upd"], ["pw"], ["av"], ["lock"], ["av", "upd"], ["pw"], ["upd"], ["av"]];
const fortress = {
  id: "fort", name: L("Fortress Test", "Prueba de la fortaleza"),
  brief: L("Your experiment! The same 12 attacks come every time. Switch security layers on or off, launch the attack and count how many are stopped. Test at least 3 different set-ups, including one with all five.", "¡Tu experimento! Siempre llegan los mismos 12 ataques. Activa o desactiva capas, lanza el ataque y cuenta cuántos se detienen. Prueba al menos 3 montajes distintos, incluido uno con las cinco."),
  mount(a) {
    const S = a.stage, p = a.st.p.fort || (a.st.p.fort = { on: [], runs: [] });
    let rings = {}, core, running = false, foes = [];
    if (S) {
      S.view3(.3, .55, 17, [0, 1.6, 0]);
      core = S.mesh(new S.THREE.OctahedronGeometry(1.1), 0x6fd8ff, { at: [0, 2.2, 0], glow: 0x1b7fb0, metal: .6 });
      S.cyl(1.3, 1.6, 1, 0x2a3a66, { at: [0, .5, 0] });
      LAYERS.forEach(([id, icon, , color], i) => { const r = 2.3 + i * .85; const g = S.grp(); const wall = S.mesh(new S.THREE.CylinderGeometry(r, r, 1.5 - i * .12, 56, 1, true), color, { to: g, at: [0, .75 - i * .06, 0], opacity: .34, glow: color, gi: .25 }); wall.material.side = S.THREE.DoubleSide; wall.material.depthWrite = false; S.torus(r, .08, color, { to: g, at: [0, 1.5 - i * .12, 0], glow: color, gi: .5 }).rotation.x = Math.PI / 2; g.add(S.label(icon, { to: g, at: [Math.sin(i * 1.3 - 1) * r, 2.2, Math.cos(i * 1.3 - 1) * r], scale: 1.2, h: 512, size: 300 })); rings[id] = g; });
      S.frame((t) => { core.rotation.y = t; core.position.y = 2.2 + Math.sin(t * 2) * .15; });
    }
    const paint = () => Object.entries(rings).forEach(([id, g]) => { const on = p.on.includes(id); S.tween(g, "scale", [1, on ? 1 : .02, 1], 300, () => { g.visible = p.on.includes(id); }); if (on) g.visible = true; });
    const toggles = el("div", "cy-opts"), go = el("button", "cy-btn cy-go", "⚔️ " + L("Launch the 12 attacks", "Lanzar los 12 ataques")), out = el("div", "cy-card");
    go.type = "button";
    LAYERS.forEach(([id, icon, label]) => { const b = el("button", "cy-btn", icon + " " + label); b.type = "button"; b.setAttribute("aria-pressed", p.on.includes(id)); b.onclick = () => { if (running) return; p.on = p.on.includes(id) ? p.on.filter((x) => x !== id) : [...p.on, id]; b.setAttribute("aria-pressed", p.on.includes(id)); sfx.play("click"); paint(); a.save(); }; toggles.append(b); });
    const table = () => { out.innerHTML = p.runs.length ? `<p class="cy-big">${L("Your tests", "Tus pruebas")}</p>` + p.runs.map((r, i) => `<p>${i + 1}. ${r.n} ${r.n === 1 ? L("layer", "capa") : L("layers", "capas")} (${r.names || L("none", "ninguna")}): <strong>${r.stopped}/12</strong> ${L("stopped", "detenidos")}</p>`).join("") : `<p>${L("No tests yet. Tip: try none, then one, then all five.", "Aún no hay pruebas. Pista: ninguna, luego una y luego las cinco.")}</p>`; };
    go.onclick = () => {
      if (running) return; running = true; go.disabled = true;
      const on = p.on.slice(); let stopped = 0;
      WAVE.forEach((beats, k) => a.later(() => {
        const block = LAYERS.map((l) => l[0]).reverse().find((id) => on.includes(id) && beats.includes(id));
        const i = LAYERS.findIndex((l) => l[0] === block), ang = k * 2.4;
        if (S) {
          const foe = S.ball(.3, 0xff3b57, { at: [Math.sin(ang) * 10, 1, Math.cos(ang) * 10], glow: 0x8a0018 });
          const r = block ? 2.3 + i * .85 : .9;
          S.tween(foe, "position", [Math.sin(ang) * r, 1.2, Math.cos(ang) * r], 650, () => { foe.visible = false; S.burst([foe.position.x, 1.2, foe.position.z], block ? 0x2bf0a0 : 0xff3b57, 24); if (!block) { S.punch(); S.tween(core, "scale", [1.35, .7, 1.35], 100, () => S.tween(core, "scale", [1, 1, 1], 200)); } });
        }
        if (block) stopped++; sfx.play(block ? "pickup" : "thud");
        a.say(block ? L(`Attack ${k + 1}: stopped by ${LAYERS[i][2]}.`, `Ataque ${k + 1}: lo detiene ${LAYERS[i][2]}.`) : L(`Attack ${k + 1} got through!`, `¡El ataque ${k + 1} ha entrado!`), block ? "good" : "bad");
      }, k * 380));
      a.later(() => {
        running = false; go.disabled = false;
        const names = LAYERS.filter((l) => on.includes(l[0])).map((l) => l[2]).join(", ");
        const fresh = !p.runs.some((r) => r.names === names);
        p.runs.push({ n: on.length, names, stopped });
        a.log(L("Fortress", "Fortaleza"), L("12 attacks", "12 ataques"), on.length + " " + L("layers", "capas") + (names ? ": " + names : ""), stopped + "/12 " + L("stopped", "parados"));
        a.sim.setResult("fortress_best", Math.max(stopped, ...p.runs.map((r) => r.stopped)));
        if (on.includes("bak") && stopped < 12) a.say(L(`${stopped}/12 stopped. The backup cannot block attacks, but it can restore your files afterwards.`, `${stopped}/12 detenidos. La copia no bloquea ataques, pero luego recupera tus archivos.`)); else a.say(`${stopped}/12 ${L("attacks stopped.", "ataques detenidos.")}`, stopped > 8 ? "good" : "");
        if (fresh) a.xp(12, [0, 3, 0]);
        table();
        if (new Set(p.runs.map((r) => r.names)).size >= 3 && p.runs.some((r) => r.n === 5) && !a.st.done.fort) a.finish("fort");
        a.save();
      }, 12 * 380 + 800);
    };
    a.dock.append(toggles, go, out); paint(); table();
  },
};

/* ---------------- bonus questions (fresh, not the assessed ones) ---------------- */
const BONUS = () => [
  { q: L("A game asks for your real surname to make a nickname. You...", "Un juego pide tu apellido real para crear un apodo. Tú..."), options: [L("Invent a nickname instead", "Inventas un apodo"), L("Type your full name", "Escribes tu nombre completo"), L("Add your street too", "Añades también tu calle")], answer: 0, hook: L("Nicknames protect you.", "Los apodos te protegen.") },
  { q: L("A link arrives from someone unknown. Best move?", "Llega un enlace de alguien desconocido. ¿Qué haces?"), options: [L("Do not open it", "No abrirlo"), L("Open it quickly", "Abrirlo rápido"), L("Send it to friends", "Mandarlo a tus amigos")], answer: 0, hook: L("Unknown link: leave it.", "Enlace desconocido: ni tocarlo.") },
  { q: L("Which threat shows pop-up adverts?", "¿Qué amenaza muestra anuncios emergentes?"), options: ["Adware", "Ransomware", "Spyware"], answer: 0, hook: L("AD-ware shows ADs.", "AD-ware muestra anuncios (ads).") },
  { q: L("Why install software updates?", "¿Para qué instalar actualizaciones?"), options: [L("They fix weak spots", "Arreglan puntos débiles"), L("They hide your name", "Ocultan tu nombre"), L("They add adverts", "Añaden anuncios")], answer: 0, hook: L("Updates patch holes.", "Las actualizaciones tapan agujeros.") },
  { q: L("A fingerprint to open a tablet is...", "Usar la huella para abrir una tableta es..."), options: [L("Authentication", "Autenticación"), L("Authorisation", "Autorización"), L("A backup", "Una copia")], answer: 0, hook: L("It proves who you are.", "Demuestra quién eres.") },
  { q: L("Which letter of CIA means 'there when you need it'?", "¿Qué letra de CIA significa «disponible cuando lo necesitas»?"), options: ["A", "C", "I"], answer: 0, hook: L("A is for Availability.", "A de disponibilidad (Availability).") },
  { type: "order", topic: L("A worrying message", "Un mensaje preocupante"), q: L("Which step comes {pos}?", "¿Qué paso va {pos}?"), items: [L("Stop replying", "Dejar de contestar"), L("Keep the message", "Guardar el mensaje"), L("Tell a trusted adult", "Contárselo a un adulto"), L("Block the sender", "Bloquear a quien lo envía")], hook: L("Stop, save, tell, block.", "Para, guarda, cuenta, bloquea.") },
  { type: "match", q: L("Which goes with {a}?", "¿Qué va con {a}?"), pairs: [["Spyware", L("Watches you", "Te vigila")], ["Adware", L("Pop-up ads", "Anuncios")], ["Ransomware", L("Locks files", "Bloquea archivos")], [L("Virus", "Virus"), L("Damages the system", "Daña el sistema")]], hook: L("Each threat has its own trick.", "Cada amenaza tiene su truco.") },
];

const simulation = {
  orient(host) {
    photoLabel(host, {
      src: "photos/castle.jpg", alt: L("A real castle surrounded by a moat", "Un castillo real rodeado por un foso"),
      intro: L("A castle never relies on just one defence. Neither should your computer. Tap each number.", "Un castillo nunca confía en una sola defensa. Tu ordenador tampoco debería. Toca cada número."),
      credit: credit(["Paul Gillett", "CC BY-SA 2.0"]),
      spots: [
        { x: 74, y: 64, what: L("the moat", "el foso"), like: L("A first barrier that blocks many attacks, like anti-virus", "Una primera barrera que frena muchos ataques, como el antivirus"), why: L("It stops many attackers before they get close.", "Detiene a muchos atacantes antes de acercarse.") },
        { x: 29, y: 46, what: L("the entrance side", "el lado de la entrada"), like: L("A password check: who are you?", "Una comprobación de contraseña: ¿quién eres?"), why: L("Guards ask who you are before you enter.", "Los guardias preguntan quién eres antes de entrar.") },
        { x: 58, y: 47, what: L("the thick walls", "las gruesas murallas"), like: L("Updates that repair weak spots", "Actualizaciones que arreglan puntos débiles"), why: L("A repaired wall has no holes to crawl through.", "Una muralla reparada no tiene huecos.") },
        { x: 45, y: 24, what: L("a tower", "una torre"), like: L("A trusted lookout: a grown-up who helps you spot danger", "Un vigía: un adulto de confianza que te ayuda a ver el peligro"), why: L("From up high, trouble is seen early.", "Desde arriba el peligro se ve antes.") },
      ],
    });
  },
  observation(host) {
    photoNotice(host, [
      { src: "photos/footprints.jpg", alt: L("Many footprints in sand", "Muchas huellas en la arena"), q: L("What do you notice? Tap to look closer.", "¿Qué observas? Toca para mirar más."), credit: credit(["Friedrich Haag", "CC BY-SA 4.0"]), notes: [[L("How many?", "¿Cuántas?"), L("So many prints: every step left a mark.", "Muchísimas: cada paso dejó una marca.")], [L("Whose?", "¿De quién?"), L("Different patterns can be matched to different shoes.", "Los dibujos distintos se pueden relacionar con zapatos distintos.")], [L("Online?", "¿En internet?"), L("Online you leave prints too: visits, accounts, photos and comments.", "En internet también dejas huellas: visitas, cuentas, fotos y comentarios.")]] },
      { src: "photos/padlock.jpg", alt: L("A padlock holding a wooden door shut", "Un candado que cierra una puerta de madera"), q: L("And this one?", "¿Y esta?"), credit: credit(["Pmakuczynska", "CC BY 3.0"]), notes: [[L("What does it stop?", "¿Qué impide?"), L("It stops anyone without the key.", "Impide pasar a quien no tiene la llave.")], [L("What if the key is shared?", "¿Y si se comparte la llave?"), L("Then the lock protects nothing. Passwords work the same way.", "Entonces no protege nada. Con las contraseñas pasa igual.")], [L("Is one enough?", "¿Basta con uno?"), L("If it breaks, you want a second layer behind it.", "Si se rompe, conviene tener otra capa detrás.")]] },
    ], L("Look closely at two real things. Notice before anyone explains.", "Fíjate bien en dos cosas reales. Observa antes de que nadie lo explique."));
  },
  investigate(host, sim) {
    const hq = el("div"), bonus = el("div"); host.innerHTML = ""; host.append(hq, bonus);
    mountHQ(hq, sim, { stations: [vault, trail, radar, threats, gate, fortress], ranks: RANKS, title: L("Cadet training stations", "Estaciones de entrenamiento") });
    bonus.append(mysteryCard({ lang: document.documentElement.lang, questions: BONUS() }));
  },
};
mountActivity({ simulation }).catch((e) => { console.error(e); document.getElementById("lab-root").innerHTML = `<p class="nav-empty">${L("Something went wrong. Please refresh.", "Algo ha fallado. Recarga la página.")}</p>`; });
