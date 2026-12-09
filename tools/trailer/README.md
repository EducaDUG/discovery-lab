# Trailer pipeline (first used 2026-12-07 on sim-circuit-symbols-old-house-parallel)

1. **Record** the live sim headless (Playwright + Edge): copy `record-circuit-old-house.py`, change URL and the clicks
   (click buttons by visible text through the page, not Playwright locators; the 3D canvas makes locators time out).
   `python record.py <workdir> en` and again with `es`. It writes `raw.webm` + `marks.txt` (time of each moment).
2. **Build**: copy `build-trailer.py`, edit `TITLE` and `SEG` (kicker = scientific-method step, headline, voice line,
   both languages) and `SKIP`. `python build-trailer.py <workdir> en trailer-en.mp4`. It makes the voice (edge-tts,
   free Microsoft neural voices en-GB-RyanNeural / es-ES-AlvaroNeural; only the trailer script text is sent),
   headline overlays (Pillow), an end card, synthesised music (numpy, no licence needed) ducked under the voice.
3. Copy both MP4s into the activity folder, add `"trailer": {"en": ..., "es": ..., "youtube_en": "", "youtube_es": ""}`
   to config.json, bump the engine import. `engine/trailer.js` draws the Watch the trailer button
   (simulation-only/external activities so far, via `engine/external-activity.js`).
4. Check with `test-trailer-button.py` (routes the live URL to local files). Contact-sheet the MP4 with ffmpeg and look at it.

## Lessons from v2 (2026-12-07, after Diego's feedback)
- **Launch Edge with the GPU** (`--use-angle=d3d11 --enable-gpu --ignore-gpu-blocklist`): software 3D records at ~1 fps.
- **Showcase the 3D scene full-screen** from several angles: `cinema()` toggles a class that pins `.ar-view` to the
  whole viewport and hides header/tags; `orbit()` drags slowly. Build speeds these shots up (smooth result) and skips
  the camera fly-in (first 45%).
- **Never use wall-clock timings**: Playwright's video drifts. Each moment flashes a 10 px magenta square at bottom-right;
  `sync-markers.py <workdir> <record.log>` finds them in the video and writes `marks.txt`. Mark a moment only after it is
  on screen, so the voice line matches the footage.
- **No zoompan** in ffmpeg: it makes the picture shimmer/vibrate.

## v3 "premium" (2026-12-07)
- No static title shot: a **cold open** of 5 rapid cuts (best 3D moments, slight punch-in) under a big sliding title.
- Headlines **slide in**; clips join with **xfade transitions** (slide, smooth, circle) with a whoosh on each cut;
  124 bpm synth track (kick, snare, hats, bass, arp) ducked under the voice.
- Recorder answers the **quiz while scrolling**, marks it, types a sample name, **generates the real PDF** (saved as
  evidence.pdf); the builder renders it (PyMuPDF) and **scrolls through it elegantly** on a dark background.
- Markers are **numbered** (magenta square + 5 bit squares) so a dropped marker can't shift the others.
- Build: `python build-trailer.py <workdir> en trailer-en.mp4` after `python sync-markers.py <workdir> <record.log>`.

- v4: varied camera moves (high/top-down, Power view, close lounge, low kitchen); cold open uses different footage than main shots; end card ~2 s with "by Diego Urrutia Guevara".

- v5: narration in Diego's own cloned voice via ElevenLabs (`el.py`; key read from the Windows user env var ELEVENLABS_API_KEY, never stored in the repo; voice IDs en ZafywTmbasA7EILfXk7R, es mpOl78HfpOjaMe8SRX6a, model eleven_v4; see CLAUDE.md 25). Set TRAILER_VOICE=edge to fall back to the free Microsoft voices.

- Budget (2026-12-07): keep each language's narration (all SEG voice lines + end card) at most ~350 characters, ~700 per
  EN+ES pair, so ~43 trailers/month fit ElevenLabs Starter (40k credits). Count before generating; reuse unchanged audio.

## Smooth footage: record on a virtual clock (2026-12-09)
Playwright's screen recording freezes for several frames and then jumps whenever the page is busy, so the trailer looks laggy (Diego's feedback on the Food Tests Lab trailer).
`record-food-tests.py` fixes this. It replaces the page's timers, `requestAnimationFrame` and clocks with a virtual clock. Each 1/30 s step it moves the clock forward and saves a screenshot, so frames are always evenly spaced.
- Copy it for new trailers.
- Write `tick(ms)` instead of `wait_for_timeout`.
- Marks are exact frame times, so no `sync-markers.py` step is needed.
- Keep speed-ups at 1.3x or below.
- Never capture the real screen with gdigrab: it records whatever window is on top.
