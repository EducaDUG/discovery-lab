/* Drawing code from the teacher's Pollination kit (Pollination.html), unchanged apart from the Spanish lookup. */
const ES = {
 "What is pollination?": "¿Qué es la polinización?",
 "Pollination is the transfer of pollen from an anther to a stigma.": "La polinización es el paso del polen de una antera a un estigma.",
 "Follow the gold pollen grains. The stigma is the part that receives them.": "Sigue los granos dorados. El estigma es la parte que los recibe.",
 "Where does the pollen start? Where does it land?": "¿Dónde empieza el polen? ¿Dónde cae?",
 "Self-pollination within one flower": "Autopolinización en una sola flor",
 "Pollen reaches the stigma of the same flower.": "El polen llega al estigma de la misma flor.",
 "Here the anther bends towards the stigma and touches it.": "Aquí la antera se dobla hacia el estigma y lo toca.",
 "How many flowers and how many plants are involved?": "¿Cuántas flores y cuántas plantas intervienen?",
 "Self-pollination between flowers": "Autopolinización entre flores",
 "A bee carries pollen to another flower on the same plant.": "Una abeja lleva polen a otra flor de la misma planta.",
 "Trace both stems down to the roots. They join, so this is still self-pollination.": "Sigue los tallos hasta las raíces. Se unen: sigue siendo autopolinización.",
 "Trace the stems to the ground. Is this self-pollination or cross-pollination?": "Sigue los tallos hasta el suelo. ¿Es autopolinización o polinización cruzada?",
 "Cross-pollination": "Polinización cruzada",
 "The bee carries pollen between two different plants of the same species.": "La abeja lleva polen entre dos plantas distintas de la misma especie.",
 "The journey looks similar. This time, the flowers grow on separate plants.": "El viaje parece igual. Esta vez las flores crecen en plantas distintas.",
 "What has changed since the previous scene? Follow the stems.": "¿Qué ha cambiado respecto a la escena anterior? Sigue los tallos.",
 "Insect pollination": "Polinización por insectos",
 "Bright petals and nectar often attract insects. Sticky pollen clings to their bodies.": "Los pétalos vivos y el néctar atraen insectos. El polen pegajoso se les adhiere.",
 "When a bee brushes against another stigma, some pollen rubs off.": "Al rozar otro estigma, la abeja deja parte del polen.",
 "Why does the pollen stay on the bee during its flight?": "¿Por qué el polen se queda en la abeja durante el vuelo?",
 "Wind pollination": "Polinización por viento",
 "Exposed anthers release many small, light pollen grains into the air.": "Las anteras expuestas sueltan al aire muchos granos pequeños y ligeros.",
 "Most drift past. A large, feathery stigma helps catch some of them.": "La mayoría pasa de largo. Un estigma grande y plumoso atrapa algunos.",
 "Why do wind-pollinated plants often produce so much pollen?": "¿Por qué las plantas polinizadas por viento producen tanto polen?",
 "Water pollination": "Polinización por agua",
 "Eelgrass is a flowering plant that lives in the sea.": "La zostera es una planta con flores que vive en el mar.",
 "Water currents carry its long, thread-like pollen to a forked stigma underwater.": "Las corrientes llevan su polen en hilos a un estigma ahorquillado bajo el agua.",
 "What carries the pollen? How might its shape help it catch on a stigma?": "¿Qué lleva el polen? ¿Cómo ayuda su forma a engancharlo?",
 "Wind or insect?": "¿Viento o insecto?",
 "These are common features. Each helps pollen reach a stigma.": "Son rasgos habituales. Cada uno ayuda al polen a llegar a un estigma.",
 "Wind, insects and water describe how pollen moves. Self and cross describe where it goes.": "Viento, insectos y agua dicen cómo se mueve el polen. Propia y cruzada, adónde va.",
 "Which flower relies on insects? Give two clues.": "¿Qué flor depende de los insectos? Da dos pistas.",
 "What do you notice?": "¿Qué observas?",
 "FLOWERING PLANTS": "PLANTAS CON FLORES",
 "POLLEN STARTS HERE": "AQUÍ SALE EL POLEN",
 "POLLEN LANDS HERE": "AQUÍ CAE EL POLEN",
 "Anther": "Antera",
 "Anthers": "Anteras",
 "Stigma": "Estigma",
 "Filament": "Filamento",
 "Pollen transfer": "Paso del polen",
 "Anther to stigma": "De antera a estigma",
 "ONE FLOWER": "UNA FLOR",
 "ONE PLANT": "UNA PLANTA",
 "Plant A": "Planta A",
 "Plant B": "Planta B",
 "Two plants": "Dos plantas",
 "Same species": "Misma especie",
 "One plant": "Una planta",
 "Two flowers": "Dos flores",
 "Sticky pollen": "Polen pegajoso",
 "Bright petals": "Pétalos vivos",
 "Exposed anthers": "Anteras expuestas",
 "Feathery stigma": "Estigma plumoso",
 "Wind": "Viento",
 "Light pollen grains": "Granos ligeros",
 "Water current": "Corriente de agua",
 "Forked stigma": "Estigma ahorquillado",
 "Thread-like pollen": "Polen en hilos",
 "Eelgrass": "Zostera",
 "Bright petals, often with nectar": "Pétalos vivos, a menudo néctar",
 "Small, dull flowers": "Flores pequeñas y apagadas",
 "Sticky or spiky pollen": "Polen pegajoso o con púas",
 "Small, light pollen": "Polen pequeño y ligero",
 "Usually fewer pollen grains": "Normalmente menos polen",
 "Usually many pollen grains": "Normalmente mucho polen",
 "Anthers brush against insects": "Las anteras rozan insectos",
 "Exposed anthers and feathery stigmas": "Anteras fuera y estigmas plumosos"
};
export function makeArt(canvas) {
const tl = s => document.documentElement.lang === 'es' ? (ES[s] || s) : s;
const c = canvas.getContext('2d');
// The eight scenes use original canvas drawings. Each caption has two lines.
// Set seconds to adjust the length of every scene.
const seconds=8;

const scenes=[
 ['What is pollination?','Pollination is the transfer of pollen from an anther to a stigma.','Follow the gold pollen grains. The stigma is the part that receives them.',overview,'Where does the pollen start? Where does it land?'],
 ['Self-pollination within one flower','Pollen reaches the stigma of the same flower.','Here the anther bends towards the stigma and touches it.',one,'How many flowers and how many plants are involved?'],
 ['Self-pollination between flowers','A bee carries pollen to another flower on the same plant.','Trace both stems down to the roots. They join, so this is still self-pollination.',same,'Trace the stems to the ground. Is this self-pollination or cross-pollination?'],
 ['Cross-pollination','The bee carries pollen between two different plants of the same species.','The journey looks similar. This time, the flowers grow on separate plants.',cross,'What has changed since the previous scene? Follow the stems.'],
 ['Insect pollination','Bright petals and nectar often attract insects. Sticky pollen clings to their bodies.','When a bee brushes against another stigma, some pollen rubs off.',insect,'Why does the pollen stay on the bee during its flight?'],
 ['Wind pollination','Exposed anthers release many small, light pollen grains into the air.','Most drift past. A large, feathery stigma helps catch some of them.',wind,'Why do wind-pollinated plants often produce so much pollen?'],
 ['Water pollination','Eelgrass is a flowering plant that lives in the sea.','Water currents carry its long, thread-like pollen to a forked stigma underwater.',water,'What carries the pollen? How might its shape help it catch on a stigma?'],
 ['Wind or insect?','These are common features. Each helps pollen reach a stigma.','Wind, insects and water describe how pollen moves. Self and cross describe where it goes.',compare,'Which flower relies on insects? Give two clues.']
];

const {sin,cos,PI,sqrt,pow,abs,min,max,exp}=Math, tau=PI*2;
const white='#f4fbff',dark='#061124',blue='#5bdfff',mint='#63ebcd',gold='#ffce6b';
let accent,hidden=false,seed;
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
 str=tl(str);
 c.letterSpacing=space+'px';c.textAlign=align;c.font=weight+' '+size+'px "Segoe UI", Arial, sans-serif';c.fillStyle=col;c.fillText(str,x,y,align==='center'?984:700);c.letterSpacing='0px'
}
function arrow(x,y,X,Y,col,w=3){at(X,Y,Math.atan2(Y-y,X-x));let d=Math.hypot(x-X,y-Y);line(-d,0,-6,0,col,w);path('M0 0L-13 -7L-11 0L-13 7Z',col);c.restore()}
function ball(x,y,r,col){ellipse(x,y,r,r,radial(x-r*.35,y-r*.4,r*1.55,'#efffff',col,fade(col,.25)),fade(col,.7),.8)}


