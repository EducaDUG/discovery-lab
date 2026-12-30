"""Trailer scripts for the lab-kit Labs (Lower Secondary Stage 2, Lessons 1-6).
Each segment: (headline (en,es), voice (en,es), [actions]). Actions: a JS string, a number (ms to film), or ("orbit",dx,dy,ms).
In JS: c('Button text en','es') clicks a button; rng(i,v) sets the i-th slider."""
S = "secondary/a-level-pathway/lower-secondary/science/lower-secondary-stage-2/"
S0 = S
def c(en, es): return f"c({en!r},{es!r})"
BIO, CH = S + "biology/", S + "chemistry/mixtures-and-solutions/"
O = ("orbit", 170, -20, 2200)
S = ("orbit", 28, -10, 1800)  # flat paper: barely turn, or it goes edge-on
LABS = {
"life-signs": dict(path=BIO + "life-processes-and-organs/sim-life-signs", full=False,
  hook=("Is a camp fire alive?", "¿Está viva una hoguera?"),
  seg=[(("MEET THE SPECIMENS", "CONOCE LAS MUESTRAS"), ("A rabbit, a sunflower, a camp fire.", "Un conejo, un girasol, una hoguera."), [2500, O]),
       (("ALIVE OR NOT?", "¿VIVO O NO?"), ("Which of them is really alive?", "¿Cuál está vivo de verdad?"), ["keys('123456')", 1200, O]),
       (("RUN THE TESTS", "HAZ LAS PRUEBAS"), ("Test each one for the life processes.", "Comprueba los procesos vitales."), ["spec(1)", 1200, "keys('12345678')", 2200, O]),
       (("THE TRICKY ONES", "LAS TRAMPOSAS"), ("Some will try to fool you.", "Algunas intentan engañarte."), ["spec(2)", 800, "keys('1247')", 2500, O])]),
"tissue-builders": dict(path=BIO + "animal-and-plant-tissues/sim-tissue-builders", full=False,
  hook=("Build the tissues of life", "Construye los tejidos de la vida"),
  seg=[(("CELLS TEAM UP", "CÉLULAS EN EQUIPO"), ("Similar cells team up as a tissue.", "Las células parecidas forman un tejido."), [c("Muscle", "Muscular"), 2400, O]),
       (("WHICH ONE FITS?", "¿CUÁL SIRVE?"), ("Which tissue can do this job?", "¿Qué tejido hace este trabajo?"), [c("Nervous", "Nervioso"), 2200, O]),
       (("PLANTS TOO", "TAMBIÉN PLANTAS"), ("Plants have their own transport tissues.", "Las plantas tienen tejidos de transporte."), [c("Xylem", "Xilema"), 2200, c("Phloem", "Floema"), 1600, O]),
       (("BUILD AN ORGAN", "CREA UN ÓRGANO"), ("Then combine tissues into organs.", "Después, combina tejidos en órganos."), [c("Root hair", 'Pelos radicales'), 2000, c("Connective (blood)", 'Conectivo (sangre)'), 2000, O])]),
"tissue-clinic": dict(path=BIO + "animal-and-plant-tissues/sim-tissue-clinic", full=True,
  hook=("Name the mystery tissue", "Identifica el tejido misterioso"),
  seg=[(("FOCUS", "ENFOCA"), ("Focus an unknown sample.", "Enfoca una muestra desconocida."), ["rng(0,30)", 900, "rng(0,78)", 1800, O]),
       (("WHAT IS IT?", "¿QUÉ ES?"), ("What tissue could this be?", "¿Qué tejido será?"), [c("Sample C", "Muestra C"), 700, "rng(0,78)", 1800, O]),
       (("TEST IT", "PONLO A PRUEBA"), ("Test what it does.", "Comprueba qué hace."), [c("Sample A", "Muestra A"), 500, "rng(0,78)", c("Electric pulse", "Impulso eléctrico"), 2600, O]),
       (("NAME IT", "PONLE NOMBRE"), ("Name it from the evidence.", "Nómbralo con las pruebas."), [c("Muscle", "Muscular"), 2800, O])]),
"cell-body-builder": dict(path=BIO + "cell-structure/sim-cell-body-builder", full=False,
  hook=("Build a cell, run a body", "Construye una célula"),
  seg=[(("BUILD A CELL", "MONTA UNA CÉLULA"), ("Build a plant cell, part by part.", "Monta una célula vegetal, pieza a pieza."), [c("Plant", "Vegetal"), c("Nucleus", "Núcleo"), 500, c("Cell membrane", "Membrana celular"), 400, c("Cytoplasm", "Citoplasma"), 400, c("Mitochondria", "Mitocondrias"), 400, c("Cell wall", "Pared celular"), 500, c("Chloroplasts", "Cloroplastos"), 500, c("Large vacuole", "Vacuola grande"), 900, O]),
       (("ZOOM OUT", "ALEJA LA VISTA"), ("How do cells build a whole body?", "¿Cómo forman las células un cuerpo?"), [c("2. Zoom ladder", "2. Escalera de zoom"), "ladder()", 2000, O]),
       (("ORGAN SYSTEMS", "SISTEMAS"), ("Match each system to its job.", "Une cada sistema con su función."), [c("3. Systems", "3. Sistemas"), 600, c("Digestive", "Digestivo"), 1200, c("Respiratory", "Respiratorio"), 1600, O]),
       (("SAVE THE KIDNEYS", "SALVA LOS RIÑONES"), ("Then keep a patient's blood clean.", "Y mantén limpia la sangre de un paciente."), [c("4. Kidney room", "4. Sala del riñón"), 800, c("Failing", "Fallan"), 2200, c("Dialysis machine", "Máquina de diálisis"), 2000, O])]),
"dissolving-bench": dict(path=CH + "sim-dissolving-bench", full=False,
  hook=("Where does the salt go?", "¿Adónde va la sal?"),
  seg=[(("POUR IT IN", "ÉCHALA"), ("Add salt to water and watch.", "Añade sal al agua y observa."), [c("Add 5 g to 100 g of water", "Añadir 5 g a 100 g de agua"), 2400, O]),
       (("GONE FOR GOOD?", "¿DESAPARECE?"), ("Has it really disappeared?", "¿De verdad ha desaparecido?"), [c("Stir", "Remover"), 2500, c("Stir", "Remover"), 1800, O]),
       (("HEAT AND FILTER", "CALIENTA Y FILTRA"), ("Change the temperature, then filter.", "Cambia la temperatura y filtra."), [c("Sand", "Arena"), c("Add 5 g to 100 g of water", "Añadir 5 g a 100 g de agua"), 1800, c("Pour through filter paper", "Filtrar con papel"), 1800, O]),
       (("LOOK CLOSER", "MIRA DE CERCA"), ("Zoom in to the particles.", "Acércate a las partículas."), [c("Sugar", "Azúcar"), "rng(0,70)", c("Add 5 g to 100 g of water", "Añadir 5 g a 100 g de agua"), c("Stir", "Remover"), 1500, c("Zoom to particles", "Ver partículas"), 2600])]),
"castaway-still": dict(path=CH + "sim-castaway-still", full=False,
  hook=("Only sea water. Now what?", "Solo agua de mar. ¿Y ahora?"),
  seg=[(("STRANDED", "NÁUFRAGO"), ("You're stranded with only sea water.", "Estás en una isla, solo con agua de mar."), [2000, O]),
       (("SALT OR WATER?", "¿SAL O AGUA?"), ("Can you get salt and fresh water?", "¿Puedes sacar sal y agua dulce?"), [c("Open dish (evaporation)", "Cápsula abierta (evaporación)"), "rng(0,100)", 3500, O]),
       (("LIGHT THE BURNER", "ENCIENDE EL MECHERO"), ("Heat it and watch the steam.", "Caliéntala y observa el vapor."), [c("Flask and condenser (distillation)", "Matraz y refrigerante (destilación)"), "rng(0,100)", 4000, O]),
       (("COOL IT DOWN", "ENFRÍALO"), ("Then turn on the cold water.", "Y abre el agua fría."), ["rng(1,100)", 4000, O])]),
"water-station": dict(path=CH + "sim-water-station", full=True,
  hook=("Can you get the water back?", "¿Puedes recuperar el agua?"),
  seg=[(("DIRTY SAMPLES", "MUESTRAS SUCIAS"), ("Sea water, ink and mud.", "Agua de mar, tinta y barro."), [c("Blue ink", "Tinta azul"), 1500, c("Muddy salt water", "Agua salada con barro"), 1500, O]),
       (("WHICH METHOD?", "¿QUÉ MÉTODO?"), ("Which method brings back clean water?", "¿Qué método recupera agua limpia?"), [c("Blue ink", "Tinta azul"), 2000, O]),
       (("RUN THE STILL", "USA EL DESTILADOR"), ("Control the heat and the cooling.", "Controla el calor y el frío."), [c("Start heating", "Empezar a calentar"), 3000, O]),
       (("MEASURE IT", "MÍDELO"), ("Record how much you collect.", "Anota cuánta agua recoges."), [4500, O])]),
"ink-racer": dict(path=CH + "sim-ink-racer", full=False,
  hook=("Black is not one colour", "El negro no es un solo color"),
  seg=[(("ON THE LINE", "EN LA SALIDA"), ("Three inks wait on the start line.", "Tres tintas en la línea de salida."), [2200, S]),
       (("PICK A WINNER", "ELIGE GANADOR"), ("Which colour will travel furthest?", "¿Qué color llegará más lejos?"), [c("Yellow", "Amarillo"), 1800, S]),
       (("RACE!", "¡A CORRER!"), ("Lower the paper and watch them split.", "Mete el papel y míralas separarse."), [c("Lower the paper into the solvent", "Meter el papel en el disolvente"), 9000]),
       (("NEW SOLVENT", "OTRO DISOLVENTE"), ("Try a marker that won't move in water.", "Prueba un rotulador que no avanza en agua."), [c("Drink, permanent marker", "Refresco, rotulador permanente"), c("Alcohol (ethanol)", "Alcohol (etanol)"), c("Lower the paper into the solvent", "Meter el papel en el disolvente"), 8500, S])]),
"ink-detective": dict(path=CH + "sim-ink-detective", full=True,
  hook=("Who wrote the note?", "¿Quién escribió la nota?"),
  seg=[(("A MYSTERY NOTE", "UNA NOTA MISTERIOSA"), ("A mystery note. Four suspects.", "Una nota misteriosa. Cuatro sospechosos."), [2000, S]),
       (("WHOSE PEN?", "¿DE QUIÉN ES?"), ("Which pen wrote it?", "¿Qué bolígrafo la escribió?"), [c("Coach's pen", "Bolígrafo del entrenador"), 2000, S]),
       (("RUN A FAIR TEST", "PRUEBA JUSTA"), ("Set up a fair test and run it.", "Prepara una prueba justa."), [c("Run the chromatogram", "Hacer la cromatografía"), 8000]),
       (("MEASURE THE SPOTS", "MIDE LAS MANCHAS"), ("Measure the spots, then accuse.", "Mide las manchas y acusa."), [c("Librarian's pen", "Bolígrafo del bibliotecario"), c("Run the chromatogram", "Hacer la cromatografía"), 8000, S])]),
}

