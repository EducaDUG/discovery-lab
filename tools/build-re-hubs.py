#!/usr/bin/env python3
"""Build the six Renewable Energy revision hubs (v2).
Inputs : renewable-energy/_hub/src/mN.json (extracted from the original hubs: lessons, 100+ question banks, scenarios, resources)
Outputs: renewable-energy/_hub/data/mN.js and renewable-energy/module-*/guide-revision-guide/index.html
Run    : python tools/build-re-hubs.py
"""
import json, os, re, sys, html
from collections import Counter
sys.stdout.reconfigure(encoding="utf8")
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "secondary", "us-pathway", "high-school", "renewable-energy")
HUB = os.path.join(ROOT, "_hub")
PH = os.path.join(HUB, "photos")
esc = html.escape

MODS = [
 ("module-1-basics-of-energy-and-key-sources", "Module 1", "The Basics of Energy & Key Renewable Sources", "Energy, Power & the Renewable Pivot", ["#0e7fc4", "#13b5a3", "#ffd23f"], "m1-turbine-nacelle",
  "Primary and secondary energy, thermodynamics, the climate pivot, wind and geothermal. Orbit a wind farm, slide a greenhouse planet through time, sort real energy sources and finish with a mystery 3D game.", ["wind", "greenhouse"], None),
 ("module-2-hydro-bioenergy-and-ocean-energy", "Module 2", "Hydro, Bioenergy & Ocean Energy", "Water, Waste & Waves", ["#1565c0", "#00acc1", "#7ee081"], "m2-dam",
  "Solar cells, hydroelectric dams, biomass and the oceans' tides and waves. Open the gates of a 3D dam, set the Moon for spring and neap tides, then test yourself.", ["dam", "tide"], None),
 ("module-3-assessing-technologies-and-future-grid", "Module 3", "Assessing Technologies & the Future Grid", "Efficiency, Economics & the Grid", ["#6a3fd0", "#2d9cdb", "#ffc145"], "m3-pylons",
  "Efficiency, commercialisation and the valley of death, carbon markets and the grid of the future. Balance a city for 24 hours and upgrade a leaky house with a heat camera.", ["grid", "home"], None),
 ("module-4-foundations-of-sustainability", "Module 4", "Foundations of Sustainability", "The Five Rs, Food & Water", ["#2e9d57", "#1e88a8", "#f4d03f"], "earth-blue-marble",
  "Sustainability, the Five Rs, behaviour and tipping points, food and water. Run a conveyor-belt sorter and try not to cause the Tragedy of the Commons in a shared pond.", ["commons"], {"title": "Five Rs Sorting Conveyor", "blurb": "Crates roll down a belt. Send each one into the right R: Reduce, Reuse, Recycle, Repair or Redistribute."}),
 ("module-5-sustainable-societies-and-biodiversity", "Module 5", "Sustainable Societies & Biodiversity", "People, Sharing & Ecosystems", ["#d1495b", "#edae49", "#00a6a6"], "shibuya-crossing",
  "Society, the sharing economy, population pressure and ecology. Sort sharing-economy models on a 3D belt and run Malthus's population against the food supply from 1800 to 2100.", ["population"], {"title": "Sharing Economy Conveyor", "blurb": "Sort each scenario: social capital, time banking, product service, peer-to-peer or redistribution."}),
 ("module-6-smart-growth-and-built-environment", "Module 6", "Smart Growth & the Built Environment", "Biodiversity, Cities & Smart Growth", ["#00897b", "#5c6bc0", "#ff8a65"], "m6-transit",
  "Conservation economics, species loss, sprawl and smart growth. Link nature reserves with wildlife corridors and plan a city of 10,000 homes, sprawl against smart growth.", ["corridor", "city"], {"title": "Land Value Conveyor", "blurb": "Sort each case: ecosystem services, real estate value, natural resource value or existence value."}),
]
LESSON_PHOTOS = {
 1: [["m1-oil-pumpjack"], ["m1-cooling-towers", "m1-hydro-turbine"], ["solar-farm", "wind-farm"], ["m1-steam-engine", "coal-plant"], ["m1-gas-station"], ["m1-smokestack", "coal-plant"], ["m1-windmill", "wind-farm"], ["wind-farm", "m1-turbine-nacelle"], ["m1-geothermal"], ["m1-heat-pump"]],
 2: [["coal-plant", "m3-pylons"], ["m2-solar-panels", "solar-farm"], ["m2-penstock", "m2-dam", "hydro-dam", "m2-fish-ladder"], ["m2-biomass", "m2-ethanol", "biogas-plant"], ["tidal-station", "m2-tidal-turbine", "m2-wave"]],
 3: [["transmission-towers", "m3-carbon"], ["m3-insulation", "m3-smart-meter"], ["ev-charging", "m3-carbon"], ["m3-pylons", "battery-storage"], ["m3-passive", "m3-smart-meter"]],
 4: [["earth-blue-marble", "m4-landfill"], ["recycling-facility", "m4-repair", "m4-landfill"], ["m4-repair", "m4-landfill"], ["greenhouse-nursery", "m4-farm"], ["m4-drought", "m4-river"]],
 5: [["m5-ancient", "m5-doctor"], ["shibuya-crossing", "m5-crowd"], ["bike-share-hub", "m5-sharing"], ["m5-crowd", "shibuya-crossing"], ["tropical-waterfall", "m5-rainforest", "m5-coral"]],
 6: [["m6-corridor", "m5-rainforest"], ["m5-coral", "tropical-waterfall"], ["m5-rainforest", "m6-corridor"], ["suburban-sprawl-aerial", "m6-sprawl"], ["light-rail-transit", "m6-transit", "m6-downtown", "green-building-solar"]],
}
def spot(x, y, name, hint, why): return {"x": x, "y": y, "name": name, "hint": hint, "why": why}
HOTSPOTS = {
 1: [("wind-farm", "A wind farm in the Scottish uplands", "Wind farm: find the parts", [
        spot(28.5, 31, "rotor blade", "Look at the long thin white arm pointing up from the nearest turbine.", "Blades are shaped like aeroplane wings. Moving air creates lift, which turns the rotor."),
        spot(30.5, 39.5, "nacelle and hub", "The box where the blades meet at the top of the tower.", "The nacelle holds the gearbox and generator. The hub joins the blades to the shaft."),
        spot(29.5, 49, "tower", "The tall white pole holding everything up.", "Taller towers reach faster, smoother wind because ground friction slows the air near the surface."),
        spot(75.5, 40, "second turbine, set well apart", "Look right for another turbine standing on its own.", "Turbines are spaced out so each does not sit in the slow, turbulent wake of the one in front.")]),
      ("m1-geothermal", "Nesjavellir geothermal power station, Iceland", "Geothermal plant: find the parts", [
        spot(62, 15, "steam plume", "The big white cloud rising on the right.", "Most of the plume is condensed water vapour. Underground water heated by the Earth is the energy source."),
        spot(55, 58, "steam pipelines", "Silver pipes snaking across the ground.", "Pipes carry hot steam and water from the wells to the turbines. They bend to cope with expansion."),
        spot(44, 44, "power station buildings", "The long grey buildings in the middle distance.", "Inside, steam spins a turbine connected to a generator, the same idea as in a coal plant but with no burning."),
        spot(92, 41, "natural steam vent", "A small wisp of steam at the far right edge.", "Iceland sits on the Mid-Atlantic Ridge, so heat from the Earth escapes through vents like this.")])],
 2: [("hydro-dam", "A concrete dam with its spillway flowing", "Dam: find the parts", [
        spot(42, 19, "spillway gates", "Look along the top of the dam for the row of machinery.", "Gates control how much water leaves the reservoir. Opening them releases flow when the reservoir is too full."),
        spot(41, 56, "water pouring over the spillway", "The white curtains of falling water.", "Falling water has kinetic energy. At a power station this water is sent through turbines instead."),
        spot(12, 36, "masonry dam wall", "The dark stone wall at the left.", "The dam holds back the reservoir and creates the head, the height difference that gives the water its energy."),
        spot(50, 94, "downstream river channel", "Bottom of the picture, where the water lands.", "Water is returned to the river after use. Releasing it badly can change river temperature and fish habitat.")]),
      ("m2-tidal-turbine", "A SeaGen tidal turbine during construction", "Tidal turbine: find the parts", [
        spot(33, 57, "rotor blade", "The long pale shape lying across the middle left.", "Tidal blades turn slowly but with huge force because water is about 800 times denser than air."),
        spot(62, 45, "hub and bearing", "The big ring where blade and nacelle meet.", "The hub connects each blade to the drive shaft, and the bearing lets the rotor turn."),
        spot(37, 76, "support legs", "The dark steel posts under the turbine.", "In the sea, a tower stands on the seabed and the turbine can be raised out of the water for maintenance."),
        spot(43, 83, "workers for scale", "Look for the person in a yellow vest.", "The people show how big the machine is. Large, strong, slow rotors suit tidal currents.")])],
 3: [("transmission-towers", "High-voltage transmission towers at sunset", "Transmission line: find the parts", [
        spot(19, 56, "steel lattice tower", "The nearest tall frame on the left.", "Lattice towers are light and strong. They hold wires high so people and trees stay clear of them."),
        spot(28.5, 27, "insulators", "Small hanging strings near the end of a cross-arm.", "Insulator strings stop high-voltage electricity flowing into the tower and the ground."),
        spot(61, 45, "next tower in the line", "Look right for the second tower of the same type.", "Power travels at very high voltage so that current, and the heat lost in the wires, stay small."),
        spot(87, 50, "foreground tower frame", "The dark lattice crossing the right side.", "The higher the voltage, the bigger the gap needed between wires, so the bigger the tower.")]),
      ("battery-storage", "A grid-scale battery storage site", "Battery site: find the parts", [
        spot(60, 51, "battery containers", "The rows of dark green boxes in the field.", "Each container holds thousands of cells. Together they store surplus solar and wind for the evening peak."),
        spot(96, 55, "security fence", "The mesh line around the right edge of the site.", "Storage sites are fenced because of the high voltages and large amounts of stored energy."),
        spot(7, 55, "pale inverter and transformer cabinets", "Look for the lighter boxes on the left.", "Batteries store direct current. Inverters convert it to alternating current for the grid."),
        spot(50, 85, "open land beside the grid", "The grass in the foreground.", "Storage can be built quickly on small plots near substations, unlike a new pumped-hydro dam.")])],
 4: [("recycling-facility", "A materials recovery facility", "Recycling plant: find the parts", [
        spot(15, 88, "conveyor belt", "The long dark belt at the bottom left.", "Mixed recyclables travel on belts past screens, magnets and sorters. Contamination is the biggest problem."),
        spot(5, 73, "compressed bales", "Silvery blocks at the far left.", "Sorted material is crushed into bales so it can be shipped to factories as raw material."),
        spot(46, 48, "sorting machines", "The big green and orange machinery in the centre.", "Machines separate paper, plastics and metals. This is the recycle R and also resource recovery."),
        spot(70, 46, "safety banner", "A blue banner on the right-hand rail.", "Resource recovery is industrial work, so worker safety is part of sustainability too.")]),
      ("greenhouse-nursery", "A commercial greenhouse nursery", "Greenhouse: find the parts", [
        spot(45, 48, "glass walls", "The long clear wall of the building.", "Glass lets sunlight in and holds heat, so crops grow in a controlled climate."),
        spot(62, 40, "roof panels", "Look at the roof line along the top.", "Roof vents and panels control temperature and humidity to save energy."),
        spot(52, 54, "entrance sign", "The sign in front of the building.", "Local growers shorten the distance food travels, which reduces transport emissions."),
        spot(53, 67, "flower bed", "The red flowers in the lawn.", "Landscaping around a site is part of land use, but crops under cover can use less water than open fields.")])],
 5: [("bike-share-hub", "A bike-share hub beside a transit station", "Bike-share hub: find the parts", [
        spot(40, 41, "bike-share sign", "Round green and white signs on the building.", "Many people share a fleet instead of each owning a bike. That is a product-service sharing model."),
        spot(35, 9, "elevated rail track", "Look overhead for the concrete structure.", "Shared bikes feed the 'last mile' to rail stations, linking different sharing services together."),
        spot(52, 66, "step-free ramp", "The metal rails sloping up to the doors.", "Access for everyone is part of social sustainability: services must work for all members of society."),
        spot(19, 62, "people waiting", "Two people sit on the low wall at the left.", "Shared public space and services build social capital, the trust and connection between people.")]),
      ("m5-ancient", "Terraces and stone walls at Machu Picchu, Peru", "Machu Picchu: find the parts", [
        spot(30, 69, "farming terraces", "The green stepped slopes in the foreground.", "Terraces hold soil and slow water on steep ground. The Inca fed a mountain city with them."),
        spot(36, 22, "steep mountain peak", "The tall rocky mountain behind the ruins.", "Settlement high in the mountains shows how ancient peoples adapted to their environment."),
        spot(80, 35, "dry-stone walls", "The grey walls on the right.", "Walls made from carefully cut stones, fitted without mortar, have survived earthquakes for centuries."),
        spot(88, 53, "grazing llama", "A small white animal on the upper terrace.", "Llamas carried goods and gave wool and meat: an example of people and ecosystem working together.")])],
 6: [("light-rail-transit", "A very-light-rail tram in a city centre", "Light rail: find the parts", [
        spot(38, 62, "tram body", "The long silver and white vehicle.", "Rail moves many people per lane, so it uses less land and energy per passenger than cars."),
        spot(50, 53, "boarding doors", "The blue-framed openings.", "Step-free doors at street level let everyone board quickly, which keeps transit convenient."),
        spot(20, 14, "multi-storey buildings beside the line", "The brick offices behind the tram.", "Smart growth puts homes, work and shops close to transit so trips are short."),
        spot(70, 82, "green information banner", "The green banner on the fence at the front.", "Public information about new transit helps communities understand and support it.")]),
      ("green-building-solar", "A hotel with rooftop solar", "Green building: find the parts", [
        spot(24, 74, "rooftop solar panels", "The dark blue array on the lower roof.", "Roofs are unused space. Panels there produce power where it is used and need no new land."),
        spot(92, 18, "roof garden", "Look top right for green plants on the roof.", "Green roofs insulate, soak up rain and can cool the city around them."),
        spot(50, 38, "large windows", "The grid of windows on the tall block.", "Windows bring in daylight. Good glazing reduces lighting and heating needs."),
        spot(92, 88, "trees at ground level", "The leafy trees in the bottom right.", "Trees provide shade and cooling, an ecosystem service delivered inside the city.")])],
}
BONUS_NOTE = ""

