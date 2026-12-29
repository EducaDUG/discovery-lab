#!/usr/bin/env python3
"""config.json, activity.html (and marking.json) for the four Labs of USDP Spanish 1, Unit 2.
Each quiz slot has an easier (level 2) and a harder (level 4) item. Helpers come from build-unit1.py."""
import json, pathlib, re

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parents[1]
src = (HERE / "build-unit1.py").read_text(encoding="utf-8")
ns = {"__file__": str(HERE / "build-unit1.py")}
exec(src[:src.index("LABS = []")], ns)                                    # P, O, bank
exec(src[src.index("HTML = "):src.index("for lab in LABS:")], ns)          # activity()
P, O, bank, activity = ns["P"], ns["O"], ns["bank"], ns["activity"]
BASE = ROOT / "secondary/us-pathway/high-school/spanish-1/unit-2-describing-people"
UP = "../" * 6
MOD = ["Describing yourself and others", "Describirse y describir a otros"]

def Q(prompt_en, prompt_es, right, wrongs, why_en, why_es):
    """right/wrongs are Spanish (same in both interfaces) unless given as P() pairs"""
    R = right if isinstance(right, tuple) else P(right)
    W = [w if isinstance(w, tuple) else P(w) for w in wrongs]
    return (P(prompt_en, prompt_es), R, W, P(why_en, why_es))