const rose='#ff96af',green='#b3ec84',purple='#c5a5ff',orange='#ffad61';
let paper=false;
function tag(label,x,y,px,py,col=white,align='left'){
 if(hidden)return;
 label=tl(label);
 c.font='600 20px "Segoe UI", Arial, sans-serif';
 let w=c.measureText(label).width+26,l=align==='left'?x:x-w;
 let a=px<l?l:px>l+w?l+w:Math.max(l+16,Math.min(l+w-16,px)),b=px>=l&&px<=l+w?(y>py?y-18:y+18):y;
 line(a,b,px,py,'#071324bf',4);line(a,b,px,py,'#d3e8ea',1.5);
 ellipse(px,py,4.2,4.2,col,dark,1.7);box(l,y-19,w,38,10,'#08172dfa',fade(col,.64),1.3);
 txt(label,l+13,y+7,20,col,650)
}
function group(x,y,text,col){
 if(!hidden)txt(text,x,y,15,col,700,'center',2)
}
function shine(x,y,t,r,col){
 let f=wrap(t);glow(x,y,r,col,.3+.26*sin(f*tau));
 ellipse(x,y,9+(r-10)*f,9+(r-10)*f,null,fade(col,.73*(1-f)),2)
}
// A stylised longitudinal section. Floral parts are positioned relative to
// the receptacle. Stamens are drawn behind the carpel so the ovary is visible.
function petal(a,s,hue,phase){
 at(0,0,a,s);
 const d='M0 0 C-16 -29 -114 -62 -107 -146 C-101 -199 -51 -220 -6 -200 C40 -232 112 -196 102 -138 Q91 -62 0 0Z';
 path(d,radial(-12,-194,204,hue,'#ff869b','#d74270','#6f264c'),'#ffc3bb',1.7);
 c.save();c.clip(new Path2D(d));
 for(let j=-7;j<=7;j++){
 let r=j*13;path('M0 -1 Q'+(r*1.13)+' -130 '+r+' -220',null,j%2?'#ffe3ba53':'#9a285f32',j%2?1.5:3)
 }
 path('M-102 -160 Q-79 -217 -8 -195 Q-72 -208 -102 -160','#fff8de88');
 for(let j=0;j<22;j++){
 let v=j*7.39;ellipse(53*cos(v)*sin(j*.71),-61-(j%9)*9,1.8,2.8,'#aa204960')
 }
 c.restore();c.restore()
}
function base(t,bloom=1){
 box(-11,-6,22,88,9,lin(-11,0,11,0,'#205641','#79bb58','#254933'));
 for(let j of [-1,1]){
  at(0,0,.033*sin(t*tau),j,1);
  path('M-8 -3 Q40 -72 154 -30 Q103 -32 71 -2 Q39 32 0 21Z',lin(10,-41,10,27,'#afdf61','#418c48','#163e39'),'#a1d678',1.8);
  path('M0 10 Q63 -32 139 -31',null,'#deec836e',2.1);c.restore()
 }
 if(bloom){
  at(0,0,0,bloom);
  for(let j of [-1,1]){
   petal(j*(.67+.035*sin(t*tau)),1.17,'#ffccae');
   petal(j*(1.19+.055*cos(t*tau)),1.08,'#ffbba2')
  }
  c.restore()
 }
}
function grain(x,y,r,turn=0){
 at(x,y,turn,r/20);
 for(let j=0;j<13;j++){c.rotate(tau/13);path('M-4 -15L0 -24L4 -15Z','#ffbd3f','#ffe38a',.65)}
 ellipse(0,0,18.5,18.5,radial(-6,-9,32,'#fff7a3','#ffc436','#d47414','#924314'),'#ffe087',1.4);
 for(let i=0;i<17;i++){
  let d=3.58*sqrt(i),a=i*2.4;ellipse(d*cos(a),d*sin(a),1.8,1.5,'#b25615a8','#fff4b3ad',.55)
 }
 c.restore()
}
function anther(x,y,s,a,t){
 at(x,y,a,s);
 for(let j of [-1,1]){
  at(0,j*7,j*.02);
  box(-30,-8,60,16,8,lin(0,-9,0,9,'#fff4af','#f9bf34','#c36819'),'#ffe199',1.3);
  for(let i=0;i<8;i++)ellipse(-23+i*6.5,sin(i)*2,1.5,1.3,'#a6531f80');
  c.restore()
 }
 c.restore()
}
function threads(t){
 for(let j of [-1,1])for(let n=0;n<2;n++){
  let x=j*(85+n*65+3*sin(t*tau)),y=-234+n*35;
  let d='M'+(j*17)+' -6 Q'+(j*(65+67*n))+' -98 '+x+' '+y;
  path(d,null,'#692e40',12);path(d,null,'#ffdfa0',8);
  anther(x,y,.93,j*.32,t)
 }
}
function ovule(x,y,s,t,egg=true){
 at(x,y,0,s);
 ellipse(0,0,24,29,radial(-6,-10,38,'#fff5ab','#e2c96b','#ae7141'),'#fff2ac',2);
 ellipse(0,0,16,22,'#744657','#ffeba5',1.5);
 if(egg){ball(0,-10,8.3,rose);ellipse(0,-10,3.8,3.8,'#913376');}
 ellipse(2,7,6,5,'#f7b38f99');c.restore()
}
function pistil(t){
 let d='M-14 -269 L-17 -123 C-19 -100 -71 -97 -69 -38 C-68 4 -37 15 0 15 C37 15 68 4 69 -38 C71 -97 19 -100 17 -123 L14 -269Z';
 path(d,lin(-59,0,66,0,'#438744','#a6d561','#dbed89','#5ca459','#215e45'),'#d2fa94',2.5);
 path('M0 -258L0 -102',null,'#265d47',11);
 path('M-5 -106 Q-59 -89 -55 -38 Q-52 2 0 2 Q52 2 55 -38 Q59 -89 5 -106Z','#124641','#caee88',2.6);
 for(let j of [-1,1]){
  path('M0 -16 Q'+(38*j)+' -12 '+(26*j)+' -48',null,'#95b96a',5);
  ovule(24*j,-51,.91,t)
 }
 for(let j of [-1,1])ellipse(j*12,-265,24,13,lin(0,-278,0,-252,'#fff9a4','#9ed662','#4d923f'),'#d7fb93',2,.24*j);
 for(let i=-7;i<=7;i++)ball(i*4.5,-277+abs(i)*.72,2.8,'#ebf890')
}
function full(t,x,y,s){
 at(x,y,0,s);base(t);threads(t);
 for(let j of [-1,1]){
  at(0,0,.025*cos(t*tau),j,1);
  path('M-3 -4 Q44 -60 159 -30 Q105 -17 78 1 Q38 24 0 17Z',lin(0,-40,0,17,'#ade26b','#459d46','#164d3f'),'#aee376',1.9);
  path('M18 9 Q64 -15 147 -29',null,'#bef088',1.7);c.restore()
 }
 pistil(t);c.restore()
}
function bee(x,y,t){
 at(x,y,.08*sin(t*tau*5));
 for(let j of [-1,1]){
  at(-3,-9,-1.1+j*.37+.33*sin(t*tau*21));
  ellipse(25,0,32,13,'#c8fcffaa','#b5f4ff',1.6);
  path('M0 0 Q18 -7 51 0L15 6',null,'#71adc8',1.3);c.restore()
 }
 for(let i=-1;i<=1;i++)path('M'+(i*11)+' 4l-10 17 12 5',null,'#c18d54',3);
 let p=ellipse(-14,1,34,20,lin(0,-17,0,22,'#fff391','#ffb630','#a85a15'),'#ffd886',1.2);
 c.save();c.clip(p);for(let i=-2;i<=1;i++)path('M'+(i*14-7)+' -26q-10 17 0 55',null,'#362336',8);c.restore();
 ellipse(19,-1,16,16,'#2b1f2f','#efb764',2);ellipse(24,-5,4,5,'#b3e7f4');
 path('M21 -12q3 -16 16 -15 M25 -10q9 -12 17 -8',null,'#ffdb8f',1.9);
 c.restore()
}

