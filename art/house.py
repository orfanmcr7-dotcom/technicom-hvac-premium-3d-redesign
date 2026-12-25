"""A black and white estate. The central block holds the rooms and all the equipment: basement, two floors, attic.
   A portico of six columns stands in front of it. The west wing holds a hall of cars and rooms above; pavilions close the court.
   The east pavilion is the west one, mirrored by the site, so only one of them is modelled and baked.
   python house.py preview <view> <w> <h> <spp> [cut]      python house.py bake <size> <spp> [atlas,...]
   Axes: x right, y back (front face of the central block at y=0), z up, ground at z=0. In three.js that is (x, z, -y).
   Groups ending in _f _r _b _l are the outside walls that can open: front, right, back, left. ea is the east wing, pv and pi the pavilion."""
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from lib import *
GROUP={};CUR=['ext'];LIGHTS={};PROXY=[];WHO={'f':1,'r':2,'b':3,'l':4}
who=lambda k:{'ea':5,'pv':6,'pi':6}.get(k) or (WHO.get(k.split('_')[1],0) if '_' in k else 0)
def g(n):CUR[0]=n
def put(o,grp=None):GROUP.setdefault(grp or CUR[0],[]).append(o);return o
def B(x0,x1,y0,y1,z0,z1,m,bev=0,seg=2,rot=0,grp=None):
    if min(x1-x0,y1-y0,z1-z0)<=1e-4:return None
    o=box((x0+x1)/2,(y0+y1)/2,z0,x1-x0,y1-y0,z1-z0,m,0,rot)
    if bev:
        b=o.modifiers.new('b','BEVEL');b.width=bev;b.segments=seg;b.limit_method='NONE'
        for f in o.data.polygons:f.use_smooth=True
    return put(o,grp)
def C(p,r,l,m,axis='z',v=20,grp=None):return put(cyl(p,r,l,m,axis,v),grp)
def S(p,r,m,s=(1,1,1),v=16):
    n=8;V=[(0,0,-r*s[2])]+[(r*s[0]*math.sin(math.pi*i/n)*math.cos(2*math.pi*j/v),r*s[1]*math.sin(math.pi*i/n)*math.sin(2*math.pi*j/v),-r*s[2]*math.cos(math.pi*i/n)) for i in range(1,n) for j in range(v)]+[(0,0,r*s[2])];K=lambda i,j:1+(i-1)*v+j%v
    o=fast('s',V,[(0,K(1,j+1),K(1,j)) for j in range(v)]+[(K(i,j),K(i,j+1),K(i+1,j+1),K(i+1,j)) for i in range(1,n-1) for j in range(v)]+[(len(V)-1,K(n-1,j),K(n-1,j+1)) for j in range(v)],m,lambda q:True);o.location=p;return put(o)
def mesh(v,f,m,smooth=False):
    me=bpy.data.meshes.new('m');me.from_pydata(v,[],f);me.validate();me.materials.append(m);o=bpy.data.objects.new('m',me);bpy.context.collection.objects.link(o)
    import bmesh;b=bmesh.new();b.from_mesh(me);bmesh.ops.recalc_face_normals(b,faces=b.faces);b.to_mesh(me);b.free()
    for p in me.polygons:p.use_smooth=smooth
    return put(o)
def prism(pts,a0,a1,m,axis='x'):
    """polygon in (y,z) pushed along x, or in (x,z) pushed along y"""
    n=len(pts);P=(lambda a,p:(a,p[0],p[1])) if axis=='x' else (lambda a,p:(p[0],a,p[1]))
    return mesh([P(a0,p) for p in pts]+[P(a1,p) for p in pts],[tuple(range(n)),tuple(range(2*n-1,n-1,-1))]+[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)],m)
def wall(axis,a0,a1,t0,t1,z0,z1,ops,m):
    """wall running along x or y between a0..a1, thickness t0..t1, openings (a0,a1,z0,z1)"""
    F=(lambda p,q,r,s:B(p,q,t0,t1,r,s,m)) if axis=='x' else (lambda p,q,r,s:B(t0,t1,p,q,r,s,m))
    a=a0
    for o0,o1,oz0,oz1 in sorted(ops):F(a,o0,z0,z1);F(o0,o1,z0,oz0);F(o0,o1,oz1,z1);a=o1
    F(a,a1,z0,z1)
def win(axis,o,t,out,m,nx=2,nz=1,trim=False):
    """slim black window in an opening; `out` is the outward sign"""
    a0,a1,z0,z1=o;fr=.055;q=lambda p0,p1,r0,r1,d0,d1,mm:B(p0,p1,min(t+out*d0,t+out*d1),max(t+out*d0,t+out*d1),r0,r1,mm) if axis=='x' else B(min(t+out*d0,t+out*d1),max(t+out*d0,t+out*d1),p0,p1,r0,r1,mm)
    q(a0,a1,z0,z0+fr,-.1,-.03,m.black);q(a0,a1,z1-fr,z1,-.1,-.03,m.black)
    for i in range(nx+1):
        a=a0+fr/2+(a1-a0-fr)*i/nx;w=fr/2 if i in(0,nx) else .022;q(a-w,a+w,z0,z1,-.1,-.03,m.black)
    for i in range(1,nz):z=z0+(z1-z0)*i/nz;q(a0,a1,z-.013,z+.013,-.085,-.045,m.black)
    if trim:
        for r in((a0-.09,a0,z0-.09,z1+.09),(a1,a1+.09,z0-.09,z1+.09),(a0,a1,z1,z1+.12),(a0-.13,a1+.13,z0-.09,z0)):q(*r,0,.035,m.trim)
    GLASS.append((axis,o,t-out*.065,who(CUR[0])))
GLASS=[];MIR=[False]
def A(grp,p,to,w,h,e,c=(1,1,1),spread=180):
    o=area(p,to,w,h,e,c,spread);LIGHTS.setdefault(grp,[]).append(o)
    if MIR[0]:LIGHTS[grp].append(area((-p[0],p[1],p[2]),(-to[0],to[1],to[2]),w,h,e,c,spread))
    return o
def sweep(sec,m,smooth=False):
    """one closed solid through a row of cross sections with the same number of points"""
    n=len(sec[0]);k=len(sec);return mesh([p for q in sec for p in q],[(i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j) for i in range(k-1) for j in range(n)]+[tuple(range(n)),tuple(range((k-1)*n,k*n))],m,smooth)
def lathe(p,runs,m,v=28):
    """turned shape: runs of (radius, height), each run smooth on its own"""
    for r in runs:
        V=[(q*math.cos(2*math.pi*j/v),q*math.sin(2*math.pi*j/v),z) for q,z in r for j in range(v)]
        o=fast('lathe',V,[(i*v+j,i*v+(j+1)%v,(i+1)*v+(j+1)%v,(i+1)*v+j) for i in range(len(r)-1) for j in range(v)],m,lambda q:True);o.location=p;put(o)
AT3=lambda axis,a,t,z:(a,t,z) if axis=='x' else (t,a,z)
def arc(o,zs,n=12,g=0):
    """points along the arch of an opening, g wider"""
    a0,a1,z0,z1=o;c,w=(a0+a1)/2,(a1-a0)/2+g;return [(c-w*math.cos(math.pi*i/n),zs+(z1-zs+g)*math.sin(math.pi*i/n)) for i in range(n+1)]
def arched(axis,ops,zs,t0,t1,out,m,mm,ring_=.17,key=True):
    """fill the corners over square openings so they become arches, with a moulding and a keystone on the outside"""
    for o in ops:
        P=arc(o,zs);sweep([[AT3(axis,a,t0,z),AT3(axis,a,t1,z),AT3(axis,a,t1,o[3]+.004),AT3(axis,a,t0,o[3]+.004)] for a,z in [(a,min(z,o[3]-.0005)) for a,z in P]],mm)
        t=t0 if out<0 else t1;d=t+out*.05
        if ring_:
            Q=arc(o,zs,12,ring_);P=[(o[0],o[2])]+P+[(o[1],o[2])];Q=[(o[0]-ring_,o[2])]+Q+[(o[1]+ring_,o[2])]
            sweep([[AT3(axis,p[0],t-out*.01,p[1]),AT3(axis,p[0],d,p[1]),AT3(axis,q[0],d,q[1]),AT3(axis,q[0],t-out*.01,q[1])] for p,q in zip(P,Q)],m.trim)
        if key:
            c=(o[0]+o[1])/2;e=t+out*.10;z=o[3];sweep([[AT3(axis,c-w,u,h) for w,h in((.09,z-.05),(.15,z+.30),(-.15,z+.30),(-.09,z-.05))] for u in(t,e)],m.trim)
def dress(axis,ops,t,out,m,head=1):
    """white surround, sill and a cornice (1) or a small pediment (2) over each window"""
    for a0,a1,z0,z1 in ops:
        q=lambda p0,p1,r0,r1,d:B(p0,p1,min(t,t+out*d),max(t,t+out*d),r0,r1,m.trim) if axis=='x' else B(min(t,t+out*d),max(t,t+out*d),p0,p1,r0,r1,m.trim)
        w=.14;q(a0-w,a0,z0,z1+w,.05);q(a1,a1+w,z0,z1+w,.05);q(a0,a1,z1,z1+w,.05);q(a0-w-.08,a1+w+.08,z0-.10,z0,.12)
        if head:q(a0-w-.03,a1+w+.03,z1+w,z1+w+.10,.10);q(a0-w-.10,a1+w+.10,z1+w+.10,z1+w+.17,.19)
        if head==2:
            c=(a0+a1)/2;h=(a1-a0)/2+w+.10;zz=z1+w+.17;sweep([[AT3(axis,c-h,u,zz),AT3(axis,c+h,u,zz),AT3(axis,c,u,zz+h*.42)] for u in(t,t+out*.17)],m.trim)
def balus(axis,a0,a1,t,z,m,h=.86,step=2.7,urn=(),ends=True):
    """stone balustrade: plinth, rail, posts; the balusters themselves are cut out of the panel by the site's shader"""
    q=lambda p0,p1,d,r0,r1,mm:B(p0,p1,t-d,t+d,r0,r1,mm) if axis=='x' else B(t-d,t+d,p0,p1,r0,r1,mm)
    q(a0,a1,.13,z,z+.13,m.trim);q(a0,a1,.15,z+h-.12,z+h,m.trim);n=max(1,round((a1-a0)/step))
    for i in range(n+1):
        if i in(0,n) and not ends:continue
        a=a0+(a1-a0)*i/n;q(a-.17,a+.17,.17,z,z+h,m.trim);q(a-.21,a+.21,.21,z+h,z+h+.07,m.trim)
        if i in urn or urn=='all':vase(AT3(axis,a,t,z+h+.07),m)
    for i in range(n):q(a0+(a1-a0)*i/n+.17,a0+(a1-a0)*(i+1)/n-.17,.055,z+.13,z+h-.12,m.balu)
def vase(p,m,s=1.):
    lathe(p,[[(.15*s,0),(.15*s,.05*s)],[(.15*s,.05*s),(.05*s,.08*s),(.05*s,.15*s),(.16*s,.24*s),(.20*s,.40*s),(.17*s,.52*s)],[(.17*s,.52*s),(.23*s,.56*s),(.23*s,.59*s)],[(.23*s,.59*s),(.02*s,.57*s)]],m.trim,24 if s>1.2 else 14)
def quoin(x,y,sx,sy,z0,z1,m):
    i=0;z=z0
    while z<z1-.2:
        a,b=(.62,.36) if i%2 else(.36,.62);h=min(.40,z1-z);u=lambda c,s_,d0,d1:sorted((c+s_*d0,c+s_*d1));B(*u(x,sx,-a,.04),*u(y,sy,-.02,.04),z,z+h-.035,m.trim);B(*u(x,sx,-.02,.04),*u(y,sy,-b,-.02),z,z+h-.035,m.trim);z+=.40;i+=1
def cornice(x0,x1,y0,y1,z,m,p=(1,1,1,1),roof=True):
    """stepped slabs over a whole block; p says which sides project: front, right, back, left"""
    for d,a,b,mm in((.05,0,.16,m.trim),(.13,.16,.30,m.dent),(.30,.30,.40,m.trim),(.42,.40,.58,m.trim)):B(x0-d*p[3],x1+d*p[1],y0-d*p[0],y1+d*p[2],z+a,z+b,mm)
    if roof:B(x0,x1,y0,y1,z+.58,z+.60,m.roof)
def lantern(x,y,z,m,s=1.,chain=0):
    w,h=.17*s,.46*s;B(x-w*.72,x+w*.72,y-w*.72,y+w*.72,z+.05*s,z+h-.04*s,m.glow)
    for i in(-1,1):
        for j in(-1,1):B(x+i*w-.014*s,x+i*w+.014*s,y+j*w-.014*s,y+j*w+.014*s,z,z+h,m.black)
    B(x-w*1.15,x+w*1.15,y-w*1.15,y+w*1.15,z-.03*s,z+.03*s,m.black);sweep([[(x+i*k,y+j*k,zz) for i,j in((-1,-1),(1,-1),(1,1),(-1,1))] for k,zz in((w*1.25,z+h),(w*.35,z+h+.17*s))],m.black)
    if chain:C((x,y,z+h+.15*s+chain/2),.014,chain,m.black,v=6)
def dormer(axis,c,t,out,z,m,w=.62,h=1.35,back=1.3,real=False):
    """a white dormer: its window stands at t, facing `out`; real ones leave the inside open"""
    F=(lambda p0,p1,d0,d1,r0,r1,mm:B(p0,p1,min(t+out*d0,t+out*d1),max(t+out*d0,t+out*d1),r0,r1,mm)) if axis=='x' else (lambda p0,p1,d0,d1,r0,r1,mm:B(min(t+out*d0,t+out*d1),max(t+out*d0,t+out*d1),p0,p1,r0,r1,mm))
    o=(c-w,c+w,z,z+h)
    for s in(-1,1):F(min(c+s*w,c+s*(w+.13)),max(c+s*w,c+s*(w+.13)),-back,0,z-.12,z+h+.10,m.trim)
    F(c-w,c+w,-.10 if real else -back,0,z-.12,z,m.trim);F(c-w,c+w,-back,0,z+h,z+h+.10,m.trim);F(c-w-.22,c+w+.22,-back,.12,z+h+.10,z+h+.18,m.trim)
    H=w+.22;sweep([[AT3(axis,c-H,t+out*u,z+h+.18),AT3(axis,c+H,t+out*u,z+h+.18),AT3(axis,c,t+out*u,z+h+.18+H*.55)] for u in(-back,.10)],m.trim)
    sweep([[AT3(axis,a,t+out*u,zz) for a,zz in((c-H-.05,z+h+.17),(c,z+h+.22+H*.55),(c+H+.05,z+h+.17),(c+H+.05,z+h+.21),(c,z+h+.27+H*.55),(c-H-.05,z+h+.21))] for u in(-back,.15)],m.slate)
    if not real:F(c-w,c+w,-.16,-.12,z,z+h,m.dim)
    win(axis,o,t,out,m,2,3)
