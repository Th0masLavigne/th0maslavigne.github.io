"""Petites aides Blender (bpy) : maillages numpy, matériaux de tissus, éclairage studio, rendu Cycles CPU."""
import bpy, numpy as np, math, sys, os
from mathutils import Vector
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s=bpy.context.scene; s.render.engine='CYCLES'; s.cycles.device='CPU'
    s.render.threads_mode='AUTO'; s.view_settings.view_transform='AgX'; s.view_settings.look='AgX - Medium High Contrast'
    w=bpy.data.worlds.new('w'); s.world=w; w.use_nodes=True
    w.node_tree.nodes['Background'].inputs[0].default_value=(1,1,1,1); w.node_tree.nodes['Background'].inputs[1].default_value=.55
    return s
def mesh(name,v,f,mat=None,smooth=True,sub=0,lap=0,scale=1.0):
    me=bpy.data.meshes.new(name); v=np.asarray(v,float)*scale; f=np.asarray(f,int)
    me.vertices.add(len(v)); me.vertices.foreach_set('co',v.astype('f4').ravel())
    k=f.shape[1]; me.loops.add(f.size); me.loops.foreach_set('vertex_index',f.astype('i4').ravel())
    me.polygons.add(len(f)); me.polygons.foreach_set('loop_start',np.arange(0,f.size,k,dtype='i4')); 
    me.update(calc_edges=True); me.validate()
    if smooth: me.shade_smooth()
    o=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(o)
    if mat: me.materials.append(mat)
    if sub:
        w=o.modifiers.new('weld','WELD'); w.merge_threshold=1e-5
        m=o.modifiers.new('sub','SUBSURF'); m.levels=sub; m.render_levels=sub
    if lap:
        m=o.modifiers.new('lap','SMOOTH'); m.iterations=lap; m.factor=.5
    return o
def attr(o,name,val):
    """attribut scalaire ou couleur par sommet"""
    val=np.asarray(val); me=o.data
    if val.ndim==1:
        a=me.attributes.new(name,'FLOAT','POINT'); a.data.foreach_set('value',val.astype('f4'))
    else:
        a=me.attributes.new(name,'FLOAT_COLOR','POINT'); c=np.ones((len(val),4),'f4'); c[:,:3]=val[:,:3]; a.data.foreach_set('color',c.ravel())
def srgb(h):
    h=h.lstrip('#'); c=np.array([int(h[i:i+2],16)/255 for i in (0,2,4)]); 
    return tuple(np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4))+(1.,)
class M:
    """construction courte d'un matériau à nœuds"""
    def __init__(s,name,**k):
        s.m=bpy.data.materials.new(name); s.m.use_nodes=True; s.t=s.m.node_tree; s.b=s.t.nodes['Principled BSDF']; s.out=s.t.nodes['Material Output']
        for a,b in k.items(): s.b.inputs[a.replace('_',' ')].default_value=b
    def n(s,ty,**k):
        q=s.t.nodes.new(ty)
        for a,b in k.items():
            if hasattr(q,a): setattr(q,a,b)
            else: q.inputs[a.replace('_',' ')].default_value=b
        return q
    def l(s,a,b): s.t.links.new(a,b); return s
    def pos(s): return s.n('ShaderNodeNewGeometry').outputs['Position']
    def objpos(s): return s.n('ShaderNodeTexCoord').outputs['Object']
    def noise(s,scale,detail=6,rough=.55,vec=None,dist=0):
        q=s.n('ShaderNodeTexNoise'); q.inputs['Scale'].default_value=scale; q.inputs['Detail'].default_value=detail; q.inputs['Roughness'].default_value=rough; q.inputs['Distortion'].default_value=dist
        s.l(vec or s.objpos(),q.inputs['Vector']); return q.outputs['Fac'] if 'Fac' in q.outputs else q.outputs[0]
    def ramp(s,fac,stops):
        q=s.n('ShaderNodeValToRGB'); e=q.color_ramp.elements
        while len(e)<len(stops): e.new(.5)
        for i,(p,c) in enumerate(stops): e[i].position=p; e[i].color=srgb(c) if isinstance(c,str) else c
        s.l(fac,q.inputs[0]); return q.outputs[0]
    def math(s,op,a,b=None,c=None):
        q=s.n('ShaderNodeMath'); q.operation=op
        for i,x in enumerate((a,b,c)):
            if x is None: continue
            if isinstance(x,(int,float)): q.inputs[i].default_value=x
            else: s.l(x,q.inputs[i])
        return q.outputs[0]
    def mix(s,fac,a,b,mode='MIX'):
        q=s.n('ShaderNodeMix'); q.data_type='RGBA'; q.blend_type=mode
        for sock,x in ((q.inputs[0],fac),(q.inputs[6],a),(q.inputs[7],b)):
            if isinstance(x,(int,float)): sock.default_value=x
            elif isinstance(x,tuple): sock.default_value=x
            elif isinstance(x,str): sock.default_value=srgb(x)
            else: s.l(x,sock)
        return q.outputs[2]
    def attr(s,name,col=False):
        q=s.n('ShaderNodeAttribute'); q.attribute_name=name; return q.outputs['Color' if col else 'Fac']
    def bump(s,h,strength=.3,dist=1.):
        q=s.n('ShaderNodeBump'); q.inputs['Strength'].default_value=strength; q.inputs['Distance'].default_value=dist
        if s.b.inputs['Normal'].links: s.l(s.b.inputs['Normal'].links[0].from_socket,q.inputs['Normal'])
        s.l(h,q.inputs['Height']); s.l(q.outputs[0],s.b.inputs['Normal']); return s
    def color(s,c): s.l(c,s.b.inputs['Base Color']); return s
def area(loc,target,size,power,color=(1,1,1)):
    d=bpy.data.lights.new('a','AREA'); d.shape='DISK'; d.size=size; d.energy=power; d.color=color
    o=bpy.data.objects.new('a',d); o.location=loc; o.rotation_euler=(Vector(target)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); bpy.context.collection.objects.link(o); return o
def camera(loc,target,ortho=None,lens=85,fstop=None):
    c=bpy.data.cameras.new('c'); o=bpy.data.objects.new('c',c); o.location=loc
    o.rotation_euler=(Vector(target)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
    if ortho: c.type='ORTHO'; c.ortho_scale=ortho
    else: c.lens=lens
    c.clip_start=.001; c.clip_end=1e4
    if fstop: c.dof.use_dof=True; c.dof.aperture_fstop=fstop; c.dof.focus_distance=(Vector(target)-Vector(loc)).length
    bpy.context.collection.objects.link(o); bpy.context.scene.camera=o; return o
def render(path,w,h,spp=64,transparent=True,exposure=0,scale=100):
    s=bpy.context.scene; s.render.resolution_x=w; s.render.resolution_y=h; s.render.resolution_percentage=scale
    s.cycles.samples=spp; s.cycles.use_denoising=True; s.cycles.denoiser='OPENIMAGEDENOISE'; s.cycles.use_adaptive_sampling=True; s.cycles.adaptive_threshold=.02
    s.cycles.max_bounces=8; s.render.film_transparent=transparent; s.view_settings.exposure=exposure
    s.render.image_settings.file_format='PNG'; s.render.image_settings.color_mode='RGBA' if transparent else 'RGB'; s.render.filepath=os.path.abspath(path)
    bpy.ops.render.render(write_still=True)
