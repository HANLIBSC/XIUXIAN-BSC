import bpy as b
from pathlib import Path
from mathutils import Vector
from math import radians
base=Path.cwd()
b.ops.wm.read_factory_settings(use_empty=True)
s=b.context.scene
s.render.engine='CYCLES'
s.cycles.samples=3
s.cycles.use_denoising=True
s.cycles.max_bounces=2
s.render.resolution_x=1040
s.render.resolution_y=620
s.render.resolution_percentage=100
s.world=b.data.worlds.new('jade')
s.world.use_nodes=True
s.world.node_tree.nodes['Background'].inputs[0].default_value=(.56,.65,.8,1)
s.world.node_tree.nodes['Background'].inputs[1].default_value=1
for x,y,z,E in [(-7,-11,10,3),(2,5,3,2)]:
 b.ops.object.light_add(type='SUN',location=(x,y,z))
 o=b.context.object
 o.rotation_euler=(-o.location).to_track_quat('-Z','Y').to_euler()
 o.data.energy=E
 o.data.angle=.21
b.ops.object.camera_add(location=(0,-20,3.5))
c=b.context.object
s.camera=c;c.data.type='ORTHO';c.data.ortho_scale=11.8
c.rotation_euler=(-c.location).to_track_quat('-Z','Y').to_euler()
for k,id in enumerate(['astrolabe','hall','guardian','chime','sentinel','healer','elder']):
 p=base/'art'/'expanse'/(id+'.glb')
 b.ops.import_scene.gltf(filepath=str(p))
 o=next(o for o in b.context.selected_objects if o.type=='MESH')
 print('PROOF',id,o.dimensions[:])
 scale=2.78/max(o.dimensions)
 o.scale*=scale
 o.location=((-4.35+2.9*k,0,.25) if k<4 else (-2+2.0*(k-4),0,-3.16))
 if id=='guardian':o.rotation_euler.z=.46
s.render.filepath=str(base.parent/'review'/'models.png')
b.ops.render.render(write_still=True)
