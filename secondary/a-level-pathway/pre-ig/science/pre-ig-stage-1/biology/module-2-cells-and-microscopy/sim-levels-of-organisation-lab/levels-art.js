/* Levels of Organisation art - extracted VERBATIM from Levels_of_Organisation.html (Diego, 2026-12-16).
   Every drawing function, helper and the full-slide render()/recap() are unchanged.
   Only these additions were made (all marked ADDED below):
     1. everything is wrapped in createLevelsArt(canvas) so it can be mounted on any canvas;
     2. txt() runs each string through `tr` (Spanish) and the uppercase recap level names use tr();
     3. drawOne() draws a single illustration large on a clean background (for the lab stations). */
export const ES_LABELS={"Organelle": "Orgánulo", "Cell": "Célula", "Tissue": "Tejido", "Organ": "Órgano", "Organ system": "Sistema de órganos", "Organism": "Organismo", "Chloroplast": "Cloroplasto", "Mitochondrion": "Mitocondria", "Palisade mesophyll cell": "Célula del mesófilo en empalizada", "Cardiac muscle cell": "Célula del músculo cardíaco", "Palisade mesophyll tissue": "Tejido en empalizada", "Cardiac muscle tissue": "Tejido muscular cardíaco", "Leaf": "Hoja", "Heart": "Corazón", "Shoot system": "Sistema del tallo y hojas", "Circulatory system": "Sistema circulatorio", "Sunflower": "Girasol", "Human": "Ser humano", "Water": "Agua", "Sugars": "Azúcares", "Flower": "Flor", "Stem": "Tallo", "Blood vessels": "Vasos sanguíneos", "Lungs": "Pulmones", "Muscle": "Músculo", "PLANT": "PLANTA", "ANIMAL": "ANIMAL", "LEVELS OF ORGANISATION": "NIVELES DE ORGANIZACIÓN", "From chloroplast to sunflower": "Del cloroplasto al girasol", "From mitochondrion to human": "De la mitocondria al ser humano", "Each example is part of the next level.": "Cada ejemplo forma parte del siguiente nivel.", "Name all six levels in order.": "Nombra los seis niveles en orden.", "Which level do these two examples show?": "¿Qué nivel muestran estos dos ejemplos?"};
export function createLevelsArt(canvas){
const seconds=8;
// Each level has a definition and two examples. A | separates caption lines.
const scenes=[
 ['Organelle','An organelle is a structure inside a cell that does a particular job.',
 ['Chloroplast','Absorbs light for photosynthesis,|helping the plant make sugars.',plastid],
 ['Mitochondrion','Releases energy in aerobic respiration.|Plant cells also have mitochondria.',mitochondrion]],
 ['Cell','A cell is the smallest living unit of an organism.',
 ['Palisade mesophyll cell','This leaf cell contains many chloroplasts|to absorb as much light as possible.',plantCell],
 ['Cardiac muscle cell','This heart cell uses energy from|respiration to contract and relax.',heartCell]],
 ['Tissue','A tissue is a group of cells working together to do a particular job.',
 ['Palisade mesophyll tissue','Closely packed cells near the top of|the leaf absorb light for photosynthesis.',plantTissue],
 ['Cardiac muscle tissue','Connected muscle cells contract together|to squeeze the chambers of the heart.',heartTissue]],
 ['Organ','An organ contains different tissues that work together.',
 ['Leaf','Palisade tissue makes sugars. Veins|bring water in and carry sugars away.',leaf],
 ['Heart','Muscle tissue contracts and valves|keep blood moving in one direction.',heart]],
 ['Organ system','An organ system is a group of organs that work together.',
 ['Shoot system','The stem supports the leaves and flower.|It transports water and sugars.',shoot],
 ['Circulatory system','The heart pumps blood through vessels|to deliver oxygen and nutrients to cells.',circulation]],
 ['Organism','An organism is one complete living thing.',
 ['Sunflower','The roots absorb water. The shoot uses|that water to help make sugars for growth.',sunflower],
 ['Human','The lungs take in oxygen. The circulatory|system delivers it to working muscles.',human]],
 ['Sunflower recap'],['Human recap']
];
const c=canvas.getContext('2d');
const {sin,cos,PI,sqrt,pow,abs,min,max,exp}=Math, tau=PI*2;
const white='#f4fbff',dark='#061124',blue='#5bdfff',mint='#63ebcd',gold='#ffce6b';
let accent,hidden=false,seed,tr=s=>s;
function rand(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}
function clamp(n){return min(1,max(0,n))}
function smooth(n){let f=clamp(n);return f*f*(3-2*f)}
function wrap(n){return n-Math.floor(n)}
function fade(col,a){return col+Math.round(255*clamp(a)).toString(16).padStart(2,'0')}
function stops(g,arr){arr.forEach((v,i)=>Array.isArray(v)?g.addColorStop(...v):g.addColorStop(i/(arr.length-1),v));return g}
function lin(x,y,u,v,...arr){return stops(c.createLinearGradient(x,y,u,v),arr)}
function radial(x,y,r,...arr){return stops(c.createRadialGradient(x,y,0,x,y,r),arr)}
function paint(p,f,s,w){if(f){c.fillStyle=f;c.fill(p)}if(s){c.strokeStyle=s;c.lineWidth=w||1;c.stroke(p)}return p}
function path(d,...a){return paint(new Path2D(d),...a)}
function ellipse(x,y,r,h,f,s,w,rot=0){let p=new Path2D();p.ellipse(x,y,r,h,rot,0,tau);return paint(p,f,s,w)}
function box(x,y,w,h,r,...a){let p=new Path2D();p.roundRect(x,y,w,h,r);return paint(p,...a)}
function line(x,y,X,Y,s,w=1){let p=new Path2D();p.moveTo(x,y);p.lineTo(X,Y);paint(p,null,s,w)}
function at(x,y,angle=0,s=1,h=s){c.save();c.translate(x,y);c.rotate(angle);c.scale(s,h)}
function glow(x,y,r,col,a=.5){ellipse(x,y,r,r,radial(x,y,r,fade(col,a),fade(col,0)))}
function txt(str,x,y,size,col=white,weight=600,align='left',space=0){
 str=tr(str);
 c.letterSpacing=space+'px';c.textAlign=align;c.font=weight+' '+size+'px "Segoe UI", Arial, sans-serif';c.fillStyle=col;c.fillText(str,x,y);c.letterSpacing='0px'
}
function arrow(x,y,X,Y,col,w=3){at(X,Y,Math.atan2(Y-y,X-x));let d=Math.hypot(x-X,y-Y);line(-d,0,-6,0,col,w);path('M0 0L-13 -7L-11 0L-13 7Z',col);c.restore()}
function ball(x,y,r,col){ellipse(x,y,r,r,radial(x-r*.35,y-r*.4,r*1.55,'#efffff',col,fade(col,.25)),fade(col,.7),.8)}

function chloroplast(x,y,r,a=0,energy=0){
 at(x,y,a,r/20);
 if(energy)glow(0,0,43,'#faff68',energy*.82);
 ellipse(0,0,20,11,radial(-5,-5,28,'#eaff84','#7bd939','#148243','#075332'),'#caff83',1.3);
 for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++)line(j*10-3,i*3,j*10+3,i*3,'#146b37',1.9);
 c.restore()
}


