/* Nature Positive - council decisions, field notes, pond-sample animals and photo list.
   Text is [English, Spanish]. Effects use only the simulation state. */
import { N, T } from "./np-data.js?v=1";
import { nb4, around, refresh, idx } from "./np-sim.js?v=1";

const each = (s, pred, max, fn) => { let n = 0; for (let i = 0; i < N * N && n < max; i++) { const j = (i * 271) % (N * N); if (pred(s.tiles[j], j)) { fn(s.tiles[j], j); n++; } } return n; };
const money = (s, v) => { s.cash = Math.max(0, Math.round(s.cash + v)); };
const mood = (s, v) => { s.wellbeing = Math.max(0, Math.min(100, s.wellbeing + v)); };
const open = (k) => !k.b && !k.r;
const byRiver = (s, i) => nb4(i).some((j) => s.tiles[j].t === T.RIVER);

/* Each card: after = first year it can appear; opts: [label, explanation shown after choosing, effect, cost] */
export const DILEMMAS = [
  { id: "warehouse", after: 3, who: ["A trading company", "Una empresa comercial"], title: ["A warehouse on the marsh?", "¿Un almacén en el marjal?"],
    text: ["\"We will pay the town $260 to fill in part of the wetland for a warehouse. It is just a soggy field.\"", "«Pagaremos al pueblo 260 $ por rellenar parte del humedal y hacer un almacén. Solo es un campo encharcado.»"],
    opts: [
      { n: ["Accept the money", "Aceptar el dinero"], why: ["Money arrives once. The wetland's flood storage, water cleaning and wildlife are lost every year after that. That is spending natural capital as if it were income.", "El dinero llega una vez. El control de crecidas, la depuración y la fauna se pierden todos los años siguientes. Es gastar capital natural como si fuera un ingreso."], fx: (s) => { money(s, 260); each(s, (k) => k.t === T.WETLAND && !k.a && open(k) && !k.p, 6, (k) => { k.t = T.BARE; k.c = 0.2; k.m = 0; k.z = ""; }); } },
      { n: ["Offer a degraded site instead", "Ofrecer un terreno degradado"], why: ["Avoid comes first. Putting development on already damaged land earns something and loses almost no nature.", "Evitar va primero. Construir sobre suelo ya dañado genera ingresos sin perder casi naturaleza."], fx: (s) => { money(s, 120); each(s, (k) => k.t === T.BARE && open(k) && !k.z, 3, (k) => { k.t = T.URBAN; k.c = 0.3; }); } },
      { n: ["Say no", "Decir que no"], why: ["The wetland keeps working for free. Saying no protects nature, but it does not by itself restore any.", "El humedal sigue trabajando gratis. Negarse protege, pero por sí solo no restaura nada."], fx: () => {} },
    ] },
  { id: "offset", after: 6, who: ["A developer", "Un promotor"], title: ["\"We will plant twice as many trees\"", "«Plantaremos el doble de árboles»"],
    text: ["A developer wants to clear a piece of native woodland for a sawn-timber yard. In return they promise to plant double the area with fast conifers far away.", "Un promotor quiere talar un trozo de bosque nativo para un patio de maderas. A cambio promete plantar el doble de superficie con coníferas rápidas, lejos de aquí."],
    opts: [
      { n: ["Accept the offset", "Aceptar la compensación"], why: ["Not like for like. A young single-species plantation is not the same ecosystem, in the same place, at the same time. Species living in the old wood cannot wait 50 years somewhere else.", "No es igual por igual. Una plantación joven de una especie no es el mismo ecosistema, ni el mismo lugar, ni el mismo momento. Las especies del bosque viejo no pueden esperar 50 años en otra parte."], fx: (s) => { money(s, 200); each(s, (k) => k.t === T.NATIVE && open(k) && !k.p, 7, (k) => { k.t = T.BARE; k.c = 0.25; k.m = 0; k.z = ""; }); each(s, (k) => k.t === T.MEADOW && open(k) && !k.z && !k.p, 14, (k) => { k.t = T.PLANT; k.m = 0.05; k.c = 0.55; }); } },
      { n: ["Insist on avoiding the wood", "Exigir que no se toque el bosque"], why: ["The conservation hierarchy: avoid, then minimise, then restore, and only compensate for losses that can truly be replaced.", "La jerarquía de conservación: evitar, minimizar, restaurar y solo compensar lo que de verdad puede sustituirse."], fx: (s) => money(s, 30) },
    ] },
  { id: "beaver", after: 8, who: ["A local wildlife trust", "Una asociación naturalista local"], title: ["Bring back the beaver?", "¿Traer de vuelta al castor?"],
    text: ["Beavers once lived here. Their dams hold water and create wetland, but they also fell riverside trees and can flood a field.", "Antes vivían castores aquí. Sus presas retienen agua y crean humedal, pero también tumban árboles de ribera y pueden inundar algún campo."],
    opts: [
      { n: ["Reintroduce them, with a fund for farmers", "Reintroducirlos, con fondo para agricultores"], why: ["Restoring a species can restore processes: slower water, more wetland, less flooding downstream. Planning for the people affected is what makes it last.", "Recuperar una especie puede recuperar procesos: agua más lenta, más humedal, menos crecidas. Cuidar a las personas afectadas es lo que hace que dure."], cost: 110, fx: (s) => { money(s, -110); each(s, (k, i) => (k.t === T.MEADOW || k.t === T.BARE) && open(k) && byRiver(s, i), 7, (k) => { k.t = T.WETLAND; k.m = 0.3; k.c = 0.65; k.z = "wetland"; }); } },
      { n: ["Not now", "Ahora no"], why: ["A fair choice if the river and banks are not ready. Reintroductions fail when the habitat is still poor.", "Es razonable si el río y las orillas no están listos. Las reintroducciones fallan si el hábitat sigue pobre."], fx: () => {} },
    ] },
  { id: "spray", after: 10, who: ["The farmers", "Los agricultores"], title: ["Pests in the fields", "Plagas en los campos"],
    text: ["Insects are eating the crops. A strong broad-spectrum spray would clear them this week.", "Los insectos se comen los cultivos. Un insecticida potente de amplio espectro los eliminaría esta semana."],
    opts: [
      { n: ["Spray widely", "Fumigar todo"], why: ["It kills helpful insects too, including pollinators and the food of birds. Some washes into the river, where crayfish are very sensitive.", "También mata insectos útiles, polinizadores y el alimento de las aves. Parte llega al río, donde el cangrejo es muy sensible."], fx: (s) => { s.stock.food += 30; each(s, (k) => (k.t === T.WETMEADOW || k.t === T.MEADOW) && open(k) && !k.p, 30, (k) => { k.c = Math.max(0.3, k.c - 0.14); }); } },
      { n: ["Sow flower strips for natural predators", "Sembrar franjas de flores para depredadores"], why: ["Ladybirds, hoverflies and birds do the work. Slower, but it lasts and the river stays clean.", "Mariquitas, sírfidos y aves hacen el trabajo. Es más lento, pero dura y el río sigue limpio."], cost: 60, fx: (s) => { money(s, -60); each(s, (k) => k.t === T.MEADOW && open(k) && k.c < 0.85, 8, (k) => { k.c = Math.min(0.92, k.c + 0.1); k.z = "meadow"; }); } },
      { n: ["Accept some crop loss", "Asumir algo de pérdida"], why: ["Cheapest for nature and wallet, if you have food in store.", "Lo más barato para la naturaleza y el bolsillo, si hay reservas de comida."], fx: (s) => { s.stock.food = Math.round(s.stock.food * 0.7); } },
    ] },
  { id: "dredge", after: 13, who: ["An engineer", "Una ingeniera"], title: ["After the high water", "Tras la crecida"],
    text: ["\"Let us straighten and dredge the river so water leaves faster.\"", "«Enderecemos y dragaremos el río para que el agua salga más rápido.»"],
    opts: [
      { n: ["Dredge and straighten", "Dragar y enderezar"], why: ["Water rushes downstream faster, banks erode, and river life loses its stones and shelter. It often moves the flood to the next town.", "El agua corre más, las orillas se erosionan y la fauna pierde piedras y refugio. A menudo traslada la inundación al pueblo siguiente."], cost: 90, fx: (s) => { money(s, -90); each(s, (k, i) => (k.buf || k.t === T.WETMEADOW) && open(k) && byRiver(s, i), 12, (k) => { k.t = T.BARE; k.buf = 0; k.z = ""; k.c = 0.2; k.m = 0; }); } },
      { n: ["Give the river room with wet meadows", "Dar espacio al río con praderas húmedas"], why: ["Nature-based flood protection: the floodplain stores water, then lets it go slowly. It also helps wildlife.", "Protección natural contra crecidas: la llanura guarda agua y la suelta despacio. Además ayuda a la fauna."], cost: 120, fx: (s) => { money(s, -120); each(s, (k, i) => (k.t === T.BARE || k.t === T.MEADOW) && open(k) && !k.buf && byRiver(s, i), 10, (k) => { k.t = T.WETMEADOW; k.buf = 1; k.z = "buffer"; k.m = 0.1; k.c = 0.55; }); } },
      { n: ["Do nothing", "No hacer nada"], why: ["No cost today, but the risk stays.", "Hoy no cuesta nada, pero el riesgo sigue."], fx: () => {} },
    ] },
  { id: "deadwood", after: 15, who: ["The forester", "La guarda forestal"], title: ["All that dead wood", "Tanta madera muerta"],
    text: ["The ancient forest is full of fallen and standing dead trees. Selling them would earn $140.", "El bosque antiguo está lleno de árboles muertos, en pie y caídos. Venderlos daría 140 $."],
    opts: [
      { n: ["Tidy up and sell it", "Limpiar y venderla"], why: ["Dead wood is not waste. It feeds fungi and insects, and woodpeckers nest and feed in it. A tidy forest is a poorer forest.", "La madera muerta no es basura. Alimenta hongos e insectos, y los picos anidan y comen en ella. Un bosque ordenado es un bosque más pobre."], fx: (s) => { money(s, 140); each(s, (k) => k.t === T.ANCIENT, 60, (k) => { k.c = Math.max(0.4, k.c - 0.14); }); } },
      { n: ["Leave it where it falls", "Dejarla donde cae"], why: ["Old structure takes centuries to form. Leaving it is one of the cheapest conservation actions there is.", "Las estructuras viejas tardan siglos. Dejarla es una de las acciones de conservación más baratas."], fx: () => {} },
    ] },
  { id: "culvert", after: 17, who: ["A resident", "Un vecino"], title: ["Animals on the road", "Animales en el camino"],
    text: ["Carts keep hitting animals near the bridge. A wildlife ledge under the bridge and a hedge crossing would cost $80.", "Los carros atropellan animales junto al puente. Una repisa de paso bajo el puente y un seto cruzado cuestan 80 $."],
    opts: [
      { n: ["Build the wildlife crossings", "Construir los pasos de fauna"], why: ["Roads cut habitat into pieces. Crossings let animals move, find mates and recolonise: that is connectivity.", "Los caminos trocean el hábitat. Los pasos permiten moverse, encontrar pareja y recolonizar: eso es conectividad."], cost: 80, fx: (s) => { money(s, -80); each(s, (k, i) => (k.t === T.MEADOW || k.t === T.BARE) && open(k) && nb4(i).some((j) => s.tiles[j].r), 10, (k) => { k.t = T.NATIVE; k.m = 0.12; k.c = 0.6; k.z = "woodland"; }); mood(s, 2); } },
      { n: ["Put up a warning sign", "Poner una señal de aviso"], why: ["Better than nothing, but animals cannot read. The barrier remains.", "Mejor que nada, pero los animales no leen. La barrera sigue ahí."], cost: 10, fx: (s) => money(s, -10) },
    ] },
  { id: "carbon", after: 20, who: ["A carbon-credit broker", "Un intermediario de créditos de carbono"], title: ["Money for conifers", "Dinero por coníferas"],
    text: ["\"Cover your meadows with our fast-growing conifers. We pay $320 for the carbon.\"", "«Cubrid vuestras praderas con nuestras coníferas de crecimiento rápido. Pagamos 320 $ por el carbono.»"],
    opts: [
      { n: ["Plant the meadows", "Plantar las praderas"], why: ["Good intentions, wrong place. Species-rich meadows are habitat in their own right. A single-species plantation on top of them is a loss of nature, even if it stores carbon.", "Buena intención, mal lugar. Las praderas ricas son hábitat por derecho propio. Una plantación encima es pérdida de naturaleza, aunque guarde carbono."], fx: (s) => { money(s, 320); each(s, (k) => (k.t === T.MEADOW || k.t === T.WETMEADOW) && open(k) && !k.p && !k.z && !k.buf, 34, (k) => { k.t = T.PLANT; k.m = 0.05; k.c = 0.55; }); } },
      { n: ["Offer only degraded land", "Ofrecer solo suelo degradado"], why: ["Climate and nature can work together when trees go where nature was already lost, ideally with a native mix.", "Clima y naturaleza pueden ir juntos si los árboles van donde ya se había perdido naturaleza, mejor con mezcla nativa."], fx: (s) => { money(s, 90); each(s, (k) => k.t === T.BARE && open(k) && !k.z, 8, (k) => { k.t = T.NATIVE; k.m = 0.04; k.c = 0.4; k.z = "woodland"; }); } },
      { n: ["Decline", "Rechazar"], why: ["The meadows stay. You find income elsewhere.", "Las praderas se quedan. Buscarás ingresos en otra parte."], fx: () => {} },
    ] },
  { id: "crayfishplague", after: 23, who: ["A scientist", "Una científica"], title: ["An invader downstream", "Un invasor río abajo"],
    text: ["American signal crayfish, carrying a plague deadly to native crayfish, have been seen nearby. Boot and boat cleaning stations would cost $70.", "Se ha visto cerca el cangrejo señal americano, portador de una peste mortal para el autóctono. Puntos de limpieza de botas y barcas cuestan 70 $."],
    opts: [
      { n: ["Set up biosecurity", "Montar bioseguridad"], why: ["Invasive species are one of the five main causes of nature loss. Preventing arrival is far cheaper than removing them later.", "Las especies invasoras son una de las cinco grandes causas de pérdida de naturaleza. Prevenir es mucho más barato que eliminarlas después."], cost: 70, fx: (s) => money(s, -70) },
      { n: ["Wait and see", "Esperar a ver"], why: ["The plague travels on wet boots and kit. Once it arrives, native crayfish can disappear from a whole river.", "La peste viaja en botas y equipos mojados. Si llega, el cangrejo autóctono puede desaparecer de todo un río."], fx: (s) => { if (!s.extinct.includes("crayfish")) s.sp.crayfish.n = +(s.sp.crayfish.n * 0.6).toFixed(1); } },
    ] },
  { id: "energy", after: 26, who: ["The town council", "El concejo"], title: ["Power for the workshops", "Energía para los talleres"],
    text: ["Demand is growing. Where should the electricity come from?", "La demanda crece. ¿De dónde debe salir la electricidad?"],
    opts: [
      { n: ["A weir and turbine across the river", "Una presa y turbina en el río"], why: ["Renewable does not automatically mean harmless. A weir can block fish and otters and split the river into pieces.", "Renovable no significa inofensivo. Una presa puede cortar el paso a peces y nutrias y partir el río."], cost: 100, fx: (s) => { money(s, 140); each(s, (k, i) => (k.t === T.WETLAND || k.buf) && open(k) && !k.a, 14, (k) => { k.c = Math.max(0.2, k.c - 0.2); }); } },
      { n: ["Solar panels on existing roofs", "Paneles solares en tejados"], why: ["Uses land already built on: the best place for new infrastructure.", "Usa suelo ya construido: el mejor lugar para nuevas infraestructuras."], cost: 160, fx: (s) => { money(s, -160); mood(s, 6); } },
      { n: ["Burn more wood", "Quemar más leña"], why: ["Wood is only renewable if you take less than regrows.", "La leña solo es renovable si tomas menos de lo que vuelve a crecer."], fx: (s) => { s.stock.timber = Math.max(0, s.stock.timber - 30); } },
    ] },
  { id: "grazing", after: 29, who: ["A shepherd", "Un pastor"], title: ["Who keeps the meadows open?", "¿Quién mantiene las praderas?"],
    text: ["Without grazing or mowing, the meadows slowly fill with scrub and the butterflies lose their flowers.", "Sin pastoreo ni siega, las praderas se llenan de matorral y las mariposas pierden sus flores."],
    opts: [
      { n: ["Light cattle grazing in autumn", "Pastoreo ligero de vacas en otoño"], why: ["Some habitats need gentle management. Nature recovery is not always \"leave it alone\".", "Algunos hábitats necesitan una gestión suave. Recuperar no siempre es «dejarlo estar»."], cost: 40, fx: (s) => { money(s, -40); each(s, (k) => k.t === T.WETMEADOW && open(k), 60, (k) => { k.c = Math.min(0.95, k.c + 0.08); }); s.stock.food += 15; } },
      { n: ["Heavy grazing all year", "Pastoreo intenso todo el año"], why: ["Too much of a good thing: flowers are eaten before they seed and soil is trampled into the river.", "Demasiado de algo bueno: las flores no llegan a semillar y el suelo pisado acaba en el río."], fx: (s) => { money(s, 90); each(s, (k) => (k.t === T.WETMEADOW || k.t === T.MEADOW) && open(k) && !k.p, 40, (k) => { k.c = Math.max(0.25, k.c - 0.18); }); } },
      { n: ["Leave the meadows alone", "No tocar las praderas"], why: ["Scrub spreads and open-ground species decline.", "El matorral avanza y las especies de pradera retroceden."], fx: (s) => each(s, (k) => k.t === T.WETMEADOW && open(k) && !k.p, 20, (k) => { k.c = Math.max(0.35, k.c - 0.07); }) },
    ] },
  { id: "school", after: 32, who: ["The school", "La escuela"], title: ["A classroom outdoors", "Un aula al aire libre"],
    text: ["The school asks for a small community woodland and pond beside the houses.", "La escuela pide un pequeño bosque comunitario y una charca junto a las casas."],
    opts: [
      { n: ["Plant it together", "Plantarlo entre todos"], why: ["People protect what they know. Nature near homes improves wellbeing and builds support for conservation.", "Cuidamos lo que conocemos. La naturaleza cerca de casa mejora el bienestar y el apoyo a la conservación."], cost: 90, fx: (s) => { money(s, -90); mood(s, 10); each(s, (k, i) => (k.t === T.MEADOW || k.t === T.BARE) && open(k) && !k.f && around(i, 3).some((j) => s.tiles[j].b === "house"), 8, (k) => { k.t = T.NATIVE; k.m = 0.15; k.c = 0.65; k.z = "woodland"; }); } },
      { n: ["Build a car park instead", "Hacer un aparcamiento"], why: ["Convenient, but sealed ground stores no water and hosts no life.", "Cómodo, pero el suelo sellado no guarda agua ni alberga vida."], fx: (s) => { money(s, 40); each(s, (k, i) => k.t === T.MEADOW && open(k) && !k.p && around(i, 2).some((j) => s.tiles[j].b === "house"), 6, (k) => { k.t = T.URBAN; k.c = 0.2; }); } },
    ] },
  { id: "report", after: 37, who: ["An NGO visitor", "Una persona de una ONG"], title: ["\"Are you Nature Positive yet?\"", "«¿Ya sois Positivos para la Naturaleza?»"],
    text: ["A journalist wants to print that your town is Nature Positive because it has planted many trees.", "Un periodista quiere publicar que vuestro pueblo es Positivo para la Naturaleza porque ha plantado muchos árboles."],
    opts: [
      { n: ["Agree: trees prove it", "Aceptar: los árboles lo demuestran"], why: ["That would be greenwashing. Counting actions is not the same as measuring outcomes against a baseline.", "Eso sería lavado verde. Contar acciones no es lo mismo que medir resultados frente a una línea base."], fx: (s) => mood(s, -4) },
      { n: ["Show the baseline, the data and the gaps", "Mostrar la línea base, los datos y lo que falta"], why: ["Nature Positive is a measured outcome: more nature than at the baseline, honestly reported, including what is still declining.", "Positivo para la Naturaleza es un resultado medido: más naturaleza que en la línea base, contado con honestidad, incluido lo que aún declina."], fx: (s) => { money(s, 80); mood(s, 4); } },
    ] },
];