// Yellow grains always represent pollen. Roots identify individuals.
function caption(str,x,y,col=white,size=20){if(!hidden)txt(str,x,y,size,col,650,'center')}
function outline(s,col,w){path(s,null,'#153c3d',w+3);path(s,null,col,w)}
function root(x,y,s=1){
 at(x,y,0,s);
 box(-113,-5,226,62,16,lin(0,-5,0,57,'#75432d','#372733','#151d30'));
 line(-106,-4,106,-4,'#b68852',2);
 for(let i=-4;i<=4;i++){
  let X=i*21,Y=49-abs(i)*4;
  path('M0 0 Q'+(.23*X)+' 16 '+X+' '+Y,null,'#e2ac7b',3.2);
  for(let j of [-1,1])line(.61*X,Y*.72,.62*X+j*10,Y+2,'#d3a671',1.7)
 }
 c.restore()
}
function leaf(x,y,dir,t,s=1){
 at(x,y,.035*sin(t*tau*2),s*dir,s);
 path('M0 0 Q-54 -81 -131 -53 Q-104 8 0 0Z',lin(0,-60,0,0,'#b4e663','#4da75b','#166343'),'#8cd879',1.8);
 path('M0 0 Q-38 -16 -120 -51',null,'#d4fa95',2);
 for(let i=1;i<6;i++){let x=-17*i,y=-7.2*i;line(x,y,x-12,y-17,'#d1eb8a99',1.35);line(x,y,x-22,y+3,'#d1eb8a99',1.35)}
 c.restore()
}
function journey(t,x0,y0,x1,y1,lift,rad=8){
 let p=smooth((t-.11)/.65);
 for(let j=0;j<6;j++){
  let v=smooth((t-.09-.026*j)/.65);
  let x=x0+(x1-x0)*v+(j%3-1)*rad*1.38,y=y0+(y1-y0)*v-lift*sin(v*PI)+(j<3?-rad*.96:rad*.26);
  grain(x,y,rad,5*v+j)
 }
 if(p>.95)shine(x1,y1,(t-.73)*4,36,gold)
}
function overview(t){
 at(238,256,-.23);
 path('M-46 238 Q-11 180 0 0',null,'#f5cc87',20);
 anther(0,0,4.5,0,t);c.restore();
 at(797,427,0,.99);pistil(t);c.restore();
 caption('POLLEN STARTS HERE',227,121,gold,17);caption('POLLEN LANDS HERE',794,106,green,17);
 tag('Anther',57,372,191,296,gold);tag('Stigma',965,235,819,166,green,'right');
 c.save();c.setLineDash([4,10]);path('M318 188 Q539 63 774 147',null,'#ffdc8177',2.5);c.restore();
 journey(t,300,188,797,143,52,8);
 if(!hidden){arrow(418,268,624,268,gold,4);txt('Pollen transfer',521,247,23,gold,650,'center');txt('Anther to stigma',521,309,22,white,600,'center')}
}
function one(t){
 let pull=smooth((t-.13)/.34)-smooth((t-.58)/.27);
 let x=171-143*pull,y=-230-55*pull;
 at(508,402,0,1.025);base(t);
 for(let j of [-1,1]){at(0,0,0,j,1);path('M0 2 Q40 -35 135 -20 Q77 27 0 12Z','#60a951','#abe279',1.6);c.restore()}
 pistil(t);
 let d='M62 -17 Q'+(139+32*pull)+' -170 '+x+' '+y;
 path(d,null,'#6c3d37',14);path(d,null,'#ffe5a7',9);
 anther(x,y,1.08,.28,t);
 for(let i=0;i<4;i++)grain(t<.47?x-20+i*5:8+5*i,t<.47?y+7:-282+3*sin(i),4.5,t);
 c.restore();
 tag('Stigma',109,115,491,134,green);
 tag('Anther',943,167,508+1.025*x,402+1.025*y,gold,'right');
 tag('Filament',946,311,508+1.025*(.25*62+.5*(139+32*pull)+.25*x),402+1.025*(-89+.25*y),'#ffe195','right');
 caption('ONE FLOWER',178,421,rose,18);caption('ONE PLANT',827,421,green,18)
}
function carry(t,start,end,y1,y2,lift,s){
 let p=smooth((t-.16)/.56),exit=smooth((t-.82)/.18);
 let x=start+(end-start)*p+exit*132,y=y1+(y2-y1)*p-lift*sin(p*PI)-s*23-26*exit+2.2*sin(t*tau*6);
 at(x,y,0,s);
 bee(0,0,t);
 if(t<.72)for(let i=0;i<6;i++)grain(-19+6*i,20+3*cos(2*i),4.2,t*5);
 c.restore();
 if(t>=.72){
  for(let i=0;i<6;i++)grain(end+s*(-17+5*i),y2+s*3*sin(i),4.1*s,t);
  shine(end,y2,(t-.72)*3.5,26,gold)
 }
}
function pair(t,apart,plain=false){
 let L=245,R=779,F=307,z=.47;
 if(apart){
  for(let x of [L,R]){
   outline('M'+x+' 310V413','#81bb58',13);leaf(x,391,x==L?1:-1,t,.71);root(x,409)
  }
 }else{
  for(let j of [-1,1]){
   let x=512+j*267;
   outline('M'+x+' 310 C'+x+' 377 512 308 512 397','#80bd5e',13)
  }
  line(512,389,512,412,'#83bc55',13);
  leaf(510,381,1,t,.73);leaf(513,381,-1,t,.73);root(512,409)
 }
 full(t,L,F,z);full(t,R,F,z);
 if(!plain)carry(t,L+40,R,F-245*z,F-279*z,31,.92);
 else{c.setLineDash([7,7]);path('M285 189 Q514 85 778 176',null,'#ad661b',3);c.setLineDash([]);arrow(739,162,778,176,'#ad661b',3)}
 if(hidden||plain)return;
 tag('Anther',57,115,285,197,gold);tag('Stigma',960,102,779,181,green,'right');
 if(apart){
  caption('Plant A',328,390,green,20);caption('Plant B',696,390,green,20);
  caption('Two plants',512,376,green,27);caption('Same species',512,404,white,19)
 }else{
  caption('One plant',512,258,green,27);caption('Two flowers',512,287,white,19);arrow(512,299,512,351,green,2.7)
 }
}
function same(t){pair(t,false)}
function cross(t){pair(t,true)}
function insect(t){
 // A close view of the hairs and the pollen that adheres to them.
 full(t,168,425,.62);full(t,867,425,.62);
 let p=smooth((t-.1)/.68),x=222+645*p,y=249-20*p+20*sin(p*PI),s=1+1.76*sin(PI*p);
 at(x,y,0,s);
 bee(0,0,t);
 for(let i=0;i<10;i++){let a=i*.195+.68;line(-14+28*cos(a),2+16*sin(a),-14+34*cos(a),3+21*sin(a),'#ffcd77',.8)}
 if(t<.78)for(let i=0;i<7;i++)grain(-27+5*i,18+3*sin(i*1.5),3.5,i);
 c.restore();
 if(t>=.78){
  for(let i=0;i<6;i++)grain(850+6*i,250+2*sin(i),4.1,i);
  shine(865,250,4.5*(t-.78),24,gold)
 }
 if(p>.27&&p<.73)tag('Sticky pollen',541,410,x-13*s,y+20*s,gold);
 caption('Bright petals',105,112,rose,20);caption('Stigma',954,113,green,20);
 if(!hidden){line(103,127,93,332,'#ffd3dc8c',1.4);line(951,128,889,252,'#cafaacaa',1.4)}
}

