"""Understanding Eclipses | High School Earth Science
Run python Eclipses.py --stills to make one preview of each scene.
Run python Eclipses.py to export the looping GIF and MP4.
Keep the four texture images alongside this file. See README.txt.
"""
from pathlib import Path
import argparse, math
from math import pi, sin, cos, sqrt, radians
from functools import lru_cache
import numpy as np
import cv2 as cv
from PIL import Image, ImageFont, ImageDraw, GifImagePlugin
cv.setNumThreads(1)
BASE=Path(__file__).resolve().parent
W,H=1600,900
# All shots are timed in seconds. Positive integer durations are recommended.
SECONDS=(8,8,8,8,10,10)
FPS=25
GIF_FPS=FPS/2
GIF_WIDTH=1120
EMBER=(255,148,106)
TAU=2*pi
AA=cv.LINE_AA
F=np.float32
PALE=(242,248,252)
SOFT=(200,216,232)
MUTED=(157,182,207)
AQUA=(98,231,244)
GOLD=(255,187,95)
INK=(4,11,23)
def col(c): return np.array(c,F)
def byte(v): return np.clip(v,0,255).astype('uint8')
def sat(v): return np.clip(v,0.,1.)
def integer(p): return tuple(int(round(x)) for x in p)
def ease(t):
    t=min(1,max(0,t))
    return t*t*(3-2*t)
def unit(x,y):
    d=math.hypot(x,y)
    return x/d,y/d
def grid(h,w):
    return np.arange(h,dtype=F)[:,None],np.arange(w,dtype=F)[None,:]
def noise(r,h,w,k):
    return cv.resize(r.standard_normal((max(2,int(h/k)),max(2,int(w/k))),dtype=F),(w,h),interpolation=cv.INTER_CUBIC)
def add(frame,tile,x,y,weight=1,alpha=False):
    h,w=tile.shape[:2]
    x,y=round(x-w/2),round(y-h/2)
    x1,y1=max(x,0),max(y,0)
    x2,y2=min(frame.shape[1],x+w),min(frame.shape[0],y+h)
    if x1>=x2 or y1>=y2 or weight<.002: return
    view=frame[y1:y2,x1:x2]
    p=tile[y1-y:y2-y,x1-x:x2-x]
    if alpha:
        a=p[:,:,3:4].astype(F)*(weight/255)
        view[:]=view+(p[:,:,:3].astype(F)-view)*a
    else:
        cv.addWeighted(view,1,p,weight,0,view)
@lru_cache(100)
def blurdisc(d,ink):
    y,x=grid(2*d+1,2*d+1)
    return byte(np.maximum(0,np.exp(-5*((x-d)**2+(y-d)**2)/d**2)-.007)[:,:,None]*col(ink))
def glow(im,x,y,d,ink,alpha=1):
    add(im,blurdisc(d,ink),x+.5,y+.5,alpha)
def path(im,pts,ink,width=2,close=False):
    cv.polylines(im,[np.rint(np.array(pts)*16).astype(np.int32)],close,ink,width,AA,4)
def line(im,p,q,ink,width=1):
    cv.line(im,integer(p),integer(q),ink,width,AA)
def circ(im,p,r,ink,width=-1):
    cv.circle(im,integer(np.array(p)*16),int(r*16),ink,width,AA,4)
def arrow(im,p,q,ink,w=4,size=18):
    dx,dy=unit(q[0]-p[0],q[1]-p[1])
    x,y=q
    v=[q,(x-size*dx-size*.44*dy,y-size*dy+size*.44*dx),(x-.78*size*dx,y-.78*size*dy),(x-size*dx+size*.44*dy,y-size*dy-size*.44*dx)]
    end=x-dx*.83*size,y-dy*.83*size
    line(im,p,end,INK,w+3)
    line(im,p,end,ink,w)
    cv.fillPoly(im,[np.rint(np.array(v)*16).astype('int32')],ink,AA,shift=4)
def dotted(im,x0,y0,x1,y1,c,spacing=14):
    num=max(1,round(math.hypot(y1-y0,x1-x0)/spacing))
    for t in np.linspace(0,1,num+1):
        circ(im,(x0+t*(x1-x0),y0+t*(y1-y0)),1.55,c)
@lru_cache(None)
def font(size,face):
    fn={'title':['GeorgiaPro-SemiBold.ttf','georgiab.ttf','Georgia Bold.ttf','DejaVuSerif-Bold.ttf'],
        'bold':['seguisb.ttf','Arial Bold.ttf','DejaVuSans-Bold.ttf'],
        'normal':['segoeui.ttf','Arial.ttf','DejaVuSans.ttf'],
        'digits':['consolab.ttf','DejaVuSansMono-Bold.ttf','Courier New Bold.ttf']}[face]
    for name in fn:
        try: return ImageFont.truetype(name,size*2)
        except OSError: continue
    return ImageFont.load_default(size=size*2)
@lru_cache(500)
def glyphs(s,size,face,color,gap,limit):
    f=font(size,face)
    length=f.getlength(s)*.5+gap*(len(s)-1)
    if length>limit and size>12:
        return glyphs(s,size-1,face,color,gap,limit)
    w,h=math.ceil(length)+14,math.ceil(1.55*size)+12
    box=Image.new('RGBA',(2*w,2*h))
    pen=ImageDraw.Draw(box)
    start=14
    for part in (s if gap else [s]):
        pen.text((start,h+int(size*.67)),part,anchor='ls',font=f,fill=color)
        start+=f.getlength(part)+2*gap
    return np.asarray(box.resize((w,h),Image.Resampling.LANCZOS))
