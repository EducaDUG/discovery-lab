#!/usr/bin/env python3
"""Writes config.json + activity.html for the three simulation-only Labs of USDP Spanish 1, Unit 1.
Each quiz slot has an easier (level 2) and a harder (level 4) item; the engine serves the closest one."""
import json, pathlib, random

ROOT = pathlib.Path(__file__).resolve().parents[2]
BASE = ROOT / "secondary/us-pathway/high-school/spanish-1/unit-1-greetings"
UP = "../" * 6

def P(a, b=None):  # (english, spanish-interface) pair
    return (a, a if b is None else b)

def bank(slots, seed):
    rnd = random.Random(seed); en, es = [], []
    for i, pair in enumerate(slots):
        for level, (prompt, right, wrongs, why) in zip((2, 4), pair):
            opts = [right] + list(wrongs); rnd.shuffle(opts)
            qid = f"s{i+1}l{level}"; ids = "abcd"
            en.append({"id": qid, "slot": f"s{i+1}", "level": level, "type": "mc", "marks": 1, "prompt": prompt[0],
                       "options": [{"id": ids[k], "label": o[0]} for k, o in enumerate(opts)],
                       "answer": ids[opts.index(right)], "explain": why[0]})
            es.append({"id": qid, "prompt": prompt[1], "options": [{"id": ids[k], "label": o[1]} for k, o in enumerate(opts)], "explain": why[1]})
    return en, es

def O(*xs):  # options that read the same in both languages
    return [P(x) for x in xs]

LABS = []

# ---------------------------------------------------------------- 1 night train
LABS.append(dict(
 folder="sim-night-train", colour="%231d3a8a", id="USDP-SPA1-U01-SIM01", minutes=10,
 title=P("The Night Train", "El tren nocturno"),
 subtitle=P("Your first Spanish: five vowels, your name and six magic words. No Spanish needed.", "Tu primer español: cinco vocales, tu nombre y seis palabras mágicas."),
 description=P("Arrive in Salamanca by night train and speak your first Spanish to get off it.", "Llega a Salamanca en tren y di tus primeras palabras."),
 whatToDo=[P("Open the survival kit and listen to the words.", "Abre el kit y escucha las palabras."),
           P("Light the five vowel lamps.", "Enciende las cinco lámparas."),
           P("Spell your name on the departure board.", "Deletrea tu nombre en el panel."),
           P("Answer the ticket inspector, then ride the echo tunnel.", "Responde al revisor y entra en el túnel.")],
 explore={"vowels": P("Matched the five Spanish vowels by ear", "Reconoció las cinco vocales"),
          "board": P("Spelled their name and heard the tricky letters", "Deletreó su nombre y oyó las letras difíciles"),
          "inspector": P("Held a first conversation in Spanish", "Mantuvo su primera conversación"),
          "tunnel": P("Caught words by ear in the echo tunnel", "Atrapó palabras en el túnel del eco")},
 skills=P(["listening", "pronunciation", "communication", "confidence"], ["escucha", "pronunciación", "comunicación", "confianza"]),
 summary=P("Complete beginners meet the sound system of Spanish (five pure vowels, the silent h, j, ll, ñ and the rolled rr), spell their own name with Spanish letter names and use their first greetings and courtesy words in a short exchange with a ticket inspector.",
           "Principiantes conocen los sonidos del español (cinco vocales, la h muda, j, ll, ñ y rr), deletrean su nombre y usan sus primeros saludos y palabras de cortesía."),
 seed=11,
 slots=[
  [(P("How many vowel sounds does Spanish have?", "¿Cuántos sonidos vocálicos tiene el español?"), P("5"), O("12","3","21"), P("Five: a, e, i, o, u, each always the same.", "Cinco: a, e, i, o, u.")),
   (P("Which sound does the Spanish letter i always make?", "¿Cómo suena siempre la i española?"), P("Like ee in see", "Como en sí"), [P("Like i in bike","Como en casa"), P("Like i in bit","Como en mesa"), P("Like e in the","Como en uno")], P("Spanish i is a clean ee sound.", "La i suena clara."))],
  [(P("What does “hola” mean?", "¿Qué significa «hola»?"), P("Hello","Un saludo"), [P("Goodbye","Una despedida"), P("Please","Una petición"), P("Thanks","Un agradecimiento")], P("Hola is hello.", "Hola es un saludo.")),
   (P("In “hola”, what sound does the h make?", "En «hola», ¿cómo suena la h?"), P("No sound at all","No suena nada"), [P("A strong h","Una h fuerte"), P("Like a j","Como una j"), P("Like a soft k","Como una k")], P("The Spanish h is silent.", "La h es muda."))],
  [(P("How do you say “thank you”?", "¿Cómo se dice «thank you»?"), P("Gracias"), O("Adiós","Hola","Sí"), P("Gracias means thank you.", "Gracias es para agradecer.")),
   (P("Someone gives you your ticket. What do you say?", "Te dan el billete. ¿Qué dices?"), P("Gracias"), O("Por favor","¿Qué tal?","Me llamo"), P("You thank them: gracias.", "Das las gracias."))],
  [(P("What does “por favor” mean?", "¿Qué significa «por favor»?"), P("Please","Para pedir algo"), [P("Sorry","Para disculparse"), P("Hello","Para saludar"), P("Goodbye","Para despedirse")], P("Por favor is please.", "Se usa para pedir.")),
   (P("You want to get past politely. Which do you add?", "Quieres pasar con educación. ¿Qué añades?"), P("Por favor"), O("Adiós","No","Me llamo"), P("Por favor makes a request polite.", "Por favor es cortés."))],
  [(P("How do you say “my name is Sam”?", "¿Cómo dices tu nombre, Sam?"), P("Me llamo Sam"), O("Gracias Sam","Adiós Sam","Hola no Sam"), P("Me llamo… gives your name.", "Me llamo… dice tu nombre.")),
   (P("Which question asks for your name?", "¿Qué pregunta pide tu nombre?"), P("¿Cómo te llamas?"), O("¿Es tu maleta?","¿Por favor?","¿Buen viaje?"), P("¿Cómo te llamas? = What's your name?", "Pregunta tu nombre."))],
  [(P("Which word do you say when you leave?", "¿Qué dices al irte?"), P("Adiós"), O("Hola","Gracias","Por favor"), P("Adiós is goodbye.", "Adiós es la despedida.")),
   (P("The inspector says “¡Buen viaje!”. Best reply before you go?", "El revisor dice «¡Buen viaje!». ¿Qué respondes?"), P("Gracias, adiós"), O("No, por favor","Hola, me llamo","Sí, es mi maleta"), P("Thank him and say goodbye.", "Das las gracias y te despides."))],
  [(P("Which letter sounds like ny in “canyon”?", "¿Qué letra suena como en «niño»?"), P("ñ"), O("h","j","v"), P("ñ is its own letter.", "La ñ es una letra propia.")),
   (P("How does the ll in “me llamo” usually sound?", "¿Cómo suena normalmente la ll de «me llamo»?"), P("Like y in yes","Como una y"), [P("Like a long l","Como una l larga"), P("Like r in red","Como una r"), P("It is silent","No suena")], P("ll sounds like y in most places.", "La ll suena como y."))],
  [(P("Which letter sounds like a strong English h?", "¿Qué letra suena aspirada y fuerte?"), P("j"), O("h","ll","z"), P("The j in jamón is a strong h.", "La j de jamón es fuerte.")),
   (P("Which word has the rolled double r?", "¿Qué palabra tiene la r fuerte doble?"), P("perro"), O("pero","hola","España"), P("Perro (dog) rolls; pero (but) does not.", "Perro vibra; pero, no."))],
 ]))

