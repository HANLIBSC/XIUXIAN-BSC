"""Create a vermilion lacquered gate drum. One draw call per LOD."""
from pathlib import Path
import bpy, bmesh, math
from math import pi,cos,sin
from mathutils import Vector,Matrix
root=Path(__file__).resolve().parents[2]
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
brass='daa346';wood='651d14';lacquer='bb241c';copper='935525'
ash='342e2a';gold='ffe098';skin='e6bf85';slate='534a3e'
def rgb(c):
 return tuple((int(c[i:i+2],16)/255)**2.2 for i in (0,2,4))+(1,)
def face(points,c):
 a=len(vertices)
 vertices.extend(points)
 polygons.append(list(range(a,a+len(points))))
 colors.append(rgb(c))
def revolve(x,y,z,profile,n,axis='Z',angle=0):
 def point(r,d,j):
  a=angle+2*pi*j/n
  if axis=='Z':return (x+r*cos(a),y+r*sin(a),z+d)
  return (x+r*cos(a),y-d,z+r*sin(a))
 for k,(r,d,c) in enumerate(profile[:-1]):
  R,D,_=profile[k+1]
  for j in range(n):
   f=[point(r,d,j),point(r,d,j+1),point(R,D,j+1),point(R,D,j)]
   if r==0:f=f[1:]
   if R==0:f=f[:-1]
   face(f,c)
def block(center,size,c,tilt=0):
 mat=Matrix.Rotation(tilt,3,'Y')
 verts=[Vector(center)+mat@Vector(((j%2-.5)*size[0],((j//2)%2-.5)*size[1],(j//4-.5)*size[2])) for j in range(8)]
 for contour in [(0,2,3,1),(4,5,7,6),(0,1,5,4),(2,6,7,3),(0,4,6,2),(1,3,7,5)]:face([verts[i] for i in contour],c)
def button(x,y,z,r,color):
 revolve(x,y,z,[(r,0,copper),(r*.82,r*.59,color),(0,r*1.12,color)],8,'Y')
for low in (False,True):
 name='WarDrum'+('Low' if low else '')
 vertices=[];polygons=[];colors=[]
 block((0,0,.125),(4,1.7,.25),slate)
 block((0,0,.29),(3.94,1.66,.08),brass)
 block((0,0,.42),(3.81,1.58,.19),ash)
 for side in [-1,1]:
  x=side*1.58
  block((x,0,2.27),(.29,.34,3.54),wood)
  for z in [.59,.87,1.67,2.5,3.33,3.84,4.03]:
   block((x,0,z),(.36,.415,.107),brass)
  block((1.32*side,0,1.01),(.163,.254,1.29),lacquer,side*.54)
  revolve(x,0,4.1,[(.18,0,brass),(.208,.18,copper),(.19,.34,brass),(.09,.42,gold),(0,.69,gold)],8)
  block((1.45*side,0,2.57),(.64,.24,.24),copper)
  for i in range(4):block((side*(1.56+.106*i),0,3.88+.034*i),(.25,.56,.07),brass if i%2==0 else lacquer,side*.44)
 block((0,0,3.888),(3.55,.48,.155),wood)
 block((0,0,3.99),(3.5,.41,.05),gold)
 block((0,0,.72),(3.22,.32,.22),wood)
 n=24 if low else 72
 prof=[(0,-.65,skin),(1.18,-.65,brass),(1.26,-.6,wood),(1.31,-.53,brass),(1.31,-.44,lacquer),(1.37,0,lacquer),(1.31,.44,brass),(1.31,.56,wood),(1.27,.59,brass),(1.19,.68,skin),(0,.68,skin)]
 revolve(0,0,2.5,prof,n,'Y')
 for radius,width,color in [(1.11,.033,wood),(1.03,.013,brass),(.46,.045,wood),(.37,.012,brass)]:
  revolve(0,0,2.5,[(radius,.687,color),(radius-width,.687,color)],n,'Y')
 for i in range(18 if low else 36):
  a=i*2*pi/(18 if low else 36)
  button(1.23*sin(a),-.658,2.50+1.23*cos(a),.038,gold)
 for i in range(8):
  a=i*.25*pi
  block((sin(a)*.738,-.697,2.5+cos(a)*.738),(.094,.012,.336),wood,a+.18)
  if not low:
   for j in [-1,1]:block((sin(a+j*.121)*.873,-.71,2.5+cos(a+j*.121)*.873),(.051,.025,.20),copper,a+j*.53)
 button(0,-.684,2.5,.26,wood)
 if not low:
  for i in range(13):
   button((i-6)*.198,-.17,.72,.045,brass)
 mesh=bpy.data.meshes.new(name);mesh.from_pydata(vertices,[],polygons)
 paint=mesh.color_attributes.new(name='COLOR_0',domain='CORNER',type='FLOAT_COLOR')
 for f,c in zip(mesh.polygons,colors):
  for loop in f.loop_indices:paint.data[loop].color=c
 mesh.update()
 obj=bpy.data.objects.new(name,mesh);scene.collection.objects.link(obj)
 mat=bpy.data.materials.new(name+' lacquer');mat.use_nodes=True
 bs=mat.node_tree.nodes.get('Principled BSDF');bs.inputs['Metallic'].default_value=.24;bs.inputs['Roughness'].default_value=.46
 node=mat.node_tree.nodes.new('ShaderNodeVertexColor');node.layer_name='COLOR_0'
 mat.node_tree.links.new(node.outputs['Color'],bs.inputs['Base Color'])
 mesh.materials.append(mat)
 print(name,len(polygons))
bpy.ops.export_scene.gltf(filepath=str(root/'art/imperial/WarDrum.glb'),export_format='GLB',export_vertex_color='ACTIVE',export_yup=True,export_animations=False)
print('EXPORTED')

