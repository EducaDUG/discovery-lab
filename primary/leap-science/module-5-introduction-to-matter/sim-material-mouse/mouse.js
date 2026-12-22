/* Cute big-eyed mouse built from primitives (original design). Faces +Z, stands on y=0. userData: tick(t), wet(k 0..1), cheer(). */
export function makeMouse(THREE) {
  const C = h => new THREE.Color(h).convertSRGBToLinear(), SG = new THREE.SphereGeometry(1, 22, 16), g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const own = [], M = h => { const m = new THREE.MeshStandardMaterial({ color: C(h), roughness: .7, emissive: C(h).multiplyScalar(.1) }); m.userData.base = C(h); own.push(m); return m; };
  const ball = (h, x, y, z, sx, sy = sx, sz = sx, p = body) => { const m = new THREE.Mesh(SG, M(h)); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.castShadow = true; p.add(m); return m; };
  const head = new THREE.Group(); head.position.set(0, 1.05, .1); body.add(head);
  ball(0xb4bacb, 0, .42, -.02, .46, .5, .4); ball(0xf6f2f0, 0, .36, .22, .3, .34, .24);
  [-1, 1].forEach(s => { ball(0xb4bacb, s * .3, .08, .12, .15, .1, .24); ball(0xb4bacb, s * .46, .5, .12, .1, .24, .1).rotation.z = s * .55; });
  ball(0xb4bacb, 0, 0, 0, .4, .38, .42, head); const eyes = [];
  [-1, 1].forEach(s => { const e = new THREE.Group(); e.position.set(s * .17, .06, .33); head.add(e); ball(0x1b1b2e, 0, 0, 0, .1, .12, .07, e); ball(0xffffff, .03, .05, .05, .035, .035, .02, e); eyes.push(e);
    ball(0xb4bacb, s * .36, .5, -.02, .27, .3, .07, head); ball(0xff9db8, s * .36, .5, .04, .19, .22, .04, head); ball(0xffb6c9, s * .24, -.08, .3, .07, .04, .03, head); });
  ball(0xf6f2f0, 0, -.07, .42, .17, .14, .27, head); ball(0xff7fa2, 0, -.04, .68, .06, .05, .05, head);
  [-1, 1].forEach(s => [.04, -.03].forEach(y => { const w = new THREE.Mesh(new THREE.CylinderGeometry(.006, .006, .5, 4), M(0xffffff)); w.position.set(s * .3, -.1 + y, .5); w.rotation.z = Math.PI / 2 + s * (y > 0 ? .14 : -.1); head.add(w); }));
  const tail = new THREE.Group(); tail.position.set(0, .25, -.38); body.add(tail); const segs = [];
  for (let i = 0; i < 14; i++) { const s = ball(0xffa9bf, 0, 0, -i * .12, .05 - i * .0022, .05 - i * .0022, .14, tail); segs.push(s); }
  g.userData.tick = t => { body.position.y = Math.abs(Math.sin(t * 6)) * .05 * (g.userData.moving || 0); const b = (t % 3.2) < .12 ? .1 : 1; eyes.forEach(e => e.scale.y = b);
    segs.forEach((s, i) => { s.position.x = Math.sin(t * 3 + i * .6) * .018 * i; s.position.y = Math.sin(t * 2.4 + i * .5) * .01 * i; }); head.rotation.z = Math.sin(t * 1.3) * .06; };
  g.userData.wet = k => own.forEach(m => { m.color.copy(m.userData.base).lerp(C(0x4b6fa8), k * .6); m.emissive.copy(m.userData.base).multiplyScalar(.1 * (1 - k)); });
  g.userData.cheer = t => { body.position.y = Math.abs(Math.sin(t * 9)) * .25; };
  return g;
}
