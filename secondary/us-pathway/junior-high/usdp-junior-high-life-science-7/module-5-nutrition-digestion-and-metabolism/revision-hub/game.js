/* Surface Studio: fold a strip of lining into a fixed 12 cm channel, keep the gaps open for flow, and place transfer sites.
   Folding never creates paper: the strip length is chosen first, and folding only makes it fit. No lives, no timer. */
import { L, P, el, btn, popIt, shake, reduced } from "../../../../../../engine/hub/hub.js?v=4";
import { sfx, muteButton } from "../../../../../../engine/game/audio.js?v=22";
import { getLang } from "../../../../../../engine/i18n.js?v=10";
import { stage, C, M, T3, glowTexture } from "../../../../../../engine/hub/stage3d.js?v=2";

export const W = 12;
export const STRIPS = [12, 24, 36, 48];
/* height = space above the floor of the channel; need = narrowest gap the flow can get into; stock = transfer sites in the box; supply = singles arriving */
export const LEVELS = [
  { name: ["First fold", "Primer pliegue"], height: 5, need: 1.5, stock: 12, supply: 30, target: 16, maxStrip: 48, tip: ["A flat 12 cm strip has room for only 6 sites. How could you fit more lining into the same channel?", "Una tira plana de 12 cm solo admite 6 sitios. ¿Cómo meter más pared en el mismo canal?"] },
  { name: ["Thick soup", "Sopa espesa"], height: 5, need: 2.5, stock: 18, supply: 40, target: 32, maxStrip: 48, tip: ["This flow is thick: it needs wider gaps. Count the folds.", "Este flujo es espeso: necesita huecos más anchos. Cuenta los pliegues."] },
  { name: ["Slow splitting", "División lenta"], height: 5, need: 1.5, stock: 18, supply: 14, target: 14, maxStrip: 24, tip: ["Only 14 singles arrive. Use 24 cm of paper at most.", "Solo llegan 14 unidades. Usa como mucho 24 cm de papel."] },
  { name: ["Few doorways", "Pocas puertas"], height: 5, need: 1.5, stock: 10, supply: 40, target: 20, maxStrip: 48, tip: ["You have only 10 transfer sites. Does more paper help?", "Solo tienes 10 sitios de transporte. ¿Ayuda más papel?"] },
  { name: ["Narrow channel", "Canal estrecho"], height: 3.5, need: 1.2, stock: 20, supply: 40, target: 36, maxStrip: 48, tip: ["A low ceiling: tall folds will not fit.", "Techo bajo: los pliegues altos no caben."] }
];
export const foldHeight = (len, n) => (len <= W ? 0 : Math.sqrt((len / (2 * n)) ** 2 - (W / (2 * n)) ** 2));
const yAt = (s, len, n) => { const h = foldHeight(len, n); if (!h) return 0; const t = (s * 2 * n) % 2; return h * (t < 1 ? t : 2 - t); };
export function judge(level, d) {
  const h = foldHeight(d.len, d.n), gap = h ? W / d.n : W, fits = h <= level.height + 1e-9, open = gap >= level.need - 1e-9;
  const working = d.sites.filter(s => open || yAt(s, d.len, d.n) >= 0.75 * h - 1e-9).length;
  return { h, gap, fits, open, working, crossed: Math.min(level.supply, working * 2) };
}
export const slots = len => Array.from({ length: len / 2 }, (_, i) => (i + 0.5) / (len / 2));