def text(im,s,x,y,size=32,c=PALE,face='bold',align='l',gap=0,limit=1600,a=1):
    p=glyphs(s,size,face,c,gap,limit)
    center=x+{'l':.5,'r':-.5,'c':0}[align]*(p.shape[1]-14)
    add(im,p,center,y,a,True)
def caption(im,s,x,y,ink=PALE,sz=28):
    text(im,s,x+1,y+2,sz,(1,4,14),'bold','c')
    text(im,s,x,y,sz,ink,'bold','c')
@lru_cache(1)
def space():
    """Procedural star field and dust. Background noise is fixed between frames."""
    rng=np.random.default_rng(6612)
    y,x=grid(H,W)
    field=np.zeros((H,W,3),F)+col((3,9,20))
    xshade=sat((x-395)/470)
    base=.2+.8*xshade
    u=noise(rng,H,W,215)
    n=sum(noise(rng,H,W,k)*v for k,v in [(176,.63),(100,.45),(50,.3),(24,.21),(11,.155),(5,.112),(2,.08)])
    dist=y-.92*x+344+u*55+n*15
    zonal=np.exp(-(dist/232)**2)*base
    dust=zonal*np.maximum(.06,n*.48+.61)**1.4
    dark=1-.74*np.exp(-((dist-32+72*n)/54)**2)
    field+=(dust*dark)[:,:,None]*col((16,28,45))
    field+=(base*np.exp(-((x-1260)**2+(y-470)**2)/245000))[:,:,None]*col((4,12,23))
    field+=(np.exp(-((x-1540)**2+(y-124)**2)/68500)*sat(.67+n*.48))[:,:,None]*col((21,10,21))
    im=byte(field)
    for k in range(8800):
        a=int(rng.integers(0,W))
        b=int(rng.integers(0,H))
        z=rng.random()
        if z>.26+.67*zonal[b,a]: continue
        r=rng.random()**6
        power=(.16+.84*xshade[0,a])*(.12+r*.64)*rng.uniform(.70,1.28)
        tint=((208,230,255),(150,193,255),(255,221,186),(236,246,255))[int(rng.integers(4))]
        col0=tuple(int(min(255,d*power)) for d in tint)
        if r>.89 and a>607:
            glow(im,a,b,8,tint,.25)
            if r>.986:
                line(im,(a-5,b),(a+5,b),(94,132,167))
                line(im,(a,b-5),(a,b+5),(94,132,167))
        circ(im,(a,b),.38+.94*r,col0)
    return im
@lru_cache(5)
def load(name):
    data=np.frombuffer((BASE/name).read_bytes(),dtype=np.uint8)
    return cv.cvtColor(cv.imdecode(data,cv.IMREAD_COLOR),cv.COLOR_BGR2RGB)
@lru_cache(8)
def sun_image(radius):
    size=round(radius/0.371)
    return cv.resize(load('Sun.png'),(size,size),interpolation=cv.INTER_AREA)
def sun(im,x,y,r):
    glow(im,x,y,round(4.0*r),(247,100,23),.29)
    glow(im,x,y,round(2.6*r),(255,160,50),.46)
    # Blend the photosphere opaquely so that a distance line terminates
    # at the Sun rather than cutting a bright stripe across its surface.
    circ(im,(x,y),r-.55,(12,16,5))
    add(im,sun_image(r),x+.004*r,y+.012*r)

# ---------------- Spherical surfaces and light from an extended source ----------------
@lru_cache(16)
def surface(r):
    # Unit normals where orthographic camera rays hit the front of a sphere.
    s=2*r+4
    y,x=grid(s,s)
    x=(x-r-1.5)/r
    y=(y-r-1.5)/r
    d=np.sqrt(x*x+y*y)
    z=np.sqrt(sat(1-d*d))
    return x,y,z,d,255*sat(.5+(1-d)*r)
def visibility(d,ratio):
    """Visible fraction of a stellar disk of radius one.
    d is apparent center separation in stellar radii. The other radius
    is ratio. The partial phase uses the area of two intersecting circles.
    """
    q=np.asarray(d,dtype=np.float64)
    z=np.clip(q,abs(1-ratio)+1e-9,1+ratio-1e-9)
    a=np.arccos(np.clip((z*z+1-ratio**2)/(2*z),-1,1))
    b=np.arccos(np.clip((z*z+ratio**2-1)/(2*z*ratio),-1,1))
    frac=1-(a+ratio**2*b-z*np.sin(a))/pi
    return np.where(q<=abs(1-ratio),max(0,1-ratio**2),np.where(q>=1+ratio,1,sat(frac)))
@lru_cache(8)
def fractions(ratio):
    return visibility(np.linspace(0,ratio+1,2049),ratio).astype(F)
def exposed(sep,ratio):
    ix=np.minimum(2048,sep*(2048/(1+ratio))).astype(np.int32)
    return fractions(ratio)[ix]
@lru_cache(8)
def world_lighting(r,face):
    x,y,z,d,a=surface(r)
    # A fixed geocentric camera. The phase follows the incident light.
    tilt=radians(-18)
    equator=x*cos(tilt)+y*sin(tilt)
    north=x*sin(tilt)-y*cos(tilt)
    tex=load('Earth.png')
    h,w=tex.shape[:2]
    lon=(.5+np.arctan2(equator,z)/TAU)*w
    lat=(np.arccos(np.clip(north,-1,1))/pi)*h
    f=np.maximum(z if face else -x,0.)
    rim=(1-z)**2.4*(.35+.95*sat(.26+.95*f))
    atmospheric=rim[:,:,None]*col((95,186,255))
    shine=sat(.959*z-.28*x)**58 if face else sat((z-x)*.7071)**48
    atmospheric+=shine[:,:,None]*col((28,48,66))
    return lon,lat,(.095+1.08*np.sqrt(f))[:,:,None],atmospheric,a
