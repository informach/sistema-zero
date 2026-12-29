"""Biblioteca autoral de cenários e objetos flat. Sem imagens raster ou filtros."""
from pathlib import Path
import json
HERE=Path(__file__).resolve().parent

def path(d,fill,stroke=None,sw=3,**attrs):
 a={'d':d,'fill':fill,**attrs}
 if stroke:a.update(stroke=stroke,**{'stroke-width':sw,'stroke-linecap':'round','stroke-linejoin':'round'})
 return '<path '+' '.join(f'{k}="{v}"' for k,v in a.items())+'/>'
def rect(x,y,w,h,fill,r=0,**attrs):return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{fill}" '+ ' '.join(f'{k}="{v}"' for k,v in attrs.items())+'/>'
def circle(x,y,r,fill,**attrs):return f'<circle cx="{x}" cy="{y}" r="{r}" fill="{fill}" '+ ' '.join(f'{k}="{v}"' for k,v in attrs.items())+'/>'
def text(x,y,label,size=28,color='#173d4e',weight=800,anchor='start'):
 return f'<text x="{x}" y="{y}" fill="{color}" font-size="{size}" font-weight="{weight}" text-anchor="{anchor}" font-family="Nunito,system-ui,sans-serif">{label}</text>'
def leaf(x,y,scale=1,flip=False,color='#519787'):
 return f'<g transform="translate({x} {y}) scale({-scale if flip else scale} {scale})">'+path('M0 0C-40-5-57-37-50-64C-15-61 7-35 0 0Z',color)+path('M-1-3L-33-44','none','#31796d',2)+'</g>'
def plant(x,y,s=1,pot='#eaad83'):
 o=f'<g transform="translate({x} {y}) scale({s})">'+path('M-31-4H31L23 55Q0 67-23 55Z',pot)+rect(-35,-8,70,15,pot,6)
 o+=path('M0-8V-122M-2-47L-35-81M1-71L33-107','none','#31796d',5)
 o+=leaf(-2,-41,.8)+leaf(1,-72,.85,True)+leaf(-33,-78,.65)+leaf(31,-104,.7,True)+leaf(0,-108,.6)
 return o+'</g>'

def key():
 # Dente característico repete o contorno que está indicado na fechadura.
 s=circle(0,0,39,'#fff1b8',stroke='#d69031',**{'stroke-width':4})+circle(0,0,23,'#fff9e5',stroke='#edba5b',**{'stroke-width':3})
 s+=path('M34-10H125Q135-10 135 0V25H119V11H106V25H91V10H34Z','#efb94f','#bc7b2d',2.6)
 s+=path('M43-5H123','none','#fff1b8',3)+path('M-11-8Q0-19 11-8Q4 3 0 8Q-4 3-11-8Z','#4a8d7e')
 return s

def door(teen=False):
 if teen:
  s=path('M780 738V330Q780 292 820 292H1064Q1104 292 1104 330V738Z','#213e63')
  s+=rect(795,306,294,422,'#6486bf',16)+rect(809,320,266,394,'#19354d',9)
  s+=path('M805 338V350M805 380V680M1090 338V350M1090 380V680','none','#8cd9da',5)
  s+='<g data-scene-part="door" transform="translate(827 362)">'+rect(0,0,206,336,'#80b5cb',6)+rect(15,18,176,97,'#cae4ea',7)
  s+=text(103,68,'ACESSO',22,'#24435f',800,'middle')+rect(50,78,106,12,'#9ac8d7',5)+path('M25 160H181M25 195H125M25 230H181M25 266H125','none','#5d96b3',4)+circle(165,186,14,'#213e63')+'</g>'
  s+=path('M733 738H1150L1196 785H690Z','#c3d2e5')+path('M690 785H1196V809H690Z','#9eb4ce')
  return s
 # Arco, alvenaria, painéis e vegetação são peças separadas, sem textura raster.
 s=path('M783 750V350C783 241 1091 241 1091 350V750Z','#477e74')
 s+=path('M802 750V351C802 268 1072 268 1072 351V750Z','#a4c2a9')
 s+=path('M820 750V354C820 290 1054 290 1054 354V750Z','#285a59')
 s+=path('M829 355C829 307 1045 307 1045 355Z','#edc88c')
 s+=path('M930 317V353M885 323L891 354M974 322L969 354','none','#c5a36b',3)
 s+=rect(827,362,206,336,'#d7e4bc',5)
 s+='<g data-scene-part="door" transform="translate(827 362)">'+rect(0,0,206,336,'#e89b73',6)
 s+=rect(18,17,170,115,'#f6c7a0',11)+rect(24,23,158,103,'#9cbdb3',7)
 s+=path('M103 27V122M28 75H178','none','#f9d4ad',7)
 s+=rect(21,155,164,157,'#d78361',8)+rect(27,162,152,143,'#e7a47b',5)
 s+=path('M43 177V288M163 177V288','none','#f5c49b',2)
 s+=circle(165,186,20,'#bd7b40')+circle(165,186,12,'#ffe5a2')+circle(165,186,5,'#805a3d')
 s+=path('M11 142H195','none','#c47d56',3)+'</g>'
 s+=rect(765,739,344,24,'#c8ab87',9)+rect(744,762,384,24,'#e4c8a4',8)
 s+=path('M792 505C760 470 788 435 772 401C753 365 788 340 800 311','none','#537e5f',6)
 for x,y,f in [(778,457,False),(774,409,True),(783,356,False),(805,309,True),(1068,452,True),(1081,399,False)]:s+=leaf(x,y,.44,f,'#74a179')
 return s

