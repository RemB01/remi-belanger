"""Render the corrected RB on a textured blue plaque: R raised, B engraved."""
import bpy,sys
from pathlib import Path
from mathutils import Vector,Matrix
root=Path(__file__).resolve().parents[1]
scene=bpy.context.scene;scene.frame_set(180)
for obj in list(bpy.data.objects):
 if obj.name=='Fond avec ombres portées' or obj.name.startswith('Signature source entière'):
  bpy.data.objects.remove(obj,do_unlink=True)

def lin(v):
 v/=255;return v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4
m=bpy.data.materials.new('Plaque bleutée microtexture');m.use_nodes=True
nodes=m.node_tree.nodes;links=m.node_tree.links;p=nodes.get('Principled BSDF')
p.inputs['Base Color'].default_value=tuple(lin(v) for v in (135,163,189))+(1,)
p.inputs['Roughness'].default_value=.52;p.inputs['Metallic'].default_value=.12
noise=nodes.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=140;noise.inputs['Detail'].default_value=2
bump=nodes.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.14;bump.inputs['Distance'].default_value=.018
links.new(noise.outputs['Fac'],bump.inputs['Height']);links.new(bump.outputs['Normal'],p.inputs['Normal'])
navy=bpy.data.materials['Bleu marine laqué']
bpy.ops.mesh.primitive_cube_add(size=2,location=(0,0,-.5));plate=bpy.context.object;plate.name='Plaque bleue, B gravé'
plate.scale=(20,20,.5);bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
plate.data.materials.append(m);plate.data.materials.append(navy)
b=bpy.data.objects['b'];b.animation_data_clear();b.location.z=0
for face in b.data.polygons:face.material_index=1
bpy.context.view_layer.objects.active=plate;plate.select_set(True)
boolean=plate.modifiers.new('Véritable empreinte en creux du B','BOOLEAN');boolean.operation='DIFFERENCE';boolean.solver='EXACT';boolean.object=b
bpy.ops.object.modifier_apply(modifier=boolean.name);b.hide_render=True
cam=scene.camera;cam.animation_data_clear();cam.data.animation_data_clear();cam.data.type='ORTHO';cam.data.ortho_scale=11.7
cam.location=(.8,1,22);target=Vector((0,-.1,0));forward=(target-cam.location).normalized();right=forward.cross(Vector((0,1,0))).normalized();up=right.cross(forward);cam.rotation_euler=Matrix((right,up,-forward)).transposed().to_euler()
scene.render.engine='BLENDER_EEVEE_NEXT';scene.eevee.taa_render_samples=32
scene.render.resolution_x=1000;scene.render.resolution_y=620;scene.render.resolution_percentage=100
scene.render.filepath=str(root/'dist/assets/rb-header-r04.png');scene.render.image_settings.file_format='PNG'
scene.render.use_border=False;scene.render.use_crop_to_border=False
bpy.ops.wm.save_as_mainfile(filepath=str(root/'sources/RB_ENTETE_R04.blend'))
bpy.ops.render.render(write_still=True)
