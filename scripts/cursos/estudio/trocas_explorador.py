"""As trocas da Vila das Moedas. A mesa do jogo e o vídeo usam as mesmas peças."""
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
 (DEST/f'olitef-explorador-fundamentos-a01-p{parte:02}.json').write_text(json.dumps(c.r,ensure_ascii=False,indent=2)+'\n','utf8')
def lanche():
 return (rect(12,69,96,33,16,'#ffbb52',4)+rect(8,56,104,23,9,'#904535',4)+ob('M14 54L46 81L77 53Z',GOLD,3)+ob('M10 45Q-5 69 24 60Q43 76 58 58Q75 73 91 57Q120 70 109 45Z',MINT,4)+ob('M10 47C12 0 107 0 110 47Z','#ffbb52',4)+arc('M30 35l6 -4M54 26l5 -1M78 30l5 3',WHITE,4))
for k in ('book','ball','phone','coin','wallet','bank','pig','shop'):s(k,item(k))
s('lanche',lanche())
dupla=arc('M115 48H163L148 33M163 72H115L130 87',NAVY,9)
trio=''.join(g(item('coin'),x,y,.58) for x,y in [(201,0),(174,47),(228,47)])
pares={'bolaPorLivro':item('ball')+dupla+g(item('book'),175,0),
 'livroPorFichas':item('book')+dupla+trio,
 'lanchePorPix':lanche()+dupla+g(item('phone'),175,0)}
extras={}
for key,body in pares.items():
 s(key,body,300,120)
 extras[key]='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 120">'+body+'</svg>'
(ART/'explorador/trocas-vila.json').write_text(json.dumps(extras,indent=2)+'\n','utf8',newline='\n')
def vilaRua():
 a=b(0,0,1920,1080,0,'#e3f6ff')+d(1538,137,79,'#ffefbc')+cloud(216,83,1.2)+cloud(1103,70,1.14)
 a+=p('M0 562 Q325 332 692 545 Q865 644 1230 490Q1496 387 1920 555V865H0Z','#cdeee9')
 for x,y,col in [(-83,410,'#c6dfef'),(280,546,'#cdddff'),(1366,518,'#bfe1fc'),(1688,416,'#c3e4f7')]:
  a+=b(x,y,313,880-y,24,col)+p(f'M{x-8} {y+10}l162 -100 169 100Z','#a8cee8')
  for j in range(3):
   for i in range(2):a+=b(x+35+92*j,y+50+98*i,59,72,16,'#e9f7ff')
 a+=b(0,772,1920,308,0,'#f6ebda')+b(0,760,1920,20,1,'#f0d9b4')+b(0,955,1920,12,2,'#e8dccb')
 return a
def placa(t,cor=WHITE,n=335):
 return rect(7,7,n-14,98,32,cor)+label(t,n/2,75,55,NAVY,n-55)
def bandeja(t,col,tra):
 return rect(6,6,413,305,36,col,5)+label(t,211,72,50,NAVY,347)+''.join(d(62+75*i,y,30,tra) for y in (154,239) for i in range(5))
def carta(col):
 return rect(9,8,124,169,17,WHITE)+b(19,19,104,147,9,col)+spark(72,93,1.12,WHITE)
def vitrine():
 loja=rect(16,82,716,324,16,'#87d9ff')+b(29,112,688,279,12,CREAM)+rect(13,372,728,103,21,'#cf8559')
 for j in range(8):
  loja+=rect(7+j*92,34,90,92,21,RED if j%2==0 else WHITE,4)
 return loja+rect(176,11,405,85,19,BLUE)+label('Livraria',378,74,51,WHITE)
s('rua',vilaRua(),1920,1080)
s('livraria',vitrine(),764,488)
s('cartas',group(carta(BLUE),'translate(6 56) rotate(-17)')+group(carta(RED),'translate(138 16) rotate(14)'),291,241)
s('duvida',ring(65,65,60,WHITE,4)+label('?',65,96,88,NAVY),132,132)
s('troca',g(dupla,-87,3,1.25),155,134)
s('impasse',ring(52,52,45,RED)+arc('M34 34L70 70M34 70L70 34',WHITE,10),108,108)
s('escambo',placa('Escambo'),335,116)
s('precos',g(placa('R$ 4'),9,63)+g(placa('R$ 5',GOLD),64,172),424,300)
s('carteira',bandeja('Carteira','#d9ebff','#b8d8ff'),428,321)
s('destino',bandeja('Livraria','#d4f9eb','#aae9d5'),428,321)
s('preco',g(item('book'),12,2,1.1)+label('3',214,102,89,NAVY)+g(item('coin'),245,14,.99),371,147)
s('anel',arc('M47 6A41 41 0 1 1 46 6Z',BLUE,5),95,95)
s('ideia',ob('M42 9H278Q310 9 310 41V199Q310 228 276 228H201L153 275L150 228H42Q9 228 9 199V41Q9 9 42 9Z',WHITE),324,293)
def inicia(atores):
 c.r=start(atores)
 c.r['cenario']='clube-vila-rua'
 return c.r
