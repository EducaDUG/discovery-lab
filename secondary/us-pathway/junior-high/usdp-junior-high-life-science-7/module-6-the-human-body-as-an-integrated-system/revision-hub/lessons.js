/* The six stations of the Human Body as an Integrated System Revision Hub: watch, worked example, guided attempt, then on your own. Strings are [English, Spanish]. */
import { L, P, el, btn, popIt, questionSet, words, calcToggle, steps } from "../../../../../../engine/hub/hub.js?v=4";
import { Q, N, say, box, sim, table, chips, slider, photo, sorter, spotPhoto, ordering, canvas, loop } from "./kit.js?v=1";
import { lungScene, alveolusScene, heartScene, elbowScene, nerveScene, nephronScene } from "./labs3d.js?v=1";

const TAG = ["Station", "Estación"];
const view3d = (host, en, es) => { const v = el("div", "stage3d"); v.setAttribute("role", "img"); v.setAttribute("aria-label", L(en, es)); host.append(v); host.append(el("p", "caption", L("Drag to look around (arrow keys work too). Simplified model; colours are a drawing convention.", "Arrastra para mirar alrededor (también con las flechas). Modelo simplificado; los colores son una convención."))); return v; };
const live = host => { const d = el("div"); d.setAttribute("aria-live", "polite"); host.append(d); return d; };
const key = (out, en, es) => (out.innerHTML = `<div class="box box--key"><p>${L(en, es)}</p></div>`);
const O = (en, es, ok = false) => [en, es, ok];
const txt = (g, s, x, y, size = 18, color = "#eafcff", align = "center") => { g.fillStyle = color; g.font = `600 ${size}px sans-serif`; g.textAlign = align; g.fillText(s, x, y); };

/* ============================================================ 1 BREATH TO BLOOD */
const l1 = {
  id: "l1", tag: TAG, title: ["A breath reaches the blood", "El aire llega a la sangre"], skill: ["Breathing, gas exchange and blood", "Respiración, intercambio de gases y sangre"],
  goal: ["Follow air to the air sacs, explain how each gas crosses and say what each part of blood does.", "Sigue el aire hasta los sacos de aire, explica cómo cruza cada gas y di qué hace cada parte de la sangre."],
  steps: [
    (h, done) => {
      say(h, "A group of organs working together is an <b>organ system</b>. Air enters the <b>respiratory system</b> through the nose or mouth, passes down the <b>trachea</b> (windpipe), then through branching tubes that end in tiny air sacs: one <b>alveolus</b>, many <b>alveoli</b>.", "Un grupo de órganos que trabajan juntos es un <b>sistema</b>. El aire entra en el <b>sistema respiratorio</b> por la nariz o la boca, baja por la <b>tráquea</b> y pasa por tubos que se ramifican y terminan en diminutos sacos de aire: un <b>alvéolo</b>, muchos <b>alvéolos</b>.");
      say(h, "The lungs have no muscle to pull air in by themselves. Drag the slider and watch the <b>diaphragm</b>, the sheet of muscle below them.", "Los pulmones no tienen músculo para tirar del aire. Mueve el control y observa el <b>diafragma</b>, la lámina de músculo que tienen debajo.");
      const v = view3d(h, "A ribcage with two lungs, a windpipe and a domed diaphragm. Sliding to breathe in flattens the diaphragm downwards and the lungs grow; air dots move in.", "Una caja torácica con dos pulmones, la tráquea y el diafragma en cúpula. Al inspirar el diafragma baja y se aplana, los pulmones crecen y entran puntos de aire.");
      const S = lungScene(v), out = live(h), seen = new Set();
      slider(h, L("Breathe out ← → breathe in", "Espirar ← → inspirar"), 0, 100, 5, 0, x => x + " %", x => {
        S && S.set(x / 100);
        if (x >= 60) { seen.add("in"); key(out, "<b>Breathing in.</b> The diaphragm <b>contracts</b> and flattens downwards. The chest cavity gets bigger, the pressure inside the lungs falls <b>below</b> the pressure outside, and air flows in.", "<b>Inspiración.</b> El diafragma se <b>contrae</b> y se aplana hacia abajo. La cavidad del pecho crece, la presión dentro de los pulmones baja <b>por debajo</b> de la de fuera y el aire entra."); }
        else if (x <= 30) { seen.add("out"); key(out, "<b>A quiet breath out.</b> The diaphragm <b>relaxes</b> and rises, the stretched lungs recoil, volume falls, pressure rises and air moves out.", "<b>Espiración tranquila.</b> El diafragma se <b>relaja</b> y sube, los pulmones estirados se encogen, el volumen baja, la presión sube y el aire sale."); }
        if (seen.size === 2) done();
      });
      h.append(out);
      words(h, [["trachea", "tráquea", "the windpipe", "el tubo del aire"], ["alveolus", "alvéolo", "one tiny air sac in the lungs", "un saco diminuto de aire en el pulmón"], ["diaphragm", "diafragma", "sheet of muscle below the lungs", "lámina de músculo bajo los pulmones"]]);
    },
    (h, done) => {
      say(h, "<b>Diffusion</b> is the net movement of particles from where their concentration is <b>higher</b> to where it is <b>lower</b>. At an air sac, oxygen goes into the blood in a <b>capillary</b>, and carbon dioxide goes the other way. Change the model.", "La <b>difusión</b> es el movimiento neto de partículas desde donde su concentración es <b>mayor</b> a donde es <b>menor</b>. En un alvéolo, el oxígeno pasa a la sangre de un <b>capilar</b> y el dióxido de carbono va al revés. Cambia el modelo.");
      const v = view3d(h, "An air sac above a blood vessel. Blue dots (oxygen) move down into the blood and yellow dots (carbon dioxide) move up into the sac. Red cells turn brighter after passing the sac.", "Un saco de aire sobre un vaso sanguíneo. Los puntos azules (oxígeno) bajan a la sangre y los amarillos (dióxido de carbono) suben al saco. Los glóbulos rojos se ven más vivos después de pasar.");
      const S = alveolusScene(v), out = live(h);
      let air = 0.85, wall = 0.15, tries = 0;
      const up = () => {
        S && S.set(air, wall);
        const rate = Math.round(Math.max(0, air - 0.3) / (0.4 + wall * 2.2) * 100);
        out.innerHTML = `<div class="box"><p>${L(`Oxygen in the sac <b>${Math.round(air * 100)}</b> units, in the arriving blood <b>30</b> units. Wall thickness ×${(1 + wall * 4).toFixed(1)}. Model oxygen crossing rate: <b>${rate}</b>.`, `Oxígeno en el saco <b>${Math.round(air * 100)}</b> unidades, en la sangre que llega <b>30</b>. Grosor de la pared ×${(1 + wall * 4).toFixed(1)}. Ritmo de paso de oxígeno en el modelo: <b>${rate}</b>.`)}</p></div>`;
        if (++tries > 4) done();
      };
      slider(h, L("Oxygen in the air sac", "Oxígeno en el saco"), 30, 100, 5, 85, x => x + L(" units", " unidades"), x => { air = x / 100; up(); });
      slider(h, L("Thickness of the barrier", "Grosor de la barrera"), 15, 100, 5, 15, x => "×" + (1 + x / 25).toFixed(1), x => { wall = x / 100; up(); });
      h.append(out);
      box(h, "box--key", "<b>Why it works:</b> fresh air keeps oxygen high in the sac; incoming blood carries more carbon dioxide than the sac air; a <b>thin</b> barrier shortens the distance; millions of sacs give a <b>large surface</b>. Gut villi use the same trick for glucose.", "<b>Por qué funciona:</b> el aire fresco mantiene alto el oxígeno del saco; la sangre que llega trae más dióxido de carbono que el aire del saco; una barrera <b>fina</b> acorta la distancia; millones de sacos dan una <b>superficie enorme</b>. Las vellosidades del intestino usan el mismo truco con la glucosa.");
    },
    (h, done) => {
      say(h, "Blood is a liquid carrying passengers. Find them on a real blood smear, seen through a microscope.", "La sangre es un líquido con pasajeros. Encuéntralos en un frotis real visto al microscopio.");
      spotPhoto(h, "blood", ["Stained blood seen through a microscope: many pink discs, one larger cell with a dark purple nucleus and small purple fragments", "Sangre teñida al microscopio: muchos discos rosados, una célula grande con núcleo morado y pequeños fragmentos morados"], [
        { ask: ["Tap a red blood cell.", "Toca un glóbulo rojo."], tag: ["red cell", "glóbulo rojo"], at: [[0.51, 0.17, 0.06], [0.67, 0.2, 0.06], [0.26, 0.19, 0.06], [0.16, 0.21, 0.05], [0.32, 0.5, 0.06], [0.14, 0.62, 0.06], [0.46, 0.66, 0.06], [0.59, 0.65, 0.07], [0.69, 0.95, 0.07], [0.37, 0.8, 0.07], [0.94, 0.51, 0.06]], why: ["Red cells hold haemoglobin, a protein that binds oxygen.", "Los glóbulos rojos llevan hemoglobina, una proteína que une oxígeno."], hint: ["The common pink discs.", "Los discos rosados, muy numerosos."] },
        { ask: ["Tap the white blood cell.", "Toca el glóbulo blanco."], tag: ["white cell", "glóbulo blanco"], at: [[0.46, 0.42, 0.115]], why: ["White cells are involved in defence.", "Los glóbulos blancos participan en la defensa."], hint: ["The big one with a purple nucleus.", "El grande con núcleo morado."] },
        { ask: ["Tap a platelet.", "Toca una plaqueta."], tag: ["platelet", "plaqueta"], at: [[0.097, 0.107, 0.04], [0.103, 0.452, 0.04], [0.872, 0.736, 0.04], [0.118, 0.92, 0.045], [0.968, 0.956, 0.045], [0.18, 0.98, 0.04], [0.3, 0.957, 0.04]], why: ["Platelets are tiny cell fragments that help form clots.", "Las plaquetas son fragmentos diminutos que ayudan a formar coágulos."], hint: ["A very small purple speck.", "Una motita morada muy pequeña."] }
      ], () => {});
      say(h, "The fourth part is the liquid itself. Sort the jobs.", "La cuarta parte es el propio líquido. Clasifica las funciones.");
      sorter(h, [
        [["Binds oxygen in the lungs", "Une oxígeno en los pulmones"], 0, ["Haemoglobin inside red cells does this.", "Lo hace la hemoglobina de los glóbulos rojos."]],
        [["Carries dissolved glucose, hormones and urea", "Transporta glucosa, hormonas y urea disueltas"], 3, ["Plasma is the liquid part.", "El plasma es la parte líquida."]],
        [["Helps close a cut with a clot", "Ayuda a cerrar un corte con un coágulo"], 2, ["Platelets start clots.", "Las plaquetas inician los coágulos."]],
        [["Takes part in defence against microbes", "Participa en la defensa contra microbios"], 1, ["That is a white cell's job.", "Es tarea de los glóbulos blancos."]]
      ], [["Red cells", "Glóbulos rojos"], ["White cells", "Glóbulos blancos"], ["Platelets", "Plaquetas"], ["Plasma", "Plasma"]], done);
      box(h, "", "Blood with less oxygen is still <b>red</b>, just darker. Blue on a diagram is only a drawing convention. Much carbon dioxide travels in the blood in a changed chemical form and is released again in the lungs.", "La sangre con menos oxígeno sigue siendo <b>roja</b>, solo más oscura. El azul de los esquemas es una convención. Gran parte del dióxido de carbono viaja en la sangre transformado químicamente y se libera de nuevo en los pulmones.");
    },
    (h, done) => {
      questionSet(h, [
        Q("one", ["A diver's lungs are healthy. Why does oxygen move from the air sac into the blood?", "Los pulmones de un buceador están sanos. ¿Por qué pasa el oxígeno del saco a la sangre?"], [O("The sac holds a higher oxygen concentration than the blood arriving", "El saco tiene más concentración de oxígeno que la sangre que llega", true), O("The heart sucks the gas through the wall with each single beat", "El corazón aspira el gas a través de la pared en cada latido"), O("Red cells reach out of the capillary and collect it from the air", "Los glóbulos rojos salen del capilar y lo recogen del aire"), O("The diaphragm pushes oxygen particles straight into the red cells", "El diafragma empuja el oxígeno directamente dentro de los glóbulos")], ["Diffusion goes from higher to lower concentration.", "La difusión va de mayor a menor concentración."], [["Compare the two sides of the wall.", "Compara los dos lados de la pared."]]),
        Q("multi", ["Which changes happen as you breathe in? Choose all.", "¿Qué cambia al inspirar? Elige todo."], [O("The diaphragm flattens", "El diafragma se aplana", true), O("The chest cavity grows", "La cavidad torácica crece", true), O("Pressure inside the lungs drops", "Baja la presión dentro de los pulmones", true), O("The lungs recoil and shrink", "Los pulmones se encogen")], ["Recoil happens on the way out.", "El encogimiento ocurre al espirar."], []),
        Q("tf", ["Blood that has given up much of its oxygen is blue.", "La sangre que ha cedido gran parte de su oxígeno es azul."], null, ["It is a darker red. Blue is a diagram convention.", "Es de un rojo más oscuro. El azul es una convención."], [], { a: false })
      ], done);
    }
  ]
};

