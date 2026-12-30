"""Printable EN and ES booklet for the Plants Revision Hub. Run: python tools/make-plants-booklet.py
HTML + CSS printed to A4 by headless Edge. All numbers are invented practice data."""
import pathlib, subprocess, tempfile, re, json

ROOT = pathlib.Path(__file__).resolve().parents[1]
HUB = ROOT / "secondary/us-pathway/junior-high/usdp-junior-high-life-science-7/module-3-plants-food-and-energy/revision-hub"
EDGE = r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
# same page design as the first hub booklet
CSS = re.search(r'CSS = """(.*?)"""', (ROOT / "tools/make-hub-booklet.py").read_text(encoding="utf-8"), re.S).group(1)

def photo(f, cap, h=46):
    return f'<figure><img src="{(HUB / "photos" / (f + ".jpg")).as_uri()}" style="height:{h}mm" alt=""><figcaption>{cap}</figcaption></figure>'

def credit(k):
    c = json.loads((HUB / "photos" / "credits.json").read_text(encoding="utf-8"))[k]
    return f'{c["who"]}, Wikimedia Commons, {c["lic"]}'

def table(rows):
    return "<table>" + "".join("<tr>" + "".join(f"<{'th' if i == 0 else 'td'}>{c}</{'th' if i == 0 else 'td'}>" for c in r) + "</tr>" for i, r in enumerate(rows)) + "</table>"

def graph(t):
    X = lambda i: 45 + i * 45
    Y = lambda v: 110 - v * 0.4
    s = '<svg viewBox="0 0 210 135"><line x1="30" y1="110" x2="200" y2="110" stroke="#333"/><line x1="30" y1="10" x2="30" y2="110" stroke="#333"/>'
    pts = [(0, 100), (1, 180), (2, 220), (3, 220)]
    s += '<polyline fill="none" stroke="#0e9c86" stroke-width="2" points="' + " ".join(f"{X(a)},{Y(b)}" for a, b in pts) + '"/>'
    s += "".join(f'<circle cx="{X(a)}" cy="{Y(b)}" r="3" fill="#f2a93b"/><text x="{X(a)}" y="{Y(b) - 6}" text-anchor="middle">{b} g</text><text x="{X(a)}" y="120" text-anchor="middle">{a + 1}</text>' for a, b in pts)
    s += f'<text x="115" y="132" text-anchor="middle">{t("Lamp setting", "Nivel de la lámpara")}</text>'
    return s + "</svg>"

