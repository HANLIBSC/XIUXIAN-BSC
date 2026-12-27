import zipfile,struct,json,numpy as np
z=zipfile.ZipFile('dev/wings/batch.zip')
data=[]
for i in [3,11,19,9,17]:
 with z.open(z.namelist()[i]) as f:
  a=f.read(20);js=json.loads(f.read(struct.unpack('<I',a[12:16])[0]))
  f.read(8)
  v=js['bufferViews'][1];f.read(v['byteOffset'])
  p=np.frombuffer(f.read(v['byteLength']),dtype='<f4').reshape((-1,3))
  arr=np.full((54,42),-2.)
  x=(p[:,0]*27+21).astype('int');y=(26.5-p[:,1]*27).astype('int')
  np.maximum.at(arr,(np.clip(y,0,53),np.clip(x,0,41)),p[:,2])
  text='  .:-=+*#%@'
  data.append([''.join(text[int(np.clip((a+.21)*21,0,10))]for a in row)for row in arr])
for row in zip(*data):print(' '.join(row))
