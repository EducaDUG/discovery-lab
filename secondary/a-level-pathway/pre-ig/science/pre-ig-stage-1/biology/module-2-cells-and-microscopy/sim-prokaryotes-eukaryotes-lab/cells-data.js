/* Prokaryotes & Eukaryotes Lab - content. Every text is [English, Spanish].
   Scene indices match `scenes` in cells-art.js (0 compare, 1 bacterium, 2 nucleus zoom, 3 animal, 4 plant, 5 amoeba, 6 Euglena, 7 challenge).
   `parts` keys are the exact label strings the artwork draws (cells-art.js). */

export const SCENES = [
  { i: 0, color: "#63ebcd", name: ["Two cell types", "Dos tipos de célula"], group: "compare", need: ["DNA", "Nucleus", "DNA#2"],
    teaser: ["Both cells have DNA. Where is it?", "Las dos tienen ADN. ¿Dónde está?"],
    parts: {
      "DNA": ["In a bacterium (a PROKARYOTE) the DNA floats loose in the cytoplasm. There is no membrane around it, so there is no nucleus.", "En una bacteria (un PROCARIOTA) el ADN flota libre en el citoplasma. No hay membrana a su alrededor, así que no hay núcleo."],
      "Nucleus": ["In an animal cell (a EUKARYOTE) a double membrane wraps up the DNA. That membrane-bound compartment is the nucleus.", "En una célula animal (un EUCARIOTA) una doble membrana envuelve el ADN. Ese compartimento con membrana es el núcleo."],
      "DNA#2": ["Eukaryotic DNA is stored inside the nucleus, safe from the rest of the cell. Same molecule, different housing.", "El ADN eucariota se guarda dentro del núcleo, protegido del resto de la célula. La misma molécula, distinto alojamiento."],
    },
    summary: ["Prokaryote = DNA NOT enclosed in a membrane. Eukaryote = DNA inside a nucleus.", "Procariota = ADN SIN membrana alrededor. Eucariota = ADN dentro de un núcleo."] },
  { i: 1, color: "#63ebcd", name: ["Bacterium", "Bacteria"], group: "pro", need: ["Nucleoid", "Plasmid", "Flagellum"],
    teaser: ["A prokaryote: loose DNA and a spinning tail.", "Un procariota: ADN suelto y una cola que gira."],
    parts: {
      "Nucleoid": ["The main DNA loop lies in this region of the cytoplasm. Nothing surrounds it, so it is NOT a nucleus.", "El bucle principal de ADN está en esta zona del citoplasma. Nada lo rodea, así que NO es un núcleo."],
      "Plasmid": ["A small extra ring of DNA. Bacteria can pass plasmids to each other, for example genes for antibiotic resistance.", "Un pequeño anillo extra de ADN. Las bacterias pueden pasarse plásmidos, por ejemplo genes de resistencia a antibióticos."],
      "Flagellum": ["A rotating whip-like tail that pushes the cell along. Some eukaryotes have flagella too, so a flagellum does not decide the group.", "Una cola con forma de látigo que gira y empuja la célula. Algunos eucariotas también tienen flagelos, así que el flagelo no decide el grupo."],
      "Cell wall": ["A tough layer outside the membrane that keeps the shape and stops the cell bursting. Plant cells have a wall too, but made of different materials.", "Una capa dura fuera de la membrana que da forma y evita que la célula reviente. Las células vegetales también tienen pared, pero de otros materiales."],
      "Ribosomes": ["Tiny structures that build proteins. Bacteria, plants and animals all have ribosomes.", "Diminutas estructuras que fabrican proteínas. Bacterias, plantas y animales tienen ribosomas."],
    },
    summary: ["A bacterium has a nucleoid, plasmids and ribosomes, but no nucleus and no mitochondria.", "Una bacteria tiene nucleoide, plásmidos y ribosomas, pero no núcleo ni mitocondrias."] },
  { i: 2, color: "#c9acff", name: ["Inside the nucleus", "Dentro del núcleo"], group: "euk", need: ["Nuclear envelope", "Pore", "Messenger RNA"],
    teaser: ["Zoom in: a double membrane with pores.", "Zoom: una doble membrana con poros."],
    parts: {
      "Nuclear envelope": ["A double membrane around the DNA. This is the feature that makes a cell a eukaryote.", "Una doble membrana alrededor del ADN. Esta característica convierte a una célula en eucariota."],
      "DNA": ["Most of a eukaryote's DNA stays inside the nucleus as linear chromosomes, protected from damage.", "La mayor parte del ADN eucariota se queda dentro del núcleo en cromosomas lineales, a salvo de daños."],
      "Pore": ["Tiny gates in the envelope. They let messages and materials move in and out while the DNA stays safe inside.", "Pequeñas puertas en la envoltura. Dejan entrar y salir mensajes y materiales mientras el ADN permanece dentro."],
      "Messenger RNA": ["A working copy of one gene. It leaves through a pore to the cytoplasm, where ribosomes read it to build a protein.", "Una copia de trabajo de un gen. Sale por un poro al citoplasma, donde los ribosomas la leen para fabricar una proteína."],
    },
    summary: ["The nucleus keeps the DNA safe and sends out copies (mRNA) through pores.", "El núcleo protege el ADN y envía copias (ARNm) por los poros."] },
  { i: 3, color: "#8fceff", name: ["Animal cell", "Célula animal"], group: "euk", need: ["Nucleus", "Mitochondrion", "Cell membrane"],
    teaser: ["A eukaryote with a nucleus and mitochondria.", "Un eucariota con núcleo y mitocondrias."],
    parts: {
      "Nucleus": ["Holds the DNA inside a double membrane and controls the cell's activities by deciding which genes are copied.", "Guarda el ADN dentro de una doble membrana y controla la célula decidiendo qué genes se copian."],
      "Cell membrane": ["A thin, flexible boundary that controls what enters and leaves the cell.", "Una frontera fina y flexible que controla lo que entra y sale de la célula."],
      "Mitochondrion": ["Releases energy from nutrients in aerobic respiration. Active cells such as muscle cells have many. Bacteria have no mitochondria.", "Libera energía de los nutrientes en la respiración aeróbica. Las células activas, como las musculares, tienen muchas. Las bacterias no tienen mitocondrias."],
      "Cytoplasm": ["A watery jelly where many chemical reactions happen and where the organelles sit.", "Una gelatina acuosa donde ocurren muchas reacciones químicas y donde están los orgánulos."],
    },
    summary: ["Animal cells have a nucleus and many membrane-bound organelles, such as mitochondria.", "Las células animales tienen núcleo y muchos orgánulos con membrana, como las mitocondrias."] },
  { i: 4, color: "#b1ec7d", name: ["Plant cell", "Célula vegetal"], group: "euk", need: ["Chloroplast", "Cell wall", "Vacuole", "Nucleus"],
    teaser: ["A eukaryote with a wall and chloroplasts.", "Un eucariota con pared y cloroplastos."],
    parts: {
      "Cell wall": ["A rigid wall of cellulose outside the membrane. It supports the cell. Remember, bacteria have walls too, so a wall does not decide the group.", "Una pared rígida de celulosa fuera de la membrana. Sostiene la célula. Recuerda que las bacterias también tienen pared, así que la pared no decide el grupo."],
      "Chloroplast": ["Absorbs light and uses it to make sugar by photosynthesis. Only some eukaryotes (plants and algae) have chloroplasts.", "Absorbe luz y la usa para fabricar azúcar por fotosíntesis. Solo algunos eucariotas (plantas y algas) tienen cloroplastos."],
      "Vacuole": ["A large space full of cell sap. It pushes against the wall and keeps the cell firm.", "Un gran espacio lleno de savia. Empuja contra la pared y mantiene firme la célula."],
      "Nucleus": ["A plant cell is still a eukaryote: its DNA is inside a nucleus.", "Una célula vegetal sigue siendo eucariota: su ADN está dentro de un núcleo."],
    },
    summary: ["Plant cells are eukaryotes with extra parts: a cellulose wall, chloroplasts and a large vacuole.", "Las células vegetales son eucariotas con partes extra: pared de celulosa, cloroplastos y una gran vacuola."] },
  { i: 5, color: "#6eebf4", name: ["Amoeba", "Ameba"], group: "euk", need: ["Nucleus", "Food vacuole"],
    teaser: ["One cell, but a eukaryote.", "Una sola célula, pero eucariota."],
    parts: {
      "Nucleus": ["An amoeba is ONE cell, yet it has a nucleus. Being single-celled does not make something a prokaryote.", "Una ameba es UNA sola célula, pero tiene núcleo. Ser unicelular no hace procariota a un ser vivo."],
      "Pseudopodium": ["A flowing extension of the cell. Two of them wrap round a food particle and trap it.", "Una prolongación fluida de la célula. Dos de ellas rodean una partícula de alimento y la atrapan."],
      "Food": ["A food particle. The amoeba will surround it and take it into the cell.", "Una partícula de alimento. La ameba la rodeará y la meterá en la célula."],
      "Food vacuole": ["A bubble of membrane that holds the trapped food while it is digested.", "Una burbuja de membrana que guarda el alimento atrapado mientras se digiere."],
      "Cell membrane": ["The membrane that closes round the food and forms the food vacuole.", "La membrana que se cierra alrededor del alimento y forma la vacuola alimenticia."],
    },
    alias: { "Food": "Food vacuole", "Pseudopodium": "Cell membrane" },
    summary: ["Single-celled organisms can be eukaryotes: look for the nucleus.", "Los organismos unicelulares pueden ser eucariotas: busca el núcleo."] },
  { i: 6, color: "#b4ef6a", name: ["Euglena", "Euglena"], group: "euk", need: ["Nucleus", "Flagellum", "Chloroplast"],
    teaser: ["Swims like a bacterium, but has a nucleus.", "Nada como una bacteria, pero tiene núcleo."],
    parts: {
      "Nucleus": ["Euglena has a nucleus, so it is a eukaryote, even though it swims with a flagellum just like some bacteria.", "Euglena tiene núcleo, así que es eucariota, aunque nade con un flagelo igual que algunas bacterias."],
      "Chloroplast": ["Captures light for photosynthesis, so Euglena can make its own food like a plant.", "Capta la luz para la fotosíntesis, así que Euglena fabrica su comida como una planta."],
      "Eyespot": ["A light-sensing spot that helps the cell swim towards light.", "Una mancha sensible a la luz que ayuda a la célula a nadar hacia ella."],
      "Flagellum": ["A whip-like tail used to swim. Bacteria and Euglena both have flagella: a flagellum cannot tell you the group.", "Una cola en forma de látigo para nadar. Las bacterias y Euglena tienen flagelos: un flagelo no te dice el grupo."],
    },
    summary: ["A flagellum is shared by both groups. The nucleus is what decides.", "Ambos grupos comparten el flagelo. Lo que decide es el núcleo."] },
];