/* ============================================================ 2 LOOPS, FUEL AND PULLS */
const l2 = {
  id: "l2", tag: TAG, title: ["Two loops, then a pull", "Dos circuitos y un tirón"], skill: ["Circulation, respiration and movement", "Circulación, respiración celular y movimiento"],
  goal: ["Trace double circulation, say why muscles need deliveries and explain how an opposing pair moves the elbow.", "Sigue la circulación doble, di por qué los músculos necesitan suministro y explica cómo un par opuesto mueve el codo."],
  steps: [
    (h, done) => {
      say(h, "The heart is two pumps side by side. <b>Right</b> and <b>left</b> mean the person's own right and left, so their right is on your left. Upper chambers (<b>atria</b>) receive; lower chambers (<b>ventricles</b>) pump. <b>Valves</b> limit backward flow.", "El corazón son dos bombas juntas. <b>Derecha</b> e <b>izquierda</b> son las de la persona, así que su derecha queda a tu izquierda. Las cámaras de arriba (<b>aurículas</b>) reciben; las de abajo (<b>ventrículos</b>) bombean. Las <b>válvulas</b> impiden que la sangre retroceda.");
      const v = view3d(h, "A four-chamber heart joined to lungs above and the body below by two loops of tubes with moving blood dots.", "Un corazón de cuatro cámaras unido a los pulmones por arriba y al cuerpo por abajo con dos circuitos de tubos con puntos de sangre en movimiento.");
      const S = heartScene(v), out = live(h), seen = new Set();
      const TXT = [
        ["<b>Both loops.</b> On one full circuit blood passes through the heart <b>twice</b>: double circulation.", "<b>Los dos circuitos.</b> En una vuelta completa la sangre pasa por el corazón <b>dos veces</b>: circulación doble."],
        ["<b>Lung loop.</b> Body → <b>right atrium</b> → <b>right ventricle</b> → <b>pulmonary arteries</b> → lung capillaries (oxygen in, carbon dioxide out) → <b>pulmonary veins</b> → left side. Pulmonary means ‘of the lungs’.", "<b>Circuito pulmonar.</b> Cuerpo → <b>aurícula derecha</b> → <b>ventrículo derecho</b> → <b>arterias pulmonares</b> → capilares del pulmón (entra oxígeno, sale dióxido de carbono) → <b>venas pulmonares</b> → lado izquierdo. Pulmonar significa «de los pulmones»."],
        ["<b>Body loop.</b> <b>Left atrium</b> → <b>left ventricle</b> → <b>aorta</b> → body capillaries → veins → right atrium.", "<b>Circuito del cuerpo.</b> <b>Aurícula izquierda</b> → <b>ventrículo izquierdo</b> → <b>aorta</b> → capilares del cuerpo → venas → aurícula derecha."]
      ];
      const show = i => { S && S.show(["both", "lungs", "body"][i]); seen.add(i); key(out, ...TXT[i]); if (seen.size === 3) done(); };
      chips(h, [["Both loops", "Los dos circuitos"], ["Lung loop", "Circuito pulmonar"], ["Body loop", "Circuito del cuerpo"]], show); h.append(out); show(0);
      box(h, "box--key", "<b>Naming rule:</b> <b>arteries</b> carry blood <b>away</b> from the heart, <b>veins</b> carry it <b>towards</b> the heart. So the pulmonary artery carries oxygen-poor blood and the pulmonary vein oxygen-rich blood. The name tells you the direction, not the oxygen.", "<b>Regla de los nombres:</b> las <b>arterias</b> llevan sangre <b>desde</b> el corazón y las <b>venas</b> <b>hacia</b> el corazón. Por eso la arteria pulmonar lleva sangre pobre en oxígeno y la vena pulmonar sangre rica. El nombre indica la dirección, no el oxígeno.");
    },
    (h, done) => {
      say(h, "Repair a broken map. Start with blood coming back from a leg and tap the stops in order until it sets off to the leg again.", "Repara un mapa roto. Empieza con la sangre que vuelve de una pierna y toca las paradas en orden hasta que salga otra vez hacia la pierna.");
      ordering(h, ["From the leg and back to the leg", "De la pierna y de vuelta a la pierna"], [["Veins from the leg", "Venas de la pierna"], ["Right atrium", "Aurícula derecha"], ["Right ventricle", "Ventrículo derecho"], ["Pulmonary artery", "Arteria pulmonar"], ["Lung capillaries", "Capilares del pulmón"], ["Pulmonary vein", "Vena pulmonar"], ["Left atrium", "Aurícula izquierda"], ["Left ventricle", "Ventrículo izquierdo"], ["Aorta, towards the leg", "Aorta, hacia la pierna"]], ["Complete double circuit. Skipping the lungs would send the leg blood that never picked up oxygen.", "Circuito doble completo. Saltarse los pulmones enviaría a la pierna sangre que no ha recogido oxígeno."], done);
      say(h, "Why deliver it? Muscle cells use <b>glucose</b> and <b>oxygen</b> in <b>aerobic respiration</b>. Carbon dioxide and water form, and energy is transferred to <b>ATP</b>, the molecule that supplies energy for cell work; some spreads as heat. Much of this happens in <b>mitochondria</b>. A harder-working muscle needs more ATP each minute.", "¿Para qué repartir? Las células musculares usan <b>glucosa</b> y <b>oxígeno</b> en la <b>respiración celular aeróbica</b>. Se forman dióxido de carbono y agua, y la energía pasa al <b>ATP</b>, la molécula que da energía para el trabajo de la célula; parte se dispersa como calor. Mucho ocurre en las <b>mitocondrias</b>. Un músculo que trabaja más necesita más ATP cada minuto.");
      box(h, "", "<b>glucose + oxygen → carbon dioxide + water</b> (energy transferred to ATP, some as heat). Glucose arrives from digested food, oxygen from the air sacs, and blood brings both.", "<b>glucosa + oxígeno → dióxido de carbono + agua</b> (la energía pasa al ATP, parte como calor). La glucosa viene de la comida digerida, el oxígeno de los alvéolos, y la sangre trae ambos.");
    },
    (h, done) => {
      say(h, "Movement needs a pull. A <b>joint</b> is where bones meet; the elbow works like a hinge. A <b>tendon</b> joins muscle to bone. A <b>ligament</b> joins bone to bone and steadies the joint. Muscles can only <b>pull</b> as they shorten, so they work in opposing pairs.", "Moverse exige un tirón. Una <b>articulación</b> es donde se unen los huesos; el codo funciona como una bisagra. Un <b>tendón</b> une músculo con hueso. Un <b>ligamento</b> une hueso con hueso y estabiliza. Los músculos solo pueden <b>tirar</b> al acortarse, por eso trabajan en pares opuestos.");
      const v = view3d(h, "An arm model: two bones, a blue joint, the biceps in front and the triceps behind. Bending fattens and shortens the biceps and stretches the triceps.", "Un brazo: dos huesos, una articulación azul, el bíceps delante y el tríceps detrás. Al doblar, el bíceps se acorta y engorda y el tríceps se estira.");
      const S = elbowScene(v), out = live(h), seen = new Set(); let last = 15;
      slider(h, L("Straight ← → bent", "Estirado ← → doblado"), 0, 100, 5, 15, x => x + " %", x => {
        S && S.set(x / 100);
        if (x > last) { seen.add("bend"); key(out, "<b>Bending:</b> the <b>biceps contracts</b> and shortens; the triceps lengthens.", "<b>Al doblar:</b> el <b>bíceps se contrae</b> y se acorta; el tríceps se alarga."); }
        else if (x < last) { seen.add("straight"); key(out, "<b>Straightening:</b> the <b>triceps contracts</b> and shortens; the biceps lengthens. The biceps cannot push the arm straight.", "<b>Al estirar:</b> el <b>tríceps se contrae</b> y se acorta; el bíceps se alarga. El bíceps no puede empujar para estirar."); }
        last = x; if (seen.size === 2) done();
      });
      h.append(out);
      photo(h, "elbow", ["A person lifting a dumbbell with a bent elbow", "Una persona levantando una mancuerna con el codo doblado"], ["A bent elbow under load: the biceps has pulled the forearm up.", "Codo doblado con peso: el bíceps ha tirado del antebrazo."]);
      box(h, "", "<b>Limit of the model:</b> real muscles also work together to steady a position. A goalkeeper holding a ball firmly may use both at once.", "<b>Límite del modelo:</b> los músculos reales también colaboran para fijar una postura. Un portero que sujeta fuerte el balón puede usar los dos a la vez.");
    },
    (h, done) => {
      questionSet(h, [
        Q("one", ["Which blood vessel carries blood that is low in oxygen away from the heart?", "¿Qué vaso lleva sangre pobre en oxígeno desde el corazón?"], [O("The pulmonary artery, on its way to the lungs", "La arteria pulmonar, camino de los pulmones", true), O("The pulmonary vein, on its way from the lungs", "La vena pulmonar, que viene de los pulmones"), O("The aorta, on its way out to the leg muscles", "La aorta, camino de los músculos de la pierna"), O("A large leg vein, on its way back from a muscle", "Una vena grande de la pierna, al volver del músculo")], ["Artery means away; this one heads to the lungs.", "Arteria significa «desde»; esta va a los pulmones."], [["Which word tells you the direction?", "¿Qué palabra indica la dirección?"]]),
        Q("multi", ["A climber straightens an arm to reach a hold. Choose all that are true.", "Una escaladora estira el brazo para alcanzar un agarre. Elige todo lo cierto."], [O("The triceps contracts", "El tríceps se contrae", true), O("The biceps lengthens", "El bíceps se alarga", true), O("Tendons pass the pull to bone", "Los tendones transmiten el tirón al hueso", true), O("The biceps pushes the forearm out", "El bíceps empuja el antebrazo")], ["Muscles only pull.", "Los músculos solo tiran."], []),
        Q("tf", ["A ligament is the structure that joins a muscle to a bone.", "El ligamento es la estructura que une un músculo a un hueso."], null, ["That is a tendon. Ligaments join bone to bone.", "Eso es un tendón. Los ligamentos unen hueso con hueso."], [], { a: false })
      ], done);
    }
  ]
};

