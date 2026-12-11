import bpy, math, re, sys
from pathlib import Path
from mathutils import Vector, Matrix

args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
out=Path(args[0] if args else '/workspace/scratch/69a8ce580995/rb-animation')
out.mkdir(parents=True,exist_ok=True)
root=Path(__file__).resolve().parents[1]
source=(root/'dist/assets/rboulanger-vectoriel.svg').read_text()
# Exact polygonal equivalent of the existing 18-unit roof stroke.
dx,dy=283,58
length=math.hypot(dx,dy)
ox,oy=9*dy/length,9*dx/length
ridge=9*length/dx
roof=f'M{50-ox},{80-oy}L333,{22-ridge}L{616+ox},{80-oy}L{616-ox},{80+oy}L333,{22+ridge}L{50+ox},{80+oy}Z'
source=re.sub(r'<path id="roof"[^>]+/>',f'<path id="roof" d="{roof}" fill="#ff5a0a"/>',source)
temp=out/'geometry.svg';temp.write_text(source)
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
bpy.ops.import_curve.svg(filepath=str(temp))
objects=[o for o in bpy.data.objects if o.type=='CURVE']
assert len(objects)==13, len(objects)
bpy.context.view_layer.update()
coords=[o.matrix_world@Vector(c) for o in objects for c in o.bound_box]
low=Vector(tuple(min(v[i] for v in coords) for i in range(3)))
high=Vector(tuple(max(v[i] for v in coords) for i in range(3)))
center=(low+high)/2
factor=12.8/(high.x-low.x)
rig=bpy.data.objects.new('Logo — contours conservés',None);bpy.context.collection.objects.link(rig)

def linear(n):
    n=n/255
    return n/12.92 if n<=.04045 else ((n+.055)/1.055)**2.4

def material(name,rgb,metal=0,rough=.4):
    m=bpy.data.materials.new(name);m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF')
    p.inputs['Base Color'].default_value=tuple(linear(c) for c in rgb)+(1,)
    p.inputs['Metallic'].default_value=metal;p.inputs['Roughness'].default_value=rough
    p.inputs['Specular IOR Level'].default_value=.12
    if name!='Fond clair':
        flat=m.node_tree.nodes.new('ShaderNodeEmission')
        flat.inputs['Color'].default_value=tuple(linear(c) for c in rgb)+(1,)
        flat.inputs['Strength'].default_value=1
        mix=m.node_tree.nodes.new('ShaderNodeMixShader');mix.inputs[0].default_value=.3
        m.node_tree.links.new(flat.outputs[0],mix.inputs[1])
        m.node_tree.links.new(p.outputs[0],mix.inputs[2])
        lightpath=m.node_tree.nodes.new('ShaderNodeLightPath')
        camera_mix=m.node_tree.nodes.new('ShaderNodeMixShader')
        m.node_tree.links.new(lightpath.outputs['Is Camera Ray'],camera_mix.inputs[0])
        m.node_tree.links.new(p.outputs[0],camera_mix.inputs[1])
        m.node_tree.links.new(mix.outputs[0],camera_mix.inputs[2])
        m.node_tree.links.new(camera_mix.outputs[0],m.node_tree.nodes.get('Material Output').inputs['Surface'])
    return m

navy=material('Bleu du logo 082B57',(8,43,87),0,.44)
orange=material('Orange du logo FF5A0A',(255,90,10),0,.36)
floor=material('Fond clair',(246,248,250),0,.8)
for o in objects:
    o.matrix_world=Matrix.Scale(factor,4)@Matrix.Translation(-center)@o.matrix_world
    bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    o.data.dimensions='2D';o.data.fill_mode='BOTH';o.data.resolution_u=16
    o.data.extrude=.012 if o.name=='b' else .026
    o.data.bevel_depth=.001 if o.name=='b' else .0025;o.data.bevel_resolution=2
    o.data.materials.clear();o.data.materials.append(orange if o.name in ['roof','r-insert','b-insert'] else navy)
    o.parent=rig
    if o.name in ['r-insert','b-insert']:
        o.location.z=.13;o.keyframe_insert(data_path='location',frame=1)
        o.location.z=.002;o.keyframe_insert(data_path='location',frame=52 if o.name=='r-insert' else 64)

