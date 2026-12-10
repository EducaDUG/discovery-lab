"""usage: python tools/fetch-commons-photo.py <outdir> id="File title.jpg" [id2="..."] -> downloads (max 1000px wide) and writes credits.json (merge).
Prints licence + author so it can be verified on the file's own page. Polite UA + sleeps (Commons rate-limits bursts)."""
import sys, json, os, re, time, urllib.request, urllib.parse, io
from PIL import Image
UA = {"User-Agent": "DiscoveryLabEducationalSite/1.0 (educational use)"}
out = sys.argv[1]; os.makedirs(out, exist_ok=True)
cp = os.path.join(out, "credits.json"); credits = json.load(open(cp, encoding="utf-8")) if os.path.exists(cp) else {}
def get(url):
    for _ in range(5):
        try: return urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60).read()
        except Exception as e: time.sleep(8)
    raise SystemExit("failed " + url)
for a in sys.argv[2:]:
    pid, title = a.split("=", 1)
    q = urllib.parse.urlencode({"action": "query", "titles": "File:" + title, "prop": "imageinfo", "iiprop": "url|extmetadata", "iiurlwidth": 1000, "format": "json"})
    d = json.loads(get("https://commons.wikimedia.org/w/api.php?" + q)); p = list(d["query"]["pages"].values())[0]
    i = p["imageinfo"][0]; m = i["extmetadata"]; s = lambda k: re.sub("<[^>]+>", "", m.get(k, {}).get("value", "")).strip()
    time.sleep(4)
    im = Image.open(io.BytesIO(get(i["thumburl"]))).convert("RGB"); im.save(os.path.join(out, pid + ".jpg"), quality=84, optimize=True)
    credits[pid] = {"title": title, "author": s("Artist"), "license": s("LicenseShortName"), "licenseUrl": s("LicenseUrl"), "source": "https://commons.wikimedia.org/wiki/File:" + urllib.parse.quote(title.replace(" ", "_"))}
    print(pid, im.size, credits[pid]["license"], "|", credits[pid]["author"][:50], flush=True); time.sleep(4)
json.dump(credits, open(cp, "w", encoding="utf-8"), indent=1, ensure_ascii=False)