const green='#a5ef8e',pink='#ff9e98',red='#ff606a',aqua='#5dd6ff';
function beat(t){let u=wrap(t*9);return smooth(u/.21)*(1-smooth((u-.24)/.38))}
function pulse(x,y,k,r,col){glow(x,y,r,col,.6*max(0,sin(k*tau))**4)}
function nucleus(x,y,r,angle=0){
 at(x,y,angle);ellipse(0,0,r,r*.78,radial(-r*.3,-r*.33,r*1.5,'#efd0ff','#8a59c7','#42236b'),'#e4b9ff',1.6);
 ellipse(2,1,r*.36,r*.28,'#54338d');c.restore()
}
function light(x,y,t,intensity=1){
 let p=wrap(t);c.save();c.globalAlpha=sin(p*PI)*intensity;
 arrow(x+30-30*p,y-70+70*p,x+10-30*p,y-22+70*p,gold,3);c.restore()
}
// Each drawing uses its own local origin at the centre of the illustration.
function plastid(t){
 at(0,11,-.13+.035*sin(tau*t));
 ellipse(0,0,164,82,radial(-39,-47,228,'#bcec66','#339f61','#125642','#0a302c'),'#d6ffa9',4);
 ellipse(0,0,157,75,null,'#6fdb89',3);
 for(let y of [-19,6,24])line(-114,y,112,y-3,'#95c962',4);
 for(let j=-2;j<=2;j++){
  let x=j*57,y=sin(j*5)*9,rows=abs(j)===2?4:6;
  for(let i=0;i<rows;i++){
   let v=y+(rows/2-i)*11;
   ellipse(x,v,24,8,'#114834','#8ada6c',1.6);
   ellipse(x,v-3,24,7,lin(x,v-11,x,v+4,'#9eec60','#3f9b43','#147339'),'#95e566',1)
  }
  pulse(x,y-19,3*t+j*.12,45,'#fffe78')
 }
 c.restore();
 for(let i=0;i<4;i++)light(-124+i*64,-55,3*t+i*.22)
}
function miniMito(x,y,s,a=0){
 at(x,y,a,s);
 let d='M-43 1 C-44 -21 -23 -24 -5 -18 Q8 -14 19 -18 C49 -26 53 15 27 19 Q7 16 -6 18 C-21 22 -42 22 -43 1Z';
 path(d,lin(0,-21,0,22,'#ffd997','#e87448','#922944'),'#ffbd7c',1.35);
 let q='M-38 2 Q-35 -14 -30 -12';
 for(let i=-30;i<30;i+=10)q+=' c5 0 1 21 6 23 s-1 -23 4 -23';
 q+=' Q40 -14 38 2 Q34 18 19 14 Q2 12 -19 15 Q-38 16 -38 2';
 path(q,'#762641','#ffce8a',1.55);c.restore()
}
function mitochondrion(t){
 at(0,0,.17+.04*cos(t*tau),3.82);
 miniMito(0,0,1);
 for(let i=0;i<5;i++){
  let p=wrap(3*t+i*.2),x=-27+13*i,y=(i%2?1:-1)*(12+18*p);
  glow(x,y,6,gold,.8*sin(PI*p));c.save();c.globalAlpha=sin(PI*p);ball(x,y,1.28,gold);c.restore()
 }
 c.restore()
}
function palisade(t){
 box(-62,-115,124,230,18,lin(-62,0,62,0,'#479548','#245d42','#34733a'),'#b0ee7e',4);
 box(-39,-84,78,167,27,radial(-15,-46,147,'#459f91','#18536a','#173d51'),'#85dbad',1.8);
 for(let i of [-1,1]){
  for(let j=0;j<5;j++)chloroplast(i*46,-74+j*37+3*sin(t*tau+i+j),16,1.55+.13*cos(j),.1+.8*max(0,cos(3*t*tau+j*.57))**6);
  for(let j=-1;j<=1;j++)chloroplast(j*32,i*98,14,.09*j,.18+.58*cos(t*tau*3+j))
 }
 nucleus(18,49,16,.6)
}
function plantCell(t){
 at(0,7,0,.95);palisade(t);c.restore();
 for(let j=0;j<3;j++)light(-66+j*54,-75,t*3+j*.3);
 if(!hidden&&!small){
  line(45,-25,104,-61,'#bfead4',1.5);ellipse(45,-25,3,3,green);
  txt('Chloroplast',108,-59,17,green,600)
 }
}
function plantTissue(t){
 for(let i=-2;i<=2;i++){
  at(79*i,9,0,.602,.84);palisade(t+.043*i);c.restore();light(i*79,-84,3*t+i*.15)
 }
}
function fibre(t,detailed=true){
 // Shortening of repeated bands shows contraction of the muscle cell.
 let f=beat(t);at(0,0,0,1-.15*f,1+.085*f);
 let d='M-164 -42 Q-112 -53 -65 -38 C-16 -23 26 -35 68 -47 L142 -74 L157 -33 L86 -5 Q71 2 94 7 L156 21 L147 65 L60 46 Q-16 31 -69 43 Q-127 52 -164 42Z';
 let p=path(d,lin(0,-65,0,68,'#a72a52','#fa8180','#c43c51','#ff8980','#952047'),'#ffb1a0',2.6);
 c.save();c.clip(p);
 for(let j=-10;j<=10;j++){
  line(j*17,-90,j*17,85,'#65143577',6);
  line(j*17+6,-90,j*17+6,85,'#ffdcc083',2.3)
 }
 for(let y=-70;y<70;y+=9)line(-176,y,172,y,'#ffdac438',1.1);
 c.restore();
 nucleus(-28,0,24);
 for(let [x,y] of [[-106,-22],[-89,22],[32,-21],[48,21],[104,-36],[109,35]])miniMito(x,y,.32);
 c.restore()
}
function heartCell(t){
 at(0,0,-.08);fibre(t);c.restore();
 let X=171-22*beat(t);
 for(let j of [-1,1])arrow(j*X,94,j*(X-51),94,pink,3);
 if(!hidden&&!small){
  let x=-107+17*beat(t);line(x,-14,-82,-84,'#ffe8cf',1.6);ellipse(x,-14,3,3,gold);txt('Mitochondrion',-75,-80,17,gold)
 }
}
function heartTissue(t){
 let v=beat(t);at(0,0,-.1,1-.11*v,1+.035*v);
 for(let j=-1;j<=1;j++){
  at(0,66*j);box(-195,-29,390,58,12,lin(0,-29,0,29,'#fdb09b','#d34b61','#8e203f','#f67e75'),'#ffac93',2);
  for(let k=-17;k<=17;k++){line(11*k,-28,11*k,28,'#7d234b8f',4);line(11*k+4,-28,11*k+4,28,'#ffd6a654',2)}
  for(let k of [-1,0,1]){
   let x=126*k+j*13;nucleus(x,0,14);
   if(k<1)path('M'+(x+58)+' -29l5 11 -6 13 6 11 -6 11 3 12',null,'#522041',5)
  }
  c.restore()
 }
 for(let j of [-1,1]){at(22*j,33*j,.52*j);box(-26,-12,52,24,6,'#dc6570','#ff9d9d',1);c.restore()}
 let p=wrap(t*9);if(p<.21){glow(-190+p*1800,0,87,gold,.38)}
 c.restore()
}

