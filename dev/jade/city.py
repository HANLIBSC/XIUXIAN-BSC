"""Assemble the live geometry snapshot and animated asset library as an editable Blender scene."""
import bpy, math, json, numpy as np
from pathlib import Path
from mathutils import Matrix, Vector
here=Path(__file__).resolve().parent
data=json.loads((here/'city.json').read_text())
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.name='问山 · 云上京'
scene.render.fps=24
scene.frame_end=240
scene.frame_start=0
scene.render.resolution_x,scene.render.resolution_y=1600,1000
scene.render.resolution_percentage=100
scene.render.engine='CYCLES'
scene.cycles.samples=12
scene.cycles.use_denoising=True
scene.view_settings.view_transform='AgX'
world=bpy.data.worlds.new('晨光')
world.use_nodes=True
world.node_tree.nodes.get('Background').inputs[0].default_value=(.53,.68,.87,1)
world.node_tree.nodes.get('Background').inputs[1].default_value=.85
scene.world=world
def folder(name):
 c=bpy.data.collections.new(name)
 scene.collection.children.link(c)
 return c
names={'Tower':'七重星楼','Bell':'钟亭','Gate':'凤阙天门','Hall':'太微正殿','Head':'螭首悬泉','Lion':'狻猊','Pillar':'蟠龙华表','Vault':'观星月门','Ship':'飞行楼船','Kun':'玄溟游鲲'}
palaces=folder('太微宫 · 殿阁门阙')
accessories=folder('御道 · 龙柱石兽')
group=folder('天阶 · 飞桥悬台')
metal=folder('浑天仪 · 楼台基座')
cosmos=folder('游鲲 · 楼船')
studio=folder('日光 · 相机')
M=Matrix.Rotation(math.pi/2,4,'X')
O=Matrix.Translation((-309,-350,-142))
def vec(x,y,z):
 return Vector((x-309,-z-350,y-142))
def library(path,tag):
 old=set(bpy.data.objects)
 bpy.ops.import_scene.gltf(filepath=str(path),import_pack_images=True)
 coll=bpy.data.collections.new('原件 · '+tag)
 for o in set(bpy.data.objects)-old:
  for c in list(o.users_collection): c.objects.unlink(o)
  coll.objects.link(o)
 return coll
prototypes={k:library(here/'animated'/(k+'.glb'),v) for k,v in names.items()}
def place(template,name,target,matrix):
 obj=bpy.data.objects.new(name,None)
 target.objects.link(obj)
 obj.instance_type='COLLECTION'
 obj.instance_collection=template
 obj.empty_display_size=.34
 obj.matrix_world=matrix
for k,m in data['parts']:
 target=cosmos if k in ('Kun','Ship') else accessories if k in ('Head','Pillar','Lion') else palaces
 tr=Matrix(np.array(m).reshape(4,4).T.tolist())
 place(prototypes[k],names[k],target,O@M@tr@M.inverted())
assert len(palaces.objects)==75
bridge=library(here.parent/'viaduct/CloudBridge.glb','白玉天衢')
place(bridge,'白玉天衢',group,O@Matrix.Translation((309,286,123)))
mat=bpy.data.materials.new('玉墀 · 材质')
mat.use_nodes=True
a=mat.node_tree.nodes.new('ShaderNodeVertexColor')
a.layer_name='Color'
bs=mat.node_tree.nodes.get('Principled BSDF')
mat.node_tree.links.new(a.outputs['Color'],bs.inputs['Base Color'])
bs.inputs['Roughness'].default_value=.51
bs.inputs['Metallic'].default_value=.22

def combine(batch,label):
 positions=[];faces=[];colors=[];offset=0
 for entry in batch:
  raw=entry['geo']
  xyz=np.array(raw['p'],dtype=np.float32).reshape(-1,3)
  f=np.array(raw['idx'] if raw['idx'] else range(len(xyz)),np.int32).reshape(-1,3)
  ms=np.array(entry['mats']).reshape(-1,4,4)
  col=np.array(entry['color']).reshape(-1,3)
  verts=xyz@ms[:,:3,:3]+ms[:,None,3,:3]
  verts=verts.reshape(-1,3)[:,[0,2,1]] * [1,-1,1]-[309,350,142]
  positions.append(verts)
  faces.append((f[None,:,:]+np.arange(len(ms))[:,None,None]*len(xyz)+offset).reshape(-1,3))
  colors.append(np.repeat(col,len(xyz),axis=0))
  offset+=len(verts)
 pos=np.concatenate(positions).astype(np.float32)
 tri=np.concatenate(faces).astype(np.int32)
 col=np.concatenate(colors)
 assert len(col)==len(pos) and np.all(np.isfinite(pos))
 mesh=bpy.data.meshes.new(label)
 mesh.vertices.add(len(pos))
 mesh.vertices.foreach_set('co',pos.ravel())
 mesh.loops.add(tri.size);mesh.loops.foreach_set('vertex_index',tri.ravel())
 mesh.polygons.add(len(tri))
 mesh.polygons.foreach_set('loop_start',np.arange(0,tri.size,3,dtype=np.int32))
 att=mesh.color_attributes.new('Color','FLOAT_COLOR','POINT')
 att.data.foreach_set('color',np.column_stack([col,np.ones(len(col))]).astype(np.float32).ravel())
 mesh.materials.append(mat);mesh.update(calc_edges=True)
 ob=bpy.data.objects.new(label,mesh);metal.objects.link(ob)
combined=[o for o in data['ornaments'] if len(o['mats'])==16]
combine(combined,'二十八宿浑仪及月轮')
for i,item in enumerate(o for o in data['ornaments'] if len(o['mats'])>16):
 combine([item],'台基与栏杆 %02d'%(i+1))
def camera(name,eye,dest,lens):
 c=bpy.data.cameras.new(name);c.lens=lens;c.clip_end=1600
 ob=bpy.data.objects.new(name,c);studio.objects.link(ob);ob.location=vec(*eye)
 ob.rotation_euler=(vec(*dest)-ob.location).to_track_quat('-Z','Y').to_euler()
 return ob
scene.camera=camera('一 · 俯瞰云上京',(401,247,-88),(309,160,-351),29)
camera('二 · 入天门',(309,140,-249),(309,149,-348),22)
camera('三 · 听泉',(228,145,-287),(239,163,-347),27)
camera('四 · 观星',(306,196,-411),(309,191,-483),27)
sun=bpy.data.lights.new('日晷','SUN');sun.energy=3.42;sun.angle=.18;sun.color=(1,.81,.58)
obj=bpy.data.objects.new('日晷',sun);studio.objects.link(obj);obj.location=(-135,-158,228)
obj.rotation_euler=(-obj.location).to_track_quat('-Z','Y').to_euler()
for area in bpy.context.screen.areas:
 if area.type=='VIEW_3D':
  sp=area.spaces.active;sp.clip_end=1800;sp.overlay.show_overlays=False
  sp.shading.color_type='TEXTURE';sp.region_3d.view_distance=372;sp.region_3d.view_perspective='CAMERA'
exec((here/'clouds.py').read_text())
scene.frame_set(1)
bpy.ops.file.pack_all()
bpy.ops.wm.save_as_mainfile(filepath=str(here/'release/云上京.blend'),compress=True)
print('BLENDER ASSEMBLY',len(palaces.objects),len(accessories.objects),len(bpy.data.actions),len(bpy.data.images))

