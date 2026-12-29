"""Add engine/copyright.js to every page under a published copy of Discovery Lab (run by sync-to-morehumaned.sh).
Usage: python tools/add-copyright.py <folder>. Safe to run twice."""
import os, re, sys

root = os.path.abspath(sys.argv[1])
n = 0
for folder, _, files in os.walk(root):
    for name in files:
        if not name.endswith(".html"):
            continue
        path = os.path.join(folder, name)
        data = open(path, "rb").read()
        if b'http-equiv="refresh"' in data or b"data-dl-copy" in data:
            continue  # instant redirects have nothing to read
        src = os.path.relpath(os.path.join(root, "engine", "copyright.js"), folder).replace(os.sep, "/")
        tag = f'<script src="{src}" defer data-dl-copy></script>\n'.encode()
        ends = [m.start() for m in re.finditer(rb"</body\s*>", data, re.I)]
        i = ends[-1] if ends else len(data)
        open(path, "wb").write(data[:i] + tag + data[i:])
        n += 1
print(f"copyright line added to {n} pages")
