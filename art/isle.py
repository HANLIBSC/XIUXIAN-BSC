"""Wenshan. All meshes built locally in Blender. Unit = metre. Right-handed Y-up design coordinates."""
import bpy, math, os, random
from math import sin,cos,pi,sqrt,atan2
from mathutils import Vector as V,Matrix
from pathlib import Path
bpy.ops.wm.read_factory_settings(use_empty=True)
S=bpy.context.scene
dst=Path(__file__).resolve().parent
random.seed(560101)
rand=random.random
rr=random.uniform
pick=random.choice
TAU=2*pi
def xyz(v):
 x,y,z=v
 return (x,-z,y)
def ob(name,origin=(0,0,0)):
 global part
 part=name
 if name not in groups:groups[name]=[[],[],[],V(origin)]
def rgb(h,f=1):
 if isinstance(h,str):return tuple(min(1,(int(h[i:i+2],16)/255)**2.2*f) for i in (0,2,4))
 return tuple(min(1,a*f) for a in h)
groups={}
def geom(vs,fs,c,noise=0):
 vert,faces,colors,orig=groups[part]
 n=len(vert)
 vert.extend(xyz(V(pt)-orig)for pt in vs)
 faces.extend([[n+i for i in p] for p in fs])
 if type(c)==list:colors.extend(c)
 else:
  color=rgb(c)
  if noise:colors.extend(rgb(color,rr(1-noise,1+noise)) for f in fs)
  else:colors.extend([color]*len(fs))
def basis(d):
 y=V(d).normalized()
 x=V((0,0,1)) if abs(y.z)<.94 else V((1,0,0))
 u=y.cross(x).normalized()
 return u,y,u.cross(y)
def beam(a,b,w,h,c):
 a,b=V(a),V(b)
 u,y,v=basis(b-a)
 if abs(y.y)<.99:
  u=y.cross(V((0,1,0))).normalized();v=u.cross(y)
 block((a+b)/2,u*w/2,y*(b-a).length/2,v*h/2,c)
def block(p,u,y,v,c):
 p=V(p)
 geom([p+a*u+b*y+d*v for b in [-1,1] for a,d in [(1,1),(-1,1),(-1,-1),(1,-1)]],[(0,1,2,3),(7,6,5,4),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0)],c)
def box(p,l,h,w,c,ang=0):
 block(p,V((cos(ang),0,sin(ang)))*l/2,V((0,h/2,0)),V((-sin(ang),0,cos(ang)))*w/2,c)
def rod(a,b,r,t,c,n=10,jit=0):
 a,b=V(a),V(b)
 u,y,v=basis(b-a)
 if not (b-a).length:return
 rim=[u*cos(i*TAU/n)+v*sin(i*TAU/n) for i in range(n)]
 geom([pt+q*max(.001,s)*rr(1-jit,1+jit) for pt,s in [(a,r),(b,t)] for q in rim],[list(range(n)),list(range(n*2-1,n-1,-1))]+[(i,n+i,n+(i+1)%n,(i+1)%n) for i in range(n)],c,jit)
def pole(x,y,z,r,h,c,n=10,t=None):
 rod((x,y,z),(x,y+h,z),r,r if t==None else t,c,n)
def ring(p,r,t,c,n=40,m=6,ax=(0,1,0)):
 u,d,v=basis(ax);p=V(p)
 pts=[]
 for i in range(n):
  w=u*cos(i*TAU/n)+v*sin(i*TAU/n)
  for j in range(m):
   a=TAU*j/m
   pts.append(p+(r+t*cos(a))*w+t*sin(a)*d)
 geom(pts,[(i*m+j,i*m+(j+1)%m,((i+1)%n)*m+(j+1)%m,((i+1)%n)*m+j)for i in range(n)for j in range(m)],c)
def egg(p,s,c,n=8,m=5,jit=0,ang=0):
 x,y,z=p;l,h,w=s;vs=[]
 for j in range(m+1):
  b=pi*(j/m-.5);k=max(.001,cos(b))
  for i in range(n):
   a=TAU*(i+(j%2)*.32)/n;f=rr(1-jit,1+jit)if j and j<m else 1
   X=k*cos(a)*f*l;Z=k*sin(a)*f*w
   vs.append((x+X*cos(ang)-Z*sin(ang),y+sin(b)*h*f,z+Z*cos(ang)+X*sin(ang)))
 fs=[]
 for j in range(m):
  for i in range(n):
   a=j*n+i;b=j*n+(i+1)%n
   fs.extend([(a,a+n,b),(b,a+n,b+n)])
 geom(vs,fs,c,jit)
