from pathlib import Path
import zipfile,json
here=Path('dev/wings')
out=here/'release'
def pack(name,entries,method):
 with zipfile.ZipFile(out/name,'w',compression=method,compresslevel=2 if method else None) as z:
  for src,dst in entries:z.write(src,dst)
 with zipfile.ZipFile(out/name) as z:
  assert not z.testzip()
  print('Verified',name,len(z.namelist()),(out/name).stat().st_size,flush=True)
parts=[(here/(item['name']+'.glb'),item['cn']+'-'+item['name']+'.glb') for item in json.loads((here/'request.json').read_text())]
assert len(parts)==12
pack('天宫内廷-Meshy原模.zip',parts,zipfile.ZIP_STORED)
names=['太微正殿','玉简阁','抱朴丹殿','听雪剑堂','望舒台','沧渊水殿']
assets=[(here.parent/'inner'/(a+'.glb'),'殿堂/'+names[i]+'.glb') for i,a in enumerate(['GoldenHall','Archives','AlchemyHall','SwordHall','Observatory','DragonPalace'])]
assets+=[(g,'人物/'+g.name) for g in (here.parent/'walk').glob('*.glb')]
assert len(assets)==13
assets+=[(here.parent/'inner'/'README.md','内景说明.md')]
pack('天宫内廷动画模型.zip',assets,zipfile.ZIP_DEFLATED)

