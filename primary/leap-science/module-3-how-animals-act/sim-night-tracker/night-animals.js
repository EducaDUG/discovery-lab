/* Cute, round, big-eyed 3D animals built from primitives (original designs, no assets).
   Each faces +Z, stands on y=0 and has userData.tick(t) for idle motion. */
export function makeAnimal(THREE, kind) {
  const C = h => new THREE.Color(h).convertSRGBToLinear();
  const mats = {}; const M = h => mats[h] || (mats[h] = new THREE.MeshStandardMaterial({ color: C(h), roughness: .75, emissive: C(h).multiplyScalar(.16) }));
  const SG = new THREE.SphereGeometry(1, 24, 18);
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const ball = (h, x, y, z, sx, sy = sx, sz = sx, p = body) => { const m = new THREE.Mesh(SG, M(h)); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.castShadow = true; p.add(m); return m; };
  const cone = (h, x, y, z, r, len, rx = 0, rz = 0, p = body) => { const m = new THREE.Mesh(new THREE.ConeGeometry(r, len, 18), M(h)); m.position.set(x, y, z); m.rotation.set(rx, 0, rz); m.castShadow = true; p.add(m); return m; };
  const rod = (h, x, y, z, r, len, rx = 0, rz = 0, p = body) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 10), M(h)); m.position.set(x, y, z); m.rotation.set(rx, 0, rz); p.add(m); return m; };
  const eyes = [];
  /* big glossy eyes with a sparkle, plus blush cheeks */
  const face = (y, z, gap, r, p = body, blush = true) => [-1, 1].forEach(s => { const e = new THREE.Group(); e.position.set(s * gap, y, z); p.add(e); ball(0x1b1b2e, 0, 0, 0, r, r * 1.15, r * .7, e); const w = new THREE.Mesh(SG, new THREE.MeshBasicMaterial({ color: 0xffffff })); w.position.set(r * .3, r * .4, r * .62); w.scale.setScalar(r * .32); e.add(w); eyes.push(e);
    if (blush) ball(0xff8fa8, s * (gap + r * 1.1), y - r * 1.5, z - r * .45, r * .75, r * .45, r * .3, p); });
  const head = new THREE.Group(); body.add(head);
  const legs = (h, x, z, r, len) => [[-x, z], [x, z], [-x, -z], [x, -z]].forEach(([a, b]) => { rod(h, a, len / 2, b, r, len); ball(h, a, r * .7, b + r * .4, r * 1.25, r * .8, r * 1.4); });
  const quad = (main, belly, { size = .55, leg = .45, ly = 0 } = {}) => { legs(main, size * .55, size * .5, .13, leg); ball(main, 0, leg + size * .55, -.1, size, size * .85, size * 1.1); ball(belly, 0, leg + size * .42, .2, size * .7, size * .62, size * .8); head.position.set(0, leg + size * 1.45 + ly, .4); ball(main, 0, 0, 0, .55, .5, .5, head); };
  let extra = null;
  if (kind === "rabbit") {
    ball(0xd9b48f, 0, .55, -.1, .55, .55, .65); ball(0xfff3e2, 0, .45, .28, .36, .4, .28); [-1, 1].forEach(s => { ball(0xd9b48f, s * .36, .14, .28, .18, .13, .34); ball(0xfff3e2, s * .18, .42, .46, .11); });
    ball(0xffffff, 0, .55, -.75, .22); head.position.set(0, 1.25, .22); ball(0xd9b48f, 0, 0, 0, .5, .45, .45, head);
    const ears = [-1, 1].map(s => { const e = new THREE.Group(); e.position.set(s * .2, .35, -.05); head.add(e); ball(0xd9b48f, 0, .36, 0, .14, .46, .09, e); ball(0xffa9bd, 0, .36, .07, .07, .34, .04, e); e.rotation.z = -s * .18; return e; });
    face(.06, .42, .19, .1, head); ball(0xfff3e2, 0, -.15, .41, .2, .14, .12, head); ball(0xff7f9c, 0, -.08, .53, .06, .045, .04, head);
    extra = t => { ears[1].rotation.z = -.18 - Math.max(0, Math.sin(t * 1.7)) * .25; };
  } else if (kind === "deer") {
    quad(0xc88450, 0xf6dcb8, { leg: .75 }); rod(0xc88450, 0, 1.55, .3, .17, .45, .35);
    head.position.y = 2.15; [-1, 1].forEach(s => { ball(0xc88450, s * .55, .25, -.05, .27, .13, .08, head).rotation.z = s * .5; rod(0x8a5a34, s * .2, .6, 0, .045, .5, 0, -s * .3, head); rod(0x8a5a34, s * .36, .72, 0, .035, .26, 0, -s * 1.1, head); });
    face(.05, .46, .22, .1, head); ball(0xf6dcb8, 0, -.18, .4, .26, .2, .22, head); ball(0x3a2418, 0, -.11, .62, .09, .065, .05, head);
    [[-.3, 1.55, -.35], [.34, 1.5, -.15], [.1, 1.7, -.5]].forEach(([x, y, z]) => ball(0xfff3e2, x, y - .06, z, .08));
  } else if (kind === "fox" || kind === "wolf") {
    const m = kind === "fox" ? 0xf2782d : 0x8d97ad, w = 0xfff6ea;
    quad(m, w, { leg: .4 }); [-1, 1].forEach(s => { cone(m, s * .33, .5, -.05, .2, .42, 0, -s * .3, head); cone(kind === "fox" ? 0x3a2418 : 0xffb3c0, s * .32, .5, .03, .1, .24, 0, -s * .3, head); ball(w, s * .3, -.14, .24, .26, .2, .22, head); });
    face(.08, .45, .21, .095, head); cone(w, 0, -.13, .52, .2, .34, Math.PI / 2, 0, head); ball(0x221418, 0, -.11, .7, .075, .065, .06, head);
    const tail = new THREE.Group(); tail.position.set(0, .8, -.65); body.add(tail); ball(m, 0, .15, -.35, .27, .27, .52, tail); ball(w, 0, .28, -.76, .17, .17, .24, tail);
    extra = t => { tail.rotation.y = Math.sin(t * 3) * .4; if (kind === "wolf") head.rotation.x = -Math.max(0, Math.sin(t * .9)) * .75; };
  } else if (kind === "duck") {
    ball(0xffdc4a, 0, .55, -.1, .55, .48, .65); cone(0xffdc4a, 0, .72, -.75, .2, .4, -1.1); [-1, 1].forEach(s => { ball(0xf7c62c, s * .52, .6, -.12, .13, .27, .38); ball(0xff9326, s * .22, .06, .15, .17, .06, .25); });
    head.position.set(0, 1.25, .25); ball(0xffdc4a, 0, 0, 0, .44, .42, .42, head); face(.08, .37, .17, .09, head); ball(0xff9326, 0, -.11, .48, .22, .08, .2, head); ball(0xffdc4a, 0, .45, 0, .08, .16, .08, head);
    extra = t => { body.rotation.z = Math.sin(t * 3) * .07; };
  } else if (kind === "bear") {
    ball(0x9a6236, 0, .8, -.05, .75, .8, .65); ball(0xdfb586, 0, .72, .38, .46, .52, .32); [-1, 1].forEach(s => { ball(0x9a6236, s * .46, .22, .28, .28, .22, .42); ball(0xdfb586, s * .46, .22, .68, .14, .12, .04); ball(0x9a6236, s * .72, .9, .15, .2, .38, .2).rotation.z = s * .55; });
    head.position.set(0, 1.85, .1); ball(0x9a6236, 0, 0, 0, .62, .54, .52, head); [-1, 1].forEach(s => { ball(0x9a6236, s * .46, .44, 0, .2, .2, .12, head); ball(0xdfb586, s * .46, .44, .09, .1, .1, .05, head); });
    face(.08, .48, .23, .095, head); ball(0xdfb586, 0, -.17, .46, .27, .2, .18, head); ball(0x2a1810, 0, -.09, .63, .1, .07, .06, head);
    const paw = body.children[body.children.length - 2]; extra = t => { paw.rotation.x = Math.sin(t * 2) * .12; };
  } else if (kind === "owl") {
    ball(0x9a7a5c, 0, .75, 0, .6, .75, .5); ball(0xf4e3c4, 0, .62, .28, .42, .5, .28); const wings = [-1, 1].map(s => { const w = new THREE.Group(); w.position.set(s * .55, 1, 0); body.add(w); ball(0x7d5f45, s * .08, -.28, 0, .15, .46, .3, w); ball(0xf0a233, s * .25, .06, .3, .15, .08, .22); return w; });
    [-1, 1].forEach(s => { cone(0x9a7a5c, s * .34, 1.52, 0, .16, .36, 0, -s * .5); ball(0xfff6e6, s * .24, 1.02, .38, .27, .27, .14); }); face(1.02, .52, .24, .14, body, false); cone(0xf0a233, 0, .84, .55, .09, .22, Math.PI * .8);
    extra = t => { wings.forEach((w, i) => w.rotation.z = (i ? 1 : -1) * Math.max(0, Math.sin(t * 2.4)) * .35); body.rotation.y = Math.sin(t * .7) * .3; };
  } else if (kind === "dog") {
    quad(0xe0a05a, 0xfff6ea, { leg: .38 }); [-1, 1].forEach(s => ball(0x8a4f2a, s * .53, -.05, -.02, .15, .38, .2, head).rotation.z = s * .25);
    face(.09, .45, .2, .095, head); ball(0xfff6ea, 0, -.16, .4, .28, .21, .23, head); ball(0x221418, 0, -.08, .63, .095, .07, .06, head); ball(0xff7b8e, .04, -.34, .5, .09, .13, .04, head);
    const tail = new THREE.Group(); tail.position.set(0, .95, -.65); body.add(tail); ball(0xe0a05a, 0, .22, -.12, .1, .3, .1, tail).rotation.x = -.5;
    extra = t => { tail.rotation.z = Math.sin(t * 9) * .55; head.rotation.z = Math.sin(t * 1.3) * .14; };
  } else if (kind === "bat" || kind === "bee" || kind === "moth" || kind === "firefly") {
    const col = { bat: 0x7b5ea8, bee: 0xffd23f, moth: 0xf1d9a6, firefly: 0x5a4a78 }[kind];
    ball(col, 0, 1.3, 0, .48, .46, .45); face(1.38, .4, .18, .1);
    if (kind === "bee") { [-.12, -.34].forEach(z => { const r = new THREE.Mesh(new THREE.TorusGeometry(z < -.2 ? .405 : .485, .07, 8, 28), M(0x2b2233)); r.position.set(0, 1.3, z); body.add(r); }); cone(0x2b2233, 0, 1.3, -.55, .08, .22, -Math.PI / 2); }
    if (kind === "firefly") { const l = new THREE.Mesh(SG, new THREE.MeshBasicMaterial({ color: C(0xeaff6a) })); l.position.set(0, 1.12, -.45); l.scale.setScalar(.3); body.add(l); }
    if (kind === "bat") [-1, 1].forEach(s => { cone(col, s * .28, 1.82, 0, .15, .38, 0, -s * .3); cone(0xffffff, s * .08, 1.1, .42, .03, .1, Math.PI); });
    else [-1, 1].forEach(s => { rod(0x2b2233, s * .14, 1.9, .1, .022, .35, 0, -s * .35); ball(0x2b2233, s * .21, 2.08, .1, .06); });
    const wc = kind === "bat" ? 0x6a4d96 : kind === "moth" ? 0xfff0c9 : 0xd6f2ff;
    const wings = [-1, 1].map(s => { const w = new THREE.Group(); w.position.set(s * .38, 1.42, -.15); body.add(w); ball(wc, s * .42, .12, 0, .46, .27, .04, w); ball(wc, s * .32, -.17, 0, .3, .2, .035, w); return w; });
    extra = t => { wings.forEach((w, i) => w.rotation.y = (i ? 1 : -1) * Math.sin(t * (kind === "bat" ? 7 : 14)) * .6); body.position.y = Math.sin(t * 2.2) * .16; };
  } else if (kind === "mouse") {
    ball(0xb9b4c6, 0, .38, -.1, .38, .38, .48); head.position.set(0, .72, .25); ball(0xb9b4c6, 0, 0, 0, .34, .3, .32, head); [-1, 1].forEach(s => { ball(0xb9b4c6, s * .3, .3, -.02, .22, .22, .06, head); ball(0xffa9bd, s * .3, .3, .03, .14, .14, .04, head); });
    face(.04, .29, .13, .07, head); ball(0xff7f9c, 0, -.08, .34, .055, .05, .05, head); const tail = rod(0xffa9bd, .15, .2, -.72, .035, .6, 1.3, .4); extra = t => { tail.rotation.z = .4 + Math.sin(t * 4) * .3; };
  } else if (kind === "bone") {
    rod(0xfff6e2, 0, .25, 0, .14, .9, 0, Math.PI / 2); [-1, 1].forEach(s => [-.14, .14].forEach(z => ball(0xfff6e2, s * .5, .25, z, .19)));
  }
  const phase = Math.random() * 9;
  g.userData.tick = t => { const u = t + phase; if (kind !== "bone" && !["bat", "bee", "moth", "firefly"].includes(kind)) { body.scale.y = 1 + Math.sin(u * 2.6) * .022; body.position.y = Math.max(0, Math.sin(u * 1.4) - .85) * 1.6; }
    const blink = (u % 3.6) < .13 ? .12 : 1; eyes.forEach(e => e.scale.y = blink); extra && extra(u); };
  return g;
}
