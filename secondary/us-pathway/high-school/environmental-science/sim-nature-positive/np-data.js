/* Nature Positive - scenario data: every number here is a simplified teaching value, not an ecological constant.
   Text is stored as [English, Spanish]. */
export const N = 28;                       // 28 x 28 parcels, 1 parcel = 1 hectare
export const YEARS = 50;
export const SEED = 20261230;

/* Parcel types */
export const T = { ANCIENT: 0, NATIVE: 1, MANAGED: 2, PLANT: 3, MEADOW: 4, WETMEADOW: 5, WETLAND: 6, RIVER: 7, FARM: 8, BARE: 9, QUARRY: 10, URBAN: 11 };
export const TYPE = [
  { n: ["Ancient native forest", "Bosque nativo antiguo"], v: 1.0, i: ["Centuries old, full of dead wood and hollows. Irreplaceable: nothing you plant today can replace it within 50 years. You may protect it but never clear it.", "Tiene siglos y está lleno de madera muerta y huecos. Irremplazable: nada que plantes hoy lo sustituye en 50 años. Puedes protegerlo, nunca talarlo."] },
  { n: ["Native woodland", "Bosque nativo"], v: 0.85, i: ["Local tree species growing naturally. Its value rises as the trees mature: young woodland is worth much less than old.", "Especies locales que crecen de forma natural. Su valor sube al madurar: un bosque joven vale mucho menos que uno viejo."] },
  { n: ["Managed woodland", "Bosque gestionado"], v: 0.4, i: ["Woodland where you harvest mature trees and regrow them. A renewable resource if you do not take more than grows.", "Bosque donde se talan árboles maduros y se regeneran. Es renovable si no tomas más de lo que crece."] },
  { n: ["Timber plantation", "Plantación maderera"], v: 0.18, i: ["Rows of one species grown for wood. Useful, but a plantation is not a forest ecosystem.", "Filas de una sola especie para madera. Útil, pero una plantación no es un ecosistema forestal."] },
  { n: ["Species-rich meadow", "Pradera rica en especies"], v: 0.65, i: ["Open grassland is habitat too. Some butterflies need it, so planting forest everywhere would harm them.", "El prado abierto también es hábitat. Algunas mariposas lo necesitan: plantar bosque en todas partes las dañaría."] },
  { n: ["Wet meadow", "Pradera húmeda"], v: 0.8, i: ["Damp flower-rich grassland, home of the marsh fritillary butterfly and a filter for water.", "Pradera húmeda llena de flores, hogar de la mariposa doncella y filtro del agua."] },
  { n: ["Wetland", "Humedal"], v: 0.95, i: ["Reeds and pools that soak up floods, clean water and shelter wildlife. The oldest wetland core is irreplaceable.", "Juncos y charcas que absorben crecidas, limpian el agua y refugian fauna. El núcleo más antiguo es irremplazable."] },
  { n: ["River", "Río"], v: 0.9, i: ["Water flows downstream (south). Farms, mines and buildings pollute it; natural banks clean it.", "El agua fluye río abajo (al sur). Granjas, minas y edificios la contaminan; las orillas naturales la limpian."] },
  { n: ["Farmed field", "Campo de cultivo"], v: 0.08, i: ["Grows food, but little wild life lives in it and runoff can reach the river.", "Produce alimentos, pero apenas vive fauna en él y sus vertidos pueden llegar al río."] },
  { n: ["Degraded land", "Suelo degradado"], v: 0.05, i: ["Over-grazed, drained or stripped ground. The best place to restore nature.", "Suelo sobrepastoreado, drenado o desnudo. El mejor lugar para restaurar."] },
  { n: ["Exhausted or worked site", "Explotación"], v: 0.02, i: ["A quarry, clay pit or mine. Minerals are finite. Restoring it takes many years and never fully returns what was lost.", "Cantera, arcillera o mina. Los minerales son finitos. Restaurarla lleva años y nunca devuelve todo lo perdido."] },
  { n: ["Built-up land", "Suelo construido"], v: 0.0, i: ["Buildings and yards.", "Edificios y patios."] },
];

