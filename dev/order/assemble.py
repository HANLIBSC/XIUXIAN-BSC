"""Build an editable copy of the in-game peach valley sky precinct.
From work/tide: blender -b -P dev/order/assemble.py
"""
import bpy,json,subprocess,math
from mathutils import Vector
from pathlib import Path
base=Path(__file__).resolve().parent
root=base.parents[1]
(base/'release').mkdir(exist_ok=True)
court=json.loads(subprocess.check_output(['node','--input-type=module','-e','import{precinct}from "./src/monuments.js";import{plan}from "./src/geography.js";console.log(JSON.stringify(precinct(plan(2,0))))'],cwd=root))
bpy.ops.wm.read_factory_settings(use_empty=True)
s=bpy.context.scene
s.name='问山 · 九阙天廷'
s.render.fps=24;s.frame_start=1;s.frame_end=360
s.render.resolution_x=1920;s.render.resolution_y=1080;s.render.resolution_percentage=100
s.render.engine='CYCLES';s.cycles.samples=24
s.world=bpy.data.worlds.new('青霄');s.world.color=(.21,.31,.48)
def col(name):
 folder=bpy.data.collections.new(name);s.collection.children.link(folder);return folder
build=col('一 · 太宸宫与千灯群阁');deck=col('二 · 浮台与登云阶');moving=col('三 · 日轮与玉衡');passage=col('四 · 云上巡游')
def obj(name,mesh,folder,x,y,z):
 q=bpy.data.objects.new(name,mesh);folder.objects.link(q);q.location=(x,-z,y);return q
def move(q,folder):
 for k in list(q.users_collection):k.objects.unlink(q)
 folder.objects.link(q)
sources={}
def get(id):
 if id in sources:return sources[id]
 existing=set(bpy.data.objects)
 bpy.ops.import_scene.gltf(filepath=str(root/'art/imperial'/(id+'.glb')),import_pack_images=True)
 new=set(bpy.data.objects)-existing
 m=next(v for v in new if v.name==id)
 mesh=m.data
 for v in new:bpy.data.objects.remove(v,do_unlink=True)
 sources[id]=mesh
 return mesh
def model(id,x,y,z,w,h,rot=0):
 m=get(id);label={'Atlas':'托天仙尊','Tower':'小浮屠','TitanArch':'双龙天阙','GrandHall':'太宸宫','Spire':'千灯塔'}.get(id,id)
 o=obj(label,m,build,x,y,z);o.rotation_euler.z=rot
 b=[Vector(v)for v in o.bound_box]
 lo=Vector([min(v[i]for v in b)for i in range(3)])
 hi=Vector([max(v[i]for v in b)for i in range(3)])
 dim=hi-lo;k=w/dim.x
 o.scale=(k,min(k,w*(1 if id=='Tower' else .816)/dim.y),min(h/dim.z,1.27*k))
 n=(lo+hi)*.5;n.z=lo.z
 o.location-=o.rotation_euler.to_matrix()@(n*o.scale)
 return o
for m in court['buildings']:model(m['id'],m['x'],m['y'],m['z'],m['w'],m['h'],m['rotation'])
def material(name,rgb,metal):
 mat=bpy.data.materials.new(name);mat.use_nodes=True
 bs=mat.node_tree.nodes.get('Principled BSDF')
 bs.inputs['Base Color'].default_value=(*rgb,1)
 bs.inputs['Metallic'].default_value=metal
 bs.inputs['Roughness'].default_value=.31
 mat.diffuse_color=(*rgb,1)
 return mat
stone=material('暖玉',(.61,.54,.38),.08)
gold=material('鎏金',(.84,.47,.11),.69)
blue=material('玄石',(.072,.104,.141),.05)
def slab(x,y,z,w,h,d,mat,a=0):
 bpy.ops.mesh.primitive_cube_add(size=1,location=(x,-z,y))
 o=bpy.context.object;o.dimensions=(w,d,h);o.rotation_euler.z=a;o.data.materials.append(mat)
 o.name=mat.name;move(o,deck)