# --- batch 2: Lessons 7-9 ---
_EY, _FU, _RR = S0 + "physics/energy-and-you/", S0 + "physics/fuels/", S0 + "physics/renewable-resources/"
def to(sel): return f("const e=q('"+sel+"');d.defaultView.scrollTo(0,e.getBoundingClientRect().top+d.defaultView.scrollY-20)")
def f(js): return "(function(){const d=document.querySelector('iframe').contentDocument,q=s=>d.querySelector(s);" + js + "})()"
LABS.update({
"energy-shift": dict(path=_EY + "sim-energy-shift", full=False, hook=("Where does energy go?", "¿A dónde va la energía?"),
  seg=[(("FOUR STORES", "CUATRO ALMACENES"), ("Four energy stores, one hundred joules.", "Cuatro almacenes, cien julios."), [1800, O]),
       (("PREDICT", "PREDICE"), ("A sprinter runs. Where does it go?", "Un atleta corre. ¿A dónde va?"), [c("Kinetic", "Cinética"), c("Run the transfer", "Ejecutar la transferencia"), 3200, O]),
       (("TRY A CLIMB", "SUBE ESCALERAS"), ("Now climb the stairs.", "Ahora sube escaleras."), [c("Climb the stairs", "Subir escaleras"), c("Gravitational", "Gravitatoria"), c("Run the transfer", "Ejecutar la transferencia"), 3200, O]),
       (("LET IT FALL", "DÉJALA CAER"), ("Drop a ball and count the joules.", "Suelta una pelota y cuenta los julios."), [c("Ball falls", "Cae una pelota"), c("Kinetic", "Cinética"), c("Run the transfer", "Ejecutar la transferencia"), 3200, c("100 J", "100 J"), O])]),
"energy-audit": dict(path=_EY + "sim-energy-audit", full=True, hook=("Where does your snack go?", "¿A dónde va tu tentempié?"),
  seg=[(("FUEL UP", "RECARGA"), ("One banana. Where does its energy go?", "Un plátano. ¿A dónde va su energía?"), [1500, O]),
       (("WALK IT", "CAMINA"), ("Walk for ten minutes.", "Camina diez minutos."), [c("Start the activity", "Empezar la actividad"), 4500, O]),
       (("NOW RUN", "AHORA CORRE"), ("Then run, and watch the heat climb.", "Después corre y mira subir el calor."), [c("Running", "Corriendo"), c("Start the activity", "Empezar la actividad"), 4500, O]),
       (("CHOCOLATE", "CHOCOLATE"), ("Swap snacks and compare every kilojoule.", "Cambia de tentempié y compara cada kilojulio."), [c("Chocolate bar (1000 kJ)", "Chocolatina (1000 kJ)"), "rng(0,30)", c("Start the activity", "Empezar la actividad"), 4500])]),
"fossil-time-machine": dict(path=_FU + "sim-fossil-time-machine", full=False, hook=("Make coal in a minute", "Forma carbón en un minuto"),
  seg=[(("A SWAMP FOREST", "UN PANTANO"), ("Start with a swamp forest.", "Empieza con un bosque pantanoso."), [1800, O]),
       (("BURY IT", "ENTIÉRRALO"), ("Bury it under mud and rock.", "Entiérralo bajo barro y roca."), [c("Add a layer of mud and rock", "Añadir capa de barro y roca"), 600, c("Add a layer of mud and rock", "Añadir capa de barro y roca"), 600, c("Add a layer of mud and rock", "Añadir capa de barro y roca"), 1200, O]),
       (("WAIT", "ESPERA"), ("Wait millions of years, then drill.", "Espera millones de años y excava."), ["rng(0,100)", 600, "rng(0,220)", 800, c("Drill and dig", "Perforar y excavar"), 1800, O]),
       (("BURN IT", "QUÉMALO"), ("Burn it, and it's gone.", "Quémalo y desaparece."), [c("Burn it", "Quemarlo"), 3500])]),
"fuel-test-bench": dict(path=_FU + "sim-fuel-test-bench", full=True, hook=("Which fuel burns hottest?", "¿Qué combustible calienta más?"),
  seg=[(("FOUR FUELS", "CUATRO COMBUSTIBLES"), ("Wood, coal, oil or gas?", "¿Madera, carbón, petróleo o gas?"), [1500, O]),
       (("BURN COAL", "QUEMA CARBÓN"), ("Burn coal and watch the soot.", "Quema carbón y mira el hollín."), [c("Light the fuel", "Encender el combustible"), 4500, O]),
       (("NOW GAS", "AHORA GAS"), ("Then gas, with the same mass.", "Después gas, con la misma masa."), [c("Natural gas", "Gas natural"), c("Light the fuel", "Encender el combustible"), 4500, O]),
       (("SAVE THE HEAT", "GUARDA EL CALOR"), ("Add a lid and test again.", "Pon una tapa y prueba otra vez."), [c("Put a lid on", "Poner tapa"), c("Light the fuel", "Encender el combustible"), 4500])]),
"island-power-planner": dict(path=_RR + "sim-island-power-planner", full=True, hook=("Keep the island lit", "Que la isla no se apague"),
  seg=[(("THREE SITES", "TRES SITIOS"), ("An island, three sites, no fossil fuels.", "Una isla, tres sitios, sin fósiles."), [1800, O]),
       (("BUILD", "CONSTRUYE"), ("Choose a source for each site.", "Elige una fuente para cada sitio."), [c("Wind ($$)", "Eólica ($$)"), 900, c("River valley", "Valle del río"), c("Hydroelectric ($$$)", "Hidroeléctrica ($$$)"), 900, c("Volcano foot", "Pie del volcán"), c("Solar ($$)", "Solar ($$)"), 1200]),
       (("SWITCH ON", "ENCIENDE"), ("Switch on the town.", "Enciende el pueblo."), [c("Switch on the town", "Encender el pueblo"), 2000, O]),
       (("NIGHT FALLS", "CAE LA NOCHE"), ("Then a still night. Will it black out?", "Y una noche sin viento. ¿Habrá apagón?"), [c("Still, dry night", "Noche seca y sin viento"), c("Switch on the town", "Encender el pueblo"), 2000, c("Geothermal ($$$)", "Geotérmica ($$$)"), c("Switch on the town", "Encender el pueblo"), 2000, O])]),
"renewable-resources": dict(path=_RR + "sim-renewable-resources-lab", full=False, hook=("Run a clean grid", "Dirige una red limpia"),
  seg=[(("A LIVE GRID", "UNA RED VIVA"), ("A town that runs on renewables.", "Un pueblo que funciona con renovables."), [to(".canvas-wrap"), 2500]),
       (("CHANGE THE MIX", "CAMBIA LA MEZCLA"), ("Change the mix and watch.", "Cambia la mezcla y observa."), [to(".canvas-wrap"), 700, f("const i=d.querySelectorAll('input[type=range]');[90,20,60].forEach((v,n)=>{i[n].value=v;i[n].dispatchEvent(new d.defaultView.Event('input'))})"), 1500, to("#bars"), 1800]),
       (("STORMY DAY", "DÍA DE TORMENTA"), ("Then the weather turns.", "Y el tiempo cambia."), [to(".canvas-wrap"), f("q('[data-preset=storm]').click()"), 3500]),
       (("NIGHT PEAK", "PICO NOCTURNO"), ("Night falls. Can you cover it?", "Cae la noche. ¿Podrás cubrirla?"), [f("q('[data-preset=night]').click()"), to(".canvas-wrap"), 1500, f("q('#storage').click()"), 800, to("#controls"), 1200, f("q('#challenge').click()"), 2000])]),
})
LABS["perfume-classroom"] = dict(path="secondary/a-level-pathway/pre-ig/science/pre-ig-stage-1/biology/module-3-moving-substances/sim-perfume-classroom", full=False, min=5.8,
  hook=("Who smells it first?", "¿Quién lo huele primero?"),
  seg=[(("SPRAY!", "¡ROCÍA!"), ("Spray perfume in the classroom.", "Rocía perfume en el aula."), [1200, c("Spray the perfume", "Rociar perfume"), 3500, O]),
       (("HIGH TO LOW", "DE MÁS A MENOS"), ("Watch it spread from high to low concentration.", "Mira cómo va de más a menos concentración."), [c("Concentration map", "Mapa de concentración"), c("Bird's-eye", "Desde arriba"), 3500, c("Sam's seat", "Sitio de Sam"), 2200]),
       (("SHAKE AND OPEN", "AGITA Y ABRE"), ("Shake a fizzy bottle. Is that diffusion?", "Agita un refresco. ¿Eso es difusión?"), [c("2. Fizzy drink", "2. Refresco"), 600, c("Shake it!", "¡Agitar!"), 500, c("Shake it!", "¡Agitar!"), 500, c("Shake it!", "¡Agitar!"), 700, c("Open the cap", "Abrir el tapón"), 3500]),
       (("INTO YOUR CELLS", "HASTA TUS CÉLULAS"), ("Then test what crosses a cell membrane.", "Y prueba qué cruza una membrana celular."), [c("3. Membrane", "3. Membrana"), c("Glucose", "Glucosa"), c("Yes", "Sí"), c("Release the molecules", "Soltar las moléculas"), 4000, c("4. In your body", "4. En tu cuerpo"), 3500])])

