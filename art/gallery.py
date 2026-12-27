"""Pack the playable geometry into two fully editable Blender scenes. Use GALLERY=sword or city to render a subset."""
import bpy, math, os
from mathutils import Vector as V
from pathlib import Path
d=Path(__file__).resolve().parent
out=d.parent/'dev'/'forge'
out.mkdir(parents=True,exist_ok=True)
subset=os.getenv('GALLERY','both')
def collection(name):
 a=bpy.data.collections.new(name)
 s.collection.children.link(a)
 return a
def assign(o,c):
 for old in list(o.users_collection):old.objects.unlink(o)
 c.objects.link(o)
def start(name,ids,world,energy):
 global s,studio
 bpy.ops.wm.open_mainfile(filepath=str(d/'Wenshan.blend'))
 s=bpy.context.scene;s.name=name
 for obj in list(s.objects):
  if obj.name.split('__')[0] not in ids:bpy.data.objects.remove(obj,do_unlink=True)
  else:obj.hide_set(False);obj.hide_render=False
 studio=collection('光线与镜头')
 s.world=bpy.data.worlds.new('云外');s.world.use_nodes=True
 bg=s.world.node_tree.nodes.get('Background')
 bg.inputs[0].default_value=(*world,1);bg.inputs[1].default_value=energy
 s.render.engine='CYCLES';s.cycles.samples=int(os.getenv('SAMPLES','12'))
 s.cycles.use_denoising=True;s.cycles.max_bounces=5;s.cycles.diffuse_bounces=2;s.cycles.glossy_bounces=3
 s.cycles.sample_clamp_indirect=4
 s.render.resolution_percentage=int(os.getenv('SIZE','100'))
 s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGB'
 s.view_settings.look='AgX - Medium High Contrast'
 s.unit_settings.system='METRIC'
def assembly(kind,title,x=0,y=0,z=0,spin=0):
 c=collection(title);p=bpy.data.objects.new(title,None);c.objects.link(p)
 p.empty_display_size=.16 if kind=='Keel' else 1.4
 p.location=(x,y,z);p.rotation_euler[2]=spin
 for o in list(s.objects):
  if o.name.startswith(kind+'__') or (kind=='Harbor' and o.name.startswith('Beacon')):
   o.parent=p;assign(o,c)
   if o.name.startswith('Beacon'):o.scale=(.82,)*3;o.location.z=13.6
 return p
def aim(o,p,t):
 o.location=p;o.rotation_euler=(V(t)-V(p)).to_track_quat('-Z','Y').to_euler()
def lamp(name,p,t,energy,color,w,h=0,sun=False):
 b=bpy.data.lights.new(name,'SUN' if sun else 'AREA')
 o=bpy.data.objects.new(name,b);studio.objects.link(o);aim(o,p,t)
 b.energy=energy;b.color=color
 if sun:b.angle=w
 else:
  b.shape='RECTANGLE' if h else 'DISK';b.size=w
  if h:b.size_y=h
 return o
def camera(name,p,t,size,perspective=False):
 b=bpy.data.cameras.new(name);o=bpy.data.objects.new(name,b);studio.objects.link(o);aim(o,p,t)
 if not perspective:b.type='ORTHO';b.ortho_scale=size
 else:b.lens=size
 b.clip_start=.02;b.clip_end=1900;b.passepartout_alpha=1
 return o
def material(name,base,metal,rough,scale=0,amount=.2,distance=.02,tint=None):
 m=bpy.data.materials.new(name);m.use_nodes=True;m.diffuse_color=(*base,1)
 tree=m.node_tree;nodes=tree.nodes;link=tree.links.new
 bs=nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=(*base,1)
 bs.inputs['Roughness'].default_value=rough;bs.inputs['Metallic'].default_value=metal
 if scale:
  tex=nodes.new('ShaderNodeTexCoord');tex.location=(-850,-30)
  noise=nodes.new('ShaderNodeTexNoise');noise.location=(-670,-30)
  link(tex.outputs['Object'],noise.inputs['Vector'])
  noise.inputs['Scale'].default_value=scale;noise.inputs['Detail'].default_value=4
  bump=nodes.new('ShaderNodeBump');bump.location=(-330,-70)
  bump.inputs['Strength'].default_value=amount;bump.inputs['Distance'].default_value=distance
  link(noise.outputs[0],bump.inputs['Height']);link(bump.outputs[0],bs.inputs['Normal'])
  if tint:
   ramp=nodes.new('ShaderNodeValToRGB');ramp.location=(-340,180)
   for col,stop,e in zip([base,tint],[.21,.8],ramp.color_ramp.elements):
    e.color=(*col,1);e.position=stop
   link(noise.outputs[0],ramp.inputs[0]);link(ramp.outputs[0],bs.inputs['Base Color'])
 return m
def ground(name,z,mat):
 bpy.ops.mesh.primitive_plane_add(size=1500,location=(0,0,z))
 a=bpy.context.object;assign(a,studio);a.data.materials.append(mat);a.name=name
