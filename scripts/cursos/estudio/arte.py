"""Peças vetoriais para os pilotos. Converte as legendas de arte em contornos Nunito."""
from pathlib import Path
from math import sin,cos,pi
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.roundingPen import RoundingPen
root=Path(__file__).resolve().parents[3]
font=TTFont(root/'docs/aulas-interativas-tecnico/educacao-financeira/_producao/fontes/Nunito-Bold.ttf')
gs=font.getGlyphSet()
out=root/'art/aulas/estudio'
out.mkdir(parents=True,exist_ok=True)
ink='#14284b'; blue='#1b5cf3';green='#0b7a54';white='#ffffff';gold='#ffbd3d';pink='#ef5a87'
def path(d,c):return f'<path d="{d}" fill="{c}"/>'
def line(d,c,w):return f'<path d="{d}" stroke="{c}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round" fill="none"/>'
def dot(x,y,r,c):return f'<circle cx="{x}" cy="{y}" r="{r}" fill="{c}"/>'
def box(x,y,w,h,r,c):return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{c}"/>'
def group(s,t):return f'<g transform="{t}">{s}</g>'
def label(t,x,y,size,c=ink,maxw=1200):
 names=[font.getBestCmap()[ord(a)] for a in t]
 widths=[gs[n].width for n in names]
 f=min(size/font['head'].unitsPerEm,maxw/sum(widths))
 x-=sum(widths)*f/2
 pen=SVGPathPen(gs)
 for name,w in zip(names,widths):
  gs[name].draw(TransformPen(RoundingPen(pen),(f,0,0,-f,x,y)))
  x+=w*f
 return path(pen.getCommands(),c)
def piece(name,s,w=1920,h=1080):
 (out/(name+'.svg')).write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}">'+s+'</svg>',encoding='utf8')
# Peças parametrizadas na aba Modelos do Estúdio.
base=box(0,0,1060,198,32,white)+line('M50 54H1010',ink,6)
for i in range(11):
 x=50+i*96
 base+=line(f'M{x} 33V76',ink,6)+dot(x,54,11,blue)+label(str(i),x,157,66,ink,85)
piece('reta-zero-dez',base,1060,198)
for name,fill in [('reservado',blue),('disponivel',green)]:
 s=box(0,4,89,152,16,ink)+box(0,0,89,145,16,fill)
 if name=='reservado':
  for i in range(4):s+=line(f'M21 {38+27*i}l46 -16',white,6)
 else:s+=dot(44,72,23,white)+dot(44,72,13,fill)
 piece('bloco-'+name,s,89,156)
s=box(0,52,336,266,36,white)+box(647,0,328,202,28,'#d9f7eb')+box(647,290,328,202,28,'#ffe4ca')
for y,col,text in [(94,green,'Sim'),(381,'#ac4e27','Não')]:
 s+=line(f'M336 181H420V{y}H615M586 {y-22}L615 {y}L586 {y+22}',col,10)+label(text,532,y-32,62,col,148)
piece('teste-condicao',s,1000,495)
def star(x,y,r,col):
 return path('M'+' '.join(f'{x+sin(i*pi/5)*r*(1 if i%2==0 else .49):.1f},{y-cos(i*pi/5)*r*(1 if i%2==0 else .49):.1f}' for i in range(10))+'Z',col)
def flower(p):
 return ''.join(group(dot(0,-39,25,p),f'rotate({i*45})') for i in range(8))+dot(0,0,32,'#ffdc58')+dot(-10,-4,4,ink)+dot(10,-4,4,ink)+line('M-8 8 Q0 16 8 8',ink,4)
def bee():
 return line('M-27 -31 Q-42 -70 -59 -61 M-8 -32 Q-8 -67 -25 -72',ink,5)+dot(-58,-60,6,ink)+dot(-25,-72,6,ink)+dot(32,-35,26,'#8bdcf7')+dot(4,-42,23,'#baefff')+path('M42 0L74 12 40 23Z',ink)+box(-58,-28,116,82,39,ink)+box(-53,-24,60,74,30,'#ffce3e')+path('M14 -24Q34 14 15 50H31Q52 16 30 -24Z',gold)+dot(-33,4,6,ink)+dot(-15,3,6,ink)+line('M-34 21Q-25 31 -16 20',ink,4)+dot(-43,18,5,pink)
