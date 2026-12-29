/* ==========================================================================
   DISCOVERY LAB — NAVIGATION RENDERER

   data/subjects.json holds one tree. Every navigation page is a thin shell that
   says where it sits; this walks the tree and renders that node's children.
   Node ids are folder names, so the URL always mirrors the JSON exactly.

   Page contract:
     <div id="nav-root" data-path=""                      data-root="./"></div>
     <div id="nav-root" data-path="secondary"             data-root="../"></div>
     <div id="nav-root" data-path="secondary/us-pathway"  data-root="../../"></div>

   Adding a course or activity means editing subjects.json and running
   tools/build-nav.py. Navigation markup is never hand-written.
   ========================================================================== */

import { t, pl, getLang } from "./i18n.js?v=8";
import "./brandplus.js?v=9";
import "./weather.js?v=1";
import "./get-app.js?v=2";

const el = (tag, cls, text) => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
};

/* Count finished activities anywhere beneath a node. A tile should never
   promise more than actually exists. */
function liveCount(node) {
  if (node.type === "simulation") return node.status === "live" ? 1 : 0;
  // A "guide" is always available, the same standing as a finished simulation
  // (see tile()'s own live/walkable rules below) — it must count as live too,
  // or a module holding only a finished revision hub reads as "coming soon".
  if (node.type === "guide") return 1;
  if (node.linkLive) return node.linkCount || 0;
  return (node.children || []).reduce((n, c) => n + (c.hidden ? 0 : liveCount(c)), 0);
}
function totalCount(node) {
  if (node.type === "simulation") return 1;
  if (node.type === "guide") return 1;
  if (node.url && node.linkTotal != null) return node.linkTotal;
  return (node.children || []).reduce((n, c) => n + (c.hidden ? 0 : totalCount(c)), 0);
}

const PLURAL_KEY = { activity: "activities", question: "questions" };
const plural = (n, word) => t(n === 1 ? `count.${word}` : `count.${PLURAL_KEY[word]}`, { n });

function metaFor(node) {
  if (node.type === "simulation") {
    const es = getLang() === "es";
    const bits = [node.kind === "simulation-only" ? (es ? "SOLO SIMULACIÓN" : "SIMULATION-ONLY") : node.kind === "case-study" ? (es ? "ESTUDIO DE CASO" : "CASE STUDY") : null, node.activityId];
    if (node.questionCount) bits.push(plural(node.questionCount, "question"));
    if (node.minutes) bits.push(t("count.min", { n: node.minutes }));
    return bits.filter(Boolean).join(" · ");
  }
  if (node.type === "guide") return pl(node, "meta") || t("in-preparation");
  const live = liveCount(node), total = totalCount(node);
  const hasGame = !!node.featuredGame;
  if (live) return plural(live, "activity") + (total > live ? ` · ${t("count.coming", { n: total - live })}` : "") + (hasGame ? ` · ${t("learning-game")}` : "");
  if (hasGame) return total ? `${t("learning-video-game")} · ${plural(total, "activity")} ${t("coming")}` : t("learning-video-game");
  if (total) return total === 1 ? t("count.prep1") : t("count.prep", { n: total });
  if ((node.resources || []).length) return t("recommended-practice");
  return t("in-preparation");
}

/* Status drives the badge; href drives whether a tile is walkable. Kept
   separate on purpose — a course with nothing finished should still be
   browsable so a student can see what is coming. A course can be worth opening
   for its own featured game or recommended links even before any of its own
   units are built, so those count as walkable too. */

/* Default tile picture for a simulation with no photo/thumbnail (or a broken one):
   a themed gradient with a simple drawn glyph. External activities get a "portal" glyph. */
