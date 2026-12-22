
/* Marine Adaptations. Vector art drawn in local coordinates. No network requests.
   Put each SVG in an <img> or isolate defs when inlining multiple SVGs. */
const {sin,cos,PI,exp,sqrt,abs,min,max,pow}=Math, TAU=PI*2
const each=(n,cb)=>Array.from({length:n},(_,i)=>cb(i)).join('')
const wave=t=>sin(t*TAU), unit=t=>t-Math.floor(t), limit=t=>min(1,max(0,t)), smooth=t=>limit(t)**2*(3-2*limit(t))
const rnd=(i,k=0)=>unit(sin(i*14.815+k*381.618+5.72)*9273.413)
const ink='#09243a', foam='#e5fffc', blue='#7ef5ed', gold='#ffd070', coral='#ff9165', snow='#ffffff'
const path=(d,f='none',s='none',w=1,o=1,x='')=>`<path d="${d}" fill="${f}" stroke="${s}" stroke-width="${w}" opacity="${o}" ${x}/>`
const line=(d,s,w=1,o=1,x='')=>path(d,'none',s,w,o,x)
const el=(x,y,a,b,f,s='none',w=1,o=1)=>`<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}" stroke="${s}" stroke-width="${w}" opacity="${o}"/>`
const dot=(x,y,r,f,o=1)=>el(x,y,r,r,f,'none',0,o)
const rect=(x,y,w,h,f,r=0,o=1,attr='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" opacity="${o}" ${attr}/>`
const grp=(data,x=0,y=0,k=1,deg=0,o=1,sy=k)=>`<g transform="translate(${x} ${y}) rotate(${deg}) scale(${k} ${sy})" opacity="${o}">${data}</g>`
const url=id=>`url(#${id})`
const clip=(id,d,contents)=>`<defs><clipPath id="${id}">${d}</clipPath></defs><g clip-path="url(#${id})">${contents}</g>`
const grad=(id,colors,style='v')=>{
 let tag=style=='r'?'radialGradient':'linearGradient',atts=style=='r'?'cx="46%" cy="33%" r="66%"':`x2="${style=='v'?0:1}" y2="${style=='h'?0:1}"`
 return `<${tag} id="${id}" ${atts}>${colors.map((c,i)=>`<stop offset="${i/(colors.length-1)}" stop-color="${c.split('/')[0]}" stop-opacity="${c.split('/')[1]||1}"/>`).join('')}</${tag}>`
}
const defs=[
grad('ocean',['#1b91ab','#0a536f','#082e50','#061930']),grad('deep',['#176181','#0a304e','#061327','#02091c']),grad('green',['#2f9d9e','#126777','#0a4255','#092a3c']),grad('sea',['#94dbd4','#3c99a5','#196577','#0e435a']),
grad('sun',['#bfffff/.20','#bfffff/0']),grad('aura',['#7dfbef/.55','#7dfbef/0'],'r'),
grad('plume',['#d6f9ff/.65','#b1edff/0']),grad('dolph',['#8eb9cb','#476784','#375571','#7798ad','#ccdedd']),grad('fin',['#678da7','#2a4767','#18334c'],'d'),grad('belly',['#a4c4d6','#e6f5ee','#89b5bf']),
grad('whale',['#7b97aa','#506983','#3b506b','#213851','#14283e']),grad('seal',['#bac9c3','#889eab','#536d7c'],'r'),grad('flipper',['#486071','#a8b7b9','#56717d']),
grad('fish',['#27747f','#85c4c9','#fbf8dc','#a2cace']),grad('mussel',['#8b9fbe','#4e587b','#242d4d','#171d35'],'d'),grad('rock',['#bcbccb','#7e8897','#525c70','#384252']),
grad('otter',['#b38058','#835334','#583428','#392628']),grad('head',['#fcdfaf','#cf9865','#865538'],'r'),grad('fur',['#6e4435','#a9764e','#eab775']),
grad('fat',['#ffd280','#f3a452']),grad('heat',['#fc9560','#ba4a4a']),grad('air',['#bfffff/.9','#50d1ea/.4']),grad('fold',['#d6ffff/.7','#bdefff/0'],'h')
].join('')
function svg(content,width=960,height=540,view=`0 0 ${width} ${height}`){
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${view}" width="${width}" height="${height}" stroke-linecap="round" stroke-linejoin="round"><defs>${defs}</defs>${content}</svg>`.replace(/(\d+\.\d{3})\d+/g,'$1')
}
function eye(x,y,r=5){
 return el(x,y,r*1.25,r*1.09,'#1a242a','#e7debd',.9)+dot(x+.1*r,y+.19*r,r*.85,'#060f1d')+dot(x+.36*r,y-.3*r,.28*r,foam)+dot(x-.5*r,y+.37*r,.1*r,'#afdbdc')
}
function kelp(i,x,y,h,col){
 let a=0,s=''
 const bend=j=>15*sin(j*.68+i*4)+.8*j
 for(let j=0;j<13;j++){
  let b=bend(j+1),c=-(j+1)*h/13,m=j%2?1:-1,w=h/335
  s+=line(`M${a} ${-j*h/13} L${b} ${c}`,col,3*w)
  s+=grp(path(`M0 0 Q${25*m} -8 ${20*m} -32 T${34*m} -71 Q${5*m} -46 ${6*m} -33 T0 0`,col),b,c,w,-25*sin(i+j))
  s+=dot(b,c,3*w,col);a=b
 }
 return grp(s,x,y)
}
function water(kind='ocean'){
 let g=kind==='green',h=kind==='deep',s=rect(0,0,960,540,url(kind))
 s+=each(18,i=>{let x=150+rnd(i)*780,w=8+rnd(i,1)*95;return path(`M${x} 0h${w}l${x*.5-460} 490h${-w*2.4}Z`,url('sun'),'none',1,(.1+rnd(i,2)*.49)*(h?.27:1))})
 s+=each(110,i=>{let x=rnd(i,1)*1060-100,y=pow(rnd(i,4),2)*70,w=7+rnd(i,7)*92
 return path(`M${x} ${y}q${w*.25} -4 ${w*.5} -2 t${w*.6} -1q-7 6 -46 4Z`,foam,'none',1,(.03+.14*rnd(i,2))*(1-y/80)*(h?.2:1))})
 if(!h){
  s+=path('M0 394 Q83 429 125 430 L217 472 350 487 432 506 679 497 783 457 863 444 960 376V540H0Z','#082a42','none',1,.46)
  if(g)s+=each(14,i=>kelp(i,i<7?i*42:960-(i-7)*36,560,70+rnd(i)*285,'#0d4852'))
  s+=path('M0 447L62 463 89 461 191 508 233 505 295 521 340 517 487 547 679 525 734 510 787 502 899 449 960 457V540H0Z','#051d30','none',1,.77)
  if(g)s+=each(8,i=>kelp(4+i,i<4?i*34:960-(i-4)*34,550,350-(i%4)*72+rnd(i,1)*127,i%2?'#0b343a':'#092f37'))
 }
 return s+each(155,i=>dot(rnd(i,1)*960,rnd(i,2)*540,.35+1.3*rnd(i,3),foam,.07+rnd(i)*.28))
}
function surface(){
 return rect(0,0,960,540,url('sea'))+each(255,i=>{
 let x=rnd(i,6)*1000-40,y=rnd(i,3)*540,w=rnd(i,1)*77+12
 return line(`M${x} ${y}q${w*.25} -5 ${w*.5} -1 t${w*.5} 1`,i%3?foam:'#123f52',.8+rnd(i,5)*4,.05+rnd(i,4)*.28)
 })
}
function motes(t,n=24){
 return each(n,i=>dot(unit(rnd(i,9)-t)*960,65+rnd(i,7)*440+wave(t+i)*3,1+rnd(i,6)*1.2,foam,.22))
}
// Animals point to the right. For the cetaceans, flex the tail stock vertically.
function dolphin(t=0,amp=1){
 let a=wave(t)*36*amp,b=wave(t+.12)*21*amp,c=wave(t+.22)*14*amp
 let s=grp(path('M0 -6Q-25 -38 -70 -26 Q-49 -19 -39 0Q-57 22 -79 34Q-27 33 3 7Z',url('fin'),'#acd3df',1)+path('M-2 3Q-22 22 -68 32Q-42 15 -39 0Z','#62849f'),74,5+a,1,c)
 s+=path('M326 17Q301 58 245 82Q295 83 352 28Z','#1d374e')
 let body=`M69 ${-3+a}C115 ${-6+b} 164 -24 192 -33C212 -40 210 -60 185 -82C224 -85 240 -57 265 -51C312 -53 343 -49 380 -40Q426 -36 439 -5Q443 1 473 4C484 6 481 16 470 18L435 20C397 26 361 49 300 50Q241 55 174 33C132 21 107 ${15+b} 69 ${14+a}Z`
 s+=path(body,url('dolph'),'#c5f1f1',1.35)
 s+=path(`M69 ${9+a}C111 ${10+b} 174 25 243 25Q307 29 354 16Q393 -1 413 5Q439 14 477 11Q477 17 468 17L435 20C397 26 361 49 300 50Q241 55 174 33C132 21 107 ${15+b} 69 ${14+a}Z`,url('belly'))
 s+=path(`M69 ${2+a}C121 ${-3+b} 171 -22 226 -38C303 -57 415 -40 436 -7Q401 -22 375 -13Q324 5 260 1T69 ${2+a}`,'#96c0d4','none',1,.42)
 s+=line('M205 -36Q219 -45 195 -79M265 -49Q342 -51 391 -34','#c5e8eb',2,.6)
 s+=grp(path('M0 0Q-9 43 -84 76C-29 71 26 24 25 5Q20 -5 0 0Z',url('fin'),'#6b90a9',1.4)+line('M-72 72Q-8 41 1 3','#c0d8e6',1.8,.6),314,14,1,wave(t+.28)*4*amp)
 s+=line('M413 6Q420 1 430 6 Q454 12 477 10','#172e44',1.8)+line('M381 -39Q388 -43 395 -39','#162f48',2)
 return s+path('M361 4Q388 -9 420 -3Q385 11 361 4','#203f56','none',1,.5)+eye(401,-1,4.7)
}
function fish(t=0){
 let a=wave(t)
 let s=path(`M-30 0L${-58+5*a} -22Q-47 0 ${-58+5*a} 22Z`,gold)
 s+=path('M-15 -13L-24 -23Q-2 -20 6 -12L-8 11L-19 20L-14 9','#79a7ae')+path('M-41 0Q0 -32 43 -1Q9 27 -41 0Z',url('fish'),foam,1)
 return s+line('M-35 0Q-4 -7 20 -3','#faf3b1',1.5)+line('M15 -10Q9 4 17 9','#507789',1.5)+eye(26,-2,3.5)+path('M10 2L-5 10L0 2','#d4a457')
}
function whale(t=0,amp=1){
 let a=wave(t)*30*amp,b=wave(t+.11)*19*amp
 let s=grp(path('M0 -9Q-24 -45 -80 -37Q-49 -21 -41 0Q-68 29 -95 41Q-47 46 2 10Z',url('fin'),'#aac2d4',1.2)+line('M-40 0L-9 2','#9ac1ce',2,.55),91,6+a,1,14*wave(t+.22)*amp)
 let d=`M86 ${a-6}C124 ${b-10} 139 -18 163 -19L170 -23L181 -23L190 -28L207 -29C221 -32 224 -49 246 -45Q270 -41 301 -45C362 -54 417 -59 512 -63C553 -66 571 -54 574 -21Q582 25 558 40L533 43L529 49C468 52 425 58 364 57Q261 53 189 32C139 15 121 ${b+14} 86 ${a+14}Z`
 s+=path(d,url('whale'),'#a6c4d2',1.5)+path('M381 41L535 42L529 48L443 53Q404 50 381 41','#92a8b3')
 s+=path('M173 -16C249 -34 424 -56 522 -59Q564 -62 570 -16Q537 -47 472 -33Q375 -21 331 -27Q285 -29 173 -16','#b3cfda','none',1,.23)
 s+=each(18,i=>{let x=196+i*9,y=-25+rnd(i)*9,h=36+rnd(i,5)*22;return line(`M${x} ${y}q-10 15 -5 26t-2 ${h-25}`,i%2?'#162d44':'#a3bece',2,.34)})
 s+=each(22,i=>{let x=401+rnd(i,2)*143,y=-47+rnd(i,4)*72;return line(`M${x} ${y}l${rnd(i,1)*21-14} ${rnd(i)*10-5}`,'#dce6ea',1,.4)})
 s+=line('M395 32Q416 45 458 42L544 41','#071d33',2.7)+line('M520 -61Q529 -67 540 -62','#071d33',3.5)
 s+=grp(path('M0 0C-9 28 -59 25 -61 56C-39 68 20 38 29 8Q26 -3 0 0Z',url('fin'),'#7591a9',1.3)+line('M-53 54Q-10 46 8 11','#cddce4',1,.46),341,18,1,4*wave(t+.37))
 return s+line('M378 9Q393 3 404 11','#a9c1d4',1.8,.6)+eye(391,13,4.5)
}

// Harbour seal from above. Alternate lateral sweeps of the hind flippers.
function seal(t=0,amp=1){
 const a=wave(t)*54*amp,b=wave(t+.12)*24*amp,ang=wave(t+.18)*21*amp
 const flipper=path('M1 4Q-61 2 -94 25Q-106 37 -91 40Q-79 49 -68 48Q-56 57 -41 54Q-23 64 -17 55Q-3 32 12 18Z',url('flipper'),'#c1d9da',1.3)+each(4,i=>line(`M-4 ${13+i}Q-30 20 ${-86+20*i} ${39+5*i}`,'#253d4a',1.4,.6))
 let s=grp(flipper+grp(flipper,0,0,1,0,1,-1),98,a,1,-ang)
 let body=`M91 ${a-18}C141 ${b-20} 160 -51 244 -63Q314 -72 368 -49Q388 -42 412 -43C435 -45 456 -36 462 -22Q487 0 462 22C456 36 435 45 412 43Q388 42 368 49Q314 72 244 63C160 51 141 ${b+20} 91 ${a+18}Z`
 s+=path(body,url('seal'),'#cfe7dc',1.5)
 s+=clip('sealcoat',path(body,snow),each(129,i=>{
   let x=102+rnd(i)*359,y=(rnd(i,5)-.5)*122+a*limit((182-x)/92),r=2+rnd(i,4)*5.2
   return el(x,y,r*1.3,r,i%3?'#263c49':'#d3ddd3',i%3?'#c1d0c9':'#445b67',.9,.64)
 }))
 s+=each(2,i=>{
  let f=path('M0 0Q-28 18 -60 33Q-70 43 -49 49Q-36 56 -20 51Q0 44 23 10Z',url('flipper'),'#8aadb9',1.5)+each(4,j=>line(`M10 10 Q-11 33 ${-53+j*12} ${46+3*wave(j/6)}`,'#293f50',1.5,.6))
  return grp(f,332,i?42:-42,1,(i?1:-1)*wave(t+.26)*6*amp,1,i?1:-1)
 })
 s+=each(2,i=>grp(el(443,24,14,10,'#5a6970')+eye(446,24,7.3)+el(460,10,16,13,'#d0d3c4')+each(12,j=>dot(455+rnd(j)*12,8+rnd(j,9)*8,1,'#475663'))+each(9,j=>line(`M${459+j%3} ${9+j} Q${477+j} ${15+j*4} ${509-4*j} ${22+j*6}`,foam,1.2,.93)),0,0,1,0,1,i?1:-1))
 return s+path('M469 0Q465 -15 476 -9Q484 0 476 9Q465 15 469 0','#152939')
}
function stone(){
 return path('M-53 5Q-47 -17 -22 -18L19 -18Q51 -18 54 7Q53 20 3 20Q-55 20 -53 5Z',url('rock'),'#303c4e',1.7)+line('M-40 -9Q-31 -17 16 -15','#e0e1db',2.6,.8)+each(19,i=>dot(rnd(i)*77-39,rnd(i,3)*21-10,1.1,i%2?'#d4e0dd':'#393f58',.75))
}
function mussel(split=0){
 let valve=path('M-26 -2Q-16 -24 8 -19Q27 -17 31 1Q22 8 -27 1Z',url('mussel'),'#182139',1.6)+each(4,i=>line(`M${-20+i*8} -1Q${-13+i*8} ${-17+i} ${16+i*4} ${-13+i*4}`,'#acbde0',1,.44))
 return grp(el(1,1,25,9,'#f2ab52')+grp(valve,-split*2,-split*12,1,-22*split)+grp(valve,0,1,1,0,1,-.65),0,0,1,-10)
}
function otter(t=0,tool=true){
 let s=path('M45 6Q-20 8 -60 35Q-11 44 61 36Z','#482b25')
 let foot=path('M0 4Q-30 -4 -57 -27Q-75 -32 -66 -18Q-83 -24 -75 -12Q-84 -9 -75 -1Q-80 4 -69 13Q-52 25 -3 31Z','#52342b','#c99d70',1.2)+each(4,j=>line(`M-17 15L${-64-j*2} ${-16+j*9}`,'#251e22',2,.6))
 s+=grp(foot,63,-21,.97,21+wave(t)*3)
 s+=path('M35 0Q60 -33 180 -35Q245 -37 286 -48L373 -38Q430 -2 396 28Q363 61 199 59Q65 58 35 34Z',url('otter'),'#debb8a',1.6)
 s+=each(110,i=>{let x=72+rnd(i)*285,y=-28+rnd(i,8)*72;return line(`M${x} ${y}l-10 3`,i%3?'#e8b880':'#341f1d',1.5,.23)})
 s+=grp(foot,80,9,1.18,11-wave(t)*4)
 let head=el(38,-23,13,14,'#69422d','#e6be85',3)+el(-38,-26,13,14,'#69422d','#e6be85',3)+el(0,0,55,51,url('head'),'#f3cf92',2)
 head+=each(72,i=>{let a=i*TAU/72,x=cos(a),y=sin(a);return line(`M${x*45} ${y*43}l${x*(7+rnd(i)*6)} ${y*(6+rnd(i)*6)}`,i%3?'#f7d298':'#925c3b',1.3,.7)})
 head+=each(2,i=>grp(el(20,-9,12,14,'#90603d','none',0,.65)+eye(21,-9,7.8)+el(13,14,19,14,'#f1d1a0')+each(6,j=>line(`M${13+j} ${11+j*2}Q43 ${8+j*3} ${64-j*2} ${9+j*6}`,foam,1.1,.87)),0,0,i?1:-1,0,1,1))
 head+=el(0,26,14,7,'#d8af79')+path('M-14 4 Q-15 -4 0 -4T14 4Q8 14 0 14T-14 4Z','#241e21')+line('M-9 1Q-2 -2 4 0','#a88a70',2)+line('M0 14V22 M-10 24Q-5 27 0 22Q6 27 11 23','#4e2d20',2)
 s+=grp(head,382,-45,1.07,-17+wave(t)*2)
 let u=unit(t),h=u<.66?pow(abs(cos(u*TAU*1.5)),1.5):1,
 split=smooth((u-.5)*8)*(1-smooth((u-.87)*9)),dy=tool?-77-47*h:-48,dx=tool?261+12*h:255
 function arm(x,y,far){
   return line(`M${x} ${y}Q${x-4} ${dy+28} ${dx+(far?-23:24)} ${dy+4}`,far?'#56362a':'#a27247',32)+line(`M${x} ${y}Q${x-4} ${dy+28} ${dx+(far?-23:24)} ${dy+4}`,far?'#37231f':'#593427',26)+grp(el(0,1,15,19,far?'#442a22':'#72452c')+each(4,j=>line(`M${-10+j*6} -12l1 11`,'#3b241e',2.3)),dx+(far?-24:24),dy+3,1,far?22:-22)
 }
 s+=arm(296,-28,true)
 if(tool){
  s+=grp(stone(),261,-51,.94)+grp(mussel(split),dx,dy,1)
  let flash=Math.exp(-pow((u-.167)*36,2))+Math.exp(-pow((u-.5)*36,2))
  s+=grp(line('M-36 -14l-14 -11M-40 0l-19 1M-31 12l-14 9M33 -12l12 -10M37 1l17 2',gold,3.5),261,-78,1,0,flash)
 }
 return s+arm(327,3,false)
}

const coast=water('green'), pelagic=water(), abyss=water('deep'), ripples=surface()
function arrow(x,y,dir,col,k=1,o=1){
 return grp(path('M-9 -8L9 0L-9 8L-5 0Z',col),x,y,k,dir,o)
}
function arcs(count=3,col=blue){
 return each(count,i=>line(`M${-i*13} -29q17 29 0 58`,col,4,1-i*.23))
}
function echo(t,far){
 let start=364,range=far?420:210,end=start+range,leg=far?.4:.2,
 s=pelagic+motes(t,11)+grp(dolphin(t*2,.55),26,272,.73)+grp(fish(t*5),end+44,266+3*wave(2*t),-1.02,0,1,1.02)
 let u=t-.05,dist=min(u,leg*2-u)*525,go=u<leg
 let x=start+dist,col=go?blue:gold,sz=.54+dist/335
 let y=go?262:278
 s+=line(`M${start} ${y}H${end}`,foam,1.5,.26,'stroke-dasharray="2 9"')
 if(u>=0&&u<2*leg){
   s+=el(x,y,48,68*sz,url('aura'),'none',0,.42)
   s+=grp(arcs(3,col),x,y,go?1:-1,0,1,sz)
   s+=arrow(x+(go?21:-21),y,go?0:180,col,.8)
 }
 for(let [v,xx,yy,c] of [[u,345,260,blue],[u-leg,end+35,266,gold],[u-2*leg,355,279,gold]]){
   if(v>=0&&v<.135)s+=el(xx,yy,11+v*400,11+v*400,'none',c,3.5,1-v/.135)
 }
 return s
}
function flow(t){
 let s=pelagic+motes(t)+grp(dolphin(t*2,.57),156,273,1.34)
 for(let dir of [-1,1])for(let i=0;i<4;i++){
  let y=270+dir*(45+i*43),b=dir*(87-i*15)
  let d=`M1010 ${y}C806 ${y} 794 ${y+b} 538 ${y+b}S168 ${y} -72 ${y}`
  s+=line(d,foam,1.4,.34)+line(d,i%2?foam:blue,3.5,.92,`stroke-dasharray="29 151" stroke-dashoffset="${-1080*t+i*39}"`)
 }
 return s
}
function halfBrain(color=blue){
 let d='M4 -74 Q7 -107 37 -98 Q61 -101 68 -78 Q93 -75 93 -51 Q115 -40 107 -15 Q122 5 105 24 Q109 52 86 60 Q81 84 56 84 Q38 106 17 93 Q5 89 4 74Z'
 return path(d,color,foam,2.4)+each(7,i=>line(['M67 -77Q63 -61 47 -64T23 -54M46 -65q5 -13 -9 -16','M92 -50Q74 -50 75 -36T63 -15Q52 -11 52 3','M25 -36Q41 -39 39 -27T30 -6Q23 3 33 14','M105 -14Q99 -25 87 -14T83 7Q70 12 70 24','M105 22Q90 15 84 35T54 49Q31 50 38 74','M19 39Q28 31 43 32Q58 35 54 20','M86 59Q68 56 64 66T58 83'][i],ink,5,.42))
}
function rest(t){
 let s=abyss+grp(dolphin(t,.35),61,302,1.02,0)
 s+=line('M463 289L554 187H590',foam,2,.82)+el(463,289,19,19,'none',gold,2.5)
 s+=dot(712,247,155,'#061f32',.74)+el(712,247,155,155,'none','#8ac8d6',1.7,.7)
 let m=.5+.5*Math.tanh(7*wave(t))
 for(let i=0;i<2;i++){
  let q=i?m:1-m, col='#7092b8'
  s+=grp(halfBrain(col)+grp(halfBrain(gold),0,0,1,0,q),712,245,i?1.1:-1.1,0,1,1.1)
  let x=615+i*190
  s+=line(`M${x} 380V435`,foam,1.6,.57)
  let d=each(151,j=>{let u=j/150, v=(1-q)*20*wave(u*2-t*4)+q*(6*wave(u*11-t*16)+3*wave(19*u-t*9));return `${j?'L':'M'}${x-75+j} ${455+v}`})
  s+=line(d,foam,3)+line(d,gold,3,q)
 }
 return s
}
function oxygen(level=1){
 return rect(0,0,351,62,'#061b33',31,.89,'stroke="#62889a" stroke-width="1.6"')+
 el(37,29,10,12,'none',foam,3.8)+line('M53 35q2 -6 7 -3q4 3 -7 12h9',foam,2.7)+
 rect(84,23,239,16,'#38576a',8)+rect(84,23,239*limit(level),16,blue,8)+each(7,i=>rect(84+(i+1)*239/8-1,21,2.5,20,'#09283e'))
}
function dive(t){
 let p=limit((t-.06)/.78),z=pow(sin(PI*p),2),ang=wave(p)*14
 // Lift the blowhole first on ascent. Ease the head down at the surface.
 let y=137+228*z+max(0,-sin(ang*PI/180)*213)
 let s=abyss+rect(0,0,960,84,'#7dc5d2')+rect(0,0,960,84,url('plume'))
 s+=line('M0 83H960',foam,3)
 s+=each(46,i=>line(`M${960*rnd(i)} ${80+rnd(i,7)*21}l${15+rnd(i,3)*67} -2`,foam,2,.34))
 s+=motes(t,29)
 s+=grp(grp(whale(5*t,.77),-302,0),473,y,1,ang)
 let hit=limit((t-.84)/.13)
 if(t>.84&&t<.97){
  s+=grp(each(36,i=>{let u=hit*(.55+.44*rnd(i)),x=-u*(44+72*rnd(i,7)),dy=-u*(91+73*rnd(i,2))+63*u*u;return el(x,dy,2.5+u*5,4+u*6,foam,'none',0,1-hit)}),701,75)
 }
 s+=grp(oxygen(1-.78*p+.78*smooth((t-.84)/.15)),305,459)
 return s
}
function swimming(t){
 let s=coast+motes(t,30)
 let a=wave(3*t)*74
 s+=line('M242 103Q125 271 242 437',foam,2.3,.74,'stroke-dasharray="5 9"')
 s+=arrow(242,103,-55,foam,1)+arrow(242,437,55,foam,1)
 s+=each(2,i=>each(3,j=>{let p=unit(t*3-j/3),y=270+(i?1:-1)*(45+55*p)+a*.48
 return line(`M${167-97*p} ${y-23}q-23 23 0 46`,blue,4,1-p)}))
 s+=grp(seal(t*3),172,270,1.28)
 s+=line('M826 270H904',gold,4)+arrow(907,270,0,gold,1.35)
 return s
}
function wake(t){
 let s=abyss+grp(seal(3*t,.69),25,264,.91)+grp(fish(6*t),834,262+17*wave(2*t),1.18)
 s+=each(12,i=>{
  let q=unit(i/12+t*2),x=768-q*326,y=262+wave(q*2+t*2)*15+(i%2?1:-1)*(16+q*34),r=8+q*19
  return grp(line(`M${-r} 0a${r} ${r} 0 1 0 ${r} -${r} q-${r*.86} ${r*.33} -2 ${r}`,blue,2.7),x,y,1,t*720*(i%2?1:-1),.22+.63*sin(q*PI))
 })
 s+=each(2,i=>el(462,264,32+unit(t*4+i*.5)*44,52+unit(t*4+i*.5)*41,'none',gold,3.3,(1-unit(t*4+i*.5))*.87))
 return s
}
function anvil(t){
 let s=ripples
 s+=each(5,i=>{let u=unit(t+i/5);return el(459,338,267+u*214,26+u*99,'none',foam,3,.52*(1-u))})
 let y=326+wave(t*2)*6
 s+=el(447,y+44,360,53,'#062b3e','none',0,.55)+grp(otter(t,true),177,y,1.49)
 s+=each(11,i=>line(`M${116+i*63} ${y+56+wave(i/21)*28}q28 7 73 0`,foam,i%2?3:2,.79))
 return s
}

function section(isFur,strong,t=0,animate=true){
 let w=340,h=230,id=(isFur?'hair':'lipid')+(strong?'One':'Two')
 let s=rect(0,0,w,h,'#217796')+each(34,i=>line(`M${rnd(i)*346-10} ${rnd(i,8)*95}l${7+rnd(i,4)*40} -2`,foam,2,.18))
 if(isFur){
   s+=rect(0,163,w,67,url('heat'))+rect(0,155,w,17,'#efb189')
   if(strong)s+=path('M0 97Q71 83 109 106Q127 91 187 92T340 94V156H0Z',url('air'))
   for(let i=0;i<92;i++){
    let x=rnd(i)*340,y=155,dy=strong?57+rnd(i,2)*41:28+rnd(i,2)*39,dx=strong?12+rnd(i,4)*23:41+rnd(i,3)*30
    let d=`M${x} ${y}Q${x+dx*.05} ${y-dy*.58} ${x+dx} ${y-dy}`
    s+=line(d,i%3?'#694438':'#eab274',i%2?2.8:4,.85)
   }
   if(strong)s+=each(24,i=>{let x=rnd(i)*334,y=118+rnd(i,6)*30,r=3+rnd(i,3)*5;return el(x,y,r,r,'#96dff1',foam,1.3,.87)+dot(x-r/4,y-r/4,r*.29,foam)})
 }else{
   let thick=strong?85:27
   s+=rect(0,85,w,h-85,url('heat'))+rect(0,73,w,17,'#556478')+rect(0,90,w,thick,url('fat'))
   s+=each(strong?48:16,i=>el((i%16)*22+8,104+Math.floor(i/16)*27,10,12,'#ffd98a','#ffecb2',1.7,.88))
 }
 s+=each(6,i=>line(`M${i*72-38} 226l51 -22`,'#ffa788',4,.37))
 if(animate){
 let n=strong?2:5
 for(let i=0;i<n;i++){
   let x=(i+1)*340/(n+1),u=unit(t*2+i*.5),y=strong?184-u*151:176-u*155,a=.35+.65*sin(PI*u),k=strong?.75:1
   s+=line(`M${x} ${y+4}v${28*k}`,ink,10*k,a*.45)+line(`M${x} ${y+4}v${28*k}`,foam,6*k,a)+arrow(x,y,-90,foam,k,a)
 }
 }
 return clip(id,rect(0,0,w,h,snow,21),s)+rect(0,0,w,h,'none',21,1,'stroke="#b5e4e7" stroke-width="2"')
}
function contrast(t,isFur){
 let s=(isFur?coast:abyss)
 s+=isFur?grp(otter(t,false),312,157,.91):grp(whale(t*2,.48),263,124,.77)
 let x=isFur?465:496,y=isFur?146:125
 s+=line(`M${x} ${y+24}V224H258V260M${x} 224H702V260`,foam,2,.83)+el(x,y,24,24,'none',gold,3)+dot(258,258,4,foam)+dot(702,258,4,foam)
 return s+grp(section(isFur,false,t),88,263)+grp(section(isFur,true,t),532,263)
}
// Keys, duration in frames, poster positions (one full loop = 1), render functions.
const scenes=[
 ['echo-near',60,.16,t=>echo(t,false)],
 ['echo-far',60,.32,t=>echo(t,true)],
 ['streamlining',60,.28,flow],
 ['half-brain-sleep',80,.25,rest],
 ['oxygen-dive',100,.36,dive],
 ['blubber',60,.3,t=>contrast(t,false)],
 ['hind-flippers',60,.075,swimming],
 ['whisker-trail',60,.52,wake],
 ['stone-anvil',80,.02,anvil],
 ['fur-air',60,.3,t=>contrast(t,true)]
]
const pieces={
 dolphin:[dolphin(0,0),[-15,-98,512,196]],
 whale:[whale(0,0),[-16,-87,608,174]],
 seal:[seal(0,0),[-12,-115,540,230]],
 otter:[otter(0,false),[-76,-124,540,200]],
 'otter-feeding':[otter(0,true),[-76,-178,540,250]],
 fish:[fish(0),[-65,-29,116,58]],
 stone:[stone(),[-60,-26,120,52]],
 mussel:[mussel(),[-36,-26,72,52]],
 'mussel-open':[mussel(1),[-36,-46,72,68]],
 'click':[arcs(),[-32,-35,50,70]],
 'echo':[grp(arcs(3,gold),0,0,-1,0,1,1),[-18,-35,50,70]],
 'blubber-thin':[section(false,false,0,false),[-4,-4,348,238]],
 'blubber-thick':[section(false,true,0,false),[-4,-4,348,238]],
 'fur-matted':[section(true,false,0,false),[-4,-4,348,238]],
 'fur-groomed':[section(true,true,0,false),[-4,-4,348,238]]
}
const backdrops={'blue':pelagic,'depth':abyss,'shore':coast,'surface':ripples}
if(typeof module!=='undefined') module.exports={scenes,pieces,backdrops,svg}

