"""Printable EN and ES booklet for the Biodiversity and Animal Design Revision Hub.
Run: python tools/make-biodiversity-booklet.py
HTML + CSS printed to A4 by headless Edge. All numbers are invented practice data."""
import pathlib, subprocess, tempfile, re, json

ROOT = pathlib.Path(__file__).resolve().parents[1]
HUB = ROOT / "secondary/us-pathway/junior-high/usdp-junior-high-life-science-7/module-4-biodiversity-and-animal-design/revision-hub"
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

    lesson(t("Observing and grouping", "Observar y agrupar"),
        t("<b>Biodiversity</b> is the variety of life: differences within a species, between species and between the places they live. An <b>observation</b> is what you can see or measure; an <b>inference</b> is what you think it means. A <b>vertebrate</b> has a backbone (of bone or of cartilage); an <b>invertebrate</b> has none. A <b>mammal</b> feeds its young on milk and breathes with lungs.",
          "La <b>biodiversidad</b> es la variedad de la vida: diferencias dentro de una especie, entre especies y entre los lugares donde viven. Una <b>observación</b> es lo que ves o mides; una <b>inferencia</b> es lo que crees que significa. Un <b>vertebrado</b> tiene columna (de hueso o de cartílago); un <b>invertebrado</b> no. Un <b>mamífero</b> alimenta a sus crías con leche y respira con pulmones."),
        t("A dolphin and a shark both have a tapered body that cuts <b>drag</b>. Yet the dolphin takes air in through its <b>blowhole</b> into lungs and its mother makes milk; the shark takes <b>dissolved oxygen</b> from water with its <b>gills</b>. Some sharks lay egg cases, others give birth to live pups, so birth alone does not make a mammal.",
          "El delfín y el tiburón tienen un cuerpo afilado que reduce la <b>resistencia</b> del agua. Pero el delfín toma aire por el <b>espiráculo</b> hacia los pulmones y la madre produce leche; el tiburón toma <b>oxígeno disuelto</b> con sus <b>branquias</b>. Unos tiburones ponen huevos con cápsula y otros paren crías vivas: parir no convierte a nadie en mamífero."),
        '<div class="two">' + ph("dolphin") + ph("gills") + "</div>",
        [t("A seal pup drinks from its mother. What group is a seal in, and why?", "Una cría de foca mama de su madre. ¿A qué grupo pertenece la foca y por qué?"),
         t("“The animal is hiding because it is scared.” Which part is an inference?", "«El animal se esconde porque tiene miedo». ¿Qué parte es una inferencia?"),
         t("Is a jellyfish a vertebrate? Give the clue you used.", "¿Es una medusa un vertebrado? Di qué pista usaste.")],
        [t("A mammal: it feeds its young on milk.", "Mamífero: alimenta a sus crías con leche."),
         t("“Because it is scared”. Hiding is what you can see.", "«Porque tiene miedo». Esconderse es lo que se ve."),
         t("No: it has no backbone.", "No: no tiene columna.")])

    lesson(t("Keys, cells and viruses", "Claves, células y virus"),
        t("A <b>two-way (dichotomous) key</b> gives two clear choices at every step that cover the whole group without overlapping. Use features you can really see. A key only works for the animals it was built for. All living things are made of <b>cells</b>. An <b>amoeba</b> is one cell that does everything; your cheek cell is one of many in a body. A <b>virus</b> is not a cell: it carries genetic instructions and can only be copied inside a <b>host cell</b>.",
          "Una <b>clave dicotómica</b> ofrece en cada paso dos opciones claras que cubren todo el grupo sin solaparse. Usa rasgos que de verdad se vean. Solo sirve para los animales para los que se hizo. Los seres vivos están hechos de <b>células</b>. Una <b>ameba</b> es una sola célula que lo hace todo; una célula de tu mejilla es una de muchas. Un <b>virus</b> no es una célula: lleva instrucciones genéticas y solo se copia dentro de una <b>célula huésped</b>."),
        t("<b>Worked key</b> (lobster, frog, octopus): 1) Backbone? yes: frog. No: go to 2. 2) Jointed legs? yes: lobster. No: octopus. If a new animal, such as a newt, lands on “frog”, add it to the list and add another split.",
          "<b>Clave resuelta</b> (bogavante, rana, pulpo): 1) ¿Columna? sí: rana. No: ve al 2. 2) ¿Patas articuladas? sí: bogavante. No: pulpo. Si un animal nuevo, como un tritón, cae en «rana», añádelo a la lista y añade otra bifurcación."),
        table([[t("Part", "Parte"), t("Typical leaf cell", "Célula de hoja"), t("Cheek cell", "Célula de mejilla")],
               [t("membrane, genetic material", "membrana, material genético"), t("yes", "sí"), t("yes", "sí")],
               [t("cell wall", "pared celular"), t("yes", "sí"), "no"],
               [t("chloroplasts (capture light)", "cloroplastos (captan luz)"), t("yes", "sí"), "no"]]) + ph("amoeba", 34),
        [t("Write a two-step key for a starfish, a goldfish and a seal.", "Escribe una clave de dos pasos para una estrella de mar, una carpa y una foca."),
         t("A root cell has no chloroplasts. Can it still be a plant cell?", "Una célula de raíz no tiene cloroplastos. ¿Puede ser vegetal?"),
         t("Why is genetic material on its own not proof of a virus?", "¿Por qué el material genético por sí solo no demuestra que haya un virus?")],
        [t("Backbone? no: starfish. yes: gills? yes: goldfish; no: seal.", "¿Columna? no: estrella. sí: ¿branquias? sí: carpa; no: foca."),
         t("Yes: plant cells underground often have none.", "Sí: las células vegetales bajo tierra a menudo no tienen."),
         t("Every cell has it too.", "Todas las células también lo tienen.")])

    lesson(t("Structure and survival", "Estructura y supervivencia"),
        t("A <b>structure</b> has a <b>function</b> that can help an animal survive in a particular place. A crab's <b>exoskeleton</b> protects it, and <b>joints</b> between hard sections let muscles move them. The hard cover cannot stretch, so a growing crab <b>moults</b> and is soft and at risk until the new one hardens. Animals with a backbone have an <b>internal skeleton</b>; sharks build theirs from <b>cartilage</b>.",
          "Una <b>estructura</b> tiene una <b>función</b> que puede ayudar a sobrevivir en un lugar concreto. El <b>exoesqueleto</b> del cangrejo lo protege y las <b>articulaciones</b> entre piezas duras dejan que los músculos las muevan. La cubierta no se estira, así que al crecer el cangrejo <b>muda</b> y queda blando y en peligro hasta que la nueva se endurece. Los vertebrados tienen <b>esqueleto interno</b>; el de los tiburones es de <b>cartílago</b>."),
        table([[t("Animal", "Animal"), t("Structure", "Estructura"), t("What it does", "Para qué sirve")],
               [t("limpet", "lapa"), t("low shell, broad foot", "concha baja, pie ancho"), t("holds on in waves; releases to graze algae", "aguanta las olas; se suelta para comer algas")],
               [t("octopus", "pulpo"), t("suckers", "ventosas"), t("grip slippery prey", "sujetan presas resbaladizas")],
               [t("mussel", "mejillón"), t("threads; gills", "hilos; branquias"), t("anchor it; filter food from water", "lo fijan; filtran comida del agua")],
               [t("oystercatcher", "ostrero"), t("long strong bill", "pico largo y fuerte"), t("opens or probes shellfish", "abre o saca mariscos")]]),
        '<div class="two">' + ph("crab") + ph("octopus") + "</div>",
        [t("Why is a low shell useful on an exposed rock?", "¿Por qué es útil una concha baja en una roca expuesta?"),
         t("What is the cost to a limpet of staying clamped all day?", "¿Qué le cuesta a una lapa quedarse pegada todo el día?"),
         t("Which two things let a crab's armoured leg bend and move?", "¿Qué dos cosas permiten que la pata acorazada se doble y se mueva?")],
        [t("Water pushes less on it.", "El agua la empuja menos."),
         t("It cannot creep to new algae to feed.", "No puede avanzar a comer algas."),
         t("Joints and muscles.", "Articulaciones y músculos.")])

    lesson(t("Models and fair tests", "Modelos y pruebas justas"),
        t("A <b>model</b> uses simplified rules to stand for something real. It helps you test ideas but leaves things out. In a <b>fair test</b> change one thing, keep the others the same, measure the result and <b>repeat</b>. A <b>baseline</b> is the plain version you compare with. <b>Gain = new result − baseline.</b> Every improvement has a cost, a <b>trade-off</b>.",
          "Un <b>modelo</b> usa reglas simplificadas para representar algo real. Sirve para probar ideas, pero deja cosas fuera. En una <b>prueba justa</b> cambia una cosa, iguala las demás, mide y <b>repite</b>. La <b>referencia</b> es la versión sencilla con la que comparas. <b>Ganancia = resultado nuevo − referencia.</b> Toda mejora tiene un coste: una <b>contrapartida</b>."),
        t("<b>Budget example.</b> 12 units; four traits cost 2 each (8), and each upgrade adds 2. Two upgrades fit exactly. In a wave trial a basic foot held 3 of 10 pulses and a strong foot 8: a gain of 5. The stronger foot used units that could not go on shell, feeding or care. More eggs do not guarantee more survivors.",
          "<b>Ejemplo de presupuesto.</b> 12 unidades; cuatro rasgos cuestan 2 cada uno (8) y cada mejora suma 2. Caben justo dos mejoras. En una prueba de olas un pie básico aguantó 3 de 10 pulsos y uno fuerte 8: ganancia de 5. Ese pie gastó unidades que no fueron a concha, alimentación o cuidado. Más huevos no garantizan más supervivientes."),
        ph("oyster", 40),
        [t("Eggs cost 2 units each and a parent has 14 units. How many eggs?", "Cada huevo cuesta 2 unidades y hay 14. ¿Cuántos huevos?"),
         t("How would you show what wave strength does, on its own?", "¿Cómo mostrarías el efecto de la fuerza de las olas, por sí sola?"),
         t("Name one thing a wave model leaves out.", "Di una cosa que un modelo de olas deja fuera.")],
        ["7.", t("Same animal design, calm water and rough water.", "El mismo diseño, en calma y en mar brava."),
         t("For example predators, temperature or uneven rock.", "Por ejemplo depredadores, temperatura o roca irregular.")])

    lesson(t("Ancestry and natural selection", "Parentesco y selección natural"),
        t("<b>Homologous structures</b> share an ancestral pattern even when the job differs: arm, bat wing and dolphin flipper have matching bones. Similar shapes in distant groups can evolve separately (<b>convergent evolution</b>). Matching DNA with fewer differences points to a more recent common ancestor. On a family tree a <b>fork</b> is where one line split into two.",
          "Las <b>estructuras homólogas</b> comparten un patrón ancestral aunque sirvan para cosas distintas: brazo, ala de murciélago y aleta de delfín tienen huesos equivalentes. Formas parecidas en grupos lejanos pueden aparecer por separado (<b>evolución convergente</b>). Menos diferencias de ADN indican un antepasado común más reciente. En un árbol, una <b>bifurcación</b> es donde una línea se dividió."),
        t("<b>Natural selection in four links:</b> 1) individuals <b>vary</b>; 2) some of that variation is <b>inherited</b>; 3) in this environment some variants <b>survive and reproduce</b> more; 4) over <b>generations</b> those traits become more common. Individuals do not grow new inherited parts because they need them. Evidence: count offspring by trait and check that the young resemble their parents.",
          "<b>La selección natural en cuatro eslabones:</b> 1) los individuos <b>varían</b>; 2) parte de esa variación se <b>hereda</b>; 3) en ese ambiente unas variantes <b>sobreviven y se reproducen</b> más; 4) en <b>generaciones</b> esos rasgos se hacen más comunes. Nadie desarrolla partes heredables porque las necesite. Pruebas: cuenta las crías por rasgo y comprueba que se parecen a sus progenitores."),
        '<div class="two">' + ph("bat") + ph("egg") + "</div>",
        [t("Bird wings and butterfly wings both give lift. Does that show close kinship?", "Las alas de ave y de mariposa sustentan. ¿Demuestra parentesco cercano?"),
         t("A stretch of DNA differs at 4 places between A and B, and 17 between A and C. Which is closer to A?", "Un tramo de ADN difiere en 4 sitios entre A y B, y en 17 entre A y C. ¿Cuál es más cercano a A?"),
         t("A snail is painted by hand. Will its young be painted? Why?", "Pintan un caracol a mano. ¿Nacerán pintadas sus crías? ¿Por qué?")],
        [t("No: they are built differently and arose separately.", "No: están hechas de otra forma y surgieron por separado."), "B.",
         t("No: the paint is not inherited.", "No: la pintura no se hereda.")])

    lesson(t("Biomimicry and testing", "Biomimesis y pruebas"),
        t("<b>Biomimicry</b> copies how something in nature <i>works</i>, not just how it looks: ribs in a scallop shell for a stiff thin roof, hooks on a burr for a fastener, ridges on a gecko's toe pads for a grip pad. A <b>prototype</b> is a first version built to be tested. Then you compare it with a baseline, record, improve and test again.",
          "La <b>biomimesis</b> copia cómo <i>funciona</i> algo de la naturaleza, no solo su aspecto: nervios de una vieira para un tejado fino y rígido, ganchos de un abrojo para un cierre, las láminas de los dedos del geco para una almohadilla. Un <b>prototipo</b> es una primera versión hecha para probarla. Luego se compara con una referencia, se anota, se mejora y se vuelve a probar."),
        t("<b>Paper bridge.</b> Same paper, same gap, coins added one at a time, a fresh sheet each trial. Flat: 2, 3, 1 coins, median <b>2</b>. Folded: 8, 7, 6, median <b>7</b>. Gain: 5 coins. The <b>median</b> is the middle value after sorting. If you run out of coins before it fails, you only know it holds <i>at least</i> that many. Limit: paper and coins are not a real roof in wind.",
          "<b>Puente de papel.</b> Mismo papel, mismo hueco, monedas de una en una y hoja nueva en cada prueba. Liso: 2, 3, 1 monedas, mediana <b>2</b>. Plegado: 8, 7, 6, mediana <b>7</b>. Ganancia: 5 monedas. La <b>mediana</b> es el valor central tras ordenar. Si se acaban las monedas antes de que falle, solo sabes que aguanta <i>al menos</i> esas. Límite: papel y monedas no son un tejado real con viento."),
        '<div class="two">' + ph("mussel") + ph("gecko") + "</div>",
        [t("What is the median of 10, 6 and 9 coins?", "¿Cuál es la mediana de 10, 6 y 9 monedas?"),
         t("Why use a new sheet for every loading?", "¿Por qué usar una hoja nueva en cada carga?"),
         t("A grip pad works on clean glass only. What would you test next?", "Una almohadilla solo agarra en cristal limpio. ¿Qué probarías después?")],
        ["9.", t("Creases from the last load would weaken it.", "Las arrugas de la carga anterior la debilitarían."),
         t("Clean against dusty glass with equal loads.", "Cristal limpio frente a sucio con la misma carga.")])
    return L


