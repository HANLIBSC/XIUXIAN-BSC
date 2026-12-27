import bpy,os
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=os.path.join(os.path.dirname(os.path.abspath(__file__)),'HeavenGate.glb'))
print('NODES',len(bpy.data.objects),'ACTIONS',len(bpy.data.actions))
assert 'CrimsonSilks' in bpy.data.objects and 'GuardianHead' in bpy.data.objects
for layer in ['CrimsonSilks']:
  o=bpy.data.objects[layer]
  keys=o.data.shape_keys.key_blocks
  print(layer,len(keys))
  assert len(keys)>6
  def position(f):
    bpy.context.scene.frame_set(f)
    obj=o.evaluated_get(bpy.context.evaluated_depsgraph_get())
    return obj.data.vertices[-1].co.copy()
  p=position(0)
  delta=max((position(frame)-p).length for frame in [9,18,23,38,49])
  print('Movement',layer,delta)
  assert delta>.003
print('PASS animated palace in Blender')