def content(es):
    t = lambda en, sp: sp if es else en
    ph = lambda f, h=38: photo(f, t("Photo", "Foto") + ": " + credit(f), h)
    L = []
    def lesson(title, key, worked, extra, checks, answers):
        L.append(dict(title=title, key=key, worked=worked, extra=extra, checks=checks, answers=answers))

    lesson(t("Seeds, fresh mass and dry mass", "Semillas, masa fresca y masa seca"),
        t("A seed holds an <b>embryo</b> (young plant) inside a <b>seed coat</b>. The <b>cotyledons</b> of a bean store food from the parent plant. <b>Germination</b> is the start of growth: water enters, oxygen is used to release energy from the stores, and the root usually appears first. A <b>viable</b> seed is alive and able to grow. Swelling alone is not growth.",
          "La semilla guarda un <b>embrión</b> (planta joven) dentro de una <b>cubierta</b>. Los <b>cotiledones</b> de la judía almacenan alimento de la planta madre. La <b>germinación</b> es el comienzo del crecimiento: entra agua, se usa oxígeno para liberar energía de las reservas y suele aparecer primero la raíz. Una semilla <b>viable</b> está viva y puede crecer. Hincharse no es crecer."),
        t("<b>Water held = fresh mass − dry mass.</b> A lettuce leaf is 14 g fresh and 1 g dry, so it held 14 − 1 = <b>13 g</b> of water. A fair germination test changes one thing (for example water) and keeps seed type, number, air and temperature the same.",
          "<b>Agua contenida = masa fresca − masa seca.</b> Una hoja de lechuga pesa 14 g fresca y 1 g seca: tenía 14 − 1 = <b>13 g</b> de agua. Una prueba justa de germinación cambia una sola cosa (por ejemplo el agua) y mantiene iguales el tipo y número de semillas, el aire y la temperatura."),
        ph("bean", 44),
        [t("A courgette slice is 24 g fresh and 3 g dry. How much water did it hold?", "Una rodaja de calabacín pesa 24 g fresca y 3 g seca. ¿Cuánta agua contenía?"), t("What happens to a bean's food store while it germinates?", "¿Qué pasa con la reserva de la judía mientras germina?"), t("Why can a seedling gain fresh mass yet lose dry mass in the dark?", "¿Por qué una plántula a oscuras puede ganar masa fresca y perder masa seca?")],
        ["21 g.", t("It is used up for growth and respiration.", "Se gasta en crecer y respirar."), t("It takes in water but uses stored food in respiration, and cannot photosynthesise.", "Absorbe agua pero gasta reservas al respirar y no puede hacer fotosíntesis.")])

    lesson(t("Transport: roots, pipes and pores", "Transporte: raíces, tubos y poros"),
        t("A <b>root hair</b> is a long extension of one cell; many give a large surface. Water enters by <b>osmosis</b>. <b>Nitrate</b> supplies nitrogen for proteins; <b>magnesium</b> is part of chlorophyll. <b>Xylem</b> carries water and dissolved minerals up. <b>Phloem</b> carries sugar, mainly <b>sucrose</b>, from a <b>source</b> (mature leaf) to a <b>sink</b> (fruit, growing root).",
          "Un <b>pelo radical</b> es una prolongación de una célula; muchos dan gran superficie. El agua entra por <b>ósmosis</b>. El <b>nitrato</b> aporta nitrógeno para las proteínas; el <b>magnesio</b> forma parte de la clorofila. El <b>xilema</b> sube agua y minerales disueltos. El <b>floema</b> lleva azúcar, sobre todo <b>sacarosa</b>, de una <b>fuente</b> (hoja madura) a un <b>sumidero</b> (fruto, raíz que crece)."),
        t("<b>Stomata</b> are pores between two <b>guard cells</b>. Open: carbon dioxide gets in and water vapour gets out (<b>transpiration</b>). Closed: water is saved but less carbon dioxide arrives.",
          "Los <b>estomas</b> son poros entre dos <b>células guarda</b>. Abiertos: entra dióxido de carbono y sale vapor de agua (<b>transpiración</b>). Cerrados: se ahorra agua pero llega menos dióxido de carbono."),
        '<div class="two">' + ph("roothair") + ph("stoma") + "</div>",
        [t("Name two things that xylem carries.", "Nombra dos cosas que lleva el xilema."), t("Why can a freshly transplanted plant droop?", "¿Por qué puede decaer una planta recién trasplantada?"), t("Why does a clear bag round a leafy shoot mist up?", "¿Por qué se empaña una bolsa puesta en un brote con hojas?")],
        [t("Water and dissolved minerals.", "Agua y minerales disueltos."), t("Broken root hairs mean less surface for taking up water.", "Al romperse pelos radicales hay menos superficie para absorber agua."), t("Water vapour from the leaves condenses.", "El vapor que sale de las hojas se condensa.")])

    lesson(t("Photosynthesis: how air becomes wood", "Fotosíntesis: cómo el aire se vuelve madera"),
        t("In <b>chloroplasts</b>, <b>chlorophyll</b> absorbs light. <b>Carbon dioxide + water → glucose + oxygen</b>, using light energy. Solid arrows show matter; a dashed arrow shows energy. Light supplies no carbon atoms.",
          "En los <b>cloroplastos</b>, la <b>clorofila</b> absorbe luz. <b>Dióxido de carbono + agua → glucosa + oxígeno</b>, usando energía de la luz. Las flechas continuas son materia; la discontinua, energía. La luz no aporta átomos de carbono."),
        t("<b>A carbon atom's journey:</b> carbon dioxide in air → through a stoma → glucose → sucrose in phloem → cellulose in a new cell wall. Glucose can also be stored as <b>starch</b>. Most of a tree's dry mass comes from carbon dioxide; water adds atoms, and minerals are small but essential.",
          "<b>El viaje de un átomo de carbono:</b> dióxido de carbono del aire → estoma → glucosa → sacarosa por el floema → celulosa en una pared nueva. La glucosa también se guarda como <b>almidón</b>. Casi toda la masa seca de un árbol viene del dióxido de carbono; el agua aporta átomos y los minerales son pocos pero imprescindibles."),
        table([[t("Glucose becomes", "La glucosa forma"), t("Job", "Función")], [t("starch", "almidón"), t("store", "reserva")], [t("sucrose", "sacarosa"), t("transport", "transporte")], [t("cellulose", "celulosa"), t("cell walls", "paredes")]]),
        [t("Name the two materials that go into photosynthesis.", "Nombra los dos materiales que entran en la fotosíntesis."), t("Why can a plant not build glucose from light and water alone?", "¿Por qué una planta no puede fabricar glucosa solo con luz y agua?"), t("Why is light drawn with a dashed arrow?", "¿Por qué la luz se dibuja con flecha discontinua?")],
        [t("Carbon dioxide and water.", "Dióxido de carbono y agua."), t("Glucose needs carbon, which comes from carbon dioxide.", "La glucosa necesita carbono, que viene del dióxido de carbono."), t("It brings energy, not matter.", "Aporta energía, no materia.")])

    lesson(t("Respiration, day and night", "Respiración, de día y de noche"),
        t("<b>Aerobic respiration</b>: glucose + oxygen → carbon dioxide + water, with energy made available for growth, repair and mineral uptake; some spreads as heat. It happens mostly in <b>mitochondria</b>, in all living plant cells, <b>day and night</b>. Roots use sugar sent from leaves or released from stores.",
          "<b>Respiración aerobia</b>: glucosa + oxígeno → dióxido de carbono + agua, y queda energía para crecer, reparar y absorber minerales; parte sale como calor. Ocurre sobre todo en las <b>mitocondrias</b>, en todas las células vivas, <b>de día y de noche</b>. Las raíces usan azúcar que llega de las hojas o de las reservas."),
        t("<b>Net exchange = carbon dioxide in − out.</b> A leaf takes in 14 units and gives out 6: net +8. At night it takes in 0 and gives out 6: net −6. A reading of zero means two equal flows, not that nothing happens. <b>Matter cycles; energy flows through.</b>",
          "<b>Intercambio neto = dióxido de carbono que entra − el que sale.</b> Una hoja toma 14 unidades y suelta 6: neto +8. De noche toma 0 y suelta 6: neto −6. Un cero significa dos flujos iguales, no que no pase nada. <b>La materia circula; la energía fluye.</b>"),
        ph("orchard", 40),
        [t("A leaf takes in 16 and gives out 3. What is the net uptake?", "Una hoja toma 16 y suelta 3. ¿Cuál es la entrada neta?"), t("Do roots respire at midnight? Where does their sugar come from?", "¿Respiran las raíces a medianoche? ¿De dónde sale su azúcar?"), t("What happens to the energy a runner releases as heat?", "¿Qué pasa con la energía que un corredor suelta como calor?")],
        ["13.", t("Yes; from leaves or stores.", "Sí; de las hojas o las reservas."), t("It spreads into the surroundings; it does not return as sunlight.", "Se dispersa en el entorno; no vuelve a ser luz solar.")])

    lesson(t("Limiting factors", "Factores limitantes"),
        t("A <b>limiting factor</b> is a condition holding a process back. <b>Yield</b> is the mass harvested over a stated time. When a graph levels off (a <b>plateau</b>), more of that factor no longer helps; water, carbon dioxide or temperature may be limiting. The graph alone does not say which.",
          "Un <b>factor limitante</b> es una condición que frena un proceso. El <b>rendimiento</b> es la masa cosechada en un tiempo dado. Cuando la gráfica se aplana (<b>meseta</b>), más de ese factor ya no ayuda; pueden limitar el agua, el dióxido de carbono o la temperatura. La gráfica sola no dice cuál."),
        t("Basil gains from setting 1 to 4: 80, 40, 0 g. <b>Temperature:</b> 15 °C gave 130 g, 25 °C 210 g, 35 °C 150 g: 25 °C was best <i>of those tested</i>. Cold slows enzymes; heat disrupts them. <b>Carbon dioxide:</b> 400 ppm 180 g, 600 ppm 210 g, 800 ppm 210 g.",
          "Ganancias de albahaca del nivel 1 al 4: 80, 40, 0 g. <b>Temperatura:</b> 15 °C dio 130 g, 25 °C 210 g y 35 °C 150 g: 25 °C fue la mejor <i>de las probadas</i>. El frío frena las enzimas; el calor las daña. <b>Dióxido de carbono:</b> 400 ppm 180 g, 600 ppm 210 g, 800 ppm 210 g."),
        graph(t),
        [t("Harvests are 30, 55, 65 and 65 g. What are the three gains?", "Las cosechas son 30, 55, 65 y 65 g. ¿Cuáles son las tres ganancias?"), t("Name one benefit and one cost of shade cloth.", "Di una ventaja y un coste de la malla de sombreo."), t("Why might extra carbon dioxide give no extra harvest?", "¿Por qué más dióxido de carbono puede no dar más cosecha?")],
        ["25, 10, 0 g.", t("Less heating and water loss; less light.", "Menos calor y pérdida de agua; menos luz."), t("Something else is limiting by then.", "Para entonces limita otra cosa.")])

    lesson(t("Fair tests and design", "Pruebas justas y diseño"),
        t("Change <b>one factor</b>, measure the response and keep everything else matched. Use several pots; <b>mean = total ÷ number of pots</b>. <b>Water productivity = grams harvested ÷ litres used.</b> A <b>kWh</b> measures energy. A plan must meet <b>every</b> limit.",
          "Cambia <b>un factor</b>, mide la respuesta e iguala todo lo demás. Usa varias macetas; <b>media = total ÷ número de macetas</b>. <b>Productividad del agua = gramos cosechados ÷ litros usados.</b> El <b>kWh</b> mide energía. Un plan debe cumplir <b>todos</b> los límites."),
        t("Limits: 8 L and 6 kWh. A: 5 L, 4 kWh, 300 g (60 g/L). B: 8 L, 6 kWh, 400 g (50 g/L). C: 9 L, 7 kWh, 450 g (50 g/L). C breaks both limits. B gives more food than A. If water drops to 6 L, switch to A: it saves 3 L and 2 kWh and gives 100 g less.",
          "Límites: 8 L y 6 kWh. A: 5 L, 4 kWh, 300 g (60 g/L). B: 8 L, 6 kWh, 400 g (50 g/L). C: 9 L, 7 kWh, 450 g (50 g/L). C se pasa en los dos. B da más comida que A. Si el agua baja a 6 L, se cambia a A: ahorra 3 L y 2 kWh y da 100 g menos."),
        ph("shade", 40),
        [t("A bed gives 210 g with 6 L. What is its water productivity?", "Una parcela da 210 g con 6 L. ¿Cuál es su productividad del agua?"), t("Pots give 33, 39 and 42 g. What is the mean?", "Las macetas dan 33, 39 y 42 g. ¿Cuál es la media?"), t("Lamp and temperature both differ between two beds. What can you conclude about light?", "Dos parcelas difieren en lámpara y temperatura. ¿Qué concluyes sobre la luz?")],
        ["35 g/L.", "38 g.", t("Nothing certain: two factors changed.", "Nada seguro: cambiaron dos factores.")])
    return L