def cloth(grid,c,noise=.06):
 a,b=len(grid),len(grid[0])
 geom(sum(grid,[]),[(j*b+i,j*b+i+1,(j+1)*b+i+1,(j+1)*b+i)for j in range(a-1)for i in range(b-1)],c,noise)
def lit(func,*a,**kw):
 global part
 old=part;ob(old+'_L',groups[old][3]);func(*a,**kw);part=old
def lantern(x,y,z,s=1):
 for h,r in [(0,.155),(.39,.165),(.49,.082)]:pole(x,y+h*s,z,r*s,.055*s,brass,8)
 lit(pole,x,y+.05*s,z,.134*s,.34*s,shine,8)
 for a in range(4):pole(x+.132*s*cos(a*pi/2),y,z+.132*s*sin(a*pi/2),.015*s,.4*s,iron,4)
 pole(x,y+.42*s,z,.19*s,.12*s,iron,8,.055*s)
 ring((x,y+.59*s,z),.064*s,.013*s,gold,10,4,(0,0,1))
# Wenshan. All parameters are in metres relative to the swept keel.
gold='D8A252';brass='9D662F';wood='684031';iron='24343E';shine='FFE3A3';ice='72FFF6'
paper='F1DFB6';teal='1F636E';navy='143548';black='152131';red='BF361F';flax='DCA169'
def stroke(line,r,c):
 for a,b in zip(line,line[1:]):rod(a,b,r,r,c,6)
def loft(rows,c,n=32,ripple=0):
 grid=[]
 for r,h,w,d in rows:
  row=[]
  for i in range(n+1):
   a=TAU*i/n;f=1+ripple*(sin(8*a)+.42*sin(13*a))
   row.append((r*cos(a)*f,h,w*sin(a)*f+d))
  grid.append(row)
 cloth(grid,c,.025)
exec(compile((dst/'craft.py').read_text(),str(dst/'craft.py'),'exec'))
blade()
# Props face +Z in the character's local basis.
def disc(x,y,z,s,c):
 block((x,y,z),V((s*.5,s*.5,0)),V((-s*.5,s*.5,0)),V((0,0,s*.24)),c)
def mark(x,y,z,s):
 for i in [-1,1]:
  for j in [-1,1]:
   pts=[(x+u*s*i,y+v*s*j,z+d*s) for d in [-.153,.153] for u,v in [(0,2.906),(1.809,1.097),(1.13,.418),(0,1.548)]]
   geom(pts,[(0,1,2,3),(4,5,6,7),(1,2,6,5),(0,1,5,4),(2,3,7,6)],'FFC321')
  disc(x+i*2.23*s,y,z,.67*s,'FFCA25')
 disc(x,y,z,.74*s,'FFCA25')
ob('Compass')
for j in range(3):
 ring((0,1.461,-.425),.553+j*.073,.009 if j!=1 else .024,brass if j==1 else gold,72,6,(0,0,1))
for i in range(64):
 a=TAU*i/64
 def unit(r):return (r*cos(a),1.461+r*sin(a),-.424)
 rod(unit(.63),unit(.721 if i%4 else .769),.012 if i%4 else .018,.003,gold,5)
 if i%8==0:
  lit(disc,*unit(.763),.035,'FFDD85')
  ring(unit(.625),.055,.008,teal,14,5,(0,0,1))
for side in [-1,1]:
 for j in range(4):
  a,b,c=side*(.257+.035*j),1.535-.05*j,.016
  rod((a-side*.12,b-.025,c),(a+side*.084,b+.089,c),.063,.007,'FBB639' if j%2 else iron,6)
ob('Ranger')
for i in range(72):
 a=TAU*i/72
 def brim(t,k):
  aa=a+k*TAU/72
  return (.038+.436*t*cos(aa),2.126-.292*t**.66+.024*cos(aa*2)*t**2,-.024+.419*t*sin(aa))
 cloth([[brim(t/9,k) for t in range(10)] for k in [0,1]],'313F37' if i%2 else '22332F',.065)
 for j in [1,.875]:
  rod(brim(j,0),brim(j,1),.012,.012,gold if j==1 else '4F8379',6)
 if i%4==0:stroke([brim(t/9,0)for t in range(1,10)],.006,brass)
 if i%6==0 and sin(a)<.65:
  x,y,z=brim(1,0);b=(x+.027,y-rr(.22,.53),z-.052)
  rod((x,y,z),b,.003,.004,gold,5)
  lit(egg,b,(.012,.023,.012),ice)
