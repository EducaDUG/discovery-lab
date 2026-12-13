"""Draws the app icon (glowing lab flask with orbit) at every size the app and Android need."""
from PIL import Image, ImageDraw, ImageFilter
S = 1024
def art(full_bleed, circle=True, scale=1.0, bg=True):
    base = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    if bg:
        g = Image.new("RGBA", (S, S))
        d = ImageDraw.Draw(g)
        stops = [(124, 58, 237), (219, 39, 119), (249, 115, 22)]
        for y in range(S):
            t = y / S * 2
            i = min(int(t), 1); f = t - i
            d.line([(0, y), (S, y)], fill=tuple(int(a + (b - a) * f) for a, b in zip(stops[i], stops[i + 1])) + (255,))
        m = Image.new("L", (S, S), 255 if full_bleed else 0)
        if not full_bleed: ImageDraw.Draw(m).ellipse((8, 8, S - 8, S - 8), fill=255)
        base.paste(g, (0, 0), m)
    fg = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(fg)
    W = (255, 255, 255, 255)
    def line(pts, w=44):
        d.line(pts, fill=W, width=w, joint="curve")
        for x, y in (pts[0], pts[-1]): d.ellipse((x - w / 2, y - w / 2, x + w / 2, y + w / 2), fill=W)
    d.polygon([(436, 500), (588, 500), (740, 760), (284, 760)], fill=(253, 224, 71, 255))
    line([(436, 250), (436, 500), (284, 760), (300, 792), (724, 792), (740, 760), (588, 500), (588, 250)])
    line([(390, 250), (634, 250)])
    for x, y, r in ((470, 660, 34), (565, 700, 22), (530, 590, 18), (545, 160, 26), (480, 110, 16)):
        d.ellipse((x - r, y - r, x + r, y + r), fill=W)
    ring = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    ImageDraw.Draw(ring).ellipse((110, 420, 914, 640), outline=(125, 240, 255, 255), width=30)
    ring = ring.rotate(20, resample=Image.BICUBIC)
    ImageDraw.Draw(ring).rectangle((300, 0, 724, 500), fill=(0, 0, 0, 0))
    fg.alpha_composite(ring)
    if scale != 1.0:
        n = int(S * scale); small = fg.resize((n, n), Image.LANCZOS)
        fg = Image.new("RGBA", (S, S), (0, 0, 0, 0)); fg.paste(small, ((S - n) // 2, (S - n) // 2))
    shadow = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    shadow.paste((40, 0, 60, 110), (0, 18), fg.split()[3])
    base.alpha_composite(shadow.filter(ImageFilter.GaussianBlur(20)))
    base.alpha_composite(fg)
    return base
def save(im, size, path):
    im.resize((size, size), Image.LANCZOS).save(path, optimize=True)
round_ = art(False)
save(round_, 192, "icon-192.png"); save(round_, 512, "icon-512.png")
save(art(True, scale=0.8), 512, "icon-maskable.png"); save(art(True, scale=0.9), 180, "icon-180.png")
import os, sys
if len(sys.argv) > 1:
    res = sys.argv[1]
    os.makedirs(res + "/mipmap-xxxhdpi", exist_ok=True)
    save(round_, 192, res + "/mipmap-xxxhdpi/ic_launcher.png")
    save(art(False, scale=0.66, bg=False), 432, res + "/mipmap-xxxhdpi/ic_launcher_foreground.png")
    save(art(True, scale=0.01), 432, res + "/mipmap-xxxhdpi/ic_launcher_background.png")
