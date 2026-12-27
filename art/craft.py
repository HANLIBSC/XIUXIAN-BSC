"""Original xianxia hard-surface models. Loaded from isle.py, coordinates Y-up and in metres."""
from math import exp
import numpy as np
import zlib,struct,bmesh
# Each submesh is a material region. They stay separate and editable in the exported scenes.
styles={
 'Tianshu':(.06,.6,'Tianshu',0),'Standard':(.08,.59,'Standard',0),
 'Steel':(.83,.215,'Damask',0),'Silver':(.85,.145,'Mist',0),'Gilt':(.79,.242,'Mist',0),
 'Patina':(.62,.36,'Mist',0),'Lacquer':(.36,.225,'Mist',0),'Jade':(.41,.196,'Mist',.18),
 'Fire':(.23,.24,None,1.32),'Silk':(.02,.62,'Satin',0),'Glass':(0,.5,'Satin',.77),
 'Timber':(.02,.59,'Pine',0),'Slate':(.16,.443,'Shale',0),'Plaster':(.0,.86,'Shale',0),
 'Bronze':(.58,.294,'Mist',.04),'Roof':(.29,.305,'Shale',0),'Paper':(.03,.7,'Satin',.39)}
def detail_maps():
 rng=np.random.default_rng(965)
 n=512
 def fractal(nx,ny):
  def interp(x,size):
   q=x*size/n;ix=np.floor(q).astype('i');q-=ix;return ix%size,(ix+1)%size,q*q*(3-2*q)
  table=rng.normal(0,1,(ny,nx))
  x,X,t=interp(np.arange(n),nx);y,Y,r=interp(np.arange(n)[:,None],ny)
  return (table[y,x]*(1-t)+table[y,X]*t)*(1-r)+(table[Y,x]*(1-t)+table[Y,X]*t)*r
 def png(kind,a):
  def chunk(k,p):return struct.pack('>I',len(p))+k+p+struct.pack('>I',zlib.crc32(k+p))
  b=np.clip(a,5,255).astype('u1')
  path=dst/(kind+'.png')
  header=chunk(b'IHDR',struct.pack('>2I5B',n,n,8,0,0,0,0))
  raw=b''.join(b'\0'+r.tobytes()for r in b)
  path.write_bytes(bytes.fromhex('89504e470d0a1a0a')+header+chunk(b'IDAT',zlib.compress(raw,8))+chunk(b'IEND',b''))
  im=bpy.data.images.load(str(path));im.pack();return im
 y,x=np.mgrid[0:n,0:n];u=x*TAU/n;v=y*TAU/n
 grain=rng.normal(0,1,(n,n))
 broad=fractal(5,6);bark=fractal(18,3);fleck=fractal(62,54);warp=fractal(9,11)
 cloud=.5*broad+.37*warp+.28*fractal(29,27)+.22*fleck+.17*grain
 line=np.sin
 ink=line(76*u+line(v*3)*1.8+8*broad+3*warp+1.9*fleck+.2*grain)
 return {k:png(k,a) for k,a in {
  'Shale':205+24*cloud+12*fleck+8*grain-49*np.exp(-np.abs(4*cloud+line(15*u+12*v))*9),
  'Mist':242+6*cloud+3*grain-19*np.maximum(0,fractal(233,4)-1.4),
  'Damask':228+8*cloud+5*ink+3*grain-26*np.exp(-6*np.abs(ink-.71)),
  'Pine':205+14*bark+12*cloud+12*fractal(159,4)+5*grain+12*line(62*u+2.8*bark+5*line(v*2)*broad+1.5*fleck),
  'Satin':228+7*broad+6*line(167*u)*line(201*v)+5*grain+5*fractal(154,3)}.items()}
def craft_materials():
 maps=detail_maps();bank={}
 for flag in ['Tianshu','Standard']:
  m=bpy.data.images.load(str(dst/(flag+'.png')));m.pack();maps[flag]=m
 for name,(metal,rough,grain,emission) in styles.items():
  mat=bpy.data.materials.new(name);mat.use_nodes=True
  nt=mat.node_tree;bs=nt.nodes.get('Principled BSDF')
  bs.inputs['Metallic'].default_value=metal;bs.inputs['Roughness'].default_value=rough
  col=nt.nodes.new('ShaderNodeVertexColor');col.layer_name='Col';col.location=(-790,30)
  base=col.outputs[0]
  if grain:
   tex=nt.nodes.new('ShaderNodeTexImage');tex.image=maps[grain];tex.location=(-880,350)
   mul=nt.nodes.new('ShaderNodeMixRGB');mul.blend_type='MULTIPLY';mul.inputs[0].default_value=1;mul.location=(-390,240)
   nt.links.new(base,mul.inputs[1]);nt.links.new(tex.outputs[0],mul.inputs[2]);base=mul.outputs[0]
  nt.links.new(base,bs.inputs['Base Color'])
  if emission:
   nt.links.new(col.outputs[0],bs.inputs['Emission Color']);bs.inputs['Emission Strength'].default_value=emission
  mat.use_backface_culling=False
  bank[name]=mat
 return bank
