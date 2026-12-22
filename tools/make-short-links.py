"""Short links for every live simulation: morehumaned.com/dl/<slug> -> the activity page.

Built into this repo's dl/ folder; tools/sync-to-morehumaned.sh copies it to the TOP of morehumaned-site as /dl/
(Diego approved that one folder outside discovery-lab/, 2026-12-07). YouTube shows only ~42 characters of a link, so
slugs are at most 14 characters: https://morehumaned.com/dl/ + slug always shows in full.

Short enough that YouTube shows the whole link in a description. Slugs are stored in data/short-links.json and never
change once assigned (old links keep working). Edit a slug there by hand only before it has been shared.
Run after adding a simulation:  python tools/make-short-links.py
"""
import json, os, re, html

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MAP = os.path.join(ROOT, "data", "short-links.json")
STOP = {"sim", "ext", "the", "and", "of", "a", "lab", "your", "my"}

tree = json.load(open(os.path.join(ROOT, "data", "subjects.json"), encoding="utf8"))["tree"]
sims = []
def walk(node, path):
    """path = real folder parts: a node's "url" override (relative to its parent's folder) wins over its id."""
    for c in node.get("children") or []:
        u = c.get("url")
        if u and not u.startswith(("http", "/")) and path:
            p = os.path.normpath(os.path.join(*path, u)).replace("\\", "/").split("/")
        else:
            p = path + [c["id"]]
        if c.get("type") == "simulation" and c.get("status") == "live":
            if os.path.exists(os.path.join(ROOT, *p, "activity.html")):
                sims.append("/".join(p))
            continue
        walk(c, p)
for r in (tree if isinstance(tree, list) else [tree]):
    walk(r, [r["id"]] if isinstance(tree, list) else [])

links = json.load(open(MAP, encoding="utf8")) if os.path.exists(MAP) else {}
used = set(links)
have = set(links.values())

MAXLEN = 14
def candidates(sim_id):
    words = [w for w in re.split(r"[-_]", sim_id) if w and w not in STOP]
    seen = []
    for n in range(1, len(words) + 1):
        slug = "-".join(words[:n])
        if len(slug) > MAXLEN: break
        seen.append(slug)
    for slug in reversed(seen[:2]):
        yield slug
    yield from seen[2:]
    base = (seen[0] if seen else words[0])[:MAXLEN - 2]
    i = 2
    while True:
        yield f"{base}-{i}"; i += 1

added = 0
for path in sims:
    if path in have:
        continue
    for slug in candidates(path.split("/")[-1]):
        if slug and slug not in used:
            links[slug] = path; used.add(slug); added += 1; break

for slug, path in links.items():
    d = os.path.join(ROOT, "dl", slug)
    os.makedirs(d, exist_ok=True)
    target = "/discovery-lab/" + path + "/activity.html"
    t = html.escape(target)
    open(os.path.join(d, "index.html"), "w", encoding="utf8", newline="\n").write(
        f'<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>Discovery Lab</title>'
        f'<meta name="robots" content="noindex"><link rel="canonical" href="{t}">'
        f'<meta http-equiv="refresh" content="0; url={t}">'
        f'<script>location.replace({json.dumps(target)} + location.search + location.hash);</script></head>'
        f'<body><p><a href="{t}">Open the Discovery Lab simulation</a></p></body></html>\n')

json.dump(dict(sorted(links.items())), open(MAP, "w", encoding="utf8"), indent=1)
assert max(map(len, links)) <= MAXLEN
print(f"{len(links)} short links ({added} new). Longest slug: {max(map(len, links))} chars")