def build(es):
    t = lambda en, sp: sp if es else en
    lessons = content(es)
    name = t("Biodiversity and Animal Design", "Biodiversidad y diseño animal")
    foot = lambda n: f'<div class="foot"><span>Discovery Lab · {name}</span><span>{n}</span></div>'
    cover = (f'<div class="page cover"><div class="pill">{t("REVISION BOOKLET", "CUADERNILLO DE REPASO")}</div><h1>{t("Two shadows <em>below your boat</em>", "Dos sombras <em>bajo tu barca</em>")}</h1>'
             f'<p>{t("Biodiversity and animal design: six lessons, worked examples, checks and space to write.", "Biodiversidad y diseño animal: seis lecciones, ejemplos resueltos, comprobaciones y espacio para escribir.")}</p>'
             f'<ol>{"".join("<li>" + l["title"] + "</li>" for l in lessons)}</ol></div>')
    pages = [cover]
    for i, l in enumerate(lessons, 1):
        pages.append(f'<div class="page"><div class="band"><small>{t("Lesson", "Lección")} {i}</small><h2>{l["title"]}</h2></div><div class="key">{l["key"]}</div><p>{l["worked"]}</p>{l["extra"]}'
                     f'<h3>{t("Check yourself", "Compruébalo")}</h3><ol class="q">{"".join("<li>" + q + "<div class=line></div></li>" for q in l["checks"])}</ol>{foot(i + 1)}</div>')
    planner = [t("My claim", "Mi afirmación"), t("The evidence or measured comparison", "La prueba o comparación medida"), t("The mechanism", "El mecanismo"), t("One limit", "Un límite"), t("My next test", "Mi siguiente prueba")]
    case = t("Periwinkles on a muddy shore are dark or pale. Thrushes hunt there, and after some years there are more dark snails than before. Explain how natural selection could cause this, and what you would record to check.",
             "Los bígaros de una orilla fangosa son oscuros o claros. Los zorzales cazan allí y, pasados unos años, hay más oscuros que antes. Explica cómo podría causarlo la selección natural y qué anotarías para comprobarlo.")
    pages.append(f'<div class="page"><div class="band"><small>{t("Long answer", "Respuesta larga")}</small><h2>{t("Build a full explanation", "Construye una explicación completa")}</h2></div><div class="key">{case}</div>'
                 + "".join(f'<h3>{k}. {p}</h3><div class="line"></div><div class="line"></div><div class="line"></div>' for k, p in enumerate(planner, 1)) + foot(8) + "</div>")
    ans = "".join(f"<h3>{i}. {l['title']}</h3><ol class='q'>" + "".join(f"<li>{a}</li>" for a in l["answers"]) + "</ol>" for i, l in enumerate(lessons, 1))
    model = t("Possible long answer: snails already differ in colour and colour is inherited. On dark mud, thrushes find pale snails more often, so more dark ones live to breed and pass the colour on. Over generations dark shells become more common. I would count each colour every year and check that young match their parents. Limit: something else, such as the mud itself changing, could also matter.",
              "Respuesta posible: los caracoles ya difieren en color y el color se hereda. En el fango oscuro los zorzales encuentran más los claros, así que más oscuros llegan a criar y transmiten el color. Con las generaciones son más comunes. Contaría cada color cada año y comprobaría que las crías se parecen a sus progenitores. Límite: también podría influir otra cosa, como un cambio en el propio fango.")
    pages.append(f'<div class="page"><div class="band"><small>{t("Answers", "Respuestas")}</small><h2>{t("Check your thinking", "Revisa tu razonamiento")}</h2></div>{ans}<div class="key">{model}</div>{foot(9)}</div>')
    return f'<!doctype html><html lang="{"es" if es else "en"}"><meta charset="utf-8"><title>{name}</title><style>{CSS}</style><body>{"".join(pages)}</body></html>'


tmp = pathlib.Path(tempfile.mkdtemp())
for es, code in ((False, "EN"), (True, "ES")):
    page = tmp / f"booklet-{code}.html"
    page.write_text(build(es), encoding="utf-8")
    out = HUB / f"Biodiversity-Revision-Booklet-{code}.pdf"
    out.unlink(missing_ok=True)
    try:  # Edge sometimes prints the file and then does not exit: keep the finished PDF
        subprocess.run([EDGE, "--headless=new", "--disable-gpu", f"--user-data-dir={tmp / ('edge' + code)}", "--no-pdf-header-footer", f"--print-to-pdf={out}", page.as_uri()], check=True, timeout=60, capture_output=True)
    except subprocess.TimeoutExpired:
        if not (out.exists() and out.read_bytes().rstrip().endswith(b"%%EOF")):
            raise
    data = out.read_bytes()
    print(out.name, len(data) // 1024, "KB", len(re.findall(rb"/Type\s*/Page[^s]", data)), "pages")