def finish_craft(obj,key):
 mesh=obj.data
 bm=bmesh.new();bm.from_mesh(mesh)
 bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
 if key.startswith('Keel__'):
  # Glints run along the wires, across the wings and around the agate. Keep sharp edges on the blade and caps.
  bm.normal_update()
  for face in bm.faces:face.smooth=True
  for e in bm.edges:
   e.smooth=e.is_manifold and e.calc_face_angle(3.14)<1.362
 bm.to_mesh(mesh);bm.free();mesh.update()
 # Project a local repeatable grain on each face, long grain following the longest dimension.
 nv=len(mesh.vertices);nf=len(mesh.polygons);nl=len(mesh.loops)
 p=np.empty(3*nv,'f');ix=np.empty(nl,'i');no=np.empty(3*nf,'f');cs=np.empty(nf,'i')
 mesh.vertices.foreach_get('co',p);mesh.loops.foreach_get('vertex_index',ix)
 mesh.polygons.foreach_get('normal',no);mesh.polygons.foreach_get('loop_total',cs)
 a=np.repeat(np.argmax(np.abs(no.reshape(-1,3)),axis=1),cs)
 x,y,z=p.reshape(-1,3)[ix].T
 uv=np.stack((np.where(a==0,y,x),np.where(a==2,y,z)),axis=1)
 if key in ('Harbor__Tianshu','Harbor__Standard'):
  uv=np.stack(((x+(10.62 if key.endswith('Tianshu') else -10.62))/2.66+.5,(z-8.41)/10.8+.5),axis=1)
 elif key.startswith('Keel__'):
  uv=np.stack((np.where(a==0,z,x),np.where(a==1,z,y)),axis=1)*1.85
 elif 'Timber' in key:
  uv*=np.array([.74,.4],dtype='f')
 else:uv*=.47
 mesh.uv_layers.new(name='UVMap').data.foreach_set('uv',uv.astype('f').reshape(-1))
def segment(name):ob(asset+'__'+name)
def model(name):
 global asset
 asset=name
def tube(path,radii,col,n=7,cap=True,axis=(0,1,0)):
 vs=[];fs=[];path=[V(q) for q in path];length=len(path)
 if type(radii) in (int,float):radii=[radii]*length
 normal=V(axis)
 for i,p in enumerate(path):
  direction=(path[min(length-1,i+1)]-path[max(0,i-1)]).normalized()
  across=direction.cross(normal)
  if across.length<.001:across=direction.cross(V((1,0,0)))
  across.normalize();normal=across.cross(direction).normalized()
  for j in range(n):
   angle=TAU*j/n;vs.append(p+radii[i]*(cos(angle)*normal+sin(angle)*across))
   if i>0:
    k=(i-1)*n+j;l=(i-1)*n+(j+1)%n;fs.append((k,l,l+n,k+n))
 if cap:fs.extend([list(reversed(range(n))),list(range((length-1)*n,length*n))])
 geom(vs,fs,col)
def bez(pts,n=18):
 pts=[V(p) for p in pts]
 def f(t):
  row=pts
  while len(row)>1:row=[a.lerp(b,t)for a,b in zip(row,row[1:])]
  return row[0]
 return [f(i/n) for i in range(n+1)]
def wire(pts,r,c,n=19,sides=6,finish=.03):
 v=bez(pts,n)
 tube(v,[r*(1-(1-finish)*(i/n)**1.62)for i in range(n+1)],c,sides)
def jewel(x,y,z,rx,ry,rz,c,n=14):
 egg((x,y,z),(rx,ry,rz),c,n,7)
def socket(z,r,l,c,t=None,sides=32):
 rod((0,0,z),(0,0,z+l),r,r if t is None else t,c,sides)
def leaf(pts,r,h,c,n=22,depth=0):
 # A tapered, ridged feather. Both surfaces are solid even with a low viewing angle.
 spine=bez(pts,n);vs=[];fs=[]
 for i,p in enumerate(spine):
  a=spine[min(i+1,n)]-spine[max(0,i-1)]
  right=V((a.z,0,-a.x)).normalized()
  t=i/n;w=(.005+sin(pi*t)**.67*(1.22-.69*t))*r
  for u,v in [(-1,0),(-.61,.5),(-.053,1),(.064,.99),(.71,.46),(1,0),(.64,-.52),(0,-.81),(-.64,-.52)]:
   vs.append(p+right*(w*u)+V((0,depth+h*v*w/r,0)))
  if i:
   for j in range(9):
    k=(i-1)*9+j;l=(i-1)*9+(j+1)%9;fs.append((k,k+9,l+9,l))
 geom(vs,fs,c)
def scroll(x,y,z,w,h,side,c,rad,turn=1.33):
 line=[]
 for i in range(29):
  f=i/28;ang=f*turn*TAU;d=(1-f)**.78
  line.append((x+side*w*sin(ang)*d,y+.0015*f,z+h*cos(ang)*d))
 tube(line,[rad*(1-.89*i/28) for i in range(29)],c,5)

