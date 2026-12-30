# Graphics lessons from Diego's supplied code

Studied from `One_Breath.py` (ChatGPT "Astra", Lesson 23 breathing and respiration, 2026-12). Rule: always use supplied graphics as they are (see memory `discovery-lab-supplied-graphics-code`), and reuse these techniques in new sims.

## What makes it look so good

1. **One painted plate + procedural life on top.** Three generated paintings (torso, alveolus, mitochondrion) give painterly depth; everything that moves (lungs, airways, cells, molecules, glows) is drawn in code over it. Static beauty, dynamic motion.
2. **Every sphere is lit by a tiny shader** (`ball()`): diffuse from a fixed light direction, a tight specular (power ~34), a rim term, all cached per colour/size. Molecules (O2 two cyan atoms, CO2 orange-brown-orange, H2O) are real ball models, rotated in 3D, depth-sorted, with a soft coloured halo. Colour-coding is constant: O2 cyan, CO2 orange, ATP mint.
3. **Additive glow for energy** (`glow()`): a Gaussian light sprite added (not alpha-blended) behind tracers, ATP, cristae. Cheap and gives the "luminous" look. Trails are 3 fading glows behind the head.
4. **A real 3D red blood cell** (`corpuscle()`): revolve the Evans-Fung biconcave profile, take the nearest surface per pixel, compute normals, then light it (diffuse + spec + rim + bounce). Pre-render 30 tilts and blend two neighbours, so any tilt is smooth. Tilt/roll animate slowly; depth fog via exposure.
5. **Organs from layered procedural texture.** Lung surface = multi-octave noise + Voronoi septa, relit every frame from a depth field (distance transform + Sobel normals), with fissures, rim light and a wet specular. The lung re-lights as it inflates, so volume change reads as real.
6. **Tubes drawn as swept circles** (`tubes()`): 22 strips across a tapering cross-section, shaded by `sqrt(1-v^2)`, with cartilage rings that bend with the surface. Airway tree = Catmull-Rom splines + recursive dendrites.
7. **Tracers travel along arc-length-resampled paths** (`by_length`), so speed is even; opacity fades in/out with smoothstep. Inhale = cyan, exhale = orange.
8. **Everything is a pure function of time** (`u` 0..1), so any frame is reproducible and loops cleanly. Easing: `smooth(x)=x*x*(3-2x)`; breath = `.5-.5*cos(pi*u)`.
9. **Depth cues in the blood scene:** perspective scale `1/(1.13-z)`, depth-sorted cells, defocus blur on far ones, brighter near, drifting specks, one hero cell tracked in close-up.
10. **Editorial polish:** navy `#030E1E`, one accent per scene, 5 chapter ticks as a progress bar, leader-line labels with a dark halo for contrast, serif headline + sans body, feathered seam between picture and text column.

## Reuse checklist for a new sim
- Palette: navy ground, one colour per substance, white labels with a dark shadow.
- Spheres through a cached lit-ball function; glow via additive sprites.
- Animate from `u`; ease with smoothstep; loop seamlessly.
- Pre-render heavy 3D surfaces into sprite sheets and blend neighbours.
- Keep paintings static and put motion in code on top.

---

# Planetary Orbits (`Planetary_Orbits.py`, Astra, Earth Science Term A, 2026-12-22)

Used as supplied: the five animated chapters were rendered by running the source's own `frame()` (see `art/scene1-5.mp4`), the star plate / Sun / Earth / striped-planet textures were exported by its own functions, and the page re-draws the live scenes in canvas 2D with a line-for-line port of its renderer (same Kepler model, sphere shader, glow, wake, arrows, sectors). Physics check (`--check`) passes: equal areas to 1e-7.

