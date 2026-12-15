/* Zoom Chain: Levels of Organisation - content.
   Every text is [English, Spanish]. Scene index = level index (0 organelle ... 5 organism).
   Hotspot coordinates (x, y) are in the artwork's own local units (origin = centre of the illustration),
   exactly the coordinate system drawOne() in levels-art.js draws in. */

export const LEVELS = [
  { id: "organelle", color: "#ffce6b", name: ["Organelle", "Orgánulo"], def: ["A structure inside a cell that does one particular job.", "Una estructura dentro de una célula que hace un trabajo concreto."], part: ["Part of a cell", "Parte de una célula"] },
  { id: "cell", color: "#63ebcd", name: ["Cell", "Célula"], def: ["The smallest living unit of an organism.", "La unidad viva más pequeña de un organismo."], part: ["Made of organelles", "Formada por orgánulos"] },
  { id: "tissue", color: "#5bdfff", name: ["Tissue", "Tejido"], def: ["A group of similar cells working together to do one job.", "Un grupo de células parecidas que trabajan juntas en un solo trabajo."], part: ["Made of cells", "Formado por células"] },
  { id: "organ", color: "#ff9e98", name: ["Organ", "Órgano"], def: ["Different tissues working together to do a bigger job.", "Distintos tejidos que trabajan juntos en un trabajo más grande."], part: ["Made of tissues", "Formado por tejidos"] },
  { id: "system", color: "#baacff", name: ["Organ system", "Sistema de órganos"], def: ["Several organs working together to carry out a life process.", "Varios órganos que trabajan juntos en un proceso de la vida."], part: ["Made of organs", "Formado por órganos"] },
  { id: "organism", color: "#a5ef8e", name: ["Organism", "Organismo"], def: ["A whole living thing, made of organ systems working together.", "Un ser vivo completo, formado por sistemas de órganos que trabajan juntos."], part: ["Made of organ systems", "Formado por sistemas de órganos"] },
];

/* the two worked examples: side 1 = sunflower, side 2 = human */
export const EXAMPLES = {
  1: { id: "plant", color: "#a5ef8e", name: ["Sunflower", "Girasol"], chain: [["Chloroplast", "Cloroplasto"], ["Palisade mesophyll cell", "Célula en empalizada"], ["Palisade tissue", "Tejido en empalizada"], ["Leaf", "Hoja"], ["Shoot system", "Sistema del tallo y hojas"], ["Sunflower", "Girasol"]] },
  2: { id: "animal", color: "#ff9e98", name: ["Human", "Ser humano"], chain: [["Mitochondrion", "Mitocondria"], ["Cardiac muscle cell", "Célula del músculo cardíaco"], ["Cardiac muscle tissue", "Tejido muscular cardíaco"], ["Heart", "Corazón"], ["Circulatory system", "Sistema circulatorio"], ["Human", "Ser humano"]] },
};
/* what each example does at its level (one short line, shown under the picture) */
export const JOB = {
  1: [["Absorbs light for photosynthesis, so the plant can make sugars.", "Absorbe luz para la fotosíntesis, así la planta fabrica azúcares."], ["Packed with chloroplasts to catch as much light as possible.", "Llena de cloroplastos para captar la mayor luz posible."], ["Closely packed cells near the top of the leaf absorb light together.", "Células muy juntas en la parte alta de la hoja absorben luz entre todas."], ["Palisade tissue makes sugars; veins bring water in and carry sugars away.", "El tejido en empalizada fabrica azúcares; las venas traen agua y se llevan los azúcares."], ["The stem supports the leaves and flower and transports water and sugars.", "El tallo sostiene las hojas y la flor y transporta agua y azúcares."], ["Roots absorb water; the shoot makes sugars for growth. Each needs the other.", "Las raíces absorben agua; la parte aérea fabrica azúcares para crecer. Cada una necesita a la otra."]],
  2: [["Releases energy in aerobic respiration. Plant cells have mitochondria too.", "Libera energía en la respiración aeróbica. Las células vegetales también tienen mitocondrias."], ["Uses energy from respiration to contract and relax, again and again.", "Usa la energía de la respiración para contraerse y relajarse una y otra vez."], ["Connected muscle cells contract together to squeeze the heart's chambers.", "Células musculares conectadas se contraen a la vez para apretar las cámaras del corazón."], ["Muscle tissue contracts and valves keep blood moving one way.", "El tejido muscular se contrae y las válvulas mantienen la sangre en un solo sentido."], ["The heart pumps blood through vessels to deliver oxygen and nutrients to cells.", "El corazón bombea sangre por los vasos para llevar oxígeno y nutrientes a las células."], ["Lungs take in oxygen; the circulatory system delivers it to working muscles.", "Los pulmones toman oxígeno; el sistema circulatorio lo lleva a los músculos que trabajan."]],
};