function defaultThumb(node) {
  const ext = node.kind === "external";
  const box = el("span", "tile__default");
  box.setAttribute("aria-hidden", "true");
  box.innerHTML = ext
    ? '<svg viewBox="0 0 64 64" width="64" height="64" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><circle cx="32" cy="32" r="22" stroke-dasharray="5 5"/><path d="M24 40l16-16M28 24h12v12"/></svg>'
    : '<svg viewBox="0 0 64 64" width="64" height="64" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M24 8h16M28 8v18L12 54a4 4 0 003.5 6h33a4 4 0 003.5-6L36 26V8"/><path d="M20 42h24"/></svg>';
  return box;
}
let photoCount = 0;
function tile(node, href, photo, root) {
  const hasExtras = !!node.featuredGame || (node.resources || []).length > 0;
  // A "guide" is a static reference page, not a graded activity with a status —
  // it is always available, the same way a finished simulation always is.
  const live = node.type === "simulation" ? node.status === "live"
    : node.type === "guide" ? true
    : (liveCount(node) > 0 || !!node.featuredGame || !!node.linkLive);
  const walkable = node.type === "simulation" ? node.status === "live"
    : node.type === "guide" ? true
    : ((node.children || []).length > 0 || hasExtras || !!node.url);

  const n = el(walkable && href ? "a" : "div", "tile");
  if (walkable && href) n.href = href; else n.setAttribute("aria-disabled", "true");
  if (node.theme) n.setAttribute("data-theme", node.theme);

  // A moving thumbnail of the activity's best moment — shown before you enter.
  // node.thumbnail is a filename inside the activity folder; derive its src from
  // the tile's own href (…/<id>/activity.html → …/<id>/<thumbnail>).
  if (photo) {
    const media = el("span", "tile__media tile__media--photo");
    const img = el("img", "tile__thumb");
    img.src = `${root}assets/tile-photos/${photo.file}`;
    img.alt = "";
    img.loading = "lazy"; img.decoding = "async"; img.width = 720; img.height = 480;
    if (photo.pan) img.dataset.pan = photo.pan;
    photoCount++; if (photoCount <= 6) { img.loading = "eager"; if (photoCount <= 3) img.fetchPriority = "high"; }
    const ready = () => img.classList.add("is-ready");
    if (img.complete && img.naturalWidth) ready(); else img.addEventListener("load", ready, { once: true });
    img.addEventListener("error", ready, { once: true });
    img.setAttribute("aria-hidden", "true");
    media.append(img);
    const who = /^unknown/i.test(photo.author || "") ? "" : (photo.author || "").slice(0, 38) + " · ";
    media.append(el("span", "tile__credit", `${getLang() === "es" ? "Foto" : "Photo"}: ${who}${photo.license}`));
    n.append(media);
  } else if (node.thumbnail && href) {
    const media = el("span", "tile__media");
    const img = el("img", "tile__thumb");
    img.src = href.replace(/[^/]*$/, node.thumbnail);
    img.alt = "";
    img.loading = "lazy";
    // brandplus.css fades thumbnails in from opacity 0 once .is-ready is set;
    // without this they stayed invisible (dark empty box).
    const ready = () => img.classList.add("is-ready");
    if (img.complete && img.naturalWidth) ready(); else img.addEventListener("load", ready, { once: true });
    img.addEventListener("error", () => { img.remove(); media.append(defaultThumb(node)); }, { once: true });
    img.setAttribute("aria-hidden", "true");
    media.append(img);
    n.append(media);
  } else {
    // No photo and no thumbnail: show a default picture, never a blank space.
    const media = el("span", "tile__media tile__media--default");
    media.append(defaultThumb(node));
    n.append(media);
  }

  n.append(el("span", `badge badge--${live ? "live" : "soon"}`, live ? t("badge.live") : t("badge.soon")));
  n.append(el("span", "tile__title", pl(node, "name")));
  const subtitle = pl(node, "subtitle");
  if (subtitle) n.append(el("span", "tile__sub", subtitle));
  const blurb = pl(node, "blurb");
  if (blurb) n.append(el("span", "tile__blurb", blurb));

  // Keyword snapshot — a few chips of what this branch contains, so a student
  // (or Mr Guevara) sees the shape of a term or module before opening it.
  const keywords = pl(node, "keywords");
  if (Array.isArray(keywords) && keywords.length) {
    const tags = el("span", "tile__tags");
    keywords.forEach(k => tags.append(el("span", "tag", k)));
    n.append(tags);
  }

  n.append(el("span", "tile__meta", metaFor(node)));
  if (node.kind === "case-study") { n.style.gridColumn = "1 / -1"; const media = n.querySelector(".tile__media"); if (media) Object.assign(media.style, { aspectRatio: "auto", height: "clamp(180px, 34vw, 360px)" }); }
  return n;
}

/* The two front doors: Primary and Secondary. Deliberately not the same
   component as a tile — this is the one choice every student makes first. */
