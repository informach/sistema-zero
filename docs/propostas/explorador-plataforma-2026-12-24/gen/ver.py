import sys
from PIL import Image
D=__import__('os').path.dirname(__import__('os').path.dirname(__import__('os').path.abspath(__file__)))+'/'
n=sys.argv[2:];ims=[Image.open(D+'shots/'+x+'.png').convert('RGB') for x in n]
ims=[i.resize((int(i.width*float(sys.argv[1])),int(i.height*float(sys.argv[1]))),Image.LANCZOS) for i in ims]
W=sum(i.width+10 for i in ims);H=max(i.height for i in ims);o=Image.new('RGB',(W,H),'#222');x=0
for i in ims:o.paste(i,(x,0));x+=i.width+10
o.save(D+'ver.png');print(o.size)
