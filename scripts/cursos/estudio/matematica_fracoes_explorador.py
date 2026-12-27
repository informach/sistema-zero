"""Detetives dos números e das formas. Partes do inteiro."""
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
def s(n,a,w=120,h=120):save('detetive-fracoes-'+n,a,w,h)
def put(n,x,y,k,de,ate,key=None,**opts):add('detetive-fracoes-'+n,x,y,k,de,ate,key or n,**opts)
def finish(parte,events):
 c.r['situacoes']=[dict(acao=t,ilustracao=k) for k,t in events]
 salvar_json(DEST/f'video-24-{parte}.json',c.r)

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


def morango():
 a=ob('M48 22C16 7 -5 35 14 67Q48 129 82 67C101 35 81 6 48 22Z','#ff4e63',5)
 a+=p('M18 58Q10 35 34 32Q23 44 18 58Z','#ffb6c4')+p('M28 81Q74 86 84 40Q86 63 60 88Q45 104 28 81Z','#d82a4d')
 for x,y in [(33,49),(55,42),(67,57),(46,64),(48,81),(28,65)]:a+=b(x-2,y-4,5,8,2,'#fff2bb')
 return a+ob('M48 33Q36 41 24 35L34 24L18 16Q34 11 41 16L43 4H55L56 16Q65 10 79 16L63 25L72 35Q59 42 48 33Z','#57d48e',4)
