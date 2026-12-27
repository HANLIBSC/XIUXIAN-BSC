"""Generate a seamless relief data field from numeric strata, faults and erosion. No external inputs."""
import numpy as n,struct,zlib
from pathlib import Path
N=1024
rng=n.random.default_rng(76231)
v,u=n.mgrid[0:N,0:N].astype('f')/N
def noise(a,b,x=u,y=v):
 h=rng.standard_normal((b,a)).astype('f')
 ix=n.floor(x*a).astype('i');iy=n.floor(y*b).astype('i')
 fx=x*a-ix;fy=y*b-iy
 fx=fx*fx*(3-2*fx);fy=fy*fy*(3-2*fy)
 def row(i):return (1-fx)*h[i%b,ix%a]+fx*h[i%b,(ix+1)%a]
 return row(iy)*(1-fy)+row(iy+1)*fy
def fb(x,y,a,b,m,r=.52):
 return sum(noise(a*2**i,b*2**i,x,y)*r**i for i in range(m))
def ridged(x,y,a,b,count):
 return sum((.56-n.abs(noise(a*2**i,b*2**i,x,y)))*.534**i for i in range(count))
w=.017*fb(u,v,4,4,7)
x=u+.021*noise(4,3)+.003*noise(19,11)+.00087*noise(63,52)+w*.24
y=v+u*.0+w+.028*noise(3,3)
q=fb(x,y,7,4,7,.59)
cracks=n.abs(noise(11,3,x,y))
cut=n.abs(noise(6,8,x,y))
layers=ridged(x,y,13,6,6)
h=.66*q+.42*fb(x,y,21,8,5,.56)+.39*layers+.16*fb(x,y,83,57,4,.68)+.048*noise(578,474)
h+=.61*n.tanh(noise(7,3,x,y)*6.7)+.295*n.tanh(noise(6,9,x,y)*7.3)-.47*n.exp(-cracks*11)-.34*n.exp(-cut*16)
dx=(n.roll(h,1,axis=1)-n.roll(h,-1,axis=1))*2.4
dy=(n.roll(h,1,axis=0)-n.roll(h,-1,axis=0))*2.4
k=n.sqrt(1+dx*dx+dy*dy)
cavities=sum(n.maximum(0,(n.roll(h,i,axis=j)-h))*.6/(.5+abs(i)**.45)for i in (-18,-6,-2,2,6,18)for j in (0,1))
c=.604+.13*h+.1*noise(185,121)-.224*cavities+.092*layers+.038*noise(785,815)
fog=fb(u,v,4,4,7,.55)*.178+.5
channels=n.stack([dx/k*.5+.5,dy/k*.5+.5,c,fog],axis=2)
a=n.clip(n.round(channels*255),0,255).astype('uint8')
def block(code,data):
 return struct.pack('>I',len(data))+code+data+struct.pack('>I',zlib.crc32(code+data))
Path(__file__).with_name('basalt.png').write_bytes(bytes.fromhex('89504e470d0a1a0a')+block(b'IHDR',struct.pack('>2I5B',N,N,8,6,0,0,0))+block(b'IDAT',zlib.compress(b''.join(bytes([0])+row.tobytes() for row in a),7))+block(b'IEND',b''))

