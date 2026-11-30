/* Discovery Lab game kit - interact.js
   Small shared pieces for hub-world / NPC formats.
   - createTriggers(): proximity zones. add({id,x,z,r,onEnter,onExit}); update(pos) each frame.
   - createDialogue(host,{lang}): a speech-bubble box. show({name,color,text,hint}); hide().
   - makeBadge(THREE,text,color): a camera-facing sprite (e.g. a yellow "!" over a villager).
   - tint(root,hex): gives a cloned model its own materials multiplied by a colour (NPC variety). */

export function createTriggers() {
  const zones = [];
  return {
    zones,
    add(z) { z.inside = false; zones.push(z); return z; },
    remove(z) { const i = zones.indexOf(z); if (i >= 0) zones.splice(i, 1); },
    update(pos) {
      for (const z of zones) {
        const d = Math.hypot(pos.x - z.x, pos.z - z.z), inn = d <= z.r;
        if (inn && !z.inside) { z.inside = true; z.onEnter && z.onEnter(z, d); }
        else if (!inn && z.inside) { z.inside = false; z.onExit && z.onExit(z, d); }
      }
    },
    nearest(pos, filter) {
      let best = null, bd = 1e9;
      for (const z of zones) { if (filter && !filter(z)) continue; const d = Math.hypot(pos.x - z.x, pos.z - z.z); if (d < bd) { bd = d; best = z; } }
      return best ? { zone: best, dist: bd } : null;
    },
  };
}

export function createDialogue(host) {
  const box = document.createElement("div");
  box.setAttribute("role", "status"); box.setAttribute("aria-live", "polite");
  box.style.cssText = "position:absolute;left:50%;bottom:44px;transform:translateX(-50%);width:min(92%,620px);z-index:22;background:rgba(10,20,40,.88);border-radius:16px;padding:10px 14px;color:#fff;font:600 16px/1.35 system-ui,sans-serif;text-shadow:0 1px 3px #000;opacity:0;pointer-events:none;transition:opacity .2s;border:2px solid #fff3;";
  host.appendChild(box);
  return {
    box,
    show({ name, color = "#ffd23f", text, hint }) {
      box.innerHTML = `<div style="font-weight:800;color:${color};margin-bottom:2px">${name}</div><div>${text}</div>${hint ? `<div style="font-size:13px;opacity:.8;margin-top:4px">${hint}</div>` : ""}`;
      box.style.opacity = 1;
    },
    hide() { box.style.opacity = 0; },
  };
}

export function makeBadge(THREE, text = "!", color = "#ffd23f", size = 1.1) {
  const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d");
  g.fillStyle = color; g.beginPath(); g.arc(64, 64, 56, 0, 7); g.fill();
  g.lineWidth = 8; g.strokeStyle = "#10203a"; g.stroke();
  g.fillStyle = "#10203a"; g.font = "900 88px system-ui"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, 64, 70);
  const tx = new THREE.CanvasTexture(c); tx.encoding = THREE.sRGBEncoding;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, transparent: true, depthTest: false })); sp.scale.set(size, size, 1); sp.renderOrder = 11; return sp;
}

export function tint(root, hex) {
  root.traverse((o) => { if (o.isMesh) { o.material = o.material.clone(); o.material.color.setHex(hex); } });
  return root;
}