LABS = []
LABS.append(dict(folder="sim-blue-house-gate", id="USDP-SPA1-U02-SIM01", minutes=10, seed=51,
 title=P("The Blue House Gate", "La puerta de la casa azul"),
 subtitle=P("Walk a Mexico City street, introduce yourself and catch the colours.", "Camina por Ciudad de México, preséntate y atrapa los colores."),
 description=P("A street of colour in Mexico City and a blue house that opens to people who speak Spanish.", "Una calle llena de color y una casa azul que se abre al que habla español."),
 whatToDo=[P("Walk to the intercom and introduce yourself.", "Ve al interfono y preséntate."), P("Visit the paint pots and name colours.", "Visita los botes y di colores."),
           P("Catch the balloon the voice asks for.", "Atrapa el globo que pide la voz."), P("Repaint the blue house from voice notes.", "Pinta la casa según los mensajes.")],
 explore={"gate": P("Introduced themself to get through the gate", "Se presentó para entrar"), "pots": P("Heard and named colours at the paint market", "Oyó y dijo colores"),
          "balloons": P("Caught ten colours by ear", "Atrapó diez colores"), "paint": P("Repainted the house from spoken messages", "Pintó la casa de oído")},
 skills=P(["listening", "vocabulary", "communication", "observation"], ["escucha", "vocabulario", "comunicación", "observación"]),
 summary=P("Students revisit greeting, names and origin from the first unit, then learn ten colours by hearing and using them: naming everyday objects, running to the colour they hear and following spoken instructions to repaint a house.",
           "Repasan saludos, nombre y origen y aprenden diez colores oyéndolos y usándolos."),
 slots=[
  [Q("A guide says “¡Buenas tardes!”. What do you answer?", "La guía dice «¡Buenas tardes!». ¿Qué respondes?", "Buenas tardes", ["Buenas noches", "Hasta mañana", "Por favor, no"], "Return the same greeting.", "Se devuelve el saludo."),
   Q("Which answers “¿De dónde eres?”", "¿Qué responde «¿De dónde eres?»?", "Soy de Estados Unidos", ["Me llamo Estados Unidos", "Estoy en Estados Unidos, sí", "Es de Estados Unidos, tú"], "Origin takes soy de.", "El origen: soy de.")],
  [Q("What colour is “rojo”?", "¿Qué color es «rojo»?", P("red", "el de un tomate"), [P("blue", "el del cielo"), P("green", "el de una hoja"), P("pink", "el del flamenco")], "Rojo is red.", "Rojo: tomate."),
   Q("Which colour is a ripe banana?", "¿De qué color es un plátano maduro?", "amarillo", ["morado", "naranja", "blanco"], "Amarillo is yellow.", "Amarillo.")],
  [Q("What colour is the sky on a clear day?", "¿De qué color es el cielo despejado?", "azul", ["verde", "negro", "rosa"], "Azul is blue.", "Azul."),
   Q("Which question asks for a colour?", "¿Qué pregunta pide un color?", "¿De qué color es?", ["¿De dónde es usted?", "¿Qué día es hoy?", "¿Qué tiempo hace?"], "¿De qué color es? asks the colour.", "Pide el color.")],
  [Q("How do you say “green”?", "¿Cómo se dice «green»?", "verde", ["rosa", "café", "azul"], "Verde is green.", "Verde."),
   Q("In Mexico, which word means brown?", "En México, ¿qué palabra es «marrón»?", "café", ["morado", "negro", "naranja"], "Café is brown, like coffee.", "Café.")],
  [Q("Which colour is milk?", "¿De qué color es la leche?", "blanco", ["negro", "verde", "morado"], "Blanco is white.", "Blanco."),
   Q("Mix red and blue. You get…", "Mezclas rojo y azul. Sale…", "morado", ["naranja", "verde", "blanco"], "Morado is purple.", "Morado.")],
  [Q("What is “negro”?", "¿Cuál es «negro»?", P("black", "el de la noche"), [P("white", "el de la nieve"), P("brown", "el del cacao"), P("grey", "el de la ceniza")], "Negro is black.", "Negro."),
   Q("Mix yellow and red. You get…", "Mezclas amarillo y rojo. Sale…", "naranja", ["verde", "morado", "café"], "Naranja is orange.", "Naranja.")],
  [Q("The guide lets you in. You say…", "La guía te deja pasar. Dices…", "Gracias", ["Adiós", "Buenos días", "No entiendo"], "Thank her.", "Das las gracias."),
   Q("“La puerta es amarilla” tells you the door is…", "«La puerta es amarilla» dice que la puerta es…", P("yellow", "como el sol"), [P("red", "como el tomate"), P("green", "como la hoja"), P("blue", "como el mar")], "Amarilla = yellow.", "Amarilla.")],
  [Q("Which colour is “rosa”?", "¿Qué color es «rosa»?", P("pink", "el del flamenco"), [P("red", "el del tomate"), P("purple", "el de la uva"), P("orange", "el de la zanahoria")], "Rosa is pink.", "Rosa."),
   Q("Which colour is a leaf in spring?", "¿De qué color es una hoja en primavera?", "verde", ["café", "rosa", "azul"], "Leaves are verde.", "Verde.")],
 ]))
