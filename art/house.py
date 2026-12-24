"""One modern American house: basement, two floors, attic, garage, porch.
   python house.py preview <view> <w> <h> <spp> [cut]
   Axes: x right, y back (front face at y=0), z up, ground at z=0. In three.js that is (x, z, -y)."""
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from lib import *
GROUP={};CUR=['ext'];LIGHTS={};PROXY=[]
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
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r,location=p,segments=v,ring_count=10);o=bpy.context.object;o.scale=s;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);o.data.materials.append(m)
    for f in o.data.polygons:f.use_smooth=True
    return put(o)
def mesh(v,f,m,smooth=False):
    me=bpy.data.meshes.new('m');me.from_pydata(v,[],f);me.validate();me.materials.append(m);o=bpy.data.objects.new('m',me);bpy.context.collection.objects.link(o)
    bpy.context.view_layer.objects.active=o;bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.mesh.normals_make_consistent(inside=False);bpy.ops.object.mode_set(mode='OBJECT')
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
def win(axis,o,t,out,m,nx=2,nz=1,trim=True):
    """black sash window in an opening; `out` is the outward sign"""
    a0,a1,z0,z1=o;fr=.055;q=lambda p0,p1,r0,r1,d0,d1,mm:B(p0,p1,min(t+out*d0,t+out*d1),max(t+out*d0,t+out*d1),r0,r1,mm) if axis=='x' else B(min(t+out*d0,t+out*d1),max(t+out*d0,t+out*d1),p0,p1,r0,r1,mm)
    q(a0,a1,z0,z0+fr,-.1,-.03,m.black);q(a0,a1,z1-fr,z1,-.1,-.03,m.black)
    for i in range(nx+1):
        a=a0+fr/2+(a1-a0-fr)*i/nx;w=fr/2 if i in(0,nx) else .022;q(a-w,a+w,z0,z1,-.1,-.03,m.black)
    for i in range(1,nz):z=z0+(z1-z0)*i/nz;q(a0,a1,z-.013,z+.013,-.085,-.045,m.black)
    if trim:
        for r in((a0-.09,a0,z0-.09,z1+.09),(a1,a1+.09,z0-.09,z1+.09),(a0,a1,z1,z1+.12),(a0-.13,a1+.13,z0-.09,z0)):q(*r,0,.035,m.trim)
    GLASS.append((axis,o,t-out*.065))
GLASS=[]
def A(grp,p,to,w,h,e,c=(1,1,1),spread=180):o=area(p,to,w,h,e,c,spread);LIGHTS.setdefault(grp,[]).append(o);return o
W=(1,.70,.41);W2=(1,.79,.55)
X0,X1,Y1=-5.7,5.7,7.6;F0,F1,F2,AT=-2.55,.40,3.50,6.25;C0,C1,C2=-.15,3.10,6.05;RID=3.8;PIT=.8
rz=lambda y:AT+(y if y<=RID else 2*RID-y)*PIT

def materials():
    d=dict(siding=((.80,.80,.78),.7),trim=((.82,.82,.80),.6),timber=((.30,.16,.075),.6),shingle=((.055,.06,.07),.85),metal=((.05,.055,.065),.4),stone=((.30,.29,.28),.85),conc=((.36,.36,.36),.85),black=((.018,.02,.024),.5),door=((.03,.07,.15),.4),gdoor=((.30,.32,.34),.5),
        wall=((.78,.74,.68),.85),wallb=((.40,.49,.58),.85),ceil=((.86,.85,.82),.9),floor=((.36,.23,.13),.5),oak=((.42,.27,.15),.5),sofa=((.40,.41,.43),.9),cush=((.08,.17,.36),.9),cream=((.78,.74,.67),.9),rug=((.52,.51,.50),1),cab=((.09,.13,.19),.5),
        quartz=((.80,.80,.80),.3),steelp=((.5,.52,.55),.4),tile=((.72,.76,.78),.35),tilef=((.22,.25,.28),.4),white=((.85,.85,.85),.3),leaf=((.05,.13,.05),.7),brass=((.55,.38,.17),.4),block=((.55,.56,.57),.9),slab=((.30,.31,.32),.8),insul=((.62,.42,.40),1),rafter=((.42,.30,.18),.8),kraft=((.42,.30,.18),.9),ply=((.50,.38,.25),.85),paper=((.80,.78,.73),.9),ember=((.02,.02,.02),.9),mirror=((.6,.66,.72),.1))
    M={k:mat(k,c,0,r) for k,(c,r) in d.items()}
    for k,c,e in(('shade',(1,.74,.45),3),('strip',(1,.80,.55),7),('glow',(1,.74,.44),6),('fire',(1,.38,.08),7),('dim',(1,.76,.5),1.1)):M[k]=mat(k,(1,.92,.8),0,.6,c,e)
    return type('M',(),M)