for n,a in [('flor',flower(pink)),('abelha',bee()),('lua',path('M22-65A66 66 0 1 0 67 29Q-16 39 22-65',gold)+dot(-25,16,5,ink)+line('M-12 30Q-3 40 6 30',ink,4)),('estrela',star(0,0,74,'#ffbb26')+dot(-12,-4,5,ink)+dot(12,-4,5,ink)+line('M-8 12Q0 20 8 12',ink,4))]:
 piece(n,group(a,'translate(80 80)'),160,160)
for night in (False,True):
 sky='#183765' if night else '#c8eeff'
 s=box(0,0,1920,1080,0,sky)
 if night:
  s+=''.join(star(30+(i*281)%1880,22+(i*73)%610,5+i%4*3,'#d7eeff') for i in range(48))
 else:
  s+=dot(1655,150,93,'#ffe38a')+dot(1655,150,74,'#ffcf55')
  for x,y in [(335,112),(1180,158),(1450,241)]:
   s+=dot(x,y,38,white)+dot(x+62,y-25,58,white)+dot(x+123,y,38,white)+box(x,y,130,38,2,white)
 s+=path('M0 700Q400 465 992 715T1920 630V1080H0Z','#327783' if night else '#86d1ad')
 s+=path('M0 815Q530 595 1120 815T1920 770V1080H0Z','#245d66' if night else '#5eb995')
 s+=path('M0 930Q900 772 1920 910V1080H0Z','#164654' if night else '#349778')
 for x in [34,128,225,1700,1780,1880]:
  s+=group(flower('#9d97ea' if night else '#ff936a'),f'translate({x} {955+x%80}) scale(.56)')
 s+=line('M370 199Q960 294 1550 199','#8d6146' if not night else '#ffdb99',11)
 for i in range(6):
  x=495+i*186
  s+=line(f'M{x} {215+int(30*sin(i*pi/5))}V310','#ad805c',7)+box(x-12,206+int(30*sin(i*pi/5)),24,56,8,gold)
  s+=box(x-84,301,168,185,40,'#164775' if night else '#80bfd2')+box(x-84,291,168,185,40,white if i<4 else ('#365985' if night else '#f0faff'))
 piece('ceu' if night else 'jardim',s)
piece('vazio',''.join(line(f'M{80+63*cos(a):.2f} {80+63*sin(a):.2f}L{80+63*cos(a+.16):.2f} {80+63*sin(a+.16):.2f}','#69a4c3',9) for a in [i*pi/8 for i in range(16)]),160,160)
piece('arco',line('M10 12Q165 138 320 12','#ff9f26',16),330,100)
# Interior, janela e plantas.
s=box(0,0,1920,1080,0,'#faf3e8')+box(0,845,1920,235,0,'#e9c49e')+box(0,818,1920,28,0,white)
s+=box(117,150,430,504,26,'#e0c7b5')+box(137,170,390,464,14,'#95d3ed')+dot(411,279,65,'#ffe4a4')+path('M137 485Q252 320 527 474V634H137Z','#68ae9c')+box(319,157,20,485,0,white)+box(137,374,399,18,0,white)
s+=box(660,668,995,145,53,'#87b6bc')+box(672,540,960,211,65,'#a6d0d0')+box(706,706,904,78,35,'#6499a5')
for x in [700,1555]:s+=box(x,802,38,65,8,'#915940')
for i in range(7):s+=group(path('M0 0 Q-82-180 0-267Q75-103 0 0','#31866b' if i%2 else '#56ac88'),f'translate(1757 731) rotate({i*19-54})')
s+=path('M1670 700H1844L1812 870H1702Z','#c57950')+box(1656,689,202,32,14,'#dc9665')
piece('sala',s)
# Sala de brincadeiras com tapete, rodapé, janela e cortinas.
rug=box(0,0,1920,1080,0,'#fff2da')+box(0,608,1920,472,0,'#eac2a4')
for x in range(0,1920,160):
 rug+=box(x,0,66,609,0,'#ffebce')