rig.rotation_euler=(math.radians(9),math.radians(-7),0);rig.keyframe_insert(data_path='rotation_euler',frame=1)
rig.rotation_euler=(0,0,0);rig.keyframe_insert(data_path='rotation_euler',frame=108)
rig.location.z=1.05;rig.keyframe_insert(data_path='location',frame=1)
rig.location.z=0;rig.keyframe_insert(data_path='location',frame=108)

world=bpy.data.worlds.new('Studio');world.use_nodes=True
world.node_tree.nodes['Background'].inputs[1].default_value=0
white=world.node_tree.nodes.new('ShaderNodeBackground');white.inputs[0].default_value=(1,1,1,1);white.inputs[1].default_value=1
ray=world.node_tree.nodes.new('ShaderNodeLightPath');mix=world.node_tree.nodes.new('ShaderNodeMixShader')
world.node_tree.links.new(ray.outputs['Is Camera Ray'],mix.inputs[0])
world.node_tree.links.new(world.node_tree.nodes['Background'].outputs[0],mix.inputs[1])
world.node_tree.links.new(white.outputs[0],mix.inputs[2])
world.node_tree.links.new(mix.outputs[0],world.node_tree.nodes.get('World Output').inputs['Surface'])
bpy.context.scene.world=world

def area(name,position,power,size,color=(1,1,1)):
    data=bpy.data.lights.new(name,'POINT');data.energy=power;data.shadow_soft_size=.012;data.color=color
    obj=bpy.data.objects.new(name,data);bpy.context.collection.objects.link(obj);obj.location=position
    obj.rotation_euler=(Vector((0,0,0))-obj.location).to_track_quat('-Z','Y').to_euler()
    return obj

area('Grande source douce',(-3,4,9),1200,7)
sweep=area('Reflet mobile',(-7,-1,4),400,3,(1,.9,.78))
sweep.keyframe_insert(data_path='location',frame=1)
sweep.location=(7,-1,4);sweep.keyframe_insert(data_path='location',frame=120)
area('Contre-jour',(2,-4,6),600,5)

camera=bpy.data.cameras.new('Caméra');cam=bpy.data.objects.new('Caméra',camera);bpy.context.collection.objects.link(cam)
camera.type='ORTHO';bpy.context.scene.camera=cam
shots=[(1,(-4.7,-2.5,11),(-4.7,0,.8),4.6),(48,(-3.4,-1.8,12),(-3.4,0,.45),7.3),(108,(0,0,15),(0,0,0),14.6),(144,(0,0,15),(0,0,0),14.6),(168,(0,0,15),(0,0,0),14.6)]
for frame,position,target,scale in shots:
    cam.location=position;cam.rotation_euler=(Vector(target)-cam.location).to_track_quat('-Z','Y').to_euler();camera.ortho_scale=scale
    cam.keyframe_insert(data_path='location',frame=frame);cam.keyframe_insert(data_path='rotation_euler',frame=frame);camera.keyframe_insert(data_path='ortho_scale',frame=frame)
scene=bpy.context.scene
scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.samples=16;scene.cycles.use_denoising=False
scene.cycles.diffuse_bounces=0;scene.cycles.glossy_bounces=1;scene.cycles.max_bounces=2
scene.render.resolution_x=1024;scene.render.resolution_y=384;scene.render.resolution_percentage=100
scene.render.fps=24;scene.frame_start=1;scene.frame_end=113;scene.frame_step=2
scene.view_settings.view_transform='Standard';scene.view_settings.look='Medium High Contrast'
scene.view_settings.exposure=0;scene.view_settings.gamma=1
scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGB'
scene.render.filepath=str(out/'frames'/'frame_');(out/'frames').mkdir(exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=str(out/'RB_ANIMATION.blend'))
if '--test' in args:
    scene.frame_set(1);scene.render.filepath=str(out/'TEST_MACRO.png');bpy.ops.render.render(write_still=True)
else:
    bpy.ops.render.render(animation=True)
