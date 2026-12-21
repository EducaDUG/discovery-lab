import { mountActivity } from "../../../../../../engine/engine.js?v=37";
import { mysteryCard } from "../../../../../../engine/game/mystery.js?v=29";
import { L, sfx, el, shuffle, mountHQ, photoNotice, photoLabel, credit } from "../cyber-kit.js?v=1";

const RANKS = [[0, L("New Chief", "Comandante novato")], [70, L("Team Leader", "Jefe de equipo")], [180, L("Security Director", "Director de seguridad")], [300, L("Cyber Commander", "Cibercomandante")]];
const btn = (label, cls, fn) => { const b = el("button", "cy-btn " + (cls || ""), label); b.type = "button"; b.onclick = fn; return b; };

/* ---------------- 1. Password Forge (main experiment) ---------------- */
function crack(c) {
  if (c.word) return 0.001;
  let set = 26; if (c.cap) set += 26; if (c.num) set += 10; if (c.sym) set += 32;
  return Math.pow(set, c.len) / 1e10 / 2; /* seconds at ten billion guesses a second */
}
function human(s) {
  if (s < 1) return L("instantly", "al instante");
  const u = [[60, L("seconds", "segundos")], [60, L("minutes", "minutos")], [24, L("hours", "horas")], [365, L("days", "días")]];
  let v = s; for (const [d, name] of u) { if (v < d) return `${Math.round(v)} ${name}`; v /= d; }
  return v < 1e6 ? `${Math.round(v).toLocaleString()} ${L("years", "años")}` : L("millions of years", "millones de años");
}
const pass = {
  id: "pass", name: L("Password Forge", "Forja de contraseñas"),
  brief: L("Your experiment! Build a PRETEND password with the controls (never type a real one), then let the robot hacker attack. Test at least 4 different set-ups and change one thing at a time.", "¡Tu experimento! Construye una contraseña DE MENTIRA con los controles (nunca escribas una real) y deja que el robot hacker ataque. Prueba al menos 4 montajes y cambia una cosa cada vez."),
  mount(a) {
    const S = a.stage, p = a.st.p.pass || (a.st.p.pass = { len: 6, cap: false, num: false, sym: false, word: false, mfa: false, seen: [] });
    let bot, blocks = [], door, door2, busy = false;
    function build() {
      if (!S) return;
      blocks.forEach((b) => (b.visible = false)); blocks = [];
      for (let i = 0; i < p.len; i++) {
        const kind = p.word ? 0xff5d76 : p.sym && i % 4 === 3 ? 0xa97bff : p.num && i % 4 === 2 ? 0xffd34d : p.cap && i % 4 === 1 ? 0x2bf0a0 : 0x35d0ff;
        const b = S.box(.6, 1.2, .6, kind, { at: [(i - (p.len - 1) / 2) * .72, 1.2, .9], glow: kind, gi: .25 }); blocks.push(b);
        const ch = p.word ? "rexbuddyrexbuddy"[i] : p.sym && i % 4 === 3 ? "#" : p.num && i % 4 === 2 ? "7" : p.cap && i % 4 === 1 ? "K" : "a";
        b.add(S.label(ch, { to: b, at: [0, 0, .5], scale: .62, h: 512, size: 360 }));
      }
      door2.visible = p.mfa;
    }
    if (S) {
      S.view3(.15, .3, 13.5, [0, 2.4, 0]);
      S.box(11, .3, 2.4, 0x283a66, { at: [0, .35, 0], metal: .8 });
      door = S.box(11, 3.4, .25, 0x35d0ff, { at: [0, 2, -1.4], opacity: .18, glow: 0x35d0ff, gi: .2 });
      door2 = S.box(11, 3.4, .25, 0x2bf0a0, { at: [0, 2, -2.6], opacity: .3, glow: 0x2bf0a0, gi: .3 });
      bot = S.grp([0, 4.3, -1.8]); S.box(1.7, 1.3, 1.2, 0x8c96b3, { to: bot, metal: .9, rough: .3 });
      [-.4, .4].forEach((x) => S.ball(.2, 0xff3b57, { to: bot, at: [x, .1, .65], glow: 0xff0022 }));
      S.cyl(.06, .06, .7, 0xcccccc, { to: bot, at: [0, 1, 0] }); S.ball(.16, 0xffd34d, { to: bot, at: [0, 1.4, 0], glow: 0xaa7700 });
      S.label("🤖 " + L("Hacker bot", "Robot hacker"), { to: bot, at: [0, 2.3, 0], scale: 2.8, edge: "#ff5d76" });
      S.frame((t) => { bot.rotation.y = Math.sin(t) * .3; if (!busy) bot.position.x = Math.sin(t * .8) * 2.5; });
    }
    const read = el("div", "cy-card"), len = el("input"); len.type = "range"; len.min = 4; len.max = 16; len.value = p.len; len.setAttribute("aria-label", L("Password length", "Longitud de la contraseña"));
    const lenTxt = el("p", "cy-big"), opts = el("div", "cy-opts");
    const paint = () => { lenTxt.textContent = `${L("Length", "Longitud")}: ${p.len}`; build(); };
    len.oninput = () => { p.len = +len.value; paint(); a.save(); };
    [["cap", "🔠 " + L("Capital letters", "Mayúsculas")], ["num", "🔢 " + L("Numbers", "Números")], ["sym", "✳️ " + L("Symbols", "Símbolos")], ["word", "🐶 " + L("Just a pet's name", "Solo el nombre de tu mascota")], ["mfa", "📲 " + L("Extra step (MFA code)", "Paso extra (código MFA)")]].forEach(([k, label]) => { const b = btn(label, "", () => { p[k] = !p[k]; b.setAttribute("aria-pressed", p[k]); sfx.play("click"); paint(); a.save(); }); b.setAttribute("aria-pressed", p[k]); opts.append(b); });
    const go = btn("⚔️ " + L("Let the bot attack", "Que ataque el robot"), "cy-go", () => {
      if (busy) return; busy = true; go.disabled = true;
      const c = { ...p }, secs = crack(c), cracked = secs < 3.15e7, inIt = cracked && !c.mfa;
      sfx.play("whoosh");
      if (S) S.tween(bot, "position", [0, 2.6, 0], 500, () => { S.burst([0, 1.5, .5], cracked ? 0xff3b57 : 0x2bf0a0, 70); S.punch(); if (cracked) blocks.forEach((b, i) => S.tween(b, "position", [b.position.x + (Math.random() - .5) * 2, 1.2 + Math.random() * 1.5, b.position.z], 300, () => S.tween(b, "position", [(i - (c.len - 1) / 2) * .72, 1.2, .9], 900))); S.tween(bot, "position", [0, 4.3, -1.8], 900, () => { busy = false; go.disabled = false; }); });
      else { busy = false; go.disabled = false; }
      const verdict = inIt ? L("Account broken into", "Cuenta asaltada") : cracked ? L("Password cracked, but MFA stopped it", "Contraseña rota, pero MFA lo frenó") : L("Held strong", "Aguantó");
      const setup = `${c.len} ${L("chars", "caract.")}${c.word ? " " + L("pet name", "mascota") : (c.cap ? " +Aa" : "") + (c.num ? " +123" : "") + (c.sym ? " +#!" : "")}${c.mfa ? " +MFA" : ""}`;
      read.innerHTML = `<p class="cy-big">${L("Time to guess it", "Tiempo en adivinarla")}: ${human(secs)}</p><p>${verdict}. ${c.word ? L("A common word is on the bot's list, however long it is.", "Una palabra común está en la lista del robot, por larga que sea.") : ""}</p>`;
      a.log(L("Forge", "Forja"), L("Attack", "Ataque"), setup, `${human(secs)}; ${inIt ? L("broken", "rota") : L("safe", "segura")}`);
      (inIt ? a.bad : a.good)(verdict, null, 4);
      if (!p.seen.includes(setup)) p.seen.push(setup);
      if (p.seen.length >= 4 && !a.st.done.pass) a.finish("pass");
      a.save();
    });
    a.dock.append(lenTxt, len, opts, go, read); paint();
  },
};

