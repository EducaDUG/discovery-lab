"""Printable EN and ES booklet for the Human Body as an Integrated System Revision Hub.
Run: python tools/make-body-booklet.py
HTML + CSS printed to A4 by headless Edge. All numbers are invented practice data."""
import pathlib, subprocess, tempfile, re, json

ROOT = pathlib.Path(__file__).resolve().parents[1]
HUB = ROOT / "secondary/us-pathway/junior-high/usdp-junior-high-life-science-7/module-6-the-human-body-as-an-integrated-system/revision-hub"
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

    lesson(t("A breath reaches the blood", "El aire llega a la sangre"),
        t("Organs working together form an <b>organ system</b>. Air goes nose or mouth, <b>trachea</b>, branching tubes, <b>alveoli</b> (air sacs). The <b>diaphragm</b> contracts and flattens, the chest grows, pressure in the lungs falls and air flows in. When it relaxes it rises, the lungs recoil and air moves out.",
          "Los órganos que trabajan juntos forman un <b>sistema</b>. El aire va de la nariz o boca a la <b>tráquea</b>, tubos ramificados y <b>alvéolos</b> (sacos de aire). El <b>diafragma</b> se contrae y se aplana, el pecho crece, baja la presión en los pulmones y entra aire. Al relajarse sube, los pulmones se encogen y el aire sale."),
        t("<b>Diffusion</b> is net movement from higher to lower concentration. Oxygen goes from the sac into a <b>capillary</b>; carbon dioxide goes from the blood into the sac. A thin wall, many sacs (large surface) and close blood vessels help. <b>Red cells</b> carry oxygen bound to <b>haemoglobin</b>; <b>white cells</b> defend; <b>platelets</b> help clot; <b>plasma</b> carries glucose, hormones and urea. Blood low in oxygen is dark red, not blue.",
          "La <b>difusión</b> es el movimiento neto de mayor a menor concentración. El oxígeno pasa del saco a un <b>capilar</b>; el dióxido de carbono, de la sangre al saco. Ayudan una pared fina, muchos sacos (gran superficie) y vasos muy cerca. Los <b>glóbulos rojos</b> llevan oxígeno unido a la <b>hemoglobina</b>; los <b>blancos</b> defienden; las <b>plaquetas</b> coagulan; el <b>plasma</b> lleva glucosa, hormonas y urea. La sangre pobre en oxígeno es rojo oscuro, no azul."),
        ph("blood", 52),
        [t("Which way does carbon dioxide cross at an air sac?", "¿Hacia dónde cruza el dióxido de carbono en un alvéolo?"),
         t("What happens to lung pressure as the diaphragm contracts?", "¿Qué le pasa a la presión en los pulmones cuando se contrae el diafragma?"),
         t("Which blood part carries dissolved glucose?", "¿Qué parte de la sangre lleva la glucosa disuelta?")],
        [t("From the blood into the sac.", "De la sangre al saco."), t("It falls below outside pressure.", "Baja por debajo de la de fuera."), t("Plasma.", "El plasma.")])

    lesson(t("Two loops, then a pull", "Dos circuitos y un tirón"),
        t("<b>Lung loop:</b> body, right atrium, right ventricle, pulmonary arteries, lungs, pulmonary veins. <b>Body loop:</b> left atrium, left ventricle, aorta, body, veins. Blood passes the heart twice: <b>double circulation</b>. <b>Arteries</b> carry blood away from the heart, <b>veins</b> towards it. <b>Valves</b> limit backflow. Right and left are the person's own.",
          "<b>Circuito pulmonar:</b> cuerpo, aurícula derecha, ventrículo derecho, arterias pulmonares, pulmones, venas pulmonares. <b>Circuito del cuerpo:</b> aurícula izquierda, ventrículo izquierdo, aorta, cuerpo, venas. La sangre pasa dos veces por el corazón: <b>circulación doble</b>. Las <b>arterias</b> salen del corazón y las <b>venas</b> vuelven a él. Las <b>válvulas</b> impiden el retroceso. Derecha e izquierda son las de la persona."),
        t("Muscles respire: <b>glucose + oxygen → carbon dioxide + water</b>, energy to <b>ATP</b>, some as heat, much in <b>mitochondria</b>. At the <b>elbow</b>, the <b>biceps</b> shortens to bend (triceps lengthens); the <b>triceps</b> shortens to straighten. Muscles only pull. A <b>tendon</b> joins muscle to bone; a <b>ligament</b> joins bone to bone.",
          "Los músculos respiran: <b>glucosa + oxígeno → dióxido de carbono + agua</b>, energía al <b>ATP</b>, parte como calor, mucho en las <b>mitocondrias</b>. En el <b>codo</b>, el <b>bíceps</b> se acorta para doblar (el tríceps se alarga); el <b>tríceps</b> se acorta para estirar. Los músculos solo tiran. El <b>tendón</b> une músculo y hueso; el <b>ligamento</b>, hueso y hueso."),
        ph("elbow", 50),
        [t("Which chamber pumps blood to the lungs?", "¿Qué cámara bombea sangre a los pulmones?"),
         t("Which muscle contracts to straighten the elbow?", "¿Qué músculo se contrae para estirar el codo?"),
         t("What joins muscle to bone?", "¿Qué une el músculo al hueso?")],
        [t("The right ventricle.", "El ventrículo derecho."), t("The triceps.", "El tríceps."), t("A tendon.", "Un tendón.")])

    lesson(t("See, decide, move", "Ver, decidir, moverse"),
        t("A <b>stimulus</b> is a change a <b>receptor</b> detects (light reaches the <b>retina</b>). <b>Sensory</b> signals go in; the <b>brain</b> plans; <b>motor neurones</b> carry commands to an <b>effector</b> such as a muscle. Brain and spinal cord form the <b>central nervous system</b>.",
          "Un <b>estímulo</b> es un cambio que detecta un <b>receptor</b> (la luz llega a la <b>retina</b>). Las señales <b>sensitivas</b> entran; el <b>encéfalo</b> planifica; las <b>neuronas motoras</b> llevan órdenes a un <b>efector</b>, como un músculo. Encéfalo y médula forman el <b>sistema nervioso central</b>."),
        t("<b>Withdrawal reflex:</b> receptor, sensory neurone, <b>relay neurone</b> in the spinal cord, motor neurone, muscle. It can start before you feel it, and the brain is told too. A practised catch is fast but still chosen, so speed alone does not make a reflex. Afferent means in; efferent means out.",
          "<b>Reflejo de retirada:</b> receptor, neurona sensitiva, <b>neurona de relevo</b> en la médula, neurona motora, músculo. Puede empezar antes de sentirlo y el encéfalo también se entera. Una atrapada entrenada es rápida pero elegida: la velocidad sola no la convierte en reflejo. Aferente es de entrada; eferente, de salida."),
        ph("keeper", 55),
        [t("Which neurone links sensory and motor neurones?", "¿Qué neurona une la sensitiva con la motora?"),
         t("Is choosing which bus to board a reflex?", "¿Elegir a qué autobús subir es un reflejo?"),
         t("What is an effector?", "¿Qué es un efector?")],
        [t("The relay neurone.", "La neurona de relevo."), t("No, it is a deliberate choice.", "No, es una elección."), t("A part that carries out a response, such as a muscle.", "Una parte que ejecuta la respuesta, como un músculo.")])

    lesson(t("Messages and a steady temperature", "Mensajes y temperatura estable"),
        t("<b>Endocrine glands</b> release <b>hormones</b> into the blood. Only cells with a matching <b>receptor</b> respond. <b>Adrenal glands</b> release <b>adrenaline</b> (raises heart rate). Nerve signals travel along neurones; hormone effects often last longer, though adrenaline can act quickly. <b>Homeostasis</b> keeps conditions within suitable ranges.",
          "Las <b>glándulas endocrinas</b> liberan <b>hormonas</b> en la sangre. Solo responden las células con un <b>receptor</b> compatible. Las <b>suprarrenales</b> liberan <b>adrenalina</b> (sube el pulso). Las señales nerviosas van por neuronas; los efectos hormonales suelen durar más, aunque la adrenalina puede actuar rápido. La <b>homeostasis</b> mantiene las condiciones en un margen adecuado."),
        t("<b>Negative feedback</b> reduces the change that started it. Too warm: sensors, <b>hypothalamus</b>, sweat and <b>vasodilation</b> (wider skin arterioles); evaporating sweat takes energy from skin (slower in humid air). Too cold: <b>vasoconstriction</b> and <b>shivering</b>. The responses ease as temperature returns to range.",
          "La <b>retroalimentación negativa</b> reduce el cambio que la provocó. Demasiado calor: sensores, <b>hipotálamo</b>, sudor y <b>vasodilatación</b> (arteriolas de la piel más anchas); el sudor que se evapora quita energía a la piel (más lento con aire húmedo). Demasiado frío: <b>vasoconstricción</b> y <b>tiritona</b>. La respuesta cede cuando la temperatura vuelve al margen."),
        table([[t("Signal", "Señal"), t("Route", "Ruta")], [t("Motor signal", "Señal motora"), t("Nerve", "Nervio")], [t("Adrenaline", "Adrenalina"), t("Blood", "Sangre")], ["ADH", t("Blood", "Sangre")]]),
        [t("Why do only some cells respond to a hormone?", "¿Por qué solo algunas células responden a una hormona?"),
         t("Which brain region helps control temperature?", "¿Qué región del encéfalo ayuda a controlar la temperatura?"),
         t("Why is the feedback called negative?", "¿Por qué se llama negativa la retroalimentación?")],
        [t("Only they have a matching receptor.", "Solo ellas tienen el receptor."), t("The hypothalamus.", "El hipotálamo."), t("The response reduces the change.", "La respuesta reduce el cambio.")])

    lesson(t("Filters and defenders", "Filtros y defensas"),
        t("<b>Excretion</b> removes waste from reactions: lungs (carbon dioxide), kidneys (<b>urea</b>, made in the <b>liver</b>, salts, water). Undigested food leaving the gut is <b>egestion</b>. <b>Nephrons</b> filter blood; cells and most large proteins stay; glucose and much water are <b>reabsorbed</b>. More <b>ADH</b> returns more water: less, more concentrated urine. Ureters, bladder (stores), urethra.",
          "La <b>excreción</b> elimina desechos de reacciones: pulmones (dióxido de carbono), riñones (<b>urea</b>, hecha en el <b>hígado</b>, sales y agua). La comida no digerida que sale es <b>egestión</b>. Las <b>nefronas</b> filtran; las células y la mayoría de las proteínas grandes se quedan; la glucosa y mucha agua se <b>reabsorben</b>. Con más <b>ADH</b> vuelve más agua: menos orina y más concentrada. Uréteres, vejiga (almacena), uretra."),
        t("Defences: intact <b>skin</b>, airway <b>mucus</b> and <b>cilia</b>, clots. <b>Phagocytes</b> (cells) engulf microbes; <b>antibodies</b> (proteins) bind matching <b>antigens</b>. <b>Memory cells</b> speed up the next response to the same antigen; vaccination can prepare this.",
          "Defensas: <b>piel</b> intacta, <b>moco</b> y <b>cilios</b> en las vías, coágulos. Los <b>fagocitos</b> (células) engullen microbios; los <b>anticuerpos</b> (proteínas) se unen a <b>antígenos</b> compatibles. Las <b>células de memoria</b> aceleran la respuesta al mismo antígeno; la vacuna puede prepararlas."),
        "",
        [t("Which tube carries urine from a kidney to the bladder?", "¿Qué tubo lleva la orina del riñón a la vejiga?"),
         t("What happens to urine volume with more ADH?", "¿Qué pasa con el volumen de orina con más ADH?"),
         t("Is an antibody a cell?", "¿Es un anticuerpo una célula?")],
        [t("A ureter.", "Un uréter."), t("It falls.", "Disminuye."), t("No, it is a protein.", "No, es una proteína.")])

    lesson(t("Read the recovery", "Lee la recuperación"),
        t("After activity, cells still need oxygen and blood still carries carbon dioxide and heat, so rates fall back towards <b>baseline</b> gradually, not necessarily together. Read each graph with its own unit: beats per minute or breaths per minute. A <b>drop</b> is peak minus later value; <b>above baseline</b> is later value minus the starting value.",
          "Tras la actividad las células aún necesitan oxígeno y la sangre lleva dióxido de carbono y calor, así que las frecuencias vuelven poco a poco al <b>valor inicial</b>, no siempre a la vez. Lee cada gráfica con su unidad: latidos o respiraciones por minuto. La <b>bajada</b> es máximo menos valor posterior; <b>sobre el inicial</b> es valor posterior menos el de partida."),
        t("<b>Fair test:</b> change one thing (air temperature or fan), keep rider, workload and duration the same, repeat and record more times. A higher rate in one warm model run does not show how much sweat evaporated or the body temperature.",
          "<b>Prueba justa:</b> cambia una cosa (temperatura o ventilador), mantén persona, intensidad y duración, repite y registra más momentos. Un pulso mayor en una prueba cálida no muestra cuánto sudor se evaporó ni la temperatura corporal."),
        table([[t("Stage", "Momento"), t("Beats/min", "Latidos/min"), t("Breaths/min", "Resp./min")], [t("Before", "Antes"), "72", "14"], [t("Finish", "Final"), "132", "30"], [t("2 min after", "2 min después"), "90", "18"], [t("4 min after", "4 min después"), "76", "15"]]) + ph("orbit", 42),
        [t("From the table: how big is the heart-rate drop in the first 2 minutes?", "Con la tabla: ¿cuánto baja el pulso en los primeros 2 minutos?"),
         t("How far above baseline is breathing at 2 minutes?", "¿Cuánto está la respiración sobre el inicial a los 2 minutos?"),
         t("What must stay the same to test a fan?", "¿Qué hay que mantener igual para probar un ventilador?")],
        [t("42 beats per minute.", "42 latidos por minuto."), t("4 breaths per minute.", "4 respiraciones por minuto."), t("Workload, duration and air temperature.", "Intensidad, duración y temperatura del aire.")])
    return L