def read(p): return json.load(open(p, encoding="utf8"))
def words(t): return set(w for w in re.findall(r"[a-z]{5,}", t.lower()))
def plain(h): return re.sub(r"<[^>]+>", " ", h or "")

# ---------------- credits for every photo ----------------
credits = read(os.path.join(PH, "credits.json")) if os.path.exists(os.path.join(PH, "credits.json")) else {}
old = {}
for m in MODS:
    p = os.path.join(ROOT, m[0], "guide-revision-guide", "index.html")
    if not os.path.exists(p): continue
    h = open(p, encoding="utf8").read()
    for fig in re.finditer(r"<figure[^>]*>.*?</figure>", h, re.S):
        s = re.search(r'src="photos/([\w-]+)\.jpg"', fig.group(0)); c = re.search(r"<figcaption>(.*?)</figcaption>", fig.group(0), re.S)
        if s and c:
            m2 = re.search(r"(Photo:.*)$", re.sub(r"\s+", " ", c.group(1)).strip())
            if m2: old[s.group(1)] = m2.group(1)
        if s and s.group(1) not in old: old[s.group(1)] = ""
EXTRA_CREDITS = {"earth-blue-marble": 'Photo: NASA (Reto Stöckli), public domain, via <a href="https://commons.wikimedia.org/wiki/File:Blue_Marble_Eastern_Hemisphere.jpg" target="_blank" rel="noopener">Wikimedia Commons</a>'}
LEGACY = json.load(open(os.path.join(HUB, "photos", "credits-legacy.json"), encoding="utf8"))
def credit_html(stem):
    if stem in LEGACY and stem not in credits: return LEGACY[stem]
    if stem in EXTRA_CREDITS: return EXTRA_CREDITS[stem]
    if stem in credits:
        c = credits[stem]; lic = c["license"]; lu = c.get("licenseUrl") or ""
        return f'Photo: {esc(c["author"])}, {esc(lic)}, via <a href="{c["page"]}" target="_blank" rel="noopener">Wikimedia Commons</a>'
    if stem in old and old[stem]: return old[stem].replace("<a ", '<a target="_blank" rel="noopener" ') if "target=" not in old[stem] else old[stem]
    return "Photo: Wikimedia Commons"