/* ---------------- 2. Secret Code Machine ---------------- */
const ABC = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const shift = (s, k) => s.replace(/[A-Z]/g, (c) => ABC[(ABC.indexOf(c) + k + 26) % 26]);
const code = {
  id: "code", name: L("Secret Code Machine", "Máquina de códigos"),
  brief: L("Turn the wheel to scramble a message. Send it with and without encryption past a spy. Then crack a secret yourself.", "Gira la rueda para cifrar un mensaje. Envíalo con y sin cifrado delante de un espía. Después descifra tú un secreto."),
  mount(a) {
    const S = a.stage, p = a.st.p.code || (a.st.p.code = { k: 0, sent: [], solved: false });
    let wheel, packet, plain = L("MEET AT FOUR", "A LAS CUATRO"), enc = true;
    if (S) {
      S.view3(0, .25, 15, [0, 2.6, 0]);
      const ring = (r, col, z) => { const g = S.grp([0, 3, z]); S.cyl(r, r, .3, col, { to: g, metal: .6 }).rotation.x = Math.PI / 2; [...ABC].forEach((c, i) => { const an = i / 26 * Math.PI * 2; g.add(S.label(c, { to: g, at: [Math.sin(an) * (r - .28), Math.cos(an) * (r - .28), .4], scale: .5, h: 512, size: 320 })); }); return g; };
      ring(2.9, 0x2a3f77, -.3); wheel = ring(2.2, 0x6a3fb0, .15);
      S.box(1.4, 1, .2, 0xbfc9e6, { at: [-6, 1.4, 1] }); S.label("💻 " + L("You", "Tú"), { at: [-6, 2.6, 1], scale: 2 });
      S.box(1.2, 2.4, 1, 0x2bf0a0, { at: [6, 1.2, 1], metal: .7 }); S.label("🗄️ " + L("Server", "Servidor"), { at: [6, 3, 1], scale: 2.4 });
      S.ball(.6, 0x333a52, { at: [0, .7, 3.4] }); S.label("🕵️ " + L("Spy", "Espía"), { at: [0, 1.9, 3.4], scale: 2, edge: "#ff5d76" });
      packet = S.box(.7, .5, .35, 0xffd34d, { at: [-6, 1.4, 2.2], glow: 0x775500 });
    }
    const out = el("p", "cy-big"), r = el("input"); r.type = "range"; r.min = 0; r.max = 25; r.value = p.k; r.setAttribute("aria-label", L("Wheel shift", "Giro de la rueda"));
    const paint = () => { out.textContent = `${plain} → ${shift(plain, p.k)}  (${L("shift", "giro")} ${p.k})`; if (wheel) wheel.rotation.z = -p.k / 26 * Math.PI * 2; };
    r.oninput = () => { p.k = +r.value; sfx.play("tick"); paint(); a.save(); };
    const rep = el("div", "cy-card", `<p>${L("Send the message past the spy.", "Envía el mensaje delante del espía.")}</p>`), row = el("div", "cy-opts");
    const send = (on) => {
      enc = on; if (on && p.k === 0) return a.bad(L("Turn the wheel first. A shift of 0 hides nothing.", "Gira antes la rueda. Un giro de 0 no oculta nada."));
      const seen = on ? shift(plain, p.k) : plain;
      sfx.play("whoosh");
      if (packet) { packet.position.set(-6, 1.4, 2.2); S.tween(packet, "position", [0, 1.4, 2.6], 700, () => { S.burst([0, 1.4, 2.6], on ? 0x2bf0a0 : 0xff3b57); S.tween(packet, "position", [6, 1.4, 2.2], 700); }, 1.5); }
      a.say(L(`The spy reads: "${seen}"`, `El espía lee: «${seen}»`), on ? "good" : "bad");
      a.log(L("Code", "Código"), on ? L("Encrypted (HTTPS)", "Cifrado (HTTPS)") : L("Not encrypted", "Sin cifrar"), plain, L("Spy saw: ", "El espía vio: ") + seen);
      if (!p.sent.includes(on)) { p.sent.push(on); a.xp(10, [6, 2, 1]); }
      a.save(); check();
    };
    row.append(btn("🔓 " + L("Send plain (http)", "Enviar sin cifrar (http)"), "", () => send(false)), btn("🔒 " + L("Send encrypted (https)", "Enviar cifrado (https)"), "cy-go", () => send(true)));
    rep.append(row);
    const dec = el("div");
    const SECRET = L("BACKUP YOUR FILES", "HAZ UNA COPIA"), KEY = 3;
    function check() {
      if (p.sent.length < 2 || dec.childElementCount) return;
      const c = el("div", "cy-card", `<p>${L("Now crack this secret. Which shift opens it?", "Ahora descifra este secreto. ¿Con qué giro se abre?")}</p><p class="cy-big">${shift(SECRET, KEY)}</p>`);
      const s = el("input"); s.type = "range"; s.min = 0; s.max = 25; s.value = 0; s.setAttribute("aria-label", L("Decoding shift", "Giro para descifrar"));
      const t = el("p", "cy-big", shift(SECRET, KEY));
      s.oninput = () => { t.textContent = shift(shift(SECRET, KEY), -s.value); sfx.play("tick"); if (wheel) wheel.rotation.z = s.value / 26 * Math.PI * 2; if (+s.value === KEY && !p.solved) { p.solved = true; a.log(L("Code", "Código"), L("Crack a secret", "Descifrar un secreto"), L("shift", "giro") + " " + KEY, SECRET); a.good(L("Decoded! Without the key it looked like nonsense.", "¡Descifrado! Sin la clave parecía un galimatías."), [0, 3, 1], 20); a.finish("code"); } };
      c.append(t, s); dec.append(c);
    }
    a.dock.append(out, r, rep, dec); paint(); check();
  },
};