for p in court['pads']:
 x,y,z,w,d=[p[i]for i in ['x','y','z','w','d']]
 for drop,h,k,c in [(.48,.96,1,stone),(1.2,.48,.99,gold),(3.35,3.84,.956,blue),(5.61,.68,.978,gold),(6.38,1,.946,blue)]:slab(x,y-drop,z,w*k,h,d*k,c)
 height=min(46,w*.31)
 bpy.ops.mesh.primitive_cone_add(vertices=8,radius1=.02,radius2=w*.45,depth=height,location=(x,-z,y-6-height*.5))
 q=bpy.context.object;q.name='悬峰';q.data.materials.append(blue);move(q,deck)
for i in range(136):
 z=6-(i+.5)*90/136;y=220+(i+.5)*35/136
 slab(0,y-1.6,z,25,3.2,.67,stone)
 if i%4:continue
 for sign in [1,-1]:slab(12*sign,y+.34,z,.5,2.86,.5,gold)
for x,z,u,v,y in court['spans']:
 slab((x+u)/2,y-1.6,(z+v)/2,8,3.2,math.hypot(u-x,v-z),stone,math.atan2(u-x,v-z))
for x,y,z,r in [(0,328,-247,113),(-119,327,32,25.4),(119,327,32,25.4)]:
 pivot=obj('玉衡',None,moving,x,y,z)
 for j in range(3 if not x else 1):
  bpy.ops.mesh.primitive_torus_add(major_radius=r*(1-j*.05),minor_radius=r*(.004 if j!=1 else .011),major_segments=176,minor_segments=8)
  o=bpy.context.object;o.parent=pivot;o.location=(0,0,0);o.name='金环';o.data.materials.append(gold);move(o,moving)
 if not x:
  for j in range(72):
   a=math.pi*j/36
   bpy.ops.mesh.primitive_cube_add(size=1)
   o=bpy.context.object;o.parent=pivot;o.location=(103*math.cos(a),103*math.sin(a),0);o.dimensions=(13 if j%6==0 else 4,.84,1);o.rotation_euler.z=a
   o.data.materials.append(gold);o.name='刻度';move(o,moving)
 pivot.rotation_euler=(1.05 if x else math.pi/2,0,0)
 pivot.keyframe_insert('rotation_euler',frame=1)
 pivot.rotation_euler[2 if x else 1]=2*math.pi if x else .7
 pivot.keyframe_insert('rotation_euler',frame=361)
for angle in [-1,1]:
 o=model('WarDrum',angle*8,221,1,4.26,4.7,-.34*angle)
 o.name='赤金战鼓'
for frame,x,y,z,lens,target in [(1,0,299,251,27,(0,293,-50)),(145,-85,287,103,34,(-119,277,32)),(241,0,313,-39,26,(0,307,-160))]:
 cam=bpy.data.cameras.new('御剑巡游');cam.lens=lens;cam.clip_end=2000
 c=obj('分镜',cam,passage,x,y,z)
 c.rotation_euler=(Vector((target[0],-target[2],target[1]))-c.location).to_track_quat('-Z','Y').to_euler()
 s.timeline_markers.new('镜位',frame=frame).camera=c
 if frame==1:s.camera=c
light=bpy.data.lights.new('斜阳','SUN');light.energy=4.2;light.angle=.18;light.color=(1,.87,.71)
sun=obj('斜阳',light,passage,400,550,375);sun.rotation_euler=(.94,-.45,.28)
for a in bpy.context.screen.areas:
 if a.type=='VIEW_3D':
  sp=a.spaces.active;sp.clip_end=2500;sp.overlay.show_overlays=False;sp.shading.color_type='TEXTURE';sp.region_3d.view_distance=425;sp.region_3d.view_perspective='CAMERA'
s.frame_set(1)
bpy.ops.file.pack_all()
bpy.ops.wm.save_as_mainfile(filepath=str(base/'release'/'九阙天廷.blend'),compress=True)
print('PASS packed scene',len(bpy.data.images),'maps',len(bpy.data.objects),'objects',len(bpy.data.actions),'actions')

