/* Exam 1 bonus: a 3D lab bench above the sorter's bins, one station of REAL CC0 lab-equipment
   models per separation method (Lab Assets by MilkAndBanana, engine/game/models/milkandbanana-lab).
   Purely a visual layer: the bins stay real <button>s. A right answer makes that station hop and
   glow; a wrong one wobbles the chosen station and lights the right one. Any failure (no WebGL,
   model load error) just removes the bench, so the game still works without it. */
import { loadThree, loadModel, cloneModel } from "../../../../../../engine/game/assets.js?v=25";

const LAB = new URL("../../../../../../engine/game/models/milkandbanana-lab/", import.meta.url).href;
const STATIONS = { // bin id -> [model file, x offset, y, z, scale, rotY]
  filt: [["heating_equipment_ring_stand", 0, 0, -0.1, 1], ["funnel_thistle_funnel", 0, 0.42, 0, 1], ["bottle_glassware_beaker_small", 0, 0, 0.08, 1]],
  evap: [["heating_equipment_bunsen_burner", 0, 0, 0, 1], ["dish_evaporating_dish", 0, 0.34, 0, 1.3]],
  dist: [["bottle_glassware_round_bottom_flask_medium", -0.12, 0, 0, 1], ["bottle_glassware_retort_flask_medium", 0.14, 0, 0, 1, -0.6]],
  sieve: [["bottle_glassware_beaker_large", 0, 0, 0, 1]],
  mag: [["misc_magnet", 0, 0.05, 0, 0.9, 0.4]],
  chrom: [["bottle_glassware_beaker_small", 0, 0, 0, 1.2]],
};

export async function mountBench(parent, bins, opts = {}) {
  const wrap = document.createElement("div");
  wrap.className = "bz__bench"; wrap.setAttribute("aria-hidden", "true");
  wrap.style.cssText = "position:relative;height:170px;margin-top:.6rem;border-radius:12px;overflow:hidden;background:linear-gradient(#0f2a22,#08170f);";
  parent.before ? parent.before(wrap) : null;
  try {
    const THREE = await loadThree();
    const c = document.createElement("canvas"); c.style.cssText = "width:100%;height:100%;display:block";
    const gl = c.getContext("webgl2") || c.getContext("webgl"); if (!gl) throw new Error("no webgl");
    wrap.append(c);
    const renderer = new THREE.WebGLRenderer({ canvas: c, context: gl, antialias: true, alpha: true });
    renderer.outputEncoding = THREE.sRGBEncoding; renderer.shadowMap.enabled = true;
    renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1;
    const scene = new THREE.Scene();
    const cam = new THREE.PerspectiveCamera(30, 4, 0.1, 50);
    scene.add(new THREE.HemisphereLight(0xdff3ff, 0x1a2a22, 0.7));
    const sun = new THREE.DirectionalLight(0xffffff, 1.1); sun.position.set(2, 5, 4); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
    Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 3, bottom: -2 }); scene.add(sun);
    const W = bins.length * 1.1;
    const top = new THREE.Mesh(new THREE.BoxGeometry(W + 0.6, 0.12, 1.2), new THREE.MeshStandardMaterial({ color: new THREE.Color(0x3b2a1a).convertSRGBToLinear(), roughness: 0.7 }));
    top.position.y = -0.06; top.receiveShadow = true; scene.add(top);
    const stations = {};
    await Promise.all(bins.map(async (b, i) => {
      const g = new THREE.Group(); g.position.x = (i - (bins.length - 1) / 2) * 1.1; scene.add(g);
      const glowMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(b.color), transparent: true, opacity: 0.25 });
      const pad = new THREE.Mesh(new THREE.CircleGeometry(0.42, 32), glowMat); pad.rotation.x = -Math.PI / 2; pad.position.y = 0.005; g.add(pad);
      const parts = STATIONS[b.id] || [];
      for (const [file, x, y, z, s, ry = 0] of parts) {
        const m = cloneModel(await loadModel(LAB + file + ".glb")).root;
        const box = new THREE.Box3().setFromObject(m), size = box.getSize(new THREE.Vector3());
        const k = (0.85 / Math.max(size.x, size.y, size.z)) * s;
        m.scale.setScalar(k); m.position.set(x, y - box.min.y * k, z); m.rotation.y = ry; g.add(m);
      }
      if (b.id === "sieve") { // no sieve in the pack: a drawn mesh disc resting on the beaker
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.025, 8, 32), new THREE.MeshStandardMaterial({ color: 0xb8bcc2, metalness: 0.8, roughness: 0.3 }));
        ring.rotation.x = Math.PI / 2; ring.position.y = 0.66; g.add(ring);
        const mesh = new THREE.Mesh(new THREE.CircleGeometry(0.26, 24), new THREE.MeshStandardMaterial({ color: 0x9aa0a6, wireframe: true })); mesh.rotation.x = -Math.PI / 2; mesh.position.y = 0.655; g.add(mesh);
      }
      if (b.id === "chrom") { // a paper strip with coloured spots in the beaker
        const paper = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.75), new THREE.MeshStandardMaterial({ color: 0xf6f3ea, side: THREE.DoubleSide })); paper.position.set(0, 0.5, 0); g.add(paper);
        [0xd6477f, 0x2f7dd1, 0xe0b11c].forEach((col, k) => { const d = new THREE.Mesh(new THREE.CircleGeometry(0.03, 12), new THREE.MeshBasicMaterial({ color: col })); d.position.set(0, 0.35 + k * 0.17, 0.002); g.add(d); });
      }
      g.traverse(o => { if (o.isMesh) o.castShadow = true; });
      stations[b.id] = { g, pad, hop: 0, wob: 0 };
    }));
    const size = () => { const w = wrap.clientWidth, h = wrap.clientHeight; renderer.setSize(w, h, false); cam.aspect = w / h;
      const half = Math.atan(Math.tan(15 * Math.PI / 180) * cam.aspect), d = 1.45 * (W / 2 + 0.3) / Math.tan(half);
      cam.position.set(0, 0.4 + d * 0.3, d); cam.lookAt(0, 0.4, 0); cam.updateProjectionMatrix(); };
    size(); addEventListener("resize", size);
    const red = () => document.documentElement.dataset.reducedMotion === "on";
    let raf = 0, dead = false;
    const loop = () => { if (dead) return; raf = requestAnimationFrame(loop); const t = performance.now() / 1000;
      for (const s of Object.values(stations)) {
        s.hop = Math.max(0, s.hop - 0.03); s.wob = Math.max(0, s.wob - 0.03);
        s.g.position.y = red() ? 0 : Math.sin(s.hop * Math.PI) * 0.35;
        s.g.rotation.z = red() ? 0 : Math.sin(s.wob * 30) * 0.12 * s.wob;
        if (!red()) s.g.rotation.y = Math.sin(t * 0.6 + s.g.position.x) * 0.25;
        s.pad.material.opacity = 0.25 + Math.max(s.hop, s.glowT || 0) * 0.6; s.glowT = Math.max(0, (s.glowT || 0) - 0.015);
      }
      renderer.render(scene, cam); };
    loop();
    return {
      right(id) { const s = stations[id]; if (s) { s.hop = 1; s.glowT = 1; } },
      wrong(id, correctId) { const s = stations[id]; if (s) s.wob = 1; const r = stations[correctId]; if (r) r.glowT = 1; },
      destroy() { dead = true; cancelAnimationFrame(raf); removeEventListener("resize", size); renderer.dispose(); wrap.remove(); },
    };
  } catch (e) { wrap.remove(); return null; }
}
