/* Bones in Motion - shared data (words, regions, geometry). Content only; no DOM here. */
import { getLang } from "../../../../../../../../engine/i18n.js?v=10";
export const L = (en, es) => (getLang() === "es" ? es : en);
export const ES = () => getLang() === "es";

/* ---- The Bone Passport: every word a beginner needs, each with a way to say it and a memory hook. ---- */
export const WORDS = {
  skull:   { en: "Skull", es: "Cráneo", say: "skull", sayEs: "CRÁ-ne-o", mean: ["The hard bony case around your brain.", "La caja ósea y dura que rodea tu cerebro."], hook: ["Think of a helmet your head grows by itself.", "Piensa en un casco que tu cabeza fabrica sola."] },
  ribcage: { en: "Rib cage", es: "Caja torácica", say: "rib cage", sayEs: "CA-ja to-RÁ-si-ca", mean: ["Curved ribs and the breastbone, forming a cage around your heart and lungs.", "Costillas curvas y el esternón, que forman una jaula alrededor del corazón y los pulmones."], hook: ["A cage keeps a treasure safe. Your heart and lungs are the treasure.", "Una jaula protege un tesoro. Tu corazón y tus pulmones son el tesoro."] },
  spine:   { en: "Spine", es: "Columna", say: "spine (backbone)", sayEs: "co-LUM-na ver-te-BRAL", mean: ["A stack of small bones down your back. It holds your body upright.", "Una pila de huesos pequeños por la espalda. Mantiene tu cuerpo erguido."], hook: ["A tower of building blocks that holds you up.", "Una torre de bloques que te mantiene en pie."] },
  pelvis:  { en: "Pelvis", es: "Pelvis", say: "PEL-viss", sayEs: "PEL-vis", mean: ["The wide bowl of bone at your hips. It passes weight from your body to your legs.", "El hueso ancho en forma de cuenco de las caderas. Pasa el peso del cuerpo a las piernas."], hook: ["A bowl that your legs hang from.", "Un cuenco del que cuelgan tus piernas."] },
  femur:   { en: "Femur", es: "Fémur", say: "FEE-mer", sayEs: "FÉ-mur", mean: ["Your thigh bone: the longest and strongest bone in the body.", "El hueso del muslo: el más largo y fuerte del cuerpo."], hook: ["F for Fat thigh bone.", "F de Fuerte: el hueso fuerte del muslo."] },
  tibia:   { en: "Tibia", es: "Tibia", say: "TIB-ee-uh", sayEs: "TI-bia", mean: ["Your shin bone, below the knee. It carries your weight down to the ankle.", "El hueso de la espinilla, bajo la rodilla. Lleva tu peso hasta el tobillo."], hook: ["T for Tough shin.", "T de Tibia: la espinilla resistente."] },
  feet:    { en: "Feet", es: "Pies", say: "feet", sayEs: "pies", mean: ["Many small bones that spread your weight onto the floor.", "Muchos huesos pequeños que reparten tu peso en el suelo."], hook: ["The last stop for your weight before the floor.", "La última parada del peso antes del suelo."] },
  humerus: { en: "Humerus", es: "Húmero", say: "HYOO-mer-us", sayEs: "Ú-me-ro", mean: ["The long bone of your upper arm, between shoulder and elbow.", "El hueso largo del brazo, entre el hombro y el codo."], hook: ["Sounds like 'humorous': the funny bone is near it.", "Suena a 'humor': el hueso de la risa está cerca."] },
  radius:  { en: "Radius", es: "Radio", say: "RAY-dee-us", sayEs: "RRA-dio", mean: ["One of the two forearm bones. The biceps pulls on it to bend your elbow.", "Uno de los dos huesos del antebrazo. El bíceps tira de él para doblar el codo."], hook: ["The bone that Raises your hand.", "El hueso que levanta tu mano."] },
  ulna:    { en: "Ulna", es: "Cúbito", say: "UL-nuh", sayEs: "CÚ-bi-to", mean: ["The other forearm bone. It makes the point of your elbow.", "El otro hueso del antebrazo. Forma la punta del codo."], hook: ["U for the point of the elbow, like a U-turn.", "Forma la punta del codo."] },
  biceps:  { en: "Biceps", es: "Bíceps", say: "BY-seps", sayEs: "BÍ-seps", mean: ["The muscle on the front of your upper arm. It gets shorter to bend your elbow.", "El músculo de la parte delantera del brazo. Se acorta para doblar el codo."], hook: ["Make a muscle: that bump is your biceps.", "Haz fuerza: ese bulto es tu bíceps."] },
  joint:   { en: "Joint", es: "Articulación", say: "joint", sayEs: "ar-ti-cu-la-CIÓN", mean: ["A place where two bones meet. Your elbow is a joint.", "Un lugar donde se unen dos huesos. El codo es una articulación."], hook: ["A hinge, like a door hinge.", "Una bisagra, como la de una puerta."] },
  tendon:  { en: "Tendon", es: "Tendón", say: "TEN-dun", sayEs: "ten-DÓN", mean: ["A tough cord that joins MUSCLE to BONE and passes the muscle's pull on to the bone.", "Un cordón resistente que une MÚSCULO con HUESO y transmite la fuerza del músculo al hueso."], hook: ["Tendon = muscle To bone.", "Tendón = del músculo al hueso."] },
  ligament:{ en: "Ligament", es: "Ligamento", say: "LIG-uh-ment", sayEs: "li-ga-MEN-to", mean: ["A tough band that joins BONE to BONE and keeps a joint steady.", "Una banda resistente que une HUESO con HUESO y mantiene firme la articulación."], hook: ["Ligament = Links bone to bone.", "Ligamento = Liga hueso con hueso."] },
  muscle:  { en: "Muscle", es: "Músculo", say: "MUSS-ul", sayEs: "MÚS-cu-lo", mean: ["Tissue that gets shorter (contracts) to pull on bones and make them move.", "Tejido que se acorta (se contrae) para tirar de los huesos y moverlos."], hook: ["Bones cannot move alone. Muscles pull them.", "Los huesos no se mueven solos. Los músculos tiran de ellos."] },
};
export const PASSPORT_ORDER = ["skull", "ribcage", "spine", "pelvis", "femur", "tibia", "feet", "humerus", "radius", "ulna", "biceps", "joint", "tendon", "ligament", "muscle"];

