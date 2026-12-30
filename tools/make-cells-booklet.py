"""Printable EN and ES booklet for the Cells Revision Hub. Run: python tools/make-cells-booklet.py
HTML + CSS printed to A4 by headless Edge. All numbers are invented practice data."""
import pathlib, subprocess, tempfile, re

ROOT = pathlib.Path(__file__).resolve().parents[1]
HUB = ROOT / "secondary/us-pathway/junior-high/usdp-junior-high-life-science-7/module-2-cells-and-the-microscopic-world/revision-hub"
EDGE = r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
# same page design as the first hub booklet
CSS = re.search(r'CSS = """(.*?)"""', (ROOT / "tools/make-hub-booklet.py").read_text(encoding="utf-8"), re.S).group(1)

def photo(f, cap, h=46):
    return f'<figure><img src="{(HUB / "photos" / (f + ".jpg")).as_uri()}" style="height:{h}mm" alt=""><figcaption>{cap}</figcaption></figure>'

def table(rows):
    return "<table>" + "".join("<tr>" + "".join(f"<{'th' if i == 0 else 'td'}>{c}</{'th' if i == 0 else 'td'}>" for c in r) + "</tr>" for i, r in enumerate(rows)) + "</table>"

def scale_bar(t):
    s = '<svg viewBox="0 0 200 62"><rect x="10" y="6" width="150" height="24" rx="12" fill="#8fd3a5" stroke="#08705f"/>'
    for i in range(3):
        s += f'<rect x="{10 + i * 50}" y="38" width="48" height="5" fill="{"#0e9c86" if i % 2 == 0 else "#f2a93b"}"/><text x="{34 + i * 50}" y="55" text-anchor="middle">30 µm</text>'
    return s + "</svg>"

def graph(t):
    X = lambda c: 40 + c * 50
    Y = lambda v: 60 - (v - 2) * 4.4
    s = '<svg viewBox="0 0 210 135">'
    for v in (-8, -4, 0, 4, 8, 12):
        s += f'<line x1="40" x2="190" y1="{Y(v)}" y2="{Y(v)}" stroke="{"#333" if v == 0 else "#ddd"}"/><text x="35" y="{Y(v) + 3}" text-anchor="end">{f"{v:+d}" if v else "0"}</text>'
    for c in range(4):
        s += f'<text x="{X(c)}" y="118" text-anchor="middle">{c}</text>'
    pts = [(0, 12), (1, 8), (2, 2), (3, -6)]
    s += '<polyline fill="none" stroke="#0e9c86" stroke-width="2" points="' + " ".join(f"{X(a)},{Y(b)}" for a, b in pts) + '"/>'
    s += "".join(f'<circle cx="{X(a)}" cy="{Y(b)}" r="3" fill="#f2a93b"/>' for a, b in pts)
    s += f'<text x="115" y="132" text-anchor="middle">{t("Salt concentration (%)", "Concentración de sal (%)")}</text><text x="10" y="60" transform="rotate(-90 10 60)" text-anchor="middle">{t("Mass change (%)", "Cambio de masa (%)")}</text>'
    return s + "</svg>"

