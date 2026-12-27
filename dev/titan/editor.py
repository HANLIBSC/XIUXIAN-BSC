"""Combine the three animated GLBs with the original court at the game coordinates."""
from pathlib import Path
import bpy
from mathutils import Vector
here=Path(__file__).resolve().parent
scene=bpy.context.scene
scene.name='问山 · 天外天'
scene.render.fps=24
scene.frame_start=0
scene.frame_end=348
def folder(label):
 c=bpy.data.collections.new(label);scene.collection.children.link(c);return c
def offset(x,y,z):
 return Vector((x-309,-z-350,y-142))
def add(name,src,position):
 before=set(bpy.data.objects)
 target=folder(name)
 bpy.ops.import_scene.gltf(filepath=str(src.resolve()),import_pack_images=True)
 imported=set(bpy.data.objects)-before
 assert len(imported)>4
 driver=bpy.data.objects.new(name,None);target.objects.link(driver)
 for obj in imported:
  for orig in list(obj.users_collection):orig.objects.unlink(obj)
  target.objects.link(obj)
  if obj.parent is None:obj.parent=driver
 driver.location=offset(*position)
 print('SECTION',name,tuple(driver.location),len(imported),len([o for o in imported if o.animation_data]))
add('北 · 承天阙',here/'../heaven/HeavenGate.glb',(309,174,-735))
add('西 · 镇山神剑',here/'../relic/镇山神剑.glb',(0,0,0))
add('上 · 太初道场与悬天钟',here/'太初道场.glb',(0,0,0))
studio=folder('天外天 · 镜位')
def camera(name,eye,dest,lens):
 c=bpy.data.cameras.new(name);c.lens=lens;c.clip_end=4000
 ob=bpy.data.objects.new(name,c);studio.objects.link(ob);ob.location=offset(*eye)
 ob.rotation_euler=(offset(*dest)-ob.location).to_track_quat('-Z','Y').to_euler()
 return ob
camera('五 · 道君',(172,395,-791),(316,511,-1116),31)
camera('六 · 仰观',(309,232,-701),(309,366,-1092),17)
camera('七 · 镇山',(-159,196,-302),(-72,306,-667),24)
camera('八 · 悬天钟',(602,264,-606),(657,319,-850),22)
camera('九 · 千门万户',(809,665,-65),(209,235,-703),21)
scene.camera=camera('十 · 天外天',(-193,378,158),(205,263,-649),29)
for area in bpy.context.screen.areas:
 if area.type=='VIEW_3D':
  sp=area.spaces.active;sp.clip_end=4200;sp.overlay.show_overlays=False
  sp.shading.color_type='TEXTURE';sp.region_3d.view_distance=1024;sp.region_3d.view_perspective='CAMERA'
scene.frame_set(1)
chime=next(o for o in bpy.data.objects if o.name.startswith('Belfry-Seat'))
p=chime.matrix_world.copy()
scene.frame_set(21)
print('BELL',chime.name,p.to_quaternion().rotation_difference(chime.matrix_world.to_quaternion()).angle)
assert p.to_quaternion().rotation_difference(chime.matrix_world.to_quaternion()).angle>.012
scene.frame_set(1)
bpy.ops.file.pack_all()
bpy.ops.wm.save_as_mainfile(filepath=str(here/'release/天外天.blend'),compress=True)
print('BLENDER ASSEMBLY',len(bpy.data.objects),len(bpy.data.actions),len(bpy.data.images))
scene.render.resolution_percentage=65
scene.cycles.samples=3
scene.cycles.max_bounces=2
scene.render.filepath=str(here/'preview.png')
bpy.ops.render.render(write_still=True)