def hip(x0,x1,y0,y1,z0,z1,rx,ry,m,cap=True):
    """slate roof on four slopes up to a flat top rx by ry"""
    cx,cy=(x0+x1)/2,(y0+y1)/2;a=[(x0,y0,z0),(x1,y0,z0),(x1,y1,z0),(x0,y1,z0)];b=[(cx-rx,cy-ry,z1),(cx+rx,cy-ry,z1),(cx+rx,cy+ry,z1),(cx-rx,cy+ry,z1)];sweep([a,b],m.slate)
    if cap:B(cx-rx-.08,cx+rx+.08,cy-ry-.08,cy+ry+.08,z1-.04,z1+.10,m.black)
def chimney(x,y,z0,z1,m,w=.55,d=.38):
    B(x-w,x+w,y-d,y+d,z0,z1,m.stone);B(x-w-.07,x+w+.07,y-d-.07,y+d+.07,z1-.42,z1-.34,m.trim);B(x-w-.12,x+w+.12,y-d-.12,y+d+.12,z1,z1+.14,m.trim);[C((x+i*w*.55,y,z1+.34),.12,.40,m.black,v=12) for i in(-1,1)]
def column(x,y,z0,z1,r,m):
    B(x-r*1.42,x+r*1.42,y-r*1.42,y+r*1.42,z0,z0+.13,m.trim);h=z1-z0
    lathe((x,y,z0),[[(r*1.36,.13),(r*1.42,.18),(r*1.36,.24)],[(r*1.22,.25),(r*1.17,.29),(r*1.22,.33)],[(r*1.10,.33),(r*1.04,.40)]],m.trim,32)
    lathe((x,y,z0),[[(r,.40),(r,.40+(h-1)*.33),(r*.95,.40+(h-1)*.66),(r*.86,h-.60)]],m.flute,40)
    lathe((x,y,z0),[[(r*.86,h-.60),(r*.95,h-.575),(r*.86,h-.55)],[(r*.86,h-.55),(r*.90,h-.38),(r*1.16,h-.24)]],m.trim,32)
    for sy in(-1,1):
        for sx in(-1,1):C((x+sx*r*1.02,y+sy*r*.78,z0+h-.27),r*.40,r*.34,m.trim,'y',20);C((x+sx*r*1.02,y+sy*(r*.78+r*.19),z0+h-.27),r*.15,.03,m.trim,'y',12)
    B(x-r*1.10,x+r*1.10,y-r*.98,y+r*.98,z0+h-.24,z0+h-.13,m.trim);B(x-r*1.30,x+r*1.30,y-r*1.30,y+r*1.30,z0+h-.13,z1,m.trim)
W=(1,.91,.80);W2=(1,.95,.88)
X0,X1,Y1=-5.7,5.7,7.6;F0,F1,F2,AT=-2.55,.40,3.50,6.25;C0,C1,C2=-.15,3.10,6.05;TOP=9.15
WX,PX,PY,UG=-17.0,-26.0,-8.0,-.9;WY0,WY1=1.3,9.0;CW=6.25  # west wing between WX and the central block, pavilion from PX to WX and forward to PY, upper front line UG
CARS=[(-6.2,-12.6,34),(-11.3,-11.2,34),(6.2,-12.6,-34),(11.3,-11.2,-34)];INSIDE=[('suv',-7.55,5.1,0),('gt',-11.0,4.9,0),('gt',-14.45,4.9,0)]  # x, y, heading
FT=(0,-14.6);BASIN=(-3.0,3.0,-38.0,-20.0);GATE=-54.0  # fountain, long pool (x0,x1,y0,y1), gates

def materials():
    d=dict(stucco=((.80,.80,.80),.8),stone=((.80,.80,.80),.8),rust=((.76,.76,.76),.8),flute=((.80,.80,.80),.7),dent=((.62,.62,.62),.8),balu=((.80,.80,.80),.8),slate=((.045,.045,.048),.6),trim=((.82,.82,.82),.6),marble=((.028,.028,.03),.25),slat=((.022,.022,.024),.5),metal=((.02,.02,.022),.4),podium=((.62,.62,.62),.5),soffit=((.03,.03,.032),.6),roof=((.05,.05,.052),.9),black=((.018,.018,.02),.5),door=((.02,.02,.022),.3),
        wall=((.80,.80,.80),.85),wallb=((.055,.055,.06),.8),ceil=((.86,.86,.86),.9),floor=((.66,.66,.66),.3),floorb=((.045,.045,.047),.4),epoxy=((.10,.10,.105),.2),ebony=((.03,.03,.032),.4),sofa=((.62,.62,.62),.9),noir=((.028,.028,.03),.9),ivory=((.76,.76,.76),.9),rug=((.62,.62,.62),1),cab=((.03,.03,.033),.4),
        quartz=((.80,.80,.80),.3),steelp=((.5,.5,.51),.4),tile=((.76,.76,.76),.35),tilef=((.05,.05,.053),.4),white=((.85,.85,.85),.3),leaf=((.045,.075,.05),.7),chrome=((.55,.55,.56),.3),block=((.56,.56,.56),.9),slab=((.31,.31,.31),.8),insul=((.60,.60,.60),1),rafter=((.035,.035,.037),.8),carton=((.50,.50,.50),.9),ply=((.72,.72,.72),.85),paper=((.82,.82,.82),.9),ember=((.02,.02,.02),.9),mirror=((.6,.62,.64),.1))
    M={k:mat(k,c,0,r) for k,(c,r) in d.items()}
    for k,c,e in(('shade',(1,.92,.80),3),('strip',(1,.95,.88),7),('glow',(1,.92,.80),6),('fire',(1,.80,.58),7),('dim',(1,.92,.82),1.1)):M[k]=mat(k,(1,1,1),0,.6,c,e)
    t=M['balu'].node_tree;b=t.nodes['Principled BSDF'];q=t.nodes.new('ShaderNodeBsdfTransparent');x=t.nodes.new('ShaderNodeMixShader');x.inputs[0].default_value=.45;t.links.new(b.outputs[0],x.inputs[1]);t.links.new(q.outputs[0],x.inputs[2]);t.links.new(x.outputs[0],t.nodes['Material Output'].inputs[0])
    return type('M',(),M)
def T(cx,cy,r):
    """boxes in the furniture's own frame: u across, v towards the wall behind; r quarter turns"""
    f=[lambda u,v:(u,v),lambda u,v:(-v,u),lambda u,v:(-u,-v),lambda u,v:(v,-u)][r%4]
    def b(u0,u1,v0,v1,z0,z1,m,bev=0,seg=2):
        a,c=f(u0,v0),f(u1,v1);return B(cx+min(a[0],c[0]),cx+max(a[0],c[0]),cy+min(a[1],c[1]),cy+max(a[1],c[1]),z0,z1,m,bev,seg)
    b.at=lambda u,v:(cx+f(u,v)[0],cy+f(u,v)[1]);return b
def sofa(cx,cy,z,w,r,mm,cu=None,n=3):
    b=T(cx,cy,r);h=w/2;b(-h,h,-.46,.48,z+.10,z+.31,mm,.04);b(-h,h,.24,.5,z+.22,z+.80,mm,.08,3)
    for s in(-1,1):b(min(s*h,s*(h-.2)),max(s*h,s*(h-.2)),-.48,.5,z+.10,z+.60,mm,.07,3)
    q=(w-.44)/n
    for i in range(n):u=-h+.22+i*q;b(u,u+q-.015,-.48,.26,z+.29,z+.47,mm,.07,3);b(u+.01,u+q-.02,.06,.3,z+.44,z+.88,mm,.08,3)
    if cu:
        for u in(-h+.46,h-.46):b(u-.2,u+.2,-.02,.13,z+.47,z+.85,cu,.06,3)
def chair(cx,cy,z,r,mm):
    b=T(cx,cy,r);b(-.38,.38,-.36,.36,z+.2,z+.42,mm,.06,3);b(-.38,.38,.2,.42,z+.3,z+.84,mm,.08,3)
    for s in(-1,1):b(min(s*.42,s*.3),max(s*.42,s*.3),-.34,.4,z+.22,z+.6,mm,.05,3)
    for s in(-1,1):
        for v in(-.3,.3):x,y=b.at(s*.32,v);C((x,y,z+.11),.018,.22,MAT.black,v=8)
def ring(p,r,t,m,rot=(0,0,0)):
    a,b=56,6;V=[((r+t*math.cos(2*math.pi*j/b))*math.cos(2*math.pi*i/a),(r+t*math.cos(2*math.pi*j/b))*math.sin(2*math.pi*i/a),t*math.sin(2*math.pi*j/b)) for i in range(a) for j in range(b)];o=fast('ring',V,[(i*b+j,(i+1)%a*b+j,(i+1)%a*b+(j+1)%b,i*b+(j+1)%b) for i in range(a) for j in range(b)],m,lambda q:True);o.location=p;o.rotation_euler=rot;return put(o)
def plate(pts,z0,z1,m):
    """outline in (x,y), pushed up"""
    n=len(pts);return mesh([(x,y,z0) for x,y in pts]+[(x,y,z1) for x,y in pts],[tuple(range(n)),tuple(range(2*n-1,n-1,-1))]+[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)],m)
def bar(a,b,z,w,h,m):
    """thin light line between two points on a ceiling"""
    dx,dy=b[0]-a[0],b[1]-a[1];l=math.hypot(dx,dy);return put(box((a[0]+b[0])/2,(a[1]+b[1])/2,z-h,l,w,h,m,0,math.atan2(dy,dx)))
MAT=None

