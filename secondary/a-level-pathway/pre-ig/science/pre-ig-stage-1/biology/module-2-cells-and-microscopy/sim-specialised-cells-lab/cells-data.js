/* Specialised Cells Lab - content for the ten animated cells.
   Index order matches `scenes` in cells-art.js. Every text is [English, Spanish].
   `parts` keys are the exact label strings the artwork draws (see cells-art.js). */

export const CELLS = [
  { id: "rbc", group: "animal", color: "#ff807b",
    name: ["Red blood cell", "Glóbulo rojo"],
    job: ["Carries oxygen around the body", "Transporta oxígeno por el cuerpo"],
    parts: {
      "Biconcave disc": ["A flattened disc with a dip on both sides. This shape gives a LARGE SURFACE AREA, so oxygen can diffuse in and out quickly.", "Un disco aplanado con un hueco a cada lado. Esta forma da una SUPERFICIE GRANDE, así el oxígeno entra y sale rápido por difusión."],
      "Oxygen (O₂)": ["Oxygen diffuses in at the lungs and binds to haemoglobin. The blood then carries it to respiring cells, where it is released.", "El oxígeno entra por difusión en los pulmones y se une a la hemoglobina. La sangre lo lleva a las células que respiran, donde se libera."],
    },
    adapt: [
      [["Biconcave disc shape", "Forma de disco bicóncavo"], ["a large surface area for fast oxygen diffusion", "una gran superficie para que el oxígeno se difunda rápido"]],
      [["No nucleus", "Sin núcleo"], ["more room inside for haemoglobin, which carries oxygen", "más espacio dentro para la hemoglobina, que transporta oxígeno"]],
    ],
    clues: [["I live in a liquid and I am pushed along by a pump.", "Vivo en un líquido y una bomba me empuja."], ["I am a flattened disc with a dip on both sides, and I have no nucleus.", "Soy un disco aplanado con un hueco a cada lado y no tengo núcleo."], ["I am full of haemoglobin, which turns bright red when it holds oxygen.", "Estoy lleno de hemoglobina, que se pone roja brillante cuando lleva oxígeno."]],
    hook: ["A flat disc with a dip = lots of surface area for oxygen.", "Un disco plano con hueco = mucha superficie para el oxígeno."] },

  { id: "nerve", group: "animal", color: "#ffca69",
    name: ["Nerve cell (neurone)", "Neurona"],
    job: ["Sends electrical messages quickly over long distances", "Envía mensajes eléctricos rápido a larga distancia"],
    parts: {
      "Dendrites": ["Branches at one end. They are the receiving end: they collect signals from other nerve cells and from sense organs.", "Ramas en un extremo. Son la parte receptora: recogen señales de otras neuronas y de los órganos de los sentidos."],
      "Myelin": ["A fatty insulating sheath wrapped around the axon. It makes the electrical impulse travel much faster.", "Una funda grasa aislante alrededor del axón. Hace que el impulso eléctrico viaje mucho más rápido."],
      "Axon": ["A very long, thin fibre. It carries the impulse from one end of the cell to the other, sometimes over a metre.", "Una fibra muy larga y fina. Lleva el impulso de un extremo a otro de la célula, a veces más de un metro."],
      "Impulse": ["A tiny electrical signal. Watch it race along the axon and jump ahead where the myelin is.", "Una pequeña señal eléctrica. Mírala correr por el axón y avanzar a saltos donde está la mielina."],
    },
    adapt: [
      [["Very long axon", "Axón muy largo"], ["carries impulses over long distances, e.g. from your foot to your spine", "lleva impulsos a larga distancia, por ejemplo del pie a la columna"]],
      [["Myelin sheath", "Vaina de mielina"], ["insulates the axon so the impulse travels faster", "aísla el axón para que el impulso viaje más rápido"]],
    ],
    clues: [["I can be longer than your arm, yet I am only one cell.", "Puedo medir más que tu brazo y sigo siendo una sola célula."], ["I have branches at one end and a long fibre with insulating beads.", "Tengo ramas en un extremo y una fibra larga con cuentas aislantes."], ["I carry electrical impulses, and my fatty myelin makes them faster.", "Llevo impulsos eléctricos y mi mielina grasa los hace más rápidos."]],
    hook: ["Long fibre + insulation = fast messages over long distances.", "Fibra larga + aislante = mensajes rápidos a larga distancia."] },

  { id: "muscle", group: "animal", color: "#ff8fb3",
    name: ["Muscle fibre", "Fibra muscular"],
    job: ["Contracts (shortens) to pull on bones and make movement", "Se contrae (se acorta) para tirar de los huesos y mover el cuerpo"],
    parts: {
      "Actin": ["Thin protein filaments. They slide past the thicker filaments when the muscle contracts.", "Filamentos finos de proteína. Se deslizan entre los filamentos gruesos cuando el músculo se contrae."],
      "Myosin": ["Thick protein filaments that pull the actin filaments inwards. The fibre gets shorter and pulls on the bone. This uses a lot of energy.", "Filamentos gruesos de proteína que tiran de los de actina hacia dentro. La fibra se acorta y tira del hueso. Gasta mucha energía."],
    },
    adapt: [
      [["Overlapping protein filaments", "Filamentos de proteína que se solapan"], ["they slide past each other, so the whole fibre can shorten", "se deslizan entre sí y toda la fibra puede acortarse"]],
      [["Many mitochondria", "Muchas mitocondrias"], ["they release the large amount of energy contraction needs", "liberan la gran cantidad de energía que necesita la contracción"]],
    ],
    clues: [["I am the reason your arm bends and your heart can beat.", "Soy la razón de que se doble tu brazo y de que lata tu corazón."], ["I look striped, and I get shorter when I work.", "Tengo rayas y me acorto cuando trabajo."], ["Inside me, actin and myosin slide past each other.", "Dentro de mí, la actina y la miosina se deslizan entre sí."]],
    hook: ["Filaments that slide = a fibre that shortens.", "Filamentos que se deslizan = una fibra que se acorta."] },

  { id: "cilia", group: "animal", color: "#6be4ff",
    name: ["Ciliated cell", "Célula ciliada"],
    job: ["Sweeps mucus and trapped dust out of the airways", "Barre el moco y el polvo atrapado fuera de las vías respiratorias"],
    parts: {
      "Cilia": ["Tiny hairs on the surface of the cell. They beat together in waves, like a crowd doing a Mexican wave.", "Pelitos diminutos en la superficie de la célula. Laten juntos en ondas, como la ola de un estadio."],
      "Mucus": ["A sticky liquid made by nearby cells. It traps dust, pollen and bacteria that you breathe in.", "Un líquido pegajoso hecho por células cercanas. Atrapa el polvo, el polen y las bacterias que respiras."],
      "Trapped dust": ["Dirt caught in the mucus. The cilia push the mucus upwards to the throat, where it is swallowed. This keeps your lungs clean.", "Suciedad atrapada en el moco. Los cilios empujan el moco hacia la garganta, donde se traga. Así los pulmones se mantienen limpios."],
    },
    adapt: [
      [["Cilia on the surface", "Cilios en la superficie"], ["beat in waves to move mucus and dust away from the lungs", "laten en ondas para alejar el moco y el polvo de los pulmones"]],
      [["Many mitochondria", "Muchas mitocondrias"], ["release the energy needed for the constant beating", "liberan la energía que necesita el latido constante"]],
    ],
    clues: [["I line the tubes you breathe through.", "Recubro los tubos por los que respiras."], ["I am covered in tiny hairs that all move together.", "Estoy cubierta de pelitos que se mueven todos a la vez."], ["Smoking damages me, so mucus and dust stay in the lungs.", "Fumar me daña y entonces el moco y el polvo se quedan en los pulmones."]],
    hook: ["Hairs that beat in waves = mucus and dust swept away.", "Pelitos que laten en ondas = moco y polvo barridos."] },

  { id: "sperm", group: "animal", color: "#baacff",
    name: ["Sperm cell", "Espermatozoide"],
    job: ["Swims to the egg and delivers the father's genes", "Nada hasta el óvulo y entrega los genes del padre"],
    parts: {
      "Tail": ["A long, whip-like tail. It beats from side to side and pushes the cell forward.", "Una cola larga como un látigo. Late de lado a lado y empuja la célula hacia delante."],
      "Mitochondria": ["Packed into the middle section. They release the energy that powers the beating tail.", "Apretadas en la parte media. Liberan la energía que mueve la cola."],
      "Egg": ["The much larger female cell. The sperm's head carries the nucleus with the father's DNA to join with it.", "La célula femenina, mucho más grande. La cabeza del espermatozoide lleva el núcleo con el ADN del padre para unirse a ella."],
    },
    adapt: [
      [["Streamlined head and long tail", "Cabeza aerodinámica y cola larga"], ["lets the cell swim to the egg", "permite a la célula nadar hasta el óvulo"]],
      [["Lots of mitochondria", "Muchas mitocondrias"], ["release energy for the tail to keep beating", "liberan energía para que la cola siga latiendo"]],
    ],
    clues: [["I have to travel a long way, and I do it alone.", "Tengo que viajar muy lejos y lo hago solo."], ["I am tiny, shaped like a tadpole, with one long tail.", "Soy diminuto, con forma de renacuajo y una larga cola."], ["My middle section is crowded with mitochondria.", "Mi parte media está llena de mitocondrias."]],
    hook: ["A tail to swim, mitochondria for energy.", "Una cola para nadar, mitocondrias para la energía."] },

  { id: "root", group: "plant", color: "#66e5f5",
    name: ["Root hair cell", "Célula de pelo radicular"],
    job: ["Absorbs water and mineral ions from the soil", "Absorbe agua e iones minerales del suelo"],
    parts: {
      "Root hair": ["A long, thin extension of the cell. It gives a HUGE SURFACE AREA touching the soil water, so more water can be absorbed.", "Una prolongación larga y fina de la célula. Da una SUPERFICIE ENORME en contacto con el agua del suelo, así se absorbe más agua."],
      "Water": ["Water moves into the cell from the soil by OSMOSIS: from a dilute solution outside to the more concentrated cell sap inside.", "El agua entra en la célula desde el suelo por ÓSMOSIS: de una disolución diluida fuera a la savia más concentrada dentro."],
      "Nucleus": ["Controls the cell's activities. Root hair cells are underground, so they have no chloroplasts.", "Controla las actividades de la célula. Las células de pelo radicular están bajo tierra, así que no tienen cloroplastos."],
    },
    adapt: [
      [["Long root-hair extension", "Larga prolongación (pelo radicular)"], ["a large surface area for absorbing water and minerals", "una gran superficie para absorber agua y minerales"]],
      [["Thin wall and concentrated sap", "Pared fina y savia concentrada"], ["water enters by osmosis, and minerals by active transport", "el agua entra por ósmosis y los minerales por transporte activo"]],
    ],
    clues: [["I live underground and I never see the Sun.", "Vivo bajo tierra y nunca veo el Sol."], ["I have one very long, thin finger sticking out into the soil.", "Tengo un dedo muy largo y fino que se mete en el suelo."], ["I take in water by osmosis, and I have no chloroplasts.", "Absorbo agua por ósmosis y no tengo cloroplastos."]],
    hook: ["A long thin hair = more surface area = more water absorbed.", "Un pelo largo y fino = más superficie = más agua absorbida."] },

  { id: "xylem", group: "plant", color: "#67d4ff",
    name: ["Xylem vessel", "Vaso del xilema"],
    job: ["Carries water and mineral ions up from the roots", "Lleva agua e iones minerales hacia arriba desde las raíces"],
    parts: {
      "Lignin": ["A very strong, waterproof material. The rings of lignin stop the tube from collapsing and also support the plant.", "Un material muy fuerte e impermeable. Los anillos de lignina evitan que el tubo se aplaste y además sostienen la planta."],
      "Water": ["Water is pulled up through the hollow tube, from the roots to the leaves, in one continuous stream.", "El agua sube por el tubo hueco, de las raíces a las hojas, en una corriente continua."],
      "Mineral ions": ["Dissolved mineral ions, such as nitrate, travel up with the water to where the plant needs them.", "Los iones minerales disueltos, como el nitrato, suben con el agua hasta donde la planta los necesita."],
    },
    adapt: [
      [["Hollow tube, no end walls", "Tubo hueco sin paredes en los extremos"], ["water can flow through freely without anything in the way", "el agua fluye libremente sin nada que la bloquee"]],
      [["Walls strengthened with lignin", "Paredes reforzadas con lignina"], ["stops the tube collapsing and supports the plant", "evita que el tubo se aplaste y sostiene la planta"]],
    ],
    clues: [["I am dead, and that is exactly what makes me useful.", "Estoy muerto y eso es justo lo que me hace útil."], ["I am a hollow tube with spiral rings in my wall.", "Soy un tubo hueco con anillos en espiral en la pared."], ["I move water in one direction only: upwards.", "Muevo agua en una sola dirección: hacia arriba."]],
    hook: ["Dead, hollow and reinforced = a strong pipe for water.", "Muerto, hueco y reforzado = una tubería fuerte para el agua."] },

  { id: "palisade", group: "plant", color: "#adf876",
    name: ["Palisade cell", "Célula en empalizada"],
    job: ["Absorbs light for photosynthesis to make sugars", "Absorbe luz para la fotosíntesis y fabricar azúcares"],
    parts: {
      "Light": ["Light energy arrives from the Sun. Palisade cells sit near the top of the leaf so they catch as much as possible.", "La energía de la luz llega del Sol. Las células en empalizada están cerca de la parte superior de la hoja para captar la mayor cantidad."],
      "Chloroplast": ["Packed with green chlorophyll. Chloroplasts absorb light and use it to make glucose by photosynthesis.", "Llenos de clorofila verde. Los cloroplastos absorben la luz y la usan para fabricar glucosa por fotosíntesis."],
      "Vacuole": ["A large space full of cell sap. It keeps the cell firm and pushes the chloroplasts towards the edge, closer to the light.", "Un gran espacio lleno de savia. Mantiene la célula firme y empuja los cloroplastos hacia el borde, más cerca de la luz."],
    },
    adapt: [
      [["Packed with chloroplasts", "Llena de cloroplastos"], ["absorbs lots of light for photosynthesis", "absorbe mucha luz para la fotosíntesis"]],
      [["Tall, column shape near the top of the leaf", "Forma alta de columna cerca de la parte superior de la hoja"], ["catches the most light and fits many cells in", "capta más luz y caben muchas células"]],
    ],
    clues: [["I only work in daylight, and I live in a leaf.", "Solo trabajo de día y vivo en una hoja."], ["I am tall and narrow, packed in rows near the top surface.", "Soy alta y estrecha, en filas cerca de la superficie superior."], ["I am full of green discs that make food from light.", "Estoy llena de discos verdes que fabrican alimento con la luz."]],
    hook: ["Lots of chloroplasts at the top = lots of light caught.", "Muchos cloroplastos arriba = mucha luz captada."] },

  { id: "phloem", group: "plant", color: "#ffc879",
    name: ["Phloem sieve tube element", "Elemento de tubo criboso del floema"],
    job: ["Carries dissolved sugars to wherever the plant needs them", "Lleva azúcares disueltos adonde la planta los necesita"],
    parts: {
      "Sugars": ["Sugars made in the leaves, dissolved in sap. They are carried to growing parts and to storage organs. This is called translocation.", "Azúcares fabricados en las hojas y disueltos en la savia. Se llevan a las partes que crecen y a los órganos de reserva. Se llama translocación."],
      "Sieve plate": ["The end wall has many holes (pores), so sap can flow from one cell to the next.", "La pared del extremo tiene muchos agujeros (poros), así la savia pasa de una célula a la siguiente."],
      "Companion cell": ["Has a nucleus and many mitochondria. It releases the energy the sieve tube needs, because the tube itself has very little inside.", "Tiene núcleo y muchas mitocondrias. Libera la energía que necesita el tubo criboso, porque el tubo casi no tiene contenido."],
    },
    adapt: [
      [["Sieve plates with pores", "Placas cribosas con poros"], ["sap flows from cell to cell along the tube", "la savia pasa de célula a célula por el tubo"]],
      [["Companion cell next to it", "Célula acompañante al lado"], ["provides the energy the sieve tube cannot make itself", "da la energía que el tubo criboso no puede producir"]],
    ],
    clues: [["I move food, not water.", "Muevo alimento, no agua."], ["My end walls look like sieves with holes in them.", "Mis paredes de los extremos parecen coladores con agujeros."], ["A helper cell right next to me supplies my energy.", "Una célula ayudante justo a mi lado me da la energía."]],
    hook: ["Holes in the end walls let sugary sap flow through.", "Los agujeros en las paredes dejan pasar la savia con azúcar."] },

  { id: "guard", group: "plant", color: "#78f3b2",
    name: ["Guard cells", "Células oclusivas (de guarda)"],
    job: ["Open and close the stoma to control gas exchange and water loss", "Abren y cierran el estoma para controlar el intercambio de gases y la pérdida de agua"],
    parts: {
      "Guard cell": ["One of a pair of bean-shaped cells with chloroplasts. When it takes in water it swells and bends, and the pair pulls apart.", "Una de las dos células con forma de judía y con cloroplastos. Cuando absorbe agua se hincha y se curva, y el par se separa."],
      "Open pore": ["The gap between the two guard cells is the stoma. When it is open, carbon dioxide can get in for photosynthesis.", "El hueco entre las dos células oclusivas es el estoma. Cuando está abierto, el dióxido de carbono puede entrar para la fotosíntesis."],
      "CO₂ in": ["Carbon dioxide diffuses into the leaf through the open stoma, ready to be used in photosynthesis.", "El dióxido de carbono entra en la hoja por difusión a través del estoma abierto y se usa en la fotosíntesis."],
      "Water vapour out": ["Water vapour also escapes through the open stoma. This is transpiration. A plant that loses too much water closes its stomata.", "El vapor de agua también sale por el estoma abierto. Es la transpiración. Una planta que pierde demasiada agua cierra sus estomas."],
    },
    alias: { "Pore": "Open pore", "Closed pore": "Open pore" },
    adapt: [
      [["Pair that changes shape", "Pareja que cambia de forma"], ["swells with water to open the pore, and goes floppy to close it", "se hincha con agua para abrir el poro y se afloja para cerrarlo"]],
      [["Contains chloroplasts", "Contiene cloroplastos"], ["can make sugars that help it take in water", "puede fabricar azúcares que le ayudan a absorber agua"]],
    ],
    clues: [["I come in pairs and I work like a tiny door.", "Vengo en parejas y funciono como una puerta diminuta."], ["I am bean-shaped and I curve apart when I fill with water.", "Tengo forma de judía y me curvo hacia fuera cuando me lleno de agua."], ["Gases pass through the gap between us: carbon dioxide in, water vapour out.", "Los gases pasan por el hueco entre nosotras: dióxido de carbono dentro y vapor de agua fuera."]],
    hook: ["Water in = swell and curve apart = pore open.", "Entra agua = se hinchan y se curvan = poro abierto."] },
];

