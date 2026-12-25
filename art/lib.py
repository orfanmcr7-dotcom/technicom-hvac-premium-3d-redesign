import bpy,math,random,sys,os
D=os.path.dirname(os.path.abspath(__file__))
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.device='CPU'
    s.view_settings.view_transform='AgX';s.view_settings.look='AgX - Medium High Contrast'
    return s
def mat(n,c,metal=0,rough=.5,emit=None,es=0,bump=0,scale=20,trans=0,alpha=1,rv=0):
    m=bpy.data.materials.new(n);m.use_nodes=True;t=m.node_tree;b=t.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value=(*c,1);b.inputs['Metallic'].default_value=metal;b.inputs['Roughness'].default_value=rough
    b.inputs['Transmission Weight'].default_value=trans
    if emit:b.inputs['Emission Color'].default_value=(*emit,1);b.inputs['Emission Strength'].default_value=es
    if bump or rv:
        co=t.nodes.new('ShaderNodeTexCoord');x=t.nodes.new('ShaderNodeTexNoise');x.inputs['Scale'].default_value=scale;x.inputs['Detail'].default_value=8
        g=t.nodes.new('ShaderNodeNewGeometry');t.links.new(g.outputs['Position'],x.inputs['Vector'])
        if bump:
            k=t.nodes.new('ShaderNodeBump');k.inputs['Strength'].default_value=bump;k.inputs['Distance'].default_value=.02
            t.links.new(x.outputs['Fac'],k.inputs['Height']);t.links.new(k.outputs['Normal'],b.inputs['Normal'])
        if rv:
            y=t.nodes.new('ShaderNodeTexNoise');y.inputs['Scale'].default_value=scale*.06;y.inputs['Detail'].default_value=6;t.links.new(g.outputs['Position'],y.inputs['Vector'])
            r=t.nodes.new('ShaderNodeMapRange');r.inputs['From Min'].default_value=.22;r.inputs['From Max'].default_value=.78;r.inputs['To Min'].default_value=max(.14,rough-rv);r.inputs['To Max'].default_value=min(1,rough+rv)
            t.links.new(y.outputs['Fac'],r.inputs['Value']);t.links.new(r.outputs['Result'],b.inputs['Roughness'])
    return m
def fast(name,v,f,m,smooth=None):
    """an object straight from its corners: much quicker than Blender's own add commands when there are thousands"""
    me=bpy.data.meshes.new(name);me.from_pydata(v,[],f);me.materials.append(m)
    if smooth:me.polygons.foreach_set('use_smooth',[smooth(len(p)) for p in f])
    o=bpy.data.objects.new(name,me);bpy.context.collection.objects.link(o);return o
def box(x,y,z,w,d,h,m,bev=0,rot=0):
    """centre x,y; base z; size w,d,h"""
    a,b,c=w/2,d/2,h/2;o=fast('box',[(i*a,j*b,k*c) for i in(-1,1) for j in(-1,1) for k in(-1,1)],[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)],m);o.location=(x,y,z+h/2);o.rotation_euler=(0,0,rot)
    if bev:
        b=o.modifiers.new('b','BEVEL');b.width=bev;b.segments=2
    return o
def cyl(p,r,l,m,axis='z',v=48):
    t=[2*math.pi*i/v for i in range(v)];V=[(r*math.sin(a),r*math.cos(a),z) for z in(-l/2,l/2) for a in t];o=fast('cyl',V,[tuple(range(v)),tuple(range(2*v-1,v-1,-1))]+[(i,v+i,v+(i+1)%v,(i+1)%v) for i in range(v)],m,lambda n:n==4)
    o.location=p;o.rotation_euler={'z':(0,0,0),'x':(0,math.pi/2,0),'y':(math.pi/2,0,0)}[axis];return o
def area(p,to,w,h,e,c=(1,1,1),spread=180):
    l=bpy.data.lights.new('a','AREA');l.shape='RECTANGLE';l.size=w;l.size_y=h;l.energy=e;l.color=c;l.spread=math.radians(spread)
    o=bpy.data.objects.new('a',l);bpy.context.collection.objects.link(o);o.location=p;look(o,to);o.visible_camera=False;o.visible_transmission=False;return o
def look(o,to):
    from mathutils import Vector
    o.rotation_euler=(Vector(to)-Vector(o.location)).to_track_quat('-Z','Y').to_euler()
def cam(p,to,lens,shift=(0,0),fstop=0,focus=None):
    c=bpy.data.cameras.new('c');c.lens=lens;c.shift_x,c.shift_y=shift;o=bpy.data.objects.new('c',c);bpy.context.collection.objects.link(o);o.location=p;look(o,to);bpy.context.scene.camera=o
    if fstop:c.dof.use_dof=True;c.dof.aperture_fstop=fstop;c.dof.focus_distance=focus
    return o
def sky(stops,strength=1):
    w=bpy.data.worlds.new('w');bpy.context.scene.world=w;w.use_nodes=True;t=w.node_tree
    c=t.nodes.new('ShaderNodeTexCoord');s=t.nodes.new('ShaderNodeSeparateXYZ');r=t.nodes.new('ShaderNodeValToRGB')
    t.links.new(c.outputs['Generated'],s.inputs[0]);t.links.new(s.outputs['Z'],r.inputs[0]);t.links.new(r.outputs[0],t.nodes['Background'].inputs[0]);t.nodes['Background'].inputs[1].default_value=strength
    e=r.color_ramp.elements;e[0].position,e[0].color=stops[0][0],(*stops[0][1],1);e[1].position,e[1].color=stops[-1][0],(*stops[-1][1],1)
    for p,k in stops[1:-1]:e.new(p).color=(*k,1)