def earth(im,cx,cy,r,spin,face=False,shadow=None):
    x,y,z,d,alpha=surface(r)
    tex=load('Earth.png')
    lon,lat,incidence,atmospheric,a=world_lighting(r,face)
    diffuse=cv.remap(tex,lon-F(float(spin)*tex.shape[1]),lat,cv.INTER_LINEAR,borderMode=cv.BORDER_WRAP)
    rgb=diffuse*incidence+atmospheric
    if shadow is not None: rgb*=shadow[:,:,None]
    glow(im,cx,cy,round(1.62*r),(42,119,236),.28)
    add(im,byte(np.dstack([rgb,a])),cx,cy,1,True)
    circ(im,(cx,cy),r+.15,(81,148,194),1)
@lru_cache(15)
def lunar_disk(r):
    x,y,z,d,a=surface(r)
    t=load('Moon.png')
    h,w=t.shape[:2]
    # Frontal lunar texture. The near side stays toward Earth throughout.
    face=cv.remap(t,(.493+x*.441+0*y)*w,(.499+y*.444+0*x)*h,cv.INTER_LINEAR)
    gray=cv.cvtColor(face,cv.COLOR_RGB2GRAY).astype(F)
    v=sat((gray-8)/186)
    return v,a
def moon(im,x,y,r,side=True,tint=None):
    n,alpha=lunar_disk(r)
    nx,ny,nz,d,a=surface(r)
    light=(.103+np.sqrt(sat(-nx))*1.26) if side else 1.
    color=col((249,246,234)) if tint is None else col(tint)
    rgb=(n*light)[:,:,None]*color
    add(im,byte(np.dstack([rgb,alpha])),x,y,1,True)
    circ(im,(x,y),r,(98,105,119),1)

# ---------------- The eclipse as an observer sees it ----------------
@lru_cache(24)
def solar_disc(r):
    x,y,z,d,a=surface(r)
    t=load('Sun.png')
    h,w=t.shape[:2]
    star=cv.remap(t,(.496+x*.368+0*y)*w,(.494+y*.369+0*x)*h,cv.INTER_LINEAR)
    lum=cv.cvtColor(star,cv.COLOR_RGB2GRAY).astype(F)/255
    rgb=(col((253,139,32))+(lum-.28)[:,:,None]*col((45,140,111)))
    rgb*=((.81+.22*z)[:,:,None])
    return byte(np.dstack((rgb,a)))
@lru_cache(12)
def streamers(r):
    # The coronal radiance is fixed on the Sun. Its visibility depends
    # on the observer's changing exposure as the photosphere disappears.
    d=int(r*2.44)
    y,x=grid(2*d,2*d)
    dx,dy=(x-d)/r,(y-d)/r
    p=load('Corona.png')
    h,w=p.shape[:2]
    field=cv.remap(p,(.497+dx*.185+0*dy)*w,(.493+dy*.187+0*dx)*h,cv.INTER_LINEAR)
    dist=np.hypot(dx,dy)
    limit=2.44 if r>100 else (1.67 if r<50 else 1.38)
    width=.64 if r>100 else .2
    return byte(field*sat((limit-dist)/width)[:,:,None])
def glint(im,x,y,strength,r):
    if strength<.015: return
    glow(im,x,y,int(.85*r),(194,214,255),.62*strength)
    glow(im,x,y,int(.37*r),(232,246,255),1.5*strength)
    glow(im,x,y,int(.14*r),(255,255,247),2.1*strength)
    if r>120:
        for k in range(4):
            a=.24+k*pi*.5
            for j in range(16):
                l=r*.5*j/16
                glow(im,x+cos(a)*l,y+sin(a)*l,int(.049*r),(209,236,255),strength*(1-j/16)**3)
def sun_view(im,x,y,r,dx,dy=0.,ratio=1.045,flash=True):
    # dx,dy are apparent lunar offsets, expressed in solar radii.
    sep=math.hypot(dx,dy)
    margin=sep-(ratio-1)
    strength=1-ease((margin+.008)/.135)
    if strength>.001:
        add(im,streamers(r),x,y,strength)
    if strength<.999:
        glow(im,x,y,round(1.53*r),(255,121,34),.24*(1-strength)*min(1,sep))
    sun_tile=solar_disc(r)
    nx,ny,z,d,alpha=surface(r)
    vis=sat((np.hypot(nx-dx,ny-dy)-ratio)*r+.5)
    # The Moon covers the relevant part of the photosphere. Nothing is
    # stretched or swept as a flat stencil across a picture of an eclipse.
    layer=sun_tile.copy()
    layer[:,:,3]=byte(vis*alpha)
    add(im,layer,x,y,1,True)
    mx,my=x+dx*r,y+dy*r
    # The silhouette overlaps the corona. Outside the illuminated part of
    # the sky it merges with the dark background.
    if sep<2.13:
        m=r*ratio
        if r>100:
            # Limit darkening to the sky around the Sun.
            l=max(645,int(mx-m-3))
            h=min(W,int(mx+m+4))
            if h>l:
                roi=im[:,l:h]
                circ(roi,(mx-l,my),m-.15,(1,3,8))
        else:
            # Off-disk shadow is not visible in the small field stop.
            ix,iy=integer((x,y))
            b=65 if r<50 else 91
            cut=im[iy-b:iy+b,ix-b:ix+b]
            yy,xx=grid(2*b,2*b)
            k=sat(m+.5-np.hypot(xx-b-dx*r,yy-b-dy*r))*sat(b-np.hypot(xx-b,yy-b))
            cut[:]=cut*(1-k[:,:,None])+col((1,3,8))*k[:,:,None]
    if flash and r>100 and 0<sep<.17:
        k=math.exp(-((margin-.008)/.017)**2)
        glint(im,x-r*dx/sep,y-r*dy/sep,k,r)