def blade():
 model('Keel')
 G='EDB758';H='FFE5A3';D='8C5022';T='11464A';B='0C222E';P='8AE3D5'
 def width(t):return (.296- .079*t-.058*t*t-.023*sin(pi*t*1.62)+.026*exp(-((t-.28)*11)**2))*min(1,4.18*(1-t))**.78
 # Polished cutting facets and deep blue fullers meet at one true tip.
 profile=[(0,.056),(.056,.048),(.099,.046),(.145,.033),(.185,.034),(.24,.046),(.73,.041),(.834,.038),(.86,.031),(.957,.016),(1,.002)]
 sections=[('Steel','BECEC7'),('Gilt',H),('Patina',B),('Jade','32BEB1'),('Patina','376471'),('Steel','A1C1C6'),('Steel','CCDCE1'),('Patina','547481'),('Silver','D2E5EB'),('Silver','FFFFFF')]
 def pt(t,u,h,d,k):return (width(t)*u*d,k*h*min(1,4.92*(1-t))**.79,.687-3.022*t)
 def facet(grid,c):
  # A shared endpoint for the two edges avoids a collapsed quad at the tip.
  a,b=grid;n=len(a)-1
  geom(a[:-1]+b[:-1]+[a[-1]],[(i,i+1,i+1+n,i+n)for i in range(n-1)]+[(n-1,2*n,2*n-1)],c)
 for d in [-1,1]:
  for k in [-1,1]:
   for j,(style,col) in enumerate(sections):
    segment(style);facet([[pt(i/64,u,h,d,k)for i in range(65)]for u,h in profile[j:j+2]],col)
  segment('Silver')
  facet([[pt(i/64,1,.002,d,k)for i in range(65)]for k in [-1,1]],'E3F6FF')
  segment('Gilt')
  for u,f in [(.743,.925),(.37,.805)]:
   path=[pt(i*f/52,u,.0435,d,1) for i in range(53)];tube(path,[.0042*(1-i/54)for i in range(53)],G,5)
  # Gold-inlaid clouds run along the fuller. Heights follow the cutting planes.
  for i in range(6):
   z=.474-.338*i
   x=d*(.147-.0086*i)
   wire([(x*.62,.047,z+.094),(x*1.44,.043,z+.03),(x*.18,.046,z-.056),(x*.73,.046,z-.21)],.0059,H,15,5)
   scroll(x,.044,z-.036,.042-.002*i,.071,d,G,.0047,1.43)
   wire([(x+.032*d,.044,z-.072),(x*.98,.044,z-.14),(x*1.23,.045,z-.175)],.0046,D,9,5)
  for f in [0,.028]:
   wire([(d*(.20-f),.039,.61),(d*(.24-f),.041,.15),(d*.206,.043,.18),(d*(.139-f),.046,-.23)],.007,G,13)
 # Paired openwork crane wings with enamel quills.
 for d in [-1,1]:
  segment('Patina')
  leaf([(0,0,.79),(.218*d,0,.91),(.487*d,.033,.82),(.587*d,.105,.451)],.142,.075,'7B431D',29)
  segment('Lacquer')
  leaf([(0,.048,.781),(.229*d,.076,.867),(.382*d,.068,.78),(.544*d,.109,.502)],.125,.053,B,29)
  for f in range(5):
   u=f/4
   pts=[(.076*d,.109-.015*u,.736-.051*u),((.216+.18*u)*d,.165-.079*u,.829-.292*u),((.454+.146*(1-u))*d,.128-.088*u,.788-.44*u),((.658-.231*u)*d,.132-.095*u,.382-.25*u)]
   segment('Gilt');leaf(pts,.061+.008*u,.029,H if f%2 else G,19)
   segment('Lacquer');leaf(pts,.038+.004*u,.023,T if f%2 else B,19,.011)
   segment('Gilt');wire([(x,y+.033,z)for x,y,z in pts],.0067,'FFF1C0',18,6)
   segment('Jade');wire([(x,y+.035,z-.018)for x,y,z in pts],.0046,'3BA89E',16,5)
  segment('Gilt')
  wire([(.055*d,.099,.807),(.27*d,.16,1.06),(.518*d,.152,.843),(.514*d,.095,.52)],.028,G,22,9)
  scroll(.304*d,.137,.748,.128,.14,-d,H,.016)
  scroll(.192*d,.123,.572,.083,-.106,d,G,.012)
  segment('Jade');jewel(.303*d,.148,.757,.044,.032,.044,'249C88')
  segment('Gilt')
  leaf([(.238*d,.022,.714),(.296*d,.029,.571),(.324*d,.044,.29),(.289*d,.031,.058)],.051,.026,G)
  wire([(.186*d,.061,.518),(.21*d,.084,.713),(.279*d,.035,.324),(.19*d,.042,-.105)],.024,'DEA648',17)
  leaf([(.11*d,.06,.73),(.052*d,.071,.441),(.109*d,.066,.258),(.012*d,.05,.105)],.041,.025,H)
  leaf([(.09*d,.078,.69),(.239*d,.069,.411),(.105*d,.053,.331)],.058,.029,D)
  segment('Lacquer')
  leaf([(.116*d,.095,.65),(.213*d,.1,.45),(.119*d,.078,.356)],.041,.017,'0C3842')
 for k in [-1,1]:
  segment('Patina');jewel(0,k*.045,.694,.184,.092,.252,B,24)
  for i,r in enumerate([.154,.138,.113,.098]):
   segment('Gilt' if i!=1 else 'Patina')
   ring((0,k*(.107+.012*i),.694),r,.011 if i!=1 else .013,[G,D,H,G][i],48,6)
  for i in range(16):
   a=TAU*i/16;jewel(.128*sin(a),k*.139,.694+.128*cos(a),.012,.013,.012,H,6)
  segment('Jade');jewel(0,k*.145,.694,.098,.074,.098,'098776',24)
  # The four-point inlay follows the curved surface of the jade.
  segment('Fire')
  rays=[V((.0,k*.221,.694))]
  for j in range(48):
   a=j*pi/24;w=.034*math.copysign(abs(sin(a))**3,sin(a));l=.051*math.copysign(abs(cos(a))**3,cos(a))
   rays.append(V((w,k*(.148+.074*sqrt(1-(w*w+l*l)/.009604)),.694+l)))
  geom(rays,[(0,j+1,(j+1)%48+1)for j in range(48)],'AAFFEE')
  segment('Gilt')
  for d in [-1,1]:
   wire([(.104*d,k*.163,.654),(.145*d,k*.14,.493),(.026*d,k*.119,.351),(0,k*.062,.184)],.019,G,18,8)
   wire([(.09*d,k*.139,.689),(.099*d,k*.169,.851),(.021*d,k*.149,.924),(0,k*.08,1.012)],.018,H,19)
 segment('Lacquer');socket(.758,.088,.721,B,.068)
 for i in range(10):
  segment('Silk')
  for sign in [-1,1]:
   w=.871+i*.052
   path=[]
   for j in range(22):
    a=sign*j*TAU/21+.011*i
    r=.088-.018*(w-.87)+.003*sign
    path.append((r*sin(a),r*cos(a),w+j*.051/21))
   tube(path,.0106,'274546' if sign==1 else '13252B',6,False,(0,0,1))
  segment('Gilt');jewel(0,.091-.0012*i,.898+i*.052,.012,.007,.019,H,6)
 for z,r,h,t in [(.817,.118,.065,.095),(.885,.104,.024,.1),(1.36,.096,.026,.096),(1.382,.089,.073,.10),(1.45,.108,.036,.09)]:
  segment('Patina');socket(z,r,h,D,t)
  segment('Gilt')
  for l,ri in [(z,r),(z+h,t)]:ring((0,0,l),ri,.0088,H,32,6,(0,0,1))
 segment('Jade');socket(1.404,.105,.027,'44AC97')
 segment('Patina');jewel(0,0,1.573,.117,.094,.126,B,20)
 for k in [-1,1]:
  segment('Gilt');ring((0,k*.047,1.58),.124,.022,G,34,8)
  segment('Jade');jewel(0,k*.081,1.58,.069,.037,.074,'65C09F')
 for d in [-1,1]:
  segment('Gilt')
  wire([(0,.024,1.385),(.197*d,.066,1.458),(.217*d,.025,1.65),(.059*d,.022,1.736)],.024,G,19,8)
 ring((0,-.015,1.74),.054,.014,G,22,8,(1,0,0))
 segment('Silk')
 for q in [-1,1]:
  tube(bez([(0,-.056,1.748),(.116*q,-.074,1.76),(.081*q,-.151,1.817),(.024,-.18,1.846)],16),.016,'AF241F',8)
 segment('Gilt');rod((.024,-.149,1.83),(.028,-.198,1.883),.027,.04,G,16)
 segment('Silk')
 for j in range(18):
  a=j*2.4;r=.036
  wire([(.029+r*cos(a),-.19,1.875+r*sin(a)),(.088+r*cos(a),-.34,1.949+r*sin(a)),(.05+.078*cos(a),-.23,2.127+r*sin(a)),(.127+.065*cos(a),-.36+.065*sin(a),2.251+.084*cos(a*3))],.0102,['C8241B','8F1416','EA4024','A11314'][j%4],14,5,.36)

