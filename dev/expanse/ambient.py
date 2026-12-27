"""Run in Blender. Sample cosine-weighted visibility at welded vertex normals.
Binary input is positions, normals and uint32 triangles, in glTF Y-up space.
No overhead lights are baked into the albedo."""
import sys, math, array
from mathutils import Vector
from mathutils.bvhtree import BVHTree
filename, count, faces = sys.argv[-3:]
count = int(count)
def read3(t, size):
    a = array.array(t)
    a.fromfile(stream, size * 3)
    return list(zip(a[::3], a[1::3], a[2::3]))
with open(filename, 'rb') as stream:
    points = read3('f',count)
    norms = read3('f',count)
    indices = read3('I', int(faces))
tree=BVHTree.FromPolygons(points, indices, all_triangles=True)
dirs=[]
for i in range(96):
    y=1-(2*i+1)/96
    r=math.sqrt(1-y*y)
    dirs.append(Vector((r*math.cos(i*2.399963),y,r*math.sin(i*2.399963))))
values=bytearray()
for p,n in zip(points,norms):
    N=Vector(n)
    v=Vector(p)+N*.00036
    total=visible=0
    for d in dirs:
        w=N.dot(d)
        if w<.01:continue
        total+=w
        length=tree.ray_cast(v,d,.32)[3]
        visible+=w*(1 if length is None else min(1,.07+length*3.3))
    values.append(round(255*(.18+.82*(visible/max(.01,total))**1.42)))
with open(filename+'.ao','wb') as out:
    out.write(values)
