"""Record every Spanish phrase the Spanish Labs say, as clear pre-recorded clips (engine/spanish/audio/).
Free neural voice (edge-tts, Castilian). Re-run after adding phrases; existing clips are kept (--redo to remake).
    python tools/spanish/make-audio.py [--redo]
"""
import asyncio, hashlib, json, pathlib, sys
import edge_tts

OUT = pathlib.Path(__file__).resolve().parents[2] / "engine" / "spanish" / "audio"
VOICE = "es-ES-ElviraNeural"
# Elvira mispronounced these two in the speech-recognition check; Ximena said them correctly
OTHER = {"jamón": "es-ES-XimenaNeural", "muy bien. ¿un zumo?": "es-ES-XimenaNeural"}
RATES = {"n": "-10%", "s": "-38%"}

def key(t):  # must match clipKey() in engine/spanish/kit.js
    return " ".join(t.replace("…", " ").lower().split()).rstrip(". ")

L = lambda s: [x.strip() for x in s.split("|")]
DAYS = L("lunes|martes|miércoles|jueves|viernes|sábado|domingo")
PHRASES = DAYS + L(
    # Night Train
    "hola|adiós|sí|no|por favor|gracias|me llamo|¿cómo te llamas?|jamón|España|perro|¡Hola!|¿Es tu maleta?|Aquí tienes tu billete.|¡Buen viaje!|"
    # The Plaza
    "buenos días|buenas tardes|buenas noches|hasta luego|¿qué tal?|mucho gusto|tú|usted|¿de dónde eres?|soy de|tú. usted.|"
    "¡Hola! ¿Qué tal?|Buenos días. ¿Cómo está usted?|Buenas noches, señor Vega.|Hola, Pablo. ¿Cómo estás?|Buenas tardes, señora Ruiz.|Hasta luego, Lucía.|"
    # First Day of Class
    "no entiendo|repita, por favor|¿puedo ir al baño?|¿cómo se dice pencil?|hace sol|hace frío|hace calor|está lloviendo|"
    "estoy bien|estoy regular|estoy mal|¿cómo estás?|¿Qué tiempo hace?|¡Adiós! ¡Hasta mañana!|"
    "Estoy bien, gracias. ¿Y tú?|Estoy regular, gracias. ¿Y tú?|Estoy mal, gracias. ¿Y tú?|"
    # A New Friend
    "muy bien, gracias|¿cómo está usted?|hasta el sábado|¡Buenos días!|Mucho gusto.|¡Me gusta mi país!|Muy bien. ¿Un zumo?|sí, por favor|"
    "buenos días, ¿cómo está usted?|de Colombia|está bien|el sábado|Hasta el sábado, Sofía. ¡Hace sol!|"
    "¡Hola! Me llamo Sofía. ¿Cómo te llamas? Mucho gusto.|¡Hola! Soy Sofía. Soy de Colombia. Hoy estoy bien. Hace sol. ¿Quedamos el sábado? ¡Hasta luego!|"
    "El lunes y el miércoles está lloviendo. El martes, el jueves y el domingo hace frío. El viernes no puedo. ¡Quiero sol!|"
    # the other answer buttons, which students can also listen to
    "muy mal, adiós|soy de bien|¿qué día es hoy?|hola, ¿cómo estás tú?|buenas noches, ¿qué tal?|adiós, hasta luego|no, gracias|sí, adiós|"
    "de México|de España|de Cuba|está mal|está regular|el lunes|el jueves|el domingo|hola el sábado|gracias el sábado|soy de sábado|Lucía|Señora Ruiz|Pablo|Señor Vega|"
    # joins for names typed by the student
    "Se escribe|¡Hola! Me llamo|soy|¿De dónde eres?")

COUNTRIES = L("Estados Unidos|Reino Unido|España|México|Alemania|Arabia Saudí|Argentina|Australia|Bangladés|Brasil|Canadá|Chile|China|Colombia|Corea del Sur|Cuba|Ecuador|Egipto|Filipinas|Francia|Grecia|Guatemala|Hong Kong|India|Indonesia|Irlanda|Italia|Japón|Kenia|Malasia|Marruecos|Nigeria|Nueva Zelanda|Pakistán|Perú|Polonia|Portugal|Puerto Rico|República Dominicana|Rumanía|Rusia|Singapur|Sudáfrica|Tailandia|Turquía|Ucrania|Venezuela|Vietnam")

LETTERS = dict(zip("a b c d e f g h i j k l m n ñ o p q r s t u v w x y z".split(),
    L("a|be|ce|de|e|efe|ge|hache|i|jota|ka|ele|eme|ene|eñe|o|pe|cu|erre|ese|te|u|uve|uve doble|equis|ye|zeta")))

# what is said when the text on the button would not be read well on its own
SPOKEN = {
    # a lone vowel is unclear from any of the voices; inside "La letra ..." all five were recognised
    "a": "La letra a.", "e": "La letra e.", "i": "La letra i.", "o": "La letra o.", "u": "La letra u.",
    "a, e, i, o, u": "Las letras: a, e, i, o, u.", "lunes domingo": "Lunes, martes, miércoles, jueves, viernes, sábado, domingo.",
}

def table():
    t = {}
    for p in PHRASES + COUNTRIES + [f"Soy de {c}." for c in COUNTRIES]:
        t[key(p)] = p[0].upper() + p[1:] if p[0].islower() else p
    for k, v in SPOKEN.items():
        t[k] = v
    for name in LETTERS.values():
        t["@" + name] = name.capitalize() + "."
    t["@u"] = "¡U!"  # a plain "U." came out as "un"
    return t

async def main():
    OUT.mkdir(parents=True, exist_ok=True)
    redo, items, manifest, gate = "--redo" in sys.argv, table(), {}, asyncio.Semaphore(8)

    async def one(path, text, rate, voice):
        async with gate:
            for attempt in range(4):
                try:
                    await edge_tts.Communicate(text, voice, rate=rate).save(str(path))
                    return
                except Exception:
                    if attempt == 3:
                        raise
                    await asyncio.sleep(2)

    jobs = []
    for k, text in items.items():
        voice = OTHER.get(k, VOICE)
        stem = hashlib.sha1(f"{voice}|{text}".encode("utf-8")).hexdigest()[:12]
        manifest[k] = stem
        for v, rate in RATES.items():
            path = OUT / f"{stem}-{v}.mp3"
            if redo or not path.exists() or path.stat().st_size == 0:
                jobs.append(one(path, text, rate, voice))
    await asyncio.gather(*jobs)
    for old in OUT.glob("*.mp3"):
        if old.stem.rsplit("-", 1)[0] not in manifest.values():
            old.unlink()
    (OUT / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=0), encoding="utf-8", newline="\n")
    (OUT / "spoken.json").write_text(json.dumps({manifest[k]: t for k, t in items.items()}, ensure_ascii=False, indent=0), encoding="utf-8", newline="\n")
    print(len(items), "phrases,", len(jobs), "clips recorded")

if __name__ == "__main__":
    asyncio.run(main())