/* ============================================================ 3 SEE, DECIDE, MOVE */
const l3 = {
  id: "l3", tag: TAG, title: ["The moment before a catch", "El instante antes de atrapar"], skill: ["Nerve routes and reflexes", "Rutas nerviosas y reflejos"],
  goal: ["Reconstruct the route of a planned catch and of a withdrawal reflex, and say how they differ.", "Reconstruye la ruta de una atrapada planeada y la de un reflejo de retirada y di en qué se diferencian."],
  steps: [
    (h, done) => {
      say(h, "A <b>stimulus</b> is a change that a <b>receptor</b> detects. Light from a moving ball reaches receptors in the <b>retina</b>, at the back of the eye. Signals travel along a <b>sensory</b> pathway to the brain; commands travel through the spinal cord and along <b>motor neurones</b> to an <b>effector</b>, here a muscle. The brain and spinal cord are the <b>central nervous system</b>.", "Un <b>estímulo</b> es un cambio que detecta un <b>receptor</b>. La luz de un balón en movimiento llega a receptores de la <b>retina</b>, al fondo del ojo. Las señales van por una vía <b>sensitiva</b> al encéfalo; las órdenes bajan por la médula espinal y las <b>neuronas motoras</b> hasta un <b>efector</b>, aquí un músculo. El encéfalo y la médula son el <b>sistema nervioso central</b>.");
      const v = view3d(h, "A see-through person with brain, spinal cord and nerves. A light dot travels the route of a catch or of a reflex.", "Una persona transparente con encéfalo, médula y nervios. Un punto de luz recorre la ruta de una atrapada o de un reflejo.");
      const S = nerveScene(v), out = live(h), seen = new Set();
      const TXT = [
        ["<b>Planned catch:</b> eye receptor → sensory pathway → <b>brain processes direction and speed and plans</b> → spinal cord → motor neurone → muscle.", "<b>Atrapada planeada:</b> receptor del ojo → vía sensitiva → <b>el encéfalo procesa dirección y velocidad y planifica</b> → médula → neurona motora → músculo."],
        ["<b>Withdrawal reflex</b> (a fingertip meets a sharp edge): receptor → <b>sensory neurone</b> → spinal cord → <b>relay neurone</b> → <b>motor neurone</b> → muscle. The hand can move <b>before you consciously feel it</b>; a message also travels up to the brain.", "<b>Reflejo de retirada</b> (un dedo toca un borde afilado): receptor → <b>neurona sensitiva</b> → médula → <b>neurona de relevo</b> → <b>neurona motora</b> → músculo. La mano puede moverse <b>antes de que lo sientas conscientemente</b>; otro mensaje sube al encéfalo."]
      ];
      const show = i => { S && S.run(i ? "reflex" : "catch"); seen.add(i); key(out, ...TXT[i]); if (seen.size === 2) done(); };
      chips(h, [["Replay the catch", "Repetir la atrapada"], ["Replay the reflex", "Repetir el reflejo"]], show); h.append(out); show(0);
      box(h, "", "Diagrams may call the incoming pathway <b>afferent</b> and the outgoing one <b>efferent</b>.", "Algunos esquemas llaman <b>aferente</b> a la vía de entrada y <b>eferente</b> a la de salida.");
      photo(h, "keeper", ["A goalkeeper leaping to catch a football among other players", "Un portero saltando para atrapar un balón entre otros jugadores"], ["A practised catch is quick, but the brain still has to read the ball's path and choose.", "Una atrapada entrenada es rápida, pero el encéfalo aún tiene que leer la trayectoria y elegir."]);
    },
    (h, done) => {
      say(h, "Build the reflex yourself.", "Construye tú el reflejo.");
      ordering(h, ["Hand on a hot tray: tap the steps in order", "Mano en una bandeja caliente: toca los pasos en orden"], [["Receptor in the skin detects heat", "Un receptor de la piel detecta calor"], ["Sensory neurone carries the signal in", "La neurona sensitiva lleva la señal"], ["Relay neurone in the spinal cord passes it on", "La neurona de relevo, en la médula, la pasa"], ["Motor neurone carries the signal out", "La neurona motora saca la señal"], ["Muscle contracts and pulls the hand away", "El músculo se contrae y retira la mano"]], ["Receptor, sensory, relay, motor, effector. The brain hears about it too, without having to decide first.", "Receptor, sensitiva, relevo, motora, efector. El encéfalo también se entera, sin tener que decidir antes."], done);
    },
    (h, done) => {
      say(h, "Fast does not always mean reflex. Ask: did it need a choice?", "Rápido no siempre significa reflejo. Pregunta: ¿hizo falta elegir?");
      sorter(h, [
        [["Pulling a hand back from a thorn", "Retirar la mano de una espina"], 0, ["Automatic, through the spinal cord.", "Automático, por la médula."]],
        [["A table-tennis player choosing a backhand", "Un jugador de tenis de mesa que elige un revés"], 1, ["Very quick, but processed and chosen.", "Muy rápido, pero procesado y elegido."]],
        [["Deciding which bus to board", "Decidir a qué autobús subir"], 1, ["A deliberate choice.", "Una elección deliberada."]],
        [["Blinking as grit flies at the eye", "Parpadear cuando salta arenilla al ojo"], 0, ["Automatic protection.", "Protección automática."]],
        [["A goalkeeper diving to the left", "Un portero que se lanza a la izquierda"], 1, ["Practised, fast and still a decision.", "Entrenado, rápido y aun así una decisión."]]
      ], [["Automatic reflex", "Reflejo automático"], ["Chosen response", "Respuesta elegida"]], done);
    },
    (h, done) => {
      say(h, "On your own. In a map, use dotted arrows for <b>nerve signals</b> and solid arrows for <b>blood</b>: the signal says when to contract; blood delivers what the muscle respires.", "Ahora solo. En un mapa usa flechas discontinuas para <b>señales nerviosas</b> y continuas para la <b>sangre</b>: la señal dice cuándo contraerse; la sangre trae lo que el músculo usa al respirar.");
      questionSet(h, [
        Q("one", ["A dancer's toe meets a pin and the leg lifts before the dancer says ‘ouch’. Which explanation fits?", "El dedo del pie de un bailarín toca un alfiler y la pierna se levanta antes de que diga «ay». ¿Qué explicación encaja?"], [O("A spinal circuit started the movement before conscious feeling", "Un circuito de la médula inició el movimiento antes de sentirlo", true), O("The brain is switched off whenever a movement happens quickly", "El encéfalo se apaga cada vez que un movimiento es rápido"), O("Blood carried the message from the toe straight to the muscle", "La sangre llevó el mensaje del dedo directamente al músculo"), O("The muscle in the leg spotted the pin and decided on its own", "El músculo de la pierna vio el alfiler y decidió por su cuenta")], ["The spinal cord links sensory and motor neurones.", "La médula une neuronas sensitivas y motoras."], [["Where is the shortest route?", "¿Cuál es la ruta más corta?"]]),
        Q("multi", ["Which belong to the central nervous system? Choose all.", "¿Qué forma parte del sistema nervioso central? Elige todo."], [O("Brain", "Encéfalo", true), O("Spinal cord", "Médula espinal", true), O("Retina receptor cell in a fingertip", "Célula receptora de la yema del dedo"), O("Arm muscle", "Músculo del brazo")], ["Receptors detect and muscles respond; the centre is brain plus spinal cord.", "Los receptores detectan y los músculos responden; el centro es encéfalo y médula."], [])
      ], done);
    }
  ]
};