// Leaf blade with paired veins and a petiole.
function blade(t,flow=true){
 line(-202,0,-74,0,'#95c85a',11);
 let d='M-142 0 C-180 -42 -111 -119 -14 -93 Q70 -80 168 0 Q79 85 -14 94 C-121 115 -171 35 -142 0Z';
 let p=path(d,lin(0,-96,0,96,'#acf365','#51ad42','#17804a','#0e513a'),'#9ada64',3);
 c.save();c.clip(p);
 for(let j of [-1,1])for(let i=0;i<10;i++){
  let x=-132+i*31,h=j*(96-i*6);
  path('M'+x+' 0 q40 '+(h*.28)+' 71 '+h,null,'#c7ed7999',3);
  for(let k=1;k<4;k++)line(x+17*k,h*.2*k,x+17*k+26,h*(.2*k+.05),'#e1f89e5c',1.6)
 }
 c.restore();line(-183,0,158,0,'#d2f178',4);
 if(flow)for(let j=0;j<6;j++){
  let p=wrap(2*t+j/6);
  ball(-193+p*314,-5,4.7,blue);ball(121-p*314,6,4.4,gold)
 }
}
function leaf(t){
 at(5,0,-.32+.05*sin(t*tau*2),.93);blade(t,!small);c.restore();
 if(!small&&!hidden){
  ball(-184,-94,5,blue);txt('Water',-172,-88,17,white);
  ball(110,93,5,gold);txt('Sugars',121,99,17,white)
 }
}
function flower(t){
 for(let j=0;j<28;j++){
  at(0,0,tau*j/28,.91+.11*cos(j*7)+.022*sin(t*tau+j));
  path('M-9 -13 Q-18 -36 0 -56 Q17 -39 9 -15Z',lin(0,-55,0,-10,'#fff28d','#ffbc14','#c05e11'),'#ec8d14',.8);
  c.restore()
 }
 ellipse(0,0,29,29,radial(-6,-9,39,'#94531f','#55281b','#251724'),'#ffb626',2);
 for(let i=0;i<126;i++){let a=i*2.39996,r=2.34*sqrt(i);ellipse(r*cos(a),r*sin(a),1.45,1.45,i%3?'#bb7231':'#f3a644')}
}
function stem(t,full){
 let swing=sin(2*tau*t)*7+3*sin(3*tau*t);
 let b=full?70:118;
 if(full){
  // Soil cross-section with a branching root system.
  box(-170,b,340,74,13,lin(0,b,0,144,'#75472b','#342136','#111c2b'));
  line(-167,b,167,b,'#bd8c4e',2);
  seed=721;
  for(let i=0;i<70;i++)ellipse(rand()*309-156,b+rand()*64+4,2.2,1.6,'#efa15853');
  for(let i=-4;i<=4;i++){
   let X=i*25,Y=b+67-abs(i)*6;
   path('M0 '+b+' Q'+(X*.25)+' '+(b+21)+' '+X+' '+Y,null,'#e7b77b',3.3);
   for(let j of [-1,1])line(X*.6,b+(Y-b)*.7,X*.7+j*12,Y,'#db9a6a',1.6);
   if(i%2===0){let p=wrap(3*t+i*.2);ball(X*(1-p),Y+(b-Y)*p,3.8,blue)}
  }
 }
 let top=full?-83:-72;
 let d='M0 '+b+' Q-10 20 '+swing+' '+top;
 path(d,null,'#3a7731',12);path(d,null,'#89c850',6);
 for(let j=0;j<4;j++){
  let side=j%2?1:-1,x=swing*.3-3,y=(full?56:89)-j*(full?34:40);
  at(x,y,side*(-.25+.08*cos(j+2*tau*t)),side*(.38-.035*j),.34-.027*j);c.translate(201,0);blade(t,false);c.restore()
 }
 for(let i=0;i<6;i++){let q=wrap(2*t+i/6);ball(-17*q*(1-q)+swing*q*q,b+(top-b)*q,3.6,blue)}
 at(swing,top,.06*sin(t*tau),full?.91:1.09);flower(t);c.restore()
}
function shoot(t){
 stem(t,false);
 if(!small&&!hidden){
  line(45,-80,115,-91,'#beeac5');txt('Flower',123,-86,17,gold);
  line(-4,12,-114,-6,'#bde2c2');txt('Stem',-122,0,17,green,600,'right');
  line(94,61,148,87,'#bde2c2');txt('Leaf',154,94,17,green)
 }
}
function sunflower(t){at(0,0,0,.92);stem(t,true);c.restore()}
function vessel(d,col,w){
 path(d,null,'#3b2340',w+2);path(d,null,col,w);
 c.save();c.translate(-w*.17,-w*.1);path(d,null,'#ffffff50',w*.23);c.restore()
}
function heart(t){
 let v=beat(t);
 at(0,2,-.12+.045*v,.96-.063*v,1-.081*v);
 vessel('M-53 15Q-66 -35 -63 -105','#428dce',25);
 vessel('M-6 -32C-12 -134 74 -138 69 -52','#c33644',32);
 for(let j=0;j<3;j++)vessel('M'+(13+16*j)+' -96 l'+(j*6-5)+' -24','#e04d4b',11);
 vessel('M27 -20 Q37 -65 92 -69','#428fcf',19);
 path('M-66 -44C-104 -14 -83 41 -31 76 Q7 99 39 121 Q70 134 84 79 C111 -5 85 -72 36 -64 Q-28 -77 -66 -44Z',radial(-40,-32,173,'#ffb188','#ed5759','#a22144','#4f1535'),'#ff8278',2.5);
 path('M-24 -34C18 -41 56 -25 76 -7Q42 -17 32 13Q19 63 42 119 Q5 73 1 34Q-6 -7 -24 -34Z','#8a254568');
 path('M-82 1Q-104 -65 -58 -71 Q-34 -76 -9 -55 Q-25 -20 -82 1Z',radial(-57,-48,52,'#ff9880','#941e42'),'#ff9784',1.7);
 vessel('M-6 -37 Q-11 -84 -92 -72','#397fbc',17);
 vessel('M0 -29 Q5 -65 43 -84','#61a6db',24);
 path('M40 -49 Q79 -81 89 -27 Q81 -9 45 -23Z','#bc3c4f','#ff9482',1.8);
 for(let [d,w] of [['M18 -30 Q-6 4 22 46 L49 100',6],['M6 -7 Q-30 21 -66 17',4],['M-34 11 L-38 35',3],['M20 37Q58 30 77 2',4],['M40 31 L69 55',3],['M24 51L3 65',3]])vessel(d,'#ff9c7d',w);
 c.restore();
 if(!small)for(let j=0;j<3;j++){
  let p=wrap(t*3+j/3);
  c.save();c.globalAlpha=sin(PI*p);
  ball(-50-3*p,-130+47*p,4.4,blue);
  ball(28+8*p,-91-44*p,4.5,'#ff9e97');c.restore()
 }
}
// Front view. Body consistently faces the viewer. Flow is schematic.
function body(t,showSystem){
 let d='M-12 -99 Q-10 -91 -24 -89 Q-40 -87 -44 -71 L-51 -38 L-66 -3 Q-74 11 -66 19 Q-61 18 -57 6 L-56 0 Q-42 -14 -37 -34 L-29 -55 Q-21 -31 -26 -16 Q-36 8 -28 38 L-22 76 Q-25 87 -19 112 L-18 129 L-26 139 Q-28 143 -10 142 L-8 133 L-5 97 L-6 72 L0 25 L6 72 L5 97 L8 133 L10 142 Q28 143 26 139 L18 129 L19 112 Q25 87 22 76 L28 38 Q36 8 26 -16 Q21 -31 29 -55 L37 -34 Q42 -14 56 0 L57 6 Q61 18 66 19 Q74 11 66 -3 L51 -38 L44 -71 Q40 -87 24 -89 Q10 -91 12 -99 Z';
 let skin=showSystem?'#285273':'#ba795a',rim=showSystem?'#86c9e6':'#edb58b';
 path(d,lin(-65,0,65,0,skin,showSystem?'#173653':'#edb284',skin),rim,1.6);
 ellipse(0,-117,18,23,showSystem?'#255176':'#dd9e73',rim,1.6);
 if(!showSystem){
  path('M-17 -113 Q-28 -146 3 -143 Q22 -142 18 -114 L13 -128 Q-2 -122 -12 -127Z','#34212e');
  for(let j of [-1,1]){ellipse(j*7,-115,1.5,2,'#31222a');ellipse(j*18,41,7,25,fade('#e44239',.56+.33*sin(4*tau*t+j)),null,1,j*.12)}
  path('M-5 -105 Q0 -102 5 -105',null,'#7b4736',1.2);
  path('M-30 -12 Q0 -5 30 -12 L32 19 L3 21 L0 16 L-3 21 L-32 19Z','#1c4978');
  path('M-16 -89 Q0 -63 16 -89 L27 -88 L27 -13 Q0 -6 -27 -13 L-27 -88Z','#16577e');
  for(let j of [-1,1]){
   at(j*10,-61,0,1+.1*sin(t*tau*3));ellipse(0,0,9,16,'#ff9c90','#ffd8bb',1.3,j*.2);c.restore()
  }
  line(0,-90,0,-70,'#ffb5a5',4);
 }
 for(let j of [-1,1]){
  for(let k of [-1,1]){
   let col=k>0?'#ff6b68':'#59c9ff';
   let pts=[[2,-57],[k*4,-22],[j*16+k*3,6],[j*15+k*3,70],[j*13+k*2,131]];
   if(!showSystem)pts=pts.slice(0,4);
   let list=[pts];
   if(showSystem)list.push([[2,-57],[j*30,-78+k*3],[j*42+k*3,-36],[j*62+k*2,5]],[[3,-57],[j*6+k*2,-94],[j*11+k*2,-118],[j*4+k*2,-132]]);
   for(let ps of list){
    let p=new Path2D();ps.forEach(([x,y],i)=>i?p.lineTo(x,y):p.moveTo(x,y));
    paint(p,null,col,2.6);
    let a=wrap(3*t*k+j*.12)*(ps.length-1),i=Math.floor(a),r=a-i;
    ball(ps[i][0]*(1-r)+ps[i+1][0]*r,ps[i][1]*(1-r)+ps[i+1][1]*r,2.8,k>0?'#ffaea4':'#c1f1ff')
   }
  }
 }
 glow(5,-54,20,red,.5+.4*beat(t));at(4,-56,0,.107);heart(t);c.restore()
}
function circulation(t){
 at(0,0,0,.94);body(t,true);c.restore();
 if(!small&&!hidden){
  line(6,-51,88,-69,white);txt('Heart',94,-63,17,pink);
  line(-13,52,-80,71,white);txt('Blood vessels',-86,77,17,blue,600,'right')
 }
}
function human(t){
 at(0,0,0,.94);body(t,false);c.restore();
 if(!small&&!hidden){
  line(-12,-58,-86,-69,white);txt('Lungs',-95,-63,17,pink,600,'right');
  line(19,40,89,54,white);txt('Muscle',96,60,17,pink)
 }
}