function choice(node, href) {
  const walkable = (node.children || []).length > 0;
  const n = el(walkable ? "a" : "div", "choice");
  if (walkable) n.href = href; else n.setAttribute("aria-disabled", "true");
  if (node.theme) n.setAttribute("data-theme", node.theme);

  const mark = el("span", "choice__mark");
  mark.innerHTML = node.id === "primary"
    ? `<svg viewBox="0 0 48 48" aria-hidden="true">
         <circle cx="24" cy="24" r="15" fill="none" stroke="currentColor" stroke-width="2"/>
         <circle cx="24" cy="24" r="5" fill="currentColor"/>
         <g stroke="currentColor" stroke-width="2" stroke-linecap="round">
           <path d="M24 2v6M24 40v6M2 24h6M40 24h6M9 9l4 4M35 35l4 4M39 9l-4 4M13 35l-4 4"/>
         </g></svg>`
    : `<svg viewBox="0 0 48 48" aria-hidden="true">
         <path d="M6 34V14l18-8 18 8v20" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>
         <path d="M6 34l18 8 18-8" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>
         <path d="M24 22v20" fill="none" stroke="currentColor" stroke-width="2" opacity=".4"/>
         <circle cx="24" cy="18" r="4" fill="currentColor"/>
       </svg>`;
  n.append(mark);

  const body = el("span", "choice__body");
  body.append(el("span", "choice__title", pl(node, "name")));
  const subtitle = pl(node, "subtitle");
  if (subtitle) body.append(el("span", "choice__sub", subtitle));
  const blurb = pl(node, "blurb");
  if (blurb) body.append(el("span", "choice__blurb", blurb));
  body.append(el("span", "choice__meta", metaFor(node)));
  n.append(body);

  n.append(el("span", "choice__go", "→"));
  return n;
}

/* --- tree helpers -------------------------------------------------------- */
function walk(tree, ids) {
  const chain = [];
  let level = tree;
  for (const id of ids) {
    const found = (level || []).find(n => n.id === id);
    if (!found) return null;
    chain.push(found);
    level = found.children;
  }
  return chain;
}

function crumbs(chain, root, mount) {
  const nav = el("nav", "crumbs");
  nav.setAttribute("aria-label", t("breadcrumb"));
  const ol = el("ol", "crumbs__list");

  const home = el("li");
  const a = el("a", null, t("home")); a.href = root; home.append(a); ol.append(home);

  chain.forEach((node, i) => {
    const li = el("li");
    if (i < chain.length - 1) {
      const link = el("a", null, pl(node, "name"));
      link.href = "../".repeat(chain.length - 1 - i);
      li.append(link);
    } else {
      li.append(el("span", null, pl(node, "name")));
      li.setAttribute("aria-current", "page");
    }
    ol.append(li);
  });
  nav.append(ol);
  mount.before(nav);
}

function header(node, mount) {
  const head = el("header", "nav-title");
  head.append(el("p", "eyebrow", pl(node, "subtitle") || node.type));
  head.append(el("h1", null, pl(node, "name")));
  const blurb = pl(node, "blurb");
  if (blurb) head.append(el("p", "nav-title__blurb", blurb));
  mount.before(head);
  document.title = `${pl(node, "name")} — Discovery Lab`;
}