export const GOODS = [
  { id: "food", n: ["Food", "Comida"], price: 4, ic: "wheat" },
  { id: "timber", n: ["Timber", "Madera"], price: 4, ic: "log" },
  { id: "planks", n: ["Planks", "Tablas"], price: 12, ic: "plank" },
  { id: "stone", n: ["Stone", "Piedra"], price: 5, ic: "stone" },
  { id: "clay", n: ["Clay", "Arcilla"], price: 4, ic: "clay" },
  { id: "bricks", n: ["Bricks", "Ladrillos"], price: 14, ic: "brick" },
  { id: "ore", n: ["Iron ore", "Mineral de hierro"], price: 7, ic: "ore" },
  { id: "tools", n: ["Tools", "Herramientas"], price: 26, ic: "tool" },
];

/* Buildings: cost {cash, goods}, workers, upkeep $/year, in->out per staffed year */
export const B = {
  hall:    { n: ["Town hall", "Ayuntamiento"], w: 0, up: 0, cost: { cash: 0 }, i: ["The heart of your town. Roads start here.", "El corazón del pueblo. De aquí salen los caminos."], unbuild: true, hidden: true },
  house:   { n: ["Cottage", "Casa"], w: 0, up: 2, cost: { cash: 40, planks: 4 }, cap: 5, cat: "town", i: ["Homes for 5 people. Without homes nobody new arrives.", "Hogar para 5 personas. Sin casas no llega nadie."] },
  farm:    { n: ["Farm", "Granja"], w: 2, up: 4, cost: { cash: 60, planks: 2 }, out: { food: 16 }, cat: "food", on: "fertile", i: ["Grows food on fertile soil. Next to water it grows more. Runoff pollutes the river unless there is a natural buffer.", "Produce comida en suelo fértil. Junto al agua rinde más. Sus vertidos contaminan el río si no hay franja natural."] },
  forester:{ n: ["Forester's lodge", "Cabaña forestal"], w: 2, up: 4, cost: { cash: 70, planks: 2 }, cat: "materials", out: { timber: 12 }, i: ["Fells mature trees within 5 parcels from managed woodland or plantations only, then replants more than it took. Young trees give nothing.", "Tala árboles maduros a 5 parcelas, solo de bosque gestionado o plantación, y replanta más de lo que toma. Los jóvenes no dan nada."] },
  sawmill: { n: ["Sawmill", "Aserradero"], w: 2, up: 6, cost: { cash: 110, timber: 8, stone: 4 }, inp: { timber: 8 }, out: { planks: 6 }, cat: "industry", i: ["Turns cheap timber into valuable planks.", "Convierte madera barata en tablas valiosas."] },
  quarry:  { n: ["Quarry", "Cantera"], w: 2, up: 6, cost: { cash: 90, planks: 4 }, out: { stone: 9 }, cat: "materials", on: "stone", i: ["Digs stone from a finite deposit. Damages the land.", "Extrae piedra de un yacimiento finito. Daña el terreno."] },
  claypit: { n: ["Clay pit", "Arcillera"], w: 2, up: 5, cost: { cash: 80, planks: 3 }, out: { clay: 9 }, cat: "materials", on: "clay", i: ["Digs clay from a finite deposit near the river.", "Extrae arcilla de un yacimiento finito junto al río."] },
  brick:   { n: ["Brickworks", "Ladrillera"], w: 2, up: 8, cost: { cash: 150, planks: 6, stone: 8 }, inp: { clay: 8, timber: 3 }, out: { bricks: 6 }, cat: "industry", i: ["Fires clay into bricks using timber as fuel.", "Cuece arcilla en ladrillos usando madera como combustible."] },
  mine:    { n: ["Iron mine", "Mina de hierro"], w: 3, up: 10, cost: { cash: 160, planks: 8, stone: 6 }, out: { ore: 7 }, cat: "materials", on: "ore", i: ["Mines finite iron ore. Heavy impact on water and land.", "Extrae mineral de hierro finito. Gran impacto en agua y terreno."] },
  smithy:  { n: ["Smithy", "Herrería"], w: 2, up: 8, cost: { cash: 140, planks: 6, bricks: 4 }, inp: { ore: 4, timber: 2 }, out: { tools: 3 }, cat: "industry", i: ["Makes tools. Every tool in stock makes workplaces produce more.", "Fabrica herramientas. Con herramientas en almacén, los talleres producen más."] },
  market:  { n: ["Market", "Mercado"], w: 1, up: 6, cost: { cash: 120, planks: 6 }, cat: "town", i: ["Lets you sell far more goods each year. Without it demand is small.", "Permite vender mucho más cada año. Sin él hay poca demanda."] },
  store:   { n: ["Storehouse", "Almacén"], w: 0, up: 3, cost: { cash: 80, planks: 4 }, cat: "town", i: ["Raises how much of each good you can keep.", "Aumenta cuánto puedes guardar de cada recurso."] },
  school:  { n: ["School and clinic", "Escuela y clínica"], w: 2, up: 10, cost: { cash: 140, planks: 6, bricks: 6 }, cat: "services", i: ["Keeps people healthy and content.", "Mantiene a la gente sana y contenta."] },
  nursery: { n: ["Native nursery", "Vivero nativo"], w: 1, up: 6, cost: { cash: 90, planks: 4 }, cat: "nature", i: ["Grows local seedlings: restoration is cheaper and takes hold faster.", "Cría plantones locales: restaurar cuesta menos y prende antes."] },
  reedbed: { n: ["Reed-bed filter", "Filtro de juncos"], w: 1, up: 4, cost: { cash: 90, stone: 6 }, cat: "nature", i: ["Cleans dirty water from farms and works within 4 parcels.", "Limpia el agua sucia de granjas y talleres a 4 parcelas."] },
  lodge:   { n: ["Nature lodge", "Centro de naturaleza"], w: 2, up: 8, cost: { cash: 160, planks: 8, bricks: 4 }, cat: "services", i: ["Visitors pay to see a thriving valley. The healthier the nature, the more it earns. Damaged nature earns nothing.", "Los visitantes pagan por ver un valle vivo. Cuanto más sana la naturaleza, más gana. Si está dañada, no gana nada."] },
};
export const BUILD_ORDER = ["house", "farm", "forester", "sawmill", "market", "store", "quarry", "claypit", "brick", "mine", "smithy", "school", "nursery", "reedbed", "lodge"];
export const CATS = [["food", ["Food", "Comida"]], ["materials", ["Materials", "Materiales"]], ["industry", ["Industry", "Industria"]], ["town", ["Trade and storage", "Comercio y almacén"]], ["services", ["Services", "Servicios"]], ["nature", ["Nature work", "Trabajo de naturaleza"]]];

