import bpy, math, re, sys, json
from pathlib import Path
from mathutils import Vector, Matrix

ROOT=Path(__file__).resolve().parents[1]
args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
OUT=Path(next((a for a in args if not a.startswith('--')),str(ROOT/'.sites-runtime/rb-cinema-r04')))
OUT.mkdir(parents=True,exist_ok=True)
source=(ROOT/'dist/assets/rb-services-r04.svg').read_text()
length=math.hypot(283,58);ox,oy,ridge=11*58/length,11*283/length,11*length/283
roof=f'M{50-ox},{80-oy}L333,{22-ridge}L{616+ox},{80-oy}L{616-ox},{80+oy}L333,{22+ridge}L{50+ox},{80+oy}Z'
source=re.sub(r'<path id="roof"[^>]+/>',f'<path id="roof" d="{roof}" fill="#ff5a0a"/>',source)
(OUT/'geometry.svg').write_text(source)
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
bpy.ops.import_curve.svg(filepath=str(OUT/'geometry.svg'))
curves=[o for o in bpy.data.objects if o.type=='CURVE']
mark_names={'r','b','r-insert','b-insert','roof'}
marks=[o for o in curves if o.name in mark_names]
assert len(marks)==5
bpy.context.view_layer.update()
coords=[o.matrix_world@Vector(c) for o in marks for c in o.bound_box]
lo=Vector(tuple(min(v[i] for v in coords) for i in range(3)))
hi=Vector(tuple(max(v[i] for v in coords) for i in range(3)))
center=(lo+hi)/2;factor=10/(hi.x-lo.x)

def linear(c):
 c/=255;return c/12.92 if c<=.04045 else ((c+.055)/1.055)**2.4

def mat(name,rgb,metal=0,rough=.3):
 m=bpy.data.materials.new(name);m.use_nodes=True;p=m.node_tree.nodes.get('Principled BSDF')
 p.inputs['Base Color'].default_value=tuple(linear(c) for c in rgb)+(1,)
 p.inputs['Metallic'].default_value=metal;p.inputs['Roughness'].default_value=rough
 p.inputs['Coat Weight'].default_value=.24;p.inputs['Coat Roughness'].default_value=.2
 return m
navy=mat('Bleu marine laqué',(8,43,87),.38,.25)
navy_side=mat('Chants bleu profond',(6,22,43),.58,.24)
orange=mat('Orange satiné',(255,90,10),.32,.24)
orange_side=mat('Chants cuivre orange',(188,49,4),.55,.25)
ink=mat('Texte bleu',(8,43,87),.05,.42)
# An unlit signature keeps the source lettering uniformly legible.
ink.node_tree.nodes.clear()
text_emission=ink.node_tree.nodes.new('ShaderNodeEmission');text_output=ink.node_tree.nodes.new('ShaderNodeOutputMaterial')
text_emission.inputs[0].default_value=tuple(linear(c) for c in (8,43,87))+(1,)
ink.node_tree.links.new(text_emission.outputs[0],text_output.inputs['Surface'])
backdrop=mat('Fond studio blanc froid',(238,242,247),0,.6)
rig=bpy.data.objects.new('RB — tracés source',None);bpy.context.collection.objects.link(rig)
labels=[];pieces={}
for o in curves:
 o.matrix_world=Matrix.Scale(factor,4)@Matrix.Translation(-center)@o.matrix_world
 bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o
 bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
 for spline in o.data.splines:
  for point in spline.bezier_points if spline.type=='BEZIER' else spline.points:point.radius=1
 is_mark=o.name in mark_names
 o.data.dimensions='2D';o.data.fill_mode='BOTH';o.data.resolution_u=32
 o.data.extrude=(.24 if o.name=='roof' else .32) if is_mark else .009
 o.data.bevel_depth=.025 if is_mark else .0015;o.data.bevel_resolution=4
 o.data.materials.clear();o.data.materials.append(orange if o.name in {'roof','r-insert','b-insert'} else navy if is_mark else ink)
 if is_mark:
  name=o.name
  bpy.ops.object.convert(target='MESH');o=bpy.context.object
  o.data.materials.append(orange_side if name in {'roof','r-insert','b-insert'} else navy_side)
  for poly in o.data.polygons:
   if abs(poly.normal.z)<.85:poly.material_index=1
  pieces[name]=o
 else:labels.append(o)
 o.parent=rig


