"""A Vila das Moedas. A mesa do jogo e o vídeo usam as mesmas peças."""
import json
import re
import clube_explorador as c
from clube_explorador import (
 BASE,H,B,D,Z,NAVY,BLUE,SKY,MINT,DARK,CREAM,WHITE,GOLD,ORANGE,RED,
 g,d,b,rect,ring,ob,arc,p,label,save,spark,at,act,add,move,snd,
 start,gest,shot,intro,cloud,tree,flower,group
)
DEST=BASE/'art/aulas/receitas/olitef-explorador-fundamentos'
DEST.mkdir(parents=True,exist_ok=True)
ART=BASE/'packages/member-shell/src/components/activity-library/games'
vila=json.loads((ART/'vila/art.json').read_text('utf8'))
def item(key):
 # Converter a raiz em grupo para manter traços e curvas no EdiSVG.
 return re.sub(r' (viewBox|xmlns|width|height)="[^"]*"','',vila[key].split('>',1)[0]).replace('<svg','<g')+'>'+vila[key].split('>',1)[1].replace('</svg>','</g>')
def s(n,a,w=120,h=120):save('vila-'+n,a,w,h)
def put(n,x,y,k,de,ate,key=None,**opts):add('vila-'+n,x,y,k,de,ate,key or n,**opts)
def finish(parte,events):
 c.r['situacoes']=[dict(acao=t,ilustracao=k) for k,t in events]
 (DEST/f'olitef-explorador-fundamentos-a03-p{parte:02}.json').write_text(json.dumps(c.r,ensure_ascii=False,indent=2)+'\n','utf8')

def inicia(atores):
 c.r=start(atores)
 c.r['cenario']='clube-vila-rua'
 return c.r
def faixa(text,w=410,cor=WHITE):
 return rect(8,7,w-17,96,23,cor)+label(text,w/2,76,60,NAVY,w-44)
import xml.etree.ElementTree as ET
ET.register_namespace('', 'http://www.w3.org/2000/svg')
def cabeca(nome):
 model=ET.parse(BASE/('art/aulas/flat-2d/prototipos/'+nome+'.svg')).getroot()[-1]
 def still(el):
  for child in list(el):
   if 'display:none' in child.get('style','').replace(' ','') or child.get('display')=='none':
    el.remove(child)
   else: still(child)
  for k in list(el.attrib):
   if k.startswith('data-'):del el.attrib[k]
  return ET.tostring(el,encoding='unicode')
 return still(model[-1]).replace('id="','id="capa-').replace('url(#','url(#capa-')

def capuz():
 pele='#ffbf96'
 a=ring(215,178,159,GOLD)+d(215,169,130,ORANGE)
 a+=ob('M134 251Q70 269 33 473Q222 510 397 473Q366 290 290 251L222 302Z',GOLD)
 a+=arc('M215 286V487',ORANGE,7)+p('M124 249Q215 275 306 249L215 330Z','#ef6388')+b(190,216,50,65,16,pele)+p('M123 247L212 319L175 326Z',GOLD)+p('M307 247L218 319L255 326Z',GOLD)
 a+=g(cabeca('debinha-crianca'),4,43,.88)
 a+=arc('M71 402L138 409L127 454L62 445M288 409L353 403L367 445L300 454',ORANGE,6)
 return a+''.join(d(215,y,9,NAVY) for y in [365,404,443])