def solar_offset(u):
    # Slow the crossing near second and third contact so students can
    # observe totality. The Sun and Moon have almost equal angular sizes.
    q=2*u-1
    s=(1 if q>=0 else -1)*(.128*abs(q)+2.02*abs(q)**2.95)
    return s*.966,-s*.259
def solar_state(dist,ratio):
    if dist<=ratio-1: return 'Total eclipse'
    if dist<ratio+1: return 'Partial eclipse'
    return 'Unobscured Sun'
def moon_stage(separation,umbra,penumbra):
    if separation<=umbra-1: return 'Total eclipse'
    if separation<umbra+1: return 'Partial eclipse'
    if separation<penumbra+1: return 'Penumbral eclipse'
    return 'Full Moon'
def red_light(dist,ru,rp):
    # In lunar radii the projected source and occluder have these radii.
    s=(rp-ru)*.5
    occ=(rp+ru)*.5
    direct=exposed(dist/s,occ/s)
    # A dim, red component represents sunlight refracted through the
    # atmosphere. It is strongest toward the edge of the umbra.
    c=sat(dist/ru)
    red=col((150,46,21))+(c**1.66)[:,:,None]*col((111,70,46))
    k=direct**.50
    return red+(col((253,248,233))-red)*k[:,:,None]
@lru_cache(2)
def red_table(ru,rp):
    return red_light(np.linspace(0,8,8193,dtype=F)[:,None],ru,rp)[:,0]
@lru_cache(4)
def albedo(r):
    x,y,z,d,a=surface(r)
    n,alpha=lunar_disk(r)
    return (n*(.91+.13*z))[:,:,None]
def moon_view(im,cx,cy,r,dx,dy,ru=2.60,rp=4.60):
    # Follow the Moon in the camera. Earth's circular shadow passes over it.
    x,y,z,d,alpha=surface(r)
    dist=np.hypot(dx+x,dy+y)
    if r>120:
        idx=np.minimum(dist*1024,8192).astype(np.int32)
        light=red_table(ru,rp)[idx]
    else:
        light=red_light(dist,ru,rp)
    rgb=byte(light*albedo(r))
    # Track the same lunar disk throughout. Only its illumination changes.
    roi=im[cy-r-2:cy+r+2,cx-r-2:cx+r+2]
    if r>120:
        cv.copyTo(rgb,byte(alpha>126),roi)
        circ(im,(cx,cy),r,(63,58,57),1)
    else:
        add(im,np.dstack((rgb,byte(alpha))),cx,cy,1,True)

# ---------------- Side views, drawn with the common tangents of two spheres ----------------
SUN=(767.,431.,110.)
def tangent_pairs(body):
    sx,sy,sr=SUN
    x,y,r=body
    D=math.hypot(x-sx,y-sy)
    ux,uy=(x-sx)/D,(y-sy)/D
    for sense in [1,-1]:
        # External tangents bound the umbra, internal ones the penumbra.
        c=(sr-sense*r)/D
        for sign in [-1,1]:
            q=sign*math.sqrt(1-c*c)
            nx,ny=c*ux-q*uy,c*uy+q*ux
            yield (sx+sr*nx,sy+sr*ny),(x+sense*r*nx,y+sense*r*ny),sense
def beam(im,body,end):
    # A longitudinal slice through the two circular cones. The tinted
    # projection and its construction rays are explanatory overlays.
    x,y,r=body
    sx,sy,sr=SUN
    D=math.hypot(x-sx,y-sy)
    ux,uy=(x-sx)/D,(y-sy)/D
    left=int(x-r)-3
    top=125
    view=im[top:784,left:end]
    h,w=view.shape[:2]
    yy,xx=grid(h,w)
    dx=xx+left-x
    dy=yy+top-y
    p=dx*ux+dy*uy
    cross=np.abs(dx*uy-dy*ux)
    u=(sr-r)/D
    v=(sr+r)/D
    ru=(r-u*p)/sqrt(1-u*u)
    rp=(r+v*p)/sqrt(1-v*v)
    valid=sat((p+r*.1)/6)
    pen=sat(rp-cross+.5)*valid
    umb=sat(ru-cross+.5)*valid
    # Cooler outer shadow, dark core.
    fade=sat((end-xx-left)/22)*sat(yy/19)*sat((h-yy)/19)
    t=sat((rp-cross)/np.maximum(1,rp-ru))
    a=(pen*fade*(.33+.32*t))[:,:,None]
    view[:]=view*(1-a)+a*col((91,134,172))
    a=(umb*fade*.98)[:,:,None]
    view[:]=view*(1-a)+a*col((2,4,13))
    for A,B,sense in tangent_pairs(body):
        vx,vy=unit(B[0]-A[0],B[1]-A[1])
        distance=(end-B[0])/vx
        if sense==1:
            # The dark core ends where the external tangents meet.
            apex=D*r/(sr-r)
            distance=min(distance,math.hypot(x+ux*apex-B[0],y+uy*apex-B[1]))
        C=(B[0]+distance*vx,B[1]+distance*vy)
        line(im,A,B,(167,129,88) if sense==1 else (143,124,105),1)
        roi=im[125:784,:]
        line(roi,(B[0],B[1]-125),(C[0],C[1]-125),GOLD if sense==1 else AQUA,2)