/* Job Centre: six jobs. cell = index in CELLS, feat = index of the correct adaptation, decoys = features from other cells */
export const JOBS = [
  { cell: 0, feat: 0, job: ["Carry oxygen from the lungs to the muscles.", "Llevar oxígeno de los pulmones a los músculos."], decoys: [["Long axon wrapped in myelin", "Axón largo envuelto en mielina"], ["Tall column shape full of chloroplasts", "Forma de columna llena de cloroplastos"]] },
  { cell: 1, feat: 0, job: ["Pass an electrical message from your toe to your spinal cord.", "Pasar un mensaje eléctrico del dedo del pie a la médula espinal."], decoys: [["Biconcave disc shape", "Forma de disco bicóncavo"], ["Hollow tube with no end walls", "Tubo hueco sin paredes en los extremos"]] },
  { cell: 3, feat: 0, job: ["Sweep dirty mucus up out of the windpipe.", "Barrer hacia arriba el moco sucio de la tráquea."], decoys: [["Long tail with many mitochondria", "Cola larga con muchas mitocondrias"], ["Sieve plates with pores", "Placas cribosas con poros"]] },
  { cell: 5, feat: 0, job: ["Soak up as much water as possible from the soil.", "Absorber la mayor cantidad posible de agua del suelo."], decoys: [["Overlapping protein filaments", "Filamentos de proteína que se solapan"], ["Pair that changes shape", "Pareja que cambia de forma"]] },
  { cell: 7, feat: 0, job: ["Catch sunlight and make sugars in a leaf.", "Captar la luz del Sol y fabricar azúcares en una hoja."], decoys: [["Cilia on the surface", "Cilios en la superficie"], ["Thin wall and concentrated sap", "Pared fina y savia concentrada"]] },
  { cell: 9, feat: 0, job: ["Open and close a gap to control water loss.", "Abrir y cerrar un hueco para controlar la pérdida de agua."], decoys: [["Streamlined head and long tail", "Cabeza aerodinámica y cola larga"], ["Companion cell next to it", "Célula acompañante al lado"]] },
];