## What makes it look so good
1. **One procedural star plate, fixed seed.** Dark navy base, a diagonal Milky-Way band built from 7 octaves of cubic-resized Gaussian noise, a dark dust lane, two faint nebula blobs, 8,800 stars whose brightness is weighted toward the band, 1/6 of them tinted, brightest ones get a soft glow and a tiny cross. Never moves, so motion elsewhere reads clearly.
2. **Every planet is a lit sphere, not a disc.** Orthographic ray/sphere maths gives normal + longitude/latitude per pixel; the texture is sampled with the spin angle; light direction is the *real* vector to the Sun, so the terminator moves as the planet orbits. Shading = `.095 + 1.19*sqrt(N.L)`, Earth glint `pow(.., 41)`, rim light `(1-nz)^2.4` in cool blue (Earth) or warm orange (gas giant), a faint blue fill on the night side, plus a 1.77r additive halo and a 1 px outline.
3. **The Sun is a photo texture over layered additive glows** (4r orange 0.29, 2.6r amber 0.46, opaque dark disc under the texture so lines end cleanly at the surface). Texture is added, not blended, so its black corners vanish.
4. **Orbit lines are drawn twice**: wide dark stroke under a thin pale one (a halo that keeps the line readable on stars), with four small chevrons showing direction.
5. **Speed is shown three ways at once**: arrow length (`v` normalised to circular speed), a wake whose length is a fixed *time* (faster = longer, 9 tapering segments aqua), and equal-time dots along the orbit.
6. **Honest physics drives the art**: Kepler's equation by Newton iteration; velocity from `d/dM`; arrows from true tangent and true pull (length `1/u^2`). The picture is evidence, not decoration.
7. **Editorial palette**: ink `#040B17`, pale text, gold = Sun/perihelion/gravity, aqua = velocity/aphelion. One colour per idea across all five chapters; leader lines with a text shadow for labels.
8. **GIF/MP4 details worth copying**: per-chapter palettes with reserved exact colours, delta-encoded frames; each shot is a pure function of `u` in 0..1.

## Reuse
- Lit sphere shader and star plate: reuse for any space/planet sim (`drawPlanet()`, `art/space.jpg` in `sim-planetary-orbits`).
- Give every moving thing a colour code and a second visual channel (arrow, wake, dots).
- Keep the plate static and put all motion in code on top.

---

# Understanding Eclipses (`Eclipses.py`, Astra, Earth Science Term A Module 3, 2026-12-22)

Used as supplied: `tools/graphics-sources/eclipses/Eclipses.py` is the source; `tools/export-eclipses-art.py` runs its own functions to export the star plate and re-saves the four generated textures (Sun, Earth, Moon, Corona), and renders the six animated chapters (`art/scene1-6.mp4`) with the source's own `frame()`. The interactive page (`sim-eclipses/activity.html`) is a line-for-line canvas port of the renderer (same sphere shader, shadow cones, disk-overlap maths, copper light, tilted orbit). `--check` passes.

## What makes it look so good
1. **One function drives all the physics and all the pictures.** `visibility(d, ratio)` is the visible fraction of a unit disc when a disc of radius `ratio` sits `d` away (area of two intersecting circles). The same function darkens Earth under the Moon's shadow (`.055+.945*light^.57`), fades the Sun's face behind the Moon, and sets how much direct sunlight reaches the Moon in Earth's shadow. Because the art is the maths, the picture is honest evidence.
2. **A lit sphere with a real light direction.** Per pixel: normal from an orthographic ray, longitude/latitude to sample a texture, diffuse `.095+1.08*sqrt(N.L)`, a tight blue specular (power 58), a blue rim `(1-z)^2.4`, a thin outline and a soft outer halo. The Moon is lit from its left (`sqrt(sat(-nx))`), so the phase is baked into the shading.
3. **Shadow cones from the common tangents of two circles.** External tangents bound the umbra, internal ones the penumbra. Pixels inside get a cool translucent blue (penumbra, alpha `.33+.32t`) and a near-black core (umbra, alpha .98) with soft 22 px edge fades; gold line = umbra, aqua line = penumbra, thin copper lines run from the Sun's limb to the Moon's limb. Colour code kept on every scene.
4. **The corona is a black-background texture added, not blended.** Its brightness is `sat((limit-dist)/width)` radially, and its *visibility* follows how much of the photosphere is still showing (`1-ease((margin+.008)/.135)`): the same maths that hides it in daylight shows it at totality. The sky near the Sun is forced to flat near-black so stars do not compete.
5. **Diamond ring in three glows and four spokes**: three stacked additive glows (.85r, .37r, .14r), then 16 small glows along each of four spokes with cubic falloff, gated by a Gaussian in the contact margin. Only a few frames of the animation, so it feels like an event.
6. **Pacing is part of the art.** `solar_offset` uses `|q|^2.95` so the Moon crawls near second and third contact; totality gets screen time. Insets ("view from Earth") are enlarged on purpose and labelled so, to compare two places at the same instant.
7. **Copper-red lunar light**: base `(150,46,21)`, plus `c^1.66*(111,70,46)` toward the umbra's edge, blended to near-white by `direct^0.5`. Warmer and brighter at the edge, darker at the centre, exactly like real eclipses. Switching the atmosphere off (a dark neutral base) shows by contrast what the atmosphere does.
8. **Tilted orbit**: a camera 10 degrees above the plane, a translucent parallelogram for the plane, the far half of the orbit dim, the near half bright, the Moon drawn before or after Earth by its depth, nodes as gold dots, and a glow `(1-|cos|)^13` when it crosses a node.
9. **Plate + code**: a static procedural Milky Way plate (see Planetary Orbits) under everything; all motion in code on top.

