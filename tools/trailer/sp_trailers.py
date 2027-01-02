"""Trailer scripts for the Spanish 1, first unit Labs. Segment: (headline (en,es), voice (en,es), [actions])."""
P = 'secondary/us-pathway/high-school/spanish-1/unit-1-greetings/'
O = ("orbit", 150, -15, 1800)
def a(n, gap=1000): return ("auto", n, gap)
LABS = {
"night-train": dict(path=P + "sim-night-train", full=False,
  hook=("No Spanish yet? Climb aboard", "¿Cero español? ¡Sube!"),
  seg=[(("FIVE SOUNDS", "CINCO SONIDOS"), ("Hear Spanish's five vowels.", "Escucha las cinco vocales."), [a(1, 1500), "tab(0)", a(4, 1100), O]),
       (("SPELL YOUR NAME", "DELETREA TU NOMBRE"), ("How would your name sound?", "¿Cómo suena tu nombre?"), ["tab(1)", 900, a(1, 1800), O]),
       (("FIRST CHAT", "PRIMERA CHARLA"), ("Answer the ticket inspector.", "Contesta al revisor."), ["tab(2)", 1200, a(5, 1100)]),
       (("ECHO TUNNEL", "TÚNEL DEL ECO"), ("Then catch words by ear.", "Atrapa palabras al oído."), ["tab(3)", 600, a(1, 900), 1200, a(3, 1100)])]),
"salamanca-plaza": dict(path=P + "sim-salamanca-plaza", full=False,
  hook=("Say hello in Salamanca", "Saluda en Salamanca"),
  seg=[(("MOVE THE SUN", "MUEVE EL SOL"), ("Greetings change with the sun.", "El saludo cambia con el sol."), [a(1, 1500), "tab(0)", a(2, 1600), O]),
       (("TÚ OR USTED?", "¿TÚ O USTED?"), ("Which you would you choose?", "¿Qué tratamiento eliges?"), ["tab(1)", 1600, a(4, 1400)]),
       (("WHERE FROM?", "¿DE DÓNDE?"), ("Listen and find their flag.", "Escucha y busca su bandera."), ["tab(2)", 1500, a(4, 1300), O]),
       (("DELIVER IT", "ENTREGA"), ("Then carry messages in Spanish.", "Lleva mensajes en español."), ["tab(3)", 600, a(1, 1000), a(5, 1300)])]),
"first-day-of-class": dict(path=P + "sim-first-day-of-class", full=False,
  hook=("Lost in Spanish class?", "¿Perdido en clase?"),
  seg=[(("CALL FOR HELP", "PIDE AYUDA"), ("Find the phrase that saves you.", "Busca la frase que te salva."), [a(1, 1500), "tab(0)", a(4, 1300)]),
       (("BUILD THE WEEK", "MONTA LA SEMANA"), ("Which day comes first?", "¿Qué día va primero?"), ["tab(1)", 1200, a(7, 700), O]),
       (("WEATHER WINDOW", "EL TIEMPO"), ("Turn the dial and report.", "Gira el dial y cuéntalo."), ["tab(2)", 1200, a(4, 1500), O]),
       (("ESCAPE", "ESCAPA"), ("Then escape the locked room.", "Escapa del aula cerrada."), ["tab(3)", 600, a(1, 1200), a(4, 1200), O])]),
"a-new-friend": dict(path=P + "sim-a-new-friend", full=True,
  hook=("Make a friend in Spanish", "Haz un amigo en español"),
  seg=[(("MEET SOFÍA", "CONOCE A SOFÍA"), ("Meet Sofía at a café.", "Conoce a Sofía en un café."), [a(1, 1500), "tab(0)", a(2, 1400), O]),
       (("WHAT DO YOU SAY?", "¿QUÉ DICES?"), ("What would you say back?", "¿Qué le contestarías?"), [a(6, 1200)]),
       (("VOICE MESSAGE", "MENSAJE DE VOZ"), ("Crack her voice message.", "Descifra su mensaje de voz."), ["tab(1)", 700, a(1, 1500), a(4, 1200), O]),
       (("PICK THE DAY", "ELIGE EL DÍA"), ("Then choose when to meet.", "Elige cuándo quedar."), ["tab(2)", 700, a(1, 1600), a(1, 1500), a(3, 1100)])]),
}

