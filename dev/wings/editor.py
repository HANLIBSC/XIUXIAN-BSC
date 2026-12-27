"""Assemble each explorable interior with its animated lead. Local units in metres."""
import bpy
from pathlib import Path
from mathutils import Vector
root=Path(__file__).resolve().parent
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.name='问山 · 天宫内廷'
scene.render.fps=24
scene.frame_start=1
scene.frame_end=432
scene.render.resolution_x=1920
scene.render.resolution_y=1080
scene.render.resolution_percentage=100
def add(folder,label,src,xyz):
 objects=set(bpy.data.objects)
 bpy.ops.import_scene.gltf(filepath=str(src.resolve()),import_pack_images=True)
 imported=set(bpy.data.objects)-objects
 assert imported
 parent=bpy.data.objects.new(label,None)
 folder.objects.link(parent)
 for obj in imported:
  for original in list(obj.users_collection):original.objects.unlink(obj)
  folder.objects.link(obj)
  if obj.parent is None:obj.parent=parent
 parent.location=xyz
 return parent
rooms=[('太微正殿','GoldenHall','太微帝君'),('玉简阁','Archives','沈见微'),('抱朴丹殿','AlchemyHall','容青禾'),('听雪剑堂','SwordHall','燕行霜'),('望舒台','Observatory','许照夜'),('沧渊水殿','DragonPalace','敖清漪')]
for i,(name,src,npc) in enumerate(rooms):
 x=i*63.
 collection=bpy.data.collections.new(str(i+1)+' · '+name)
 scene.collection.children.link(collection)
 add(collection,name,root.parent/'inner'/(src+'.glb'),(x,0,0))
 add(collection,npc,root.parent/'walk'/(npc+'-三式.glb'),(x,9,0))
 data=bpy.data.cameras.new(name)
 data.lens=23
 data.clip_end=160
 camera=bpy.data.objects.new(name+' · 镜位',data)
 collection.objects.link(camera)
 camera.location=Vector((x+.94,-11.6,2.12))
 camera.rotation_euler=(Vector((x,6,3.56))-camera.location).to_track_quat('-Z','Y').to_euler()
 if not i:scene.camera=camera
 scene.timeline_markers.new(name,frame=i*72+1).camera=camera
 for y in [-7,7]:
  light=bpy.data.lights.new(name+' 天光','AREA')
  light.energy=2800;light.shape='DISK';light.size=9
  light.color=(1,.81,.54) if i<4 else (.64,.83,1)
  ob=bpy.data.objects.new(name+' 天光',light)
  collection.objects.link(ob);ob.location=(x,y,9.6)
 print('ROOM',name,npc,len(collection.objects),flush=True)
for area in bpy.context.screen.areas:
 if area.type=='VIEW_3D':
  sp=area.spaces.active;sp.clip_end=1200;sp.overlay.show_overlays=False
  sp.shading.color_type='TEXTURE';sp.region_3d.view_distance=21;sp.region_3d.view_perspective='CAMERA'
scene.frame_set(1)
assert len(bpy.data.cameras)==6 and len(bpy.data.actions)>6
for c in list(bpy.data.collections):
 if not len(c.objects) and not len(c.children):bpy.data.collections.remove(c)
scene.render.engine='CYCLES'
scene.cycles.samples=32
bpy.ops.file.pack_all()
bpy.ops.wm.save_as_mainfile(filepath=str(root/'release/天宫内廷.blend'),compress=True)
print('PASS',len(bpy.data.objects),len(bpy.data.actions),len(bpy.data.images))