## Reuse
- Any "overlap of two discs" idea (transits, occultations, shadows, lenses) can use `visibility()` as the single source of truth.
- Lit spheres from a texture + real light vector: `earth()`, `moon()`, `drawPlanet()`.
- A shadow volume from two spheres: `beam()` + `tangentPairs()`.
- Make a hidden quantity visible by tying its brightness to the exact same function that hides it.

# Marine Mammal Adaptations (`Marine_Adaptations.zip`, Astra, Marine Science Module 3, 2026-12-22)

Used as supplied: 15 transparent layer PNGs, 10 looping GIFs, 10 stills, 6 habitat plates, `models.mjs` (echo delay, range, drag, heat flow, oxygen) and `manifest.json` anchors, all vendored in `art/`; source scripts in `tools/graphics-sources/marine-adaptations/`. Licence flag: the 4 portraits and 2 realistic seascapes are stated as AI-generated; every motion graphic and layer is an original vector. Credited in the sim footer.

## What makes it look so good
1. **Static painted plate + transparent character layers + code motion.** Habitat plate underneath, animals as separate PNGs placed by manifest anchors `[w,h,anchorX,anchorY]`, and every movement is a pure function of the clock (no state), so it loops and scrubs cleanly.
2. **A tight palette**: deep navy to turquoise water, warm gold only for sound and highlights; contrast makes the invisible (echo, heat) readable.
3. **Light shafts and foam specks** as translucent paths with a deterministic hash `rnd(i,k)`, so plankton and bubbles are stable between frames.
4. **Recursive-bend kelp and layered silhouettes** give depth with three parallax layers and no 3D.
5. **Sound as concentric turquoise/gold arcs** whose spacing equals the real round-trip time from `echoDelayMs`: the picture and the number come from one model.
6. **Cross-section panels** (blubber, fur) drawn in code with heat arrows scaled by `relativeHeatFlow`: thickness slider changes arrow count and length.
7. **`smooth()` easing** on every dive/strike so motion has weight; a lifted-then-dipped path sells a tool strike.

## Reuse
- Ship a 16:9 canvas stage: plate, layers by anchor, code ambient on top, a loop viewer for the supplied GIFs (still image when reduced motion).
- Tie each visual to the model function the quiz relies on.

# Whale Lab (`Whale_Lab.zip`, Astra, Marine Science, 2026-12-22)

Used as supplied: 4 portraits (AI-generated illustrations, credited as such), 16 transparent layers, 4 habitat plates, 10 loops and stills, `models.mjs` (echo delay, biosonar click position, expected prey per gulp, ruler length, dive depth) and the dated Red List record. Vendored in `sim-whale-lab/art/`.

## What makes it look so good
1. **Portraits as the first-impression layer**: one cinematic, consistently lit picture per species (backlit surface rays for the humpback, deep blue for the blue whale), cropped to the same 3:2 frame so a 2x2 sorting board looks designed, not pasted.
2. **Same recipe as Marine Adaptations**: painted plate + cut-out layers placed by manifest anchors + code motion. The new idea here is *data-sized sprites*: lengths are drawn from `exampleMetres` and a 26 units/m ruler, so the picture is the measurement.
3. **A school as a sunflower pattern**: 60 fish placed at `r = R*sqrt((i+.5)/60)`, angle `i*2.39996`, so any patch area keeps an even spread; the fish nearest the mouth are the ones removed when the gulp lands. The picture and `expectedPrey()` agree.
4. **Echo as travelling sprites** driven by `clickPosition(range, elapsed)` (phase outbound / returning / done), so animation time and the quiz number come from one function.
5. **Dive profile as the answer key drawn first**: the curve comes from `depthM(fraction)`, the dot just reads it.