/* Photo Lab: real photographs. Targets are circles in fractions of image WIDTH (r) and x,y as fractions of width/height. */
export const PHOTOS = [
  { id: "rbc", cell: 0, alt: ["Scanning electron micrograph of red blood cells and white blood cells", "Micrografía electrónica de glóbulos rojos y blancos"],
    prompts: [
      { q: ["Tap a RED blood cell: a smooth, flattened disc.", "Toca un glóbulo ROJO: un disco liso y aplanado."], t: [[.67, .38, .12], [.76, .09, .10], [.22, .75, .12]], ok: ["Yes: a red blood cell. It is a flat disc with a dip in the middle, which gives a large surface area for oxygen.", "Sí: un glóbulo rojo. Es un disco plano con un hueco en el centro, que da mucha superficie para el oxígeno."], hint: ["Look for the smooth, flattened discs, not the rough balls.", "Busca los discos lisos y aplanados, no las bolas rugosas."] },
      { q: ["Tap a WHITE blood cell: it looks rough and bumpy.", "Toca un glóbulo BLANCO: se ve rugoso y con bultos."], t: [[.56, .55, .11], [.76, .62, .09]], ok: ["Yes: white blood cells are rough-looking balls. Their job is to fight infection, not to carry oxygen.", "Sí: los glóbulos blancos son bolas de aspecto rugoso. Su trabajo es combatir infecciones, no llevar oxígeno."], hint: ["The white cells are the round, bumpy ones in the lower middle.", "Los blancos son los redondos y con bultos en la parte media inferior."] },
    ] },
  { id: "cilia", cell: 3, alt: ["Scanning electron micrograph of cilia on cells lining the airways", "Micrografía electrónica de cilios en las células de las vías respiratorias"],
    prompts: [
      { q: ["Tap a bundle of CILIA: the hair-like projections.", "Toca un grupo de CILIOS: las proyecciones como pelitos."], t: [[.28, .30, .20], [.75, .40, .22], [.45, .80, .22]], ok: ["Yes: cilia. Thousands of these tiny hairs beat together to move mucus.", "Sí: cilios. Miles de estos pelitos laten a la vez para mover el moco."], hint: ["The pale, feathery tufts are the cilia.", "Los penachos claros y plumosos son los cilios."] },
      { q: ["Tap the flat surface where there are NO cilia.", "Toca la superficie plana donde NO hay cilios."], t: [[.86, .21, .09]], ok: ["Yes: the bare, pitted surface between the tufts. Cilia only grow on some cells.", "Sí: la superficie lisa y con hoyos entre los penachos. Los cilios solo crecen en algunas células."], hint: ["Look at the dark, dotted area at the top right.", "Mira la zona oscura y punteada arriba a la derecha."] },
    ] },
  { id: "sperm", cell: 4, alt: ["Electron micrograph of human sperm cells with a 22 micrometre scale bar", "Micrografía electrónica de espermatozoides humanos con barra de escala de 22 micrómetros"],
    prompts: [
      { q: ["Tap the HEAD of a sperm cell.", "Toca la CABEZA de un espermatozoide."], t: [[.39, .28, .08], [.61, .34, .08], [.46, .59, .08], [.77, .14, .08], [.95, .77, .08]], ok: ["Yes: the head holds the nucleus with the father's DNA.", "Sí: la cabeza guarda el núcleo con el ADN del padre."], hint: ["Heads are the small rounded blobs at the end of each thread.", "Las cabezas son los pequeños bultos redondeados al final de cada hilo."] },
      { q: ["Tap the SCALE BAR. Scientists use it to work out how big a cell really is.", "Toca la BARRA DE ESCALA. Los científicos la usan para saber qué tamaño real tiene una célula."], t: [[.20, .90, .16]], ok: ["Yes: the 22 µm scale bar. Compared with it, a sperm cell's head is only a few micrometres long, far too small to see without a microscope.", "Sí: la barra de escala de 22 µm. Comparada con ella, la cabeza de un espermatozoide mide solo unos pocos micrómetros, demasiado pequeña para verla sin microscopio."], hint: ["Look for the thick black line with a number under it, at the bottom left.", "Busca la línea negra gruesa con un número debajo, abajo a la izquierda."] },
    ] },
  { id: "palisade", cell: 7, alt: ["Light micrograph of a leaf showing green chloroplasts packed in cells", "Micrografía óptica de una hoja con cloroplastos verdes en las células"],
    prompts: [
      { q: ["Tap a cluster of green CHLOROPLASTS.", "Toca un grupo de CLOROPLASTOS verdes."], t: [[.78, .20, .20], [.50, .55, .20], [.80, .62, .20], [.28, .22, .16]], ok: ["Yes: the green discs are chloroplasts. They are packed in so the cell can absorb as much light as possible.", "Sí: los discos verdes son cloroplastos. Están muy juntos para que la célula absorba la mayor luz posible."], hint: ["Anything bright green is full of chloroplasts.", "Todo lo verde brillante está lleno de cloroplastos."] },
    ] },
];