def build(es):
    t = lambda en, sp: sp if es else en
    lessons = content(es)
    name = t("Plants Revision Hub", "Centro de repaso de las plantas")
    foot = lambda n: f'<div class="foot"><span>Discovery Lab · {name}</span><span>{n}</span></div>'
    cover = (f'<div class="page cover"><div class="pill">{t("REVISION BOOKLET", "CUADERNILLO DE REPASO")}</div><h1>{t("Where does a <em>giant tree</em> come from?", "¿De dónde sale un <em>árbol gigante</em>?")}</h1>'
             f'<p>{t("Plants, food and energy: six lessons, worked examples, checks and space to write.", "Plantas, alimento y energía: seis lecciones, ejemplos resueltos, comprobaciones y espacio para escribir.")}</p>'
             f'<ol>{"".join("<li>" + l["title"] + "</li>" for l in lessons)}</ol></div>')
    pages = [cover]
    for i, l in enumerate(lessons, 1):
        pages.append(f'<div class="page"><div class="band"><small>{t("Lesson", "Lección")} {i}</small><h2>{l["title"]}</h2></div><div class="key">{l["key"]}</div><h3>{t("Worked example", "Ejemplo resuelto")}</h3><div class="worked">{l["worked"]}</div>{l["extra"]}'
                     f'<h3>{t("Check yourself", "Compruébalo")}</h3><ol class="q">{"".join("<li>" + q + "<div class=line></div></li>" for q in l["checks"])}</ol>{foot(i + 1)}</div>')
    planner = [t("My claim", "Mi afirmación"), t("The measured comparison", "La comparación medida"), t("The mechanism", "El mecanismo"), t("One limit", "Un límite"), t("The next test", "La siguiente prueba")]
    case = t("Tomato plants in a glasshouse: turning the lamps from medium to high changed the harvest from 620 g to 628 g. A grower wants even stronger lamps. Advise the grower.",
             "Tomates en un invernadero: al pasar la lámpara de media a alta la cosecha cambió de 620 g a 628 g. Se quieren lámparas aún más potentes. Da tu consejo.")
    pages.append(f'<div class="page"><div class="band"><small>{t("Long answer", "Respuesta larga")}</small><h2>{t("Build a full explanation", "Construye una explicación completa")}</h2></div><p>{case}</p>'
                 + "".join(f'<h3>{k}. {p}</h3><div class="line"></div><div class="line"></div><div class="line"></div>' for k, p in enumerate(planner, 1)) + foot(len(pages) + 1) + "</div>")
    ans = "".join(f"<h3>{i}. {l['title']}</h3><ol class='q'>" + "".join(f"<li>{a}</li>" for a in l["answers"]) + "</ol>" for i, l in enumerate(lessons, 1))
    model = t("Possible long answer: stronger lamps are unlikely to help. The gain was only 8 g, so the harvest is near a plateau and another factor, such as water, carbon dioxide or temperature, may be limiting. The two harvests alone cannot show which. Keep the lamp on medium, change only one of them in several matched plants and compare mean harvests.",
              "Respuesta posible: es poco probable que lámparas más potentes ayuden. La ganancia fue de solo 8 g: la cosecha está cerca de una meseta y puede limitar otro factor, como el agua, el dióxido de carbono o la temperatura. Las dos cosechas no dicen cuál. Mantener la lámpara media, cambiar solo uno en varias plantas iguales y comparar medias.")
    pages.append(f'<div class="page"><div class="band"><small>{t("Answers", "Respuestas")}</small><h2>{t("Check your thinking", "Revisa tu razonamiento")}</h2></div>{ans}<div class="key" style="margin-top:4mm">{model}</div>{foot(len(pages) + 1)}</div>')
    return f'<!doctype html><html lang="{"es" if es else "en"}"><meta charset="utf-8"><title>{name}</title><style>{CSS}</style><body>{"".join(pages)}</body></html>'

tmp = pathlib.Path(tempfile.mkdtemp())
for es, code in ((False, "EN"), (True, "ES")):
    page = tmp / f"booklet-{code}.html"
    page.write_text(build(es), encoding="utf-8")
    out = HUB / f"Plants-Revision-Booklet-{code}.pdf"
    out.unlink(missing_ok=True)
    try:  # Edge sometimes prints the file and then does not exit: keep the finished PDF
        subprocess.run([EDGE, "--headless=new", "--disable-gpu", f"--user-data-dir={tmp / ('edge' + code)}", "--no-pdf-header-footer", f"--print-to-pdf={out}", page.as_uri()], check=True, timeout=45)
    except subprocess.TimeoutExpired:
        if not (out.exists() and out.read_bytes().rstrip().endswith(b"%%EOF")):
            raise
    data = out.read_bytes()
    print(out.name, len(data) // 1024, "KB", len(re.findall(rb"/Type\s*/Page[^s]", data)), "pages")