## Techniques added for the 3D Drive (no supplied art; learned and recorded)
- **Real light profile drives the look**: light percent = exp(-K depth) from a per-ocean attenuation constant; fog colour/density, hemisphere and sun intensity all follow it (with a floor and a gentle power so the whale stays readable), so the reading and the picture cannot disagree.
- **One lathe per species** with a radius profile table, vertex-colour countershading (dark back, pale belly), a CPU tail wave bent along the body, and separate flippers/flukes/jaw/throat pouch for feeding animations.
- **A fill light that follows the camera** keeps a dark animal readable at depth without breaking the "it is getting dark" story.
- **Moored sensor buoy with sensors at 25/100/200/300 m** gives a fixed physical landmark and a data reward.
- **Two readouts, one source**: the HUD, the notebook and the PDF rows are all built from the same `readings(region, depth)` call.

## Bones in Motion (Astra pack, 2026-12-23)
Source: supplied Bones.zip (skeleton, skull, brain, backdrop PNGs; `arm.js` vector elbow; motion MP4s). Used as supplied; generated illustration, not photos.
- **Vector model, pose by function.** `arm.js` builds the arm from Path2D shapes and exposes `pose(angle)` / `point()`, so every label, readout and the hand-drawn muscle are computed from one angle. The picture and the numbers cannot disagree.
- **Leader-line labels on a dark teal backdrop** (white pill, dark text, thin line to a dot on the part) stay readable over bone, muscle and background alike.
- **Colour-coded tissue**: bone cream, muscle red, tendon cyan, ligament violet, so "which connector is this?" is answered by colour plus a name.
- **Painted static plate + procedural motion**: the skeleton and skull are still images; all motion (drop marker, pins, lid wipe, bend) is drawn on top.

## Pip's Heat Wand (own design, no supplied art, 2026-12-23)
- **Aurora sky as a cheap shader dome**: a back-faced sphere with a drifting two-colour band (green, violet) plus a star `Points` cloud gives a polar mood with no textures.
- **One energy number drives every visual**: stored heat gives temperature, state and melt/boil fraction, so ice size, ripples, steam, glow and the particle lens always agree.
- **The latent-heat plateau is visible**: temperature holds at 0 and 100 while the state changes.
- **Particle lens**: the same object in 2D: a wiggling lattice for solid, sliding particles for liquid, fast random ones for gas, extra links for cooked egg; blue to red by temperature.
- **Reversibility by design**: egg cooking is one-way in the model, everything else follows energy both ways, so the final argument comes from real evidence.

## Muscle Pairs (Lesson 25, 2026-12-23): live-modelled limb instead of the supplied plates
The supplied Bones art (flat 2D plates) was kept for Bones in Motion; this second lab was built with NO supplied art, so it uses
a procedural, physically driven 3D limb. Techniques: (1) a spindle muscle from `LatheGeometry` with a canvas-painted fibre texture
(vertical bezier strokes, dark and light) and `MeshPhysicalMaterial` clearcoat, so it reads as wet muscle; (2) muscle thickness derives
from live length (`sqrt(rest/length)` bulge), so contraction visibly fattens it and an emissive pulse shows effort; (3) a two-bone
rig whose attachment points are recomputed each frame from the joint angle, so tendons stretch between real attachment sites;
(4) invisible, generously sized pick spheres parented to the limb group (never to a non-uniformly scaled mesh, which squashes
them); (5) ACES tone mapping, soft spotlight shadows, a warm rim light, additive dust motes and a gradient sky dome for depth;
(6) HTML labels projected from 3D points with fixed pixel offsets so they never stack. Game feel: hold-to-contract buttons with
physical press depth and a glow, joint physics on a wall-clock interval (rAF only draws).

## Cocoa Cabin Lab (own design, no supplied art, 2026-12-23)
- **Dual-view rendering**: one scene, two looks. A single `thermalAmt` (0..1) eases every heat-carrying material between its normal colour and a heat-map ramp (blue, cyan, green, yellow, orange, red, white) while lights and the rest of the room fade to near black, so the data layer pops.
- **Show surface temperature, not core**: an insulated mug's outside reads cool in thermal view while its cocoa stays hot, which makes "insulator" visible instead of told.
- **Canvas textures for cheap richness**: plank grain, wall boards, knit wool with a stripe, crumpled foam foil and kraft paper, all drawn on 128-256 px canvases.
- **Warm interior lighting needs strong fill**: dark brown textures under one warm key looked black; hemisphere ~1.25, key ~2.1 and brighter albedos fixed it.
- **Labels only where they help**: world-space sprites read fine in the overview but become giant in close-ups, so hide them per camera preset.