def bolo(w):
 # Todas as fatias têm a mesma altura e as mesmas camadas de recheio.
 a=rect(3,65,w-6,116,10,'#a55837',5)+b(6,135,w-12,17,4,'#ffdbc2')
 a+=rect(3,4,w-6,110,12,'#ff97b6',5)
 for i in range(int((w-8)//42)):
  x=i*42+23
  a+=d(x,111,16,'#ff97b6')+arc(f'M{x-16} 112q16 31 32 0','#e34f7f',3)
 a+=b(11,12,w-22,86,9,'#ffe1c7')
 q=max(1,round(w/80))
 for j in range(q):
  x=w*(j+.5)/q
  a+=g(ob('M48 22C16 7 -5 35 14 67Q48 129 82 67C101 35 81 6 48 22Z','#ff4e63',5)+p('M48 33Q32 41 18 16L40 16L44 4H55L56 16H79Q66 40 48 33Z',DARK)+arc('M31 53l1 2M58 48l1 2M46 73l1 2',CREAM,6),x-21,30,.44)
 return a
def barra(n,marcas=(),w=800,h=140):
 a=rect(4,4,w-8,h-8,15,'#6b3e1f',4)
 t=(w-14)/n
 for i in range(n):
  x=8+t*i
  a+=b(x,9,t-3,h-18,7,'#82502e')+b(x,9,t-8,h-25,6,'#ffd7a2')+b(x+6,16,t-14,h-32,6,'#ff9239' if i in marcas else '#b97f52')
  if i in marcas:a+=arc(f'M{x+t/2-18} {h/2}l12 12 22 -25',NAVY,8)
 return a
s('inteiro',bolo(720),720,186)
s('pedaco',bolo(240),240,186)
s('morango',morango(),96,102)
s('tres',bolo(240)+g(bolo(240),240,0)+g(bolo(240),480,0),720,186)
s('desigual',bolo(310)+g(bolo(100),310,0)+g(bolo(310),410,0),720,186)
s('pratinho',rect(5,5,778,244,55,WHITE,7)+rect(20,19,748,215,42,'#bce9f7',4),788,254)

A='pra dividir com';C='olhe dois';Q='se você fosse';L=at('o segundo',.26);R='cada pessoa ganha';N='o nome da parte';M='quando corto';T='em três cada';U='e se eu';V='em cinco';X='em dez cada';J='olhe essas';W='voltamos';Y='pode apontar'
r=inicia([act(H,229,147,1.14),act(D,1671,173,1.1,A)])
r['tratamentoVoz']=dict(sha256='f5a44aa7242a217d49bea43de24c16c230162331663e01e5c1db9ae2e9c75674',tempos=[[8.05,8.05],[8.26,8.88],[8.38,9.22],[9.26,9.26],[17.38,17.38],[17.83,18.37],[17.93,18.55],[17.99,18.85],[18.89,18.89],[19.18,19.18],[19.57,19.86],[19.63,20.18],[20.22,20.22],[56.01,56.01],[56.51,56.98],[56.59,57.26],[57.29,57.29]])
intro(A)
put('pratinho',566,388,1,A,C,'inicio')
put('inteiro',600,411,1,A,C)
gest(H,'são três pessoas','mostrar-tres',2.54)
for i,(img,t,u,y) in enumerate([('desigual',C,L,249),('tres',C,L,570)]):
 put('pratinho',566,y,1,t,u,'bandeja-'+str(i),seca=True)
 put(img,600,y+26,1,t,u,'bolo-'+str(i),seca=True)
 faixa('numero-'+str(i),str(i+1),489,y+74,t,u,100,62,YEL)
foco('estreito',905,266,110,205,'bem fininho','no outro')
foco('mesmo',590,587,740,205,'os três pedaços',Q)
gest(H,Q,'escuta',6.22,junto=True)
gest(D,Q,'pensar',6.31,junto=True)
shot('bolo-0',1.45,923,540,C,Q,'comparacao')
put('pratinho',566,395,1,L,N,'igual',seca=True)
for i in range(3):
 x=600+i*240
 m=[] if i==1 else [move('um pedaço em' if not i else 'em cima do',840,421,.8,60),move(at(R,.15),x,421,.67,40)]
 put('pedaco',x,421,1,L,N,'porcao-'+str(i),mover=m,seca=True)
shot('igual',1.68,960,516,L,N,'detalhe')
foco('encaixou',832,411,256,205,'viu como',R)
foco('uma-terca',592,411,256,205,'uma das três',N)
faixa('nome-terca','terça parte',960,665,'essa é a terça',N,473,61,YEL)
put('inteiro',600,438,1,N,M,'antes')
put('pratinho',566,412,1,M,J,'nomes',seca=True)
for i,(num,txt,t,u) in enumerate([(2,'metade',M,T),(3,'terça parte',T,U),(4,'quarta parte',U,V),(5,'quinta parte',V,X),(10,'décima parte',X,J)]):
 n='dividido-'+str(num)
 w=720//num
 s(n,''.join(g(bolo(w),j*w,0) for j in range(num)),720,186)
 put(n,600,438,1,t,u,seca=True)
 foco(n+'-foco',592,430,w+16,202,t,u,BLUE,seca=True)
 faixa(n+'-nome',txt,960,669,at(t,.91),u,486,66,YEL)
shot('nomes',1.55,960,544,M,J,'detalhe')
for i,num in enumerate([2,10]):
 y=303+300*i
 n='chocolate-'+str(i)
 s(n,barra(num),800,140)
 put(n,560,y,1,J,W)
 foco('por-pessoa-'+str(i),552,y-8,800//num+16,156,['uma pra dividir','outra pra dividir'][i],W)
shot('chocolate-0',1.48,960,522,J,W,'comparacao')
put('pratinho',566,380,1,W,None,'lanche')
for i in range(3):
 put('pedaco',600+240*i,406,1,W,None,'fatia-'+str(i),pulsar=[at(Y,.7*i+.2)])
gest(H,'aponte com','escuta',5.36,junto=True)
gest(D,at('aponte com',.68),'apresentar',5.33,alvo='fatia-2',junto=True)
finish('ideia',[('inteiro','O bolo inteiro espera a divisão.'),('estreito','Comparar o tamanho das porções.'),('encaixou','Conferir por sobreposição.'),('dividido-4','Nomear cada parte igual.'),('chocolate-0','Comparar uma metade com um décimo da mesma barra.'),('fatia-2','Apontar uma das três partes iguais com o Dedé.')])

def pote():
 return rect(7,7,234,232,52,WHITE)+rect(22,22,204,202,43,'#abecfb',4)+arc('M46 86Q43 41 85 42',WHITE,9)
s('pote',pote(),248,246)
s('cesta',rect(6,6,933,202,32,'#c77744',6)+b(16,16,913,182,25,CREAM),945,214)
s('jogo',rect(6,6,1050,356,38,WHITE,5)+b(14,14,1034,339,32,'#f7fbff'),1062,368)
s('malha',rect(6,6,790,308,16,WHITE,5)+arc('M164 5V314M322 5V314M480 5V314M638 5V314M5 160H796',NAVY,8),802,320)
s('setinha',arc('M28 8V116M8 94L28 116L48 94',BLUE,12),56,126)
def toque(k,x,y,t,u):
 add('detetive-dedo',x-52,y-5,1,t,u,k,frente=True,seca=True)
def bot(txt,x,y,w,fill=WHITE,cor=NAVY):
 a=rect(x,y,w,73,18,fill,4)
 if txt=='↶':return a+g(arc('M18 28A22 22 0 1 1 19 51M16 10V31H33',WHITE,6),x,y)
 if txt.startswith('✓'):return a+g(arc('M84 39L97 52L120 22',WHITE,8),x,y)+label('Conferir',x+235,y+51,45,WHITE,197)
 return a+label(txt,x+w/2,y+51,40,cor,w-17)
def controles():
 return bot('?',246,477,78,YEL)+bot('↶',340,477,78,PINK)+bot('✓ Conferir',438,477,398,'#069976',WHITE)

s('controles',controles(),860,560)
for i in range(2):s('jogada-'+str(i),barra(4,() if not i else (2,),812,214),812,214)
s('meio',barra(2,(0,)),800,140)
s('quarto',barra(4,(0,)),800,140)

A='um dos três';V='na feira';Q='quantos morangos são';E=at('não precisa cortar',.27);P='vou separar';C='coloco um em';L='de novo um';M='mais uma volta';O='outra quatro';F='e com os últimos';U='um desses grupos é';N='a parte também';J='no jogo';T='toque num';R='ele fica';W='toque de novo';K='pinte a quarta';G='depois compare';Y='na outra rodada';H2='olhe de cima';Z2='são cinco grupos';X='quantos quadrinhos';I='depois de conferir';B2='agora é com'
r=inicia([act(H,229,147,1.14),act(B,1666,218,1.1,V)])
r['dialogos']=[dict(ator=B,fala='Mas eu não vou cortar os morangos!',tomada='fala-debinha-exp-mat-24',retiming=[[0,0],[.24,.4],[.43,.47],[.98,1.03],[1.13,1.08],[1.45,1.77],[2.14,1.91],[2.18,1.98],[2.78,2.78]])]
r['tratamentoVoz']=dict(sha256='169baa016ede60644301a1c5572a131a48536dfb142f8ddae8ee9134cfaf3e48',tempos=[[13.64,13.64],[14.16,14.15],[14.51,14.39],[15.28,15.28],[16.24,16.09],[16.66,17.06],[16.74,17.43],[17.46,17.46],[67.35,67.35],[67.69,67.8],[68.57,68.26],[68.69,68.5],[68.75,68.56],[68.99,68.99]])
intro(A)
put('tres',600,419,1,A,V,'lembrete')
foco('lembrar',591,410,258,205,'era a terça','agora será')
gest(H,'agora será','e-agora',2.78)
put('cesta',487,296,1,V,'ficam cinco')
faixa('quantidade','20 morangos',960,553,'comprou vinte',P,513,61)
gest(B,'mas eu não','e-agora',2.26)
gest(H,'mas eu não','escuta',2.31)
gest(B,Q,'pensar',4.84,junto=True)
gest(H,E,'apresentar',1.72)
for i in range(4):
 x=436+i*267
 put('pote',x,548,1,at(P,.36*i),J,'pote-'+str(i))
 for j,(tx,ty) in enumerate([(32,33),(149,33),(32,148),(149,148),(90,90)]):
  n=19-4*j-i
  t=at([C,L,M,O,F][j],[.33,.39,.34,.26,.46][j]*i)
  put('morango',504+92*(n%10),313+89*(n//10),.71,V,J,'fruta-'+str(n),mover=[move(t,x+tx,548+ty,.48,15)])
shot('fruta-0',1.5,960,542,P,N,'detalhe')
foco('um-grupo',689,535,276,276,U,J)
faixa('cinco','5 morangos',960,340,'cinco morangos',J,494,66,YEL)
gest(B,'e pegar um','apresentar',1.58,alvo='pote-1')
put('jogo',429,238,1,J,G)
put('controles',419,216,1,J,G)
for i,(t,u) in enumerate([(J,R),(R,at(W,.57)),(at(W,.57),at(K,.83)),(at(K,.83),G)]):
 put('jogada-'+str(i%2),554,302,1,t,u,'toque-'+str(i),seca=True)
shot('jogo',1.44,960,520,J,G,'detalhe')
for i,t in enumerate([T,W,K]):
 toque('pintar-'+str(i),1079,464,at(t,.19),at(t,1.69 if i==0 else 1.04))
toque('confirmar',1049,746,'em conferir',G)
snd(R,'madeira',.12)
snd(at(W,.57),'madeira',.12)
put('meio',560,286,1,G,Y)
put('quarto',560,602,1,G,Y)
faixa('metade','metade',960,164,'a metade',Y,345,60)
faixa('quarta','quarta parte',960,756,'com a quarta',Y,451,60)
gest(B,'qual é maior','pensar',2.81)
put('malha',559,375,1,Y,None)
faixa('cinco-grupos','5 grupos iguais',960,211,'a quinta parte de dez',I,611,61,CYAN)
put('setinha',610,388,1,H2,'cada coluna',mover=[move(at(H2,.2),610,550,.77)])
for i in range(5):
 foco('coluna-'+str(i),558+158*i,370,172,330,'cada coluna' if not i else at(Z2,.35*(i-1)),I,BLUE if not i%2 else DARK)
gest(H,X,'escuta',5.08,junto=True)
gest(B,X,'pensar',5.12,junto=True)
foco('uma-coluna',551,364,178,342,at('conte os quadrinhos',.21),I,RED)
faixa('dez-grupos','10 grupos iguais',960,221,'aí pense',None,629,61,YEL)
for i in range(10):
 foco('decimo-'+str(i),566+158*(i%5),380+153*(i//5),148,149,at('aí pense',.13*i),None,BLUE if i%2 else DARK)
gest(H,B2,'apresentar',1.09)
finish('aplicar',[('lembrete','Relembrar o bolo em três partes.'),('cesta','Contar vinte morangos inteiros.'),('fruta-19','Distribuir a coleção em quatro potes.'),('um-grupo','Ver cinco morangos em um pote.'),('toque-1','Pintar, apagar e conferir.'),('meio','Comparar com a quarta parte.'),('malha','Encontrar as cinco colunas.'),('dez-grupos','Perceber a mudança na pergunta.')])