def content(es):
    t = lambda en, sp: sp if es else en
    ph = t("Photo", "Foto")
    L = []
    def lesson(title, key, worked, extra, checks, answers):
        L.append(dict(title=title, key=key, worked=worked, extra=extra, checks=checks, answers=answers))

    lesson(t("A world too small to see", "Un mundo demasiado pequeño para verlo"),
        t("A <b>micrograph</b> is a picture made with a microscope. Order: <b>low power, centre, focus, then higher power and fine focus</b>. Higher power shows a smaller area in more detail; the cells themselves do not change size. <b>1 mm = 1,000 µm</b> (micrometer). <b>Observation</b>: what the image shows. <b>Inference</b>: what you work out. A still picture cannot show a speed; a faint part may simply not be visible. Robert Hooke (1665) named the chambers he saw in cork “cells”.",
          "Una <b>micrografía</b> es una imagen hecha con un microscopio. Orden: <b>poco aumento, centrar, enfocar y después más aumento y enfoque fino</b>. Más aumento muestra menos superficie con más detalle; las células no cambian de tamaño. <b>1 mm = 1.000 µm</b> (micrómetros). <b>Observación</b>: lo que muestra la imagen. <b>Deducción</b>: lo que razonas. Una foto fija no muestra velocidades; una parte tenue puede simplemente no verse. Robert Hooke (1665) llamó «células» a las cámaras que vio en el corcho."),
        t("<b>Scale bar.</b> It stands for a real length. A cell as long as 3 bars of 30 µm is 3 × 30 = <b>90 µm</b>. Enlarging picture and bar together keeps the answer the same. Without a scale you cannot compare real sizes.",
          "<b>Barra de escala.</b> Representa una longitud real. Una célula de 3 barras de 30 µm mide 3 × 30 = <b>90 µm</b>. Si se amplían imagen y barra juntas, el resultado no cambia. Sin escala no se pueden comparar tamaños reales."),
        scale_bar(t) + photo("roothair", f"{ph}: G Lens Microscopist, Megan Gerber, CC BY 4.0", 40),
        [t("A bar is worth 30 µm and a cell is 2½ bars long. How long is it?", "Una barra vale 30 µm y una célula mide 2 barras y media. ¿Cuánto mide?"), t("Why add stain to a faint specimen?", "¿Por qué teñir una muestra tenue?"), t("Is “this cell is busy” an observation?", "¿«Esta célula está ocupada» es una observación?")],
        ["75 µm.", t("So faint parts are easier to see.", "Para ver mejor las partes tenues."), t("No: it is an inference.", "No: es una deducción.")])

    lesson(t("Inside the cell", "Dentro de la célula"),
        t("The <b>cell</b> is the smallest unit of life: it holds water, takes in substances and runs chemical reactions. <b>Membrane</b>: controls entry and exit. <b>Cytoplasm</b>: many reactions. <b>Nucleus</b>: most DNA. <b>Mitochondria</b>: release usable energy by respiration (plants and animals, day and night). <b>Chloroplasts</b>: use light to make sugar from water and carbon dioxide, releasing oxygen. <b>Wall</b>: stiff support outside the membrane. <b>Central vacuole</b>: stores water and dissolved substances.",
          "La <b>célula</b> es la unidad más pequeña de la vida: retiene agua, toma sustancias y realiza reacciones químicas. <b>Membrana</b>: controla entradas y salidas. <b>Citoplasma</b>: muchas reacciones. <b>Núcleo</b>: casi todo el ADN. <b>Mitocondrias</b>: liberan energía mediante la respiración (plantas y animales, día y noche). <b>Cloroplastos</b>: usan la luz para hacer azúcar con agua y dióxido de carbono, liberando oxígeno. <b>Pared</b>: soporte rígido por fuera de la membrana. <b>Vacuola central</b>: guarda agua y sustancias disueltas."),
        t("<b>Watch out.</b> Not every plant cell is green: onion bulb and root cells often have no chloroplasts, but they keep a wall. A plant cell has a membrane <i>and</i> a wall.",
          "<b>Cuidado.</b> No toda célula vegetal es verde: las del bulbo de cebolla o la raíz a menudo no tienen cloroplastos, pero conservan la pared. Una célula vegetal tiene membrana <i>y</i> pared."),
        table([[t("Part", "Parte"), t("Green leaf", "Hoja verde"), t("Cheek", "Mejilla"), t("Onion bulb", "Cebolla")], [t("Membrane, cytoplasm, nucleus, mitochondria", "Membrana, citoplasma, núcleo, mitocondrias"), "✓", "✓", "✓"], [t("Wall", "Pared"), "✓", "✗", "✓"], [t("Large vacuole", "Gran vacuola"), "✓", "✗", "✓"], [t("Chloroplasts", "Cloroplastos"), "✓", "✗", "✗"]]) + photo("elodea", f"{ph}: Juan Carlos Fonseca Mata, CC BY-SA 4.0", 40),
        [t("Which part would you find many of in a very active muscle cell?", "¿Qué parte abundará en una célula muscular muy activa?"), t("Name two things a cheek cell lacks but a leaf cell has.", "Nombra dos cosas que una célula de la mejilla no tiene y una de hoja sí."), t("What does a model made of string fail to show about a membrane?", "¿Qué no muestra un modelo de cordel sobre la membrana?")],
        [t("Mitochondria.", "Mitocondrias."), t("Any two of wall, chloroplasts, large central vacuole.", "Dos entre pared, cloroplastos y gran vacuola central."), t("That it controls which particles cross.", "Que controla qué partículas cruzan.")])

    lesson(t("Shaped for the job", "Con la forma adecuada"),
        t("A <b>specialised</b> cell has features suited to a job. <b>Red blood cell</b>: flexible disc, thin dipped centre (short oxygen path), no nucleus when mature. <b>Neuron</b>: branches receive signals; a long axon carries them away. <b>Root hair</b>: long extension, more surface touching soil water. <b>Amoeba</b>: a single-celled organism that moves, takes in food and removes waste by itself.",
          "Una célula <b>especializada</b> tiene rasgos adaptados a una función. <b>Glóbulo rojo</b>: disco flexible, centro fino hundido (camino corto para el oxígeno), sin núcleo al madurar. <b>Neurona</b>: las ramas reciben señales; el axón largo las lleva lejos. <b>Pelo radicular</b>: prolongación larga, más superficie en contacto con el agua. <b>Ameba</b>: organismo de una célula que se mueve, come y expulsa desechos sola."),
        t("<b>Levels.</b> Cell → <b>tissue</b> (similar cells together) → <b>organ</b> (several tissues: leaf, root, fruit, skin) → <b>organism</b>.", "<b>Niveles.</b> Célula → <b>tejido</b> (células parecidas juntas) → <b>órgano</b> (varios tejidos: hoja, raíz, fruto, piel) → <b>organismo</b>."),
        '<div class="two">' + photo("blood", f"{ph}: Keith Chambers, CC BY-SA 3.0", 40) + photo("amoeba", f"{ph}: Cymothoa exigua, CC BY-SA 3.0", 40) + "</div>",
        [t("Why does a long axon suit a nerve cell?", "¿Por qué le conviene un axón largo a una neurona?"), t("Put in order: organ, organism, cell, tissue.", "Ordena: órgano, organismo, célula, tejido."), t("What would you need to show that an amoeba moved?", "¿Qué necesitas para demostrar que una ameba se movió?")],
        [t("It carries signals over a long distance.", "Lleva señales a gran distancia."), t("Cell, tissue, organ, organism.", "Célula, tejido, órgano, organismo."), t("Pictures at different times, a fixed point and a scale.", "Fotos en distintos momentos, un punto fijo y una escala.")])

    lesson(t("Who moves, and which way?", "¿Quién se mueve y hacia dónde?"),
        t("<b>Concentration</b>: amount in a given volume. Particles move <b>randomly</b>. <b>Diffusion</b>: net spreading from higher to lower concentration; no membrane needed; particles keep moving when even. <b>Selectively permeable membrane</b>: some substances cross more easily. <b>Osmosis</b>: net movement of water through it, from more dilute to more concentrated (at equal pressure). <b>Turgor pressure</b>: the contents pressing on the wall.",
          "<b>Concentración</b>: cantidad en un volumen. Las partículas se mueven <b>al azar</b>. <b>Difusión</b>: reparto neto de mayor a menor concentración; sin membrana; al igualarse, siguen moviéndose. <b>Membrana selectivamente permeable</b>: unas sustancias cruzan más que otras. <b>Ósmosis</b>: movimiento neto de agua a través de ella, de lo más diluido a lo más concentrado (a igual presión). <b>Presión de turgencia</b>: el contenido empujando la pared."),
        t("<b>Salted cucumber.</b> Salt dissolves in the surface moisture → outside more concentrated → net water leaves by osmosis (some still enters) → vacuoles shrink → less pressure on walls → the slice bends. In fresh water, intact cells may firm up again; the wall stops them bursting. Damaged membranes may not recover.",
          "<b>Pepino salado.</b> La sal se disuelve en la humedad → fuera hay más concentración → sale agua neta por ósmosis (algo sigue entrando) → las vacuolas encogen → menos presión en las paredes → la rodaja se dobla. En agua dulce, las células intactas pueden recuperarse; la pared evita que revienten. Con membranas dañadas quizá no."),
        photo("cucumber", f"{ph}: Alabama Extension, CC0", 36) + table([[t("Water in", "Entra"), t("Water out", "Sale"), t("Net", "Neto")], [8, 3, t("5 in", "5 entran")], [5, 5, t("none", "ninguno")], [2, 9, t("7 out", "7 salen")]]),
        [t("12 particles cross right, 5 cross back. Net?", "Cruzan 12 a la derecha y vuelven 5. ¿Neto?"), t("Give an everyday example of diffusion.", "Da un ejemplo cotidiano de difusión."), t("Where does net water go if the outside is saltier?", "¿Hacia dónde va el agua neta si fuera hay más sal?")],
        [t("7 to the right.", "7 a la derecha."), t("Perfume spreading across a room.", "Un perfume que se extiende por una sala."), t("Out of the cell.", "Fuera de la célula.")])

    lesson(t("The potato on the balance", "La patata en la balanza"),
        t("Fair test: change <b>one</b> thing (salt level); keep potato source, dimensions, time, temperature and volume. <b>Blot</b> before weighing. 1% = 1 g salt per 100 mL solution. <b>Percentage change = (final − start) ÷ start × 100</b>, with its sign. <b>Mean</b> = total ÷ number. <b>Range</b> = highest − lowest; a smaller range means more consistent. Repeats use fresh pieces; they cannot fix a biased balance (check with a known mass).",
          "Prueba justa: cambia <b>una</b> cosa (la sal); mantén patata, dimensiones, tiempo, temperatura y volumen. <b>Seca</b> antes de pesar. 1 % = 1 g de sal por 100 mL de disolución. <b>Cambio porcentual = (final − inicial) ÷ inicial × 100</b>, con su signo. <b>Media</b> = suma ÷ número. <b>Rango</b> = máximo − mínimo; menor rango, más consistente. Las repeticiones usan trozos nuevos y no corrigen una balanza sesgada (compruébala con una masa conocida)."),
        t("<b>Worked.</b> 60 g → 51 g: (51 − 60) ÷ 60 × 100 = <b>−15%</b>. On a straight stretch from +2% (at 2) to −6% (at 3), zero is about <b>2.25%</b>: an <b>interpolation</b>, so test 2, 2.25 and 2.5%. It applies to those conditions and that tissue only.",
          "<b>Ejemplo.</b> 60 g → 51 g: (51 − 60) ÷ 60 × 100 = <b>−15 %</b>. En un tramo recto de +2 % (en 2) a −6 % (en 3), el cero está en <b>2,25 %</b>: es una <b>interpolación</b>, así que prueba 2; 2,25 y 2,5 %. Vale solo para esas condiciones y ese tejido."),
        graph(t),
        [t("A 40 g piece ends at 43 g. Percentage change?", "Un trozo de 40 g acaba en 43 g. ¿Cambio porcentual?"), t("Results 4, 5, 9: mean and range?", "Resultados 4, 5, 9: ¿media y rango?"), t("Why use fresh pieces for repeats?", "¿Por qué usar trozos nuevos al repetir?")],
        ["+7.5%." if not es else "+7,5 %.", t("Mean 6, range 5.", "Media 6, rango 5."), t("So each result is independent.", "Para que cada resultado sea independiente.")])

    lesson(t("Repair, and the drooping crop", "Reparar, y el cultivo mustio"),
        t("<b>Cell division</b> makes new cells for growth and repair. A typical skin cell <b>copies its DNA</b> first, so both daughter cells get instructions. Swelling with water makes a cell bigger, not more numerous.",
          "La <b>división celular</b> crea células nuevas para crecer y reparar. Una célula típica de la piel <b>copia su ADN</b> antes, para que las dos hijas reciban instrucciones. Hincharse de agua agranda la célula, pero no aumenta su número."),
        t("<b>Diagnosis.</b> Wet but salty soil: water is taken up more slowly or drawn out, leaves keep losing it, turgor falls. Alternative: damaged roots. Test matched healthy plants at different salt levels with the same light and temperature. Equal wilting at every level would count against salt alone.",
          "<b>Diagnóstico.</b> Tierra húmeda pero salada: el agua entra más despacio o sale, las hojas la siguen perdiendo y baja la turgencia. Alternativa: raíces dañadas. Prueba plantas sanas iguales con varias sales, con la misma luz y temperatura. Si se marchitan igual con todas, no sería solo la sal."),
        table([[t("Measure", "Medida"), t("West bed", "Oeste"), t("East bed", "Este")], [t("Soil", "Suelo"), t("wet", "húmedo"), t("wet", "húmedo")], [t("Salt", "Sal"), "0.2%" if not es else "0,2 %", "2.5%" if not es else "2,5 %"], [t("Leaves", "Hojas"), t("firm", "firmes"), t("limp", "mustias")], [t("Air", "Aire"), "24 °C", "24 °C"]]),
        [t("Why is a swollen cell not an extra cell?", "¿Por qué una célula hinchada no es una célula más?"), t("Name two things to keep the same when testing salt on seedlings.", "Nombra dos cosas que mantener iguales al probar la sal en plántulas."), t("One cell divides twice over. How many cells?", "Una célula y sus hijas se dividen. ¿Cuántas células quedan?")],
        [t("Nothing has divided; it is only bigger.", "No se ha dividido nada: solo es más grande."), t("Light and volume of liquid.", "La luz y el volumen de líquido."), "4."])
    return L

