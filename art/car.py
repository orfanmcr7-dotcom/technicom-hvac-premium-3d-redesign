"""Two blacked-out cars, modelled from measurements: a tall square-cut luxury SUV and a low sports car. No maker's badge on either.
   python car.py preview <suv|gt> <w> <h> <spp> [angle]      python car.py export
   Own frame: x right, y back (nose at -y), z up, wheels on z=0. s runs from the front bumper to the back one."""
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from lib import *
import numpy as np
SPEC={
 'suv':dict(L=5.06,W=1.0,axles=(.92,3.92),R=.405,TW=.285,rim=.315,arch=.462,sec=7.5,front=(.50,3.2),rear=(.34,3.8),
   top=[(0,.90),(.06,.99),(.18,1.055),(.6,1.10),(1.3,1.145),(2.2,1.135),(4.2,1.15),(4.9,1.145),(5.02,1.11),(5.06,1.06)],bot=[(0,.36),(.25,.30),(.6,.27),(4.3,.27),(4.8,.38),(5.06,.46)],
   lean=(.10,.06),glass=dict(z0=1.06,z1=1.765,crown=.05,f=(1.24,1.42),r=(5.02,-.40),w=(.945,-.215),n=(4.2,5.6),band=1.70),
   lampz=(.875,.958),lampy=(.50,.945),grille=(-.47,.47,.80,.955),intake=(-.66,.66,.40,.56),tailz=(.66,1.06),doors=(1.70,2.78,3.60),mirror=(1.78,1.17)),
 'gt':dict(L=4.58,W=.99,axles=(.98,3.66),R=.355,TW=.315,rim=.285,arch=.392,sec=3.6,front=(.95,2.5),rear=(.55,3.0),
   top=[(0,.46),(.1,.56),(.4,.67),(.95,.80),(1.5,.85),(2.6,.84),(3.6,.93),(4.2,.90),(4.45,.84),(4.58,.76)],bot=[(0,.20),(.4,.13),(4.0,.13),(4.35,.24),(4.58,.36)],
   lean=(.05,-.05),glass=dict(z0=.72,z1=1.135,crown=.05,f=(.98,2.55),r=(4.25,-3.9),w=(.88,-.62),n=(2.8,3.2),band=1.13),
   lampz=(.56,.615),lampy=(.52,.90),grille=(-.30,.30,.24,.34),intake=(-.80,.80,.20,.34),tailz=(.70,.74),doors=(1.55,2.75),mirror=(1.62,.93)),
}
CURVES={}
def curve(K,s):
    """smooth curve through key points, no overshoot"""
    k=tuple(K)
    if k not in CURVES:
        from scipy.interpolate import PchipInterpolator
        x,y=zip(*k);t=np.linspace(x[0],x[-1],4001);CURVES[k]=(t,PchipInterpolator(x,y)(t))
    return np.interp(s,*CURVES[k])
class Shape:
    def __init__(q,k):
        q.p=SPEC[k];q.k=k;q.L=q.p['L']
    def half(q,s):
        p=q.p;(a,m),(b,n)=p['front'],p['rear'];f=np.clip(s/a,0,1);r=np.clip((q.L-s)/b,0,1);w=(1-(1-f)**m)**(1/m)*(1-(1-r)**n)**(1/n)
        hips=.985+.015*np.exp(-((s-p['axles'][0])/.55)**2)+(.02 if q.k=='gt' else .012)*np.exp(-((s-p['axles'][1])/.6)**2);return p['W']*w*hips
    def zr(q,s):return curve(q.p['bot'],s),curve(q.p['top'],s)
    def tum(q,S):return 1-.022*np.clip(S-.1,0,1)**1.6-.045*np.clip(-S-.25,0,1)**1.5  # sides lean in above the waist and tuck under below it
    def side(q,s,z):
        a,b=q.zr(s);S=np.clip((z-(a+b)/2)/((b-a)/2),-1,1);n=q.p['sec'];return q.half(s)*(1-abs(S)**n)**(1/n)*q.tum(S)
    def shear(q,s,z):
        f,r=q.p['lean'];t=np.clip((z-.35)/.7,0,1);e=lambda x:np.clip(x,0,1)**2*(3-2*np.clip(x,0,1));return s+f*t**1.4*(1-e(s/.75))-r*t**1.4*(1-e((q.L-s)/.7))+.10*(1-t)**3*(1-e(s/.6))-.10*(1-t)**3*(1-e((q.L-s)/.6))
    def pt(q,s,x,z):return (x,q.shear(s,z)-q.L/2,z)
    def nose(q,x,z,back=False):
        """where the front (or back) skin is, x across and z up"""
        lo,hi=(0,q.p['front'][0]) if not back else (0,q.p['rear'][0])
        for _ in range(40):
            m=(lo+hi)/2;s=m if not back else q.L-m
            if q.side(s,z)<abs(x):lo=m
            else:hi=m
        return hi if not back else q.L-hi