/* ---------------- 3. Breach Detectives ---------------- */
const CASE = [
  { q: L("What did the company fail to do?", "¿Qué no hizo la empresa?"), opts: [[L("Install a software update that was already available", "Instalar una actualización de software que ya existía"), 1], [L("Buy bigger computer screens for the office", "Comprar pantallas más grandes para la oficina"), 0], [L("Print a paper copy of every single web page", "Imprimir en papel todas y cada una de sus páginas"), 0]] },
  { q: L("What information was at risk?", "¿Qué información estaba en peligro?"), opts: [[L("Names, birth dates, addresses and ID numbers", "Nombres, fechas de nacimiento, direcciones y números de identidad"), 1], [L("Only the colours the company used on its website", "Solo los colores que usaba la empresa en su web"), 0], [L("Only the lunch menu of the company canteen", "Solo el menú del comedor de la empresa"), 0]] },
  { q: L("Which part of CIA broke most clearly?", "¿Qué parte de CIA se rompió más claramente?"), opts: [[L("Confidentiality: outsiders saw private data", "Confidencialidad: extraños vieron datos privados"), 1], [L("Availability: the screens would not switch on", "Disponibilidad: las pantallas no encendían"), 0], [L("Nothing broke: copying data does no harm", "No se rompió nada: copiar datos no hace daño"), 0]] },
];
const RISKS = [
  { n: L("Café with free Wi-Fi", "Cafetería con wifi gratis"), icon: "📶", what: L("Staff send private files over public Wi-Fi with no protection.", "El personal envía archivos privados por una wifi pública sin protección."), fix: 0 },
  { n: L("Staff app", "App del personal"), icon: "📱", what: L("Anyone who opens the app can see everything.", "Cualquiera que abra la app puede verlo todo."), fix: 1 },
  { n: L("Cloud folder", "Carpeta en la nube"), icon: "☁️", what: L("Anyone with the link can edit the files.", "Cualquiera con el enlace puede editar los archivos."), fix: 2 },
];
const FIX = [L("Use security software and a protected connection", "Usar software de seguridad y una conexión protegida"), L("Add a login check", "Añadir inicio de sesión"), L("Change the link to view-only", "Cambiar el enlace a solo lectura")];
const breach = {
  id: "breach", name: L("Breach Detectives", "Detectives de filtraciones"),
  brief: L("A real case: in 2017 the US company Equifax had data about roughly 147 million people stolen. Investigate it, then seal the three risks in your own headquarters.", "Un caso real: en 2017 a la empresa estadounidense Equifax le robaron datos de unos 147 millones de personas. Investígalo y luego tapa los tres riesgos de tu cuartel."),
  mount(a) {
    const S = a.stage, p = a.st.p.breach || (a.st.p.breach = { c: 0, r: 0 });
    const servers = [], holes = [];
    if (S) {
      S.view3(.25, .4, 16, [0, 1.8, 0]);
      for (let i = 0; i < 5; i++) { const x = -4.8 + i * 2.4; servers.push(S.box(1.4, 3.6, 1.2, 0x222e52, { at: [x, 1.8, -2], metal: .8 })); for (let j = 0; j < 6; j++) { const led = S.ball(.09, 0x2bf0a0, { at: [x - .35 + (j % 3) * .35, 1.2 + j * .42, -1.36], glow: 0x2bf0a0 }); S.frame((t) => (led.visible = Math.sin(t * 2 + i + j) > -.6)); } }
      RISKS.forEach((q, i) => { const g = S.grp([(i - 1) * 4.4, 0, 2.4]); const c = S.torus(1, .14, i < p.r ? 0x2bf0a0 : 0xff3b57, { to: g, at: [0, .2, 0], glow: i < p.r ? 0x0d7a4a : 0x8a0018 }); c.rotation.x = Math.PI / 2; S.label(q.icon + " " + q.n, { to: g, at: [0, 1.8, 0], scale: 3.3 }); holes.push(c); });
      /* a stream of data leaking away until the case is solved */
      const bits = []; for (let i = 0; i < 16; i++) bits.push(S.box(.18, .24, .05, 0xf2f6ff, { at: [0, 3, -1], glow: 0x334466 }));
      S.frame((t) => bits.forEach((b, i) => { const k = (t * .25 + i / 16) % 1; b.visible = p.r < 3; b.position.set(k * 9, 3 + k * 4 + Math.sin(i + t) * .3, -1 + k * 2); b.rotation.y = t * 2 + i; }));
    }
    const box = el("div"); a.dock.append(box);
    function show() {
      box.innerHTML = "";
      if (p.c < CASE.length) {
        const q = CASE[p.c];
        a.ask({ prompt: `${L("Clue", "Pista")} ${p.c + 1}/3: ${q.q}`, options: q.opts.map(([label, ok]) => ({ label, ok: !!ok })), onRight: (o) => { a.log("Equifax", q.q, o.label, L("Solved", "Resuelto")); p.c++; a.good(L("Clue solved.", "Pista resuelta."), [0, 4, -2]); a.later(show, 900); } });
        box.append(a.dock.lastElementChild);
      } else if (p.r < RISKS.length) {
        const r = RISKS[p.r];
        a.ask({ prompt: `${r.icon} ${r.n}: ${r.what} ${L("Which fix?", "¿Qué solución?")}`, options: FIX.map((label, i) => ({ label, ok: i === r.fix })), onRight: (o) => { a.log(L("Risks", "Riesgos"), r.n, o.label, L("Sealed", "Tapado")); if (holes[p.r]) { holes[p.r].material.color.copy(S.C(0x2bf0a0)); holes[p.r].material.emissive.copy(S.C(0x0d7a4a)); S.burst([(p.r - 1) * 4.4, 1, 2.4]); S.punch(); } p.r++; a.good(L("Risk sealed!", "¡Riesgo tapado!"), null, 12); a.later(show, 900); } });
        box.append(a.dock.lastElementChild);
      } else { box.append(el("p", "cy-big", L("Headquarters sealed. The leak has stopped.", "Cuartel sellado. La fuga ha parado."))); a.finish("breach"); }
    }
    show();
  },
};

