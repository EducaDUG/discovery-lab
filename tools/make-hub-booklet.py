"""Printable EN and ES booklet for The Evidence Detective revision hub. Run: python tools/make-hub-booklet.py
HTML + CSS printed to A4 by headless Edge. All numbers are invented practice data."""
import os, pathlib, subprocess, tempfile, re

ROOT = pathlib.Path(__file__).resolve().parents[1]
HUB = ROOT / "secondary/us-pathway/junior-high/usdp-junior-high-life-science-7/module-1-investigating-living-things/revision-hub"
EDGE = r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"

def photo(f, cap, h=48):
    return f'<figure><img src="{(HUB / "photos" / f).as_uri()}" style="height:{h}mm" alt=""><figcaption>{cap}</figcaption></figure>'

def bars(vals, base, labels, title):
    top = max(vals) + 1
    s = f'<svg viewBox="0 0 200 130"><text x="100" y="12" text-anchor="middle" font-weight="700">{title}</text><line x1="24" x2="190" y1="105" y2="105" stroke="#333"/><text x="20" y="108" text-anchor="end">{base}</text>'
    for i, v in enumerate(vals):
        h = (v - base) / (top - base) * 80
        s += f'<rect x="{45 + i * 75}" y="{105 - h:.1f}" width="45" height="{h:.1f}" fill="{"#f2a93b" if i == 0 else "#0e9c86"}"/><text x="{67 + i * 75}" y="{101 - h:.1f}" text-anchor="middle">{v}</text><text x="{67 + i * 75}" y="119" text-anchor="middle">{labels[i]}</text>'
    return s + "</svg>"

def lines(a, b, ylab, xlab):
    days = [1, 3, 5, 7, 9, 11]
    X = lambda d: 30 + (d - 1) * 16
    Y = lambda v: 110 - v * 5
    s = f'<svg viewBox="0 0 220 135"><line x1="30" x2="195" y1="110" y2="110" stroke="#333"/><line x1="30" x2="30" y1="10" y2="110" stroke="#333"/>'
    for v in range(0, 21, 5):
        s += f'<text x="26" y="{Y(v) + 3}" text-anchor="end">{v}</text><line x1="30" x2="195" y1="{Y(v)}" y2="{Y(v)}" stroke="#ddd"/>'
    for d in days:
        s += f'<text x="{X(d)}" y="121" text-anchor="middle">{d}</text>'
    for data, col, dash, name in ((a, "#0e9c86", "", "A"), (b, "#c4527c", "4 3", "B")):
        pts = " ".join(f"{X(d)},{Y(v)}" for d, v in zip(days, data))
        s += f'<polyline points="{pts}" fill="none" stroke="{col}" stroke-width="2" stroke-dasharray="{dash}"/>'
        s += "".join(f'<circle cx="{X(d)}" cy="{Y(v)}" r="2.6" fill="{col}"/>' for d, v in zip(days, data))
        s += f'<text x="{X(11) + 6}" y="{Y(data[-1]) + 3}" font-weight="700">{name}</text>'
    return s + f'<text x="112" y="133" text-anchor="middle">{xlab}</text><text x="8" y="60" transform="rotate(-90 8 60)" text-anchor="middle">{ylab}</text></svg>'

def table(rows):
    return "<table>" + "".join("<tr>" + "".join(f"<{'th' if i == 0 else 'td'}>{c}</{'th' if i == 0 else 'td'}>" for c in r) + "</tr>" for i, r in enumerate(rows)) + "</table>"

CRED = {
 "germination": "B. Domangue, CC BY-SA 4.0 (Navy Bean Seed to Seedling Germination)",
 "etiolation": "சஞ்சீவி சிவகுமார், CC BY-SA 4.0 (Etiolation of plants)",
 "weight": "HelgeRieder, CC0 (English weight with calibration stamps)",
 "seedling": "Jidanni, CC0 (Cute bean seedling)",
}

