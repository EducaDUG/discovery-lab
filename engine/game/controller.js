/* Discovery Lab game kit - controller.js
   Third-person character controller with a damped chase camera, double jump, coyote time,
   platform landing, touch joystick + jump button, keyboard (WASD/arrows, Space, Q/E or drag to
   turn the camera). Kinematic (no physics library needed): colliders are flat-topped boxes
   {cx, cz, hw, hd, top}; the character lands on a top when falling onto it.
   Camera maths (re-derived, see CLAUDE.md 4): camera sits BEHIND the character at
   pos + (sin yaw, h, cos yaw) * dist, so "forward" on screen = (-sin yaw, -cos yaw) and
   screen-right = (cos yaw, -sin yaw). The model's facing offset is a parameter (modelYaw).
   Usage: const c = createController({ THREE, camera, canvas, host, character, colliders });
          per frame: c.update(dtSec);  events: c.on.land = (collider) => ...; c.on.fall = () => ...
          c.respawn(x, y, z); c.setColliders(list); c.dispose() */

export function createTouchControls(host) {
  const st = { x: 0, y: 0, jump: false, active: false };
  if (!("ontouchstart" in window) && !matchMedia("(pointer:coarse)").matches) return { st, dispose() {} };
  const mk = (css) => { const d = document.createElement("div"); d.style.cssText = css; d.setAttribute("aria-hidden", "true"); host.appendChild(d); return d; };
  const base = mk("position:absolute;left:18px;bottom:18px;width:110px;height:110px;border-radius:50%;background:rgba(255,255,255,.18);border:2px solid rgba(255,255,255,.5);touch-action:none;z-index:25;");
  const knob = mk("position:absolute;left:50%;top:50%;width:46px;height:46px;margin:-23px 0 0 -23px;border-radius:50%;background:rgba(255,255,255,.7);pointer-events:none;");
  base.appendChild(knob);
  const jump = mk("position:absolute;right:22px;bottom:30px;width:84px;height:84px;border-radius:50%;background:rgba(255,210,74,.75);border:3px solid #fff;touch-action:none;z-index:25;font:800 15px system-ui;color:#3a2a00;display:flex;align-items:center;justify-content:center;");
  jump.textContent = document.documentElement.lang === "es" ? "SALTA" : "JUMP";
  let id = null;
  const move = (e) => {
    const r = base.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    let dx = (e.clientX - cx) / (r.width / 2), dy = (e.clientY - cy) / (r.height / 2);
    const m = Math.hypot(dx, dy); if (m > 1) { dx /= m; dy /= m; }
    st.x = dx; st.y = -dy; knob.style.transform = `translate(${dx * 32}px,${dy * 32}px)`;
  };
  base.addEventListener("pointerdown", (e) => { id = e.pointerId; base.setPointerCapture(id); st.active = true; move(e); });
  base.addEventListener("pointermove", (e) => { if (e.pointerId === id) move(e); });
  const end = (e) => { if (e.pointerId !== id) return; id = null; st.x = st.y = 0; st.active = false; knob.style.transform = ""; };
  base.addEventListener("pointerup", end); base.addEventListener("pointercancel", end);
  jump.addEventListener("pointerdown", (e) => { e.preventDefault(); st.jump = true; });
  return { st, dispose() { base.remove(); jump.remove(); } };
}