def solar_system(u):
    # Project the near conjunction into the plane of the diagram.
    t=(2*u-1)
    offset=t*(27+106*t*t)
    x=1435-sqrt(255**2-offset**2)
    return x,431+offset,34
def solar_station(x,y,r):
    # Observer at the subsolar point, with a small-angle sky projection.
    observer=1435-103
    ds=observer-SUN[0]
    dm=observer-x
    rr=r*ds/(SUN[2]*dm)
    return (y-SUN[1])*ds/(SUN[2]*dm),rr
def surface_umbra(x,y,r):
    nx,ny,z,d,a=surface(103)
    # Relative projected solar and lunar radii change across the near side.
    ex=1435+nx*103
    ey=431+ny*103
    ez=z*103
    ratio=r*(ex-SUN[0])/(SUN[2]*(ex-x))
    factor=(ex-SUN[0])/(ex-x)
    sep=np.hypot((y-ey)*factor+ey-SUN[1],ez*(factor-1))/SUN[2]
    # Visibility with a spatially varying occluder on the receiving sphere.
    p=np.maximum(.001,np.maximum(abs(1-ratio)+.00001,np.minimum(sep,1+ratio-.00001)))
    c1=np.arccos(np.clip((p*p+1-ratio*ratio)/(2*p),-1,1))
    c2=np.arccos(np.clip((p*p+ratio*ratio-1)/(2*p*ratio),-1,1))
    v=1-(c1+ratio**2*c2-p*np.sin(c1))/pi
    v=np.where(sep>=1+ratio,1,np.where(sep<=ratio-1,0,sat(v)))
    return .07+.93*np.sqrt(v)
def lunar_system(u):
    # A short arc across Earth's longer shadow, viewed from above.
    x,y,r=1168,431,88
    dy=(1-2*u)*238
    dx=sqrt(287**2-dy**2)
    sx,sy,sr=SUN
    k=(sr-r)/(x-sx)
    h=(sr+r)/(x-sx)
    um=(r-k*dx)/sqrt(1-k*k)
    pn=(r+h*dx)/sqrt(1-h*h)
    return x+dx,y+dy,32,um,pn
def space_alignment(im,solar,u):
    if solar:
        x,y,r=solar_system(u)
        body=x,y,r
        beam(im,body,1435)
        earth(im,1435,431,103,.12+.092*u,shadow=surface_umbra(x,y,r))
        moon(im,x,y,r)
        # The on-axis observer views a small patch of sky, not the cone.
        dist,ratio=solar_station(x,y,r)
        sun_view(im,172,675,67,dist,0.,ratio,False)
        caption(im,solar_state(abs(dist),ratio),427,700,GOLD,31)
        path(im,[(1162,182),(x,215),(x,y-r-13)],(139,169,202),1)
        caption(im,'Moon',1162,154,PALE,32)
        caption(im,'Earth',1435,610,PALE,32)
    else:
        x,y,r,um,pn=lunar_system(u)
        earth(im,1168,431,88,.20+.08*u)
        nx,ny,z,d,a=surface(r)
        sep=(y-431)/r
        tint=red_light(abs(sep+ny)+nx*0,um/r,pn/r)
        n,alpha=lunar_disk(r)
        p=n*(.12+1.13*np.sqrt(sat(-nx)))
        add(im,byte(np.dstack([p[:,:,None]*tint,alpha])),x,y,1,True)
        circ(im,(x,y),r+.1,(136,128,134),1)
        moon_view(im,172,675,68,sep,0,um/r,pn/r)
        caption(im,moon_stage(abs(sep),um/r,pn/r),427,700,EMBER,30)
        # A leader keeps the name clear of the projected shadow edges.
        path(im,[(1412,113),(x,140),(x,y-r-9)],(133,160,195),1)
        caption(im,'Moon',1412,82,PALE,31)
        caption(im,'Earth',1168,610,PALE,32)
    sun(im,*SUN)
    caption(im,'Sun',767,610,PALE,32)
def shadow_on_earth(im,u):
    # Two simultaneous views of the Sun from places in different parts
    # of the footprint. The marked points follow the crossing shadow.
    cx,cy,r=1103,437,304
    xx=-134+u*268
    yy=-28+u*52
    outer,core=163.,20.
    scale=(outer-core)/2
    ratio=(outer+core)/(outer-core)
    X,Y=cx+xx,cy+yy
    left,top=int(X)-165,int(Y)-165
    ty,tx=grid(331,331)
    dist=np.hypot(tx+left-X,ty+top-Y)
    light=exposed(dist/scale,ratio)
    patch=im[top:top+331,left:left+331]
    patch[:]=patch*(.055+.945*light**.57)[:,:,None]
    # An outlined core and outer boundary identify the whole footprint.
    circ(im,(X,Y),outer,AQUA,2)
    circ(im,(X,Y),core,GOLD,2)
    for a0 in range(0,360,30):
        a1=radians(a0)
        line(im,(X+(outer-6)*cos(a1),Y+(outer-6)*sin(a1)),(X+(outer+6)*cos(a1),Y+(outer+6)*sin(a1)),AQUA,1)
    for k,(dx,dy,ink) in enumerate([(0,0,GOLD),(52,70,AQUA)]):
        px,py=X+dx,Y+dy
        lx,ly=(823,123) if k==0 else (1383,752)
        stop=(lx,ly+31 if k==0 else ly-31)
        via=(px-92,py-107) if k==0 else (px+93,py+109)
        path(im,[(px,py),via,stop],(3,9,19),5)
        path(im,[(px,py),via,stop],ink,2)
        circ(im,(px,py),9,INK)
        circ(im,(px,py),6,ink)
        caption(im,'Umbra' if k==0 else 'Penumbra',lx,ly,ink,33)
    # Small sky disks are intentionally enlarged for easy comparison.
    sun_view(im,144,569,39,0,0,1.045,False)
    sun_view(im,144,721,42,52/scale,70/scale,ratio,False)