/* tap hotspots on the animated art: [level][side] = array of {x, y, name, text} */
const H = (x, y, name, text) => ({ x, y, name, text });
export const HOTS = {
  1: [
    [H(57, 14, ["Grana", "Grana"], ["Stacks of green discs. They hold chlorophyll, which absorbs light energy.", "Pilas de discos verdes. Contienen clorofila, que absorbe la energía de la luz."]),
     H(-150, 12, ["Chloroplast membrane", "Membrana del cloroplasto"], ["A double membrane around the chloroplast keeps its chemistry separate from the rest of the cell.", "Una doble membrana rodea al cloroplasto y mantiene su química separada del resto de la célula."]),
     H(-60, -58, ["Light energy", "Energía de la luz"], ["Light is the energy source. The chloroplast changes it into chemical energy stored in sugars.", "La luz es la fuente de energía. El cloroplasto la transforma en energía química guardada en azúcares."])],
    [H(44, -63, ["Chloroplast", "Cloroplasto"], ["Each palisade cell holds many chloroplasts so it can absorb lots of light.", "Cada célula en empalizada tiene muchos cloroplastos para absorber mucha luz."]),
     H(17, 54, ["Nucleus", "Núcleo"], ["The control centre. It holds the instructions (DNA) for building and running the cell.", "El centro de control. Guarda las instrucciones (ADN) para construir y manejar la célula."]),
     H(-59, 10, ["Cell wall", "Pared celular"], ["A strong wall made of cellulose supports the cell and gives it a fixed, tall shape.", "Una pared resistente de celulosa sostiene la célula y le da una forma alta y fija."])],
    [H(0, 10, ["One palisade cell", "Una célula en empalizada"], ["One cell is a living unit with its own chloroplasts and nucleus.", "Una célula es una unidad viva con sus propios cloroplastos y núcleo."]),
     H(40, 10, ["Packed side by side", "Muy juntas"], ["Tall cells in a row leave few gaps, so almost no light slips past. Together they form a tissue.", "Células altas en fila dejan pocos huecos y casi no pasa luz sin ser absorbida. Juntas forman un tejido."]),
     H(0, -84, ["Sunlight", "Luz solar"], ["Light enters from the top surface, which is why the palisade tissue sits near the top of the leaf.", "La luz entra por la cara superior; por eso el tejido en empalizada está arriba en la hoja."])],
    [H(49, -15, ["Vein", "Vena"], ["Veins hold xylem (carries water in) and phloem (carries sugars away). They are transport tissues.", "Las venas tienen xilema (trae agua) y floema (lleva azúcares). Son tejidos de transporte."]),
     H(46, -53, ["Leaf blade", "Limbo de la hoja"], ["The wide, flat blade holds the palisade tissue. A large surface catches a lot of light.", "El limbo ancho y plano contiene el tejido en empalizada. Una superficie grande capta mucha luz."]),
     H(-118, 41, ["Leaf stalk", "Peciolo"], ["The stalk joins the leaf to the stem. Water arrives and sugars leave through it.", "El peciolo une la hoja al tallo. Por él llega el agua y salen los azúcares."])],
    [H(3, -72, ["Flower", "Flor"], ["The flower makes seeds, so the plant can reproduce.", "La flor fabrica semillas, para que la planta se reproduzca."]),
     H(-3, 25, ["Stem", "Tallo"], ["The stem holds the leaves up to the light and carries water up and sugars around.", "El tallo mantiene las hojas hacia la luz y lleva agua hacia arriba y azúcares a todas partes."]),
     H(95, 60, ["Leaf (an organ)", "Hoja (un órgano)"], ["Each leaf is an organ. Several organs (stem, leaves, flower) work together as the shoot system.", "Cada hoja es un órgano. Varios órganos (tallo, hojas, flor) forman juntos el sistema del tallo y las hojas."])],
    [H(0, -76, ["Flower", "Flor"], ["Part of the shoot system. It makes the seeds.", "Parte del sistema aéreo. Fabrica las semillas."]),
     H(-55, -15, ["Leaf", "Hoja"], ["Leaves make sugars. The sugars travel down to feed the roots.", "Las hojas fabrican azúcares. Los azúcares bajan para alimentar las raíces."]),
     H(0, 108, ["Roots", "Raíces"], ["The root system absorbs water and minerals. Roots need sugars from the shoot, and the shoot needs water from the roots.", "El sistema de raíces absorbe agua y minerales. Las raíces necesitan azúcares de la parte aérea y esta necesita agua de las raíces."])],
  ],
  2: [
    [H(0, 5, ["Cristae", "Crestas"], ["The inner membrane is folded into cristae. The folds give more surface area for respiration.", "La membrana interna forma pliegues (crestas). Más superficie para que ocurra la respiración."]),
     H(-165, 0, ["Outer membrane", "Membrana externa"], ["A smooth outer membrane surrounds the mitochondrion.", "Una membrana externa lisa rodea a la mitocondria."]),
     H(20, -62, ["Energy released", "Energía liberada"], ["The golden dots show energy being released from glucose and oxygen during aerobic respiration.", "Los puntos dorados muestran la energía que se libera de glucosa y oxígeno en la respiración aeróbica."])],
    [H(-28, 2, ["Nucleus", "Núcleo"], ["Holds the DNA that controls the cell.", "Guarda el ADN que controla la célula."]),
     H(-106, -20, ["Mitochondrion", "Mitocondria"], ["Heart cells have many mitochondria because the heart never stops working and needs a lot of energy.", "Las células del corazón tienen muchas mitocondrias porque el corazón nunca descansa y necesita mucha energía."]),
     H(45, 0, ["Protein filaments", "Filamentos de proteína"], ["Striped bands of filaments slide past each other. The cell shortens (contracts), then relaxes.", "Bandas rayadas de filamentos que se deslizan. La célula se acorta (se contrae) y luego se relaja."])],
    [H(0, 0, ["One muscle cell", "Una célula muscular"], ["Each long cell has a nucleus and many mitochondria.", "Cada célula larga tiene un núcleo y muchas mitocondrias."]),
     H(-68, 0, ["Cell junction", "Unión entre células"], ["Cells are joined end to end so the signal to contract passes from cell to cell.", "Las células están unidas por los extremos y la señal para contraerse pasa de una a otra."]),
     H(150, -66, ["Contract together", "Se contraen a la vez"], ["Joined cells contract at the same moment. As a tissue they squeeze together and push blood out.", "Las células unidas se contraen a la vez. Como tejido aprietan juntas y empujan la sangre."])],
    [H(35, -108, ["Aorta", "Aorta"], ["The main artery. It carries oxygen-rich blood out of the heart to the body.", "La arteria principal. Lleva la sangre rica en oxígeno del corazón al cuerpo."]),
     H(-62, -70, ["Vena cava", "Vena cava"], ["A large vein that brings blood back to the heart from the body.", "Una vena grande que trae la sangre de vuelta al corazón desde el cuerpo."]),
     H(10, 50, ["Heart muscle", "Músculo del corazón"], ["The thick wall is cardiac muscle tissue. It contracts to pump blood. The heart also has valves (connective tissue) and nerve tissue.", "La pared gruesa es tejido muscular cardíaco. Se contrae para bombear. El corazón también tiene válvulas (tejido conectivo) y tejido nervioso."])],
    [H(4, -53, ["Heart", "Corazón"], ["The pump of the circulatory system.", "La bomba del sistema circulatorio."]),
     H(14, 66, ["Blood vessels", "Vasos sanguíneos"], ["Arteries, veins and capillaries form a network that reaches every part of the body.", "Arterias, venas y capilares forman una red que llega a todo el cuerpo."]),
     H(46, -20, ["Blood", "Sangre"], ["Red blood cells carry oxygen to cells and take carbon dioxide away. Blood is always red, here shown red and blue to show how much oxygen it carries.", "Los glóbulos rojos llevan oxígeno a las células y se llevan el dióxido de carbono. La sangre siempre es roja; aquí se muestra roja y azul para indicar cuánto oxígeno lleva."])],
    [H(-9, -54, ["Lungs", "Pulmones"], ["The respiratory system takes oxygen into the blood.", "El sistema respiratorio mete oxígeno en la sangre."]),
     H(18, 38, ["Leg muscle", "Músculo de la pierna"], ["Working muscles use lots of oxygen. The circulatory system delivers it, so the two systems work together.", "Los músculos que trabajan usan mucho oxígeno. El sistema circulatorio se lo lleva; por eso los dos sistemas trabajan juntos."]),
     H(0, -108, ["Head and brain", "Cabeza y cerebro"], ["The nervous system coordinates the other systems. A human is an organism because many organ systems work together as one.", "El sistema nervioso coordina a los demás. Un ser humano es un organismo porque muchos sistemas de órganos trabajan juntos como uno solo."])],
  ],
};