export function createController({ THREE, camera, canvas, host, character, colliders = [], opts = {} }) {
  const o = Object.assign({ speed: 6.5, accel: 40, gravity: 28, jumpV: 10, maxJumps: 2, radius: 0.35,
    camDist: 7.5, camHeight: 4.2, lookHeight: 1.2, modelYaw: 0, killY: -30, scale: 1 }, opts);
  const root = character.root;
  const pos = new THREE.Vector3(), vel = new THREE.Vector3();
  let yaw = 0, onGround = false, jumps = 0, coyote = 0, face = 0, spawn = new THREE.Vector3(), cols = colliders, last = null;
  const keys = {}, on = { land: null, fall: null, jump: null };
  const touch = createTouchControls(host);

  const kd = (e) => {
    if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
    keys[e.code] = true;
    if (e.code === "Space") { touch.st.jump = true; e.preventDefault(); }
    if (/^(Arrow|Space)/.test(e.code)) e.preventDefault();
  };
  const ku = (e) => { keys[e.code] = false; };
  addEventListener("keydown", kd); addEventListener("keyup", ku);
  let dragging = false, lx = 0;
  const pd = (e) => { dragging = true; lx = e.clientX; };
  const pm = (e) => { if (dragging && !touch.st.active) { yaw -= (e.clientX - lx) * 0.006; lx = e.clientX; } };
  const pu = () => { dragging = false; };
  canvas.style.touchAction = "none";
  canvas.addEventListener("pointerdown", pd); addEventListener("pointermove", pm); addEventListener("pointerup", pu);

  function respawn(x, y, z) {
    pos.set(x, y, z); vel.set(0, 0, 0); spawn.set(x, y, z); onGround = false; jumps = 0; last = null;
    root.position.copy(pos);
  }
  function update(dt) {
    dt = Math.min(dt, 0.05);
    if (keys.KeyQ) yaw += 1.8 * dt; if (keys.KeyE) yaw -= 1.8 * dt;
    let ix = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) + touch.st.x;
    let iy = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) + touch.st.y;
    const m = Math.hypot(ix, iy); if (m > 1) { ix /= m; iy /= m; }
    const s = Math.sin(yaw), c = Math.cos(yaw);
    const tx = (-s * iy + c * ix) * o.speed, tz = (-c * iy - s * ix) * o.speed;
    const a = o.accel * dt * (onGround ? 1 : 0.6);
    vel.x += Math.max(-a, Math.min(a, tx - vel.x)); vel.z += Math.max(-a, Math.min(a, tz - vel.z));

    coyote = onGround ? 0.12 : coyote - dt;
    if (touch.st.jump) {
      touch.st.jump = false;
      if (onGround || coyote > 0) jumps = 0;
      if (jumps < o.maxJumps) { vel.y = o.jumpV; jumps++; onGround = false; coyote = 0; on.jump && on.jump(jumps); }
    }
    vel.y -= o.gravity * dt;
    const prevY = pos.y;
    pos.x += vel.x * dt; pos.z += vel.z * dt; pos.y += vel.y * dt;

    onGround = false;
    if (vel.y <= 0) {
      for (const k of cols) {
        if (Math.abs(pos.x - k.cx) <= k.hw + o.radius && Math.abs(pos.z - k.cz) <= k.hd + o.radius && prevY >= k.top - 0.12 && pos.y <= k.top) {
          pos.y = k.top; vel.y = 0; onGround = true; jumps = 0;
          if (last !== k) { last = k; on.land && on.land(k); }
          break;
        }
      }
    }
    if (!onGround) last = last; // keep last collider until we land elsewhere
    if (pos.y < o.killY) { on.fall && on.fall(); }

    root.position.copy(pos);
    const sp = Math.hypot(vel.x, vel.z);
    if (sp > 0.6) { const t = Math.atan2(vel.x, vel.z) + o.modelYaw; let d = t - face; d = Math.atan2(Math.sin(d), Math.cos(d)); face += d * Math.min(1, dt * 14); root.rotation.y = face; }
    character.play(!onGround ? "jump" : sp > 0.8 ? "walk" : "idle");
    character.update(dt);

    // damped chase camera behind the character
    const want = new THREE.Vector3(pos.x + Math.sin(yaw) * o.camDist, pos.y + o.camHeight, pos.z + Math.cos(yaw) * o.camDist);
    camera.position.lerp(want, 1 - Math.pow(0.0015, dt));
    camera.lookAt(pos.x, pos.y + o.lookHeight, pos.z);
    return { onGround, speed: sp };
  }
  return {
    pos, vel, on, update, respawn, setColliders(l) { cols = l; },
    get yaw() { return yaw; }, set yaw(v) { yaw = v; },
    snapCamera() { camera.position.set(pos.x + Math.sin(yaw) * o.camDist, pos.y + o.camHeight, pos.z + Math.cos(yaw) * o.camDist); camera.lookAt(pos.x, pos.y + o.lookHeight, pos.z); },
    get spawn() { return spawn; },
    dispose() { removeEventListener("keydown", kd); removeEventListener("keyup", ku); canvas.removeEventListener("pointerdown", pd); removeEventListener("pointermove", pm); removeEventListener("pointerup", pu); touch.dispose(); },
  };
}
export default createController;
