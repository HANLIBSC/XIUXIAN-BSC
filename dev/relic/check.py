import bpy, os, math
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=os.path.abspath('dev/relic/镇山神剑.glb'))
root=bpy.data.objects['镇山神剑']
all_meshes=[o for o in root.children_recursive if o.type=='MESH']
cloth=[o for o in all_meshes if o.data.shape_keys and o.name.startswith('祈风带')]
print("Root world",tuple(root.location),'mesh objects',len(all_meshes),'motion',len(cloth))
assert len(cloth)==5
assert max(abs(a-b) for a,b in zip(root.location,(-118,674,104)))<.001
def point(frame):
 bpy.context.scene.frame_set(frame)
 obj=cloth[0].evaluated_get(bpy.context.evaluated_depsgraph_get())
 return obj.data.vertices[-4].co.copy()
a,b=point(2),point(41)
print('Cloth movement',(a-b).length)
assert (a-b).length>0.1
print('PASS')