/* ---------------- 4. Disaster Day (business continuity) ---------------- */
const PREP = [
  ["bak", "💾", L("Backup (extra copy of files)", "Copia de seguridad (otra copia)")], ["red", "🖥️", L("Redundancy (spare server ready)", "Redundancia (servidor de repuesto)")],
  ["plan", "📋", L("Recovery plan (who does what)", "Plan de recuperación (quién hace qué)")], ["mon", "📡", L("Monitoring (alarms watch 24/7)", "Monitorización (alarmas 24 h)")],
];
const EVENTS = [
  { id: "power", n: L("The main server burns out", "Se quema el servidor principal"), icon: "🔥", hours: (s) => s.has("red") ? 0 : s.has("plan") ? 24 : 48, lost: (s) => !s.has("bak") && !s.has("red") },
  { id: "ransom", n: L("Ransomware locks every file", "Un ransomware bloquea todos los archivos"), icon: "⛓️", hours: (s) => s.has("bak") ? (s.has("plan") ? 4 : 12) - (s.has("mon") ? 2 : 0) : 72, lost: (s) => !s.has("bak") },
  { id: "intruder", n: L("A stranger is trying passwords at 3 a.m.", "Un extraño prueba contraseñas a las 3 de la mañana"), icon: "🕵️", hours: (s) => s.has("mon") ? 0 : s.has("plan") ? 8 : 20, lost: (s) => false },
];
const storm = {
  id: "storm", name: L("Disaster Day", "El día del desastre"),
  brief: L("Problems will happen. You can afford only TWO preparations, then three disasters strike. Test at least two different pairs and compare the hours your business is closed. Then unlock the full budget.", "Los problemas llegarán. Solo puedes pagar DOS preparativos y después llegan tres desastres. Prueba al menos dos parejas distintas y compara las horas que cierra tu empresa. Luego se desbloquea el presupuesto completo."),
  mount(a) {
    const S = a.stage, p = a.st.p.storm || (a.st.p.storm = { pick: [], runs: [] });
    let server, spare, flames = [], running = false;
    if (S) {
      S.view3(-.25, .38, 16, [0, 2, 0]);
      server = S.grp([-3, 0, 0]); S.box(2.2, 4, 1.8, 0x2b3a68, { to: server, at: [0, 2, 0], metal: .8 }); for (let i = 0; i < 7; i++) S.box(1.7, .12, .05, 0x35d0ff, { to: server, at: [0, .7 + i * .45, .93], glow: 0x35d0ff });
      spare = S.grp([3, 0, 0]); S.box(2.2, 4, 1.8, 0x1f6b52, { to: spare, at: [0, 2, 0], metal: .6 }); S.label(L("Spare", "Repuesto"), { to: spare, at: [0, 4.6, 0], scale: 2.2 });
      for (let i = 0; i < 24; i++) { const f = S.ball(.22, i % 2 ? 0xff7a1a : 0xffd34d, { at: [-3, 1, 1], glow: i % 2 ? 0xff5500 : 0xffaa00 }); f.visible = false; flames.push(f); }
      S.frame((t) => flames.forEach((f, i) => { const k = (t * .8 + i / 24) % 1; f.position.set(-3 + Math.sin(i * 7) * 1.2, 1 + k * 4, 1 + Math.cos(i * 5) * .4); f.scale.setScalar(1 - k); }));
    }
    const vis = () => { if (spare) spare.visible = p.pick.includes("red"); };
    const opts = el("div", "cy-opts"), out = el("div", "cy-card"), buttons = {};
    PREP.forEach(([id, icon, label]) => { const b = btn(icon + " " + label, "", () => {
      if (running) return; const full = p.runs.length >= 2;
      if (p.pick.includes(id)) p.pick = p.pick.filter((x) => x !== id); else if (!full && p.pick.length >= 2) return a.bad(L("Budget for two only. Remove one first.", "Solo hay presupuesto para dos. Quita uno antes.")); else p.pick.push(id);
      sfx.play("click"); Object.entries(buttons).forEach(([k, x]) => x.setAttribute("aria-pressed", p.pick.includes(k))); vis(); a.save(); }); b.setAttribute("aria-pressed", p.pick.includes(id)); buttons[id] = b; opts.append(b); });
    const table = () => { out.innerHTML = p.runs.length ? p.runs.map((r, i) => `<p>${i + 1}. ${r.names}: <strong>${r.h} ${L("hours closed", "horas cerrados")}</strong>${r.lost ? " · " + L("files lost", "archivos perdidos") : ""}</p>`).join("") : `<p>${L("Choose two preparations and start the day.", "Elige dos preparativos y empieza el día.")}</p>`; };
    const go = btn("🌩️ " + L("Start Disaster Day", "Empezar el día del desastre"), "cy-go", () => {
      if (running) return; if (!p.pick.length) return a.bad(L("Choose at least one preparation.", "Elige al menos un preparativo."));
      running = true; go.disabled = true; const s = new Set(p.pick); let total = 0, lost = false;
      EVENTS.forEach((e, i) => a.later(() => {
        const h = e.hours(s); total += h; lost = lost || e.lost(s);
        sfx.play(h ? "thud" : "pickup"); S?.punch();
        if (e.id === "power") flames.forEach((f) => (f.visible = true));
        if (e.id === "ransom" && server) { S.burst([-3, 3, 1], 0xff3b57, 60); S.tween(server, "scale", [1.15, .85, 1.15], 200, () => S.tween(server, "scale", [1, 1, 1], 400)); }
        if (e.id === "intruder") S?.burst([0, 2, 3], s.has("mon") ? 0x2bf0a0 : 0xff3b57, 40);
        a.say(`${e.icon} ${e.n}: ${h ? h + " " + L("hours closed", "horas cerrados") : L("no downtime!", "¡sin parar!")}`, h ? "bad" : "good");
      }, i * 1700 + 100));
      a.later(() => {
        running = false; go.disabled = false; flames.forEach((f) => (f.visible = false));
        const names = PREP.filter((x) => s.has(x[0])).map((x) => x[2].split(" (")[0]).join(" + ");
        const fresh = !p.runs.some((r) => r.names === names);
        p.runs.push({ names, h: total, lost });
        a.log(L("Disaster", "Desastre"), L("3 problems", "3 problemas"), names, `${total} h${lost ? "; " + L("files lost", "archivos perdidos") : ""}`);
        if (fresh) a.xp(12, [0, 4, 0]);
        table(); a.say(L(`${total} hours closed in total.`, `${total} horas cerrados en total.`), total < 10 ? "good" : "bad");
        if (new Set(p.runs.map((r) => r.names)).size >= 2 && !a.st.done.storm) { a.finish("storm"); }
        a.save();
      }, EVENTS.length * 1700 + 500);
    });
    a.dock.append(opts, go, out); table(); vis();
  },
};