def build():
    global MAT
    m=MAT=materials();random.seed(4)
    # =============================================================== central block: what stays
    g('ext')
    B(X0,X1+.02,.0,Y1+.02,-.02,.36,m.podium)
    B(X0,X0+.12,0,Y1,.36,TOP,m.stone)
    # roof: white eaves, slate on four slopes, chimneys
    B(X0-.16,X1+.16,-.16,Y1+.16,TOP-.03,TOP+.05,m.trim);B(X0-.30,X1+.30,-.30,Y1+.30,TOP+.05,TOP+.17,m.trim);hip(X0-.22,X1+.22,-.22,Y1+.22,TOP+.17,12.25,2.7,.05,m,False);B(-2.8,2.8,3.72,3.88,12.20,12.32,m.black)
    for i in range(9):C((-2.6+i*.65,3.8,12.42),.016,.24,m.black,v=6);S((-2.6+i*.65,3.8,12.57),.045,m.black,v=8)
    for x in(-4.45,4.45):chimney(x,5.75,TOP+.2,13.1,m,.62,.42)
    B(6.75,8.35,1.7,3.3,-.05,.12,m.podium)
    B(-1.6,.8,Y1,Y1+2.6,.0,.34,m.podium);B(-1.6,.8,Y1+2.6,Y1+2.95,.0,.17,m.podium)
    C((X1+.03,6.95,1.1),.09,.12,m.steelp,'x',20)
    # the steep lower slope of the roof, one side at a time, with room for its dormers
    def mansard(axis,a0,a1,t,out,ops,ga=(1,1)):
        lo,hi=.62,.10;z0,z1=6.93,TOP-.02;u=lambda z:lo+(hi-lo)*(z-z0)/(z1-z0);E=lambda k,z:(a0-u(z)*ga[0],a1+u(z)*ga[1])[k];cu=[None]+[v for o in sorted(ops) for v in o[:2]]+[None]
        def pane(l,r,za,zb):
            P=[(E(0,za) if l is None else l,za),(E(1,za) if r is None else r,za),(E(1,zb) if r is None else r,zb),(E(0,zb) if l is None else l,zb)];sweep([[AT3(axis,a,t+out*(u(z)-d),z) for a,z in P] for d in(0,.07)],m.slate)
        for i in range(len(cu)-1):
            if i%2==0:pane(cu[i],cu[i+1],z0,z1)
            else:o=sorted(ops)[i//2];pane(cu[i],cu[i+1],z0,o[2]);pane(cu[i],cu[i+1],o[3],z1)
    dm=lambda c:(c-.75,c+.75,7.32,8.92);do=lambda c:(c-.62,c+.62,7.42,8.72)
    mansard('y',0,Y1,X0,-1,[dm(2.0),dm(5.4)]);[dormer('y',c,X0-.72,-1,7.42,m,h=1.3,back=.7) for c in(2.0,5.4)]
    B(X0-.62,X0,-.0,Y1,6.55,6.75,m.trim);B(X0-.74,X0,-.0,Y1+.4,6.75,6.95,m.trim)
    # =============================================================== central block: walls that open
    LW=[(.5,1.9,.45,2.95),(5.3,6.4,.45,2.95)];RF2=[(2.8,6.2,3.62,5.95)];RF3=[do(2.0),do(5.4)]
    g('x_r')
    for z0,z1,o,mm in((.36,3.3,LW,m.rust),(3.3,AT,RF2,m.stone),(AT,TOP,RF3,m.stone)):wall('y',.0,Y1,X1-.12,X1,z0,z1,o,mm)
    for o in LW:win('y',o,X1,1,m,2,4)
    dress('y',LW,X1,1,m,1);win('y',RF2[0],X1,1,m,5,3);dress('y',RF2,X1,1,m,1);B(X1,X1+.09,0,Y1,3.22,3.40,m.trim);quoin(X1,0,1,-1,.36,6.2,m);quoin(X1,Y1,1,1,.36,6.2,m)
    mansard('y',0,Y1,X1,1,[dm(2.0),dm(5.4)]);[dormer('y',c,X1+.72,1,7.42,m,h=1.3,back=.72,real=True) for c in(2.0,5.4)]
    for d,a,b,mm in((.06,6.15,6.35,m.trim),(.16,6.35,6.52,m.dent),(.40,6.52,6.66,m.trim),(.74,6.66,6.95,m.trim)):B(X1,X1+d,-.0,Y1+d,a,b,mm)
    g('x_b')
    BK1=[(-4.5,-2.7,1.5,2.65),(1.58,2.12,1.2,2.5),(4.65,5.25,1.2,2.5)];BK2=[(-4.7,-3.1,4.25,5.65),(-1.0,-.3,4.7,5.6),(2.1,4.3,4.25,5.65)];BD=(-1.0,.2,.4,2.75);BK3=[do(-3.9),do(0.),do(3.9)]
    wall('x',X0,X1,Y1-.12,Y1,.36,3.3,BK1+[BD],m.rust);wall('x',X0,X1,Y1-.12,Y1,3.3,AT,BK2,m.stone);wall('x',X0,X1,Y1-.12,Y1,AT,TOP,BK3,m.stone)
    for o in BK1+BK2:win('x',o,Y1,1,m,1 if o[1]-o[0]<1 else 2,2)
    dress('x',BK1+BK2,Y1,1,m,1);win('x',BD,Y1,1,m,2,3);dress('x',[BD],Y1,1,m,2);B(X0,X1+.09,Y1,Y1+.09,3.22,3.40,m.trim)
    mansard('x',X0,X1,Y1,1,[dm(-3.9),dm(0.),dm(3.9)]);[dormer('x',c,Y1+.72,1,7.42,m,h=1.3,back=.72,real=True) for c in(-3.9,0.,3.9)]
    for d,a,b,mm in((.06,6.15,6.35,m.trim),(.16,6.35,6.52,m.dent),(.40,6.52,6.66,m.trim),(.74,6.66,6.95,m.trim)):B(X0,X1,Y1,Y1+d,a,b,mm)
    g('x_f');bx0,bx1,by=.9,5.5,-.6;V0=bx0-.28
    B(X0-.0,X1+.02,-.02,.16,-.0,.36,m.podium)
    K=(-5.2,-2.0,.45,2.95);SL=[(-1.38,-1.03,.4,2.95),(.23,.56,.4,2.95)];DR=(-.95,.15,.4,2.95);U2=[(-5.2,-2.4,3.62,5.95),(-1.5,.2,5.0,5.8)];A3=[do(-3.9),do(3.9)]
    wall('x',X0,bx0,0,.12,.36,3.3,[K,DR]+SL,m.stone);wall('x',X0,bx0,0,.12,3.3,AT,U2,m.stone);wall('x',bx1,X1,0,.12,.36,AT,[],m.stone);wall('x',X0,X1,0,.12,AT,TOP,A3,m.stone)
    win('x',K,0,-1,m,4,4);[win('x',o,0,-1,m,1,4) for o in SL];win('x',U2[0],0,-1,m,4,3);win('x',U2[1],0,-1,m,2,1);dress('x',[K],0,-1,m,1);dress('x',[U2[0]],0,-1,m,1);dress('x',[U2[1]],0,-1,m,0)
    B(-.93,.13,.02,.07,.4,2.94,m.door);B(-.41,-.39,.005,.02,.4,2.94,m.black)
    for x in(-.90,-.37):
        for z0,z1 in((.55,1.15),(1.28,2.1),(2.23,2.82)):B(x+.03,x+.44,.008,.02,z0,z1,m.black);B(x+.07,x+.40,.0,.012,z0+.05,z1-.05,m.door)
    for x in(-.46,-.34):B(x-.013,x+.013,-.07,-.03,1.2,1.75,m.chrome)
    for x in(-1.66,.60):B(x-.14,x+.14,-.16,0,.36,3.02,m.trim);B(x-.18,x+.18,-.20,0,.36,.52,m.trim);B(x-.18,x+.18,-.20,0,2.9,3.02,m.trim);lantern(x,-.30,1.75,m,.85)
    B(-1.90,.84,-.26,0,3.02,3.26,m.trim);B(-2.0,.94,-.38,0,3.26,3.36,m.trim);sweep([[(-2.0,u,3.36),(.94,u,3.36),(-.53,u,3.95)] for u in(-.34,0)],m.trim)
    B(bx0,bx1,by-.02,.0,-.02,.36,m.podium);L1=(1.1,5.3,.45,2.98);M2=(1.1,5.3,3.62,5.95)
    wall('x',bx0,bx1,by,by+.12,.36,3.3,[L1],m.metal);wall('x',bx0,bx1,by,by+.12,3.3,6.15,[M2],m.metal);win('x',L1,by,-1,m,6,4);win('x',M2,by,-1,m,6,3)
    for x in(bx0,bx1-.12):B(x,x+.12,by+.12,.0,.36,6.15,m.stone)
    B(V0,bx0,-.95,0,.34,6.42,m.trim);B(bx1,bx1+.2,-.95,0,.34,6.42,m.trim);B(bx0,bx1,-.95,0,6.05,6.42,m.trim);B(bx0,bx1,-.90,-.60,3.12,3.42,m.trim);B(bx0+.1,bx1-.1,-.85,-.80,6.035,6.05,m.strip)
    # portico: floor, three steps, six columns, entablature, pediment
    PO=-4.1;B(-6.35,6.35,PO,-.02,0,.34,m.podium)
    for i in range(2):y=PO-.48*i;B(-6.35,6.35,y-.48,y,0,.34-.115*(i+1),m.podium)
    for i in range(3):y=PO-.48*i;B(-6.33,6.33,y-.008,y-.001,.34-.115*i-.045,.34-.115*i-.02,m.strip)
    for s in(-1,1):x=6.62*s;B(x-.30,x+.30,PO-1.05,PO+.55,0,.78,m.trim);B(x-.36,x+.36,PO-1.11,PO+.61,.78,.88,m.trim);vase((x,PO-.6,.88),m,1.5)
    for i in range(6):column(-5.4+i*2.16,-3.4,.34,6.10,.33,m)
    for s in(-1,1):B(min(5.45*s,5.72*s),max(5.45*s,5.72*s),-.12,0,.34,6.1,m.trim)
    B(-5.86,5.86,-3.82,-2.98,6.10,6.44,m.trim);[B(min(5.08*s,5.86*s),max(5.08*s,5.86*s),-2.98,0,6.10,6.44,m.trim) for s in(-1,1)];[B(x-.2,x+.2,-2.98,0,6.22,6.44,m.trim) for x in(-3.24,-1.08,1.08,3.24)]
    B(-5.80,5.80,-3.76,0,6.44,6.68,m.trim)
    for d,a,b in((.10,6.68,6.74),(.34,6.88,6.97),(.46,6.97,7.12)):B(-5.86-d,5.86+d,-3.82-d,0,a,b,m.trim)
    B(-5.90,5.90,-3.86,0,6.74,6.88,m.trim);n=66
    for i in range(n):x=-5.98+i*(11.96-.10)/(n-1);B(x,x+.10,-4.02,-3.86,6.755,6.88,m.trim)
    for s in(-1,1):
        for i in range(16):y=-3.95+i*.182;B(min(5.90*s,6.05*s),max(5.90*s,6.05*s),y,y+.10,6.755,6.88,m.trim)
    ap=9.02;hw=6.32;sweep([[(-5.7,u,7.12),(5.7,u,7.12),(0,u,ap-.22)] for u in(-3.72,-.3)],m.stone)
    for s in(-1,1):
        for d,a,b in((0,.0,.13),(.12,.13,.24)):sweep([[(s*hw,u,7.12+a),(s*hw,u,7.12+b),(0,u,ap-.0+b),(0,u,ap-.0+a)] for u in(-4.16-d,-.1)],m.trim)
        sweep([[(s*(hw+.02),u,7.36),(s*(hw+.02),u,7.40),(0,u,ap+.29),(0,u,ap+.24)] for u in(-4.20,-.1)],m.slate)
    ring((0,-3.74,7.98),.50,.07,m.trim,(math.pi/2,0,0));ring((0,-3.74,7.98),.36,.03,m.trim,(math.pi/2,0,0));C((0,-3.735,7.98),.36,.03,m.shade,'y',36);[B(-.36,.36,-3.77,-3.755,7.965,7.995,m.black),B(-.015,.015,-3.77,-3.755,7.62,8.34,m.black)]
    # carved scrolls running out from the round window
    def scroll(x,z,r,turns,d,sx):
        Q=[];n=int(26*turns)
        for i in range(n+1):
            f=i/n;a=math.pi*(-.5)+d*2*math.pi*turns*f;q=r*(1-.86*f);w=.052*(1-.55*f);ca,sa=math.cos(a),math.sin(a);c=(x+sx*q*ca,z+q*sa);Q.append([(c[0]-sx*w*ca,-3.70,c[1]-w*sa),(c[0]-sx*w*.4*ca,-3.79,c[1]-w*.4*sa),(c[0]+sx*w*.4*ca,-3.79,c[1]+w*.4*sa),(c[0]+sx*w*ca,-3.70,c[1]+w*sa)])
        sweep(Q,m.trim);o=S((x,-3.74,z),r*.16,m.trim,v=10)
    for s in(-1,1):
        for x,z,r,d in((1.12,7.86,.40,1),(1.98,7.72,.31,-1),(2.68,7.62,.23,1),(3.22,7.54,.165,-1),(3.64,7.48,.115,1)):scroll(s*x,z,r,1.55,d,s)
        for x,r,z in((.70,.05,7.40),(1.55,.045,7.36),(2.35,.04,7.34),(2.97,.032,7.33),(3.45,.026,7.32)):S((s*x,-3.74,z),r,m.trim,v=8)
    vase((0,-4.0,ap+.24),m,1.3);[vase((s*6.1,-4.0,7.38),m,1.1) for s in(-1,1)]
    lantern(-.4,-2.0,4.55,m,1.7,1.0)
    mansard('x',X0,X1,0,-1,[dm(-3.9),dm(3.9)]);[dormer('x',c,-.72,-1,7.42,m,h=1.3,back=.72,real=True) for c in(-3.9,3.9)]
    g('bs_f');B(X0+.02,X1-.02,.0,.18,F0-.1,-.02,m.block)
    # =============================================================== basement
    g('bs');yb=Y1-.2;xl,xr=X0+.2,X1-.2;pw=.7
    B(X0,X1,.0,Y1,F0-.12,F0,m.slab);B(X0,xl,0,Y1,F0,.0,m.block);g('bs_b');B(X0,X1,yb,Y1,F0,.0,m.block);g('bs_r');B(xr,X1,0,Y1,F0,.0,m.block);g('bs');B(X0,X1,.18,Y1,C0,C0+.05,m.ceil)
    B(pw-.06,pw+.06,2.4,yb,F0,C0,m.wallb);B(pw-.06,pw+.06,.2,2.4,F0+2.1,C0,m.wallb)
    for i in range(17):x=X0+.35+i*.67;B(x,x+.05,.2,yb,C0-.0-.12,C0,m.rafter) if x<pw-.2 else None
    for i,x in enumerate((-5.3,-4.55)):
        B(x,x+.68,6.62,7.32,F0+.08,F0+1.0,m.white,.02);C((x+.34,6.61,F0+.56),.22,.03,m.steelp,'y',32);C((x+.34,6.6,F0+.56),.165,.03,m.black,'y',32);B(x+.06,x+.62,6.605,6.62,F0+.86,F0+.95,m.black)
    B(-5.35,-3.8,6.65,yb,F0+1.02,F0+1.06,m.ebony);B(-5.35,-3.8,6.95,yb,F0+1.65,F0+1.7,m.ebony)
    for i in range(4):B(-5.2+i*.36,-4.95+i*.36,7.05,7.3,F0+1.7,F0+1.92+.05*(i%2),[m.ivory,m.noir,m.white,m.cab][i],.015)
    for k in range(4):B(-2.9,-.9,6.85,yb,F0+.15+k*.55,F0+.19+k*.55,m.steelp)
    for x in(-2.9,-.94):B(x,x+.04,6.85,6.89,F0,F0+1.95,m.steelp);B(x,x+.04,yb-.04,yb,F0,F0+1.95,m.steelp)
    for k in range(3):
        x=-2.8
        while x<-1.3:w=random.uniform(.28,.5);h=random.uniform(.2,.4);B(x,x+w,6.92,7.3,F0+.19+k*.55,F0+.19+k*.55+h,random.choice([m.carton,m.carton,m.ivory,m.noir]),.008);x+=w+.06
    B(-4.9,-1.6,2.0,5.2,F0,F0+.02,m.rug,.008)
    B(-5.3,-4.4,2.1,4.9,F0+.12,F0+.4,m.noir,.05,3);B(-5.35,-5.05,2.1,4.9,F0+.3,F0+.92,m.noir,.08,3)
    for y in(2.15,3.52):B(-5.08,-4.36,y,y+1.32,F0+.38,F0+.56,m.noir,.07,3)
    B(-3.7,-2.9,2.9,4.1,F0+.32,F0+.38,m.ebony,.01);[B(x,x+.04,y,y+.04,F0+.02,F0+.32,m.black) for x in(-3.66,-2.98) for y in(2.94,4.02)]
    B(pw-.1,pw-.07,2.7,4.4,F0+.95,F0+1.9,m.black);B(pw-.45,pw-.1,2.6,4.5,F0+.3,F0+.6,m.ebony,.01)
    B(4.95,xr,.9,1.9,F0+1.0,F0+1.85,m.steelp,.01);B(4.94,4.95,.98,1.82,F0+1.08,F0+1.77,m.black)
    for x in(-4.2,-2.0):
        for y in(2.0,5.2):C((x,y,C0-.13),.07,.02,m.strip,v=14)
    for y in(2.2,5.9):B(1.6,2.9,y-.05,y+.05,C0-.1,C0-.05,m.strip) if y>5 else B(3.6,4.9,y-.05,y+.05,C0-.1,C0-.05,m.strip)
    # =============================================================== first floor
    g('f1')
    B(X0+.12,X1-.12,.12,Y1-.12,F1-.05,F1,m.floor);B(X0+.12,X1-.12,.12,Y1-.12,C1,C1+.04,m.ceil)
    B(X0+.12,X0+.17,.12,Y1-.12,F1,C1,m.wall);g('f1_b');wall('x',X0+.12,X1-.12,Y1-.17,Y1-.12,F1,C1,BK1+[BD],m.wall);g('f1_r');wall('y',.12,Y1-.12,X1-.17,X1-.12,F1,C1,LW,m.wall);g('f1')
    wall('y',.2,Y1-.17,-1.56,-1.44,F1,C1,[(.9,3.0,F1,2.6)],m.wall);wall('y',.2,Y1-.17,.64,.76,F1,C1,[(.7,2.9,F1,2.6)],m.wall)
    yb=Y1-.17
    # living: fireplace wall, shelves, seating
    B(2.35,4.05,6.95,yb,F1,C1,m.marble);B(2.72,3.68,6.9,6.96,F1+.35,F1+.92,m.ember);B(2.78,3.62,6.89,6.91,F1+.39,F1+.44,m.fire);B(2.2,4.2,6.82,6.97,F1+1.14,F1+1.24,m.trim,.01);B(2.5,3.9,6.91,6.95,F1+1.45,F1+2.25,m.black,.01);B(2.35,4.05,6.55,6.97,F1,F1+.12,m.quartz,.01)
    B(.76,1.36,6.72,yb,F1,C1,m.wall);B(1.4,2.3,7.05,yb,F1,F1+.75,m.cab,.008);B(4.1,5.45,7.05,yb,F1,F1+.75,m.cab,.008);B(1.38,2.32,7.02,yb,F1+.75,F1+.79,m.ebony);B(4.08,5.47,7.02,yb,F1+.75,F1+.79,m.ebony)
    B(1.5,4.45,2.2,5.3,F1,F1+.022,m.rug,.008)
    sx=5.4
    B(sx-.98,sx,2.1,5.0,F1+.13,F1+.33,m.sofa,.04);B(sx-.28,sx,2.1,5.0,F1+.25,F1+.82,m.sofa,.08,3)
    for y in(2.08,4.8):B(sx-1.0,sx,y,y+.22,F1+.12,F1+.62,m.sofa,.07,3)
    for i in range(3):y=2.32+i*.83;B(sx-1.0,sx-.26,y,y+.81,F1+.31,F1+.49,m.sofa,.07,3);B(sx-.44,sx-.22,y+.02,y+.79,F1+.46,F1+.92,m.sofa,.08,3)
    for y,mm in((2.62,m.noir),(4.55,m.ivory),(4.15,m.noir)):o=B(sx-.6,sx-.46,y-.21,y+.21,F1+.5,F1+.9,mm,.065,3);o.rotation_euler=(0,.25,0)
    for y in(2.35,4.0):
        B(1.55,2.3,y,y+.8,F1+.2,F1+.42,m.ivory,.06,3);B(1.5,1.72,y,y+.8,F1+.3,F1+.86,m.ivory,.07,3)
        for q in(y-.02,y+.7):B(1.55,2.28,q,q+.12,F1+.22,F1+.6,m.ivory,.05,3)
        for a in(1.62,2.18):
            for b in(y+.08,y+.7):B(a,a+.035,b,b+.035,F1,F1+.21,m.ebony)
    C((3.35,3.72,F1+.36),.5,.05,m.ebony,v=36);C((3.35,3.72,F1+.17),.3,.32,m.black,v=28);B(3.12,3.45,3.55,3.8,F1+.385,F1+.41,m.noir,.004);C((3.55,3.95,F1+.45),.06,.13,m.white,v=18)
    C((5.0,5.45,F1+.5),.22,.03,m.ebony,v=28);C((5.0,5.45,F1+.25),.02,.5,m.black,v=10);C((5.0,5.45,F1+.61),.06,.2,m.chrome,v=16);C((5.0,5.45,F1+.85),.16,.24,m.shade,v=28)
    for a in range(3):S((1.55+a*.22,7.2,F1+.88),.06+.015*a,[m.white,m.chrome,m.noir][a])
    B(4.4,5.2,7.1,7.3,F1+.79,F1+.83,m.noir,.004);B(4.45,5.1,7.12,7.3,F1+.83,F1+.87,m.ivory,.004)
    # hall: stairs, console, runner
    B(-.55,.35,.9,3.0,F1,F1+.015,m.rug)
    n=15;run=.275
    for i in range(n):y=3.1+i*run;zt=F1+(i+1)*(F2-F1)/n;B(-1.42,-.42,y,y+run+.02,max(F1,zt-.36),zt-.035,m.white);B(-1.42,-.4,y-.025,y+run,zt-.035,zt,m.ebony)
    for i in range(0,n-1,1):y=3.1+i*run+.12;zt=F1+(i+1)*(F2-F1)/n;B(-.435,-.415,y,y+.02,zt,zt+.86,m.black)
    prism([(3.05,F1+1.02),(3.1+(n-1)*run,F1+(n)*(F2-F1)/n+.86),(3.1+(n-1)*run,F1+(n)*(F2-F1)/n+.92),(3.05,F1+1.08)],-.46,-.39,m.ebony);B(-.47,-.38,3.0,3.09,F1,F1+1.12,m.ebony)
    B(.3,.62,4.2,5.4,F1+.78,F1+.82,m.ebony,.006);[B(.32,.6,y,y+.03,F1,F1+.78,m.black) for y in(4.25,5.32)];C((.45,4.5,F1+.95),.07,.26,m.white,v=18);B(.6,.635,4.45,5.2,F1+1.15,F1+2.0,m.mirror)
    C((-.35,1.8,C1-.35),.012,.7,m.black,v=6);S((-.35,1.8,C1-.8),.16,m.shade)
    # kitchen
    xk=X0+.17
    B(xk,-1.6,6.82,yb,F1+.1,F1+.88,m.cab);B(xk,-1.6,6.88,yb,F1,F1+.1,m.black);B(xk+.9,-1.6,6.78,yb,F1+.88,F1+.92,m.quartz,.004);B(xk,-1.6,yb-.015,yb,F1+.92,1.5,m.tile)
    B(xk,-4.5,yb-.015,yb,1.5,F1+2.2,m.tile);B(-2.7,-1.6,yb-.015,yb,1.5,F1+2.2,m.tile)
    B(xk,xk+.92,6.72,yb,F1+.04,F1+1.86,m.steelp,.008);B(xk+.455,xk+.465,6.71,6.72,F1+.7,F1+1.84,m.black);B(xk,xk+.92,6.71,6.72,F1+.68,F1+.695,m.black);[B(xk+q-.012,xk+q+.012,6.66,6.69,F1+.85,F1+1.55,m.black) for q in(.4,.52)];B(xk,xk+.92,6.85,yb,F1+1.9,F1+2.5,m.cab)
    B(-2.55,-1.8,6.76,6.82,F1+.12,F1+.86,m.steelp);B(-2.47,-1.88,6.745,6.76,F1+.2,F1+.6,m.black);C((-2.18,6.72,F1+.7),.012,.62,m.steelp,'x',10);B(-2.55,-1.8,6.8,7.36,F1+.92,F1+.935,m.black)
    B(-2.6,-1.75,6.95,yb,F1+1.62,F1+1.82,m.steelp,.006);B(-2.35,-2.0,7.1,yb,F1+1.82,C1,m.steelp);B(-2.55,-1.8,7.0,7.3,F1+1.61,F1+1.62,m.strip)
    B(-3.9,-3.3,6.92,7.28,F1+.9,F1+.925,m.black);C((-3.6,7.32,F1+1.1),.012,.36,m.chrome,v=8);C((-3.6,7.22,F1+1.28),.012,.2,m.chrome,'y',8)
    for i in range(1,7):x=xk+.92+i*.47;B(x-.004,x+.004,6.815,6.82,F1+.12,F1+.86,m.black) if x<-2.6 else None
    B(-4.75,-2.35,3.5,4.5,F1,F1+.88,m.ebony);B(-4.85,-2.25,3.35,4.6,F1+.88,F1+.93,m.quartz,.006);C((-3.1,4.05,F1+.97),.18,.08,m.black,v=28)
    for k in range(5):S((-3.15+.09*(k%3),4.0+.09*(k//3),F1+1.03),.048,m.chrome if k%2 else m.leaf)
    for x in(-4.35,-3.55,-2.75):
        C((x,2.98,F1+.66),.18,.06,m.ivory,v=28);C((x,2.98,F1+.34),.018,.62,m.black,v=10);C((x,2.98,F1+.01),.19,.02,m.black,v=28);C((x,2.98,F1+.28),.12,.012,m.chrome,v=24)
    for x in(-4.3,-3.55,-2.8):C((x,4.0,C1-.35),.006,.7,m.black,v=6);C((x,4.0,C1-.78),.13,.18,m.chrome,v=28);C((x,4.0,C1-.875),.115,.012,m.glow,v=24)
    for x,y in((-4.6,1.4),(-2.6,1.4),(-4.6,5.7),(-2.6,5.7),(1.7,1.0),(4.4,1.0),(1.7,5.9),(4.4,5.9),(1.7,3.4),(4.4,3.4)):C((x,y,C1-.003),.055,.01,m.strip,v=14)
    g('f1_f');B(.9+.12,5.5-.12,-.48,.12,F1-.05,F1,m.floor);B(1.02,5.38,-.48,.12,C1,C1+.04,m.ceil);wall('x',1.02,5.38,-.48,-.43,F1,C1,[L1],m.wall)
    wall('x',X0+.12,.9,.12,.17,F1,C1,[K,DR]+SL,m.wall);B(5.38,X1-.12,.12,.17,F1,C1,m.wall)
    for x in(1.02,5.33):B(x,x+.05,-.43,.17,F1,C1,m.wall)
    # =============================================================== second floor
    g('f2');yb=Y1-.17
    B(X0+.12,X1-.12,.12,4.3,F2-.05,F2,m.floorb);B(X0+.12,-1.45,4.3,Y1-.12,F2-.05,F2,m.floorb);B(-.38,X1-.12,4.3,Y1-.12,F2-.05,F2,m.floorb);B(-1.45,-.38,7.25,Y1-.12,F2-.05,F2,m.floorb)
    B(X0+.12,X1-.12,.12,Y1-.12,C2,C2+.04,m.ceil);B(X0+.12,X0+.17,.12,Y1-.12,F2,C2,m.wall);g('f2_b');wall('x',X0+.12,X1-.12,Y1-.17,Y1-.12,F2,C2,BK2,m.wall);g('f2_r');wall('y',.12,Y1-.12,X1-.17,X1-.12,F2,C2,RF2,m.wall);g('f2')
    wall('y',.2,yb,-2.06,-1.94,F2,C2,[(5.0,5.9,F2,5.6)],m.wall);wall('y',.2,yb,.64,.76,F2,C2,[(5.0,5.9,F2,5.6)],m.wall);wall('x',-1.94,.64,4.1,4.2,F2,C2,[(-.5,.35,F2,5.6)],m.wall)
    # main bedroom
    B(.76,1.36,6.72,yb,F2,C2,m.wall)
    B(1.6,5.2,2.6,6.2,F2,F2+.022,m.rug,.008);B(2.25,4.25,4.9,7.25,F2+.08,F2+.32,m.ebony,.02);B(2.3,4.2,4.95,7.2,F2+.32,F2+.58,m.ivory,.07,3);B(2.24,4.26,4.86,6.4,F2+.4,F2+.64,m.sofa,.07,3);B(2.24,4.26,5.85,6.5,F2+.6,F2+.68,m.white,.03);B(2.05,4.45,7.27,yb,F2,F2+1.25,m.noir,.04)
    for x in(2.75,3.75):B(x-.4,x+.4,6.72,7.12,F2+.56,F2+.76,m.white,.08,3);B(x-.27,x+.27,6.55,6.72,F2+.58,F2+.88,m.noir,.07,3)
    for x in(1.72,4.78):B(x-.26,x+.26,6.95,yb-.02,F2+.12,F2+.52,m.ebony,.012);C((x,7.18,F2+.6),.05,.16,m.chrome,v=14);C((x,7.18,F2+.8),.14,.22,m.shade,v=24)
    B(2.5,4.0,4.3,4.72,F2+.32,F2+.46,m.ivory,.04,3);[B(x,x+.04,y,y+.04,F2,F2+.32,m.black) for x in(2.56,3.9) for y in(4.34,4.64)]
    B(5.0,5.45,.9,2.4,F2+.12,F2+.82,m.ebony,.012);[B(4.985,5.0,.94+i*.49,1.38+i*.49,F2+.18+k*.21,F2+.36+k*.21,m.ebony) for i in range(3) for k in range(3)];C((5.22,1.3,F2+.95),.07,.24,m.white,v=18)
    C((1.3,1.0,F2+.2),.17,.4,m.black,v=22)
    # bathroom
    B(-1.94,.64,.17,4.1,F2,F2+.012,m.tilef);B(-1.94,.64,4.08,4.1,F2,F2+1.25,m.tile);B(-1.94,-1.92,.2,4.1,F2,F2+1.25,m.tile);B(.62,.64,.2,4.1,F2,F2+1.25,m.tile)
    B(-1.9,-1.1,1.7,3.45,F2+.012,F2+.55,m.white,.13,4);B(-1.79,-1.21,1.83,3.32,F2+.5,F2+.556,m.tile,.1,3);C((-1.5,3.6,F2+.5),.015,1.0,m.chrome,v=10);C((-1.5,3.5,F2+.98),.013,.22,m.chrome,'y',10)
    B(-.95,.0,3.55,4.08,F2+.3,F2+.82,m.cab,.01);B(-.98,.03,3.5,4.08,F2+.82,F2+.86,m.quartz,.004);C((-.47,3.8,F2+.89),.19,.09,m.white,v=28);C((-.47,4.0,F2+.98),.012,.26,m.chrome,v=8);C((-.47,4.07,F2+1.6),.36,.02,m.mirror,'y',40);B(-.47-.3,-.47+.3,4.04,4.075,F2+2.05,F2+2.1,m.strip)
    B(.22,.6,1.95,2.12,F2+.35,F2+.8,m.white,.04,3);B(-.12,.26,1.88,2.2,F2+.2,F2+.42,m.white,.1,3) ;B(-.02,.24,1.95,2.13,F2,F2+.25,m.white,.04)
    B(-1.0,-.1,2.55,3.2,F2+.012,F2+.03,m.noir,.008)
    # second bedroom
    B(-5.0,-2.5,2.3,5.6,F2,F2+.022,m.rug,.008);B(-5.45,-4.25,5.1,7.25,F2+.08,F2+.32,m.ebony,.02);B(-5.4,-4.3,5.15,7.2,F2+.32,F2+.55,m.white,.07,3);B(-5.44,-4.26,5.07,6.5,F2+.4,F2+.61,m.noir,.07,3);B(-5.25,-4.45,6.75,7.12,F2+.53,F2+.72,m.ivory,.08,3);B(-5.5,-4.2,7.27,yb,F2,F2+1.0,m.ebony,.02)
    B(-4.05,-3.6,6.95,yb-.02,F2+.12,F2+.5,m.ebony,.012);C((-3.83,7.18,F2+.58),.05,.16,m.chrome,v=14);C((-3.83,7.18,F2+.77),.13,.2,m.shade,v=24)
    B(-2.75,-2.12,2.3,3.7,F2+.7,F2+.74,m.ebony,.008);[B(x,x+.035,y,y+.035,F2,F2+.7,m.black) for x in(-2.72,-2.17) for y in(2.33,3.63)];B(-2.2,-2.16,2.65,3.3,F2+.85,F2+1.25,m.black,.01);B(-3.25,-2.8,2.75,3.2,F2+.42,F2+.5,m.ivory,.03,3);B(-3.3,-3.24,2.75,3.2,F2+.5,F2+.95,m.ivory,.02);C((-3.02,2.97,F2+.22),.02,.42,m.black,v=8);C((-3.02,2.97,F2+.02),.2,.02,m.black,v=20)
    B(-3.3,-2.12,7.1,yb,F2,F2+.05,m.ebony);[B(-3.3,-2.12,7.1,yb,F2+.42*k,F2+.42*k+.03,m.ebony) for k in range(1,5)];[B(x,x+.03,7.1,yb,F2,F2+1.71,m.ebony) for x in(-3.3,-2.72,-2.15)]
    for k in range(4):
        x=-3.24
        while x<-2.24:
            w=random.uniform(.025,.055);h=random.uniform(.2,.32)
            if random.random()<.75 and abs(x-2.7)>.08 and not -2.78<x<-2.67:B(x,x+w,7.14,7.32,F2+.42*k+.05,F2+.42*k+.05+h,random.choice([m.noir,m.ivory,m.black,m.chrome,m.sofa,m.rug]))
            x+=w+.006
    for x,y in((1.7,1.0),(4.5,1.0),(1.7,3.9),(4.5,3.9),(-4.9,1.2),(-2.9,1.2),(-4.9,4.4),(-2.9,4.4),(-1.3,1.1),(.0,1.1)):C((x,y,C2-.003),.055,.01,m.strip,v=14)
    g('f2_f');B(1.02,5.38,-.48,.12,F2-.05,F2,m.floorb);B(1.02,5.38,-.48,.12,C2,C2+.04,m.ceil);wall('x',1.02,5.38,-.48,-.43,F2,C2,[M2],m.wall);wall('x',X0+.12,.9,.12,.17,F2,C2,U2,m.wall);B(5.38,X1-.12,.12,.17,F2,C2,m.wall)
    for x in(1.02,5.33):B(x,x+.05,-.43,.17,F2,C2,m.wall)
    # pictures and plants
    def art(ax,t,out,a0,a1,z0,z1,k):
        def q(p0,p1,r0,r1,d0,d1,mm):
            u,v=sorted((t+out*d0,t+out*d1));B(u,v,p0,p1,r0,r1,mm) if ax=='x' else B(p0,p1,u,v,r0,r1,mm)
        q(a0,a1,z0,z1,0,.03,m.black);q(a0+.025,a1-.025,z0+.025,z1-.025,.03,.034,m.paper);w,h=a1-a0,z1-z0
        for i,f in enumerate(k):q(a0+w*f[0],a0+w*f[1],z0+h*f[2],z0+h*f[3],.034,.036+i*.003,f[4])
    def plant(x,y,z,h,n=34,pot=.15):
        C((x,y,z+pot),pot,pot*2,m.white,'z',28);C((x,y,z+pot*2-.004),pot*.9,.012,m.ember,'z',28);V=[];F=[];R=random.Random(int(x*100+y*7))
        for i in range(n):
            a=i*2.39996+R.random()*.5;L=h*(.55+.5*R.random());lean=.18+.62*R.random();w=.028+.03*R.random();b=len(V);sx,sy=math.cos(a),math.sin(a);px,py=-sy,sx
            for j,f in enumerate((0,.35,.7,1)):
                rr=pot*.35+L*lean*f**1.5*.62;zz=z+pot*2+L*f*(1-.42*lean*f);ww=w*(.35,1,.85,.04)[j];V+=[(x+sx*rr-px*ww,y+sy*rr-py*ww,zz),(x+sx*rr+px*ww,y+sy*rr+py*ww,zz)]
            F+=[(b+j*2,b+j*2+1,b+j*2+3,b+j*2+2) for j in range(3)]
        mesh(V,F,m.leaf,True)
    g('f1');art('x',.76,1,3.05,3.95,F1+1.05,F1+1.95,((.10,.52,.12,.62,m.noir),(.40,.88,.34,.86,m.ebony),(.58,.74,.18,.50,m.black)));plant(5.15,1.2,F1,1.05,40,.17)
    art('x',X0+.17,1,2.3,3.2,F1+1.0,F1+2.0,((.2,.8,.15,.5,m.wallb),(.2,.8,.5,.56,m.ebony)));art('x',X0+.17,1,3.45,4.35,F1+1.0,F1+2.0,((.2,.8,.3,.36,m.ebony),(.2,.8,.36,.85,m.wallb)));plant(-5.2,1.15,F1,.95,34,.16)
    g('f2');art('x',X0+.17,1,2.55,3.95,F2+.95,F2+1.95,((.1,.55,.2,.8,m.noir),(.45,.88,.3,.62,m.sofa)));art('x',.76,1,2.5,3.9,F2+1.0,F2+1.8,((.08,.46,.2,.8,m.ivory),(.36,.9,.14,.55,m.wallb),(.62,.8,.42,.84,m.ebony)));plant(5.2,6.9,F2,.95,34,.15)
    art('x',X0+.17,1,5.35,6.25,F2+1.0,F2+1.75,((.15,.85,.2,.45,m.noir),(.3,.7,.45,.75,m.chrome)))
    g('bs');art('x',X0+.2,1,1.6,2.9,F0+1.05,F0+1.85,((.1,.5,.2,.75,m.noir),(.5,.9,.3,.85,m.steelp)))
    # =============================================================== attic: black ribs on white boards under the flat roof
    g('at');B(X0+.12,X1-.12,.14,Y1-.12,C2+.06,C2+.24,m.insul);B(X0+.12,X1-.12,.12,Y1-.12,TOP-.05,TOP-.03,m.ply);B(X0+.12,X0+.135,.12,Y1-.12,C2+.2,TOP-.05,m.ply)
    for i in range(18):x=X0+.3+i*.635;B(x,x+.045,.14,Y1-.12,C2+.05,C2+.3,m.rafter);B(x,x+.06,.14,Y1-.12,TOP-.3,TOP-.05,m.rafter)
    B(X0+.12,X1-.12,3.7,3.86,TOP-.48,TOP-.3,m.rafter);B(-1.9,1.9,1.5,3.6,C2+.3,C2+.33,m.ply)
    for i in range(12):y=.55+i*.6;B(X0+.135,X0+.22,y,y+.045,C2+.24,TOP-.3,m.rafter)
    for x,y,w,h,mm in((-1.6,2.8,.6,.45,m.carton),(-.85,2.9,.5,.35,m.white),(-1.5,2.85,.4,.3,m.ivory)):B(x,x+w,y,y+.45,C2+.33+(.45 if mm==m.ivory else 0),C2+.33+h+(.45 if mm==m.ivory else 0),mm,.008)
    B(-.03,.03,3.75,3.81,TOP-.78,TOP-.48,m.black);S((.0,3.78,TOP-.84),.07,m.glow)
    def studs(ax,t0,t1,a0,a1,ops):
        n=int((a1-a0)/.6)
        for i in range(n+1):
            a=a0+.1+i*.6
            if a+.05>a1 or any(o[0]-.04<a+.045 and a<o[1]+.04 for o in ops):continue
            B(a,a+.045,t0,t1,C2+.24,TOP-.3,m.rafter) if ax=='x' else B(t0,t1,a,a+.045,C2+.24,TOP-.3,m.rafter)
        for o in ops:
            for z in(o[2]-.06,o[3]):B(o[0]-.05,o[1]+.05,t0,t1,z,z+.06,m.rafter) if ax=='x' else B(t0,t1,o[0]-.05,o[1]+.05,z,z+.06,m.rafter)
    g('at_b');wall('x',X0+.12,X1-.12,Y1-.135,Y1-.12,C2+.2,TOP-.05,BK3,m.ply);studs('x',Y1-.22,Y1-.135,X0+.12,X1-.12,BK3)
    g('at_r');wall('y',.12,Y1-.12,X1-.135,X1-.12,C2+.2,TOP-.05,RF3,m.ply);studs('y',X1-.22,X1-.135,.12,Y1-.12,RF3)
    g('at_f');wall('x',X0+.12,X1-.12,.12,.135,C2+.2,TOP-.05,A3,m.ply);studs('x',.135,.22,X0+.12,X1-.12,A3)

    # =============================================================== west wing: an arcade in front of the hall of cars, tall windows above
    P1,R1=-16.5,-14.0;DD=[(-16.1,-12.95,.14,2.85),(-12.65,-9.45,.14,2.85),(-9.15,-6.0,.14,2.85)];AR=[(-15.88,-13.17,.12,2.90),(-12.40,-9.70,.12,2.90),(-8.93,-6.22,.12,2.90)]
    UW=[(c-.56,c+.56,3.62,5.86) for c in(-15.25,-13.80,-11.77,-10.33,-8.30,-6.85)]
    g('ext');B(WX,X0,UG-.02,WY1,-.02,.12,m.podium);B(WX,X0,UG,WY1,3.12,3.45,m.trim);B(WX,X0,UG-.10,UG,3.18,3.36,m.trim);B(WX,X0,UG+.5,WY0,3.09,3.12,m.ceil)
    cornice(WX,X0,UG,WY1,6.32,m,(1,0,1,0));balus('x',WX+.35,-7.4,UG-.02,6.90,m,urn=(1,2,3));balus('x',WX+.35,-7.4,WY1+.02,6.90,m)
    for o in AR:c=(o[0]+o[1])/2;C((c,.2,3.085),.07,.012,m.glow,v=16)
    B(WX,WX+.14,UG,WY1,.12,6.32,m.stone)
    g('x_f')
    for a,b in((-16.98,-15.9),(-13.15,-12.42),(-9.68,-8.95),(-6.2,-5.72)):lantern((a+b)/2,UG-.26,2.02,m,.8);B((a+b)/2-.03,(a+b)/2+.03,UG-.24,UG,1.96,2.0,m.black)
    wall('x',WX,X0,UG,UG+.5,.12,3.12,AR,m.rust);arched('x',AR,1.98,UG,UG+.5,-1,m,m.rust)
    wall('x',WX,X0,UG,UG+.25,3.45,6.32,UW,m.stone);[win('x',o,UG,-1,m,2,4) for o in UW];dress('x',UW,UG,-1,m,1)
    for o in UW:
        B(o[0]-.16,o[1]+.16,UG-.34,UG,3.50,3.58,m.trim);B(o[0]-.12,o[1]+.12,UG-.31,UG-.285,4.40,4.43,m.black);n=10
        for i in range(n+1):x=o[0]-.12+(o[1]-o[0]+.24)*i/n;B(x-.008,x+.008,UG-.305,UG-.29,3.58,4.41,m.black)
    wall('x',P1,X0,WY0,WY0+.14,.12,3.12,DD,m.stone);[win('x',o,WY0,-1,m,4,4) for o in DD]
    g('x_b');GB=[(-15.6,-12.6,1.7,2.85),(-11.4,-7.4,1.7,2.85)];UB=[(-15.9,-14.7,3.9,5.9),(-12.8,-7.2,3.9,5.9)]
    wall('x',WX,X0,WY1-.14,WY1,.12,3.12,GB,m.rust);wall('x',WX,X0,WY1-.14,WY1,3.45,6.32,UB,m.stone);[win('x',o,WY1,1,m,4,2) for o in GB];win('x',UB[0],WY1,1,m,2,3);win('x',UB[1],WY1,1,m,6,3);dress('x',GB+UB,WY1,1,m,1);B(WX,X0,WY1,WY1+.1,3.18,3.36,m.trim)
    # ------------------------------------------------ ground floor: the hall of cars
    g('w1');xa=X0-.05;B(P1+.1,X0,WY0+.14,WY1-.14,.10,.125,m.epoxy);B(P1,X0,WY0+.14,WY1-.14,3.09,3.12,m.ceil);B(P1,P1+.12,WY0+.14,WY1-.14,.12,3.1,m.wallb);B(xa,X0,WY0+.14,WY1-.14,.12,3.1,m.wall)
    # hexagons of light over the cars
    hx=lambda i,j:(-15.6+i*1.5,2.35+j*1.732+(i%2)*.866)
    for i in range(7):
        for j in range(4):
            c=hx(i,j);pt=[(c[0]+math.cos(k*math.pi/3),c[1]+math.sin(k*math.pi/3)) for k in range(6)]
            for k in(0,1,2):
                a,b=pt[k],pt[k+1]
                if min(a[1],b[1])<1.55 or max(a[1],b[1])>8.8 or max(a[0],b[0])>-5.95 or min(a[0],b[0])<-16.3:continue
                bar(a,b,3.09,.035,.012,m.strip)
    B(P1+.12,P1+.5,4.2,6.4,.12,1.0,m.cab,.01);[B(P1+.12,P1+.16,3.6+i*.75,3.62+i*.75,1.5,2.5,m.strip) for i in range(5)]
    g('w1_f');wall('x',P1+.12,xa,WY0+.14,WY0+.17,.12,3.1,DD,m.wallb)
    g('w1_b');wall('x',P1+.12,xa,WY1-.17,WY1-.14,.12,3.1,GB,m.wall)
    # ------------------------------------------------ upper floor: library and games lounge
    g('w2');z=F2;B(WX+.14,X0,UG+.25,WY1-.14,z-.05,z+.005,m.floorb);B(WX+.14,X0,UG+.25,WY1-.14,CW,CW+.05,m.ceil);B(xa,X0,UG+.25,WY1-.14,z,CW,m.wall);B(WX+.14,WX+.18,UG+.25,WY1-.14,z,CW,m.wall)
    wall('y',UG+.28,WY1-.14,R1-.06,R1+.06,z,CW,[(.2,1.7,z,z+2.35)],m.wall)
    # games lounge
    b=T(-9.9,2.2,0);b(-1.4,1.4,-.75,.75,z+.68,z+.84,m.door,.02);b(-1.22,1.22,-.57,.57,z+.835,z+.845,m.sofa);[b(u-.09,u+.09,v-.09,v+.09,z,z+.7,m.door,.01) for u in(-1.2,1.2) for v in(-.55,.55)]
    for i in range(9):S((-9.6+.055*(i%3)*1.7,2.12+.05*(i//3)*1.8,z+.875),.03,[m.white,m.noir,m.chrome][i%3],v=10)
    for u in(-.85,0,.85):C((-9.9+u,2.2,CW-.45),.006,.9,m.black,v=6);C((-9.9+u,2.2,z+1.78),.17,.12,m.noir,v=28);C((-9.9+u,2.2,z+1.715),.15,.012,m.glow,v=24)
    B(-12.6,-8.0,4.6,8.0,z,z+.022,m.rug,.008);sofa(-10.3,7.9,z,3.2,0,m.ivory,m.noir,4);chair(-11.6,5.2,z,2,m.noir);chair(-9.0,5.2,z,2,m.noir);C((-10.3,6.3,z+.34),.55,.05,m.quartz,v=36);C((-10.3,6.3,z+.16),.3,.32,m.black,v=28)
    B(R1+.06,R1+.10,3.2,6.6,z+.7,z+2.2,m.black,.006);B(R1+.06,R1+.45,3.0,6.8,z+.18,z+.48,m.cab,.01);B(-6.35,xa,3.4,7.6,z,z+1.05,m.cab,.01);B(-6.4,xa,3.35,7.65,z+1.05,z+1.09,m.quartz)
    for k in range(3):B(-6.05,xa,3.6,7.4,z+1.42+k*.36,z+1.45+k*.36,m.ebony);B(-5.80,-5.78,3.7,7.3,z+1.40+k*.36,z+1.415+k*.36,m.strip)
    for k in range(3):
        y=3.7
        while y<7.25:h=random.uniform(.12,.27);r=random.uniform(.025,.045);C((-5.92,y,z+1.45+k*.36+h/2),r,h,random.choice([m.chrome,m.white,m.noir,m.steelp]),v=12);y+=random.uniform(.11,.26)
    # library
    B(-16.75,-14.1,8.5,8.84,z,z+2.6,m.cab)
    for i in range(3):
        for k in range(6):
            x0,z0=-16.7+i*.87,z+.12+k*.41;B(x0,x0+.81,8.47,8.51,z0,z0+.36,m.noir);B(x0,x0+.81,8.462,8.47,z0+.35,z0+.36,m.strip);x=x0+.03
            while x<x0+.74:
                w=random.uniform(.03,.06);h=random.uniform(.2,.3)
                if random.random()<.86:B(x,x+w,8.24,8.46,z0,z0+h,random.choice([m.ivory,m.white,m.carton,m.noir,m.steelp]))
                x+=w+.006
            B(x0-.03,x0+.84,8.22,8.5,z0-.04,z0,m.ebony)
    B(-16.5,-14.3,3.6,6.8,z,z+.022,m.rug,.008);B(-16.4,-14.4,5.6,6.4,z+.70,z+.76,m.ebony,.01);[B(x,x+.06,5.65,6.35,z,z+.7,m.black) for x in(-16.3,-14.56)];chair(-15.4,7.1,z,0,m.noir);chair(-15.4,4.3,z,2,m.ivory);C((-14.7,6.0,z+.86),.05,.2,m.chrome,v=14);C((-14.7,6.0,z+1.05),.13,.2,m.shade,v=24)
    ring((-15.4,3.0,z+2.1),.55,.022,m.glow);[C((-15.4+.55*math.cos(a),3.0+.55*math.sin(a),(CW+z+2.1)/2),.004,CW-z-2.1,m.black,v=5) for a in(0,2.1,4.2)]
    for x in(-15.4,-13.0,-6.8):
        for y in(.4,3.6,7.4):C((x,y,CW-.003),.055,.01,m.strip,v=14)
    art('x',R1-.09,-1,3.0,5.0,z+.8,z+2.0,((.1,.6,.2,.5,m.noir),(.4,.9,.45,.85,m.sofa)));plant(-14.6,.2,z,1.1,40,.18);plant(-6.4,.2,z,1.2,44,.2)
    g('w2_f');wall('x',WX+.14,xa,UG+.25,UG+.28,z,CW,UW,m.wall)
    g('w2_b');wall('x',WX+.14,xa,WY1-.17,WY1-.14,z,CW,UB,m.wall)
    # =============================================================== the pavilion at the end of the wing (its mirror image stands at the east end)
    MIR[0]=True;g('pv');E=.25
    PF=[(-25.05,-23.55,.55,2.98),(-22.35,-20.65,.40,3.02),(-19.45,-17.95,.55,2.98)];PU=[(-24.90,-23.70,3.75,5.86),(-22.30,-20.70,3.55,5.90),(-19.30,-18.10,3.75,5.86)]
    PL=[(c-.72,c+.72,.55,2.98) for c in(-6.2,-3.1,0.,3.1,6.2)]+[];PLU=[(c-.58,c+.58,3.75,5.86) for c in(-6.2,-3.1,0.,3.1,6.2)];PR=[(c-.72,c+.72,.55,2.98) for c in(-6.2,-3.2)];PRU=[(c-.58,c+.58,3.75,5.86) for c in(-6.2,-3.2)];PB=[(c-.72,c+.72,.55,2.98) for c in(-24.2,-21.5,-18.8)];PBU=[(c-.58,c+.58,3.75,5.86) for c in(-24.2,-21.5,-18.8)]
    B(PX-.06,WX+.06,PY-.06,WY1+.06,-.02,.36,m.podium);B(PX,WX,PY,WY1,3.12,3.45,m.trim);B(PX-.10,WX+.10,PY-.10,WY1+.10,3.18,3.36,m.trim)
    for ax,a0,a1,t0,t1,out,lo,up in(('x',PX,WX,PY,PY+E,-1,PF,PU),('y',PY+E,WY1-E,PX,PX+E,-1,PL,PLU),('y',PY+E,UG,WX-E,WX,1,PR,PRU),('x',PX,WX,WY1-E,WY1,1,PB,PBU)):
        t=t0 if out<0 else t1;wall(ax,a0,a1,t0,t1,.36,3.12,lo,m.rust);arched(ax,lo,2.12,t0,t1,out,m,m.rust,.15);wall(ax,a0,a1,t0,t1,3.45,6.32,up,m.stone)
        [win(ax,o,t,out,m,4 if o[1]-o[0]>1.6 else 2,4) for o in lo];[win(ax,o,t,out,m,2,4) for o in up];dress(ax,up,t,out,m,2 if ax=='x' else 1)
    wall('y',UG,WY1-E,WX-E,WX,.36,6.32,[],m.wall)
    for x,y,a,b in((PX,PY,-1,-1),(WX,PY,1,-1),(PX,WY1,-1,1)):quoin(x,y,a,b,.36,3.1,m);quoin(x,y,a,b,3.5,6.3,m)
    cornice(PX,WX,PY,WY1,6.32,m,(1,1,1,1),False);hip(PX-.30,WX+.30,PY-.30,WY1+.30,6.88,9.35,.9,4.9,m)
    for i in range(12):C((-21.5,-4.0+i*.82,9.55),.016,.24,m.black,v=6);S((-21.5,-4.0+i*.82,9.70),.045,m.black,v=8)
    B(-21.52,-21.48,-4.0,5.05,9.61,9.64,m.black)
    dormer('x',-21.5,PY+.55,-1,7.40,m,.60,1.25,2.2);[dormer('y',c,WX-.55,1,7.40,m,.56,1.2,2.2) for c in(-5.0,-1.6)];[dormer('y',c,PX+.55,-1,7.40,m,.56,1.2,2.2) for c in(-4.6,.5,5.6)]
    for y in(-2.6,5.2):chimney(-24.2,y,7.8,10.7,m,.42,.55)
    # balcony over the garden door
    B(-22.75,-20.25,PY-.95,PY,3.36,3.52,m.trim);[B(x-.10,x+.10,PY-.8,PY,2.95,3.36,m.trim) for x in(-22.6,-20.4)];balus('x',-22.70,-20.30,PY-.84,3.52,m,.80,2.4);[balus('y',PY-.84,PY,x,3.52,m,.80,1,ends=False) for x in(-22.70,-20.30)]
    B(-22.6,-20.4,PY-.75,PY,0,.18,m.podium);[lantern(x,PY-.26,1.95,m,.8) for x in(-22.95,-20.05)]
    # inside: dining hall and lounge, salon and suite
    g('pi');z=.40;B(PX+E,WX-E,PY+E,WY1-E,.34,z,m.floor);B(PX+E,WX-E,PY+E,WY1-E,3.09,3.12,m.ceil);B(PX+E,WX-E,PY+E,WY1-E,F2-.05,F2+.005,m.floorb);B(PX+E,WX-E,PY+E,WY1-E,CW,CW+.05,m.ceil)
    for ax,a0,a1,t0,t1,lo,up in(('x',PX+E,WX-E,PY+E,PY+E+.03,PF,PU),('y',PY+E,WY1-E,PX+E,PX+E+.03,PL,PLU),('y',PY+E,UG,WX-E-.03,WX-E,PR,PRU),('x',PX+E,WX-E,WY1-E-.03,WY1-E,PB,PBU)):
        wall(ax,a0,a1,t0,t1,z,3.1,lo,m.wall);wall(ax,a0,a1,t0,t1,F2,CW,up,m.wall);d=t1+.02 if t0<0 and ax=='x' or t0<PX+1 else t0-.07
        for o,zz,h in[(o,z,2.62) for o in lo]+[(o,F2,2.62) for o in up]:
            for k in(0,1):  # curtains
                a=o[0]-.30 if k==0 else o[1]-.02
                for i in range(4):b=(a+i*.08,a+i*.08+.06);B(*b,d,d+.05,zz+.02,zz+h,m.ivory) if ax=='x' else B(d,d+.05,*b,zz+.02,zz+h,m.ivory)
    B(PX+E,WX-E,.95,1.07,z,3.1,m.wall) if False else None;wall('x',PX+E,WX-E,.95,1.07,z,3.1,[(-22.6,-20.4,z,2.9)],m.wall);wall('x',PX+E,WX-E,.95,1.07,F2,CW,[(-22.3,-20.7,F2,F2+2.35)],m.wall)
    B(-23.6,-19.4,-6.4,-.6,z,z+.02,m.rug,.008);B(-22.1,-20.9,-6.0,-1.0,z+.70,z+.76,m.door,.01);[B(-21.7,-21.3,y,y+.3,z,z+.7,m.black) for y in(-5.2,-2.1)]
    for i in range(6):[chair(-21.5+s*1.05,-5.6+i*.82,z,3 if s<0 else 1,m.noir) for s in(-1,1)] if i%1==0 else None
    for y in(-4.6,-2.4):[ring((-21.5,y,zz),r,.022,m.glow) for r,zz in((.62,2.35),(.40,2.12))];[C((-21.5+.62*math.cos(a),y+.62*math.sin(a),2.72),.004,.74,m.black,v=5) for a in(0,2.1,4.2)]
    LG=(-1.35,0);put_=GROUP.setdefault('pi',[]);n0=len(put_)
    B(-22.3,-18.0,3.6,7.0,.40,.42,m.rug,.008);sofa(-20.1,6.75,.40,2.9,0,m.ivory,m.noir);sofa(-20.1,3.95,.40,2.9,2,m.ivory,m.noir);C((-20.45,5.35,.40+.32),.52,.06,m.ebony,v=36);C((-20.45,5.35,.40+.15),.3,.28,m.black,v=28);C((-19.5,5.15,.40+.24),.34,.05,m.quartz,v=32);C((-19.5,5.15,.40+.11),.2,.22,m.chrome,v=24)
    for i,(r,z) in enumerate(((.95,2.45),(.68,2.2),(.42,1.98))):
        ring((-20.1+.12*i,5.35,z),r,.022,m.glow)
        for k in range(3):a=k*2.1+i;C((-20.1+.12*i+r*math.cos(a),5.35+r*math.sin(a),(3.09+z)/2),.004,3.09-z,m.black,v=5)
    pc=(-22.55,2.75);out=[(-.75,-.72),(.75,-.72),(.75,.05),(.70,.42),(.52,.78),(.22,1.02),(-.10,1.12),(-.42,1.08),(-.66,.92),(-.75,.66)];plate([(pc[0]+x,pc[1]+y) for x,y in out],.40+.62,.40+.95,m.door);plate([(pc[0]+x*1.02,pc[1]+y*1.02) for x,y in out],.40+.95,.40+.975,m.door)
    B(pc[0]-.68,pc[0]+.68,pc[1]-.93,pc[1]-.70,.40+.60,.40+.71,m.door);B(pc[0]-.62,pc[0]+.62,pc[1]-.92,pc[1]-.76,.40+.71,.40+.725,m.white);[C((pc[0]+x,pc[1]+y,.40+.31),.045,.62,m.door,v=12) for x,y in((-.62,-.55),(.62,-.55),(-.05,.85))];B(pc[0]-.4,pc[0]+.4,pc[1]-1.5,pc[1]-1.15,.40+.40,.40+.5,m.noir,.03);[B(pc[0]+x,pc[0]+x+.04,pc[1]-1.45,pc[1]-1.2,.40,.80,m.black) for x in(-.36,.32)]
    B(-23.7,-23.2,8.0,8.6,.40,1.2,m.black);C((-23.45,8.3,1.35),.16,.3,m.chrome,v=24)
    for x,y in((-22.9,3.0),(-22.9,7.6),(-17.9,2.2),(-17.9,8.0),(-20.4,2.2),(-20.4,8.0)):C((x,y,3.087),.055,.01,m.strip,v=14)
    for o in put_[n0:]:o.location.x+=-1.35
    z=F2;B(-23.8,-19.2,-6.6,-.6,z,z+.022,m.rug,.008);sofa(-21.5,-1.0,z,2.8,0,m.ivory,m.noir);sofa(-21.5,-6.2,z,2.8,2,m.ivory,m.noir);C((-21.5,-3.6,z+.34),.6,.05,m.quartz,v=36);C((-21.5,-3.6,z+.16),.3,.32,m.black,v=28);[ring((-21.5,-3.6,z+zz),r,.024,m.glow) for r,zz in((.85,2.0),(.58,1.78),(.32,1.58))];[C((-21.5+.85*math.cos(a),-3.6+.85*math.sin(a),(CW+z+2.0)/2),.004,CW-z-2.0,m.black,v=5) for a in(0,2.1,4.2)]
    B(-24.0,-19.0,4.0,7.8,z,z+.022,m.rug,.008);B(-23.2,-19.8,8.55,8.72,z,z+1.5,m.noir,.03);B(-22.6,-20.4,6.3,8.55,z+.08,z+.32,m.ebony,.02);B(-22.55,-20.45,6.35,8.5,z+.32,z+.60,m.ivory,.07,3);B(-22.62,-20.38,6.28,7.6,z+.42,z+.66,m.white,.07,3);B(-22.62,-20.38,6.9,7.4,z+.62,z+.70,m.noir,.03)
    for x in(-22.05,-20.95):B(x-.42,x+.42,8.0,8.4,z+.58,z+.8,m.white,.08,3);B(x-.3,x+.3,7.82,8.0,z+.6,z+.92,m.noir,.07,3)
    for x in(-23.0,-20.0):B(x-.26,x+.26,8.2,8.54,z+.12,z+.5,m.ebony,.012);C((x,8.35,z+.6),.05,.18,m.chrome,v=14);C((x,8.35,z+.8),.14,.22,m.shade,v=24)
    ring((-21.5,4.4,z+2.15),.7,.022,m.glow);[C((-21.5+.7*math.cos(a),4.4+.7*math.sin(a),(CW+z+2.15)/2),.004,CW-z-2.15,m.black,v=5) for a in(0,2.1,4.2)]
    MIR[0]=False
    # =============================================================== east wing, set back: an open court behind the arcade keeps the air round the condenser free
    g('ea');ER=[(-b,-a,c,d) for a,b,c,d in AR][::-1];EY=4.4;ED=[(c-.85,c+.85,.40,2.95) for c in(7.6,11.05,14.5)];EU=[(-b,-a,c,d) for a,b,c,d in UW][::-1]
    B(X1+.02,17.0,EY-.02,WY1,-.02,.36,m.podium);B(X1,17.0,UG-.02,UG+.52,-.02,.12,m.podium);wall('x',X1,17.0,UG,UG+.5,.12,3.12,ER,m.rust);arched('x',ER,1.98,UG,UG+.5,-1,m,m.rust);B(X1,17.0,UG-.10,UG+.60,3.12,3.22,m.trim);B(X1,17.0,UG-.14,UG+.64,3.22,3.40,m.trim);balus('x',5.95,16.75,UG+.22,3.40,m,urn=(1,2,3))
    for a,b in((15.9,16.98),(12.42,13.15),(8.95,9.68),(5.72,6.2)):lantern((a+b)/2,UG-.26,2.02,m,.8);B((a+b)/2-.03,(a+b)/2+.03,UG-.24,UG,1.96,2.0,m.black)
    wall('x',X1,17.0,EY,EY+.25,.36,3.12,ED,m.rust);arched('x',ED,2.1,EY,EY+.25,-1,m,m.rust,.15);[win('x',o,EY,-1,m,4,4) for o in ED]
    B(X1,17.0,EY,WY1,3.12,3.45,m.trim);B(X1,17.0,EY-.10,EY,3.18,3.36,m.trim);wall('x',X1,17.0,EY,EY+.25,3.45,6.32,EU,m.stone);[win('x',o,EY,-1,m,2,4) for o in EU];dress('x',EU,EY,-1,m,1)
    wall('x',X1,17.0,WY1-.25,WY1,.36,3.12,[(c-.6,c+.6,1.2,2.8) for c in(8.0,11.3,14.6)],m.rust);wall('x',X1,17.0,WY1-.25,WY1,3.45,6.32,[(c-.6,c+.6,3.9,5.8) for c in(8.0,11.3,14.6)],m.stone);[win('x',(c-.6,c+.6,a,b),WY1,1,m,2,3) for c in(8.0,11.3,14.6) for a,b in((1.2,2.8),(3.9,5.8))];dress('x',[(c-.6,c+.6,a,b) for c in(8.0,11.3,14.6) for a,b in((1.2,2.8),(3.9,5.8))],WY1,1,m,1)
    cornice(X1+.7,17.0,EY,WY1,6.32,m,(1,0,1,0));balus('x',7.0,16.65,EY-.02,6.90,m,urn=(1,2,3));balus('x',7.0,16.65,WY1+.02,6.90,m)
    for z0,z1,fl in((.36,3.1,m.floor),(F2,CW,m.floorb)):B(X1+.02,17.0,EY+.25,WY1-.25,z0-.03,z0+.03,fl);B(X1+.02,17.0,EY+.25,WY1-.25,z1,z1+.03,m.ceil);B(X1+.02,17.0,WY1-.30,WY1-.25,z0,z1,m.wall) if False else None;B(X1+.02,X1+.06,EY+.25,WY1-.25,z0,z1,m.wall);B(16.94,17.0,EY+.25,WY1-.25,z0,z1,m.wall);B(11.27,11.33,EY+.25,WY1-.25,z0,z1,m.wall)
    for ops,z0,h in((ED,.40,2.6),(EU,F2,2.62)):
        for o in ops:
            for a in(o[0]-.28,o[1]-.02):
                for i in range(4):B(a+i*.08,a+i*.08+.06,EY+.27,EY+.32,z0,z0+h,m.ivory)
    for x in(8.6,14.0):sofa(x,7.6,.39,2.6,0,m.ivory,m.noir);ring((x,6.7,2.35),.55,.022,m.glow);ring((x,6.7,F2+2.0),.55,.022,m.glow);B(x-1.3,x+1.3,8.2,8.6,F2,F2+2.0,m.cab,.01);[B(x-1.25,x+1.25,8.18,8.2,F2+.4+k*.45,F2+.415+k*.45,m.strip) for k in range(4)]
    # =============================================================== the forecourt: fountain, edge of the long pool, gates
    g('gd_f');fx,fy=FT
    lathe((fx,fy,0),[[(2.75,0),(2.75,.12)],[(2.75,.12),(2.55,.14),(2.50,.30),(2.62,.42)],[(2.62,.42),(2.72,.44),(2.72,.54)],[(2.72,.54),(2.30,.54)],[(2.30,.54),(2.30,.28)]],m.trim,56)
    lathe((fx,fy,0),[[(.60,.28),(.60,.42)],[(.60,.42),(.30,.52),(.22,.85),(.30,1.15),(.62,1.28),(1.22,1.44),(1.30,1.52)],[(1.30,1.52),(1.30,1.57)],[(1.30,1.57),(1.18,1.56),(.9,1.47),(.16,1.42)],[(.16,1.42),(.12,1.62),(.17,1.90),(.34,1.98),(.62,2.08),(.66,2.13)],[(.66,2.13),(.66,2.16),(.56,2.13),(.08,2.06)],[(.08,2.06),(.06,2.22),(.12,2.36),(.02,2.50)]],m.trim,40)
    x0,x1,y0,y1=BASIN
    for a in((x0-.45,x1+.45,y0-.45,y0),(x0-.45,x1+.45,y1,y1+.45),(x0-.45,x0,y0,y1),(x1,x1+.45,y0,y1)):B(*a,-.02,.16,m.trim)
    for y in(y0+.3,(y0+y1)/2,y1-.3):[vase((s*(x1+1.35),y,.42),m,1.5) or B(s*(x1+1.35)-.34,s*(x1+1.35)+.34,y-.34,y+.34,0,.42,m.trim) for s in(-1,1)]
    for s in(-1,1):
        x=s*4.6;B(x-.65,x+.65,GATE-.65,GATE+.65,0,.45,m.trim);B(x-.52,x+.52,GATE-.52,GATE+.52,.45,3.3,m.rust);B(x-.66,x+.66,GATE-.66,GATE+.66,3.3,3.44,m.trim);B(x-.78,x+.78,GATE-.78,GATE+.78,3.44,3.62,m.trim);lantern(x,GATE,3.72,m,1.7)
        for i in range(7):
            a,b=sorted((s*(5.12+i*5.0),s*(5.12+i*5.0+4.5)));B(a,b,GATE-.2,GATE+.2,0,.55,m.trim);B(a,b,GATE-.02,GATE+.02,.75,.80,m.black);B(a,b,GATE-.02,GATE+.02,1.95,2.0,m.black);c=s*(5.12+i*5.0+4.75);B(c-.27,c+.27,GATE-.27,GATE+.27,0,2.3,m.rust);B(c-.36,c+.36,GATE-.36,GATE+.36,2.3,2.44,m.trim);n=20
            for k in range(n+1):x=a+.1+(b-a-.2)*k/n;B(x-.013,x+.013,GATE-.013,GATE+.013,.55,2.2,m.black)
    for y in(-20.5,-29,-37.5,-46):
        for s in(-1,1):x=s*13.4;B(x-.13,x+.13,y-.13,y+.13,0,.5,m.black);C((x,y,1.7),.045,2.6,m.black,v=10);lantern(x,y,3.0,m,1.15)
    # =============================================================== ground
    g('ground');bpy.ops.mesh.primitive_plane_add(size=GS,location=(GX,GY,0));o=bpy.context.object;o.data.materials.append(mat('lawn',(.05,.062,.045),0,1));put(o)
    # stand-ins for live equipment, planting and cars, only there to cast baked shadow
    px=mat('px',(.42,.42,.43),0,.6);hg=mat('hg',(.03,.045,.03),0,1);cr=mat('cr',(.02,.02,.02),0,.4)
    for a in((7.0,8.1,1.95,3.05,.12,1.3,px),(3.02,3.6,4.2,5.0,F0,-.75,px),(4.6,5.2,5.9,6.5,F0,F0+1.6,px)):PROXY.append(box((a[0]+a[1])/2,(a[2]+a[3])/2,a[4],a[1]-a[0],a[3]-a[2],a[5]-a[4],a[6]))
    for x,y,r,h in TREES:PROXY.append(cyl((x,y,h*.55),r*.8,h*.85,hg,'z',12))
    import car
    for k,x,y,h,z in [('suv',x,y,h,.04) for x,y,h in CARS]+[(k,x,y,h,.125) for k,x,y,h in INSIDE]:PROXY.append(car.proxy(k,(x,y,z),math.radians(h),cr))
    # =============================================================== light
    A('f1',(3.2,3.4,C1-.06),(3.2,3.4,0),3.6,4.6,105,W);A('f1',(-3.6,3.6,C1-.06),(-3.6,3.6,0),3.0,4.6,95,W2);A('f1',(-.4,2.2,C1-.06),(-.4,2.2,0),1.2,2.4,32,W)
    A('f1',(3.2,6.3,C1-.08),(3.2,7.0,1.6),1.6,.08,40,W2);A('f1',(3.2,6.7,F1+.6),(3.2,5,F1+.3),.8,.4,10,W)
    for x in(-4.3,-3.55,-2.8):A('f1',(x,4.0,C1-.9),(x,4.0,0),.2,.2,13,W)
    A('f1',(5.0,5.45,F1+1.05),(5.0,5.45,3),.2,.2,5,W);A('f1',(5.0,5.45,F1+.7),(5.0,5.45,0),.2,.2,4,W)
    A('f2',(3.2,3.6,C2-.06),(3.2,3.6,0),3.4,4.4,105,W);A('f2',(-3.8,3.6,C2-.06),(-3.8,3.6,0),2.6,4.4,88,W);A('f2',(-.65,2.0,C2-.06),(-.65,2.0,0),1.8,2.6,56,W2);A('f2',(-.2,5.8,C2-.06),(-.2,5.8,0),1.2,2.0,24,W)
    for x,y in((1.72,7.18),(4.78,7.18),(-3.83,7.18)):A('f2',(x,y-.05,F2+1.0),(x,y+.05,6),.2,.2,5,W);A('f2',(x,y-.1,F2+.68),(x,y-.1,0),.2,.2,3.5,W)
    for x in(-3.4,0,3.4):A('at',(x,2.2,TOP-.5),(x,2.6,6),2.6,.4,85,W);A('at',(x,5.6,TOP-.5),(x,5.4,6),2.6,.4,60,W)
    A('bs',(-3.1,3.6,C0-.16),(-3.1,3.6,-3),3.6,4.0,70,W2);A('bs',(3.2,5.9,C0-.12),(3.2,5.6,-3),2.4,.5,40,(.95,.97,1));A('bs',(3.0,1.7,C0-.12),(3.2,3.8,-2),2.8,.5,52,(.95,.97,1))
    # rooms of the wing, the pavilions and the east wing
    for x in(-14.3,-11.0,-7.7):A('w1',(x,4.9,3.04),(x,4.9,0),2.6,5.6,95,W2)
    A('w1',(P1+.4,5.1,2.0),(-13,5.1,1.2),.2,3.2,20,W2)
    A('w2',(-9.9,3.6,CW-.05),(-9.9,3.6,0),6.0,6.6,150,W);A('w2',(-15.4,3.6,CW-.05),(-15.4,3.6,0),2.4,6.6,70,W);A('w2',(-6.6,5.5,CW-.2),(-5.9,5.5,F2+1),.1,3.6,22,W2)
    MIR[0]=True;A('p',(-21.5,-3.4,3.04),(-21.5,-3.4,0),5.6,6.0,150,W);A('p',(-21.5,5.2,3.04),(-21.5,5.2,0),5.6,5.6,150,W);A('p',(-21.5,-3.4,CW-.05),(-21.5,-3.4,0),5.6,6.0,150,W);A('p',(-21.5,5.0,CW-.05),(-21.5,5.0,0),5.6,5.8,140,W);MIR[0]=False
    for x in(8.6,14.0):A('e',(x,6.7,3.04),(x,6.7,0),4.2,3.0,95,W);A('e',(x,6.7,CW-.05),(x,6.7,0),4.2,3.0,95,W)
    # outside: under the arcades, in the portico, washes up the white walls, round the water, along the drive
    U=lambda x,y,tx,ty,e=26,h=5.5,sp=85:A('out',(x,y,.16),(tx,ty,h),.22,.22,e,W2,sp)
    for o in AR:
        c=(o[0]+o[1])/2;A('out',(c,.25,3.05),(c,.25,0),.5,.5,26,W,150);A('out',(-c,1.4,3.05),(-c,1.4,0),.5,.5,16,W,150)
    for x in(-16.45,-12.78,-9.32,-6.1):U(x,-1.75,x,-.75);U(-x,-1.75,-x,-.75,16,3.2)
    for x in(-15.25,-13.80,-11.77,-10.33,-8.30,-6.85):A('out',(x,-1.35,3.62),(x,-.85,6),.5,.12,5,W2,120);A('out',(-x,3.95,3.62),(-x,4.45,6),.5,.12,5,W2,120)
    for x in(6.6,9.3,12.8,16.2):U(x,3.6,x,4.5,20)
    for i in range(5):x=-4.32+i*2.16;A('out',(x,-1.75,6.38),(x,-1.75,0),.35,.35,34,W,140)
    for i in range(6):x=-5.4+i*2.16;U(x,-4.02,x,-3.3,13,6.5,60);U(x+.52,-2.6,x,-3.4,6,6,70)
    A('out',(0,-5.5,6.2),(0,-3.6,8.1),9.0,.1,40,W2,110);A('out',(-.4,-2.0,4.75),(-.4,-2,0),.3,.3,22,W)
    for x in(-1.66,.60):A('out',(x,-.5,2.0),(x,-1.8,1.4),.14,.2,5,W)
    A('out',(0,-5.15,.18),(0,-6.6,0),12.4,.04,8,W2);A('out',(0,-4.68,.28),(0,-5.8,.1),12.4,.04,6,W2)
    for y in(1.2,3.9,6.6):U(6.55,y,5.75,y,14)
    for x in(-22.0,-14.0,-9.2,-4.0,.6,4.6,9.4,14.0):U(x,11.2 if abs(x)>5.7 else 9.6,x,9.1 if abs(x)>5.7 else 7.7,20)
    MIR[0]=True
    for x in(-25.55,-22.95,-20.05,-17.45):U(x,PY-.95,x,PY+.05,28)
    for y in(-7.4,-4.7,-1.7):U(WX+.95,y,WX-.05,y,24)
    for y in(-7.4,-4.65,-1.55,1.55,4.65,7.6):U(PX-.95,y,PX+.05,y,22)
    for x in(-24.3,-21.5,-18.7):A('out',(x,PY-.45,3.62),(x,PY+.05,6),.5,.12,5,W2,120)
    A('out',(-21.5,PY-.5,3.3),(-21.5,PY-.4,0),1.6,.4,12,W,140);A('out',(-21.5,PY-2.4,6.3),(-21.5,PY+1.2,8.2),4.0,.1,16,W2,110);MIR[0]=False
    for a in range(10):q=2*math.pi*a/10;A('out',(fx+1.9*math.cos(q),fy+1.9*math.sin(q),.36),(fx+.3*math.cos(q),fy+.3*math.sin(q),2.0),.2,.2,7,W2,120)
    for s_ in(-1,1):
        A('out',(s_*(BASIN[1]+.55),(BASIN[2]+BASIN[3])/2,.10),(s_*(BASIN[1]+2),(BASIN[2]+BASIN[3])/2,0),.05,17,16,W2)
        for y in(-20.5,-29,-37.5,-46):A('out',(s_*13.4,y,2.95),(s_*13.4,y,0),.4,.4,30,W,170)
        A('out',(s_*4.6,GATE,3.7),(s_*4.6,GATE,0),1.2,1.2,26,W,175)
        for i in range(0,7,2):c=s_*(5.12+i*5.0+4.75);U(c,GATE+.9,c,GATE,8,3)
    for x,y,r,h in TREES:A('out',(x*.985,y-r-.45,.15),(x,y,h*.75),.2,.2,9,W2,80)
    A('moon',(-46,-60,46),(0,-4,2),34,24,24000,(.80,.87,1));A('moon',(48,-34,30),(4,0,3),16,14,6500,(.72,.83,1));A('moon',(-4,50,32),(0,6,3),30,18,8000,(.72,.83,1))
    sky([(-.05,(.022,.026,.034)),(0,(.30,.30,.32)),(.06,(.24,.27,.33)),(.28,(.085,.12,.20)),(1,(.018,.034,.075))],.6)
    return m
GS,GX,GY=128.,0.,-16.  # side and centre of the baked ground square
TREES=[(s*x,y,r,h) for s in(-1,1) for x,y,r,h in((5.5,-24.6,.50,2.1),(5.5,-33.4,.50,2.1),(5.5,-42.2,.50,2.1),(15.7,-9.4,.60,4.6),(27.8,-9.6,.80,7.2),(30.8,-5.0,.85,8.4),(31.2,1.5,.85,7.8),(31.0,8.,.85,8.6))]
def hide(cut):
    for k in cut:
        for o in GROUP.get(k,[]):o.hide_render=True
def glass():
    gm=mat('gls',(1,1,1),0,.02,trans=1);gm.node_tree.nodes['Principled BSDF'].inputs['IOR'].default_value=1.08
    for ax,(a0,a1,z0,z1),t,w in GLASS:
        o=box((a0+a1)/2,t,z0,a1-a0,.006,z1-z0,gm) if ax=='x' else box(t,(a0+a1)/2,z0,.006,a1-a0,z1-z0,gm);o.visible_shadow=False;o.visible_diffuse=False
VIEWS={'home':((0,-49,3.2),(0,0,5.2),26),'front':((0,-62,9),(0,-4,4),30),'air':((-34,-52,26),(0,-8,2),32),'back':((-30,44,14),(0,4,4),30),'left':((-56,-22,9),(-14,0,4),32),'side':((20,-13,2.6),(6,2.8,3.6),28),'court':((-13,-24,1.7),(-2,-3,4.2),28),'porch':((9,-17,2.0),(-1,-1,4.0),30),'pav':((-10,-24,2.4),(-21,-6,4.6),32),
 'cut':((-6,-42,7),(-6,3.5,3.2),30),'living':((2.6,-.2,2.0),(3.4,6,1.35),22),'attic':((3,1.5,7.6),(-1,5,7.6),20),'gallery':((-6.4,1.8,1.7),(-14,6,1.1),20),'upper':((-13.6,-.4,5.3),(-7,6,4.4),20),'dining':((-18,-7,2.0),(-24,0,1.4),20),'salon':((-18,-7,5.3),(-24,0,4.6),20),'gate':((9,-66,2.2),(-2,-20,4),30),'fountain':((5,-21,1.8),(-.5,-13,1.8),30)}
IN_=('f1','f2','at','bs','w1','w2','p','e')
ATLAS={'ext':['ext','x_f','x_b','x_r','gd_f'],'pav':['pv','pi','ea'],'in1':['f1','f1_f','f1_b','f1_r','bs','bs_f','bs_b','bs_r'],'in2':['f2','f2_f','f2_b','f2_r','at','at_f','at_b','at_r'],'in3':['w1','w1_f','w1_b','w2','w2_f','w2_b'],'ground':['ground']}
CH={'ext':(('moon','sky'),('out',),IN_),'pav':(('moon','sky'),('out',),IN_),'ground':(('moon','sky'),('out',),IN_),'in1':(('f1',),('bs',),('moon','sky','out','w1','w2')),'in2':(('f2',),('at',),('moon','sky','out','w1','w2')),'in3':(('w1',),('w2',),('moon','sky','out','f1','f2'))}
def prepare():
    """join each group, drop faces nobody can ever see, unwrap one atlas per zone"""
    from mathutils.bvhtree import BVHTree
    from mathutils import Vector
    J={}
    for k,L in GROUP.items():
        bpy.ops.object.select_all(action='DESELECT')
        for o in L:o.select_set(True)
        bpy.context.view_layer.objects.active=L[0];bpy.ops.object.convert(target='MESH');bpy.ops.object.make_single_user(object=True,obdata=True)
        if len(L)>1:bpy.ops.object.join()
        o=bpy.context.object;o.name=o.data.name=k;bpy.ops.object.transform_apply(location=True,rotation=True,scale=True);J[k]=o
    for k in('pv','pi'):  # the east pavilion: seen by the light, never baked
        o=J[k].copy();bpy.context.collection.objects.link(o);o.scale=(-1,1,1);o.name=k+'.east';PROXY.append(o)
    def tree(ks):
        V=[];F=[]
        for k in ks:
            me=J[k].data;n=len(V);V+=[v.co.copy() for v in me.vertices];F+=[tuple(n+i for i in p.vertices) for p in me.polygons]
        return BVHTree.FromPolygons(V,F,epsilon=0)
    perm=tree([k for k in J if not who(k) and k!='ground']);full=tree([k for k in J if k!='ground']);random.seed(1)
    dirs=[Vector((random.gauss(0,1),random.gauss(0,1),random.gauss(0,1))).normalized() for _ in range(40)];tot=cut=0
    for k,o in J.items():
        if k=='ground':continue
        bv=full if who(k) else perm;me=o.data;dead=[]
        for p in me.polygons:
            c=p.center;n=p.normal;pts=[c]+[c.lerp(me.vertices[i].co,t) for i in p.vertices for t in(.5,.93)];seen=False
            for q in pts:
                q=q+n*.003
                for d in dirs:
                    if d.dot(n)<.15:continue
                    h=bv.ray_cast(q,d,90)
                    if h[0] is None or(h[1].dot(d)<0 and h[3]>.045):seen=True;break
                if seen:break
            if not seen:dead.append(p.index)
        tot+=len(me.polygons);cut+=len(dead);import bmesh;b=bmesh.new();b.from_mesh(me);b.faces.ensure_lookup_table();bmesh.ops.delete(b,geom=[b.faces[i] for i in dead],context='FACES');b.to_mesh(me);b.free()
    print('FACES',tot,'hidden removed',cut)
    for a,ks in ATLAS.items():
        bpy.ops.object.select_all(action='DESELECT')
        for k in ks:
            o=J[k];o.select_set(True)
            while o.data.uv_layers:o.data.uv_layers.remove(o.data.uv_layers[0])
            o.data.uv_layers.new(name='L')
        bpy.context.view_layer.objects.active=J[ks[0]]
        if a=='ground':
            me=J['ground'].data
            for l in me.loops:v=me.vertices[l.vertex_index].co;me.uv_layers[0].data[l.index].uv=((v.x-GX)/GS+.5,(v.y-GY)/GS+.5)
            continue
        unwrap(J,ks,None)
    return J
def unwrap(J,ks,dark):
    for k in ks:
        me=J[k].data;me.polygons.foreach_set('select',[not(dark and i in dark[k]) for i in range(len(me.polygons))]);me.update()
        if dark:
            for i in dark[k]:
                for l in me.polygons[i].loop_indices:me.uv_layers[0].data[l].uv=(.0002,.0002)
    bpy.context.tool_settings.mesh_select_mode=(False,False,True);bpy.ops.object.mode_set(mode='EDIT')
    if not dark:bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.select_all(action='SELECT');bpy.ops.uv.smart_project(angle_limit=math.radians(60),island_margin=.0012,scale_to_bounds=False)
    bpy.ops.uv.select_all(action='SELECT');bpy.ops.uv.average_islands_scale();bpy.ops.uv.pack_islands(rotate=True,margin=.0012,margin_method='FRACTION',shape_method='AABB');bpy.ops.object.mode_set(mode='OBJECT')
def lit(J):
    """quick bake with every light on, then give all the texture space to faces that are lit"""
    import numpy as np
    from scipy.ndimage import distance_transform_edt as edt;bake(J,{a:1024 for a in ATLAS},4,[a for a in ATLAS if a!='ground'],probe=True)
    for a in[a for a in ATLAS if a!='ground']:
        x=np.load(f'{D}/out/probe_{a}.npy').max(2);q,(iy,ix)=edt(x<1e-5,return_indices=True);x=np.where(q<=1.5,x[iy,ix],0);n=x.shape[0];dark={};t=0
        for k in ATLAS[a]:
            me=J[k].data;uv=me.uv_layers[0].data;dark[k]=set()
            for p in me.polygons:
                q=[uv[l].uv for l in p.loop_indices];cx=sum(u[0] for u in q)/len(q);cy=sum(u[1] for u in q)/len(q);m=0
                for u in [(cx,cy)]+[(cx+(u[0]-cx)*f,cy+(u[1]-cy)*f) for u in q for f in(.45,.9)]:
                    i=min(n-1,max(0,int((1-u[1])*n)));j=min(n-1,max(0,int(u[0]*n)));m=max(m,x[i,j])
                if m<2e-4 or me.materials[p.material_index].name in('roof',):dark[k].add(p.index)  # roof tops need no detail
            t+=len(dark[k])
        bpy.ops.object.select_all(action='DESELECT')
        for k in ATLAS[a]:J[k].select_set(True)
        bpy.context.view_layer.objects.active=J[ATLAS[a][0]];unwrap(J,ATLAS[a],dark);print('DARK',a,t,flush=True)
def bake(J,sizes,spp,only=None,probe=False):
    import numpy as np,time
    s=bpy.context.scene;s.cycles.samples=spp;s.cycles.max_bounces=7;s.cycles.diffuse_bounces=6;s.cycles.caustics_reflective=False;s.cycles.caustics_refractive=False;s.cycles.sample_clamp_indirect=4;s.render.bake.use_selected_to_active=False;s.render.bake.margin=0
    bg=bpy.context.scene.world.node_tree.nodes['Background'];ws=bg.inputs[1].default_value
    for M in bpy.data.materials:
        if M.use_nodes and 'Principled BSDF' in M.node_tree.nodes:M.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value=0
    for a,ks in ATLAS.items():
        if only and a not in only:continue
        n=sizes[a];im=bpy.data.images.new('bk_'+a,n,n,alpha=False,float_buffer=True);im.colorspace_settings.name='Non-Color'
        bpy.ops.object.select_all(action='DESELECT')
        for k in ks:
            J[k].select_set(True)
            for sl in J[k].material_slots:
                t=sl.material.node_tree;x=t.nodes.get('BK') or t.nodes.new('ShaderNodeTexImage');x.name='BK';x.image=im;t.nodes.active=x
        bpy.context.view_layer.objects.active=J[ks[0]]
        for c,gs in enumerate(((*LIGHTS,'sky'),) if probe else CH[a]):
            for k,L in LIGHTS.items():
                for o in L:o.hide_render=k not in gs
            bg.inputs[1].default_value=ws if 'sky' in gs else 0;t0=time.time()
            bpy.ops.object.bake(type='DIFFUSE',pass_filter={'DIRECT','INDIRECT'},use_clear=True,margin=0)
            px=np.empty(n*n*4,dtype=np.float32);im.pixels.foreach_get(px);np.save(f'{D}/out/probe_{a}.npy' if probe else f'{D}/out/bake_{a}_{c}.npy',px.reshape(n,n,4)[::-1,:,:3].astype(np.float16));print('BAKED',a,c,round(time.time()-t0),'s',flush=True)
def export(J):
    """positions as int16 millimetres-ish, normals int8, lightmap uv uint16, gzip: header json + arrays"""
    import numpy as np,json,gzip
    SC=32767/60.;parts=[];blob=b''
    for k,o in J.items():
        if k=='ground':continue
        me=o.data;me.calc_loop_triangles();co=np.empty(len(me.vertices)*3,np.float32);me.vertices.foreach_get('co',co);co=co.reshape(-1,3);nl=len(me.loops)
        no=np.array([c.vector[:] for c in me.corner_normals],np.float32);uv=np.empty(nl*2,np.float32);me.uv_layers[0].data.foreach_get('uv',uv);uv=uv.reshape(-1,2);vi=np.empty(nl,np.int32);me.loops.foreach_get('vertex_index',vi)
        by={}
        for t in me.loop_triangles:by.setdefault(t.material_index,[]).append(t.loops[:])
        for mi,T in sorted(by.items()):
            L=np.array(T,np.int32).ravel();c=co[vi[L]];n=no[L];u=uv[L]
            rec=np.concatenate([np.round(np.stack([c[:,0],c[:,2],-c[:,1]],1)*SC),np.round(np.stack([n[:,0],n[:,2],-n[:,1]],1)*127),np.round(np.clip(u,0,1)*65535)],1).astype(np.int32)
            un,first,inv=np.unique(rec,axis=0,return_index=True,return_inverse=True);inv=inv.ravel();order=np.argsort(first);rank=np.empty_like(order);rank[order]=np.arange(len(order));un=un[order];ix=rank[inv]
            pos=un[:,:3].astype(np.int16);nn=np.zeros((len(un),4),np.int8);nn[:,:3]=un[:,3:6];uu=un[:,6:8].astype(np.uint16);assert len(un)<65536
            dp=np.diff(pos,axis=0,prepend=np.zeros((1,3),np.int16)).astype(np.int16);du=np.diff(uu.astype(np.int32),axis=0,prepend=np.zeros((1,2),np.int32)).astype(np.int16);di=np.diff(ix,prepend=0).astype(np.int16)
            parts.append([k,o.material_slots[mi].material.name,len(un),len(ix)]);blob+=dp.T.tobytes()+du.T.tobytes()+di.tobytes()+nn.T.tobytes()
    h=json.dumps({'s':1/SC,'p':parts}).encode();h+=b' '*(-(len(h)+4)%4);raw=len(h).to_bytes(4,'little')+h+blob
    open(D+'/out/house.bin','wb').write(gzip.compress(raw,9,mtime=0));print('EXPORT',len(parts),'parts',sum(p[2] for p in parts),'verts',sum(p[3] for p in parts)//3,'tris',os.path.getsize(D+'/out/house.bin')//1024,'KB gz')
    open(D+'/out/glass.json','w').write(json.dumps([[ax,[round(v,3) for v in o],round(t,3),w] for ax,o,t,w in GLASS]))
if __name__=='__main__':
    if sys.argv[1]=='bake':
        z,sp=int(sys.argv[2]),int(sys.argv[3]);only=sys.argv[4].split(',') if len(sys.argv)>4 else None
        reset();build();J=prepare();lit(J)
        if not only or 'export' in only:export(J)
        bake(J,{'ext':z,'pav':z,'in1':z*3//4,'in2':z*3//4,'in3':z*3//4,'ground':z},sp,only)
    if sys.argv[1]=='preview':
        v,w,h,s=sys.argv[2],*map(int,sys.argv[3:6]);reset();build();glass()
        for k,L in GROUP.items():
            bpy.ops.object.select_all(action='DESELECT');[o.select_set(True) for o in L];bpy.context.view_layer.objects.active=L[0];bpy.ops.object.convert(target='MESH');bpy.ops.object.make_single_user(object=True,obdata=True)
            if len(L)>1:bpy.ops.object.join()
            o=bpy.context.object;bpy.ops.object.transform_apply(location=True,rotation=True,scale=True);GROUP[k]=[o]
            if k in('pv','pi'):q=o.copy();bpy.context.collection.objects.link(q);q.scale=(-1,1,1);L=GROUP[k]=[o,q]
        if len(sys.argv)>6:hide([k for k in GROUP if who(k) in(1,5,6)]+['ground']);[setattr(o,'hide_render',True) for o in PROXY if o.location.y<0]
        [cam(*VIEWS[q]) and render('v_'+q,w,h,s,.35) for q in v.split(',')]
        print('POLYS',{k:sum(len(o.data.polygons) for o in L) for k,L in GROUP.items()})