OLD_FILES = {k for k in old}

def photo_path(stem): return f"../../_hub/photos/{stem}.jpg"

# existing photos need to be in _hub/photos (copied earlier); verify
def have(stem): return os.path.exists(os.path.join(PH, stem + ".jpg"))

SORTER_EXTRA = {
 4: [("Aisha stops accepting plastic bags at her shop and sells reusable cloth bags.", "reduce", "Reduce: cutting how much material is used in the first place."),
     ("Marco fills the same glass jar with lunch every week instead of buying disposable containers.", "reuse", "Reuse: using the same item again for the same or a new purpose without reprocessing."),
     ("A repair cafe replaces the zip on a coat so it can be worn for years more.", "repair", "Repair: fixing a worn item so it keeps its life."),
     ("A factory melts scrap aluminium cans and casts them into new cans.", "recycle", "Recycle: waste is reprocessed into new raw material."),
     ("A supermarket gives unsold but safe food to a local food bank.", "redistribute", "Redistribute: moving a surplus to people or places that can use it."),
     ("A school buys one class set of atlases to share instead of one for every pupil.", "reduce", "Reduce: sharing means fewer new products are needed."),
     ("A teenager uses an old pillowcase as a bag for gym clothes.", "reuse", "Reuse: giving an old item a second use without reprocessing it."),
     ("Ravi sews a button back on his coat instead of buying a new coat.", "repair", "Repair keeps the product working."),
     ("A town turns park and kitchen food waste into compost for gardens.", "recycle", "Recycle (resource recovery): waste becomes a new raw material, here nutrients for soil.")],
 5: [("A family rents their spare room to travellers using an app.", "peer-market", "Peer-to-peer: individuals share directly with other individuals through a platform."),
     ("Neighbours take turns minding each other's children, with no money and no record kept.", "social-capital", "Social capital: informal trust and favours between people."),
     ("A gym member pays a monthly fee to use equipment instead of buying machines.", "product-service", "Product service: you pay for the use of a product, not for owning it."),
     ("Unused school supplies are collected and handed to pupils who need them.", "redistribution", "Redistribution: surplus goods move to people who need them."),
     ("A retired electrician spends 2 hours fixing a neighbour's wiring and records 2 hours of credit to spend on a tutor.", "time-banking", "Time banking: one hour of time is worth one hour, whatever the skill."),
     ("A company-owned electric scooter is unlocked and paid for by the minute.", "product-service", "Product service: the company owns it and sells access.")],
 6: [("A mangrove forest shields a coastline from storm waves for free.", "ecosystem-services", "Ecosystem services: free life-support functions from healthy nature."),
     ("A logging company sells timber from an old forest.", "natural-resource", "Natural resource value: the market price of materials taken from nature."),
     ("Thousands donate to protect snow leopards, though they will never see one.", "existence-value", "Existence value: people value something simply for existing."),
     ("A city sells land beside a park for apartments priced by the view.", "real-estate", "Real estate value: market value of land for building."),
     ("Wild bees pollinate orchards, saving farmers millions in hand pollination.", "ecosystem-services", "Ecosystem services: pollination is a free service."),
     ("A mining firm values the copper under a hillside.", "natural-resource", "Natural resource value."),
     ("People pay to keep a wild river free of dams, even if they never visit.", "existence-value", "Existence value: protection for its own sake.")],
}

