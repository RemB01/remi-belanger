"""Alpha export of the accepted R04 camera/piece animation for the live header."""
import bpy
from pathlib import Path
root=Path(__file__).resolve().parents[1]
scene=bpy.context.scene
# Preserve all original geometry, piece tracks, camera keys, materials and text.
# Only remove the white receiving plane so the film can sit on the real header.
wall=bpy.data.objects.get('Fond avec ombres portées')
if wall:wall.hide_render=True
scene.render.film_transparent=True
scene.render.engine='BLENDER_EEVEE_NEXT'
scene.eevee.taa_render_samples=12
scene.render.resolution_x=600;scene.render.resolution_y=450;scene.render.resolution_percentage=100
scene.render.threads_mode='FIXED';scene.render.threads=8
scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGBA'
scene.render.fps=24;scene.frame_start=1;scene.frame_end=180;scene.frame_step=1
out=root/'.sites-runtime/rb-header-r08';(out/'frames').mkdir(parents=True,exist_ok=True)
scene.render.filepath=str(out/'frames'/'frame_')
bpy.ops.wm.save_as_mainfile(filepath=str(root/'sources/RB_ENTETE_ANIMATION_R08.blend'))
bpy.ops.render.render(animation=True)