# Timber frames use plan coordinates (x,z), with counterclockwise fronts.
DARK='23181B'; CIN='862F21'; RED='A43D24'; INK='12242C'; OCH='B67933'; AUR='EBBD6A'
PAT='26625A'; SEA='1B4845'; STN='ABACA3'; EDG='D2CBB2'; SLT='535960'
LIT='FEC275'
up=V((0,1,0))
def rect(cx,cz,w,d,y):return [V((cx+ax*w,y,cz+az*d)) for ax,az in [(-1,1),(1,1),(1,-1),(-1,-1)]]
def octa(cx,cz,r,y,n=8):
 return [V((cx+r*sin((i-.5)*TAU/n),y,cz+r*cos((i-.5)*TAU/n))) for i in range(n)]
def pairs(ps):return zip(ps,ps[1:]+ps[:1])
def brick(x,y,z,w,h,d,c):box((x,y,z),w,h,d,c)
def plate(pts,h,c,style):
 segment(style);n=len(pts);vs=pts+[p+up*h for p in pts]
 geom(vs,[list(range(n)),list(reversed(range(n,2*n)))]+[(i,(i+1)%n,n+(i+1)%n,n+i)for i in range(n)],c,.029)
def strip(a,b,z0,z1,s,c):
 tangent=(b-a).normalized();out=tangent.cross(up)
 p=a+out*s
 q=b+out*s
 geom([p+up*z0,q+up*z0,q+up*z1,p+up*z1],[(0,1,2,3)],c)
def meshline(ps,c,w,h=None):
 for a,b in pairs(ps):beam(a,b,w,h or w,c)
def chime(p,scale,lantern=False):
 x,y,z=p;h=scale
 segment('Bronze')
 pole(x,y-.29*h,z,.011*h,.29*h,OCH,5)
 if not lantern:
  pole(x,y-.42*h,z,.092*h,.156*h,AUR,8,.032*h)
  egg((x,y-.458*h,z),(.036*h,)*3,OCH,6,3)
  pole(x,y-.664*h,z,.021*h,.199*h,'98321C',6,.01*h);return
 pole(x,y-.394*h,z,.136*h,.121*h,OCH,10,.075*h)
 pole(x,y-.85*h,z,.112*h,.087*h,AUR,10,.18*h)
 segment('Glass')
 egg((x,y-.579*h,z),(.213*h,.25*h,.213*h),'FF541B',10,6)
 segment('Timber')
 pole(x,y-.985*h,z,.029*h,.142*h,'952419',7)
 pole(x,y-1.16*h,z,.032*h,.193*h,'D23119',7,.018*h)
 if not FAR:
  segment('Bronze')
  for j in range(6):
   a=TAU*j/6
   tube([(x+h*.213*cos(a)*sin(pi*v/8),y-h*(.333+.496*v/8),z+h*.213*sin(a)*sin(pi*v/8)) for v in range(1,8)],.007*h,AUR,4)
def brackets(p,normal,k):
 tangent=normal.cross(up)
 segment('Timber')
 for i in range(3 if not FAR else 1):
  d=.084+.129*i
  head=p+k*(normal*d+up*(.135*i+.037));w=(.16+i*.116)*k
  beam(head-w*tangent,head+w*tangent,.14*k,.078*k,[SEA,RED,'368377'][i])
  beam(head-normal*.31*k,head+normal*(.21+.043*i)*k,.105*k,.11*k,'543024')
  if not FAR:
   for sign in [-1,1]:
    f=head+w*.82*sign*tangent
    beam(f,f+up*.103*k,.126*k,.144*k,OCH)
   segment('Bronze');beam(head+normal*(.214+.043*i)*k,head+normal*(.24+.043*i)*k,.109*k,.119*k,AUR)
   segment('Timber')
