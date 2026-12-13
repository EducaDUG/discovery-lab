"""Draws the app icon (glowing lab flask with orbit) at every size the app and Android need."""
from PIL import Image, ImageDraw, ImageFilter
S = 1024
def art(full_bleed, circle=True, scale=1.0, bg=True):
    base = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    if bg:
        m = Image.new("L", (S, S), 255 if full_bleed else 0)
        if not full_bleed: ImageDraw.Draw(m).ellipse((8, 8, S - 8, S - 8), fill=255)
        base.paste(Image.new("RGBA", (S, S), (43, 48, 54, 255)), (0, 0), m)
    fg = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(fg)
    c = S / 2
    def box(r): return (c - r, c - r, c + r, c + r)
    def dot(x, y, r, col): d.ellipse((x - r, y - r, x + r, y + r), fill=col)
    d.ellipse(box(330), outline=(150, 156, 163, 255), width=26)
    d.ellipse(box(225), outline=(110, 117, 124, 255), width=24)
    for a0, b0, a1, b1 in ((0, -420, 0, -330), (0, 330, 0, 420), (-420, 0, -330, 0), (330, 0, 420, 0)):
        d.line((c + a0, c + b0, c + a1, c + b1), fill=(220, 224, 228, 255), width=28)
    d.arc(box(330), 180 + 90, 360 - 4, fill=(201, 69, 59, 255), width=54)
    d.arc(box(330), -4, 62, fill=(58, 140, 138, 255), width=54)
    dot(c + 176, c - 138, 78, (227, 178, 48, 255))
    dot(c, c, 44, (255, 255, 255, 255))
    d.line((c, c, c + 176, c - 138), fill=(227, 178, 48, 255), width=30)
    if scale != 1.0:
        n = int(S * scale); small = fg.resize((n, n), Image.LANCZOS)
        fg = Image.new("RGBA", (S, S), (0, 0, 0, 0)); fg.paste(small, ((S - n) // 2, (S - n) // 2))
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
