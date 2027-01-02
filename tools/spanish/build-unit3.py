#!/usr/bin/env python3
"""config.json and activity.html for the Labs of USDP Spanish 1, Unit 3 (numbers, dates and time).
Each quiz slot has an easier (level 2) and a harder (level 4) item. Helpers come from build-unit1.py."""
import re
import json, pathlib

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parents[1]
src = (HERE / "build-unit1.py").read_text(encoding="utf-8")
ns = {"__file__": str(HERE / "build-unit1.py")}
exec(src[:src.index("LABS = []")], ns)
exec(src[src.index("HTML = "):src.index("for lab in LABS:")], ns)
P, bank, activity = ns["P"], ns["bank"], ns["activity"]
BASE = ROOT / "secondary/us-pathway/high-school/spanish-1/unit-3-numbers-dates-time"
MOD = ["Numbers, dates and time", "Números, fechas y la hora"]

def Q(prompt_en, prompt_es, right, wrongs, why_en, why_es):
    R = right if isinstance(right, tuple) else P(right)
    W = [w if isinstance(w, tuple) else P(w) for w in wrongs]
    return (P(prompt_en, prompt_es), R, W, P(why_en, why_es))

LABS = []
LABS.append(dict(folder="sim-market-stalls", id="USDP-SPA1-U03-SIM01", minutes=10, seed=95,
 title=P("Market Stalls", "Los puestos del mercado"),
 subtitle=P("Count fruit in Old San Juan and load the ferry with the numbers zero to ten.", "Cuenta fruta en el Viejo San Juan y carga el ferry con los números del cero al diez."),
 description=P("A harbour market in Puerto Rico where every order is spoken in Spanish and every fruit has to be counted.", "Un mercado en Puerto Rico donde cada pedido se dice en español y cada fruta se cuenta."),
 whatToDo=[P("Fill a crate and count from cero to diez.", "Llena una caja y cuenta del cero al diez."), P("Walk the stalls and answer how many there are.", "Recorre los puestos y di cuántos hay."),
           P("Listen to each order and load the fruit ferry.", "Escucha cada pedido y carga el ferry."), P("Set up your own stall and tell a customer.", "Monta tu puesto y díselo a un cliente.")],
 explore={"counting": P("Counted to ten and packed orders by ear", "Contó hasta diez y preparó pedidos de oído"), "howmany": P("Answered how many with hay", "Contestó cuántos hay"),
          "ferry": P("Loaded the fruit ferry from spoken orders", "Cargó el ferry según los pedidos"), "stall": P("Set up a stall and answered a customer", "Montó un puesto y contestó")},
 skills=P(["listening", "counting", "vocabulary", "attention to detail"], ["escucha", "contar", "vocabulario", "atención al detalle"]),
 summary=P("Students learn the numbers from zero to ten by hearing, saying and handling real quantities, ask and answer how many there are with hay, take spoken market orders, and reuse colours and plurals from earlier units.",
           "Aprenden los números del cero al diez oyéndolos, diciéndolos y contando, preguntan y contestan cuántos hay, atienden pedidos y repasan colores y plurales."),
 slots=[
  [Q("Which number is “tres”?", "¿Qué número es «tres»?", "3", ["2", "6", "7"], "Tres is three.", "Tres es 3."),
   Q("How do you say 7?", "¿Cómo se dice 7?", "siete", ["seis", "nueve", "cinco"], "Siete is seven.", "Siete es 7.")],
  [Q("How do you say “five”?", "¿Cómo se dice el 5?", "cinco", ["siete", "cuatro", "seis"], "Cinco is five.", "Cinco es 5."),
   Q("Which word means an empty crate: zero?", "¿Qué palabra es el cero?", "cero", ["uno", "diez", "dos"], "Cero is zero.", "Cero es 0.")],
  [Q("Which number comes after “ocho”?", "¿Qué número va después de «ocho»?", "nueve", ["siete", "diez", "seis"], "Ocho, nueve, diez.", "Ocho, nueve, diez."),
   Q("Cuatro and cinco together make…", "Cuatro y cinco son…", "nueve", ["ocho", "diez", "siete"], "Four and five: nueve.", "Cuatro y cinco: nueve.")],
  [Q("What does “hay” mean?", "¿Qué significa «hay»?", P("there is, there are", "que existe algo"), [P("I want, I would like", "que quiero algo"), P("how much, how many", "que pregunto algo"), P("thank you very much", "que doy las gracias")], "Hay means there is or there are.", "Hay: existe."),
   Q("The crate is empty. How many mangoes are there?", "La caja está vacía. ¿Cuántos mangos hay?", "Hay cero", ["Hay uno", "Hay diez", "Hay dos"], "Nothing in it: hay cero.", "Nada dentro: hay cero.")],
  [Q("Which question asks how many there are?", "¿Qué pregunta pide la cantidad?", "¿Cuántos hay?", ["¿Cómo es él?", "¿Quién es ella?", "¿Qué tal estás?"], "¿Cuántos hay? asks how many.", "Pide la cantidad."),
   Q("Which question about apples is right?", "¿Qué pregunta sobre manzanas es correcta?", "¿Cuántas manzanas hay?", ["¿Cuántos manzanas hay?", "¿Cuántas manzana hay?", "¿Cuánto manzanas hay?"], "Manzanas is a la word: cuántas.", "Manzanas es femenino: cuántas.")],
  [Q("“Quiero dos cocos” asks for…", "«Quiero dos cocos» pide…", P("two coconuts", "2 cocos"), [P("two mangoes", "2 mangos"), P("ten coconuts", "10 cocos"), P("three coconuts", "3 cocos")], "Dos is two, cocos are coconuts.", "Dos cocos."),
   Q("Ask for one pineapple.", "Pide una piña.", "Quiero una piña", ["Quiero un piña", "Quiero uno piña", "Quiero unas piña"], "Piña is a la word: una.", "Piña es femenino: una.")],
  [Q("“Manzanas verdes” are…", "«Manzanas verdes» son…", P("green apples", "de color verde"), [P("red apples", "de color rojo"), P("green mangoes", "mangos verdes"), P("red oranges", "naranjas rojas")], "Verde is green.", "Verde: el color."),
   Q("How do you say “red apples”?", "¿Cómo se dice «red apples»?", "manzanas rojas", ["manzanas rojos", "manzana rojas", "manzanas roja"], "The colour matches: rojas.", "El color concuerda: rojas.")],
  [Q("What is the plural of “el mango”?", "¿Cuál es el plural de «el mango»?", "los mangos", ["las mangos", "los mango", "el mangos"], "El becomes los and add -s.", "Los mangos."),
   Q("What is the plural of “la piña”?", "¿Cuál es el plural de «la piña»?", "las piñas", ["los piñas", "las piña", "la piñas"], "La becomes las and add -s.", "Las piñas.")],
 ]))