# USDP Junior High Life Science 7
_LEAVES = "[...document.querySelectorAll('.gh-leaf:not(.bud)')].forEach((b,i)=>setTimeout(()=>b.click(),450+i*430))"
_FAIR = "[['light',1],['water',1]].forEach(([k,i])=>{const r=[...document.querySelectorAll('.lk-row')].find(r=>{const h=r.querySelector('.lk-h');return h&&/(Bench|Mesa) B/i.test(h.textContent)&&h.textContent.toLowerCase().includes(k==='light'?(document.documentElement.lang==='es'||localStorage.getItem('dl-lang')==='es'?'luz':'light'):(localStorage.getItem('dl-lang')==='es'?'agua':'water'))});r&&r.querySelectorAll('button')[i].click()})"
LABS["greenhouse-shift"] = dict(path="secondary/us-pathway/junior-high/usdp-junior-high-life-science-7/module-1-investigating-living-things/sim-greenhouse-shift", full=False, min=5.6,
  hook=("Set the light timer", "Ajusta el temporizador"),
  seg=[(("TWO SHOOTS", "DOS BROTES"), ("Why is one shoot tall and pale?", "¿Por qué un brote es alto y pálido?"), [1400, c("Look at the pale shoot", "Mira el brote pálido"), 2200, c("Look at the green shoot", "Mira el brote verde"), 2200]),
       (("SIX HOURS OR TWELVE?", "¿SEIS O DOCE HORAS?"), ("Six hours of light, or twelve? Predict.", "¿Seis horas de luz o doce? Predice."), [c("Open the grower's notebook", "Abrir el cuaderno"), 900, c("12 h gives more open leaves", "12 h da más hojas abiertas"), c("Plants use light to make the food they grow with", "Las plantas usan la luz para fabricar el alimento con el que crecen"), 1200, c("Save my prediction", "Guardar mi predicción"), 2600, O]),
       (("RUN SEVEN DAYS", "PASAN SIETE DÍAS"), ("Set a fair test and run seven days.", "Prepara una prueba justa de siete días."), [_FAIR, 1600, c("⏩ Run 7 days", "⏩ Pasar 7 días"), 9800]),
       (("COUNT THE LEAVES", "CUENTA LAS HOJAS"), ("Count the leaves through your lens.", "Cuenta las hojas con la lupa."), [c("A4", "A4"), 500, _LEAVES, 2800, c("Check the plant record", "Comprobar el registro"), 700, c("B4", "B4"), 500, _LEAVES, 3200, c("Check the plant record", "Comprobar el registro"), 1500, O])])

