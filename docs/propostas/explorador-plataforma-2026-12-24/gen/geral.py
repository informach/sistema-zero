import json,sys
from PIL import Image,ImageDraw,ImageFont
R='../';c=json.load(open(R+'project/canvas.json',encoding='utf-8'));S=.16
def f(s):return ImageFont.truetype('C:/Windows/Fonts/arialbd.ttf',max(4,int(s*S)))
import textwrap
ims=[]
for pg in sys.argv[1:]:
    b={k:v for k,v in c['boards'].items() if v['page']==pg};n={k:v for k,v in c['notes'].items() if v['page']==pg}
    W=max(v['x']+v['w'] for v in b.values())+100;Hh=max(v['y']+v['h'] for v in b.values())+900
    im=Image.new('RGB',(int((W+100)*S),int((Hh+400)*S)),'#eee');d=ImageDraw.Draw(im);o=lambda v:int(v*S)
    for k,v in b.items():
        a=Image.open(R+'shots/'+k.replace('.dc.html','.png')).convert('RGB').resize((o(v['w']),o(v['h'])));im.paste(a,(o(v['x']+100),o(v['y']+400)))
    for k,v in n.items():
        x,y=o(v['x']+100),o(v['y']+400)
        if v.get('kind'):d.text((x,y),v['text'],font=f(72),fill='#111')
        else:
            fs=v['size'];cp=int((v['w']-48)/(fs*.52));L=[l for q in v['text'].split('\n') for l in (textwrap.wrap(q,cp) or [''])]
            d.rectangle([x,y,x+o(v['w']),y+o(len(L)*fs*1.45+48)],fill='#ffd9a8')
            for i,l in enumerate(L):d.text((x+4,y+4+int(i*fs*1.45*S)),l,font=f(fs),fill='#333')
    ims.append(im)
W=sum(i.width+20 for i in ims);H=max(i.height for i in ims);t=Image.new('RGB',(W,H),'#222');x=0
for i in ims:t.paste(i,(x,0));x+=i.width+20
t.save(R+'geral.png');print(t.size)