# ---------------------------------------------------------------- 2 plaza
LABS.append(dict(
 folder="sim-salamanca-plaza", colour="%23b45309", id="USDP-SPA1-U01-SIM02", minutes=10,
 title=P("The Plaza", "La plaza"),
 subtitle=P("Greet by the sun, choose tú or usted and find out where people are from.", "Saluda según el sol, elige tú o usted y pregunta de dónde son."),
 description=P("A Salamanca square from sunrise to night, full of people to greet.", "Una plaza de Salamanca llena de gente a la que saludar."),
 whatToDo=[P("Move the sun and greet correctly.", "Mueve el sol y saluda bien."), P("Choose tú or usted for each person.", "Elige tú o usted."),
           P("Ask your new friends where they are from.", "Pregunta de dónde son."), P("Deliver the plaza messages.", "Entrega los mensajes.")],
 explore={"sun": P("Greeted correctly at different times of day", "Saludó según la hora"), "who": P("Chose tú or usted for different people", "Eligió tú o usted"),
          "where": P("Asked and said where people are from", "Preguntó y dijo de dónde son"), "messages": P("Delivered messages around the square", "Entregó mensajes por la plaza")},
 skills=P(["conversation", "social judgement", "listening", "cultural awareness"], ["conversación", "criterio social", "escucha", "cultura"]),
 summary=P("Students greet people at the right time of day, decide between the familiar tú and the formal usted from who they are talking to, and ask and answer where someone is from across ten Spanish-speaking and other countries, using ser only as ready-made chunks (soy de, es de).",
           "Saludan según la hora, deciden entre tú y usted y preguntan y dicen de dónde son, usando ser solo como expresiones hechas."),
 seed=22,
 slots=[
  [(P("It is 9 in the morning. What do you say?", "Son las 9 de la mañana. ¿Qué dices?"), P("Buenos días"), O("Buenas noches","Buenas tardes","Hasta mañana"), P("Buenos días is for the morning.", "Buenos días, por la mañana.")),
   (P("You meet your teacher at 8 p.m. What do you say?", "Ves a tu profesora a las 8 de la noche. ¿Qué dices?"), P("Buenas noches, profesora"), O("Buenos días, profesora","Adiós, días, profesora","¿Qué tal, buenos días?"), P("At night it is buenas noches.", "De noche: buenas noches."))],
  [(P("It is 4 in the afternoon. What do you say?", "Son las 4 de la tarde. ¿Qué dices?"), P("Buenas tardes"), O("Buenos días","Buenas noches","Mucho gusto"), P("Afternoon: buenas tardes.", "Por la tarde: buenas tardes.")),
   (P("Which is a friendly “how's it going?”", "¿Cuál es un «¿cómo va?» informal?"), P("¿Qué tal?"), O("¿De dónde eres?","Mucho gusto","Hasta luego"), P("¿Qué tal? is a relaxed how are you.", "¿Qué tal? es informal."))],
  [(P("Who do you usually call “tú”?", "¿A quién sueles tratar de «tú»?"), P("A friend your age","A un amigo de tu edad"), [P("A police officer","A un policía"), P("A shop owner you don't know","A un tendero desconocido"), P("An elderly stranger","A un anciano desconocido")], P("Tú is for friends, family and children.", "Tú es para amigos y familia.")),
   (P("Which question is right for an elderly stranger?", "¿Qué pregunta es correcta para una anciana desconocida?"), P("¿Cómo se llama usted?"), O("¿Cómo te llamas tú?","¿Qué tal, colega?","¿De dónde eres tú?"), P("Show respect with usted.", "Con respeto: usted."))],
  [(P("What does “¿De dónde eres?” ask?", "¿Qué pregunta «¿De dónde eres?»?"), P("Where you are from","De qué país vienes"), [P("What your name is","Cómo te llamas"), P("How you are","Cómo estás"), P("Where you live now","Qué hora es")], P("It asks where you are from.", "Pregunta por tu origen.")),
   (P("Ask your teacher (formally) where they are from.", "Pregunta con respeto a tu profesor de dónde es."), P("¿De dónde es usted?"), O("¿De dónde eres tú?","¿Cómo se llama él?","¿Qué tal tu país?"), P("Formal: ¿De dónde es usted?", "Formal: es usted."))],
  [(P("How do you say “I am from Mexico”?", "¿Cómo dices que eres de México?"), P("Soy de México"), O("Me llamo México","Voy a México","Hola de México"), P("Soy de… = I am from…", "Soy de… indica origen.")),
   (P("Complete: “Mi amiga Lucía ___ de Perú.”", "Completa: «Mi amiga Lucía ___ de Perú»."), P("es"), O("soy","eres","son"), P("For she or he: es de.", "Ella: es de."))],
  [(P("Someone says “Mucho gusto”. What does it mean?", "Alguien dice «Mucho gusto». ¿Qué significa?"), P("Nice to meet you","Encantado de conocerte"), [P("See you tomorrow","Nos vemos mañana"), P("I don't understand","No entiendo"), P("You're welcome","De nada")], P("Mucho gusto = pleased to meet you.", "Se usa al conocerse.")),
   (P("Which means “see you later”?", "¿Cuál significa «nos vemos después»?"), P("Hasta luego"), O("Mucho gusto","Buenos días","¿Qué tal?"), P("Hasta luego = see you later.", "Hasta luego es una despedida."))],
  [(P("Which country's capital is Madrid?", "¿De qué país es capital Madrid?"), P("España"), O("México","Argentina","Chile"), P("Madrid is in Spain.", "Madrid está en España.")),
   (P("Which of these is NOT a Spanish-speaking country?", "¿Cuál NO es un país hispanohablante?"), P("Brasil"), O("Colombia","Perú","Cuba"), P("Brazil speaks Portuguese.", "En Brasil se habla portugués."))],
  [(P("Which greeting works for any time of day?", "¿Qué saludo sirve a cualquier hora?"), P("Hola"), O("Buenos días","Buenas noches","Buenas tardes"), P("Hola works all day.", "Hola sirve siempre.")),
   (P("“Buenas noches” can be used…", "«Buenas noches» se usa…"), P("to greet or say goodnight","para saludar o despedirse de noche"), [P("only when leaving","solo al irse"), P("only when arriving","solo al llegar"), P("only with friends","solo con amigos")], P("At night it works both ways.", "De noche sirve para ambas cosas."))],
 ]))

