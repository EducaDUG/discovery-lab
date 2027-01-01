"""Record every Spanish phrase the Spanish Labs say, as clear pre-recorded clips (engine/spanish/audio/).
Spain (audio/) is Diego's ElevenLabs voice (diego_audio.py, costs credits for new phrases only);
Latin America (audio-mx/, argument mx) is the free edge-tts voice. Re-run after adding phrases; existing clips are kept.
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

# ------------------------------------------------------------- Unit 2: Latin American (Mexican) voice, engine/spanish/audio-mx/
def unit2():
    t = L("hola|adiós|gracias|no|me llamo|soy de|soy|buenas tardes|buenas noches|¿de dónde eres?|¿de dónde es?|"
          "¡Buenas tardes!|¿Cómo te llamas?|¡Pásale! Bienvenidos a la casa azul.|soy de Estados Unidos|me llamo Estados Unidos|hola de Estados Unidos|adiós Estados Unidos|"
          "rojo|azul|amarillo|verde|naranja|morado|rosa|blanco|negro|café|La puerta es amarilla.|El techo es blanco.|Las ventanas son rojas.|La casa es azul.|La casa azul es muy bonita.|"
          # paint studio
          "un|una|los|las|necesito|quiero|el libro|la mesa|el pincel|la silla|el cuadro|la pintura|el cuaderno|la ventana|el papel|la flor|"
          "libro|mesa|pincel|silla|cuadro|pintura|cuaderno|ventana|papel|flor|¿Qué necesitas?|¿Qué quieres?|Necesito un pincel, por favor.|"
          "necesito un pincel|necesito una pincel|quiero el pincel|necesitas un pincel|quiero la pintura roja|quiero una pintura rojo|necesito el pintura roja|quieres la pintura roja|"
          "quiero un cuaderno|quiero una cuaderno|necesito el cuaderno|quieres un cuaderno|necesito unas sillas|necesito unos sillas|quiero las silla|necesitas una sillas|"
          "El cielo es azul.|El sol es amarillo.|Las montañas son moradas.|El campo es verde.|Las flores son rojas.|La casa es naranja.|¡Qué bonito!|"
          # portrait gallery
          "yo soy|tú eres|él es|ella es|usted es|nosotros somos|ellos son|ellas son|alto / alta|bajo / baja|simpático / simpática|serio / seria|joven|mayor|su sombrero|"
          "él|ella|ellos|ellas|nosotros|Él es Diego.|Ella es Frida.|Ellas son amigas.|Ellos son amigos.|Nosotros somos estudiantes.|"
          "él es alto|él es alta|él es bajo|ella es alto|ella es baja|ella es bajo|ella es alta|él es baja|ella es simpática|ella es simpático|ella es seria|ella son simpática|"
          "él es serio|él es seria|él es simpático|él eres serio|ellos son altos|ellos son alto|ellos es altos|ellas son altos|"
          "¿Cómo eres?|Soy alto.|Soy alta.|Soy bajo.|Soy baja.|Soy simpático.|Soy simpática.|Soy serio.|Soy seria.|Soy joven.|"
          "su sombrero es azul|sus sombrero es azul|su sombrero eres azul|tu sombrero es azul|su sombrero es rojo|su sombrero es roja|sus sombrero es rojo|mi sombrero es rojo|"
          "sus libros son verdes|su libros son verdes|sus libros es verde|sus libros son verde|su casa es azul|sus casa es azul|su casa es azules|su casa son azul|"
          # mission
          "Ella es alta. Su sombrero es verde.|¿cómo es?|¿quién es?|él es / ella es|su mochila|rojo, azul, verde|el dibujo|la pintora|el lunes|hace sol|¿Cómo está usted?|"
          "Frida Kahlo es una pintora mexicana muy famosa. Pinta muchos autorretratos.|La casa azul es su casa en Coyoacán. Hoy es un museo.|"
          "Cuba, Puerto Rico y la República Dominicana son el Caribe Hispano. La música es muy importante.|autorretratos|montañas|animales|ciudades|"
          "un museo|un café|una escuela|una tienda|Puerto Rico|España|Argentina|Guatemala|"
          "Soy de Cuba. No sé su nombre. Es una mujer. Ella es alta.|Soy de Puerto Rico. Su sombrero es verde.|Bien, gracias. El lunes hace sol. Ella es joven y su mochila es roja.|"
          "su sombrero es verde|su mochila es verde|su mochila es roja|su mochila es rojo|su mochila es azul|ella es mayor|"
          "¡Elena!|ella es alta y joven|ella es alto y joven|él es alta y joven|ella son alta y joven|su sombrero es verde y su mochila es roja|su sombrero es roja y su mochila es verde|"
          "sus sombrero es verde y sus mochila es roja|mi sombrero es verde y mi mochila es roja|¡No pasa nada! Elena tiene el dibujo para ponerlo en un marco.|¡Es Elena! Ella es alta y simpática.")
    # plurals: the right form and every wrong option offered
    for art, noun, plural in [("el", "libro", "libros"), ("el", "pincel", "pinceles"), ("la", "mesa", "mesas"), ("la", "flor", "flores"), ("la", "silla", "sillas")]:
        a, o = ("los", "las") if art == "el" else ("las", "los")
        t += [f"{a} {plural}", f"{o} {plural}", f"{art} {plural}", f"{a} {noun}{'es' if noun[-1] in 'aeiou' else 's'}"]
    # balloon / guess-who lines
    for who, h in [("Ella", "a"), ("Él", "o")]:
        for size in ("alt", "baj"):
            for hat in ("rojo", "azul", "verde", "amarillo"):
                t.append(f"{who} es {size}{h}. Su sombrero es {hat}.")
    out = {key(p): (p[0].upper() + p[1:] if p[0].islower() else p) for p in t}
    out["alto / alta"], out["bajo / baja"], out["simpático / simpática"], out["serio / seria"] = "Alto, alta.", "Bajo, baja.", "Simpático, simpática.", "Serio, seria."
    out["él es / ella es"], out["él"], out["rojo, azul, verde"] = "Él es, ella es.", "Él.", "Rojo, azul, verde."
    # short phrases the speech check did not recognise on their own; these wordings came back correctly
    out.update({"una": "La palabra: una.", "flor": "La flor.", "soy de": "Soy de...", "hace sol": "Hace sol, hoy.", "él es bajo": "Él, es bajo."})
    return out

def unit3():
    """Unit 3, numbers: Market Stalls (numbers 0-10, hay, fruit orders)."""
    nums = L("cero|uno|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez")
    fruit = {"mango": ("mango", "mangos", "m"), "naranja": ("naranja", "naranjas", "f"), "manzana roja": ("manzana roja", "manzanas rojas", "f"),
             "manzana verde": ("manzana verde", "manzanas verdes", "f"), "coco": ("coco", "cocos", "m"), "piña": ("piña", "piñas", "f")}
    def phrase(n, k):
        one, many, g = fruit[k]
        return f"{'una' if g == 'f' else 'un'} {one}" if n == 1 else f"{nums[n]} {many}"
    t = [n for n in nums] + ["hay", "¿Cuántos hay?", "quiero", *fruit] + [f"hay {n}" for n in nums]
    t += [f"¿{'Cuántas' if g == 'f' else 'Cuántos'} {many} hay?" for one, many, g in fruit.values()]
    orders = [(3, "mango"), (5, "naranja"), (4, "manzana roja"), (2, "coco"), (6, "manzana verde"), (1, "piña"), (7, "mango"), (8, "naranja"),
              (9, "manzana roja"), (10, "coco"), (4, "piña"), (6, "mango")]
    t += [f"Quiero {phrase(n, k)}." for n, k in orders]
    t += [f"Hay {phrase(n, k)}." for k in ("piña", "mango", "coco") for n in range(1, 11)]
    return {key(p): (p[0].upper() + p[1:] if p[0].islower() else p) for p in t}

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

# wordings and voices the speech check understood where the usual one did not (letters matter: students listen to them)
FIX = {
 "es": {
  "hay": ["¡Hay!", "es-ES-XimenaNeural"],
  "hay cinco": ["Hay, cinco.", "es-ES-XimenaNeural"],
  "ciudades": [
   "¡Ciudades!",
   "es-ES-ElviraNeural"
  ],
  "su mochila es roja": [
   "Su mochila, es roja.",
   "es-ES-XimenaNeural"
  ],
  "las": [
   "¡Las!",
   "es-ES-XimenaNeural"
  ]
 },
 "mx": {
  "mango": ["¡Mango!", "es-MX-DaliaNeural"],
  "@a": [
   "A.",
   "es-MX-DaliaNeural"
  ],
  "@e": [
   "¡E!",
   "es-MX-DaliaNeural"
  ],
  "@u": [
   "U.",
   "es-MX-DaliaNeural"
  ],
  "@ka": [
   "¡Ka!",
   "es-MX-DaliaNeural"
  ],
  "@pe": [
   "¡Pe!",
   "es-MX-DaliaNeural"
  ],
  "@te": [
   "¡Te!",
   "es-MX-DaliaNeural"
  ],
  "@ese": [
   "¡Ese!",
   "es-MX-JorgeNeural"
  ],
  "@eme": [
   "Eme...",
   "es-MX-DaliaNeural"
  ],
  "@ene": [
   "¡Ene!",
   "es-MX-JorgeNeural"
  ],
  "@eñe": [
   "¡Eñe!",
   "es-MX-DaliaNeural"
  ],
  "canadá": [
   "¡Canadá!",
   "es-MX-DaliaNeural"
  ],
  "soy de canadá": [
   "Soy de, Canadá.",
   "es-MX-DaliaNeural"
  ],
  "nigeria": [
   "¡Nigeria!",
   "es-MX-DaliaNeural"
  ],
  "jamón": [
   "¡Jamón!",
   "es-MX-JorgeNeural"
  ],
  "@ge": [
   "La letra ge.",
   "es-MX-DaliaNeural"
  ],
  "@cu": [
   "La letra cu.",
   "es-MX-DaliaNeural"
  ]
 }
}

async def main():
    global OUT, VOICE, OTHER
    mx = "mx" in sys.argv
    if mx:
        OUT, VOICE, OTHER = OUT.parent / "audio-mx", "es-MX-DaliaNeural", {}
    OUT.mkdir(parents=True, exist_ok=True)
    # both voices hold both units' phrases, so a student can switch accent in any Lab; each set keeps its own unit's wording
    items = {**table(), **unit2(), **unit3()} if mx else {**unit3(), **unit2(), **table()}
    OTHER = dict(OTHER)
    for k, (text, voice) in FIX["mx" if mx else "es"].items():
        if k in items:
            items[k], OTHER[k] = text, voice
    redo, manifest, gate = "--redo" in sys.argv, {}, asyncio.Semaphore(8)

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
            if mx and (redo or not path.exists() or path.stat().st_size == 0):
                jobs.append(one(path, text, rate, voice))
    await asyncio.gather(*jobs)
    for old in OUT.glob("*.mp3"):
        if old.stem.rsplit("-", 1)[0] not in manifest.values():
            old.unlink()
    (OUT / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=0), encoding="utf-8", newline="\n")
    (OUT / "spoken.json").write_text(json.dumps({manifest[k]: t for k, t in items.items()}, ensure_ascii=False, indent=0), encoding="utf-8", newline="\n")
    print(len(items), "phrases,", len(jobs), "free-voice clips recorded")
    if not mx:
        import diego_audio
        diego_audio.record()

if __name__ == "__main__":
    asyncio.run(main())