def content(es):
    t = lambda en, sp: sp if es else en
    ph = t("Photo", "Foto")
    L = []
    def lesson(title, key, worked, extra, checks, answers, space):
        L.append(dict(title=title, key=key, worked=worked, extra=extra, checks=checks, answers=answers, space=space))
    lesson(t("What can you actually see?", "¿Qué puedes ver de verdad?"),
        t("<b>Observation</b>: something you detect or measure. <b>Qualitative</b> = a quality (pale). <b>Quantitative</b> = a number with a unit (19 cm). <b>Inference</b>: your explanation of a clue. <b>Prediction</b>: a result you expect. <b>Claim</b>: a statement that needs evidence. Seeds release energy from stored food by <b>cellular respiration</b>, in light and dark. In darkness shoots often stretch and stay pale (<b>etiolation</b>); stored food is limited.",
          "<b>Observación</b>: algo que detectas o mides. <b>Cualitativa</b> = una cualidad (pálido). <b>Cuantitativa</b> = un número con unidad (19 cm). <b>Deducción</b>: tu explicación de una pista. <b>Predicción</b>: un resultado que esperas. <b>Afirmación</b>: algo que necesita pruebas. Las semillas liberan energía de sus reservas mediante la <b>respiración celular</b>, con luz y sin ella. En la oscuridad los brotes suelen estirarse y quedar pálidos (<b>etiolación</b>); las reservas son limitadas."),
        t("Observation: the stems are pale. Inference: they may have grown with little light. Height alone does not show health; check new leaves, firmness and survival. Paleness does not prove disease.",
          "Observación: los tallos son pálidos. Deducción: quizá crecieron con poca luz. La altura sola no indica salud; mira hojas nuevas, firmeza y supervivencia. La palidez no demuestra una enfermedad."),
        photo("etiolation.jpg", f"{ph}: {CRED['etiolation']}"),
        [t("A leaf has three holes. Is “a caterpillar ate it” an observation or an inference?", "Una hoja tiene tres agujeros. ¿«Se la comió una oruga» es observación o deducción?"), t("Write one quantitative observation about your shoe.", "Escribe una observación cuantitativa sobre tu zapato."), t("Why can a seed grow for a while in a dark box?", "¿Por qué una semilla puede crecer un tiempo en una caja oscura?")],
        [t("Inference.", "Deducción."), t("Any number with a unit, for example 24 cm long.", "Cualquier número con unidad, por ejemplo 24 cm de largo."), t("It uses food stored in the seed.", "Usa el alimento guardado en la semilla.")], 4)
    lesson(t("How much did it grow?", "¿Cuánto creció?"),
        t("<b>Gain</b> = final − start. <b>Rate</b> = gain ÷ time passed. Time goes on the horizontal axis and height on the vertical axis, with equal spaces for equal changes. A steeper line means faster growth. Six readings of one plant are still one plant.",
          "<b>Aumento</b> = final − inicial. <b>Tasa</b> = aumento ÷ tiempo transcurrido. El tiempo va en el eje horizontal y la altura en el vertical, con espacios iguales para cambios iguales. Línea más inclinada = crecimiento más rápido. Seis lecturas de una planta siguen siendo una planta."),
        t("A: 11 − 1 = 10 cm over 10 days = 1 cm per day. B, days 5 to 7: (14 − 9) ÷ 2 = 2.5 cm per day. B, days 9 to 11: 0.5 cm per day.",
          "A: 11 − 1 = 10 cm en 10 días = 1 cm por día. B, días 5 a 7: (14 − 9) ÷ 2 = 2,5 cm por día. B, días 9 a 11: 0,5 cm por día."),
        table([[t("Day", "Día"), 1, 3, 5, 7, 9, 11], ["A (cm)", 1, 3, 5, 7, 9, 11], ["B (cm)", 1, 5, 9, 14, 18, 19]]) + lines([1, 3, 5, 7, 9, 11], [1, 5, 9, 14, 18, 19], t("Height (cm)", "Altura (cm)"), t("Day", "Día")),
        [t("A mushroom grows from 3 cm to 15 cm in 4 days. Gain? Rate?", "Una seta pasa de 3 cm a 15 cm en 4 días. ¿Aumento? ¿Tasa?"), t("Plant B: what was the gain from day 3 to day 7?", "Planta B: ¿cuál fue el aumento del día 3 al día 7?"), t("Does a slower rate tell you why it slowed?", "¿Una tasa más lenta dice por qué se frenó?")],
        [t("12 cm; 3 cm per day.", "12 cm; 3 cm por día."), "9 cm.", t("No: you need a fair test.", "No: hace falta una prueba justa.")], 3)
    lesson(t("How do we test an idea?", "¿Cómo se prueba una idea?"),
        t("<b>Question</b>: narrow and measurable. <b>Hypothesis</b>: a testable explanation. <b>Prediction</b>: the result you expect. <b>Independent (manipulated) variable</b>: what you change. <b>Dependent variable</b>: what you measure. <b>Baseline</b>: the comparison condition. <b>Controls</b>: what stays the same. A <b>proxy</b> stands in for something you cannot see. A wrong prediction is still useful.",
          "<b>Pregunta</b>: concreta y medible. <b>Hipótesis</b>: explicación comprobable. <b>Predicción</b>: resultado esperado. <b>Variable independiente (manipulada)</b>: lo que cambias. <b>Dependiente</b>: lo que mides. <b>Línea base</b>: la condición de comparación. <b>Controles</b>: lo que se mantiene. Un <b>indicador indirecto</b> sustituye a algo que no se ve. Una predicción fallida también es útil."),
        t("Question: does watering with 20 mL give more new leaves than 10 mL after 7 days? Change: water volume. Measure: new leaves. Keep: variety, pot, soil, light, temperature, age.",
          "Pregunta: ¿regar con 20 mL da más hojas nuevas que con 10 mL a los 7 días? Cambias: volumen de agua. Mides: hojas nuevas. Mantienes: variedad, maceta, tierra, luz, temperatura, edad."),
        table([[t("Condition", "Condición"), t("Study", "Estudio"), t("Delay", "Espera"), t("Measure", "Medida")], [t("Silence", "Silencio"), "20 s", "1 min", t("words recalled", "palabras recordadas")], [t("Music", "Música"), "20 s", "1 min", t("words recalled", "palabras recordadas")]]),
        [t("Does fertilizer amount change leaf number? Name the independent variable.", "¿La cantidad de abono cambia el número de hojas? Nombra la variable independiente."), t("In that test, what is the dependent variable?", "En esa prueba, ¿cuál es la variable dependiente?"), t("Write a prediction with a time.", "Escribe una predicción con un plazo.")],
        [t("Amount of fertilizer.", "La cantidad de abono."), t("Number of leaves.", "El número de hojas."), t("Example: after 10 days the fed plants will have more leaves.", "Ejemplo: a los 10 días las plantas abonadas tendrán más hojas.")], 4)
    lesson(t("What makes a comparison fair?", "¿Qué hace justa una comparación?"),
        t("A <b>confounder</b> is another factor that could explain the result. <b>Selection bias</b> gives one group a head start. <b>Random assignment</b> lets chance form the groups. Use several individuals and repeat with a new batch. A clear method says what, when and how: “At noon, soil to tip, same ruler; record ID, date, value and unit.” Decide the outcome and date before looking.",
          "Un <b>factor de confusión</b> es otro factor que podría explicar el resultado. El <b>sesgo de selección</b> da ventaja a un grupo. La <b>asignación al azar</b> deja que el azar forme los grupos. Usa varios individuos y repite con otra tanda. Un método claro dice qué, cuándo y cómo: «A las 12, de la tierra a la punta, con la misma regla; anotar planta, fecha, valor y unidad». Decide el resultado y la fecha antes de mirar."),
        t("6 h row: 2,3,3,3,3,4 (total 18, mean 3). 12 h row: 3,4,4,4,4,5 (total 24, mean 4). Both ranges are 2. They overlap at 3 and 4, so “every plant does better” is false.",
          "Fila 6 h: 2,3,3,3,3,4 (total 18, media 3). Fila 12 h: 3,4,4,4,4,5 (total 24, media 4). Ambos rangos son 2. Se solapan en 3 y 4: «toda planta va mejor» es falso."),
        bars([3, 4], 0, ["6 h", "12 h"], t("Mean open leaves", "Media de hojas abiertas")),
        [t("Plants near a radiator get music, plants by a window get none. Name a confounder.", "Plantas junto a un radiador reciben música y las de la ventana no. Nombra un factor de confusión."), t("How could you choose the groups fairly?", "¿Cómo formarías los grupos con justicia?"), t("Is measuring one plant five times five samples?", "¿Medir una planta cinco veces son cinco muestras?")],
        [t("Temperature or light.", "Temperatura o luz."), t("By chance, for example shuffled tags.", "Al azar, p. ej. etiquetas mezcladas."), t("No, it is one plant.", "No, es una sola planta.")], 4)
    lesson(t("How do graphs mislead?", "¿Cómo engañan las gráficas?"),
        t("<b>Line graph</b>: change over time. <b>Bar graph</b>: separate groups. Give a title, category names, units and a key. Bar length shows quantity, so start bars at zero. A scale or color change never changes the data. A graph does not show the cause.",
          "<b>Líneas</b>: cambio en el tiempo. <b>Barras</b>: grupos separados. Pon título, nombres, unidades y leyenda. La longitud de la barra indica la cantidad: empieza en cero. Cambiar escala o color no cambia los datos. Una gráfica no muestra la causa."),
        t("18 and 20 out of 25. Starting at 17 the bars are 1 and 3 tall (looks ×3). The real difference is 2.", "18 y 20 de 25. Empezando en 17 las barras miden 1 y 3 (parece ×3). La diferencia real es 2."),
        '<div class="two">' + bars([18, 20], 17, [t("without", "sin"), t("with", "con")], t("Misleading", "Engañosa")) + bars([18, 20], 0, [t("without", "sin"), t("with", "con")], t("Honest", "Honesta")) + "</div>",
        [t("A chart starts at 90 and shows 92 and 96. Real difference?", "Una gráfica empieza en 90 y muestra 92 y 96. ¿Diferencia real?"), t("Which graph shows one plant’s height each week?", "¿Qué gráfica muestra la altura semanal de una planta?"), t("Axis labels 0, 5, 10, 30: what is wrong?", "Rótulos 0, 5, 10, 30: ¿qué falla?")],
        ["4.", t("A line graph.", "De líneas."), t("Equal spaces stand for unequal changes.", "Espacios iguales representan cambios desiguales.")], 3)
    lesson(t("What does the mean hide?", "¿Qué esconde la media?"),
        t("<b>Mean</b> = total ÷ number of values. <b>Range</b> = largest − smallest. Equal means can have very different ranges. Groups can overlap even when their means differ. A small range means consistent results.",
          "<b>Media</b> = total ÷ número de valores. <b>Rango</b> = mayor − menor. Medias iguales pueden tener rangos muy distintos. Los grupos pueden solaparse aunque sus medias difieran. Un rango pequeño indica resultados consistentes."),
        t("A: 4,5,5,6 → mean 5, range 2. B: 1,4,6,9 → mean 5, range 8. Sorting times 9, 10, 11 s → mean 10 s (lower is faster).",
          "A: 4,5,5,6 → media 5, rango 2. B: 1,4,6,9 → media 5, rango 8. Tiempos 9, 10, 11 s → media 10 s (menos es más rápido)."),
        table([[t("Lamp", "Lámpara"), t("Leaves", "Hojas"), t("Mean", "Media"), t("Range", "Rango")], ["A", "4, 5, 5, 6", 5, 2], ["B", "1, 4, 6, 9", 5, 8]]),
        [t("Find the mean of 3, 7, 8, 10.", "Calcula la media de 3, 7, 8, 10."), t("Find the range of 14, 9, 21, 12.", "Calcula el rango de 14, 9, 21, 12."), t("Two groups have mean 6. Must their ranges match?", "Dos grupos tienen media 6. ¿Deben coincidir sus rangos?")],
        ["7.", "12.", "No."], 4)
    lesson(t("Can a precise reading be wrong?", "¿Puede fallar una medida precisa?"),
        t("<b>Outlier</b>: an unusual value; check the record, tool and units, repeat if possible, and never delete it just to suit your idea. <b>Precision</b>: readings agree. <b>Accuracy</b>: close to the true value. 10 mm = 1 cm. Zero a balance and check it with a known mass.",
          "<b>Valor atípico</b>: un valor raro; revisa la nota, el instrumento y las unidades, repite si puedes y nunca lo borres solo para que encaje. <b>Precisión</b>: las lecturas coinciden. <b>Exactitud</b>: cerca del valor real. 10 mm = 1 cm. Pon la balanza a cero y compruébala con una masa conocida."),
        t("6, 7, 6, 61 cm: the note says 61 mm, so it is 6.1 cm; keep the original and record why. A 50 g mass reading 52, 52, 52 g is precise but not accurate.",
          "6, 7, 6, 61 cm: la nota dice 61 mm, así que son 6,1 cm; conserva el original y anota el motivo. Una masa de 50 g que marca 52, 52, 52 g es precisa pero no exacta."),
        photo("weight.jpg", f"{ph}: {CRED['weight']}", 40),
        [t("A 20 g mass reads 20, 24, 17 g. Precise?", "Una masa de 20 g marca 20, 24, 17 g. ¿Es preciso?"), t("Write 73 mm in cm.", "Escribe 73 mm en cm."), t("List two things to keep equal in a paper leak test.", "Di dos cosas que mantener iguales en una prueba de goteo.")],
        [t("No: the readings scatter.", "No: las lecturas se dispersan."), t("7.3 cm.", "7,3 cm."), t("Square area, drop size, height, timing (any two).", "Superficie, tamaño de gota, altura, tiempo (dos).")], 4)
    lesson(t("Would you publish this claim?", "¿Publicarías esta afirmación?"),
        t("An <b>association</b> is not proof of cause. A <b>practice effect</b> can raise a second score: let half start with each condition. Ask who paid, how groups were chosen, how many were tested, what was compared, when, and whether all trials are shown. A testimonial is one person’s impression.",
          "Una <b>asociación</b> no demuestra causa. El <b>efecto de práctica</b> puede subir la segunda nota: que la mitad empiece con cada condición. Pregunta quién pagó, cómo se eligieron los grupos, cuántos se probaron, con qué se comparó, cuándo y si se muestran todas las pruebas. Un testimonio es una sola impresión."),
        t("Silent 5,6,7,4,8,6 (total 36, mean 6). Music 7,8,6,6,8,7 (total 42, mean 7). C went down, E stayed: not everyone improved, and music always came second.",
          "Silencio 5,6,7,4,8,6 (total 36, media 6). Música 7,8,6,6,8,7 (total 42, media 7). C bajó y E igual: no todos mejoraron, y la música siempre fue segunda."),
        table([[t("Student", "Alumno"), "A", "B", "C", "D", "E", "F"], [t("Silent", "Silencio"), 5, 6, 7, 4, 8, 6], [t("Music", "Música"), 7, 8, 6, 6, 8, 7]]),
        [t("Cyclists who own lights ride further. Do lights cause it?", "Quienes tienen luces en la bici recorren más. ¿Las luces lo causan?"), t("How would you remove a practice effect?", "¿Cómo quitarías el efecto de práctica?"), t("An ad shows the best of six trials. What is wrong?", "Un anuncio muestra la mejor de seis pruebas. ¿Qué falla?")],
        [t("Not shown: keen riders may buy lights.", "No se sabe: quien pedalea mucho quizá compra luces."), t("Counterbalance the order.", "Equilibrar el orden."), t("Selective reporting.", "Selección interesada de resultados.")], 4)
    return L