/* ---- The skeleton picture: native pixels 887 x 1774 (hit boxes are [left, top, right, bottom]).
   Legs are mirrored about the body centre line so either leg counts. ---- */
export const SK = { w: 887, h: 1774, src: "art/skeleton.webp" };
const mirror = ([l, t, r, b]) => [886 - r, t, 886 - l, b];
const R = { skull: [356, 0, 532, 221], ribcage: [279, 299, 608, 608], spine: [401, 483, 486, 752], pelvis: [267, 668, 620, 920], femur: [482, 819, 619, 1233], tibia: [482, 1238, 565, 1625], feet: [440, 1635, 640, 1770] };
export const REGIONS = [];
Object.entries(R).forEach(([id, b]) => {
  REGIONS.push({ id, box: b });
  if (["femur", "tibia", "feet"].includes(id)) REGIONS.push({ id, box: mirror(b) });
});
export const area = (b) => (b[2] - b[0]) * (b[3] - b[1]);
export function regionAt(x, y) {
  const hits = REGIONS.filter(({ box: b }) => x >= b[0] && x <= b[2] && y >= b[1] && y <= b[3]).sort((a, b) => area(a.box) - area(b.box));
  return hits.length ? hits[0].id : null;
}
export const centre = (id) => { const r = REGIONS.find((q) => q.id === id).box; return [(r[0] + r[2]) / 2, (r[1] + r[3]) / 2]; };
export const LOAD_PATH = ["spine", "pelvis", "femur", "tibia", "feet"];

/* ---- The skull picture (1254 square) and where the brain sits in it. ---- */
export const SKULL = { src: "art/skull.webp", brain: "art/brain.webp", n: 1254, brainBox: [167, 103, 1073, 675], regions: { braincase: [150, 60, 1230, 760], jaw: [0, 700, 700, 1254], neck: [700, 800, 1254, 1254] } };

/* ---- Elbow model (from the supplied manifest). ---- */
export const ELBOW_CFG = { pivot: [835, 380], upperAngleDeg: 59, lowDeg: 12, highDeg: 108, radiusInsertion: [70, -19], ulnaInsertion: [32, 19], humerusOrigin: [-10, 5], shoulderAnchor: [-344, -42] };
export const VIEW = { pivot: [835, 380], angle: 59, scale: 1.065 };
export const A_MIN = 12, A_MAX = 108;