# ---------------------------------------------------------------- 3 first day of class
LABS.append(dict(
 folder="sim-first-day-of-class", colour="%23047857", id="USDP-SPA1-U01-SIM03", minutes=10,
 title=P("First Day of Class", "El primer día de clase"),
 subtitle=P("Ask for help, run the week and report the weather, all in Spanish.", "Pide ayuda, organiza la semana y di el tiempo en español."),
 description=P("A classroom in Salamanca where the right phrase solves every problem.", "Un aula de Salamanca donde la frase correcta lo resuelve todo."),
 whatToDo=[P("Fix each classroom problem with a phrase.", "Resuelve cada problema con una frase."), P("Build the week, starting on Monday.", "Ordena la semana desde el lunes."),
           P("Look out of the window and report the weather.", "Mira por la ventana y di el tiempo."), P("Escape the locked classroom.", "Escapa del aula.")],
 explore={"sos": P("Asked for help with classroom phrases", "Pidió ayuda con frases de clase"), "week": P("Built the week in Spanish", "Ordenó la semana"),
          "weather": P("Reported the weather and said how they feel", "Dijo el tiempo y cómo está"), "escape": P("Escaped the classroom using Spanish", "Escapó usando español")},
 skills=P(["asking for help", "sequencing", "observation", "communication"], ["pedir ayuda", "secuenciar", "observación", "comunicación"]),
 summary=P("Students learn the survival phrases that let them stay in Spanish during a lesson, the seven days with Monday first, four weather expressions and how to say how they are with estar as a ready-made chunk, then combine them to escape a locked classroom.",
           "Aprenden frases de supervivencia en clase, los días de la semana, cuatro expresiones del tiempo y cómo decir cómo están."),
 seed=33,
 slots=[
  [(P("You do not understand. What do you say?", "No entiendes. ¿Qué dices?"), P("No entiendo"), O("Hace sol","Hasta luego","Estoy bien"), P("No entiendo = I don't understand.", "Indica que no comprendes.")),
   (P("You want to hear it again, politely.", "Quieres oírlo otra vez, con educación."), P("Repita, por favor"), O("Adiós, por favor","No, gracias","Me llamo, repita"), P("Repita, por favor = please repeat.", "Pide repetición."))],
  [(P("How do you ask to use the bathroom?", "¿Cómo pides ir al baño?"), P("¿Puedo ir al baño?"), O("¿Cómo te llamas?","¿Qué día es hoy?","¿Qué tiempo hace?"), P("¿Puedo ir al baño? = May I go to the bathroom?", "Pide permiso.")),
   (P("You want the Spanish word for “pencil”.", "Quieres la palabra para «pencil»."), P("¿Cómo se dice «pencil»?"), O("¿Cómo está «pencil»?","¿De dónde es «pencil»?","¿Quién es «pencil»?"), P("¿Cómo se dice…? = How do you say…?", "Pregunta cómo se dice."))],
  [(P("What is the first day of the week on a Spanish calendar?", "¿Cuál es el primer día en un calendario español?"), P("lunes"), O("domingo","viernes","sábado"), P("Weeks start on Monday: lunes.", "La semana empieza el lunes.")),
   (P("Which day comes after martes?", "¿Qué día va después del martes?"), P("miércoles"), O("lunes","jueves","viernes"), P("lunes, martes, miércoles…", "lunes, martes, miércoles…"))],
  [(P("Which are the weekend days?", "¿Cuáles son el fin de semana?"), P("sábado y domingo"), O("lunes y martes","jueves y viernes","martes y domingo"), P("sábado and domingo.", "Sábado y domingo.")),
   (P("Today is jueves. What is tomorrow?", "Hoy es jueves. ¿Qué día es mañana?"), P("viernes"), O("miércoles","sábado","lunes"), P("After jueves comes viernes.", "Después del jueves, viernes."))],
  [(P("The sun is shining. What do you say?", "Brilla el sol. ¿Qué dices?"), P("Hace sol"), O("Hace frío","Está lloviendo","Estoy mal"), P("Hace sol = it is sunny.", "Hace sol.")),
   (P("Which report fits grey clouds pouring water?", "¿Qué frase va con nubes grises y agua?"), P("Está lloviendo"), O("Hace calor","Hace sol","Estoy regular"), P("Está lloviendo = it is raining.", "Está lloviendo."))],
  [(P("You are shivering in the snow. You say…", "Tiemblas de frío. Dices…"), P("Hace frío"), O("Hace calor","Hace sol","No entiendo"), P("Hace frío = it is cold.", "Hace frío.")),
   (P("It is 38 degrees outside. You say…", "Hay 38 grados. Dices…"), P("Hace calor"), O("Hace frío","Está lloviendo","Hace día"), P("Hace calor = it is hot.", "Hace calor."))],
  [(P("A friend asks “¿Cómo estás?”. You feel great.", "Te preguntan «¿Cómo estás?». Estás genial."), P("Estoy bien"), O("Estoy mal","Soy de bien","Hace bien"), P("Estoy bien = I am well.", "Estoy bien.")),
   (P("You feel so-so. Which answer?", "Te sientes así así. ¿Qué respondes?"), P("Regular"), O("Muy bien","Adiós","Lunes"), P("Regular = so-so.", "Regular es «así así»."))],
  [(P("What does “¿Qué día es hoy?” ask?", "¿Qué pregunta «¿Qué día es hoy?»?"), P("Today's day","El día de hoy"), [P("The weather","El tiempo que hace"), P("Your name","Tu nombre"), P("Your country","Tu país")], P("Hoy means today.", "Hoy es el día actual.")),
   (P("Choose the question about the weather.", "Elige la pregunta sobre el tiempo."), P("¿Qué tiempo hace?"), O("¿Qué día es hoy?","¿Cómo estás tú?","¿Cómo se dice?"), P("¿Qué tiempo hace? = what's the weather like?", "Pregunta por el tiempo."))],
 ]))

