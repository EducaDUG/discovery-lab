"""Export art for sim-eclipses by running Diego's supplied Eclipses.py (Astra) as-is.
Usage: python -I tools/export-eclipses-art.py <folder with Eclipses.py + 4 PNGs> <out art folder> [--video]"""
import sys, importlib.util
from pathlib import Path
src, out = Path(sys.argv[1]).resolve(), Path(sys.argv[2]).resolve()
spec = importlib.util.spec_from_file_location("eclipses", src/"Eclipses.py"); E = importlib.util.module_from_spec(spec); spec.loader.exec_module(E)
import cv2 as cv, numpy as np
from PIL import Image
out.mkdir(parents=True, exist_ok=True)
Image.fromarray(E.space()).save(out/"space.jpg", quality=86)
def tex(name, size, to):
    im = Image.open(src/name).convert("RGB"); im = im.resize(size, Image.LANCZOS); im.save(out/to, quality=88)
tex("Sun.png", (900, 900), "sun.jpg"); tex("Earth.png", (1400, 700), "earth.jpg"); tex("Moon.png", (1000, 1000), "moon.jpg"); tex("Corona.png", (1000, 1000), "corona.jpg")
if "--video" in sys.argv:
    import av
    for i, sec in enumerate(E.SECONDS):
        n = round(sec * E.FPS); p = out/f"scene{i+1}.mp4"
        with av.open(str(p), "w", options={"movflags": "+faststart"}) as mux:
            tr = mux.add_stream("libx264", rate=E.FPS); tr.width, tr.height, tr.pix_fmt = 1280, 720, "yuv420p"; tr.options = {"crf": "23", "preset": "medium"}
            for j in range(n):
                f = cv.resize(E.frame(i, j / n), (1280, 720), interpolation=cv.INTER_AREA)
                for pk in tr.encode(av.VideoFrame.from_ndarray(f, format="rgb24")): mux.mux(pk)
            for pk in tr.encode(): mux.mux(pk)
        print("scene", i + 1, p.stat().st_size // 1024, "KB", flush=True)