for y in [695,790,910,1050]:rug+=line(f'M0 {y}H1920','#d9aa8b',5)
rug+=box(0,577,1920,39,0,'#fffef5')+box(0,612,1920,9,0,'#dec5ae')
rug+=box(264,650,1392,336,162,'#ce9278')+box(264,633,1392,336,162,'#5caeaa')+box(291,655,1338,291,142,'#9ce2d0')+box(309,671,1302,259,128,'#77cbbd')
rug+=box(623,41,674,246,36,'#e4b58a')+box(623,31,674,238,36,white)+box(642,50,636,200,20,'#adecff')+dot(1157,125,52,'#ffcf54')+path('M643 218Q820 81 992 218Q1126 141 1276 206V250H643Z','#65ba88')+box(951,50,18,204,0,white)
for x in [595,1229]:rug+=path(f'M{x} 26h97l-16 174 26 83h-122l29-83z','#fa896f')+box(x+7,183,77,26,11,'#dc4c54')
piece('tapete',rug)
piece('mesa-brincar',box(363,531,1194,69,29,'#b86d43')+box(356,503,1208,60,29,'#ffa85e')+box(392,510,1123,13,6,'#ffd286')+box(426,596,75,116,14,'#b86d43')+box(1418,596,75,116,14,'#b86d43'),1920,720)
chair=box(23,6,154,158,34,'#246883')+box(32,13,136,117,27,'#5aadd0')+box(74,37,52,18,9,'#fff2da')
for x in (13,144):chair+=box(x,157,36,96,13,'#286982')+box(x+7,168,23,76,9,'#459abb')
chair+=box(0,127,200,59,24,'#226687')+box(1,124,198,43,19,'#6fc9e2')
piece('cadeirinha',chair,200,258)
for n,fur,shade,scarf in [('canela','#c97945','#93442c','#1e65b3'),('mel','#f4b764','#bf6729','#dd4861'),('cacau','#965842','#633b33','#20a691'),('baunilha','#ffda96','#c88447','#7757bc')]:
 bear=''
 for x in (44,156):
  bear+=dot(x,42,35,shade)+dot(x,40,30,fur)+dot(x,41,19,'#ef9576')
 bear+=box(39,112,122,106,47,shade)+box(44,108,112,102,45,fur)+dot(100,169,37,'#ffe1b6')
 for x in (39,161):
  bear+=dot(x,159,24,shade)+dot(x,155,23,fur)+dot(x+(-1 if x>100 else 1)*12,201,33,shade)+dot(x+(-1 if x>100 else 1)*12,198,31,fur)+dot(x+(-1 if x>100 else 1)*12,202,17,'#ffca9c')
 bear+=path('M49 118Q102 150 151 118L140 153L114 159L138 184L110 179L93 153L58 146Z',scarf)
 bear+=box(22,19,156,117,54,shade)+box(22,13,156,117,54,fur)+dot(100,92,32,'#ffe4b8')
 for x in (67,133):
  bear+=dot(x,70,8,'#462937')+dot(x-2,67,2.5,white)+dot(x+(13 if x>100 else -13),87,8,'#f69172')
 bear+=path('M88 84Q100 77 112 84Q114 94 100 97Q86 94 88 84','#492d36')+line('M100 96V103M88 105Q94 111 100 103Q105 111 112 105','#592d38',3)
 piece('urso-'+n,bear,200,236)
piece('lugar',dot(80,80,76,'#ecfffc')+dot(80,80,64,'#379390')+dot(80,80,58,'#c5f4e6'),160,160)
for n,c in enumerate([pink,gold,blue]):piece('peca-'+str(n),dot(70,74,64,'#305a77')+dot(70,67,64,c)+star(70,67,36,white),140,140)
piece('realce',line('M14 53L2 25M47 37L44 4M81 52L98 25','#ff8c27',10),108,60)
piece('bancada',box(0,0,1920,1080,0,'#e9eef6')+box(0,854,1920,226,0,'#c0cce2')+box(0,850,1920,14,0,'#bcc8d8')+''.join(dot(x,y,3,'#bfcee2') for x in range(420,1520,48) for y in [112,160,774,822]))
def board(title):
 return box(0,14,1090,650,36,'#b4c2d5')+box(0,0,1090,650,36,white)+label(title,545,117,81,ink,957)
def card(name,title,lines):
 s=board(title)
 for i,t in enumerate(lines):
  y=165+i*int(445/len(lines));h=int(445/len(lines))-12
  s+=box(58,y,974,h,18,'#eaf1ff' if not i else '#f3f6fb')+label(t,545,y+h/2+19,min(68,h*.78),blue if not i else ink,900)
 piece(name,s,1090,670)