LABS.append(dict(folder="sim-paint-studio", id="USDP-SPA1-U02-SIM02", minutes=10, seed=62,
 title=P("The Paint Studio", "El taller de pintura"),
 subtitle=P("El or la, one or many, and how to ask for what you need. Then paint a mural.", "El o la, uno o muchos, y cómo pedir lo que necesitas. Después, un mural."),
 description=P("A Mexico City studio where every noun has a workshop and every order paints a wall.", "Un taller donde cada nombre tiene su sitio y cada pedido pinta un muro."),
 whatToDo=[P("Carry each object to the el or la workshop.", "Lleva cada objeto al taller el o la."), P("Pull the lever and say the plural.", "Tira de la palanca y di el plural."),
           P("Ask the shopkeeper with necesito and quiero.", "Pide con necesito y quiero."), P("Listen to the orders and paint the mural.", "Escucha y pinta el mural.")],
 explore={"workshops": P("Sorted objects into el and la", "Clasificó en el y la"), "copier": P("Made nouns plural", "Hizo plurales"),
          "shop": P("Asked for supplies with necesito and quiero", "Pidió con necesito y quiero"), "mural": P("Painted a mural from spoken orders", "Pintó un mural de oído")},
 skills=P(["pattern spotting", "grammar", "listening", "creativity"], ["buscar patrones", "gramática", "escucha", "creatividad"]),
 summary=P("Students discover that Spanish nouns have gender, use the definite and indefinite articles with singular and plural nouns, ask for classroom and art supplies with necesito and quiero, and use colours inside whole sentences to paint a mural.",
           "Descubren el género, usan artículos en singular y plural, piden con necesito y quiero y usan colores en frases."),
 slots=[
  [Q("Which article goes with “mesa”?", "¿Qué artículo va con «mesa»?", "la", ["el", "los", "un"], "Mesa ends in -a: la mesa.", "La mesa."),
   Q("Which pair is correct?", "¿Qué pareja es correcta?", "el libro", ["la libro", "las libro", "una libro"], "Libro is masculine.", "El libro.")],
  [Q("A noun ending in -o is usually…", "Un nombre acabado en -o suele ser…", P("masculine (el)", "masculino (el)"), [P("feminine (la)", "femenino (la)"), P("always plural", "siempre plural"), P("without article", "sin artículo")], "Most -o nouns are masculine.", "Casi siempre masculino."),
   Q("Which word is feminine?", "¿Qué palabra es femenina?", "la ventana", ["el cuaderno", "el pincel", "el cuadro"], "Ventana takes la.", "La ventana.")],
  [Q("What is the plural of “el libro”?", "¿Cuál es el plural de «el libro»?", "los libros", ["el libros", "las libros", "los libroes"], "El becomes los, add -s.", "Los libros."),
   Q("What is the plural of “el pincel”?", "¿Cuál es el plural de «el pincel»?", "los pinceles", ["los pincels", "las pinceles", "el pinceles"], "After a consonant add -es.", "Tras consonante, -es.")],
  [Q("What is the plural of “la flor”?", "¿Cuál es el plural de «la flor»?", "las flores", ["las flors", "los flores", "la flores"], "Flor + es, la becomes las.", "Las flores."),
   Q("Which means “some chairs”?", "¿Cuál significa «some chairs»?", "unas sillas", ["unos sillas", "una sillas", "las silla"], "Silla is feminine: unas.", "Unas sillas.")],
  [Q("How do you say “a notebook”?", "¿Cómo se dice «a notebook»?", "un cuaderno", ["una cuaderno", "el cuadernos", "unos cuaderno"], "Cuaderno is masculine: un.", "Un cuaderno."),
   Q("You want any table, not a special one.", "Quieres una mesa cualquiera.", "Quiero una mesa", ["Quiero la mesa", "Quiero un mesa", "Quiero las mesa"], "Una = a, any one.", "Una: cualquiera.")],
  [Q("What does “necesito” mean?", "¿Qué significa «necesito»?", P("I need", "me hace falta"), [P("I want", "me apetece"), P("I have", "ya lo tengo"), P("I like", "me gusta")], "Necesito = I need.", "Me hace falta."),
   Q("A shopkeeper asks “¿Qué quieres?”. Reply:", "Te preguntan «¿Qué quieres?». Responde:", "Quiero un pincel", ["Quieres un pincel", "Quiero una pincel", "Necesitas el pincel"], "Quiero = I want.", "Quiero: primera persona.")],
  [Q("Choose “the red paint”.", "Elige «the red paint».", "la pintura roja", ["el pintura rojo", "la pintura rojo", "la roja pintura"], "Colour follows the noun and agrees.", "El color va detrás y concuerda."),
   Q("Choose “the red flowers”.", "Elige «the red flowers».", "las flores rojas", ["las flores rojos", "los flores rojas", "las flores roja"], "Plural feminine: rojas.", "Rojas.")],
  [Q("What colour is “el sol” in the mural?", "¿De qué color es el sol del mural?", "amarillo", ["morado", "verde", "azul"], "El sol es amarillo.", "El sol es amarillo."),
   Q("Which sentence is correct?", "¿Qué frase es correcta?", "Las montañas son moradas", ["Las montañas es moradas", "Los montañas son morados", "Las montañas son morado"], "Plural: son moradas.", "Son moradas.")],
 ]))
