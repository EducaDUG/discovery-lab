/* Breeding Centre: choose a panda pair, count how varied the cubs are. Bonus: Race to the Egg. */
import { L, T, C, loadThree, makeStage, labSet, hud, h, button, choice, row, std, mesh, tag, sfx, photoNotes, creditsHTML, miniGame } from "../../../../../../../../engine/lab-kit.js?v=1";
import { worldSet } from "../../../../../../../../engine/lab-world.js?v=5";

/* two gene copies for three features (ears, patch, immunity) */
const MUMS = { mei: { name: "Mei", g: ["AA", "BB", "Cc"], family: 1 }, lin: { name: "Lin", g: ["aa", "Bb", "CC"], family: 2 } };
const DADS = { bo: { name: "Bo (Mei)", g: ["AA", "BB", "Cc"], family: 1 }, tai: { name: "Tai", g: ["Aa", "bb", "cc"], family: 3 }, kun: { name: "Kun", g: ["Aa", "Bb", "Cc"], family: 4 } };

export function orient(host) {
  host.innerHTML = `<svg viewBox="0 0 320 100" style="width:100%;height:auto" role="img" aria-label="${L("A sperm and an egg join to make a new individual", "Un espermatozoide y un óvulo se unen y forman un nuevo individuo")}">
  <circle cx="66" cy="50" r="30" fill="#ffd1e8"/><circle cx="66" cy="50" r="10" fill="#ffb02e"/><ellipse cx="140" cy="50" rx="14" ry="9" fill="#35a7ff"/><path d="M154 50q10-12 20 0t20 0" fill="none" stroke="#35a7ff" stroke-width="3"/><path d="M204 50h34m-10-8 10 8-10 8" fill="none" stroke="currentColor" stroke-width="4"/><circle cx="274" cy="50" r="30" fill="#ffd1e8"/><circle cx="265" cy="50" r="10" fill="#ffb02e"/><circle cx="283" cy="50" r="10" fill="#35a7ff"/></svg>`;
}
export function observation(host, sim) {
  photoNotes(host, sim, [
    { id: "panda", src: "photos/panda.jpg", alt: L("Panda cub", "Cría de panda"), note: L("A panda cub. Very few are born each year.", "Una cría de panda. Nacen muy pocas cada año.") },
    { id: "turtle", src: "photos/turtle.jpg", alt: L("Turtle hatchlings", "Crías de tortuga"), note: L("Many hatchlings from one nest, not all identical.", "Muchas crías de un nido, no todas idénticas.") },
    { id: "orangutan", src: "photos/orangutan.jpg", alt: L("Orangutan and baby", "Orangután con su cría"), note: L("A mother and baby: alike, but not a copy.", "Madre y cría: parecidas, pero no copia.") },
  ], creditsHTML([[L("Panda cub", "Cría de panda"), "Sheilalau", L("Public domain", "Dominio público"), ""], [L("Turtle hatchlings", "Crías de tortuga"), "U.S. Fish and Wildlife Service", L("Public domain", "Dominio público"), ""], [L("Orangutans", "Orangutanes"), "DreamingKoala", "CC BY-SA 4.0", "https://creativecommons.org/licenses/by-sa/4.0/"]]));
}
export function investigate(host, sim) {
  host.innerHTML = ""; const s = sim.state; s.pairs = s.pairs || [];
  let mum = "mei", dad = "bo", cubs = [], stage = null, t0 = 1;
  const ui = hud(host, { store: s, save: () => sim.saveState(), ranks: [L("Keeper", "Cuidador"), L("Vet", "Veterinario"), L("Geneticist", "Genetista"), L("Species Saver", "Salvador de especies")],
    missions: [["two", L("Try 2 pairs", "Prueba 2 parejas")], ["kin", L("Test a related pair", "Prueba parientes")], ["best", L("Get 5 kinds of cub", "Logra 5 tipos de cría")]] });
  const kc = ui.chip(L("Kinds of cub", "Tipos de cría"));
  const kinds = () => new Set(cubs.map(c => c.join(""))).size;
  ui.dock.append(
    choice(L("1. Mother", "1. Madre"), Object.entries(MUMS).map(([i, v]) => [i, v.name]), mum, v => { mum = v; cubs = []; }),
    choice(L("2. Father (Bo is Mei's brother)", "2. Padre (Bo es hermano de Mei)"), Object.entries(DADS).map(([i, v]) => [i, v.name.replace(" (Mei)", "")]), dad, v => { dad = v; cubs = []; }),
    row(L("3. Breed", "3. Cría"), button(L("Raise 8 cubs", "Criar 8 crías"), breed, "go")));
  function breed() {
    const m = MUMS[mum], d = DADS[dad], pickOne = x => x[Math.random() < .5 ? 0 : 1];
    cubs = [...Array(8)].map(() => [0, 1, 2].map(i => [pickOne(m.g[i]), pickOne(d.g[i])].sort().join(""))); t0 = 0; sfx("win");
    const related = m.family === d.family, n = kinds();
    sim.recordTrial({ mum: m.name, dad: d.name.replace(" (Mei)", ""), kin: related ? L("yes", "sí") : "no", cubs: 8, kinds: n });
    s.pairs.push(mum + dad); if (new Set(s.pairs).size >= 2) ui.done("two"); if (related) ui.done("kin"); if (n >= 5) ui.done("best"); sim.saveState();
    ui.msg(L(`${n} different kinds among 8 cubs. Each cub got one gene copy from each parent.`, `${n} tipos distintos entre 8 crías. Cada una recibió una copia de gen de cada progenitor.`) + (related ? " " + L("Relatives share genes, so there is less to mix.", "Los parientes comparten genes: hay menos que mezclar.") : ""), "good");
  }
  const clock = setInterval(() => { if (!ui.root.isConnected) return clearInterval(clock); kc.set(cubs.length ? kinds() : "-"); }, 150);
  ui.msg(L("Choose a pair, then raise their cubs. Ears, eye patches and scarf colour show the genes.", "Elige una pareja y cría sus cachorros. Las orejas, los parches y el color del pañuelo muestran los genes."));
  loadThree().then(() => {
    stage = makeStage(ui.view, { cam: { theta: .1, phi: 1.05, dist: 7, target: [0, .7, 0] }, limits: { minDist: 4, maxDist: 12 } });
    if (!stage) return; worldSet(stage, { theme: "meadow", radius: 3.6, top: 0x2f6b45 });
    const panda = () => {
      const g = new T.Group(), white = std(0xf4f6f8, .8), dark = std(0x1a1d24, .7);
      const body = mesh(new T.SphereGeometry(.3, 24, 18), white, 0, .3, 0), head = mesh(new T.SphereGeometry(.22, 24, 18), white, 0, .66, .06);
      const ears = [-.16, .16].map(x => mesh(new T.SphereGeometry(.09, 16, 12), dark, x, .84, .06));
      const eyes = [-.09, .09].map(x => mesh(new T.SphereGeometry(.06, 16, 12), dark, x, .69, .235));
      [-.09, .09].forEach(x => g.add(mesh(new T.SphereGeometry(.018, 10, 8), white, x, .695, .3, false))); g.add(mesh(new T.SphereGeometry(.035, 12, 10), dark, 0, .61, .275));
      const scarf = mesh(new T.TorusGeometry(.2, .04, 10, 28), std(0x35d0ff, .5), 0, .5, .03); scarf.rotation.x = Math.PI / 2;
      g.add(body, head, ...ears, ...eyes, scarf); g.userData = { ears, eyes, scarf }; stage.scene.add(g); return g;
    };
    /* 0, 1 or 2 capital copies each look different, so every kind counted can be seen */
    const caps = x => (x[0] < "a" ? 1 : 0) + (x[1] < "a" ? 1 : 0);
    const look = (g, genes) => { g.userData.ears.forEach(e => e.scale.setScalar([.6, 1.1, 1.6][caps(genes[0])])); g.userData.eyes.forEach(e => e.scale.setScalar([.65, 1, 1.35][caps(genes[1])])); g.userData.scarf.material.color.copy(C([0xff5468, 0xffd54a, 0x2bf0a0][caps(genes[2])])); };
    const parents = [panda(), panda()]; parents.forEach((p, i) => { p.position.set(i ? 1.1 : -1.1, .05, -1.2); p.scale.setScalar(1.35); });
    const kids = [...Array(8)].map(panda); kids.forEach((p, i) => p.position.set(-1.8 + (i % 4) * 1.2, .05, .2 + Math.floor(i / 4) * 1));
    const l1 = tag(L("mother", "madre"), "#ffd1e8", .75), l2 = tag(L("father", "padre"), "#bfe3ff", .75); l1.position.set(-1.1, 1.6, -1.2); l2.position.set(1.1, 1.6, -1.2); stage.scene.add(l1, l2);
    stage.onFrame.push((dt, t) => {
      look(parents[0], MUMS[mum].g); look(parents[1], DADS[dad].g); t0 = Math.min(1, t0 + dt * .8);
      kids.forEach((p, i) => { p.visible = !!cubs.length && t0 > i * .09; if (cubs.length) look(p, cubs[i]); p.scale.setScalar(.85); p.position.y = .05 + Math.abs(Math.sin(t * 3 + i)) * .08; });
    });
  });
  const bonus = h("div"); bonus.style.marginTop = "var(--sp-5)"; host.append(bonus); raceToEgg(bonus);
}
/* Bonus: steer one sperm up the oviduct, around mucus, to the egg. */
function raceToEgg(host) {
  miniGame(host, {
    title: L("Race to the Egg", "Carrera hacia el óvulo"), how: L("Steer with Up and Down (or tap above or below) around the mucus and reach the egg.", "Dirige con Arriba y Abajo (o toca arriba o abajo), esquiva el moco y llega al óvulo."),
    keys: [["ArrowUp", "▲"], ["ArrowDown", "▼"]],
    make(api) {
      let y = .5, ty = .5, blobs = [], next = 0, prog = 0, H = 1, t = 0;
      return {
        key(k) { ty = Math.max(.08, Math.min(.92, ty + (k === "ArrowUp" ? -.17 : .17))); },
        tap(px, py) { this.key(py < H / 2 ? "ArrowUp" : "ArrowDown"); },
        step(dt, w, hh) {
          H = hh; t += dt; y += (ty - y) * Math.min(1, dt * 8); next -= dt; prog += dt / 14;
          if (next <= 0) { next = .9; blobs.push({ x: 1.1, y: .1 + Math.random() * .8 }); }
          blobs.forEach(b => { b.x -= dt * .32; if (!b.hit && Math.abs(b.x - .2) < .05 && Math.abs(b.y - y) < .1) { b.hit = true; prog = Math.max(0, prog - .15); api.bad(L("Slowed by mucus. Very few sperm ever reach the egg.", "Frenado por el moco. Muy pocos espermatozoides llegan al óvulo.")); } });
          blobs = blobs.filter(b => b.x > -.1);
          if (prog >= 1) { prog = 0; blobs = []; api.good(L("Fertilisation: one sperm joins the egg in the oviduct.", "Fecundación: un espermatozoide se une al óvulo en el oviducto."), 30); }
        },
        draw(g, w, hh) {
          g.fillStyle = "#3a1c3f"; g.fillRect(0, 0, w, hh); g.fillStyle = "rgba(180,240,220,.5)"; blobs.forEach(b => { g.beginPath(); g.arc(b.x * w, b.y * hh, hh * .07, 0, 7); g.fill(); });
          const x = w * .2; g.fillStyle = "#bfe3ff"; g.beginPath(); g.ellipse(x, y * hh, 14, 9, 0, 0, 7); g.fill(); g.strokeStyle = "#bfe3ff"; g.lineWidth = 3; g.beginPath(); for (let i = 0; i < 40; i++) g.lineTo(x - 12 - i, y * hh + Math.sin(t * 16 + i * .4) * i * .18); g.stroke();
          const ex = w * (1.08 - prog * .14 - (prog > .8 ? (prog - .8) * 2.6 : 0)); g.fillStyle = "#ffd1e8"; g.beginPath(); g.arc(ex, hh * .5, hh * .2, 0, 7); g.fill(); g.fillStyle = "#ffd54a"; g.fillRect(20, 10, (w - 40) * prog, 6);
        },
      };
    },
  });
}
