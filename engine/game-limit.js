/* Discovery Lab - game limit (Diego, 2026-12-14):
   each student gets 3 videogame plays per simulation per session. "Play again" uses one up.
   A play is counted on the click that starts a round. Stored in sessionStorage (this browser tab),
   keyed by the page, so another simulation has its own 3.
   New game? Give its start and replay buttons data-game-play, and load this script on the page. */
(() => {
  const MAX = 3;
  const PLAY = [
    "[data-game-play]",
    // shared modules: arcade, quest, conveyor, game kit
    ".arcade-launch .btn--signal", ".quest__launch .btn--signal", ".conv-launch .btn--signal",
    "#ar-again", "#qs-again", "#cv-again", "#gk-replay", '[data-m="play"]', ".eco-role",
    // games that live inside one simulation
    "#hh-play", "#hh-again", "#belt-play", "#belt-again", "#bonus-play", "#bal-play", "#bn-play",
    "#hp", "#nh-q-play", "#sep-c-play", "#gh-obby-play", "#msw-play", "#msw-again", "#tp-start", "#tp-again",
    "#lc-play", "#bc-again", "#fc-again", "#mn-start", "#mn-again", "#hp-start", "#hp-again", "#bt-start", "#bt-again",
    "#ec-start", "#kc-start", "#rh-start", "#ff-start", "#ff-again", "#ed-start", "#df-start", "#wd-start", "#rr-start",
    "#pq", "#ag", "#dgo", "#dag", "#fgPlay", "#fgAgain",
    '[data-a="play"]', '[data-a="again"]', '[data-act="play"]', '[data-act="again"]',
    ".cc-play", ".d-again", ".b-play", ".lv-play", ".lv-again", ".mc-play", ".sp-bonus__play", ".sp-bonus__again",
    ".cc-btn[data-play]",
  ];
  // Selectors too generic to apply everywhere: [part of the page path, selector]
  const LOCAL = [
    ["sim-orchard-market", "#again"], ["sim-timber-yard", "#again"], ["sim-cold-blooded-rangers", "#play"],
    ["chapter-6-computer-networks", "[data-p]"], ["sim-search-squad", "[data-p]"], ["sim-search-squad", "[data-a]"],
    ["sim-plant-animal-cell-city", "[data-again].cc-btn:not(.cc-btn--ghost)"],
  ];
  const path = location.pathname.replace(/[^/]*$/, "");
  const selector = PLAY.concat(LOCAL.filter(([p]) => path.includes(p)).map(([, s]) => s)).join(",");
  const KEY = "dl-plays:" + path;
  let memory = 0; // used if the browser blocks sessionStorage
  const used = () => { try { return Number(sessionStorage.getItem(KEY)) || 0; } catch { return memory; } };
  const add = () => { memory = used() + 1; try { sessionStorage.setItem(KEY, memory); } catch {} };

  function explain(button) {
    const es = (document.documentElement.lang || "en").startsWith("es");
    let note = button.parentElement.querySelector(":scope > .dl-game-limit");
    if (!note) {
      note = document.createElement("p");
      note.className = "dl-game-limit";
      note.setAttribute("role", "status");
      note.style.cssText = "flex-basis:100%;width:100%;margin:10px auto;padding:10px 14px;border-radius:10px;background:#ffd23f;color:#3a2a00;font-weight:800;text-align:center;";
      button.after(note);
    }
    note.textContent = es
      ? `Ya has jugado tus ${MAX} partidas en esta simulación. ¡Sigue con la actividad!`
      : `You've played your ${MAX} games for this simulation. Carry on with the activity!`;
    button.setAttribute("aria-disabled", "true");
    button.style.opacity = ".55";
  }

  // Capture phase on window: runs before the game's own click handler.
  window.addEventListener("click", (e) => {
    const button = e.target instanceof Element && e.target.closest(selector);
    if (!button || button.disabled) return;
    if (used() < MAX) return add();
    e.preventDefault();
    e.stopImmediatePropagation();
    explain(button);
  }, true);
})();