OUT=[]
def new(v,f,m,smooth=True,name='c'):
    me=bpy.data.meshes.new(name);me.from_pydata([tuple(map(float,p)) for p in v],[],f);me.materials.append(m);o=bpy.data.objects.new(name,me);bpy.context.collection.objects.link(o)
    import bmesh;b=bmesh.new();b.from_mesh(me);bmesh.ops.remove_doubles(b,verts=b.verts,dist=1e-5);bmesh.ops.dissolve_degenerate(b,edges=b.edges,dist=1e-6);bmesh.ops.recalc_face_normals(b,faces=b.faces);b.to_mesh(me);b.free()
    for p in me.polygons:p.use_smooth=smooth
    OUT.append(o);return o
def grid(P,close=False):
    n,m=len(P),len(P[0]);f=[]
    for i in range(n-1):
        for j in range(m if close else m-1):k=(j+1)%m;f.append((i*m+j,i*m+k,(i+1)*m+k,(i+1)*m+j))
    return [p for r in P for p in r],f
def bodyshell(q,M):
    p=q.p;n=p['sec'];a=p['front'][0];b=p['rear'][0];c=lambda k,l:l*(1-np.cos(np.linspace(0,np.pi/2,k)))
    S=np.concatenate([c(20,a)[:-1],np.linspace(a,q.L-b,46),q.L-c(18,b)[::-1][1:]]);V=np.linspace(0,2*np.pi,73)[:-1];P=[]
    for s in S:
        lo,hi=q.zr(s);r=[]
        for v in V:
            C,Z=np.cos(v),np.sin(v);cs=np.sign(C)*abs(C)**(2/n);sn=np.sign(Z)*abs(Z)**(2/n);z=(lo+hi)/2+(hi-lo)/2*sn;x=q.half(s)*cs*q.tum(sn);r.append(q.pt(s,x,z))
        P.append(r)
    v,f=grid(P,True);o=new(v,f,M['paint'],name='body');ref=o.copy();ref.data=o.data.copy();bpy.context.collection.objects.link(ref)
    # wheel wells, cut out of the shell; the shading of the uncut shell is kept
    for ax in p['axles']:
        for sgn in(-1,1):
            k=cyl((sgn*(p['W']-.17),ax-q.L/2,p['R']),p['arch'],.62,M['dark'],'x',72);m=o.modifiers.new('b','BOOLEAN');m.operation='DIFFERENCE';m.solver='EXACT';m.object=k;m.material_mode='TRANSFER'
            bpy.context.view_layer.objects.active=o;bpy.ops.object.modifier_apply(modifier='b');bpy.data.objects.remove(k)
    m=o.modifiers.new('n','DATA_TRANSFER');m.object=ref;m.use_loop_data=True;m.data_types_loops={'CUSTOM_NORMAL'};m.loop_mapping='POLYINTERP_NEAREST';bpy.context.view_layer.objects.active=o;bpy.ops.object.modifier_apply(modifier='n');bpy.data.objects.remove(ref)
    # satin lip round each arch
    for ax in p['axles']:
        for sgn in(-1,1):
            P=[]
            for t in np.linspace(-.42,np.pi+.42,54):
                r=[]
                for d,h in((-.012,-.03),(-.010,.012),(.012,.017),(.040,.013),(.050,.0)) if q.k=='suv' else ((-.010,-.03),(-.008,.004),(.004,.006),(.014,.004),(.020,.0)):
                    R=p['arch']+d;s=ax+R*np.cos(t);z=p['R']+R*np.sin(t);lo,hi=q.zr(s);zz=np.clip(z,lo+.03,hi-.05);x=q.side(s,zz)+h;r.append((sgn*x,s-q.L/2,zz))
                P.append(r)
            v,f=grid(P);new(v,f,M['trim'],name='lip')
