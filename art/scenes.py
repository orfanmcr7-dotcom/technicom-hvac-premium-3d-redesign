import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from lib import *
NAVY=[(-.1,(.01,.015,.03)),(.0,(.32,.2,.16)),(.05,(.16,.2,.32)),(.22,(.03,.07,.17)),(1,(.006,.014,.04))]
def commercial():
    sky(NAVY,1.1);random.seed(4)
    deck=mat('deck',(.05,.06,.075),0,.42,bump=.35,scale=9,rv=.32);cop=mat('cop',(.5,.54,.58),.9,.32);par=mat('par',(.11,.13,.16),0,.7,bump=.2)
    box(0,8,-.3,60,44,.3,deck)
    box(0,17,0,60,.35,1.05,par);box(0,17,1.05,60.1,.55,.07,cop)
    u=glb('rtu',(1.2,3.9,.3),-.06);dup(u,(-6.4,9.8,.3),-.06);dup(u,(9.6,7.2,.3),-.06);dup(u,(1.6,10.4,.3),-.06)
    galv=mat('galv',(.55,.6,.65),1,.36,bump=.05,scale=3)
    lg=mat('leg',(.1,.12,.14),.6,.5)
    for x in(6.1,6.35):cyl((x,8,.22),.05,18,lg,'y')
    for i in range(8):box(6.22,1+i*2,0,.6,.14,.16,lg)
    W=[windows('w%d'%i,cw=a,ch=c,lit=l,es=2.2) for i,(a,c,l) in enumerate([(1.1,2.5,.5),(1.7,2.7,.55),(.8,2.3,.42),(2.3,2.5,.48)])]
    for i in range(170):
        d=random.uniform(150,620);x=random.uniform(-1,1)*(d*.95+20);h=random.uniform(8,46)*(1+max(0,1-abs(x-90)/190)*random.random()*2.1)
        box(x,d,-60,random.uniform(18,34),random.uniform(18,34),60+h,random.choice(W))
    haze(.0009,(.4,.5,.72))
    for x in(-6,1.6,9.4):area((x,1.4,5.6),(x,5,.6),3,.3,120,(1,.86,.7),120)
    area((-9,-5,6),(0,4,1),5,4,900,(.55,.72,1));area((16,20,8),(2,6,1),6,3,900,(.3,.5,1))
    cam((-4.3,-2.9,1.75),(2.3,8,2.35),25)
def haze(d,c):
    m=bpy.data.materials.new('haze');m.use_nodes=True;t=m.node_tree;t.nodes.clear();v=t.nodes.new('ShaderNodeVolumeScatter');v.inputs['Density'].default_value=d;v.inputs['Color'].default_value=(*c,1);v.inputs['Anisotropy'].default_value=.3
    o=t.nodes.new('ShaderNodeOutputMaterial');t.links.new(v.outputs[0],o.inputs['Volume']);box(0,390,-70,1600,730,260,m)