/* ---- scene 8: the class challenge (pure choice, no dots) ---- */
export const CHALLENGE = { q: ["Are plant and animal cells prokaryotic or eukaryotic?", "¿Las células vegetales y animales son procariotas o eucariotas?"],
  opts: [["Prokaryotic: they are small and simple", "Procariotas: son pequeñas y sencillas"], ["Eukaryotic: they have a nucleus", "Eucariotas: tienen núcleo"], ["Prokaryotic: they contain DNA", "Procariotas: contienen ADN"]], ans: 1,
  right: ["Both are eukaryotic. The purple ring marks the nucleus in each.", "Ambas son eucariotas. El anillo morado marca el núcleo de cada una."],
  wrong: ["Not quite. DNA is in both groups, and plant and animal cells are not small or simple. Look for the membrane around the DNA: that is a nucleus.", "No exactamente. El ADN está en los dos grupos y las células vegetales y animales no son pequeñas ni sencillas. Busca la membrana alrededor del ADN: eso es un núcleo."] };

/* ---- Specimen Lab: eight specimens, four real photos and four artwork drawings ---- */
// dna: where the DNA stain lights up. kind "nucleus" (double ring) or "nucleoid" (loose cloud). x,y,r are fractions of the picture.
export const SPECIMENS = [
  { id: "ecoli", group: "pro", img: "photos/ecoli.jpg", cred: "ecoli",
    name: ["E. coli (gut bacterium)", "E. coli (bacteria intestinal)"],
    size: ["About 2 µm long and 1 µm wide", "Unos 2 µm de largo y 1 µm de ancho"], wall: ["Yes: a cell wall (not cellulose)", "Sí: pared celular (no de celulosa)"],
    move: ["Some strains swim using flagella", "Algunas cepas nadan con flagelos"], organ: ["No membrane-bound organelles: no nucleus, no mitochondria", "Sin orgánulos con membrana: ni núcleo ni mitocondrias"],
    dna: { kind: "nucleoid", x: .33, y: .32, r: .17, text: ["The stain spreads through the cell centre. Nothing surrounds the DNA: a nucleoid.", "La tinción se extiende por el centro. Nada rodea el ADN: un nucleoide."] },
    why: ["No nucleus, DNA loose in the cell: a PROKARYOTE.", "Sin núcleo y con ADN suelto: un PROCARIOTA."],
    proof: { prompt: ["This electron micrograph has a scale bar. Tap it. (It stands for 1 µm.)", "Esta micrografía electrónica tiene una barra de escala. Tócala. (Representa 1 µm.)"], x: .93, y: .89, r: .09, note: ["That bar is 1 µm. The rods are about two bars long, around 2 µm.", "Esa barra mide 1 µm. Los bastoncillos miden como dos barras, unos 2 µm."] } },
  { id: "cheek", group: "euk", img: "photos/cheek.jpg", cred: "cheek",
    name: ["Human cheek cell", "Célula de la mejilla humana"],
    size: ["About 60 µm across", "Unos 60 µm de ancho"], wall: ["No cell wall", "Sin pared celular"],
    move: ["Does not swim", "No nada"], organ: ["Nucleus, mitochondria and other membrane-bound organelles", "Núcleo, mitocondrias y otros orgánulos con membrana"],
    dna: { kind: "nucleus", x: .508, y: .44, r: .035, text: ["The stain gathers inside a round compartment with a double membrane: a nucleus.", "La tinción se junta dentro de un compartimento redondo con doble membrana: un núcleo."] },
    why: ["DNA inside a nucleus: a EUKARYOTE (an animal cell).", "ADN dentro de un núcleo: un EUCARIOTA (una célula animal)."],
    proof: { prompt: ["Tap the nucleus in this real cheek cell (stained blue-purple).", "Toca el núcleo de esta célula real de la mejilla (teñido de azul-morado)."], x: .508, y: .44, r: .055, note: ["Yes: the small dark dot is the nucleus.", "Sí: el pequeño punto oscuro es el núcleo."] } },
  { id: "onion", group: "euk", img: "photos/onion.jpg", cred: "onion",
    name: ["Onion skin cell", "Célula de piel de cebolla"],
    size: ["About 100-250 µm long", "Unos 100-250 µm de largo"], wall: ["Yes: a cellulose cell wall", "Sí: pared de celulosa"],
    move: ["Does not swim", "No nada"], organ: ["Nucleus, vacuole and other membrane-bound organelles", "Núcleo, vacuola y otros orgánulos con membrana"],
    dna: { kind: "nucleus", x: .62, y: .7, r: .06, text: ["The stain collects in a nucleus pushed to the edge of the cell by the big vacuole.", "La tinción se junta en un núcleo empujado al borde por la gran vacuola."] },
    why: ["Cell wall AND a nucleus: a EUKARYOTE (a plant cell). The wall alone proves nothing.", "Pared Y núcleo: un EUCARIOTA (célula vegetal). La pared sola no demuestra nada."],
    proof: { prompt: ["Tap a cell wall between two onion cells.", "Toca una pared celular entre dos células de cebolla."], x: .3, y: .3, r: .08, note: ["Yes: the dark double line is the wall shared by two neighbouring cells.", "Sí: la doble línea oscura es la pared compartida por dos células vecinas."] } },
  { id: "anabaena", group: "pro", img: "photos/anabaena.jpg", cred: "anabaena",
    name: ["Anabaena (a cyanobacterium)", "Anabaena (una cianobacteria)"],
    size: ["Each cell about 4-8 µm", "Cada célula mide unos 4-8 µm"], wall: ["Yes: a cell wall", "Sí: pared celular"],
    move: ["Drifts in chains of cells", "Flota en cadenas de células"], organ: ["Has chlorophyll but no nucleus and no chloroplasts", "Tiene clorofila pero no núcleo ni cloroplastos"],
    dna: { kind: "nucleoid", x: .55, y: .47, r: .2, text: ["DNA is spread through each cell with no membrane around it. It photosynthesises without chloroplasts.", "El ADN se reparte por cada célula sin membrana. Hace fotosíntesis sin cloroplastos."] },
    why: ["It makes food with light, but its DNA is not in a nucleus: a PROKARYOTE. Photosynthesis does not decide the group.", "Fabrica alimento con luz, pero su ADN no está en un núcleo: un PROCARIOTA. La fotosíntesis no decide el grupo."],
    proof: { prompt: ["Tap one chain of cells. How many separate cells can you count in a chain?", "Toca una cadena de células. ¿Cuántas células separadas cuentas en una cadena?"], x: .55, y: .47, r: .2, note: ["Each bead in the chain is one cell. A chain is many single prokaryotic cells joined end to end.", "Cada cuenta de la cadena es una célula. Una cadena son muchas células procariotas unidas."] } },
  { id: "amoeba", group: "euk", art: 5, name: ["Amoeba", "Ameba"],
    size: ["About 300-600 µm", "Unos 300-600 µm"], wall: ["No cell wall", "Sin pared celular"],
    move: ["Crawls using pseudopodia", "Se arrastra con pseudópodos"], organ: ["Nucleus, mitochondria, food vacuoles", "Núcleo, mitocondrias, vacuolas alimenticias"],
    dna: { kind: "nucleus", x: .40, y: .5, r: .09, text: ["The stain is held inside a nucleus, even though the whole organism is one cell.", "La tinción queda dentro de un núcleo, aunque todo el organismo sea una célula."] },
    why: ["One cell, but DNA inside a nucleus: a EUKARYOTE.", "Una célula, pero con ADN en un núcleo: un EUCARIOTA."] },
  { id: "euglena", group: "euk", art: 6, name: ["Euglena", "Euglena"],
    size: ["About 50-100 µm", "Unos 50-100 µm"], wall: ["No cell wall (a flexible skin)", "Sin pared (una piel flexible)"],
    move: ["Swims using a flagellum", "Nada con un flagelo"], organ: ["Nucleus, chloroplasts, mitochondria", "Núcleo, cloroplastos, mitocondrias"],
    dna: { kind: "nucleus", x: .5, y: .5, r: .08, text: ["The stain sits inside a purple-ringed nucleus between the chloroplasts.", "La tinción está dentro de un núcleo con anillo morado entre los cloroplastos."] },
    why: ["A flagellum and chloroplasts, but the DNA is in a nucleus: a EUKARYOTE.", "Flagelo y cloroplastos, pero el ADN está en un núcleo: un EUCARIOTA."] },
  { id: "animal", group: "euk", art: 3, name: ["Animal cell (model)", "Célula animal (modelo)"],
    size: ["Typically 10-30 µm", "Normalmente 10-30 µm"], wall: ["No cell wall", "Sin pared celular"],
    move: ["Depends on the cell", "Depende de la célula"], organ: ["Nucleus, mitochondria and more", "Núcleo, mitocondrias y más"],
    dna: { kind: "nucleus", x: .445, y: .43, r: .14, text: ["The stain is wrapped inside the purple-ringed nucleus.", "La tinción está envuelta dentro del núcleo de anillo morado."] },
    why: ["DNA in a nucleus: a EUKARYOTE.", "ADN en un núcleo: un EUCARIOTA."] },
  { id: "bacterium", group: "pro", art: 1, name: ["Bacterium (model)", "Bacteria (modelo)"],
    size: ["Typically 1-5 µm", "Normalmente 1-5 µm"], wall: ["Yes: a cell wall", "Sí: pared celular"],
    move: ["Swims with a flagellum", "Nada con un flagelo"], organ: ["No membrane-bound organelles", "Sin orgánulos con membrana"],
    dna: { kind: "nucleoid", x: .43, y: .5, r: .12, text: ["The stain shows a loose loop in the middle, with no membrane around it.", "La tinción muestra un bucle suelto en el centro, sin membrana alrededor."] },
    why: ["Loose DNA in a nucleoid, no nucleus: a PROKARYOTE (it also has a flagellum, but so does Euglena).", "ADN suelto en un nucleoide, sin núcleo: un PROCARIOTA (tiene flagelo, pero Euglena también)."] },
];
export const SCAN = {
  dna: { icon: "🧬", name: ["DNA stain", "Tinción de ADN"] },
  size: { icon: "📏", name: ["Size gauge", "Medidor de tamaño"] },
  wall: { icon: "🧱", name: ["Wall check", "Revisión de pared"] },
  move: { icon: "🏊", name: ["Movement check", "Revisión de movimiento"] },
  organ: { icon: "🏭", name: ["Organelle scan", "Escáner de orgánulos"] },
};