_LIFT = "[0,1,2,3,4,5].forEach(n=>setTimeout(()=>{const b=[...document.querySelectorAll('.fb .fb-pair button')].find(b=>/Lift|Subir/.test(b.textContent));b&&b.click()},n*330))"
_PIN = "for(let n=0;n<12;n++)setTimeout(()=>{const b=document.querySelector('.fb .fb-disc[aria-pressed=false]');b&&b.click()},n*170)"
_MATCH = "[[0,0],[1,4],[2,2]].forEach(([t,k],n)=>setTimeout(()=>{const r=[...document.querySelectorAll('.fb .lk-row')].filter(r=>r.querySelectorAll('button').length===6)[t];r&&r.querySelectorAll('button')[k].click()},n*200))"
_SWEEP = "for(let n=1;n<=11;n++)setTimeout(()=>window.rng(0,n*0.5),n*250)"
_BAL = "[1,3,5].forEach((i,n)=>setTimeout(()=>{const p=document.querySelectorAll('.fb .fb-pair')[i];p&&p.querySelector('button').click()},n*400))"
LABS["focusbeat-desk"] = dict(min=6.0, path="secondary/us-pathway/junior-high/usdp-junior-high-life-science-7/module-1-investigating-living-things/sim-focusbeat-desk", full=True,
  hook=("Check it before it airs", "Revísalo antes de emitirlo"),
  seg=[(("THE ADVERT", "EL ANUNCIO"), ("It helps everyone remember more. Really?", "Ayuda a todos a recordar más. ¿Seguro?"), [900, c("▶ Play the ad", "▶ Escuchar el anuncio"), 1600, c("Every single student remembers more with it", "Cada estudiante sin excepción recuerda más"), 900, c("Go to 2 Mixer →", "Ir a 2 Mesa →"), 1200, O]),
       (("COMPARE THE RECORDS", "COMPARA LOS DISCOS"), ("Lift the faders. Compare six students.", "Sube los controles. Compara seis alumnos."), [_LIFT, 2600, _PIN, 2600, c("🔍 Inspect the test order", "🔍 Revisar el orden de las pruebas"), 1800]),
       (("TEST THE STORY", "PON A PRUEBA LA HISTORIA"), ("Catch a stretched chart, then re-test.", "Caza un gráfico exagerado y repite."), [c("The music, or practice from the first try", "La música o la práctica del primer intento"), 500, _MATCH, 900, c("Go to 3 Scale →", "Ir a 3 Escala →"), 900, _SWEEP, 3600, "window.rng(0,0)", 700, c("Keep this honest scale", "Guardar esta escala honesta"), 600, c("Go to 4 Re-run →", "Ir a 4 Repetir →"), 900, _BAL, 1500, c("▶ Run the test", "▶ Ejecutar la prueba"), 2600, O]),
       (("ON AIR", "AL AIRE"), ("Like every Lab, it follows the scientific method.", "Como todo Lab, sigue el método científico."), [c("Go to 5 Booth →", "Ir a 5 Cabina →"), 900, c("C ■: 7 → 6", "C ■: 7 → 6"), c("On average, this group", "De media, este grupo"), c("recalled more words in the FocusBeat test", "recordó más palabras en la prueba con FocusBeat"), c("but music always came second, so practice may explain it", "pero la música fue siempre segunda y la práctica puede explicarlo"), c("Fairly sure", "Bastante seguro"), c("Balance the order with more students", "Equilibrar el orden con más alumnos"), 900, c("🎙 Authorise the broadcast", "🎙 Autorizar la emisión"), 4200, O])])