pole(.038,2.06,-.024,.058,.105,gold,9,.008)
for i in [-1,0,1]:
 a=V((-.22+i*.071,.61,-.312));b=V((.47+i*.079,1.749+i*.102,-.267));v=b-a
 rod(a,b,.042,.038,'104340',7);rod(b,b+v*.2,.019,.019,iron,8)
 for j in range(9):
  k=b+v*(.02*j)
  rod(k,k+v*.006,.021,.021,gold,8)
 rod(b+V((-.085,.061,0)),b+V((.085,-.061,0)),.023,.023,brass,7)
ob('Messenger')
for side in [-1,1]:
 for j in range(7):
  a=V((.102*side,1.30-j*.034,-.245))
  b=V((side*(.49+.147*sin(j*.44)),2.071-j*.146,-.39))
  def feather(t,k):
   return a.lerp(b,t)+V((side*((k-.5)*.112*sin(pi*t)**.7-.053*sin(pi*t)),.037*k*sin(t*pi),-.023*k))
  cloth([[feather(i/13,n) for i in range(14)] for n in [0,.5,1]],'AE221C' if j%2 else '59131A')
  stroke([feather(i/13,.5)for i in range(14)],.006,gold)
  lit(egg,b,(.012,.023,.012),shine)
for j in range(2):
 x=.475+j*.133
 lantern(x,.792+.326*j,.026,.505 if not j else .283)
 rod((x,1.09+.194*j,.026),(.37,1.34,.026),.004,.005,gold,6)
 for k in [-1,0,1]:rod((x+.013*k,.789+.326*j,.026),(x+.024*k,.545+.334*j,-.032),.011,.003,red,6)
# Face ornament contours follow cross-sections of the authorised male model.
ob('Compass')
for side in [-1,1]:
 def arc(i,hi):
  v=i/17;x=.043+.098*side*v
  if hi==0:y=1.842+.008*sin(5*v)+.006*v
  if hi==1:y=1.876-.017*sin(4.9*v)+.009*cos(9*v)
  return (x,y,.086-.069*v*v)
 cloth([[arc(i,k)for i in range(18)]for k in [0,1]],brass)
 stroke([arc(i,0)for i in range(18)],.003,gold)
 stroke([arc(i,1)for i in range(18)],.003,gold)
 for k in range(3):
  x=.043+side*(.071+.009*k)
  rod((x,1.857-k*.014,.058),(x+side*.069,1.944-k*.033,.005),.013,.002,gold if k!=1 else teal,7)
  z=.037
  rod((x,1.835,z),(x,1.754-k*.023,z),.002,.002,gold,6)
  egg((x,1.751-k*.023,z),(.004,.011,.004),'317276',8,6)
disc(.043,1.86,.087,.022,gold)
disc(.043,1.86,.094,.015,'1B7271')
ob('Ranger')
def veil(a,q):
 return (.041+.091*sin(a)*(1+.34*q),1.803- .129*q+.031*abs(a),-.032+(.128-.004*q)*cos(a)+.009*q+.003*cos(5*a+q*5))
cloth([[veil(-1.73+i*.0865,k/8) for i in range(41)] for k in range(9)],'0D3034')
for k in [.028,.93]:stroke([veil(-1.73+i*.0865,k)for i in range(41)],.003,gold)
for j in [-1,1]:stroke([veil((.25+t/31)*j,.56+.163*cos(t*.36)) for t in range(28)],.003,'35968A')
ob('Messenger')
for j in [-1,1]:
 rod((.037,1.934,.08),(.044+j*.182,2.019,.029),.008,.003,'D05136')
 for k in range(3):
  egg((.043+j*(.103+.024*k),1.96+.011*k,.05),(.019,.018,.014),red if k!=1 else gold,14,7)
  rod((.043+j*(.103+.024*k),1.96+.011*k,.05),(.043+j*(.111+.024*k),1.81-.025*k,.041),.002,.002,brass,5)
  lit(egg,(.043+j*(.111+.024*k),1.81-.025*k,.041),(.005,.012,.005),shine)
disc(.043,1.864,.08,.013,red)