/* ---- Crisis Control: tap the part that fixes the problem ---- */
export const CRISES = [
  { scene: 3, key: "Mitochondrion", prob: ["A marathon runner's muscle cell has run out of energy. Which part releases energy from food?", "A una célula muscular de un maratoniano se le ha acabado la energía. ¿Qué parte libera energía de los alimentos?"],
    fix: ["Mitochondria release energy by aerobic respiration. Active cells have many.", "Las mitocondrias liberan energía por respiración aeróbica. Las células activas tienen muchas."] },
  { scene: 4, key: "Chloroplast", prob: ["It is a sunny day but this leaf cell cannot make sugar. Which part absorbs the light?", "Es un día soleado pero esta célula de hoja no puede fabricar azúcar. ¿Qué parte absorbe la luz?"],
    fix: ["Chloroplasts absorb light for photosynthesis. Animal cells and bacteria do not have them.", "Los cloroplastos absorben luz para la fotosíntesis. Las células animales y las bacterias no los tienen."] },
  { scene: 4, key: "Vacuole", prob: ["In a drought this plant cell is going floppy. Which large sap-filled space normally keeps it firm?", "En una sequía esta célula vegetal se está quedando blanda. ¿Qué gran espacio lleno de savia suele mantenerla firme?"],
    fix: ["The vacuole fills with sap and pushes on the cell wall, keeping the cell firm.", "La vacuola se llena de savia y empuja la pared celular, manteniendo firme la célula."] },
  { scene: 1, key: "Flagellum", prob: ["This bacterium cannot swim towards its food. Which part spins to push it along?", "Esta bacteria no puede nadar hacia su alimento. ¿Qué parte gira para empujarla?"],
    fix: ["The flagellum rotates like a propeller.", "El flagelo gira como una hélice."] },
  { scene: 1, key: "Nucleoid", prob: ["This bacterium needs the instructions to build a new protein. Where is its main DNA loop?", "Esta bacteria necesita las instrucciones para fabricar una proteína nueva. ¿Dónde está su bucle principal de ADN?"],
    fix: ["The main DNA lies in the nucleoid, loose in the cytoplasm with no membrane around it.", "El ADN principal está en el nucleoide, suelto en el citoplasma y sin membrana."] },
  { scene: 2, key: "Pore", prob: ["A copy of a gene must reach the ribosomes, but the DNA must stay inside the nucleus. Which structure is the gateway?", "Una copia de un gen debe llegar a los ribosomas, pero el ADN debe quedarse en el núcleo. ¿Qué estructura es la puerta?"],
    fix: ["Messenger RNA leaves through nuclear pores; the DNA stays protected inside.", "El ARN mensajero sale por los poros nucleares; el ADN queda protegido dentro."] },
];