LABS.append(dict(folder="sim-portrait-gallery", id="USDP-SPA1-U02-SIM03", minutes=10, seed=73,
 title=P("The Portrait Gallery", "La galería de retratos"),
 subtitle=P("Who is who? Pronouns, ser, matching adjectives and su.", "¿Quién es quién? Pronombres, ser, adjetivos que concuerdan y su."),
 description=P("Portraits wake up when you describe them correctly in Spanish.", "Los retratos despiertan cuando los describes bien."),
 whatToDo=[P("Choose the pronoun for each frame.", "Elige el pronombre de cada marco."), P("Describe each portrait with ser.", "Describe cada retrato con ser."),
           P("Listen to the clue and find the person.", "Escucha la pista y encuentra."), P("Say whose things they are with su.", "Di de quién son las cosas con su.")],
 explore={"pronouns": P("Chose subject pronouns", "Eligió pronombres"), "studio": P("Described people with agreeing adjectives", "Describió con concordancia"),
          "guess": P("Identified people from spoken descriptions", "Identificó personas de oído"), "whose": P("Used su and sus", "Usó su y sus")},
 skills=P(["describing", "close observation", "grammar", "listening"], ["describir", "observación", "gramática", "escucha"]),
 summary=P("Students use subject pronouns, describe people with ser and adjectives that agree in gender and number, understand spoken descriptions well enough to pick someone out, say something about themselves and use su and sus for possession.",
           "Usan pronombres, describen con ser y adjetivos concordados, entienden descripciones y usan su y sus."),
 slots=[
  [Q("Which pronoun means “she”?", "¿Qué pronombre es para una mujer?", "ella", ["él", "yo", "tú"], "Ella = she.", "Ella."),
   Q("Two women and no men are…", "Dos mujeres y ningún hombre son…", "ellas", ["ellos", "nosotros", "usted"], "All women: ellas.", "Ellas.")],
  [Q("Complete: “Yo ___ alto.”", "Completa: «Yo ___ alto».", "soy", ["es", "eres", "son"], "Yo goes with soy.", "Yo soy."),
   Q("Complete: “Ellos ___ simpáticos.”", "Completa: «Ellos ___ simpáticos».", "son", ["es", "soy", "somos"], "Ellos son.", "Ellos son.")],
  [Q("Describe a tall woman.", "Describe a una mujer alta.", "Ella es alta", ["Ella es alto", "Él es alta", "Ella eres alta"], "Ella takes -a.", "Ella, -a."),
   Q("Describe two short men.", "Describe a dos hombres bajos.", "Ellos son bajos", ["Ellos son bajas", "Ellos es bajo", "Ellas son bajos"], "Plural masculine: -os.", "Plural: -os.")],
  [Q("What does “simpático” mean?", "¿Qué significa «simpático»?", P("friendly, nice", "agradable"), [P("serious, quiet", "que no ríe"), P("young, little", "de poca edad"), P("tall, large", "de gran talla")], "Simpático = nice.", "Agradable."),
   Q("The opposite of “alto” is…", "Lo contrario de «alto» es…", "bajo", ["joven", "serio", "mayor"], "Alto / bajo.", "Alto / bajo.")],
  [Q("Which asks what someone is like?", "¿Qué pregunta cómo es alguien?", "¿Cómo es?", ["¿Quién es?", "¿De dónde es?", "¿Qué día es?"], "Cómo = what like.", "Cómo."),
   Q("Ask “Who is it?”", "Pregunta «Who is it?»", "¿Quién es?", ["¿Cómo es?", "¿Qué es eso?", "¿Cómo está?"], "Quién = who.", "Quién.")],
  [Q("“Su casa” can mean…", "«Su casa» puede ser…", P("his or her house", "de él o de ella"), [P("my own house", "la mía"), P("your (tú) house", "la tuya"), P("our house", "la nuestra")], "Su = his, her, their.", "Su: de él o ella."),
   Q("Her books are green.", "Los libros de ella son verdes.", "Sus libros son verdes", ["Su libros son verdes", "Sus libros es verde", "Su libro son verdes"], "Several things: sus.", "Varias cosas: sus.")],
  [Q("“Él es serio.” He is…", "«Él es serio». Él es…", P("serious", "no se ríe"), [P("friendly", "muy amable"), P("short", "de poca talla"), P("young", "de poca edad")], "Serio = serious.", "Serio."),
   Q("Choose the sentence about a serious woman.", "Elige la frase de una mujer seria.", "Ella es seria", ["Ella es serio", "Ella son seria", "Él es seria"], "Serio becomes seria.", "Seria.")],
  [Q("Which means “we are”?", "¿Cuál significa «we are»?", "nosotros somos", ["ellos son", "tú eres", "usted es"], "Nosotros somos.", "Nosotros somos."),
   Q("To a teacher you do not know well:", "A un profesor que casi no conoces:", "Usted es simpático", ["Tú eres simpático", "Ellos son simpático", "Yo soy simpático"], "Polite you: usted es.", "Usted es.")],
 ]))