def build(es):
    t = lambda en, sp: sp if es else en
    lessons = content(es)
    name = t("Cells Revision Hub", "Centro de repaso de las células")
    foot = lambda n: f'<div class="foot"><span>Discovery Lab · {name}</span><span>{n}</span></div>'
    cover = (f'<div class="page cover"><div class="pill">{t("REVISION BOOKLET", "CUADERNILLO DE REPASO")}</div><h1>{t("The Case of the <em>Floppy Cucumber</em>", "El caso del <em>pepino blando</em>")}</h1>'
             f'<p>{t("Cells and the microscopic world: six lessons, worked examples, checks and space to write.", "Las células y el mundo microscópico: seis lecciones, ejemplos resueltos, comprobaciones y espacio para escribir.")}</p>'
             f'<ol>{"".join("<li>" + l["title"] + "</li>" for l in lessons)}</ol></div>')
    pages = [cover]
    for i, l in enumerate(lessons, 1):
        pages.append(f'<div class="page"><div class="band"><small>{t("Lesson", "Lección")} {i}</small><h2>{l["title"]}</h2></div><div class="key">{l["key"]}</div><h3>{t("Worked example", "Ejemplo resuelto")}</h3><div class="worked">{l["worked"]}</div>{l["extra"]}'
                     f'<h3>{t("Check yourself", "Compruébalo")}</h3><ol class="q">{"".join("<li>" + q + "<div class=line></div></li>" for q in l["checks"])}</ol>{foot(i + 1)}</div>')
    planner = [t("My claim", "Mi afirmación"), t("The measured comparison", "La comparación medida"), t("The mechanism", "El mecanismo"), t("One limit", "Un límite"), t("The next test", "La siguiente prueba")]
    case = t("Celery sticks left for an hour: in plain water the mean mass rose from 30 g to 33 g; in strong salt water it fell from 30 g to 24 g. Explain both results.",
             "Bastones de apio durante una hora: en agua dulce la masa media subió de 30 g a 33 g; en agua muy salada bajó de 30 g a 24 g. Explica los dos resultados.")
    pages.append(f'<div class="page"><div class="band"><small>{t("Long answer", "Respuesta larga")}</small><h2>{t("Build a full explanation", "Construye una explicación completa")}</h2></div><p>{case}</p>'
                 + "".join(f'<h3>{k}. {p}</h3><div class="line"></div><div class="line"></div><div class="line"></div>' for k, p in enumerate(planner, 1)) + foot(len(pages) + 1) + "</div>")
    ans = "".join(f"<h3>{i}. {l['title']}</h3><ol class='q'>" + "".join(f"<li>{a}</li>" for a in l["answers"]) + "</ol>" for i, l in enumerate(lessons, 1))
    model = t("Possible long answer: plain water is more dilute than the cell contents, so net water entered by osmosis (+10%); strong salt water is more concentrated, so net water left (−20%). This is one kind of tissue for one hour; repeat with fresh matched sticks and several concentrations.",
              "Respuesta posible: el agua dulce está más diluida que el interior de las células, así que entró agua neta por ósmosis (+10 %); el agua muy salada está más concentrada y salió agua neta (−20 %). Es un solo tejido durante una hora: repetir con bastones nuevos y varias concentraciones.")
    pages.append(f'<div class="page"><div class="band"><small>{t("Answers", "Respuestas")}</small><h2>{t("Check your thinking", "Revisa tu razonamiento")}</h2></div>{ans}<div class="key" style="margin-top:4mm">{model}</div>{foot(len(pages) + 1)}</div>')
    return f'<!doctype html><html lang="{"es" if es else "en"}"><meta charset="utf-8"><title>{name}</title><style>{CSS}</style><body>{"".join(pages)}</body></html>'

tmp = pathlib.Path(tempfile.mkdtemp())
for es, code in ((False, "EN"), (True, "ES")):
    page = tmp / f"booklet-{code}.html"
    page.write_text(build(es), encoding="utf-8")
    out = HUB / f"Cells-Revision-Booklet-{code}.pdf"
    out.unlink(missing_ok=True)
    try:  # Edge sometimes prints the file and then does not exit: keep the finished PDF
        subprocess.run([EDGE, "--headless=new", "--disable-gpu", f"--user-data-dir={tmp / ('edge' + code)}", "--no-pdf-header-footer", f"--print-to-pdf={out}", page.as_uri()], check=True, timeout=45)
    except subprocess.TimeoutExpired:
        if not (out.exists() and out.read_bytes().rstrip().endswith(b"%%EOF")):
            raise
    data = out.read_bytes()
    print(out.name, len(data) // 1024, "KB", len(re.findall(rb"/Type\s*/Page[^s]", data)), "pages")
