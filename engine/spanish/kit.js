/* Discovery Lab - Spanish kit (USDP Spanish 1 and later Spanish Labs).
   One 3D stage, one mission HUD, one level-aware way of answering (L1-L5), spoken Spanish,
   an optional warm-up for late joiners and record-and-compare speaking practice.
   All progress lives in the `state` object the caller passes in (api.state or sim.state). */
import { speak, stopSpeaking } from "../accessibility.js?v=21";
import { loadThree, loadModel, cloneModel } from "../game/assets.js?v=22";
import { sfx, muteButton } from "../game/audio.js?v=22";

export const getL = lang => (en, es) => (lang === "es" ? es : en);
const MODEL = new URL("../game/models/kenney-platformer/character.glb", import.meta.url).href;

export const h = (tag, cls, text) => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
};
export const shuffle = a => { const x = a.slice(); for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; } return x; };
export const plain = s => String(s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();

/* Every phrase the Labs know is a pre-recorded Castilian clip (tools/spanish/make-audio.py), so it sounds the
   same and clear on every device. Only what a student types (a name, an unlisted country) uses live speech. */
/* Two voices hold the same phrases: "audio" (Spain) and "audio-mx" (Latin America, Mexico).
   A Lab names its own voice with useVoice(); the student can switch, and that choice is kept for every Spanish Lab. */
const STORE = "dl-sp-voice";
const SETS = ["audio", "audio-mx"];
const loaded = {};
let unitVoice = "audio", lastLine = "";
const chosen = () => { try { const v = localStorage.getItem(STORE); return SETS.includes(v) ? v : null; } catch { return null; } };
export const voiceNow = () => chosen() || unitVoice;
function voiceSet(dir) {
  if (!loaded[dir]) {
    const set = loaded[dir] = { url: new URL("./" + dir + "/", import.meta.url).href, clips: {} };
    set.ready = fetch(set.url + "manifest.json?v=3").then(r => r.json()).then(m => { set.clips = m; }).catch(() => {});
  }
  return loaded[dir];
}
export function useVoice(dir) { unitVoice = dir; voiceSet(voiceNow()); }
export function chooseVoice(dir) { try { localStorage.setItem(STORE, dir); } catch {} voiceSet(dir); }
const clipKey = t => String(t).replace(/…/g, " ").toLowerCase().replace(/\s+/g, " ").trim().replace(/[. ]+$/, "");
const NAMES = "a be ce de e efe ge hache i jota ka ele eme ene eñe o pe cu erre ese te u uve equis ye zeta".split(" ").concat("uve doble");
const player = new Audio();
let turn = 0;
let release = () => {}; /* ends the wait on a clip that another line has interrupted */

/* split a line into recorded pieces and, where a student typed something, a live-voice piece */
function parts(es, clips) {
  if (clips[clipKey(es)]) return [{ clip: clips[clipKey(es)] }];
  const spell = /^Se escribe: (.+?)\.?$/.exec(es);
  if (spell) return [{ clip: clips["se escribe"] }, ...spell[1].split(", ").map(n => NAMES.includes(n) && clips["@" + n] ? { clip: clips["@" + n] } : { text: n })];
  const m = /^(¡Hola! Me llamo|me llamo|soy de|soy|gracias|adiós) (.+?)(\. ¿De dónde eres\?|\.)?$/i.exec(es);
  if (m && clips[clipKey(m[1])]) {
    const out = [{ clip: clips[clipKey(m[1])] }, { text: m[2] }];
    if (m[3] && m[3].length > 1) out.push({ clip: clips["¿de dónde eres?"] });
    return out;
  }
  return [{ text: es }];
}

export async function say(es, slow, dir) {
  if (es) lastLine = es;
  const mine = ++turn;
  player.pause(); release(); stopSpeaking();
  if (!es || !sfx.isOn()) return;
  const set = voiceSet(dir || voiceNow());
  await set.ready;
  if (mine !== turn) return;
  const list = parts(es, set.clips);
  if (list.length === 1 && !list[0].clip) (window.__skMissing = window.__skMissing || new Set()).add(es);
  for (const part of list) {
    if (mine !== turn || !sfx.isOn()) return;
    const ok = part.clip && await new Promise(done => {
      release = () => done(false);
      player.onended = () => done(true); player.onerror = () => done(false);
      player.src = set.url + part.clip + (slow ? "-s" : "-n") + ".mp3";
      player.play().catch(e => done(e && e.name === "NotAllowedError"));
    });
    if (!ok && mine === turn) {
      const text = part.text || es;
      speak(text, "es", slow ? 0.62 : undefined);
      await new Promise(done => setTimeout(done, 350 + text.length * (slow ? 140 : 90)));
    }
  }
}
sfx.onChange(on => { if (!on) { turn++; player.pause(); release(); } });
/* pressing a Listen button means the student wants sound */
const listen = (es, slow) => { if (!sfx.isOn()) sfx.setOn(true); say(es, slow); };

/* the switch above each Lab: pick an accent, or hear the last line in both to spot the differences */
function voiceBar(L) {
  const bar = h("div", "sk-voice");
  bar.setAttribute("role", "group"); bar.setAttribute("aria-label", L("Spanish voice", "Voz en español"));
  bar.append(h("span", "sk-voice__t", L("Voice", "Voz")));
  const names = { "audio": L("Spain", "España"), "audio-mx": L("Latin America", "Latinoamérica") };
  const btns = SETS.map(dir => {
    const b = h("button", "sk-btn sk-voice__b", names[dir]); b.type = "button"; b.dataset.voice = dir;
    b.onclick = () => { chooseVoice(dir); paint(); listen(lastLine || "gracias"); };
    return b;
  });
  const paint = () => btns.forEach(b => b.setAttribute("aria-pressed", String(b.dataset.voice === voiceNow())));
  const both = h("button", "sk-btn sk-voice__b", L("Compare both", "Comparar")); both.type = "button";
  const now = h("span", "sk-voice__now"); now.setAttribute("aria-live", "polite");
  both.onclick = async () => {
    const line = lastLine || "gracias";
    if (!sfx.isOn()) sfx.setOn(true);
    both.disabled = true;
    for (const dir of SETS) {
      now.textContent = names[dir] + ": " + line;
      const done = say(line, false, dir), mine = turn;
      await done;
      if (turn !== mine) break; /* the student played something else */
      await new Promise(done => setTimeout(done, 450));
    }
    both.disabled = false; now.textContent = "";
  };
  bar.append(...btns, both, h("small", null, L("Listen for c and z: gracias, azul.", "Fíjate en la c y la z: gracias, azul.")), now);
  paint();
  return bar;
}

export function sayButtons(es, L) {
  const w = h("span", "sk-say");
  const a = h("button", "sk-ico"); a.type = "button"; a.setAttribute("aria-label", L("Listen: ", "Escuchar: ") + es);
  a.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9zM16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  a.onclick = e => { e.preventDefault(); e.stopPropagation(); listen(es); };
  const b = h("button", "sk-ico", L("Slow", "Lento")); b.type = "button"; b.classList.add("sk-ico--t");
  b.setAttribute("aria-label", L("Listen slowly: ", "Escuchar despacio: ") + es);
  b.onclick = e => { e.preventDefault(); e.stopPropagation(); listen(es, true); };
  w.append(a, b);
  return w;
}

const CSS = `
.sk{--sk-bg:#111a2e;--sk-ink:#f4f7ff;--sk-mute:#aab6d6;--sk-gold:#ffcf4a;--sk-teal:#3fd0b4;--sk-coral:#ff7a66;background:var(--sk-bg);color:var(--sk-ink);border-radius:20px;overflow:hidden;font-size:1rem}
.sk *{box-sizing:border-box}
.sk-hud{display:flex;gap:.6rem;align-items:center;flex-wrap:wrap;padding:.7rem .9rem;background:linear-gradient(90deg,#1c2a4a,#15213c)}
.sk-xp{flex:1 1 9rem;height:12px;background:#ffffff22;border-radius:9px;overflow:hidden}
.sk-xp i{display:block;height:100%;width:0;background:linear-gradient(90deg,var(--sk-gold),#ff9a3c);transition:width .5s}
.sk-chip{border:1px solid #ffffff44;border-radius:999px;padding:.2rem .7rem;font-size:.8rem;font-weight:700;white-space:nowrap}
.sk-voice{display:flex;gap:.4rem;align-items:center;flex-wrap:wrap;padding:.55rem .9rem 0}
.sk-voice__t{font-weight:800;font-size:.85rem}
.sk .sk-voice__b{font-size:.85rem;padding:.3rem .8rem;text-align:center}
.sk .sk-voice__b[aria-pressed="true"]{border-color:var(--sk-gold);background:#ffcf4a33}
.sk-voice small{color:var(--sk-mute);font-size:.8rem}
.sk-voice__now{flex-basis:100%;font-weight:700;color:var(--sk-gold);font-size:.85rem}
.sk-voice__now:empty{display:none}
.sk-meter{width:90px;height:10px;border-radius:6px;background:#ffffff22;overflow:hidden;align-self:center}
.sk-meter[hidden]{display:none}.sk .sk-rec .sk-btn:disabled{opacity:.4;cursor:default}
.sk-meter i{display:block;height:100%;width:0;background:var(--sk-teal)}
.sk-tabs{display:flex;gap:.4rem;padding:.6rem .9rem 0;flex-wrap:wrap}
.sk-tab{flex:1 1 9rem;min-height:44px;border:2px solid #ffffff2e;background:#ffffff10;color:var(--sk-ink);border-radius:12px;font:700 .85rem system-ui,sans-serif;cursor:pointer;padding:.4rem .6rem}
.sk-tab[aria-selected="true"]{border-color:var(--sk-gold);background:#ffcf4a24}
.sk-tab[data-done="1"]::after{content:" \\2713";color:var(--sk-teal)}
.sk-view{position:relative;margin:.6rem .9rem 0;aspect-ratio:16/9;border-radius:14px;overflow:hidden;background:#0a1020}
.sk-view canvas{position:absolute;inset:0;width:100%!important;height:100%!important;display:block;touch-action:pan-y}
.sk-pop{position:absolute;left:50%;top:14%;transform:translateX(-50%);background:#ffffffee;color:#14213d;border-radius:999px;padding:.35rem 1rem;font-weight:800;pointer-events:none;animation:skpop 1.6s ease forwards;white-space:nowrap;z-index:3}
@keyframes skpop{0%{opacity:0;margin-top:14px}15%,75%{opacity:1;margin-top:0}100%{opacity:0;margin-top:-18px}}
.sk-bubble{position:absolute;left:50%;bottom:.7rem;transform:translateX(-50%);max-width:92%;background:#fffffff2;color:#14213d;border-radius:14px;padding:.45rem .9rem;font-weight:700;text-align:center;z-index:2}
.sk-bubble[hidden]{display:none}
.sk-task{padding:.9rem;display:grid;gap:.7rem}
.sk-task h3{margin:0;font-size:1.05rem;color:var(--sk-gold)}
.sk-task p{margin:0;color:var(--sk-ink)}
.sk-mute{color:var(--sk-mute)!important;font-size:.9rem}
.sk-big{font-size:1.5rem;font-weight:800;line-height:1.25}
.sk-row{display:flex;gap:.5rem;flex-wrap:wrap;align-items:center}
.sk-btn{min-height:44px;border:2px solid #ffffff3a;background:#ffffff14;color:var(--sk-ink);border-radius:12px;font:700 1rem system-ui,sans-serif;padding:.5rem 1rem;cursor:pointer;text-align:left}
.sk-btn:hover{border-color:var(--sk-gold)}
.sk-btn--go{background:var(--sk-gold);color:#2a1c00;border-color:var(--sk-gold);text-align:center}
.sk-btn small{display:block;font-weight:500;color:var(--sk-mute);font-size:.8rem}
.sk-btn--go small{color:#5a4300}
.sk-btn[data-ok="1"]{background:#1f8f6e;border-color:var(--sk-teal)}
.sk-btn[data-ok="0"]{border-color:var(--sk-coral);animation:skshake .35s}
.sk-btn:disabled{cursor:default}
@keyframes skshake{25%{transform:translateX(-6px)}75%{transform:translateX(6px)}}
.sk-opt{display:flex;gap:.3rem;align-items:stretch;flex:1 1 12rem}
.sk-opt>.sk-btn{flex:1}
.sk-say{display:inline-flex;gap:.25rem;align-items:center}
.sk-ico{min-width:44px;min-height:44px;border-radius:12px;border:2px solid #ffffff3a;background:#ffffff14;color:var(--sk-ink);cursor:pointer;display:grid;place-items:center}
.sk-ico svg{width:22px;height:22px}
.sk-ico--t{font:700 .72rem system-ui,sans-serif}
.sk-input{min-height:44px;flex:1 1 12rem;border-radius:12px;border:2px solid #ffffff55;background:#0b1327;color:var(--sk-ink);font:700 1.1rem system-ui,sans-serif;padding:.4rem .8rem}
.sk-fb{min-height:1.4rem;font-weight:700}
.sk-fb[data-kind="ok"]{color:var(--sk-teal)}.sk-fb[data-kind="no"]{color:var(--sk-coral)}
.sk-words{display:grid;grid-template-columns:repeat(auto-fill,minmax(11rem,1fr));gap:.5rem}
.sk-word{display:flex;justify-content:space-between;gap:.4rem;align-items:center;background:#ffffff12;border-radius:12px;padding:.5rem .6rem}
.sk-word b{display:block}.sk-word small{color:var(--sk-mute)}
.sk-foot{display:flex;gap:.5rem;justify-content:space-between;padding:0 .9rem .9rem;flex-wrap:wrap}
.sk .dl-mute,.sk-foot button{min-height:44px}
@media (max-width:620px){.sk-view{aspect-ratio:4/3}.sk-tab{flex-basis:44%}}
@media (prefers-reduced-motion:reduce){.sk-pop,.sk-btn[data-ok="0"]{animation:none}}
:root[data-reduced-motion="on"] .sk-pop,:root[data-reduced-motion="on"] .sk-btn[data-ok="0"]{animation:none}`;

export function injectCSS() {
  if (document.getElementById("sk-css")) return;
  const s = h("style"); s.id = "sk-css"; s.textContent = CSS; document.head.appendChild(s);
}

export const LEVELS = ["Explorer", "Navigator", "Pathfinder", "Trailblazer", "Pioneer"];
const LEVELS_ES = ["Explorador", "Navegante", "Guía", "Aventurero", "Pionero"];
const still = () => document.documentElement.getAttribute("data-reduced-motion") === "on" ||
  matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ------------------------------------------------------------------ 3D stage */
async function createStage(view) {
  let THREE;
  try { THREE = await loadThree(); } catch { return null; }
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); }
  catch { return null; }
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  view.prepend(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, 16 / 9, 0.1, 400);
  const C = hex => new THREE.Color(hex).convertSRGBToLinear();
  const hemi = new THREE.HemisphereLight(0xdfe9ff, 0x55432f, 0.75); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff0d8, 1.6);
  sun.position.set(8, 14, 9); sun.castShadow = true;
  sun.shadow.mapSize.set(1536, 1536);
  Object.assign(sun.shadow.camera, { left: -18, right: 18, top: 18, bottom: -18, far: 60 });
  sun.shadow.bias = -0.0004; scene.add(sun);

  const mat = (hex, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: C(hex), roughness: 0.75, metalness: 0.05 }, o));
  /* speckled canvas texture so no surface is flat colour */
  function noiseTex(base, speck, rep = 4, size = 256, n = 2600) {
    const c = h("canvas"); c.width = c.height = size; const g = c.getContext("2d");
    g.fillStyle = base; g.fillRect(0, 0, size, size);
    for (let i = 0; i < n; i++) { g.fillStyle = speck[i % speck.length]; g.globalAlpha = 0.12 + Math.random() * 0.25; const r = 1 + Math.random() * 3; g.fillRect(Math.random() * size, Math.random() * size, r, r); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4;
    return t;
  }
  function mesh(geo, m, x = 0, y = 0, z = 0, parent = scene) {
    const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; parent.add(o); return o;
  }
  const box = (w, ht, d, m, x, y, z, p) => mesh(new THREE.BoxGeometry(w, ht, d), m, x, y, z, p);
  const cyl = (r1, r2, ht, m, x, y, z, p, seg = 20) => mesh(new THREE.CylinderGeometry(r1, r2, ht, seg), m, x, y, z, p);
  const ball = (r, m, x, y, z, p) => mesh(new THREE.SphereGeometry(r, 24, 18), m, x, y, z, p);

  /* text sign (sprite): always readable, shrinks long text */
  function sign(text, { x = 0, y = 2, z = 0, w = 2.2, bg = "#fffdf5", fg = "#14213d", parent = scene, sprite = true, cw = 512 } = {}) {
    const c = h("canvas"); c.width = cw; c.height = 160;
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4;
    const draw = (txt, fill) => {
      const g = c.getContext("2d"); g.clearRect(0, 0, cw, 160);
      g.fillStyle = fill || bg; g.beginPath();
      const r = 36; g.moveTo(r, 4); g.arcTo(cw - 4, 4, cw - 4, 156, r); g.arcTo(cw - 4, 156, 4, 156, r); g.arcTo(4, 156, 4, 4, r); g.arcTo(4, 4, cw - 4, 4, r); g.fill();
      g.lineWidth = 8; g.strokeStyle = "#ffcf4a"; g.stroke();
      let size = 82; do { g.font = `800 ${size}px system-ui, sans-serif`; size -= 4; } while (g.measureText(txt).width > cw - 42 && size > 26);
      g.fillStyle = fg; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(txt, cw / 2, 84); t.needsUpdate = true;
    };
    draw(text);
    let o;
    if (sprite) { o = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false })); o.renderOrder = 5; o.scale.set(w, w * 160 / cw, 1); }
    else o = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 160 / cw), new THREE.MeshBasicMaterial({ map: t, transparent: true }));
    o.position.set(x, y, z); o.userData.set = draw; parent.add(o); return o;
  }
  function glow(hex, size, x, y, z, parent = scene) {
    const c = h("canvas"); c.width = c.height = 128; const g = c.getContext("2d");
    const gr = g.createRadialGradient(64, 64, 4, 64, 64, 62); gr.addColorStop(0, hex); gr.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
    s.scale.set(size, size, 1); s.position.set(x, y, z); parent.add(s); return s;
  }
  /* sky dome with vertical gradient; call sky.set(top, horizon) to change time of day */
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    uniforms: { a: { value: new THREE.Color(0x0b1b46) }, b: { value: new THREE.Color(0xf29a6b) } },
    vertexShader: "varying float y;void main(){y=normalize(position).y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}",
    fragmentShader: "uniform vec3 a;uniform vec3 b;varying float y;void main(){gl_FragColor=vec4(mix(b,a,clamp(y*2.2,0.0,1.0)),1.0);}"
  });
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(150, 24, 16), skyMat));
  const sky = { set(top, hor) { skyMat.uniforms.a.value.set(top); skyMat.uniforms.b.value.set(hor); } };

  function building(x, z, wide, high, hex, parent = scene, rot = 0) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; parent.add(g);
    const stone = noiseTex(hex, ["#ffffff", "#7a5a34", "#3d2b18"], 2);
    box(wide, high, 2, new THREE.MeshStandardMaterial({ map: stone, roughness: 0.9 }), 0, high / 2, 0, g);
    box(wide + 0.3, 0.25, 2.3, mat("#8d4b2f"), 0, high + 0.12, 0, g);
    const win = new THREE.MeshStandardMaterial({ color: C("#2a3b55"), emissive: C("#ffc766"), emissiveIntensity: 0.55, roughness: 0.3 });
    for (let i = 0; i < Math.floor(wide / 1.1); i++) for (let j = 1; j < high - 0.6; j += 1.3)
      box(0.5, 0.7, 0.06, win, -wide / 2 + 0.75 + i * 1.1, j + 0.5, 1.02, g);
    return g;
  }
  function lantern(x, z, parent = scene) {
    cyl(0.05, 0.08, 2.4, mat("#1d2233", { metalness: 0.6 }), x, 1.2, z, parent);
    const bulb = ball(0.17, new THREE.MeshStandardMaterial({ color: C("#fff2c4"), emissive: C("#ffc24d"), emissiveIntensity: 1.6 }), x, 2.5, z, parent);
    const halo = glow("rgba(255,196,77,.75)", 1.7, x, 2.5, z, parent);
    return { bulb, halo, set(on) { bulb.material.emissiveIntensity = on ? 1.6 : 0.05; halo.visible = on; } };
  }

  /* animated people (CC0 Kenney character); falls back to a simple figure */
  let model = null;
  try { model = await loadModel(MODEL); } catch { /* fallback below */ }
  const people = [];
  function person(x, z, { tint = null, face = 0, scale = 1.25, parent = scene } = {}) {
    let p;
    if (model) {
      p = cloneModel(model);
      if (tint) p.root.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.color.set(tint); } });
      p.play("idle");
    } else {
      const g = new THREE.Group(); cyl(0.28, 0.34, 0.8, mat(tint || "#3fd0b4"), 0, 0.5, 0, g); ball(0.25, mat("#f0c39a"), 0, 1.15, 0, g);
      p = { root: g, play() {}, update() {} };
    }
    p.root.scale.setScalar(scale); p.root.position.set(x, 0, z); p.root.rotation.y = face; parent.add(p.root);
    let walk = null;
    p.walkTo = (tx, tz, speed = 3.2) => new Promise(res => {
      if (still()) { p.root.position.set(tx, 0, tz); res(); return; }
      walk = { tx, tz, speed, res }; p.play("walk");
    });
    p.tick = dt => {
      p.update(dt);
      if (!walk) return;
      const dx = walk.tx - p.root.position.x, dz = walk.tz - p.root.position.z, d = Math.hypot(dx, dz), step = walk.speed * dt;
      p.root.rotation.y = Math.atan2(dx, dz);
      if (d <= step) { p.root.position.set(walk.tx, 0, walk.tz); const r = walk.res; walk = null; p.play("idle"); p.root.rotation.y = face; r(); }
      else { p.root.position.x += dx / d * step; p.root.position.z += dz / d * step; }
    };
    people.push(p); return p;
  }

  /* camera: eased moves + drag to look around + gentle idle drift */
  const cam = { pos: new THREE.Vector3(0, 6, 12), look: new THREE.Vector3(0, 1, 0), yaw: 0 };
  const cur = { pos: cam.pos.clone(), look: cam.look.clone() };
  cam.to = (p, l) => { cam.pos.set(...p); cam.look.set(...l); cam.yaw = 0; };

  const picks = [];
  const ray = new THREE.Raycaster();
  let down = null;
  const cv = renderer.domElement;
  cv.addEventListener("pointerdown", e => { down = { x: e.clientX, y: e.clientY, moved: 0 }; });
  cv.addEventListener("pointermove", e => {
    if (!down) return;
    const dx = e.clientX - down.x; down.moved += Math.abs(dx) + Math.abs(e.clientY - down.y);
    down.x = e.clientX; down.y = e.clientY; cam.yaw = Math.max(-0.7, Math.min(0.7, cam.yaw - dx * 0.005));
  });
  addEventListener("pointerup", () => setTimeout(() => { down = null; }, 0));
  cv.addEventListener("click", e => {
    if (down && down.moved > 12) return;
    const r = cv.getBoundingClientRect();
    ray.setFromCamera({ x: (e.clientX - r.left) / r.width * 2 - 1, y: -(e.clientY - r.top) / r.height * 2 + 1 }, camera);
    for (const hit of ray.intersectObjects(picks.map(p => p.obj), true)) {
      let o = hit.object;
      while (o) { const f = picks.find(p => p.obj === o); if (f) { f.cb(); return; } o = o.parent; }
    }
  });

  const dust = new THREE.BufferGeometry();
  const pts = new Float32Array(240 * 3);
  for (let i = 0; i < 240; i++) pts.set([(Math.random() - 0.5) * 30, Math.random() * 9, (Math.random() - 0.5) * 24], i * 3);
  dust.setAttribute("position", new THREE.BufferAttribute(pts, 3));
  const motes = new THREE.Points(dust, new THREE.PointsMaterial({ color: 0xffe3a8, size: 0.06, transparent: true, opacity: 0.7, depthWrite: false }));
  scene.add(motes);

  const bursts = [];
  function burst(x, y, z, colors = ["#ffcf4a", "#3fd0b4", "#ff7a66", "#ffffff"]) {
    if (still()) return;
    for (let i = 0; i < 36; i++) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.02), new THREE.MeshBasicMaterial({ color: C(colors[i % colors.length]) }));
      m.position.set(x, y, z); scene.add(m);
      bursts.push({ m, v: new THREE.Vector3((Math.random() - 0.5) * 5, 2 + Math.random() * 4, (Math.random() - 0.5) * 5), t: 1.3 });
    }
  }

  const frames = [], forever = [];
  let last = performance.now(), clock = 0;
  function loop(now) {
    requestAnimationFrame(loop);
    const dt = Math.min((now - last) / 1000, 0.05); last = now;
    if (!view.isConnected) return;
    const w = view.clientWidth, ht = view.clientHeight;
    if (!w || !ht) return;
    const size = renderer.getSize(new THREE.Vector2());
    if (size.x !== w || size.y !== ht) { renderer.setSize(w, ht, false); camera.aspect = w / ht; camera.updateProjectionMatrix(); }
    if (!still()) { clock += dt; motes.position.y = Math.sin(clock * 0.4) * 0.3; motes.rotation.y = clock * 0.02; }
    const fit = camera.aspect < 1.6 ? 1.6 / camera.aspect : 1;
    const off = cam.pos.clone().sub(cam.look).multiplyScalar(fit);
    off.applyAxisAngle(new THREE.Vector3(0, 1, 0), cam.yaw + (still() ? 0 : Math.sin(clock * 0.25) * 0.035));
    cur.pos.lerp(off.add(cam.look), 1 - Math.pow(0.02, dt)); cur.look.lerp(cam.look, 1 - Math.pow(0.02, dt));
    camera.position.copy(cur.pos); camera.lookAt(cur.look);
    people.forEach(p => p.tick(dt));
    forever.forEach(f => f(dt, clock)); frames.forEach(f => f(dt, clock));
    for (let i = bursts.length - 1; i >= 0; i--) {
      const b = bursts[i]; b.t -= dt; b.v.y -= 9 * dt; b.m.position.addScaledVector(b.v, dt); b.m.rotation.x += dt * 7; b.m.rotation.y += dt * 5;
      if (b.t <= 0) { scene.remove(b.m); b.m.geometry.dispose(); b.m.material.dispose(); bursts.splice(i, 1); }
    }
    renderer.render(scene, camera);
  }
  requestAnimationFrame(loop);

  return {
    THREE, scene, camera, renderer, sun, hemi, sky, C, mat, noiseTex, mesh, box, cyl, ball, sign, glow, building, lantern, person, cam, burst,
    pick(obj, cb) { picks.push({ obj, cb }); },
    onFrame(f) { frames.push(f); },
    always(f) { forever.push(f); },  /* survives station changes */
    clearScene() { /* stations build into their own group, see group() */ },
    group() { const g = new THREE.Group(); scene.add(g); return g; },
    drop(g) { scene.remove(g); for (let i = picks.length - 1; i >= 0; i--) { let o = picks[i].obj; while (o) { if (o === g) { picks.splice(i, 1); break; } o = o.parent; } }
      for (let i = people.length - 1; i >= 0; i--) if (people[i].root.parent === g) people.splice(i, 1); frames.length = 0; }
  };
}