# Module 2 midpoint: Lens Station
def _keys(*ks):
    return "(function(){const g=document.querySelector('.ls-glass');" + repr(list(ks)) + ".forEach((k,n)=>setTimeout(()=>g.dispatchEvent(new KeyboardEvent('keydown',{key:k,bubbles:true})),n*260))})()"
_TRACE = "[1,2,3,4].forEach((n,i)=>setTimeout(()=>window.c('Trace to dot '+n,'Trazar hasta el punto '+n),i*450))"
_SPOTS = "[0,1,2,3,4].forEach(i=>setTimeout(()=>window.c('Mark a green spot for me to check','Marcar un punto verde'),i*430))"
def _gal(order):
    return ("(function(){const q=" + repr(order) + ";q.forEach((id,i)=>setTimeout(()=>{const t=[...document.querySelectorAll('.ls-tray')].find(b=>b.querySelector('img').src.includes(id+'.jpg'));t&&t.click();"
            "const N={onion:['Onion bulb skin','Piel de cebolla'],elodea:['Elodea pond-weed leaf','Hoja de elodea'],cheek:['Human cheek cells','Células de la mejilla'],blood:['Red blood cells','Glóbulos rojos'],neuron:['Nerve cell','Neurona'],amoeba:['Amoeba','Ameba']};"
            "setTimeout(()=>{window.c(N[id][0],N[id][1]);setTimeout(()=>{const P={onion:['Box-shaped','Células como cajas'],elodea:['Walled cells with','Células con pared y muchos'],cheek:['A thin flat','Una célula fina'],blood:['Many small round','Muchos discos'],neuron:['A large cell body','Un cuerpo celular'],amoeba:['A single creature','Un solo ser']};"
            "const b=[...document.querySelectorAll('.lk-dock button')].find(b=>P[id].some(s=>b.textContent.startsWith(s)));b&&b.click()},150)},150)},i*850))})()")
