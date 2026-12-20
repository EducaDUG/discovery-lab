/* Cute big-eyed beaver, hedgehog and squirrel built from primitives (original designs). Face +Z, stand on y=0. */
export function makeCritter(THREE, kind) {
  const C = h => new THREE.Color(h).convertSRGBToLinear(), mats = {};
  const M = h => mats[h] || (mats[h] = new THREE.MeshStandardMaterial({ color: C(h), roughness: .75, emissive: C(h).multiplyScalar(.12) }));
  const SG = new THREE.SphereGeometry(1, 22, 16), g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const ball = (h, x, y, z, sx, sy = sx, sz = sx, p = body) => { const m = new THREE.Mesh(SG, M(h)); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.castShadow = true; p.add(m); return m; };
  const eyes = [], head = new THREE.Group(); body.add(head);
  const face = (y, z, gap, r) => [-1, 1].forEach(s => { const e = new THREE.Group(); e.position.set(s * gap, y, z); head.add(e); ball(0x1b1b2e, 0, 0, 0, r, r * 1.15, r * .7, e); ball(0xffffff, r * .3, r * .4, r * .6, r * .32, r * .32, r * .2, e); eyes.push(e); ball(0xff8fa8, s * (gap + r), y - r * 1.6, z - r * .5, r * .75, r * .45, r * .3, head); });
  const main = { beaver: 0x8a5a34, hedgehog: 0xe8c9a0, squirrel: 0xd2691e }[kind], belly = 0xffe9c9;
  ball(main, 0, .62, -.05, .55, .62, .5); ball(belly, 0, .55, .25, .36, .42, .3);
  [-1, 1].forEach(s => { ball(main, s * .28, .12, .25, .18, .12, .28); ball(main, s * .5, .65, .18, .13, .27, .13).rotation.z = s * .5; });
  head.position.set(0, 1.45, .08); ball(main, 0, 0, 0, .5, .46, .45, head); face(.07, .39, .18, .095);
  ball(belly, 0, -.14, .4, .24, .17, .16, head); ball(0x3a2418, 0, -.08, .55, .075, .055, .05, head);
  [-1, 1].forEach(s => ball(main, s * .34, .4, -.02, .14, kind === "squirrel" ? .24 : .14, .08, head));
  let tail = null;
  if (kind === "beaver") { [-.07, .07].forEach(x => ball(0xffffff, x, -.28, .48, .06, .09, .03, head)); tail = ball(0x4a3222, 0, .1, -.75, .34, .07, .55); ball(0xffc533, 0, .38, 0, .42, .2, .42, head); ball(0xffc533, 0, .3, .1, .52, .04, .52, head); }
  if (kind === "hedgehog") for (let i = 0; i < 90; i++) { const u = Math.random() * Math.PI * 2, v = Math.random() * 1.5, n = new THREE.Vector3(Math.sin(v) * Math.cos(u), Math.cos(v), -Math.abs(Math.sin(v) * Math.sin(u)) - .15).normalize();
    const c = new THREE.Mesh(new THREE.ConeGeometry(.07, .34, 6), M(i % 3 ? 0x6b4a2e : 0x9a7a5c)); c.position.set(n.x * .6, .8 + n.y * .7, n.z * .55 - .08); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), n); c.castShadow = true; body.add(c); }
  if (kind === "squirrel") { tail = new THREE.Group(); tail.position.set(0, .3, -.45); body.add(tail); [[0, .1, -.15, .24], [0, .5, -.35, .33], [0, 1, -.36, .36], [0, 1.42, -.14, .25]].forEach(([x, y, z, r]) => ball(0xe8842f, x, y, z, r, r * 1.1, r, tail)); }
  g.userData.tick = t => { body.scale.y = 1 + Math.sin(t * 2.6) * .022; const b = (t % 3.4) < .13 ? .12 : 1; eyes.forEach(e => e.scale.y = b); if (tail) tail.rotation.z = Math.sin(t * 3) * .18; head.rotation.z = Math.sin(t * 1.1) * .07; };
  return g;
}