def construction():
    sky([(-.1,(.02,.03,.05)),(0,(.45,.42,.44)),(.12,(.2,.32,.55)),(.6,(.05,.12,.3)),(1,(.02,.05,.15))],1.5);random.seed(2)
    conc=mat('conc',(.2,.205,.21),0,.75,bump=.5,scale=5,rv=.2);flo=mat('flo',(.13,.135,.14),0,.32,bump=.12,scale=4,rv=.26);stl=mat('stl',(.09,.1,.12),.7,.45)
    galv=bpy.data.materials.new('sp');galv.use_nodes=True;t=galv.node_tree;b=t.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(.62,.66,.7,1);b.inputs['Metallic'].default_value=1;b.inputs['Roughness'].default_value=.3
    c=t.nodes.new('ShaderNodeTexCoord');w=t.nodes.new('ShaderNodeTexWave');w.bands_direction='Z';w.inputs['Scale'].default_value=2.2;w.inputs['Distortion'].default_value=0;k=t.nodes.new('ShaderNodeBump');k.inputs['Strength'].default_value=.55;k.inputs['Distance'].default_value=.02
    r=t.nodes.new('ShaderNodeValToRGB');r.color_ramp.elements[0].position=.86;t.links.new(c.outputs['Object'],w.inputs[0]);t.links.new(w.outputs['Fac'],r.inputs[0]);t.links.new(r.outputs[0],k.inputs['Height']);t.links.new(k.outputs[0],b.inputs['Normal'])
    H=4.6;box(0,30,-.4,26,72,.4,flo);box(0,30,H+.16,26,72,.3,conc)
    for i in range(86):box(-13+i*.305,30,H+.06,.15,72,.1,stl)
    for j in range(9):
        y=1+j*7.5
        for x in(-8.4,8.4):box(x,y,0,.62,.62,H,conc,.03)
        box(0,y,H-.42,26,.26,.5,stl);box(0,y,H-.45,26,.42,.04,stl);box(0,y,H+.04,26,.42,.04,stl)
    # spiral mains
    def run(x,z,r,y0=-4,y1=60):
        cyl((x,(y0+y1)/2,z),r,y1-y0,galv,'y',64)
        for i in range(int((y1-y0)/3)):
            y=y0+i*3+1.1;cyl((x,y,z),r+.022,.09,galv,'y',64)
            for s in(-1,1):cyl((x+s*(r+.03),y,(z+H)/2),.008,H-z,stl,'z',8)
    run(-1.75,3.45,.52);run(2.1,3.6,.36);run(5.4,3.7,.2)
    for j in range(8):
        y=3.4+j*7.5
        cyl((-4.3,y,3.45),.2,4.4,galv,'x');cyl((-6.5,y,3.2),.2,.62,galv,'z');box(-6.5,y,2.84,.62,.62,.09,mat('gr',(.75,.77,.8),.2,.4),.01)
        cyl((3.8,y+1.2,3.64),.13,3.2,galv,'x')
    red=mat('pipe',(.5,.05,.03),.3,.4);cop=mat('cu',(.8,.36,.18),1,.25);cyl((3.55,28,4.02),.055,64,red,'y');cyl((6.3,28,3.95),.03,64,cop,'y');cyl((6.45,28,3.95),.03,64,cop,'y')
    # edge posts and guard rails
    for x in(-12.8,12.8):
        for j in range(20):cyl((x,-4+j*3.2,.55),.022,1.1,stl)
        for z in(.55,1.05):cyl((x,28,z),.02,66,stl,'y')
    # stacked duct and pallet
    for i,(x,y,z,l) in enumerate([(4.6,8.2,.36,2.6),(5.36,8.2,.36,2.6),(4.98,8.2,.98,2.6)]):
        o=cyl((x,y,z),.36,l,galv,'y',64)
    box(5,8.2,0,1.9,1.4,.02,mat('ply',(.35,.24,.14),0,.7))
    tube=mat('t',(1,1,1),0,.5,(1,.86,.68),32)
    for j in range(9):
        o=box(.35,4.8+j*7.5,4.05,.09,1.7,.05,tube);box(.35,4.8+j*7.5,4.1,.14,1.76,.05,stl);area((.35,4.8+j*7.5,4.0),(.35,4.8+j*7.5,0),.2,1.7,150,(1,.85,.68))
    W=windows('w',2,3.4,.4,es=4)
    for i in range(40):
        s=random.choice((-1,1));box(s*random.uniform(50,130),random.uniform(-10,150),-40,16,16,40+random.uniform(5,45),W)
    area((0,2,.05),(0,9,4.6),5,3,130,(.62,.78,1))
    for j in range(7):area((0,9+j*7.5,.05),(0,9+j*7.5,4),9,2,80,(.85,.86,1))
    area((-15,8,3),(0,12,2),3,8,420,(.5,.7,1));area((15,20,3),(0,20,2),3,10,420,(.45,.65,1))
    cam((-.5,-5.2,1.35),(-.15,14,2.75),24)