def background(kind):
 if kind=='infantil':
  s=rect(0,0,1920,1080,'#f8edd6')+rect(60,195,1800,622,'#d9ebe7',42)
  s+=circle(1130,275,71,'#fff3c4')+circle(1130,275,98,'none',stroke='#e9ddba',**{'stroke-width':2})
  s+=path('M60 641Q350 501 680 640Q1090 490 1515 617Q1740 540 1860 617V817H60Z','#c4dcca')
  s+=path('M60 733Q361 621 720 735Q1150 634 1490 697Q1700 655 1860 718V844H60Z','#aacdb7')
  s+=path('M0 850Q610 792 1050 826Q1450 793 1920 849V1080H0Z','#eee0c8')
  s+=path('M751 790Q986 813 1227 878H670Z','#dfc9a7')
  s+=plant(153,754,1.05)+plant(1765,744,1.35,'#d58d67')
  s+=path('M330 798Q460 766 576 797M1238 817Q1370 788 1500 817','none','#d0ba98',3)
  for x,y in [(338,697),(1260,702),(1426,737),(1670,624)]:
   s+=path(f'M{x} {y+24}V{y-10}','none','#6b9470',3)+circle(x,y,8,'#f3bc60')+circle(x-8,y-4,6,'#f7d696')+circle(x+8,y-4,6,'#f7d696')
  s+=path('M1180 394q34-23 67 0M1235 414q25-17 48 0','none','#86aaa3',3)
  return s
 if kind=='juvenil':
  s=rect(0,0,1920,1080,'#e8eff8')+rect(70,190,1780,650,'#d9e5f2',28)
  s+=rect(105,225,630,260,'#f1f5fc',18)+path('M145 435L250 365L352 406L464 299L655 329','none','#94b2cc',4)
  for x,y in [(145,435),(250,365),(352,406),(464,299),(655,329)]:s+=circle(x,y,7,'#6485a8')
  s+=rect(1195,230,590,245,'#f4f7fc',20)+rect(1230,265,210,19,'#c8d7e9',8)+rect(1230,303,125,15,'#d6e3ef',7)
  for i in range(4):s+=rect(1250+i*125,348,86,77,['#b6d2da','#d3c1e1','#f0d09f','#bad6ca'][i],12)
  s+=path('M0 852H1920V1080H0Z','#cad8e7')+path('M350 1080L700 852M1520 1080L1170 852','none','#bdcddd',2)
  s+=plant(1760,788,.8,'#a1b9cc')
  return s
 s=rect(0,0,1920,1080,'#f1f1e9')+rect(100,190,1720,650,'#e6ebe5',25)
 s+=rect(1235,240,470,270,'#f9fbf7',8)
 s+=path('M1244 432Q1370 338 1474 416Q1590 326 1696 405V501H1244Z','#c4d5c9')
 s+=path('M1470 246V502M1241 385H1698','none','#d1dcd4',8)
 s+=path('M0 851H1920V1080H0Z','#dce1d8')+plant(1740,792,1,'#ceb99d')
 s+=rect(150,380,170,18,'#b1bdaf',6)+rect(155,324,30,56,'#a6b9be',3)+rect(191,303,30,77,'#c3a58c',3)+rect(227,332,37,48,'#d4b889',3)
 return s

