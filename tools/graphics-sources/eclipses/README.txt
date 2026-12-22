UNDERSTANDING ECLIPSES
High School Earth Science  |  Teacher notes and editable animation

Showing the animation
Use the MP4 to pause and discuss each view in class. The GIF repeats automatically. Both run for 52 seconds and have the same six scenes. All the teaching text appears on screen.

Scene guide
00:00   Solar eclipse. Watch the Moon's shadow reach Earth at new moon.
00:08   One shadow, two views. Compare two places during the same eclipse.
00:16   Solar totality. Watch for the white corona around the Moon.
00:24   Lunar eclipse. Follow the full Moon into Earth's shadow.
00:32   Why does the Moon turn red? Watch the curved edge of the shadow.
00:42   Why not every month? Follow the inclined orbit through both nodes.

Pause and ask

00:04   Where would you have to stand to see the Sun completely covered?
        Stand inside the tip of the Moon's dark central shadow on the sunlit
        side of Earth. The small circle shows the view from that location.

00:12   Two people look up at the same instant. Why do their views differ?
        At the gold dot in the umbra the Moon covers the Sun's entire bright
        face. At the blue dot in the penumbra a crescent of sunlight remains.
        The dots follow the shadow to compare locations at each instant.

00:20   What is the white glow? Why is it easiest to see now?
        The glow comes from the Sun's outer atmosphere, the corona. The Moon
        hides the much brighter photosphere during totality.

00:28   Which object casts the shadow now? How is that different from 00:04?
        Earth casts the shadow on the Moon during a lunar eclipse. The Moon
        casts the shadow on Earth during a solar eclipse.

00:37   Why is the Moon still visible inside Earth's umbra?
        Earth's atmosphere scatters much of the blue light. It also bends
        some of the remaining reddish sunlight into the shadow. The lunar
        surface reflects this light back toward Earth.

00:48   The full Moon is on the far side of Earth from the Sun. Why does
        it miss Earth's shadow here?
        Its orbit is tilted about 5 degrees to Earth's orbital plane. At
        this point it passes above the shadow. An eclipse requires a new
        or full moon near a node, where the Moon crosses that plane.
        Look for the two crossings near 00:45 and 00:50.

How to read the model
The wide shots show the alignments from space. The small circles show the
corresponding sky from Earth. Gold lines trace the edge of the umbra and blue
lines trace the outer edge of the penumbra. Those lines and the shaded cones
make the geometry visible. The eclipse close-ups replay the events at a
different scale. The solar sequence slows around totality.

The scenes compress time and distance. The diagrams enlarge the Sun, Earth,
Moon, shadow footprint and orbital tilt for visibility. Each scene uses its
own scale. The moving footprint illustrates the two regions of a shadow,
independent of any particular eclipse date or predicted path. The copper
color approximates atmospheric effects. Its brightness varies in real eclipses.

The four PNGs are generated illustrations used as surface textures and
coronal detail. The Python program calculates the alignment, shadow geometry,
disk overlap, illumination and motion. The imagery is a classroom simulation.

Running the code
Unzip the folder. Keep Eclipses.py and the four PNG files together.
Open a terminal in that folder with Python 3.11 or newer installed.

    python -m pip install -r requirements.txt
    python Eclipses.py --check
    python Eclipses.py --stills
    python Eclipses.py

The last command creates output/Eclipses.mp4 and output/Eclipses.gif.
The stills command creates six PNGs for discussion or printing.
The script reads only the files in this package and installed fonts.
Use an alternative output directory to keep an earlier render.

    python Eclipses.py --gif --width 960 --out smaller
    python Eclipses.py --video --out video

Editing
Change SECONDS at the top of the script to control scene length. Keep six
even whole numbers to align the GIF frames with the video. Edit SCENES for
the main headings and sentences. The left() function contains the shorter
captions. Use the stills command to check line lengths after changing text.
The renderer tries Georgia and Segoe UI first and uses local alternatives
if needed. On Linux, install the DejaVu serif and sans fonts. Font choice
affects line lengths. The default MP4 is 1600 x 900 at 25 frames per second.
The default GIF is 1120 x 630 at 12.5 frames per second.

NASA Science reading
Why do eclipses happen?
https://science.nasa.gov/eclipses/geometry/

Types of solar eclipses
https://science.nasa.gov/eclipses/types/

Lunar eclipses
https://science.nasa.gov/moon/eclipses/

Atmospheric effects and the color of the Moon during an eclipse
https://science.nasa.gov/solar-system/moon/an-almost-total-lunar-eclipse/
