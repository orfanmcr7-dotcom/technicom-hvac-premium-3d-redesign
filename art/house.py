"""A black and white modern mansion. The tower holds the rooms and all the equipment: basement, two floors, attic.
   The wing beside it holds a car gallery, a lounge and three upper rooms.
   python house.py preview <view> <w> <h> <spp> [cut]      python house.py bake <size> <spp> [atlas,...]
   Axes: x right, y back (front face of the tower at y=0), z up, ground at z=0. In three.js that is (x, z, -y).
   Groups ending in _f _r _b _l are the outside walls that can open: front, right, back, left."""
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from lib import *
GROUP={};CUR=['ext'];LIGHTS={};PROXY=[];WHO={'f':1,'r':2,'b':3,'l':4}
who=lambda k:WHO.get(k.split('_')[1],0) if '_' in k else 0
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
GLASS=[]
def A(grp,p,to,w,h,e,c=(1,1,1),spread=180):o=area(p,to,w,h,e,c,spread);LIGHTS.setdefault(grp,[]).append(o);return o
W=(1,.91,.80);W2=(1,.95,.88)
X0,X1,Y1=-5.7,5.7,7.6;F0,F1,F2,AT=-2.55,.40,3.50,6.25;C0,C1,C2=-.15,3.10,6.05;TOP=9.15
G0,U0=-24.0,-29.5;WY0,WY1=1.3,9.0;UY0,UG=-1.6,-.9;CW=6.25  # wing: ground floor from G0, upper floor from U0, glass line UG
CARS=[(-3.6,-9.6,-9),(-8.3,-8.7,-9),(-13.0,-7.8,-9)];INSIDE=[('suv',-7.55,5.1,0),('gt',-11.0,4.9,0),('gt',-14.45,4.9,0)]  # x, y, heading