function grassFlower(x,y,t,s=1){
 at(x,y,.043*sin(t*tau*3),s);
 let d='M-24 202Q3 66 0 0';
 path(d,null,'#648c50',9);
 path('M-10 158 Q-92 115 -103 27 Q-67 61 -10 158 M-7 104 Q27 15 106 7 Q39 40 -7 104','#749f55','#abc578',1.4);
 for(let j of [-1,1]){at(0,0,0,j,1);path('M-4 47 Q-30 22 2 -87 Q5 -39 19 0L6 48Z',lin(0,-84,0,43,'#b5c87c','#57814e','#245b43'),'#a2b874',2);c.restore()}
 for(let i=-1;i<=1;i++){
  let a=sin(t*tau*4+i)*8;
  let X=i*44+31+a,Y=-14+13*i;
  path('M6 -39 Q'+X+' -85 '+X+' '+Y,null,'#e8e7a7',2.4);
  anther(X,Y,.66,1.4+a*.023,t)
 }
 c.restore()
}
function feather(x,y,t,s=1){
 at(x,y,.06*cos(t*tau*2),s);
 path('M32 194 Q-4 146 0 38',null,'#80af60',9);
 path('M14 122Q48 41 115 55 Q57 62 14 122 M19 150Q-27 70 -92 95Q-34 90 19 150','#64944b','#a3bf6e',2);
 ellipse(0,49,12,23,'#a3ba69','#dcf5ab',2);
 for(let j of [-1,1]){
  at(0,41,.49*j);
  for(let k=0;k<20;k++){
   let v=-8-k*6.5;
   for(let m of [-1,1]){
    let n=m*(14+20*sin(k/19*PI)+4*sin(k+3*m));
    path('M0 '+v+' q'+(n*.8)+' -5 '+n+' -29',null,k%2?'#f3f6bf':'#b3db94',2.2)
   }
  }
  line(0,0,0,-153,'#d6edab',4);c.restore()
 }
 c.restore()
}
function wind(t){
 seed=456;
 for(let i=0;i<22;i++){
  let x=wrap(rand()+2*t)*1200-140,y=159+rand()*237;
  line(x,y,x+rand()*111,y-4,'#9edcef40',1.6)
 }
 grassFlower(192,288,t,1.03);feather(819,279,t,1);
 for(let i=0;i<65;i++){
  let q=wrap(t*1.37+rand()),x=235+845*q;
  let y=273+(rand()-.5)*((q+.16)*345)+sin(q*tau*1.8+i)*12;
  ball(x,y,2.4+rand()*2.4,gold)
 }
 for(let i=0;i<12;i++){
  let q=clamp((t-.035*i)*1.85),x=244+q*(504+i*4),y=263-(16+56*sin(i*7.3))*sin(q*PI)+q*(i*6-62);
  ball(x,y,4.6,gold)
 }
 tag('Exposed anthers',41,118,268,282,gold);
 tag('Feathery stigma',982,110,779,216,green,'right');
 if(!hidden){arrow(400,126,597,126,blue,3);caption('Wind',496,109,blue);caption('Light pollen grains',518,416,gold,20)}
}
function ribbon(x,y,h,w,offset,phase,fill){
 let k=offset+17*sin(tau*phase);
 let d='M'+x+' '+y+' c'+(-k*.58)+' '+(-h*.4)+' '+(k*.19)+' '+(-h*.59)+' '+k+' '+(-h)+' q'+w+' -8 '+(w*1.06)+' 0 c'+(-k*.81)+' '+(h*.41)+' '+(-k*1.58)+' '+(h*.60)+' '+(-k)+' '+h+'Z';
 path(d,fill,'#6dd7af55',1)
}
function water(t){
 box(0,65,1024,411,0,lin(0,68,0,470,'#106a83','#0b445d','#092637'));
 for(let i=0;i<7;i++){let x=40+158*i;path('M'+x+' 65l66 0 -156 383 -111 0Z',lin(0,67,0,440,'#9df8ff23','#82deff00'))}
 seed=211;
 for(let i=0;i<75;i++){
  let x=rand()*1110-40,y=471-rand()*15,h=63+rand()*244;
  ribbon(x,y+18,h,6+rand()*9,38,t+rand(),i%3?'#13615a77':'#18938658')
 }
 for(let i=0;i<27;i++){
  let x=wrap(rand()+t*.37)*1040,y=100+rand()*350;ellipse(x,y,2,2,'#aeffef6b')
 }
 for(let j of [0,1]){
  let x=j?829:203;
  for(let k=-2;k<=2;k++)ribbon(x+22*k,485,167+75*cos(k*4)+14*k,14,51+39*k,t+.4*k,lin(0,229,0,478,'#99d868','#37a873','#106552'));
  at(x,370,-.07);
  box(-19,-127,40,229,18,lin(-19,0,21,0,'#419959','#acd969','#217756'),'#b7f98a',1.7);
  box(-7,-115,19,104,9,'#225b46');
  for(let k=0;k<4;k++){
   let y=-99+23*k;
   if(j){
    ellipse(-6,y,10,14,'#c0da77','#ccffac',1.5);
    path('M-9 '+y+' q-26 -30 -54 -13 M-24 '+(y-12)+' q-16 -19 -28 -19',null,'#dafaac',4);
   }else{anther(12,y,.40,.6,t)}
  }
  c.restore()
 }
 if(!hidden){arrow(392,148,620,148,'#9beffd',3);caption('Water current',504,130,'#c7f6ff')}
 for(let i=0;i<12;i++){
  let q=i<4?clamp(t*1.55-i*.095):wrap(t*1.1+.13*i),x=211+q*(i<4?550:900);
  let y=264+23*(i%4)+sin(q*9+i)*12+q*(i<4?-8:16*(i-8));
  at(x,y,.31*sin(i+5*q));
  let b=sin(10*t+i)*13;
  path('M-29 0 q15 '+b+' 29 0 t30 0',null,'#ffdc62',3.2);c.restore()
 }
 tag('Anthers',51,154,211,269,gold);
 tag('Forked stigma',975,166,782,256,green,'right');
 caption('Thread-like pollen',518,410,gold,20);
 caption('Eelgrass',519,449,'#c5efc2',17)
}
function compare(t){
 line(512,94,512,448,'#30445a',1.8);
 full(t,244,260,.48);bee(338+28*sin(t*tau),185+12*cos(2*t*tau),t);
 grassFlower(686,198,t,.53);feather(852,203,t,.54);
 for(let j=0;j<27;j++){let u=wrap(j*.618+2*t);ball(696+179*u,185+cos(j*3)*22+15*sin(u*8+j),3.1,gold)}
 caption('Insect pollination',250,105,rose,24);caption('Wind pollination',769,105,green,24);
 const pairs=[['Bright petals, often with nectar','Small, dull flowers'],['Sticky or spiky pollen','Small, light pollen'],['Usually fewer pollen grains','Usually many pollen grains'],['Anthers brush against insects','Exposed anthers and feathery stigmas']];
 pairs.forEach(([l,r],i)=>{
  if(hidden)return;
  let y=333+34*i;
  if(i===Math.floor(t*4)){box(46,y-23,418,31,9,'#74465f77');box(550,y-23,438,31,9,'#21544f99')}
  txt(l,257,y,19.5,white,550,'center');txt(r,769,y,19.5,white,550,'center')
 })
}
function render(index,t){
 seed=83;let [title,line1,line2,draw,question]=scenes[index];
 c.setTransform(canvas.width/1024,0,0,canvas.height/576,0,0);
 c.lineCap='round';c.lineJoin='round';c.fillStyle=dark;c.fillRect(0,0,1024,576);
 glow(512,280,430,'#2b6272',.24);
 for(let j=0;j<94;j++)ellipse(29+rand()*967,89+rand()*374,1.2,1.2,'#b1d6df44');
 txt(hidden?'What do you notice?':title,38,52,33,white,700);
 txt('FLOWERING PLANTS',893,49,15,mint,700,'right',1.7);
 txt('0'+(index+1)+' / 08',984,50,18,white,600,'right');
 c.save();c.beginPath();c.rect(0,68,1024,402);c.clip();draw(t);c.restore();
 line(40,474,984,474,'#27415b',1.5);
 if(hidden)txt(question,512,520,22,white,600,'center');
 else{txt(line1,512,507,22,white,650,'center');txt(line2,512,537,20.5,'#d0e4ee',450,'center')}
 for(let j=0;j<scenes.length;j++){let x=40+j*119;box(x,558,111,5,2.5,'#25364c');if(j<=index)box(x,558,111*(j===index?t:1),5,2.5,j===index?mint:'#70a5ac')}
}
return { c, scenes, render, tl, full, bee, grain, grassFlower, feather, ribbon, root, leaf, outline, glow, ellipse, box, line, txt, shine,
  setHidden(v) { hidden = v; }, reset(n) { seed = n; }, begin(w, h) { c.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0); c.lineCap = 'round'; c.lineJoin = 'round'; } };
}