base_positions={o.name:o.location.copy() for o in list(pieces.values())+labels}

def keys(obj,frames,field='location'):
 for f,value in frames:
  if field=='location' and obj.name in base_positions:value=base_positions[obj.name]+Vector(value)
  setattr(obj,field,value);obj.keyframe_insert(data_path=field,frame=f)

# Staggered assembly in physical depth. Original face contours stay intact.
for name,steps in {
 'r':[(1,(-.55,-.15,.45)),(48,(0,0,0)),(180,(0,0,0))],
 'b':[(1,(1.45,.35,-.1)),(36,(1.2,.25,.1)),(88,(0,0,-.15)),(180,(0,0,-.15))],
 'r-insert':[(1,(-1.3,-.7,2.5)),(30,(-.65,-.3,1.7)),(78,(0,0,.015)),(180,(0,0,.015))],
 'b-insert':[(1,(1.7,.5,3)),(45,(1.25,.25,1.8)),(102,(0,0,.015)),(180,(0,0,.015))],
 'roof':[(1,(0,1.6,-.5)),(65,(0,1.2,.9)),(116,(0,0,.04)),(180,(0,0,.04))]
}.items():keys(pieces[name],steps)
for name,turn in [('r-insert',-.40),('b-insert',.55),('roof',.13)]:
 keys(pieces[name],[(1,(0,turn,.03)),(102 if name!='roof' else 116,(0,0,0)),(180,(0,0,0))],'rotation_euler')
# Use the original rasterized glyphs, avoiding SVG curve tessellation defects.
for o in labels:o.hide_render=True
bpy.context.scene.frame_set(180)
bpy.context.view_layer.update()
r=pieces['r'];rbox=[r.matrix_world@Vector(c) for c in r.bound_box]
rx=min(v.x for v in rbox);ry=min(v.y for v in rbox)
pixel=(max(v.x for v in rbox)-rx-2*.025)/326
canvas_center=(rx+.025+pixel*(380-97),ry+.025+pixel*(380-245),.04)
bpy.ops.mesh.primitive_plane_add(size=2,location=canvas_center)
label_plane=bpy.context.object;label_plane.name='Signature source entière, sans découpe'
label_plane.scale=(760*pixel/2,490*pixel/2,1);label_plane.visible_shadow=False
label_mat=bpy.data.materials.new('Signature source nette');label_mat.use_nodes=True
nodes=label_mat.node_tree.nodes;links=label_mat.node_tree.links;nodes.clear()
output=nodes.new('ShaderNodeOutputMaterial');texture=nodes.new('ShaderNodeTexImage')
texture.image=bpy.data.images.load(str(ROOT/'dist/assets/rb-services-label.png'));texture.interpolation='Linear'
emission=nodes.new('ShaderNodeEmission');transparent=nodes.new('ShaderNodeBsdfTransparent');mix=nodes.new('ShaderNodeMixShader');alpha=nodes.new('ShaderNodeMath');alpha.operation='MULTIPLY'
links.new(texture.outputs['Color'],emission.inputs['Color']);links.new(texture.outputs['Alpha'],alpha.inputs[0]);links.new(alpha.outputs[0],mix.inputs[0]);links.new(transparent.outputs[0],mix.inputs[1]);links.new(emission.outputs[0],mix.inputs[2]);links.new(mix.outputs[0],output.inputs['Surface'])
for f,value in [(1,0),(115,0),(144,1),(180,1)]:
 alpha.inputs[1].default_value=value;alpha.inputs[1].keyframe_insert(data_path='default_value',frame=f)
label_plane.data.materials.append(label_mat)

# A real receiving surface makes depth and soft cast shadows visible.
bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.8));wall=bpy.context.object
wall.name='Fond avec ombres portées';wall.data.materials.append(backdrop)
world=bpy.data.worlds.new('Studio');world.use_nodes=True
world.node_tree.nodes['Background'].inputs[0].default_value=(.72,.80,.94,1)
world.node_tree.nodes['Background'].inputs[1].default_value=.24;bpy.context.scene.world=world