/* Field guide: ideas that unlock as they appear in play */
export const CONCEPTS = [
  { id: "np", n: ["Nature Positive", "Positivo para la Naturaleza"], t: ["A global goal: halt and reverse nature loss by 2030, measured against a 2020 baseline, and reach full recovery by 2050. It means more nature than before (more species, better and more connected ecosystems), not just less damage.", "Objetivo mundial: detener y revertir la pérdida de naturaleza para 2030, respecto a la línea base de 2020, y lograr la recuperación plena en 2050. Significa más naturaleza que antes (más especies, ecosistemas mejores y conectados), no solo menos daño."] },
  { id: "baseline", n: ["Baseline", "Línea base"], t: ["The measured starting point. Without it, nobody can show that anything got better.", "El punto de partida medido. Sin él, nadie puede demostrar que algo ha mejorado."] },
  { id: "capital", n: ["Natural capital", "Capital natural"], t: ["The stock of soil, water, forests and living things that keeps giving benefits. Live on the interest, not the capital.", "El conjunto de suelo, agua, bosques y seres vivos que sigue dando beneficios. Vive de los intereses, no del capital."] },
  { id: "renew", n: ["Renewable and non-renewable", "Renovable y no renovable"], t: ["Timber can regrow if you take less than grows. Stone, clay and ore in a deposit do not come back.", "La madera vuelve a crecer si tomas menos de lo que crece. La piedra, la arcilla y el mineral de un yacimiento no vuelven."] },
  { id: "capacity", n: ["Carrying capacity", "Capacidad de carga"], t: ["The largest population a habitat can support. Shrink or damage the habitat and the number it can hold falls.", "La mayor población que un hábitat puede sostener. Si el hábitat se reduce o daña, baja."] },
  { id: "fragment", n: ["Fragmentation and corridors", "Fragmentación y corredores"], t: ["Small isolated patches lose species. Corridors and stepping stones let them move and recolonise.", "Las manchas pequeñas y aisladas pierden especies. Corredores y pasarelas les permiten moverse y recolonizar."] },
  { id: "succession", n: ["Succession", "Sucesión"], t: ["Bare ground becomes grass, then shrubs, then young and, after a very long time, old woodland. Recovery takes time.", "El suelo desnudo pasa a hierba, matorral, bosque joven y, tras muchísimo tiempo, bosque viejo. Recuperarse lleva tiempo."] },
  { id: "resilience", n: ["Resilience", "Resiliencia"], t: ["The ability to take a shock, such as a flood or drought, and recover. Varied, connected nature has more of it.", "La capacidad de aguantar un golpe, como una crecida o sequía, y recuperarse. La naturaleza variada y conectada tiene más."] },
  { id: "hierarchy", n: ["Conservation hierarchy", "Jerarquía de conservación"], t: ["Avoid, minimise, restore, compensate (only like for like, never the irreplaceable), then enhance.", "Evitar, minimizar, restaurar, compensar (solo igual por igual, nunca lo irremplazable) y mejorar."] },
  { id: "irreplace", n: ["Irreplaceable habitat", "Hábitat irremplazable"], t: ["Some places took centuries to form. No payment or planting can bring them back within a lifetime.", "Algunos lugares tardaron siglos en formarse. Ningún pago ni plantación los devuelve en una vida."] },
  { id: "services", n: ["Ecosystem services", "Servicios ecosistémicos"], t: ["Work nature does for people: clean water, pollination, flood storage, soil, climate, health and joy.", "El trabajo de la naturaleza para las personas: agua limpia, polinización, control de crecidas, suelo, clima, salud y disfrute."] },
  { id: "gbf", n: ["The global deal", "El acuerdo mundial"], t: ["In December 2022 nearly every country adopted the Kunming-Montreal Global Biodiversity Framework. By 2030 it aims to conserve 30% of land and seas and to have 30% of degraded areas under restoration.", "En diciembre de 2022 casi todos los países adoptaron el Marco Mundial de Biodiversidad de Kunming-Montreal. Para 2030 busca conservar el 30% de tierras y mares y tener en restauración el 30% de las zonas degradadas."] },
];