def side(lab, i):
    return {"title": lab["title"][i], "subtitle": lab["subtitle"][i], "course": ["Spanish 1", "Español 1"][i], "module": MOD[i],
            "description": lab["description"][i], "whatToDo": [x[i] for x in lab["whatToDo"]],
            "startHere": {"steps": [x[i] for x in lab["whatToDo"]], "target": ".sk-task"},
            "exploreLabels": {k: v[i] for k, v in lab["explore"].items()},
            "learningFocus": {"skills": lab["skills"][i], "summary": lab["summary"][i]}}

def write(d, cfg):
    f = d / "config.json"
    if f.exists():
        prev = json.loads(f.read_text(encoding="utf-8"))
        if "trailer" in prev: cfg["trailer"] = prev["trailer"]
    f.write_text(json.dumps(cfg, ensure_ascii=False, indent=1), encoding="utf-8")

def stamp(html):
    return html.replace("lab.js?v=3", "lab.js?v=1").replace("lab.js?v=4", "lab.js?v=1")

for lab in LABS:
    d = BASE / lab["folder"]; en, es = bank(lab["slots"], lab["seed"])
    write(d, {"kind": "simulation-only", "activityId": lab["id"], "version": "1.0", "theme": "spanish", "ageBand": "secondary", "pathway": "US Pathway",
              "estimatedMinutes": lab["minutes"], **side(lab, 0), "adaptiveLevels": {"enabled": True, "startLevel": 3},
              "knowledgeCheckBank": en, "es": {**side(lab, 1), "knowledgeCheckBank": es}})
    (d / "activity.html").write_text(stamp(activity(lab)), encoding="utf-8")
    print("wrote", d.name)