/* --- render -------------------------------------------------------------- */
let appData = null;
export async function mountNav(forcedIds) {
  const mount = document.getElementById("nav-root");
  if (!mount) return;

  let root = mount.dataset.root || "./";
  let ids = (mount.dataset.path || "").split("/").filter(Boolean);
  if (forcedIds) {   // in-place navigation: rebuild the page content without reloading the document
    ids = forcedIds;
    root = ids.length ? "../".repeat(ids.length) : "./";
    mount.dataset.path = ids.join("/");
    mount.dataset.root = root;
    document.querySelectorAll(".crumbs, .nav-title").forEach(x => x.remove());
    mount.replaceChildren();
    photoCount = 0;
    const hero = document.querySelector(".hero");
    if (hero) hero.hidden = ids.length > 0;
  }

  let data;
  let photos = {};
  // Instant paint: the site map and photo credits are cached for the session, so a page you open renders in the
  // same moment the script runs (no blank gap = no "blink"). A background fetch keeps the cache fresh.
  const KEY = "dl-nav-cache-v1";
  const fresh = async () => {
    const [d, ph] = await Promise.all([
      fetch(`${root}data/subjects.json`, { cache: "no-cache" }).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }),
      fetch(`${root}assets/tile-photos/credits.json`, { cache: "no-cache" }).then(r => r.json()).catch(() => ({}))
    ]);
    try { sessionStorage.setItem(KEY, JSON.stringify({ t: Date.now(), d, ph })); } catch { /* private mode */ }
    return { d, ph };
  };
  try {
    let cached = null;
    try { cached = JSON.parse(sessionStorage.getItem(KEY) || "null"); } catch { cached = null; }
    if (cached && cached.d && Date.now() - cached.t < 30 * 60 * 1000) {
      data = cached.d; photos = cached.ph || {};
      if (Date.now() - cached.t > 60 * 1000) fresh().catch(() => {});
    } else {
      const f = await fresh(); data = f.d; photos = f.ph;
    }
  } catch {
    mount.append(el("p", "nav-empty", t("site-index-error")));
    return;
  }

  appData = data;

  /* Home — the two front doors. */
  if (!ids.length) {
    const grid = el("div", "choice-grid");
    data.tree.forEach(node => grid.append(choice(node, `./${node.id}/`)));
    mount.append(grid);
    return;
  }

  const chain = walk(data.tree, ids);
  if (!chain) {
    mount.append(el("p", "nav-empty", t("page-not-found")));
    return;
  }

  const node = chain[chain.length - 1];
  document.documentElement.setAttribute("data-theme", node.theme || "earth");
  document.documentElement.setAttribute("data-age-band", node.ageBand || "secondary");

  crumbs(chain, root, mount);
  header(node, mount);

  renderFeaturedGame(node, mount);

  const children = (node.children || []).filter(c => !c.hidden);
  if (children.length) {
    const grid = el("div", "grid-tiles");
    children.forEach(child => {
      const href = child.url || (child.type === "simulation" ? `./${child.id}/activity.html` : `./${child.id}/`);
      grid.append(tile(child, href, photos[ids.concat(child.id).join("/")], root));
    });
    mount.append(grid);
  } else {
    mount.append(el("p", "nav-empty", getLang() === "es" ? "Próximamente." : "Coming soon."));
  }

  renderResources(node, mount);
}

/* The course's own learning video game — a gamified companion app Diego built
   (e.g. Kiwi & Cóndor for Spanish). One compact banner that sits above the unit
   tiles: cover art on one side, a short pitch and a play button on the other.
   Distinct from a marked Discovery Lab activity, and honest that it opens in a
   new tab and produces no evidence — so we never dress it up as one. */
function renderFeaturedGame(node, mount) {
  const g = node.featuredGame;
  if (!g || !g.url) return;

  const card = el("a", "feature-game");
  card.href = g.url;
  card.target = "_blank";
  card.rel = "noopener noreferrer";

  const glow = el("span", "feature-game__glow");
  glow.setAttribute("aria-hidden", "true");
  card.append(glow);

  // Cover art. thumbnail is a filename inside the course's own folder, which is
  // this very page, so it resolves relative to the current URL.
  if (g.thumbnail) {
    card.classList.add("feature-game--art");
    const art = el("span", "feature-game__art");
    const img = el("img", "feature-game__thumb");
    img.src = g.thumbnail;
    img.alt = "";
    img.loading = "lazy";
    img.setAttribute("aria-hidden", "true");
    art.append(img);
    card.append(art);
  }

  const body = el("div", "feature-game__body");
  if (g.kicker) {
    const k = el("p", "feature-game__kicker");
    k.append(el("span", "feature-game__badge", t("game.badge")));
    k.append(document.createTextNode(pl(g, "kicker")));
    body.append(k);
  }
  body.append(el("h2", "feature-game__title", pl(g, "title")));
  const tagline = pl(g, "tagline");
  if (tagline) body.append(el("p", "feature-game__tagline", tagline));
  const gblurb = pl(g, "blurb");
  if (gblurb) body.append(el("p", "feature-game__blurb", gblurb));

  const cta = el("span", "feature-game__cta btn");
  cta.append(el("span", null, pl(g, "cta") || t("game.cta")));
  const arrow = el("span", "feature-game__cta-arrow");
  arrow.textContent = "↗";
  arrow.setAttribute("aria-hidden", "true");
  cta.append(arrow);
  body.append(cta);

  body.append(el("p", "feature-game__note", t("game-note")));
  card.append(el("span", "sr-only", t("opens-new-tab")));

  card.append(body);
  mount.append(card);
}

