"""Printable EN and ES booklet for the Nutrition, Digestion and Metabolism Revision Hub.
Run: python tools/make-nutrition-booklet.py
HTML + CSS printed to A4 by headless Edge. All numbers are invented practice data."""
import pathlib, subprocess, tempfile, re, json

ROOT = pathlib.Path(__file__).resolve().parents[1]
HUB = ROOT / "secondary/us-pathway/junior-high/usdp-junior-high-life-science-7/module-5-nutrition-digestion-and-metabolism/revision-hub"
EDGE = r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
CSS = re.search(r'CSS = """(.*?)"""', (ROOT / "tools/make-hub-booklet.py").read_text(encoding="utf-8"), re.S).group(1)
CREDITS = json.loads((HUB / "photos" / "credits.json").read_text(encoding="utf-8"))


def photo(f, cap, h):
    return f'<figure><img src="{(HUB / "photos" / (f + ".jpg")).as_uri()}" style="height:{h}mm" alt=""><figcaption>{cap}</figcaption></figure>'


def table(rows):
    return "<table>" + "".join("<tr>" + "".join(f"<{'th' if i == 0 else 'td'}>{c}</{'th' if i == 0 else 'td'}>" for c in r) + "</tr>" for i, r in enumerate(rows)) + "</table>"