/* ---------------- 5. Digital Citizen ---------------- */
const MSGS = [
  [L("Great idea! Can you explain step two?", "¡Gran idea! ¿Puedes explicar el paso dos?"), true], [L("YOU ARE ALL WRONG!!!", "¡¡¡ESTÁIS TODOS EQUIVOCADOS!!!"), false],
  [L("Here is the link our teacher shared for the project.", "Aquí está el enlace que compartió la profe para el proyecto."), true], [L("Look at this photo of Max asleep, lol", "Mirad esta foto de Max dormido, jaja"), false],
  [L("Back to our topic: who has the drawings?", "Volviendo al tema: ¿quién tiene los dibujos?"), true], [L("Nobody likes you. Leave the group.", "No le caes bien a nadie. Sal del grupo."), false],
];
const BULLY = [[L("Save the evidence", "Guardar las pruebas"), 1], [L("Block the person", "Bloquear a la persona"), 1], [L("Tell a trusted adult", "Contárselo a un adulto de confianza"), 1], [L("Reply with something worse", "Contestar con algo peor"), 0], [L("Join in so they stop", "Sumarse para que paren"), 0], [L("Delete everything and say nothing", "Borrarlo todo y callar"), 0]];
const citizen = {
  id: "citizen", name: L("Digital Citizen", "Ciudadanía digital"),
  brief: L("Moderate the class chat using good manners (netiquette) and the school rules. Then help a classmate who is being bullied online.", "Modera el chat de clase con buenos modales (netiqueta) y las normas del centro. Luego ayuda a un compañero que sufre ciberacoso."),
  mount(a) {
    const S = a.stage, p = a.st.p.citizen || (a.st.p.citizen = { i: 0, b: [] });
    let bubble, hearts = [], shield;
    if (S) {
      S.view3(0, .3, 14, [0, 2.4, 0]);
      for (let i = 0; i < 7; i++) { const an = i / 7 * Math.PI * 2, g = S.grp([Math.sin(an) * 4.6, 0, Math.cos(an) * 3.4 - 1]); const col = [0x35d0ff, 0xff9a3c, 0x2bf0a0, 0xff5d8f, 0xa97bff, 0xffd34d, 0x7aa2ff][i]; S.cyl(.4, .6, 1.3, col, { to: g, at: [0, .65, 0] }); S.ball(.38, 0xd9a066, { to: g, at: [0, 1.65, 0] }); hearts.push(g); }
      S.frame((t) => hearts.forEach((g, i) => (g.position.y = Math.abs(Math.sin(t * 1.5 + i)) * .12)));
    }
    const box = el("div"); a.dock.append(box);
    function show() {
      box.innerHTML = ""; if (bubble) bubble.visible = false;
      if (p.i >= MSGS.length) return bully();
      const [text, ok] = MSGS[p.i];
      if (S) { bubble = S.label("💬 " + (p.i + 1), { at: [0, 8, 0], scale: 3 }); S.tween(bubble, "position", [0, 3.6, 0], 600); }
      const c = el("div", "cy-card", `<p>${L("New message", "Nuevo mensaje")} ${p.i + 1}/${MSGS.length}</p><p class="cy-big">“${text}”</p>`), r = el("div", "cy-opts");
      [[true, "✅ " + L("Good netiquette: publish", "Buena netiqueta: publicar")], [false, "⛔ " + L("Breaks the rules: hold back", "Incumple las normas: retener")]].forEach(([v, label]) => r.append(btn(label, "", () => {
        if (v !== ok) return a.bad(ok ? L("This message is polite, on topic and kind.", "Este mensaje es educado, va al tema y es amable.") : L("Check for capitals shouting, private photos or unkind words.", "Busca mayúsculas a gritos, fotos privadas o palabras hirientes."));
        a.log(L("Chat", "Chat"), L("Message", "Mensaje") + " " + (p.i + 1), v ? L("Publish", "Publicar") : L("Hold back", "Retener"), L("Correct", "Correcto")); p.i++; if (S) S.burst([0, 3.6, 0], v ? 0x2bf0a0 : 0xff9a3c); a.good(L("Good call.", "Bien visto."), null, 6); a.later(show, 700);
      })));
      c.append(r); box.append(c);
    }
    function bully() {
      const c = el("div", "cy-card", `<p class="cy-big">${L("A classmate is getting threats and rumours from a fake account. Pick the THREE things that help.", "Un compañero recibe amenazas y rumores de una cuenta falsa. Elige las TRES cosas que ayudan.")}</p>`), r = el("div", "cy-opts");
      if (S && !shield) { shield = S.ball(2, 0x35d0ff, { at: [0, 1.6, 0], opacity: .15, glow: 0x35d0ff, gi: .2 }); shield.scale.setScalar(.3 + p.b.length * .3); S.ball(.5, 0xd9a066, { at: [0, 1.9, 0] }); S.cyl(.5, .7, 1.4, 0xffffff, { at: [0, .75, 0] }); }
      BULLY.map((x, i) => [...x, i]).sort((x, y) => (x[2] * 5) % 6 - (y[2] * 5) % 6).forEach(([label, ok, i]) => { const b = btn(label, p.b.includes(i) ? "ok" : "", () => {
        if (p.b.includes(i)) return;
        if (!ok) { b.classList.add("no"); b.disabled = true; return a.bad(L("That can make it worse, or lose the proof.", "Eso puede empeorarlo o borrar las pruebas.")); }
        p.b.push(i); b.classList.add("ok"); a.log(L("Bullying", "Acoso"), L("Help a friend", "Ayudar a un amigo"), label, L("Helps", "Ayuda")); if (shield) { S.tween(shield, "scale", [.3 + p.b.length * .3, .3 + p.b.length * .3, .3 + p.b.length * .3], 400); S.burst([0, 2, 1]); }
        a.good(L("Shield grows.", "El escudo crece."), null, 10); if (p.b.length === 3) a.finish("citizen");
      }); r.append(b); });
      c.append(r); box.append(c); if (p.b.length === 3) a.finish("citizen");
    }
    show();
  },
};

