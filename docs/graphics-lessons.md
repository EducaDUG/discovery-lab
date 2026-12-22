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