/* Adaptation Lab: three experiments with a simple model each. */
export const LABS = [
  { id: "root", cell: 5,
    title: ["Root hair: surface area", "Pelo radicular: superficie"],
    ask: ["A plant needs at least 90 units of water per minute. How long must the root hair be?", "Una planta necesita al menos 90 unidades de agua por minuto. ¿Qué longitud debe tener el pelo radicular?"],
    label: ["Root hair length", "Longitud del pelo radicular"], unit: "µm", min: 0, max: 150, step: 10, start: 20, demand: 90,
    model: v => { const r = 8, area = 2 * Math.PI * r * v + Math.PI * r * r; return { area: Math.round(area), out: Math.round(area / 40) }; },
    outLabel: ["Water absorbed", "Agua absorbida"], outUnit: ["units/min", "unidades/min"], extra: ["Surface area", "Superficie"], extraUnit: "µm²" },
  { id: "muscle", cell: 2,
    title: ["Muscle: mitochondria", "Músculo: mitocondrias"],
    ask: ["A sprinting muscle cell needs 80 energy units per second. How many mitochondria does it need?", "Una célula muscular en un sprint necesita 80 unidades de energía por segundo. ¿Cuántas mitocondrias necesita?"],
    label: ["Number of mitochondria", "Número de mitocondrias"], unit: "", min: 0, max: 14, step: 1, start: 2, demand: 80,
    model: v => ({ area: null, out: v * 10 }),
    outLabel: ["Energy released", "Energía liberada"], outUnit: ["units/s", "unidades/s"], extra: null },
  { id: "leaf", cell: 7,
    title: ["Palisade: chloroplasts and light", "Empalizada: cloroplastos y luz"],
    ask: ["The leaf cell must make at least 40 units of sugar per minute. Choose the number of chloroplasts and the light level.", "La célula de la hoja debe fabricar al menos 40 unidades de azúcar por minuto. Elige el número de cloroplastos y el nivel de luz."],
    label: ["Number of chloroplasts", "Número de cloroplastos"], unit: "", min: 0, max: 40, step: 4, start: 8, demand: 40, light: true,
    model: (v, light) => ({ area: null, out: Math.round(v * (light / 100) * 1.5) }),
    outLabel: ["Sugar made", "Azúcar fabricado"], outUnit: ["units/min", "unidades/min"], extra: null },
];

export const PHOTO_CREDITS = {
  rbc: { who: "Bruce Wetzel and Harry Schaefer", lic: "Public domain", page: "https://commons.wikimedia.org/wiki/File:SEM_blood_cells.jpg" },
  cilia: { who: "Charles Daghlian", lic: "Public domain", page: "https://commons.wikimedia.org/wiki/File:Bronchiolar_epithelium_3_-_SEM.jpg" },
  sperm: { who: "No specific author", lic: "Public domain", page: "https://commons.wikimedia.org/wiki/File:Spermatozoa-human-1000x.jpg" },
  palisade: { who: "Markus Nolf", lic: "CC BY-SA 3.0", page: "https://commons.wikimedia.org/wiki/File:Leaf_palisade_mesophyll.jpg", licUrl: "https://creativecommons.org/licenses/by-sa/3.0" },
};