def build(es):
    t = lambda en, sp: sp if es else en
    lessons = content(es)
    name = t("The Human Body as an Integrated System", "El cuerpo humano como sistema integrado")
    foot = lambda n: f'<div class="foot"><span>Discovery Lab · {name}</span><span>{n}</span></div>'
    cover = (f'<div class="page cover"><div class="pill">{t("REVISION BOOKLET", "CUADERNILLO DE REPASO")}</div><h1>{t("The legs stop. <em>Why not the lungs?</em>", "Las piernas paran. <em>¿Y los pulmones no?</em>")}</h1>'
             f'<p>{t("The human body as an integrated system: six lessons, worked examples, checks and space to write.", "El cuerpo humano como sistema integrado: seis lecciones, ejemplos resueltos, comprobaciones y espacio para escribir.")}</p>'
             f'<ol>{"".join("<li>" + l["title"] + "</li>" for l in lessons)}</ol></div>')
    pages = [cover]
    for i, l in enumerate(lessons, 1):
        pages.append(f'<div class="page"><div class="band"><small>{t("Lesson", "Lección")} {i}</small><h2>{l["title"]}</h2></div><div class="key">{l["key"]}</div><p>{l["worked"]}</p>{l["extra"]}'
                     f'<h3>{t("Check yourself", "Compruébalo")}</h3><ol class="q">{"".join("<li>" + q + "<div class=line></div></li>" for q in l["checks"])}</ol>{foot(i + 1)}</div>')
    planner = [t("My claim", "Mi afirmación"), t("The evidence or measured comparison", "La prueba o comparación medida"), t("The mechanism", "El mecanismo"), t("One limit", "Un límite"), t("My next test", "Mi siguiente prueba")]
    case = t("Invented case: a rower's heart rate is 70 before, 142 at the finish and 100 beats per minute two minutes later. Explain the pattern using three systems and predict the next reading.",
             "Caso inventado: el pulso de un remero es 70 antes, 142 al final y 100 latidos por minuto dos minutos después. Explica el patrón con tres sistemas y predice la siguiente lectura.")
    pages.append(f'<div class="page"><div class="band"><small>{t("Long answer", "Respuesta larga")}</small><h2>{t("Build a full explanation", "Construye una explicación completa")}</h2></div><div class="key">{case}</div>'
                 + "".join(f'<h3>{k}. {p}</h3><div class="line"></div><div class="line"></div><div class="line"></div>' for k, p in enumerate(planner, 1)) + foot(8) + "</div>")
    ans = "".join(f"<h3>{i}. {l['title']}</h3><ol class='q'>" + "".join(f"<li>{a}</li>" for a in l["answers"]) + "</ol>" for i, l in enumerate(lessons, 1))
    model = t("Possible long answer: working muscles needed more ATP, so more oxygen and glucose. The lungs exchanged more gas and the heart pumped more blood to deliver it and remove carbon dioxide. Heart rate fell by 142 - 100 = 42 beats per minute but is still 30 above 70, because recovery continues. I predict it will be closer to 70 at four minutes; a reading that rose again would make me revise this.",
              "Respuesta posible: los músculos necesitaban más ATP, o sea, más oxígeno y glucosa. Los pulmones intercambiaron más gas y el corazón bombeó más sangre para llevarlo y retirar dióxido de carbono. El pulso bajó 142 - 100 = 42 latidos por minuto, pero sigue 30 por encima de 70 porque la recuperación continúa. Predigo que a los cuatro minutos estará más cerca de 70; si volviera a subir, lo revisaría.")
    pages.append(f'<div class="page"><div class="band"><small>{t("Answers", "Respuestas")}</small><h2>{t("Check your thinking", "Revisa tu razonamiento")}</h2></div>{ans}<div class="key">{model}</div>{foot(9)}</div>')
    return f'<!doctype html><html lang="{"es" if es else "en"}"><meta charset="utf-8"><title>{name}</title><style>{CSS}</style><body>{"".join(pages)}</body></html>'


tmp = pathlib.Path(tempfile.mkdtemp())
for es, code in ((False, "EN"), (True, "ES")):
    page = tmp / f"booklet-{code}.html"
    page.write_text(build(es), encoding="utf-8")
    out = HUB / f"Human-Body-Revision-Booklet-{code}.pdf"
    out.unlink(missing_ok=True)
    try:  # Edge sometimes prints the file and then does not exit: keep the finished PDF
        subprocess.run([EDGE, "--headless=new", "--disable-gpu", f"--user-data-dir={tmp / ('edge' + code)}", "--no-pdf-header-footer", f"--print-to-pdf={out}", page.as_uri()], check=True, timeout=280, capture_output=True)
    except subprocess.TimeoutExpired:
        if not (out.exists() and out.read_bytes().rstrip().endswith(b"%%EOF")):
            raise
    data = out.read_bytes()
    print(out.name, len(data) // 1024, "KB", len(re.findall(rb"/Type\s*/Page[^s]", data)), "pages")
