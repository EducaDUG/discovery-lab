/* Discovery Lab game kit - physics.js
   Thin wrapper over vendored cannon-es (MIT). Real rigid-body physics: things fall, collide,
   stack and bounce for the right reasons. Fixed timestep so behaviour never depends on frame rate.
   Usage:
     const w = await createPhysics({ gravity: -9.81 });
     w.floor();                                  // static ground plane at y=0
     const b = w.box(mesh, { size:[1,1,1], mass:1 });   // dynamic body bound to a Three mesh
     per frame: w.step(dtSec);                   // copies body pose onto bound meshes
   Gravity is a parameter so a simulation can change it (e.g. Moon 1.62) as the lesson. */

export async function createPhysics({ gravity = -9.81 } = {}) {
  const CANNON = await import(new URL("../vendor/cannon/cannon-es.js", import.meta.url).href);
  const world = new CANNON.World({ gravity: new CANNON.Vec3(0, gravity, 0) });
  world.allowSleep = true;
  const pairs = [];
  const mat = new CANNON.Material("default");
  world.addContactMaterial(new CANNON.ContactMaterial(mat, mat, { friction: 0.4, restitution: 0.25 }));

  const bind = (body, mesh) => { world.addBody(body); if (mesh) pairs.push([body, mesh]); return body; };
  const api = {
    CANNON, world,
    setGravity(g) { world.gravity.set(0, g, 0); },
    floor(y = 0) {
      const b = new CANNON.Body({ type: CANNON.Body.STATIC, shape: new CANNON.Plane(), material: mat });
      b.quaternion.setFromEuler(-Math.PI / 2, 0, 0); b.position.y = y; world.addBody(b); return b;
    },
    box(mesh, { size = [1, 1, 1], mass = 1, position } = {}) {
      const b = new CANNON.Body({ mass, material: mat, shape: new CANNON.Box(new CANNON.Vec3(size[0] / 2, size[1] / 2, size[2] / 2)) });
      const p = position || mesh.position; b.position.set(p.x, p.y, p.z);
      return bind(b, mesh);
    },
    sphere(mesh, { radius = 0.5, mass = 1, position } = {}) {
      const b = new CANNON.Body({ mass, material: mat, shape: new CANNON.Sphere(radius) });
      const p = position || mesh.position; b.position.set(p.x, p.y, p.z);
      return bind(b, mesh);
    },
    remove(body) {
      world.removeBody(body);
      const i = pairs.findIndex((p) => p[0] === body); if (i >= 0) pairs.splice(i, 1);
    },
    step(dtSec) {
      world.step(1 / 60, Math.min(dtSec, 0.1), 3);
      for (const [b, m] of pairs) { m.position.copy(b.position); m.quaternion.copy(b.quaternion); }
    },
    onCollide(body, fn) { body.addEventListener("collide", (e) => fn(e.contact.getImpactVelocityAlongNormal(), e)); },
  };
  return api;
}
export default createPhysics;
