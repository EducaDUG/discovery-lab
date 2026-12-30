/* The specimen view: a circular eyepiece drawn on a 2D canvas from licensed micrographs.
   It works without WebGL, so it is also the low-power 2D microscope. */
export const POWERS = [40, 100, 400];
export const SWEET = { 40: 42, 100: 55, 400: 68 };
/* field diameter at each total magnification, in mm (a typical school microscope) */
export const FIELD = { 40: "4.5", 100: "1.8", 400: "0.45" };
/* corners of one Elodea cell in the photo (fractions of the square crop) */
export const ELODEA_CELL = [[.364, .278], [.72, .322], [.708, .41], [.34, .364]];
const W = 640;
const cache = {};

export function photo(name, done) {
  let im = cache[name];
  if (!im) {
    im = cache[name] = new Image(); im.src = `photos/${name}.jpg`;
  }
  if (done) { if (im.complete && im.naturalWidth) done(im); else im.addEventListener("load", () => done(im), { once: true }); }
  return im;
}

/* square centre crop of the photo, once */
const squares = {};
function square(name, im) {
  if (squares[name]) return squares[name];
  const s = Math.min(im.naturalWidth, im.naturalHeight), c = document.createElement("canvas");
  c.width = c.height = s;
  c.getContext("2d").drawImage(im, (im.naturalWidth - s) / 2, (im.naturalHeight - s) / 2, s, s, 0, 0, s, s);
  return (squares[name] = c);
}

export function blurFor(power, focus) {
  return Math.max(0, Math.abs(focus - SWEET[power]) - 3) * (power === 400 ? .42 : power === 100 ? .26 : .13);
}
export const inFocus = (power, focus) => Math.abs(focus - SWEET[power]) <= 3;
/* where the chosen cell sits on screen, as a fraction of the field width from the centre */
export const offsetOnScreen = (off, power) => [off[0] * power / 400, off[1] * power / 400];

/* v = { name, power, off:[x,y] in 400x field widths, ring } */
export function draw(cv, v) {
  cv.width = cv.height = W;
  const g = cv.getContext("2d");
  g.fillStyle = "#d9e2dc"; g.fillRect(0, 0, W, W);
  const im = photo(v.name);
  if (!(im.complete && im.naturalWidth)) { photo(v.name, () => draw(cv, v)); return; }
  const src = square(v.name, im);
  const k = v.power / 400;                         /* 1 at high power */
  const tile = W * ({ 40: .24, 100: .46, 400: 1 }[v.power]);
  const [ox, oy] = offsetOnScreen(v.off, v.power);
  const cx = W / 2 + ox * W, cy = W / 2 + oy * W;  /* centre of the chosen tile */
  const i0 = Math.floor((-cx) / tile - .5), i1 = Math.ceil((W - cx) / tile + .5);
  const j0 = Math.floor((-cy) / tile - .5), j1 = Math.ceil((W - cy) / tile + .5);
  for (let i = i0 - 1; i <= i1; i++) for (let j = j0; j <= j1; j++) {
    const shift = v.power === 400 ? 0 : (((j * .618) % 1) + 1) % 1 * tile;   /* stagger the rows so no pattern repeats */
    g.save();
    g.translate(cx + i * tile + shift, cy + j * tile);
    g.scale(i & 1 ? -1 : 1, j & 1 ? -1 : 1);       /* mirrored tiling hides the joins */
    g.drawImage(src, -tile / 2 - .5, -tile / 2 - .5, tile + 1, tile + 1);
    g.restore();
  }
  if (v.ring) {                                    /* the cell the crew marked with a speck of ink */
    g.fillStyle = "#1b1030"; g.beginPath(); g.arc(cx, cy, 3 + 5 * k, 0, 6.283); g.fill();
    g.lineWidth = 5; g.setLineDash([12, 9]); g.strokeStyle = "#ffd54a"; g.beginPath(); g.arc(cx, cy, 16 + 62 * k, 0, 6.283); g.stroke(); g.setLineDash([]);
  }
}

/* is the pixel under (x,y in canvas units) part of a green chloroplast? */
export function isGreen(cv, x, y) {
  const d = cv.getContext("2d").getImageData(Math.max(0, x - 2), Math.max(0, y - 2), 5, 5).data;
  let r = 0, gg = 0, b = 0;
  for (let i = 0; i < d.length; i += 4) { r += d[i]; gg += d[i + 1]; b += d[i + 2]; }
  return gg > r * 1.03 && gg > b * 1.25;
}

/* A labelled drawing, never presented as a photograph. */
export function drawModel(cv, txt) {
  cv.width = cv.height = W;
  const g = cv.getContext("2d");
  g.fillStyle = "#0d2030"; g.fillRect(0, 0, W, W);
  const box = (x, y, w, h, r, fill, stroke, lw) => { g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.stroke(); } };
  box(110, 160, 420, 310, 46, "#cfeec4", "#3f7a39", 22);          /* wall */
  box(128, 178, 384, 274, 34, "#e4f7da", "#ff9a3d", 8);          /* membrane, just inside */
  box(200, 230, 240, 165, 70, "#a9dcf0", "#4a9ec2", 5);          /* vacuole */
  g.fillStyle = "#8a62c9"; g.beginPath(); g.arc(175, 222, 24, 0, 6.283); g.fill();
  [[162, 320], [170, 390], [240, 422], [330, 205], [415, 205], [478, 262], [478, 345], [445, 415], [350, 424], [262, 204]].forEach(([x, y], i) => {
    g.save(); g.translate(x, y); g.rotate(i); g.fillStyle = "#3f9b2f"; g.beginPath(); g.ellipse(0, 0, 23, 13, 0, 0, 6.283); g.fill(); g.strokeStyle = "#1f5c18"; g.lineWidth = 3; g.stroke(); g.restore();
  });
  const lab = (t, x, y, tx, ty, col) => {
    g.strokeStyle = col; g.lineWidth = 3; g.beginPath(); g.moveTo(x, y); g.lineTo(tx, ty); g.stroke();
    g.font = "800 25px system-ui,sans-serif"; const w = g.measureText(t).width + 22, lx = Math.max(56, Math.min(W - 56 - w, x - w / 2));
    g.fillStyle = "#06121e"; g.fillRect(lx, y - 20, w, 38); g.fillStyle = col; g.textBaseline = "middle"; g.fillText(t, lx + 11, y);
  };
  lab(txt.wall, 225, 100, 200, 158, "#8fe07a");
  lab(txt.membrane, 418, 128, 440, 178, "#ffb867");
  lab(txt.vacuole, 320, 320, 320, 320, "#8fd8ff");
  lab(txt.chloro, 320, 505, 250, 430, "#b9f06b");
  lab(txt.nucleus, 130, 132, 172, 214, "#d0b3ff");
  g.font = "900 23px system-ui,sans-serif"; g.fillStyle = "#ffd54a"; g.textAlign = "center"; g.fillText(txt.title, W / 2, 560, 340); g.textAlign = "left";
}