/* ---------------- 6. Idea Vault: IP ---------------- */
const IP = [
  ["©", L("Copyright", "Derechos de autor"), 0x35d0ff], ["™", L("Trademark", "Marca registrada"), 0xffd34d], ["⚙", L("Patent", "Patente"), 0xa97bff],
];
const THINGS = [
  ["📖", L("A story you wrote", "Un cuento que has escrito"), 0], ["👟", L("A sports brand's logo", "El logo de una marca deportiva"), 1], ["🤖", L("A brand-new cleaning machine invention", "Un invento nuevo: una máquina que limpia"), 2],
  ["🎵", L("A song", "Una canción"), 0], ["📣", L("A company slogan", "El eslogan de una empresa"), 1], ["🔋", L("A new kind of battery", "Un nuevo tipo de batería"), 2],
];
const PLAY = [
  [L("Copying a game and handing it to friends without permission", "Copiar un juego y repartirlo sin permiso"), "pir"], [L("Pasting a website's paragraph as your own homework", "Pegar un párrafo de una web como si fuera tu deber"), "pla"],
  [L("Using a free picture and naming who made it, as its licence asks", "Usar una imagen libre citando a su autor, como pide la licencia"), "fair"],
];
const ideas = {
  id: "ideas", name: L("Idea Vault", "La cámara de las ideas"),
  brief: L("Ideas belong to their creators. Put each creation on the right pedestal, then judge three situations.", "Las ideas son de quien las crea. Coloca cada creación en su pedestal y juzga tres situaciones."),
  mount(a) {
    const S = a.stage, p = a.st.p.ideas || (a.st.p.ideas = { i: 0, k: 0 });
    const xs = [-4.6, 0, 4.6]; let item;
    const put = (icon, k, slot) => S.label(icon, { at: [xs[k] - 1 + slot, 3.4, .3], scale: 1.1, h: 512, size: 320 });
    if (S) {
      S.view3(0, .3, 15, [0, 2.4, 0]);
      IP.forEach(([sym, n, col], k) => { S.cyl(1.4, 1.7, 2.4, col, { at: [xs[k], 1.2, 0], metal: .5 }).userData.pick = k; S.cyl(1.7, 1.7, .25, 0xf2f6ff, { at: [xs[k], 2.55, 0] }).userData.pick = k; S.label(sym + " " + n, { at: [xs[k], 5.2, 0], scale: 3.8 }); });
      THINGS.slice(0, p.i).forEach(([icon, , k], i) => put(icon, k, THINGS.slice(0, i).filter((t) => t[2] === k).length));
      S.onPick((k) => choose(k));
    }
    const box = el("div"); a.dock.append(box);
    function choose(k) {
      if (p.i >= THINGS.length) return;
      const [icon, n, right] = THINGS[p.i];
      if (k !== right) return a.bad(L("Copyright: creative work. Trademark: name, logo or slogan. Patent: new invention.", "Derechos de autor: obras creativas. Marca: nombre, logo o eslogan. Patente: invento nuevo."));
      a.log(L("Ideas", "Ideas"), n, IP[k][1], L("Protected", "Protegido"));
      if (S) { const slot = THINGS.slice(0, p.i).filter((t) => t[2] === k).length; const c = item; item = null; if (c) S.tween(c, "position", [xs[k] - 1 + slot, 3.4, .3], 650, () => { c.visible = false; put(icon, k, slot); S.burst([xs[k], 3.4, 0], IP[k][2]); S.punch(); }, 2); }
      p.i++; a.good(L("Protected!", "¡Protegido!"), null, 8); a.later(show, 850);
    }
    function show() {
      box.innerHTML = "";
      if (p.i < THINGS.length) {
        const [icon, n] = THINGS[p.i];
        if (S) { item = S.label(icon, { at: [0, 8, 3], scale: 2, h: 512, size: 320 }); S.tween(item, "position", [0, 2.8, 4], 600); }
        const c = el("div", "cy-card", `<p>${p.i + 1}/${THINGS.length}</p><p class="cy-big">${icon} ${n}</p>`), r = el("div", "cy-opts");
        IP.forEach(([sym, name], k) => r.append(btn(sym + " " + name, "", () => choose(k)))); c.append(r); box.append(c);
      } else if (p.k < PLAY.length) {
        const [text, kind] = PLAY[p.k];
        a.ask({ prompt: text + ". " + L("What is this?", "¿Qué es esto?"), options: [["pir", L("Piracy", "Piratería")], ["pla", L("Plagiarism", "Plagio")], ["fair", L("Playing fair", "Juego limpio")]].map(([id, label]) => ({ label, ok: id === kind })), onRight: (o) => { a.log(L("Fair play", "Juego limpio"), text, o.label, L("Judged", "Juzgado")); p.k++; a.good(L("Well judged.", "Buen juicio."), [0, 4, 0]); a.later(show, 900); } });
        box.append(a.dock.lastElementChild);
      } else { box.append(el("p", "cy-big", L("Finding it online does not make it yours. Check the licence and give credit.", "Encontrarlo en internet no lo hace tuyo. Mira la licencia y cita al autor."))); a.finish("ideas"); }
    }
    show();
  },
};

