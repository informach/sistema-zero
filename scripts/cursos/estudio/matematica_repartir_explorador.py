"""Detetives dos números e das formas. Repartir, metade e dobro."""
from json_editorial import salvar_json
import re
import clube_explorador as c
from clube_explorador import (
 BASE,H,B,D,Z,NAVY,BLUE,SKY,MINT,DARK,CREAM,WHITE,GOLD,ORANGE,RED,
 g,d,b,rect,ring,ob,arc,p,label,save,spark,at,act,add,move,snd,
 start,gest,shot,intro,cloud,tree,flower,group
)
DEST=BASE/'art/aulas/receitas/matematica-olimpica-explorador'
DEST.mkdir(parents=True,exist_ok=True)
def s(n,a,w=120,h=120):save('detetive-repartir-'+n,a,w,h)
def put(n,x,y,k,de,ate,key=None,**opts):add('detetive-repartir-'+n,x,y,k,de,ate,key or n,**opts)
def finish(parte,events):
 c.r['situacoes']=[dict(acao=t,ilustracao=k) for k,t in events]
 salvar_json(DEST/f'video-23-{parte}.json',c.r)

def inicia(atores):
 c.r=start(atores)
 return c.r


PINK='#ff7696';TEAL='#39d3b0';YEL='#ffbc32';VIO='#ae92ff';CYAN='#47c9ff'
def faixa(n,txt,x,y,t,u,w=350,k=65,cor=CREAM,**kw):
 s(n,rect(5,5,w-10,92,23,cor,5)+label(txt,w/2,74,k,NAVY,w-26),w,103)
 put(n,x-w/2,y,1,t,u,**kw)
def foco(n,x,y,w,h,t,u,cor=BLUE,**kw):
 s(n,arc(f'M6 6H{w-6}V{h-6}H6Z',cor,9),w,h)
 put(n,x,y,1,t,u,**kw)

def prato():
 return ring(161,161,150,WHITE,7)+ring(161,161,132,'#dff3ff',6)+ring(161,161,117,'#f2fbff',5)
def biscoito():
 return ring(45,45,39,'#bf682d',4)+d(43,40,35,'#ffba6a')+arc('M21 32Q25 21 37 19','#ffe4a9',6)+''.join(d(x,y,r,'#7a3922')for x,y,r in [(21,49,6),(47,33,6),(62,50,7),(36,63,6),(62,21,4)])
s('prato',prato(),322,322)
s('biscoito',biscoito(),90,90)
s('carta',rect(6,6,112,150,13,WHITE)+b(16,16,92,130,10,BLUE)+spark(61,78,1.05,YEL)+d(35,37,7,WHITE)+d(89,127,7,WHITE),126,166)
def pratos(k,t,u,biscoitos=False):
 for i in range(3):
  put('prato',449+350*i,414,1,t,u,k+'-prato-'+str(i),seca=True)
  if biscoitos:
   for j in range(5):
    x,y=pos(i,j)
    put('biscoito',x,y,.79,t,u,k+'-doce-'+str(i)+'-'+str(j),seca=True)
def pos(i,j):
 x,y=[(-44,-77),(44,-77),(-80,8),(80,8),(0,70)][j]
 return 575+350*i+x,538+y

A='a debinha tem';Q='quantos biscoitos vão';E=at('eu coloco',.22);R='pronto usei';U='mais um em cada';L='mais uma volta';T='e com os três';K='cinco em cada';V='para escrever';M='repartir é dar';C='vamos conferir';I='olha chegou';P='é como dar';G='volte aos';Y='cada prato ficou'
r=inicia([act(H,229,147,1.14),act(B,1673,210,1.1,A)])
r['tratamentoVoz']=dict(sha256='bef0d2a75a82f20a8dbe5ea4c6aa49ce1ab8ac824ffb3ca632e3d70c84b59e57',tempos=[[81.76,81.76],[82.86,82.95],[83.48,83.29],[83.81,83.81],[88.19,88.22],[88.82,88.63],[88.93,88.92],[89.39,89.39]])
intro(A)
pratos('mesa',A,P)
gest(B,'e três pratos','apresentar',1.86,alvo='mesa-prato-2')
gest(H,Q,'escuta',4.56,junto=True)
gest(B,Q,'pensar',4.45,junto=True)
shot('mesa-prato-1',1.41,960,540,E,M,'detalhe')
for j in range(5):
 for i in range(3):
  x,y=pos(i,j)
  t=[['um no primeiro','um no segundo','um no terceiro'][i],at(U,.57*i),at(L,.47*i),at('outra volta quatro',.42*i),at(T,.47*i)][j]
  put('biscoito',423+(j*3+i)*72,272,.79,A,P,'rodada-'+str(j)+'-'+str(i),mover=[move(t,x,y,.47,28)])