/* ------------------------------------------------------------------ the lab */
/* opts: { state, save, lang, explored(key), setLevel(n), log(row), stations:[{id,name,run(ctx)}], words:[{es,en}] } */
export async function createLab(host, opts) {
  injectCSS();
  const L = getL(opts.lang);
  const st = opts.state;
  st.level = st.level || 3; st.xp = st.xp || 0; st.done = st.done || {}; st.pos = st.pos || {}; st.streak = st.streak || 0;
  const save = () => opts.save && opts.save();

  host.textContent = ""; host.style.padding = "0"; host.style.border = "0"; host.style.background = "transparent";
  const root = h("div", "sk"); host.append(root);
  const hud = h("div", "sk-hud");
  const xpBar = h("div", "sk-xp"); xpBar.setAttribute("role", "progressbar"); xpBar.setAttribute("aria-label", L("Progress", "Progreso")); xpBar.append(h("i"));
  const lvl = h("span", "sk-chip"), xpTxt = h("span", "sk-chip");
  hud.append(xpTxt, xpBar, lvl);
  const tabs = h("div", "sk-tabs"); tabs.setAttribute("role", "tablist");
  const view = h("div", "sk-view");
  const bubble = h("div", "sk-bubble"); bubble.hidden = true; view.append(bubble);
  const task = h("div", "sk-task"); task.setAttribute("aria-live", "polite");
  const foot = h("div", "sk-foot");
  const fsBtn = h("button", "sk-btn", L("Full screen", "Pantalla completa")); fsBtn.type = "button";
  fsBtn.onclick = () => { if (document.fullscreenElement) document.exitFullscreen(); else root.requestFullscreen && root.requestFullscreen(); };
  foot.append(muteButton(opts.lang), fsBtn);
  root.append(hud, voiceBar(L), tabs, view, task, foot);
  root.addEventListener("fullscreenchange", () => { root.style.overflowY = document.fullscreenElement ? "auto" : ""; });

  const stage = await createStage(view);
  if (!stage) view.append(h("p", "sk-bubble", L("3D is not available on this device. You can still do every task below.", "El 3D no está disponible en este dispositivo. Puedes hacer todas las tareas abajo.")));

  const total = opts.stations.length;
  function paint() {
    const done = opts.stations.filter(s => st.done[s.id]).length;
    xpBar.firstChild.style.width = Math.round(done / total * 100) + "%";
    xpBar.setAttribute("aria-valuenow", Math.round(done / total * 100));
    xpTxt.textContent = st.xp + " XP";
    lvl.textContent = L("Your level: ", "Tu nivel: ") + (opts.lang === "es" ? LEVELS_ES : LEVELS)[st.level - 1];
    [...tabs.children].forEach((b, i) => { if (st.done[opts.stations[i].id]) b.dataset.done = "1"; });
  }
  function pop(text) { const p = h("div", "sk-pop", text); view.append(p); setTimeout(() => p.remove(), 1700); }
  function speech(text) { bubble.hidden = !text; bubble.textContent = text || ""; }
  function xp(n) { st.xp += n; pop("+" + n + " XP"); paint(); save(); }
  function level(ok) {
    st.streak = ok ? Math.max(1, st.streak + 1) : Math.min(-1, st.streak - 1);
    if (st.streak >= 2 && st.level < 5) { st.level++; st.streak = 0; pop(L("Level up!", "¡Subes de nivel!")); }
    else if (st.streak <= -2 && st.level > 1) { st.level--; st.streak = 0; }
    opts.setLevel && opts.setLevel(st.level); paint(); save();
  }

  /* Level-aware question. item: {es, en, prompt, others:[{es,en}], hook, listen, showEs:false, accept:[]}
     Resolves {firstTry} once the student has produced the right answer. */
  function ask(item, box = task) {
    return new Promise(resolve => {
      const lv = st.level;
      const wrap = h("div", "sk-task"); wrap.style.padding = "0";
      if (item.prompt) wrap.append(h("p", "sk-big", item.prompt));
      if (item.listen) {
        const r = h("div", "sk-row"); r.append(h("span", null, L("Listen:", "Escucha:")), sayButtons(item.es, L)); wrap.append(r); say(item.es);
      }
      const area = h("div", "sk-row");
      const fb = h("p", "sk-fb"); wrap.append(area, fb); box.append(wrap);
      let misses = 0, over = false;
      const win = () => {
        if (over) return; over = true;
        fb.dataset.kind = "ok"; fb.textContent = item.es + "  =  " + item.en;
        area.querySelectorAll("button,input").forEach(b => { if (!b.closest(".sk-say")) b.disabled = true; });
        say(item.es); sfx.play && sfx.streak(Math.max(1, st.streak + 1));
        level(misses === 0); xp(misses === 0 ? 10 : 5);
        setTimeout(() => resolve({ firstTry: misses === 0 }), 1100);
      };
      const miss = () => {
        misses++; fb.dataset.kind = "no"; sfx.play && sfx.play("bonk");
        fb.textContent = (item.hook ? item.hook : L("Not quite. Listen and try again.", "Casi. Escucha e inténtalo otra vez.")) +
          (misses >= 2 ? "  " + L("The answer is: ", "La respuesta es: ") + item.es : "");
      };
      const words = item.es.split(" ");
      const accepted = [item.es, ...(item.accept || [])].map(plain);
      const choices = (n, showEn) => {
        shuffle([{ es: item.es, en: item.en, ok: true }, ...shuffle(item.others || []).slice(0, n - 1)]).forEach(o => {
          const cell = h("div", "sk-opt");
          const b = h("button", "sk-btn", item.showMeaning ? o.en : o.es); b.type = "button";
          if (showEn && !item.showMeaning && !item.listen) b.append(h("small", null, o.en));
          b.onclick = () => { if (o.ok) { b.dataset.ok = "1"; win(); } else { b.removeAttribute("data-ok"); void b.offsetWidth; b.dataset.ok = "0"; miss(); } };
          cell.append(b); if (!item.listen && !item.showMeaning) cell.append(sayButtons(o.es, L)); area.append(cell);
        });
        if (!showEn && !item.listen && !item.showMeaning) {
          const e = h("button", "sk-btn", L("Show English", "Ver en inglés")); e.type = "button";
          e.onclick = () => { fb.dataset.kind = ""; fb.textContent = L("You are looking for: ", "Buscas: ") + item.en; };
          area.append(e);
        }
      };
      if (item.showMeaning || lv === 1) choices(lv === 1 ? 2 : lv === 2 ? 3 : 4, lv === 1);
      else if (lv === 2 || (lv === 3 && words.length < 2)) choices(lv === 2 ? 3 : 4, false);
      else if (lv === 3) {
        const extra = shuffle((item.others || []).flatMap(o => o.es.split(" "))).find(w => !words.includes(w));
        const line = h("p", "sk-big", "…"); line.style.flexBasis = "100%"; area.append(line);
        const picked = [];
        shuffle(extra ? [...words, extra] : words.slice()).forEach(w => {
          const b = h("button", "sk-btn", w); b.type = "button";
          b.onclick = () => {
            picked.push({ w, b }); b.disabled = true; line.textContent = picked.map(p => p.w).join(" ");
            if (picked.length === words.length) {
              if (accepted.includes(plain(line.textContent))) win();
              else { miss(); picked.splice(0).forEach(p => { p.b.disabled = false; }); line.textContent = "…"; }
            }
          };
          area.append(b);
        });
      } else {
        const input = h("input", "sk-input"); input.type = "text"; input.autocomplete = "off"; input.spellcheck = false; input.lang = "es";
        input.setAttribute("aria-label", L("Type it in Spanish", "Escríbelo en español"));
        const blanks = words.map(w => w.replace(/[^\p{L}\d]/gu, "").split("").map((c, i) => i ? "_" : c).join(" ")).join("    ");
        if (lv === 4) { const p = h("p", "sk-big", blanks); p.style.flexBasis = "100%"; area.append(p); }
        const go = h("button", "sk-btn sk-btn--go", L("Check", "Comprobar")); go.type = "button";
        const check = () => { if (over) return; if (accepted.includes(plain(input.value))) win(); else { miss(); if (misses >= 3 && lv === 4) input.value = ""; } };
        go.onclick = check; input.addEventListener("keydown", e => { if (e.key === "Enter") check(); });
        area.append(input, go);
        const help = h("button", "sk-btn", L("Help me", "Ayúdame")); help.type = "button";
        help.onclick = () => { help.remove(); choices(3, true); };
        area.append(help);
      }
    });
  }

  /* optional survival kit for students who missed earlier lessons */
  function warmup(words) {
    return new Promise(resolve => {
      task.textContent = "";
      task.append(h("h3", null, L("Survival kit (optional, 2 minutes)", "Kit de supervivencia (opcional, 2 minutos)")),
        h("p", "sk-mute", L("New here, or missed a lesson? These are all the words this Lab needs. Listen, say them aloud, then start.", "¿Eres nuevo o faltaste? Estas son todas las palabras de este laboratorio. Escúchalas, repítelas y empieza.")));
      const grid = h("div", "sk-words");
      words.forEach(w => { const c = h("div", "sk-word"); const t = h("span"); t.append(h("b", null, w.es)); if (w.en !== w.es) t.append(h("small", null, w.en)); c.append(t, sayButtons(w.es, L)); grid.append(c); });
      const go = h("button", "sk-btn sk-btn--go", L("Start the adventure", "Empezar la aventura")); go.type = "button";
      go.onclick = () => { st.warm = true; save(); resolve(); };
      task.append(grid, go);
    });
  }

  /* record yourself and compare with the model; audio never leaves the device */
  let stopRec = () => {};
  function recorder(es, box = task) {
    const w = h("div", "sk-row sk-rec");
    w.append(h("span", "sk-big", es), sayButtons(es, L));
    const rec = h("button", "sk-btn", L("Record me", "Grábame")); rec.type = "button";
    const play = h("button", "sk-btn", L("Play mine", "Oír la mía")); play.type = "button"; play.disabled = true;
    const meter = h("span", "sk-meter"); meter.hidden = true; meter.setAttribute("aria-hidden", "true");
    const bar = h("i"); meter.append(bar);
    const help = L("Say it aloud, then compare. Not marked; your voice stays on this device.", "Dilo en voz alta y compara. No se califica; tu voz no sale de este dispositivo.");
    const note = h("p", "sk-mute", help); note.style.flexBasis = "100%"; note.setAttribute("aria-live", "polite");
    const mine = new Audio();
    let mr = null, url = null, busy = false, recorded = false;
    const playMine = () => {
      say(""); /* stop any Spanish clip first */
      mine.currentTime = 0;
      mine.play().catch(() => { note.textContent = L("Press Play mine to hear your recording.", "Pulsa Oír la mía para escucharte."); });
    };
    const idle = () => { rec.textContent = recorded ? L("Record again", "Grabar otra vez") : L("Record me", "Grábame"); play.disabled = !recorded; meter.hidden = true; };
    const why = e => {
      const n = e && e.name;
      if ((n === "NotAllowedError" || n === "SecurityError") && window.DLAndroid) return L("The microphone is blocked. Allow it in your phone's Settings, Apps, Discovery Lab, Permissions. No Microphone option there? Download the newest app.", "El micrófono está bloqueado. Permítelo en los Ajustes del móvil, Aplicaciones, Discovery Lab, Permisos. ¿No aparece Micrófono? Descarga la app más reciente.");
      if (n === "NotAllowedError" || n === "SecurityError") return L("The microphone is blocked. Allow it for this page (the icon beside the web address), then press the record button again.", "El micrófono está bloqueado. Permítelo para esta página (el icono junto a la dirección web) y vuelve a pulsar grabar.");
      if (n === "NotFoundError") return L("No microphone found. Plug one in and try again, or just say it aloud twice.", "No se encuentra ningún micrófono. Conecta uno y prueba otra vez, o dilo en voz alta dos veces.");
      if (n === "NotReadableError") return L("Another app is using the microphone. Close it and try again.", "Otra aplicación está usando el micrófono. Ciérrala y prueba otra vez.");
      return L("Recording doesn't work in this browser. Open the page in Chrome, Edge or Safari, or just say it aloud twice.", "Aquí no se puede grabar. Abre la página en Chrome, Edge o Safari, o dilo en voz alta dos veces.");
    };
    rec.onclick = async () => {
      if (mr && mr.state === "recording") { mr.stop(); return; }
      if (busy) return;
      busy = true; stopRec(); say(""); mine.pause(); play.disabled = true;
      note.textContent = L("Allow the microphone if your browser asks.", "Permite el micrófono si el navegador lo pide.");
      let stream = null, ac = null;
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const chunks = [], live = new MediaRecorder(stream); mr = live;
        /* live level meter, so a muted or wrong microphone is obvious */
        let level = null, peak = 0;
        try {
          ac = new (window.AudioContext || window.webkitAudioContext)();
          const an = ac.createAnalyser(); an.fftSize = 1024; ac.createMediaStreamSource(stream).connect(an); ac.resume();
          const data = new Uint8Array(an.fftSize);
          level = () => { an.getByteTimeDomainData(data); let m = 0; for (const v of data) m = Math.max(m, Math.abs(v - 128)); return ac.state === "running" ? m / 128 : null; };
        } catch { /* no meter */ }
        live.ondataavailable = e => e.data.size && chunks.push(e.data);
        const t0 = Date.now(); let heardMeter = false;
        const tick = setInterval(() => {
          const v = level && level();
          if (v != null) { heardMeter = true; peak = Math.max(peak, v); bar.style.width = Math.min(100, v * 250) + "%"; }
          const left = Math.ceil(8 - (Date.now() - t0) / 1000);
          note.textContent = L("Recording: speak now, then press Stop. ", "Grabando: habla y pulsa Parar. ") + Math.max(0, left) + " s";
          if ((left <= 0 || !w.isConnected) && live.state === "recording") live.stop();
        }, 100);
        stopRec = () => live.state === "recording" && live.stop();
        live.onstop = () => {
          clearInterval(tick); stream.getTracks().forEach(t => t.stop()); if (ac) ac.close();
          const blob = new Blob(chunks, { type: live.mimeType });
          if (blob.size) { if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(blob); mine.src = url; recorded = true; }
          idle();
          const silent = !blob.size || (heardMeter && peak < 0.02);
          note.textContent = silent
            ? L("I heard almost nothing. Check the microphone isn't muted and the right one is chosen, then record again.", "Casi no se oye nada. Comprueba que el micrófono no esté silenciado y que sea el correcto, y graba otra vez.")
            : L("Here is your recording. Compare it with the Listen button.", "Esta es tu grabación. Compárala con el botón de escuchar.");
          if (!silent && w.isConnected && sfx.isOn()) playMine();
        };
        live.start();
        rec.textContent = L("Stop", "Parar"); meter.hidden = false; bar.style.width = "0";
      } catch (e) {
        if (stream) stream.getTracks().forEach(t => t.stop());
        if (ac) ac.close();
        mr = null; idle(); note.textContent = why(e);
      }
      busy = false;
    };
    play.onclick = () => recorded && playMine();
    w.append(rec, play, meter, note); box.append(w);
    return w;
  }

  const ctx = {
    L, st, stage, task, save, ask, recorder, pop, speech, xp, say, sayButtons: es => sayButtons(es, L),
    log: row => opts.log && opts.log(row),
    el: h, shuffle,
    clear() { task.textContent = ""; },
    title(t, sub) { task.append(h("h3", null, t)); if (sub) task.append(h("p", "sk-mute", sub)); },
    button(label, go) { const b = h("button", "sk-btn" + (go ? " sk-btn--go" : ""), label); b.type = "button"; return b; },
    next(label) { return new Promise(res => { const b = ctx.button(label || L("Continue", "Continuar"), true); b.onclick = () => { b.remove(); res(); }; task.append(b); b.scrollIntoView({ block: "nearest" }); }); }
  };

  let group = null, run = 0;
  async function open(i) {
    const s = opts.stations[i], mine = ++run;
    st.tab = i; save();
    [...tabs.children].forEach((b, j) => b.setAttribute("aria-selected", String(j === i)));
    task.textContent = ""; speech(""); view.querySelectorAll(".sk-pad").forEach(n => n.remove());
    if (stage) { if (group) stage.drop(group); group = stage.group(); }
    /* a station is abandoned if the student switches tabs: its promises simply never continue */
    const alive = () => mine === run;
    const guard = p => p.then(v => (alive() ? v : new Promise(() => {})));
    const c = Object.assign({}, ctx, {
      group, alive,
      ask: (item, box) => guard(ask(item, box)),
      next: l => guard(ctx.next(l))
    });
    await s.run(c);
    if (!alive()) return;
    const first = !st.done[s.id];
    st.done[s.id] = true; opts.explored && opts.explored(s.id); paint(); save();
    pop(L("Mission complete!", "¡Misión cumplida!")); sfx.play && sfx.play("win");
    if (stage && first) stage.burst(0, 2.5, 1);
    const nextI = opts.stations.findIndex(x => !st.done[x.id]);
    const end = h("div", "sk-row");
    const again = ctx.button(L("Play it again", "Jugar otra vez")); again.onclick = () => { st.pos[s.id] = 0; open(i); };
    end.append(again);
    if (nextI >= 0) { const n = ctx.button(L("Next: ", "Siguiente: ") + opts.stations[nextI].name, true); n.onclick = () => open(nextI); end.append(n); }
    else end.append(h("p", "sk-fb", L("All done! Scroll down for the quiz and your evidence.", "¡Todo listo! Baja para el cuestionario y tu evidencia.")));
    task.append(end); opts.onDone && opts.onDone(st);
  }

  opts.stations.forEach((s, i) => {
    const b = h("button", "sk-tab", (i + 1) + ". " + s.name); b.type = "button"; b.setAttribute("role", "tab");
    b.onclick = () => open(i); tabs.append(b);
  });
  paint(); opts.setLevel && opts.setLevel(st.level);

  if (opts.intro && stage) opts.intro(stage);
  if (!st.warm && opts.words) await warmup(opts.words);
  open(Math.min(st.tab || 0, total - 1));
  return { ctx, open };
}
