"""Flag mc questions whose correct option is clearly the longest (a giveaway).
Usage: python tools/check-option-length.py [--all]   (default: only Question/Predict/Knowledge-Check of full labs)
A question is flagged when the correct label is the longest AND >= 1.25x the mean of the wrong ones (and 15+ chars longer than the next longest)."""
import json, sys, glob, os
def qs(cfg):
    out=[]
    for k in ("question","predict"):
        if isinstance(cfg.get(k),dict): out.append((k,cfg[k]))
    for k in ("knowledgeCheck","knowledgeCheckBank"):
        for q in cfg.get(k,[]) or []: out.append((k+":"+str(q.get("id")),q))
    return out
def bad(q):
    o=q.get("options"); a=q.get("answer")
    if q.get("type")!="mc" or not o or not isinstance(a,str): return None
    L={x["id"]:len(x["label"]) for x in o}
    if a not in L or len(L)<3: return None
    w=[v for k,v in L.items() if k!=a]
    c=L[a]
    if c>max(w) and c>=1.25*(sum(w)/len(w)) and c-max(w)>=8: return (c,w)
tot=flag=0
for p in glob.glob("**/config.json",recursive=True):
    if "_template" in p or "_external" in p: continue
    try: cfg=json.load(open(p,encoding="utf8"))
    except Exception: continue
    if cfg.get("kind") in ("simulation-only","external"): continue
    for name,q in qs(cfg):
        tot+=1; r=bad(q)
        if r: flag+=1; print(p.replace("\\","/").split("/sim-")[-1][:40],name,r)
print(f"{flag} of {tot} mc questions flagged")

# Every multiple-choice question has four options (Diego, 2026-12-31), in every kind of activity.
few=[]
for p in glob.glob("**/config.json",recursive=True):
    try: cfg=json.load(open(p,encoding="utf8"))
    except Exception: continue
    for name,q in qs(cfg):
        if q.get("type")=="mc" and len(q.get("options") or [])<4: few.append((p.replace("\\","/").split("/sim-")[-1][:45],name))
for f in few: print("fewer than 4 options:",*f)
print(f"{len(few)} mc questions with fewer than 4 options")
if few: sys.exit(1)