a='o mesmo que a gente'
m='Comigo está'
q='Também dá'
w='Aqui você vai'
u='Primeiro a gente'
i='Debinha tem uma bola'
y='Dedé tem esse livro'
j='Será que essa troca'
f=at('Não deu porque',.29)
t='É aí que'
l='Aqui cada ficha'
h='Debinha tem cinco'
e='Quantas ficaram'
o=at('Duas As fichas',.32)
z='As fichas gastas'
r=inicia([act(H,155,147,1.08),act(Z,1602,225,.84,m,i),act(B,519,229,.95,i,None),act(D,1636,211,1,y,t)])
r['dialogos']=[dict(ator=Z,fala='Dinheiro é só para gastar?',tomada='fala-zappy-exp-fin-1')]
intro(a)
r['camera'][0]['compor'][0]['dx']=797
gest(H,1.28,'aceno',1.27)
put('shop',707,220,3.5,a,m)
put('coin',731,252,3.25,m,q,'ouro')
gest(H,m,'apresentar',1.64)
put('pig',739,381,2.76,q,w,'guardar')
put('coin',866,156,.93,q,w,'deposito',mover=[move(at(q,.38),866,388,.6)])
put('wallet',477,360,2.12,w,u)
put('precos',738,296,.87,'comparar preços',u)
put('pig',1146,341,2.21,'juntar fichas',u,'plano')
put('coin',1244,215,.77,'juntar fichas',u,'poupada',mover=[move('para um plano',1244,364,.64)])
put('duvida',782,332,1.77,u,i)
gest(H,'Vamos começar','e-agora',1.05)
put('ball',728,389,1.41,i,t)
put('ideia',640,88,.88,'quer muito',y,'sonho')
put('book',710,119,1.18,'quer muito',y,'desejo')
put('book',1153,392,1.41,y,t)
put('ideia',1210,95,.86,'ele queria',t)
put('cartas',1270,130,.54,'ele queria',t)
put('troca',942,404,1,j,t)
gest(H,j,'escuta',2.22,junto=True)
put('impasse',966,417,.96,f,t)
put('escambo',849,609,1,'se chama escambo',t)
shot('troca',1.47,1057,427,'Trocar uma coisa',t,'detalhe')
put('coin',848,304,2.34,t,'Debinha compra','solucao')
gest(H,t,'apresentar')
put('livraria',773,198,1.16,'Debinha compra',l)
put('book',992,378,1.82,'Debinha compra',l,'vitrine')
put('coin',1020,267,2.18,l,'o livro custa')
put('preco',935,178,1.15,'o livro custa','e leva o livro')
put('carteira',695,380,1,h,None)
put('destino',1190,380,1,h,None)
for n in range(5):
 x=715+75*n
 anim={}
 if n>=2:
  k=['Ela entrega uma','duas três','três para a livraria'][n-2]
  de=at(k,.49 if n==2 else 0)
  anim=dict(mover=[move(de,1209+(n-2)*75,492,.5,103)])
  snd(at(k,.97 if n==2 else .47),'madeira',.115)
 put('coin',x,492,.7,h,None,'pago-'+str(n),**anim)