export function mountGame(host, store, onBadge) {
  host.innerHTML = "";
  const card = el("div", "box box--key");
  card.append(el("h3", "", L("Surface Studio: fold the lining", "Taller de superficie: pliega la pared")),
    el("p", "", L("Singles of sugar are flowing down a 12 cm channel. <b>1.</b> Choose a strip of lining and fold it to fit. <b>2.</b> Add transfer sites: tap the lining, or use the button. <b>3.</b> <b>Open the flow</b> and collect light as singles cross. Each crossing site moves 2 singles per run.", "Unidades de azúcar bajan por un canal de 12 cm. <b>1.</b> Elige una tira de pared y pliégala para que quepa. <b>2.</b> Añade sitios de transporte: toca la pared o usa el botón. <b>3.</b> <b>Abre el flujo</b> y recoge luz según cruzan las unidades. Cada sitio activo pasa 2 unidades por ronda.")),
    el("p", "caption", L("Folding never makes new paper. Take your time; any design can go back on the bench. The numbers are a simplified model.", "Plegar nunca crea papel nuevo. Sin prisa; cualquier diseño vuelve al banco de trabajo. Los números son un modelo simplificado.")));
  const area = el("div");
  const start = btn(L("Open the studio", "Abrir el taller"), () => { card.hidden = true; play(); }, "b--amber");
  start.setAttribute("data-game-play", "");
  const r0 = el("div", "row"); r0.append(start, muteButton(getLang())); card.append(r0);
  host.append(card, area);

  function play() {
    area.innerHTML = "";
    const S = { i: 0, len: 12, n: 4, sites: [], run: false, result: null, done: 0, version: 0, light: 0 };
    let last = null;
    const hud = el("div", "box"), view = el("div", "stage3d"), controls = el("div"), msg = el("div", "box box--key"), acts = el("div", "row");
    msg.setAttribute("aria-live", "polite");
    view.style.height = "min(74vw, 440px)"; view.setAttribute("role", "img"); view.setAttribute("aria-label", L("A glass channel with a folded lining. Gold sugar drops flow along it and some cross at green transfer sites. The readings are written below.", "Un canal de cristal con una pared plegada. Gotas doradas de azúcar lo recorren y algunas cruzan por sitios verdes. Las lecturas están escritas debajo."));
    area.append(hud, view, controls, msg, acts);
    const change = () => { S.run = false; S.result = null; S.version++; sfx.play("click"); paint(); };
    const group = (title, opts, get, set) => {
      const box = el("div"), row = el("div", "chips"); box.append(el("p", "", `<b>${title}</b>`), row);
      const bs = opts.map(([t, v]) => { const b = el("button", "", t); b.type = "button"; b.addEventListener("click", () => { set(v); change(); msg.innerHTML = P(LV().tip); }); row.append(b); return [b, v]; });
      controls.append(box); return () => bs.forEach(([b, v]) => b.setAttribute("aria-pressed", get() === v));
    };
    const paints = [
      group(L("Strip of lining (cm of paper)", "Tira de pared (cm de papel)"), STRIPS.map(v => [`${v} cm`, v]), () => S.len, v => { if (v !== S.len) S.sites = []; S.len = v; }),
      group(L("Number of folds", "Número de pliegues"), [2, 3, 4, 5, 6, 7, 8, 9, 10].map(v => [String(v), v]), () => S.n, v => (S.n = v))
    ];
    const LV = () => LEVELS[S.i];
    const room = () => Math.min(LV().stock, S.len / 2);
    function addAt(s) {
      if (S.sites.length >= room()) { shake(acts); msg.innerHTML = S.sites.length >= LV().stock ? L("The box of sites is empty.", "No quedan sitios en la caja.") : L("This strip has no more room: a site needs 2 cm of paper.", "En esta tira no caben más: cada sitio necesita 2 cm de papel."); return; }
      if (s == null) s = slots(S.len).find(q => S.sites.every(x => Math.abs(x - q) * S.len >= 1.999));
      if (s == null || S.sites.some(x => Math.abs(x - s) * S.len < 1.999)) { msg.innerHTML = L("Too close to another site. Leave 2 cm of paper between them.", "Demasiado cerca de otro sitio. Deja 2 cm de papel entre ellos."); return; }
      S.sites.push(s); change();
    }
    const S3 = scene(view, S, LV, addAt);
    const flow = btn(L("Open the flow", "Abrir el flujo"), () => test(), "b--amber");
    const nextB = btn(L("Next channel", "Siguiente canal"), () => { S.i++; S.len = 12; S.sites = []; last = null; change(); msg.innerHTML = P(LV().tip); }, "b--amber");
    const again = btn(L("Play again", "Jugar otra vez"), () => play(), "b--ghost"); again.setAttribute("data-game-play", "");
    acts.append(btn(L("Add a transfer site", "Añadir un sitio"), () => addAt(null)), btn(L("Remove a site", "Quitar un sitio"), () => { S.sites.pop(); change(); }, "b--ghost"), flow, nextB, again, muteButton(getLang()));
    function test() {
      const lv = LV(), r = judge(lv, S);
      if (!r.fits) { shake(view); sfx.play("wrong"); msg.innerHTML = L(`The folds are ${r.h.toFixed(1)} cm tall and the channel allows ${lv.height}. The same paper in more folds makes each fold shorter.`, `Los pliegues miden ${r.h.toFixed(1)} cm y el canal admite ${lv.height}. El mismo papel en más pliegues hace cada uno más bajo.`); return; }
      if (S.len > lv.maxStrip) { shake(controls); msg.innerHTML = L(`This round allows ${lv.maxStrip} cm of paper at most.`, `Esta ronda admite como mucho ${lv.maxStrip} cm de papel.`); return; }
      S.run = true; S.result = r;
      let fair = "";
      if (last) {
        const diff = [last.len !== S.len, last.n !== S.n && (S.len > W), last.k !== S.sites.length].filter(Boolean).length;
        if (diff === 1) fair = `<br><span class="caption">${L(`Fair comparison: you changed one thing and the light went from ${last.got} to ${r.crossed}.`, `Comparación justa: cambiaste una cosa y la luz pasó de ${last.got} a ${r.crossed}.`)}</span>`;
        if (diff === 1) store.set("fair", true);
      }
      last = { len: S.len, n: S.n, k: S.sites.length, got: r.crossed };
      if (r.crossed >= lv.target) {
        S.done = Math.max(S.done, S.i + 1); sfx.play("levelup");
        msg.innerHTML = `<b>✓ ${P(lv.name)}!</b> ${L(`${r.crossed} singles crossed with ${S.len} cm of paper and ${S.sites.length} sites.`, `Han cruzado ${r.crossed} unidades con ${S.len} cm de papel y ${S.sites.length} sitios.`)}${fair}`;
        if (S.done === LEVELS.length) { store.set("surface", true); onBadge && onBadge(); msg.insertAdjacentHTML("beforeend", `<p><b>${L("All five channels solved!", "¡Los cinco canales resueltos!")}</b> ${L("Think: when did more surface help, when did it not, and what can a paper model NOT tell you about a real intestine?", "Piensa: ¿cuándo ayudó más superficie, cuándo no y qué NO puede decirte un modelo de papel sobre un intestino real?")}</p>`); }
      } else {
        sfx.play("wrong");
        const why = !r.open && r.working < S.sites.length ? L(`Gaps are ${r.gap.toFixed(1)} cm and this flow needs ${lv.need}. Only sites near the fold tips are reached.`, `Los huecos miden ${r.gap.toFixed(1)} cm y este flujo necesita ${lv.need}. Solo llega a los sitios cercanos a las puntas.`)
          : S.sites.length < Math.ceil(lv.target / 2) ? L("Not enough transfer sites yet. A longer strip has room for more, if the box has them.", "Aún faltan sitios de transporte. Una tira más larga admite más, si quedan en la caja.")
            : L("Check what limits the crossing: sites, gaps or singles arriving.", "Mira qué limita el paso: los sitios, los huecos o las unidades que llegan.");
        msg.innerHTML = `${r.crossed} / ${lv.target}. ${why}${fair}`;
      }
      popIt(hud); paint();
    }
    function paint() {
      const lv = LV(), r = judge(lv, S), won = S.done > S.i;
      hud.innerHTML = `<b>${L("Channel", "Canal")} ${S.i + 1}/${LEVELS.length}: ${P(lv.name)}</b> · ${L("target", "objetivo")} <b>${lv.target}</b> ${L("singles", "unidades")} · ${L("arriving", "llegan")} ${lv.supply}<br>${L("Fold height", "Altura del pliegue")}: <b class="${r.fits ? "" : "warn"}">${r.h.toFixed(1)}</b> / ${lv.height} cm · ${L("Gap between folds", "Hueco entre pliegues")}: <b class="${r.open ? "" : "warn"}">${r.gap.toFixed(1)}</b> (${L("needs", "necesita")} ${lv.need}) · ${L("Sites", "Sitios")}: <b>${S.sites.length}</b> / ${room()} · ${L("Light collected", "Luz recogida")}: <b>${S.result ? S.result.crossed : 0}</b>`;
      paints.forEach(f => f());
      nextB.hidden = !(won && S.i < LEVELS.length - 1); again.hidden = S.done < LEVELS.length;
      S3 && S3();
    }
    msg.innerHTML = P(LEVELS[0].tip);
    paint();
  }
}