/* Stewardship tools (map painting) */
export const ZONES = {
  protect:  { n: ["Protect reserve", "Reserva protegida"], cash: 8, i: ["AVOID harm. Rangers keep a natural parcel undisturbed. Costs a little each year.", "EVITAR daños. Guardas cuidan una parcela natural. Cuesta algo cada año."] },
  woodland: { n: ["Restore woodland", "Restaurar bosque"], cash: 14, care: 2, i: ["RESTORE native forest on degraded or farmed ground. It takes decades to become valuable.", "RESTAURAR bosque nativo en suelo degradado o cultivado. Tarda décadas en tener valor."] },
  wetland:  { n: ["Restore wetland", "Restaurar humedal"], cash: 22, care: 2, i: ["Re-wet low ground next to water. Cleans the river and softens floods.", "Rehumedecer terreno bajo junto al agua. Limpia el río y amortigua crecidas."] },
  meadow:   { n: ["Restore meadow", "Restaurar pradera"], cash: 10, care: 1, i: ["Sow native wildflowers. Open habitat matters too.", "Sembrar flores silvestres nativas. El hábitat abierto también importa."] },
  buffer:   { n: ["Riverbank buffer", "Franja de ribera"], cash: 9, care: 1, i: ["A strip of native plants beside water that traps runoff before it reaches the river.", "Franja de plantas nativas junto al agua que atrapa vertidos antes de que lleguen al río."] },
  managed:  { n: ["Set managed harvest", "Zona de tala sostenible"], cash: 4, i: ["Mark native or young woodland for careful harvest. It loses some wild value: choose young areas, never ancient forest.", "Marca bosque para tala cuidadosa. Pierde algo de valor silvestre: elige zonas jóvenes, nunca bosque antiguo."] },
  plant:    { n: ["Plant timber", "Plantar para madera"], cash: 12, care: 1, i: ["A plantation gives wood later but little wildlife value. It is not restoration.", "Una plantación da madera después pero poca vida silvestre. No es restauración."] },
  clear:    { n: ["Remove zone", "Quitar zona"], cash: 0, i: ["Cancel protection or restoration on a parcel.", "Cancela la protección o la restauración."] },
};

