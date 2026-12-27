import bpy,os,sys
base=os.path.dirname(os.path.abspath(__file__))
order=['GoldenHall','Archives','AlchemyHall','SwordHall','Observatory','DragonPalace']
items=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else order
for item in items:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=os.path.join(base,item+'.glb'))
    moving=[obj for obj in bpy.data.objects if obj.name.startswith('Motion_')]
    assert len(moving)>0 and len(bpy.data.actions)>0
    bpy.context.scene.frame_set(11)
    pose=[ob.matrix_world.copy() for ob in moving]
    bpy.context.scene.frame_set(81)
    margin=max(max(abs((a-b)[i][j]) for i in range(4) for j in range(4)) for a,b in zip(pose,[ob.matrix_world for ob in moving]))
    assert margin>.001
    print('PASS',item,'actors',len(moving),'motion',margin,'nodes',len(bpy.data.objects))