# ------------------------------------------------------------- mission (full Lab)
d = BASE / "sim-missing-sketch"
slots = [
 [Q("A woman who is tall:", "Una mujer alta:", "Ella es alta", ["Ella es alto", "Él es alta", "Ella eres alta"], "Ella takes -a.", "Ella, -a."),
  Q("Her hat is green.", "El sombrero de ella es verde.", "Su sombrero es verde", ["Sus sombrero es verde", "Su sombrero son verde", "Tu sombrero es verde"], "One thing: su … es.", "Una cosa: su.")],
 [Q("Ask who someone is.", "Pregunta quién es alguien.", "¿Quién es?", ["¿Cómo es?", "¿Qué hora es?", "¿De qué es?"], "Quién = who.", "Quién."),
  Q("Ask what someone is like.", "Pide una descripción.", "¿Cómo es?", ["¿Quién es?", "¿Cómo estás?", "¿Dónde es?"], "Cómo es = what like.", "Cómo es.")],
 [Q("Who was Frida Kahlo?", "¿Quién fue Frida Kahlo?", P("a Mexican painter", "una pintora de México"), [P("a Cuban singer", "una cantante de Cuba"), P("a Spanish queen", "una reina de España"), P("a Mexican author", "una autora de México")], "A painter from Mexico.", "Pintora mexicana."),
  Q("What is La Casa Azul today?", "¿Qué es hoy la Casa Azul?", P("a museum", "se puede visitar"), [P("a school", "se va a clase"), P("a market", "se va a comprar"), P("a hotel", "se va a dormir")], "Her home is now a museum.", "Hoy es un museo.")],
 [Q("Which is in the Hispanic Caribbean?", "¿Cuál es del Caribe Hispano?", "Cuba", ["Perú", "Chile", "España"], "Cuba, Puerto Rico and the Dominican Republic.", "Cuba, Puerto Rico y R. Dominicana."),
  Q("Which group is all Caribbean?", "¿Qué grupo es todo caribeño?", "Cuba y Puerto Rico", ["Cuba y Argentina", "Perú y Puerto Rico", "México y España"], "Both are islands there.", "Son islas del Caribe.")],
]
en, es = bank(slots, 84)
title = P("Mission: Who Took the Sketch?", "Misión: ¿quién tiene el dibujo?")
steps_en = ["Listen to the clue and the words.", "Guess who the clue describes.", "Read, question witnesses and find the person.", "Explain and write a description.", "Check yourself and hand in your evidence."]
steps_es = ["Escucha la pista y las palabras.", "Adivina a quién describe.", "Lee, pregunta y encuentra.", "Explica y escribe una descripción.", "Comprueba y entrega tu evidencia."]
cfg = {"activityId": "USDP-SPA1-U02-SIM04", "version": "1.0", "title": title[0], "subtitle": "A sketch is missing in Mexico City. Read, ask and describe your way to it.",
 "course": "Spanish 1", "pathway": "US Pathway", "module": MOD[0], "theme": "spanish", "ageBand": "secondary", "estimatedMinutes": 25, "assessmentMode": "formative",
 "learningFocus": {"skills": ["Reading", "Listening", "Deduction", "Describing people"], "summary": "Students read short Spanish texts about Frida Kahlo and the Hispanic Caribbean, question witnesses with quién and cómo, combine spoken clues about height, clothes and colours to identify one person, report it with agreeing adjectives and write their own description."},
 "orient": {"mission": "A pupil's sketch has vanished from an exhibition in a blue house in Mexico City. Find who has it, in Spanish.",
   "objective": "I can understand a description and describe a person in Spanish.", "courseLink": "Brings together describing yourself and others and prepares you for numbers, dates and ages next.",
   "successCriteria": ["You will be able to ask who someone is and what they are like.", "You will be able to make adjectives agree with the person or thing.", "You will be able to write a short description of a person."],
   "steps": steps_en, "realLife": "Picking a friend out of a crowd, or telling someone who you are waiting for, is exactly this."},
 "startHere": {"steps": ["Listen to the clue on the first screen.", "Make your guess.", "Walk to the first panel."], "target": ".sk-task"},
 "predict": {"type": "mc", "lede": "Make a first guess before you search. It is not marked.", "prompt": "The clue says: “Ella es alta. Su sombrero es verde.” Who is it?", "hint": "Listen for ella or él, and for a colour.", "answer": "c", "revisable": True,
   "options": [{"id": "a", "label": "A short man in a green hat"}, {"id": "b", "label": "A tall man with a red hat"}, {"id": "c", "label": "A tall woman in a green hat"}, {"id": "d", "label": "A short woman with a red hat"}]},
 "investigate": {"title": "Search the blue house", "lede": "Three scenes: the panels, the witnesses and the line-up. What you say is written into your record."},
 "record": {"intro": "What you read, asked and reported.", "emptyText": "Nothing yet. Walk to the first panel.", "columns": [{"key": "task", "label": "Scene", "unit": ""}, {"key": "said", "label": "I said", "unit": ""}, {"key": "tries", "label": "Tries", "unit": ""}]},
 "explain": {"prompt": "In English: choose one sentence from your record about a woman or a feminine noun. Which endings show it, and how would it change for a man or a masculine noun?", "lede": "Look at your records.", "maxMarks": 3, "minChars": 80, "skillFocus": "Explain how Spanish words change to match, using your own example."},
 "apply": {"prompt": "In Spanish, write 4 or 5 sentences describing a friend, a relative or a famous person.", "lede": "Sentence starters: Mi amigo (amiga) es… · Él (Ella) es de… · Es alto (alta)… · Su … es … (colour)", "maxMarks": 3, "minChars": 60, "skillFocus": "Describe a person with ser, matching adjectives and su."},
 "rubric": {"note": "You are graded out of the total marks, shown as a percentage.", "criteria": [
   {"key": "knowledge_accuracy", "label": "Knowledge & understanding", "descriptor": "Knowledge Check correct.", "max": 4, "auto": True},
   {"key": "use_of_evidence", "label": "Explaining agreement", "max": 3, "studentHint": "Use a sentence from your own record and say what changes."},
   {"key": "reasoning", "label": "Describing in Spanish", "max": 3, "studentHint": "Describe one person in several full sentences."},
   {"key": "communication", "label": "Communication", "max": 2, "studentHint": "Write clearly, in full sentences. Small accent mistakes are fine."}]},
 "adaptiveLevels": {"enabled": True, "startLevel": 3}, "knowledgeCheckBank": en,
 "es": {"title": title[1], "subtitle": "Falta un dibujo en Ciudad de México. Lee, pregunta y describe hasta encontrarlo.", "course": "Español 1", "pathway": "Itinerario de EE. UU.", "module": MOD[1],
   "learningFocus": {"skills": ["Lectura", "Escucha", "Deducción", "Describir personas"], "summary": "Leen textos sobre Frida Kahlo y el Caribe Hispano, preguntan a testigos, combinan pistas para identificar a alguien y escriben una descripción."},
   "orient": {"mission": "Ha desaparecido un dibujo de una exposición en una casa azul. Averigua quién lo tiene, en español.", "objective": "Puedo entender una descripción y describir a una persona.",
     "courseLink": "Reúne la unidad de descripciones y prepara para los números, fechas y edades.",
     "successCriteria": ["Preguntarás quién es alguien y cómo es.", "Harás concordar los adjetivos.", "Escribirás una descripción corta."], "steps": steps_es, "realLife": "Reconocer a alguien entre la gente es exactamente esto."},
   "startHere": {"steps": ["Escucha la pista.", "Haz tu predicción.", "Ve al primer panel."]},
   "predict": {"lede": "Haz una predicción antes de buscar. No se califica.", "prompt": "La pista dice: «Ella es alta. Su sombrero es verde». ¿Quién es?", "hint": "Escucha ella o él, y un color.",
     "options": [{"id": "a", "label": "Un hombre bajo, sombrero verde"}, {"id": "b", "label": "Un hombre alto, sombrero rojo"}, {"id": "c", "label": "Una mujer alta, sombrero verde"}, {"id": "d", "label": "Una mujer baja, sombrero rojo"}]},
   "investigate": {"title": "Busca en la casa azul", "lede": "Tres escenas: los paneles, los testigos y la rueda. Lo que dices queda en tu registro."},
   "record": {"intro": "Lo que leíste, preguntaste y contaste.", "emptyText": "Todavía nada. Ve al primer panel.", "columns": [{"label": "Escena"}, {"label": "Dije"}, {"label": "Intentos"}]},
   "explain": {"prompt": "Elige una frase de tu registro sobre una mujer o un nombre femenino. ¿Qué terminaciones lo muestran y cómo cambiaría en masculino?", "lede": "Mira tu registro.", "skillFocus": "Explica cómo concuerdan las palabras con un ejemplo tuyo."},
   "apply": {"prompt": "Escribe en español 4 o 5 frases describiendo a un amigo, un familiar o alguien famoso.", "lede": "Para empezar: Mi amigo (amiga) es… · Él (Ella) es de… · Es alto (alta)… · Su … es … (color)", "skillFocus": "Describe con ser, adjetivos concordados y su."},
   "rubric": {"note": "Tu nota son los puntos obtenidos del total, en porcentaje.", "criteria": [{"label": "Conocimiento y comprensión", "descriptor": "Comprobación correcta."}, {"label": "Explicar la concordancia", "studentHint": "Usa una frase de tu registro y di qué cambia."}, {"label": "Describir en español", "studentHint": "Describe a una persona con varias frases."}, {"label": "Comunicación", "studentHint": "Escribe claro y con frases completas."}]},
   "knowledgeCheckBank": es}}
