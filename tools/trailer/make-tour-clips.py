"""Record the "First time here?" quick tour (engine/first-time.js, stepsFor) in Diego's voice.
Writes engine/ask/tour-<id>-<lang>.mp3 and engine/ask/tour.json (spoken line -> file). Only missing clips are recorded.
If a step's wording changes in first-time.js, change it here, delete its mp3 and run again."""
import json, os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import el
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
D = os.path.join(ROOT, "engine", "ask")
STEPS = {
 "path-observe": ("Work like a scientist", "Follow the numbered steps. You start by observing and finish with your report.",
                  "Trabaja como un científico", "Sigue los pasos numerados. Empiezas observando y terminas con tu informe."),
 "path-mission": ("Work like a scientist", "Follow the numbered steps. You start with your mission and finish with your report.",
                  "Trabaja como un científico", "Sigue los pasos numerados. Empiezas con tu misión y terminas con tu informe."),
 "read": ("Read before you click", "Every screen tells you what to do. Read it all to get the most out of it.",
          "Lee antes de pulsar", "Cada pantalla te dice qué hacer. Léela entera para aprovecharla al máximo."),
 "touch": ("Try things and watch", "Tap, drag and change things. See what happens. You can try again.",
           "Prueba y observa", "Toca, arrastra y cambia cosas. Mira qué pasa. Puedes volver a intentarlo."),
 "send": ("Send your report", "At the end, download your PDF and send it to your teacher. It is like a scientist publishing results.",
          "Envía tu informe", "Al final, descarga tu PDF y envíalo a tu profesor. Es como un científico que publica sus resultados."),
 "explain": ("Explain what you found", "Answer in your own words. Use what you saw in your own tests.",
             "Explica lo que descubriste", "Responde con tus palabras. Usa lo que viste en tus propias pruebas."),
 "external-path": ("Explore, then check", "You will use a simulation from another website, then answer a short quiz here.",
                   "Explora y comprueba", "Usarás una simulación de otra web y después harás un cuestionario aquí."),
 "external-open": ("Open the simulation", "It opens in a new tab. Try the things listed, then come back to this page.",
                   "Abre la simulación", "Se abre en otra pestaña. Prueba lo que se indica y vuelve a esta página."),
 "external-quiz": ("Answer the quiz", "Think about what you saw in the simulation.",
                   "Responde el cuestionario", "Piensa en lo que viste en la simulación."),
 "mission": ("Your mission", "Start at the top and work down, one part at a time.",
             "Tu misión", "Empieza arriba y avanza, parte por parte."),
 "answer": ("Answer the questions", "Show what you have learned from trying things out.",
            "Responde las preguntas", "Muestra lo que has aprendido al probar."),
}
src = open(os.path.join(ROOT, "engine", "first-time.js"), encoding="utf-8").read()
missing = [s for v in STEPS.values() for s in v if f'"{s}"' not in src]
assert not missing, missing
index = {}
for cid, (te, pe, ts, ps) in STEPS.items():
    for lang, line in (("en", f"{te}. {pe}"), ("es", f"{ts}. {ps}")):
        name = f"tour-{cid}-{lang}.mp3"; out = os.path.join(D, name)
        if not os.path.exists(out):
            for attempt in range(6):
                try: el.tts(line, lang, out); break
                except SystemExit as e:
                    if "429" not in str(e) or attempt == 5: raise
                    time.sleep(20 * (attempt + 1))
            print("recorded", name, len(line), "chars", flush=True)
        index[line] = name
json.dump(index, open(os.path.join(D, "tour.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print("clips", len(index), "chars", sum(map(len, index)))