def build():
    m=materials();random.seed(4)
    # =============================================================== envelope that stays
    g('ext')
    LW=[(4.6,5.9,1.0,2.6)];RF2=[(2.7,4.5,4.25,5.65)]
    B(X0,X1+.02,.0,Y1+.02,-.02,.36,m.stone)
    wall('y',0,Y1,X1-.1,X1,.36,AT,[],m.siding) if False else None
    for z0,z1,o in((.36,3.3,LW),(3.3,AT,RF2)):wall('y',.0,Y1,X1-.12,X1,z0,z1,o,m.siding)
    for o in LW+RF2:win('y',o,X1,1,m,2,2)
    BK1=[(-4.5,-2.7,1.5,2.65),(1.58,2.12,1.2,2.5),(4.65,5.25,1.2,2.5)];BK2=[(-4.7,-3.1,4.25,5.65),(-1.0,-.3,4.7,5.6),(2.1,4.3,4.25,5.65)]
    wall('x',X0,X1,Y1-.12,Y1,.36,3.3,BK1+[(-1.0,.2,.4,2.55)],m.siding);wall('x',X0,X1,Y1-.12,Y1,3.3,AT,BK2,m.siding)
    for o in BK1+BK2:win('x',o,Y1,1,m,1 if o[1]-o[0]<1 else 2,2)
    win('x',(-1.0,.2,.4,2.55),Y1,1,m,2,1)
    LF2=[(3.0,4.6,4.45,5.65)];wall('y',0,Y1,X0,X0+.12,.36,3.3,[],m.siding);wall('y',0,Y1,X0,X0+.12,3.3,AT,LF2,m.siding);win('y',LF2[0],X0,-1,m,2,2)
    for x0,x1,out in((X0,X0+.12,-1),(X1-.12,X1,1)):
        prism([(0,AT),(Y1,AT),(RID,rz(RID))],x0,x1,m.siding);xo=x0 if out<0 else x1
        B(min(xo,xo+out*.05),max(xo,xo+out*.05),RID-.42,RID+.42,7.25,8.25,m.trim);
        for i in range(8):B(min(xo+out*.05,xo+out*.075),max(xo+out*.05,xo+out*.075),RID-.34,RID+.34,7.32+i*.11,7.39+i*.11,m.black)
    for x in(X0-.015,X1-.075):
        for y in(-.015,Y1-.075):B(x,x+.09,y,y+.09,.36,AT,m.trim)
    # back roof slope, rake boards, ridge
    def slope(y0,y1,x0,x1,mm,th=.16):
        a=(y0,rz(y0) if 0<=y0<=Y1 else AT-abs(min(y0,Y1-y0))*PIT);b=(y1,rz(y1) if 0<=y1<=Y1 else AT-abs(min(y1,Y1-y1))*PIT);prism([a,b,(b[0],b[1]+th),(a[0],a[1]+th)],x0,x1,mm)
    slope(RID,Y1+.45,X0-.35,X1+.35,m.shingle);B(X0-.4,X1+.4,Y1+.42,Y1+.5,AT-.42,AT-.2,m.trim)
    for x in(X0-.37,X1+.33):slope(RID,Y1+.45,x,x+.04,m.trim,.2)
    # garage wing
    gx0,gx1,gy=-11.5,X0,1.3;gm=(gx0+gx1)/2;B(gx0-.02,gx1,gy-.02,Y1,-.02,.12,m.stone)
    wall('x',gx0,gx1,gy,gy+.12,.12,3.1,[(gx0+.5,gx1-.5,.12,2.5)],m.siding);B(gx0,gx0+.12,gy,Y1,.12,3.1,m.siding);B(gx0,gx1,Y1-.12,Y1,.12,3.1,m.siding)
    for y in(gy,Y1-.12):prism([(gx0,3.1),(gx1,3.1),(gm,3.1+(gx1-gx0)/2*.75)],y,y+.12,m.siding,'y')
    for s in(-1,1):
        e=gm+s*((gx1-gx0)/2+(.4 if s<0 else .0));ez=3.1-(.4*.75 if s<0 else 0);t=3.1+(gx1-gx0)/2*.75
        prism([(gm,t),(e,ez),(e,ez+.17),(gm,t+.17)],gy-.45,Y1+.4,m.shingle,'y');prism([(gm,t-.03),(e,ez-.03),(e,ez+.19),(gm,t+.19)],gy-.49,gy-.45,m.trim,'y')
    d0,d1=gx0+.5,gx1-.5
    for i in range(4):
        z=.12+i*.595;B(d0,d1,gy+.05,gy+.09,z,z+.585,m.gdoor)
        for k in range(4):
            w=(d1-d0)/4;x=d0+k*w
            if i==3:B(x+.1,x+w-.1,gy+.04,gy+.05,z+.1,z+.48,m.dim);B(x+w/2-.012,x+w/2+.012,gy+.03,gy+.04,z+.1,z+.48,m.black)
            else:B(x+.1,x+w-.1,gy+.035,gy+.05,z+.09,z+.49,m.gdoor)
    for r in((d0-.13,d0,.12,2.5),(d1,d1+.13,.12,2.5),(d0-.13,d1+.13,2.5,2.66)):B(r[0],r[1],gy-.035,gy,r[2],r[3],m.trim)
    for x in(d0-.32,d1+.32):B(x-.07,x+.07,gy-.12,gy-.0,1.95,2.3,m.black);B(x-.05,x+.05,gy-.135,gy-.12,2.0,2.25,m.glow)
    B(gm-.35,gm+.35,gy-.03,gy,3.75,4.45,m.trim)
    for i in range(6):B(gm-.28,gm+.28,gy-.045,gy-.03,3.81+i*.1,3.87+i*.1,m.black)
    # hard landscape
    B(gx0+.1,gx1-.1,-9.5,gy,-.05,.05,m.conc)
    g('yard')
    for i in range(4):B(-5.6+.0+i*1.28,-5.6+1.18+i*1.28,-3.75,-2.75,-.05,.05,m.conc)
    B(-.95,.35,-3.75,-2.75,-.05,.05,m.conc);g('ext');B(6.75,8.35,1.7,3.3,-.05,.12,m.conc)
    B(-1.6,.8,Y1,Y1+2.6,.0,.34,m.timber);B(-1.6,.8,Y1+2.6,Y1+2.95,.0,.17,m.timber)
    # back wall service details
    C((X1+.03,5.0+1.6,1.1),.09,.12,m.steelp,'x',20)
    # =============================================================== front that opens
    g('front')
    B(X0-.02,X1+.02,-.02,.16,-.0,.36,m.stone);bx0,bx1,by=.9,5.5,-.6
    K=(-4.7,-2.5,1.25,2.65);SL=(.28,.62,.4,2.55);DR=(-.95,.15,.4,2.55)
    wall('x',X0,bx0,0,.12,.36,3.3,[K,DR,SL],m.siding);U2=[(-4.75,-2.95,4.3,5.65),(-1.05,-.25,4.75,5.6)];wall('x',X0,bx0,0,.12,3.3,AT,U2,m.siding);wall('x',bx1,X1,0,.12,.36,AT,[],m.siding)
    win('x',K,0,-1,m,3,2);win('x',SL,0,-1,m,1,1,False);[win('x',o,0,-1,m,2 if o[1]-o[0]>1 else 1,2) for o in U2]
    B(-.93,.13,.02,.07,.4,2.53,m.door);
    for z0,z1 in((.55,1.25),(1.4,2.35)):
        for x in(-.78,-.36):B(x,x+.36,.005,.02,z0,z1,m.door)
    B(.0,.04,-.06,-.03,1.2,1.75,m.brass)
    B(bx0,bx1,by-.02,.0,-.02,.36,m.stone);L1=(1.75,4.65,.95,2.75);M2=(2.1,4.3,4.25,5.7)
    wall('x',bx0,bx1,by,by+.12,.36,3.3,[L1],m.siding);wall('x',bx0,bx1,by,by+.12,3.3,AT,[M2],m.siding);win('x',L1,by,-1,m,4,2);win('x',M2,by,-1,m,3,2)
    for x in(bx0,bx1-.12):B(x,x+.12,by+.12,.0,.36,AT,m.siding)
    bm=(bx0+bx1)/2;hw=(bx1-bx0)/2;bz=AT+hw*1.05;prism([(bx0,AT),(bx1,AT),(bm,bz)],by,by+.12,m.siding,'y')
    for x in(bx0-.01,bx1-.08):B(x,x+.09,by-.015,by+.075,.36,AT,m.trim)
    B(bm-.3,bm+.3,by-.03,by+.0,6.75,7.65,m.trim);B(bm-.23,bm+.23,by-.045,by-.03,6.82,7.58,m.dim);B(bm-.012,bm+.012,by-.06,by-.045,6.82,7.58,m.black);B(bm-.23,bm+.23,by-.06,by-.045,7.19,7.21,m.black)
    B(bx0-.05,bx1+.05,by-.04,by,3.28,3.42,m.trim)
    for s in(-1,1):
        e=bm+s*(hw+.32);ez=AT-.32*1.05
        prism([(bm,bz),(e,ez),(e,ez+.2),(bm,bz+.2)],by-.35,RID-.55,m.shingle,'y');prism([(bm,bz-.04),(e,ez-.04),(e,ez+.22),(bm,bz+.22)],by-.4,by-.35,m.trim,'y')
    # timber truss in the gable
    B(bm-1.25,bm+1.25,by-.3,by-.2,7.02+.0,7.14,m.timber);B(bm-.05,bm+.05,by-.3,by-.2,7.14,8.35,m.timber)
    slope(-.45,RID,X0-.35,X1+.35,m.shingle);B(X0-.4,bx0-.3,-.5,-.42,AT-.42,AT-.2,m.trim);B(X0-.36,X1+.36,RID-.12,RID+.12,rz(RID)+.1,rz(RID)+.2,m.shingle)
    for x in(X0-.37,X1+.33):slope(-.45,RID,x,x+.04,m.trim,.2)
    # porch
    B(X0,bx0,-2.15,-.02,.0,.38,m.stone);B(X0-.05,bx0,-2.2,-.02,.34,.4,m.timber)
    for i in range(2):B(-1.25,.6,-2.2-.32*(i+1),-2.2-.32*i,.0,.27-.13*i,m.stone)
    for x in(-5.55,-3.45,-1.4,.65):B(x-.09,x+.09,-2.1,-1.92,.4,2.92,m.timber);B(x-.13,x+.13,-2.14,-1.88,.4,.62,m.trim)
    B(X0-.05,bx0,-2.12,-1.9,2.92,3.14,m.timber)
    prism([(-2.45,3.05),(-.0,3.5),(-.0,3.6),(-2.45,3.15)],X0-.2,bx0,m.metal);B(X0,bx0,-2.0,-.0,3.02,3.06,m.timber)
    for i in range(16):x=X0-.1+i*.44;prism([(-2.46,3.15),(-.0,3.6),(-.0,3.64),(-2.46,3.19)],x,x+.03,m.metal)
    for x in(-4.5,-2.4,-.4):C((x,-1.0,3.015),.07,.02,m.glow,v=16)
    B(-5.2,-3.9,-.62,-.12,.72,.78,m.oak,.01);B(-5.2,-3.9,-.17,-.12,.78,1.22,m.oak,.01)
    for x in(-5.12,-4.02):B(x,x+.05,-.58,-.15,.4,.72,m.black)
    for x in(-1.35,.78):
        C((x-.0 if x<0 else x-.05,-.42,.58),.16,.36,m.black,v=20)
    B(-1.24,-1.12,-.1,0,1.9,2.25,m.black);B(-1.22,-1.14,-.115,-.1,1.95,2.2,m.glow)
    B(X0+.02,X1-.02,.0,.18,F0-.1,-.02,m.block)
    # =============================================================== basement
    g('bs');yb=Y1-.2;xl,xr=X0+.2,X1-.2;pw=.7
    B(X0,X1,.0,Y1,F0-.12,F0,m.slab);B(X0,X1,yb,Y1,F0,.0,m.block);B(X0,xl,0,Y1,F0,.0,m.block);B(xr,X1,0,Y1,F0,.0,m.block);B(X0,X1,.18,Y1,C0,C0+.05,m.ceil)
    B(pw-.06,pw+.06,2.4,yb,F0,C0,m.wallb);B(pw-.06,pw+.06,.2,2.4,F0+2.1,C0,m.wallb)
    for i in range(17):x=X0+.35+i*.67;B(x,x+.05,.2,yb,C0-.0-.12,C0,m.rafter) if x<pw-.2 else None
    for i,x in enumerate((-5.3,-4.55)):
        B(x,x+.68,6.62,7.32,F0+.08,F0+1.0,m.white,.02);C((x+.34,6.61,F0+.56),.22,.03,m.steelp,'y',32);C((x+.34,6.6,F0+.56),.165,.03,m.black,'y',32);B(x+.06,x+.62,6.605,6.62,F0+.86,F0+.95,m.black)
    B(-5.35,-3.8,6.65,yb,F0+1.02,F0+1.06,m.oak);B(-5.35,-3.8,6.95,yb,F0+1.65,F0+1.7,m.oak)
    for i in range(4):B(-5.2+i*.36,-4.95+i*.36,7.05,7.3,F0+1.7,F0+1.92+.05*(i%2),[m.cream,m.cush,m.white,m.cab][i],.015)
    for k in range(4):B(-2.9,-.9,6.85,yb,F0+.15+k*.55,F0+.19+k*.55,m.steelp)
    for x in(-2.9,-.94):B(x,x+.04,6.85,6.89,F0,F0+1.95,m.steelp);B(x,x+.04,yb-.04,yb,F0,F0+1.95,m.steelp)
    for k in range(3):
        x=-2.8
        while x<-1.3:w=random.uniform(.28,.5);h=random.uniform(.2,.4);B(x,x+w,6.92,7.3,F0+.19+k*.55,F0+.19+k*.55+h,random.choice([m.kraft,m.kraft,m.cream,m.cush]),.008);x+=w+.06
    B(-4.9,-1.6,2.0,5.2,F0,F0+.02,m.rug,.008)
    B(-5.3,-4.4,2.1,4.9,F0+.12,F0+.4,m.cush,.05,3);B(-5.35,-5.05,2.1,4.9,F0+.3,F0+.92,m.cush,.08,3)
    for y in(2.15,3.52):B(-5.08,-4.36,y,y+1.32,F0+.38,F0+.56,m.cush,.07,3)
    B(-3.7,-2.9,2.9,4.1,F0+.32,F0+.38,m.oak,.01);[B(x,x+.04,y,y+.04,F0+.02,F0+.32,m.black) for x in(-3.66,-2.98) for y in(2.94,4.02)]
    B(pw-.1,pw-.07,2.7,4.4,F0+.95,F0+1.9,m.black);B(pw-.45,pw-.1,2.6,4.5,F0+.3,F0+.6,m.oak,.01)
    B(4.95,xr,.9,1.9,F0+1.0,F0+1.85,m.steelp,.01);B(4.94,4.95,.98,1.82,F0+1.08,F0+1.77,m.gdoor)
    for x in(-4.2,-2.0):
        for y in(2.0,5.2):C((x,y,C0-.13),.07,.02,m.strip,v=14)
    for y in(2.2,5.9):B(1.6,2.9,y-.05,y+.05,C0-.1,C0-.05,m.strip) if y>5 else B(3.6,4.9,y-.05,y+.05,C0-.1,C0-.05,m.strip)
    # =============================================================== first floor
    g('f1')
    B(X0+.12,X1-.12,.12,Y1-.12,F1-.05,F1,m.floor);B(X0+.12,X1-.12,.12,Y1-.12,C1,C1+.04,m.ceil)
    IW=lambda z0,z1,ops:wall('x',X0+.12,X1-.12,Y1-.17,Y1-.12,z0,z1,ops,m.wall)
    IW(F1,C1,BK1+[(-1.0,.2,.4,2.55)]);wall('y',.12,Y1-.12,X1-.17,X1-.12,F1,C1,LW,m.wall);B(X0+.12,X0+.17,.12,Y1-.12,F1,C1,m.wall)
    wall('y',.2,Y1-.17,-1.56,-1.44,F1,C1,[(.9,3.0,F1,2.6)],m.wall);wall('y',.2,Y1-.17,.64,.76,F1,C1,[(.7,2.9,F1,2.6)],m.wall)
    yb=Y1-.17
    # living: fireplace wall, shelves, seating
    B(2.35,4.05,6.95,yb,F1,C1,m.stone);B(2.72,3.68,6.9,6.96,F1+.35,F1+.92,m.ember);B(2.78,3.62,6.89,6.91,F1+.39,F1+.44,m.fire);B(2.2,4.2,6.82,6.97,F1+1.14,F1+1.24,m.timber,.01);B(2.5,3.9,6.91,6.95,F1+1.45,F1+2.25,m.black,.01);B(2.35,4.05,6.55,6.97,F1,F1+.12,m.quartz,.01)
    for x0,x1 in((1.72,2.3),(4.1,4.62)) if False else():pass
    B(.76,1.36,6.72,yb,F1,C1,m.wall);B(1.4,2.3,7.05,yb,F1,F1+.75,m.cab,.008);B(4.1,5.45,7.05,yb,F1,F1+.75,m.cab,.008);B(1.38,2.32,7.02,yb,F1+.75,F1+.79,m.oak);B(4.08,5.47,7.02,yb,F1+.75,F1+.79,m.oak)
    B(1.5,4.45,2.2,5.3,F1,F1+.022,m.rug,.008)
    sx=5.4
    B(sx-.98,sx,2.1,5.0,F1+.13,F1+.33,m.sofa,.04);B(sx-.28,sx,2.1,5.0,F1+.25,F1+.82,m.sofa,.08,3)
    for y in(2.08,4.8):B(sx-1.0,sx,y,y+.22,F1+.12,F1+.62,m.sofa,.07,3)
    for i in range(3):y=2.32+i*.83;B(sx-1.0,sx-.26,y,y+.81,F1+.31,F1+.49,m.sofa,.07,3);B(sx-.44,sx-.22,y+.02,y+.79,F1+.46,F1+.92,m.sofa,.08,3)
    for y,mm in((2.62,m.cush),(4.55,m.cream),(4.15,m.cush)):o=B(sx-.6,sx-.46,y-.21,y+.21,F1+.5,F1+.9,mm,.065,3);o.rotation_euler=(0,.25,0)
    for y in(2.35,4.0):
        B(1.55,2.3,y,y+.8,F1+.2,F1+.42,m.cream,.06,3);B(1.5,1.72,y,y+.8,F1+.3,F1+.86,m.cream,.07,3)
        for q in(y-.02,y+.7):B(1.55,2.28,q,q+.12,F1+.22,F1+.6,m.cream,.05,3)
        for a in(1.62,2.18):
            for b in(y+.08,y+.7):B(a,a+.035,b,b+.035,F1,F1+.21,m.oak)
    C((3.35,3.72,F1+.36),.5,.05,m.oak,v=36);C((3.35,3.72,F1+.17),.3,.32,m.black,v=28);B(3.12,3.45,3.55,3.8,F1+.385,F1+.41,m.cush,.004);C((3.55,3.95,F1+.45),.06,.13,m.white,v=18)
    C((5.0,5.45,F1+.5),.22,.03,m.oak,v=28);C((5.0,5.45,F1+.25),.02,.5,m.black,v=10);C((5.0,5.45,F1+.61),.06,.2,m.brass,v=16);C((5.0,5.45,F1+.85),.16,.24,m.shade,v=28)
    for a in range(3):S((1.55+a*.22,7.2,F1+.88),.06+.015*a,[m.white,m.brass,m.cush][a])
    B(4.4,5.2,7.1,7.3,F1+.79,F1+.83,m.cush,.004);B(4.45,5.1,7.12,7.3,F1+.83,F1+.87,m.cream,.004)
    # hall: stairs, console, runner
    B(-.55,.35,.9,3.0,F1,F1+.015,m.rug)
    n=15;run=.275
    for i in range(n):y=3.1+i*run;zt=F1+(i+1)*(F2-F1)/n;B(-1.42,-.42,y,y+run+.02,max(F1,zt-.36),zt-.035,m.white);B(-1.42,-.4,y-.025,y+run,zt-.035,zt,m.oak)
    for i in range(0,n-1,1):y=3.1+i*run+.12;zt=F1+(i+1)*(F2-F1)/n;B(-.435,-.415,y,y+.02,zt,zt+.86,m.black)
    prism([(3.05,F1+1.02),(3.1+(n-1)*run,F1+(n)*(F2-F1)/n+.86),(3.1+(n-1)*run,F1+(n)*(F2-F1)/n+.92),(3.05,F1+1.08)],-.46,-.39,m.oak);B(-.47,-.38,3.0,3.09,F1,F1+1.12,m.oak)
    B(.3,.62,4.2,5.4,F1+.78,F1+.82,m.oak,.006);[B(.32,.6,y,y+.03,F1,F1+.78,m.black) for y in(4.25,5.32)];C((.45,4.5,F1+.95),.07,.26,m.white,v=18);B(.6,.635,4.45,5.2,F1+1.15,F1+2.0,m.mirror)
    C((-.35,1.8,C1-.35),.012,.7,m.black,v=6);S((-.35,1.8,C1-.8),.16,m.shade)
    # kitchen
    xk=X0+.17
    B(xk,-1.6,6.82,yb,F1+.1,F1+.88,m.cab);B(xk,-1.6,6.88,yb,F1,F1+.1,m.black);B(xk+.9,-1.6,6.78,yb,F1+.88,F1+.92,m.quartz,.004);B(xk,-1.6,yb-.015,yb,F1+.92,1.5,m.tile)
    B(xk,-4.5,yb-.015,yb,1.5,F1+2.2,m.tile);B(-2.7,-1.6,yb-.015,yb,1.5,F1+2.2,m.tile)
    B(xk,xk+.92,6.72,yb,F1+.04,F1+1.86,m.steelp,.008);B(xk+.455,xk+.465,6.71,6.72,F1+.7,F1+1.84,m.black);B(xk,xk+.92,6.71,6.72,F1+.68,F1+.695,m.black);[B(xk+q-.012,xk+q+.012,6.66,6.69,F1+.85,F1+1.55,m.black) for q in(.4,.52)];B(xk,xk+.92,6.85,yb,F1+1.9,F1+2.5,m.cab)
    B(-2.55,-1.8,6.76,6.82,F1+.12,F1+.86,m.steelp);B(-2.47,-1.88,6.745,6.76,F1+.2,F1+.6,m.black);C((-2.18,6.72,F1+.7),.012,.62,m.steelp,'x',10);B(-2.55,-1.8,6.8,7.36,F1+.92,F1+.935,m.black)
    B(-2.6,-1.75,6.95,yb,F1+1.62,F1+1.82,m.steelp,.006);B(-2.35,-2.0,7.1,yb,F1+1.82,C1,m.steelp);B(-2.55,-1.8,7.0,7.3,F1+1.61,F1+1.62,m.strip)
    B(-3.9,-3.3,6.92,7.28,F1+.9,F1+.925,m.black);C((-3.6,7.32,F1+1.1),.012,.36,m.brass,v=8);C((-3.6,7.22,F1+1.28),.012,.2,m.brass,'y',8)
    for i in range(1,7):x=xk+.92+i*.47;B(x-.004,x+.004,6.815,6.82,F1+.12,F1+.86,m.black) if x<-2.6 else None
    B(-4.75,-2.35,3.5,4.5,F1,F1+.88,m.oak);B(-4.85,-2.25,3.35,4.6,F1+.88,F1+.93,m.quartz,.006);C((-3.1,4.05,F1+.97),.18,.08,m.black,v=28)
    for k in range(5):S((-3.15+.09*(k%3),4.0+.09*(k//3),F1+1.03),.048,m.brass if k%2 else m.leaf)
    for x in(-4.35,-3.55,-2.75):
        C((x,2.98,F1+.66),.18,.06,m.cream,v=28);C((x,2.98,F1+.34),.018,.62,m.black,v=10);C((x,2.98,F1+.01),.19,.02,m.black,v=28);C((x,2.98,F1+.28),.12,.012,m.brass,v=24)
    for x in(-4.3,-3.55,-2.8):C((x,4.0,C1-.35),.006,.7,m.black,v=6);C((x,4.0,C1-.78),.13,.18,m.brass,v=28);C((x,4.0,C1-.875),.115,.012,m.glow,v=24)
    for x,y in((-4.6,1.4),(-2.6,1.4),(-4.6,5.7),(-2.6,5.7),(1.7,1.0),(4.4,1.0),(1.7,5.9),(4.4,5.9),(1.7,3.4),(4.4,3.4)):C((x,y,C1-.003),.055,.01,m.strip,v=14)
    g('f1f');B(.9+.12,5.5-.12,-.48,.12,F1-.05,F1,m.floor);B(1.02,5.38,-.48,.12,C1,C1+.04,m.ceil);wall('x',1.02,5.38,-.48,-.43,F1,C1,[L1],m.wall)
    wall('x',X0+.12,.9,.12,.17,F1,C1,[K,DR,SL],m.wall);B(5.38,X1-.12,.12,.17,F1,C1,m.wall)
    for x in(1.02,5.33):B(x,x+.05,-.43,.17,F1,C1,m.wall)
    # =============================================================== second floor
    g('f2');yb=Y1-.17
    B(X0+.12,X1-.12,.12,4.3,F2-.05,F2,m.floor);B(X0+.12,-1.45,4.3,Y1-.12,F2-.05,F2,m.floor);B(-.38,X1-.12,4.3,Y1-.12,F2-.05,F2,m.floor);B(-1.45,-.38,7.25,Y1-.12,F2-.05,F2,m.floor)
    B(X0+.12,X1-.12,.12,Y1-.12,C2,C2+.04,m.ceil);wall('x',X0+.12,X1-.12,Y1-.17,Y1-.12,F2,C2,BK2,m.wall);wall('y',.12,Y1-.12,X1-.17,X1-.12,F2,C2,RF2,m.wall);wall('y',.12,Y1-.12,X0+.12,X0+.17,F2,C2,LF2,m.wall)
    wall('y',.2,yb,-2.06,-1.94,F2,C2,[(5.0,5.9,F2,5.6)],m.wall);wall('y',.2,yb,.64,.76,F2,C2,[(5.0,5.9,F2,5.6)],m.wall);wall('x',-1.94,.64,4.1,4.2,F2,C2,[(-.5,.35,F2,5.6)],m.wall)
    # main bedroom
    B(.76,1.36,6.72,yb,F2,C2,m.wall)
    B(1.6,5.2,2.6,6.2,F2,F2+.022,m.rug,.008);B(2.25,4.25,4.9,7.25,F2+.08,F2+.32,m.oak,.02);B(2.3,4.2,4.95,7.2,F2+.32,F2+.58,m.cream,.07,3);B(2.24,4.26,4.86,6.4,F2+.4,F2+.64,m.sofa,.07,3);B(2.24,4.26,5.85,6.5,F2+.6,F2+.68,m.white,.03);B(2.05,4.45,7.27,yb,F2,F2+1.25,m.cush,.04)
    for x in(2.75,3.75):B(x-.4,x+.4,6.72,7.12,F2+.56,F2+.76,m.white,.08,3);B(x-.27,x+.27,6.55,6.72,F2+.58,F2+.88,m.cush,.07,3)
    for x in(1.72,4.78):B(x-.26,x+.26,6.95,yb-.02,F2+.12,F2+.52,m.oak,.012);C((x,7.18,F2+.6),.05,.16,m.brass,v=14);C((x,7.18,F2+.8),.14,.22,m.shade,v=24)
    B(2.5,4.0,4.3,4.72,F2+.32,F2+.46,m.cream,.04,3);[B(x,x+.04,y,y+.04,F2,F2+.32,m.black) for x in(2.56,3.9) for y in(4.34,4.64)]
    B(5.0,5.45,.9,2.4,F2+.12,F2+.82,m.oak,.012);[B(4.985,5.0,.94+i*.49,1.38+i*.49,F2+.18+k*.21,F2+.36+k*.21,m.oak) for i in range(3) for k in range(3)];C((5.22,1.3,F2+.95),.07,.24,m.white,v=18)
    C((1.3,1.0,F2+.2),.17,.4,m.black,v=22)
    # bathroom
    B(-1.94,.64,.17,4.1,F2,F2+.012,m.tilef);B(-1.94,.64,4.08,4.1,F2,F2+1.25,m.tile);B(-1.94,-1.92,.2,4.1,F2,F2+1.25,m.tile);B(.62,.64,.2,4.1,F2,F2+1.25,m.tile)
    B(-1.9,-1.1,1.7,3.45,F2+.012,F2+.55,m.white,.13,4);B(-1.79,-1.21,1.83,3.32,F2+.5,F2+.556,m.tile,.1,3);C((-1.5,3.6,F2+.5),.015,1.0,m.brass,v=10);C((-1.5,3.5,F2+.98),.013,.22,m.brass,'y',10)
    B(-.95,.0,3.55,4.08,F2+.3,F2+.82,m.cab,.01);B(-.98,.03,3.5,4.08,F2+.82,F2+.86,m.quartz,.004);C((-.47,3.8,F2+.89),.19,.09,m.white,v=28);C((-.47,4.0,F2+.98),.012,.26,m.brass,v=8);C((-.47,4.07,F2+1.6),.36,.02,m.mirror,'y',40);B(-.47-.3,-.47+.3,4.04,4.075,F2+2.05,F2+2.1,m.strip)
    B(.22,.6,1.95,2.12,F2+.35,F2+.8,m.white,.04,3);B(-.12,.26,1.88,2.2,F2+.2,F2+.42,m.white,.1,3) ;B(-.02,.24,1.95,2.13,F2,F2+.25,m.white,.04)
    B(-1.0,-.1,2.55,3.2,F2+.012,F2+.03,m.cush,.008)
    # second bedroom
    B(-5.0,-2.5,2.3,5.6,F2,F2+.022,m.rug,.008);B(-5.45,-4.25,5.1,7.25,F2+.08,F2+.32,m.oak,.02);B(-5.4,-4.3,5.15,7.2,F2+.32,F2+.55,m.white,.07,3);B(-5.44,-4.26,5.07,6.5,F2+.4,F2+.61,m.cush,.07,3);B(-5.25,-4.45,6.75,7.12,F2+.53,F2+.72,m.cream,.08,3);B(-5.5,-4.2,7.27,yb,F2,F2+1.0,m.oak,.02)
    B(-4.05,-3.6,6.95,yb-.02,F2+.12,F2+.5,m.oak,.012);C((-3.83,7.18,F2+.58),.05,.16,m.brass,v=14);C((-3.83,7.18,F2+.77),.13,.2,m.shade,v=24)
    B(-2.75,-2.12,2.3,3.7,F2+.7,F2+.74,m.oak,.008);[B(x,x+.035,y,y+.035,F2,F2+.7,m.black) for x in(-2.72,-2.17) for y in(2.33,3.63)];B(-2.2,-2.16,2.65,3.3,F2+.85,F2+1.25,m.black,.01);B(-3.25,-2.8,2.75,3.2,F2+.42,F2+.5,m.cream,.03,3);B(-3.3,-3.24,2.75,3.2,F2+.5,F2+.95,m.cream,.02);C((-3.02,2.97,F2+.22),.02,.42,m.black,v=8);C((-3.02,2.97,F2+.02),.2,.02,m.black,v=20)
    B(-3.3,-2.12,7.1,yb,F2,F2+.05,m.oak);[B(-3.3,-2.12,7.1,yb,F2+.42*k,F2+.42*k+.03,m.oak) for k in range(1,5)];[B(x,x+.03,7.1,yb,F2,F2+1.71,m.oak) for x in(-3.3,-2.72,-2.15)]
    for k in range(4):
        x=-3.24
        while x<-2.24:
            w=random.uniform(.025,.055);h=random.uniform(.2,.32)
            if random.random()<.75 and abs(x-2.7)>.08 and not -2.78<x<-2.67:B(x,x+w,7.14,7.32,F2+.42*k+.05,F2+.42*k+.05+h,random.choice([m.cush,m.cream,m.black,m.brass,m.sofa,m.rug]))
            x+=w+.006
    for x,y in((1.7,1.0),(4.5,1.0),(1.7,3.9),(4.5,3.9),(-4.9,1.2),(-2.9,1.2),(-4.9,4.4),(-2.9,4.4),(-1.3,1.1),(.0,1.1)):C((x,y,C2-.003),.055,.01,m.strip,v=14)
    g('f2f');B(1.02,5.38,-.48,.12,F2-.05,F2,m.floor);B(1.02,5.38,-.48,.12,C2,C2+.04,m.ceil);wall('x',1.02,5.38,-.48,-.43,F2,C2,[M2],m.wall);wall('x',X0+.12,.9,.12,.17,F2,C2,U2,m.wall);B(5.38,X1-.12,.12,.17,F2,C2,m.wall)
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
    g('f1');art('x',.76,1,3.05,3.95,F1+1.05,F1+1.95,((.10,.52,.12,.62,m.cush),(.40,.88,.34,.86,m.oak),(.58,.74,.18,.50,m.black)));plant(5.15,1.2,F1,1.05,40,.17)
    art('x',X0+.13,1,2.3,3.2,F1+1.0,F1+2.0,((.2,.8,.15,.5,m.wallb),(.2,.8,.5,.56,m.oak)));art('x',X0+.13,1,3.45,4.35,F1+1.0,F1+2.0,((.2,.8,.3,.36,m.oak),(.2,.8,.36,.85,m.wallb)));plant(-5.2,1.15,F1,.95,34,.16)
    g('f2');art('x',.76,1,2.5,3.9,F2+1.0,F2+1.8,((.08,.46,.2,.8,m.cream),(.36,.9,.14,.55,m.wallb),(.62,.8,.42,.84,m.oak)));plant(5.2,6.9,F2,.95,34,.15)
    art('x',X0+.13,1,5.35,6.25,F2+1.0,F2+1.75,((.15,.85,.2,.45,m.cush),(.3,.7,.45,.75,m.brass)))
    g('bs');art('x',X0+.13,1,1.6,2.9,F0+1.05,F0+1.85,((.1,.5,.2,.75,m.cush),(.5,.9,.3,.85,m.steelp)))
    # =============================================================== attic
    g('at');B(X0+.12,X1-.12,.14,Y1-.12,C2+.06,C2+.24,m.insul)
    for i in range(18):x=X0+.3+i*.635;B(x,x+.045,.14,Y1-.12,C2+.05,C2+.3,m.rafter)
    for i in range(18):x=X0+.3+i*.635;prism([(RID,rz(RID)-.02),(Y1-.1,rz(Y1-.1)-.02),(Y1-.1,rz(Y1-.1)-.2),(RID,rz(RID)-.2)],x,x+.045,m.rafter)
    B(X0+.12,X1-.12,RID-.03,RID+.03,rz(RID)-.3,rz(RID)-.02,m.rafter);B(-1.9,1.9,1.5,3.6,C2+.3,C2+.33,m.kraft)
    # plywood under the shingles, gable studs, a ridge of light
    prism([(RID,rz(RID)-.035),(Y1-.1,rz(Y1-.1)-.035),(Y1-.1,rz(Y1-.1)-.02),(RID,rz(RID)-.02)],X0+.12,X1-.12,m.ply)
    for x0,x1 in((X0+.12,X0+.135),(X1-.135,X1-.12)):prism([(.2,C2+.2),(Y1-.1,C2+.2),(Y1-.1,rz(Y1-.1)-.05),(RID,rz(RID)-.05),(.2,rz(.2)-.05)],x0,x1,m.ply)
    for y in [.55+i*.6 for i in range(12)]:
        for x0,x1 in((X0+.135,X0+.22),(X1-.22,X1-.135)):B(x0,x1,y,y+.045,C2+.24,rz(y)-.12,m.rafter)
    for x,y,w,h,mm in((-1.6,2.8,.6,.45,m.kraft),(-.85,2.9,.5,.35,m.kraft),(-1.5,2.85,.4,.3,m.cream)):B(x,x+w,y,y+.45,C2+.33+(.45 if mm==m.cream else 0),C2+.33+h+(.45 if mm==m.cream else 0),mm,.008)
    S((.2,RID,8.55),.06,m.glow)
    # =============================================================== ground
    g('ground');bpy.ops.mesh.primitive_plane_add(size=48,location=(0,0,0));o=bpy.context.object;o.data.materials.append(mat('lawn',(.05,.085,.03),0,1));put(o)
    # stand-ins for live equipment and planting, only there to cast baked shadow
    px=mat('px',(.42,.44,.46),0,.6);hg=mat('hg',(.03,.07,.03),0,1)
    for a in((7.0,8.1,1.95,3.05,.12,1.3,px),(3.02,3.6,4.2,5.0,F0,-.75,px),(4.6,5.2,5.9,6.5,F0,F0+1.6,px),(1.1,5.3,-1.45,-.75,0,.6,hg),(-5.5,-1.5,-2.95,-2.35,0,.45,hg),(6.0,6.5,4.0,7.4,0,.8,hg)):PROXY.append(box((a[0]+a[1])/2,(a[2]+a[3])/2,a[4],a[1]-a[0],a[3]-a[2],a[5]-a[4],a[6]))
    # =============================================================== light
    A('f1',(3.2,3.4,C1-.06),(3.2,3.4,0),3.6,4.6,105,W);A('f1',(-3.6,3.6,C1-.06),(-3.6,3.6,0),3.0,4.6,95,W2);A('f1',(-.4,2.2,C1-.06),(-.4,2.2,0),1.2,2.4,32,W)
    A('f1',(3.2,6.3,C1-.08),(3.2,7.0,1.6),1.6,.08,26,W2);A('f1',(3.2,6.7,F1+.6),(3.2,5,F1+.3),.8,.4,14,(1,.42,.14))
    for x in(-4.3,-3.55,-2.8):A('f1',(x,4.0,C1-.9),(x,4.0,0),.2,.2,13,W)
    A('f1',(5.0,5.45,F1+1.05),(5.0,5.45,3),.2,.2,5,W);A('f1',(5.0,5.45,F1+.7),(5.0,5.45,0),.2,.2,4,W)
    A('f2',(3.2,3.6,C2-.06),(3.2,3.6,0),3.4,4.4,82,W);A('f2',(-3.8,3.6,C2-.06),(-3.8,3.6,0),2.6,4.4,68,W);A('f2',(-.65,2.0,C2-.06),(-.65,2.0,0),1.8,2.6,48,(1,.86,.7));A('f2',(-.2,5.8,C2-.06),(-.2,5.8,0),1.2,2.0,20,W)
    for x,y in((1.72,7.18),(4.78,7.18),(-3.83,7.18)):A('f2',(x,y-.05,F2+1.0),(x,y+.05,6),.2,.2,5,W);A('f2',(x,y-.1,F2+.68),(x,y-.1,0),.2,.2,3.5,W)
    A('at',(-2.6,2.9,8.3),(-2.6,4.6,6),2.6,.4,150,W);A('at',(2.6,2.9,8.3),(2.6,4.6,6),2.6,.4,150,W);A('at',(0,1.4,6.9),(0,6.2,7.8),5,.3,90,W);A('bs',(-3.1,3.6,C0-.16),(-3.1,3.6,-3),3.6,4.0,66,W2);A('bs',(3.2,5.9,C0-.12),(3.2,5.6,-3),2.4,.5,40,(.86,.93,1));A('bs',(3.0,1.7,C0-.12),(3.2,3.8,-2),2.8,.5,52,(.9,.95,1))
    for x in(-4.5,-2.4,-.4):A('out',(x,-1.0,3.0),(x,-1.0,0),.16,.16,17,W,140)
    for x in(gx0+.18,gx1-.18):A('out',(x,gy-.2,2.1),(x,gy-.6,.4),.14,.3,15,W)
    A('out',(-1.18,-.2,2.05),(-1.18,-.8,1),.1,.25,5,W)
    for x in(1.05,5.35,-5.5):A('out',(x,-1.3 if x>0 else -2.7,.12),(x,-.4,5),.2,.2,16,W2,90)
    A('out',(6.6,.9,.15),(5.75,2.0,4),.2,.2,14,W2,100);A('out',(5.95,4.0,3.0),(7.5,2.4,.4),.3,.3,24,W2)
    for x in(-10.9,-8.6,-6.3):A('out',(x,-3.0,.1),(x,1.4,2.5),.2,.2,7,W2,100)
    A('moon',(-13,-17,15),(0,0,2),11,8,1500,(.52,.68,1));A('moon',(16,-6,9),(5,3,2),5,5,380,(.42,.6,1));A('moon',(6,20,13),(0,6,3),9,7,900,(.5,.66,1))
    sky([(-.05,(.02,.028,.045)),(0,(.50,.33,.27)),(.06,(.28,.30,.43)),(.28,(.07,.14,.32)),(1,(.014,.04,.12))],.6)
    return m
def hide(cut):
    for k in cut:
        for o in GROUP[k]:o.hide_render=True
def glass():
    gm=mat('gls',(1,1,1),0,.02,trans=1);gm.node_tree.nodes['Principled BSDF'].inputs['IOR'].default_value=1.08
    for ax,(a0,a1,z0,z1),t in GLASS:
        o=box((a0+a1)/2,t,z0,a1-a0,.006,z1-z0,gm) if ax=='x' else box(t,(a0+a1)/2,z0,.006,a1-a0,z1-z0,gm);o.visible_shadow=False;o.visible_diffuse=False
VIEWS={'home':((14.5,-19.5,2.6),(-1.6,1,3.6),30),'front':((0,-26,4.5),(0,3,3.0),30),'back':((-15,27,6),(-1,5,3.2),30),'side':((15.5,-6.5,2.2),(6,2.8,2.4),30),
 'cut':((3,-20,4.4),(0,3.5,2.9),30),'living':((2.6,-.2,2.0),(3.4,6,1.35),22),'kitchen':((-3.2,-.6,2.1),(-3.6,6,1.35),22),'base':((2.6,-2.6,-1.0),(3.2,5,-1.4),24),'attic':((.5,-4,8.0),(0,4,6.4),22),'f2':((-.4,-5.4,5.6),(-.4,4,4.5),20)}
ATLAS={'ext':['ext','front','yard'],'in1':['f1','f1f','bs'],'in2':['f2','f2f','at'],'ground':['ground']}
FRONT={'front','f1f','f2f','yard'}
CH={'ext':(('moon','sky'),('out',),('f1','f2','at','bs')),'ground':(('moon','sky'),('out',),('f1','f2','at','bs')),'in1':(('f1',),('bs',),('moon','sky','out')),'in2':(('f2',),('at',),('moon','sky','out'))}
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
    perm=tree([k for k in J if k not in FRONT and k!='ground']);full=tree([k for k in J if k!='ground']);random.seed(1)
    dirs=[Vector((random.gauss(0,1),random.gauss(0,1),random.gauss(0,1))).normalized() for _ in range(40)];tot=cut=0
    for k,o in J.items():
        if k=='ground':continue
        bv=full if k in FRONT else perm;me=o.data;dead=[]
        for p in me.polygons:
            c=p.center;n=p.normal;pts=[c]+[c.lerp(me.vertices[i].co,t) for i in p.vertices for t in(.5,.93)];seen=False
            for q in pts:
                q=q+n*.003
                for d in dirs:
                    if d.dot(n)<.15:continue
                    h=bv.ray_cast(q,d,60)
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
            for l in me.loops:v=me.vertices[l.vertex_index].co;me.uv_layers[0].data[l.index].uv=(v.x/48+.5,v.y/48+.5)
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
    from scipy.ndimage import distance_transform_edt as edt;bake(J,{a:1024 for a in ATLAS},4,['ext','in1','in2'],probe=True)
    for a in('ext','in1','in2'):
        x=np.load(f'{D}/out/probe_{a}.npy').max(2);q,(iy,ix)=edt(x<1e-5,return_indices=True);x=np.where(q<=1.5,x[iy,ix],0);n=x.shape[0];dark={};t=0
        for k in ATLAS[a]:
            me=J[k].data;uv=me.uv_layers[0].data;dark[k]=set()
            for p in me.polygons:
                q=[uv[l].uv for l in p.loop_indices];cx=sum(u[0] for u in q)/len(q);cy=sum(u[1] for u in q)/len(q);m=0
                for u in [(cx,cy)]+[(cx+(u[0]-cx)*f,cy+(u[1]-cy)*f) for u in q for f in(.45,.9)]:
                    i=min(n-1,max(0,int((1-u[1])*n)));j=min(n-1,max(0,int(u[0]*n)));m=max(m,x[i,j])
                if m<2e-4:dark[k].add(p.index)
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
    SC=32767/24.;parts=[];blob=b''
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
    open(D+'/out/glass.json','w').write(json.dumps([[ax,[round(v,3) for v in o],round(t,3)] for ax,o,t in GLASS]))
if __name__=='__main__':
    if sys.argv[1]=='bake':
        z,sp=int(sys.argv[2]),int(sys.argv[3]);only=sys.argv[4].split(',') if len(sys.argv)>4 else None
        reset();build();J=prepare();lit(J)
        if not only or 'export' in only:export(J)
        bake(J,{'ext':z,'in1':z,'in2':z*3//4,'ground':z//2},sp,only)
    if sys.argv[1]=='preview':
        v,w,h,s=sys.argv[2],*map(int,sys.argv[3:6]);reset();build();glass()
        if len(sys.argv)>6:hide(['front','f1f','f2f','ground','yard'])
        cam(*VIEWS[v]);render('v_'+v,w,h,s,.35)
        print('POLYS',{k:sum(len(o.data.polygons) for o in L) for k,L in GROUP.items()})