def side(lab, i):
    return {"title": lab["title"][i], "subtitle": lab["subtitle"][i], "course": ["Spanish 1", "Español 1"][i], "module": MOD[i],
            "description": lab["description"][i], "whatToDo": [x[i] for x in lab["whatToDo"]],
            "startHere": {"steps": [x[i] for x in lab["whatToDo"]], "target": ".sk-task"},
            "exploreLabels": {k: v[i] for k, v in lab["explore"].items()},
            "learningFocus": {"skills": lab["skills"][i], "summary": lab["summary"][i]}}

for lab in LABS:
    d = BASE / lab["folder"]; d.mkdir(parents=True, exist_ok=True)
    en, es = bank(lab["slots"], lab["seed"])
    cfg = {"kind": "simulation-only", "activityId": lab["id"], "version": "1.0", "theme": "spanish", "ageBand": "secondary", "pathway": "US Pathway",
           "estimatedMinutes": lab["minutes"], **side(lab, 0), "adaptiveLevels": {"enabled": True, "startLevel": 3},
           "knowledgeCheckBank": en, "es": {**side(lab, 1), "knowledgeCheckBank": es}}
    f = d / "config.json"
    if f.exists():  # keep trailer links already written
        prev = json.loads(f.read_text(encoding="utf-8"))
        if "trailer" in prev: cfg["trailer"] = prev["trailer"]
    f.write_text(json.dumps(cfg, ensure_ascii=False, indent=1), encoding="utf-8")
    (d / "activity.html").write_text(re.sub(r"lab\.js\?v=\d+", "lab.js?v=8", activity(lab)), encoding="utf-8")
    print("wrote", d.name, len(en), "quiz items")