def food():
    sky([(0,(.01,.015,.03)),(1,(.01,.015,.03))],.5);random.seed(6)
    ss=mat('ss',(.62,.64,.66),1,.27);dk=mat('dk',(.02,.024,.03),.4,.4);wh=mat('wh',(.8,.8,.78),0,.3)
    tile=bpy.data.materials.new('tile');tile.use_nodes=True;t=tile.node_tree;b=t.nodes['Principled BSDF'];b.inputs['Roughness'].default_value=.12
    g=t.nodes.new('ShaderNodeNewGeometry');s=t.nodes.new('ShaderNodeSeparateXYZ');cc=t.nodes.new('ShaderNodeCombineXYZ');ad=t.nodes.new('ShaderNodeMath')
    t.links.new(g.outputs['Position'],s.inputs[0]);t.links.new(s.outputs[0],ad.inputs[0]);t.links.new(s.outputs[1],ad.inputs[1]);t.links.new(ad.outputs[0],cc.inputs[0]);t.links.new(s.outputs[2],cc.inputs[1])
    br=t.nodes.new('ShaderNodeTexBrick');br.inputs['Scale'].default_value=1;br.inputs['Brick Width'].default_value=.3;br.inputs['Row Height'].default_value=.1;br.inputs['Mortar Size'].default_value=.0035;br.inputs['Color1'].default_value=(.03,.055,.1,1);br.inputs['Color2'].default_value=(.045,.075,.13,1);br.inputs['Mortar'].default_value=(.16,.18,.2,1)
    t.links.new(cc.outputs[0],br.inputs[0]);t.links.new(br.outputs[0],b.inputs['Base Color']);bp=t.nodes.new('ShaderNodeBump');bp.invert=True;bp.inputs['Strength'].default_value=.4;bp.inputs['Distance'].default_value=.01;t.links.new(br.outputs[1],bp.inputs['Height']);t.links.new(bp.outputs[0],b.inputs['Normal'])
    flo=mat('fl',(.07,.075,.082),0,.24,bump=.05,scale=8,rv=.07)
    box(0,4,-.1,18,18,.1,flo);box(0,6.2,0,18,.2,3.6,tile);box(-5.2,2,0,.2,9,3.6,tile);box(0,4,3.4,18,18,.1,mat('cl',(.12,.14,.17),0,.8))
    for x in(-2.6,.6,3.8):box(x,2.2,3.37,.28,2.6,.03,mat('pn',(1,1,1),0,.5,(.82,.91,1),9));area((x,2.2,3.34),(x,2.2,0),.3,2.6,75,(.85,.92,1))
    # reach-in glass-door refrigeration on the left wall
    glow=mat('glow',(1,1,1),0,.5,(.75,.88,1),7);gl=mat('gl',(1,1,1),0,.02,trans=1);gl.node_tree.nodes['Principled BSDF'].inputs['IOR'].default_value=1.06
    cols=[(.75,.2,.08),(.8,.55,.12),(.12,.4,.16),(.75,.75,.7),(.5,.08,.08),(.1,.25,.55)];cm=[mat('c%d'%i,c,0,.4) for i,c in enumerate(cols)]
    for k in range(4):
        y=1.1+k*1.18;x=-4.62
        box(x-.4,y,0,.06,1.14,2.35,ss);box(x,y-.55,.0,.86,.05,2.35,ss);box(x,y+.55,0,.86,.05,2.35,ss);box(x,y,0,.86,1.14,.24,ss);box(x,y,2.12,.86,1.14,.26,ss)
        box(x+.4,y-.5,.3,.03,.03,1.78,glow);box(x-.36,y,.3,.01,1.0,1.78,wh)
        [area((x+.38,y+q,1.2),(x-.2,y+q*.2,1.2),.05,1.7,16,(.85,.93,1)) for q in(-.48,.48)]
        for sh in range(5):
            z=.3+sh*.36;box(x,y,z,.7,1.06,.012,ss)
            for i in range(9):
                for d in(0,.17,.34):
                    if random.random()<.88:
                        h=random.uniform(.15,.25);cyl((x+.24-d,y-.45+i*.112,z+.012+h/2),.042,h,random.choice(cm),'z',20)
        for q in(-.53,.53):box(x+.44,y+q,.26,.04,.05,1.86,dk)
        for z in(.26,2.07):box(x+.44,y,z,.04,1.1,.05,dk)
        box(x+.44,y,.31,.008,1.0,1.76,gl);cyl((x+.5,y+.42,1.2),.012,.5,ss,'z',16)
    # cook line on back wall
    for i,x in enumerate((-2.9,-1.7,-.5,.7,1.9,3.1,4.3)):
        box(x,5.65,.12,1.17,.86,.76,ss,.01);box(x,5.65,.88,1.19,.92,.05,ss,.008);box(x,5.2,.76,1.1,.03,.09,dk)
        for q in range(5):cyl((x-.42+q*.21,5.17,.805),.024,.04,ss,'y',20)
        if i in(1,2,4):
            for a in(-.28,.28):
                for c in(-.2,.2):
                    bpy.ops.mesh.primitive_torus_add(location=(x+a,5.65+c,.955),major_radius=.11,minor_radius=.012);bpy.context.object.data.materials.append(dk)
        if i in(0,3,5):box(x,5.2,.24,.96,.03,.46,ss,.01);cyl((x,5.14,.66),.014,.8,ss,'x',16)
    for x,z,r,h in((-1.98,.97,.16,.24),(-.22,.97,.2,.32),(1.62,.97,.14,.18),(-.78,.97,.13,.12)):
        cyl((x,5.62,z+h/2),r,h,ss);cyl((x,5.62,z+h),r+.01,.012,ss);cyl((x+r+.09,5.5,z+h*.75),.012,.2,ss,'x',12)
    # exhaust canopy
    import bmesh
    me=bpy.data.meshes.new('hood');bm=bmesh.new();P=[(4.75,z) for z in()] ;prof=[(4.72,2.12),(4.72,2.34),(5.35,2.95),(6.1,2.95),(6.1,2.12),(6.05,2.12),(6.05,2.6),(4.78,2.3),(4.78,2.12)]
    a=[bm.verts.new((-3.5,y,z)) for y,z in prof];c=[bm.verts.new((4.9,y,z)) for y,z in prof]
    for i in range(len(prof)):j=(i+1)%len(prof);bm.faces.new((a[i],a[j],c[j],c[i]))
    bm.faces.new(a);bm.faces.new(c[::-1]);bm.normal_update();bmesh.ops.recalc_face_normals(bm,faces=bm.faces);bm.to_mesh(me);o=bpy.data.objects.new('hood',me);bpy.context.collection.objects.link(o);me.materials.append(ss)
    for x in(-2,0,2,4):box(x,5.4,2.36,.7,.12,.03,mat('hl',(1,1,1),0,.5,(1,.82,.6),26));area((x,5.35,2.3),(x,5.5,.9),.8,.2,36,(1,.82,.6))
    cyl((.7,5.6,3.2),.34,.6,ss)
    # island with pass shelf
    box(1.35,2.45,.86,4.3,1.1,.05,ss,.008);box(1.35,2.45,.2,4.1,.95,.03,ss)
    for x in(-.7,3.4):
        for y in(1.98,2.92):cyl((x,y,.43),.024,.86,ss,'z',16)
    for x in(-.6,3.3):cyl((x,2.85,1.35),.016,.95,ss,'z',16)
    box(1.35,2.85,1.52,4.1,.4,.03,ss)
    pl=mat('pl',(.82,.82,.8),0,.15)
    for x in(.1,.55,1.0):
        for i in range(9):cyl((x,2.85,1.56+i*.016),.135,.009,pl)
    for x,y in((.2,2.3),(.85,2.35),(1.5,2.28)):
        cyl((x,y,.92),.15,.014,pl);
        for i in range(9):
            bpy.ops.mesh.primitive_ico_sphere_add(radius=random.uniform(.02,.036),subdivisions=2,location=(x+random.uniform(-.06,.06),y+random.uniform(-.06,.06),.95));bpy.context.object.data.materials.append(random.choice(cm[:3]))
    box(2.6,2.35,.91,.62,.4,.03,mat('wood',(.32,.18,.09),0,.5),.006)
    for x in(-.1,.95,2.0,3.05):
        cyl((x,2.4,2.62),.006,1.5,dk,'z',8);bpy.ops.mesh.primitive_cone_add(radius1=.17,radius2=.045,depth=.2,location=(x,2.4,1.94));bpy.context.object.data.materials.append(dk)
        bpy.ops.mesh.primitive_uv_sphere_add(radius=.045,location=(x,2.4,1.87));bpy.context.object.data.materials.append(mat('blb',(1,1,1),0,.5,(1,.7,.4),50));area((x,2.4,1.84),(x,2.4,0),.2,.2,22,(1,.74,.46),130)
    area((3,-3,3.2),(0,3,1),5,2,60,(.5,.68,1));area((1,2.2,2.2),(1,5.4,2.7),6,.5,45,(.7,.82,1));area((6.5,2,3),(1,3,1),2,3,70,(.45,.65,1))
    cam((2.5,-2.7,1.62),(-.55,4.6,1.5),24,fstop=5.6,focus=5.6)
