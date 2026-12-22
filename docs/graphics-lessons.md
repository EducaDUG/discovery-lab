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
