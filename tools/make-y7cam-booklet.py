#!/usr/bin/env python3
"""Build the Year 7 Cambridge Admission Test revision guide PDFs (English and Spanish).
booklet.html in the site folder renders the same content files as the website; headless Edge prints it to PDF.
Needs the repo served on http://localhost:8099 (python -m http.server 8099 from the repo root).
Usage: python tools/make-y7cam-booklet.py"""
import subprocess, pathlib, sys
ROOT = pathlib.Path(__file__).resolve().parent.parent
SITE = ROOT / "secondary/a-level-pathway/lower-secondary/science/lower-secondary-stage-1/year-7-cambridge-revision"
EDGE = r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
URL = "http://localhost:8099/secondary/a-level-pathway/lower-secondary/science/lower-secondary-stage-1/year-7-cambridge-revision/booklet.html?lang="
for lang in ("en", "es"):
    out = SITE / f"Year7-Cambridge-Revision-Booklet-{lang.upper()}.pdf"
    r = subprocess.run([EDGE, "--headless=new", "--disable-gpu", "--no-pdf-header-footer", "--virtual-time-budget=12000", f"--print-to-pdf={out}", URL + lang], capture_output=True, text=True)
    print(lang, out.name, out.exists() and out.stat().st_size // 1024, "KB", r.returncode)