/* ---- 3D Cell Dive missions ---- */
export const DIVE = {
  pro: { name: ["Bacterium (prokaryote)", "Bacteria (procariota)"], parts: { nucleoid: ["Nucleoid", "Nucleoide"], plasmid: ["Plasmid", "Plásmido"], flagellum: ["Flagellum", "Flagelo"], wall: ["Cell wall", "Pared celular"], ribosome: ["Ribosomes", "Ribosomas"] } },
  ani: { name: ["Animal cell (eukaryote)", "Célula animal (eucariota)"], parts: { nucleus: ["Nucleus", "Núcleo"], mito: ["Mitochondrion", "Mitocondria"], membrane: ["Cell membrane", "Membrana celular"], er: ["Endoplasmic reticulum", "Retículo endoplasmático"], ribosome: ["Ribosomes", "Ribosomas"] } },
  pla: { name: ["Plant cell (eukaryote)", "Célula vegetal (eucariota)"], parts: { chloroplast: ["Chloroplast", "Cloroplasto"], wall: ["Cell wall", "Pared celular"], vacuole: ["Vacuole", "Vacuola"], nucleus: ["Nucleus", "Núcleo"], mito: ["Mitochondrion", "Mitocondria"] } },
};
export const MISSIONS = [
  { cell: "pro", part: "nucleoid", q: ["Find the loop of DNA that floats freely with NO membrane around it.", "Encuentra el bucle de ADN que flota libre SIN membrana alrededor."], fact: ["The nucleoid: the DNA of a prokaryote lies loose in the cytoplasm.", "El nucleoide: el ADN de un procariota está suelto en el citoplasma."] },
  { cell: "pro", part: "flagellum", q: ["Find the whip-like tail that spins to make the cell swim.", "Encuentra la cola en forma de látigo que gira para que la célula nade."], fact: ["The flagellum rotates like a propeller.", "El flagelo gira como una hélice."] },
  { cell: "pro", part: "plasmid", q: ["Find the small extra rings of DNA that bacteria can pass to each other.", "Encuentra los pequeños anillos extra de ADN que las bacterias pueden pasarse."], fact: ["Plasmids carry extra genes, for example for antibiotic resistance.", "Los plásmidos llevan genes extra, por ejemplo de resistencia a antibióticos."] },
  { cell: "ani", part: "nucleus", q: ["Find the compartment with a double membrane that holds most of the DNA.", "Encuentra el compartimento de doble membrana que guarda casi todo el ADN."], fact: ["The nucleus: DNA enclosed by a membrane is what makes a eukaryote.", "El núcleo: el ADN rodeado de membrana es lo que hace a un eucariota."] },
  { cell: "ani", part: "mito", q: ["Find a bean-shaped part that releases energy from food by aerobic respiration.", "Encuentra una parte con forma de judía que libera energía de los alimentos por respiración aeróbica."], fact: ["Mitochondria: found in eukaryotes, never in bacteria.", "Mitocondrias: están en los eucariotas, nunca en las bacterias."] },
  { cell: "ani", part: "membrane", q: ["Find the thin outer boundary that controls what enters and leaves the cell.", "Encuentra el límite exterior fino que controla lo que entra y sale de la célula."], fact: ["The cell membrane surrounds every cell, prokaryote or eukaryote.", "La membrana celular rodea a todas las células, procariotas o eucariotas."] },
  { cell: "pla", part: "chloroplast", q: ["Find a green disc that absorbs light for photosynthesis.", "Encuentra un disco verde que absorbe luz para la fotosíntesis."], fact: ["Chloroplasts: only in plant and algal cells.", "Cloroplastos: solo en células de plantas y algas."] },
  { cell: "pla", part: "wall", q: ["Find the rigid layer outside the membrane that supports the cell.", "Encuentra la capa rígida fuera de la membrana que sostiene la célula."], fact: ["The cellulose cell wall. Bacteria have walls too, so a wall does not decide the group.", "La pared de celulosa. Las bacterias también tienen pared, así que no decide el grupo."] },
  { cell: "pla", part: "vacuole", q: ["Find the large sap-filled space that keeps the cell firm.", "Encuentra el gran espacio lleno de savia que mantiene firme la célula."], fact: ["The vacuole presses on the wall and keeps the cell firm.", "La vacuola presiona la pared y mantiene firme la célula."] },
];

