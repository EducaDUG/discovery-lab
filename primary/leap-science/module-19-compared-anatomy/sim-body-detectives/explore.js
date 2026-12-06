/* Body Detectives - "Feature Run": the Compare mission as a third-person game.
   The student walks a 3D explorer (kit controller, Kenney character, CC0) around the trio plaza,
   runs into a glowing body-feature orb to pick it up, then carries it onto the right gate:
   ANIMALS ONLY (human + cow), PLANT ONLY (daisy) or ALL THREE. No clicking needed.
   The UI decides right/wrong (onDrop); this file only moves things and shows reactions. */
import { loadModel, cloneModel } from "../../../../engine/game/assets.js?v=22";
import { createController } from "../../../../engine/game/controller.js?v=22";

const CHAR = new URL("../../../../engine/game/models/kenney-platformer/character.glb", import.meta.url).href;

export function makeExplorer(k) {
  const { THREE, scene, camera, el, view, sprite, emojiTex, glowTex, reduced, punch } = k;
  const g = new THREE.Group(); g.visible = false; scene.add(g);
  const labelTex = (txt, col) => { const c = document.createElement("canvas"); c.width = 512; c.height = 128; const x = c.getContext("2d");
    x.fillStyle = col; x.beginPath(); x.roundRect ? x.roundRect(8, 14, 496, 100, 50) : x.rect(8, 14, 496, 100); x.fill(); x.lineWidth = 8; x.strokeStyle = "#fff"; x.stroke();
    x.fillStyle = "#fff"; x.font = "800 50px 'Segoe UI Emoji','Segoe UI',system-ui,sans-serif"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(txt, 256, 66);
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t; };
  let pads = [], orbs = [], ctl = null, hero = null, carry = null, cfg = null, active = false, tm = 0, cool = 0;
  const fx = [];

  function makePad(p) {
    const pg = new THREE.Group(); pg.position.set(p.x, 0, p.z); g.add(pg);
    const col = new THREE.Color(p.col);
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.6, .25, 40), new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: .35, roughness: .4 }));
    disc.position.y = .12; disc.receiveShadow = true; pg.add(disc);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(2.5, .09, 8, 48), new THREE.MeshBasicMaterial({ color: 0xffffff })); ring.rotation.x = Math.PI / 2; ring.position.y = .3; pg.add(ring);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.3, 7, 32, 1, true), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: .12, side: THREE.DoubleSide, depthWrite: false }));
    beam.position.y = 3.6; pg.add(beam);
    const lab = sprite(labelTex(p.label, p.col), 1); lab.scale.set(5.2, 1.3, 1); lab.position.y = 4.4; pg.add(lab);
    return { ...p, pg, disc, ring, beam, flash: 0, shake: 0 };
  }
  function makeOrb(item, x, z) {
    const og = new THREE.Group(); og.position.set(x, 1.4, z); g.add(og);
    const glass = new THREE.Mesh(new THREE.SphereGeometry(.85, 24, 16), new THREE.MeshStandardMaterial({ color: 0x9fdcff, emissive: 0x3a9ad6, emissiveIntensity: .5, roughness: .1, metalness: .1, transparent: true, opacity: .4, depthWrite: false }));
    og.add(glass);
    const halo = sprite(glowTex, 3.2); halo.material.color = new THREE.Color(0xfff3a0); og.add(halo);
    const ic = sprite(emojiTex(item.i, "#ffffff"), 1.3); ic.renderOrder = 5; og.add(ic); og.scale.setScalar(1.25);
    return { item, og, home: new THREE.Vector3(x, 1.4, z), back: 0 };
  }
  function layout() {
    orbs.forEach(o => g.remove(o.og)); orbs = [];
    const left = cfg.items.filter(it => !it.done);
    const spots = [[-11, 9], [11, 10], [-4, 15], [5, 15.5], [-13, 15], [13, 15.5], [0, 7.5]];
    left.slice(0, 4).forEach((it, i) => { const [x, z] = spots[i]; orbs.push(makeOrb(it, x, z)); });
  }
  async function start(c) {
    cfg = c; if (!pads.length) pads = c.pads.map(makePad);
    if (!hero) { try { hero = cloneModel(await loadModel(CHAR)); hero.root.scale.setScalar(1.25); g.add(hero.root); } catch (e) { return false; } }
    layout(); g.visible = true; active = true; carry = null;
    const ground = { cx: 0, cz: 6, hw: 60, hd: 60, top: 0 };
    ctl = createController({ THREE, camera, canvas: el, host: view, character: hero, colliders: [ground], opts: { killY: -20, camDist: 13, camHeight: 8.5, lookHeight: 3.2, speed: 7 } });
    ctl.respawn(0, 0, 21); ctl.yaw = 0; ctl.snapCamera();
    return true;
  }
  function stop() { active = false; g.visible = false; if (ctl) { ctl.dispose(); ctl = null; } }
  function refresh() { if (active) layout(); }
  /* keyboard/button route: drop the carried (or first) orb on a gate without walking */
  function dropOn(padId) { if (!carry && orbs.length) carry = orbs[0]; if (carry) deliver(pads.find(p => p.id === padId)); }

  function deliver(pad) {
    const o = carry; if (!o || !pad) return; cool = 1;
    const ok = cfg.onDrop(o.item, pad.id);
    if (ok) { pad.flash = 1; carry = null; g.remove(o.og); orbs.splice(orbs.indexOf(o), 1); punch();
      for (let i = 0; i < (reduced() ? 4 : 16); i++) { const s = sprite(emojiTex(o.item.i), .6); s.position.set(pad.x, 1, pad.z); g.add(s); fx.push({ s, v: new THREE.Vector3((Math.random() - .5) * 8, 6 + Math.random() * 5, (Math.random() - .5) * 8), t: 0 }); }
      if (!orbs.length) setTimeout(() => active && layout(), 900);
    } else { pad.shake = 1; carry = null; o.back = 1; }
  }

  function update(dt) {
    if (!active || !ctl) return false; tm += dt; cool -= dt;
    ctl.update(dt); const p = ctl.pos;
    if (p.y < -5) ctl.respawn(0, 0, 21);
    const rd = reduced();
    orbs.forEach((o, i) => {
      if (o === carry) { o.og.position.lerp(new THREE.Vector3(p.x, p.y + 3.4, p.z), Math.min(1, dt * 12)); return; }
      if (o.back > 0) { o.back -= dt; o.og.position.lerp(o.home, Math.min(1, dt * 4)); return; }
      o.og.position.y = o.home.y + (rd ? 0 : Math.sin(tm * 2 + i) * .3); o.og.rotation.y += dt;
      if (!carry && cool <= 0 && Math.hypot(p.x - o.og.position.x, p.z - o.og.position.z) < 1.6) { carry = o; cfg.onCarry && cfg.onCarry(o.item); }
    });
    pads.forEach(pd => {
      pd.ring.rotation.z += dt * 1.5; pd.beam.material.opacity = .1 + Math.sin(tm * 3) * .04 + pd.flash * .5;
      pd.flash = Math.max(0, pd.flash - dt * 1.5); pd.shake = Math.max(0, pd.shake - dt * 2.5);
      pd.pg.position.x = pd.x + Math.sin(tm * 60) * pd.shake * .25;
      pd.disc.material.color.set(pd.shake > 0 ? 0xff5a5a : pd.col);
      if (carry && cool <= 0 && Math.hypot(p.x - pd.x, p.z - pd.z) < 2.4) deliver(pd);
    });
    for (let i = fx.length - 1; i >= 0; i--) { const f = fx[i]; f.t += dt; f.v.y -= 14 * dt; f.s.position.addScaledVector(f.v, dt); if (f.t > 1.3) { g.remove(f.s); fx.splice(i, 1); } }
    return true;
  }
  return { start, stop, update, refresh, dropOn, get active() { return active; }, get carrying() { return carry && carry.item; }, get next() { return carry ? null : orbs[0] && orbs[0].item; }, recenter() { if (ctl) { ctl.respawn(0, 0, 21); ctl.yaw = 0; } } };
}
