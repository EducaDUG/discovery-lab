import json,glob,sys
sys.path.insert(0,"tools")
exec(open("tools/check-option-length.py",encoding="utf8").read().split("tot=flag=0")[0])
out=[]
for p in sorted(glob.glob("**/config.json",recursive=True)):
    if "_template" in p or "_external" in p: continue
    try: cfg=json.load(open(p,encoding="utf8"))
    except Exception: continue
    if cfg.get("kind") in ("simulation-only","external"): continue
    for name,q in qs(cfg):
        if bad(q):
            key=name.split(":")[0]; 
            out.append((p,name,q))
import collections
print(len(out), collections.Counter(p for p,_,_ in out).most_common(40))
json.dump([[p,n] for p,n,_ in out],open(sys.argv[1],"w"))