# ---------------- Tilted orbit ----------------
def orbit_position(t):
    # World x is the Sun-Earth line. The observer is slightly above the
    # orbital plane. Inclination is exaggerated for this explanatory view.
    a=2*pi*t
    radial=382
    inclination=radians(21)
    elevation=radians(10)
    X=radial*cos(a)*cos(inclination)
    Y=radial*sin(a)
    Z=radial*cos(a)*sin(inclination)
    return 1109+X,438+Y*sin(elevation)-Z*cos(elevation),Y*cos(elevation)+Z*sin(elevation)
def orbit_arc(im,t0,t1,color,width):
    path(im,[orbit_position(t)[:2] for t in np.linspace(t0,t1,150)],color,width)
def inclination_plate(im):
    # The horizontal band is the projected plane of Earth's orbit.
    polygon=np.int32([(656,363),(1458,363),(1576,513),(759,513)])
    layer=im.copy()
    cv.fillConvexPoly(layer,polygon,(53,97,146),AA)
    cv.addWeighted(layer,.23,im,.77,0,im)
    path(im,polygon,(66,103,138),1,True)
    for delta in [0,18,-18]:
        arrow(im,(673,438+delta),(918,438+delta),GOLD if not delta else (145,114,81),2,13)
    caption(im,'Sunlight',778,347,GOLD,28)
    dotted(im,926,438,1525,438,(165,188,206))
    path(im,[(1428,513),(1499,594),(1499,619)],(149,182,213),1)
    caption(im,'Earth’s orbital plane',1373,652,SOFT,27)
    path(im,[(1387,295),(1367,208),(1309,208)],AQUA,1)
    caption(im,'Moon’s orbit',1348,169,AQUA,31)
    orbit_arc(im,.5,1,(102,155,186),2)
    for k in [.75,.25]:
        a,b,_=orbit_position(k)
        circ(im,(a,b),8,(3,15,32))
        circ(im,(a,b),6,GOLD)
    path(im,[(1109,372),(1031,211),(985,211)],GOLD,1)
    caption(im,'Node',950,178,GOLD,29)
    path(im,[(1109,504),(1191,641),(1191,666)],GOLD,1)
    caption(im,'Node',1191,699,GOLD,29)
def tilted_orbit(im,u):
    t=(u+.417)%1.
    x,y,z=orbit_position(t)
    if z<0: moon(im,x,y,22)
    earth(im,1109,438,57,-.015+u*.71)
    orbit_arc(im,0,.5,AQUA,3)
    a,b,_=orbit_position(.25)
    circ(im,(a,b),7,INK)
    circ(im,(a,b),5,GOLD)
    if z>=0: moon(im,x,y,22)
    # Mark a crossing as it happens.
    strength=(1-abs(cos(TAU*t)))**13
    if strength>.005: glow(im,x,y,50,GOLD,.43*strength)
    for k in range(4):
        p=(u*4+k/4)%1
        glow(im,674+p*228,438,17,GOLD,.83*math.sin(pi*p))

# ---------------- Classroom text ----------------
SCENES=[
    ('NEW MOON',('Solar','eclipse'),
     ('When the Moon lines up between','the Sun and Earth, its shadow','falls on part of Earth.')),
    ('THE MOON’S SHADOW',('One shadow,','two views'),
     ('What you see depends on where','you stand in the Moon’s shadow.')),
    ('FROM EARTH',('Solar','totality'),
     ('For a brief time, the Moon covers','the Sun’s entire bright face.')),
    ('FULL MOON',('Lunar','eclipse'),
     ('Earth lines up between the Sun','and the full Moon. Earth’s shadow','darkens the lunar surface.')),
    ('FROM EARTH',('Why does the','Moon turn red?'),
     ('Earth blocks direct sunlight.','Its atmosphere scatters much','of the blue light and bends','some red light toward the Moon.')),
    ('ORBITAL TILT',('Why not','every month?'),
     ('The Moon’s orbit tilts about 5°','from Earth’s orbital plane. Most','months, the shadows miss.'))]