/* Third-party simulations Diego recommends. Kept visually distinct from his own
   activities on purpose: these open elsewhere, are not marked, and produce no
   learning evidence. A student must never confuse the two. */
function renderResources(node, mount) {
  const items = node.resources || [];
  if (!items.length) return;

  const sec = el("section", "extras");
  const head = el("div", "extras__head");
  head.append(el("p", "eyebrow", t("also-recommended")));
  head.append(el("h2", "extras__title", t("more-practice")));
  head.append(el("p", "extras__note", t("external-note")));
  sec.append(head);

  const grid = el("div", "extras__grid");
  items.forEach(r => {
    const card = el("a", "extra");
    card.href = r.url;
    card.target = "_blank";
    card.rel = "noopener noreferrer";

    const top = el("div", "extra__top");
    top.append(el("span", "extra__source", pl(r, "source") || t("external")));
    const out = el("span", "extra__out");
    out.textContent = "↗";
    out.setAttribute("aria-hidden", "true");
    top.append(out);
    card.append(top);

    card.append(el("h3", "extra__title", pl(r, "title")));
    const practises = pl(r, "practises");
    if (practises) {
      const p = el("p", "extra__line");
      p.append(el("span", "extra__label", t("you-do")));
      p.append(document.createTextNode(practises));
      card.append(p);
    }
    const teaches = pl(r, "teaches");
    if (teaches) {
      const p = el("p", "extra__line");
      p.append(el("span", "extra__label", t("you-learn")));
      p.append(document.createTextNode(teaches));
      card.append(p);
    }
    card.append(el("span", "sr-only", t("opens-new-tab")));
    grid.append(card);
  });
  sec.append(grid);
  mount.append(sec);
}

mountNav().then(() => { if (window.dlEnhance) window.dlEnhance(); });

/* --- In-place navigation ------------------------------------------------------------------------------------------
   Moving between Discovery Lab pages never reloads the document: the header, background and weather chip stay exactly
   where they are, the old content eases away, and the next page's content builds in. No reload = no flash.
   Anything that is not a navigation page (activities, guides, About, external links) navigates normally. */
let routing = false;
const calmNow = () => {
  const m = document.documentElement.getAttribute("data-reduced-motion");
  return m === "on" || (m !== "off" && window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
};
function idsFor(url) {
  const mount = document.getElementById("nav-root");
  if (!mount || !appData) return null;
  const base = new URL(mount.dataset.root || "./", location.href);
  if (url.origin !== location.origin || !url.href.startsWith(base.href)) return null;
  const rest = url.pathname.slice(base.pathname.length).replace(/index\.html$/, "").replace(/\/+$/, "");
  const ids = rest.split("/").filter(Boolean);
  if (!ids.length) return document.querySelector(".hero") ? ids : null;   // home needs its hero element
  const chain = walk(appData.tree, ids);
  if (!chain) return null;
  const last = chain[chain.length - 1];
  if (last.type === "simulation" || last.type === "guide" || last.url) return null;
  return ids;
}
async function swap(ids, push, url) {
  const root = document.documentElement;
  if (routing) return;
  routing = true;
  if (!calmNow()) { root.classList.add("bp-leaving"); await new Promise(r => setTimeout(r, 260)); }
  if (push) history.pushState({ dl: 1 }, "", url);
  await mountNav(ids);
  window.scrollTo(0, 0);
  root.classList.remove("bp-leaving");
  if (window.dlEnhance) window.dlEnhance();
  const h1 = document.querySelector(".nav-title h1");
  if (h1) { h1.setAttribute("tabindex", "-1"); h1.focus({ preventScroll: true }); }
  routing = false;
}
window.dlRoute = function (a, e) {
  const url = new URL(a.href);
  const ids = idsFor(url);
  if (!ids) return false;
  e.preventDefault();
  swap(ids, true, url.href);
  return true;
};
window.addEventListener("popstate", () => {
  const ids = idsFor(new URL(location.href));
  if (ids) swap(ids, false); else location.reload();
});

/* Analytics: GoatCounter (no cookies, no personal data). Loads once per page. */
(function(){if(window.__dlGC||location.protocol==='file:')return;window.__dlGC=1;var s=document.createElement('script');s.async=true;s.setAttribute('data-goatcounter','https://morehumaned.goatcounter.com/count');s.src='https://gc.zgo.at/count.js';(document.head||document.documentElement).appendChild(s);})();
