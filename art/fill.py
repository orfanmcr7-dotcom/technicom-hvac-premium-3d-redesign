"""Faces too small to catch a sample in the quick light test end up on the dark corner of the light map.
Give each of them the light of the nearest lit face that looks the same way. Works on art/out/house.bin; run after baking.
python art/fill.py"""
import gzip,json,os
import numpy as np
from scipy.spatial import cKDTree
import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree
D=os.path.dirname(os.path.abspath(__file__))+'/out';ATLAS={'ext':('ext','x_f','x_b','x_r','gd_f'),'pav':('pv','pi','ea')};KEEP=('roof',) # flat roofs stay on the dark corner on purpose
raw=gzip.decompress(open(D+'/house.bin','rb').read());hl=int.from_bytes(raw[:4],'little');head=json.loads(raw[4:4+hl]);at=4+hl;P=[]
for k,m,nv,ni in head['p']:
    def take(t,n):
        global at
        a=np.frombuffer(raw,t,n,at);at+=a.nbytes;return a
    p=np.stack([np.cumsum(take(np.int16,nv).astype(np.int64)).astype(np.int16) for _ in range(3)],1);u=np.stack([np.cumsum(take(np.uint16,nv).astype(np.int64)).astype(np.uint16) for _ in range(2)],1)
    ix=np.cumsum(take(np.uint16,ni).astype(np.int64)).astype(np.uint16);n=np.stack([take(np.int8,nv) for _ in range(4)],1);P.append([k,m,p,u,ix,n])
assert at==len(raw)
V=np.concatenate([p.astype(np.float32)*head['s'] for _,_,p,*_ in P]);o=np.cumsum([0]+[len(x[2]) for x in P]);X=np.concatenate([x[4].reshape(-1,3).astype(np.int64)+b for x,b in zip(P,o)]);tree3=BVHTree.FromPolygons(V.tolist(),X.tolist())
def seen(c,n):
    """can the face be looked at? some direction in front of it is free for a quarter of a metre"""
    n=Vector(n);t=n.orthogonal().normalized();b=n.cross(t);c=Vector(c)+n*.004
    return any(tree3.ray_cast(c,d,.25)[0] is None for d in((n*.5+t*x+b*y).normalized() for x,y in((0,0),(1,0),(-1,0),(0,1),(0,-1),(.6,.6),(-.6,.6),(.6,-.6),(-.6,-.6))))
done=0;left=0;by={}
for a,(k,m,p,u,ix,n) in enumerate(P):
    atlas=next((x for x,v in ATLAS.items() if k in v),k[:3] if k.startswith('in') else 'in3')
    T=ix.reshape(-1,3);c=p[T].astype(np.float32).mean(1)*head['s'];N=n[T][:,:,:3].astype(np.float32).mean(1);N/=np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-6);uv=u[T].astype(np.float32)/65535;q=p[T].astype(np.float32)*head['s'];area=np.linalg.norm(np.cross(q[:,1]-q[:,0],q[:,2]-q[:,0]),axis=1)/2
    dark=(uv<.001).all((1,2));by.setdefault(atlas,[]).append((a,c,N,uv.mean(1),dark,area,m))
for atlas,L in by.items():
    try:hole=sum(np.load(f'{D}/bake_{atlas}_{c}.npy').astype(np.float32).max(2) for c in range(3))<3e-5
    except FileNotFoundError:print('no bake for',atlas);continue
    s=hole.shape[0];F=np.concatenate([np.c_[c,N*.35] for _,c,N,*_ in L]);U=np.concatenate([x[3] for x in L]);dk=np.concatenate([x[4] for x in L]);i=np.clip(((1-U[:,1])*s).astype(int),0,s-1);j=np.clip((U[:,0]*s).astype(int),0,s-1);good=~dk&~hole[i,j];tree=cKDTree(F[good]);G=U[good]
    for a,c,N,uv,dark,area,m in L:
        w=np.where(dark&(area<.4)&(area>2e-6))[0];w=np.array([i for i in w if m not in KEEP and seen(c[i],N[i])],np.int64)
        if m in KEEP or not len(w):continue
        d,h=tree.query(np.c_[c,N*.35][w],distance_upper_bound=.6);ok=np.isfinite(d);w=w[ok];h=h[ok];_,f1,g1=np.unique(np.c_[np.round(c[w]/.16),np.round(N[w]*2)].astype(np.int32),axis=0,return_index=True,return_inverse=True);h=h[f1][g1.ravel()];left+=int((~ok).sum());done+=len(w)
        k,mm,p,u,ix,n=P[a];T=ix.reshape(-1,3).astype(np.int64);V=T[w].ravel();first=len(p);p=np.concatenate([p,p[V]]);n=np.concatenate([n,n[V]]);u=np.concatenate([u,np.repeat(np.round(G[h]*65535).astype(np.uint16),3,0)]);T[w]=first+np.arange(len(V)).reshape(-1,3)
        rec=np.concatenate([p.astype(np.int32),n.astype(np.int32),u.astype(np.int32)],1)[T.ravel()];un,fi,inv=np.unique(rec,axis=0,return_index=True,return_inverse=True);inv=inv.ravel();o=np.argsort(fi);r=np.empty_like(o);r[o]=np.arange(len(o));un=un[o];assert len(un)<65536
        P[a]=[k,mm,un[:,:3].astype(np.int16),un[:,7:9].astype(np.uint16),r[inv].astype(np.uint16),un[:,3:7].astype(np.int8)]
blob=b'';parts=[]
for k,m,p,u,ix,n in P:
    f=lambda x,t:np.diff(x.astype(np.int64),axis=0,prepend=np.zeros((1,)+x.shape[1:],np.int64)).astype(t);parts.append([k,m,len(p),len(ix)]);blob+=f(p,np.int16).T.tobytes()+f(u,np.int16).T.tobytes()+f(ix,np.int16).tobytes()+n.T.tobytes()
h=json.dumps({'s':head['s'],'p':parts}).encode();h+=b' '*(-(len(h)+4)%4);open(D+'/house.bin','wb').write(gzip.compress(len(h).to_bytes(4,'little')+h+blob,9,mtime=0))
print('LIT',done,'small faces; without a neighbour:',left,'|',sum(p[2] for p in parts),'verts',os.path.getsize(D+'/house.bin')//1024,'KB gz')
