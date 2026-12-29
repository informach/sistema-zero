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
 (DEST/f'olitef-explorador-fundamentos-a11-p{parte:02}.json').write_text(json.dumps(c.r,ensure_ascii=False,indent=2)+'\n','utf8')

def inicia(atores):
 c.r=start(atores)
 c.r['cenario']='clube-vila-rua'
 return c.r
def faixa(text,w=410,cor=WHITE):
 return rect(8,7,w-17,96,23,cor)+label(text,w/2,76,60,NAVY,w-44)

gota=ob('M41 7Q47 25 66 52C92 91 43 126 17 95Q1 76 20 46Z',SKY)+arc('M24 67Q20 80 33 89',WHITE,7)
s('pingo',gota,83,116)
telhado=rect(44,99,207,155,14,CREAM)+ob('M10 130L144 18L199 67L188 102L215 88L283 139L261 163L217 124L199 149L207 103L185 116L165 104L146 86L33 156Z',RED)+rect(76,155,68,95,13,BLUE)
goteira=telhado+g(gota,182,152,.8)
ficha=g(item('calendar'),4,34,1.09)+g(item('coin'),151,4,.83)+ob('M125 91H206V72L238 109L206 145V126H125Z',GOLD)+g(item('pig'),247,13,1.31)
extras=dict(goteiraVila=(goteira,300,271),fichaAmanha=(ficha,411,185))
for n,(a,w,h) in extras.items():s(n.lower(),a,w,h)
(ART/'explorador/poupar-vila.json').write_text(json.dumps({n:f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}">{a}</svg>' for n,(a,w,h) in extras.items()},indent=2)+'\n','utf8',newline='\n')


def ficha(x,y,k):return g(item('coin'),x,y,k)
caixa=rect(28,109,570,307,42,'#f483a6')+b(48,137,530,231,27,CREAM)+b(104,414,82,36,16,NAVY)+b(446,414,82,36,16,NAVY)
frente=ob('M193 230L130 131Q226 118 246 186ZM409 229L472 131Q372 116 354 186Z',RED)+ring(301,273,125,'#ff9bbf')+ring(303,306,60,'#fa6691')+d(283,306,10,NAVY)+d(325,306,10,NAVY)
for x in [240,360]:frente+=d(x,231,13,NAVY)+d(x-3,227,4,WHITE)
s('base-cofre',caixa,632,462)
s('porta-cofre',rect(26,117,578,290,28,'#f483a6')+frente,632,462)
s('tampa-cofre',rect(8,10,612,72,25,RED)+rect(192,27,223,23,10,NAVY),632,96)
s('magica',ob('M51 15H304L282 211H75Z',NAVY)+b(71,146,215,49,1,RED)+rect(13,191,336,39,17,BLUE)+spark(167,90,.89)+spark(249,76,.49,WHITE)+arc('M29 15L323 229M323 15L29 229',RED,21),364,249)
for nome,titulo,valor in [('guardar','Poupar',407),('depositar','Depósito',423),('render','Rendimento',532),('liquido','Liquidez',427),('imprevisto','Reserva de emergência',857)]:
 s(nome,faixa(titulo,valor),valor,114)
def linhas(nome,banco):
 a=rect(9,8,842,470,32,WHITE)+label(nome,421,82,58,NAVY)
 for i,(texto,num) in enumerate([('Já tinha',3),('Depósito',2),('Rendimento',1 if banco else 0)]):
  a+=b(32,112+119*i,789,103,22,['#dcf1ff','#fff1c9','#d1f9e7'][i])+label(texto,235,180+119*i,50,NAVY)
  if num:a+=''.join(ficha(499+105*h,121+119*i,.72) for h in range(num))
 return a
s('extrato-conta',linhas('Exemplo no banco',True),865,498)
s('extrato-porco',linhas('Cofrinho da Debinha',False),865,498)

a='Ela traz mais'
m='coloca lá dentro'
n='fecha a tampa'
q='Quantas fichas'
y=at('Cinco',.26)
k='O cofrinho não'
v='Guardar uma parte'
u='e o dinheiro que'
j='Num banco'
t='No cofrinho de Debinha'
r=inicia([act(H,222,135,1.1),act(B,1580,190,1.07)])
r['tratamentoVoz']=dict(sha256='61cabf14835a57d7f224a078a0c1f08be7a81501231da8feef0544387f1e6f5c',tempos=[[11.3,11.3],[11.89,11.91],[12.9,12.27],[13.01,12.97],[13.29,13.29]])
put('base-cofre',634,303,1,None,k)
for i in range(3):
 put('coin',695+101*i,511,.83,None,k,'antiga-'+str(i))
for i in range(2):
 put('coin',1257+105*i,153,.83,a,k,'trouxe-'+str(i),mover=[move(at(m,.02+i*.23),1018+101*i,511,.64,0)])
put('tampa-cofre',634,328,1,None,k,mover=[move('abre o cofrinho',634,183,.41),move(n,634,328,.51,0),move(y,634,193,.39,0)])
put('porta-cofre',634,303,1,None,'abre o cofrinho','abertura',seca=True)
put('porta-cofre',634,303,1,at(n,.22),y,'fechado',seca=True)
gest(H,'encontra três','mostrar-tres',1.44)
gest(B,a,'mostrar-dois',1.62)
gest(H,q,'escuta',5.64,junto=True)
gest(B,'Mostre nos dedos','pensar',4.56,junto=True)
gest(B,y,'mao-pare',2.61)
gest(H,y,'mao-pare',2.1)
put('pig',748,365,3.4,k,j)
put('magica',793,203,.9,k,'ele só guarda')
gest(H,k,'pensar',2.4)
put('guardar',755,212,1,v,u)
put('depositar',746,212,1,u,j)
put('coin',554,319,1.21,u,j,'moeda-guardada',mover=[move('coloca para guardar',881,317,.81,46)])
put('extrato-conta',518,220,1,j,t)
put('render',680,754,1,'esse ganho se chama',t)
put('extrato-porco',518,220,1,t,None)
gest(H,'Num banco','apresentar',2.18)
shot('extrato-conta',1.39,950,512,'No nosso desenho',t,'detalhe')
shot('extrato-porco',1.39,950,512,t,None,'detalhe')
finish(1,[('trouxe-0','As duas fichas que Debinha traz entram ao lado das três de antes.'),('fechado','A tampa esconde as cinco enquanto a criança responde.'),('magica','O cofrinho não fabrica fichas.'),('extrato-porco','A linha de rendimento fica vazia no cofrinho.')])

def bau(a):
 cor=BLUE if a else '#904dbe'
 base=rect(27,134,347,195,26,cor)+rect(49,187,300,113,18,CREAM)+''.join(ficha(61+94*i,197,.77) for i in range(3))
 if a:return base+ob('M18 132L46 17H354L382 132Z',BLUE)+rect(76,39,248,65,12,SKY)+label('A',201,95,61,NAVY)+rect(13,132,376,41,9,GOLD)
 return base+rect(9,77,384,96,15,cor)+label('B',111,149,68,WHITE)+arc('M254 104V73C254 6 329 6 329 73V104',NAVY,30)+arc('M254 104V73C254 6 329 6 329 73V104',WHITE,13)+rect(233,92,118,79,16,GOLD)+d(293,121,13,NAVY)+arc('M293 127v20',NAVY,13)
s('caixa-livre',bau(True),406,345)
s('caixa-fechada',bau(False),406,345)
s('bilhete-dia',rect(8,9,505,236,29,CREAM)+g(item('calendar'),305,39,1.42)+arc('M264 27V221',ORANGE,7)+label('Passeio',141,211,44,NAVY),525,258)
for i in [0,1]:
 dias=rect(7,7,880,144,24,WHITE)
 for h,(num,txt) in enumerate([('1','Hoje'),('2','Amanhã'),('5','Dia 5')]):
  dias+=b(19+h*287,20,277,118,22,GOLD if h==i else '#daf0ff')+label(txt,155+h*287,68,43,NAVY)+label(num,155+h*287,122,50,NAVY)
 s('prazo-dia-'+str(i),dias,897,163)
s('cerca-caixa',arc('M32 8H410Q441 8 441 45V339Q441 370 410 370H38Q9 370 9 339V44Q9 8 32 8Z',ORANGE,13),454,384)
s('telhado',telhado,300,271)
s('caixa-agora',faixa('Hoje',300),300,113)
s('chave-dia',faixa('Dia 5',300),300,113)
s('ref-cofre',rect(8,8,693,577,35,'#eef8ff')+''.join(rect(31+336*i,26,302,381,22,cor,3)+label(titulo,182+336*i,84,38,NAVY,280)+label('5' if not i else '0',182+336*i,155,54,NAVY) for i,(cor,titulo) in enumerate([('#dceaff','Fichas juntas'),('#dcf8ec','Depósito novo')]))+b(189,470,325,80,21,BLUE)+label('Conferir',352,525,45,WHITE),715,600)
def dias_jogo(dia):
 a=rect(7,7,726,524,29,'#eff9ff')
 for i,name in enumerate(['Hoje','Amanhã','Dia 5']):
  a+=b(198+i*171,31,165,78,14,DARK if i==dia else '#daecff')+label(name,280+i*171,82,37,WHITE if i==dia else NAVY,152)
 for i,nome in enumerate(['Caixa A','Caixa B']):
  a+=b(29,117+i*85,161,79,14,'#daecff')+label(nome,109,171+i*85,36,NAVY)
  for h in range(3):
   a+=b(198+171*h,117+85*i,165,79,14,'#bcf6df' if h==dia else WHITE)+label('?' if h>dia else ('Abre' if not i or h==2 else 'Fechada'),279+171*h,171+85*i,36,NAVY,150)
 if dia==2:return a+label('Qual abre amanhã?',370,411,54,NAVY)
 return a+rect(229,311,284,73,22,WHITE,3)+arc('M253 333V362L271 347Z',NAVY,5)+label('Ver como',388,360,39,NAVY)+b(223,411,296,81,19,BLUE)+label('Dia 5' if dia else 'Amanhã',350,465,42,WHITE)+arc('M457 453H495M475 435L495 453L475 471',WHITE,7)
for i in range(3):s('quadro-dia-'+str(i),dias_jogo(i),747,546)
a=rect(8,8,736,569,31,'#eff9ff')
for i,(obj,txt) in enumerate([(json.loads((ART/'explorador/producao-vila.json').read_text())['consertoVila'].split('>',1)[1].replace('</svg>',''),'Pneu furou de repente'),(item('calendar'),'Passeio já marcado'),(goteira,'Surgiu uma goteira')]):
 a+=rect(36,26+87*i,679,74,17,WHITE,2)+g(obj,58,27+87*i,[.37,.61,.26][i])+label(txt,428,78+87*i,42,NAVY,533)
for i,(nome,desc,cor) in enumerate([('Plano com','dia marcado','#daeaff'),('Reserva de','emergência','#dcfaee')]):
 a+=rect(34+350*i,309,332,151,18,cor,3)+label(nome,199+350*i,357,38,NAVY)+label(desc,199+350*i,402,38,NAVY)+label('+',200+350*i,447,44,BLUE)
a+=b(239,482,274,78,21,'#dbecff')+label('Conferir',377,534,39,NAVY)
s('planos-casos',a,759,592)

s('saldo-guardou',b(0,0,100,70,10,'#dceaff')+label('3',50,54,54,NAVY)+b(336,0,100,70,10,'#dcf8ec')+label('2',386,54,54,NAVY),443,72)
e='Agora é a sua vez'
r=inicia([act(H,222,135,1.1),act(D,1655,182,1.06,'Dedé vai precisar',e)])
intro('E esse depois')
r['dialogos']=[dict(ator=D,fala='Oba, amanhã tem passeio!',tomada='fala-dede-exp-fin-11',retiming=[[0,0],[.42,.7],[.87,.81],[1.3,1.27],[1.5,1.52],[2.38,2.49],[2.71,2.71]])]
r['tratamentoVoz']=dict(sha256='82362e9c5d435dfe8a727c21d8642b8fa5c9bdcf43d5b18c9f7305fe08e63e23',tempos=[[7.92,7.92],[8.47,8.72],[8.54,9.13],[9.1,9.38],[9.9,9.9],[10.86,10.88],[11.38,11.38]])
m='Ele guardou'
a='A caixa A abre'
n='Então amanhã'
q='qual caixa ajuda'
y=at('A caixa A porque',.26)
k='As fichas da caixa'
v='Quando dá para usar'
l='Lembra a água'
w='A caixa A tem mais'
t='Por isso antes'
z='E se o telhado'
f='O dinheiro guardado'
put('pig',533,317,2.33,'E esse depois',m)
put('bilhete-dia',881,290,1,'E esse depois',m)
put('onibus',947,327,1.22,'E esse depois',m)
gest(D,'Oba amanhã','comemorar',1.78)
put('caixa-livre',482,348,1,m,l)
put('caixa-fechada',1029,348,1,m,l)
put('prazo-dia-0',507,151,1,'O passeio é',n)
put('prazo-dia-1',507,151,1,n,v,seca=True)
put('caixa-agora',532,720,1,a,v)
put('chave-dia',1080,720,1,'só abre no dia',v)
gest(H,a,'apresentar',2.15,alvo='caixa-livre')
gest(D,'A caixa B tem','apresentar',2.04,alvo='caixa-fechada')
gest(H,q,'escuta',4.22,junto=True)
gest(D,q,'pensar',4.18,junto=True)
put('cerca-caixa',458,329,1,y,k,'abre-ja')
put('cerca-caixa',1005,329,1,k,v,'a-espera')
gest(D,y,'comemorar',1.1)
shot('a-espera',1.3,965,484,k,v,'detalhe')
put('liquido',746,173,1,'a gente diz',t)
put('pingo',873,310,2,l,w,'agua',mover=[move('um líquido',873,563,.93,22)])
put('caixa-livre',482,348,1,w,z,'livre-de-novo')
put('caixa-fechada',1029,348,1,w,z,'trancada-de-novo')
put('cerca-caixa',458,329,1,w,t,'maior')
put('prazo-dia-1',507,151,1,t,z,'dia-do-passeio')
gest(H,t,'pensar',2.2)
put('telhado',694,184,1.63,z,f)
for i in range(3):
 de=at('começa a pingar',.72*i)
 put('pingo',1002,394,1,de,at('começa a pingar',.72*i+.64),'gota-'+str(i),mover=[move(de,1002,581,.61,0)])
gest(D,'Esse gasto','e-agora',1.24)
put('goteiravila',567,341,1.23,f,e)
put('caixa-livre',1009,329,1,f,e,'emergencia')
put('imprevisto',529,149,1,'se chama reserva',e)
gest(H,e,'apresentar',1.3)
h='Primeiro a tela'
u='Elas passam'
o='Nas caixas do Dedé'
j='depois em Dia cinco'
p2='Por fim toque'
for key,x1,y1,de,ate in [('ref-cofre',599,146,h,o),('quadro-dia-0',588,197,o,j),('quadro-dia-1',588,197,j,'Veja quando'),('quadro-dia-2',588,197,'Veja quando',p2),('planos-casos',583,155,p2,None)]:
 put(key,x1,y1,1,de,ate,seca=True)
 shot(key,1.34,960,478,de,ate,'detalhe')
for i,(x,y) in enumerate([(91,179),(183,179),(91,255),(183,255),(142,332)]):
 mo=[move(at(u,.19*(i-3)),599+427+92*(i-3),325,.68,25)] if i>2 else []
 put('coin',599+x,146+y,.58,h,o,'juntas-'+str(i),mover=mo,seca=True)
put('saldo-guardou',731,247,1,at(u,.84),o,seca=True)
put('cerca-botao',779,599,1,'Toque em Conferir',o)
put('cerca-botao',790,591,1,'toque em Amanhã',j,'amanha')
put('cerca-botao',790,591,1,at(j,.16),'Veja quando','quinto')
put('grupos-tres',592,163,1,p2,'e no grupo','selecao')
put('regiao-grupos',597,440,1,'e no grupo',None)
finish(2,[('onibus','O passeio de Dedé acontece amanhã.'),('prazo-dia-1','O calendário avança do primeiro ao segundo dia.'),('abre-ja','A só fica destacada depois da espera.'),('a-espera','B guarda fichas mas ainda não abre.'),('agua','A gota lembra a palavra liquidez.'),('gota-1','A goteira chega sem avisar.'),('emergencia','A reserva precisa estar ao alcance.'),('ref-cofre','O novo depósito sai do total.'),('quadro-dia-0','Amanhã é o primeiro botão da tabela.'),('planos-casos','A escolha começa pelo cartão e termina no grupo.')])