ob('Beacon')
for j in [0,1,2]:
 ring((0,0,0),8.1+j*.77,.11+.09*(j==1),brass if j!=1 else gold,90,8,(0,0,1))
for j in range(64):
 a=j*TAU/64
 def unit(r):return (cos(a)*r,sin(a)*r,0)
 rod(unit(8.65),unit(9.58 if j%4 else 10.5),.13 if j%4 else .24,.04,brass if j%4 else gold,6)
 if not j%4:lit(disc,*unit(9.64),.352,shine)
lit(mark,0,0,0,2.28)
cities()
ob('Scope')
for j in range(5):pole(0,j*.22,0,4-j*.28,.235,iron if j%2==0 else brass,36)
pole(0,1.08,0,.76,3.3,teal,16,.49)
for j in range(5):
 ring((0,5.6,0),3+j*.2,.06 if j%2 else .132,gold if j%2 else brass,72,7,(cos(j*1.26),sin(j*1.26),.2))
lit(egg,(0,5.6,0),(1.1,1.1,1.1),ice,32,22)
for j in range(24):
 a=TAU*j/24;rod((3.95*cos(a),5.6+3.95*sin(a),0),(4.2*cos(a),5.6+4.2*sin(a),0),.058,.025,brass)
ob('Hoop')
for radius,w,c in [(1,.023,gold),(1.044,.011,brass),(.96,.006,ice)]:
 (lit(ring,(0,0,0),radius,w,c,96,6,(0,0,1)) if c==ice else ring((0,0,0),radius,w,c,96,6,(0,0,1)))
for j in range(60):
 a=TAU*j/60
 def rpoint(l):return (l*cos(a),l*sin(a),0)
 rod(rpoint(1.05),rpoint(1.136 if j%5==0 else 1.073),.009,.006,brass,6)
 if j%5==0:lit(egg,rpoint(1.01),(.023,)*3,shine)
ob('Mill')
ring((0,0,0),3,.134,wood,60,6,(0,0,1))
ring((0,0,0),2.7,.07,brass,60,6,(0,0,1))
for j in range(18):
 a=TAU*j/18
 rod((0,0,0),(3*cos(a),3*sin(a),0),.084,.069,wood)
 beam((3*cos(a),3*sin(a),-.74),(3*cos(a),3*sin(a),.74),.41,.15,wood)
ob('Vessel')
for d in [-1,1]:
 for j in range(4):
  cloth([[(d*(.48+t*.244)*(1-abs(k/12)**3),.27*t+.41*(k/12)**4,k*.39)for k in range(-12,13)]for t in [j,j+1]],pick([teal,wood,brass]))
 lantern(d*.73,1.07,2.3,1.6)
pole(0,.23,0,.099,8.9,wood)
box((0,.82,0),1.66,.14,6.5,wood)
for i in range(9):
 cloth([[(-.52+u*.44,1.25+(i+v)*.743+u*.085,.6*sin(pi*u/8))for u in range(9)]for v in [0,.996]],paper if i%4 else red)
 rod((-.52,1.25+i*.743,0),(3.04,1.94+i*.743,0),.045,.044,wood)

# Blender mesh assembly with per-face sRGB palettes in linear space
def material(name,em=False):
 mat=bpy.data.materials.new(name)
 mat.use_nodes=True;nt=mat.node_tree
 node=nt.nodes['Principled BSDF']; attr=nt.nodes.new('ShaderNodeVertexColor');attr.layer_name='Col';attr.location=(-380,100)
 nt.links.new(attr.outputs['Color'],node.inputs['Base Color'])
 node.inputs['Roughness'].default_value=.81
 if em:
  nt.links.new(attr.outputs['Color'],node.inputs['Emission Color'])
  node.inputs['Emission Strength'].default_value=2.2
 return mat
mats=[material('Pigment'),material('Firelight',True)]
surfaces=craft_materials()
collections={}
for key in ['Isle','Buildings','Sea','Life','Garden','Studio']:
 col=bpy.data.collections.new(key);S.collection.children.link(col);collections[key]=col