/* ============================================================ 4 MESSAGES AND HEAT */
function receptors(h, done) {
  const c = canvas(h, 600, 300, L("A gland releases a hormone into a blood vessel passing four cells. Only cells whose receptor matches its shape light up.", "Una glándula libera una hormona en un vaso que pasa por cuatro células. Solo se iluminan las que tienen un receptor con esa forma."));
  let h0 = 0, on = false; const seen = new Set();
  const HOR = [{ color: "#ffd45c", shape: 0 }, { color: "#7fe9ff", shape: 1 }];
  const CELLS = [{ x: 180, r: 0, name: L("heart", "corazón") }, { x: 290, r: -1, name: L("skin", "piel") }, { x: 400, r: 1, name: L("kidney", "riñón") }, { x: 510, r: 0, name: L("liver", "hígado") }];
  const shape = (g, s, x, y, k) => { g.beginPath(); if (s === 0) { g.moveTo(x, y - k); g.lineTo(x + k, y + k); g.lineTo(x - k, y + k); } else g.rect(x - k, y - k, 2 * k, 2 * k); g.closePath(); };
  let time = 0;
  loop(c, (g, dt) => {
    time += on ? dt : 0; g.clearRect(0, 0, 600, 300);
    g.fillStyle = "#5a1a2a"; g.fillRect(0, 100, 600, 70); txt(g, L("blood", "sangre"), 560, 92, 16, "#ff9bab");
    g.fillStyle = "#3f7d5c"; g.beginPath(); g.ellipse(52, 52, 42, 32, 0, 0, 7); g.fill(); txt(g, L("gland", "glándula"), 52, 108 - 98 + 12, 15);
    CELLS.forEach(cell => {
      const match = cell.r === HOR[h0].shape, lit = on && match && time > cell.x / 190;
      g.fillStyle = lit ? "#1d8a6a" : "#14405a"; g.beginPath(); g.arc(cell.x, 225, 46, 0, 7); g.fill();
      if (cell.r >= 0) { g.strokeStyle = "#fff"; g.lineWidth = 3; shape(g, cell.r, cell.x, 178, 13); g.stroke(); }
      txt(g, cell.name, cell.x, 232, 17); txt(g, lit ? L("responds", "responde") : cell.r < 0 ? L("no receptor", "sin receptor") : "", cell.x, 290, 15, lit ? "#8dffd0" : "#a9c8da");
    });
    if (on) for (let i = 0; i < 12; i++) { const x = (time * 150 + i * 55) % 660 - 30; if (x > 60 || time > 0.5) { g.fillStyle = HOR[h0].color; shape(g, HOR[h0].shape, x, 118 + (i % 4) * 13, 7); g.fill(); } }
  });
  const pick = i => { h0 = i; on = true; time = 0; seen.add(i); if (seen.size === 2) done(); };
  const row = el("div", "row"); row.append(btn(L("Release adrenaline", "Liberar adrenalina"), () => pick(0), "b--amber"), btn(L("Release ADH", "Liberar ADH"), () => pick(1), "b--amber")); h.append(row);
}
function heatModel(h, done) {
  const st = { fan: 20, sweat: 30, flow: 40, air: 24, work: 1 }; let temp = 37, time = 0, n = 0; const hist = [];
  const c = canvas(h, 600, 300, L("A rider on an exercise bike with a graph of the model body temperature. The numbers are written below.", "Alguien en una bicicleta estática con una gráfica de la temperatura corporal del modelo. Los números están escritos debajo."));
  const out = live(h);
  const balance = () => { const made = st.work ? 10 : 2.5; const lost = (st.sweat / 100) * (2.5 + st.fan / 100 * 6) + (st.flow / 100) * Math.max(0, 34 - st.air) * 0.3 + 1.5; return { made, lost }; };
  loop(c, (g, dt) => {
    time += dt; const b = balance(); temp += (b.made - b.lost) * dt * 0.018; temp += (37 - temp) * dt * 0.03; temp = Math.max(36, Math.min(40, temp));
    if (time - (hist.at(-1)?.t ?? -1) > 0.25) { hist.push({ t: time, v: temp }); if (hist.length > 120) hist.shift(); }
    g.clearRect(0, 0, 600, 300);
    g.strokeStyle = "#29e3d4"; g.lineWidth = 4; g.beginPath(); g.arc(70, 240, 34, 0, 7); g.arc(190, 240, 34, 0, 7); g.stroke();
    const pedal = time * (st.work ? 7 : 0.6);
    g.strokeStyle = "#eafcff"; g.lineWidth = 9; g.lineCap = "round"; g.beginPath(); g.moveTo(110, 150); g.lineTo(140, 105); g.lineTo(175, 150); g.moveTo(110, 150); g.lineTo(130 + Math.cos(pedal) * 16, 240 + Math.sin(pedal) * 16); g.stroke();
    g.fillStyle = `rgb(${Math.min(255, 150 + st.flow)},${150 - st.flow / 2},130)`; g.beginPath(); g.arc(150, 80, 22, 0, 7); g.fill();
    g.fillStyle = "#7fe9ff"; for (let i = 0; i < st.sweat / 6; i++) { g.beginPath(); g.arc(110 + (i * 37) % 70, 70 + (time * 40 + i * 23) % 90, 3.5, 0, 7); g.fill(); }
    g.strokeStyle = "#a9c8da"; g.lineWidth = 2; for (let i = 0; i < st.fan / 16; i++) { const x = 5 + (time * 120 + i * 47) % 100; g.beginPath(); g.moveTo(x, 55 + i * 22); g.lineTo(x + 22, 55 + i * 22); g.stroke(); }
    g.strokeStyle = "#2b6079"; g.strokeRect(270, 30, 310, 220);
    const y = v => 250 - (v - 36) / 4 * 220;
    g.setLineDash([6, 6]); g.strokeStyle = "#8dffd0"; g.beginPath(); g.moveTo(270, y(37)); g.lineTo(580, y(37)); g.stroke(); g.setLineDash([]);
    g.strokeStyle = "#ffb35c"; g.lineWidth = 3.5; g.beginPath(); hist.forEach((p, i) => { const x = 270 + i / 119 * 310; i ? g.lineTo(x, y(p.v)) : g.moveTo(x, y(p.v)); }); g.stroke();
    [36, 37, 38, 39, 40].forEach(v => txt(g, v + " °C", 262, y(v) + 5, 13, "#a9c8da", "right"));
    txt(g, temp.toFixed(1) + " °C", 425, 282, 22, temp > 37.6 ? "#ffb35c" : "#8dffd0");
  });
  const say2 = () => {
    const b = balance(), d = b.made - b.lost;
    out.innerHTML = `<div class="box"><p>${L(`Model heat made: <b>${b.made.toFixed(1)}</b> units. Heat lost: <b>${b.lost.toFixed(1)}</b> units.`, `Calor producido (modelo): <b>${b.made.toFixed(1)}</b> unidades. Calor perdido: <b>${b.lost.toFixed(1)}</b>.`)} ${Math.abs(d) < 1.2 ? L("Close to balance.", "Casi en equilibrio.") : d > 0 ? L("The body is warming.", "El cuerpo se calienta.") : L("The body is losing heat faster than it makes it.", "El cuerpo pierde calor más rápido de lo que lo produce.")}</p></div>`;
    if (++n > 7) done();
  };
  chips(h, [["Resting", "En reposo"], ["Cycling hard", "Pedaleando fuerte"]], i => { st.work = i; say2(); }, 1);
  slider(h, L("Fan (airflow)", "Ventilador (corriente de aire)"), 0, 100, 10, 20, x => x + " %", x => { st.fan = x; say2(); });
  slider(h, L("Sweating", "Sudoración"), 0, 100, 10, 30, x => x + " %", x => { st.sweat = x; say2(); });
  slider(h, L("Blood flow near the skin", "Flujo de sangre junto a la piel"), 0, 100, 10, 40, x => x + " %", x => { st.flow = x; say2(); });
  slider(h, L("Air temperature", "Temperatura del aire"), 10, 34, 2, 24, x => x + " °C", x => { st.air = x; say2(); });
  h.append(out);
}
const l4 = {
  id: "l4", tag: TAG, title: ["Messages and a steady temperature", "Mensajes y temperatura estable"], skill: ["Hormones and temperature control", "Hormonas y control de la temperatura"],
  goal: ["Explain how a hormone reaches many cells but acts on some, and run a negative feedback loop for temperature.", "Explica cómo una hormona llega a muchas células pero actúa en algunas y dirige un bucle de retroalimentación negativa para la temperatura."],
  steps: [
    (h, done) => {
      say(h, "An <b>endocrine gland</b> releases chemical messengers, <b>hormones</b>, into the blood. They pass many cells, but only a <b>target cell</b> with a matching <b>receptor</b> responds, like a broadcast that needs the right radio. The <b>adrenal glands</b> release <b>adrenaline</b>, which can raise heart rate and help make fuel available.", "Una <b>glándula endocrina</b> libera mensajeros químicos, las <b>hormonas</b>, en la sangre. Pasan junto a muchas células, pero solo responde la <b>célula diana</b> que tiene un <b>receptor</b> compatible, como una emisión que necesita la radio adecuada. Las <b>glándulas suprarrenales</b> liberan <b>adrenalina</b>, que puede subir el ritmo cardiaco y ayudar a disponer de combustible.");
      receptors(h, done);
      table(h, [["Signal", "Señal"], ["Route", "Ruta"], ["Typical reach", "Alcance típico"]], [
        [["Motor signal", "Señal motora"], ["Along a nerve", "Por un nervio"], ["A particular muscle, very direct", "Un músculo concreto, muy directa"]],
        [["Adrenaline", "Adrenalina"], ["In the blood", "Por la sangre"], ["Many organs with receptors", "Muchos órganos con receptores"]],
        [["ADH", "ADH"], ["In the blood", "Por la sangre"], ["Kidney tubules", "Túbulos del riñón"]]
      ], ["Comparison of signals", "Comparación de señales"]);
      box(h, "", "Hormone effects often last longer than single nerve impulses, but <b>not every hormone is slow</b>: adrenaline can act quickly. To tell the signals apart, ask <b>how the message travels</b>.", "Los efectos de las hormonas suelen durar más que un impulso nervioso, pero <b>no toda hormona es lenta</b>: la adrenalina puede actuar rápido. Para distinguir las señales, pregunta <b>cómo viaja el mensaje</b>.");
    },
    (h, done) => {
      say(h, "<b>Homeostasis</b> keeps internal conditions within suitable ranges while the surroundings change. A <b>sensor</b> detects a change, a <b>control centre</b> coordinates and <b>effectors</b> act. In <b>negative feedback</b> the response reduces the change that caused it. For body temperature, the <b>hypothalamus</b> in the brain helps coordinate.", "La <b>homeostasis</b> mantiene las condiciones internas dentro de márgenes adecuados aunque cambie el entorno. Un <b>sensor</b> detecta el cambio, un <b>centro de control</b> coordina y los <b>efectores</b> actúan. En la <b>retroalimentación negativa</b> la respuesta reduce el cambio que la provocó. En la temperatura corporal coordina el <b>hipotálamo</b>, en el encéfalo.");
      ordering(h, ["A runner warms up. Build the loop.", "Una corredora se calienta. Construye el bucle."], [["Body temperature rises", "Sube la temperatura del cuerpo"], ["Temperature sensors detect the warming", "Los sensores detectan el calentamiento"], ["The hypothalamus coordinates a response", "El hipotálamo coordina una respuesta"], ["Sweat glands release sweat and skin arterioles widen", "Las glándulas sudan y las arteriolas de la piel se ensanchan"], ["Heat leaves and temperature returns towards the usual range", "Sale calor y la temperatura vuelve al margen habitual"], ["With less warming to detect, the response eases", "Al haber menos calentamiento, la respuesta se calma"]], ["That is negative feedback: the response removes its own cause, then eases.", "Eso es retroalimentación negativa: la respuesta elimina su propia causa y luego se calma."], done);
    },
    (h, done) => {
      say(h, "Run the model. <b>Evaporating</b> sweat takes energy from the skin; sweat that drips off cools less, and humid air slows evaporation. <b>Vasodilation</b> (wider skin arterioles) helps heat escape when the air is cooler than the skin. <b>Vasoconstriction</b> (narrower) conserves heat, and <b>shivering</b> muscles release heat. The vessels change width, not place.", "Maneja el modelo. El sudor que se <b>evapora</b> toma energía de la piel; el que gotea enfría menos, y el aire húmedo frena la evaporación. La <b>vasodilatación</b> (arteriolas de la piel más anchas) ayuda a que salga calor cuando el aire está más frío que la piel. La <b>vasoconstricción</b> (más estrechas) conserva calor, y los músculos que <b>tiritan</b> liberan calor. Los vasos cambian de anchura, no de sitio.");
      heatModel(h, done);
    },
    (h, done) => {
      questionSet(h, [
        Q("one", ["A hormone passes every cell in the blood, yet only some respond. Why?", "Una hormona pasa junto a todas las células en la sangre, pero solo algunas responden. ¿Por qué?"], [O("Only those cells carry a receptor that matches it", "Solo esas células tienen un receptor compatible", true), O("Only those cells are close enough to the gland", "Solo esas células están cerca de la glándula"), O("Only those cells are large enough to notice it", "Solo esas células son lo bastante grandes"), O("Only those cells have a motor nerve joined on", "Solo esas células tienen un nervio motor unido")], ["Target cells are defined by their receptors.", "Las células diana se definen por sus receptores."], [["Think of the shapes in the model.", "Piensa en las formas del modelo."]]),
        Q("multi", ["A swimmer waits shivering in a cold wind. Which responses help? Choose all.", "Un nadador tirita esperando con viento frío. ¿Qué respuestas ayudan? Elige todo."], [O("Skin arterioles narrow", "Las arteriolas de la piel se estrechan", true), O("Muscles shiver", "Los músculos tiritan", true), O("Skin arterioles widen", "Las arteriolas de la piel se ensanchan"), O("Sweating increases", "Aumenta la sudoración")], ["Keep heat in and make more.", "Conservar calor y producir más."], []),
        Q("tf", ["In negative feedback, the response makes the original change grow.", "En la retroalimentación negativa, la respuesta hace crecer el cambio original."], null, ["It reduces the change.", "Reduce el cambio."], [], { a: false })
      ], done);
    }
  ]
};