def materials():
    d=dict(stucco=((.80,.80,.80),.8),trim=((.82,.82,.82),.6),marble=((.028,.028,.03),.25),slat=((.022,.022,.024),.5),metal=((.02,.02,.022),.4),podium=((.62,.62,.62),.5),soffit=((.03,.03,.032),.6),roof=((.05,.05,.052),.9),black=((.018,.018,.02),.5),door=((.02,.02,.022),.3),
        wall=((.80,.80,.80),.85),wallb=((.055,.055,.06),.8),ceil=((.86,.86,.86),.9),floor=((.66,.66,.66),.3),floorb=((.045,.045,.047),.4),epoxy=((.10,.10,.105),.2),ebony=((.03,.03,.032),.4),sofa=((.62,.62,.62),.9),noir=((.028,.028,.03),.9),ivory=((.76,.76,.76),.9),rug=((.62,.62,.62),1),cab=((.03,.03,.033),.4),
        quartz=((.80,.80,.80),.3),steelp=((.5,.5,.51),.4),tile=((.76,.76,.76),.35),tilef=((.05,.05,.053),.4),white=((.85,.85,.85),.3),leaf=((.045,.075,.05),.7),chrome=((.55,.55,.56),.3),block=((.56,.56,.56),.9),slab=((.31,.31,.31),.8),insul=((.60,.60,.60),1),rafter=((.035,.035,.037),.8),carton=((.50,.50,.50),.9),ply=((.72,.72,.72),.85),paper=((.82,.82,.82),.9),ember=((.02,.02,.02),.9),mirror=((.6,.62,.64),.1))
    M={k:mat(k,c,0,r) for k,(c,r) in d.items()}
    for k,c,e in(('shade',(1,.92,.80),3),('strip',(1,.95,.88),7),('glow',(1,.92,.80),6),('fire',(1,.80,.58),7),('dim',(1,.92,.82),1.1)):M[k]=mat(k,(1,1,1),0,.6,c,e)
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
    # =============================================================== tower: what stays
    g('ext')
    B(X0,X1+.02,.0,Y1+.02,-.02,.36,m.marble)
    B(X0,X0+.12,0,Y1,.36,6.3,m.stucco);B(X0,X0+.12,0,Y1,6.3,TOP,m.slat)
    B(X0-.9,X1+1.2,-1.9,Y1+.9,TOP,TOP+.34,m.trim);B(X0-.86,X1+1.16,-1.86,Y1+.86,TOP-.03,TOP,m.soffit);B(X0-.75,X1+1.05,-1.75,Y1+.75,TOP+.34,TOP+.36,m.roof)
    for a,b in(((X0-.6,-1.6),(X1+.9,-1.6)),((X1+.9,-1.6),(X1+.9,Y1+.6)),((X1+.9,Y1+.6),(X0-.6,Y1+.6))):bar(a,b,TOP-.03,.05,.012,m.strip)
    B(6.75,8.35,1.7,3.3,-.05,.12,m.podium)
    B(-1.6,.8,Y1,Y1+2.6,.0,.34,m.podium);B(-1.6,.8,Y1+2.6,Y1+2.95,.0,.17,m.podium)
    C((X1+.03,6.95,1.1),.09,.12,m.steelp,'x',20)
    # =============================================================== tower: walls that open
    LW=[(.5,1.9,.45,2.95),(5.3,6.4,.45,2.95)];RF2=[(2.8,6.2,3.62,5.95)];RF3=[(3.3,6.8,7.35,8.7)]
    g('x_r')
    for z0,z1,o,mm in((.36,3.3,LW,m.stucco),(3.3,AT,RF2,m.stucco),(AT,TOP,RF3,m.slat)):wall('y',.0,Y1,X1-.12,X1,z0,z1,o,mm)
    for o in LW:win('y',o,X1,1,m,1 if o[1]-o[0]<1.2 else 2,1)
    win('y',RF2[0],X1,1,m,3,1);win('y',RF3[0],X1,1,m,4,1);B(X1,X1+.1,-.0,Y1,6.1,6.4,m.trim)
    g('x_b')
    BK1=[(-4.5,-2.7,1.5,2.65),(1.58,2.12,1.2,2.5),(4.65,5.25,1.2,2.5)];BK2=[(-4.7,-3.1,4.25,5.65),(-1.0,-.3,4.7,5.6),(2.1,4.3,4.25,5.65)];BD=(-1.0,.2,.4,2.75);BK3=[(-4.8,-.6,7.35,8.7),(.6,4.8,7.35,8.7)]
    wall('x',X0,X1,Y1-.12,Y1,.36,3.3,BK1+[BD],m.stucco);wall('x',X0,X1,Y1-.12,Y1,3.3,AT,BK2,m.stucco);wall('x',X0,X1,Y1-.12,Y1,AT,TOP,BK3,m.slat)
    for o in BK1+BK2:win('x',o,Y1,1,m,1 if o[1]-o[0]<1 else 2,1)
    win('x',BD,Y1,1,m,2,1);[win('x',o,Y1,1,m,5,1) for o in BK3];B(X0,X1+.1,Y1,Y1+.1,6.1,6.4,m.trim)
    g('x_f');bx0,bx1,by=.9,5.5,-.6;V0=bx0-.28
    B(X0-.0,X1+.02,-.02,.16,-.0,.36,m.marble)
    K=(-5.2,-2.0,.45,2.95);SL=[(-1.38,-1.03,.4,2.95),(.23,.56,.4,2.95)];DR=(-.95,.15,.4,2.95);U2=[(-5.2,-2.4,3.62,5.95),(-1.5,.2,5.0,5.8)];A3=[(-5.0,-.4,7.35,8.7),(.4,5.0,7.35,8.7)]
    wall('x',X0,bx0,0,.12,.36,3.3,[K,DR]+SL,m.marble);wall('x',X0,bx0,0,.12,3.3,AT,U2,m.stucco);wall('x',bx1,X1,0,.12,.36,AT,[],m.stucco);wall('x',X0,X1,0,.12,AT,TOP,A3,m.slat)
    win('x',K,0,-1,m,3,1);[win('x',o,0,-1,m,1,1) for o in SL];win('x',U2[0],0,-1,m,3,1);win('x',U2[1],0,-1,m,2,1);[win('x',o,0,-1,m,5,1) for o in A3]
    B(-.93,.13,.02,.07,.4,2.94,m.door);[B(-.93,.13,.012,.02,.62+i*.29,.632+i*.29,m.black) for i in range(8)];B(-.02,.02,-.07,-.03,.95,2.35,m.chrome)
    for x in(-1.56,.72):B(x-.03,x+.03,-.05,0,1.3,2.6,m.glow)
    B(bx0,bx1,by-.02,.0,-.02,.36,m.marble);L1=(1.1,5.3,.45,2.98);M2=(1.1,5.3,3.62,5.95)
    wall('x',bx0,bx1,by,by+.12,.36,3.3,[L1],m.metal);wall('x',bx0,bx1,by,by+.12,3.3,6.15,[M2],m.metal);win('x',L1,by,-1,m,4,1);win('x',M2,by,-1,m,4,1)
    for x in(bx0,bx1-.12):B(x,x+.12,by+.12,.0,.36,6.15,m.stucco)
    # white portal round the two-storey window
    B(V0,bx0,-1.25,0,.34,6.55,m.trim);B(bx1,bx1+.28,-1.25,0,.34,6.55,m.trim);B(bx0,bx1,-1.25,0,6.12,6.55,m.trim);B(bx0+.1,bx1-.1,-1.1,-1.05,6.105,6.12,m.strip);B(X0,V0,-.1,0,6.1,6.4,m.trim)
    # terrace, steps, entrance canopy that is also a balcony
    B(X0-.3,6.1,-3.4,-.02,0,.34,m.podium)
    for i in range(2):y=-3.4-.45*i;B(-5.4,.4,y-.45,y,0,.34-.115*(i+1),m.podium)
    for i in range(3):y=-3.4-.45*i;B(-5.38,.38,y-.008,y-.001,.34-.115*i-.045,.34-.115*i-.02,m.strip)
    B(X0-.0,V0,-2.9,0,3.06,3.40,m.trim);B(X0+.04,V0-.04,-2.86,-.0,3.035,3.06,m.soffit)
    for x in(-4.9,-3.4,-1.9,-.4):C((x,-1.45,3.03),.06,.012,m.glow,v=16)
    for x in(-5.5,.18):B(x,x+.18,-2.72,-2.54,.34,3.04,m.black)
    B(X0,V0,-2.86,-2.82,4.36,4.40,m.black);GLASS.append(('x',(X0+.02,V0-.02,3.42,4.36),-2.84,1))
    B(1.0,5.7,-2.35,-1.75,.34,.72,m.black);B(-5.55,-2.0,-.55,-.15,.34,.62,m.black)
    B(-4.6,-3.0,-1.6,-1.1,.70,.76,m.ebony,.01);[B(x,x+.06,-1.58,-1.12,.34,.70,m.black) for x in(-4.55,-3.11)]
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

    # =============================================================== wing: shell
    g('ext');P1=-16.5;R1,R2=-14.0,-21.5
    B(G0,X0,WY0,WY1,-.02,.12,m.marble);B(U0,X0,UY0,WY1,3.12,3.5,m.trim);B(U0+.05,X0,UY0+.05,WY0,3.09,3.12,m.soffit);B(U0+.05,G0,WY0,WY1-.05,3.09,3.12,m.soffit)
    B(U0,X0,UY0,WY1,6.3,6.95,m.trim);B(U0+.12,X0,UY0+.12,WY1-.12,6.95,6.97,m.roof)
    B(U0+.35,X0-.3,-1.08,-1.02,3.078,3.09,m.strip);B(U0+.35,X0-.1,-1.2,-1.15,6.285,6.3,m.strip)
    for i in range(9):C((-28.4+i*2.65,.55,3.085),.055,.012,m.glow,v=14)
    B(-27.7,-27.25,2.2,8.2,0,3.1,m.marble);B(U0-.2,G0,WY0-1.4,WY1+.2,-.02,.10,m.podium)
    B(-9.0,-8.0,7.9,8.4,6.97,7.45,m.black)
    sofa(-25.6,6.6,.10,2.6,0,m.noir,m.ivory);sofa(-26.35,4.2,.10,1.5,1,m.noir,None,2) if False else None
    chair(-26.4,3.6,.10,2,m.noir);chair(-24.9,3.6,.10,2,m.noir);B(-26.3,-24.9,4.7,5.3,.10,.42,m.podium,.02);B(-26.1,-25.1,4.9,5.1,.42,.45,m.fire)
    # glass garage doors, lounge glass, the long glass front upstairs
    g('x_f');DD=[(-16.1,-12.95,.14,2.85),(-12.65,-9.45,.14,2.85),(-9.15,-6.0,.14,2.85)];LG=(G0+.25,-16.75,.42,2.98)
    wall('x',P1,X0,WY0,WY0+.14,.12,3.12,DD,m.marble);wall('x',G0,P1,WY0,WY0+.14,.12,3.12,[LG],m.marble);[win('x',o,WY0,-1,m,4,4) for o in DD];win('x',LG,WY0,-1,m,5,1)
    win('x',(U0+.25,X0,3.5,6.3),UG,-1,m,16,1);B(U0+.25,X0,UY0+.1,UG-.1,3.5,3.52,m.podium)
    B(U0+.25,X0,UY0+.02,UY0+.06,4.42,4.46,m.black);GLASS.append(('x',(U0+.27,X0-.02,3.52,4.42),UY0+.04,1))
    g('x_b');GB=[(-22.9,-18.0,.42,2.9),(-15.6,-12.6,1.7,2.85),(-11.4,-7.4,1.7,2.85)];UB=[(-28.7,-27.6,3.9,6.0),(-23.4,-22.3,3.9,6.0),(-12.8,-7.2,3.9,6.0)]
    wall('x',G0,X0,WY1-.14,WY1,.12,3.12,GB,m.marble);wall('x',U0,X0,WY1-.14,WY1,3.5,6.3,UB,m.stucco);[win('x',o,WY1,1,m,4,1) for o in GB];win('x',UB[0],WY1,1,m,1,1);win('x',UB[1],WY1,1,m,1,1);win('x',UB[2],WY1,1,m,5,1)
    g('x_l');GL=[(2.0,8.1,.42,2.95)];UL=[(.6,7.2,3.75,6.05)]
    wall('y',WY0,WY1,G0,G0+.14,.12,3.12,GL,m.marble);win('y',GL[0],G0,-1,m,5,1);wall('y',UY0,WY1,U0,U0+.25,3.5,6.3,UL,m.trim);win('y',UL[0],U0,-1,m,5,1)
    # ------------------------------------------------ ground floor: gallery for cars, lounge
    g('w1');xa=X0-.05;B(P1+.1,X0,WY0+.14,WY1-.14,.10,.125,m.epoxy);B(G0+.14,P1+.1,WY0+.14,WY1-.14,.12,.40,m.floor);B(G0+.14,X0,WY0+.14,WY1-.14,3.09,3.12,m.ceil);B(P1,P1+.12,WY0+.14,WY1-.14,.12,3.1,m.wallb);B(xa,X0,WY0+.14,WY1-.14,.12,3.1,m.wall)
    for x in(-15.2,-12.8,-10.4,-8.0):B(x-.03,x+.03,8.70,8.74,.4,2.9,m.strip) if x in(-12.8,) else None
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
    # lounge: two white sofas, black marble hearth, grand piano, rings of light
    yb=WY1-.14;B(-22.3,-18.3,yb-.45,yb,.40,3.1,m.marble) if False else None
    B(-17.0,P1,3.2,7.4,.40,3.1,m.marble);B(-17.03,-17.0,4.2,6.4,.80,1.14,m.ember);B(-17.05,-17.03,4.3,6.3,.84,.89,m.fire);B(-17.04,-17.0,4.35,6.25,1.5,2.65,m.black,.006)
    B(-22.3,-18.0,3.6,7.0,.40,.42,m.rug,.008);sofa(-20.1,6.75,.40,2.9,0,m.ivory,m.noir);sofa(-20.1,3.95,.40,2.9,2,m.ivory,m.noir);C((-20.45,5.35,.40+.32),.52,.06,m.ebony,v=36);C((-20.45,5.35,.40+.15),.3,.28,m.black,v=28);C((-19.5,5.15,.40+.24),.34,.05,m.quartz,v=32);C((-19.5,5.15,.40+.11),.2,.22,m.chrome,v=24)
    for i,(r,z) in enumerate(((.95,2.45),(.68,2.2),(.42,1.98))):
        ring((-20.1+.12*i,5.35,z),r,.022,m.glow)
        for k in range(3):a=k*2.1+i;C((-20.1+.12*i+r*math.cos(a),5.35+r*math.sin(a),(3.09+z)/2),.004,3.09-z,m.black,v=5)
    pc=(-22.55,2.75);out=[(-.75,-.72),(.75,-.72),(.75,.05),(.70,.42),(.52,.78),(.22,1.02),(-.10,1.12),(-.42,1.08),(-.66,.92),(-.75,.66)];plate([(pc[0]+x,pc[1]+y) for x,y in out],.40+.62,.40+.95,m.door);plate([(pc[0]+x*1.02,pc[1]+y*1.02) for x,y in out],.40+.95,.40+.975,m.door)
    B(pc[0]-.68,pc[0]+.68,pc[1]-.93,pc[1]-.70,.40+.60,.40+.71,m.door);B(pc[0]-.62,pc[0]+.62,pc[1]-.92,pc[1]-.76,.40+.71,.40+.725,m.white);[C((pc[0]+x,pc[1]+y,.40+.31),.045,.62,m.door,v=12) for x,y in((-.62,-.55),(.62,-.55),(-.05,.85))];B(pc[0]-.4,pc[0]+.4,pc[1]-1.5,pc[1]-1.15,.40+.40,.40+.5,m.noir,.03);[B(pc[0]+x,pc[0]+x+.04,pc[1]-1.45,pc[1]-1.2,.40,.80,m.black) for x in(-.36,.32)]
    B(-23.7,-23.2,8.0,8.6,.40,1.2,m.black);C((-23.45,8.3,1.35),.16,.3,m.chrome,v=24)
    for x,y in((-22.9,3.0),(-22.9,7.6),(-17.9,2.2),(-17.9,8.0),(-20.4,2.2),(-20.4,8.0)):C((x,y,3.087),.055,.01,m.strip,v=14)
    g('w1_f');wall('x',P1+.12,xa,WY0+.14,WY0+.17,.12,3.1,DD,m.wallb);wall('x',G0+.14,P1,WY0+.14,WY0+.17,.40,3.1,[LG],m.wall)
    g('w1_b');wall('x',P1+.12,xa,WY1-.17,WY1-.14,.12,3.1,GB[1:],m.wall);wall('x',G0+.14,P1,WY1-.17,WY1-.14,.40,3.1,GB[:1],m.wall)
    g('w1_l');wall('y',WY0+.17,WY1-.17,G0+.14,G0+.17,.40,3.1,GL,m.wall)
    # ------------------------------------------------ upper floor: suite, library, games lounge
    g('w2');z=F2;B(U0+.25,X0,UG+.1,WY1-.14,z-.02,z+.005,m.floorb);B(U0+.25,X0,UG+.1,WY1-.14,CW,CW+.05,m.ceil);B(xa,X0,UG+.1,WY1-.14,z,CW,m.wall)
    for x in(R1,R2):wall('y',UG+.12,WY1-.14,x-.06,x+.06,z,CW,[(.2,1.7,z,z+2.35)],m.wall)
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
    B(-20.6,-14.9,8.5,8.84,z,z+2.6,m.cab)
    for i in range(6):
        for k in range(6):
            x0,z0=-20.5+i*.93,z+.12+k*.41;B(x0,x0+.87,8.47,8.51,z0,z0+.36,m.wall if False else m.noir);B(x0,x0+.87,8.462,8.47,z0+.35,z0+.36,m.strip);x=x0+.03
            while x<x0+.8:
                w=random.uniform(.03,.06);h=random.uniform(.2,.3)
                if random.random()<.86:B(x,x+w,8.24,8.46,z0,z0+h,random.choice([m.ivory,m.white,m.carton,m.noir,m.steelp]))
                x+=w+.006
            B(x0-.03,x0+.9,8.22,8.5,z0-.04,z0,m.ebony)
    B(-19.6,-16.0,3.6,6.8,z,z+.022,m.rug,.008);B(-19.1,-16.6,5.6,6.5,z+.70,z+.76,m.ebony,.01);[B(x,x+.06,5.65,6.45,z,z+.7,m.black) for x in(-19.0,-16.76)];B(-18.3,-17.4,5.95,6.0,z+.86,z+1.32,m.black,.01);B(-18.0,-17.7,5.9,6.1,z+.76,z+.78,m.black);chair(-17.85,7.25,z,0,m.noir);chair(-18.8,4.3,z,2,m.ivory);chair(-16.9,4.3,z,2,m.ivory);C((-16.9,6.1,z+.86),.05,.2,m.chrome,v=14);C((-16.9,6.1,z+1.05),.13,.2,m.shade,v=24)
    chair(-20.4,1.2,z,3,m.noir);C((-19.5,.9,z+.45),.25,.03,m.quartz,v=28);C((-19.5,.9,z+.22),.02,.44,m.black,v=8);ring((-17.85,5.2,z+2.1),.8,.022,m.glow);[C((-17.85+.8*math.cos(a),5.2+.8*math.sin(a),(CW+z+2.1)/2),.004,CW-z-2.1,m.black,v=5) for a in(0,2.1,4.2)]
    # suite
    B(-27.9,-23.0,4.4,7.8,z,z+.022,m.rug,.008);B(-27.2,-23.8,8.66,8.84,z,z+1.5,m.noir,.03);B(-26.6,-24.4,6.4,8.66,z+.08,z+.32,m.ebony,.02);B(-26.55,-24.45,6.45,8.62,z+.32,z+.60,m.ivory,.07,3);B(-26.62,-24.38,6.38,7.7,z+.42,z+.66,m.white,.07,3);B(-26.62,-24.38,7.0,7.5,z+.62,z+.70,m.noir,.03)
    for x in(-26.05,-24.95):B(x-.42,x+.42,8.1,8.5,z+.58,z+.8,m.white,.08,3);B(x-.3,x+.3,7.92,8.1,z+.6,z+.92,m.noir,.07,3)
    for x in(-27.0,-24.0):B(x-.26,x+.26,8.3,8.64,z+.12,z+.5,m.ebony,.012);C((x,8.45,z+.6),.05,.18,m.chrome,v=14);C((x,8.45,z+.8),.14,.22,m.shade,v=24)
    B(-26.4,-24.6,5.7,6.15,z+.30,z+.46,m.noir,.04,3);[B(x,x+.04,5.75,6.1,z,z+.3,m.black) for x in(-26.3,-24.74)]
    B(-28.7,-27.0,.4,1.25,z+.01,z+.60,m.white,.16,4);B(-28.55,-27.15,.52,1.13,z+.56,z+.606,m.tile,.12,3);C((-26.85,.82,z+.5),.018,1.0,m.chrome,v=10);C((-26.95,.82,z+1.0),.014,.24,m.chrome,'x',10)
    chair(-23.0,1.2,z,3,m.ivory);chair(-23.0,2.5,z,3,m.ivory);C((-23.0,1.85,z+.45),.22,.03,m.ebony,v=28);C((-23.0,1.85,z+.22),.02,.44,m.black,v=8);ring((-25.5,4.4,z+2.15),.7,.022,m.glow);[C((-25.5+.7*math.cos(a),4.4+.7*math.sin(a),(CW+z+2.15)/2),.004,CW-z-2.15,m.black,v=5) for a in(0,2.1,4.2)]
    for x in(-28.2,-22.6,-20.6,-15.0,-13.0,-6.8):
        for y in(.4,3.6,7.4):C((x,y,CW-.003),.055,.01,m.strip,v=14)
    art('x',R2+.06,1,3.0,5.4,z+.8,z+2.1,((.08,.5,.15,.85,m.noir),(.42,.9,.3,.6,m.sofa),(.6,.8,.5,.9,m.steelp)));art('x',R1-.09,-1,3.0,5.0,z+.8,z+2.0,((.1,.6,.2,.5,m.noir),(.4,.9,.45,.85,m.sofa)));art('x',R2-.09,-1,3.4,5.8,z+.8,z+2.1,((.1,.45,.1,.9,m.sofa),(.4,.88,.25,.7,m.noir)))
    plant(-14.8,.2,z,1.1,40,.18);plant(-6.4,.2,z,1.2,44,.2);plant(-22.1,7.9,z,1.0,36,.17);g('w1');plant(-17.4,2.1,.40,1.2,44,.2)
    g('w2_b');wall('x',U0+.25,xa,WY1-.17,WY1-.14,z,CW,UB,m.wall);g('w2_l');wall('y',UG+.12,WY1-.17,U0+.25,U0+.28,z,CW,UL,m.wall)

    # =============================================================== ground
    g('ground');bpy.ops.mesh.primitive_plane_add(size=GS,location=(GX,0,0));o=bpy.context.object;o.data.materials.append(mat('lawn',(.05,.062,.045),0,1));put(o)
    # stand-ins for live equipment, planting and cars, only there to cast baked shadow
    px=mat('px',(.42,.42,.43),0,.6);hg=mat('hg',(.03,.045,.03),0,1);cr=mat('cr',(.02,.02,.02),0,.4)
    for a in((7.0,8.1,1.95,3.05,.12,1.3,px),(3.02,3.6,4.2,5.0,F0,-.75,px),(4.6,5.2,5.9,6.5,F0,F0+1.6,px),(1.05,5.65,-2.3,-1.8,.7,1.15,hg),(-5.5,-2.05,-.52,-.18,.6,.95,hg),(6.0,6.5,4.0,7.4,0,.8,hg),(-24.6,-24.15,-13.6,-1.2,0,1.1,hg)):PROXY.append(box((a[0]+a[1])/2,(a[2]+a[3])/2,a[4],a[1]-a[0],a[3]-a[2],a[5]-a[4],a[6]))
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
    # wing rooms
    for x in(-14.3,-11.0,-7.7):A('w1',(x,4.9,3.04),(x,4.9,0),2.6,5.6,95,W2)
    A('w1',(-20.2,5.2,3.04),(-20.2,5.2,0),5.0,5.6,150,W);A('w1',(-17.4,5.3,2.95),(-16.9,5.3,1),.1,3.4,24,W2);A('w1',(-17.3,5.3,.95),(-19,5.3,.7),.3,1.8,9,W);A('w1',(P1+.4,5.1,2.0),(-13,5.1,1.2),.2,3.2,20,W2)
    A('w2',(-9.9,3.6,CW-.05),(-9.9,3.6,0),6.0,6.6,170,W);A('w2',(-17.8,3.6,CW-.05),(-17.8,3.6,0),5.6,6.6,150,W);A('w2',(-25.4,3.6,CW-.05),(-25.4,3.6,0),5.6,6.6,150,W)
    A('w2',(-17.8,7.9,CW-.1),(-17.8,8.5,z+.9),5.2,.1,40,W2);A('w2',(-6.6,5.5,CW-.2),(-5.9,5.5,z+1),.1,3.6,22,W2)
    for x in(-27.0,-24.0):A('w2',(x,8.4,z+1.0),(x,8.5,6.2),.2,.2,5,W)
    # outside: soffits, canopy, washes on white walls, light under the steps, edge of the pool
    for i in range(9):x=-28.4+i*2.65;A('out',(x,.55,3.06),(x,.6,0),.16,.16,20,W,125)
    A('out',(-17.6,-1.05,3.06),(-17.6,-1.0,0),23,.06,60,W2,150);A('out',(-17.6,-1.17,6.27),(-17.6,-1.1,3.5),23,.05,42,W2)
    for x in(-4.9,-3.4,-1.9,-.4):A('out',(x,-1.45,3.02),(x,-1.4,0),.14,.14,15,W,135)
    A('out',(-2.5,-4.32,.2),(-2.5,-5.4,0),5.6,.04,7,W2);A('out',(-2.5,-3.87,.3),(-2.5,-5.0,.1),5.6,.04,5,W2)
    A('out',(3.2,-1.08,6.08),(3.2,-1.0,.4),4.2,.05,34,W2);A('out',(0,-1.6,TOP-.06),(0,-1.2,6.3),11.4,.05,42,W2);A('out',(X1+.9,3.4,TOP-.06),(X1+.6,3.4,6.3),.05,8,34,W2);A('out',(0,Y1+.6,TOP-.06),(0,Y1+.3,6.3),11.4,.05,34,W2)
    for x in(.76,5.64,-5.62):A('out',(x,-2.6 if x>0 else -.9,.42),(x,-1.2 if x>0 else -.0,6),.2,.2,16,W2,80)
    for y in(2.6,4.4):A('out',(6.7,y,.15),(5.75,y+.1,5),.25,.25,11,W2,110)
    A('out',(5.95,3.2,3.0),(7.5,2.4,.4),.3,.3,22,W2)
    for x in(-22.0,-14.0,-9.2,-4.0,.6,4.6):A('out',(x,11.2,.12),(x,8.6 if x>-5 else 9.4,5),.25,.25,20,W2,90)
    for y in(-.2,5.4,8.4):A('out',(-31.0,y,.12),(-29.4,y,5),.25,.25,18,W2,90)
    A('out',(-25.6,5.0,.6),(-25.6,5.0,3),1.0,.3,9,W);A('out',(8.4,-5.4,.10),(8.4,-4.6,.0),10,.04,8,W2)
    for x,y in((-24.4,-3.0),(-24.4,-7.4),(-24.4,-11.8),(-17.5,-14.9),(-3.0,-14.9)):A('out',(x+.35,y,.55),(x+1.4,y,0),.15,.15,7,W2,140)
    A('moon',(-34,-34,30),(-11,0,2),22,16,6400,(.74,.84,1));A('moon',(26,-16,17),(3,3,3),9,9,1700,(.66,.80,1));A('moon',(-4,38,24),(-11,8,3),20,14,3600,(.70,.82,1))
    sky([(-.05,(.022,.026,.034)),(0,(.30,.30,.32)),(.06,(.24,.27,.33)),(.28,(.085,.12,.20)),(1,(.018,.034,.075))],.6)
    return m
