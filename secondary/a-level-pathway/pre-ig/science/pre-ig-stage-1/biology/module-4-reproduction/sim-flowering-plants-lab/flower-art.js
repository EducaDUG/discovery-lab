/* Flowering Plants art - extracted VERBATIM from Flowering_Plants.html (supplied by Diego, 2026-12-18).
   All eight scene drawings, helper functions and the full-slide render() are unchanged.
   Only these additions were made:
     1. everything is wrapped in createFlowerArt(canvas) so it can be mounted on any canvas;
     2. tag() also records each label's pointer position in `tags` (used for tap hotspots)
        and tag()/txt() run text through `tr` (Spanish);
     3. renderArt() draws just the artwork window (no title or caption panel) for use inside a lab. */
export const ES_LABELS={"Anther": "Antera", "Filament": "Filamento", "Petal": "Pétalo", "Sepal": "Sépalo", "Stigma": "Estigma", "Style": "Estilo", "Ovary": "Ovario", "Ovule": "Óvulo", "STAMEN": "ESTAMBRE", "CARPEL": "CARPELO", "Pollen grains": "Granos de polen", "OUTER SURFACE": "SUPERFICIE", "INSIDE THE GRAIN": "DENTRO DEL GRANO", "Pollen wall": "Pared del polen", "Dividing cell": "Célula dividiéndose", "Sperm cells": "Células espermáticas", "Tube cell nucleus": "Núcleo del tubo", "Egg cell": "Ovocélula", "MAGNIFIED OVULE": "ÓVULO AMPLIADO", "FLOWER 1": "FLOR 1", "FLOWER 2": "FLOR 2", "Pollen transfer": "Transporte de polen", "Pollen grain": "Grano de polen", "Pollen tube": "Tubo polínico", "Male gamete": "Gameto masculino", "Sperm cell": "Célula espermática", "Egg nucleus": "Núcleo de la ovocélula", "Zygote": "Cigoto", "Fruit": "Fruto", "Fertilised ovule": "Óvulo fecundado", "Seed": "Semilla", "Embryo": "Embrión"};
export function createFlowerArt(canvas){
const seconds=8;
const scenes=[
 ['Inside a flower','A flower contains the reproductive parts of a plant.','Petals attract pollinators. Sepals protect the flower bud.',anatomy,'Which parts attract insects? Which parts make pollen?'],
 ['The stamen','The stamen is the male part of a flower.','The filament holds up the anther, where pollen grains form.',stamen,'Where does pollen form? What holds this part up?'],
 ['Inside a pollen grain','A cell inside the pollen grain divides to form two sperm cells.','These sperm cells are the male gametes.',pollen,'What is the difference between a pollen grain and a male gamete?'],
 ['The carpel','The carpel is the female part of a flower. Its ovary contains ovules.','An egg cell develops inside each ovule. It is the female gamete.',carpel,'Where is the egg cell? Name the two structures around it.'],
 ['Pollination','Pollination is the transfer of pollen from an anther to a stigma.','Here, a bee carries pollen between two flowers of the same species.',pollinate,'Which part of the second flower receives the pollen?'],
 ['The pollen tube','A compatible pollen grain grows a tube down through the style.','The tube carries the male gametes to an ovule in the ovary.',tube,'What grows down the style? What travels inside it?'],
 ['Fertilisation','One sperm cell fuses with the egg cell inside an ovule.','Their nuclei join to form a fertilised egg called a zygote.',fertilise,'What joins inside the ovule? How is this different from pollination?'],
 ['From flower to fruit','The zygote grows into an embryo. The fertilised ovule becomes a seed.','The ovary develops into a fruit that protects the seeds.',fruit,'Which structure becomes a seed? Which becomes a fruit?']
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
function arrow(x,y,X,Y,col,w=3){at(X,Y,Math.atan2(Y-y,X-x));let d=Math.hypot(x-X,y-Y);line(-d,0,-6,0,col,w);path('M0 0L-13 -7L-11 0L-13 7Z',col);c.restore()}
function ball(x,y,r,col){ellipse(x,y,r,r,radial(x-r*.35,y-r*.4,r*1.55,'#efffff',col,fade(col,.25)),fade(col,.7),.8)}


const rose='#ff96af',green='#b3ec84',purple='#c5a5ff',orange='#ffad61';
let paper=false;
function tag(label,x,y,px,py,col=white,align='left'){
 tags.push({key:label,x:px,y:py});
 if(hidden)return;
 label=tr(label);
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
function anatomy(t){
 
 full(t,512,393,1);
 for(let j=0;j<9;j++){
  let p=wrap(t*2+j*.19);c.save();c.globalAlpha=sin(PI*p);
  grain(595+22*j/8+18*sin(p*4+j),143-45*p,4.8,p*4);c.restore()
 }
 if(!hidden){
  group(150,103,'STAMEN',gold);group(875,103,'CARPEL',green);
  tag('Anther',74,150,426,158,gold);
  tag('Filament',74,220,449,242,gold);
  tag('Petal',74,317,323,316,rose);
  tag('Sepal',74,407,422,377,green);
  tag('Stigma',953,143,527,125,green,'right');
  tag('Style',953,212,525,216,green,'right');
  tag('Ovary',953,304,566,326,green,'right');
  tag('Ovule',953,403,535,346,'#ffe399','right');
 }
}
function stamen(t){
 full(t,211,367,.64);
 shine(266,217,3*t,38,gold);
 line(280,202,497,139,'#ffe3ab77',1.8);line(278,234,498,321,'#ffe3ab77',1.8);
 at(654,252,.10,1);
 path('M-40 205 Q-3 143 0 -4',null,'#915530',40);
 path('M-40 205 Q-3 143 0 -4',null,'#ffe19a',32);
 for(let j of [-1,1]){
  let v=j*(33+11*smooth(t*4));box(-168,v-40,336,78,39,lin(0,v-40,0,v+40,'#fff08b','#e79a30','#a34323'),'#ffd878',3);
  box(-147,v-24,294,48,24,'#873829','#ffbf58',3);
  for(let i=0;i<10;i++)grain(-125+27*i,v+4*cos(i*5),12.6,t+sin(i))
 }
 c.restore();
 for(let j=0;j<15;j++){
  let p=wrap(t*1.55+j*.19);
  c.save();c.globalAlpha=sin(PI*p);grain(528+19*j+66*p,191-92*p+sin(p*5+j)*9,8+3*cos(j),p*4);c.restore()
 }
 tag('Anther',986,364,790,306,gold,'right');
 tag('Filament',741,425,639,398,'#ffe0ac');
 tag('Pollen grains',385,99,536,193,gold)
}
function pollen(t){
 grain(177,272,107,t*tau/13);
 group(177,431,'OUTER SURFACE',gold);
 line(291,242,511,118,'#ffdc7d75',1.7);line(291,300,511,426,'#ffdc7d75',1.7);
 at(625,262);
 for(let i=0;i<29;i++){c.rotate(tau/29);path('M-12 -143L0 -169L12 -143Z','#ffc44b','#ffe38a',1.5)}
 ellipse(0,0,146,146,radial(-55,-72,233,'#ffe6a1','#dc9140','#964535'),'#ffe18b',9);
 ellipse(0,0,131,131,radial(-39,-74,224,'#854b51','#492745','#2c1e38'),'#ffe1ad',3);
 seed=477;
 for(let i=0;i<80;i++){let a=i*2.4,r=120*sqrt(rand());ellipse(cos(a)*r,sin(a)*r,2.6,2,'#ffc07d6b')}
 let p=smooth((t-.19)/.43);
 ellipse(-49,38,40,33,radial(-66,18,59,'#cacedf','#876fcd','#452e72'),'#dec2ff',2);
 for(let j of [-1,1]){
  let y=-26+j*44*p;
  ellipse(29,y,37-6*p,35-11*p,radial(17,y-11,57,'#c8fff0','#5de1c9','#13777f'),'#b8fff1',2);
  ellipse(29,y,13,12,'#0d6674','#bcffff',1.7)
 }
 c.restore();
 tag('Pollen wall',942,115,736,165,gold,'right');
 tag(p<.58?'Dividing cell':'Sperm cells',962,246,685,236-44*p,mint,'right');
 if(p>=.58&&!hidden)line(815,250,685,236+44*p,'#d3e8ea',1.5);
 tag('Tube cell nucleus',953,396,581,303,purple,'right');
 group(625,451,'INSIDE THE GRAIN',gold)
}
function carpel(t){
 at(296,405,0,1.06);pistil(t);c.restore();
 tag('Stigma',52,125,282,124,green);tag('Style',52,209,282,214,green);
 tag('Ovary',52,299,239,335,green);
 tag('Ovule',52,422,265,368,gold);
 line(339,325,583,152,'#ffe29c70',2);line(339,377,580,404,'#ffe29c70',2);
 ovule(686,272,5.46,t);
 shine(686,217,3*t,65,rose);
 tag('Egg cell',969,181,713,215,rose,'right');
 tag('Ovule',958,397,781,354,gold,'right');
 group(686,456,'MAGNIFIED OVULE',gold)
}

// Cross-pollination between flowers of the same species.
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
function pollinate(t){
 const s=.71;full(t,230,392,s);full(t,793,392,s);
 const p=smooth((t-.16)/.58),d=smooth((t-.84)/.16);
 let x=301+502*p+153*d,y=200-45*sin(p*PI)-27*p-21*d+4*sin(t*tau*5);
 for(let i=0;i<6;i++){
  let X=t<.16?280+i*4:t<.74?x-22+4*i:781+4*i;
  let Y=t<.16?219+2*cos(i):t<.74?y+22+3*sin(i):194+3*sin(i);
  grain(X,Y,5,t*5)
 }
 bee(x,y,t);
 if(!hidden){
  group(111,459,'FLOWER 1',gold);group(920,459,'FLOWER 2',green);
  tag('Anther',34,135,289,226,gold);
  tag('Stigma',997,247,794,203,green,'right');
  arrow(423,286,602,286,gold,4);txt('Pollen transfer',512,265,20,white,650,'center')
 }
}
function tube(t){
 at(512,404,0,1.05);pistil(t);
 // The tube ends at the opening of one ovule.
 let f=clamp(t/.72),h=clamp((t-.21)/.73);
 function pt(q){return [2*sin(q*9)+24*smooth((q-.76)/.24),-274+193*q]}
 let d=new Path2D();d.moveTo(0,-274);
 for(let i=0;i<=180;i++)d.lineTo(...pt(f*i/180));
 paint(d,null,'#542948',12);paint(d,null,'#ffc886',8);paint(d,null,'#fff2c3',3);
 grain(0,-283,16,0);
 for(let j of [0,1]){
  let u=clamp(h*1.15-.1*j);
  if(u>0){let [x,y]=pt(u);ball(x,y,5.2,mint);glow(x,y,11,mint,.55)}
 }
 c.restore();
 tag('Pollen grain',218,112,501,107,gold);
 tag('Stigma',802,133,537,129,green,'right');
 tag('Style',232,235,497,225,green);
 let q=clamp(t/.72)*.78;
 tag('Pollen tube',885,222,512+25*smooth((q-.76)/.24),116+203*q,'#ffc886','right');
 tag('Ovary',232,385,447,368,green);
 tag('Ovule',847,404,544,360,gold,'right');
 if(t>.44){let u=clamp(h*1.15);tag('Male gamete',941,302,512+25*smooth((u-.76)/.24),116+203*u,mint,'right')}
}
function fertilise(t){
 // Focus on the sperm and egg involved in making the embryo.
 at(529,274,.0,1);
 ellipse(0,0,202,175,radial(-43,-103,300,'#fff8b6','#dbad58','#895035'),'#ffe490',4);
 ellipse(0,0,175,152,radial(-36,-32,250,'#714352','#311e38'),'#fff3b9',3.4);
 path('M-327 -16 Q-214 -33 -131 -16',null,'#c57936',46);
 path('M-327 -16 Q-214 -33 -131 -16',null,'#ffde96',36);
 let a=smooth((t-.05)/.41),b=smooth((t-.45)/.31),z=smooth((t-.76)/.12);
 let X=-285+251*a+61*b;
 ellipse(34,-10,93,88,radial(14,-49,151,'#f6adc9','#be5582','#663468'),'#ffd8df',3.5);
 ball(55-28*b,-10,29+12*z,purple);
 if(b<1){
  if(a<.92)ellipse(X,-16,27,24,'#238e8e','#afffe9',2.5);
  ball(X,-16+6*b,14,mint)
 }
 if(z>0)shine(27,-10,(t-.76)*3,74,'#fff8bc');
 c.restore();
 if(t<.417)tag('Sperm cell',66,143,529+X,253,mint);
 else tag('Pollen tube',67,163,263,249,gold);
 if(t<.76){
  tag('Egg cell',911,152,624,216,rose,'right');tag('Egg nucleus',941,370,584-28*b,266,purple,'right')
 }else tag('Zygote',908,205,628,240,rose,'right');
 tag('Ovule',234,409,371,362,gold)
}
function fruit(t){
 const p=smooth((t-.12)/.66);
 at(512,323,0,1);
 // Keep two ovules in view while the ovary wall expands around them.
 box(-11,22,22,111,9,'#508344');
 for(let j of [-1,1]){
  at(j*24,10,j*(1+p*.92),.8-.48*p);
  c.globalAlpha=1-p;petal(0,1,'#ffcfb7');c.restore()
 }
 at(0,-45,0,1-p,.82*(1-p));
 box(-12,-161,24,164,10,'#8abc5e');ellipse(0,-165,29,11,'#bfee77');c.restore();
 path('M-145 28 Q-47 18 0 42 Q33 12 145 28 Q63 36 0 61 Q-92 32 -145 28Z','#599749','#a2db65',2);
 let mix=(a,b)=>'rgb('+a.map((v,i)=>Math.round(v+(b[i]-v)*p)).join(',')+')';
 let w=72+117*p,h=64+78*p,Y=47-h;
 ellipse(0,Y,w,h,radial(-w*.38,Y-h*.5,w*1.56,mix([197,235,121],[255,202,113]),mix([126,189,80],[249,98,68]),mix([49,117,70],[141,40,62])),'#ffc586',3);
 ellipse(0,Y,w*.86,h*.88,lin(0,Y-h,0,Y+h,'#ffbf72','#dc7343','#9c3e35'),'#ffdd99',3);
 for(let j of [-1,1]){
  let X=j*(26+36*p);
  at(X,Y,j*.24,1+p*.52);
  ellipse(0,0,23,30,radial(-6,-8,41,'#fff4aa','#eab95a','#a56b30'),'#fff5b3',2);
  let sz=5+p*11;ellipse(0,0,sz*.78,sz,mix([255,150,175],[156,217,106]),'#fff4ac',1.5);
  if(p>.54)path('M0 17 Q-11 0 4 -12',null,'#407143',3);
  c.restore()
 }
 c.restore();
 tag(p<.56?'Ovary':'Fruit',103,200,512-.9*w,323+Y-.24*h,orange);
 tag(p<.56?'Fertilised ovule':'Seed',938,298,512+26+36*p+17,323+Y+9,gold,'right');
 tag(p<.56?'Zygote':'Embryo',906,115,512+26+36*p,323+Y,green,'right')
}
function render(index,t){
 seed=83;let [title,line1,line2,draw,question]=scenes[index];
 c.setTransform(canvas.width/1024,0,0,canvas.height/576,0,0);
 c.lineCap='round';c.lineJoin='round';c.fillStyle=dark;c.fillRect(0,0,1024,576);
 glow(512,280,430,'#2b6272',.24);
 for(let j=0;j<94;j++)ellipse(29+rand()*967,89+rand()*374,1.2,1.2,'#b1d6df44');
 txt(hidden?'Name the parts':title,38,52,33,white,700);
 txt('FLOWERING PLANTS',893,49,15,mint,700,'right',1.7);
 txt('0'+(index+1)+' / 08',984,50,18,white,600,'right');
 c.save();c.beginPath();c.rect(0,68,1024,402);c.clip();draw(t);c.restore();
 line(40,474,984,474,'#27415b',1.5);
 if(hidden)txt(question,512,520,22,white,600,'center');
 else{txt(line1,512,507,22,white,650,'center');txt(line2,512,537,21,'#d0e4ee',450,'center')}
 for(let j=0;j<scenes.length;j++){let x=40+j*119;box(x,558,111,5,2.5,'#25364c');if(j<=index)box(x,558,111*(j===index?t:1),5,2.5,j===index?mint:'#70a5ac')}
}
function renderArt(index,t,opts={}){
 seed=83;hidden=!!opts.hidden;tags=[];
 const draw=scenes[index][3];
 c.setTransform(canvas.width/1024,0,0,canvas.height/402,0,-68*canvas.height/402);
 c.lineCap='round';c.lineJoin='round';c.fillStyle=dark;c.fillRect(0,68,1024,402);
 glow(512,280,430,'#2b6272',.24);
 for(let j=0;j<94;j++)ellipse(29+rand()*967,89+rand()*374,1.2,1.2,'#b1d6df44');
 draw(t);
 return tags.map(g=>({key:g.key,x:g.x/1024,y:(g.y-68)/402}));
}
function setLang(es){tr=es?(s=>ES_LABELS[s]||s):(s=>s)}
return {renderArt,setLang,seconds,render};
}