HTML = (ROOT / "_external-template/activity.html").read_text(encoding="utf-8")

def activity(lab):
    head = HTML[:HTML.index("<body>")]
    body = HTML[HTML.index("<body>"):HTML.index('<script type="module">')]
    for old in ('href="../engine', 'src="../engine', 'href="../about', 'href="../"'):
        head = head.replace(old, old.replace("../", UP)); body = body.replace(old, old.replace("../", UP))
    import re
    head = re.sub(r"<!--.*?-->\n", "", head, flags=re.S)
    import re
    head = re.sub(r'data-theme="[^"]*"', 'data-theme="spanish"', head)
    head = re.sub(r'data-age-band="[^"]*"', 'data-age-band="secondary"', head)
    head = re.sub(r"<title>[^<]*</title>", f"<title>{lab['title'][0]} — Discovery Lab</title>", head)
    return head + body + f'''<script type="module">
import {{ mountExternalActivity }} from "{UP}engine/external-activity.js?v=18";
import {{ simulation }} from "./lab.js?v=6";
mountExternalActivity({{ simulation }});
</script>
</body>
</html>
'''

for lab in LABS:
    d = BASE / lab["folder"]; d.mkdir(parents=True, exist_ok=True)
    en_bank, es_bank = bank(lab["slots"], lab["seed"])
    def side(i):
        return {"title": lab["title"][i], "subtitle": lab["subtitle"][i],
                "course": ["Spanish 1", "Español 1"][i], "module": ["Greetings and first conversations", "Saludos y primeras conversaciones"][i],
                "description": lab["description"][i], "whatToDo": [x[i] for x in lab["whatToDo"]],
                "startHere": {"steps": [x[i] for x in lab["whatToDo"]], "target": ".sk-task"},
                "exploreLabels": {k: v[i] for k, v in lab["explore"].items()},
                "learningFocus": {"skills": lab["skills"][i], "summary": lab["summary"][i]}}
    cfg = {"kind": "simulation-only", "activityId": lab["id"], "version": "1.0", "theme": "spanish", "ageBand": "secondary",
           "pathway": "US Pathway", "estimatedMinutes": lab["minutes"], **side(0),
           "adaptiveLevels": {"enabled": True, "startLevel": 3},
           "knowledgeCheckBank": en_bank, "es": {**side(1), "knowledgeCheckBank": es_bank}}
    old = d / "config.json"
    if old.exists():  # keep trailer links already written
        prev = json.loads(old.read_text(encoding="utf-8"))
        if "trailer" in prev: cfg["trailer"] = prev["trailer"]
    old.write_text(json.dumps(cfg, ensure_ascii=False, indent=1), encoding="utf-8")
    (d / "activity.html").write_text(activity(lab), encoding="utf-8")
    print("wrote", d.name, len(en_bank), "quiz items")