/* ---- Scale Lab (sizes in micrometres, rounded teaching values) ---- */
export const BACT_UM = 2;
export const SCALE_CELLS = [
  { id: "cheek", um: 30, color: "#8fceff", name: ["Animal cell", "Célula animal"], note: ["a typical animal cell, about 30 µm", "una célula animal típica, unos 30 µm"] },
  { id: "euglena", um: 60, color: "#b4ef6a", name: ["Euglena", "Euglena"], note: ["Euglena, about 60 µm", "Euglena, unos 60 µm"] },
  { id: "plant", um: 100, color: "#b1ec7d", name: ["Plant cell", "Célula vegetal"], note: ["a typical plant cell, about 100 µm", "una célula vegetal típica, unos 100 µm"] },
];

/* ---- real photographs (Wikimedia Commons, licences checked on each file page) ---- */
export const PHOTO_CREDITS = {
  ecoli: { who: "Eric Erbe and Christopher Pooley, USDA ARS", lic: "Public domain", page: "https://commons.wikimedia.org/wiki/File:E_coli_at_10000x.jpg" },
  cheek: { who: "Kyreb", lic: "CC0", page: "https://commons.wikimedia.org/wiki/File:Human_cheek_cells_from_science_class.jpg", licUrl: "https://creativecommons.org/publicdomain/zero/1.0/" },
  onion: { who: "loganrickert", lic: "CC BY 2.0", page: "https://commons.wikimedia.org/wiki/File:Onion_Epidermis_Cells_W.M._40x_-_132.jpg", licUrl: "https://creativecommons.org/licenses/by/2.0" },
  anabaena: { who: "Bwiltz", lic: "CC BY-SA 4.0", page: "https://commons.wikimedia.org/wiki/File:Anabaena2.jpg", licUrl: "https://creativecommons.org/licenses/by-sa/4.0" },
};