GS,GX=84.,-9.  # side and centre of the baked ground square
def hide(cut):
    for k in cut:
        for o in GROUP.get(k,[]):o.hide_render=True
def glass():
    gm=mat('gls',(1,1,1),0,.02,trans=1);gm.node_tree.nodes['Principled BSDF'].inputs['IOR'].default_value=1.08
    for ax,(a0,a1,z0,z1),t,w in GLASS:
        o=box((a0+a1)/2,t,z0,a1-a0,.006,z1-z0,gm) if ax=='x' else box(t,(a0+a1)/2,z0,.006,a1-a0,z1-z0,gm);o.visible_shadow=False;o.visible_diffuse=False
VIEWS={'home':((22,-37,3.4),(-8.5,0,3.2),30),'front':((-11.5,-48,5),(-11.5,3,3.6),30),'back':((-32,42,9),(-10,5,3.6),30),'left':((-50,-22,6),(-14,2,3.4),30),'side':((16.5,-9.5,2.4),(6,2.8,3.6),30),'court':((3,-17,1.7),(-9,-4,1.8),30),
 'cut':((-6,-42,7),(-11.5,3.5,3.2),30),'living':((2.6,-.2,2.0),(3.4,6,1.35),22),'attic':((3,1.5,7.6),(-1,5,7.6),20),'lounge':((-23.4,2.0,2.2),(-18.5,6.5,1.2),20),'gallery':((-6.4,1.8,1.7),(-14,6,1.1),20),'upper':((-13.6,-.4,5.3),(-7,6,4.4),20),'suite':((-22,-.4,5.4),(-26,7,4.3),20)}
