"""Objetos da casa e do estudo. Silhuetas em camadas, texto de apoio em curvas."""
from arte import box,dot,line,path,star,label,piece,group,ink,green,white,pink,blue,gold,root
from math import sin,cos,pi
import xml.etree.ElementTree as ET
wood='#a55c40'
maple='#e6aa71'
paper='#fffaf2'
teal='#177e80'
def oval(x,y,a,b,c):
 return f'<ellipse cx="{x}" cy="{y}" rx="{a}" ry="{b}" fill="{c}"/>'
def panel(c=paper):
 return box(0,12,1090,650,38,'#ceab91')+box(0,0,1090,650,38,c)
def dish(x,y,k):
 s=oval(0,11,92,20,'#92b9c2')+oval(0,0,100,21,white)+oval(0,0,85,15,'#72b3bf')+oval(0,1,80,12,'#eaf9fb')
 return group(s,f'translate({x} {y}) scale({k})')
def stars():
 return ''.join(star((i*137)%970+54,38+(i*59)%510,3+i%6,'#ddf3ff') for i in range(31))
def book(color):
 return box(0,14,218,254,16,'#233854')+box(0,7,218,250,13,paper)+box(0,0,218,244,15,color)+box(20,0,12,244,2,ink)+box(60,64,132,77,6,white)+line('M82 90H170M82 114H141','#93b8c4',7)
def pencil():
 return path('M0 0H148L190 15L148 30H0Z','#ffbd40')+path('M148 0L190 15L148 30Z','#ffe4a6')+path('M178 10L190 15L178 20Z',ink)+box(-22,0,33,30,5,'#e77766')+box(10,0,15,30,0,'#b0c1cc')+line('M30 8H139','#ffdd80',5)
# Jantar à noite. A mesa e o personagem são peças independentes.
s=panel('#ffd9aa')+box(644,44,368,364,16,'#af724e')+box(657,56,342,336,9,'#213962')+dot(918,124,44,'#ffe9b9')+dot(932,113,41,'#213962')
s+=box(814,55,17,333,0,'#fff9ea')+box(657,222,342,15,0,'#fff9ea')
for i in range(9):
 x=660+i*37;y=285+(i*37)%45
 s+=box(x,y,36,387-y,2,'#14294a')+box(x+6,y+11,9,12,2,'#ffd670')
s+=line('M216 2V101',wood,10)+dot(216,149,34,'#fff5bd')+path('M120 149Q142 75 216 78Q290 75 312 149Z',teal)+box(25,337,276,15,6,wood)
for x,h in [(72,68),(145,99),(217,52)]:
 s+=box(x,337-h,54,h,10,'#fff1db')+box(x-2,332-h,58,14,4,wood)+box(x+10,350-h,34,h-29,5,'#cb834a')
s+=box(91,396,224,183,37,'#bf7654')+box(111,422,184,122,22,'#e9a56e')
piece('cozinha',s,1090,670)
# Mantém rosto, óculos e camisa do Júlio. Dobra os dois cotovelos e apoia a louça nos dois punhos.
def torso():
 xml=(root/'art/aulas/flat-2d/prototipos/julio.svg').read_text(encoding='utf8')
 body=ET.fromstring(xml[xml.index('<g id="julio-corpo"'):xml.rindex('</svg>')])
 for child in list(body):
  role=child.get('data-part','')
  if role.startswith('coxa') or child.tag=='ellipse':body.remove(child)
 for el in body.iter():
  role=el.get('data-part','')
  if role.startswith('antebraco-'):el.set('transform','translate(0 89) rotate('+('107' if role.endswith('d') else '-107')+')')
  if role.startswith('mao-'):
   for hand in list(el):el.remove(hand)
  for child in list(el):
   if child.get('style')=='display:none':el.remove(child)
  for attr in list(el.attrib):
   if attr.startswith('data-') or (attr=='id' and el.tag!='clipPath'):el.attrib.pop(attr)
 a=ET.tostring(body,encoding='unicode').replace('julio-olho','louca-olho')
 a+=dish(240,320,.81)+dish(240,308,.82)+dish(240,296,.84)
 for x in (186,294):
  a+=oval(x,327,22,12,'#edb38b')+line(f'M{x-9} 327h16','#c08258',2)
 return a
piece('julio-louca',torso(),480,465)
s=box(0,0,1090,110,16,'#f2c38e')+box(0,91,1090,40,13,wood)+box(60,130,44,86,4,wood)+box(985,130,44,86,4,wood)
s+=box(96,16,294,60,28,'#bf7961')+dish(242,37,1.06)+box(444,22,273,47,16,'#fff0df')+line('M468 24L487 67M480 24L499 67',teal,6)
piece('mesa-jantar',s,1090,216)
# O Sol e oito planetas, tamanhos esquemáticos.
def solar():
 s=panel('#12284b')+stars()+label('Sistema Solar',545,100,64,white)
 s+=dot(121,310,117,'#914a3c')+dot(121,310,109,'#ed8534')+dot(121,310,94,'#ffbb3f')+dot(111,301,79,'#ffdb6c')
 for i,(x,y,r,c) in enumerate([(274,274,11,'#bca999'),(336,340,20,'#ef9455'),(413,289,25,'#43a8fd'),(488,345,16,'#e96745'),(613,275,69,'#d98e58'),(795,362,46,'#f6d597'),(932,261,32,'#85e3e7'),(1022,327,29,'#537bf0')]):
  s+=dot(x,y,r,c)
  if i==2:s+=path('M393 282L406 266L421 277L417 290L407 290L402 306Z','#65c68e')
  if i==4:s+=line('M558 250Q614 268 670 249M563 308Q618 322 661 305','#ffe1b0',12)+oval(643,287,16,9,'#ac553f')
  if i==5:s+=group(line('M-77 0C-88 29 88 29 77 0M-77 0Q-75-9-45-13M77 0Q75-9 45-13','#d69361',10),'translate(795 362) rotate(-21)')
 return s
