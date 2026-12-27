"""Character creation, clothing pigments, art direction and lighting. Run after isle.py and reduce.mjs."""
import bpy,math,os
from mathutils import Vector as V
import numpy as np
from pathlib import Path
d=Path(__file__).resolve().parent
bpy.ops.wm.open_mainfile(filepath=str(d/'Wenshan.blend'))
s=bpy.context.scene
for obj in list(s.objects):
 if obj.type=='MESH' and not obj.name.startswith(('Keel','Ranger','Compass','Messenger')):bpy.data.objects.remove(obj,do_unlink=True)
bpy.ops.import_scene.gltf(filepath=str(d/'jade.glb'))
objects=bpy.data.objects
hero=objects['Shen'];bpy.data.objects.remove(objects['Far'],do_unlink=True)
for im in bpy.data.images:
 if im.type=='IMAGE' and not im.packed_file:im.pack()
pigments=[(1,1,1),(.29,.115,.025),(.022,.162,.145),(.315,.046,.031)]
def assign(o,col):
 for c in list(o.users_collection):c.objects.unlink(o)
 col.objects.link(o)
def branch(s):
 c=bpy.data.collections.new(s);bpy.context.scene.collection.children.link(c)
 return c
def shade(o,j):
 m=o.data.materials[0].copy();o.data.materials[0]=m
 nt=m.node_tree;surf=nt.nodes['Principled BSDF'];col=surf.inputs['Base Color']
 surf.inputs['Roughness'].default_value=.72
 if j:
  N=len(o.data.vertices)
  p=np.empty(N*3,dtype='f');o.data.vertices.foreach_get('co',p);p=p.reshape((-1,3))
  mask=np.clip((1.701-p[:,2])/.1,0,1)
  mask*=1-np.clip((abs(p[:,0])-.204)*25,0,1)*np.clip((1.09-p[:,2])*28,0,1)*np.clip((p[:,2]-.801)*20,0,1)
  mask*=np.clip((p[:,2]-.144)*10,0,1)
  attr=o.data.color_attributes.new(name='Silk',domain='POINT',type='FLOAT_COLOR')
  c=np.ones((N,4),dtype='f')
  c[:,:3]-=mask[:,None]*(1-np.array(pigments[j]))
  attr.data.foreach_set('color',c.ravel())
  mx=nt.nodes.new('ShaderNodeMixRGB');mx.blend_type='MULTIPLY';mx.inputs[0].default_value=1;mx.location=(-250,410)
  v=nt.nodes.new('ShaderNodeVertexColor');v.layer_name='Silk';v.location=(-535,633)
  nt.links.new(col.links[0].from_socket,mx.inputs[1]);nt.links.new(v.outputs[0],mx.inputs[2]);nt.links.new(mx.outputs[0],col)
def pigment(name,col,metal=.44,em=0):
 a=bpy.data.materials.new(name);a.use_nodes=True
 b=a.node_tree.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(*col,1);b.inputs['Metallic'].default_value=metal;b.inputs['Roughness'].default_value=.34
 if em:b.inputs['Emission Color'].default_value=(*col,1);b.inputs['Emission Strength'].default_value=em
 return a
gold=pigment('沉金',(.51,.226,.041),.77);slate=pigment('墨玉',(.013,.029,.034),.46);halo=pigment('灯金',(.99,.48,.107),.3,1.4)
def plinth(x):
 for z,r,h,m in [(-.108,1.02,.24,slate),(.012,1.021,.011,gold),(.032,.946,.03,slate),(.052,.941,.006,halo),(.063,.894,.016,slate)]:
  bpy.ops.mesh.primitive_cylinder_add(vertices=96,radius=r,depth=h,location=(x,0,z))
  obj=bpy.context.object;obj.data.materials.append(m);assign(obj,stage)
stage=branch('墨玉台')
for i,(name,prop,x,ang) in enumerate([('沈鹤 · 御剑','Keel',-2.98,.519),('金衡 · 观势','Compass',-1.01,.12),('陆隐 · 追踪','Ranger',1.01,-.24),('绛书 · 传讯','Messenger',2.95,-.52)]):
 col=branch(name);parent=bpy.data.objects.new(name,None);col.objects.link(parent)
 o=bpy.data.objects.new(name+' 躯体',hero.data.copy());col.objects.link(o);o.parent=parent
 o.location.z=.043 if not i else 0;shade(o,i)
 parent.location=(x,0,.441 if not i else .081);parent.rotation_euler.z=ang
 if not i:parent.rotation_euler.x=-.065
 for key in [k for k in objects.keys() if k==prop or k==prop+'_L' or k.startswith(prop+'__')]:
  p=objects.get(key)
  if p:
   assign(p,col);p.hide_set(False);p.hide_render=False;p.parent=parent
   if i==0:p.rotation_euler.z=math.pi;p.scale.x=1
 plinth(x)
bpy.data.objects.remove(hero,do_unlink=True)
bpy.ops.mesh.primitive_plane_add(size=120,location=(0,0,-.176));floor=bpy.context.object;floor.data.materials.append(slate);assign(floor,stage)
s.world=bpy.data.worlds.new('静夜');s.world.use_nodes=True;s.world.node_tree.nodes['Background'].inputs[0].default_value=(.095,.136,.188,1)
def look(o,p,t):o.location=p;o.rotation_euler=(V(t)-V(p)).to_track_quat('-Z','Y').to_euler()
def light(name,p,t,energy,color,size):
 a=bpy.data.lights.new(name,'AREA');o=bpy.data.objects.new(name,a);stage.objects.link(o);look(o,p,t);a.shape='DISK';a.size=size;a.energy=energy;a.color=color
objects['Last sunlight'].data.energy=.32
light('天光',(-3,-4,6.3),(0,0,1),750,(1,.87,.68),5)
light('反光',(4,-3,3),(0,0,1),470,(.71,.86,1),4)
light('冷月',(0,1.54,4.7),(0,0,1.31),1200,(.49,.78,1),6)
light('明灯',(4.1,1.2,1.9),(2,0,1),330,(1,.47,.108),2)
cam=s.camera;cam.data.lens=67;look(cam,(0,-15.72,3.53),(0,0,1.04))
s.render.resolution_x=2160;s.render.resolution_y=806;s.render.resolution_percentage=100
s.cycles.samples=12;s.cycles.use_denoising=True;s.cycles.max_bounces=4
s.render.filepath='//四修.png'
for a in bpy.context.screen.areas:
 if a.type=='VIEW_3D':a.spaces.active.shading.color_type='TEXTURE';a.spaces.active.region_3d.view_perspective='CAMERA'
bpy.ops.object.select_all(action='DESELECT')
bpy.ops.file.pack_all()
bpy.ops.wm.save_as_mainfile(filepath=str(d/'Cast.blend'),compress=True)
s.render.filepath=str(d/'../dev/four.png')
bpy.ops.render.render(write_still=True)