## Squirrel Year (own design, 2026-12-24)
- One world, four moods: swap ground texture, sky/fog, sun colour, leaf colour and falling particles; cheap and reads instantly.
- Character charm comes from big dark eyes with a white glint, a pale muzzle, a tail of overlapping spheres that sways, and a hop bounce.
- Particles need a round sprite map, or close ones show as squares.

## World Shaper (own design, 2026-12-24)
- Morph rather than swap: keep every biome's props in the scene and ease their scale, plus ground colour, water height, clouds and particles.
- ACES on a pale scene washes out: exposure .9, weaker hemisphere light and deeper albedos.

## Tiny Sub (own design, 2026-12-25)
- Water reads from a vertical gradient backdrop, a moving translucent surface, additive light rays and rising bubbles.
- Unlit, non-tone-mapped materials for sky and surface, or they turn grey.
- Windows 10 has no Emoji 13+ glyphs: avoid coral, rock, bubbles, lotus, wood and fly emoji.

## Weather Yard (own design, 2026-12-25)
- Put instruments at the edges and the data display raised in the middle so nothing hides it.

## Sky Machine (own design, 2026-12-25)
- Two scenes in one renderer (ground and space) make "seems to move" versus "really moves" visible.
- Moon phases: draw the Earth view as an SVG path (disc plus half-ellipse terminator) beside the 3D orbit.

## Splash Works (own design, 2026-12-25)
- Water reads well as a translucent cylinder inside an open glass cylinder with torus rims.
- A 10x10 grid of drop shapes makes "out of 100" countable for young children.

## Valley Rain (own design, 2026-12-25)
- A vertex-coloured height plane can be both the scenery and the data: tint by computed result.

## Critter Island (own design, 2026-12-25)
- One parametric critter rebuilt from choices gives many looks cheaply; keep tall scenery behind the action.

## Animal Games (own design, 2026-12-26)
- An X-ray look is cheap: swap body materials for a see-through blue, show a row of white spheres and ribs, darken sky and ground.

## A themed street that reads as a place (Spanish 1 Unit 2, `engine/spanish/mexico.js`)
- Repeated facades in many saturated colours, papel picado strings overhead, jacarandas as clustered spheres and one far landmark (snowy volcano) give depth and identity from primitives.
- Fog ties the far end to the sky; one or two moving cars and swaying bunting stop the scene feeling still.
- Attach props to characters in proportion to their scale, and check in a screenshot: hats set by guesswork floated.

## Glasshouse (Greenhouse Shift, 2026-12-30)
- Iron half-torus arches plus one very faint physical-glass vault read as a whole building; hide the roof and lamp rig when the camera climbs above them.
- Instanced bent leaf shapes with a painted vein texture give dense planting cheaply.
- A state value shown twice in the world (24-bulb arc and a brass dial with a gold wedge) makes "hours" visible without reading.
- Keep night lighting at about 60% of day: darker hides the thing being measured.

## Night newsroom (FocusBeat Evidence Desk, 2026-12-30)
- A dark interior reads rich when a lit "world outside" sits behind it: sky gradient canvas, box buildings with random lit-window textures, a glossy water strip and a row of glow sprites that wake up as the reward.
- Put the data on an in-scene screen (canvas texture, font shrinks to fit) so the 3D view teaches, not just decorates; move the camera to each work station.
- Cheap life: spinning reels and records, VU meters from small boxes, a nodding engineer, pulsing speaker cones, steam sprites.
- Frame every station with the whole screen and the channel labels visible; check with screenshots.

## Fjord field station (Lens Station, 2026-12-31)
- A big window wall with a painted world behind it (flat-shaded snow mountains, animated sea, pine cones, one red boat) makes a small interior feel huge.
- Keep mountains low enough that snow peaks and sky both show; tall ones turn the window into a grey wall.
- Specimen images go in a flat 2D eyepiece above the 3D scene: crisp, honest, and it works without WebGL.
- Widen a field by staggering the rows of a mirrored tile; plain mirrored tiling looks like a kaleidoscope. Label it "built from a real micrograph".
- A character dressed for the job (long coat over an existing rig) is cheap and reads at once.
