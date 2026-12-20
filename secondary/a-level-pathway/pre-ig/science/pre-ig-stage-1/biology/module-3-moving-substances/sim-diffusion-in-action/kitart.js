/* Drawing code from the teacher's Diffusion in Action kit, unchanged apart from the Spanish lookup. */
const ES = {
 "High to low": "De alta a baja",
 "Dye in water": "Colorante en agua",
 "In water": "En agua",
 "Dye spreads from high to low concentration.": "El colorante se extiende de mayor a menor concentración.",
 "Where will the dye spread?": "¿Hacia dónde se extenderá el colorante?",
 "Particles spread out. Overall, more move from a region of higher concentration to one of lower concentration.": "Las partículas se dispersan. En conjunto, más pasan de una zona de mayor concentración a otra de menor concentración.",
 "If nobody stirs the water, what will happen to the purple dye?": "Si nadie remueve el agua, ¿qué le pasará al colorante morado?",
 "Random|motion": "Movimiento|al azar",
 "One particle": "Una partícula",
 "Watch the gold particle. Collisions change its direction. Thermal motion keeps particles moving without stirring or pumping.": "Mira la partícula dorada. Los choques cambian su dirección. El movimiento térmico mantiene las partículas en marcha sin remover ni bombear.",
 "Which way will the gold particle move next? Does it need a push from outside?": "¿Hacia dónde irá la partícula dorada? ¿Necesita un empujón desde fuera?",
 "Net movement": "Movimiento neto",
 "Start with 90 left and 10 right": "Empieza con 90 a la izquierda y 10 a la derecha",
 "Particles cross both ways. More start on the left, so more tend to cross to the right. The difference gives the net movement.": "Las partículas cruzan en ambos sentidos. Como hay más a la izquierda, tienden a cruzar más hacia la derecha. La diferencia es el movimiento neto.",
 "Dynamic|equilibrium": "Equilibrio|dinámico",
 "Start with 50 on each side": "Empieza con 50 a cada lado",
 "Particles keep moving. Once evenly spread, they cross both ways at the same average rate. The counts still fluctuate.": "Las partículas siguen moviéndose. Ya repartidas por igual, cruzan en ambos sentidos al mismo ritmo medio. Los recuentos aún fluctúan.",
 "A scent|in the air": "Un olor|en el aire",
 "In a gas": "En un gas",
 "Scent molecules leave the orange peel and diffuse through still air. With enough time, some reach your nose.": "Las moléculas del olor salen de la cáscara de naranja y se difunden por el aire quieto. Con tiempo, algunas llegan a tu nariz.",
 "How does the scent of a freshly peeled orange reach you in still air?": "¿Cómo llega hasta ti el olor de una naranja recién pelada en aire quieto?",
 "Diffusion|in a solid?": "¿Difusión|en un sólido?",
 "The challenge": "El reto",
 "Yes. In a metal, an atom sometimes jumps into a neighbouring empty space. This usually happens very slowly.": "Sí. En un metal, un átomo a veces salta a un hueco vecino. Suele ocurrir muy despacio.",
 "Could particles diffuse through a solid? Watch the empty space in this metal.": "¿Podrían difundirse las partículas en un sólido? Mira el hueco vacío en este metal.",
 "Predict": "Predice",
 "DIFFUSION IN ACTION": "DIFUSIÓN EN ACCIÓN",
 "DIFFUSION": "DIFUSIÓN",
 "DYE IN WATER": "COLORANTE EN AGUA",
 "Dye particles": "Partículas de colorante",
 "Tracked particle": "Partícula seguida",
 "Surrounding particles": "Partículas de alrededor",
 "Scent molecules": "Moléculas del olor",
 "Tracked atom": "Átomo seguido",
 "Empty site": "Hueco vacío",
 "RIGHT": "DERECHA",
 "LEFT": "IZQUIERDA",
 "CROSSINGS": "CRUCES",
 "NET": "NETO",
 "100 particles   /   Two equal volumes   /   No barrier": "100 partículas   /   Dos volúmenes iguales   /   Sin barrera",
 "High concentration": "Alta concentración",
 "Low concentration": "Baja concentración",
 "NET MOVEMENT": "MOVIMIENTO NETO",
 "Evenly spread": "Repartido por igual",
 "RIGHT HALF": "MITAD DERECHA",
 "LEFT HALF": "MITAD IZQUIERDA",
 "Will any particles move back to the left?": "¿Volverá alguna partícula a la izquierda?",
 "Particles still move both ways. Neither direction is favoured.": "Las partículas siguen moviéndose en ambos sentidos. Ninguno se favorece.",
 "At the start, all 200 dye particles are on the left.": "Al principio, las 200 partículas de colorante están a la izquierda.",
 "Dye particles move both ways. More cross to the right than to the left.": "Las partículas se mueven en ambos sentidos. Cruzan más hacia la derecha que hacia la izquierda."
};
export function makeArt(canvas) {
const tl = s => { if (document.documentElement.lang !== 'es') return s; const m = /^(\d+) particles?$/.exec(s); return m ? m[1] + (m[1] === '1' ? ' partícula' : ' partículas') : (ES[s] || s); };
const c = canvas.getContext('2d');
// DIFFUSION IN ACTION. Each row holds a title, colour, explanation,
// drawing routine, topic and prediction question. A | starts another line.
const seconds=8;
const scenes=[
 ['High to low','#d496ff','Dye spreads from high to low concentration.',overview,'Dye in water','Where will the dye spread?'],
 ['Dye in water','#c897ff','Particles spread out. Overall, more move from a region of higher concentration to one of lower concentration.',dye,'In water','If nobody stirs the water, what will happen to the purple dye?'],
 ['Random|motion','#ffcd66','Watch the gold particle. Collisions change its direction. Thermal motion keeps particles moving without stirring or pumping.',track,'One particle','Which way will the gold particle move next? Does it need a push from outside?'],
 ['Net movement','#66ebd6','Particles cross both ways. More start on the left, so more tend to cross to the right. The difference gives the net movement.',gradient,'Start with 90 left and 10 right','Which side will gain particles overall? Will any particles cross the other way?'],
 ['Dynamic|equilibrium','#71ceff','Particles keep moving. Once evenly spread, they cross both ways at the same average rate. The counts still fluctuate.',equilibrium,'Start with 50 on each side','When both sides have the same concentration, do particles stop moving?'],
 ['A scent|in the air','#ffb759','Scent molecules leave the orange peel and diffuse through still air. With enough time, some reach your nose.',orange,'In a gas','How does the scent of a freshly peeled orange reach you in still air?'],
 ['Diffusion|in a solid?','#f7be71','Yes. In a metal, an atom sometimes jumps into a neighbouring empty space. This usually happens very slowly.',solid,'The challenge','Could particles diffuse through a solid? Watch the empty space in this metal.']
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
 c.letterSpacing=space+'px';c.textAlign=align;c.font=weight+' '+size+'px "Segoe UI", Arial, sans-serif';c.fillStyle=col;c.fillText(str,x,y);c.letterSpacing='0px'
}
function tag(str,x,y,px,py,align='left',col=accent){
 if(hidden)return;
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

// Seeded random walks in model units. The step direction is uniform.
// No concentration or target enters the motion rule. Walls reflect particles.
// Precomputing the paths makes scrubbing and replay reproducible.
let trial=0, paths={};
function reflect(x,w){return x<0?-x:x>w?2*w-x:x}
function walks(key,n,w,h,steps,d,start,base){
 if(paths[key])return paths[key];
 seed=base+trial*6379;
 return paths[key]=Array.from({length:n},(_,i)=>{
  let [x,y]=start(i),p=[[x,y]];
  for(let j=0;j<steps;j++){
   let a=tau*rand(),r=d*(.45+.9*rand());
   x=reflect(x+r*cos(a),w);y=reflect(y+r*sin(a),h);
   p.push([x,y])
  }
  return p
 })
}
function point(p,t){
 let k=clamp(t)*(p.length-1),i=min(p.length-2,Math.floor(k)),f=k-i;
 return [p[i][0]*(1-f)+p[i+1][0]*f,p[i][1]*(1-f)+p[i+1][1]*f]
}
function dot(x,y,r,col){
 ellipse(x,y,r,r,radial(x-.33*r,y-.42*r,1.5*r,'#fffcff',[.39,col],'#112148'),fade(col,.9),.8)
}
function legend(text,x,y,color){
 ball(x,y-6,6,color);txt(text,x+16,y,18,white,600)
}
function dye(t){
 let ps=walks('dye',139,422,242,86,24,()=>[92+rand()*57,8+rand()*43],984);
 // Borosilicate beaker, water meniscus, scale and dropper.
 glow(680,344,296,'#197ca5',.23);
 ellipse(685,497,277,25,radial(685,494,275,'#1a5274','#0e3049','#06112400'));
 ellipse(686,158,252,24,'#123351','#79cbec',2);
 let body='M438 158 L450 449 Q451 500 493 501 L877 501 Q922 501 923 449 L935 158';
 path(body,lin(438,0,935,0,'#88daff59','#259fd21c','#17549017','#69bedd25','#97ebff50'),'#91dcf7',2.5);
 path('M451 222 L463 455 Q464 487 494 487 H876 Q907 487 909 455 L921 222Z',lin(0,222,0,488,'#226896','#104575','#112952'),'#4fbee5',1.5);
 ellipse(686,222,235,18,lin(0,203,0,240,'#123557','#2b81ae','#52b9d3'),'#85edff',2);
 // Individual dye particles form the cloud. Its shape comes from their positions.
 let points=ps.map(p=>point(p,t));
 for(let [x,y] of points)glow(x+474,y+235,32,'#b044ff',.145);
 for(let [x,y] of points)dot(x+474,y+235,5.4,'#d592ff');
 at(594,223,.43);
 path('M-6 0 L-9 -36 L-21 -62 V-190 H21 V-62 L9 -36 L6 0Z',lin(-21,0,21,0,'#50799e','#d4ffff','#6393c5','#0b224c','#9fdbff'),'#c3fbff',2);
 path('M-3 0 L-6 -36 L-17 -62 V-104 L17 -120 V-62 L6 -36 L3 0Z',lin(-17,0,17,0,'#7c35ef','#e095ff','#6936cf'));
 line(-12,-65,-12,-147,'#ffffff99',3);
 box(-28,-195,56,25,6,'#223b5f','#77c9ee',2);
 box(-22,-260,44,71,21,lin(-22,0,22,0,'#6335c1','#dfadff','#47278d'));
 c.restore();
 path('M434 157 C432 188 930 192 938 157',null,'#bbf4ff',3);
 path('M458 193 L468 438 Q468 474 483 477',null,'#ceffff62',7);
 for(let i=0;i<9;i++)line(901-i*1.08,254+22*i,901-i*1.08-(i%2?16:29),254+22*i,'#e5fcffad',1.8);
 legend('Dye particles',811,122,'#d592ff');
}
// For the magnified scene use elastic disc collisions, with equal mass.
// The tracer has a slightly larger drawn radius to help students follow it.
function collisionPaths(){
 if(paths.track)return paths.track;
 seed=9834+trial*239;
 let bodies=[],ps=[];
 for(let i=0;i<82;i++){
  let x,y,r=i===0?15:6+i%4;
  do{x=i?rand()*505:243;y=i?rand()*348:173}
  while(bodies.some(b=>Math.hypot(b.x-x,b.y-y)<r+b.r+1));
  let a=tau*rand(),s=(i?1+rand()*1.8:2.7);
  bodies.push({x,y,r,u:s*cos(a),v:s*sin(a)});ps.push([[x,y]])
 }
 for(let step=1;step<=960;step++){
  for(let b of bodies){
   b.x+=b.u;b.y+=b.v;
   if(b.x<0||b.x>505){b.x=reflect(b.x,505);b.u*=-1}
   if(b.y<0||b.y>348){b.y=reflect(b.y,348);b.v*=-1}
  }
  for(let i=0;i<bodies.length;i++)for(let j=i+1;j<bodies.length;j++){
   let a=bodies[i],b=bodies[j],dx=b.x-a.x,dy=b.y-a.y,R=a.r+b.r;
   if(abs(dx)>R||abs(dy)>R||dx*dx+dy*dy>=R*R)continue;
   let d=Math.hypot(dx,dy)||.001,nx=dx/d,ny=dy/d;
   let q=(a.u-b.u)*nx+(a.v-b.v)*ny;
   if(q>0){a.u-=q*nx;a.v-=q*ny;b.u+=q*nx;b.v+=q*ny}
   let shift=(R-d)/2;
   a.x-=nx*shift;a.y-=ny*shift;b.x+=nx*shift;b.y+=ny*shift
  }
  if(step%4===0)bodies.forEach((b,i)=>ps[i].push([b.x,b.y]))
 }
 return paths.track=ps
}
function track(t){
 let ps=collisionPaths();
 box(410,88,557,405,37,radial(675,305,341,'#133958','#09203d','#0e2540'),'#39748c',2);
 for(let i=0;i<13;i++)for(let j=0;j<9;j++)ellipse(437+i*42,121+j*42,1.25,1.25,'#6bb6dd66');
 at(437,116);
 for(let i=1;i<ps.length;i++){
 let [x,y]=point(ps[i],t);
 c.globalAlpha=.37+(i%3)*.2;dot(x,y,6+i%4,blue)
 }
 c.globalAlpha=1;
 let p=ps[0],k=t*(p.length-1),[x,y]=point(p,t);
 for(let i=max(0,Math.floor(k)-85);i<Math.floor(k);i++)line(...p[i],...p[i+1],fade(gold,1-(k-i)/88),3);
 line(...p[Math.floor(k)],x,y,gold,3);
 if(k<85)ellipse(...p[0],6,6,dark,gold,2);
 glow(x,y,43,gold,.53);dot(x,y,15,gold);ellipse(x,y,20,20,null,'#ffe894a6',1.6);
 c.restore();
 legend('Tracked particle',474,525,gold);legend('Surrounding particles',696,525,blue)
}
function gradient(t){chamber(t,false)}
function equilibrium(t){chamber(t,true)}
function chamber(t,equal){
 const n=100,w=530,h=263;
 let ps=walks(equal?'even':'uneven',n,w,h,88,equal?14:26,
  i=>[(i<(equal?50:90)?0:265)+rand()*265,rand()*h],equal?540:839);
 let coords=ps.map(p=>point(p,t)),L=coords.filter(p=>p[0]<265).length;
 // Count every crossing, including returns made by the same particle.
 let lr=0,rl=0;
 for(let i=0;i<n;i++){
  let p=ps[i],a=p[0][0];
  for(let j=1;j<=Math.floor(t*88)+1;j++){
   let b=j<=t*88?p[j][0]:coords[i][0];
   if(a<265&&b>=265)lr++;if(a>=265&&b<265)rl++;
   a=b
  }
 }
 let net=lr-rl;
 const x=425,y=157;
 box(407,140,566,297,19,'#0b213d','#4884a2',2);
 box(409,142,281,293,[17,0,0,17],fade(accent,.0016*L));
 box(690,142,281,293,[0,17,17,0],fade(accent,.0016*(100-L)));
 c.setLineDash([6,7]);line(690,139,690,437,'#e1f5ffab',2);c.setLineDash([]);
 for(let j of [0,1]){
  let X=548+283*j;
  txt(j?'RIGHT':'LEFT',X-12,118,16,'#bbd4e4',700,'right',1.5);
  txt(String(j?100-L:L),X+1,119,34,accent,700)
 }
 for(let [a,b] of coords)dot(x+a,y+b,6.6,accent);
 txt('CROSSINGS',411,471,14,'#9cbdd3',700,'left',1.5);
 arrow(532,465,578,465,mint,3);txt(lr,591,472,21,white);
 arrow(698,465,652,465,gold,3);txt(rl,711,472,21,white);
 txt('NET',806,471,14,'#9cbdd3',700,'left',1.4);
 txt(abs(net),855,473,23,white);
 if(net)arrow(net>0?905:956,465,net>0?956:905,465,net>0?mint:gold,3);
 txt('100 particles   /   Two equal volumes   /   No barrier',690,516,17,'#abc5d6',500,'center')
}

function orange(t){
 // Cross section of an orange and two leaves.
 let ps=walks('scent',106,534,373,98,29,()=>[112+rand()*80,200+rand()*52],7328);
 seed=487;
 glow(555,348,229,'#ff8b22',.18);
 ellipse(560,483,166,17,radial(563,483,170,'#18395c','#06112400'));
 for(let [x,y,a,r] of [[538,271,-2.32,.88],[546,284,-1.1,1]]){
 at(x,y,a,r);
 path('M0 0 Q55 -75 154 0 Q72 71 0 0Z',lin(0,-39,0,37,'#c7f16a','#519d43','#146151','#123d37'),'#98d06b',1.4);
 line(0,0,143,0,'#b5f17b',2);
 for(let i=0;i<5;i++)for(let j of [-1,1])line(20+20*i,0,45+19*i,j*(22-i*.9),'#b5f17b88',1.3);
 c.restore()
 }
 at(548,358,-.21,1,.96);
 ellipse(-9,2,132,131,radial(-64,-68,202,'#ffdf55','#fa8d1a','#9a3510'));
 ellipse(6,0,127,127,'#ffae29','#ffcf60',2);
 ellipse(6,0,119,119,'#ffe8ae');
 at(6,0);
 for(let i=0;i<10;i++){
  c.rotate(tau/10);
  path('M11 -1 L99 -31 Q106 -33 109 -26 Q116 0 109 26 Q107 32 99 31 L11 2Z',lin(8,0,114,0,'#ffd260','#ff8516','#ffac2f'),'#fff4bd',2.7);
  for(let j=0;j<43;j++){
   let x=28+rand()*74,y=(rand()-.5)*(x*.49);
   ellipse(x,y,3+rand()*5,1.1+rand()*1.5,j%2?'#fff2a573':'#dd53144d',null,0,y/x)
  }
 }
 ellipse(0,0,14,14,'#fff2bd');c.restore();c.restore();
 for(let i=0;i<ps.length;i++){
  let age=t*1.17+.12-i/ps.length*.71;if(age<0)continue;
  let [x,y]=point(ps[i],min(1,age*.77));
  x+=421;y+=92;if(Math.hypot(x-548,y-358)<136)continue;
  glow(x,y,15,gold,.35);dot(x,y,4.5,gold)
 }
 legend('Scent molecules',739,494,gold)
}
// A simplified slice of a crystal. One vacancy swaps with neighbours.
// The jump sequence illustrates possible events over compressed time.
function solid(t){
 let route=[21,22,31,30,29,20,19,28,29,38,39,30,31,22];
 if(trial%2)route=route.map(i=>i+8-2*(i%9));
 let u=t*(route.length-1),k=min(route.length-2,Math.floor(u)),f=smooth((u-k-.56)/.42);
 let cells=Array.from({length:54},(_,i)=>i);cells[route[0]]=-1;
 for(let j=0;j<k;j++){cells[route[j]]=cells[route[j+1]];cells[route[j+1]]=-1}
 let pos=i=>[444+(i%9)*61,145+Math.floor(i/9)*59];
 box(401,100,574,387,33,radial(688,272,345,'#193551','#0b1c35'),'#2d516e',2);
 for(let i=0;i<54;i++){
  let [x,y]=pos(i);if(i%9<8)line(x,y,x+61,y,'#688fb657',2);if(i<45)line(x,y,x,y+59,'#688fb657',2)
 }
 let [a,b]=pos(route[k]),[X,Y]=pos(route[k+1]);
 let vx=a+(X-a)*f,vy=b+(Y-b)*f;
 glow(vx,vy,52,'#ffaf45',.26);
 c.setLineDash([4,5]);ellipse(vx,vy,24,24,'#071320',gold,2.2);c.setLineDash([]);
 for(let i=0;i<54;i++){
  let id=cells[i];if(id<0)continue;
  let [x,y]=pos(i);
  if(i===route[k+1]){x+=(a-X)*f;y+=(b-Y)*f}
  x+=1.8*sin(id*56+t*tau*14);y+=1.6*cos(id*11+t*tau*12);
  let hot=id===22;
  if(hot)glow(x,y,41,gold,.45);
  ellipse(x,y,24,24,radial(x-9,y-11,41,...(hot?['#fffdec','#ffdd6c','#e58a29','#673017']:['#e9ffff','#87b4db','#396490','#132444'])),hot?'#fff3a6':'#92b9d6',1.1);
 }
 if(!hidden){
 legend('Tracked atom',471,524,gold);
 c.setLineDash([4,4]);ellipse(717,517,10,10,null,gold,2);c.setLineDash([]);
 txt('Empty site',738,524,18,white)
 }
}

// Opening overview. Solve the 1D diffusion equation in a closed vessel
// for dye initially distributed in its leftmost 28 percent. The cosine
// series enforces zero flux at both walls. Time is compressed nonlinearly.
// Dots sample the evolving density, not individual molecular trajectories.
// Small random displacements keep the samples in motion, even at equilibrium.
const introSeconds=12;
function overviewData(t){
 const N=200,cols=320,a=.28;
 const u=clamp((t-.105)/.73),tauD=.00023+.425*u**2.55;
 let rho=Array(cols).fill(1);
 for(let m=1;m<=64;m++){
  let k=PI*m,b=2*sin(k*a)/(k*a)*exp(-k*k*tauD);
  if(k*k*tauD>17)break;
  for(let j=0;j<cols;j++)rho[j]+=b*cos(k*(j+.5)/cols)
 }
 const mass=[0];
 for(let y of rho)mass.push(mass[mass.length-1]+max(0,y)/cols);
 const jitter=walks('jitter',N,1,1,78,.118,()=>[rand(),rand()],71);
 const pts=[];
 seed=46+trial*51;
 for(let i=0;i<N;i++){
  const [jx,jy]=point(jitter[i],t);
  let q=reflect((i+.5)/N+(jx-.5)*.14,1);
  let l=0,h=cols;
  while(h>l+1){let m=(h+l)>>1;if(mass[m]<q)l=m;else h=m}
  let x=(l+(q-mass[l])/max(1e-12,mass[h]-mass[l]))/cols;
  let y=reflect(wrap(i*.6180339887+.05*rand())+(jy-.5)*.42,1);
  pts.push([60+904*x,177+211*y])
 }
 let left=pts.filter(p=>p[0]<512).length;
 return {pts,rho,left,right:N-left,u}
}
function overview(t){
 let {pts,rho,left,right,u}=overviewData(t);
 const purple='#d496ff',pale='#95daff',even=u>.855;
 // The same colour represents the same dissolved substance in both halves.
 glow(504,273,502,'#1d618e',.13);
 for(let j=0;j<3;j++)ball(54+16*(j===1)+4*(j===2),39+15*(j===1)+3*(j===2),6,[mint,blue,gold][j]);
 txt('DIFFUSION',91,54,19,white,700,'left',2.5);
 txt('DYE IN WATER',978,53,15,'#a7c5db',700,'right',2);
 if(hidden){
  txt('Where will the dye spread?',512,121,34,white,700,'center')
 }else if(!even){
  txt('High concentration',47,120,32,purple,700);
  txt('Low concentration',977,120,32,pale,700,'right');
  txt('NET MOVEMENT',512,86,15,mint,700,'center',1.6);
  let len=128-93*smooth(u);
  box(512-len,104,2*len-22,13,6,lin(512-len,0,512+len,0,'#1d8a92',mint));
  at(512+len,110.5);path('M0 0 L-30 -17 L-30 17Z',mint);c.restore();
 }else{
  txt('Evenly spread',512,120,36,mint,700,'center');
 }
 // Glass vessel. The dashed midpoint is only a counting guide.
 box(43,151,938,263,24,'#10233c','#7eb5cd',2);
 let g=c.createLinearGradient(52,0,972,0);
 for(let j=0;j<rho.length;j+=4)g.addColorStop(j/rho.length,fade('#9b43ff',min(.57,.158*rho[j])));
 box(45,153,934,259,22,g);
 box(45,153,934,259,22,lin(0,153,0,412,'#acdcff1a',[.14,'#acdcff00'],[.8,'#00143700'],'#00143746'));
 line(68,155,955,155,'#addcff52',2);
 c.setLineDash([6,8]);line(512,157,512,408,'#c7e5ff9e',1.8);c.setLineDash([]);
 for(let [x,y] of pts)dot(x,y,7.1,purple);
 // Use equal-length bars so the initial imbalance and its disappearance
 // are visible, even if the class cannot read the counts on a projector.
 for(let j=0;j<2;j++){
  let x=j?542:46,n=j?right:left;
  txt(j?'RIGHT HALF':'LEFT HALF',x,454,16,'#bfd4eb',700,'left',1.3);
  txt(n+(n===1?' particle':' particles'),x+434,455,23,white,650,'right');
  box(x,469,434,9,4.5,'#1c344c');
  if(n)box(x,469,434*n/200,9,4.5,purple)
 }
 let message=hidden?'Will any particles move back to the left?':even?
 'Particles still move both ways. Neither direction is favoured.':
 t<.24?'At the start, all 200 dye particles are on the left.':
 'Dye particles move both ways. More cross to the right than to the left.';
 txt(message,512,534,23,white,500,'center')
}

function render(index,t){
 let [title,col,description,draw,group,question]=scenes[index];
 accent=col;seed=863+index;
 c.setTransform(canvas.width/1024,0,0,canvas.height/576,0,0);
 c.lineCap='round';c.lineJoin='round';c.fillStyle=dark;c.fillRect(0,0,1024,576);
 if(index===0){overview(t);return}
 glow(697,291,459,col,.096);
 for(let i=0;i<130;i++){let x=387+rand()*643,y=rand()*576,r=.4+rand()*1.35;ellipse(x,y,r,r,fade(col,rand()*.35))}
 c.save();c.beginPath();c.rect(380,0,644,539);c.clip();draw(t);c.restore();
 box(380,0,644,62,0,lin(0,0,0,62,dark,fade(dark,0)));
 for(let j=0;j<3;j++)ball(54+16*(j===1)+4*(j===2),39+15*(j===2)+3*(j===1),6,[mint,blue,gold][j]);
 txt('DIFFUSION IN ACTION',91,54,16,white,700,'left',2.1);
 txt('0'+(index+1),925,55,20,white,700,'right');txt('/  07',937,55,18,'#b0c5d7',600);
 let lines=[],str='',W=323;
 for(let word of tl(hidden?question:description).split(' ')){
 c.font='400 23px "Segoe UI",Arial,sans-serif';
 if(c.measureText((str+' '+word).trim()).width>W){lines.push(str);str=''}
 str=(str+' '+word).trim()
 }
 lines.push(str);
 let titles=tl(hidden?'Predict':title).split('|'),font=56;
 while(font>35){c.font='700 '+font+'px "Segoe UI",Arial,sans-serif';if(titles.every(v=>c.measureText(v).width<335))break;font--}
 let y=289-(titles.length*font*1.06+lines.length*31+59)/2;
 line(46,y+1,72,y+1,col,3);txt(tl(group).toUpperCase(),84,y+6,13,col,700,'left',1.6);
 y+=25;
 for(let v of titles){y+=font*1.06;txt(v,43,y,font,white,700,'left',-1.5)}
 y+=42;for(let v of lines){txt(v,46,y,23,'#d3e2f1',400);y+=31}
 for(let j=0;j<scenes.length;j++){
 let w=940/scenes.length,x=45+j*w;
 box(x,546,w-7,5,2.5,'#284057');
 if(j<=index)box(x,546,(w-7)*(j===index?t:1),5,2.5,j===index?col:'#66859b')
 }
}
return { scenes, render, tl, setHidden(v) { hidden = v; } };
}