def save(filename,cam,w,h):
 for c in list(bpy.data.collections):
  if len(c.objects)==0 and len(c.children)==0:bpy.data.collections.remove(c)
 bpy.ops.object.select_all(action='DESELECT');bpy.context.view_layer.objects.active=None
 s.camera=cam;s.render.resolution_x=w;s.render.resolution_y=h
 s.render.filepath='//'+s.name+'.png'
 for a in bpy.context.screen.areas:
  if a.type=='VIEW_3D':
   a.spaces.active.region_3d.view_perspective='CAMERA';a.spaces.active.shading.color_type='VERTEX'
   a.spaces.active.overlay.show_overlays=False
 bpy.ops.outliner.orphans_purge(do_recursive=True)
 bpy.ops.file.pack_all()
 bpy.ops.wm.save_as_mainfile(filepath=str(d/filename),compress=True)
def render(cam,file,w,h):
 s.camera=cam;s.render.resolution_x=w;s.render.resolution_y=h
 s.render.filepath=str(out/(file+'.png'))
 bpy.ops.render.render(write_still=True)
if subset in ['both','sword']:
 start('鹤鸣剑',{'Keel'},(.21,.33,.44),.72)
 assembly('Keel','鹤鸣 · 分刃与鹤翼',spin=math.pi/2+.357)
 ground('墨砚',-.458,material('黛青',(.005,.012,.017),.21,.513,1.49,.13,.012,(.021,.059,.068)))
 lamp('绢光',(-1.6,-2.3,3.47),(0,0,0),268,(1,.828,.574),4.8,1.17)
 lamp('天窗',(-1.13,2.76,2.32),(0,0,0),408,(.47,.752,1),4.17,1.259)
 lamp('鹤羽',(2.21,.68,1.17),(.56,.4,0),96,(1,.661,.272),.273,2.27)
 lamp('亮锋',(-.32,.48,2.6),(0,0,0),37,(.72,.9,1),3.7,.31)
 lamp('玉色',(1.22,-.39,.86),(.64,.24,0),7,(.39,.957,.922),.545)
 overview=camera('鹤鸣 · 全貌',(0,-4.14,9.1),(0,.063,-.04),5.12)
 guard=camera('护手 · 流金',(-.19,-1.61,2.07),(.551,.183,.065),71,True)
 save('Crane.blend',overview,1920,1040)
 render(overview,'sword',1920,1040)
 render(guard,'hilt',1640,1120)

def terrace(px,py,width,depth):
 # Cut stone, metal flashings and continuous coping.
 for i,(off,z,h,mat) in enumerate([(0,-.934,1.616,base),(.124,-.573,.216,stone),(.05,-.183,.089,gold),(.176,-.092,.175,stone)]):
  bpy.ops.mesh.primitive_cube_add(size=1,location=(px,py,z))
  a=bpy.context.object;assign(a,plinth);a.name='岸基 · '+str(i+1);a.dimensions=(width+2*off,depth+2*off,h)
  bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
  a.data.materials.append(mat)
  bevel=a.modifiers.new('敲边','BEVEL');bevel.width=.031;bevel.segments=2
if subset in ['both','city']:
 start('山门水榭',{'Sanctum','Lodge','Pagoda','Deck','Harbor','Beacon','Beacon_L'},(.28,.465,.72),.472)
 assembly('Sanctum','一 · 重檐正殿',-3.6,.3)
 assembly('Lodge','二 · 临水小楼',-15.2,3.28,0,.274)
 assembly('Pagoda','三 · 五层八角塔',8.4,3.1,0,-.25)
 assembly('Deck','四 · 渡口栈桥',-3.6,-10.46,-.128)
 assembly('Harbor','五 · 天枢港双阙',63,0,-.7)
 ground('静水',-.821,material('青碧澄波',(.009,.048,.064),.38,.261,1.587,.29,.058,(.035,.111,.129)))
 plinth=collection('陈列 · 石台')
 base=material('云石',(.058,.086,.094),.164,.52,2.59,.28,.045,(.091,.122,.137))
 stone=material('白石',(.233,.241,.244),.024,.59,1.8,.21,.022,(.54,.5,.415))
 gold=material('薄金',(.72,.426,.137),.84,.34)
 terrace(-3.6,.446,13.62,12.108)
 terrace(-15.556,3.2,10.214,10.15)
 terrace(8.454,3.19,10.407,12.07)
 lamp('夕阳',(-18,-13,27),(0,0,0),3.1,(1,.735,.401),.21,sun=True)
 lamp('雾光',(4,-22,17),(-1,0,0),3045,(1,.808,.587),21)
 lamp('山色',(17,8,19),(3,0,5),6780,(.51,.758,1),16)
 lamp('霞光',(-12,12,17),(-2,2,6),16300,(1,.549,.236),24,7)
 lamp('月华',(62,-11,16),(64,0,8),4256,(.706,.866,1),14)
 overview=camera('一 · 隔岸观山',(10,-53,32),(-3.15,0,7.33),43.1)
 hall=camera('二 · 重檐叠翠',(-15.4,-21.3,11.06),(-3.6,-.14,5.05),40,True)
 citadel=camera('三 · 天枢港',(73,-47,22),(63,0,9.51),42,True)
 save('Architecture.blend',overview,1920,1360)
 render(overview,'skyline',1920,1360)
 render(hall,'hall',1800,1110)
 render(citadel,'gates',1600,1080)

