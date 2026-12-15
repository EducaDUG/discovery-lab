/* Cells in Action art - extracted VERBATIM from Cells_in_Action.html (Diego, 2026-12-16).
   All ten cell drawings, helper functions and the full-slide render() are unchanged.
   Only these additions were made:
     1. everything is wrapped in createCellArt(canvas) so it can be mounted on any canvas;
     2. tag() also records each label's pointer position in `tags` (used for tap hotspots)
        and runs the label through `tr` (Spanish);
     3. renderArt() draws just the artwork window (no title panel) for use inside a lab. */
export const ES_LABELS={"Biconcave disc":"Disco bicóncavo","Oxygen (O₂)":"Oxígeno (O₂)","Dendrites":"Dendritas","Myelin":"Mielina","Axon":"Axón","Impulse":"Impulso","Actin":"Actina","Myosin":"Miosina","Mucus":"Moco","Trapped dust":"Polvo atrapado","Cilia":"Cilios","Egg":"Óvulo","Tail":"Cola","Mitochondria":"Mitocondrias","Water":"Agua","Root hair":"Pelo radicular","Nucleus":"Núcleo","Lignin":"Lignina","Mineral ions":"Iones minerales","Light":"Luz","Chloroplast":"Cloroplasto","Vacuole":"Vacuola","Sugars":"Azúcares","Sieve plate":"Placa criboso","Companion cell":"Célula acompañante","Guard cell":"Célula oclusiva","Open pore":"Poro abierto","Closed pore":"Poro cerrado","Pore":"Poro","CO₂ in":"CO₂ entra","Water vapour out":"Vapor de agua sale"};
export function createCellArt(canvas){
// CELLS IN ACTION. This file contains all artwork, animation and controls.
// Open it in a browser to play. Edit the scene list to change lesson content.
// Each row is [title, accent colour, explanation, drawing function, group].
const seconds=7;
const scenes=[
 ['Red blood|cell','#ff807b','Its biconcave shape speeds up gas exchange. Haemoglobin carries oxygen and releases it to tissues.',blood,'Animal'],
 ['Nerve cell','#ffca69','A long axon carries electrical impulses. Myelin insulates the axon and speeds up transmission.',nerve,'Animal'],
 ['Muscle fibre','#ff8fb3','Overlapping protein filaments slide past each other. The fibre shortens and pulls on its ends.',muscle,'Animal'],
 ['Ciliated cell','#6be4ff','Tiny hairs called cilia beat together to sweep mucus and trapped dust out of the airways.',cilia,'Animal'],
 ['Sperm cell','#baacff','A beating tail propels the cell towards the egg. Mitochondria supply energy for the movement.',sperm,'Animal'],
 ['Root hair|cell','#66e5f5','A long extension increases the surface area for absorption. Water enters from the soil by osmosis.',root,'Plant'],
 ['Xylem vessel','#67d4ff','Dead, hollow cells form a tube. Water and mineral ions rise through it. Lignin strengthens the walls.',xylem,'Plant'],
 ['Palisade cell','#adf876','Near the top of the leaf, these cells are packed with chloroplasts that absorb light for photosynthesis.',leaf,'Plant'],
 ['Phloem sieve|tube element','#ffc879','Sap carries sugars through pores in sieve plates, from a source such as a leaf to a sink such as a root.',phloem,'Plant'],
 ['Guard cells','#78f3b2','As these cells take up water, they curve apart. The open pore lets carbon dioxide in and water vapour out.',guard,'Plant']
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
 c.letterSpacing=space+'px';c.textAlign=align;c.font=weight+' '+size+'px "Segoe UI", Arial, sans-serif';c.fillStyle=col;c.fillText(str,x,y);c.letterSpacing='0px'
}
function tag(str,x,y,px,py,align='left',col=accent){
 tags.push({key:str,x:px,y:py});str=tr(str);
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
function nucleus(x,y,r){
 glow(x,y,r*1.3,'#180d4a',.72);
 ellipse(x,y,r,r,radial(x-r*.33,y-r*.5,r*1.55,'#d9baff','#8053c1','#3a287b','#100c38'),'#f5cfff',1.7);
 for(let i=0;i<20;i++){let a=i*2.4,b=r*(.36+.48*abs(sin(18*i)));ellipse(x+cos(a)*b,y+sin(a)*b,r*.053,r*.08,'#eedaff61')}
 ellipse(x+r*.15,y+r*.1,r*.35,r*.35,'#472586','#cfaaff',1)
}
function chloroplast(x,y,r,a=0,energy=0){
 at(x,y,a,r/20);
 if(energy)glow(0,0,43,'#faff68',energy*.82);
 ellipse(0,0,20,11,radial(-5,-5,28,'#eaff84','#7bd939','#148243','#075332'),'#caff83',1.3);
 for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++)line(j*10-3,i*3,j*10+3,i*3,'#146b37',1.9);
 c.restore()
}
// Red cells travel with the plasma. The bright pairs represent O2.
function disc(x,y,r,angle,tilt){
 at(x,y,angle,r,r*tilt);
 ellipse(0,.105,1,1,lin(0,.5,0,1.12,'#ff6354','#a10c31','#510b28'));
 ellipse(0,0,1,1,radial(.04,.02,1.05,'#710e27',[.29,'#a91021'],[.49,'#ef3325'],[.68,'#ff6650'],[.84,'#f5352f'],'#900124'),'#ff7f68',.015);
 ellipse(0,0,.99,.99,lin(-.2,-1,.16,.96,'#ffb580aa','#fa593500','#55032066'));
 path('M-.85 -.24 C-.71 -.84 .1 -1.13 .66 -.54 Q-.23 -.98 -.85 -.24','#ffd0a680');
 path('M-.44 .04 Q-.05 .62 .49 .02 Q.08 .48 -.44 .04','#ff9883aa');
 c.restore()
}
function oxygen(x,y,s=1){glow(x,y,22*s,blue,.45);ball(x-4*s,y-3*s,7*s,blue);ball(x+4*s,y+3*s,7*s,blue)}
function blood(t){
 at(701,287,-.25);
 box(-500,-168,1050,341,0,lin(0,-168,0,173,'#b83550','#55152e','#270e24','#621531','#b83550'));
 for(let j of [-1,1])for(let i=-5;i<6;i++){
 let x=i*103+(j<0?26:0),y=j*191;
 box(x-50,y-24,101,48,22,lin(x,y-25,x,y+25,'#792642','#cb4d5a','#702337'),'#ff897b',1.3);
 ellipse(x+16,y,18,9,'#722049','#ea697c')
 }
 for(let i=0;i<54;i++){let x=wrap(rand()+t)*940-470,y=rand()*306-153;line(x,y,x+rand()*21,y,'#ff968638',rand()*2+.5)}
 for(let i=0;i<8;i++){
 let x=wrap(i*.25+t+(i>3?.135:0))*960-480,y=(i>3?1:-1)*(102+17*sin(i*7+t*tau));
 disc(x,y,47+12*sin(i*75),.36*sin(i*7+t*tau),.42+.19*cos(i+t*tau))
 }
 c.restore();
 let x=684-58*cos(t*tau),y=280+16*cos(t*tau),a=-.37+.2*sin(t*tau);
 disc(x,y,151,a,.68+.08*sin(t*tau));
 for(let i=0;i<6;i++){
 let p=wrap(t*2+i/6),k=i%3;
 oxygen(x-59+k*48+96*p,y-28+37*k+236*p*p,1.05)
 }
 tag('Biconcave disc',419,109,x-15,y-20);
 oxygen(x+62,y+135,1.1);
 tag('Oxygen (O₂)',979,470,x+62,y+135,'right',blue)
}
// An impulse travels from dendrites to axon terminals.
function nerve(t){
 let sx=538,sy=292;
 function dend(x,y,a,len,w,depth){
 let X=x+cos(a)*len,Y=y+sin(a)*len;
 let d='M'+x+' '+y+' Q'+(x+.64*len*cos(a+.21))+' '+(y+.64*len*sin(a+.21))+' '+X+' '+Y;
 path(d,null,'#a86044',w+2);path(d,null,'#ffcb7d',w);
 if(depth>0){for(let j of [-1,1])dend(X,Y,a+j*(.27+.56*rand()),len*(.55+.31*rand()),w*.55,depth-1)}
 else ellipse(X,Y,2.4,2.4,'#ffdc99')
 }
 glow(sx,sy,156,'#ed873a',.33);
 for(let i=0;i<9;i++){let a=.83+i*.578;dend(sx+cos(a)*30,sy+sin(a)*30,a,46+rand()*19,11,3)}
 const ay=x=>291+14*sin((x-552)/63);
 for(let j=-2;j<=2;j++)dend(907,ay(907),j*.56,39,6,2);
 let ax=new Path2D();ax.moveTo(sx,sy);for(let i=sx;i<=915;i+=2)ax.lineTo(i,ay(i));
 paint(ax,null,'#d76e30',13);paint(ax,null,'#ffda77',7);
 for(let i=0;i<4;i++){
 let x=642+i*74;at(x,ay(x),Math.atan(.22*cos((x-552)/63)));
 box(-30,-19,60,38,15,lin(0,-19,0,19,'#70b3bc','#affaff','#398eb3','#154263'),'#afffff',1.5);
 for(let k of [-24,-19,18,23])line(k,-12,k,12,'#ecffff63',1.4);
 c.restore()
 }
 for(let i=0;i<9;i++){let a=.83+i*.578;at(sx,sy,a);path('M0 -33Q36 -22 67 0Q36 19 0 33Z','#e6994b');c.restore()}
 ellipse(sx,sy,55,56,radial(521,264,81,'#fff4bf','#ffc664','#cf6d33'),'#ffc161',2);
 for(let j=0;j<55;j++){let a=j*2.4,r=29+rand()*22;ellipse(sx+r*cos(a),sy+r*sin(a),2.7,1.7,'#9e4e2a99',null,0,a)}
 nucleus(sx-4,sy,24);
 let p=wrap(t*3),x=535+min(1,p*1.18)*384;
 glow(sx,sy,100,gold,exp(-p*23));
 for(let j=0;j<13;j++){let X=max(537,x-j*6);glow(X,ay(X),29,gold,(1-j/13)*.39*clamp((1-p)*8))}
 glow(x,ay(x),53,gold,.91);ball(x,ay(x),9,'#fff8a1');
 if(p>.8)for(let j=-2;j<=2;j++)glow(907+65*cos(j*.56),ay(907)+65*sin(j*.56),32,gold,sin(PI*(p-.8)*5)*.76);
 tag('Dendrites',408,85,492,191);tag('Myelin',857,164,791,ay(791)-16,'right',blue);
 tag('Axon',712,424,679,ay(679));tag('Impulse',min(960,max(660,x+38)),217,x,ay(x),'right')
}
// Contracting fibre with a magnified view of sliding filaments.
function muscle(t){
 let f=smooth(.5-.57*cos(t*tau*2)),w=538-139*f,h=123+19*f;
 at(703,219);
 for(let i=0;i<22;i++){
 let x=-w/2+i*w/22;
 box(x,-h/2,w/22+.6,h,0,lin(0,-h/2,0,h/2,'#94264c','#ffb3af','#ee6884','#ac214b','#621837'));
 box(x,-h/2,3,h,0,'#ffdbcb99');box(x+w/44-5,-h/2,11,h,0,'#94063966')
 }
 for(let j=0;j<12;j++)line(-w/2,-h/2+j*h/12,w/2,-h/2+j*h/12,'#ffcab955',1.2);
 for(let j of [-1,1]){
 ellipse(j*w/2,0,17,h/2,j===1?'#9b2147':'#d4546e','#ffadc0',2);
 for(let i=-4;i<=4;i++)ellipse(j*w/2,i*h/11,9,4,'#711335','#ff97ac',1);
 ellipse(j*w*.3,-h*.36,23,7,'#7b3778','#ffcadd',1.2);
 arrow(j*(w/2+7),-104,j*(w/2-78),-104,accent,4)
 }
 c.restore();
 let l=703-w/22,r=703+w/22;
 line(l,287,503,364,'#deabb281',1.8);line(r,287,903,364,'#deabb281',1.8);
 box(469,346,466,134,24,'#111d32','#614562',2);
 let d=195-f*64;
 for(let j of [-1,1]){
 let x=703+j*d;line(x,358,x,468,accent,7);
 for(let y of [371,412,453]){
 line(x,y,x-j*115,y,'#ff806e',5);
 for(let k=0;k<14;k++)ellipse(x-j*(5+k*8.3),y,3.6,3.6,'#ffb096')
 }}
 for(let y of [392,433]){
 line(607,y,799,y,blue,8);
 for(let j of [-1,1])for(let k=0;k<6;k++)for(let s of [-1,1]){
 let x=703+j*(26+k*13);line(x,y,x+j*(8-14*f),y+s*13,blue,3);ellipse(x+j*(8-14*f),y+s*13,3,3,'#b4ffff')
 }}
 tag('Actin',509,514,703-d+48,453);tag('Myosin',894,514,752,433,'right',blue)
}
function cilia(t){
 for(let j=-1;j<7;j++){
 let x=420+j*107;
 box(x-52,310,104,224,30,lin(x-55,310,x+50,318,'#164865','#338898','#164769','#102e54'),'#74cedb',2);
 for(let i=0;i<26;i++)ellipse(x-39+rand()*78,331+rand()*172,2+rand()*3,2,'#8cf3ec55');
 nucleus(x+5,446+14*sin(j*7),26);
 for(let i=0;i<10;i++){
 let X=x-46+i*10,a=t*tau*6-X*.032;
 let dx=25*cos(a),Y=222+15*sin(a)+5*abs(cos(a));
 let d='M'+X+' 320 Q'+(X+dx*.37)+' '+(266+12*sin(a))+' '+(X+dx)+' '+Y;
 path(d,null,'#156f97',5.7);path(d,null,'#a1f4ff',2.7);
 }
 }
 let wave=x=>152+7*sin(x/44-t*tau*3)+5*cos(x/19-t*tau*2);
 let p=new Path2D();p.moveTo(310,243);
 for(let x=310;x<=1040;x+=3)p.lineTo(x,wave(x));p.lineTo(1040,243);p.closePath();
 paint(p,lin(0,143,0,245,'#70ffdcaf','#299f988c','#169498aa'),'#7dffe1',2);
 for(let j=0;j<40;j++)ellipse(315+wrap(rand()+t)*750,165+rand()*66,2+rand()*5,2,'#b8fff997');
 for(let i=0;i<7;i++){
 let x=313+wrap(t+i/7)*765,y=wave(x)+21+14*cos(i*4);
 at(x,y,t*tau+i);for(let k=0;k<8;k++){c.rotate(PI/4);ellipse(8,0,5+rand()*4,5,'#ba6f32')}ball(0,0,10,gold);c.restore()
 }
 arrow(611,106,795,106,mint,4);
 tag('Mucus',469,101,532,186,'left',mint);let dustX=313+wrap(t+Math.ceil(((844-313)/765-t)*7)/7)*765;
 tag('Trapped dust',979,99,dustX,wave(dustX)+22,'right',gold);
 tag('Cilia',614,364,673,267)
}
function sperm(t){
 let pos=smooth(t),x=723+109*pos,y=287+11*sin(t*tau*3);
 glow(1063,279,285,'#ff9472',.35);
 ellipse(1063,279,170,170,radial(964,220,225,'#ffcca0','#da7764','#873558'),'#ffdbc4',8);
 ellipse(1063,279,187,187,null,'#f0a3a777',15);
 for(let i=0;i<120;i++){
 let a=rand()*tau,d=rand()*151;ellipse(1063+d*cos(a),279+d*sin(a),2+rand()*5,3,'#9a324951');
 let A=i*tau/120;ellipse(1063+186*cos(A),279+186*sin(A),6,6,'#ffbbc4aa','#ffdec599')
 }
 at(x,y,-.09*cos(t*tau*3));
 let tail=s=>(15+31*s)*sin(t*tau*5-s*10)*smooth(s*6);
 for(let i=119;i>=0;i--){let s=i/120;line(-83-s*294,tail(s),-83-(s+1/120)*294,tail(s+1/120),'#ddd9ff',8-6*s)}
 box(-99,-10,74,20,10,lin(0,-10,0,10,'#ffdc9f','#f2816a','#8e3f61'),'#ffe5b7',1.6);
 for(let k=0;k<9;k++)line(-95+k*7,-7,-89+k*7,7,'#88274c',2.6);
 ellipse(0,0,46,32,radial(8,-12,59,'#fdf8ff','#bba4ff','#523993'),'#e3eaff',2);
 ellipse(-6,0,31,24,radial(-10,-10,44,'#b09cff','#6b40b8','#351674'));
 path('M14 -29 Q29 0 14 29 C56 22 56 -22 14 -29','#7af7f0','#cdffff',2);
 c.restore();
 tag('Egg',979,101,969,186,'right','#ffbb98');
 tag('Tail',437,163,x-211,y+tail(.435)+19*cos(t*tau*3));
 tag('Mitochondria',624,438,x-66,y+3,'left',gold);
 arrow(677,194,788,194,accent,3)
}
function root(t){
 for(let i=0;i<160;i++){
 let x=332+rand()*676,y=69+rand()*454,r=6+rand()*31;
 if(x>789||abs(y-306)<56+r)continue;
 ellipse(x,y,r,r*.74,radial(x-r*.3,y-r*.5,r*1.5,'#af7047','#674131','#311f26'),'#cd8b5844',1,rand()*3)
 }
 for(let y of [-113,424])box(796,y,245,271,31,'#165749','#90c973',7);
 let d='M835 164 H1038 V412 H828 Q786 412 785 362 Q784 325 729 325 L491 325 C417 325 417 269 491 269 L730 259 Q786 257 786 218 Q785 164 835 164Z';
 path(d,lin(0,164,0,412,'#398960','#195b51','#2e866a','#11433c'),'#b9ed85',10);
 path(d,null,'#629c46',4);
 path('M836 190 H1035 V388 H843 Q813 388 813 351 Q811 306 732 306 L509 308 Q466 300 509 289 L749 279 Q814 275 813 224 Q813 190 836 190Z','#13494f','#7fc8a1',2);
 nucleus(845,242,29);
 for(let i=0;i<16;i++){
 let x=477+i*19+rand()*10;ellipse(x,280-(x-480)*.035,4,2,'#e3ffc4aa');
 }
 for(let i=0;i<13;i++){
 let p=wrap(t*2+i/13),s=i%2===0?1:-1,x=490+(i*83)%275+19*sin(p*PI);
 let y=294+s*(102-100*p);glow(x,y,20,blue,.36);ball(x,y,7,blue)
 }
 for(let x of [547,688]){arrow(x,205,x,285,blue);arrow(x,390,x,311,blue)}
 tag('Water',486,118,547,212,'left',blue);tag('Root hair',583,469,631,322,'left','#b9ed85');
 tag('Nucleus',974,93,847,243,'right','#c7abff')
}
function tube(x,r,ph=false){
 for(let s of [-1,1]){
 let X=x+s*(r+76);
 for(let i=-1;i<4;i++)box(X-64,i*170+32,128,166,20,'#103636','#286957',5)
 }
 box(x-r,0,2*r,576,0,lin(x-r,0,x+r,0,...(ph?['#48784b','#1a4636','#113025','#47683b']:['#2176a4','#0c4567','#0c2641','#15577f','#338dc4'])));
 for(let j of [-1,1]){let X=x+j*r;box(X-12,0,24,576,0,lin(X-12,0,X+12,0,'#73894d','#d9f19e','#779746','#507346'))}
}
function xylem(t){
 let x=699,r=113;tube(x,r);
 function helix(front){
 for(let j=-2;j<6;j++){
 let y=j*122+(front?61:0);
 let d=front?'M574 '+y+' c0 44 250 17 250 61':'M824 '+y+' c0 44 -250 17 -250 61';
 path(d,null,front?'#4b2f1d':'#493727',23);path(d,null,front?'#c47a38':'#825435',18);
 if(front){c.save();c.translate(0,-4);path(d,null,'#ffcb73',5);c.restore()}
 }}
 helix(false);
 for(let i=0;i<43;i++){
 let y=610-670*wrap(rand()+t*1.6),x=609+rand()*175+sin(y*.026+i)*6,r=4+rand()*5;
 if(i%4===0){ball(x,y,11,mint);txt(i%8===0?'+':'−',x,y+5,15,dark,800,'center')}
 else ball(x,y,r,blue)
 }
 for(let y of [226,420])arrow(696,y,696,y-81,'#c5faff',4);
 helix(true);
 tag('Lignin',427,112,595,82,'left',gold);
 let wy=218-39*t,iy=422-42*t;
 ball(754,wy,8,blue);ball(757,iy,11,mint);txt('+',757,iy+5,15,dark,800,'center');
 tag('Water',976,209,754,wy,'right',blue);
 tag('Mineral ions',980,410,757,iy,'right',mint)
}
function leaf(t){
 for(let i=-1;i<=1;i++){
 let x=700+i*202,y=157+13*abs(i);c.save();
 if(i)c.globalAlpha=.49;
 box(x-98,y,196,349,41,lin(x-99,y,x+98,y,'#409554','#0f472e','#316c38'),'#b9f58f',6);
 box(x-59,y+52,118,239,44,lin(x-59,y,x+59,y,'#235b4a','#163c36','#225546'),'#83c39b',1.6);
 nucleus(x+25,y+233,21);
 for(let j=0;j<2;j++)for(let k=0;k<7;k++){
 let a=rand()*.5-.25,Y=y+56+k*39;
 chloroplast(x+(j?1:-1)*(73+rand()*4),Y,18,1.5+a,.18+.8*pow(max(0,cos(t*tau*3-Y*.024)),5))
 }
 for(let j=0;j<4;j++)for(let z of [0,1])chloroplast(x-63+42*j,y+(z?319:26),19,rand()*.6-.3,.5+.46*sin(t*tau*3+j));
 c.restore()
 }
 for(let i=0;i<6;i++){
 let x=439+i*94;
 path('M'+(x+44)+' 0 l42 0 -94 291 -62 0Z',lin(0,0,0,294,'#fff3aa57','#fffab500'));
 let y=wrap(t*3+i*.28)*132+36;
 arrow(x+77-y*.32,y-44,x+61-y*.32,y,gold,3);
 }
 tag('Light',477,95,565,128,'left',gold);
 tag('Chloroplast',985,244,774,254,'right');
 tag('Vacuole',456,405,679,336)
}
function phloem(t){
 tube(684,116,true);
 for(let y of [-133,113,359]){
 box(819,y,81,242,19,'#28614a','#adce6e',4);
 nucleus(860,y+114,21);
 for(let j=0;j<8;j++)ellipse(838+rand()*43,y+20+rand()*194,10,4,'#ffa080a8',null,0,rand()*3)
 }
 for(let y of [169,409]){
 ellipse(684,y,117,18,'#a1b759','#dfeb92',4);
 for(let j=-2;j<=2;j++)ellipse(684+j*43,y,15,7,'#092f29','#72843d',2)
 }
 for(let j=-2;j<=2;j++){
 let x=684+j*43;
 for(let i=0;i<5;i++){
 let y=wrap(i/5+j*.11+t*1.6)*640-34;
 if((i+j)%2===0){at(x,y,t*tau+i);glow(0,0,22,gold,.4);
 path('M-12 0L-6 -10L6 -10L12 0L6 10L-6 10Z','#f7ac46','#ffe9a6',2);c.restore()}
 else ball(x,y,5,blue)
 }}
 arrow(482,213,482,343,gold,4);
 let sy=75+61*t;
 at(639,sy,t*tau);path('M-12 0L-6 -10L6 -10L12 0L6 10L-6 10Z','#f7ac46','#ffe9a6',2);c.restore();
 tag('Sugars',457,119,639,sy);tag('Sieve plate',434,462,627,407,'left','#c7e569');
 tag('Companion cell',993,305,861,245,'right',mint)
}
function guard(t){
 let open=smooth(.54-.68*cos(t*tau)),g=open*64;
 at(701,291);
 for(let i=0;i<12;i++){
 let a=i*tau/12;at(0,0,a);
 path('M160 -35 Q179 -66 262 -69 L435 -114 L435 111 L250 68 Q188 63 160 35 Q145 0 160 -35Z',i%2?'#103e3a':'#134940','#398263',3);c.restore()
 }
 ellipse(0,0,177,213,'#051f28','#70ae72',3);
 for(let j of [-1,1]){
 at(0,0,0,j,1);
 let R=127+open*38;
 let d='M4 -164 C40 -217 '+(R+25)+' -171 '+R+' 0 C'+(R+25)+' 171 40 217 4 164 C-8 133 '+g+' 108 '+g+' 0 C'+g+' -108 -8 -133 4 -164Z';
 path(d,radial(92,-66,248,'#8fdb54','#34974f','#12664c'),'#b4f497',5);
 let inner='M4 164 C-8 133 '+g+' 108 '+g+' 0 C'+g+' -108 -8 -133 4 -164';
 path(inner,null,'#dcff9f',9);
 for(let k=0;k<10;k++){
 let y=k*31-139.5,x=(k%2===0?.74:.38)*(R-g)+g;
 x*=1-.45*(y/151)**2;
 chloroplast(x,y,15,1.57+y*.0055)
 }
 nucleus((R+g)*.5,0,17);
 c.restore()
 }
 c.restore();
 if(open>.02){
 c.save();c.globalAlpha=smooth((open-.05)*2);
 for(let i=0;i<4;i++){
 let p=wrap(t*3+i*.25),y=178+p*222;
 at(680,y,.8,1.13-.45*p);ball(-10,0,6,'#ff8054');ball(0,0,7,'#99a6bd');ball(10,0,6,'#ff8054');c.restore();
 ball(725,576-y,5+5*p,blue)
 }
 arrow(679,209,679,331,gold,2.6);arrow(725,362,725,240,blue,2.6);
 c.restore()
 }
 tag('Guard cell',429,146,622-25*open,196);tag(open>.55?'Open pore':open<.1?'Closed pore':'Pore',959,121,701,260,'right');
 if(open>.55){tag('CO₂ in',476,460,680,365,'left',gold);tag('Water vapour out',994,463,725,337,'right',blue)}
}
function render(index,t){
 let [title,col,description,draw,group]=scenes[index];
 accent=col;seed=7893+index;
 c.setTransform(canvas.width/1024,0,0,canvas.height/576,0,0);
 c.lineCap='round';c.lineJoin='round';c.fillStyle=dark;c.fillRect(0,0,1024,576);
 glow(707,287,425,col,.12);
 for(let i=0;i<125;i++){let x=365+rand()*670,y=rand()*576,r=.6+rand()*1.6;ellipse(x,y,r,r,fade(col,rand()*.31))}
 c.save();c.beginPath();c.rect(346,0,678,576);c.clip();draw(t);c.restore();
 box(340,0,98,576,0,lin(340,0,438,0,dark,[.18,dark],fade(dark,0)));
 box(0,0,1024,83,0,lin(0,0,0,83,dark,fade(dark,0)));
 box(0,516,1024,60,0,lin(0,516,0,576,fade(dark,0),dark));
 // Identity and chapter number.
 ellipse(60,48,16,14,null,mint,2.7,-.55);ellipse(58,49,6,6,mint);ellipse(68,42,2,2,white);
 txt('CELLS IN ACTION',90,54,16,white,700,'left',2.4);
 txt(String(index+1).padStart(2,'0'),925,55,20,white,700,'right');
 txt('/  10',937,55,18,'#b0c5d7',600);
 let W=306,lines=[],str='';
 for(let word of (hidden?'Which feature gives it away? What job does it do?':description).split(' ')){
 c.font='400 23px "Segoe UI",Arial,sans-serif';
 if(c.measureText((str+' '+word).trim()).width>W){lines.push(str);str=''}
 str=(str+' '+word).trim()
 }
 lines.push(str);
 let titles=(hidden?'Name this|cell':title).split('|'),font=57;
 while(font>37){c.font='700 '+font+'px "Segoe UI",Arial,sans-serif';if(titles.every(v=>c.measureText(v).width<330))break;font--}
 let y=291-(titles.length*font*1.06+lines.length*31+59)/2;
 line(46,y+1,72,y+1,col,3);txt(group.toUpperCase()+' CELL',84,y+6,15,col,700,'left',2.1);
 y+=25;
 for(let v of titles){y+=font*1.06;txt(v,43,y,font,white,700,'left',-1.6)}
 y+=42;for(let v of lines){txt(v,46,y,23,'#d3e2f1',400);y+=31}
 for(let j=0;j<scenes.length;j++){
 let w=940/scenes.length,x=45+j*w;
 box(x,543,w-7,5,2.5,'#284057');
 if(j<=index)box(x,543,(w-7)*(j===index?t:1),5,2.5,j===index?col:'#66859b')
 }
}
// ---- additions for Discovery Lab ----
function renderArt(index,t,opts={}){
 let [title,col,description,draw,group]=scenes[index];
 accent=col;seed=7893+index;tags=[];hidden=!!opts.hidden;
 // the artwork window of the slide is x 346..1024, y 0..576
 c.setTransform(canvas.width/678,0,0,canvas.height/576,-346*canvas.width/678,0);
 c.lineCap='round';c.lineJoin='round';c.fillStyle=dark;c.fillRect(346,0,678,576);
 glow(707,287,425,col,.12);
 for(let i=0;i<125;i++){let x=365+rand()*670,y=rand()*576,r=.6+rand()*1.6;ellipse(x,y,r,r,fade(col,rand()*.31))}
 c.save();c.beginPath();c.rect(346,0,678,576);c.clip();draw(t);c.restore();
 box(0,0,1024,60,0,lin(0,0,0,60,dark+'cc',fade(dark,0)));
 box(0,526,1024,50,0,lin(0,526,0,576,fade(dark,0),dark+'cc'));
 hidden=false;
 return tags.map(g=>({key:g.key,x:(g.x-346)/678,y:g.y/576}));
}
return {scenes,render,renderArt,seconds,setLang:es=>{tr=es?(s=>ES_LABELS[s]||s):(s=>s)},setHidden:v=>{hidden=v}};
}
