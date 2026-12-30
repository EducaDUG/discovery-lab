/* Small building blocks shared by the lessons of the Cells Revision Hub. */
import { L, P, el, btn, shake, popIt, toast, reduced, shuffle, questionCard } from "../../../../../../engine/hub/hub.js?v=3";

export const Q = (type, q, o, why, hints, extra = {}) => Object.assign({ type, q, o, why, hints }, extra);
export const N = (q, a, units, unit, why, hints) => ({ type: "num", q, a, units, unit, why, hints });
export const say = (host, en, es) => host.append(el("p", "", L(en, es)));
export const box = (host, cls, en, es) => host.append(el("div", "box " + cls, L(en, es)));
export const sim = host => host.append(el("p", "caption", L("Invented classroom data, for practice.", "Datos inventados de clase, para practicar.")));
export function table(host, head, rows, label) {
  const d = el("div", "scroll"); d.innerHTML = `<table aria-label="${P(label)}"><thead><tr>${head.map(h => `<th>${P(h)}</th>`).join("")}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${Array.isArray(c) ? P(c) : c}</td>`).join("")}</tr>`).join("")}</tbody></table>`; host.append(d); return d;
}

const lic = (who, page, name, url) => ({ who, page, name, url });
export const PHOTOS = {
  cucumber: lic("Alabama Extension", "https://commons.wikimedia.org/wiki/File:Cucumber_Slices_(Alabama_Extension).jpg", "CC0", "http://creativecommons.org/publicdomain/zero/1.0/deed.en"),
  elodea: lic("Juan Carlos Fonseca Mata", "https://commons.wikimedia.org/wiki/File:Chloroplasts_-_Microscopic_view_of_Elodea_canadensis.jpg", "CC BY-SA 4.0", "https://creativecommons.org/licenses/by-sa/4.0"),
  onion: lic("loganrickert", "https://commons.wikimedia.org/wiki/File:Onion_Epidermis_Cells_W.M._40x_-_132.jpg", "CC BY 2.0", "https://creativecommons.org/licenses/by/2.0"),
  cheek: lic("Kyreb", "https://commons.wikimedia.org/wiki/File:Human_cheek_cells_from_science_class.jpg", "CC0", "http://creativecommons.org/publicdomain/zero/1.0/deed.en"),
  blood: lic("Keith Chambers", "https://commons.wikimedia.org/wiki/File:Normal_Adult_Blood_Smear.JPG", "CC BY-SA 3.0", "https://creativecommons.org/licenses/by-sa/3.0/"),
  neuron: lic("Mikael Häggström, M.D.", "https://commons.wikimedia.org/wiki/File:Histology_of_thalamic_neuron.jpg", "CC0", "http://creativecommons.org/publicdomain/zero/1.0/deed.en"),
  amoeba: lic("Cymothoa exigua", "https://commons.wikimedia.org/wiki/File:Amoeba_proteus.jpg", "CC BY-SA 3.0", "https://creativecommons.org/licenses/by-sa/3.0/"),
  roothair: lic("G Lens Microscopist, Megan Gerber", "https://commons.wikimedia.org/wiki/File:Arabidopsis_root_hairs.jpg", "CC BY 4.0", "https://creativecommons.org/licenses/by/4.0")
};
export const credit = k => { const c = PHOTOS[k]; return `${L("Photo", "Foto")}: ${c.who}, <a href="${c.page}" target="_blank" rel="noopener">Wikimedia Commons</a>, <a href="${c.url}" target="_blank" rel="noopener">${c.name}</a>`; };
export function photo(host, key, alt, note) {
  const f = el("figure", "", `<img src="photos/${key}.jpg" alt="${P(alt)}" loading="lazy"><figcaption>${note ? P(note) + " " : ""}${credit(key)}</figcaption>`); host.append(f); return f;
}