def cabin(q,M):
    g=q.p['glass'];h=g['z1']-g['z0'];levels=list(np.linspace(0,1,26))+[1+.0];P=[];U=np.linspace(0,2*np.pi,97)[:-1]
    def ringat(z,inset=0,lift=0):
        d=z-g['z0'];f0=g['f'][0]+g['f'][1]*d*(1+.10*d);r0=g['r'][0]+g['r'][1]*d*(1-.12*d);w=g['w'][0]+g['w'][1]*d*(1+.15*d);c=(f0+r0)/2;a=(r0-f0)/2;t=np.clip(d/h,0,1);n=g['n'][0]+(g['n'][1]-g['n'][0])*t;r=[]
        for u in U:
            C,S=np.cos(u),np.sin(u);x=np.sign(C)*abs(C)**(2/n)*w*inset_(inset,w);y=np.sign(S)*abs(S)**(2/n)*a*inset_(inset,a);r.append((x,c+y-q.L/2,z+lift))
        return r
    inset_=lambda i,w:max(0,1-i/w) if i<9 else 0
    side=[ringat(g['z0']+h*t) for t in np.linspace(0,1,24)];zb=g['band'];kb=[i for i,r in enumerate(side) if r[0][2]<=zb+1e-6][-1]
    v,f=grid(side[:kb+1],True);new(v,f,M['glass'],name='glass')
    roof=side[kb:]
    if q.k=='suv':
        for s in(2.80,3.66,4.42):
            for sg in(-1,1):
                P=[]
                for r in side[1:kb+1]:
                    z=r[0][2];X=[a for a in r if a[0]*sg>0];ys=np.array([a[1] for a in X]);xs=np.array([a[0] for a in X]);o=np.argsort(ys);y0=s-q.L/2+(z-1.06)*(.0 if s>2.1 else .0)-(z-1.4)*(.10 if s>3 else 0);P.append([(np.interp(y0+e,ys[o],xs[o])+sg*.003,y0+e,z) for e in(-.032,.032)])
                v,f=grid(P);new(v,f,M['trim'],name='trim')
    for a in np.linspace(0,np.pi/2,9)[1:]:roof.append(ringat(g['z1'],.10*np.sin(a) if False else .085*(1-np.cos(a)),.045*np.sin(a)))
    top=roof[-1];cx=np.mean([p[1] for p in top]);zt=top[0][2]
    for k in np.linspace(1,0,9)[1:]:roof.append([(x*k,cx+(y-cx)*k,zt+(g['crown']-.045)*(1-k*k)) for x,y,z in top])
    v,f=grid(roof,True);o=new(v,f,M['paint'],name='roof')
def patch(q,M,mat,A,B,na,nb,off,face,smooth=True):
    """thin panel that follows the skin. face: side (s,z), nose or tail (x,z)"""
    P=[]
    for a in np.linspace(*A,na):
        r=[]
        for b in np.linspace(*B,nb):
            if face[0]=='s':
                sg=1 if face[1]=='+' else -1;x=q.side(a,b)+off;y=q.shear(a,b)-q.L/2;r.append((sg*x,y,b))
            else:
                back=face=='tail';s=q.nose(a,b,back);r.append((a*(1+off/.9),q.shear(s,b)-q.L/2+(off if back else -off),b))
        P.append(r)
    v,f=grid(P);return new(v,f,M[mat],smooth,name=mat)