card('folha','Sistema Solar',['Preparar a capa','Listar os oito planetas','Buscar curiosidades','Montar o cartaz','Ensaiar a apresentação'])
piece('papel',box(0,0,1010,364,16,'#ffdf98')+line('M50 63H910M50 126H910M50 189H910M50 252H910M50 315H910','#e8c171',4),1010,364)
card('agenda','Quinta à noite',['Para amanhã','Trabalho de Ciências'])
card('caderno','Lição de matemática',['“Esse eu não aprendi.”'])
card('pergunta','Antes de concluir',['Onde ficou difícil?'])
card('plano','Como praticar?',['Observar','Experimentar','Planejar em família'])
card('fim','Para começar',['Escolha uma situação','Converse com seu filho'])
piece('ciclo',board('Treinar o pensamento'),1090,670)
for i,t in enumerate(['Escolher','Tentar','Observar','Ajustar']):
 piece('etapa'+str(i),box(0,0,452,166,28,[blue,green,'#7a489e','#c8246f'][i])+label(t,226,106,74,white,390),452,166)
s=board('A mesada')
for i in range(3):
 x=110+i*312
 s+=box(x,185,254,300,25,['#f8d9e7','#e5ebff','#d7f7ef'][i])+star(x+127,329,98,[pink,blue,green][i])+label(['Sábado','Figurinhas','Quarta'][i],x+127,565,57,ink,272)
piece('mesada',s,1090,670)
piece('troca',board('Mostra de fotos da Debinha')+box(85,189,300,238,15,'#abe4fd')+dot(309,255,33,gold)+path('M85 388L182 260L278 374L330 321L385 378V427H85Z',green)+box(704,259,315,173,17,ink)+box(741,195,241,101,10,'#cbd9f5')+box(760,372,205,98,6,'#a5c2ff')+dot(975,322,9,gold)+label('Foto',228,559,62)+label('Gráfica',858,559,62)+line('M433 347H654M600 302L654 347L600 392',blue,14),1090,670)
piece('recusa',line('M14 14L140 140M140 14L14 140','#db375e',21),154,154)
piece('moeda',dot(81,81,79,'#da8419')+dot(81,75,72,gold)+label('R$',81,97,62,'#6c3d07'),162,162)
piece('orcamento',board('A turma tem R$ 180')+box(59,185,972,115,12,'#e7eef8'),1090,670)
for key,w,c,title in [('reserva',216,green,'Reserva  R$ 40'),('aumento',297,green,'Reserva  R$ 55'),('impressao',483.3,blue,'Impressões  R$ 89,50')]:
 piece(key,box(0,0,w,115,7,c),w,115)
 piece(key+'-txt',label(title,250,64,54,c,490),500,92)
piece('realizador',box(0,0,1920,1080,0,'#f3f6fc')+box(0,900,1920,180,0,'#dae4f2')+box(510,230,900,534,44,white)+label('Organizar o mês',960,426,98,ink,800)+box(608,552,704,32,16,'#dae4f2')+box(608,552,425,32,16,green)+label('R$ 600 de R$ 1.000',960,678,56,green))
piece('incognita',label('?',64,82,80,ink),128,112)
piece('decisao',box(0,0,1024,98,30,ink)+label('Como pagar as impressões e expor as fotos?',512,65,44,white,965),1024,98)
def foto():
 return box(0,0,52,51,4,white)+box(4,4,44,37,2,'#c0eff9')+dot(36,13,6,gold)+path('M4 40L17 20L30 34L40 25L48 34V41H4Z','#25937c')
s=''
for i in range(2):
 a=box(0,0,465,140,22,'#eaf1fa')
 if not i:a+=box(20,16,170,108,6,'#b7773c')+box(27,23,156,94,3,'#e6bc87')
 else:a+=line('M15 27Q103 64 193 27','#54647f',4)
 for j in range(2):
  x=42+j*74
  a+=group(foto(),f'translate({x} 45) rotate({-8 if not j else 7} 26 26)')
  if i:a+=box(x+21,36,10,21,2,'#c9964e')
 a+=label(['Painel','Varal'][i],320,58,43,ink)+label(['R$ 50','R$ 32'][i],320,114,54,blue)
 s+=group(a,f'translate({i*500} 0)')
piece('opcoes-fotos',s,966,142)
for name,txt in [('saldo-inicial','Para gastar agora   R$ 180 − R$ 40 = R$ 140'),('saldo-fotos','Para o suporte   R$ 140 − R$ 89,50 = ?'),('saldo-revisto','Para o suporte   R$ 125 − R$ 89,50 = ?')]:
 piece(name,label(txt,490,48,46,ink,963),980,65)
piece('opcoes',box(0,0,966,116,16,'#eef3fa')+label('Painel  R$ 50     •     Varal  R$ 32',483,77,59,ink,910),966,116)