LABS["lens-station"] = dict(min=6.0, path="secondary/us-pathway/junior-high/usdp-junior-high-life-science-7/module-2-cells-and-the-microscopic-world/sim-lens-station", full=False,
  hook=("Whose cell is this?", "¿De quién es esta célula?"),
  seg=[(("FIND ONE CELL", "BUSCA UNA CÉLULA"), ("The slides got mixed up. Focus!", "Las muestras se mezclaron. ¡Enfoca!"), [900, c("Eyepiece", "Ocular"), 900, "rng(0,42)", 900, _keys(*["ArrowLeft"]*5, *["ArrowDown"]*4), 2700, c("100×", "100×"), "rng(0,55)", 1100, c("400×", "400×"), "rng(0,68)", 800, _keys("ArrowUp","ArrowUp","ArrowUp"), 1800]),
       (("WHAT IS INSIDE?", "¿QUÉ HAY DENTRO?"), ("What hides inside a leaf?", "¿Qué esconde una hoja?"), [c("2 Leaf", "2 Hoja"), c("400×", "400×"), "rng(0,68)", 1200, _TRACE, 2400, _SPOTS, 2600, c("Open the labelled model", "Abrir el modelo con nombres"), 2200]),
       (("HOW BIG IS IT?", "¿CUÁNTO MIDE?"), ("Measure it with a scale bar.", "Mídela con la barra de escala."), [c("4 Measure", "4 Medir"), 1200, c("Add a bar", "Añadir barra"), 900, c("Add a bar", "Añadir barra"), 900, c("Ruler", "Regla"), 1400, c("Enlarge", "Ampliar"), 2000]),
       (("REBUILD THE GALLERY", "REHAZ LA GALERÍA"), ("Like every Lab, it follows the scientific method.", "Como todo Lab, sigue el método científico."), [c("5 Gallery", "5 Galería"), 1200, ("orbit", 60, -10, 1400), _gal(["onion","elodea","cheek","blood","neuron","amoeba"]), 7600, ("orbit", -110, 10, 2400)])])
