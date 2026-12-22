/* Cute big-eyed mouse built from primitives (original design). Faces +Z, stands on y=0. userData: tick(t), wet(k 0..1), cheer(). */
export function makeMouse(THREE) {
  const C = h => new THREE.Color(h).convertSRGBToLinear(), SG = new THREE.SphereGeometry(1, 22, 16), g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const own = [], M = h => { const m = new THREE.MeshStandardMaterial({ color: C(h), roughness: .7, emissive: C(h).multiplyScalar(.1) }); m.userData.base = C(h); own.push(m); return m; };
  const ball = (h, x, y, z, sx, sy = sx, sz = sx, p = body) => { const m = new THREE.Mesh(SG, M(h)); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.castShadow = true; p.add(m); return m; };
  const head = new THREE.Group(); head.position.set(0, 1.05, .1); body.add(head);
  ball(0xc9a27e, 0, .42, -.02, .46, .5, .4); ball(0xffe9d2, 0, .36, .22, .3, .34, .24);
  [-1, 1].forEach(s => { ball(0xc9a27e, s * .3, .08, .12, .15, .1, .24); ball(0xc9a27e, s * .46, .5, .12, .1, .24, .1).rotation.z = s * .55; });
  ball(0xc9a27e, 0, 0, 0, .46, .42, .4, head); const eyes = [];
  [-1, 1].forEach(s => { const e = new THREE.Group(); e.position.set(s * .17, .06, .33); head.add(e); ball(0x1b1b2e, 0, 0, 0, .1, .12, .07, e); ball(0xffffff, .03, .05, .05, .035, .035, .02, e); eyes.push(e);
    ball(0xc9a27e, s * .3, .38, -.02, .2, .22, .06, head); ball(0xff9db8, s * .3, .38, .03, .13, .15, .03, head); ball(0xff9db8, s * .27, -.08, .3, .07, .04, .03, head); });
  ball(0xffe9d2, 0, -.1, .34, .2, .15, .14, head); ball(0xff7fa2, 0, -.04, .47, .05, .04, .04, head);
  [-1, 1].forEach(s => [.04, -.03].forEach(y => { const w = new THREE.Mesh(new THREE.CylinderGeometry(.006, .006, .36, 4), M(0xffffff)); w.position.set(s * .27, -.1 + y, .38); w.rotation.z = Math.PI / 2 + s * (y > 0 ? .14 : -.1); head.add(w); }));
  const tail = new THREE.Group(); tail.position.set(0, .25, -.38); body.add(tail); const segs = [];
  for (let i = 0; i < 9; i++) { const s = ball(0xff9db8, 0, 0, -i * .13, .045 - i * .003, .045 - i * .003, .1, tail); segs.push(s); }
  g.userData.tick = t => { body.position.y = Math.abs(Math.sin(t * 6)) * .05 * (g.userData.moving || 0); const b = (t % 3.2) < .12 ? .1 : 1; eyes.forEach(e => e.scale.y = b);
    segs.forEach((s, i) => { s.position.x = Math.sin(t * 3 + i * .6) * .04 * i; s.position.y = Math.sin(t * 2.4 + i * .5) * .03 * i; }); head.rotation.z = Math.sin(t * 1.3) * .06; };
  g.userData.wet = k => own.forEach(m => { m.color.copy(m.userData.base).lerp(C(0x4b6fa8), k * .6); m.emissive.copy(m.userData.base).multiplyScalar(.1 * (1 - k)); });
  g.userData.cheer = t => { body.position.y = Math.abs(Math.sin(t * 9)) * .25; };
  return g;
}