/* ---------------- bonus questions ---------------- */
const BONUS = () => [
  { q: L("Which is the strongest password?", "¿Cuál es la contraseña más fuerte?"), options: ["T9#mango!Cloud7", "password123", L("yourname2015", "tunombre2015")], answer: 0, hook: L("Long, mixed and unguessable.", "Larga, mezclada e imposible de adivinar.") },
  { q: L("What does the padlock in the address bar suggest?", "¿Qué indica el candado de la barra de direcciones?"), options: [L("The connection is encrypted", "La conexión está cifrada"), L("The site is always honest", "La web siempre es honrada"), L("You cannot be hacked", "No te pueden atacar")], answer: 0, hook: L("Encrypted is not the same as trustworthy.", "Cifrado no es lo mismo que de fiar.") },
  { q: L("A spare server that takes over at once is...", "Un servidor de repuesto que entra al instante es..."), options: [L("Redundancy", "Redundancia"), L("Piracy", "Piratería"), L("Netiquette", "Netiqueta")], answer: 0, hook: L("Redundant means a spare is ready.", "Redundante: hay repuesto listo.") },
  { q: L("A security audit is...", "Una auditoría de seguridad es..."), options: [L("A check for weak spots", "Una revisión de puntos débiles"), L("A kind of virus", "Un tipo de virus"), L("A secret code", "Un código secreto")], answer: 0, hook: L("Audit means check.", "Auditar es revisar.") },
  { q: L("Which protects a logo?", "¿Qué protege un logo?"), options: [L("Trademark", "Marca registrada"), L("Patent", "Patente"), L("Backup", "Copia de seguridad")], answer: 0, hook: L("Logo, name, slogan: trademark.", "Logo, nombre, eslogan: marca.") },
  { q: L("Old software can cause a breach because...", "El software antiguo puede causar una filtración porque..."), options: [L("Its holes are not patched", "Sus agujeros no están tapados"), L("It is too colourful", "Tiene demasiados colores"), L("It uses no electricity", "No gasta electricidad")], answer: 0, hook: L("Patch early.", "Actualiza pronto.") },
  { type: "order", topic: L("After a ransomware attack", "Tras un ataque de ransomware"), q: L("Which step comes {pos}?", "¿Qué paso va {pos}?"), items: [L("Disconnect the computer", "Desconectar el ordenador"), L("Tell the person in charge", "Avisar al responsable"), L("Clean the system", "Limpiar el sistema"), L("Restore from backup", "Restaurar la copia")], hook: L("Disconnect, report, clean, restore.", "Desconectar, avisar, limpiar, restaurar.") },
  { type: "match", q: L("Which goes with {a}?", "¿Qué va con {a}?"), pairs: [[L("Copyright", "Derechos de autor"), L("A story", "Un cuento")], [L("Patent", "Patente"), L("A new invention", "Un invento nuevo")], [L("Trademark", "Marca"), L("A brand name", "Un nombre de marca")], [L("Encryption", "Cifrado"), L("A secret code", "Un código secreto")]], hook: L("Each protects something different.", "Cada una protege algo distinto.") },
];

