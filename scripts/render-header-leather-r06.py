"""Fine anthracite leather, embossed R and debossed B; original R04 contours."""
import bpy
from pathlib import Path
from mathutils import Vector, Matrix
root=Path(__file__).resolve().parents[1]
scene=bpy.context.scene
scene.frame_set(180)
texture=bpy.data.images.load(str(root/'sources/ANTHRACITE_LEATHER_R06.png'))
texture.pack()

def linear(v):
    v/=255
    return v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4

def leather(name,value=1,rgb=None):
    m=bpy.data.materials.new(name);m.use_nodes=True
    n=m.node_tree.nodes;l=m.node_tree.links;p=n.get('Principled BSDF')
    p.inputs['Metallic'].default_value=0
    p.inputs['Roughness'].default_value=.66
    p.inputs['Coat Weight'].default_value=0
    p.inputs['Specular IOR Level'].default_value=.28
    p.inputs['Sheen Weight'].default_value=.08
    geo=n.new('ShaderNodeNewGeometry')
    scale=n.new('ShaderNodeVectorMath');scale.operation='SCALE';scale.inputs[3].default_value=.15
    im=n.new('ShaderNodeTexImage');im.image=texture;im.interpolation='Linear';im.extension='REPEAT'
    l.new(geo.outputs['Position'],scale.inputs[0]);l.new(scale.outputs[0],im.inputs['Vector'])
    if rgb:
        p.inputs['Base Color'].default_value=tuple(linear(c) for c in rgb)+(1,)
        p.inputs['Roughness'].default_value=.54
    else:
        hsv=n.new('ShaderNodeHueSaturation');hsv.inputs['Value'].default_value=value
        hsv.inputs['Saturation'].default_value=.65
        l.new(im.outputs['Color'],hsv.inputs['Color']);l.new(hsv.outputs['Color'],p.inputs['Base Color'])
    bump=n.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.13;bump.inputs['Distance'].default_value=.008
    l.new(im.outputs['Color'],bump.inputs['Height']);l.new(bump.outputs['Normal'],p.inputs['Normal'])
    return m

base=leather('Cuir anthracite — micrograin',.86)
inside=leather('Cuir anthracite — fond du B',.85)
raised=leather('Cuir anthracite — R embossé',1.5)
side=leather('Cuir anthracite — chant doux',.65)
orange=leather('Orange satiné',rgb=(255,90,10))
orange_side=leather('Orange — chants',rgb=(196,55,6))
plate=bpy.data.objects['Plaque bleue, B gravé']
plate.data.materials.clear();plate.data.materials.append(base);plate.data.materials.append(inside)
# The B remains the true Boolean cavity from R04, rather than a dark flat overlay.
for v in plate.data.vertices:
    if abs((plate.matrix_world@v.co).z+.345)<.012:v.co.z-=.06
plate.data.update()
r=bpy.data.objects['r'];r.animation_data_clear();r.scale.z=.6
r.data.materials.clear();r.data.materials.append(raised);r.data.materials.append(side)
for name in ['r-insert','b-insert','roof']:
    o=bpy.data.objects[name];o.animation_data_clear();o.scale.z=.7
    o.data.materials.clear();o.data.materials.append(orange);o.data.materials.append(orange_side)
for o in bpy.data.objects:
    if o.type=='LIGHT':
        o.animation_data_clear()
        if o.name=='Grande source latérale':
            o.location=(-7,7,6);o.data.energy=1200;o.data.size=5
        elif o.name=='Reflet froid sur les chants':o.data.energy=220;o.data.color=(.9,.95,1)
        elif o.name=='Détourage bas':o.data.energy=100;o.data.color=(1,.97,.94)
        elif o.name=='Reflet en mouvement':o.data.energy=30
        o.rotation_euler=(Vector((0,0,0))-o.location).to_track_quat('-Z','Y').to_euler()
scene.world.node_tree.nodes.get('Background').inputs[0].default_value=(.85,.88,.92,1)
scene.world.node_tree.nodes.get('Background').inputs[1].default_value=.18
cam=scene.camera;cam.location=(.6,1.2,22)
target=Vector((0,-.1,0));forward=(target-cam.location).normalized()
right=forward.cross(Vector((0,1,0))).normalized();up=right.cross(forward)
cam.rotation_euler=Matrix((right,up,-forward)).transposed().to_euler()
scene.render.engine='BLENDER_EEVEE_NEXT';scene.eevee.taa_render_samples=64
scene.render.resolution_x=1200;scene.render.resolution_y=744;scene.render.resolution_percentage=100
scene.render.threads_mode='FIXED';scene.render.threads=8
scene.render.image_settings.file_format='PNG'
scene.render.filepath=str(root/'dist/assets/rb-header-leather-r06.png')
bpy.ops.wm.save_as_mainfile(filepath=str(root/'sources/RB_ENTETE_CUIR_R06.blend'))
bpy.ops.render.render(write_still=True)
