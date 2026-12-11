"""Animate the existing RB contours and its fitted services label in Blender."""
import bpy, math, re, sys
from pathlib import Path
from mathutils import Vector, Matrix

args = sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
root = Path(__file__).resolve().parents[1]
out = Path(args[0]); out.mkdir(parents=True, exist_ok=True)
source = (root/'dist/assets/rb-services.svg').read_text()
length = math.hypot(283,58)
ox, oy, ridge = 9*58/length, 9*283/length, 9*length/283
roof = f'M{50-ox},{80-oy}L333,{22-ridge}L{616+ox},{80-oy}L{616-ox},{80+oy}L333,{22+ridge}L{50+ox},{80+oy}Z'
source = re.sub(r'<path id="roof"[^>]+/>', f'<path id="roof" d="{roof}" fill="#ff5a0a"/>', source)
temp = out/'geometry.svg'; temp.write_text(source)
bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete(use_global=False)
bpy.ops.import_curve.svg(filepath=str(temp))
objects = [o for o in bpy.data.objects if o.type=='CURVE']
assert {'r','b','r-insert','b-insert','roof'} <= {o.name for o in objects}
bpy.context.view_layer.update()
coords = [o.matrix_world@Vector(c) for o in objects for c in o.bound_box]
low = Vector(tuple(min(v[i] for v in coords) for i in range(3)))
high = Vector(tuple(max(v[i] for v in coords) for i in range(3)))
center = (low+high)/2
factor = 9/(high.x-low.x)

def linear(c):
    c /= 255
    return c/12.92 if c<=.04045 else ((c+.055)/1.055)**2.4

def material(name, rgb, rough=.35, flat=False):
    m=bpy.data.materials.new(name); m.use_nodes=True
    nodes=m.node_tree.nodes; links=m.node_tree.links
    p=nodes.get('Principled BSDF')
    rgba=tuple(linear(c) for c in rgb)+(1,)
    p.inputs['Base Color'].default_value=rgba
    p.inputs['Roughness'].default_value=rough
    p.inputs['Metallic'].default_value=.08
    p.inputs['Specular IOR Level'].default_value=.2
    if not flat:
        e=nodes.new('ShaderNodeEmission');e.inputs[0].default_value=rgba
        mix=nodes.new('ShaderNodeMixShader');mix.inputs[0].default_value=.55
        links.new(p.outputs[0],mix.inputs[1]);links.new(e.outputs[0],mix.inputs[2])
        links.new(mix.outputs[0],nodes.get('Material Output').inputs['Surface'])
    if flat:
        e=nodes.new('ShaderNodeEmission');e.inputs[0].default_value=rgba
        links.new(e.outputs[0],nodes.get('Material Output').inputs['Surface'])
    return m

navy=material('Bleu marine satiné',(8,43,87),.36)
inset=material('Bleu du B en retrait',(7,31,59),.4)
orange=material('Orange satiné',(255,90,10),.32)
label=material('Texte bleu original',(8,43,87),flat=True)
white=material('Fond blanc',(255,255,255),.8)
rig=bpy.data.objects.new('RB et socle texte — tracés intacts',None)
bpy.context.collection.objects.link(rig)
for o in objects:
    o.matrix_world=Matrix.Scale(factor,4)@Matrix.Translation(-center)@o.matrix_world
    bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    # SVG import scales curve radii along with the coordinates; normalize them
    # before adding depth so the extrusion remains measured in scene units.
    for spline in o.data.splines:
        for point in spline.bezier_points if spline.type=='BEZIER' else spline.points:
            point.radius=1
    o.data.dimensions='2D';o.data.fill_mode='BOTH';o.data.resolution_u=24
    is_mark=o.name in {'r','b','r-insert','b-insert','roof'}
    o.data.extrude=.055 if o.name=='b' else (.11 if is_mark else 0)
    o.data.bevel_depth=.003 if is_mark else 0
    o.data.bevel_resolution=3
    o.data.materials.clear()
    o.data.materials.append(orange if o.name in {'r-insert','b-insert','roof'} else inset if o.name=='b' else navy if o.name=='r' else label)
    o.parent=rig
    if not is_mark:
        o.visible_shadow=False
        o.hide_render=True
    if o.name=='b':
        o.location.z=-.075
    if o.name in {'r-insert','b-insert'}:
        o.location.z=.85 if o.name=='r-insert' else 1.15
        o.keyframe_insert(data_path='location',frame=1)
        o.location.z=.15;o.keyframe_insert(data_path='location',frame=24 if o.name=='r-insert' else 32)
        o.location.z=0;o.keyframe_insert(data_path='location',frame=38 if o.name=='r-insert' else 46)