/* River invertebrates for the kick sample. tol = lowest water quality at which they survive */
export const CRITTERS = [
  { id: "stonefly", n: ["Stonefly nymph", "Ninfa de mosca de las piedras"], score: 10, tol: 78, clue: ["Two tails, two claws on each leg. Needs very clean, cold, oxygen-rich water.", "Dos colas y dos uñas en cada pata. Necesita agua muy limpia, fría y con oxígeno."] },
  { id: "mayfly", n: ["Mayfly nymph", "Ninfa de efímera"], score: 8, tol: 68, clue: ["Usually three tails and feathery gills along its sides. Likes clean water.", "Suele tener tres colas y branquias como plumas a los lados. Prefiere agua limpia."] },
  { id: "caddis", n: ["Caddisfly larva", "Larva de frigánea"], score: 7, tol: 60, clue: ["Soft, ringed body with small hooks at the tail end. Many kinds build a case of sand or twigs.", "Cuerpo blando y anillado con ganchitos al final. Muchas especies se hacen un estuche de arena o ramitas."] },
  { id: "bloodworm", n: ["Bloodworm (midge larva)", "Gusano rojo (larva de quironómido)"], score: 2, tol: 0, clue: ["Red because it holds on to oxygen. Can live in dirty, low-oxygen mud.", "Rojo porque retiene oxígeno. Puede vivir en fango sucio y con poco oxígeno."] },
];

export const PHOTO_IDS = ["otter", "crayfish", "fritillary", "woodpecker", "stonefly", "mayfly", "caddis", "bloodworm", "ancient", "wetland"];
export const applyOption = (s, card, n) => { const o = card.opts[n]; o.fx(s); refresh(s); s.decisions.push({ y: s.year, k: "council", t: card.id, o: n }); };
