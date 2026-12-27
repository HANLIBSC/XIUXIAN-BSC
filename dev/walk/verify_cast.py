from pathlib import Path
import bpy
for file in sorted(Path('dev/walk').glob('*.glb')):
 bpy.ops.wm.read_factory_settings(use_empty=True)
 bpy.ops.import_scene.gltf(filepath=str(file.absolute()))
 rigs=[o for o in bpy.data.objects if o.type=='ARMATURE']
 count=sum(len(o.data.bones)for o in rigs)
 main='沈鹤' in file.name
 print('Import',file.name,count,len(bpy.data.actions))
 assert len(bpy.data.actions)==(17 if main else 3)
 assert count==(63 if main else 8)
print('PASS')