TEMPLATE = open(os.path.join(HUB, "page.html"), encoding="utf8").read() if os.path.exists(os.path.join(HUB, "page.html")) else None

def build(i, m):
    folder, mod, long_title, short, theme, hero, lede, labs, sorter = m
    d = read(os.path.join(HUB, "src", f"m{i}.json"))
    lessons = d["lessons"]
    # ---- bank normalisation
    bank = []
    for q in d["bank"]:
        text = q.get("question") or q.get("q"); opts = q["options"]
        a = q.get("answerIndex", q.get("answer", 0)); why = q.get("explanation", "")
        why = re.sub(r"^(Correct!|Correct\.)\s*", "", why or "")
        bank.append({"q": text, "options": opts, "a": a if isinstance(a, int) else 0, "why": why, "t": q.get("_topic") or ""})
    # ---- group (facts) = topic if informative else correct answer text
    tc = Counter(b["t"] for b in bank)
    for b in bank:
        b["g"] = b["t"] if b["t"] and 2 <= tc[b["t"]] <= 3 else b["options"][b["a"]].lower()[:40]
    # ---- lesson assignment: M1 uses the 'Lesson N' topic comment; others word overlap with lesson text
    ltxt = [words(l["title"] + " " + plain(l["sub"]) + " " + plain(l["intro"]) + " " + " ".join(plain(x["html"]) for x in l["levels"])) for l in lessons]
    lw = [Counter() for _ in lessons]
    df = Counter()
    for s in ltxt:
        for w in s: df[w] += 1
    for b in bank:
        mm = re.search(r"Lesson (\d+)", b["t"])
        if mm and i == 1: b["lesson"] = min(len(lessons), int(mm.group(1))) - 1; continue
        qs = words(b["q"] + " " + " ".join(b["options"]) + " " + b["why"] + " " + b["t"])
        best, bs = 0, -1
        for k, s in enumerate(ltxt):
            sc = sum(1.0 / df[w] for w in qs & s)
            if sc > bs: best, bs = k, sc
        b["lesson"] = best if bs > 0 else int(bank.index(b) * len(lessons) / len(bank))
    dist = Counter(b["lesson"] for b in bank)
    # ---- ensure every lesson has >= 6 questions (move from the biggest)
    for k in range(len(lessons)):
        while dist[k] < 6:
            big = dist.most_common(1)[0][0]; cand = [b for b in bank if b["lesson"] == big]
            cand[-1]["lesson"] = k; dist[big] -= 1; dist[k] += 1
    # ---- sorter
    sc = d.get("scenarios", []); items = [{"text": s["text"], "answer": s["answer"], "why": re.sub(r"^Correct!\s*", "", s.get("why", ""))} for s in sc]
    items += [{"text": t, "answer": a, "why": w} for (t, a, w) in SORTER_EXTRA.get(i, [])]
    bins = d.get("bins", [])
    ids = {b["id"] for b in bins}
    for it in items:
        if it["answer"] not in ids: print("  !! sorter answer not in bins:", it["answer"])
    # ---- data js
    def clean_html(h): return re.sub(r"^<p>(Lesson \d+|Module Part \d+|Section \d+)[^<]*</p>", "", re.sub(r"\s*(⚠ )?UNVERIFIED:[^<]*", "", h))
    data = {"lessons": [{"id": l["id"], "title": l["title"], "sub": l["sub"], "intro": l["intro"], "levels": [{"n": x["n"], "label": x["label"], "html": clean_html(x["html"])} for x in l["levels"]]} for l in lessons],
            "bank": bank, "resources": d["resources"], "bins": bins}
    os.makedirs(os.path.join(HUB, "data"), exist_ok=True)
    open(os.path.join(HUB, "data", f"m{i}.js"), "w", encoding="utf8").write("export default " + json.dumps(data, ensure_ascii=False) + ";\n")
    # ---- config
    lp = []
    for k in range(len(lessons)):
        stems = [s for s in LESSON_PHOTOS[i][k] if have(s)] if k < len(LESSON_PHOTOS[i]) else []
        lp.append([{"src": photo_path(s), "credit": credit_html(s), "stem": s} for s in stems])
    hs = []
    for (stem, alt, title, spots) in HOTSPOTS[i]:
        hs.append({"src": photo_path(stem), "alt": alt, "title": title, "credit": credit_html(stem), "spots": spots})
    used = []
    for l in lp:
        for p in l:
            if p["stem"] not in used: used.append(p["stem"])
    for (stem, *_r) in HOTSPOTS[i]:
        if stem not in used: used.append(stem)
    if hero not in used: used.append(hero)
    cfg = {"num": i, "title": short, "kicker": f"{mod} · Revision Hub", "theme": theme, "hero": {"photo": photo_path(hero), "lede": lede, "credit": credit_html(hero)},
           "labs": labs, "sorter": ({"title": sorter["title"], "blurb": sorter["blurb"]} if sorter else None), "sorterItems": items if sorter else [],
           "lessonPhotos": [[p for p in l] for l in lp], "hotspots": hs, "pdf": f"module-{i}-study-guide.pdf", "credits": [f"<b>{s}</b>: {credit_html(s)}" for s in used]}
    page = TEMPLATE.replace("{{TITLE}}", esc(f"{mod}: {long_title} Revision Hub")).replace("{{LONG}}", esc(long_title)).replace("{{MOD}}", esc(mod)).replace("{{LEDE}}", esc(lede)).replace("{{N}}", str(i)).replace("{{CFG}}", json.dumps(cfg, ensure_ascii=False)).replace("{{CRUMB}}", esc(f"{mod}: {long_title}"))
    out = os.path.join(ROOT, folder, "guide-revision-guide", "index.html")
    open(out, "w", encoding="utf8").write(page)
    print(f"M{i}: {len(lessons)} lessons, {len(bank)} questions, lesson spread {sorted(dist.items())}, sorter items {len(items)}, photos used {len(used)} ({sum(1 for s in used if not have(s))} missing)")
    return used

if __name__ == "__main__":
    if TEMPLATE is None: sys.exit("missing _hub/page.html")
    allused = set()
    for i, m in enumerate(MODS, 1): allused |= set(build(i, m))
    # slim photos
    try:
        from PIL import Image
        for s in sorted(allused):
            p = os.path.join(PH, s + ".jpg")
            if os.path.exists(p) and os.path.getsize(p) > 260_000:
                im = Image.open(p).convert("RGB"); im.thumbnail((1200, 1200)); im.save(p, quality=78, optimize=True, progressive=True)
    except Exception as e: print("slim skipped", e)
