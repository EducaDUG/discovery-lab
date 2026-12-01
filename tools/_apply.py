import json, re, sys, glob
S = sys.argv[1]
L = json.load(open(S + "/list.json"))
P = {}
for f in sorted(glob.glob("tools/_p/p*.py")):
    ns = {}
    exec(open(f, encoding="utf8").read(), ns)
    P.update(ns["P"])
byfile = {}
for i, (en, es) in P.items():
    byfile.setdefault(L[i][0], []).append((i, L[i][1], en, es))
OPT = re.compile(r'(\{\s*"id"\s*:\s*"(\w+)"\s*,\s*"label"\s*:\s*)"((?:[^"\\]|\\.)*)"')
OPTS = re.compile(r'"options"\s*:\s*\[')


def esc(s):
    return json.dumps(s, ensure_ascii=False)


for p, items in byfile.items():
    s = open(p, "rb").read().decode("utf8")
    for i, name, en, es in items:
        k, _, qid = name.partition(":")
        if qid:
            occ = [m.start() for m in re.finditer(r'"id"\s*:\s*"%s"' % re.escape(qid), s)]
        else:
            occ = [m.start() for m in re.finditer(r'"%s"\s*:\s*\{' % k, s)]
        done = 0
        for oi in reversed(range(len(occ))):
            om = OPTS.search(s, occ[oi])
            if not om:
                continue
            end = s.index("]", om.end())
            seg = s[om.end():end]
            lang = en if oi == 0 else es

            def sub(m):
                if m.group(2) in lang:
                    return m.group(1) + esc(lang[m.group(2)])
                return m.group(0)

            s = s[:om.end()] + OPT.sub(sub, seg) + s[end:]
            done += 1
        if done == 0:
            print("NOT FOUND", i, p, name)
    import time
    for _t in range(6):
        try:
            open(p, "wb").write(s.encode("utf8")); break
        except OSError as e:
            print("retry", p[-40:], e); time.sleep(1.5)
print("applied", len(P))