piece('planetas',solar()+box(122,502,846,95,22,'#273f6a')+label('Trabalho de Ciências • para sexta',545,566,48,white,780),1090,670)
# O tampo fica à frente da criança que está falando.
s=box(0,25,1090,137,20,'#c98658')+box(0,8,1090,131,18,'#efbc86')
s+=group(box(0,0,478,136,12,teal)+path('M9 5Q130-10 238 9Q340-10 468 5V123Q353 110 238 129Q124 110 9 123Z',white)+line('M238 9V128','#d6dfe4',4),'translate(75 4)')
s+=group(pencil(),'translate(620 79) rotate(-12)')+box(880,2,128,102,24,'#4ca298')+line('M893 79H997','#187f7c',9)
piece('mesa-estudo',s,1090,165)
piece('projeto',panel('#eef4ff')+group(solar(),'translate(490 82) scale(.51)')+label('Por onde começar?',766,405,46,ink,505),1090,670)
s=panel('#f9edda')+group(book(teal),'translate(529 124) rotate(-7)')+group(pencil(),'translate(652 390) rotate(-22)')
s+=box(745,76,275,236,24,white)+label('?',876,242,116,blue)
for j in range(3):
 for i in range(2):s+=dot(785+j*24,119+i*24,9,[gold,green,pink][j])
piece('matematica-casa',s,1090,670)
piece('livro-fechado',group(book('#cc5766'),'translate(30 14) scale(1.46 .49)'),370,151)
def sticker(c,n):
 s=box(0,5,154,186,19,'#c99464')+box(0,0,154,186,19,white)+box(8,9,138,136,14,c)
 if n==0:s+=star(77,78,55,gold)
 if n==1:s+=dot(77,77,52,ink)+dot(77,77,44,white)+path('M77 48L107 71L94 100H60L47 71Z',ink)
 if n==2:s+=dot(77,76,37,'#ff724f')+group(line('M-54 0C-56 22 56 22 54 0',white,8),'translate(77 77) rotate(-25)')
 return s+line('M31 165H121',c,9)
piece('album',panel('#fff0cd')+label('Sábado',544,98,68,ink)+box(230,141,647,450,29,teal)+box(243,151,619,423,19,'#eff6fc')+line('M550 165V560','#97b4c0',8),1090,670)
for i,c in enumerate([blue,'#90ce91','#8050c1']):piece('figurinha-'+str(i),sticker(c,i),155,195)
def wallet():
 return box(0,10,330,200,33,'#713b38')+box(0,0,330,189,33,'#b46042')+box(226,58,124,77,19,'#894739')+dot(264,96,14,gold)+line('M33 22H290M33 166H290','#e79369',5)
s=panel('#fbeacf')+label('A mesada',545,110,70,ink)
for i in range(3):
 s+=group(box(0,0,261,107,10,green)+box(10,9,241,89,6,'#89d5a3')+dot(130,53,37,green)+label('R$',130,67,37,white),f'translate({343+i*73} {272-i*26}) rotate({-21+i*16})')
piece('carteira',s+group(wallet(),'translate(373 318)'),1090,670)
def car():
 return box(0,105,424,121,52,'#d04445')+path('M64 123L115 35Q123 16 145 16H275Q300 16 307 37L363 124Z','#e85847')+path('M100 106L140 39H199V106ZM218 39H277L321 106H218Z','#c5f3ff')+dot(395,153,16,gold)+''.join(dot(x,215,48,ink)+dot(x,215,26,white)+dot(x,215,12,'#73a4c2') for x in [91,329])
piece('brinquedo',panel('#eaf5f6')+label('Quarta-feira',545,96,65)+group(car(),'translate(89 239)')+group(wallet(),'translate(624 273)')+label('R$ 0',790,224,65,'#a14334'),1090,670)
# As lembranças usam os mesmos objetos. As perguntas e ações são breves.
def recollect(title):
 s=panel()+label(title,545,116,61,ink,1012)+group(solar(),'translate(72 206) scale(.31)')+group(book(teal),'translate(450 193) rotate(6)')+group(sticker(blue,0),'translate(769 200) rotate(-9)')+group(sticker('#956cd2',2),'translate(860 214) rotate(12)')
 return s
piece('lembrar',recollect('Que pergunta você faria?')+line('M251 490Q502 655 858 494','#cba773',6)+dot(536,562,18,gold),1090,670)
piece('estrategias',recollect('Como praticar em casa?')+label('Observar    •    Tentar    •    Ajustar',545,558,55,teal,975),1090,670)
piece('conversar',recollect('Por onde começar?')+box(97,487,895,104,45,'#d6f5ee')+label('Converse sobre uma situação da casa',545,553,49,green,842),1090,670)
for i,txt in enumerate(['Escolher','Tentar','Observar','Ajustar']):
 icon=[line('M18 55L49 85L107 18',white,13),group(pencil(),'translate(4 82) rotate(-39) scale(.65)'),dot(48,44,34,white)+dot(48,44,22,'#7a489e')+line('M76 70L109 102',white,12),line('M19 36H105M19 79H105',white,10)+dot(39,36,15,white)+dot(86,79,15,white)][i]
 piece('acao-'+str(i),box(0,0,452,166,28,[blue,green,'#7a489e','#c8246f'][i])+group(icon,'translate(22 27)')+label(txt,291,104,56,white,270),452,166)