ATLAS={'ext':['ext','x_f','x_b','x_r','x_l'],'in1':['f1','f1_f','f1_b','f1_r','bs','bs_f','bs_b','bs_r'],'in2':['f2','f2_f','f2_b','f2_r','at','at_f','at_b','at_r'],'in3':['w1','w1_f','w1_b','w1_l','w2','w2_b','w2_l'],'ground':['ground']}
CH={'ext':(('moon','sky'),('out',),('f1','f2','at','bs','w1','w2')),'ground':(('moon','sky'),('out',),('f1','f2','at','bs','w1','w2')),'in1':(('f1',),('bs',),('moon','sky','out','w1','w2')),'in2':(('f2',),('at',),('moon','sky','out','w1','w2')),'in3':(('w1',),('w2',),('moon','sky','out','f1','f2'))}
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
            for l in me.loops:v=me.vertices[l.vertex_index].co;me.uv_layers[0].data[l.index].uv=((v.x-GX)/GS+.5,v.y/GS+.5)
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
                if m<2e-4 or me.materials[p.material_index].name=='roof':dark[k].add(p.index)  # roof tops need no detail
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
    SC=32767/40.;parts=[];blob=b''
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
        bake(J,{'ext':z,'in1':z,'in2':z*3//4,'in3':z,'ground':z*3//4},sp,only)
    if sys.argv[1]=='preview':
        v,w,h,s=sys.argv[2],*map(int,sys.argv[3:6]);reset();build();glass()
        if len(sys.argv)>6:hide([k for k in GROUP if who(k)==1]+['ground']);[setattr(o,'hide_render',True) for o in PROXY if o.location.y<0]
        cam(*VIEWS[v]);render('v_'+v,w,h,s,.35)
        print('POLYS',{k:sum(len(o.data.polygons) for o in L) for k,L in GROUP.items()})