# ---------------------------------------------------------------- 4 mission (full Lab)
def mission():
    d = BASE / "sim-a-new-friend"
    slots = [
     [(P("A friend your age says “¡Hola! ¿Qué tal?”. Best reply?", "Un amigo dice «¡Hola! ¿Qué tal?». ¿Mejor respuesta?"), P("Muy bien, gracias"), O("Buenas noches, señor","Me llamo, adiós","Soy de gracias"), P("Answer how you are and thank them.", "Di cómo estás.")),
       (P("Which pair is a question and its matching answer?", "¿Qué pareja es pregunta y respuesta?"), P("¿De dónde eres? Soy de Chile."), O("¿Cómo te llamas? Hace sol.","¿Qué tal? Soy de lunes.","¿Qué día es? Me llamo Ana."), P("Origin is answered with soy de.", "El origen: soy de."))],
     [(P("Who would you call “usted”?", "¿A quién tratarías de «usted»?"), P("The café owner"), [P("Your classmate","Tu compañero"), P("Your little sister","Tu hermanita"), P("Your best friend","Tu mejor amigo")], P("Adults you do not know: usted.", "Adultos desconocidos: usted.")),
       (P("Complete politely: “Buenos días. ¿Cómo ___ usted?”", "Completa: «Buenos días. ¿Cómo ___ usted?»"), P("está"), O("estás","estoy","eres"), P("Usted goes with está.", "Con usted: está."))],
     [(P("A message says “Hace sol”. The weather is…", "Un mensaje dice «Hace sol». El tiempo está…"), P("sunny","soleado"), [P("rainy","lluvioso"), P("cold","frío"), P("snowy","nevado")], P("Hace sol = sunny.", "Sol = soleado.")),
       (P("“¿Quedamos el sábado?” suggests meeting on…", "«¿Quedamos el sábado?» propone quedar el…"), P("Saturday","sábado"), [P("Sunday","domingo"), P("Friday","viernes"), P("Monday","lunes")], P("Sábado is Saturday.", "Sábado."))],
     [(P("How do you introduce a friend called Leo?", "¿Cómo presentas a tu amigo Leo?"), P("Se llama Leo"), O("Me llamo Leo","Te llamas Leo","Soy de Leo"), P("Se llama = he or she is called.", "Se llama: él o ella.")),
       (P("Your friend Mia is from Peru. Which sentence is right?", "Mia es de Perú. ¿Qué frase es correcta?"), P("Mia es de Perú"), O("Mia soy de Perú","Mia eres de Perú","Mia somos de Perú"), P("For she: es de.", "Ella: es de."))],
    ]
    en_bank, es_bank = bank(slots, 44)
    title = P("Mission: A New Friend", "Misión: un amigo nuevo")
    cfg = {
     "activityId": "USDP-SPA1-U01-SIM04", "version": "1.0", "title": title[0],
     "subtitle": "Hold your first real conversation in Spanish: meet, ask, answer and make a plan.",
     "course": "Spanish 1", "pathway": "US Pathway", "module": "Greetings and first conversations", "theme": "spanish", "ageBand": "secondary",
     "estimatedMinutes": 25, "assessmentMode": "formative",
     "learningFocus": {"skills": ["Communication", "Listening", "Social judgement", "Creativity"],
        "summary": "In their first extended conversation in Spanish, students greet a new friend and an unfamiliar adult, choose between tú and usted, understand a short voice message about origin, feelings, weather and a day to meet, reason from Spanish clues to agree a day, and write their own introduction of themselves and a friend."},
     "orient": {"mission": "You have just arrived in Salamanca. By the end of this Lab you will have made a friend, in Spanish.",
        "objective": "I can hold a short first conversation in Spanish and arrange to meet.",
        "courseLink": "Brings together everything in the first unit of Spanish 1 and prepares you to talk about school and classmates next.",
        "successCriteria": ["You will be able to greet, introduce yourself and ask where someone is from.", "You will be able to choose tú or usted and say why.", "You will be able to understand a short message and agree a day."],
        "steps": ["Listen to the mystery meeting and the words.", "Guess what is happening.", "Meet Sofía, read her message and choose a day.", "Explain and write your own introduction.", "Check yourself and hand in your evidence."],
        "realLife": "The first two minutes with a new classmate, a host family or a shop owner are exactly these sentences."},
     "startHere": {"steps": ["Listen to the words on the first screen.", "Make your guess.", "Open the café and sit down."], "target": ".sk-task"},
     "predict": {"type": "mc", "lede": "Make a first guess before the conversation. It is not marked.", "prompt": "Mystery meeting: “¡Hola! Me llamo Sofía. ¿Cómo te llamas? Mucho gusto.” What is happening?", "hint": "Guess from the sounds you know. It is fine to be unsure.",
        "answer": "b", "revisable": True, "options": [{"id":"a","label":"Someone is ordering a drink"}, {"id":"b","label":"Two people are meeting"}, {"id":"c","label":"Someone is saying goodbye"}, {"id":"d","label":"Someone is asking the way"}]},
     "investigate": {"title": "Your first conversation", "lede": "Three scenes: the café, the voice message and the plan. Every answer is written into your record."},
     "record": {"intro": "What you said in the conversation.", "emptyText": "Nothing yet. Sit down at the café table.",
        "columns": [{"key":"task","label":"Scene","unit":""}, {"key":"said","label":"I said","unit":""}, {"key":"tries","label":"Tries","unit":""}]},
     "explain": {"prompt": "In English: why did you use usted with the café owner but tú with Sofía? Give one Spanish example of each from your record.", "lede": "Look at your records.", "maxMarks": 3, "minChars": 80, "skillFocus": "Explain a choice of language using examples from your own conversation."},
     "apply": {"prompt": "In Spanish, write 4 or 5 sentences introducing yourself and a friend.", "lede": "Sentence starters: ¡Hola! Me llamo… · Soy de… · Hoy estoy… · Mi amigo (amiga) se llama… · Es de…", "maxMarks": 3, "minChars": 60, "skillFocus": "Use the phrases you practised to introduce two people."},
     "rubric": {"note": "You are graded out of the total marks, shown as a percentage.", "criteria": [
        {"key":"knowledge_accuracy","label":"Knowledge & understanding","descriptor":"Knowledge Check correct.","max":4,"auto":True},
        {"key":"use_of_evidence","label":"Explaining tú and usted","max":3,"studentHint":"Explain your choice and use examples from your own record."},
        {"key":"reasoning","label":"Introducing in Spanish","max":3,"studentHint":"Use Spanish phrases from this Lab to introduce both people."},
        {"key":"communication","label":"Communication","max":2,"studentHint":"Write clearly, in full sentences. Small accent mistakes are fine."}]},
     "adaptiveLevels": {"enabled": True, "startLevel": 3},
     "knowledgeCheckBank": en_bank,
     "es": {
       "title": title[1], "subtitle": "Mantén tu primera conversación en español: conoce, pregunta, responde y haz un plan.",
       "course": "Español 1", "pathway": "Itinerario de EE. UU.", "module": "Saludos y primeras conversaciones",
       "learningFocus": {"skills": ["Comunicación", "Escucha", "Criterio social", "Creatividad"], "summary": "En su primera conversación larga en español, saludan a un nuevo amigo y a un adulto desconocido, eligen entre tú y usted, entienden un mensaje de voz, acuerdan un día y escriben su propia presentación."},
       "orient": {"mission": "Acabas de llegar a Salamanca. Al terminar habrás hecho un amigo, en español.", "objective": "Puedo mantener una primera conversación corta y quedar.",
          "courseLink": "Reúne la primera unidad de Español 1 y prepara para hablar de la escuela.",
          "successCriteria": ["Saludarás, te presentarás y preguntarás de dónde es alguien.", "Elegirás tú o usted y dirás por qué.", "Entenderás un mensaje corto y acordarás un día."],
          "steps": ["Escucha el encuentro y las palabras.", "Adivina qué pasa.", "Conoce a Sofía, lee su mensaje y elige un día.", "Explica y escribe tu presentación.", "Comprueba y entrega tu evidencia."],
          "realLife": "Los dos primeros minutos con un compañero, una familia anfitriona o un tendero son estas frases."},
       "startHere": {"steps": ["Escucha las palabras de la primera pantalla.", "Haz tu predicción.", "Abre la cafetería y siéntate."]},
       "predict": {"lede": "Haz una primera predicción antes de la conversación. No se califica.", "prompt": "Encuentro misterioso: «¡Hola! Me llamo Sofía. ¿Cómo te llamas? Mucho gusto». ¿Qué está pasando?", "hint": "Adivina con lo que conozcas.",
          "options": [{"id":"a","label":"Alguien pide una bebida"}, {"id":"b","label":"Dos personas se conocen"}, {"id":"c","label":"Alguien se está despidiendo"}, {"id":"d","label":"Alguien pregunta el camino"}]},
       "investigate": {"title": "Tu primera conversación", "lede": "Tres escenas: la cafetería, el mensaje de voz y el plan. Cada respuesta queda en tu registro."},
       "record": {"intro": "Lo que dijiste en la conversación.", "emptyText": "Todavía nada. Siéntate en la cafetería.", "columns": [{"label":"Escena"}, {"label":"Dije"}, {"label":"Intentos"}]},
       "explain": {"prompt": "Explica por qué usaste usted con el dueño y tú con Sofía. Da un ejemplo de cada uno de tu registro.", "lede": "Mira tu registro.", "skillFocus": "Explica una elección de lenguaje con ejemplos de tu conversación."},
       "apply": {"prompt": "Escribe en español 4 o 5 frases presentándote a ti y a un amigo.", "lede": "Para empezar: ¡Hola! Me llamo… · Soy de… · Hoy estoy… · Mi amigo (amiga) se llama… · Es de…", "skillFocus": "Usa las frases practicadas para presentar a dos personas."},
       "rubric": {"note": "Tu nota son los puntos obtenidos del total, en porcentaje.", "criteria": [{"label":"Conocimiento y comprensión","descriptor":"Comprobación correcta."}, {"label":"Explicar tú y usted","studentHint":"Explica tu elección con ejemplos de tu registro."}, {"label":"Presentar en español","studentHint":"Usa frases de este laboratorio para presentar a las dos personas."}, {"label":"Comunicación","studentHint":"Escribe claro y con frases completas."}]},
       "knowledgeCheckBank": es_bank}}
    old = d / "config.json"
    if old.exists():
        prev = json.loads(old.read_text(encoding="utf-8"))
        if "trailer" in prev: cfg["trailer"] = prev["trailer"]
    old.write_text(json.dumps(cfg, ensure_ascii=False, indent=1), encoding="utf-8")
    lv = lambda *ds: [{"marks": i, "descriptor": x} for i, x in enumerate(ds)]
    marking = {"activityId": cfg["activityId"], "version": "1.0",
     "explain": {"markingScheme": [
        {"marks":1,"criterion":"Says usted was used with the café owner because he is an adult the student does not know (formality, respect).","accept":"Stranger, older, to be polite."},
        {"marks":1,"criterion":"Says tú was used with Sofía because she is the same age or a new friend (informal).","accept":"Classmate, peer, friend."},
        {"marks":1,"criterion":"Gives one Spanish example of each form from their own conversation, correctly matched (e.g. ¿Cómo está usted? and ¿De dónde eres? / ¿Qué tal?).","insufficient":"Only the words tú and usted with no phrase."}]},
     "apply": {"markingScheme": [
        {"marks":1,"criterion":"Greets and gives own name in Spanish (e.g. ¡Hola! Me llamo…).","accept":"Soy + name. Accent and punctuation errors accepted."},
        {"marks":1,"criterion":"Says at least one more thing about themself in Spanish: origin (soy de…) or how they are (estoy…)."},
        {"marks":1,"criterion":"Introduces a friend with their name (se llama…) and one fact (es de… / está…).","insufficient":"Me llamo used for the friend."}]},
     "rubric": {"criteria": [
        {"key":"knowledge_accuracy","source":"Auto-marked from the Knowledge Check; the teacher does not mark this row."},
        {"key":"use_of_evidence","source":"= the Explain question's 3-point marking scheme, one-to-one. Do not award these marks twice.",
         "levels": lv("None of: usted reason, tú reason, a matched Spanish example of each.", "Any one of: usted reason, tú reason, matched Spanish examples.", "Any two of the three.", "All three: usted reason, tú reason and a matched Spanish example of each.")},
        {"key":"reasoning","source":"= the Apply question's 3-point marking scheme, one-to-one. Do not award these marks twice.",
         "levels": lv("None of: own greeting and name, a second fact about self, friend's name and fact.", "Any one of the three.", "Any two of the three.", "All three: greeting and name, a fact about self, and a friend introduced with name and fact.")},
        {"key":"communication","source":"Holistic across Explain and Apply; never overlaps the content marks above.",
         "levels": lv("Too unclear to follow.", "Meaning understandable but phrasing or organisation gets in the way.", "Clear and easy to follow. Minor accent or spelling slips are fine.")}]},
     "markingInstructions": "Mark only Explain and Apply with the point-by-point schemes; each rubric row restates one question's points, never count twice. Copy the auto score into knowledge_accuracy. These are complete beginners: ignore accents, capitals and punctuation when meaning is clear."}
    (d / "marking.json").write_text(json.dumps(marking, ensure_ascii=False, indent=1), encoding="utf-8")
    t = (ROOT / "_template/activity.html").read_text(encoding="utf-8")
    import re
    t = re.sub(r"<!--.*?-->\n", "", t, flags=re.S)
    for old_ in ('href="../engine', 'src="../engine', 'href="../about', 'href="../"'):
        t = t.replace(old_, old_.replace("../", UP))
    t = re.sub(r'data-theme="[^"]*"', 'data-theme="spanish"', t)
    t = re.sub(r'data-age-band="[^"]*"', 'data-age-band="secondary"', t)
    t = re.sub(r"<title>[^<]*</title>", f"<title>{title[0]} — Discovery Lab</title>", t)
    a = t.index('<script type="module">')
    t = t[:a] + f'''<script type="module">
import {{ mountActivity }} from "{UP}engine/engine.js?v=38";
import {{ orient, investigate }} from "./lab.js?v=6";
mountActivity({{ simulation: {{ orient, investigate }} }}).catch(e => {{ console.error("Activity failed to start:", e); }});
</script>
</body>
</html>
'''
    (d / "activity.html").write_text(t, encoding="utf-8")
    print("wrote", d.name)

mission()