def left(im,i):
    topic,title,body=SCENES[i]
    accent=GOLD if i<3 else EMBER if i<5 else AQUA
    text(im,f'{i+1:02}',69,83,28,accent,gap=1)
    line(im,(122,85),(172,85),accent,2)
    text(im,topic,198,83,23,accent,'bold',gap=3.6,limit=430)
    fs=85
    while max(glyphs(s,fs,'title',PALE,0,1600).shape[1] for s in title)>563: fs-=1
    for j,s in enumerate(title):
        text(im,s,65,177+j*fs*1.07,fs,PALE,'title')
    size=36
    while max(glyphs(s,size,'normal',SOFT,0,1600).shape[1] for s in body)>562: size-=1
    for j,s in enumerate(body):
        text(im,s,70,358+j*49,size,SOFT,'normal')
    hr=358+49*(len(body)-1)+53
    line(im,(70,hr),(605,hr),(51,72,95),1)
    if i in (0,3):
        circ(im,(172,675),93,(2,6,15))
        circ(im,(172,675),94,(82,107,136),2)
        text(im,'VIEW FROM EARTH',427,638,22,MUTED,'bold','c',gap=2.5)
    elif i==1:
        for j,(color,tag,details) in enumerate([(GOLD,'Umbra',['The Moon blocks all of the','Sun’s bright face.']),(AQUA,'Penumbra',['The Moon blocks only part','of the Sun’s bright face.'])]):
            y=569+152*j
            circ(im,(144,y),68,(1,4,9))
            circ(im,(144,y),68,color,1)
            text(im,tag,242,y-42,35,color)
            for k,s in enumerate(details): text(im,s,242,y+6+k*37,28,SOFT,'normal',limit=380)
    elif i==2:
        text(im,'The corona',70,555,40,GOLD)
        for j,s in enumerate(['The Sun’s faint outer atmosphere','becomes visible as a white glow','around the Moon.']):
            text(im,s,70,625+46*j,33,SOFT,'normal',limit=550)
    elif i==4:
        text(im,'Inside the umbra',70,620,38,EMBER)
        for j,s in enumerate(['Even in Earth’s darkest shadow,','the Moon can glow copper red.']):
            text(im,s,70,690+47*j,32,SOFT,'normal',limit=555)
    elif i==5:
        text(im,'At a node',70,589,39,GOLD)
        for j,s in enumerate(['The Moon crosses Earth’s orbital','plane. An eclipse is possible near','a node at new moon or full moon.']):
            text(im,s,70,652+j*46,32,SOFT,'normal',limit=550)
    for k in range(6):
        x=70+92*k
        line(im,(x,846),(x+78,846),accent if k<i else (49,75,100),4)
def note(im,s):
    text(im,s,1108,842,24,MUTED,'normal','c',limit=900)
@lru_cache(6)
def base_scene(i):
    im=space().copy()
    if i==2:
        # A black sky near the Sun removes distracting background stars.
        v=sat((np.arange(W,dtype=F)-444.)/245)[None,:,None]
        im[:]=byte(im*(1-v)+v*col((1,3,8)))
    elif i==4:
        v=sat((np.arange(W,dtype=F)-550.)/270)
        im[:]=byte(im*(1-v[None,:,None]*.58))
    left(im,i)
    if i==3: beam(im,(1168,431,88),1600)
    if i in (0,3):
        text(im,'VIEW FROM SPACE',1101,74,22,MUTED,'bold','c',gap=3.6)
        note(im,'Shadow boundaries shown. Sizes and distances are not to scale.')
    elif i==1:
        earth(im,1103,437,304,-.010,True)
        note(im,'The umbra is the darkest core. The penumbra is the lighter outer shadow.')
    elif i==5:
        inclination_plate(im)
        note(im,'The tilt and sizes are exaggerated to show the crossings.')
    return im
def frame(i,u):
    u=float(u)
    im=base_scene(i).copy()
    tint=GOLD if i<3 else EMBER if i<5 else AQUA
    if i in (0,3):
        space_alignment(im,i==0,u)
    if i==1:
        shadow_on_earth(im,u)
    if i==2:
        dx,dy=solar_offset(u)
        sun_view(im,1112,421,205,dx,dy)
        name=solar_state(math.hypot(dx,dy),1.045)
        caption(im,name,1112,812,PALE,33)
    if i==4:
        # The camera tracks the Moon, so the curved edge of Earth's shadow
        # appears to move. The entire Moon crosses into the umbra.
        dx=(2*u-1)*6.12
        dy=-.47
        moon_view(im,1106,420,282,dx,dy)
        caption(im,moon_stage(math.hypot(dx,dy),2.6,4.6),1106,797,PALE,33)
    if i==5:
        tilted_orbit(im,u)
    x=70+92*i
    line(im,(x,846),(x+round(u*78),846),tint,4)
    return im