/* Level Detective: classify items. lvl = index into LEVELS. why = one-line reason / memory hook. */
export const ITEMS = [
  { n: ["Ribosome", "Ribosoma"], lvl: 0, why: ["A tiny structure inside the cell that builds proteins.", "Una estructura diminuta dentro de la célula que fabrica proteínas."] },
  { n: ["Nucleus", "Núcleo"], lvl: 0, why: ["It sits inside a cell and holds the DNA: an organelle.", "Está dentro de una célula y guarda el ADN: un orgánulo."] },
  { n: ["Vacuole", "Vacuola"], lvl: 0, why: ["A sap-filled space inside a plant cell: an organelle.", "Un espacio con savia dentro de una célula vegetal: un orgánulo."] },
  { n: ["Red blood cell", "Glóbulo rojo"], lvl: 1, why: ["One living unit that carries oxygen: a cell.", "Una unidad viva que transporta oxígeno: una célula."] },
  { n: ["Root hair cell", "Célula de pelo radicular"], lvl: 1, why: ["A single specialised plant cell.", "Una sola célula vegetal especializada."] },
  { n: ["Nerve cell", "Neurona"], lvl: 1, why: ["One long cell that carries impulses.", "Una célula larga que lleva impulsos."] },
  { n: ["Xylem", "Xilema"], lvl: 2, why: ["Many cells joined into tubes that carry water: a tissue.", "Muchas células unidas en tubos que llevan agua: un tejido."] },
  { n: ["Muscle tissue", "Tejido muscular"], lvl: 2, why: ["A group of muscle cells contracting together: a tissue.", "Un grupo de células musculares que se contraen juntas: un tejido."] },
  { n: ["Epidermis of a leaf", "Epidermis de una hoja"], lvl: 2, why: ["A protective layer of similar cells: a tissue.", "Una capa protectora de células parecidas: un tejido."] },
  { n: ["Blood", "Sangre"], lvl: 2, why: ["Cells (red, white) in a liquid, working together to transport: a tissue.", "Células (rojas, blancas) en un líquido que trabajan juntas en el transporte: un tejido."] },
  { n: ["Stomach", "Estómago"], lvl: 3, why: ["Muscle, gland and nerve tissue working together to digest food: an organ.", "Tejido muscular, glandular y nervioso que digiere el alimento: un órgano."] },
  { n: ["Leaf", "Hoja"], lvl: 3, why: ["Palisade, transport and protective tissues together: an organ.", "Tejidos en empalizada, de transporte y protector juntos: un órgano."] },
  { n: ["Brain", "Cerebro"], lvl: 3, why: ["Many tissues working together to control the body: an organ.", "Muchos tejidos que controlan el cuerpo trabajando juntos: un órgano."] },
  { n: ["Root", "Raíz"], lvl: 3, why: ["One root is an organ; all the roots together are the root system.", "Una raíz es un órgano; todas las raíces juntas forman el sistema radicular."] },
  { n: ["Lungs", "Pulmones"], lvl: 3, why: ["A pair of organs; the pair joins the airways to form the respiratory system.", "Un par de órganos; con las vías respiratorias forman el sistema respiratorio."] },
  { n: ["Digestive system", "Sistema digestivo"], lvl: 4, why: ["Mouth, stomach, intestines and more working together: an organ system.", "Boca, estómago, intestinos y más trabajando juntos: un sistema de órganos."] },
  { n: ["Nervous system", "Sistema nervioso"], lvl: 4, why: ["Brain, spinal cord and nerves working together: an organ system.", "Cerebro, médula y nervios trabajando juntos: un sistema de órganos."] },
  { n: ["Root system", "Sistema de raíces"], lvl: 4, why: ["All the roots of a plant working together to take in water: an organ system.", "Todas las raíces de una planta que toman agua juntas: un sistema de órganos."] },
  { n: ["Respiratory system", "Sistema respiratorio"], lvl: 4, why: ["Airways and lungs working together to exchange gases: an organ system.", "Vías respiratorias y pulmones que intercambian gases juntos: un sistema de órganos."] },
  { n: ["Oak tree", "Roble"], lvl: 5, why: ["A complete living thing made of organ systems: an organism.", "Un ser vivo completo formado por sistemas de órganos: un organismo."] },
  { n: ["Goldfish", "Pez dorado"], lvl: 5, why: ["A whole animal: an organism.", "Un animal completo: un organismo."] },
  { n: ["You!", "¡Tú!"], lvl: 5, why: ["A whole human being: an organism.", "Un ser humano completo: un organismo."] },
  { n: ["Amoeba", "Ameba"], lvl: 5, why: ["A single cell that is a whole living thing: it is both a cell and an organism.", "Una sola célula que es un ser vivo completo: es célula y organismo a la vez."] },
];