write(d, cfg)
lv = lambda *ds: [{"marks": i, "descriptor": x} for i, x in enumerate(ds)]
marking = {"activityId": cfg["activityId"], "version": "1.0",
 "explain": {"markingScheme": [
   {"marks": 1, "criterion": "Quotes a Spanish sentence from their own record that refers to a woman or a feminine noun.", "accept": "e.g. ella es alta y joven; su mochila es roja."},
   {"marks": 1, "criterion": "Identifies the word(s) showing agreement (the -a ending, or ella / la).", "insufficient": "Says it is feminine without pointing to a word."},
   {"marks": 1, "criterion": "Says how it changes for a man or masculine noun (-a becomes -o; ella becomes él).", "accept": "A correct masculine version of the sentence."}]},
 "apply": {"markingScheme": [
   {"marks": 1, "criterion": "Says who the person is with a correct subject and a form of ser (e.g. Mi amiga es…, Él es de…).", "accept": "Accent and punctuation errors accepted."},
   {"marks": 1, "criterion": "Uses at least two adjectives or colours that agree with what they describe.", "insufficient": "Only one adjective, or endings that do not match the person."},
   {"marks": 1, "criterion": "Includes something that belongs to the person, using su or sus (e.g. su pelo es negro)."}]},
 "rubric": {"criteria": [
   {"key": "knowledge_accuracy", "source": "Auto-marked from the Knowledge Check; the teacher does not mark this row."},
   {"key": "use_of_evidence", "source": "= the Explain question's 3-point marking scheme, one-to-one. Do not award these marks twice.",
    "levels": lv("None of: own feminine example, the agreeing words, the masculine change.", "Any one of the three.", "Any two of the three.", "All three: own feminine example, the agreeing words and the masculine change.")},
   {"key": "reasoning", "source": "= the Apply question's 3-point marking scheme, one-to-one. Do not award these marks twice.",
    "levels": lv("None of: subject with ser, two agreeing descriptions, su or sus.", "Any one of the three.", "Any two of the three.", "All three: subject with ser, two agreeing descriptions and su or sus.")},
   {"key": "communication", "source": "Holistic across Explain and Apply; never overlaps the content marks above.",
    "levels": lv("Too unclear to follow.", "Meaning understandable but phrasing or organisation gets in the way.", "Clear and easy to follow. Minor accent or spelling slips are fine.")}]},
 "markingInstructions": "Mark only Explain and Apply with the point-by-point schemes; each rubric row restates one question's points, never count twice. Copy the auto score into knowledge_accuracy. These are complete beginners: ignore accents, capitals and punctuation when meaning is clear."}
(d / "marking.json").write_text(json.dumps(marking, ensure_ascii=False, indent=1), encoding="utf-8")
u1 = BASE.parent / "unit-1-greetings/sim-a-new-friend/activity.html"
t = u1.read_text(encoding="utf-8").replace("Mission: A New Friend", title[0])
(d / "activity.html").write_text(re.sub(r"lab\.js\?v=\d+", "lab.js?v=2", t), encoding="utf-8")
print("wrote", d.name)