def shrink(arr,width):
    return cv.resize(arr,(width,width*9//16),interpolation=cv.INTER_AREA)
def make_palette(i):
    exact=[INK,PALE,SOFT,MUTED,GOLD,AQUA,EMBER,(1,3,8),(49,75,100),(2,4,13)]
    # Reserve enough colours for small bright bodies in the wide shots.
    if i in (0,3):
        r=106
        x,y=integer(SUN[:2])
        img=frame(i,.5)
        yy,xx=grid(2*r,2*r)
        pix=img[y-r:y+r,x-r:x+r][(xx-r)**2+(yy-r)**2<r*r]
        shades=Image.fromarray(pix.reshape(-1,1,3)).quantize(colors=23).getpalette()
        exact.extend(tuple(shades[j:j+3]) for j in range(0,69,3))
    stack=[]
    for t in [0,.19,.30,.39,.445,.50,.63,.78,.94]:
        scene=frame(i,t)
        stack.append(shrink(scene,480))
        if i in (0,3): stack.append(np.tile(scene[598:752,92:252],(1,3,1)))
        if i==1: stack.append(np.tile(scene[514:796,84:204],(1,4,1)))
        if i==4: stack.append(scene[200:651:2,866:1346])
    sample=Image.fromarray(np.vstack(stack))
    pal=sample.quantize(colors=255-len(exact),method=Image.Quantize.MEDIANCUT)
    lookup=sum((list(p) for p in exact),[])+pal.getpalette()[:3*(255-len(exact))]
    lookup=lookup+[0]*(765-len(lookup))+list(INK)
    colors=Image.new('P',(1,1))
    colors.putpalette(lookup)
    return colors,lookup
def gif_frames(out,width):
    if width%16 or width<320: raise ValueError('Choose a width divisible by 16, at least 320.')
    with open(out,'wb') as fp:
        for i,duration in enumerate(SECONDS):
            palette,table=make_palette(i)
            n=round(duration*GIF_FPS)
            for j in range(n):
                view=shrink((yield),width)
                p=Image.fromarray(view).quantize(palette=palette,dither=Image.Dither.NONE)
                idx=np.array(p)
                idx[idx==255]=0
                delay=(round(100*(j+1)/GIF_FPS)-round(100*j/GIF_FPS))*10
                options={'duration':delay,'disposal':1,'include_color_table':i>0}
                if j==0:
                    tile=idx
                    previous=idx.copy()
                    offset=(0,0)
                else:
                    diff=cv.compare(idx,previous,cv.CMP_NE)
                    x,y,w,h=cv.boundingRect(diff)
                    if not w: x,y,w,h=0,0,1,1
                    tile=idx[y:y+h,x:x+w].copy()
                    tile[diff[y:y+h,x:x+w]==0]=255
                    options['transparency']=255
                    offset=x,y
                    previous=idx
                im=Image.fromarray(tile)
                im.putpalette(table)
                if i==j==0:
                    for block in GifImagePlugin._get_global_header(im,{'loop':0,'duration':delay}):
                        fp.write(block)
                GifImagePlugin._write_frame_data(fp,im,offset,options)
            print('GIF chapter',i+1,'of 6',round(fp.tell()/1e6,2),'MB',flush=True)
        fp.write(b';')
def write_gif(out,width):
    encoder=gif_frames(out,width)
    next(encoder)
    for i,duration in enumerate(SECONDS):
        n=round(duration*GIF_FPS)
        for j in range(n):
            try: encoder.send(frame(i,j/n))
            except StopIteration: return

def write_mp4(out,extra_gif=None,width=GIF_WIDTH):
    import av
    if extra_gif:
        encoder=gif_frames(extra_gif,width)
        next(encoder)
    with av.open(str(out),'w',options={'movflags':'+faststart'}) as mux:
        mux.metadata['title']='Understanding Eclipses | High School Earth Science'
        track=mux.add_stream('libx264',rate=FPS)
        track.width=W
        track.height=H
        track.pix_fmt='yuv420p'
        track.options={'crf':'15','preset':'veryfast','threads':'3'}
        for i,duration in enumerate(SECONDS):
            n=round(FPS*duration)
            for j in range(n):
                rgb=frame(i,j/n)
                if extra_gif and j%2==0:
                    try: encoder.send(rgb)
                    except StopIteration: extra_gif=None
                current=av.VideoFrame.from_ndarray(rgb,format='rgb24')
                for packet in track.encode(current): mux.mux(packet)
            print('MP4 chapter',i+1,'of 6',flush=True)
        for packet in track.encode(): mux.mux(packet)
def verify_physics():
    f=visibility(np.array([0.,1.,2.5]),1.05)
    assert f[0]==0 and f[-1]==1 and 0<f[1]<1
    assert np.all(np.diff(visibility(np.linspace(0,3,100),1.045))>=-1e-7)
    for u in (0.,.5,1.):
        sep,rr=solar_station(*solar_system(u))
        assert solar_state(abs(sep),rr)==('Total eclipse' if u==.5 else 'Unobscured Sun')
        x,y,r,ru,rp=lunar_system(u)
        assert rp>ru>r
        assert moon_stage(abs(y-431)/r,ru/r,rp/r)==('Total eclipse' if u==.5 else 'Full Moon')
    # Check that both pairs of lines touch the correct limbs.
    for body in [solar_system(.01),solar_system(.5),(1168,431,88)]:
        for a,b,sense in tangent_pairs(body):
            for point,sphere in [(a,SUN),(b,body)]:
                delta=np.subtract(point,sphere[:2])
                assert abs(np.linalg.norm(delta)-sphere[2])<1e-7
                assert abs(np.dot(delta,np.subtract(b,a)))<1e-7
    print('Eclipse geometry checks passed.',flush=True)
def main():
    parser=argparse.ArgumentParser(description='Understanding Eclipses')
    opt=parser.add_mutually_exclusive_group()
    opt.add_argument('--gif',action='store_true',help='Only the GIF')
    opt.add_argument('--video',action='store_true',help='Only the MP4')
    opt.add_argument('--stills',action='store_true',help='One PNG preview per scene')
    opt.add_argument('--check',action='store_true',help='Run the physics checks and exit')
    parser.add_argument('--width',type=int,default=GIF_WIDTH,help='GIF width in pixels')
    parser.add_argument('--out',type=Path,default=BASE/'output')
    args=parser.parse_args()
    verify_physics()
    if args.check: return
    folder=args.out.resolve()
    folder.mkdir(parents=True,exist_ok=True)
    if args.stills:
        for i,u in enumerate([.50,.50,.50,.50,.50,.53]):
            Image.fromarray(frame(i,u)).save(folder/f'Eclipse_{i+1}.png')
        return
    gif=folder/'Eclipses.gif'
    if args.gif: write_gif(gif,args.width)
    else: write_mp4(folder/'Eclipses.mp4',None if args.video else gif,args.width)
if __name__=='__main__': main()