FIX={'panel':((.62,.66,.7),.35,.42),'panelDark':((.035,.05,.07),.5,.4),'steel':((.6,.63,.66),1,.3),'black':((.012,.015,.02),.3,.5),'void':((.003,.004,.006),0,1),'fin':((.25,.29,.33),.9,.38),'copper':((.8,.33,.15),1,.22),'blue':((.02,.13,.55),.3,.35),'foam':((.015,.018,.022),0,.9)}
def glb(f,loc=(0,0,0),rot=0,s=1):
    pre=set(bpy.data.objects);bpy.ops.import_scene.gltf(filepath=f'{D}/{f}.glb');new=[o for o in bpy.data.objects if o not in pre]
    ms=[o for o in new if o.type=='MESH'];bpy.ops.object.select_all(action='DESELECT')
    for o in ms:
        o.select_set(True)
    bpy.context.view_layer.objects.active=ms[0];bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM');bpy.ops.object.make_single_user(object=True,obdata=True);bpy.ops.object.join()
    o=bpy.context.object
    for sl in o.material_slots:
        k=sl.material.name.split('.')[0];b=sl.material.node_tree.nodes['Principled BSDF']
        if k in FIX:
            c,me,ro=FIX[k];b.inputs['Base Color'].default_value=(*c,1);b.inputs['Metallic'].default_value=me;b.inputs['Roughness'].default_value=ro
        if k=='led':b.inputs['Emission Color'].default_value=(.1,.4,1,1);b.inputs['Emission Strength'].default_value=6
    for x in [e for e in bpy.data.objects if e.type=='EMPTY']:bpy.data.objects.remove(x)
    bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
    o.location=loc;o.rotation_mode='XYZ';o.rotation_euler=(0,0,rot);o.scale=(s,)*3
    return o
def dup(o,loc,rot=0):
    n=o.copy();bpy.context.collection.objects.link(n);n.location=loc;n.rotation_euler=(0,0,rot);return n
def N_frac(M,w):return M('FRACT',M('MULTIPLY',w.outputs['Value'],57.3))
def windows(name,cw=1.7,ch=3.3,lit=.42,warm=(1,.72,.42),es=5,wall=(.02,.028,.04)):
    m=bpy.data.materials.new(name);m.use_nodes=True;t=m.node_tree;N=t.nodes;L=t.links;b=N['Principled BSDF']
    b.inputs['Base Color'].default_value=(*wall,1);b.inputs['Roughness'].default_value=.25;b.inputs['Metallic'].default_value=.4
    g=N.new('ShaderNodeNewGeometry');s=N.new('ShaderNodeSeparateXYZ');L.new(g.outputs['Position'],s.inputs[0])
    def M(op,a,b_=None):
        n=N.new('ShaderNodeMath');n.operation=op
        for i,v in enumerate((a,b_)):
            if v is None:continue
            if isinstance(v,(int,float)):n.inputs[i].default_value=v
            else:L.new(v,n.inputs[i])
        return n.outputs[0]
    u=M('DIVIDE',M('ADD',s.outputs[0],s.outputs[1]),cw);v=M('DIVIDE',s.outputs[2],ch);fu,fv=M('FRACT',u),M('FRACT',v)
    mask=M('MULTIPLY',M('MULTIPLY',M('GREATER_THAN',fu,.12),M('LESS_THAN',fu,.88)),M('MULTIPLY',M('GREATER_THAN',fv,.28),M('LESS_THAN',fv,.86)))
    side=M('LESS_THAN',M('ABSOLUTE',N.new('ShaderNodeSeparateXYZ').outputs[2]),.5);sn=N[-1] if False else [n for n in N if n.type=='SEPXYZ'][-1];L.new(g.outputs['Normal'],sn.inputs[0])
    c=N.new('ShaderNodeCombineXYZ');oi=N.new('ShaderNodeObjectInfo');L.new(M('FLOOR',u),c.inputs[0]);L.new(M('FLOOR',v),c.inputs[1]);L.new(M('MULTIPLY',oi.outputs['Random'],91.7),c.inputs[2])
    w=N.new('ShaderNodeTexWhiteNoise');w.noise_dimensions='3D';L.new(c.outputs[0],w.inputs[0])
    on=M('GREATER_THAN',w.outputs['Value'],1-lit);amt=M('POWER',N_frac(M,w),3)
    L.new(M('MULTIPLY',M('MULTIPLY',M('MULTIPLY',mask,side),M('MULTIPLY',on,amt)),es),b.inputs['Emission Strength'])
    mx=N.new('ShaderNodeMix');mx.data_type='RGBA';sp=N.new('ShaderNodeSeparateColor');L.new(w.outputs['Color'],sp.inputs[0]);L.new(M('GREATER_THAN',sp.outputs[1],.72),mx.inputs[0]);mx.inputs[6].default_value=(*warm,1);mx.inputs[7].default_value=(.55,.75,1,1);L.new(mx.outputs[2],b.inputs['Emission Color'])
    return m
def render(name,w,h,spp,exposure=0):
    s=bpy.context.scene;s.render.resolution_x,s.render.resolution_y=w,h;s.cycles.samples=spp;s.cycles.use_denoising=True;s.cycles.denoiser='OPENIMAGEDENOISE'
    s.cycles.max_bounces=6;s.cycles.caustics_reflective=False;s.cycles.caustics_refractive=False;s.cycles.sample_clamp_indirect=6;s.view_settings.exposure=exposure
    s.render.image_settings.file_format='PNG';s.render.filepath=f'{D}/out/{name}.png';bpy.ops.render.render(write_still=True)