def pillar(p,h,k,out):
 x,y,z=p
 segment('Plaster')
 pole(x,y,z,.207*k,.16*k,EDG,8);pole(x,y+.16*k,z,.187*k,.131*k,'85837B',8,.14*k)
 segment('Timber')
 pole(x,y+.208*k,z,.128*k,h-.18*k,CIN,8,.102*k)
 segment('Bronze')
 for a,r,c in [(y+.27*k,.146,AUR),(y+h-.4*k,.133,OCH)]:
  pole(x,a,z,r*k,.063*k,c,8)
 if not FAR:
  segment('Timber')
  for a,r in [(y+.353*k,.131),(y+h-.47*k,.122)]:pole(x,a,z,r*k,.066*k,DARK,8)
  brackets(p+up*(h-.27*k),out,k)
def screen(a,b,h,k,door=False):
 v=b-a;L=v.length;tan=v.normalized();normal=tan.cross(up)
 def q(u,v,z=0):return a+tan*(u*L)+up*(v*h)+normal*z*k
 segment('Timber');strip(a,b,0,h,0,'48211E')
 segment('Paper' if not door else 'Glass')
 strip(a.lerp(b,.094),a.lerp(b,.906),h*.244,h*.855,.022*k,pick(['FFB856','FFD584','F6A344','DE8733','F3AA53']))
 segment('Timber')
 for u in [0,.5,1]:beam(q(u,0,.042),q(u,1,.042),.086*k,.11*k,'4C221C')
 for y in [.047,.244,.808,.89]:
  beam(q(0,y,.051),q(1,y,.051),.074*k,.065*k,CIN if y==.047 else DARK)
 if FAR:return
 for i in range(1,8):
  if i==4:continue
  u=.085+.83*i/8
  beam(q(u,.247,.061),q(u,.803,.061),.028*k,.031*k,'351E20')
 for f in [.322,.39,.686,.737]:beam(q(.064,f,.062),q(.936,f,.062),.034*k,.028*k,DARK)
 for b0 in [.275,.725]:
  w=.168;v=.121
  corners=[q(b0,.54+v,.092),q(b0+w,.54,.092),q(b0,.54-v,.092),q(b0-w,.54,.092)]
  meshline(corners,DARK,.027*k)
  segment('Bronze')
  meshline([q(b0-.137,.086,.052),q(b0+.137,.086,.052),q(b0+.137,.192,.052),q(b0-.137,.192,.052)],OCH,.021*k)
  if door:
   p=q(b0+(.138 if b0<.5 else -.138),.219,.124)
   ring(p,.061*k,.011*k,AUR,11,4,normal)
  segment('Timber')
def railing(a,b,k,stone=False,space=1.24):
 n=max(1,round((a-b).length/space))
 c='C1BCA5' if stone else RED;d='89877C' if stone else CIN
 segment('Plaster' if stone else 'Timber')
 for h,w in [(.06,.088),(.39,.071),(.68,.093)]:
  beam(a+up*h*k,b+up*h*k,k*w,k*w,c)
 for j in range(n+1):
  p=a.lerp(b,j/n)
  beam(p,p+up*.828*k,.127*k,.127*k,d)
  if not FAR:
   segment('Plaster' if stone else 'Bronze')
   pole(p.x,p.y+.784*k,p.z,.117*k,.112*k,EDG if stone else AUR,6,.038*k)
   segment('Plaster' if stone else 'Timber')
   if j<n:
    for t in [.25,.5,.75]:
     q=a.lerp(b,(j+t)/n)
     beam(q+up*.058*k,q+up*.41*k,.048*k,.048*k,c)
def stairs(x,y,z,w,n,k):
 segment('Plaster')
 for j in range(n):
  h=.18*k
  brick(x,y-j*h-h*.5,z+(.5+j)*.347*k,w,h+.022,.36*k,EDG if j%2 else 'BFB9AD')
 for side in [-1,1]:
  a=V((x+side*w*.5,y+.07*k,z));b=a+V((0,-n*.18*k,n*.347*k))
  beam(a,b,.29*k,.321*k,'979790')
  beam(a+up*.16*k,b+up*.16*k,.31*k,.07*k,EDG)