CSS = """
@page{size:A4;margin:0}
*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{margin:0;font-family:'Segoe UI',Arial,sans-serif;color:#10202e;font-size:10.6pt;line-height:1.42}
h1,h2,h3{font-family:Georgia,serif;margin:0 0 2mm}
.page{width:210mm;height:296mm;padding:12mm 14mm 14mm;position:relative;overflow:hidden;page-break-after:always}
.cover{background:#0a111b;color:#fff;padding:22mm 18mm}
.cover h1{font-size:42pt;line-height:1.04;margin:36mm 0 6mm}.cover em{color:#22e0bd;font-style:normal}
.cover p{font-size:14pt;color:#cfe0ee;max-width:140mm}.cover .pill{color:#ffc45c;font-weight:700;letter-spacing:.08em}
.cover ol{font-size:12pt;columns:2;margin-top:14mm}.cover li{margin-bottom:3mm}
.band{background:#0a111b;color:#fff;border-radius:4mm;padding:4mm 6mm;margin-bottom:4mm;border-bottom:2.4mm solid #22e0bd}
.band small{color:#ffc45c;font-weight:700;letter-spacing:.08em;text-transform:uppercase}
.band h2{font-size:18pt;margin:0}
h3{font-size:11.5pt;color:#08705f;margin:3mm 0 1.5mm}
.key{background:#e8faf6;border-left:2mm solid #0e9c86;border-radius:3mm;padding:2.6mm 4mm}
.worked{background:#fff6df;border-left:2mm solid #f2a93b;border-radius:3mm;padding:2.6mm 4mm}
table{width:100%;border-collapse:collapse;margin:2mm 0;font-size:10pt}td,th{border:1px solid #8fa3b5;padding:1.3mm 2mm;text-align:center}tr:first-child th{background:#dcebf5}
svg{width:100%;max-height:52mm;font-size:8px;display:block}.two{display:grid;grid-template-columns:1fr 1fr;gap:6mm}
figure{margin:2mm 0;text-align:center}figure img{max-width:100%;object-fit:contain;border-radius:3mm}figcaption{font-size:7.6pt;color:#5a6b7a}
ol.q{margin:0;padding-left:5mm}ol.q li{margin-bottom:1mm}
.line{border-bottom:1px solid #b9c6d2;height:7.4mm}
.foot{position:absolute;left:14mm;right:14mm;bottom:6mm;display:flex;justify-content:space-between;font-size:8pt;color:#6b7d8c}
"""