bpy.context.view_layer.update()
r=bpy.data.objects['r']
corners=[r.matrix_world@Vector(c) for c in r.bound_box]
rx=min(v.x for v in corners); ry=min(v.y for v in corners)
pixel=(max(v.x for v in corners)-rx-2*.003)/326
canvas_center=(rx+.003+pixel*(380-97),ry+.003+pixel*(380-245),.14)
bpy.ops.mesh.primitive_plane_add(size=2, location=canvas_center)
textplane=bpy.context.object;textplane.name='Texte original rendu sans modification'
textplane.scale=(760*pixel/2,490*pixel/2,1);textplane.parent=rig;textplane.visible_shadow=False
m=bpy.data.materials.new('Texte original — alpha');m.use_nodes=True
nodes=m.node_tree.nodes;links=m.node_tree.links
nodes.clear();output=nodes.new('ShaderNodeOutputMaterial')
texture=nodes.new('ShaderNodeTexImage');texture.image=bpy.data.images.load(str(root/'dist/assets/rb-services-label.png'))
emission=nodes.new('ShaderNodeEmission');transparent=nodes.new('ShaderNodeBsdfTransparent');mix=nodes.new('ShaderNodeMixShader')
links.new(texture.outputs['Color'],emission.inputs['Color']);links.new(texture.outputs['Alpha'],mix.inputs[0])
links.new(transparent.outputs[0],mix.inputs[1]);links.new(emission.outputs[0],mix.inputs[2]);links.new(mix.outputs[0],output.inputs['Surface'])
textplane.data.materials.append(m)

for f,rot in [(1,(13,-27,-2)),(42,(5,-10,-.5)),(90,(0,0,0)),(132,(0,0,0))]:
    rig.rotation_euler=tuple(math.radians(x) for x in rot)
    rig.keyframe_insert(data_path='rotation_euler',frame=f)

world=bpy.data.worlds.new('Studio blanc');world.use_nodes=True
nodes=world.node_tree.nodes;links=world.node_tree.links
nodes['Background'].inputs[0].default_value=(1,1,1,1)
nodes['Background'].inputs[1].default_value=.62
back=nodes.new('ShaderNodeBackground');back.inputs[0].default_value=(1,1,1,1);back.inputs[1].default_value=1
ray=nodes.new('ShaderNodeLightPath');mix=nodes.new('ShaderNodeMixShader')
links.new(ray.outputs['Is Camera Ray'],mix.inputs[0]);links.new(nodes['Background'].outputs[0],mix.inputs[1]);links.new(back.outputs[0],mix.inputs[2]);links.new(mix.outputs[0],nodes['World Output'].inputs['Surface'])
bpy.context.scene.world=world

def softbox(name,pos,power,size,color=(1,1,1)):
    d=bpy.data.lights.new(name,'AREA');d.energy=power;d.shape='DISK';d.size=size;d.color=color
    o=bpy.data.objects.new(name,d);bpy.context.collection.objects.link(o);o.location=pos
    o.rotation_euler=(Vector((0,0,0))-o.location).to_track_quat('-Z','Y').to_euler()
    return o

softbox('Lumière principale',(-5,6,10),650,8)
softbox('Remplissage doux',(5,-4,8),180,7)
sweep=softbox('Reflet de finition',(-8,1,6),250,3)
for f,p in [(1,(-8,1,6)),(90,(8,2,6)),(132,(8,2,6))]:
    sweep.location=p;sweep.rotation_euler=(Vector((0,0,0))-sweep.location).to_track_quat('-Z','Y').to_euler()
    sweep.keyframe_insert(data_path='location',frame=f);sweep.keyframe_insert(data_path='rotation_euler',frame=f)

camera=bpy.data.cameras.new('Caméra');cam=bpy.data.objects.new('Caméra',camera)
bpy.context.collection.objects.link(cam);cam.location=(canvas_center[0],canvas_center[1],20)
camera.type='ORTHO';camera.ortho_scale=12.2
bpy.context.scene.camera=cam
for f,s in [(1,760*pixel*1.035),(90,760*pixel),(132,760*pixel)]:
    camera.ortho_scale=s;camera.keyframe_insert(data_path='ortho_scale',frame=f)

scene=bpy.context.scene
scene.render.engine='CYCLES';scene.cycles.device='CPU'
scene.cycles.samples=32;scene.cycles.use_denoising=False
scene.cycles.max_bounces=3;scene.cycles.diffuse_bounces=1;scene.cycles.glossy_bounces=2
scene.render.resolution_x=1064;scene.render.resolution_y=686;scene.render.resolution_percentage=100
scene.render.fps=24;scene.frame_start=1;scene.frame_end=94;scene.frame_step=3
scene.view_settings.view_transform='Standard';scene.view_settings.look='None'
scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGB'
(out/'frames').mkdir(exist_ok=True);scene.render.filepath=str(out/'frames'/'frame_')
bpy.ops.wm.save_as_mainfile(filepath=str(out/'RB_SOCLE.blend'))
if '--test' in args:
    scene.render.resolution_percentage=65
    for f in (1,90):
        scene.frame_set(f);scene.render.filepath=str(out/f'TEST_{f}.png');bpy.ops.render.render(write_still=True)
else:
    bpy.ops.render.render(animation=True)