/* the channel; returns a rebuild function, or null without WebGL (the buttons still play the game) */
function scene(host, S, level, addAt) {
  const K = 0.72;
  let rig = null, lid = null, ribbon = [], beads = [], lamps = [], api = null;
  const box = (w, h, d, m) => new T3.Mesh(new T3.BoxGeometry(w, h, d), m);
  const at = s => ({ x: (s - 0.5) * W * K, y: yAt(s, S.len, S.n) * K });
  const st = stage(host, { cam: [0, 4.4, 10.2], target: [0, 1.4, 0], fov: 40, auto: 0, wide: 1.6, bg: "#160b22" }, (st3, sc) => {
    api = st3;
    const base = box(W * K + 1.2, 0.3, 3.6, M("#43244f", { roughness: 0.8 })); base.position.y = -1.25; base.receiveShadow = true; sc.add(base);
    const vessel = new T3.Mesh(new T3.CylinderGeometry(0.34, 0.34, W * K + 0.6, 24), M("#ff4d5e", { transparent: true, opacity: 0.55, emissive: C("#3a050b") })); vessel.rotation.z = Math.PI / 2; vessel.position.y = -0.7; sc.add(vessel);
    for (const x of [-W * K / 2, W * K / 2]) { const post = box(0.16, 5, 2.6, M("#8fb9ff", { transparent: true, opacity: 0.18, depthWrite: false })); post.position.set(x, 1.6, 0); sc.add(post); }
    lid = box(W * K + 0.2, 0.06, 2.6, M("#8fb9ff", { transparent: true, opacity: 0.28, depthWrite: false })); sc.add(lid);
    rig = new T3.Group(); sc.add(rig);
    const drops = []; for (let i = 0; i < 60; i++) { const b = new T3.Mesh(new T3.SphereGeometry(0.085, 12, 10), M("#ffd45c", { emissive: C("#8a5800") })); b.userData = { x: Math.random(), y: Math.random(), z: Math.random() * 1.8 - 0.9, v: 0.06 + Math.random() * 0.06 }; sc.add(b); drops.push(b); }
    const glowMat = () => new T3.SpriteMaterial({ map: glowTexture(T3, "140,255,200"), transparent: true, depthWrite: false, blending: T3.AdditiveBlending });
    for (let i = 0; i < 40; i++) { const sp = new T3.Sprite(glowMat()); sp.scale.set(0.5, 0.5, 1); sp.visible = false; sc.add(sp); lamps.push(sp); }
    st3.tick = (dt, t) => {
      const lv = level(), h = foldHeight(S.len, S.n) * K, top = lv.height * K + 0.35, r = S.result, slow = reduced() ? 0.2 : 1;
      lid.position.y = top;
      drops.forEach((b, i) => {
        const d = b.userData; d.x = (d.x + dt * d.v * slow * (S.run ? 2 : 1)) % 1;
        const x = (d.x - 0.5) * W * K, floorY = r && !r.open ? h : yAt(d.x, Math.max(W, S.len), S.n) * K * (S.len > W ? 1 : 0);
        const surf = S.len > W && (!r || r.open) ? (() => { const p = (d.x * 2 * S.n) % 2; return h * (p < 1 ? p : 2 - p); })() : floorY;
        b.position.set(x, surf + 0.15 + d.y * Math.max(0.2, top - surf - 0.3), d.z); b.visible = i < Math.min(60, lv.supply * 1.5);
      });
      const crossing = S.run && r ? beads.filter(m => m.userData.live) : [];
      lamps.forEach((sp, i) => {
        const m = crossing.length && i < (r.crossed) ? crossing[i % crossing.length] : null; sp.visible = !!m; if (!m) return;
        const u = (t * 0.6 * slow + i * 0.137) % 1; sp.position.set(m.position.x, m.position.y + (-0.7 - m.position.y) * u, m.position.z);
      });
      beads.forEach((m, i) => m.scale.setScalar(1 + (m.userData.live && S.run && !reduced() ? Math.sin(t * 7 + i) * 0.18 : 0)));
    };
  });
  if (!st) { host.style.height = "auto"; return null; }
  const skin = M("#ff9db0", { roughness: 0.55 }), on = M("#6ef2b5", { emissive: C("#15835a") }), off = M("#8a8a9a", { roughness: 0.4 });
  let down = null;
  host.addEventListener("pointerdown", e => { down = [e.clientX, e.clientY]; });
  host.addEventListener("click", e => {
    if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 8 || !api.camera) return;
    const b = host.querySelector("canvas").getBoundingClientRect(), ray = new T3.Raycaster();
    ray.setFromCamera(new T3.Vector2((e.clientX - b.left) / b.width * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1), api.camera);
    const hit = ray.intersectObjects(ribbon)[0]; if (!hit) return;
    const u = hit.object.worldToLocal(hit.point.clone()).x / hit.object.userData.length + 0.5;
    addAt((hit.object.userData.i + Math.max(0, Math.min(1, u))) / ribbon.length);
  });
  return () => {
    [...ribbon, ...beads].forEach(m => { rig.remove(m); m.geometry.dispose(); }); ribbon = []; beads = [];
    const seg = S.len > W ? 2 * S.n : 1;
    for (let i = 0; i < seg; i++) {
      const a = at(i / seg), b = at((i + 1) / seg);
      const len = Math.hypot(b.x - a.x, b.y - a.y), m = box(len + 0.04, 0.12, 2.3, skin);
      m.position.set((a.x + b.x) / 2, (a.y + b.y) / 2, 0); m.rotation.z = Math.atan2(b.y - a.y, b.x - a.x);
      m.userData = { i, length: len }; m.castShadow = true; m.receiveShadow = true; rig.add(m); ribbon.push(m);
    }
    const lv = level(), h = foldHeight(S.len, S.n), open = !h || W / S.n >= lv.need;
    S.sites.forEach(s => {
      const p = at(s), live = open || yAt(s, S.len, S.n) >= 0.75 * h;
      const m = new T3.Mesh(new T3.SphereGeometry(0.16, 16, 12), live ? on : off); m.position.set(p.x, p.y + 0.1, 1.18); m.userData.live = live; rig.add(m); beads.push(m);
    });
  };
}