/* Photo Lab: real photographs. targets are [x, y, radius] as fractions of the picture. */
export const PHOTOS = [
  { id: "leaf", level: 2, alt: ["Light micrograph of a leaf cross-section showing layers of cells and a central vein", "Micrografía óptica de un corte de hoja con capas de células y una vena central"],
    name: ["Leaf in cross-section (microscope)", "Corte de hoja (microscopio)"],
    prompts: [
      { q: ["Tap the PALISADE tissue: tall cells standing in a row just under the top surface.", "Toca el tejido EN EMPALIZADA: células altas en fila justo bajo la cara superior."], t: [[.12, .20, .12], [.80, .19, .12]], ok: ["Yes: tall, closely packed cells full of chloroplasts. One tissue, one job: absorbing light.", "Sí: células altas muy juntas llenas de cloroplastos. Un tejido, un trabajo: absorber luz."] },
      { q: ["Tap the VEIN: the cluster of small tubes with purple walls in the middle.", "Toca la VENA: el grupo de tubos pequeños de paredes moradas en el centro."], t: [[.47, .45, .14]], ok: ["Yes: transport tissues (xylem and phloem). A different tissue with a different job, in the same organ.", "Sí: tejidos de transporte (xilema y floema). Un tejido distinto con otro trabajo, en el mismo órgano."] },
      { q: ["Tap the tough OUTER layer (epidermis) along the bottom edge.", "Toca la capa EXTERNA resistente (epidermis) del borde inferior."], t: [[.50, .955, .08], [.30, .80, .08]], ok: ["Yes: the epidermis protects the leaf. A leaf is an organ because it contains several different tissues.", "Sí: la epidermis protege la hoja. Una hoja es un órgano porque contiene varios tejidos distintos."] },
    ],
    verdict: [["Which level is a whole leaf?", "¿En qué nivel está una hoja entera?"], 3] },
  { id: "cardiac", level: 2, alt: ["Light micrograph of cardiac muscle tissue stained pink with dark nuclei", "Micrografía óptica de tejido muscular cardíaco teñido de rosa con núcleos oscuros"],
    name: ["Heart muscle (microscope)", "Músculo del corazón (microscopio)"],
    prompts: [
      { q: ["Tap a thick bundle of pink CARDIAC MUSCLE cells.", "Toca un haz grueso de células rosas de MÚSCULO CARDÍACO."], t: [[.82, .20, .12], [.75, .57, .13], [.28, .48, .12]], ok: ["Yes: bundles of muscle cells lying side by side make cardiac muscle tissue.", "Sí: haces de células musculares lado a lado forman el tejido muscular cardíaco."] },
      { q: ["Tap the pale gaps between the bundles. This is connective tissue, which holds the muscle in place.", "Toca los huecos pálidos entre los haces. Es tejido conectivo, que mantiene el músculo en su sitio."], t: [[.64, .32, .06], [.46, .80, .06], [.22, .82, .06]], ok: ["Yes: connective tissue. The heart (an organ) contains muscle tissue and connective tissue.", "Sí: tejido conectivo. El corazón (un órgano) contiene tejido muscular y tejido conectivo."] },
    ],
    verdict: [["Which level is this whole picture of joined muscle cells?", "¿En qué nivel está esta imagen de células musculares unidas?"], 2] },
  { id: "sleaf", level: 3, alt: ["Scan of a whole sunflower leaf showing the veins", "Escaneo de una hoja de girasol entera con sus venas"],
    name: ["A real sunflower leaf", "Una hoja de girasol real"],
    prompts: [
      { q: ["Tap the MIDRIB, the thick central vein.", "Toca la NERVADURA central, la vena gruesa del medio."], t: [[.53, .45, .07], [.52, .65, .07]], ok: ["Yes: the midrib. Veins are bundles of transport tissue running through the leaf.", "Sí: la nervadura central. Las venas son haces de tejido de transporte que recorren la hoja."] },
      { q: ["Tap the flat BLADE, where most light is absorbed.", "Toca el LIMBO plano, donde se absorbe más luz."], t: [[.25, .65, .12], [.75, .50, .12], [.50, .22, .10]], ok: ["Yes: the wide blade gives a large surface area for catching light.", "Sí: el limbo ancho da una gran superficie para captar luz."] },
      { q: ["Tap the leaf STALK (petiole) that joins it to the stem.", "Toca el PECIOLO que une la hoja al tallo."], t: [[.54, .91, .06]], ok: ["Yes: water comes in and sugars go out through the stalk.", "Sí: por el peciolo entra el agua y salen los azúcares."] },
    ],
    verdict: [["Which level is a whole leaf?", "¿En qué nivel está una hoja entera?"], 3] },
  { id: "heart", level: 3, alt: ["Photograph of a sheep's heart on a dissection tray", "Fotografía de un corazón de oveja en una bandeja de disección"],
    name: ["A real heart (sheep)", "Un corazón real (oveja)"],
    prompts: [
      { q: ["Tap the thick muscular wall of the lower chambers (ventricles).", "Toca la gruesa pared muscular de las cámaras inferiores (ventrículos)."], t: [[.52, .68, .14], [.42, .55, .10]], ok: ["Yes: cardiac muscle tissue makes up most of this wall. It does the pumping.", "Sí: el tejido muscular cardíaco forma casi toda esta pared. Es el que bombea."] },
      { q: ["Tap a place where blood vessels leave the top of the heart.", "Toca un lugar donde los vasos sanguíneos salen por la parte superior del corazón."], t: [[.66, .31, .08], [.60, .27, .09]], ok: ["Yes: vessels carry blood to and from the heart. Heart and vessels belong to one organ system.", "Sí: los vasos llevan sangre desde y hacia el corazón. Corazón y vasos forman un sistema de órganos."] },
    ],
    verdict: [["Which level is the whole heart?", "¿En qué nivel está el corazón entero?"], 3] },
];
export const PHOTO_CREDITS = {
  leaf: { who: "Bioham", lic: "CC BY-SA 4.0", licUrl: "https://creativecommons.org/licenses/by-sa/4.0", page: "https://commons.wikimedia.org/wiki/File:Mesophytic_leaf_micrograph.jpg" },
  cardiac: { who: "Berkshire Community College Bioscience Image Library", lic: "CC0", licUrl: "https://creativecommons.org/publicdomain/zero/1.0/", page: "https://commons.wikimedia.org/wiki/File:Muscle_Tissue_Cardiac_Muscle_(27187637147).jpg" },
  sleaf: { who: "Dmitry Makeev", lic: "CC BY-SA 4.0", licUrl: "https://creativecommons.org/licenses/by-sa/4.0", page: "https://commons.wikimedia.org/wiki/File:2020_year._Herbarium._Helianthus_annuus._img-001.jpg" },
  heart: { who: "brittgow", lic: "CC BY 2.0", licUrl: "https://creativecommons.org/licenses/by/2.0", page: "https://commons.wikimedia.org/wiki/File:Sheep%27s_heart_ready_for_dissection_(4782577484).jpg" },
};