def residential():
    sky([(-.1,(.03,.04,.06)),(0,(.75,.42,.28)),(.07,(.34,.34,.44)),(.3,(.06,.13,.3)),(1,(.01,.03,.1))],.62);random.seed(8)
    st=mat('st',(.62,.62,.6),0,.8,bump=.12,scale=30);dk=mat('dk',(.018,.022,.028),.3,.45);cc=mat('cc',(.3,.31,.32),0,.6,bump=.2,scale=10,rv=.2)
    wd=bpy.data.materials.new('wd');wd.use_nodes=True;t=wd.node_tree;b=t.nodes['Principled BSDF'];b.inputs['Roughness'].default_value=.5
    g=t.nodes.new('ShaderNodeNewGeometry');mp=t.nodes.new('ShaderNodeMapping');mp.inputs['Scale'].default_value=(9,9,.6);n=t.nodes.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=2;n.inputs['Detail'].default_value=8;r=t.nodes.new('ShaderNodeValToRGB')
    t.links.new(g.outputs['Position'],mp.inputs[0]);t.links.new(mp.outputs[0],n.inputs[0]);t.links.new(n.outputs[0],r.inputs[0]);r.color_ramp.elements[0].color=(.09,.04,.018,1);r.color_ramp.elements[1].color=(.36,.18,.085,1);t.links.new(r.outputs[0],b.inputs['Base Color'])
    gls=mat('gls',(1,1,1),0,.02,trans=1);gls.node_tree.nodes['Principled BSDF'].inputs['IOR'].default_value=1.12
    gr=mat('gr',(.025,.045,.018),0,.9,bump=1,scale=14);gd=box(0,10,-.5,120,80,.5,gr)
    inn=mat('in',(.7,.62,.52),0,.7);fl=mat('flo',(.32,.19,.1),0,.35)
    def room(x0,x1,y0,y1,z0,h,mull,e):
        """open-front lit room with mullions; front at y0"""
        cx,w=(x0+x1)/2,x1-x0;d=y1-y0
        box(cx,y1,z0,w,.1,h,inn);box(cx,(y0+y1)/2,z0,w,d,.05,fl);box(cx,(y0+y1)/2,z0+h-.05,w,d,.05,inn);box(x0,(y0+y1)/2,z0,.1,d,h,inn);box(x1,(y0+y1)/2,z0,.1,d,h,inn)
        area((cx,(y0+y1)/2,z0+h-.12),(cx,(y0+y1)/2,z0),w*.7,d*.6,e,(1,.72,.42))
        box(cx,y0,z0,w,.02,h,gls)
        for i in range(mull+1):box(x0+i*w/mull,y0-.02,z0,.07,.12,h,dk)
        for z in(z0,z0+h-.07):box(cx,y0-.02,z,w,.12,.07,dk)
    # ground floor
    box(0,9,0,15.4,7.6,.18,cc)
    room(-3.4,4.2,5.4,11,.18,2.9,5,330);box(-5.5,8.4,.18,4.1,6.4,2.9,wd);box(6,8.4,.18,3.5,6.2,2.9,st)
    box(-5.4,5.16,.18,1.15,.06,2.35,dk);cyl((-4.95,5.1,1.3),.015,.7,mat('h',(.6,.6,.6),1,.3))
    box(.1,8.2,3.08,16.4,8.4,.34,dk,.01)
    # upper volume
    room(-1.2,6.4,5.2,10.5,3.42,2.75,4,240);box(-2.9,8.0,3.42,3.4,5.6,2.75,st);box(1.8,7.9,6.17,11.6,7.4,.3,st,.01)
    # furniture
    so=mat('so',(.25,.27,.3),0,.9);box(.2,8.7,.23,2.6,.95,.42,so,.05);box(.2,9.1,.5,2.6,.22,.45,so,.05);box(.2,7.6,.23,1.2,.6,.32,fl,.02)
    box(2.2,10.9,1.4,1.5,.03,1,mat('art',(.06,.13,.28),0,.6));cyl((3.4,8.7,1.0),.012,1.6,dk);cyl((3.4,8.7,1.85),.2,.28,mat('lamp',(1,1,1),0,.5,(1,.7,.4),7))
    box(3.4,9.5,3.47,2,1.6,.5,mat('bed',(.7,.7,.7),0,.9),.08)
    for x in(-1.3,-.1,1.1):cyl((x+1.4,7.4,2.75),.005,.6,dk);cyl((x+1.4,7.4,2.42),.09,.12,mat('p',(1,1,1),0,.5,(1,.72,.42),12))
    # terrace, steps, path
    box(.4,3.4,0,9.4,3.9,.12,cc,.01)
    for i in range(6):box(-5.4,3.9-i*1.25,-.02,1.7,1.0,.08,cc,.01)
    for i in range(5):area((-6.6,3.8-i*1.7,.4),(-5.4,3.8-i*1.7,0),.1,.1,5,(1,.75,.45))
    # condensing unit on its pad beside the house
    box(9.1,4.9,0,2.1,2.1,.14,cc,.01);u=glb('svc',(9.1,4.9,.14),.35,.82);dup(u,(9.15,7.2,.14),.35).scale=(.82,)*3
    area((7.7,4.4,2.75),(9,4.8,.6),.25,.25,70,(1,.86,.68));area((3,-9,9),(2,1,0),9,5,520,(.45,.62,1));area((10.6,1.2,2.6),(9.1,4.9,.7),1,1,70,(.55,.72,1))
    # planting: clipped hedges and trees made from scattered leaves
    lf=mat('lf',(.03,.075,.025),0,.55);lf.use_backface_culling=False
    def leaves(pts,sz):
        v=[];f=[]
        for p in pts:
            a,bb=random.uniform(0,6.28),random.uniform(-1,1);dx=(math.cos(a)*sz,math.sin(a)*sz,bb*sz*.6);dy=(-math.sin(a)*sz*.45,math.cos(a)*sz*.45,random.uniform(-.4,.4)*sz);i=len(v)
            v+=[tuple(p[k]-dx[k] for k in range(3)),tuple(p[k]+dy[k] for k in range(3)),tuple(p[k]+dx[k] for k in range(3)),tuple(p[k]-dy[k] for k in range(3))];f.append((i,i+1,i+2,i+3))
        me=bpy.data.meshes.new('l');me.from_pydata(v,[],f);me.materials.append(lf);o=bpy.data.objects.new('l',me);bpy.context.collection.objects.link(o)
    def hedge(x,y,w,d,h,n):
        box(x,y,0,w*.9,d*.85,h*.92,gr);leaves([(x+random.uniform(-.5,.5)*w,y+random.uniform(-.5,.5)*d,random.uniform(0,1)**.6*h) for _ in range(n)],.05)
    hedge(12.6,6.5,1,8,1.5,24000);hedge(-10.6,5,3,1,1.0,12000);hedge(6.6,2.6,2.2,.8,.55,9000);hedge(-9.2,1.2,1,5,.6,11000)
    bark=mat('bk',(.05,.035,.025),0,.9)
    for x,y,h,rr,n in((-11.5,9,7.2,2.6,38000),(14.5,14,9,3.2,38000),(-16,17,9,3.6,30000),(3,20,9.5,3.4,26000),(-5,21,8.6,3.2,22000),(20,20,9,3.6,22000),(10,24,10,3.6,20000)):
        cyl((x,y,h*.35),.12,h*.7,bark,'z',12);P=[]
        blobs=[(x+random.gauss(0,rr*.45),y+random.gauss(0,rr*.45),h*.72+random.gauss(0,rr*.36),rr*random.uniform(.14,.3)) for _ in range(46)]
        for _ in range(n):
            c=random.choice(blobs);q=[random.gauss(0,1) for _ in range(3)];l=math.sqrt(sum(k*k for k in q));k=c[3]*random.random()**.4*1.15/l;P.append((c[0]+q[0]*k,c[1]+q[1]*k,c[2]+q[2]*k))
        leaves(P,.13)
    # lawn blades in the visible foreground
    v=[];f=[]
    for _ in range(150000):
        x,y=random.uniform(-13,16),-7+(random.random()**1.3)*15
        if(-4.4<x<5.2 and 1.4<y<5.4)or(-6.3<x<-4.5 and y<4.5)or y>6 and -8<x<8:continue
        a=random.uniform(0,6.28);h=random.uniform(.035,.085);w=.005;i=len(v);v+=[(x-math.cos(a)*w,y-math.sin(a)*w,0),(x+math.cos(a)*w,y+math.sin(a)*w,0),(x+random.uniform(-.02,.02),y+random.uniform(-.02,.02),h)];f.append((i,i+1,i+2))
    me=bpy.data.meshes.new('g');me.from_pydata(v,[],f);me.materials.append(mat('gb',(.05,.1,.03),0,.6));bpy.context.collection.objects.link(bpy.data.objects.new('g',me))
    cam((9.6,-7.6,1.55),(1.6,7,2.75),25)
def studio(f,c,to,lens,exp=0):
    sky([(0,(.004,.008,.016)),(.5,(.006,.012,.026)),(1,(.004,.008,.02))],1);flo=mat('f',(.018,.03,.05),.1,.3,bump=.06,scale=6,rv=.1);box(0,0,-.3,80,80,.08,flo);glb(f)
    area((-4,-5,6.5),(0,0,.8),5,2.2,520,(.95,.97,1));area((6,5,4.5),(0,0,1),1.2,6,900,(.16,.42,1));area((-7,1.5,3),(0,0,1),1,5,260,(.6,.78,1));area((0,0,7),(0,0,0),6,.8,220);area((4,-7,1.6),(0,0,1),3,3,80,(.7,.82,1))
    cam(c,to,lens)
def rtu():studio('rtu',(4.6,-6.9,2.3),(0,0,.85),44)
def rack():studio('rack',(-3.6,-6.6,2.0),(.1,0,1.45),44)
def svc():studio('svc',(3.1,-4.6,2.1),(0,0,.8),44)
if __name__=='__main__':
    n,w,h,s=sys.argv[1],*map(int,sys.argv[2:5]);reset();globals()[n]();render(n+(sys.argv[5] if len(sys.argv)>5 else ''),w,h,s)
