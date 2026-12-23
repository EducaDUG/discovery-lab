// Anatomical teaching diagram. Local +x runs from the elbow to the wrist.
// Vector parts are rigid. Fibre paths are recalculated between attachment sites.
(function(root, factory){
  if(typeof module==='object') module.exports=factory(require('@napi-rs/canvas').Path2D);
  else root.Elbow=factory(root.Path2D);
})(this, function(Path2D){
const pi=Math.PI, rad=a=>a*pi/180;
const rot=([x,y],a)=>[x*Math.cos(rad(a))-y*Math.sin(rad(a)),x*Math.sin(rad(a))+y*Math.cos(rad(a))];
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]], add=(a,b)=>[a[0]+b[0],a[1]+b[1]], mul=(a,s)=>[a[0]*s,a[1]*s];
const mix=(a,b,s)=>add(a,mul(sub(b,a),s));
function line(c,a,b,col,w){c.beginPath();c.moveTo(...a);c.lineTo(...b);c.strokeStyle=col;c.lineWidth=w;c.stroke()}
function grad(c,a,b,colors){let g=c.createLinearGradient(...a,...b);colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col));return g}
function fill(c,d,col,s,w=1){let p=new Path2D(d);c.fillStyle=col;c.fill(p);if(s){c.strokeStyle=s;c.lineWidth=w;c.stroke(p)}return p}
function light(c,x,y,r,col){let g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,'rgba(219,156,78,0)');c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)}
function bone(c,d,x,len,width,seed,extras){
 const b=fill(c,d,grad(c,[0,-width],[0,width],['#e1bb84','#fff2d2','#fff7e2','#edcf9b','#bf8955','#794a2d','#c39262']),'#654633',1.2);
 c.save();c.clip(b);extras();
 let n=seed,rand=()=>((n=Math.imul(1664525,n)+1013904223>>>0)/4294967296);
 for(let i=0;i<1600;i++){let px=x+len*rand(),py=width*3*(rand()-.5);c.fillStyle=i%2?'rgba(87,45,21,.17)':'rgba(255,249,223,.36)';c.fillRect(px,py,.35+rand()*1.8,.4+rand()*.63)}
 c.restore()
}
function round(c,x,y,r){
 let g=c.createRadialGradient(x-.25*r,y-.39*r,.02*r,x,y,r);
 ['#fffce6','#f8e4b8','#e3ba80','#99633b','#67462e'].forEach((z,i)=>g.addColorStop([0,.48,.74,.94,1][i],z));
 c.fillStyle=g;c.beginPath();c.arc(x,y,r,0,pi*2);c.fill()
}
function upper(c){
 // The partial shoulder blade provides a fixed origin for the muscle.
 bone(c,'M-342 -25 Q-353 -12 -346 8 Q-382 12 -421 85 Q-437 86 -439 41 L-426 -12 Q-415 -27 -384 -40 Q-375 -55 -341 -51 L-333 -43 Q-332 -34 -342 -25 Z',-446,115,59,201,()=>{
   light(c,-378,11,41,'#835131'); light(c,-399,-13,36,'#fff2c7')
 });
 fill(c,'M-341 -34 Q-353 -11 -343 10 Q-337 15 -333 7 Q-342 -13 -334 -30Z','#c0dddb');
 bone(c,'M-327 18 C-352 3 -341 -27 -315 -33 C-300 -44 -282 -36 -273 -25 C-260 -13 -233 -14 -209 -15 Q-159 -20 -119 -15 C-72 -13 -55 -18 -33 -24 Q-21 -32 -6 -26 C19 -23 29 -4 21 14 Q16 30 -2 31 Q-13 39 -30 31 C-50 21 -47 14 -98 14 L-218 14 Q-269 13 -282 25 Q-310 40 -327 18Z',-345,372,27,733,()=>{
   round(c,-311,-4,34);light(c,-268,18,26,'#955322a3');light(c,-23,17,21,'#814a26');light(c,-5,-16,25,'#fff6d8')
 });
 fill(c,'M-306 -36 Q-283 -40 -280 -25 C-283 -10 -271 -7 -253 -3 Q-274 -1 -295 -14Z',grad(c,[-302,-36],[-281,-7],['#f3ca97','#ffefc9','#b37c49']));
 round(c,-3,-3,24);
 fill(c,'M 10 -21 Q 35 -8 18 15 Q 15 21 6 22 Q 24 2 10 -21Z','#d6e6df');
}
function fore(c){
 bone(c,'M -16 21 C -9 28 11 28 20 12 L28 5 Q37 3 41 9 Q52 15 82 14 Q142 13 201 13 C223 13 241 8 255 8 C273 6 283 17 276 28 L279 35 Q274 40 267 34 Q255 35 245 28 Q192 23 114 29 Q69 33 41 38 C28 43 2 44 -16 37 Q-29 36 -29 24 Q-29 12 -22 11Z',-32,315,39,872,()=>{
   light(c,17,27,31,'#fff1c5');light(c,258,21,22,'#fff6d9');light(c,40,12,15,'#95613d')
 });
 fill(c,'M-14 21 Q 10 30 22 10 L 26 9 Q 16 33 -13 25Z','#b6d8d7');
 c.save();c.translate(0,-17);
 bone(c,'M25 -13 C25 -17 37 -17 40 -12 Q45 -8 53 -10 L68 -13 Q78 -14 99 -10 C149 -3 218 -7 249 -17 Q266 -24 284 -20 L293 -23 Q298 -20 291 -13 L288 7 Q286 18 273 17 L260 16 C233 7 151 8 117 8 Q92 8 79 12 Q72 16 63 9 L50 7 Q42 5 38 13 Q32 16 26 13 Q21 3 25 -13Z',22,280,17,994,()=>{
    light(c,64,8,16,'#fceac4');light(c,252,5,17,'#a86a45a0');light(c,270,-3,28,'#fff7d6')
 });
 fill(c,'M26 -14 Q19 -13 22 10 L26 13 Q23 -3 26 -14 Z','#cfede7');
 c.restore()
}
function pose(degrees,p){
 let t=(degrees-p.lowDeg)/(p.highDeg-p.lowDeg);
 const ins=rot(p.radiusInsertion,-degrees);
 const guide=[-149+9*t,-58-t*19];
 const distal=mix(ins,guide,98/Math.hypot(...sub(guide,ins)));
 const start=p.shoulderAnchor;
 const top=mix(start,guide,.19);
 return {degrees,start,top,centre:guide,distal,ins,bulge:28+8*t,ulna:rot(p.ulnaInsertion,-degrees),humerus:p.humerusOrigin}
}
function ribbon(c,a,b,wa,wb,colors,lines=16){
 let d=sub(b,a),norm=mul([-d[1],d[0]],1/Math.hypot(...d));
 let pt=(p,w)=>add(p,mul(norm,w));
 let path=new Path2D();path.moveTo(...pt(a,-wa));path.lineTo(...pt(b,-wb));path.quadraticCurveTo(...add(b,mul(d,.055)),...pt(b,wb));path.lineTo(...pt(a,wa));path.closePath();
 c.fillStyle=grad(c,pt(mix(a,b,.5),-(wa+wb)/2),pt(mix(a,b,.5),(wa+wb)/2),colors);c.fill(path);c.strokeStyle='#1724358c';c.lineWidth=.9;c.stroke(path);
 for(let i=0;i<lines;i++){let f=(i/lines-.5)*1.86;line(c,pt(a,wa*f),pt(b,wb*f),i%2?'#ffffff52':'#30224a4d',.44)}
}
function ligament(c,s){
 let o=s.humerus,u=s.ulna;
 ribbon(c,o,u,7,13,['#674398','#be98ff','#ede0ff','#8e59de','#543886']);
}
function tendon(c,s){
 ribbon(c, s.distal, s.ins, 10, 6.5, ['#25859d','#55e7ff','#e0ffff','#4ed4ec','#227d9b']);
}
function muscle(c,s){
 ribbon(c,s.start,s.top,4.3,10,['#936c48','#fff7e6','#eee0be','#a48e77']);
 let a=s.top,b=s.distal,d=sub(b,a),r=s.bulge;
 const L=Math.hypot(...d),n=mul([-d[1],d[0]],1/L),m=mix(a,b,.5);
 let shift=(s.centre[1]-m[1])*.9;
 let pt=(pos,w)=>add(mix(a,b,pos),mul(n,w));
 let off=shift*1.35;
 let path=new Path2D();path.moveTo(...pt(0,-8));
 path.bezierCurveTo(...pt(.27,off-r*1.28),...pt(.62,off-r*1.32),...pt(1,-8.6));path.quadraticCurveTo(...pt(1.04,0),...pt(1,8.6));
 path.bezierCurveTo(...pt(.62,off+r*1.32),...pt(.27,off+r*1.28),...pt(0,8));path.quadraticCurveTo(...pt(-.03,0),...pt(0,-8));path.closePath();
 c.fillStyle=grad(c,pt(.5,shift-r),pt(.5,shift+r),['#932629','#d94533','#ff9273','#f16b52','#c13a2c','#8b2723','#571a1e']);c.fill(path);c.strokeStyle='#7e241e';c.lineWidth=.9;c.stroke(path);
 c.save();c.clip(path);
 for(let i=0;i<64;i++){
  let w=i/31.5-1;c.beginPath();c.moveTo(...pt(0,8*w));
  c.bezierCurveTo(...pt(.27,off+r*1.28*w),...pt(.62,off+r*1.32*w),...pt(1,8.6*w));
  c.lineWidth=i%5?.6:1.5;c.strokeStyle=i%2?'rgba(96,18,9,.36)':'rgba(255,225,181,.36)';c.stroke();
 }
 c.fillStyle=grad(c,a,b,['#f4d9bba8','#ffd7bb04','#ffc5a300','#ffe7c000','#efceb1af']);c.fill(path);c.restore();
}
function transform(c,v){c.translate(...v.pivot);c.rotate(rad(v.angle));c.scale(v.scale,v.scale)}
function point(v,p){return add(v.pivot,rot(mul(p,v.scale),v.angle))}
function render(c,v,s,part='all'){
 c.save();transform(c,v);c.lineJoin='round';c.lineCap='round';
 if(part==='all'||part==='humerus')upper(c);
 if(part==='all'||part==='forearm'){c.save();c.rotate(-rad(s.degrees));fore(c);c.restore()}
 if(part==='all'||part==='ligament')ligament(c,s);
 if(part==='all'||part==='tendon')tendon(c,s);
 if(part==='all'||part==='biceps')muscle(c,s);
 c.restore()
}
return {pose,render,point,rot,add,mul,mix,rad}
});