def content(es):
    t = lambda en, sp: sp if es else en
    ph = lambda f, h=38: photo(f, t("Photo", "Foto") + f': {CREDITS[f]["who"]}, Wikimedia Commons, {CREDITS[f]["lic"]}', h)
    L = []

    def lesson(title, key, worked, extra, checks, answers):
        L.append(dict(title=title, key=key, worked=worked, extra=extra, checks=checks, answers=answers))

    lesson(t("The bite and its route", "El bocado y su recorrido"),
        t("A <b>nutrient</b> is a substance in food that the body uses for energy, building or control. Crust gives <b>starch</b>, cheese gives <b>protein</b> and <b>fat</b>; water, vitamins and minerals count too. The food tube is continuous: mouth, oesophagus, stomach, small intestine (first part: <b>duodenum</b>), large intestine, rectum, anus.",
          "Un <b>nutriente</b> es una sustancia del alimento que el cuerpo usa para energía, construcción o regulación. La masa aporta <b>almidón</b> y el queso <b>proteína</b> y <b>grasa</b>; el agua, las vitaminas y los minerales también cuentan. El tubo digestivo es continuo: boca, esófago, estómago, intestino delgado (primera parte: <b>duodeno</b>), intestino grueso, recto y ano."),
        t("<b>Mechanical</b> digestion only makes pieces smaller (teeth, churning). <b>Chemical</b> digestion makes new, smaller molecules with enzymes: <b>amylase</b> in saliva turns starch into shorter chains and maltose, so bread tastes sweeter. <b>Peristalsis</b> is the wave of squeezing that moves food. In the stomach, acid gives <b>pepsin</b> the conditions to start on protein.",
          "La digestión <b>mecánica</b> solo hace trozos menores (dientes, revolver). La <b>química</b> crea moléculas nuevas y menores con enzimas: la <b>amilasa</b> de la saliva convierte el almidón en cadenas cortas y maltosa, y por eso el pan sabe más dulce. El <b>peristaltismo</b> es la onda de contracción que mueve el alimento. En el estómago, el ácido da a la <b>pepsina</b> las condiciones para empezar con las proteínas."),
        '<div class="two">' + ph("torso", 52) + ph("teeth", 52) + "</div>",
        [t("Is grinding a nut with your molars mechanical or chemical?", "¿Triturar una nuez con las muelas es mecánico o químico?"),
         t("What moves food down the oesophagus?", "¿Qué mueve el alimento por el esófago?"),
         t("Name a nutrient that gives no energy.", "Nombra un nutriente que no dé energía.")],
        [t("Mechanical: same substances, smaller pieces.", "Mecánico: mismas sustancias, trozos menores."),
         t("Peristalsis.", "El peristaltismo."),
         t("Water (or a vitamin or mineral).", "El agua (o una vitamina o mineral).")])

    lesson(t("Helpers outside the tube", "Ayudantes fuera del tubo"),
        t("Food never passes through these three. The <b>liver</b> makes <b>bile</b>; the <b>gallbladder</b> stores it; the <b>pancreas</b> sends <b>enzymes</b> and <b>bicarbonate</b> through ducts into the duodenum. Bicarbonate makes the stomach contents less acidic.",
          "El alimento nunca pasa por estos tres. El <b>hígado</b> produce <b>bilis</b>, la <b>vesícula</b> la guarda y el <b>páncreas</b> envía <b>enzimas</b> y <b>bicarbonato</b> por conductos al duodeno. El bicarbonato reduce la acidez de lo que llega del estómago."),
        t("Bile <b>emulsifies</b> fat: big drops become many small ones. The molecules are unchanged, so this is physical; then <b>lipase</b> digests them. A cube of side 2 has surface 24; cut into 8 cubes of side 1 it has 48, with the same volume, 8.",
          "La bilis <b>emulsiona</b> la grasa: las gotas grandes se vuelven muchas pequeñas. Las moléculas no cambian, así que es físico; después la <b>lipasa</b> las digiere. Un cubo de lado 2 tiene superficie 24; cortado en 8 cubos de lado 1 tiene 48, con el mismo volumen, 8."),
        ph("ducts", 55) + t("", "<p>En el esquema (en inglés): <b>liver</b> = hígado, <b>gallbladder</b> = vesícula biliar, <b>pancreas</b> = páncreas, <b>duct</b> = conducto, <b>common bile duct</b> = conducto colédoco, <b>stomach</b> = estómago, <b>oesophagus</b> = esófago, <b>small intestine</b> = intestino delgado.</p>"),
        [t("Which organ makes bile, and which stores it?", "¿Qué órgano produce la bilis y cuál la guarda?"),
         t("Why do small fat droplets digest faster?", "¿Por qué se digieren antes las gotitas pequeñas?"),
         t("Is bile an enzyme?", "¿Es la bilis una enzima?")],
        [t("The liver makes it; the gallbladder stores it.", "La produce el hígado y la guarda la vesícula."),
         t("More surface for lipase to work on.", "Más superficie para la lipasa."),
         t("No: it emulsifies.", "No: emulsiona.")])

    lesson(t("Enzymes and substrates", "Enzimas y sustratos"),
        t("An <b>enzyme</b> is a protein that speeds up a reaction. Its <b>substrate</b> fits the <b>active site</b>; products leave and the enzyme works again. Heat or strong acid can change its shape so the substrate no longer fits well.",
          "Una <b>enzima</b> es una proteína que acelera una reacción. Su <b>sustrato</b> encaja en el <b>sitio activo</b>; salen los productos y la enzima vuelve a actuar. El calor o un ácido fuerte pueden cambiar su forma y el sustrato ya no encaja bien."),
        t("With little <b>lactase</b>, more lactose reaches the large intestine whole, and bacteria break it down, making gas. To test the effect of lactase, change only the lactase: keep the number of pairs and the time the same.",
          "Con poca <b>lactasa</b>, más lactosa llega entera al intestino grueso y las bacterias la descomponen y producen gas. Para probar el efecto de la lactasa, cambia solo la lactasa: mantén el número de pares y el tiempo."),
        table([[t("Enzyme", "Enzima"), t("Substrate", "Sustrato"), t("Products", "Productos")],
               [t("amylase", "amilasa"), t("starch", "almidón"), t("shorter chains, maltose", "cadenas cortas, maltosa")],
               [t("protease", "proteasa"), t("protein", "proteína"), t("amino acids", "aminoácidos")],
               [t("lipase", "lipasa"), t("fat", "grasa"), t("fatty acids and other parts", "ácidos grasos y otras piezas")],
               [t("maltase", "maltasa"), t("maltose", "maltosa"), t("glucose + glucose", "glucosa + glucosa")],
               [t("lactase", "lactasa"), t("lactose", "lactosa"), t("glucose + galactose", "glucosa + galactosa")]]) + ph("bread", 38),
        [t("A maltase splits 5 maltose molecules. How many glucose units?", "Una maltasa divide 5 moléculas de maltosa. ¿Cuántas glucosas?"),
         t("Why can a protease not digest starch?", "¿Por qué una proteasa no digiere el almidón?"),
         t("What happens to an enzyme after the products leave?", "¿Qué le pasa a la enzima cuando salen los productos?")],
        ["10.", t("Starch does not fit its active site.", "El almidón no encaja en su sitio activo."),
         t("It is unchanged and can work again.", "Queda igual y puede actuar otra vez.")])

    lesson(t("Absorption and surface", "Absorción y superficie"),
        t("<b>Absorption</b> is small products passing through the lining into blood or lymph, mostly in the small intestine. <b>Villi</b> and <b>microvilli</b> give a huge surface; the lining is thin and has <b>capillaries</b>. Glucose and amino acids go to the blood, then the <b>liver</b> (which can store glucose as <b>glycogen</b>), then the heart. Most fat products enter the <b>lymph</b> first.",
          "La <b>absorción</b> es el paso de los productos pequeños por la pared hacia la sangre o la linfa, sobre todo en el intestino delgado. Las <b>vellosidades</b> y <b>microvellosidades</b> dan una superficie enorme; la pared es fina y tiene <b>capilares</b>. Glucosa y aminoácidos pasan a la sangre, luego al <b>hígado</b> (que puede guardar glucosa como <b>glucógeno</b>) y al corazón. La mayoría de las grasas entran antes en la <b>linfa</b>."),
        t("A flat strip 10 cm long and a folded 30 cm strip fit the same 10 cm gap: 3 times the area. Folding creates no paper. 10 lactose pairs, all split, make 20 singles; if the lining moves 12 per run, 8 wait, and more lactase would not help. Water is absorbed in both intestines. <b>Fibre</b> adds bulk; microbes use some; the rest is <b>egested</b> from the rectum.",
          "Una tira plana de 10 cm y una plegada de 30 cm caben en el mismo hueco de 10 cm: 3 veces más área. Plegar no crea papel. 10 pares de lactosa divididos dan 20 unidades; si la pared pasa 12 por ronda, esperan 8, y más lactasa no ayudaría. El agua se absorbe en los dos intestinos. La <b>fibra</b> aporta volumen; los microbios usan parte; el resto se <b>expulsa</b> desde el recto."),
        ph("villi", 48),
        [t("Why is a thin lining useful?", "¿Por qué es útil una pared fina?"),
         t("A 12 cm strip is replaced by a folded 36 cm strip. How many times the area?", "Una tira de 12 cm se cambia por una plegada de 36 cm. ¿Cuántas veces más área?"),
         t("Which organ gets gut blood first?", "¿Qué órgano recibe primero la sangre del intestino?")],
        [t("Products travel a shorter distance into the blood.", "Los productos recorren menos hasta la sangre."), "3.", t("The liver.", "El hígado.")])

    lesson(t("Energy and building", "Energía y construcción"),
        t("In cells: <b>glucose + oxygen → carbon dioxide + water</b>, with energy captured in <b>ATP</b> and some released as heat. It starts outside the <b>mitochondria</b> and many later steps happen inside them. <b>Breathing</b> moves air; <b>digestion</b> breaks food down; <b>respiration</b> releases energy in cells, all the time, even at rest.",
          "En las células: <b>glucosa + oxígeno → dióxido de carbono + agua</b>, con energía guardada en <b>ATP</b> y parte liberada como calor. Empieza fuera de las <b>mitocondrias</b> y muchos pasos posteriores ocurren dentro. <b>Ventilar</b> mueve aire; la <b>digestión</b> descompone alimento; la <b>respiración celular</b> libera energía en las células, siempre, incluso en reposo."),
        t("<b>Metabolism</b> is all the body's chemical reactions, building and breaking down. Amino acids build proteins; fats build cell membranes; vitamin C helps make collagen; iron makes haemoglobin, which carries oxygen; water is where reactions happen. Vitamins, minerals and water give no food energy. A running muscle uses ATP faster, so breathing and heart rate rise.",
          "El <b>metabolismo</b> son todas las reacciones químicas del cuerpo, las que construyen y las que descomponen. Los aminoácidos forman proteínas; las grasas, membranas; la vitamina C ayuda a hacer colágeno; el hierro, hemoglobina, que lleva oxígeno; en el agua ocurren las reacciones. Vitaminas, minerales y agua no dan energía. Un músculo que corre gasta ATP más deprisa y suben la respiración y el pulso."),
        ph("runner", 45),
        [t("Write the word equation for aerobic respiration.", "Escribe la ecuación con palabras de la respiración aerobia."),
         t("Why does a resting cell still respire?", "¿Por qué una célula en reposo sigue respirando?"),
         t("What is iron used to make?", "¿Para fabricar qué se usa el hierro?")],
        [t("Glucose + oxygen → carbon dioxide + water (energy in ATP).", "Glucosa + oxígeno → dióxido de carbono + agua (energía en ATP)."),
         t("It needs energy to pump, repair and keep warm.", "Necesita energía para bombear, reparar y mantener el calor."),
         t("Haemoglobin.", "Hemoglobina.")])

    lesson(t("Reading the packet", "Leer la etiqueta"),
        t("Label numbers are for <b>one serving</b>. Check the <b>serving size</b> in grams and the <b>servings per package</b>. A food <b>Calorie</b> is a unit of energy (a kilocalorie). To find an amount, multiply by the number of servings eaten.",
          "Las cifras de la etiqueta son para <b>una ración</b>. Mira el <b>tamaño de la ración</b> en gramos y las <b>raciones por envase</b>. Una <b>Caloría</b> alimentaria es una unidad de energía (una kilocaloría). Para saber una cantidad, multiplica por las raciones comidas."),
        t("<b>Fair comparison uses equal masses.</b> Bar A: 20 g serving, 2 g fibre, 4 g sugar. Bar B: 30 g, 2.5 g fibre, 3 g sugar. At 60 g, A gives 6 g fibre and 12 g sugar; B gives 5 g and 6 g. Choose A for more fibre, B for less sugar, and ask about another nutrient before saying one is better overall.",
          "<b>Comparar bien exige masas iguales.</b> Barrita A: ración de 20 g, 2 g de fibra, 4 g de azúcar. Barrita B: 30 g, 2,5 g de fibra y 3 g de azúcar. En 60 g, A da 6 g de fibra y 12 g de azúcar; B da 5 g y 6 g. Elige A para más fibra, B para menos azúcar, y mira otro nutriente antes de decir que una es mejor en general."),
        table([[t("", ""), t("Serving", "Ración"), t("Fibre in 60 g", "Fibra en 60 g"), t("Sugar in 60 g", "Azúcar en 60 g")],
               ["A", "20 g", "6 g", "12 g"], ["B", "30 g", "5 g", "6 g"]]) + ph("pizza", 42),
        [t("A serving is 25 g with 2 g fibre. How much fibre in 100 g?", "Una ración de 25 g tiene 2 g de fibra. ¿Cuánta hay en 100 g?"),
         t("A pack has 4 servings of 35 g. What is its mass?", "Un paquete tiene 4 raciones de 35 g. ¿Cuánto pesa?"),
         t("What does a food Calorie measure?", "¿Qué mide una Caloría de alimento?")],
        ["8 g.", "140 g.", t("Energy.", "Energía.")])
    return L


