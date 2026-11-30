/* Discovery Lab game kit - assets.js
   Loads vendored Three.js (r128), GLTFLoader and SkeletonUtils from engine/vendor with paths
   resolved from THIS file, so activities never hand-write ../../ paths.
   - loadThree()            -> THREE (global, cached)
   - loadModel(url)         -> { scene, animations } (cached; use cloneModel to spawn many)
   - cloneModel(model)      -> { root, play(name, opts), update(dt), mixer }  (skinned-safe clone)
   - modelCredits(url)      -> reads credits.json beside the model (licence + author, shown on page)
   Models must be CC0 / CC-BY, licence checked on the file's own page, vendored locally,
   and listed in a credits.json next to them. Keep each sim's models under ~5 MB total. */

const BASE = new URL("../vendor/", import.meta.url).href;
const scripts = {};

function loadScript(src) {
  if (scripts[src]) return scripts[src];
  return (scripts[src] = new Promise((res, rej) => {
    const s = document.createElement("script");
    s.src = src; s.onload = res; s.onerror = () => rej(new Error("failed to load " + src));
    document.head.appendChild(s);
  }));
}

export async function loadThree() {
  if (!window.THREE) await loadScript(BASE + "three.min.js");
  return window.THREE;
}
async function loadAddons() {
  const THREE = await loadThree();
  if (!THREE.GLTFLoader) await loadScript(BASE + "three-addons/GLTFLoader.js");
  if (!THREE.SkeletonUtils && !window.THREE.SkeletonUtils) await loadScript(BASE + "three-addons/SkeletonUtils.js");
  return THREE;
}

const modelCache = new Map();
export async function loadModel(url) {
  const THREE = await loadAddons();
  if (!modelCache.has(url)) {
    modelCache.set(url, new Promise((res, rej) => {
      new THREE.GLTFLoader().load(url, (g) => {
        g.scene.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
        res({ scene: g.scene, animations: g.animations || [] });
      }, undefined, rej);
    }));
  }
  return modelCache.get(url);
}

/** Independent copy of a loaded model, with its own AnimationMixer. */
export function cloneModel(model) {
  const THREE = window.THREE;
  const root = THREE.SkeletonUtils.clone(model.scene);
  const mixer = new THREE.AnimationMixer(root);
  const actions = {};
  model.animations.forEach((c) => { actions[c.name.toLowerCase()] = mixer.clipAction(c); });
  let current = null;
  return {
    root, mixer, actions,
    names: Object.keys(actions),
    /** Cross-fade to a clip by (partial, case-insensitive) name: idle / walk / run / jump ... */
    play(name, { fade = 0.2, loop = true } = {}) {
      const key = Object.keys(actions).find((k) => k === name.toLowerCase()) || Object.keys(actions).find((k) => k.includes(name.toLowerCase()));
      const next = key && actions[key];
      if (!next || next === current) return !!next;
      next.reset().setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, Infinity);
      next.clampWhenFinished = !loop;
      if (current) next.crossFadeFrom(current, fade, false);
      next.play(); current = next; return true;
    },
    update(dtSec) { mixer.update(dtSec); },
  };
}

export async function modelCredits(url) {
  try {
    const r = await fetch(url.replace(/[^/]+$/, "credits.json"));
    return r.ok ? await r.json() : null;
  } catch { return null; }
}

/** Free every GPU resource under an object (call when a game ends). */
export function disposeTree(obj) {
  obj.traverse((o) => {
    if (o.geometry) o.geometry.dispose();
    const m = o.material; if (!m) return;
    (Array.isArray(m) ? m : [m]).forEach((mm) => { Object.values(mm).forEach((v) => v && v.isTexture && v.dispose()); mm.dispose(); });
  });
}