def light(name,position,power,size,color=(1,1,1),shape='DISK'):
 d=bpy.data.lights.new(name,'AREA');d.energy=power;d.shape=shape;d.size=size;d.color=color
 o=bpy.data.objects.new(name,d);bpy.context.collection.objects.link(o);o.location=position
 o.rotation_euler=(Vector((0,0,0))-o.location).to_track_quat('-Z','Y').to_euler()
 return o
light('Grande source latérale',(-6,7,10),1450,7)
light('Reflet froid sur les chants',(7,2,5),950,5,(.75,.85,1))
light('Détourage bas',(-2,-6,5),600,4,(1,.86,.76))
strip=light('Reflet en mouvement',(-7,0,7),450,2.4)
keys(strip,[(1,(-7,0,7)),(110,(7,1,7)),(180,(7,1,7))])
for frame in [1,110,180]:
 bpy.context.scene.frame_set(frame);strip.rotation_euler=(Vector((0,0,0))-strip.location).to_track_quat('-Z','Y').to_euler();strip.keyframe_insert(data_path='rotation_euler',frame=frame)

camera=bpy.data.cameras.new('Caméra perspective');cam=bpy.data.objects.new('Caméra perspective',camera);bpy.context.collection.objects.link(cam)
camera.type='PERSP';camera.lens=48;camera.sensor_width=36;camera.clip_start=.1;camera.clip_end=400
# Start near the extruded edge, travel around the separate pieces, finish readable.
for frame,pos,target,lens in [
 (1,(8.8,2.1,7.8),(1.1,.0,.55),52),
 (38,(10.8,3.8,12.8),(.6,.05,.3),48),
 (85,(7.5,4.0,17.8),(0,-.35,0),48),
 (132,(3.2,2.2,19.7),(0,-.55,0),48),
 (158,(1.0,1.0,20.8),(0,-.65,0),48),
 (180,(1.0,1.0,20.8),(0,-.65,0),48)]:
 cam.location=pos
 forward=(Vector(target)-cam.location).normalized();right=forward.cross(Vector((0,1,0))).normalized();up=right.cross(forward)
 cam.rotation_euler=Matrix((right,up,-forward)).transposed().to_euler();camera.lens=lens
 cam.keyframe_insert(data_path='location',frame=frame);cam.keyframe_insert(data_path='rotation_euler',frame=frame);camera.keyframe_insert(data_path='lens',frame=frame)
bpy.context.scene.camera=cam
scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.samples=24;scene.cycles.use_denoising=False
scene.cycles.max_bounces=5;scene.cycles.diffuse_bounces=2;scene.cycles.glossy_bounces=3
scene.render.resolution_x=960;scene.render.resolution_y=720;scene.render.resolution_percentage=100
scene.render.fps=24;scene.frame_start=1;scene.frame_end=180;scene.frame_step=2
scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGB';scene.render.film_transparent=False

if '--eevee' in args:
 scene.render.engine='BLENDER_EEVEE_NEXT';scene.eevee.taa_render_samples=12
scene.view_settings.view_transform='AgX';scene.view_settings.look='AgX - Medium High Contrast'
scene.render.threads_mode='FIXED';scene.render.threads=8
(OUT/'frames').mkdir(exist_ok=True);scene.render.filepath=str(OUT/'frames'/'frame_')
scene.frame_set(158)
for packed_image in bpy.data.images:
 if packed_image.source=='FILE' and not packed_image.packed_file:packed_image.pack()
bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'RB_CINEMA_R04.blend'))
if '--preview' in args:
 scene.render.resolution_percentage=72;scene.cycles.samples=24
 for f in ((158,) if "--eevee" in args else (1,80,158)):
  scene.frame_set(f);scene.render.filepath=str(OUT/f'PREVIEW_{f}.png');bpy.ops.render.render(write_still=True)
else:bpy.ops.render.render(animation=True)