/* ============================================================ 5 FILTERS AND DEFENDERS */
const l5 = {
  id: "l5", tag: TAG, title: ["Filters and defenders", "Filtros y defensas"], skill: ["Excretion, water and immunity", "Excreción, agua e inmunidad"],
  goal: ["Follow filtering and reabsorption, predict what ADH changes and match each defence to its job.", "Sigue la filtración y la reabsorción, predice qué cambia la ADH y une cada defensa con su tarea."],
  steps: [
    (h, done) => {
      say(h, "<b>Excretion</b> removes waste made by chemical reactions: the <b>lungs</b> remove carbon dioxide; the <b>liver</b> turns nitrogen from extra amino acids into <b>urea</b>, which the blood takes to the <b>kidneys</b>. Passing undigested food out of the gut is not excretion: it is <b>egestion</b>.", "La <b>excreción</b> elimina desechos de las reacciones químicas: los <b>pulmones</b> eliminan dióxido de carbono; el <b>hígado</b> convierte el nitrógeno de los aminoácidos sobrantes en <b>urea</b>, que la sangre lleva a los <b>riñones</b>. Expulsar la comida no digerida no es excreción: es <b>egestión</b>.");
      say(h, "Each kidney holds tiny units called <b>nephrons</b>. Water and small dissolved substances are filtered into a fluid, the <b>filtrate</b>; blood cells and most large proteins stay in the blood. Then <b>reabsorption</b> moves useful material back: normally nearly all the glucose and much of the water. <b>Urine</b> keeps water, urea and salts. Now add <b>ADH</b>, a hormone that makes the tubules return more water.", "Cada riñón tiene unidades diminutas, las <b>nefronas</b>. El agua y las sustancias pequeñas disueltas se filtran a un líquido, el <b>filtrado</b>; las células de la sangre y la mayoría de las proteínas grandes se quedan. Luego la <b>reabsorción</b> devuelve lo útil: normalmente casi toda la glucosa y mucha agua. La <b>orina</b> lleva agua, urea y sales. Añade ahora <b>ADH</b>, una hormona que hace que los túbulos devuelvan más agua.");
      const v = view3d(h, "One nephron: a filter, a bent tubule and a collecting jar. White glucose and blue water dots return to the blood; red cells stay in the blood. More ADH means a lower, darker urine level.", "Una nefrona: un filtro, un túbulo curvado y un recipiente. Los puntos blancos de glucosa y azules de agua vuelven a la sangre; las células rojas no salen. Con más ADH hay menos orina y más oscura.");
      const S = nephronScene(v), out = live(h); let n = 0;
      slider(h, L("ADH in the blood", "ADH en la sangre"), 0, 100, 10, 40, x => x < 34 ? L("low", "baja") : x > 66 ? L("high", "alta") : L("medium", "media"), x => {
        S && S.set(x / 100);
        key(out, x > 66 ? "<b>High ADH:</b> more water returns to the blood, so there is <b>less urine</b> and it is <b>more concentrated</b>. Useful after heavy sweating." : x < 34 ? "<b>Low ADH:</b> less water returns, so there is <b>more urine</b> and it is <b>more dilute</b>." : "<b>Medium ADH:</b> some water returns. The urea leaves either way.", x > 66 ? "<b>ADH alta:</b> vuelve más agua a la sangre, así que hay <b>menos orina</b> y <b>más concentrada</b>. Útil después de sudar mucho." : x < 34 ? "<b>ADH baja:</b> vuelve menos agua, así que hay <b>más orina</b> y <b>más diluida</b>." : "<b>ADH media:</b> vuelve algo de agua. La urea sale de todos modos.");
        if (++n > 2) done();
      });
      h.append(out);
      box(h, "", "As the water shortage eases, the signal to save water decreases: <b>negative feedback</b> again.", "Cuando pasa la falta de agua, la señal para ahorrarla disminuye: otra vez <b>retroalimentación negativa</b>.");
    },
    (h, done) => {
      say(h, "Follow the plumbing. Two kidneys, two <b>ureters</b>, one <b>bladder</b> (which stores, it does not filter) and one <b>urethra</b>.", "Sigue las tuberías. Dos riñones, dos <b>uréteres</b>, una <b>vejiga</b> (guarda, no filtra) y una <b>uretra</b>.");
      ordering(h, ["Where does the urea go after it is made?", "¿Adónde va la urea después de fabricarse?"], [["Liver makes urea", "El hígado fabrica urea"], ["Blood carries it to a kidney", "La sangre la lleva a un riñón"], ["Nephrons filter it into the tubule", "Las nefronas la filtran al túbulo"], ["Urine leaves the kidney along a ureter", "La orina sale del riñón por un uréter"], ["The bladder stores it", "La vejiga la almacena"], ["It leaves the body through the urethra", "Sale del cuerpo por la uretra"]], ["Made in the liver, filtered in the kidney, carried by ureters, stored in the bladder, out through the urethra.", "Hecha en el hígado, filtrada en el riñón, llevada por uréteres, guardada en la vejiga y expulsada por la uretra."], done);
    },
    (h, done) => {
      say(h, "Defence comes in layers. <b>Intact skin</b> is a barrier; <b>mucus</b> traps microbes in the airways and <b>cilia</b> sweep it up towards the throat; a <b>clot</b> closes a break. Inside, <b>phagocytes</b> surround and engulf microbes (they are cells), while other immune cells make <b>antibodies</b> (proteins) that bind matching <b>antigens</b>. <b>Memory cells</b> make the next response to the same antigen faster, and vaccination can prepare this memory.", "La defensa va por capas. La <b>piel intacta</b> es una barrera; el <b>moco</b> atrapa microbios en las vías respiratorias y los <b>cilios</b> lo barren hacia la garganta; un <b>coágulo</b> cierra una herida. Dentro, los <b>fagocitos</b> rodean y engullen microbios (son células), y otras células inmunitarias fabrican <b>anticuerpos</b> (proteínas) que se unen a <b>antígenos</b> compatibles. Las <b>células de memoria</b> aceleran la siguiente respuesta al mismo antígeno, y la vacunación puede preparar esa memoria.");
      sorter(h, [
        [["Mucus traps dust and microbes in the airway", "El moco atrapa polvo y microbios"], 0, ["It stops them reaching tissue.", "Impide que lleguen al tejido."]],
        [["A white cell surrounds a bacterium", "Un glóbulo blanco rodea una bacteria"], 1, ["That is a phagocyte.", "Es un fagocito."]],
        [["A Y-shaped protein binds one matching antigen", "Una proteína en forma de Y se une a un antígeno compatible"], 2, ["Antibodies are specific.", "Los anticuerpos son específicos."]],
        [["Cells left from last time speed up the response", "Células de la vez anterior aceleran la respuesta"], 3, ["Memory cells.", "Células de memoria."]],
        [["Unbroken skin keeps microbes outside", "La piel sin heridas deja fuera los microbios"], 0, ["A barrier.", "Una barrera."]]
      ], [["Barrier", "Barrera"], ["Phagocyte", "Fagocito"], ["Antibody", "Anticuerpo"], ["Memory", "Memoria"]], done);
    },
    (h, done) => {
      questionSet(h, [
        Q("one", ["A healthy hiker's urine holds almost no glucose, although glucose was filtered. Why?", "La orina de una senderista sana casi no tiene glucosa, aunque se filtró. ¿Por qué?"], [O("The tubules reabsorb it back into the blood", "Los túbulos la reabsorben de vuelta a la sangre", true), O("The filter never lets any glucose through at all", "El filtro no deja pasar nada de glucosa"), O("The bladder wall turns the glucose into urea", "La pared de la vejiga convierte la glucosa en urea"), O("The ureters burn the glucose on the way down", "Los uréteres queman la glucosa al bajar")], ["Filter first, then reclaim.", "Primero filtrar, después recuperar."], [["Which return route did the model show?", "¿Qué camino de vuelta mostraba el modelo?"]]),
        Q("multi", ["Vaccination has prepared memory for antigen A. Choose all that follow.", "La vacunación ha preparado memoria para el antígeno A. Elige todo lo que se deduce."], [O("A later response to A can be faster", "Una respuesta posterior a A puede ser más rápida", true), O("Antibodies made for A fit A", "Los anticuerpos contra A encajan en A", true), O("Antigen B is now blocked as well", "El antígeno B también queda bloqueado"), O("Platelets now remember antigen A", "Las plaquetas ya recuerdan el antígeno A")], ["Recognition is specific.", "El reconocimiento es específico."], [])
      ], done);
    }
  ]
};