for i in range(3):
 faixa('cinco-'+str(i),'5',611+i*350,742,K,M,134,57,YEL)
for i,(v,t) in enumerate(zip(['15','÷','3','= 5'],['começo com','esse sinal','divido pelos','quinze dividido'])):
 faixa('divisao-'+str(i),v,[697,862,1001,1193][i],264,t,C,182 if i==0 else 125 if i<3 else 228,76,TEAL if i==2 else CREAM)
foco('terca',439,403,341,346,'e o tanto',C)
faixa('prova','3 × 5 = 15',960,255,'três pratos com',I,550,75)
put('biscoito',924,254,.79,I,P,'extra',mover=[move('num prato só',925,526,.82,0),move('como não vamos',923,254,.83,0)])
gest(H,'aquele prato','apresentar',1.67,alvo='mesa-prato-1')
faixa('resto','resto',1174,240,'o que sobra',P,224,56,YEL)
for j in range(7):
 m=[move(at('uma para cada pessoa',.55*(6-j)),499+(6-j)%3*372+(6-j)//3*58,579,.57,48)] if j>0 else []
 put('carta',872+6*j,271,1.03,P,G,'carta-'+str(j),mover=m)
pratos('volta',G,None,True)
put('biscoito',924,254,.79,G,None,'fora')
foco('olhe',789,403,341,346,'olhe um prato',None)
gest(B,'mostre nos dedos','mao-pare',6.35,junto=True)
gest(H,'mostre nos dedos','escuta',5.93,junto=True)
faixa('dedos','5',960,748,at(Y,.31),None,161,64,YEL)
faixa('de-fora','resto',1174,240,'o biscoito que',None,224,56)
finish('ideia',[('mesa-prato-0','Ver os três pratos do lanche.'),('rodada-0-2','Um biscoito por prato a cada volta.'),('divisao-1','Entender o sinal de dividir.'),('terca','Uma parte de três.'),('prova','Juntar os três grupos.'),('extra','Testar se é possível repartir o biscoito inteiro.'),('carta-0','Uma carta sem outra volta completa.'),('olhe','Mostrar com a Debinha quantos biscoitos há em um prato.')])

def carro(cor):
 a=ob('M8 46Q8 33 31 32L48 10Q52 5 67 5H99Q111 5 121 31L148 36Q162 40 156 65H9Z',cor,5)
 a+=ob('M43 31L57 12H76V31ZM85 12H99L111 31H85Z',WHITE,3)
 a+=d(142,47,6,YEL)+b(15,41,11,9,3,RED)
 for x in [39,125]:a+=d(x,66,16,NAVY)+d(x,66,8,WHITE)
 return a
for i,v in enumerate([PINK,CYAN,YEL,TEAL]):s('carro-'+str(i),carro(v),164,86)
s('caixa',ob('M9 93L55 18H391L431 93V386H9Z','#995e39')+rect(20,95,400,281,16,'#ffe1a2',4)+arc('M54 29H388','#fecc77',9),440,397)
s('tapete',rect(5,5,430,380,46,TEAL)+rect(23,23,394,346,30,'#a8f0db',4),440,390)
A='a debinha dividiu';V='o dedé tem';Q='quantos carrinhos vão';H2=at('para achar a metade',.3);L='um carrinho na';W='e o dobro também';T='para achar o dobro';G='olhe os oito';U='agora imagine';K='e se eu';R='então a metade';S='você também';J='no jogo';F='depois divida';D3='no desafio';I='no final crie';X='qual número';Y='reparta vinte';E='quando a história'
r=inicia([act(H,229,147,1.14),act(D,1674,211,1.05,V),act(Z,1460,82,.63,at(W,-.6),G)])
r['dialogos']=[dict(ator=Z,fala='E o dobro, também reparte?',tomada='fala-zappy-exp-mat-23',retiming=[[0,0],[.11,.06],[.19,.27],[.41,.33],[1.02,1],[1.25,1.19],[2.44,2.44]])]
r['tratamentoVoz']=dict(sha256='cc4520422d5cc35463e7f0221242f129d7ac8ba9229c366b05b6fc7c148dd1cf',tempos=[[13.5,13.5],[14.21,14.28],[14.29,14.71],[15.04,15.07],[16.44,16.44],[17.3,16.92],[17.42,17.15],[17.48,17.4],[17.49,17.49],[29.20,29.20],[29.7,29.79],[29.73,30.19],[29.76,30.28],[30.35,30.36],[30.81,30.81]])
intro(A)
pratos('relembre',A,V,True)
faixa('um-terco','15 ÷ 3 = 5',960,245,'cinco biscoitos em',V,490)
put('caixa',475,391,1,V,G)
put('tapete',1005,399,1,V,G)
gest(H,Q,'escuta',4.55,junto=True)
gest(D,Q,'pensar',4.56,junto=True)
shot('caixa',1.44,960,526,H2,'a metade de oito','detalhe')
for i in range(8):
 j=i//2
 t=[L,'um no tapete'][i] if i<2 else at('vou fazer assim',.31*(i-2))
 put('carro-'+str(j),459+126*i,267,.72,V,G,'brinquedo-'+str(i),mover=[move(t,555+530*(i%2)+154*(j%2),535+106*(j//2),.62,37)])
for i,t in enumerate(['quatro na caixa','quatro no tapete']):faixa('meio-'+str(i),'4',693+532*i,267,t,G,161)
gest(H,W,'escuta',2.11)
def frota(k,y,t,u):
 for i in range(8):
  put('carro-'+str(i%4),489+i*118,y,.65,t,u,k+'-'+str(i),seca=True)
frota('oito',266,G,R)
frota('dobro',399,'mais oito bem',R)
frota('triplo',532,'dezesseis mais oito',R)
shot('oito-0',1.42,960,518,G,R,'detalhe')
faixa('dobrar','8 + 8 = 16',960,697,'oito mais oito dezesseis','dezesseis mais oito',501)
faixa('triplicar','8 + 8 + 8 = 24',960,697,'mais oito vinte',R,692)
faixa('metade','8 ÷ 2 = 4',960,344,R,S,481,72,CYAN)
faixa('duas-vezes','8 + 8 = 16',960,555,'e o dobro junta',S,546,72,YEL)
frota('colegas',396,S,J)
foco('quatro-a',467,373,494,112,'entre dois amigos',J)
foco('quatro-b',963,373,494,112,'entre dois amigos',J,RED)
faixa('inventar','8 ÷ 2 = ?',960,583,'dividiu oito',J,450)
gest(D,'quantos carrinhos cada','pensar',1.71)
def toque(k,x,y,t,u):
 add('detetive-dedo',x-52,y-5,1,t,u,k,frente=True,seca=True)
def bot(txt,x,y,w,fill=WHITE,cor=NAVY):
 a=rect(x,y,w,73,18,fill,4)
 if txt=='↶':return a+g(arc('M18 28A22 22 0 1 1 19 51M16 10V31H33',WHITE,6),x,y)
 if txt.startswith('✓'):return a+g(arc('M84 39L97 52L120 22',WHITE,8),x,y)+label('Conferir',x+235,y+51,45,WHITE,197)
 return a+label(txt,x+w/2,y+51,40,cor,w-17)
def controles():
 return bot('?',246,477,78,YEL)+bot('↶',340,477,78,PINK)+bot('✓ Conferir',438,477,398,'#069976',WHITE)

def macas(pontos,star=False):
 if star:
  return ob(''.join(f'M{x} {y-19}l6 12 14 2 -10 10 2 14 -12 -7 -12 7 2 -14 -10 -10 14 -2Z'for x,y in pontos),YEL,2)
 return ob(''.join(f'M{x} {y-10}c-25 -14 -21 35 0 25c20 10 25 -38 0 -25Z'for x,y in pontos),'#ff5558',2)+p(''.join(f'M{x} {y-9}q-1 -14 14 -11q-4 10 -14 11'for x,y in pontos),'#078658')+arc(''.join(f'M{x-9} {y-2}l2 -3'for x,y in pontos),WHITE,3)
def cxs(star):
 return [408,672] if star else [295,540,785]
def quadro(star):
 a=rect(6,5,1065,463,32,WHITE,4)+rect(51,21,978,80,19,'#fff2bc',3)+bot('+ 1 para cada',374,383,332,BLUE,WHITE)+controles()
 for x in cxs(star):
  a+=ring(x,211,89,'#eaf2ff',4)+ring(x,211,78,'#eaf2ff',3)+bot('−',x-40,305,80,WHITE,BLUE)
 return a
def dividir(n,st,t,u,star=False):
 pontos=[(540+(j-(st[0]-1)/2)*52,62)for j in range(st[0])]
 a=''
 for x,v in zip(cxs(star),st[1:]):
  if not v:a+=label('+',x,230,57,BLUE)
  for i in range(v):
   cols=3 if star else 2
   li=(v+cols-1)//cols
   tam=min(v-i//cols*cols,cols)
   pontos.append((x+41*(i%cols-(tam-1)/2),211+41*(i//cols-(li-1)/2)))
 s(n,a+macas(pontos,star),1080,565)
 put(n,420,221,1,t,u,seca=True)
def tap(t,k,x,y,larg=.45):
 toque(k,420+x,221+y,t,dict(t,offset=t['offset']+larg))
def shift(t,delta):return dict(t,offset=t['offset']+delta)
CH='toque em conferir para';DOB='ela pede';FD='depois de conferir ela'
s('jogo',quadro(False),1080,565)
s('estrelas',quadro(True),1080,565)
put('jogo',420,221,1,J,F,seca=True)
shot('jogo',1.4,960,516,'toque em cada prato',F,'detalhe')
seq=[(12,0,0,0),(11,1,0,0),(10,1,1,0),(9,1,1,1),(6,2,2,2),(3,3,3,3),(2,4,3,3),(1,4,4,3),(0,5,4,3),(1,4,4,3),(0,4,4,4)]
acts=[(at('toque em cada prato',.3),295,211),(at('toque em cada prato',1.09),540,211),(at('toque em cada prato',1.85),785,211),(at('com um toque',.51),540,416),(at('com um toque',1.84),540,416),(at('se colocar demais',.05),295,211),(at('se colocar demais',.65),540,211),(at('se colocar demais',1.21),295,211),(at('toque no menos',.33),295,339),(at('depois no prato',.44),785,211)]
times=[J]+[shift(t,.18)for t,x,y in acts]+[F]
for i,(st,t,u)in enumerate(zip(seq,times,times[1:])):dividir('passo-'+str(i),st,t,u)
for i,(t,x,y) in enumerate(acts):tap(t,'toque-'+str(i),x,y)
foco('dar',783,596,353,93,'olhe o botão','com um toque')
tap(at(CH,.22),'conferir',623,514,.68)
foco('uma-terca',607,325,214,215,'para achar a terça',F)
put('estrelas',420,221,1,F,DOB,seca=True)
shot('estrelas',1.38,960,516,F,DOB,'detalhe')
ts=[F]+[at('divida as catorze',.37+i*.47)for i in range(7)]+[DOB]
for i,(t,u) in enumerate(zip(ts,ts[1:])):
 dividir('estrelas-rodada-'+str(i),[14-2*i,i,i],t,u,True)
 if i:tap(shift(t,-.1),'juntos-'+str(i),540,417,.23)
tap(at(FD,.24),'dobro-pergunta',640,514)
s('catorze',rect(4,4,459,195,27,WHITE,4)+macas([(64+56*(i%7),63+71*(i//7))for i in range(14)],True),468,206)
put('catorze',459,367,1,DOB,D3)
put('catorze',990,367,1,'pense em dois grupos',D3,'outras')
faixa('quatorze','14 + 14 = ?',960,640,'pense em dois grupos',D3,528)

s('grupos',rect(5,5,1066,557,27,WHITE,4)+label('triplo de 4',540,72,48,NAVY)+label('grupos',373,349,38,NAVY)+label('em cada grupo',707,349,38,NAVY)+bot('−',245,366,84,WHITE,BLUE)+bot('+',417,366,84,BLUE,WHITE)+bot('−',579,366,84,WHITE,BLUE)+bot('+',751,366,84,BLUE,WHITE)+controles(),1080,570)
put('grupos',420,221,1,D3,I,seca=True)
shot('grupos',1.42,960,525,D3,I,'detalhe')
tr=[D3]+[at('use o mais de grupos',.52+.82*j)for j in range(3)]+[at('em cada grupo deixe',.36+.6*j)for j in range(3)]+[I]
for i,(t,u) in enumerate(zip(tr,tr[1:])):
 k='grupo-'+str(i);n=min(i,3);m=max(i-2,1)
 a=label(str(n),373,423,56,NAVY)+label(str(m),707,423,56,NAVY)
 for j in range(n):
  a+=rect(540-36*m,92+74*j,72*m,67,18,'#e5efff',2)+macas([(540+62*(o-(m-1)/2),126+74*j)for o in range(m)])
 s(k,a,1080,570);put(k,420,221,1,t,u,seca=True)
 if i:tap(shift(t,-.14),'aumenta-'+str(i),459 if i<4 else 793,401,.33)
tap(at('depois de conferir imagine',.12),'pergunta',641,518)
s('outra',rect(4,4,468,69,17,YEL,4)+label('14 maçãs',236,57,53,NAVY),476,80)
put('outra',722,228,1,'imagine que você',I,seca=True)
s('opcoes',rect(4,4,800,99,19,WHITE,4)+''.join(bot(txt,24+262*i,16,229,'#e6eeff')for i,txt in enumerate(['0','2','4'])),810,112)
put('opcoes',555,689,1,'imagine que você',I,seca=True)
def historia(k,t,u,txt,op,i):
 a=rect(6,5,1068,566,29,WHITE)+label('20 ÷ 4',540,102,74,NAVY)+controles()+rect(29,145,1022,140,23,'#ffefbf',3)+label(txt,540,225,42,NAVY,979)
 if op:
  w=918/len(op)
  a+=ring(78,370,32,BLUE,3)+label(str(i),78,387,43,WHITE)
  for j,z in enumerate(op):a+=bot(z,131+w*j,334,w-16,'#e7eeff')
 else:a+=label('Quantas cada um ganhou?',540,387,58,BLUE)
 s(k,a,1080,586);put(k,420,216,1,t,u,seca=True)
TT=['escolha quem vai','quem vai repartir','e o que vai repartir','termine perguntando']
historia('historia',I,TT[0],'1   repartiu   2   3   igualmente entre   ___ .   ?',['A Debinha','O Dedé','A Helena'],1)
historia('escolher',TT[0],TT[2],'1   repartiu   2   3   igualmente entre   ___ .   ?',['A Debinha','O Dedé','A Helena'],1)
toque('nome',702,583,TT[1],TT[2])
historia('total',TT[2],at(TT[2],.85),'A Debinha repartiu   2   3   igualmente entre   ___ .   ?',['4','20'],2)
tap(at(TT[2],.27),'vinte',806,366,.48)
historia('objeto',at(TT[2],.85),TT[3],'A Debinha repartiu 20   3   igualmente entre   ___ .   ?',['figurinhas','bolinhas','conchas'],3)
tap(at(TT[3],-.63),'figurinhas',276,365,.57)
historia('amigos',TT[3],at(Y,1.75),'A Debinha repartiu 20 figurinhas igualmente entre  ___ .   ?',['4 amigos','20 amigos'],4)
gest(H,X,'escuta',6.7,junto=True)
gest(D,'quantos amigos','pensar',6.2,junto=True)
foco('amigos-quatro',538,541,468,92,Y,at(Y,1.75))
tap(at(Y,1.1),'escolhe-amigos',336,367,.6)
historia('perguntar',at(Y,1.75),E,'A Debinha repartiu 20 figurinhas igualmente entre 4 amigos.', ['Quantas cada um ganhou?','Quantas são ao todo?'],5)
tap(at(E,-.65),'pergunta-final',336,367,.61)
historia('conclusao',E,None,'A Debinha repartiu 20 figurinhas igualmente entre 4 amigos.',[],5)
tap(at('toque em conferir e escolha',.21),'conferir-historia',633,505,.85)
finish('aplicar',[('relembre-prato-0','Conferir a terça parte.'),('caixa','Repartir os oito carrinhos entre caixa e tapete.'),('dobro-0','Juntar duas coleções iguais.'),('triplo-0','Acrescentar mais uma.'),('quatro-a','Contar a metade.'),('jogo','Distribuir as maçãs.'),('dar','Acionar o botão de distribuir uma por prato.'),('uma-terca','Contar só um prato.'),('catorze','Comparar metade e dobro.'),('grupos','Montar três fileiras.'),('outra','Imaginar a sobra.'),('amigos','Distinguir o total e a quantidade de amigos.')])