/* one card at a time into two or three bins */
export function sorter(host, items, bins, done) {
  const wrap = el("div"); host.append(wrap);
  const order = shuffle(items.map((_, i) => i), 61); let k = 0, firstTry = 0, missed = false;
  const card = () => {
    wrap.innerHTML = "";
    if (k >= order.length) { wrap.append(el("div", "box box--key", L(`All ${items.length} sorted. ${firstTry} on the first try.`, `Las ${items.length} clasificadas. ${firstTry} al primer intento.`))); done && done(); return; }
    const it = items[order[k]];
    const b = el("div", "box", `<p class="caption">${k + 1} / ${order.length}</p><p><b>${P(it[0])}</b></p>`); const row = el("div", "chips"), fb = el("div"); fb.setAttribute("aria-live", "polite");
    bins.forEach((bn, j) => { const x = el("button", "", P(bn)); x.type = "button"; x.addEventListener("click", () => {
      if (j === it[1]) { if (!missed) firstTry++; missed = false; k++; popIt(b); fb.innerHTML = `<div class="fb ok">${L("Yes.", "Sí.")} ${P(it[2])}</div>`; row.querySelectorAll("button").forEach(z => (z.disabled = true)); const r = el("div", "row"); r.append(btn(L("Next card", "Siguiente tarjeta"), card)); fb.append(r); }
      else { missed = true; shake(b); fb.innerHTML = `<div class="fb no">${L("Not that one.", "Esa no.")} ${P(it[2])}</div>`; }
    }); row.append(x); });
    b.append(row, fb); wrap.append(b);
  };
  card();
}

/* tap named places on a real photograph; a keyboard button gives the same information */
export function spotPhoto(host, key, alt, tasks, done) {
  const q = el("p"), fb = el("div"); fb.setAttribute("aria-live", "polite");
  const wrap = el("figure", "spot", `<img src="photos/${key}.jpg" alt="${P(alt)}">`);
  host.append(q, wrap, el("p", "caption", credit(key)), fb);
  let i = 0, miss = 0;
  const prompt = () => (q.innerHTML = i < tasks.length ? `<b>${i + 1}/${tasks.length}: ${P(tasks[i].ask)}</b>` : `<b>${L("All found.", "Todo encontrado.")}</b>`);
  const hit = () => {
    const t = tasks[i], m = el("span", "mk", P(t.tag)); m.style.left = t.at[0][0] * 100 + "%"; m.style.top = t.at[0][1] * 100 + "%"; wrap.append(m);
    fb.innerHTML = `<div class="fb ok">${P(t.why)}</div>`; i++; miss = 0; prompt(); if (i === tasks.length) done && done();
  };
  wrap.querySelector("img").addEventListener("click", e => {
    if (i >= tasks.length) return;
    const r = e.target.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height, t = tasks[i];
    if (t.at.some(a => Math.hypot(x - a[0], (y - a[1]) * r.height / r.width) < (a[2] || 0.07))) hit();
    else { miss++; const ring = el("span", "ring"); ring.style.left = x * 100 + "%"; ring.style.top = y * 100 + "%"; wrap.append(ring); setTimeout(() => ring.remove(), 900); fb.innerHTML = `<div class="fb no">${L("Not there. Look again.", "Ahí no. Mira otra vez.")}${miss > 1 ? " " + P(t.hint) : ""}</div>`; }
  });
  const kb = el("div", "row"); kb.append(btn(L("Keyboard: show me this one", "Teclado: enséñame esta"), () => { if (i < tasks.length) hit(); }, "b--ghost")); host.append(kb);
  prompt();
}

/* put shuffled steps in order by tapping them */
export function ordering(host, prompt, items, why, done) {
  const b = el("div", "q", `<p class="q__p">${P(prompt)}</p>`), out = el("ol", "work"), c = el("div", "chips"), fb = el("div"); fb.setAttribute("aria-live", "polite");
  let next = 0;
  shuffle(items.map((_, i) => i), 19).forEach(i => {
    const x = el("button", "", P(items[i])); x.type = "button";
    x.addEventListener("click", () => {
      if (i === next) { next++; x.disabled = true; out.append(el("li", "", P(items[i]))); fb.innerHTML = ""; if (next === items.length) { fb.innerHTML = `<div class="fb ok">${P(why)}</div>`; popIt(b); done && done(); } }
      else { shake(x); fb.innerHTML = `<div class="fb no">${L("Something has to happen before that.", "Antes tiene que pasar otra cosa.")}</div>`; }
    });
    c.append(x);
  });
  b.append(out, c, fb); host.append(b);
}

/* a canvas that only animates while it is on the page and visible */
export function loop(canvas, draw) {
  let last = 0, shown = true, attached = false;
  new IntersectionObserver(es => (shown = es[0].isIntersecting)).observe(canvas);
  const frame = t => {
    if (canvas.isConnected) attached = true; else if (attached) return;
    const dt = Math.min(0.05, (t - last) / 1000 || 0.016); last = t;
    if (shown) draw(canvas.getContext("2d"), reduced() ? dt * 0.25 : dt, t / 1000);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
export function canvas(host, w, h, label) {
  const c = el("canvas", "cv"); c.width = w; c.height = h; c.setAttribute("role", "img"); c.setAttribute("aria-label", label); host.append(c); return c;
}
export { questionCard, toast };