shot('carteira',1.53,1125,442,h,'e leva o livro','detalhe')
put('book',1003,165,1.62,'e leva o livro',e,'levou',mover=[move(at('e leva o livro',.19),742,215,.71,55)])
gest(H,e,'pensar',2.08,junto=True)
gest(B,at('Mostre nos dedos',.23,fim=True),'pensar',2.46,junto=True)
gest(B,o,'mostrar-dois',2.28)
gest(H,o,'mostrar-dois',2.14)
for n in range(2):put('anel',709+n*75,486,1,at('Duas As fichas',.33+n*.29),z,'restam-'+str(n))
shot(H,1.65,589,423,o,z,'medio-da-professora')
put('book',797,180,1.35,z,None,'levado')
gest(H,at(z,1.42),'escuta',1.73)
finish(1,[('guardar','Mostrar que dá para guardar.'),('ball','Identificar a bola da Debinha.'),('cartas','Descobrir o que o Dedé quer.'),('impasse','Mostrar o impasse.'),('livraria','Comprar o livro.'),('pago-2','Ver as fichas mudarem de lado.'),('restam-1','Conferir duas fichas com os dedos.')])
def avo():
 pele='#bd7653'
 cabelo='#dedced'
 tom='#523a53'
 a=b(47,260,37,155,16,tom)+b(116,260,37,155,16,tom)+b(29,392,61,28,13,NAVY)+b(110,392,61,28,13,NAVY)
 a+=b(23,167,154,128,45,'#9063cc')+b(78,116,44,74,22,pele)+p('M68 167Q100 195 132 167L101 230Z',WHITE)
 a+=arc('M53 247Q77 271 125 244','#7448ac',30)+arc('M159 205L169 242L115 244','#7544b9',29)
 a+=g(item('phone'),90,183,.64)+d(152,240,15,pele)+d(108,249,15,pele)+d(73,32,30,cabelo)
 a+=d(97,96,84,cabelo)+d(101,102,71,pele)+d(27,106,15,pele)+d(174,106,15,pele)
 a+=p('M25 102Q12 21 103 22Q187 19 176 102Q151 79 132 48Q109 79 25 102Z',cabelo)
 for x in [68,133]:
  a+=d(x,107,25,tom)+d(x,107,20,'#ffe5ce')+d(x,107,8,NAVY)+d(x+2,104,2,WHITE)+arc(f'M{x-12} 77q12 -5 23 0',cabelo,6)
 return a+arc('M94 104H107',tom,5)+arc('M86 144Q99 157 115 144',tom,5)+d(22,125,6,GOLD)+d(178,125,6,GOLD)