def build(es):
    t = lambda en, sp: sp if es else en
    lessons = content(es)
    name = t("Nutrition, Digestion and Metabolism", "Nutrición, digestión y metabolismo")
    foot = lambda n: f'<div class="foot"><span>Discovery Lab · {name}</span><span>{n}</span></div>'
    cover = (f'<div class="page cover"><div class="pill">{t("REVISION BOOKLET", "CUADERNILLO DE REPASO")}</div><h1>{t("From pizza crust <em>to your next breath</em>", "De la masa de pizza <em>a tu próximo aliento</em>")}</h1>'
             f'<p>{t("Nutrition, digestion and metabolism: six lessons, worked examples, checks and space to write.", "Nutrición, digestión y metabolismo: seis lecciones, ejemplos resueltos, comprobaciones y espacio para escribir.")}</p>'
             f'<ol>{"".join("<li>" + l["title"] + "</li>" for l in lessons)}</ol></div>')
    pages = [cover]
    for i, l in enumerate(lessons, 1):
        pages.append(f'<div class="page"><div class="band"><small>{t("Lesson", "Lección")} {i}</small><h2>{l["title"]}</h2></div><div class="key">{l["key"]}</div><p>{l["worked"]}</p>{l["extra"]}'
                     f'<h3>{t("Check yourself", "Compruébalo")}</h3><ol class="q">{"".join("<li>" + q + "<div class=line></div></li>" for q in l["checks"])}</ol>{foot(i + 1)}</div>')
    planner = [t("My claim", "Mi afirmación"), t("The evidence or measured comparison", "La prueba o comparación medida"), t("The mechanism", "El mecanismo"), t("One limit", "Un límite"), t("My next test", "Mi siguiente prueba")]
    case = t("Bryn says: a glass of milk goes into the pancreas and from there straight to the leg muscles. Correct the route and explain what happens to the lactose on the way.",
             "Bryn dice: un vaso de leche entra en el páncreas y de ahí va directo a los músculos de las piernas. Corrige el recorrido y explica qué le pasa a la lactosa por el camino.")
    pages.append(f'<div class="page"><div class="band"><small>{t("Long answer", "Respuesta larga")}</small><h2>{t("Build a full explanation", "Construye una explicación completa")}</h2></div><div class="key">{case}</div>'
                 + "".join(f'<h3>{k}. {p}</h3><div class="line"></div><div class="line"></div><div class="line"></div>' for k, p in enumerate(planner, 1)) + foot(8) + "</div>")
    ans = "".join(f"<h3>{i}. {l['title']}</h3><ol class='q'>" + "".join(f"<li>{a}</li>" for a in l["answers"]) + "</ol>" for i, l in enumerate(lessons, 1))
    model = t("Possible long answer: milk goes from mouth to oesophagus, stomach and small intestine; it never enters the pancreas. Lactase on the intestine lining splits lactose into glucose and galactose. These cross into capillaries, travel to the liver and then the heart pumps blood to the muscles. With little lactase, some lactose stays whole and reaches the large intestine, where bacteria use it and make gas. I cannot tell from this how much lactase Bryn has.",
              "Respuesta posible: la leche va de la boca al esófago, estómago e intestino delgado; nunca entra en el páncreas. La lactasa de la pared divide la lactosa en glucosa y galactosa. Estas pasan a los capilares, van al hígado y el corazón bombea la sangre a los músculos. Con poca lactasa, parte de la lactosa sigue entera hasta el intestino grueso, donde las bacterias la usan y producen gas. Con esto no sé cuánta lactasa tiene Bryn.")
    pages.append(f'<div class="page"><div class="band"><small>{t("Answers", "Respuestas")}</small><h2>{t("Check your thinking", "Revisa tu razonamiento")}</h2></div>{ans}<div class="key">{model}</div>{foot(9)}</div>')
    return f'<!doctype html><html lang="{"es" if es else "en"}"><meta charset="utf-8"><title>{name}</title><style>{CSS}</style><body>{"".join(pages)}</body></html>'


tmp = pathlib.Path(tempfile.mkdtemp())
for es, code in ((False, "EN"), (True, "ES")):
    page = tmp / f"booklet-{code}.html"
    page.write_text(build(es), encoding="utf-8")
    out = HUB / f"Nutrition-Revision-Booklet-{code}.pdf"
    out.unlink(missing_ok=True)
    try:  # Edge sometimes prints the file and then does not exit: keep the finished PDF
        subprocess.run([EDGE, "--headless=new", "--disable-gpu", f"--user-data-dir={tmp / ('edge' + code)}", "--no-pdf-header-footer", f"--print-to-pdf={out}", page.as_uri()], check=True, timeout=280, capture_output=True)
    except subprocess.TimeoutExpired:
        if not (out.exists() and out.read_bytes().rstrip().endswith(b"%%EOF")):
            raise
    data = out.read_bytes()
    print(out.name, len(data) // 1024, "KB", len(re.findall(rb"/Type\s*/Page[^s]", data)), "pages")