def wheel(q,M,x,y,sg):
    p=q.p;R,W,r=p['R'],p['TW'],p['rim'];prof=[(r-.004,-W/2+.012),(r+.012,-W/2),(R-.045,-W/2-.006),(R-.014,-W/2+.018),(R-.002,-W/2+.05),(R,-W/4),(R,W/4),(R-.002,W/2-.05),(R-.014,W/2-.018),(R-.045,W/2+.006),(r+.012,W/2),(r-.004,W/2-.012)]
    def lathe(pr,mt,n=56,sm=True):
        P=[[(x+sg*b,y+a*np.cos(t),R+a*np.sin(t)) for a,b in pr] for t in np.linspace(0,2*np.pi,n+1)[:-1]];P.append(P[0]);v,f=grid(P);return new(v,f,M[mt],sm,name=mt)
    lathe(prof,'tyre');lathe([(r+.002,W/2-.004),(r-.004,W/2+.004),(r-.020,W/2+.002),(r-.026,W/2-.03),(r-.034,-W/2+.02)],'rim');lathe([(.0001,W/2-.075),(.052,W/2-.075),(.060,W/2-.085),(.062,W/2-.13)],'rim',28);lathe([(.07,W/2-.150),(r-.055,W/2-.150)],'disc',40)
    k=10 if q.k=='suv' else 5
    for i in range(k):
        t=i/k*2*np.pi;pair=(-.075,.075) if k==10 else (-.17,.17)
        for d in pair:
            a0,a1=t+d*2.2*(.35 if k==10 else .7),t+d;w0,w1=.014,.010 if k==10 else .013;V=[]
            for a,rr,w,zz in((a0,.045,w0,W/2-.080),(a1*.5+a0*.5,r*.55,w1*1.05,W/2-.042),(a1,r-.012,w1,W/2-.012)):
                c,s=np.cos(a),np.sin(a)
                for e,dz in((-1,-.030),(-.72,0),(.72,0),(1,-.030)):V.append((x+sg*(zz+dz),y+c*rr-s*w*e*1.0,R+s*rr+c*w*e))
            F=[(j*4+i2,j*4+i2+1,(j+1)*4+i2+1,(j+1)*4+i2) for j in range(2) for i2 in range(3)];new(V,F,M['rim'],False,name='rim')
    P=[]  # caliper
    for t in np.linspace(.5,1.35,9):P.append([(x+sg*b,y+a*np.cos(t),R+a*np.sin(t)) for a,b in((r-.12,W/2-.10),(r-.118,W/2-.075),(r-.045,W/2-.075),(r-.043,W/2-.10))])
    v,f=grid(P);new(v,f,M['calip'],False,name='calip')
def soft(c,s,m,r,seg=3):
    o=box(c[0],c[1],c[2]-s[2]/2,*s,m);b=o.modifiers.new('b','BEVEL');b.width=r;b.segments=seg;bpy.context.view_layer.objects.active=o;bpy.ops.object.modifier_apply(modifier='b')
    for f in o.data.polygons:f.use_smooth=True
    OUT.append(o);return o
