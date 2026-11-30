/* Two hyper-real 3D bonus games for Search Squad (vendored Three.js, ACES, soft shadows, PBR + env reflections).
   Game state runs on setInterval / wall-clock; requestAnimationFrame only draws. No fail state, silent, keyboard + touch routes. */
export function mountGames(box, K) {
  const { L, shuffle, reduced, loadThree, SNAQ, fallback } = K;
  const DUR = 120, TCOL = ["#3ee0c8", "#ffc46b", "#ff7ab8"];
  const hasGL = () => { try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); } catch (e) { return false; } };

  /* ---------------- shared 3D kit ---------------- */
  async function kit(host) {
    await loadThree(); const THREE = window.THREE;
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(Math.max(devicePixelRatio || 1, 1.5), 2)); renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    host.append(renderer.domElement);
    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(45, 16 / 9, .1, 400);
    const C = h => new THREE.Color(h).convertSRGBToLinear();
    const M = (hex, o) => new THREE.MeshStandardMaterial(Object.assign({ color: C(hex), roughness: .45, metalness: .2 }, o || {}));
    const E = (hex, k = 1) => M(hex, { emissive: C(hex), emissiveIntensity: k, roughness: .4 });
    try { const es = new THREE.Scene(); es.background = new THREE.Color(0x1d1030);
      [[0,9,0,16,.5,16,0xffffff,1.6],[-14,4,2,.5,7,12,0x3ee0c8,2.2],[14,4,2,.5,7,12,0xffb070,2.4],[0,3,-14,16,6,.5,0xff7ab8,1.4]].forEach(p => { const m = new THREE.Mesh(new THREE.BoxGeometry(p[3], p[4], p[5]), new THREE.MeshBasicMaterial({ color: new THREE.Color(p[6]).multiplyScalar(p[7]) })); m.position.set(p[0], p[1], p[2]); es.add(m); });
      const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(es, .04).texture; pm.dispose(); } catch (e) {}
    const tex = (w, h, draw) => { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h); const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return t; };
    const wrap = (g, t, mw) => { const ws = t.split(" "), ls = []; let cur = ""; ws.forEach(x => { const tt = cur ? cur + " " + x : x; if (g.measureText(tt).width > mw && cur) { ls.push(cur); cur = x; } else cur = tt; }); ls.push(cur); return ls; };
    const labelTex = (txt, w, h, col, fs = 64) => tex(w, h, (g) => { g.fillStyle = "rgba(10,14,30,.94)"; g.beginPath(); g.roundRect ? g.roundRect(6, 6, w - 12, h - 12, 34) : g.rect(6, 6, w - 12, h - 12); g.fill(); g.lineWidth = 9; g.strokeStyle = col; g.stroke();
      let f = fs, ls; do { g.font = `900 ${f}px system-ui,sans-serif`; ls = wrap(g, txt, w - 60); f -= 4; } while ((ls.length * f * 1.2 > h - 36 || ls.some(l => g.measureText(l).width > w - 50)) && f > 18);
      g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle"; ls.forEach((l, i) => g.fillText(l, w / 2, h / 2 + (i - (ls.length - 1) / 2) * f * 1.2 + 2)); });
    const halo = tex(128, 128, (g) => { const gr = g.createRadialGradient(64, 64, 2, 64, 64, 64); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(.4, "rgba(255,255,255,.3)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); });
    const sprite = (hex, s) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: halo, color: C(hex), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); sp.scale.set(s, s, 1); return sp; };
    const N = 260, pPos = new Float32Array(N * 3).fill(-80), pCol = new Float32Array(N * 3), pVel = new Float32Array(N * 3), pLife = new Float32Array(N); let pi = 0;
    const pGeo = new THREE.BufferGeometry(); pGeo.setAttribute("position", new THREE.BufferAttribute(pPos, 3)); pGeo.setAttribute("color", new THREE.BufferAttribute(pCol, 3));
    const pts = new THREE.Points(pGeo, new THREE.PointsMaterial({ size: .22, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); pts.frustumCulled = false; scene.add(pts);
    const emit = (x, y, z, hex, n, sp = 6) => { if (reduced()) n = Math.ceil(n / 4); const c = C(hex); for (let k = 0; k < n; k++) { const i = pi++ % N; pPos.set([x, y, z], i * 3); pCol.set([c.r, c.g, c.b], i * 3); pVel.set([(Math.random() - .5) * sp, Math.random() * sp * .8 + 1, (Math.random() - .5) * sp], i * 3); pLife[i] = 1; } };
    const stepP = dt => { for (let i = 0; i < N; i++) { if (pLife[i] <= 0) continue; pLife[i] -= dt * 1.2; pVel[i*3+1] -= 6 * dt; pPos[i*3] += pVel[i*3] * dt; pPos[i*3+1] += pVel[i*3+1] * dt; pPos[i*3+2] += pVel[i*3+2] * dt; if (pLife[i] <= 0) pPos[i*3+1] = -80; } pGeo.attributes.position.needsUpdate = true; pGeo.attributes.color.needsUpdate = true; };
    const resize = () => { const w = host.clientWidth, h = host.clientHeight; if (w < 2 || h < 2) return; renderer.setSize(w, h, false); renderer.domElement.style.width = "100%"; renderer.domElement.style.height = "100%"; camera.aspect = w / h; camera.updateProjectionMatrix(); };
    new ResizeObserver(resize).observe(host); resize();
    const spiderBot = (scale = 1) => { const g = new THREE.Group(), legs = [];
      const body = new THREE.Mesh(new THREE.SphereGeometry(.55, 28, 18), new THREE.MeshPhysicalMaterial({ color: C(0x6a3cff), roughness: .25, metalness: .3, clearcoat: 1, clearcoatRoughness: .1, emissive: C(0x4a22c8), emissiveIntensity: .55 })); body.scale.set(1, .78, 1.25); body.castShadow = true; g.add(body);
      const head = new THREE.Mesh(new THREE.SphereGeometry(.34, 20, 14), new THREE.MeshPhysicalMaterial({ color: C(0xb08cff), roughness: .2, clearcoat: 1, emissive: C(0x7a4cff), emissiveIntensity: .5 })); head.position.z = .78; head.castShadow = true; g.add(head);
      [-1, 1].forEach(s => { const e = new THREE.Mesh(new THREE.SphereGeometry(.1, 10, 10), E(0xffffff, 2)); e.position.set(s * .16, .1, 1.04); g.add(e); const f = new THREE.Mesh(new THREE.SphereGeometry(.05, 8, 8), M(0x111111)); f.position.set(s * .16, .1, 1.13); g.add(f); });
      for (let k = 0; k < 8; k++) { const side = k < 4 ? -1 : 1, idx = k % 4, lg = new THREE.Group(), up = new THREE.Mesh(new THREE.CylinderGeometry(.045, .045, .95, 8), M(0x1c1238, { metalness: .6, roughness: .3 })); up.rotation.z = side * 1.0; up.position.x = side * .45; lg.add(up);
        const lo = new THREE.Mesh(new THREE.CylinderGeometry(.04, .03, .85, 8), M(0x1c1238, { metalness: .6, roughness: .3 })); lo.rotation.z = -side * .25; lo.position.set(side * 1.0, -.35, 0); lg.add(lo); lg.position.z = (idx - 1.5) * .3; lg.rotation.y = (idx - 1.5) * .38 * side; g.add(lg); legs.push(lg); }
      const glow = sprite(0xa97bff, 3.2); glow.position.y = .3; g.add(glow); g.scale.setScalar(scale); g.userData.legs = legs; return g; };
    return { THREE, renderer, scene, camera, C, M, E, tex, labelTex, sprite, emit, stepP, spiderBot, halo };
  }

  /* ---------------- HUD shell ---------------- */
  const hud = (title) => `<div class="hop gm"><div class="hop__top"><span data-t>2:00</span><span data-sc>0 ★</span><span data-st></span></div><div class="sn__q" data-q></div>
    <div class="gm__stage" role="img" aria-label="${title}"><div class="gm__fl"></div></div><div class="gm__pad" data-pad></div><div class="hop__fb" role="status">&nbsp;</div></div>`;
  const results = (st, again) => { box.innerHTML = `<div class="hop hop--launch"><div><h3>${L("Round complete!", "¡Ronda completa!")}</h3><p>${L(`Score ${st.score} · ${st.hits}/${st.tot} right · best streak ${st.best}`, `Puntos ${st.score} · ${st.hits}/${st.tot} correctas · mejor racha ${st.best}`)}</p>${st.missed.size ? `<p class="gear__cr">${L("To revisit: ", "Para repasar: ")}${[...st.missed].join(" · ")}</p>` : ""}</div>
      <div class="hop__acts"><button class="ar-go" data-a style="--c:#ffd98a">${L("Play again", "Jugar otra vez")}</button><button class="ar-go ar-go--ghost" data-m>${L("Pick a game", "Elegir juego")}</button></div></div>`;
    box.querySelector("[data-a]").addEventListener("click", again); box.querySelector("[data-m]").addEventListener("click", launch); };
  const flash = (stage, ok) => { if (reduced()) return; const f = stage.querySelector(".gm__fl"); f.className = "gm__fl"; void f.offsetWidth; f.className = "gm__fl " + (ok ? "good" : "bad"); };
  const newQ = deckRef => { if (!deckRef.d.length) deckRef.d = shuffle(SNAQ.map((_, i) => i), Date.now() & 0xffffff); const c = SNAQ[deckRef.d.pop()]; return { c, opts: shuffle([0, 1, 2], (Date.now() >> 2) & 0xffff).map(i => ({ ok: i === 0, txt: c.o[i]() })) }; };

  /* ================= GAME 1: SPIDER SNAKE (3D web arena) ================= */
  async function playSnake() {
    const COLS = 18, ROWS = 11, TW = 4, TICK = 150;
    box.innerHTML = hud(L("Spider Snake 3D arena", "Arena 3D Serpiente Araña")); const stage = box.querySelector(".gm__stage"), pad = box.querySelector("[data-pad]"), fb = box.querySelector(".hop__fb"), $q = s => box.querySelector(s);
    pad.innerHTML = `<button type="button" data-d="0,-1" aria-label="${L("Up", "Arriba")}">▲</button><button type="button" data-d="-1,0" aria-label="${L("Left", "Izquierda")}">◀</button><button type="button" data-d="1,0" aria-label="${L("Right", "Derecha")}">▶</button><button type="button" data-d="0,1" aria-label="${L("Down", "Abajo")}">▼</button>`;
    const say = (t, k) => { fb.textContent = t; fb.className = "hop__fb " + (k || ""); };
    let k; try { k = await kit(stage); } catch (e) { fallback(box); return; }
    const { THREE, renderer, scene, camera, C, M, E, tex, labelTex, sprite, emit, stepP, spiderBot } = k;
    const CX = x => x - COLS / 2 + .5, CZ = y => y - ROWS / 2 + .5;
    scene.background = new THREE.Color(0x0e0818); scene.fog = new THREE.FogExp2(0x140c22, .028);
    scene.add(new THREE.HemisphereLight(0xffd9a8, 0x2a1540, .6));
    const sun = new THREE.DirectionalLight(0xffeedd, 1.5); sun.position.set(-6, 14, 8); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 10, bottom: -10, near: 1, far: 40 }); sun.shadow.bias = -.0005; scene.add(sun);
    const pl1 = new THREE.PointLight(0x3ee0c8, 1.6, 26); pl1.position.set(-10, 4, 2); scene.add(pl1); const pl2 = new THREE.PointLight(0xff7ab8, 1.4, 26); pl2.position.set(10, 4, 2); scene.add(pl2);
    const gridTex = tex(COLS * 64, ROWS * 64, (g, w, h) => { g.fillStyle = "#150d24"; g.fillRect(0, 0, w, h); g.strokeStyle = "rgba(62,224,200,.55)"; g.lineWidth = 2; for (let x = 0; x <= COLS; x++) { g.beginPath(); g.moveTo(x * 64, 0); g.lineTo(x * 64, h); g.stroke(); } for (let y = 0; y <= ROWS; y++) { g.beginPath(); g.moveTo(0, y * 64); g.lineTo(w, y * 64); g.stroke(); }
      g.fillStyle = "rgba(255,196,107,.45)"; for (let x = 0; x < COLS; x++) for (let y = 0; y < ROWS; y++) g.fillRect(x * 64 + 30, y * 64 + 30, 4, 4); });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(COLS, ROWS), new THREE.MeshPhysicalMaterial({ map: gridTex, roughness: .22, metalness: .55, clearcoat: .6, emissive: C(0xffffff), emissiveMap: gridTex, emissiveIntensity: .35 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
    const under = new THREE.Mesh(new THREE.PlaneGeometry(120, 80), M(0x120a1e, { roughness: .3, metalness: .6 })); under.rotation.x = -Math.PI / 2; under.position.y = -.05; scene.add(under);
    [[0, -ROWS / 2 - .15, COLS + .6, .3], [0, ROWS / 2 + .15, COLS + .6, .3]].forEach(([x, z, w, d]) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, .35, d), E(0xffb347, .8)); b.position.set(x, .15, z); scene.add(b); });
    [[-COLS / 2 - .15, 0], [COLS / 2 + .15, 0]].forEach(([x, z]) => { const b = new THREE.Mesh(new THREE.BoxGeometry(.3, .35, ROWS + .3), E(0xffb347, .8)); b.position.set(x, .15, z); scene.add(b); });
    const holo = []; for (let i = 0; i < 6; i++) { const w = 4 + (i % 3), pg = new THREE.Mesh(new THREE.PlaneGeometry(w, w * .62), new THREE.MeshBasicMaterial({ map: labelTex(["🔍","www","AND","OR","★","#1"][i], 256, 160, TCOL[i % 3], 90), transparent: true, opacity: .55, side: THREE.DoubleSide })); pg.position.set((i - 2.5) * 6.2, 4 + (i % 2) * 2.2, -ROWS / 2 - 5 - (i % 3)); pg.userData = { by: pg.position.y, ph: i * 1.3 }; scene.add(pg); holo.push(pg); }
    const head = spiderBot(.85); scene.add(head); const segs = [];
    const segGeo = new THREE.SphereGeometry(.34, 18, 12), tiles = []; const tileG = new THREE.Group(); scene.add(tileG);
    const st = { score: 0, hits: 0, tot: 0, best: 0, streak: 0, missed: new Set() }, deck = { d: [] };
    let snake = [[5, 5], [4, 5], [3, 5]], prev = snake.map(s => s.slice()), dir = [1, 0], nxt = [1, 0], grow = 0, lastTick = performance.now(), round = null, shake = 0, left = DUR, alive = true;
    function buildTiles() { tileG.clear(); tiles.length = 0; const q = newQ(deck); round = { c: q.c, tiles: [] }; let guard = 0;
      while (round.tiles.length < 3 && guard++ < 300) { const x = Math.floor(Math.random() * (COLS - TW + 1)), y = 1 + Math.floor(Math.random() * (ROWS - 2)), hx = snake[0][0], hy = snake[0][1];
        if (Math.abs(x + 1.5 - hx) < 4 && Math.abs(y - hy) < 2) continue; if (round.tiles.some(t => Math.abs(t.y - y) < 2 && x < t.x + TW + 1 && t.x < x + TW + 1)) continue; const o = q.opts[round.tiles.length]; round.tiles.push({ x, y, ok: o.ok, txt: o.txt, c: TCOL[round.tiles.length] }); }
      round.tiles.forEach(t => { const g = new THREE.Group(); g.position.set(CX(t.x) + (TW - 1) / 2, .3, CZ(t.y)); const col = parseInt(t.c.slice(1), 16);
        const slab = new THREE.Mesh(new THREE.BoxGeometry(TW - .2, .4, .8), new THREE.MeshPhysicalMaterial({ color: C(0x141a30), roughness: .15, metalness: .5, clearcoat: 1, emissive: C(col), emissiveIntensity: .25 })); slab.castShadow = slab.receiveShadow = true; g.add(slab);
        const edge = new THREE.Mesh(new THREE.BoxGeometry(TW - .05, .08, .95), E(col, 2)); edge.position.y = -.2; g.add(edge);
        const top = new THREE.Mesh(new THREE.PlaneGeometry(TW - .4, .7), new THREE.MeshBasicMaterial({ map: labelTex(t.txt, 512, 90, t.c, 60), transparent: true })); top.rotation.x = -Math.PI / 2; top.position.y = .22; g.add(top);
        const beam = new THREE.Mesh(new THREE.CylinderGeometry(.9, 1.4, 3.2, 20, 1, true), new THREE.MeshBasicMaterial({ color: C(col), transparent: true, opacity: .1, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); beam.position.y = 1.6; g.add(beam);
        const hs = sprite(col, 5); hs.position.y = .1; g.add(hs); g.userData = { born: performance.now(), ph: Math.random() * 6 }; g.scale.setScalar(.01); tileG.add(g); tiles.push(g); });
      $q("[data-q]").textContent = "❓ " + q.c.q(); }
    function eat(t) { st.tot++; const wp = [CX(t.x) + (TW - 1) / 2, .6, CZ(t.y)];
      if (t.ok) { st.hits++; st.streak++; st.best = Math.max(st.best, st.streak); st.score += 10 + Math.min(st.streak, 5) * 2; grow += 3; say("✓ " + round.c.h(), "good"); emit(wp[0], wp[1], wp[2], 0x3ee0c8, 60, 9); emit(wp[0], wp[1], wp[2], 0xffc46b, 30, 6); flash(stage, true); }
      else { st.streak = 0; st.missed.add(round.c.q()); const ok = round.tiles.find(x => x.ok); say(L("The answer was ", "La respuesta era ") + ok.txt + " · " + round.c.h(), "bad"); emit(wp[0], wp[1], wp[2], 0xff7a7a, 36, 7); flash(stage, false); if (!reduced()) shake = 1; }
      $q("[data-sc]").textContent = st.score + " ★"; $q("[data-st]").textContent = st.streak > 1 ? "🔥 ×" + st.streak : ""; buildTiles(); }
    const setDir = (dx, dy) => { if (dx === -dir[0] && dy === -dir[1]) return; nxt = [dx, dy]; };
    box.querySelectorAll("[data-d]").forEach(b => b.addEventListener("click", () => { const [dx, dy] = b.dataset.d.split(",").map(Number); setDir(dx, dy); }));
    const key = e => { if (!document.body.contains(box)) return; const m = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0] }[e.key]; if (m) { e.preventDefault(); setDir(m[0], m[1]); } };
    document.addEventListener("keydown", key); let ptr = null; const cv = renderer.domElement; cv.style.touchAction = "none";
    cv.addEventListener("pointerdown", e => { ptr = [e.clientX, e.clientY]; }); cv.addEventListener("pointerup", e => { if (!ptr) return; const dx = e.clientX - ptr[0], dy = e.clientY - ptr[1]; ptr = null; if (Math.abs(dx) + Math.abs(dy) < 24) return; Math.abs(dx) > Math.abs(dy) ? setDir(Math.sign(dx), 0) : setDir(0, Math.sign(dy)); });
    buildTiles(); const t0 = Date.now(); const timers = [];
    const stop = () => { alive = false; timers.forEach(clearInterval); document.removeEventListener("keydown", key); renderer.dispose(); };
    timers.push(setInterval(() => { if (!document.body.contains(box)) { stop(); return; } prev = snake.map(s => s.slice()); dir = nxt; const h = snake[0], nh = [(h[0] + dir[0] + COLS) % COLS, (h[1] + dir[1] + ROWS) % ROWS]; snake.unshift(nh); if (grow > 0) grow--; else snake.pop(); lastTick = performance.now();
      const hit = round.tiles.find(t => nh[1] === t.y && nh[0] >= t.x && nh[0] < t.x + TW); if (hit) eat(hit); }, TICK));
    timers.push(setInterval(() => { left = Math.max(0, DUR - Math.round((Date.now() - t0) / 1000)); const el = $q("[data-t]"); if (el) el.textContent = Math.floor(left / 60) + ":" + String(left % 60).padStart(2, "0"); if (left <= 0) { stop(); results(st, playSnake); } }, 250));
    let last = performance.now();
    const frame = () => { if (!alive) return; requestAnimationFrame(frame); const tN = performance.now(), dt = Math.min(.05, (tN - last) / 1000); last = tN; const u = Math.min(1, (tN - lastTick) / TICK);
      const pos = i => { const a = prev[i] || snake[i], b = snake[i]; const wx = Math.abs(a[0] - b[0]) > 1, wy = Math.abs(a[1] - b[1]) > 1; return [wx ? b[0] : a[0] + (b[0] - a[0]) * u, wy ? b[1] : a[1] + (b[1] - a[1]) * u]; };
      const hp = pos(0); head.position.set(CX(hp[0]), .5, CZ(hp[1])); head.rotation.y = Math.atan2(dir[0], dir[1]); head.userData.legs.forEach((l, i) => l.rotation.x = Math.sin(tN * .018 + i) * .3);
      while (segs.length < snake.length - 1) { const m = new THREE.Mesh(segGeo, new THREE.MeshPhysicalMaterial({ color: C(0x7a4cff), roughness: .2, clearcoat: 1, emissive: C(0x5a2ee0), emissiveIntensity: .6 })); m.castShadow = true; scene.add(m); segs.push(m); }
      segs.forEach((m, i) => { m.visible = i < snake.length - 1; if (!m.visible) return; const p = pos(i + 1), k = (i + 1) / snake.length; m.position.set(CX(p[0]), .36 + Math.sin(tN * .006 + i) * .03, CZ(p[1])); m.scale.setScalar(1 - k * .45); m.material.emissive.setHSL(.72 - k * .2, .8, .38); });
      tiles.forEach(g => { const a = Math.min(1, (tN - g.userData.born) / 450); g.scale.setScalar(.01 + .99 * (1 - Math.pow(1 - a, 3))); g.position.y = .3 + Math.sin(tN * .003 + g.userData.ph) * .08; });
      scene.children.forEach(o => { if (o.userData && o.userData.by) { o.position.y = o.userData.by + Math.sin(tN * .0009 + o.userData.ph) * .5; } });
      const asp = camera.aspect, d = Math.max(1, 1.75 / asp); shake = Math.max(0, shake - dt * 2.4); const sx = shake ? Math.sin(tN * .06) * .25 * shake : 0, sw = reduced() ? 0 : Math.sin(tN * .0004) * .8;
      camera.position.set(sw + sx, 11.4 * d, 8.2 * d); camera.lookAt(0, 0, .2); stepP(dt); renderer.render(scene, camera); };
    requestAnimationFrame(frame); say(L("Steer the spider onto the tile with the right answer.", "Guía a la araña hasta la casilla con la respuesta correcta."));
  }

  /* ================= GAME 2: QUERY DASH (3D steer-through-the-answer runner) ================= */
  async function playDash() {
    const V = 12, ZS = -84, SPAWN = 8.8, LX = [-2.8, 0, 2.8];
    box.innerHTML = hud(L("Query Dash 3D runner", "Carrera 3D de consultas")); const stage = box.querySelector(".gm__stage"), pad = box.querySelector("[data-pad]"), fb = box.querySelector(".hop__fb"), $q = s => box.querySelector(s);
    pad.innerHTML = `<button type="button" data-l="-1" aria-label="${L("Move left", "Mover a la izquierda")}">◀ ${L("Left", "Izq.")}</button><button type="button" data-l="1" aria-label="${L("Move right", "Mover a la derecha")}">${L("Right", "Der.")} ▶</button>`; pad.style.gridTemplateColumns = "1fr 1fr";
    const say = (t, k) => { fb.textContent = t; fb.className = "hop__fb " + (k || ""); };
    let k; try { k = await kit(stage); } catch (e) { fallback(box); return; }
    const { THREE, renderer, scene, camera, C, M, E, tex, labelTex, sprite, emit, stepP, spiderBot } = k;
    scene.background = new THREE.Color(0x120a22); scene.fog = new THREE.Fog(0x160c28, 22, 96); camera.fov = 62; camera.updateProjectionMatrix();
    scene.add(new THREE.HemisphereLight(0xffd9a8, 0x2a1540, .75)); const sun = new THREE.DirectionalLight(0xfff0dd, 1.4); sun.position.set(-5, 12, 6); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 40 }); scene.add(sun, sun.target);
    const gridTex = tex(256, 256, (g, w, h) => { g.fillStyle = "#170e28"; g.fillRect(0, 0, w, h); g.strokeStyle = "rgba(255,196,107,.7)"; g.lineWidth = 3; g.strokeRect(0, 0, w, h); g.strokeStyle = "rgba(62,224,200,.5)"; g.beginPath(); g.moveTo(w * .33, 0); g.lineTo(w * .33, h); g.moveTo(w * .66, 0); g.lineTo(w * .66, h); g.stroke(); });
    gridTex.wrapS = gridTex.wrapT = THREE.RepeatWrapping; gridTex.repeat.set(1, 60);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(8.4, 360), new THREE.MeshPhysicalMaterial({ map: gridTex, roughness: .18, metalness: .6, clearcoat: .8, emissive: C(0xffffff), emissiveMap: gridTex, emissiveIntensity: .3 })); floor.rotation.x = -Math.PI / 2; floor.position.z = -150; floor.receiveShadow = true; scene.add(floor);
    const shelfTex = tex(256, 256, (g, w, h) => { const HU = ["#c0392b","#2e86c1","#27ae60","#f39c12","#8e44ad","#16a085","#d35400","#e84393"]; let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; g.fillStyle = "#24140c"; g.fillRect(0, 0, w, h);
      for (let row = 0; row < 4; row++) { const y0 = row * 64 + 4; g.fillStyle = "#100803"; g.fillRect(0, y0, w, 54); let x = 3; while (x < w - 6) { const bw = 7 + r() * 11, bh = 34 + r() * 18; g.fillStyle = HU[Math.floor(r() * HU.length)]; g.fillRect(x, y0 + 54 - bh, bw, bh); x += bw + 1; } g.fillStyle = "#6b4026"; g.fillRect(0, y0 + 54, w, 6); } });
    const WALL = []; const wallMat = new THREE.MeshStandardMaterial({ map: shelfTex, emissive: C(0xffffff), emissiveMap: shelfTex, emissiveIntensity: .3, roughness: .8 });
    for (let i = 0; i < 16; i++) [-1, 1].forEach(s => { const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.BoxGeometry(1.2, 10, 8), wallMat); b.position.set(0, 5, 0); g.add(b); const strip = new THREE.Mesh(new THREE.BoxGeometry(.2, .2, 8), E(i % 2 ? 0x3ee0c8 : 0xffc46b, 2)); strip.position.set(-s * .7, 4.6, 0); g.add(strip); const strip2 = strip.clone(); strip2.position.y = 1.2; g.add(strip2); g.position.set(s * 5.6, 0, -i * 8 + 4); g.userData = { z: -i * 8 + 4 }; scene.add(g); WALL.push(g); });
    const ARCH = []; for (let i = 0; i < 9; i++) { const a = new THREE.Mesh(new THREE.TorusGeometry(5.1, .1, 8, 40, Math.PI), E([0xffc46b, 0x3ee0c8, 0xff7ab8][i % 3], 1.1)); a.position.set(0, 0, -i * 14); scene.add(a); ARCH.push(a); }
    const dust = new THREE.Points((() => { const g = new THREE.BufferGeometry(), p = new Float32Array(240 * 3); for (let i = 0; i < 240; i++) { p[i * 3] = (Math.random() - .5) * 12; p[i * 3 + 1] = Math.random() * 7; p[i * 3 + 2] = -Math.random() * 90; } g.setAttribute("position", new THREE.BufferAttribute(p, 3)); return g; })(), new THREE.PointsMaterial({ color: 0xffd9a0, size: .12, transparent: true, opacity: .8, blending: THREE.AdditiveBlending, depthWrite: false })); dust.frustumCulled = false; scene.add(dust);
    const bot = spiderBot(.8); bot.rotation.y = Math.PI; scene.add(bot); const botL = new THREE.PointLight(0xa97bff, 1.4, 12); botL.position.set(0, 1.6, 1); bot.add(botL); bot.traverse(o => { if (o.isMesh) o.castShadow = true; });
    const coins = []; const coinMat = E(0xffc46b, 2);
    const gates = []; const st = { score: 0, hits: 0, tot: 0, best: 0, streak: 0, missed: new Set() }, deck = { d: [] };
    let lane = 1, bx = 0, shake = 0, left = DUR, alive = true, nextSpawn = 0.8, delay = 0, wob = 0; const t0 = Date.now(), now = () => (Date.now() - t0) / 1000;
    const setLane = d => { lane = Math.max(0, Math.min(2, lane + d)); };
    box.querySelectorAll("[data-l]").forEach(b => b.addEventListener("click", () => setLane(+b.dataset.l)));
    const key = e => { if (!document.body.contains(box)) return; const m = { ArrowLeft: -1, ArrowRight: 1, a: -1, d: 1 }[e.key]; if (m) { e.preventDefault(); setLane(m); } };
    document.addEventListener("keydown", key); let ptr = null; const cv = renderer.domElement; cv.style.touchAction = "none";
    cv.addEventListener("pointerdown", e => { ptr = e.clientX; }); cv.addEventListener("pointerup", e => { if (ptr === null) return; const dx = e.clientX - ptr; ptr = null; if (Math.abs(dx) > 24) setLane(Math.sign(dx)); else { const r = cv.getBoundingClientRect(); setLane(e.clientX < r.left + r.width / 2 ? -1 : 1); } });
    function spawn() { const q = newQ(deck), g = new THREE.Group(), t = now(); $q("[data-q]").textContent = "❓ " + q.c.q(); const portals = [];
      q.opts.forEach((o, i) => { const col = parseInt(TCOL[i].slice(1), 16), p = new THREE.Group(); p.position.x = LX[i];
        [-1.3, 1.3].forEach(s => { const pil = new THREE.Mesh(new THREE.CylinderGeometry(.14, .14, 4.2, 12), E(col, 1.8)); pil.position.set(s, 2.1, 0); p.add(pil); });
        const bar = new THREE.Mesh(new THREE.BoxGeometry(2.8, .22, .22), E(col, 1.8)); bar.position.y = 4.2; p.add(bar);
        const veil = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 4.1), new THREE.MeshBasicMaterial({ color: C(col), transparent: true, opacity: .16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); veil.position.y = 2.1; p.add(veil);
        const lb = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 1.26), new THREE.MeshBasicMaterial({ map: labelTex(o.txt, 512, 230, TCOL[i], 72), transparent: true })); lb.position.y = 5.1; p.add(lb);
        const hs = sprite(col, 6); hs.position.y = 2.2; p.add(hs); p.userData = { veil, ok: o.ok, txt: o.txt }; g.add(p); portals.push(p); });
      g.userData = { t0: t, c: q.c, portals, judged: false }; g.position.z = ZS; scene.add(g); gates.push(g);
      const cl = Math.floor(Math.random() * 3); for (let i = 0; i < 5; i++) { const c = new THREE.Mesh(new THREE.TorusGeometry(.32, .08, 10, 24), coinMat); c.position.set(LX[cl], 1, 0); c.userData = { t0: t + 1.2 + i * .28, lane: cl, got: false, z0: ZS + 22 - i * 3 }; c.userData.z0 = ZS + 0; scene.add(c); coins.push(c); } }
    const zOf = (t0) => ZS + V * (now() - t0);
    const coinZ = c => ZS + V * (now() - (c.userData.t0 - 1.2)) - (c.userData.t0 - (c.userData.t0 - 1.2)) * 0 - 0 + 0;
    const timers = []; const stop = () => { alive = false; timers.forEach(clearInterval); document.removeEventListener("keydown", key); renderer.dispose(); };
    timers.push(setInterval(() => { if (!document.body.contains(box)) { stop(); return; } const t = now(); left = Math.max(0, DUR - Math.round(t)); const el = $q("[data-t]"); if (el) el.textContent = Math.floor(left / 60) + ":" + String(left % 60).padStart(2, "0");
      if (left <= 0) { stop(); results(st, playDash); return; }
      if (t >= nextSpawn && left > 8) { spawn(); nextSpawn = t + SPAWN + delay; delay = 0; }
      gates.forEach(g => { const u = g.userData; if (!u.judged && zOf(u.t0) >= 0) { u.judged = true; const p = u.portals[lane], ok = p.userData.ok; st.tot++;
          if (ok) { st.hits++; st.streak++; st.best = Math.max(st.best, st.streak); st.score += 20 + Math.min(st.streak, 5) * 3; say("✓ " + u.c.h(), "good"); emit(LX[lane], 1.6, 0, 0x3ee0c8, 70, 10); emit(LX[lane], 1.6, 0, 0xffc46b, 30, 7); flash(stage, true); p.userData.veil.material.opacity = .7; }
          else { st.streak = 0; st.missed.add(u.c.q()); const right = u.portals.find(x => x.userData.ok); say(L("The answer was ", "La respuesta era ") + right.userData.txt + " · " + u.c.h(), "bad"); emit(LX[lane], 1.4, 0, 0xff7a7a, 36, 7); flash(stage, false); if (!reduced()) { shake = 1; wob = 1; } delay = 1.8; }
          $q("[data-sc]").textContent = st.score + " ★"; $q("[data-st]").textContent = st.streak > 1 ? "🔥 ×" + st.streak : ""; } });
      coins.forEach(c => { const u = c.userData; if (!u.got) { const z = ZS + V * (t - u.t0) + 0; if (z >= -.6 && z <= .6 && lane === u.lane) { u.got = true; st.score += 1; $q("[data-sc]").textContent = st.score + " ★"; emit(LX[u.lane], 1, 0, 0xffc46b, 8, 4); } } }); }, 50));
    let last = performance.now(), sc = 0;
    const frame = () => { if (!alive) return; requestAnimationFrame(frame); const tN = performance.now(), dt = Math.min(.05, (tN - last) / 1000); last = tN; const tt = now(); sc += V * dt;
      gridTex.offset.y = (gridTex.offset.y + V * dt / 6) % 1; WALL.forEach(w => { w.userData.z += V * dt; if (w.userData.z > 12) w.userData.z -= 128; w.position.z = w.userData.z; }); ARCH.forEach(a => { a.position.z += V * dt; if (a.position.z > 6) a.position.z -= 126; a.rotation.z = 0; });
      const dp = dust.geometry.attributes.position; for (let i = 0; i < 240; i++) { let z = dp.array[i * 3 + 2] + V * dt * 1.2; if (z > 6) z -= 96; dp.array[i * 3 + 2] = z; } dp.needsUpdate = true;
      bx += (LX[lane] - bx) * Math.min(1, dt * 10); bot.position.set(bx, .75 + Math.sin(tN * .008) * .08, 0); bot.rotation.z = (bx - LX[lane]) * -.12; bot.userData.legs.forEach((l, i) => l.rotation.x = Math.sin(tN * .03 + i) * .45); wob = Math.max(0, wob - dt * 2); bot.rotation.y = Math.PI + Math.sin(tN * .04) * .35 * wob;
      gates.forEach(g => { g.position.z = zOf(g.userData.t0); }); for (let i = gates.length - 1; i >= 0; i--) if (gates[i].position.z > 14) { scene.remove(gates[i]); gates.splice(i, 1); }
      coins.forEach(c => { const u = c.userData; c.position.z = ZS + V * (tt - u.t0); c.rotation.y += dt * 4; c.visible = !u.got && c.position.z < 10; }); for (let i = coins.length - 1; i >= 0; i--) if (coins[i].position.z > 14) { scene.remove(coins[i]); coins.splice(i, 1); }
      shake = Math.max(0, shake - dt * 2.4); const sx = shake ? Math.sin(tN * .07) * .3 * shake : 0, asp = camera.aspect, dd = Math.max(1, 1.5 / asp);
      camera.position.set(bx * .45 + sx, 3.3 * dd, 7.8 * dd); camera.lookAt(bx * .3, 1.4, -9); camera.fov = 62 + (reduced() ? 0 : Math.sin(tN * .0013) * 1.5); camera.updateProjectionMatrix(); sun.position.set(-5, 12, 6); sun.target.position.set(0, 0, -4); stepP(dt); renderer.render(scene, camera); };
    requestAnimationFrame(frame); say(L("Steer left or right and run through the door with the right answer.", "Gira a la izquierda o la derecha y cruza la puerta con la respuesta correcta."));
  }

  /* ---------------- launcher ---------------- */
  function launch() {
    box.innerHTML = `<div class="hop gm__launch"><div><h3>${L("Bonus arcade: pick a game", "Arcade bonus: elige un juego")}</h3><p>${L("Two 3D games, 2 minutes each, no losing. Skip any time.", "Dos juegos 3D de 2 minutos cada uno, sin perder. Salta cuando quieras.")}</p></div>
      <div class="gm__cards"><button type="button" class="gm__card gm__card--a" data-g="snake"><b>🕷️ ${L("Spider Snake 3D", "Serpiente Araña 3D")}</b><span>${L("Steer a glowing spider across a mirror-floor web arena and eat the tile with the right answer.", "Guía a una araña brillante por una arena de suelo espejo y come la casilla con la respuesta correcta.")}</span></button>
      <button type="button" class="gm__card gm__card--b" data-g="dash"><b>🚪 ${L("Query Dash 3D", "Carrera de consultas 3D")}</b><span>${L("Run down the Great Library and steer through the door with the right answer, collecting data coins.", "Corre por la Gran Biblioteca y cruza la puerta con la respuesta correcta, recogiendo monedas de datos.")}</span></button></div>
      <div class="hop__acts"><button class="ar-go ar-go--ghost" data-s>${L("Skip", "Saltar")}</button></div></div>`;
    box.querySelector("[data-g=snake]").addEventListener("click", () => hasGL() ? playSnake() : fallback(box));
    box.querySelector("[data-g=dash]").addEventListener("click", () => hasGL() ? playDash() : fallback(box));
    box.querySelector("[data-s]").addEventListener("click", () => { box.innerHTML = `<p class="gear__cr">${L("Bonus round skipped. You can still play it any time.", "Ronda bonus saltada. Puedes jugarla cuando quieras.")} <button class="btn btn--ghost" type="button" data-b>${L("Play now", "Jugar ahora")}</button></p>`; box.querySelector("[data-b]").addEventListener("click", launch); });
  }
  launch();
}