def baseJogo(t,esq,dir,num,fig):
 a=rect(7,8,874,536,36,WHITE)+g(item(fig),42,18,.88)+label(t,483,91,49,NAVY,646)
 for j,(nome,cor) in enumerate([(esq,'#d9ebff'),(dir,'#d4f9eb')]):
  x=37+j*420
  a+=rect(x,141,391,245,30,cor,4)+label(nome,x+157,201,40,NAVY,254)+d(x+339,186,35,WHITE)+label(str(num if j==0 else 0),x+339,200,41,NAVY)
 for k in range(num if num==10 else 2):
  a+=g(item('coin'),62+68*(k%5),218+k//5*78,.58)
 return a+rect(317,429,264,80,21,'#d5e3ef',4)+label('Conferir',449,484,41,NAVY)
def opcoes():
 a=rect(8,9,912,506,35,WHITE)+label('Usou dinheiro?',458,87,58,NAVY)
 for j,(k,txt) in enumerate(zip(pares,['Bola por livro','Livro por 3 reais','Lanche no Pix'])):
  x=29+j*299
  a+=rect(x,135,262,175,25,'#edf8ff',4)+g(pares[k],x+17,158,.75)+label(txt,x+130,281,32,NAVY,233)
 return a+g(placa('Com dinheiro','#d9ebff',381),48,361)+g(placa('Escambo','#d4f9eb',381),486,361)
s('avo',avo(),204,427)
s('familia',bandeja('Família','#d9ebff','#b8d8ff'),428,321)
s('lanchonete',bandeja('Lanchonete','#d4f9eb','#aae9d5'),428,321)
s('fluxo',arc('M14 49H191M158 14L192 49L158 85',DARK,19),209,102)
s('lancheira',g(lanche(),1,10)+label('R$ 4',196,97,60,NAVY),291,142)
s('pix',rect(16,11,194,341,29,NAVY)+b(29,34,169,268,13,WHITE)+label('Pix',113,125,55,DARK)+g(dupla,-25,146,1)+d(113,329,13,WHITE),227,366)
s('sigilo',rect(6,6,184,65,23,CREAM)+''.join(d(42+36*i,38,10,NAVY) for i in range(4)),199,79)
s('pagar',baseJogo('Livro por 3 fichas','Carteira','Livraria',5,'book'),892,557)
s('enviar',baseJogo('Lanche por 4 reais','Conta','Pix enviado',10,'phone'),892,557)
s('escolher',opcoes(),930,531)
s('cursor',ob('M8 9L23 117L50 92L78 135L105 117L73 74L116 61Z',WHITE,7),125,150)
s('ok',rect(6,6,264,80,21,BLUE,4)+label('Conferir',138,61,41,WHITE),279,94)
s('alvos',arc('M30 9H875Q903 9 903 37V147Q903 174 875 174H30Q9 174 9 147V37Q9 9 30 9Z',ORANGE,9),917,185)
for n in range(1,5):s('saldo-'+str(n),d(44,44,43,WHITE)+label(str(n),44,60,45,NAVY),90,90)
s('moldura',arc('M34 8H278Q304 8 304 34V95Q304 117 278 117H34Q8 117 8 95V34Q8 8 34 8Z',ORANGE,10),316,130)
for n in range(4):s('numero-'+str(n),ring(67,67,59,GOLD)+label(str(n+1),67,98,88,NAVY),135,135)
a='Mas quando um adulto'
m='Será que ele sumiu'
q=at('Não sumiu',.38)
w='saiu de uma conta'
u='Olha a conta'
i='na conta tem dez'
y='O lanche do passeio'
j='a avó paga'
f='Conte comigo'
t='Quem guarda'
l='O celular só'
h='Agora é a sua vez'
e='Toque em Conferir'
o='Depois pague'
z='Por fim'
r=inicia([act(H,219,134,1.12),act(B,1679,220,.96,u,t)])
r['tratamentoVoz']=dict(sha256='c6df5538ae3f685fc7b619768f08ff3db79481d2738e95d7a57ae4260dad7f3f',tempos=[[10.5,10.5],[11.5,11.53],[12.6,12.08],[12.77,12.38],[13,12.66],[13.11,13.02],[13.51,13.51]])
put('wallet',530,325,2.38,None,a)
put('shop',1186,244,3,None,a)
for n in range(3):put('coin',782+91*n,472,.8,None,a,'passa-'+str(n),mover=[move(at('ver o dinheiro',.25*n),1233+88*n,483,.93,128)])
gest(H,1.24,'apresentar')
put('avo',674,228,1.28,a,w,'vovo')
put('pix',996,228,1.44,a,w)
put('duvida',1380,343,1.6,'nem aparece',q)
gest(H,m,'escuta',1.32,junto=True)
put('coin',1354,324,1.64,q,w,'visivel')
put('familia',452,357,1,w,l)
put('fluxo',884,469,.9,'outra conta',l)
put('lanchonete',1089,357,1,'outra conta',l)
put('coin',473,468,.7,w,u,'mudou',mover=[move('foi para outra',1109,468,.98,89)])
put('avo',920,188,.67,u,f,'pessoa')
put('lancheira',1167,179,.92,y,t)
put('pix',791,163,.51,j,f,'aparelho')
tempos=['uma duas','duas três','três quatro','quatro fichas']
for n in range(10):
 x=471+75*(n%5)
 yy=469+85*(n//5)
 anim={}
 if n<4:
  em=tempos[n]
  anim=dict(mover=[move(em,1108+n*75,469,.53,110)])
  snd(at(em,.49),'madeira',.118)
  put('numero-'+str(n),910,268,1,em,tempos[n+1] if n<3 else 'chegam','total-'+str(n))
 put('coin',x,yy,.7,i,l,'ficha-'+str(n),**anim)
shot('familia',1.58,968,443,f,t,'detalhe')
put('bank',871,134,1.78,t,l)
put('bank',1148,239,2.75,l,h,'banco')
put('pix',532,193,1.19,l,h,'ordem')
put('fluxo',848,371,1,l,h,'envio')
put('sigilo',546,383,1.17,'a senha quem digita',h)
put('avo',1551,262,1.18,'a senha quem digita',h,'adulta')
put('pagar',587,184,1.09,h,o)
gest(H,h,'apresentar',1.4)
for n in range(3):
 put('coin',803+n*74,422,.632,h,o,'amostra-ficha-'+str(n),mover=[move(at('toque nas fichas',.17+n*.37),1112+n*74,422,.36,-56)])
put('cursor',940,559,.54,'Primeiro toque',at('toque nas fichas',.82),'onde',mover=[move(at('Primeiro toque',.43),837,459,.49)])
for n in range(3):
 for lado,saldo in enumerate([4-n,1+n]):
  put('saldo-'+str(saldo),949+458*lado,343,1,at('toque nas fichas',.46+n*.37),at('toque nas fichas',.83+n*.37) if n<2 else o,'atualiza-'+str(n)+'-'+str(lado),seca=True)
put('ok',926,645,1.09,at('toque nas fichas',.35),o,'verificar')
put('duvida',1046,493,.69,'responda à pergunta',o,'resposta')
put('moldura',909,628,1.07,e,o)
put('enviar',587,184,1.09,o,z)
put('escolher',555,200,1.04,z,None)
put('moldura',580,311,1,'toque num cartão','e no grupo','exemplo')
put('alvos',572,543,1,'e no grupo','A troca usa')
shot('pagar',1.52,1058,474,'Primeiro toque',o,'detalhe')
shot('enviar',1.52,1058,474,o,z,'detalhe')
shot('escolher',1.54,1039,472,z,None,'detalhe')
finish(2,[('passa-0','Recordar o pagamento do livro.'),('pix','Identificar o celular da avó.'),('familia','Comparar as contas.'),('ficha-0','Acompanhar o Pix no exemplo.'),('banco','Distinguir o banco do celular.'),('pagar','Localizar as fichas e Conferir.'),('enviar','Reconhecer a conta de brincadeira.'),('escolher','Comparar os três cartões sem dar a resposta.')])