def roof(bottom,top,lift,k=1,lanterns=True,style=0):
 # Curved roof shell, exposed soffit, separately profiled pan and cover tiles, hip rafters, bronze caps.
 for side,((a,b),(u,v)) in enumerate(zip(pairs(bottom),pairs(top))):
  n=max(7,int((a-b).length/(.203*k)))
  m=8 if not FAR else 4
  if FAR:n=max(5,n//3)
  def tile(t,f):
   pt=u.lerp(v,f).lerp(a.lerp(b,f),t)
   pt.y=(a.y+(u.y-a.y)*(1-t)**1.88+lift*abs(2*f-1)**3.33*t**2.56)+.083*k*sin(t*pi)*sin(t*pi)
   return pt
  segment('Roof')
  for j in range(n):
   color=pick([['193644','214353','254453','244754','224256'],['173E3E','174244','215352','27565A','255054'],['292E3C','303948','384453','253748','253442']][style])
   stripGrid=[[tile(i/m,f) for i in range(m+1)]for f in [j/n,(j+1)/n]]
   cloth(stripGrid,color,.068)
   if not FAR:
    # Cover tiles converge toward the roof ridge and follow both axes of curvature.
    row=[tile(i/m,j/n) for i in range(m+1)]
    tube(row,[k*(.012+.038*(i/m)) for i in range(m+1)],'37656A' if style!=2 else '4B5159',5,False)
    end=tile(1,j/n);inwards=(tile(.85,j/n)-end).normalized()
    rod(end+inwards*.018*k,end-inwards*.052*k,.064*k,.059*k,pick([OCH,'8B6436','D49D4F']),7)
  segment('Timber')
  # A thick edge conceals the back of the tile field.
  spots=[tile(1,i/n) for i in range(n+1)]
  for y0,depth,color in [(.028,.098,'3A2421'),(.123,.084,SEA)]:
   cloth([[p-up*d*k for p in spots]for d in [y0,y0+depth]],color,.02)
  cloth([[tile(t,i/n)-up*.204*k for i in range(n+1)]for t in [.47,.71,.88,1]],'48231E',.046)
  if not FAR:
   for j in range(n):
    beam(tile(.58,j/n)-up*.197*k,tile(.978,j/n)-up*.215*k,.079*k,.072*k,'692921' if j%2 else '8A4522')
  segment('Bronze')
  tube([q-up*.116*k for q in spots],.035*k,'CF9344',5)
  tube([q-up*.015*k for q in spots],.024*k,'E5B15C',5)
  path=[tile(i/m,0) for i in range(m+1)]
  outward=V((a.x-u.x,0,a.z-u.z)).normalized()
  last=path[-1]
  for j in range(1,5):
   t=j/4;path.append(last+(outward*.311*k+up*(.23+.27*t)*k)*t)
  tube(path,[k*(.087+.064*(i/m)**2) if i<=m else k*(.158-.036*(i-m))for i in range(len(path))],OCH,7)
  if not FAR:
   tube([p+up*.07*k for p in path],.037*k,AUR,5)
   # Perched beasts in silhouette, curved gilt noses project beyond the eave.
   for t in [.76,.855,.946]:
    p=tile(t,0)+up*(.11+.01*t)*k
    r=.091*k
    egg(p,(r,r*.68,r),OCH,6,4)
    rod(p,p+(up*1.44+outward*.57)*r,r*.69,r*.38,AUR,6)
    rod(p+up*r,p+(up*1.04+outward*1.44)*r,r*.45,.007*k,OCH,5)
   wire([last-up*k*.112,last+outward*k*.279-up*.073*k,last+outward*k*.496+up*k*.38,last+outward*k*.29+up*k*.65],k*.081,AUR,12,6)
   chime(last-up*.226*k,k*1.16,lanterns and side%2==0)
def ridge(x,y,z,r,k):
 segment('Bronze')
 beam((x-r,y,z),(x+r,y,z),k*.203,k*.215,OCH)
 beam((x-r,y+.108*k,z),(x+r,y+.108*k,z),k*.232,k*.066,AUR)
 for d in [-1,1]:
  u=x+d*r
  wire([(u-d*.26*k,y,z),(u+d*.08*k,y,z),(u+d*.46*k,y+.256*k,z),(u+d*.38*k,y+.856*k,z)],.153*k,OCH,12,7)
  if not FAR:
   wire([(u-d*.33*k,y+.067*k,z),(u+d*.21*k,y+.11*k,z),(u+d*.06*k,y+.61*k,z),(u-d*.22*k,y+.535*k,z)],.082*k,AUR,13)
   for j in range(3):
    rod((u-d*.18*j*k,y,z),(u-d*(.135+j*.2)*k,y+(.57-j*.124)*k,z),.096*k,.006*k,AUR,6)
 if not FAR:
  egg((x,y+.212*k,z),(.168*k,)*3,AUR,10,6)
  for i in [-1,1]:wire([(x,y+.19*k,z),(x+i*.26*k,y+.157*k,z),(x+i*.439*k,y+.448*k,z)],.078*k,AUR)
def woodframe(perimeter,height,k,span=1.76,depth=.559,exterior=True):
 for idx,(a,b) in enumerate(pairs(perimeter)):
  width=(b-a).length;n=max(1,round(width/span))
  norm=(b-a).normalized().cross(up)
  for j in range(n):
   l=a.lerp(b,j/n);r=a.lerp(b,(j+1)/n)
   door=idx==0 and abs(j+.5-n*.5)<=.58
   screen(l,r,height,k,door)
   if exterior:
    p=l+norm*depth*k
    pillar(p,height,k,norm)
    if j==n-1:pillar(r+norm*depth*k,height,k,norm)
  segment('Timber')
  for y,h,c in [(.14,.18,CIN),(-.244,.174,INK),(-.13,.071,PAT)]:
   off=norm*depth*k+up*(height+y*k)
   beam(a+off,b+off,.185*k,h*k,c)
  segment('Bronze')
  off=norm*(depth+.109)*k+up*(height-.144*k)
  beam(a+off,b+off,.018*k,.027*k,AUR)
  if not FAR:
   for j in range(n):
    mid=a.lerp(b,(j+.5)/n)+off-up*.099*k
    egg(mid,(.064*k,.048*k,.064*k),OCH,6,4)
def manor(large=False):
 # A five-bay double-eaved mountain hall and a smaller hip-roof riverside lodge.
 w=5.85 if large else 4.03
 d=3.84 if large else 2.94
 for y,r,h,c in [(-2.63,-.08,2.79,SLT),(.12,.034,.166,STN),(.28,-.19,.362,'787B75'),(.64,.0,.134,EDG),(.778,-.052,.088,STN)]:
  plate(rect(0,0,w+r,d+r,y),h,c,'Plaster')
 stairs(0,.871,d-.15,w*.68,6,1)
 for side in [-1,1]:
  if not FAR:
   railing(V((w*.37*side,.869,d-.08)),V(((w-.088)*side,.869,d-.08)),.92,True)
   railing(V(((w-.087)*side,.869,d-.08)),V(((w-.087)*side,.869,-d+.082)),.92,True)
 h=3.53 if large else 2.85
 woodframe(rect(0,0,w-.996,d-.89,.865),h,1,1.874)
 level=.865+h
 plate(rect(0,0,w-.34,d-.28,level),.225,SEA,'Timber')
 roof(rect(0,0,w+.874,d+.814,level+.357),rect(0,0,w-1.671,d-1.256,level+1.684),.876,1,False,1)
 y=level+1.581
 w2=w-1.585;d2=d-1.256
 if large:
  woodframe(rect(0,0,w2,d2,y),1.32,.71,1.55,.22)
  y+=1.32
 else:
  plate(rect(0,0,w2,d2,y-.05),.293,CIN,'Timber')
  y+=.19
 topY=y+2.89 if large else y+1.95
 peak=w2*.745
 roof(rect(0,0,w2+1.418,d2+1.318,y+.155),rect(0,0,peak,.048,topY),.88 if large else .656,1,True,0)
 ridge(0,topY,0,peak,1.11)
 for dsign in [-1,1]:
  chime(V((w*.43*dsign,level-.04,d+.074)),1.46,True)
 if not FAR:
  segment('Timber');brick(0,level-.427,d-.083,1.694,.501,.14,INK)
  segment('Bronze')
  for side in [-1,1]:
   brick(0,level-.427+side*.237,d+.007,1.733,.041,.05,AUR)
   brick(side*.836,level-.427,d+.007,.042,.465,.04,AUR)
   wire([(side*.159,level-.427,d+.013),(side*.497,level-.603,d+.019),(side*.636,level-.349,d+.013)],.04,AUR,9)
  ring((0,level-.427,d+.027),.144,.021,AUR,15,5,(0,0,1))

def tower():
 # Eight-sided five-storey pagoda. The ground storey has a taller nave.
 for h,r,H,c in [(-2.96,4.06,3.19,SLT),(.21,4.09,.23,STN),(.44,3.904,.46,'838578'),(.91,4.081,.17,EDG),(1.08,3.91,.067,STN)]:
  plate(octa(0,0,r,h),H,c,'Plaster')
 stairs(0,1.143,3.61,2.34,7,1)
 if not FAR:
  for j,(a,b)in enumerate(pairs(octa(0,0,3.882,1.151))):
   if j:railing(a,b,1,True)
 y=1.15
 for i in range(5):
  k=1-i*.117;rx=k*2.64;h=(3.11 if i==0 else 2.68)*k
  if i:
   for dy,R,H,c in [(-.26,3.29,.23,SEA),(-.11,3.51,.12,CIN),(.01,3.54,.066,OCH)]:
    plate(octa(0,0,R*k,y+dy*k),H*k,c,'Timber')
   if not FAR:
    for a,b in pairs(octa(0,0,3.401*k,y+.07*k)):railing(a,b,.83*k)
  frame=octa(0,0,rx,y)
  if not FAR:
   woodframe(frame,h,k,2.48*k,.394,False)
   for a in frame:pillar(a+V((a.x,0,a.z)).normalized()*.35*k,h,k,V((a.x,0,a.z)).normalized())
  else:
   for a,b in pairs(frame):
    segment('Timber');strip(a,b,0,h,0,DARK)
    segment('Paper');strip(a.lerp(b,.17),a.lerp(b,.83),h*.272,h*.799,.056,LIT)
    segment('Timber');q=(a+b)/2+(b-a).normalized().cross(up)*.075;beam(q,q+up*h,k*.123,k*.105,CIN)
    beam(a,a+up*h,k*.193,k*.226,CIN)
  y+=h
  for yy,r,H,c in [(-.092,3.12,.16,'431E18'),(.065,3.23,.079,AUR),(.13,3.37,.176,SEA)]:
   plate(octa(0,0,k*r,y+yy*k),H*k,c,'Timber')
  apex=y+(1.66 if i<4 else 4.06)*k
  roof(octa(0,0,4.37*k,y+.363*k),octa(0,0,(2.08 if i<4 else .144)*k,apex),.844*k,k,not i,2 if i%2 else 0)
  if i==0:
   for j in [-1,1]:chime(V((j*1.29,y-.352,2.911)),1.22,True)
  y=apex-.105*k
 segment('Bronze');pole(0,y,0,.25,2.21,OCH,12,.032)
 for j in range(7):
  pole(0,y+.128+j*.238,0,.521-j*.046,.136,AUR,12,.169-j*.017)
  if not FAR:ring((0,y+.146+j*.238,0),.495-j*.046,.038,OCH,16,5)
 jewel(0,y+1.99,0,.161,.226,.161,AUR,10)
 pole(0,y+2.08,0,.091,.638,AUR,8,.008)
def dock():
 # Footbridge landing with pegged planks, carved supports and hanging lamps.
 segment('Timber')
 for j in range(35):
  z=(j-17)*.275
  brick(0,.077,z,5.38+rr(-.07,.05),.183,.266,pick(['81472C','AA6B46','80513D','9E6040','6E4030']))
  for x in [-2.03,2.03]:
   segment('Bronze');pole(x,.162,z,.032,.018,'AF7A43',7);segment('Timber')
 for side in [-1,1]:
  x=side*2.5
  brick(x,-.089,0,.37,.298,9.7,DARK)
  for i in range(5):
   z=i*2.321-4.642
   pole(x,-3.48,z,.186,4.842,CIN,9)
   beam((x,-.897,z),(x*.633,-.176,z),.171,.176,CIN)
   segment('Plaster');pole(x,-2.114,z,.254,2.03,'75756D',8,.24)
   segment('Bronze')
   for yr in [.223,1.197,1.324]:pole(x,yr,z,.204,.073,OCH,10)
   pole(x,1.384,z,.226,.185,AUR,8,.062)
   segment('Timber')
   if i<4:
    for h in [.51,1.19]:beam((x,h,z),(x,h,z+2.321),.114,.144,CIN)
    for dz in [.23,.54,1.16,1.78,2.08]:beam((x,.52,z+dz),(x,1.21,z+dz),.062,.066,SEA)
    for dz in [.788,1.526]:
     meshline([V((x,.556,z+dz)),V((x,.853,z+dz+.23)),V((x,1.147,z+dz)),V((x,.853,z+dz-.23))],OCH,.038)
   if i in [0,4]:
    pole(x,1.43,z,.116,1.437,CIN,8)
    beam((x*.87,2.74,z),(x*1.47,2.74,z),.149,.194,DARK)
    beam((x,2.21,z),(x*1.25,2.733,z),.122,.145,OCH)
    chime(V((x*1.35,2.831,z)),1.348,True)
    segment('Timber')
def city():
 # The paired towers carry the existing two pennants and frame the suspended gold seal.
 for side in [-1,1]:
  x=side*10.62
  segment('Tianshu' if side<0 else 'Standard')
  vs=[(x+2.66*(i/8-.5),3.01+10.8*j/32,2.443+.126*sin(j*.344+i*.17))for j in range(33)for i in range(9)]
  geom(vs,[(j*9+i,j*9+i+1,j*9+i+10,j*9+i+9)for j in range(32)for i in range(8)],'FFFFFF')
  for h,k,t,c in [(-2.32,2.536,2.63,SLT),(.27,2.58,.228,EDG),(.49,2.381,.562,STN),(1.052,2.48,.21,EDG),(1.26,2.241,.422,SLT)]:
   plate(rect(x,0,k,k,h),t,c,'Plaster')
  for h,w,d,t,c in [(1.64,1.976,1.833,12.36,'181E23'),(1.7,2.136,2.053,.62,CIN),(2.32,2.157,2.14,.128,AUR),(13.75,2.127,2.094,.26,CIN)]:
   plate(rect(x,0,w,d,h),t,c,'Timber')
  for x0 in [x-1.842,x+1.842]:
   for z in [-1.84,1.84]:pillar(V((x0,1.709,z)),12.34,2.07,V((0,0,1 if z>0 else -1)))
   for h in [3.14,7.71,12.36]:
    segment('Bronze')
    pole(x0,h,1.841,.313,.154,AUR,12)
    pole(x0,h+.197,1.841,.298,.059,OCH,12)
    tube([V((x0,h+1.16,2.043)),V((x0+.716*(1 if x0>x else -1),h+.869,2.117))],.068,OCH,7)
    chime(V((x0+.65*(1 if x0>x else -1),h+.91,2.117)),1.332,True)
  for j in range(6):
   for sx in [-1,1]:
    pos=V((x+2.012*sx,2.616+j*1.822,-1.567))
    end=pos+V((0,0,3.134))
    screen(end if sx>0 else pos,pos if sx>0 else end,1.536,.883)
  segment('Bronze')
  for sx in [-1,1]:brick(x+sx*1.47,8.27,1.952,.084,11.42,.12,AUR)
  for y in [2.76,13.939]:brick(x,y,2.108,3.877,.164,.189,AUR)
  for y in [14.1,15.91]:
   k=1 if y<15 else .789
   if y>15:woodframe(rect(x,0,1.58,1.49,y-1.03),1.017,.79,1.16,.128)
   roof(rect(x,0,3.186*k,2.867*k,y+.24),rect(x,0,1.37*k,.06 if y>15 else 1.32,y+1.59*k),.768*k,1,True,2 if y>15 else 0)
  ridge(x,17.16,0,1.11,.93)
  for j in range(2):
   segment('Bronze')
   origin=V((x-side*1.744,11.31-j*1.43,-.736))
   pts=bez([origin,V((side*7.037,3.63-j*.54,-.63)),V((side*4.29,5.14,-.356))],22)
   tube(pts,.047 if j else .067,OCH,7)
   for t in range(4,21,4):jewel(*pts[t],.108,.121,.108,AUR,7)
 for h,r,t,c in [(-2.85,9.95,3.163,SLT),(.31,9.96,.12,EDG),(.43,9.819,.476,'423F38'),(.9,9.88,.14,STN),(1.04,9.754,.418,SLT),(1.449,9.821,.124,EDG),(1.571,9.78,.037,'25373A')]:
  plate(octa(0,0,r,h,96),t,c,'Plaster')
 segment('Bronze')
 for r in [9.72,9.41,9.32,8.63,8.45,7.91,6.52,6.45,5.93,4.69,2.855,2.74]:ring((0,1.614,0),r,.021,AUR if r>7 else OCH,128,5)
 stairs(0,1.615,9.21,3.78,9,1)
 for i in range(72):
  a=i*TAU/72
  def radial(r,t=0):return V((r*cos(a+t),1.624,r*sin(a+t)))
  angle=TAU/72
  for r0,r1,c in [(6.58,7.828,'334143'),(8.71,9.29,'212D35'),(4.715,5.88,'303D42')]:
   segment('Plaster');pts=[radial(r0,.002),radial(r1,.002),radial(r1,angle-.002),radial(r0,angle-.002)]
   geom(pts,[(0,1,2,3)],c,.17)
  segment('Bronze')
  beam(radial(6.86),radial(7.825),.027,.034,OCH)
  beam(radial(8.86),radial(9.228),.05,.029,AUR)
  if i%2==0:
   tube([radial(5.92),radial(5.063,.041),radial(5.81,.085),radial(5.063,.124),radial(5.92,.17)],.016,OCH,4)
   if i%4==0:
    off=a+.081
    pts=[V((r*cos(off+t),1.628,r*sin(off+t))) for r,t in [(1.141,0),(3.96,.029),(4.657,0),(3.96,-.029)]]
    geom(pts,[(0,1,2,3)],'BC8439')
  if i%3==0 and abs(cos(a+.137))>.32:
   railing(radial(9.41),radial(9.41,angle*3),1.38,True,1.18)
 for x in [-2.13,0,2.13]:
  segment('Plaster');pole(x,1.61,3.52,.933,.025,'27353B',48)
  segment('Bronze')
  for j in range(3):ring((x,1.64,3.52),.847+j*.059,.018 if j else .024,AUR if j==1 else OCH,56,5)
  for j in range(12):
   a=j*pi/6
   rod((x+.69*sin(a),1.647,3.52+.69*cos(a)),(x+.838*sin(a),1.647,3.52+.838*cos(a)),.005,.021,AUR,5)
def cities():
 global FAR
 for FAR in [False,True]:
  for n,task in [('Pagoda',tower),('Lodge',manor),('Sanctum',lambda:manor(True))]:
   model(n+('Far' if FAR else ''));task()
 FAR=False;model('Deck');dock()
 model('Harbor');city()