const simulation = {
  orient(host) {
    photoLabel(host, {
      src: "photos/fingerprint.jpg", alt: L("A finger on a door scanner next to a number keypad", "Un dedo sobre el lector de una puerta junto a un teclado numérico"),
      intro: L("This real door uses more than one kind of proof. Tap each number.", "Esta puerta real pide más de una prueba. Toca cada número."),
      credit: credit(["Rachmaninoff", "CC BY-SA 3.0"]),
      spots: [
        { x: 13, y: 28, what: L("the number keypad", "el teclado numérico"), like: L("Something you KNOW: a password or PIN", "Algo que SABES: contraseña o PIN"), why: L("Only someone who remembers it can type it.", "Solo quien lo recuerda puede teclearlo.") },
        { x: 50, y: 45, what: L("the finger on the reader", "el dedo en el lector"), like: L("Something you ARE: a fingerprint", "Algo que ERES: tu huella"), why: L("Your fingerprint goes wherever you go.", "Tu huella va siempre contigo.") },
        { x: 66, y: 20, what: L("the metal box round it", "la caja metálica que lo rodea"), like: L("Access control: who gets through this door", "Control de acceso: quién cruza esta puerta"), why: L("The system decides who may enter and can keep a record.", "El sistema decide quién entra y puede guardar un registro.") },
      ],
    });
  },
  observation(host) {
    photoNotice(host, [
      { src: "photos/server.jpg", alt: L("A rack of network equipment full of cables", "Un armario de equipos de red lleno de cables"), q: L("Real equipment a business depends on. What do you notice?", "Equipos reales de los que depende una empresa. ¿Qué observas?"), credit: credit(["Abigor", "CC BY-SA 3.0"]), notes: [[L("Cables", "Cables"), L("So many connections: if one part fails, work can stop.", "Muchísimas conexiones: si falla una, el trabajo puede parar.")], [L("Who can touch?", "¿Quién puede tocar?"), L("Only allowed people should reach this cabinet.", "Solo deberían llegar a este armario las personas autorizadas.")], [L("One of each?", "¿Uno de cada?"), L("A business often keeps spares ready.", "Las empresas suelen tener repuestos preparados.")]] },
      { src: "photos/lock.jpg", alt: L("A combination padlock with numbers on a dial", "Un candado de combinación con números"), q: L("And this lock?", "¿Y este candado?"), credit: credit(["Thegreenj", "CC BY-SA 3.0"]), notes: [[L("No key?", "¿Sin llave?"), L("The secret is a number someone has to remember.", "El secreto es un número que hay que recordar.")], [L("Guessing", "Adivinar"), L("More numbers and more steps make guessing take longer.", "Más números y más pasos hacen que adivinarlo tarde más.")], [L("Sharing", "Compartir"), L("A secret that is shared stops being a secret.", "Un secreto compartido deja de serlo.")]] },
    ], L("Look closely before anyone explains.", "Mira con atención antes de que nadie lo explique."));
  },
  investigate(host, sim) {
    const hq = el("div"), bonus = el("div"); host.innerHTML = ""; host.append(hq, bonus);
    mountHQ(hq, sim, { stations: [pass, code, breach, storm, citizen, ideas], ranks: RANKS, title: L("Headquarters departments", "Departamentos del cuartel") });
    bonus.append(mysteryCard({ lang: document.documentElement.lang, questions: BONUS() }));
  },
};
mountActivity({ simulation }).catch((e) => { console.error(e); document.getElementById("lab-root").innerHTML = `<p class="nav-empty">${L("Something went wrong. Please refresh.", "Algo ha fallado. Recarga la página.")}</p>`; });