/* ============================================================ 6 RECOVERY EVIDENCE */
const STAGES = [["Before", "Antes"], ["Finish", "Final"], ["2 min after", "2 min después"], ["4 min after", "4 min después"]];
function ride(h, done) {
  const st = { work: 1, air: 20 }; let n = 0; const runs = new Set();
  const data = () => { const w = [0.6, 1, 1.35][st.work], hot = Math.max(0, st.air - 18) * 0.8; const hr = [72, Math.round(72 + 60 * w + hot * 0.4), Math.round(72 + 18 * w + hot), Math.round(72 + 4 * w + hot * 0.5)], br = [14, Math.round(14 + 16 * w), Math.round(14 + 4 * w + hot * 0.15), Math.round(14 + w)]; return { hr, br }; };
  const c = canvas(h, 600, 420, L("Two line graphs, heart rate and breathing rate, at four times. The table below holds the same numbers.", "Dos gráficas de líneas, frecuencia cardiaca y respiratoria, en cuatro momentos. La tabla tiene los mismos números."));
  const tbl = el("div");
  let shown = data();
  loop(c, (g, dt) => {
    const d = data(); for (const k of ["hr", "br"]) shown[k] = shown[k].map((v, i) => v + (d[k][i] - v) * Math.min(1, dt * 6));
    g.clearRect(0, 0, 600, 420);
    const graph = (vals, top, min, max, color, label, dash) => {
      const y = v => top + 150 - (v - min) / (max - min) * 150, x = i => 90 + i * 155;
      g.strokeStyle = "#2b6079"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(60, top); g.lineTo(60, top + 150); g.lineTo(580, top + 150); g.stroke();
      g.strokeStyle = color; g.setLineDash(dash); g.lineWidth = 4; g.beginPath(); vals.forEach((v, i) => (i ? g.lineTo(x(i), y(v)) : g.moveTo(x(i), y(v)))); g.stroke(); g.setLineDash([]);
      vals.forEach((v, i) => { g.fillStyle = color; g.beginPath(); g.arc(x(i), y(v), 6, 0, 7); g.fill(); txt(g, String(Math.round(v)), x(i), y(v) - 12, 16); });
      txt(g, label, 62, top - 14, 16, color, "left");
    };
    graph(shown.hr, 40, 50, 180, "#ff8a94", L("Heart rate (beats per minute)", "Frecuencia cardiaca (latidos por minuto)"), []);
    graph(shown.br, 240, 0, 45, "#7fe9ff", L("Breathing rate (breaths per minute)", "Frecuencia respiratoria (respiraciones por minuto)"), [10, 6]);
    STAGES.forEach((s, i) => txt(g, L(...s), 90 + i * 155, 414, 14, "#a9c8da"));
  });
  const paint = () => {
    const d = data(); tbl.innerHTML = "";
    table(tbl, [["Stage", "Momento"], ["Beats per min", "Latidos por min"], ["Breaths per min", "Respiraciones por min"]], STAGES.map((s, i) => [s, String(d.hr[i]), String(d.br[i])]), ["Model recovery data", "Datos de recuperación del modelo"]);
    runs.add(st.work + "/" + st.air); if (++n > 2 && runs.size > 2) done();
  };
  h.append(el("p", "", `<b>${L("Workload", "Intensidad")}</b>`)); chips(h, [["Easy", "Suave"], ["Steady", "Media"], ["Hard", "Fuerte"]], i => { st.work = i; paint(); }, 1);
  slider(h, L("Air temperature", "Temperatura del aire"), 18, 30, 2, 20, x => x + " °C", x => { st.air = x; paint(); });
  h.append(tbl); sim(h);
}
const l6 = {
  id: "l6", tag: TAG, title: ["Read the recovery", "Lee la recuperación"], skill: ["Rate graphs and fair tests", "Gráficas de frecuencia y pruebas justas"],
  goal: ["Read two rate graphs, separate a drop from a difference above baseline and defend a prediction with a fair comparison.", "Lee dos gráficas de frecuencia, distingue una bajada de una diferencia sobre el valor inicial y defiende una predicción con una comparación justa."],
  steps: [
    (h, done) => {
      say(h, "Activity stops, recovery does not. Cells still need oxygen as energy stores are restored, and blood still carries carbon dioxide and heat. Heart and breathing rates drift back towards <b>baseline</b> (the value before), but not necessarily together. Change the ride and watch both graphs. Read each graph against its <b>own axis and unit</b>.", "La actividad se detiene, la recuperación no. Las células siguen necesitando oxígeno para reponer reservas y la sangre aún lleva dióxido de carbono y calor. Las frecuencias cardiaca y respiratoria vuelven poco a poco al <b>valor inicial</b>, pero no necesariamente a la vez. Cambia el recorrido y observa las dos gráficas. Lee cada una con su <b>propio eje y unidad</b>.");
      ride(h, done);
    },
    (h, done) => {
      h.append(el("h4", "", L("Worked example", "Ejemplo resuelto")));
      steps(h, [
        ["A cyclist: before 72, finish 132, two minutes after 90 beats per minute.", "Un ciclista: antes 72, al final 132, dos minutos después 90 latidos por minuto."],
        ["<b>Drop</b> (from the peak): 132 − 90 = <b>42</b> beats per minute.", "<b>Bajada</b> (desde el máximo): 132 − 90 = <b>42</b> latidos por minuto."],
        ["<b>Still above baseline</b>: 90 − 72 = <b>18</b> beats per minute.", "<b>Aún sobre el valor inicial</b>: 90 − 72 = <b>18</b> latidos por minuto."],
        ["Breathing: 14 → 30 → 18. Drop 30 − 18 = <b>12</b>; above baseline 18 − 14 = <b>4</b> breaths per minute.", "Respiración: 14 → 30 → 18. Bajada 30 − 18 = <b>12</b>; sobre el inicial 18 − 14 = <b>4</b> respiraciones por minuto."],
        ["Prediction: at four minutes both will be closer to 72 and 14. A later reading could show me wrong.", "Predicción: a los cuatro minutos ambas estarán más cerca de 72 y 14. Una lectura posterior podría desmentirme."]
      ]);
      calcToggle(h);
      questionSet(h, [
        N(["A rower: heart rate 80 before, 150 at the finish, 108 two minutes later. What is the drop in those two minutes?", "Un remero: 80 antes, 150 al final, 108 dos minutos después. ¿Cuánto ha bajado en esos dos minutos?"], 42, ["beats per minute", "latidos por minuto"], ["beats per minute", "latidos por minuto"], ["150 − 108 = 42.", "150 − 108 = 42."], [["Peak minus the later value.", "El máximo menos el valor posterior."]]),
        N(["Same rower: how far above baseline is the two-minute value?", "El mismo remero: ¿cuánto queda por encima del valor inicial a los dos minutos?"], 28, ["beats per minute", "latidos por minuto"], ["beats per minute", "latidos por minuto"], ["108 − 80 = 28.", "108 − 80 = 28."], [["Compare with the value before.", "Compara con el valor de antes."]])
      ], done);
    },
    (h, done) => {
      say(h, "A <b>fair test</b> changes one thing. A simulation repeats the same ride (same avatar, same length, same workload) at two air temperatures. Two minutes after stopping:", "Una <b>prueba justa</b> cambia una sola cosa. Una simulación repite el mismo recorrido (mismo avatar, duración e intensidad) a dos temperaturas del aire. Dos minutos después de parar:");
      table(h, [["Air temperature", "Temperatura del aire"], ["Heart rate at +2 min", "Frecuencia a +2 min"]], [["18 °C", ["90 beats per minute", "90 latidos por minuto"]], ["28 °C", ["98 beats per minute", "98 latidos por minuto"]]], ["Two model runs", "Dos pruebas del modelo"]); sim(h);
      sorter(h, [
        [["In this model the warmer run had the higher rate at +2 minutes", "En este modelo la prueba cálida tuvo mayor frecuencia a +2 minutos"], 0, ["Read straight from the table.", "Se lee directamente en la tabla."]],
        [["The warmer rider had less sweat evaporating", "En la prueba cálida se evaporó menos sudor"], 1, ["Heart rate alone cannot show that.", "La frecuencia cardiaca sola no lo muestra."]],
        [["The warm rider's body temperature was 39 °C", "La temperatura del ciclista era de 39 °C"], 1, ["Body temperature was never measured.", "No se midió la temperatura corporal."]],
        [["The difference between the runs was 8 beats per minute", "La diferencia entre pruebas fue de 8 latidos por minuto"], 0, ["98 − 90 = 8.", "98 − 90 = 8."]]
      ], [["The data show it", "Los datos lo muestran"], ["Needs more evidence", "Hacen falta más datos"]], done);
      box(h, "box--key", "To go further: repeat each run, record more time points and add a <b>simulated body temperature</b> graph. Keep <b>prediction</b> (before) apart from <b>observation</b> (after). An astronaut comparing two fan settings would keep workload and cabin temperature the same.", "Para avanzar: repite cada prueba, registra más momentos y añade una gráfica de <b>temperatura corporal simulada</b>. Separa la <b>predicción</b> (antes) de la <b>observación</b> (después). Un astronauta que compare dos ventiladores mantendría igual la intensidad y la temperatura de la cabina.");
      box(h, "box--key", "<b>Reading two graphs:</b> label the time or stage axis and give each rate axis its unit. <b>Limit:</b> a simulated dataset alone cannot diagnose a person; it only describes the model.", "<b>Leer dos gráficas:</b> rotula el eje de tiempo o de momentos y pon unidad a cada eje de frecuencia. <b>Límite:</b> unos datos simulados no bastan para diagnosticar a una persona; solo describen el modelo.");
      photo(h, "orbit", ["An astronaut exercising on a cycle machine on the space station", "Un astronauta haciendo ejercicio en una bicicleta en la estación espacial"]);
    },
    (h, done) => {
      questionSet(h, [
        Q("one", ["Two runs differ in workload and in air temperature, and the rates differ. What can you say?", "Dos pruebas difieren en intensidad y en temperatura del aire, y las frecuencias difieren. ¿Qué puedes decir?"], [O("The cause cannot be separated, since two things changed", "No se puede separar la causa: cambiaron dos cosas", true), O("The warmer air caused the whole of the difference seen", "El aire cálido causó toda la diferencia observada"), O("The harder workload caused the whole of the difference", "La mayor intensidad causó toda la diferencia"), O("Neither of the two changes can affect any heart rate", "Ninguno de los dos cambios afecta al corazón")], ["Change one variable at a time.", "Cambia una variable cada vez."], [["How many things changed?", "¿Cuántas cosas cambiaron?"]]),
        N(["Breathing rate: 12 before, 28 at the finish, 17 later. How far above baseline is the later value?", "Respiración: 12 antes, 28 al final, 17 después. ¿Cuánto queda sobre el valor inicial?"], 5, ["breaths per minute", "respiraciones por minuto"], ["breaths per minute", "respiraciones por minuto"], ["17 − 12 = 5.", "17 − 12 = 5."], [["Subtract the value before.", "Resta el valor de antes."]]),
        Q("tf", ["Heart rate and breathing rate must return to baseline at exactly the same moment.", "Las frecuencias cardiaca y respiratoria deben volver al valor inicial en el mismo instante."], null, ["They need not recover together.", "No tienen por qué recuperarse a la vez."], [], { a: false })
      ], done);
    }
  ]
};

export const LESSONS = [l1, l2, l3, l4, l5, l6];
