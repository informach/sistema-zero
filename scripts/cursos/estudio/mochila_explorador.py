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
 (DEST/f'olitef-explorador-fundamentos-a19-p{parte:02}.json').write_text(json.dumps(c.r,ensure_ascii=False,indent=2)+'\n','utf8')

def inicia(atores):
 c.r=start(atores)
 c.r['cenario']='clube-vila-rua'
 return c.r
def faixa(text,w=410,cor=WHITE):
 return rect(8,7,w-17,96,23,cor)+label(text,w/2,76,60,NAVY,w-44)

mochila=arc('M46 21V14 Q58 1 74 14V21',NAVY,7)+rect(8,52,104,51,9,MINT,5)+rect(19,20,82,91,23,BLUE,5)+b(25,27,70,23,12,'#7393ff')+rect(29,60,62,43,10,GOLD,4)+arc('M35 74H86M76 75V85',NAVY,4)+spark(60,40,.47,WHITE)+d(43,90,6,RED)
cadeado=arc('M31 65V44Q31 9 60 9Q89 9 89 44V65',NAVY,12)+rect(15,48,90,64,15,GOLD,6)+d(60,74,10,NAVY)+arc('M60 78V91',NAVY,8)
recado=ob('M35 10H504Q530 10 530 34V161Q530 185 504 185H138L72 218L77 185H35Q9 185 9 161V35Q9 10 35 10Z',CREAM)+g(cadeado,21,28,1.1)+label('Mande a senha',336,81,47,NAVY,349)+label('em segredo!',338,143,49,'#ad314a',345)
s('mochila',mochila)
s('mensagem',recado,540,228)
extras=dict(mochilaVila=(mochila,120,120),mensagemDesconto=(recado,540,228))
(ART/'explorador/mochila-vila.json').write_text(json.dumps({n:f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}">{o}</svg>' for n,(o,w,h) in extras.items()},indent=2)+'\n','utf8')

def contorno(w,h):
 return arc(f'M26 6H{w-26}Q{w-6} 6 {w-6} 26V{h-26}Q{w-6} {h-6} {w-26} {h-6}H26Q6 {h-6} 6 {h-26}V26Q6 6 26 6Z',ORANGE,10)
def loja(n,preco):
 return rect(7,7,387,362,35,WHITE)+label('Loja '+n,202,71,52,NAVY,320)+g(mochila,109,83,1.49)+label('R$ '+preco,201,344,65,NAVY,320)
def tabela(etapa):
 a=rect(7,7,912,667,31,'#eff8ff')+g(mochila,84,24,1.15)+label('A mesma mochila',531,122,62,NAVY,646)
 for i,col in enumerate([['','Loja A','Loja B'],['Preço','40','50'],['Frete','+ 15','+ 0'],['Total','55','50']]):
  for j,txt in enumerate(col):
   if not txt:continue
   x=29+218*i
   y=187+j*99
   atual=i==etapa+1
   a+=b(x,y,211,92,19,(DARK if atual else '#dcecff') if j==0 else '#dcecff' if i==0 else '#bcf3e0' if atual else WHITE)
   a+=label('?' if j and i>etapa+1 else txt,x+105,y+65,54,WHITE if not j and atual else NAVY,185)
 if etapa==0:a+=rect(300,493,312,72,23,WHITE,4)+arc('M332 511L356 529L332 547Z',NAVY,4)+label('Ver como',477,547,43,NAVY,212)
 if etapa<2:
  y=581-72*etapa
  a+=b(303,y,306,74,24,BLUE)+label(['Frete','Total'][etapa],427,y+54,48,WHITE,191)+arc(f'M526 {y+36}h48m-19 -18l19 18l-19 18',WHITE,6)+g(contorno(334,101),289,y-14)
 else:
  a+=label('Qual loja custa menos?',462,553,57,NAVY,822)
  for x,t in [(264,'A'),(500,'B')]:a+=rect(x,578,152,73,25,WHITE,4)+label(t,x+76,633,54,NAVY,90)
 return a
for i in range(3):s('desafio-loja-'+str(i),tabela(i),927,684)
for i,(n,valor,frete,total) in enumerate([('A','40','15','55'),('B','50','0','50')]):
 s('loja-'+str(i),loja(n,valor),403,378)
 s('mais-frete-'+str(i),faixa('+ '+frete+' de frete',401,CREAM),401,111)
 s('total-loja-'+str(i),faixa('R$ '+total,401,WHITE),401,111)
s('destaca-total',contorno(430,137),430,137)
s('pra-hoje',faixa('Só hoje!',341,GOLD),341,111)
s('preco-frete',faixa('Frete',290),290,110)
s('painel-venda',rect(11,12,834,421,29,NAVY)+b(19,24,818,390,18,WHITE)+rect(351,432,163,65,2,SKY)+arc('M258 501H603',NAVY,20),860,515)

a='Um anúncio da loja'
u='Na loja B'
q='Antes de correr'
y='O frete, que'
v='A loja A cobra'
l='Quarenta e quinze'
h='a loja B sai'
m='chega uma mensagem'
z='Eu mando a senha'
certo='O certo é parar'
w='mão aberta'
k='Muito bem'
r=inicia([act(H,211,135,1.1),act(B,1660,181,1.07),act(Z,1276,186,.85,at(z,-.26),certo)])
r['dialogos']=[dict(ator=Z,fala='Eu mando a senha e ganho o desconto?',tomada='fala-zappy-exp-fin-19',retiming=[[0,0],[.18,.19],[.33,.48],[.34,.61],[.63,.65],[1.2,1.19],[1.27,1.39],[1.51,1.52],[1.82,1.95],[2.27,2.53],[2.73,2.73]])]
r['tratamentoVoz']=dict(sha256='78d483db252b41545c5ac07a1879c6fde8875a6ecf8c23afaffc8bfaed2e8779',tempos=[[55.1,55.1],[55.94,55.98],[56.02,56.12],[56.33,56.33],[56.48,56.42],[56.76,56.96],[57.34,57.34]])
put('avo',1117,224,1.31,None,a)
put('painel-venda',427,219,.77,None,a)
put('mochila',646,287,1.85,'uma mochila',a)
put('loja-0',499,142,1.01,a,m)
put('pra-hoje',552,551,.85,'só hoje',u)
put('loja-1',1000,142,1.01,u,m)
gest(H,q,'escuta',5.01,junto=True)
gest(B,q,'pensar',5.12,junto=True)
put('preco-frete',796,567,1,y,v)
put('caixasuco',874,697,.78,'Foi assim',v)
put('mais-frete-0',501,542,1,'mais quinze',m)
put('mais-frete-1',1001,542,1,'entrega sem cobrar',m)
put('total-loja-0',502,675,1,'dão cinquenta e cinco',m)
put('total-loja-1',1001,675,1,'Com tudo junto',m)
put('destaca-total',988,661,1,h,m)
shot('loja-0',1.2,954,495,l,'A pressa','detalhe')
gest(B,'A pressa','apresentar',2.22,alvo='total-loja-1')
put('painel-venda',432,242,.77,m,None,'tela-final')
put('mensagem',484,286,1.04,m,at(k,.25))
gest(B,m,'surpresa',1.82)
gest(H,'Não Zappy','mao-pare',1.92)
put('avo',1156,236,1.31,certo,None,'avo-ajuda',mover=[move('e chamar',1203,242,.89)])
gest(H,'e chamar','apresentar',1.55,alvo='avo-ajuda')
gest(B,w,'mao-pare',5.36,junto=True)
gest(H,w,'mao-pare',5.35,junto=True)
gest(B,at(k,.72),'comemorar',1.63)
put('mochila',662,304,1.72,k,None,'tela-segura')
finish(1,[('mochila','A mesma mochila em duas lojas.'),('pra-hoje','O anúncio pede pressa.'),('mais-frete-0','A primeira loja cobra pela entrega.'),('destaca-total','Comparação do preço com o frete.'),('mensagem','A mensagem não tem botão nem campo.'),('avo-ajuda','A avó se aproxima e Debinha faz o sinal de parar junto com a criança.'),('tela-segura','A tela volta a mostrar a mochila.')])

def mesa():
 return rect(8,8,942,408,33,WHITE)+b(24,26,447,370,23,'#d8edff')+b(487,26,446,370,23,'#cef7e9')
s('mesa-lanche',mesa(),959,427)
for i,pergunta in enumerate(['Quantas fichas saíram?','Quantas fichas ficaram?']):
 s('contar-'+str(i),faixa(pergunta,821),821,110)
s('aro-saida',contorno(458,384),458,384)
s('contando',contorno(122,124),122,124)
s('ficha-conta',item('coin'))
s('pao-loja',item('bread'))
ouvido=ob('M44 107Q28 102 28 76Q1 28 37 12C80 -9 123 27 95 65C78 86 79 118 44 107Z','#ffc697')+arc('M40 52C35 23 81 21 80 50C78 68 57 56 59 76Q61 91 46 88',NAVY,6)
lupa=arc('M67 66L107 107',NAVY,21)+arc('M67 66L107 107',BLUE,12)+ring(45,45,34,SKY)+arc('M29 43Q30 30 44 28',WHITE,7)
visto=ring(60,60,49,MINT)+arc('M32 60L52 81L89 39',WHITE,12)
for n,o in [('ouvido',ouvido),('lupa',lupa),('visto',visto)]:s('pista-'+n,o)
def placar(a,b2):
 v=rect(7,7,865,481,30,WHITE)
 for i,(txt,num) in enumerate([('Ficaram',a),('Saíram',b2)]):
  x=24+422*i
  v+=b(x,20,404,451,21,'#dfeeff' if not i else '#ddf8ed')+label(txt,x+161,91,60,NAVY,250)+d(x+335,69,44,WHITE)+label(str(num),x+335,90,62,NAVY,63)
 return v
for i in [0,1,2,3,4]:s('lado-'+str(i),placar(8-i,i),879,496)
s('lado-fim',placar('?',3),879,496)
s('aro-vez',contorno(421,469),421,469)
s('botao-confira',b(7,7,312,88,24,BLUE)+label('Conferir',137,70,53,WHITE,226)+arc('M254 52l12 14l26 -31',WHITE,6),326,103)
s('modo-exemplo',rect(7,7,312,88,24,WHITE,4)+label('Ver como',178,68,46,NAVY,229)+arc('M31 34L56 51L31 69Z',NAVY,5),326,103)
s('conferir-inativo',b(7,7,312,88,24,'#deebf7')+label('Conferir',137,70,53,NAVY,226)+arc('M254 52l12 14l26 -31',NAVY,6),326,103)
s('opcoes-vez',''.join(rect(15+197*i,7,161,82,21,WHITE,4)+label(str(n),95+197*i,68,60,NAVY,130) for i,n in enumerate([3,5,8])),596,98)
s('aro-confira',contorno(340,125),340,125)

a='Na mesa de Dedé'
u='três fichas saíram'
q='De que lado'
v='Do lado direito'
n='A pergunta pode mudar'
m='Com estas mesmas'
h='dá para perguntar'
j='Chegou o último'
k='Agora é a sua vez'
w='Primeiro compare'
f1='e depois em Total'
f2='Qual loja cobra'
z='E se aparecer'
l='Depois vem o lanche'
e='Toque numa ficha'
extra='Se passar uma'
volta='toque nela de novo'
t='Quando as três'
x='A pergunta vai mudar'
y='Você chegou até'
r=inicia([act(H,212,135,1.1),act(D,1663,181,1.08)])
put('pista-ouvido',876,286,1.77,None,a)
# A ficha da direita, no exemplo, atravessa antes de a pergunta aparecer.
for it,(de,ate) in enumerate([(a,n),(m,j)]):
 put('mesa-lanche',481,332,1,de,ate,'base-'+str(it))
 put('pao-loja',1201,454,1.54,u if not it else m,ate,'lanche-'+str(it))
 for i in range(8):
  antes=(528+(i%4)*96,424+(i//4)*132)
  depois=(1016+(i-5)%2*101,422+(i-5)//2*131)
  xx,yy=depois if it and i>4 else antes
  opts={}
  if not it and i>4:opts['mover']=[move(at(u,.66*(7-i)),*depois,.59,44)]
  put('ficha-conta',xx,yy,.76,de,ate,'conta-'+str(it)+'-'+str(i),**opts)
put('contar-0',547,164,1,'A pergunta quer saber',n)
gest(H,q,'escuta',4.43,junto=True)
gest(D,q,'pensar',4.47,junto=True)
put('aro-saida',961,351,1,v,n)
for i,(em,ate) in enumerate([('Uma duas três','duas três'),('duas três',at('três',0,2)),(at('três',0,2),n)]):
 put('contando',1002+i%2*101,404+i//2*131,1,em,ate,'destacar-'+str(i))
shot('base-0',1.38,962,466,v,n,'detalhe')
put('pista-ouvido',503,282,1.89,n,m,'ouvir')
put('pista-lupa',849,282,1.89,'achar a palavra',m)
put('pista-visto',1175,282,1.89,'conferir se',m)
gest(H,'escutar a pergunta','apresentar',1.58,alvo='ouvir')
gest(D,'procurar no desenho','apresentar',1.98,alvo='pista-lupa')
put('contar-1',547,164,1,h,j)
put('aro-saida',498,351,1,'o que muda',j,'lado-esquerdo')
gest(H,'o que muda','apresentar',1.86,alvo='lado-esquerdo')
gest(D,j,'comemorar',1.77)
gest(H,k,'apresentar',1.18)
for i,(de,ate) in enumerate([(w,f1),(f1,f2),(f2,z)]):
 key='desafio-loja-'+str(i)
 put(key,497,149,1,de,ate,seca=True)
 shot(key,1.19,960,493,de,ate,'detalhe')
put('mensagem',610,295,1.31,z,l)
gest(D,'pedindo a senha','mao-pare',2.13)

s('toque-ficha',arc('M49 5A44 44 0 1 0 49.1 5',BLUE,8),99,99)
# Três fichas viajam e uma quarta vai e volta antes de conferir.
fa=at(e,.22)
fb=at('como ela passa',.11)
fc=at('lado Saíram',.09)
for i,(de,ate,estado) in enumerate([(l,fa,'0'),(fa,fb,'1'),(fb,fc,'2'),(fc,extra,'3'),(extra,volta,'4'),(volta,x,'3'),(x,y,'fim')]):
 put('lado-'+estado,520,229,1,de,ate,'pares-lanche-'+str(i),seca=True)
for i in range(8):
 xx=615+(i%2)*121
 yy=353+(i//2)*82
 opts={}
 if i>3:
  k2=7-i
  inicio=[fa,fb,fc,extra][k2]
  opts['mover']=[move(inicio,1039+k2%2*121,353+(k2//2)*82,.59,52)]
  if i==4:opts['mover'].append(move(volta,xx,yy,.58,58))
 put('ficha-conta',xx,yy,.66,l,y,'pratica-'+str(i),**opts)
for i,(tx,ty,marca,desloc) in enumerate([(726,590,e,.22),(605,590,'como ela passa',.11),(726,508,'lado Saíram',.09),(605,508,extra,0),(1150,425,volta,0)]):
 put('toque-ficha',tx,ty,1,at(marca,desloc-.39),at(marca,desloc+.03),'toque-moeda-'+str(i),seca=True)
put('modo-exemplo',812,728,.9,l,fa)
put('conferir-inativo',812,817,.9,l,fa)
put('botao-confira',800,760,1,fa,x)
put('aro-confira',794,750,1,'toque em Conferir',x)
put('aro-vez',536,241,1,'Sem mexer',y)
put('opcoes-vez',662,754,1,x,y)
gest(D,y,'comemorar',2.59)
for i,(fig,em) in enumerate([('ouvido',y),('lupa','olhar e conferir'),('visto',at('olhar e conferir',.46))]):
 put('pista-'+fig,536+i*308,331,1.8,em,None,'fecha-'+str(i))
finish(2,[('base-0','Oito fichas. Três viajam para o lanche.'),('aro-saida','Só depois da pergunta, destaque o lado direito.'),('pista-lupa','Escute, procure e confira.'),('lado-esquerdo','As fichas continuam no lugar e muda o lado que interessa.'),('desafio-loja-0','Frete abre a segunda coluna.'),('desafio-loja-1','Total abre a última coluna.'),('mensagem','O que fazer com o pedido da senha?'),('pares-lanche-0','Oito fichas do lado Ficaram.'),('pratica-4','Desfaça o toque a mais.'),('aro-confira','O botão Conferir aparece embaixo das fichas.'),('aro-vez','O olhar muda de lado sem mexer nas fichas.')])