let small=false;
const levelNames=scenes.slice(0,6).map(s=>s[0]);
function render(index,t){
 seed=578;small=false;
 c.setTransform(canvas.width/1024,0,0,canvas.height/576,0,0);
 c.lineCap='round';c.lineJoin='round';c.fillStyle=dark;c.fillRect(0,0,1024,576);
 if(index>=6){recap(index===6?1:2,t);return}
 glow(252,267,298,'#26846d',.21);glow(772,267,296,'#aa464a',.17);
 for(let i=0;i<136;i++)ellipse(31+rand()*959,132+rand()*260,.65+rand(),.8,'#a7c6f24a');
 const pos=[98,260,408,549,724,923];
 for(let i=0;i<6;i++){
  let x=pos[i],active=i===index;
  let bw=[130,90,105,104,164,136][i];
  if(active)box(x-bw/2,16,bw,42,18,'#ffe093');
  txt(hidden?String(i+1):levelNames[i],x,44,19,active?dark:'#c1d5e3',active?700:500,'center');
  if(i<5){at([185,333,478,624,832][i],37);path('M-4 -6L2 0L-4 6',null,'#7493a7',2.5);c.restore()}
 }
 txt(hidden?'Which level do these two examples show?':scenes[index][1],512,94,23,white,600,'center');
 line(512,130,512,515,'#2e4154',1.3);
 for(let side=1;side<=2;side++){
  let x=side===1?257:767,col=side===1?green:pink;
  txt(side===1?'PLANT':'ANIMAL',x,133,16,col,700,'center',2.8);
  let [name,caption,draw]=scenes[index][side+1];
  at(x,276,0,.955);draw(t);c.restore();
  txt(hidden?'?':name,x,444,29,col,700,'center');
  if(!hidden)caption.split('|').forEach((v,i)=>txt(v,x,481+i*28,21,white,400,'center'))
 }
 txt('LEVELS OF ORGANISATION',35,554,13,'#99b2cb',700,'left',1.65);
 box(280,547,663,5,2.5,'#20324a');
 box(280,547,663*(index+t)/8,5,2.5,'#88ddd2');txt((index+1)+' / 8',992,555,15,'#bed3ea',600,'right')
}
function recap(side,t){
 small=true;
 const col=side===1?green:pink;
 txt('LEVELS OF ORGANISATION',512,32,15,col,700,'center',2.3);
 txt(side===1?'From chloroplast to sunflower':'From mitochondrion to human',512,74,33,white,700,'center');
 for(let i=0;i<6;i++){
  let x=183+(i%3)*329,y=181+224*Math.floor(i/3),active=Math.floor(min(.999,t)*6)===i;
  if(active){box(x-152,y-86,304,211,21,fade(col,.085),col,2);glow(x,y,112,col,.1)}
  let [n,caption,draw]=scenes[i][side+1];
  at(x,y-13,0,[.5,.47,.46,.46,.43,.43][i]);draw(t);c.restore();
  txt((i+1)+'   '+(hidden?'?':tr(levelNames[i]).toUpperCase()),x,y+68,14,col,700,'center',1.2);
  if(!hidden)txt(n,x,y+99,20,white,650,'center')
 }
 txt(hidden?'Name all six levels in order.':'Each example is part of the next level.',512,559,17,'#b9cde5',500,'center');
 small=false
}
/* ---- ADDED: single-illustration renderer for the lab stations ---- */
function scaleFor(W,H){return min(W/470,H/392)}
function drawOne(side,level,t,o={}){
 // side: 1 = plant example, 2 = animal example. level: 0..5. t: 0..1 cycle.
 small=false;hidden=!!o.hidden;seed=578;
 const W=canvas.width,H=canvas.height,col=side===1?green:pink;
 c.setTransform(1,0,0,1,0,0);c.lineCap='round';c.lineJoin='round';c.fillStyle=dark;c.fillRect(0,0,W,H);
 const s=scaleFor(W,H)*(o.zoom||1);
 glow(W/2,H/2,H*.62,side===1?'#26846d':'#aa464a',.3);
 for(let i=0;i<90;i++)ellipse(rand()*W,rand()*H,(.65+rand())*W/1000+.4,(.65+rand())*W/1000+.4,'#a7c6f24a');
 at(W/2+(o.dx||0)*s,H/2+(o.dy||0)*s,0,s);scenes[level][side+1][2](t);c.restore();
 return {s,W,H,col}
}
function setLang(es){tr=es?(str=>ES_LABELS[str]||str):(str=>str)}
function setHidden(v){hidden=!!v}
function renderFull(i,t,o={}){hidden=!!o.hidden;render(i,t)}
return {drawOne,scaleFor,setLang,setHidden,renderFull,scenes,levelNames,ctx:c,tr:s=>tr(s),beat,wrap,smooth}
}