s('capuz',capuz(),433,506)
for k in ['rain','coat','house','paper']:s(k,item(k))
s('vitrine',rect(9,27,856,403,37,SKY)+b(27,45,820,353,27,WHITE)+rect(9,395,855,47,17,'#ce9055')+''.join(rect(9+107*n,8,103,71,19,BLUE if n%2==0 else CREAM,4) for n in range(8)),880,454)
s('chuvinha',''.join(arc(f'M{28+(n%4)*64} {9+91*(n//4)}l-18 44','#4084d9',10) for n in range(16)),263,351)
s('tempo',b(0,0,1920,1080,1,'#d4e7fa')+b(0,765,1920,315,1,'#afcedd')+''.join(cloud(x,68,1.24) for x in [118,619,1011,1460]),1920,1080)
s('promocao',faixa('Desconto!',350,GOLD),350,117)
s('quer',faixa('Desejo',338),340,116)
s('precisa',faixa('Necessidade',413),416,116)
s('destacar',arc('M50 7H262Q300 7 300 48V270Q300 313 261 313H50Q9 313 9 271V47Q9 7 50 7Z',DARK,15),311,324)
s('sol',d(162,162,103,GOLD)+''.join(group(arc('M162 47V14',ORANGE,14),f'rotate({k*30} 162 162)') for k in range(12)),324,324)
s('lar',g(item('house'),7,9,3.85)+g(item('ball'),154,245,1.48),502,488)
s('esperar',ring(74,74,63,WHITE)+arc('M76 37V73L108 86',NAVY,11),150,150)
a='Na vitrine'
m='uma capa de chuva'
q='uma bola nova com'
w='uma placa piscando'
u='Eu quero'
i='O que ajuda'
y=at('A capa Querer',.32)
j='Mas Debinha'
f='é a capa que impede'
t='O que faz falta'
l='No outro dia'
h='A capa ainda'
e=at('Agora não Sem',.33)
r=inicia([act(H,224,136,1.11),act(B,1632,234,.96)])
r['tratamentoVoz']=dict(sha256='bb02e928601c56addd1d233861943f6e8e87e8e2c422a8028a7a26a8d7dea4fb',tempos=[[18.45,18.45],[19.22,18.81],[19.25,18.99],[19.39,19.34],[19.91,19.91]])
r['dialogos']=[dict(ator=B,fala='Eu quero a bola nova!',tomada='fala-debinha-exp-fin-3',retiming=[[0,0],[.06,.06],[.11,.16],[.16,.27],[.17,.35],[.20,.49],[.24,.625],[.58,.63],[.61,.7],[.71,.75],[.73,.91],[.74,.96],[.84,1.07],[.87,1.14],[.90,1.31],[.91,1.39],[.92,1.65]])]
put('tempo',0,0,1,None,l,entrada='fixa',fundoIntegral=True)
put('rain',478,217,3.02,None,a,'chuva')
put('house',931,172,4.02,None,a,'casa')
gest(H,1.32,'apresentar')
gest(B,1.65,'cara-preocupada',2.15)
put('vitrine',503,271,1,a,j)
put('coat',553,381,2.42,m,j,'opcao-a')
put('ball',1020,381,2.42,q,j,'opcao-b')
put('promocao',990,133,1,w,i,pulsar=[at(w,.59)])
shot('vitrine',1.57,951,418,m,at(u,-.34),'detalhe')
gest(H,i,'escuta',1.53,junto=True)
gest(B,i,'cara-curiosa',2.47,junto=True)
put('destacar',541,357,1,y,j)
gest(H,at('Querer a bola',.17),'apresentar',1.81)
put('lar',704,182,1.13,j,f)
put('capuz',732,179,1.1,f,t)
for n in range(2):
 x=413+n*832
 put('chuvinha',x,154,1,f,t,'gotas-'+str(n),mover=[move(at(f,.15),x-49,386,2.28),move('Por isso hoje',x-74,516,1.71)])