def build(k,M):
    q=Shape(k);p=q.p;OUT.clear();bodyshell(q,M);cabin(q,M);L2=q.L/2
    for ax in p['axles']:
        for sg in(-1,1):wheel(q,M,sg*(p['W']-p['TW']/2-.012),ax-L2,sg)
        new(*grid([[(x,ax-L2+.02*np.cos(t),p['R']+.02*np.sin(t)) for t in np.linspace(0,6.283,8)] for x in(-.8,.8)]),M['dark'],name='dark')
    B=patch;z0,z1=p['lampz'];y0,y1=p['lampy']
    for sg in(-1,1):
        a,b=sorted((sg*y0,sg*y1));B(q,M,'lens',(a,b),(z0,z1),18,5,.004,'nose');h=(z1-z0)
        B(q,M,'lamp',(a+.012,b-.012),(z1-h*.24,z1-h*.10),18,2,.009,'nose')
        if k=='suv':
            B(q,M,'lamp',(a+.012,b-.012),(z0+h*.10,z0+h*.18),18,2,.009,'nose')
            for i in range(3):c=sg*(y0+.09+i*.105);B(q,M,'lamp',(c-.032,c+.032),(z0+h*.34,z0+h*.62),4,3,.008,'nose')
        t0,t1=p['tailz']
        if k=='suv':a,b=sorted((sg*.80,sg*.905));B(q,M,'lens',(a,b),(t0,t1),7,14,.004,'tail');c=sg*.855;B(q,M,'tail',(c-.010,c+.010),(t0+.03,t1-.03),2,14,.008,'tail')
        for s in p['doors']:B(q,M,'dark',(s-.004,s+.004),(q.zr(s)[0]+.12,q.zr(s)[1]-.05),2,16,.0025,'s+' if sg>0 else 's-')
        S='s+' if sg>0 else 's-'
        if k=='suv':
            B(q,M,'dark',(1.02+.38,1.64),(1.072,1.079),6,2,.003,S);B(q,M,'trim',(1.42,4.0-.58),(.345,.43),30,4,.006,S);B(q,M,'lens',(1.555,1.60),(.66,1.0),3,10,.006,S);[B(q,M,'chrome',(1.560,1.595),(.70+i*.06,.712+i*.06),2,2,.011,S) for i in range(5)]
            for s in(2.52,3.42):B(q,M,'trim',(s,s+.17),(.945,.97),4,3,.008,S)
        else:B(q,M,'dark',(2.75,3.12),(.42,.68),8,6,.004,S);B(q,M,'trim',(1.4,3.2),(.18,.24),20,3,.010,S)
        ms,mz=p['mirror'];mx=p['W']+(.075 if k=='suv' else -.06);soft((sg*mx,ms-L2,mz),(.20,.12,.135 if k=='suv' else .10),M['paint'],.045);soft((sg*(mx-.11),ms-L2+.01,mz-.07),(.16,.05,.03),M['dark'],.01)
    a,b,c,d=p['grille'];B(q,M,'mesh',(a,b),(c,d),18,6,.003,'nose')
    if k=='suv':
        for i in range(4):z=c+.018+i*(d-c-.03)/3.4;B(q,M,'trim',(a+.01,b-.01),(z,z+.012),18,2,.012,'nose')
        a2,b2,c2,d2=p['intake'];B(q,M,'mesh',(a2,b2),(c2,d2),20,5,.003,'nose');B(q,M,'trim',(a2,b2),(c2+.075,c2+.09),20,2,.012,'nose');B(q,M,'trim',(-.78,.78),(.335,.385),24,3,.010,'nose')
        for sg in(-1,1):a,b=sorted((sg*.72,sg*.88));B(q,M,'mesh',(a,b),(.42,.62),6,6,.004,'nose')
        B(q,M,'dark',(-.80,.80),(.638,.644),20,2,.004,'tail');B(q,M,'lens',(-.78,.78),(.86,.93),20,3,.005,'tail');B(q,M,'trim',(-.76,.76),(.47,.56),20,4,.008,'tail')
        g=p['glass'];soft((0,4.62-L2,1.797),(1.36,.30,.030),M['paint'],.015);[soft((sg*.40,4.86-L2,.45),(.20,.10,.05),M['chrome'],.02) for sg in(-1,1)]
        new(*grid([[(x,q.shear(s,1.1)-L2+0,z) for x in np.linspace(-.80,.80,14)] for s,z in((1.34,1.150),(1.29,1.146))]),M['dark'],name='dark')
    else:
        B(q,M,'mesh',p['intake'][:2],p['intake'][2:],20,5,.003,'nose');B(q,M,'tail',(-.80,.80),p['tailz'],24,2,.006,'tail');B(q,M,'mesh',(-.72,.72),(.42,.58),20,4,.004,'tail');soft((0,4.40-L2,.885),(1.50,.20,.03),M['paint'],.012)
    return list(OUT)
def join(objs,name):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:o.select_set(True)
    bpy.context.view_layer.objects.active=objs[0];bpy.ops.object.join();o=bpy.context.object;o.name=name;bpy.ops.object.transform_apply(location=True,rotation=True,scale=True);return o
MADE={}
def proxy(k,loc,rot,m):
    """a one-material copy that only casts shadow in the house bake"""
    if k not in MADE:
        names='paint glass dark trim tyre rim disc calip lens lamp tail mesh chrome'.split();o=join(build(k,{n:m for n in names}),'proxy_'+k);o.data.materials.clear();o.data.materials.append(m);MADE[k]=o.data
        bpy.data.objects.remove(o)
    n=bpy.data.objects.new('car_'+k,MADE[k]);bpy.context.collection.objects.link(n);n.location=loc;n.rotation_euler=(0,0,rot);return n
