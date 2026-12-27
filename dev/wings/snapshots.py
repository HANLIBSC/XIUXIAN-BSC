from pathlib import Path
from shutil import copy2
from zipfile import ZipFile,ZIP_STORED
here=Path('dev/wings');out=here/'release'/'内廷实机'
out.mkdir(exist_ok=True)
screens=[('movie/gate0','御剑临门'),('door_0_7','登阶开门'),('gallery','天宫殿录')]
for i,(name,npc,trial,cam) in enumerate(zip(
 ['太微正殿','玉简阁','抱朴丹殿','听雪剑堂','望舒台','沧渊水殿'],
 ['太微帝君','沈见微','容青禾','燕行霜','许照夜','敖清漪'],
 ['九灯归明','残简复文','百草合方','四方接剑','三轮同辉','曲渠引泉'],
 [11,9,8,7,6,10])):
 screens += [(f'inner_{i}_{cam}',name),(f'movie/visit{i}','拜访'+npc),(f'movie/audience{i}',trial)]
screens += [('previewSeal','师门授印'),('inner_0_6_9_.26','侧廊'),('inner_5_4_-3_-.4','水殿'),('outside','步出正门'),('rise_0_979_-.472','凌空俯瞰'),('rise_0_907699_.48','天外星空')]
with ZipFile(out.parent/'内廷实机.zip','w',compression=ZIP_STORED) as z:
 for i,(src,dst) in enumerate(screens):
  image=out/(str(i+1).zfill(2)+'-'+dst+'.png')
  copy2(here/(src+'.png'),image)
  z.write(image,image.name)
with ZipFile(out.parent/'内廷实机.zip')as z:
 assert not z.testzip()
 print('Verified',len(z.namelist()))