def build(es):
    t = lambda en, sp: sp if es else en
    lessons = content(es)
    foot = lambda n: f'<div class="foot"><span>Discovery Lab · {t("The Evidence Detective", "Detectives de la evidencia")}</span><span>{n}</span></div>'
    pages = [f'<div class="page cover"><div class="pill">{t("REVISION BOOKLET", "CUADERNILLO DE REPASO")}</div><h1>{t("The Evidence <em>Detective</em>", "Detectives de la <em>evidencia</em>")}</h1><p>{t("Investigating living things: observe, test, measure, graph and judge claims.", "Investigar seres vivos: observar, probar, medir, representar y juzgar afirmaciones.")}</p><ol>' + "".join(f"<li>{l['title']}</li>" for l in lessons) + f'</ol>{photo("germination.jpg", t("Photo", "Foto") + ": " + CRED["germination"], 55)}<p style="font-size:11pt">{t("Name", "Nombre")}: ______________________</p></div>']
    for i, l in enumerate(lessons, 1):
        pages.append(f'<div class="page"><div class="band"><small>{t("Case file", "Expediente")} {i}</small><h2>{l["title"]}</h2></div><div class="key">{l["key"]}</div><h3>{t("Worked example", "Ejemplo resuelto")}</h3><div class="worked">{l["worked"]}</div>{l["extra"]}<h3>{t("Check yourself", "Compruébalo")}</h3><ol class="q">' + "".join(f"<li>{q}</li>" for q in l["checks"]) + f'</ol><h3>{t("My working", "Mi trabajo")}</h3>' + '<div class="line"></div>' * (l["space"] + 5) + foot(i + 1) + "</div>")
    planner = [t("My decision", "Mi decisión"), t("Two results, with units", "Dos resultados, con unidades"), t("Why they matter", "Por qué importan"), t("One limitation", "Una limitación"), t("A specific improvement", "Una mejora concreta")]
    pages.append(f'<div class="page"><div class="band"><small>{t("Writing desk", "Mesa de escritura")}</small><h2>{t("Say what your evidence supports", "Di lo que tus pruebas permiten")}</h2></div><p>{t("Case: a shop says its seed-warming mat makes seeds sprout better. With the mat 14 of 20 seeds sprouted; without it, on a colder shelf near a window, 11 of 20. The shop tested once. Give your verdict.", "Caso: una tienda dice que su manta térmica hace brotar mejor las semillas. Con manta brotaron 14 de 20; sin ella, en un estante más frío junto a una ventana, 11 de 20. La tienda probó una vez. Da tu veredicto.")}</p>' + "".join(f"<h3>{n}. {p}</h3>" + '<div class="line"></div>' * 3 for n, p in enumerate(planner, 1)) + foot(10) + "</div>")
    ans = "".join(f"<h3>{i}. {l['title']}</h3><ol class='q'>" + "".join(f"<li>{a}</li>" for a in l["answers"]) + "</ol>" for i, l in enumerate(lessons, 1))
    pages.append(f'<div class="page"><div class="band"><small>{t("Answers", "Respuestas")}</small><h2>{t("Check your thinking", "Revisa tu razonamiento")}</h2></div><div style="columns:2;column-gap:8mm">{ans}<h3>{t("Writing case (one possible answer)", "Caso de escritura (una respuesta posible)")}</h3><p>{t("14 of 20 and 11 of 20 sprouted, but the shelves also differed in light and position, and there was one trial. I would use mats on and off on the same shelf, choose seeds by chance and repeat.", "Brotaron 14 de 20 y 11 de 20, pero los estantes diferían también en luz y lugar, y hubo una sola prueba. Usaría la manta encendida y apagada en el mismo estante, elegiría semillas al azar y repetiría.")}</p></div><h3>{t("Image credits (Wikimedia Commons)", "Créditos de imágenes (Wikimedia Commons)")}</h3><p style="font-size:8.6pt">' + "<br>".join(CRED[k] for k in ("germination", "etiolation", "weight")) + f'<br>{t("Diagrams drawn for this booklet. All investigation data are invented for practice.", "Diagramas creados para este cuadernillo. Los datos de las investigaciones son inventados para practicar.")}</p>' + foot(11) + "</div>")
    return f'<!doctype html><html lang="{"es" if es else "en"}"><meta charset="utf-8"><title>{t("The Evidence Detective: revision booklet", "Detectives de la evidencia: cuadernillo")}</title><style>{CSS}</style><body>{"".join(pages)}</body></html>'

tmp = pathlib.Path(tempfile.mkdtemp())
for es, code in ((False, "EN"), (True, "ES")):
    page = tmp / f"booklet-{code}.html"
    page.write_text(build(es), encoding="utf-8")
    out = HUB / f"Evidence-Detective-Booklet-{code}.pdf"
    subprocess.run([EDGE, "--headless=new", "--disable-gpu", f"--user-data-dir={tmp / ('edge' + code)}", "--no-pdf-header-footer", f"--print-to-pdf={out}", page.as_uri()], check=True, timeout=60)
    data = out.read_bytes()
    print(out.name, len(data) // 1024, "KB", len(re.findall(rb"/Type\s*/Page[^s]", data)), "pages")
