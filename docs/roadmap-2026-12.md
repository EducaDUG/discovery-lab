# Discovery Lab roadmap (agreed with Diego 2026-12-07)

Source: analysis of two videos of another teacher's product ("Zetesiss World", a 3D science campus + school website). We take the ideas, never the format: no campus, no copying.

Decided:
- **Stay open.** No logins, no teacher dashboard, no class chat, no parent accounts (privacy/safeguarding cost, not money). Primary Enrichment stays the only server exception (CLAUDE.md §7). Revisit only if a school asks.

Build order:
1. **Trailer pipeline.** For every simulation (and after each iteration): a ~45 s bilingual trailer recorded from the live sim (moving moments, controls/variables, method stages, PDF), voiceover (free Piper first, ElevenLabs only if Diego pays), one bold headline per clip, CC0 music, end card "[Sim name] - Discovery Lab". Saved as `trailer.mp4`, plus a Trailer button on the sim page. YouTube (MoreHuman Ed channel) upload needs Diego's one-time Google sign-in; until then hand him the MP4 + title + description + LinkedIn reflection. Tone: warm, competent educator, soft selling; mention scientific method, 21st-century skills, fun learning, PDF evidence for LMS/families, English and Spanish.
2. **Explorer profile** (`engine/explorer.js`, device-only): ranks, points, cosmetics carried across all sims.
3. **Vehicle-physics sims:** flight sim (lift, weight, drag, thrust), bike/car friction and air resistance lab.
4. **Cinematic unlocks:** shared module (rocket launch, drill to Earth's core) unlocked after N completed sims.
5. **Discovery Island:** optional 3D hub built from `subjects.json`; zones per age band/pathway, sims as portals; tile pages stay as fallback.