P2 = 'secondary/us-pathway/high-school/spanish-1/unit-2-describing-people/'
def w(n, gap=1700): return ("auto", n, gap)
LABS.update({
"blue-house-gate": dict(path=P2 + "sim-blue-house-gate", full=False,
  hook=("Walk into Mexico City", "Pasea por México"),
  seg=[(("AT THE GATE", "EN LA PUERTA"), ("Greet the guide to get in.", "Saluda para entrar."), [w(1), "tab(0)", w(4)]),
       (("PAINT MARKET", "MERCADO"), ("Which colour is this?", "¿Qué color es este?"), ["tab(1)", 900, w(5, 2000)]),
       (("BALLOON CHASE", "CAZA DE GLOBOS"), ("Catch the colour you hear.", "Atrapa el color que oyes."), ["tab(2)", 900, w(6, 2000)]),
       (("REPAINT", "PINTA"), ("Then repaint the blue house.", "Pinta la casa azul."), ["tab(3)", 900, w(6, 1500)])]),
"paint-studio": dict(path=P2 + "sim-paint-studio", full=False,
  hook=("El or la?", "¿El o la?"),
  seg=[(("SORT IT", "CLASIFICA"), ("Carry each thing home.", "Lleva cada cosa a su sitio."), [w(1), "tab(0)", w(6, 2000)]),
       (("ONE OR MANY", "UNO O VARIOS"), ("What happens with many?", "¿Qué pasa con varios?"), ["tab(1)", 900, w(5, 1500)]),
       (("ART SHOP", "LA TIENDA"), ("Ask for what you need.", "Pide lo que necesitas."), ["tab(2)", 900, w(5, 2000)]),
       (("PAINT THE MURAL", "EL MURAL"), ("Then paint by ear.", "Pinta de oído."), ["tab(3)", 900, w(8, 1500)])]),
"portrait-gallery": dict(path=P2 + "sim-portrait-gallery", full=False,
  hook=("Who is who?", "¿Quién es quién?"),
  seg=[(("WHO IS SHE?", "¿QUIÉN ES?"), ("Walk up and name them.", "Acércate y nómbralos."), [w(1), "tab(0)", w(6, 2000)]),
       (("BUILD A PORTRAIT", "EL RETRATO"), ("Describe it into life.", "Descríbelo y aparece."), ["tab(1)", 900, w(5, 1800)]),
       (("GUESS WHO", "ADIVINA"), ("Listen, then find them.", "Escucha y encuéntralo."), ["tab(2)", 900, w(7, 1800)]),
       (("WHOSE HAT?", "¿DE QUIÉN?"), ("Then say whose is whose.", "Di de quién es."), ["tab(3)", 900, w(5, 1500)])]),
"missing-sketch": dict(path=P2 + "sim-missing-sketch", full=True,
  hook=("A sketch is missing", "Falta un dibujo"),
  seg=[(("READ THE CLUES", "LEE LAS PISTAS"), ("Read about Frida Kahlo.", "Lee sobre Frida Kahlo."), [w(1), "tab(0)", w(5, 1800)]),
       (("ASK THEM", "PREGUNTA"), ("Question the witnesses.", "Pregunta a los testigos."), ["tab(1)", 900, w(5, 2000)]),
       (("LISTEN", "ESCUCHA"), ("What did they see?", "¿Qué vieron?"), [w(6, 1800)]),
       (("FIND THEM", "ENCUÉNTRALO"), ("Then find the right person.", "Encuentra a la persona."), ["tab(2)", 900, w(6, 1800)])]),
})

P3 = 'secondary/us-pathway/high-school/spanish-1/unit-3-numbers-dates-time/'
LABS.update({
"market-stalls": dict(path=P3 + "sim-market-stalls", full=False, min=5.6,
  hook=("Count it in Spanish", "Cuéntalo en español"),
  seg=[(("ZERO TO TEN", "DEL 0 AL 10"), ("Fill the crate and count.", "Llena la caja y cuenta."), ["tab(0)", 700, w(10, 800), O]),
       (("HOW MANY?", "¿CUÁNTOS?"), ("How many pineapples are there?", "¿Cuántas piñas hay?"), ["tab(1)", 900, w(9, 1700)]),
       (("FRUIT FERRY", "EL FERRY"), ("Load the order you hear.", "Carga el pedido que oyes."), ["tab(2)", 900, w(16, 900)]),
       (("YOUR STALL", "TU PUESTO"), ("Then open your own stall.", "Abre tu propio puesto."), ["tab(3)", 900, w(8, 1200), O])]),
})