def form():
 s=rect(610,291,690,439,'#becabf',26)+rect(596,276,690,439,'#fffdf7',24)
 s+=rect(596,276,690,79,'#254c57',24)+rect(596,320,690,35,'#254c57')
 s+=circle(628,315,8,'#e3b767')+text(656,327,'REGRA DE ENVIO · EXEMPLO',27,'#f8f5e9')
 s+=text(639,407,'Nome do projeto',30)+text(639,439,'Campo obrigatório',22,'#607b80',600)
 s+=rect(637,460,608,90,'#eff4ed',12,stroke='#c1d0c4',**{'stroke-width':2})
 s+='<g data-scene-part="entry" opacity="0">'+text(660,515,'Jardim de ideias',32,'#244e59',700)+'</g>'
 s+=rect(637,594,330,64,'#386e65',14)+text(802,637,'VERIFICAR',25,'#fff9e9',800,'middle')
 s+='<g data-scene-part="check" opacity="0">'+circle(1151,622,40,'#d7eadb')+path('M1129 622L1146 638L1175 605','none','#35715e',7)+'</g>'
 return s

def scene(kind):
 s=background(kind)
 if kind=='adulto':return s+form()
 s+=door(kind=='juvenil')
 s+='<g data-scene-part="key" transform="translate(540 555)">'+key()+'</g>'
 if kind=='infantil':s+=rect(409,656,280,16,'#c7a982',7)+path('M434 671V774M663 671V774','none','#b09370',15)+plant(449,647,.36,'#dfab80')
 else:s+=rect(431,665,240,24,'#7f9eba',8)+path('M448 689V778M654 689V778','none','#6a88a4',12)
 return s

def discovery_map():
 s=rect(0,0,960,620,'#e5f2ef',26)
 s+=path('M110 178Q179 84 297 144Q401 51 513 121Q637 91 698 203Q854 245 791 386Q820 495 643 476Q519 557 395 483Q221 540 163 419Q53 348 110 178Z','#bfd7ab')
 s+=path('M165 185Q268 139 315 199Q384 110 480 166Q614 135 678 231Q762 265 732 363Q755 435 639 428Q511 501 401 433Q268 476 216 391Q125 336 165 185Z','#dae5bd')
 s+=path('M247 377C350 411 367 286 479 327S564 232 678 247','none','#f6f0da',24)
 s+=path('M247 377C350 411 367 286 479 327S564 232 678 247','none','#b9a278',3,**{'stroke-dasharray':'10 14'})
 s+=circle(247,377,22,'#e6926f')+circle(479,327,22,'#f3bd60')+circle(678,247,22,'#417c75')
 s+=plant(310,300,.8,'#bb9a6d')+plant(602,407,1.1,'#bb9a6d')
 s+=path('M435 196L480 150L525 196V246H435Z','#f6cf91')+path('M424 196L480 139L536 196Z','#ce8465')+rect(467,211,26,35,'#6b9883',4)
 s+=text(70,77,'MAPA DE DESCOBERTAS',28)+text(70,568,'Observar · prever · verificar',25,'#557a72',700)
 return s

ASSETS=[('porta-do-jardim','Porta do jardim','Arco, painéis, vidraça, alvenaria, folhas e degraus.',(0,0,1920,1080),scene('infantil')),
 ('chave-botanica','Chave botânica','Argola, detalhe de folha, haste e dentes independentes.',(-65,-80,255,195),key()),
 ('mapa-descobertas','Mapa de descobertas','Ilha, caminho, marcos e vegetação em planos flat.',(0,0,960,620),discovery_map()),
 ('portal-do-projeto','Portal do projeto','Bancada e cenário de investigação com entrada controlada.',(0,0,1920,1080),scene('juvenil')),
 ('regra-de-envio','Regra de envio','Formulário fictício com campo, verificação e consequência.',(0,0,1920,1080),scene('adulto'))]

if __name__=='__main__':
 dest=HERE/'ilustracoes';dest.mkdir(exist_ok=True);records=[]
 for id,title,desc,box,body in ASSETS:
  svg=f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{" ".join(map(str,box))}" role="img" aria-labelledby="{id}-titulo"><title id="{id}-titulo">{title}</title><desc>{desc}</desc>{body}</svg>'
  (dest/f'{id}.svg').write_text(svg+'\n',encoding='utf-8')
  records.append({'id':id,'title':title,'description':desc,'path':f'art/aulas/flat-2d/ilustracoes/{id}.svg','raster':False,'status':'cenario-flat'})
 (HERE/'ilustracoes.json').write_text(json.dumps(records,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
 print('5 ilustrações vetoriais: cenários, chave e mapa.')
