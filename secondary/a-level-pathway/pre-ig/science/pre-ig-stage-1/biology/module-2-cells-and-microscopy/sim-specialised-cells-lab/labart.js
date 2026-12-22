/* Specialised Cells Lab - Adaptation Lab scenes (cosmetic only; game state never reads from here).
   Techniques from docs/graphics-lessons.md: painted static plate (cached) + procedural life on top,
   every sphere lit by a gradient "shader", additive glow for energy/water, tube shading, leader-line labels
   with a dark halo, everything a pure function of time. */
import { L, clamp } from "./kit.js?v=1";

const W = 720, H = 340;
const cache = {};
function plate(key, fn) { if (cache[key]) return cache[key]; const c = document.createElement("canvas"); c.width = W; c.height = H; fn(c.getContext("2d")); return (cache[key] = c); }
const rnd = (() => { let s = 7; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })();

/* lit sphere: diffuse from top-left, tight specular, dark rim */
function ball(g, x, y, r, [R, G, B], a = 1) {
  const q = g.createRadialGradient(x - r * .38, y - r * .42, r * .04, x, y, r);
  q.addColorStop(0, `rgba(${Math.min(255, R + 110)},${Math.min(255, G + 110)},${Math.min(255, B + 110)},${a})`);
  q.addColorStop(.35, `rgba(${R},${G},${B},${a})`);
  q.addColorStop(1, `rgba(${R * .28 | 0},${G * .28 | 0},${B * .28 | 0},${a})`);
  g.fillStyle = q; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
}
function glow(g, x, y, r, rgb, a = .5) {
  const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(${rgb},${a})`); q.addColorStop(1, `rgba(${rgb},0)`);
  g.save(); g.globalCompositeOperation = "lighter"; g.fillStyle = q; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.restore();
}
function label(g, text, x, y, tx, ty, align = "left") {
  g.save(); g.strokeStyle = "rgba(255,255,255,.75)"; g.lineWidth = 1.4; g.beginPath(); g.moveTo(x, y); g.lineTo(tx, ty); g.stroke();
  g.fillStyle = "#fff"; g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill();
  g.font = "600 13px system-ui, sans-serif"; g.textAlign = align; g.textBaseline = "middle"; g.lineJoin = "round"; g.lineWidth = 4; g.strokeStyle = "rgba(4,12,20,.85)";
  const px = align === "left" ? tx + 6 : tx - 6; g.strokeText(text, px, ty); g.fillStyle = "#f3fbff"; g.fillText(text, px, ty); g.restore();
}
const smooth = x => x * x * (3 - 2 * x);

/* ================= ROOT HAIR ================= */
function soilPlate() {
  return plate("soil", g => {
    const top = 104;
    const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, "#0d1d1c"); bg.addColorStop(top / H, "#1d140d"); bg.addColorStop(1, "#33200f"); g.fillStyle = bg; g.fillRect(0, 0, W, H);
    /* soil grains: lit pebbles of different sizes and tones */
    for (let i = 0; i < 210; i++) {
      const x = rnd() * W, y = top + 6 + rnd() * (H - top), r = 2.5 + rnd() * rnd() * 14, t = rnd(), d = 1 - (y - top) / (H - top) * .35;
      const base = t < .6 ? [118 * d | 0, 82 * d | 0, 52 * d | 0] : t < .85 ? [104 * d | 0, 96 * d | 0, 88 * d | 0] : [150 * d | 0, 112 * d | 0, 70 * d | 0];
      g.save(); g.translate(x, y); g.rotate(rnd() * 6); g.scale(1, .72 + rnd() * .25); ball(g, 0, 0, r, base); g.restore();
    }
    for (let i = 0; i < 700; i++) { g.fillStyle = `rgba(${rnd() < .5 ? "255,226,190" : "20,10,5"},${.05 + rnd() * .16})`; g.fillRect(rnd() * W, top + rnd() * (H - top), 1.5, 1.5); }
    /* thin films of water clinging between the grains */
    g.save(); g.globalCompositeOperation = "lighter";
    for (let i = 0; i < 46; i++) { const x = rnd() * W, y = top + 14 + rnd() * (H - top - 20), r = 16 + rnd() * 34; const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, "rgba(70,170,230,.16)"); q.addColorStop(1, "rgba(70,170,230,0)"); g.fillStyle = q; g.beginPath(); g.ellipse(x, y, r * 1.3, r * .7, rnd(), 0, 7); g.fill(); }
    g.restore();
    /* neighbouring root cells (muted) across the top band */
    g.save(); g.beginPath(); g.rect(0, 0, W, top); g.clip();
    const rt = g.createLinearGradient(0, 0, 0, top); rt.addColorStop(0, "#143629"); rt.addColorStop(1, "#1f4a38"); g.fillStyle = rt; g.fillRect(0, 0, W, top);
    for (let c = 0; c < 8; c++) for (let rr = 0; rr < 2; rr++) { const x = -20 + c * 104 + (rr % 2) * 50, y = -10 + rr * 56; g.strokeStyle = "rgba(160,220,150,.35)"; g.lineWidth = 3; g.beginPath(); g.roundRect(x, y, 100, 58, 14); g.stroke(); g.fillStyle = "rgba(120,200,150,.07)"; g.fill(); ball(g, x + 28, y + 28, 7, [110, 90, 160], .45); }
    g.restore();
    g.fillStyle = "rgba(0,0,0,.35)"; g.fillRect(0, top, W, 4);
    /* edge vignette */
    const v = g.createRadialGradient(W / 2, H / 2, H * .4, W / 2, H / 2, W * .66); v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(0,0,0,.55)"); g.fillStyle = v; g.fillRect(0, 0, W, H);
  });
}
function drawRoot(g, ex, v, light, ph, prog, met, model) {
  g.drawImage(soilPlate(), 0, 0);
  const running = prog >= 0, cx = 360, base = 104, len = 16 + v * 1.38;
  const bend = t => Math.sin(t * 2.4) * 14 * Math.min(1, len / 80);         /* gentle curve */
  const cl = t => [cx + bend(t), base + len * t];                            /* centreline */
  const hw = t => 21 * (1 - t) + 6 * t;
  const N = 28, L_ = [], R_ = [];
  for (let i = 0; i <= N; i++) { const t = i / N, [x, y] = cl(t), [x2, y2] = cl(Math.min(1, t + .01)), dx = x2 - x, dy = y2 - y, m = Math.hypot(dx, dy) || 1, w = hw(t) * (t > .94 ? Math.sqrt(Math.max(0, (1 - t) / .06)) : 1); L_.push([x - dy / m * w, y + dx / m * w]); R_.push([x + dy / m * w, y - dx / m * w]); }
  const poly = () => { g.beginPath(); L_.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); for (let i = N; i >= 0; i--) g.lineTo(R_[i][0], R_[i][1]); g.closePath(); };

  /* hair halo when the target is met */
  if (met) glow(g, cx, base + len * .5, 120 + len * .3, "125,255,180", .22 + (running ? .1 * Math.sin(ph * 6) : 0));

  /* water: soil droplets travel to the hair wall, then up the hair into the cell */
  const n = Math.min(54, Math.round(model(ex, v, light) / 2.4)), speed = running ? .9 : .38;
  const drops = [];
  for (let i = 0; i < n; i++) {
    const f = (ph * speed + i / n * 1.0 + (i * .137 % 1)) % 1, side = i % 2 ? 1 : -1, t0 = .06 + ((i * 53) % 90) / 100 * .9, [hx, hy] = cl(Math.min(1, t0)), wallX = hx + side * hw(t0);
    const sx = wallX + side * (50 + (i * 41) % 190), sy = clamp(hy + ((i * 67) % 120) - 60, 118, 322);
    if (f < .55) { const k = smooth(f / .55), x = sx + (wallX - sx) * k, y = sy + (hy - sy) * k + Math.sin(k * 6 + i) * 4; drops.push([x, y, 4.6 - k * 1.2, 1, i, f]); }
    else { const k = smooth((f - .55) / .45), t = t0 * (1 - k), [x, y] = cl(t); drops.push([x + Math.sin(i + k * 9) * hw(t) * .35, y, 3.6, 2, i, f]); }
  }

  /* the hair: wall, lumen, shading */
  g.save(); poly(); g.fillStyle = "rgba(0,0,0,.35)"; g.translate(5, 6); g.fill(); g.restore();             /* soft shadow */
  g.save(); poly(); const gx = g.createLinearGradient(cx - 40, 0, cx + 40, 0); gx.addColorStop(0, "#1c5a3f"); gx.addColorStop(.3, "#4fbf8c"); gx.addColorStop(.55, "#2f9a6c"); gx.addColorStop(1, "#14452f"); g.fillStyle = gx; g.fill();
  g.clip(); g.globalAlpha = .55; g.strokeStyle = "#0b3224"; g.lineWidth = 2; for (let i = 0; i < 9; i++) { const t = (i + .5) / 9, [x, y] = cl(t); g.beginPath(); g.moveTo(x - 30, y); g.lineTo(x + 30, y + 4); g.stroke(); } /* faint wall texture */
  g.globalAlpha = 1; g.strokeStyle = "rgba(200,255,200,.22)"; g.lineWidth = hw(.4) * .9; g.beginPath(); for (let i = 0; i <= N; i++) { const [x, y] = cl(i / N); i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); /* cytoplasm lumen */
  g.restore();
  poly(); g.lineWidth = 3.2; g.strokeStyle = "#c6f58f"; g.stroke(); g.lineWidth = 1; g.strokeStyle = "rgba(255,255,255,.35)"; g.stroke();
  /* cytoplasm streaming inside the hair */
  for (let i = 0; i < 9; i++) { const t = 1 - ((ph * (running ? .5 : .16) + i / 9) % 1), [x, y] = cl(t); glow(g, x + Math.sin(i * 2 + ph) * hw(t) * .4, y, 7, "255,240,150", .45); }

  /* the cell body */
  const cb = { x: 238, y: 14, w: 244, h: 92 };
  g.save(); g.beginPath(); g.roundRect(cb.x, cb.y, cb.w, cb.h, 28); g.fillStyle = "rgba(0,0,0,.35)"; g.translate(4, 5); g.fill(); g.restore();
  const cf = g.createLinearGradient(0, cb.y, 0, cb.y + cb.h); cf.addColorStop(0, "#58c797"); cf.addColorStop(1, "#1f7655");
  g.beginPath(); g.roundRect(cb.x, cb.y, cb.w, cb.h, 28); g.fillStyle = cf; g.fill();
  g.save(); g.clip();
  const sh = g.createLinearGradient(0, cb.y, 0, cb.y + cb.h * .5); sh.addColorStop(0, "rgba(255,255,255,.28)"); sh.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = sh; g.fillRect(cb.x, cb.y, cb.w, cb.h * .5);
  /* vacuole (cell sap) fills with water as the hair works */
  const vq = g.createRadialGradient(420, 56, 4, 420, 56, 56); vq.addColorStop(0, "rgba(190,235,255,.85)"); vq.addColorStop(1, "rgba(60,150,215,.55)"); g.fillStyle = vq; g.beginPath(); g.ellipse(418, 58, 50 + (running ? Math.sin(ph * 3) * 1.5 : 0), 31, 0, 0, 7); g.fill(); g.strokeStyle = "rgba(255,255,255,.5)"; g.lineWidth = 1.5; g.stroke();
  g.restore();
  g.lineWidth = 5; g.strokeStyle = "#cdf79a"; g.beginPath(); g.roundRect(cb.x, cb.y, cb.w, cb.h, 28); g.stroke(); g.lineWidth = 1.4; g.strokeStyle = "rgba(255,255,255,.55)"; g.beginPath(); g.roundRect(cb.x + 6, cb.y + 6, cb.w - 12, cb.h - 12, 23); g.stroke();
  ball(g, 296, 52, 21, [168, 112, 214]); ball(g, 291, 47, 7.5, [96, 52, 150]);                                   /* nucleus + nucleolus */
  [[330, 80, .4], [268, 84, 2.2], [356, 30, 1.2]].forEach(([x, y, a], i) => {                                       /* mitochondria */
    g.save(); g.translate(x, y + Math.sin(ph * 1.6 + i) * 2); g.rotate(a); const m = g.createRadialGradient(-3, -4, 1, 0, 0, 13); m.addColorStop(0, "#ffd9a0"); m.addColorStop(1, "#c8581a"); g.fillStyle = m; g.beginPath(); g.ellipse(0, 0, 13, 6.5, 0, 0, 7); g.fill(); g.strokeStyle = "#7a3208"; g.lineWidth = 1; g.beginPath(); g.moveTo(-8, 0); g.bezierCurveTo(-4, -4, -1, 4, 3, -3); g.stroke(); g.restore(); });
  /* water arriving in the cell */
  if (n) glow(g, 372, 100, 26 + n * .4, "120,210,255", .18 + .12 * Math.sin(ph * 4));

  /* draw droplets last (over everything) */
  drops.forEach(([x, y, r, stage, i, f]) => {
    glow(g, x, y, r * 3.4, "110,200,255", stage === 1 ? .35 : .5);
    ball(g, x, y, r, [120, 205, 255]); g.fillStyle = "rgba(255,255,255,.9)"; g.beginPath(); g.arc(x - r * .3, y - r * .35, r * .28, 0, 7); g.fill();
    if (stage === 2 && f < .6) { g.strokeStyle = `rgba(190,240,255,${.6 - (f - .55) * 12})`; g.lineWidth = 1.5; g.beginPath(); g.arc(x, y, 6 + (f - .55) * 120, 0, 7); g.stroke(); }
  });

  /* dimension bracket for the length being tested */
  const [bx, by] = cl(1), bxr = cx + 74 + bend(.5) * 0, y0 = base, y1 = base + len;
  g.save(); g.strokeStyle = "rgba(255,225,120,.95)"; g.fillStyle = "rgba(255,225,120,.95)"; g.lineWidth = 1.6; g.setLineDash([5, 4]); g.beginPath(); g.moveTo(cx + 30, y0); g.lineTo(bxr, y0); g.moveTo(bx + 8, y1); g.lineTo(bxr, y1); g.stroke(); g.setLineDash([]);
  g.beginPath(); g.moveTo(bxr, y0); g.lineTo(bxr, y1); g.stroke(); [[y0, 1], [y1, -1]].forEach(([y, d]) => { g.beginPath(); g.moveTo(bxr, y); g.lineTo(bxr - 4, y + 8 * d); g.lineTo(bxr + 4, y + 8 * d); g.fill(); });
  g.font = "700 14px system-ui"; g.textAlign = "left"; g.textBaseline = "middle"; g.lineJoin = "round"; g.lineWidth = 4; g.strokeStyle = "rgba(4,12,20,.9)"; const tx = `${v} µm`; g.strokeText(tx, bxr + 8, (y0 + y1) / 2); g.fillText(tx, bxr + 8, (y0 + y1) / 2); g.restore();

  /* labels */
  const mid = cl(.35);
  label(g, L("root hair", "pelo radicular"), mid[0] - hw(.35) + 2, mid[1], 150, mid[1] + 6, "right");
  label(g, L("nucleus", "núcleo"), 296, 52, 150, 40, "right");
  label(g, L("vacuole (cell sap)", "vacuola (savia)"), 450, 44, 520, 18, "left");
  label(g, L("soil water", "agua del suelo"), 150, 290, 24, 318, "left");
}

/* ================= MUSCLE ================= */
function mito(g, x, y, s, rot, pulse) {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(s * pulse, s * pulse);
  const m = g.createRadialGradient(-8, -9, 2, 0, 0, 30); m.addColorStop(0, "#ffe2ae"); m.addColorStop(.5, "#f08a2b"); m.addColorStop(1, "#8f3a0a");
  g.fillStyle = m; g.beginPath(); g.ellipse(0, 0, 28, 14.5, 0, 0, 7); g.fill(); g.strokeStyle = "#ffe9c6"; g.lineWidth = 1.6; g.stroke();
  g.strokeStyle = "rgba(110,40,6,.85)"; g.lineWidth = 2; g.beginPath(); for (let i = 0; i < 5; i++) { const x0 = -17 + i * 8.5; g.moveTo(x0, i % 2 ? -10 : 10); g.quadraticCurveTo(x0 + 3, 0, x0 + 6, i % 2 ? 2 : -2); } g.stroke(); /* cristae folds */
  g.restore();
}
function drawMuscle(g, ex, v, light, ph, prog, met, model) {
  const running = prog >= 0, out = model(ex, v, light);
  const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, "#150b1c"); bg.addColorStop(1, "#33122e"); g.fillStyle = bg; g.fillRect(0, 0, W, H);
  glow(g, 280, 150, 300, "180,60,110", .1);
  /* muscle fibre with striations, shaded like a tube */
  const sq = met && running ? Math.sin(ph * 9) * 5 : 0, fy = 62 - sq, fh = 170 + sq * 2;
  g.save(); g.beginPath(); g.roundRect(40, fy, 470, fh, 48); g.fillStyle = "rgba(0,0,0,.4)"; g.translate(5, 7); g.fill(); g.restore();
  const fg = g.createLinearGradient(0, fy, 0, fy + fh); fg.addColorStop(0, "#f06b90"); fg.addColorStop(.45, "#c33a68"); fg.addColorStop(1, "#6e1a40");
  g.beginPath(); g.roundRect(40, fy, 470, fh, 48); g.fillStyle = fg; g.fill(); g.save(); g.clip();
  for (let i = 0; i < 24; i++) { g.fillStyle = i % 2 ? "rgba(255,255,255,.07)" : "rgba(60,0,30,.18)"; g.fillRect(50 + i * 19.5, fy, 9.5, fh); }
  const hl = g.createLinearGradient(0, fy, 0, fy + fh * .4); hl.addColorStop(0, "rgba(255,255,255,.3)"); hl.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = hl; g.fillRect(40, fy, 470, fh * .4);
  g.restore(); g.lineWidth = 4; g.strokeStyle = "#ffb3c8"; g.beginPath(); g.roundRect(40, fy, 470, fh, 48); g.stroke();
  for (let i = 0; i < v; i++) { const x = 88 + (i % 7) * 60, y = fy + 44 + Math.floor(i / 7) * 52; glow(g, x, y, 40, "255,170,60", .18); mito(g, x, y, .9, .25 + ((i * 7) % 5) * .12, 1 + (running ? Math.sin(ph * 8 + i) * .07 : 0)); }
  /* ATP energy streaming right toward the weight */
  const ne = Math.min(34, v * 2 + 2);
  for (let i = 0; i < ne; i++) { const f = (ph * (running ? .9 : .35) + i / ne) % 1, x = 90 + f * 450, y = fy + fh + 14 + Math.sin(i * 1.9 + ph * 3) * 8; glow(g, x, y, 11, "130,255,200", .8 * (1 - f * .4)); ball(g, x, y, 3.4, [140, 255, 205]); }
  /* weight lifted by a lever; height follows the energy released */
  const lift = clamp(out / 140, 0, 1), arm = 90 * lift;
  g.fillStyle = "rgba(255,255,255,.07)"; g.beginPath(); g.roundRect(548, 44, 150, 252, 16); g.fill(); g.strokeStyle = "rgba(255,255,255,.18)"; g.lineWidth = 1.5; g.stroke();
  const yb = 250 - arm * 1.6, col = met ? [90, 220, 150] : [255, 205, 90];
  g.strokeStyle = "#cfd8e3"; g.lineWidth = 6; g.lineCap = "round"; g.beginPath(); g.moveTo(574, yb); g.lineTo(672, yb); g.stroke();
  ball(g, 568, yb, 22, [60, 70, 95]); ball(g, 678, yb, 22, [60, 70, 95]); ball(g, 574, yb, 14, [col[0], col[1], col[2]]);
  g.fillStyle = "rgba(0,0,0,.4)"; g.beginPath(); g.ellipse(623, 282, 62 - arm * .25, 7, 0, 0, 7); g.fill();
  if (met && running) glow(g, 623, yb, 80, "125,255,180", .3);
  label(g, L("mitochondria", "mitocondrias"), 88, fy + 44, 70, 34, "left");
  label(g, L("energy (ATP)", "energía (ATP)"), 300, fy + fh + 14, 300, 314, "left");
  g.font = "600 13px system-ui"; g.fillStyle = "#e8f4fb"; g.textAlign = "center"; g.fillText(L("lifts the weight", "levanta el peso"), 623, 312); g.textAlign = "left";
}

/* ================= PALISADE LEAF CELL ================= */
function chloro(g, x, y, s, rot, light) {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s);
  const k = g.createRadialGradient(-5, -6, 1, 0, 0, 18); k.addColorStop(0, `hsl(110 80% ${48 + light * .12}%)`); k.addColorStop(1, "#0d5427");
  g.fillStyle = k; g.beginPath(); g.ellipse(0, 0, 17, 10, 0, 0, 7); g.fill(); g.strokeStyle = "rgba(210,255,170,.8)"; g.lineWidth = 1.2; g.stroke();
  for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { g.fillStyle = "#1c8a3e"; g.fillRect(-9 + i * 6.5, -4 + j * 5, 5, 2.6); g.fillStyle = "rgba(220,255,180,.5)"; g.fillRect(-9 + i * 6.5, -4 + j * 5, 5, .9); } /* grana stacks */
  g.restore();
}
function drawPalisade(g, ex, v, light, ph, prog, met, model) {
  const running = prog >= 0, out = model(ex, v, light), lf = light / 100;
  const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, `rgb(${22 + lf * 70 | 0},${50 + lf * 60 | 0},${30 + lf * 20 | 0})`); bg.addColorStop(1, "#0a1d12"); g.fillStyle = bg; g.fillRect(0, 0, W, H);
  /* sun and light shafts scale with the light slider */
  glow(g, 90, -10, 170 + lf * 130, "255,235,150", .15 + lf * .5);
  g.save(); g.globalCompositeOperation = "lighter"; for (let i = 0; i < 6; i++) { const x = 50 + i * 80 + Math.sin(ph * .5 + i) * 8; const q = g.createLinearGradient(x, 0, x + 120, H); q.addColorStop(0, `rgba(255,240,170,${.2 * lf})`); q.addColorStop(1, "rgba(255,240,170,0)"); g.fillStyle = q; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 46, 0); g.lineTo(x + 200, H); g.lineTo(x + 140, H); g.closePath(); g.fill(); } g.restore();
  /* tall palisade cell */
  const cx0 = 222, cw = 216;
  g.save(); g.beginPath(); g.roundRect(cx0, 36, cw, 262, 46); g.fillStyle = "rgba(0,0,0,.4)"; g.translate(5, 7); g.fill(); g.restore();
  const cg = g.createLinearGradient(cx0, 0, cx0 + cw, 0); cg.addColorStop(0, "#206f3c"); cg.addColorStop(.35, "#47b86a"); cg.addColorStop(1, "#16542e");
  g.beginPath(); g.roundRect(cx0, 36, cw, 262, 46); g.fillStyle = cg; g.fill(); g.save(); g.clip();
  const vg = g.createRadialGradient(330, 168, 6, 330, 168, 90); vg.addColorStop(0, "rgba(170,230,200,.6)"); vg.addColorStop(1, "rgba(40,120,110,.5)"); g.fillStyle = vg; g.beginPath(); g.roundRect(cx0 + 42, 84, cw - 84, 170, 30); g.fill(); g.strokeStyle = "rgba(255,255,255,.35)"; g.lineWidth = 1.5; g.stroke(); /* vacuole */
  g.restore(); g.lineWidth = 5; g.strokeStyle = "#d7ffaa"; g.beginPath(); g.roundRect(cx0, 36, cw, 262, 46); g.stroke(); g.lineWidth = 1.3; g.strokeStyle = "rgba(255,255,255,.5)"; g.beginPath(); g.roundRect(cx0 + 6, 42, cw - 12, 250, 41); g.stroke();
  /* chloroplasts crowd the cell edge; more of them = more sugar */
  for (let i = 0; i < v; i++) { const side = i % 2, k = Math.floor(i / 2), x = side ? cx0 + cw - 22 : cx0 + 22, y = 66 + (k * 31) % 210; glow(g, x, y, 26, "255,240,140", .1 + lf * .25); chloro(g, x, y + Math.sin(ph * 1.5 + i) * 2, .95, (i * 1.3) % 3, light); }
  /* sugars float out; rate follows the model */
  const ns = Math.min(30, Math.round(out / 2));
  for (let i = 0; i < ns; i++) { const f = (ph * (running ? .7 : .3) + i / ns) % 1, x = 340 + Math.sin(i * 3) * 30 + f * 210, y = 220 - f * 150 + Math.cos(i + ph) * 10; glow(g, x, y, 14, "255,200,90", .55 * (1 - f)); g.save(); g.translate(x, y); g.rotate(ph + i); g.fillStyle = `rgba(255,215,120,${1 - f * .8})`; g.strokeStyle = `rgba(150,80,0,${.8 - f * .6})`; g.lineWidth = 1; g.beginPath(); for (let a = 0; a < 6; a++) g.lineTo(Math.cos(a * 1.047) * 7, Math.sin(a * 1.047) * 7); g.closePath(); g.fill(); g.stroke(); g.restore(); }
  if (met && running) glow(g, 330, 170, 160, "255,230,140", .12 + .06 * Math.sin(ph * 6));
  label(g, L("chloroplast", "cloroplasto"), cx0 + 22, 66, 90, 66, "right");
  label(g, L("sunlight", "luz del sol"), 120, 40, 28, 20, "left");
  label(g, L("sugars leave the cell", "los azúcares salen de la célula"), 480, 130, 500, 300, "left");
}

export function drawLab(g, ex, v, light, ph, prog, met, cell, model) {
  g.clearRect(0, 0, W, H); g.lineCap = g.lineJoin = "round";
  (ex.id === "root" ? drawRoot : ex.id === "muscle" ? drawMuscle : drawPalisade)(g, ex, v, light, ph, prog, met, model);
  if (prog >= 0) { g.fillStyle = "rgba(4,32,44,.6)"; g.fillRect(0, H - 8, W, 8); g.fillStyle = met ? "#7dffb4" : "#ffd75e"; g.fillRect(0, H - 8, W * prog, 8); }
}
