"""Use the approved contours on matte leather: raised R, deeper debossed B."""
import bpy
from pathlib import Path
from mathutils import Vector,Matrix
root=Path(__file__).resolve().parents[1]
scene=bpy.context.scene;scene.frame_set(180)
texture=bpy.data.images.load(str(root/'sources/BLUE_LEATHER_R05.png'));texture.pack()
def lin(v):
 v/=255;return v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4

def leather(name,value=1,fixed=None):
 m=bpy.data.materials.new(name);m.use_nodes=True;n=m.node_tree.nodes;l=m.node_tree.links;p=n.get('Principled BSDF')
 p.inputs['Metallic'].default_value=0;p.inputs['Roughness'].default_value=.72
 p.inputs['Coat Weight'].default_value=0;p.inputs['Specular IOR Level'].default_value=.24;p.inputs['Sheen Weight'].default_value=.12
 geo=n.new('ShaderNodeNewGeometry');scale=n.new('ShaderNodeVectorMath');scale.operation='SCALE';scale.inputs[3].default_value=.05
 shift=n.new('ShaderNodeVectorMath');shift.operation='ADD';shift.inputs[1].default_value=(.5,.5,0)
 im=n.new('ShaderNodeTexImage');im.image=texture;im.interpolation='Linear';im.extension='REPEAT'
 l.new(geo.outputs['Position'],scale.inputs[0]);l.new(scale.outputs[0],shift.inputs[0]);l.new(shift.outputs[0],im.inputs['Vector'])
 if fixed:
  p.inputs['Base Color'].default_value=tuple(lin(c) for c in fixed)+(1,)
 else:
  hsv=n.new('ShaderNodeHueSaturation');hsv.inputs['Value'].default_value=value;hsv.inputs['Saturation'].default_value=.95;l.new(im.outputs['Color'],hsv.inputs['Color']);l.new(hsv.outputs['Color'],p.inputs['Base Color'])
 bump=n.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.55;bump.inputs['Distance'].default_value=.055
 l.new(im.outputs['Color'],bump.inputs['Height']);l.new(bump.outputs['Normal'],p.inputs['Normal'])
 return m
base=leather('Cuir bleu — surface',1.02);inside=leather('Cuir bleu — fond du B en creux',.48)
raised=leather('Cuir bleu — R embossé',1.65);side=leather('Cuir bleu — flancs du R',.55)
orange=leather('Cuir orange — inserts',fixed=(255,90,10));orange_side=leather('Cuir orange — chants',fixed=(200,55,6))
plate=bpy.data.objects['Plaque bleue, B gravé'];plate.data.materials.clear();plate.data.materials.append(base);plate.data.materials.append(inside)
# Deepen the existing Boolean cavity while retaining the exact B outline.
for v in plate.data.vertices:
 world_z=(plate.matrix_world@v.co).z
 if abs(world_z+.345)<.012:v.co.z-=.18
plate.data.update()
r=bpy.data.objects['r'];r.animation_data_clear();r.location.z+=.16
r.data.materials.clear();r.data.materials.append(raised);r.data.materials.append(side)
for name in ['r-insert','b-insert','roof']:
 o=bpy.data.objects[name];o.data.materials.clear();o.data.materials.append(orange);o.data.materials.append(orange_side)
for o in bpy.data.objects:
 if o.type=='LIGHT':
  if o.name=='Grande source latérale':
   o.location=(-7,7,7);o.data.energy=900;o.data.size=4.5
  elif o.name=='Reflet froid sur les chants':o.data.energy=180
  elif o.name=='Détourage bas':o.data.energy=200
  elif o.name=='Reflet en mouvement':o.data.energy=80
  o.rotation_euler=(Vector((0,0,0))-o.location).to_track_quat('-Z','Y').to_euler()
scene.world.node_tree.nodes.get('Background').inputs[1].default_value=.2
cam=scene.camera;cam.location=(1.1,2.1,22);target=Vector((0,-.1,0));forward=(target-cam.location).normalized();right=forward.cross(Vector((0,1,0))).normalized();up=right.cross(forward);cam.rotation_euler=Matrix((right,up,-forward)).transposed().to_euler()
scene.render.engine='BLENDER_EEVEE_NEXT';scene.eevee.taa_render_samples=48
scene.render.resolution_x=1200;scene.render.resolution_y=744;scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG';scene.render.filepath=str(root/'dist/assets/rb-header-leather-r05.png')
bpy.ops.wm.save_as_mainfile(filepath=str(root/'sources/RB_ENTETE_CUIR_R05.blend'))
bpy.ops.render.render(write_still=True)
