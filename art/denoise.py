"""Clean one baked lightmap set and write it as grayscale webp channels. python denoise.py <atlas> [range0 range1 range2]"""
import sys,os,bpy,numpy as np
from PIL import Image
D=os.path.dirname(os.path.abspath(__file__));a=sys.argv[1];out=D+'/out/lm';os.makedirs(out,exist_ok=True)
def oidn(x):
    n=x.shape[0];bpy.ops.wm.read_factory_settings(use_empty=True);s=bpy.context.scene
    im=bpy.data.images.new('i',n,n,alpha=False,float_buffer=True);im.colorspace_settings.name='Non-Color';p=np.ones((n,n,4),np.float32);p[...,:3]=x[::-1];im.pixels.foreach_set(p.ravel());im.filepath_raw=D+f'/out/_{a}.exr';im.file_format='OPEN_EXR';im.save()
    s.use_nodes=True;t=s.node_tree;t.nodes.clear();i=t.nodes.new('CompositorNodeImage');i.image=bpy.data.images.load(D+f'/out/_{a}.exr');i.image.colorspace_settings.name='Non-Color';d=t.nodes.new('CompositorNodeDenoise');d.use_hdr=True;c=t.nodes.new('CompositorNodeComposite');t.links.new(i.outputs[0],d.inputs[0]);t.links.new(d.outputs[0],c.inputs[0])
    s.render.resolution_x=s.render.resolution_y=n;s.render.resolution_percentage=100;s.render.image_settings.file_format='OPEN_EXR';s.render.image_settings.color_depth='32';s.view_settings.view_transform='Raw';s.render.filepath=D+f'/out/_{a}_d.exr';s.render.use_compositing=True
    cd=bpy.data.cameras.new('c');co=bpy.data.objects.new('c',cd);bpy.context.collection.objects.link(co);s.camera=co;s.render.engine='BLENDER_WORKBENCH' if False else 'CYCLES';s.cycles.samples=1
    bpy.ops.render.render(write_still=True);r=bpy.data.images.load(D+f'/out/_{a}_d.exr');r.colorspace_settings.name='Non-Color';q=np.empty(n*n*4,np.float32);r.pixels.foreach_get(q);return q.reshape(n,n,4)[::-1,:,:3].copy()
if __name__=='__main__':
    from scipy.ndimage import distance_transform_edt as edt, gaussian_filter as gf
    def smooth(x,ok,k):  # local average of real texels only
        w=gf(ok.astype(np.float32),k)+1e-6;return np.dstack([gf(np.where(ok,x[...,i],0),k)/w for i in range(3)])
    def despeck(x,ok):  # stray bright samples come down to what surrounds them
        l=x.max(2);z=np.where(ok,l,np.nan);P=np.stack([np.roll(np.roll(z,i,0),j,1) for i in(-2,-1,0,1,2) for j in(-2,-1,0,1,2)]).astype(np.float32);P.sort(0);n=np.isfinite(P).sum(0);m=np.take_along_axis(P,np.maximum(0,(n-1)//2)[None],0)[0]
        return x*np.where(ok&(n>5),np.minimum(1,1.6*np.nan_to_num(m)/np.maximum(l,1e-6)),1)[...,None]
    def fill(x,ok):  # gaps take a smooth neighbourhood, so the denoiser does not mistake stretched noise for detail
        a=smooth(x,ok,2.2);b=smooth(x,ok,7.)
        g=np.where((dist<5)[...,None],a[iy,ix],b);return np.where(ok[...,None],x,np.where(near,g,0)).astype(np.float32)
    def even(x,ok,R=6,sr=.035):  # what the denoiser mistook for texture: average texels whose smoothed light matches, real texels only
        k=max(1e-6,float(np.percentile(x[ok],99)));g=np.sqrt(np.maximum(smooth(x,ok,1.6).max(2),0)/k).astype(np.float32);g[~ok]=9;v=x.astype(np.float32);N=np.zeros_like(v);W=np.zeros_like(g)
        for i in range(-R,R+1):
            for j in range(-R,R+1):
                q=i*i+j*j
                if q>R*R+1:continue
                a=(slice(max(0,i),x.shape[0]+min(0,i)),slice(max(0,j),x.shape[1]+min(0,j)));b=(slice(max(0,-i),x.shape[0]+min(0,-i)),slice(max(0,-j),x.shape[1]+min(0,-j)))
                d=(g[a]-g[b])/sr;w=np.exp(-.5*d*d-q/24.,dtype=np.float32);W[a]+=w;N[a]+=w[...,None]*v[b]
        return N/np.maximum(W,1e-6)[...,None]
    X=[np.load(D+f'/out/bake_{a}_{c}.npy').astype(np.float32) for c in range(3)];hole=sum(x.max(2) for x in X)<3e-5
    # texels off the mesh, or buried inside another wall, take the nearest real value so nothing dark bleeds in
    dist,(iy,ix)=edt(hole,return_indices=True);near=(dist<=max(10,hole.shape[0]//26))[...,None]
    info=[]
    for c in range(3):
        ok=~hole;r=despeck(X[c],ok);y=oidn(fill(r,ok));y=oidn(fill(y,ok));y=np.where(near,even(y,ok)[iy,ix],0);l=y@np.array([.2126,.7152,.0722],np.float32);m=l>1e-5
        rg=float(sys.argv[2+c]) if len(sys.argv)>2 else max(.05,float(np.percentile(l[m],99.6)));col=(y[m].mean(0)/max(1e-6,y[m].mean(0).max())).round(3).tolist()
        e=np.sqrt(np.clip(l/rg,0,1))*255+np.random.default_rng(1).uniform(-.5,.5,l.shape);im=Image.fromarray(np.clip(e+.5,0,255).astype(np.uint8),'L');im.save(f'{out}/{a}-{c}.webp',quality=int(os.environ.get('Q','86')),method=6);info.append((rg,col,round(float(np.abs(r-y).mean()),4),round(m.mean(),2)))
        if im.size[0]>1200 or 1:im.resize((im.size[0]//2,)*2,Image.LANCZOS).save(f'{out}/{a}-{c}s.webp',quality=82,method=6)
    import json;json.dump({'range':[round(i[0],4) for i in info],'color':[i[1] for i in info]},open(f'{out}/{a}.json','w'))
    print('LM',a,info,sum(os.path.getsize(f'{out}/{a}-{c}.webp') for c in range(3)))
