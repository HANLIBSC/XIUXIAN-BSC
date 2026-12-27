import bpy,os
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=os.path.abspath('dev/walk/沈鹤-行止十七式.glb'))
rigs=[o for o in bpy.data.objects if o.type=='ARMATURE']
print('Armatures',[(o.name,len(o.data.bones)) for o in rigs])
print('Actions',len(bpy.data.actions),*[x.name for x in bpy.data.actions])
assert len(bpy.data.actions)>=17