export const SPECIES = [
  { id: "otter", n: ["Eurasian otter", "Nutria euroasiática"], sci: "Lutra lutra", status: ["Near Threatened (IUCN)", "Casi amenazada (UICN)"], need: ["Clean, connected river and wetland away from disturbance.", "Río y humedal limpios y conectados, lejos de molestias."], unit: ["animals", "ejemplares"], threat: false },
  { id: "crayfish", n: ["White-clawed crayfish", "Cangrejo de río autóctono"], sci: "Austropotamobius pallipes", status: ["Endangered (IUCN)", "En peligro (UICN)"], need: ["Very clean water and natural banks. It is the river's warning light.", "Agua muy limpia y orillas naturales. Es la señal de alarma del río."], unit: ["adults", "adultos"], threat: true },
  { id: "fritillary", n: ["Marsh fritillary butterfly", "Mariposa doncella de la sucisa"], sci: "Euphydryas aurinia", status: ["Declining, protected in Europe", "En declive, protegida en Europa"], need: ["Connected wet meadows full of flowers. Planting forest on them destroys its home.", "Praderas húmedas conectadas y llenas de flores. Plantar bosque en ellas destruye su hogar."], unit: ["adults", "adultos"], threat: true },
  { id: "woodpecker", n: ["Lesser spotted woodpecker", "Pico menor"], sci: "Dryobates minor", status: ["Red-listed in parts of Europe", "En lista roja en partes de Europa"], need: ["Large patches of old native woodland with dead wood.", "Grandes manchas de bosque nativo viejo con madera muerta."], unit: ["birds", "aves"], threat: false },
];

/* The conservation hierarchy, shown on every build preview */
export const HIERARCHY = [
  ["Avoid", "Evitar", "Choose a site and route that miss important habitat.", "Elige un sitio y ruta que no toquen hábitat importante."],
  ["Minimise", "Minimizar", "Build compactly and share roads.", "Construye compacto y comparte caminos."],
  ["Restore", "Restaurar", "Bring damaged habitat back.", "Recupera hábitat dañado."],
  ["Compensate", "Compensar", "Only for losses that can truly be replaced, like for like. Never for irreplaceable habitat.", "Solo para pérdidas realmente reemplazables, iguales por iguales. Nunca para hábitat irremplazable."],
  ["Enhance", "Mejorar", "Add more nature than there was before.", "Añade más naturaleza de la que había."],
];

