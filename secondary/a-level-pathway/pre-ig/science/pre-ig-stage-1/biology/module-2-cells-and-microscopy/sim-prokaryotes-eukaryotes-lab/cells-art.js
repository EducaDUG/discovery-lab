/* Prokaryotes & Eukaryotes art - extracted VERBATIM from Prokaryotes_and_Eukaryotes.html (supplied by Diego, 2026-12-16).
   All eight scene drawings, helper functions and the full-slide render() are unchanged.
   Only these additions were made (same pattern as the Cells in Action art of sim-specialised-cells-lab):
     1. everything is wrapped in createCellArt(canvas) so it can be mounted on any canvas;
     2. tag() also records each label's pointer position in `tags` (used for tap hotspots) and txt()/tag()
        run their text through `tr` (Spanish);
     3. renderArt() draws just the artwork (no title panel); scenes 0 and 7 use the full 16:9 canvas. */
export const ES_LABELS={"Prokaryote": "Procariota", "Eukaryote": "Eucariota", "No nucleus": "Sin núcleo", "Nucleus present": "Con núcleo", "Both cells have DNA, a cell membrane, cytoplasm and ribosomes.": "Ambas células tienen ADN, membrana celular, citoplasma y ribosomas.", "Where is the DNA?": "¿Dónde está el ADN?", "Which cell has a nucleus?": "¿Qué célula tiene núcleo?", "Plant cell": "Célula vegetal", "Animal cell": "Célula animal", "Both are eukaryotic.": "Las dos son eucariotas.", "The purple ring marks the nucleus in each cell.": "El anillo morado marca el núcleo de cada célula.", "Look for a membrane around the DNA.": "Busca una membrana alrededor del ADN.", "Are plant and animal cells prokaryotic or eukaryotic?": "¿Las células vegetales y animales son procariotas o eucariotas?", "DNA": "ADN", "Nucleus": "Núcleo", "Nucleoid": "Nucleoide", "Plasmid": "Plásmido", "Flagellum": "Flagelo", "Cell wall": "Pared celular", "Ribosomes": "Ribosomas", "Nuclear envelope": "Envoltura nuclear", "Pore": "Poro", "Messenger RNA": "ARN mensajero", "Cell membrane": "Membrana celular", "Mitochondrion": "Mitocondria", "Cytoplasm": "Citoplasma", "Chloroplast": "Cloroplasto", "Vacuole": "Vacuola", "Pseudopodium": "Pseudópodo", "Food": "Alimento", "Food vacuole": "Vacuola alimenticia", "Eyespot": "Mancha ocular", "DNA#2": "ADN", "Nucleus#2": "Núcleo"};
export function createCellArt(canvas){
// Each row contains title, colour, explanation, artwork, category and prompt.
// Use | for a title line break. All artwork is drawn locally on the canvas.
const seconds=8;
const scenes=[
 ['Two cell types','#63ebcd','Both cells have DNA. The difference is where it sits.',compare,'Compare','Which cell has a nucleus?'],
 ['Bacterium','#63ebcd','Its main DNA loop lies in a region called the nucleoid. No membrane surrounds this region. A rotating flagellum helps it swim.',bacterium,'Prokaryote','Where is the DNA? What helps this cell swim?'],
 ['Inside the|nucleus','#c9acff','A double membrane surrounds most of the cell’s DNA. Messenger RNA carries a copy of genetic instructions through a pore into the cytoplasm.',zoom,'Eukaryote','Which molecule leaves through a pore? What stays inside?'],
 ['Animal cell','#8fceff','This animal cell has a nucleus. Its mitochondria release energy from nutrients during aerobic respiration.',animal,'Eukaryote','Which structure tells you this is a eukaryote?'],
 ['Plant cell','#b1ec7d','This leaf cell has a nucleus too. Its chloroplasts absorb light for photosynthesis. A rigid wall supports the cell.',plant,'Eukaryote','Find the nucleus. Which structures absorb light for photosynthesis?'],
 ['Amoeba','#6eebf4','An amoeba is a single cell with a nucleus. It extends parts of its body around food and traps it in a food vacuole.',amoeba,'Single-celled eukaryote','Watch how this cell takes in food. Does it have a nucleus?'],
 ['Euglena','#b4ef6a','This single-celled eukaryote swims with a flagellum. Its chloroplasts capture light. Look for the nucleus between them.',euglena,'Single-celled eukaryote','This cell has a flagellum. Does that make it a bacterium?'],
 ['Class challenge','#ffd47c','Both belong to the eukaryotes.',challenge,'Challenge','Which cell type is eukaryotic?']
];
const c=canvas.getContext('2d');
const {sin,cos,PI,sqrt,pow,abs,min,max,exp}=Math, tau=PI*2;
const white='#f4fbff',dark='#061124',blue='#5bdfff',mint='#63ebcd',gold='#ffce6b';
let accent,hidden=false,seed,tags=[],tr=s=>s;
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
function tag(str,x,y,px,py,align='left',col=accent){
 let k=str;if(tags.some(g=>g.key===k))k=str+'#2';tags.push({key:k,x:px,y:py});
 if(hidden)return;str=tr(str);
 c.font='600 18px "Segoe UI",Arial,sans-serif';
 let w=c.measureText(str).width+24,l=align==='left'?x:x-w;
 let X=max(l+14,min(l+w-14,px)),Y=py>y?y+17:y-17;
 line(X,Y,px,py,'#0a1428bb',3.5);line(X,Y,px,py,'#c7e0ed',1.35);
 ellipse(px,py,4,4,col,'#0a1428',1.5);
 box(l,y-17,w,34,9,'#051122f5',fade(col,.55),1);
 txt(str,l+12,y+6,18,white)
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

// The gold strands represent DNA. The purple double rim is the nuclear envelope.
const violet='#caa9ff',orange='#ff9567';
function strand(t,rx,ry,smoothing=1){
 let p=new Path2D();
 for(let i=0;i<=240;i++){
  let u=i/240*tau;
  let x=rx*(.66*cos(u)+.2*cos(7*u+.45*sin(t*tau))+.095*sin(4*u+t*tau));
  let y=ry*(.51*sin(3*u)+.30*sin(8*u+.6*sin(t*tau))+.14*sin(u+t*tau));
  if(!i)p.moveTo(x,y);else p.lineTo(x,y)
 }
 p.closePath();paint(p,null,'#673509',5.4*smoothing);paint(p,null,'#ffcf55',3.6*smoothing);paint(p,null,'#fff8ab',1.15*smoothing)
}
function core(x,y,r,t,bright=0){
 at(x,y,0,r/65);
 glow(0,0,99,'#9247ff',.38+.21*bright);
 ellipse(0,0,65,65,radial(-23,-33,106,'#bc92ff','#7547bb','#42237c','#24163b'),'#e9cfff',2.6);
 ellipse(0,0,60,60,null,'#cfabff',1.8);
 for(let i=0;i<16;i++){
  let a=i*tau/16;ellipse(cos(a)*62.5,sin(a)*62.5,4,3,'#38216c','#ebd9ff',1,a)
 }
 for(let i=0;i<22;i++){let a=i*2.4,d=44+10*cos(i*75);ellipse(cos(a)*d,sin(a)*d,1.3,2,'#ffdfff85')}
 // Separate folded strands stand for linear nuclear chromosomes.
 for(let j=0;j<3;j++){
  let P=new Path2D();
  for(let i=0;i<=80;i++){
   let q=i/80,a=q*tau*1.9+j+.34*sin(t*tau+j);
   let y=(q-.5)*70+4*sin(2*a),x=(j-1)*25+10*cos(a)+4*sin(2.5*a+t*tau);
   if(!i)P.moveTo(x,y);else P.lineTo(x,y)
  }
  paint(P,null,'#663d1b',5);paint(P,null,'#ffce4e',3.5);paint(P,null,'#fff7ac',1.05)
 }
 ellipse(-12,11,12,12,radial(-16,6,19,'#ffb5ef','#9c55cd','#3d185e'),'#f4c7ff',1);
 if(bright>0)ellipse(0,0,71+5*bright,71+5*bright,null,fade('#f1ddff',bright),3);
 c.restore()
}
function mito(x,y,a,s,t){
 at(x,y,a,s);
 glow(0,0,42,orange,.15+.1*sin(t*tau));
 let d='M-31 2 C-32 -18 -8 -20 4 -13 C18 -7 26 -19 32 -5 C41 14 17 20 2 13 C-14 7 -23 24 -31 2Z';
 path(d,lin(0,-16,0,16,'#ffd69f','#f88a59','#a63c4e'),'#ffce9d',1.7);
 path('M-25 6 Q-27 -9 -20 -9 C-13 -9 -21 8 -14 5 S-11 -12 -6 -9 S-6 8 0 7 S3 -10 9 -6 S8 9 14 9 S17 -7 22 -6 Q30 -5 26 5',null,'#8e3346',2.8);c.restore()
}
function ripple(x,y,t,a=1,col=gold){
 let q=wrap(t);ellipse(x,y,8+24*q,8+24*q,null,fade(col,(1-q)*a),2.2)
}
function microbe(x,y,s,t,angle=0){
 at(x,y,angle,s);seed=1092;
 let flag=new Path2D();
 for(let i=0;i<=151;i+=1){
  let dy=(10+18*i/151)*sin(i*.071-t*tau*6)*smooth(i/32);
  if(!i)flag.moveTo(154,0);else flag.lineTo(154+i,dy)
 }
 paint(flag,null,'#197c82',7);paint(flag,null,'#93f6d8',3.5);
 for(let j=0;j<36;j++){
  let a=tau*j/36,X=cos(a)*(76+abs(cos(a))*14)+(cos(a)<0?-65:65),Y=sin(a)*85;
  line(X,Y,X+cos(a)*(14+14*rand()),Y+sin(a)*(14+14*rand()),'#56a7aa',2)
 }
 glow(0,0,192,'#18dbc4',.16);
 box(-164,-97,328,194,97,'#286c8587','#54acbe',2);
 box(-155,-88,310,176,88,lin(0,-88,0,88,'#acebc9','#4cc6ac','#257a84'),'#91ffdf',3);
 box(-144,-77,288,154,77,radial(-26,-29,172,'#126275','#0c484d','#072037'),'#0c5e62',5);
 box(-140,-73,280,146,73,null,'#76dfbb',2);
 for(let i=0;i<80;i++){
  let X=254*rand()-127,Y=128*rand()-64;
  if(Math.hypot(max(0,abs(X)-63),Y)>65||Math.hypot(X/85,Y/48)<1)continue;
  let dx=2*sin(t*tau+i),dy=2*cos(t*tau+i);
  ellipse(X+dx,Y+dy,3.2,2.7,'#a0e7ec','#4cacc3',1)
 }
 for(let [X,Y] of [[99,-18],[-108,12]])ellipse(X,Y,12,8,null,'#ffcf67',2.7,.5+.36*sin(t*tau));
 ball(37,56,3.8,'#b0ecff');strand(t,88,55,1.17);c.restore()
}
function animalModel(x,y,s,t,h=0){
 at(x,y,0,s);seed=1283;
 const body='M-173 -12 C-177 -92 -102 -166 -9 -156 C65 -148 151 -140 172 -42 C194 57 146 132 69 149 C-28 170 -64 124 -117 106 C-163 88 -178 45 -173 -12Z';
 glow(0,0,229,'#4583ff',.19);
 path(body,radial(-51,-87,267,'#337fad','#1b4e83','#0d2c54','#0a1e3b'),'#4276a2',11);
 path(body,null,'#9decff',3.4);
 for(let i=0;i<146;i++){
  let a=rand()*tau,r=81+rand()*65;
  ellipse(r*cos(a)*1.07+sin(t*tau+i)*2,r*sin(a)*.91,1.5+rand()*1.2,1.9,'#a5e7fc96')
 }
 for(let i=0;i<5;i++){
  let r=83+i*9;let d=new Path2D();d.arc(-12,-4,r,2.81,4.45);
  paint(d,null,'#113665',8);paint(d,null,'#73afeb',4);
  for(let j=0;j<12;j++){let a=2.9+.13*j;ellipse(-12+(r+3)*cos(a),-4+(r+3)*sin(a),1.8,1.8,'#d1f3ff')}
 }
 for(let i=0;i<5;i++){
  at(92+i*7,25+i*5,-.1);path('M-8 -30 Q15 -3 -7 26',null,'#173566',9);path('M-8 -30 Q15 -3 -7 26',null,'#72ebcf',5);c.restore()
 }
 for(let i=0;i<7;i++){let p=wrap(t*2+i/7);ball(89+50*p,-8-53*p+8*sin(i*4+p*tau),3.8,mint)}
 for(let [X,Y,a] of [[-100,67,.6],[28,-104,.2],[81,97,-.6],[-16,102,.3],[125,-65,.85]])mito(X+cos(t*tau+X)*3,Y+sin(t*tau+Y)*4,a+.19*sin(t*tau+X),.78,t);
 for(let [X,Y] of [[31,77],[-141,-47],[-64,-122],[144,29]])ball(X,Y,9+2*cos(t*tau+X),blue);
 core(-10,-3,68,t,h);c.restore()
}
function plantModel(x,y,s,t,h=0){
 at(x,y,0,s);seed=130;
 glow(0,0,231,'#6bdf83',.15);
 box(-188,-154,376,308,37,lin(0,-140,0,154,'#88c958','#3c7e48'),'#c8f395',6);
 box(-174,-140,348,280,27,lin(0,-132,0,140,'#43874c','#1c6351','#154449'),'#134632',5);
 box(-170,-136,340,272,26,null,'#adf8b1',2);
 for(let i=0;i<83;i++){let X=rand()*310-155,Y=rand()*246-123;ellipse(X,Y,1.7,1.7,'#d0faac81')}
 let vac='M-116 -50 Q-116 -87 -81 -87 H81 Q128 -87 121 -44 Q116 -17 87 -21 C10 -38 -4 37 1 60 Q4 90 -41 90 H-80 Q-116 90 -116 56Z';
 path(vac,radial(-57,-62,190,'#46988e','#256075','#173d56'),'#9ce5cd',3);
 path('M-99 -28 Q-107 -74 -68 -73 H36',null,'#b0f2d85a',5);
 for(let j=0;j<5;j++)for(let k of [-1,1]){
  let X=-125+62*j+4*k*sin(t*tau+j),Y=k*111;
  if(k===1&&j===2)continue;
  chloroplast(X,Y,23,.13*sin(j+t*tau),.32+.6*max(0,cos(t*tau*3+j)))
 }
 for(let j=-1;j<=1;j++)for(let k of [-1,1])chloroplast(k*145,j*60+5*sin(t*tau),21,PI/2+.1*j,.15);
 mito(-3,111,.2,.6,t);mito(61,-53,-.28,.64,t);
 core(67,46,50,t,h);c.restore()
}

// Opening comparison and closing classroom challenge.
function duo(t,quiz){
 let right=753,left=271,mid=quiz?298:307;
 let reveal=quiz?t>.48&&!hidden:!hidden;
 glow(left,mid,274,quiz?'#85e779':mint,.105);
 line(512,136,512,438,'#293b56',1.6);
 txt(quiz?'Are plant and animal cells prokaryotic or eukaryotic?':hidden?'Which cell has a nucleus?':'Where is the DNA?',512,109,quiz?30:37,white,700,'center');
 if(!quiz){
  let dx=9*cos(t*tau),dy=5*sin(t*tau);
  microbe(213+dx,mid+dy,.89,t,.11);
  animalModel(right,mid,.805,t,.41+.51*sin(t*tau*3));
  if(!hidden){
   txt('Prokaryote',left,151,27,mint,700,'center');
   txt('Eukaryote',right,151,27,violet,700,'center');
   tag('DNA',65,414,205+dx,mid+dy,'left',gold);
   tag('Nucleus',976,400,794,316,'right',violet);tag('DNA',534,400,728,321,'left',gold);
   txt('No nucleus',left,481,24,mint,700,'center');
   txt('Nucleus present',right,481,24,violet,700,'center');
   txt('Both cells have DNA, a cell membrane, cytoplasm and ribosomes.',512,522,20,'#d7e4fa',500,'center')
  }
 }else{
  plantModel(left,mid,.81,t,reveal?1:0);
  animalModel(right,mid,.83,t,reveal?1:0);
  txt('Plant cell',left,152,22,'#b1ee8a',650,'center');txt('Animal cell',right,152,22,blue,650,'center');
  if(reveal){
   tag('Nucleus',58,407,295,347,'left',violet);tag('Nucleus',964,407,790,317,'right',violet);
   txt('Both are eukaryotic.',512,480,32,mint,700,'center');
   txt('The purple ring marks the nucleus in each cell.',512,517,21,white,500,'center')
  }else{
   txt('Look for a membrane around the DNA.',512,495,24,gold,600,'center');
   if(!hidden)box(372,514,280*clamp(1-t/.48),5,2,gold)
  }
 }
}
function compare(t){duo(t,false)}
function challenge(t){duo(t,true)}
function bacterium(t){
 let x=642+22*cos(t*tau),y=297+12*sin(t*tau);
 microbe(x,y,1.12,t,-.09);
 tag('Nucleoid',431,116,x-25,y-21,'left',gold);
 tag('Plasmid',947,117,x+108,y-30,'right',gold);
 tag('Flagellum',975,409,x+243,y-21+20*sin(63*.071-t*tau*6),'right',mint);
 tag('Cell wall',437,467,x-84,y+97);
 tag('Ribosomes',627,504,x+47,y+59,'left',blue)
}
function zoom(t){
 let X=649,Y=297;
 glow(X,Y,282,'#a75af6',.21);core(X,Y,156,t);
 for(let j=0;j<2;j++){
  let p=wrap(2*t+j*.5);
  let sx=X+75+p*208;
  let P=new Path2D();
  for(let i=0;i<=41;i++){
   let x=sx+i,y=Y+sin(i*.46+8*p)*4;
   if(i===0)P.moveTo(x,y);else P.lineTo(x,y);
   if(i%5===0)line(x,y,x,y+5,mint,1.9)
  }
  paint(P,null,'#15686c',6);paint(P,null,'#a0ffe1',3);
 }
 tag('Nuclear envelope',410,100,570,165,'left',violet);
 tag('DNA',429,466,593,350,'left',gold);
 tag('Pore',936,173,801,296,'right',blue);
 tag('Messenger RNA',976,423,X+96+208*wrap(2*t),298,'right',mint)
}
function animal(t){
 animalModel(689,294,1.12,t);
 tag('Nucleus',415,148,620,256,'left',violet);
 tag('Cell membrane',973,114,867,205,'right');
 tag('Mitochondrion',975,471,783,402,'right',orange);
 tag('Cytoplasm',427,469,624,373)
}
function plant(t){
 plantModel(690,300,1.14,t);
 tag('Cell wall',405,101,486,151,'left','#bbff85');
 tag('Chloroplast',955,92,830,173,'right','#baff7e');
 tag('Vacuole',419,496,614,322,'left',blue);
 tag('Nucleus',971,500,769,375,'right',violet)
}
function amoeba(t){
 let f=smooth((t-.11)/.45),q=smooth((t-.57)/.36);
 let reach=107+119*f-90*q,tip=62-57*f,back=86+45*f;
 at(633,294);
 glow(0,0,220,'#24c1c7',.18);
 // Two flexible pseudopodia extend, meet and seal the food vacuole.
 let P=new Path2D();P.moveTo(-128,-52);
 let w=10*sin(t*tau*3);
 P.bezierCurveTo(-186+w,-135,-84,-97,-58,-135);
 P.bezierCurveTo(-20,-185-w,23,-116,35,-111);
 P.bezierCurveTo(65,-94,reach-4,-124+w,reach,-tip);
 if(f<.997){
  P.bezierCurveTo(reach-7,-tip+16,back,-93,back,0);
  P.bezierCurveTo(back,93,reach-7,tip-16,reach,tip)
 }else{P.lineTo(reach,tip)}
 P.bezierCurveTo(reach-1,102+w,117,67,83,97);
 P.bezierCurveTo(47,127,-2,188+w,-41,123);
 P.bezierCurveTo(-69,78,-123,154,-142,85);
 P.bezierCurveTo(-154,50,-201+w,19,-152,-10);
 P.quadraticCurveTo(-114,-26,-128,-52);
 paint(P,radial(-53,-79,271,'#459da0','#185e79','#0c414e'),'#75f0e5',5);
 c.save();c.clip(P);seed=227;
 for(let i=0;i<140;i++){let x=rand()*298-145,y=rand()*249-125;ball(x+5*sin(t*tau+i),y+4*cos(t*tau+i),1+rand()*2.8,'#75e9da')}
 c.restore();
 core(-17,-2,53,t);mito(45,-76,.7,.59,t);mito(-88,62,.3,.5,t);
 for(let [x,y] of [[-92,-50],[18,92],[-111,10]])ellipse(x,y,18+4*sin(t*tau+x),17,radial(x-7,y-6,28,'#84fdda88','#104257'),'#97fddd',1.5);
 let fx=170-78*q,fy=8*sin(t*tau);
 if(f>=.997)ellipse(fx,fy,42-6*q,45-9*q,'#0c2b3b','#93fff7',3);
 for(let j=0;j<7;j++)ball(fx+11*cos(j*2.4),fy+12*sin(j*2.4),8,gold);
 ball(fx,fy,13,orange);c.restore();
 tag('Nucleus',411,127,581,272,'left',violet);
 tag(f>=.997?'Food vacuole':'Food',975,393,633+fx+(f>=.997?34:0),294+fy,'right',gold);
 tag(f>=.997?'Cell membrane':'Pseudopodium',895,113,633+reach-31,222,'right',mint)
}
function euglena(t){
 let x=657+45*sin(t*tau),y=293+14*cos(t*tau*2);
 at(x,y,-.41+.065*sin(t*tau*3));
 let p=new Path2D();p.moveTo(146,-19);
 for(let i=0;i<150;i++)p.lineTo(146+i,-19+smooth(i/50)*31*sin(t*tau*6-i*.063)-.16*i);
 paint(p,null,'#63903c',6);paint(p,null,'#d8f789',3.1);
 let body='M-197 0 C-125 -21 -64 -87 43 -84 C114 -82 143 -54 164 -30 Q174 -20 152 -22 Q114 -20 144 -5 Q166 5 150 31 C83 127 -58 62 -133 21Q-180 5 -197 0Z';
 path(body,radial(44,-22,182,'#7db543','#346c3d','#0c4536'),'#b5f373',4);
 c.save();c.clip(new Path2D(body));
 for(let j=-5;j<=5;j++)path('M-188 0 Q14 '+(j*29)+' 171 0',null,'#ddff8970',1.4);
 c.restore();
 for(let [X,Y,a] of [[-116,2,0],[-77,-31,-.4],[-76,29,.48],[1,-61,0],[14,55,.06],[68,-49,.19],[74,34,-.41],[104,5,-.13]])chloroplast(X+4*sin(t*tau+X),Y,24,a,.22);
 core(-13,0,40,t);
 ellipse(117,-28,11,8,'#ff502b','#ffb357',2);ball(81,-5,9,blue);
 c.restore();
 let a=-.41+.065*sin(t*tau*3);
 function label(s,l,h,u,v,col,al){tag(s,l,h,x+u*cos(a)-v*sin(a),y+u*sin(a)+v*cos(a),al,col)}
 label('Nucleus',482,450,-13,0,violet,'left');label('Chloroplast',896,445,74,34,'#b8f58c','right');
 label('Eyespot',590,114,117,-28,orange,'left');label('Flagellum',977,117,184,-25+26*sin(t*tau*6-38*.063),mint,'right')
}
function render(index,t){
 let [title,col,description,draw,group,question]=scenes[index];
 accent=col;seed=863+index;
 c.setTransform(canvas.width/1024,0,0,canvas.height/576,0,0);
 c.lineCap='round';c.lineJoin='round';c.fillStyle=dark;c.fillRect(0,0,1024,576);
 glow(697,291,459,col,.096);
 for(let i=0;i<130;i++){let x=387+rand()*643,y=rand()*576,r=.4+rand()*1.35;ellipse(x,y,r,r,fade(col,rand()*.35))}
 if(index!==0&&index!==7){c.save();c.beginPath();c.rect(380,0,644,539);c.clip();draw(t);c.restore();
 }else draw(t);
 for(let j=0;j<3;j++)ball(54+16*(j===1)+4*(j===2),39+15*(j===2)+3*(j===1),6,[mint,blue,gold][j]);
 txt('PROKARYOTES & EUKARYOTES',91,54,16,white,700,'left',2.1);
 txt('0'+(index+1),925,55,20,white,700,'right');txt('/  08',937,55,18,'#b0c5d7',600);
 if(index!==0&&index!==7){let lines=[],str='',W=323;
 for(let word of (hidden?question:description).split(' ')){
 c.font='400 23px "Segoe UI",Arial,sans-serif';
 if(c.measureText((str+' '+word).trim()).width>W){lines.push(str);str=''}
 str=(str+' '+word).trim()
 }
 lines.push(str);
 let titles=(hidden?'What do|you see?':title).split('|'),font=56;
 while(font>35){c.font='700 '+font+'px "Segoe UI",Arial,sans-serif';if(titles.every(v=>c.measureText(v).width<335))break;font--}
 let y=289-(titles.length*font*1.06+lines.length*31+59)/2;
 line(46,y+1,72,y+1,col,3);txt(hidden?'LOOK CLOSER':group.toUpperCase(),84,y+6,13,col,700,'left',1.6);
 y+=25;
 for(let v of titles){y+=font*1.06;txt(v,43,y,font,white,700,'left',-1.5)}
 y+=42;for(let v of lines){txt(v,46,y,23,'#d3e2f1',400);y+=31}
 }
 for(let j=0;j<scenes.length;j++){
 let w=940/scenes.length,x=45+j*w;
 box(x,546,w-7,5,2.5,'#284057');
 if(j<=index)box(x,546,(w-7)*(j===index?t:1),5,2.5,j===index?col:'#66859b')
 }
}

// ---- additions for Discovery Lab ----
function renderArt(index,t,opts={}){
 const wide=index===0||index===7;
 let [title,col,description,draw,group]=scenes[index];
 accent=col;seed=863+index;tags=[];hidden=!!opts.hidden;
 c.lineCap='round';c.lineJoin='round';
 if(wide){
  c.setTransform(canvas.width/1024,0,0,canvas.height/576,0,0);
  c.fillStyle=dark;c.fillRect(0,0,1024,576);glow(512,291,560,col,.09);
  for(let i=0;i<150;i++){let x=rand()*1024,y=rand()*576,r=.4+rand()*1.35;ellipse(x,y,r,r,fade(col,rand()*.3))}
  draw(t);
 }else{
  c.setTransform(canvas.width/678,0,0,canvas.height/576,-346*canvas.width/678,0);
  c.fillStyle=dark;c.fillRect(346,0,678,576);
  glow(697,291,459,col,.11);
  for(let i=0;i<125;i++){let x=387+rand()*643,y=rand()*576,r=.4+rand()*1.35;ellipse(x,y,r,r,fade(col,rand()*.35))}
  c.save();c.beginPath();c.rect(346,0,678,576);c.clip();draw(t);c.restore();
  box(346,0,678,52,0,lin(0,0,0,52,dark+'cc',fade(dark,0)));
  box(346,530,678,46,0,lin(0,530,0,576,fade(dark,0),dark+'cc'));
 }
 hidden=false;
 return tags.map(g=>wide?{key:g.key,x:g.x/1024,y:g.y/576}:{key:g.key,x:(g.x-346)/678,y:g.y/576});
}
return {scenes,render,renderArt,seconds,wide:i=>i===0||i===7,setLang:es=>{tr=es?(s=>ES_LABELS[s]||s):(s=>s)},setHidden:v=>{hidden=v}};
}
