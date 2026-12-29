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