export const CHAPTERS = [
  { from: 0, to: 5, n: ["1. Founding", "1. Fundación"], intro: ["Feed everyone, house them, and do not lose the best places in the valley.", "Alimenta a todos, dales casa y no pierdas los mejores lugares del valle."], goals: [
    { id: "c1food", n: ["Grow more food than you eat", "Produce más comida de la que coméis"], t: (s) => s.last && s.last.made.food >= s.pop },
    { id: "c1prot", n: ["Protect 10 parcels", "Protege 10 parcelas"], t: (s) => s.counts.protected >= 10 },
    { id: "c1cash", n: ["Finish a year with a profit", "Termina un año con beneficios"], t: (s) => s.last && s.last.flow > 0 } ] },
  { from: 5, to: 15, n: ["2. Growing", "2. Crecimiento"], intro: ["Add value with production chains, and start restoring while it is cheap.", "Añade valor con cadenas de producción y empieza a restaurar cuanto antes."], goals: [
    { id: "c2saw", n: ["Make planks in a sawmill", "Fabrica tablas en un aserradero"], t: (s) => s.last && s.last.made.planks > 0 },
    { id: "c2buf", n: ["Plant 10 riverbank buffers", "Planta 10 franjas de ribera"], t: (s) => s.counts.buffer >= 10 },
    { id: "c2pop", n: ["Grow to 30 residents", "Llega a 30 habitantes"], t: (s) => s.pop >= 30 } ] },
  { from: 15, to: 30, n: ["3. Limits", "3. Límites"], intro: ["Deposits run down, markets change and the weather tests you.", "Los yacimientos se agotan, los mercados cambian y el clima te pone a prueba."], goals: [
    { id: "c3res", n: ["Restore 30 parcels", "Restaura 30 parcelas"], t: (s) => s.counts.restored >= 30 },
    { id: "c3water", n: ["River quality 70 or more", "Calidad del río 70 o más"], t: (s) => s.ix.water >= 70 },
    { id: "c3bal", n: ["40 residents, wellbeing 70", "40 habitantes, bienestar 70"], t: (s) => s.pop >= 40 && s.wellbeing >= 70 } ] },
  { from: 30, to: 45, n: ["4. Reconnect", "4. Reconectar"], intro: ["Join the fragments into one living network.", "Une los fragmentos en una red viva."], goals: [
    { id: "c4con", n: ["Connectivity 10 above Year 0", "Conectividad 10 sobre el año 0"], t: (s) => s.ix.connectivity >= s.baseline.connectivity + 10 },
    { id: "c4nat", n: ["Nature index 105", "Índice de naturaleza 105"], t: (s) => s.ix.nature >= 105 },
    { id: "c4work", n: ["Restore a worked-out site", "Restaura una explotación agotada"], t: (s) => s.counts.healedSite >= 1 } ] },
  { from: 45, to: 50, n: ["5. Legacy", "5. Legado"], intro: ["Close the gaps. Will the valley be Nature Positive?", "Cierra las brechas. ¿Será el valle Positivo para la Naturaleza?"], goals: [
    { id: "c5eco", n: ["Town finances healthy", "Finanzas sanas"], t: (s) => s.gates.economy.ok },
    { id: "c5com", n: ["Community thriving", "Comunidad próspera"], t: (s) => s.gates.community.ok },
    { id: "c5nat", n: ["Nature recovering", "Naturaleza en recuperación"], t: (s) => s.gates.nature.ok } ] },
];

export const EVENTS = {
  dry:     { n: ["Dry year", "Año seco"], why: ["Less rain: farms and young saplings suffer. Wetlands and natural banks hold water and soften it.", "Menos lluvia: sufren granjas y plantones. Los humedales y riberas guardan agua y lo suavizan."] },
  flood:   { n: ["River flood", "Crecida del río"], why: ["Heavy rain fills the river. Every natural parcel on the floodplain soaks water up. Buildings by the water are hit.", "La lluvia llena el río. Cada parcela natural de la llanura absorbe agua. Los edificios junto al río sufren."] },
  blight:  { n: ["Crop blight", "Plaga en cultivos"], why: ["Farms packed together spread disease fastest. Mixed land slows it.", "Las granjas juntas propagan la enfermedad. El paisaje variado la frena."] },
  boom:    { n: ["Market boom", "Auge del mercado"], why: ["Demand for planks and bricks rises for two years.", "Sube la demanda de tablas y ladrillos durante dos años."] },
  slump:   { n: ["Market slump", "Caída del mercado"], why: ["Prices fall for two years. Varied income protects you.", "Los precios bajan dos años. Ingresos variados te protegen."] },
  storm:   { n: ["Autumn storm", "Temporal de otoño"], why: ["Wind damages roofs: repairs cost money. Compact towns near woodland lose less.", "El viento daña tejados: reparar cuesta. Los pueblos compactos junto a bosque pierden menos."] },
  drybeetle:{ n: ["Bark beetle", "Escarabajo de la corteza"], why: ["Single-species plantations are very vulnerable to pests. Mixed native woodland resists.", "Las plantaciones de una sola especie son muy vulnerables. El bosque nativo mixto resiste."] },
};
