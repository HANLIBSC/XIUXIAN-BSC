# Optional volume collection for the DCC scene. Game uses its own 3D light field.
clouds=folder('静渲 · 云海（可隐藏）')
fog=bpy.data.materials.new('云岫 · 高空层积云')
fog.use_nodes=True
nodes=fog.node_tree.nodes; links=fog.node_tree.links;nodes.clear()
def node(t,x,y):
 o=nodes.new('ShaderNode'+t);o.location=(x,y);return o
def wire(target,src):
 if isinstance(src,(int,float)):target.default_value=src
 else:links.new(src,target)
def calc(x,y,op,a,b):
 o=node('Math',x,y);o.operation=op;wire(o.inputs[0],a);wire(o.inputs[1],b);return o.outputs[0]
geo=node('NewGeometry',-1300,0)
p=geo.outputs['Position']
xyz=node('SeparateXYZ',-1110,-130);wire(xyz.inputs[0],p)
warp=node('VectorMath',-1110,270);warp.operation='MULTIPLY';wire(warp.inputs[0],p);warp.inputs[1].default_value=(.84,.84,1.06)
noise=node('TexNoise',-874,280);wire(noise.inputs['Vector'],warp.outputs[0])
noise.inputs['Scale'].default_value=.031;noise.inputs['Detail'].default_value=5.8;noise.inputs['Roughness'].default_value=.556
# The northern courts sit higher, so the volume rises behind the stellar gate.
rise=calc(-878,-218,'SUBTRACT',xyz.outputs['Y'],15.)
rise=calc(-680,-271,'MAXIMUM',rise,0.)
rise=calc(-478,-268,'MULTIPLY',rise,.238)
rise=calc(-435,-435,'MINIMUM',rise,35.)
height=calc(-297,-137,'SUBTRACT',xyz.outputs['Z'],rise)
thresh=calc(-108,-153,'MULTIPLY',height,.0075)
thresh=calc(78,-120,'ADD',thresh,.58)
v=calc(285,260,'SUBTRACT',noise.outputs['Fac'],thresh)
v=calc(490,265,'MAXIMUM',v,0)
v=calc(690,269,'MULTIPLY',v,1.08)
radius=node('VectorMath',-1000,-612);radius.operation='LENGTH';wire(radius.inputs[0],p)
fade=node('MapRange',-665,-580);wire(fade.inputs[0],radius.outputs['Value'])
fade.inputs[1].default_value=320;fade.inputs[2].default_value=593
fade.inputs[3].default_value=1;fade.inputs[4].default_value=0;fade.clamp=True
v=calc(709,591,'MULTIPLY',v,fade.outputs[0])
mist=node('VolumePrincipled',955,180)
mist.inputs['Color'].default_value=(.95,.979,1.,1.)
mist.inputs['Anisotropy'].default_value=.27
wire(mist.inputs['Density'],v)
mist.inputs['Emission Color'].default_value=(.64,.758,.946,1)
wire(mist.inputs['Emission Strength'],calc(710,15,'MULTIPLY',v,.162))
out=node('OutputMaterial',1286,201);wire(out.inputs['Volume'],mist.outputs['Volume'])
bpy.ops.mesh.primitive_cube_add(size=2,location=(0,30,-18))
deck=bpy.context.object;deck.name='云上京 · 分层云海'
deck.scale=(785,810,74);deck.display_type='WIRE'
bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
for coll in list(deck.users_collection):coll.objects.unlink(deck)
clouds.objects.link(deck);deck.data.materials.append(fog)
scene.cycles.volume_step_rate=1.3
scene.cycles.volume_max_steps=180
scene.cycles.volume_bounces=1
scene.camera.data.lens=24.5
scene.view_settings.exposure=.48


# Atmospheric colour gradient behind the geometric cloud volume.
sky=world.node_tree
g=sky.nodes.new('ShaderNodeTexCoord');z=sky.nodes.new('ShaderNodeSeparateXYZ')
sky.links.new(g.outputs['Normal'],z.inputs[0])
shift=sky.nodes.new('ShaderNodeMath');shift.operation='MULTIPLY_ADD'
sky.links.new(z.outputs['Z'],shift.inputs[0]);shift.inputs[1].default_value=-1.42;shift.inputs[2].default_value=.26
ramp=sky.nodes.new('ShaderNodeValToRGB')
ramp.color_ramp.elements[0].color=(.96,.84,.699,1)
ramp.color_ramp.elements[1].color=(.128,.292,.55,1)
ramp.color_ramp.elements.new(.4).color=(.578,.745,.973,1)
sky.links.new(shift.outputs[0],ramp.inputs[0])
sky.links.new(ramp.outputs[0],sky.nodes.get('Background').inputs[0])