def looks():
    D=dict(paint=((.006,.006,.007),.0,.12),glass=((.003,.003,.004),0,.03),dark=((.004,.004,.004),0,.9),trim=((.012,.012,.013),0,.42),tyre=((.012,.012,.012),0,.8),rim=((.012,.012,.013),.6,.22),disc=((.16,.16,.17),1,.35),calip=((.05,.05,.052),0,.4),lens=((.008,.008,.009),0,.05),mesh=((.004,.004,.004),0,.6),chrome=((.35,.35,.36),1,.25))
    M={k:mat('car_'+k,c,m,r) for k,(c,m,r) in D.items()};M['lamp']=mat('car_lamp',(1,1,1),0,.4,(.90,.95,1),14);M['tail']=mat('car_tail',(.1,.01,.01),0,.4,(1,.05,.03),1.6)
    M['paint'].node_tree.nodes['Principled BSDF'].inputs['Coat Weight'].default_value=1;return M
def export():
    """same compact file as the house: header, then deltas"""
    import json,gzip
    parts=[];blob=b'';SC=32767/4.
    for k in SPEC:
        reset();M=looks();o=join(build(k,M),k);me=o.data;me.calc_loop_triangles();co=np.empty(len(me.vertices)*3,np.float32);me.vertices.foreach_get('co',co);co=co.reshape(-1,3);nl=len(me.loops);no=np.array([c.vector[:] for c in me.corner_normals],np.float32);vi=np.empty(nl,np.int32);me.loops.foreach_get('vertex_index',vi);by={}
        for t in me.loop_triangles:
            if t.area>1e-9:by.setdefault(t.material_index,[]).append(t.loops[:])
        for mi,T in sorted(by.items()):
            L=np.array(T,np.int32).ravel();c=co[vi[L]];n=no[L];rec=np.concatenate([np.round(np.stack([c[:,0],c[:,2],-c[:,1]],1)*SC),np.round(np.stack([n[:,0],n[:,2],-n[:,1]],1)*127)],1).astype(np.int32)
            un,first,inv=np.unique(rec,axis=0,return_index=True,return_inverse=True);inv=inv.ravel();order=np.argsort(first);rank=np.empty_like(order);rank[order]=np.arange(len(order));un=un[order];ix=rank[inv];assert len(un)<65536
            pos=un[:,:3].astype(np.int16);nn=np.zeros((len(un),4),np.int8);nn[:,:3]=un[:,3:6];z=np.zeros((len(un),2),np.int16);dp=np.diff(pos,axis=0,prepend=np.zeros((1,3),np.int16)).astype(np.int16);di=np.diff(ix,prepend=0).astype(np.int16)
            parts.append([k,o.material_slots[mi].material.name.split('_')[1].split('.')[0],len(un),len(ix)]);blob+=dp.T.tobytes()+z.T.tobytes()+di.tobytes()+nn.T.tobytes()
    h=json.dumps({'s':1/SC,'p':parts}).encode();h+=b' '*(-(len(h)+4)%4);os.makedirs(D+'/out',exist_ok=True);open(D+'/out/cars.bin','wb').write(gzip.compress(len(h).to_bytes(4,'little')+h+blob,9,mtime=0));print('CARS',[(p[0],p[1],p[2]) for p in parts],sum(p[3] for p in parts)//3,'tris',os.path.getsize(D+'/out/cars.bin')//1024,'KB')
if __name__=='__main__':
    if sys.argv[1]=='export':export()
    if sys.argv[1]=='preview':
        k,w,h,s=sys.argv[2],*map(int,sys.argv[3:6]);a=math.radians(float(sys.argv[6]) if len(sys.argv)>6 else 38);reset();M=looks();build(k,M)
        box(0,0,-.1,60,60,.1,mat('floor',(.03,.03,.032),0,.35));area((0,-4,7),(0,0,0),9,1.2,900);area((-8,1,5),(0,0,.6),1.0,9,700);area((8,3,4),(0,0,.6),.8,8,500);area((0,-14,5),(0,0,.8),10,.5,900);sky([(-.05,(.02,.02,.025)),(0,(.16,.17,.19)),(.3,(.05,.06,.08)),(1,(.015,.02,.03))],1)
        cam((math.sin(a)*8.6,-math.cos(a)*8.6,1.55),(0,0,.86),46);render('car_'+k+('_'+sys.argv[6] if len(sys.argv)>6 else ''),w,h,s,.5);print('POLYS',sum(len(o.data.polygons) for o in OUT))
