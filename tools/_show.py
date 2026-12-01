import json,sys
S=sys.argv[1]; a=int(sys.argv[2]); b=int(sys.argv[3])
L=json.load(open(S+"/list.json"))
def find(cfg,name):
    k,_,i=name.partition(":")
    if not i: return cfg[k]
    for q in cfg[k]:
        if str(q.get("id"))==i: return q
for n,(p,name) in enumerate(L[a:b],a):
    cfg=json.load(open(p,encoding="utf8")); q=find(cfg,name)
    short=p.replace("\\","/").split("/")[-2]
    print(f"#{n} {short} {name} ans={q['answer']} id={q.get('id')}")
    print("  Q:",q.get("prompt") or q.get("q") or q.get("question"))
    for o in q["options"]: print("  ",o["id"],o["label"], "<=" if o["id"]==q["answer"] else "")
    es=cfg.get("es",{})
    try:
        eq=find(es,name)
        for o in eq["options"]: print("  es",o["id"],o["label"])
    except Exception as e: print("  es none")