shot('capuz',1.56,935,477,f,t,'detalhe')
put('coat',565,362,2.53,t,l,'protege')
put('precisa',495,200,1,'é uma necessidade',l)
put('ball',1057,362,2.53,t,l,'outra')
put('quer',1039,200,1,'é um desejo',l)
put('sol',473,254,1.1,l,None)
put('coat',952,258,2.88,l,None,'sem-chuva')
gest(B,h,'pensar',2.73,junto=True)
gest(H,h,'escuta',1.48,junto=True)
put('esperar',1190,487,1,e,None)
gest(H,'O que vem primeiro muda','apresentar',2)
finish(1,[('chuva','Perceber a chuva na Vila.'),('vitrine','Comparar a bola com a capa.'),('promocao','Identificar o anúncio.'),('lar','Ver a bola que a Debinha já tem.'),('capuz','Descobrir como a capa protege.'),('precisa','Distinguir necessidade de desejo.'),('sol','Rever a escolha com outro tempo.')])
def desafio(op,titulos,largura):
 a=rect(9,9,1091,458,39,WHITE)
 for n,(img,txt) in enumerate(op):
  x=27+int((n+.5)*1050/len(op))
  a+=rect(x-largura//2,38,largura,231,23,'#e3f5ff',4)+g(item(img),x-76,47,1.22)+label(txt,x,232,36,NAVY,largura-28)
 for n,txt in enumerate(titulos):
  x=27+int((n+.5)*1050/len(titulos))
  a+=g(faixa(txt,largura,[SKY,MINT,GOLD][n]),x-largura//2,311)
 return a
s('tempo-grupos',desafio([('ball','Bola nova'),('coat','Capa de chuva')],['Protege da chuva','Pode esperar'],488),1111,485)
s('termos',desafio([('coin','Fichas da avó'),('bread','Lanche do passeio'),('wallet','O que ficou na carteira')],['Saldo','Receita','Despesa'],318),1111,485)
s('gastos',rect(6,6,1104,410,36,WHITE)+rect(31,28,513,367,24,'#d9ebff',5)+rect(567,28,513,367,24,'#d4f9eb',5)+label('Saldo   8',278,111,54,NAVY)+label('Gastos   0',819,111,54,NAVY)+''.join(g(item('coin'),86+n%4*103,151+n//4*103,.83) for n in range(8)),1120,429)
s('registro',rect(7,11,884,453,26,WHITE)+arc('M450 76V441M27 172H871',NAVY,5)+''.join(rect(76+j*85,5,28,57,13,BLUE,4) for j in range(10)),905,477)
s('entrou',label('Entrou',159,61,61,DARK),317,81)
s('saiu',label('Saiu',118,61,61,RED),236,81)
s('receita',label('Receita',183,61,62,DARK),370,80)
s('despesa',label('Despesa',166,61,61,RED),334,80)
s('orcamento',faixa('Orçamento',467,GOLD),473,115)
s('saldo',faixa('Saldo',299,GOLD),301,116)
s('registro-oito',label('8',87,127,141,NAVY)+g(item('coin'),145,10,1.21),321,173)
s('soma-cinco',g(faixa('3 + 2 = 5',419,GOLD),3,3),428,121)
s('grupo-saldo',arc('M39 7H232Q270 7 270 48V88Q270 116 235 116H43Q7 116 7 88V37Q7 7 39 7Z',DARK,9),283,126)
s('caderno',rect(28,7,260,310,25,'#fc755d')+rect(66,46,189,112,16,WHITE,4)+g(spark(160,102,1.37),0,0)+''.join(b(6,52+n*45,49,21,10,NAVY) for n in range(6)),301,329)
a='Dedé ganhou'
m='anotar tudo'
q='de um lado'
w='O que entra também'
u='Esse plano'
i='No passeio o lanche'
y='depois o suco'
j=at('Ih as fichas',-.42)
f='Quantas fichas'
t=at('Três do lanche',.29)
l='E as fichas que ficaram'
h='Na volta'
e='Agora é a sua vez'
o='Depois toque nas fichas'
z='Por fim leve'
r=inicia([act(H,207,136,1.12),act(D,1656,208,1.02,a,e),act(Z,446,224,.67,j,f)])
r['tratamentoVoz']=dict(sha256='ff69c8edb3790bdb4c8f721a444d57ce26cb6395f91776bca27fb50e9eecdfa5',tempos=[[30.52,30.52],[30.93,31.25],[31.02,31.61],[31.96,31.96]])
r['dialogos']=[dict(ator=Z,fala='Ih, as fichas sumiram!',tomada='fala-zappy-exp-fin-3',retiming=[[0,0],[.08,.08],[.24,.48],[.78,.78],[2.16,2.16]])]
put('coin',733,236,3.01,None,a,'reais')
put('duvida',1115,341,1.52,None,a)
put('avo',775,157,1.12,a,m)
put('wallet',586,632,1.63,a,e,'bolso')
put('registro',598,123,1,m,h)
put('entrou',657,200,1,q,w)
put('saiu',1156,201,1,'do outro o que saiu',w)
put('receita',635,196,1,w,h)
put('despesa',1094,198,1,'o que sai se chama',h)
put('registro-oito',654,325,1,q,h)
put('orcamento',859,58,.81,u,i)
put('pao',1071,300,1,i,h,'lanche')
put('juice',1082,435,.98,y,h,'bebida')
for n in range(8):
 anim={}
 if n>=3:
  em=at('custou três fichas',.11+(n-3)*.43) if n<6 else at('custou mais duas',.1+(n-6)*.47)
  anim=dict(mover=[move(em,1192+(n-3 if n<6 else n-6)*88,316 if n<6 else 452,.48,41)])
 put('coin',800+n*85,681,.74,a,h if n>=3 else e,'passeio-'+str(n),**anim)
shot('registro',1.31,1022,446,m,j,'detalhe')
gest(H,f,'escuta',2.86,junto=True)
gest(D,f,'pensar',2.82,junto=True)
put('soma-cinco',1061,561,.91,'cinco E as fichas',h)
put('grupo-saldo',791,661,1,l,e)
put('saldo',399,572,.79,'nome saldo',e)
put('caderno',1093,195,1.13,h,e)
gest(D,'Antes de comprar','pensar',1.59)
put('tempo-grupos',480,220,1,e,o)
put('gastos',480,202,1,o,z)
put('termos',480,231,1,z,None)
gest(H,e,'apresentar',1.63)
shot('tempo-grupos',1.46,1029,452,'Primeiro ajude',o,'detalhe')
shot('gastos',1.46,1029,444,o,z,'detalhe')
shot('termos',1.46,1029,459,z,None,'detalhe')
finish(2,[('avo','Reconhecer a origem das oito fichas.'),('registro','Separar a entrada das saídas.'),('registro-oito','Preservar a anotação da receita.'),('lanche','Pagar o lanche.'),('bebida','Acrescentar o suco.'),('grupo-saldo','Ver o que ficou.'),('tempo-grupos','Retomar a chuva.'),('gastos','Localizar as fichas de despesa.'),('termos','Distinguir os nomes.')])