for key,(vs,fs,colors,orig) in groups.items():
 mesh=bpy.data.meshes.new(key);mesh.from_pydata(vs,[],fs);mesh.update()
 obj=bpy.data.objects.new(key,mesh)
 cat='Life' if key.startswith(('Keel','Ranger','Compass','Messenger')) else 'Buildings' if key.startswith(('Pagoda','Lodge','Scope','Mill')) else 'Garden' if key.startswith(('Sapling','Orchard','Grove','Ancestor','Meadow')) else 'Sea' if key.startswith(('Pier','Skiff','Drift')) else 'Isle'
 collections[cat].objects.link(obj);obj.location=xyz(orig)
 obj.data.materials.append(surfaces[key.split('__')[1]] if '__' in key else mats[int(key.endswith('_L'))])
 attr=mesh.color_attributes.new(name='Col',type='BYTE_COLOR',domain='CORNER')
 from array import array
 vals=array('f')
 for i,f in enumerate(fs):vals.extend((*colors[i],1)*len(f))
 attr.data.foreach_set('color',vals)
 mesh.color_attributes.active_color=attr
 if '__' in key:finish_craft(obj,key)
 obj.select_set(True)
print('MESH',len(groups),sum(len(t[1])for t in groups.values()),'faces')
bpy.ops.export_scene.gltf(filepath=str(dst/'life.glb'),export_format='GLB',use_selection=True,export_yup=True,export_texcoords=True,export_normals=True,export_vertex_color='ACTIVE',export_all_vertex_colors=False,export_materials='EXPORT',export_animations=False)
# The studio layers are for the editable .blend; the browser uses a procedural sky, ocean and dynamic sun.
bpy.ops.object.select_all(action='DESELECT')
def place(o):collections['Studio'].objects.link(o);return o
def look(obj,eye,target):
 obj.location=xyz(eye);obj.rotation_euler=(V(xyz(target))-obj.location).to_track_quat('-Z','Y').to_euler()
cam=place(bpy.data.objects.new('Opening panorama',bpy.data.cameras.new('Lens 35')));cam.data.lens=29
S.camera=cam;look(cam,(1.6,1.64,3.36),(0,1,0))
sun=place(bpy.data.objects.new('Last sunlight',bpy.data.lights.new('Apricot','SUN')))
sun.data.energy=3.6;sun.data.color=(1,.77,.51);sun.data.angle=.15;look(sun,(-10,13,-4),(0,0,0))
world=bpy.data.worlds.new('Evening');world.use_nodes=True;S.world=world
nt=world.node_tree;nodes=nt.nodes
bg=nodes.get('Background');bg.inputs[0].default_value=(.32,.45,.66,1);bg.inputs[1].default_value=.78
coords=nodes.new('ShaderNodeTexCoord');sep=nodes.new('ShaderNodeSeparateXYZ');nt.links.new(coords.outputs['Normal'],sep.inputs[0])
mp=nodes.new('ShaderNodeMapRange');mp.inputs[1].default_value=-.6;mp.inputs[2].default_value=.08;nt.links.new(sep.outputs[2],mp.inputs[0])
ramp=nodes.new('ShaderNodeValToRGB');nt.links.new(mp.outputs[0],ramp.inputs[0]);ramp.color_ramp.elements[0].color=(.012,.05,.16,1);ramp.color_ramp.elements[1].color=(1,.67,.38,1);ramp.color_ramp.elements.new(.66).color=(.15,.34,.62,1)
sky=nodes.new('ShaderNodeBackground');nt.links.new(ramp.outputs[0],sky.inputs[0])
ray=nodes.new('ShaderNodeLightPath');mix=nodes.new('ShaderNodeMixShader');nt.links.new(ray.outputs[0],mix.inputs[0]);nt.links.new(bg.outputs[0],mix.inputs[1]);nt.links.new(sky.outputs[0],mix.inputs[2]);nt.links.new(mix.outputs[0],nodes['World Output'].inputs[0])

for node in list(bpy.data.objects):
 if node.type=='MESH' and node.users_collection[0].name!='Life':
  node.hide_set(True);node.hide_render=True
for a in bpy.context.screen.areas:
 if a.type=='VIEW_3D':
  a.spaces.active.region_3d.view_perspective='CAMERA'
  a.spaces.active.shading.color_type='VERTEX';a.spaces.active.overlay.show_overlays=False
S.render.engine='CYCLES';S.cycles.samples=6;S.render.resolution_x=1200;S.render.resolution_y=880;S.render.resolution_percentage=100
S.render.filepath='//Wenshan.png';S.view_settings.view_transform='AgX'
bpy.ops.wm.save_as_mainfile(filepath=str(dst/'Wenshan.blend'),compress=True)
if os.environ.get('STILL')=='1':
 S.render.filepath=str(dst/'../dev/hero.png')
 bpy.ops.render.render(write_still=True)
