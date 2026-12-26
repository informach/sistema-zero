"""Detetives dos números e das formas. A balança da feira."""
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
def s(n,a,w=120,h=120):save('detetive-'+n,a,w,h)
def put(n,x,y,k,de,ate,key=None,**opts):add('detetive-'+n,x,y,k,de,ate,key or n,**opts)
def finish(parte,events):
 c.r['situacoes']=[dict(acao=t,ilustracao=k) for k,t in events]
 salvar_json(DEST/f'video-9-{parte}.json',c.r)

def inicia(atores):
 c.r=start(atores)
 return c.r
from math import sin,cos,radians
# Braço de 260 de cada lado. Pratos e objetos acompanham o eixo sem rodar com ele.
s('pedestal',ob('M122 22L160 22L190 496H92Z',BLUE)+b(128,72,13,391,6,SKY)+rect(48,463,185,43,21,MINT)+rect(9,492,262,42,20,BLUE)+b(29,500,210,9,4,SKY),280,544)
s('trave',rect(9,10,562,40,20,'#6553c9')+b(24,15,528,9,4,'#9a8ef4')+ring(30,30,14,GOLD,4)+ring(550,30,14,GOLD,4),580,60)
s('eixo',ring(46,46,38,GOLD)+ring(46,46,16,ORANGE,4)+d(39,39,5,WHITE),92,92)
s('prato',arc('M21 340L210 10L399 340',NAVY,9)+arc('M21 340L210 10L399 340','#9187d8',4)+ob('M9 338Q26 414 210 414Q394 414 411 338Z',MINT)+arc('M17 340H403',NAVY,10)+arc('M45 357Q69 381 138 387','#b1ffdc',9),420,422)
s('melao',ob('M90 45Q79 16 100 7Q122 2 104 19Q94 24 102 41Z',DARK,4)+ob('M95 30C53 11 14 43 10 99C5 156 44 188 95 183C149 188 184 152 179 96C176 53 148 16 95 30Z','#a9df55')+arc('M83 34C30 42 25 162 81 176M110 34C160 43 166 155 114 176M95 42Q79 97 95 167','#5ba54c',9)+arc('M28 86Q32 60 49 49','#ecffad',10)+ob('M96 32Q50 43 48 9Q86 3 96 32Z',DARK,4),190,190)
lar=ring(47,52,39,'#ff9431',4)+arc('M21 47Q27 31 36 30','#ffdc80',7)+d(61,64,3,'#da6025')+d(53,73,3,'#da6025')+ob('M44 20Q52 -2 79 6Q68 28 44 20Z',MINT,3)
s('laranjas', ''.join(g(lar,i*90,j*89) for j in range(2) for i in range(2)),186,186)
s('dois-grupos',arc('M15 9H159M15 9V26M159 9V26',DARK,8)+label('4',87,87,65,DARK,84),174,97)
s('mesmo-peso',ring(44,44,37,GOLD,4)+arc('M24 34H64M24 53H64',NAVY,9),88,88)
s('prato-desce',ob('M26 7H65V82H86L46 128L5 82H26Z',RED,4),92,136)
s('toldo',rect(12,12,1006,73,28,CREAM)+''.join(b(17+i*91,17,90,84,30,RED if i%2==0 else WHITE) for i in range(11))+arc('M23 22H1008',NAVY,7),1030,110)
def balanca(de,ate,giros=(),pref=''):
 put('pedestal',820,261,1,de,ate,pref+'base',seca=True)
 tr=[]
 for t,ang in giros:
  a=radians(ang)
  tr.append(dict(move(t,960-290*cos(a)+30*sin(a),279-290*sin(a)-30*cos(a),.62),graus=ang))
 put('trave',670,249,1,de,ate,pref+'haste',mover=tr,seca=True)
 put('eixo',914,233,1,de,ate,pref+'fulcro',seca=True)
 for i in [-1,1]:
  put('prato',750+260*i,269,1,de,ate,pref+('esquerda' if i<0 else 'direita'),mover=[pos(i,0,0,t,ang,210,338)for t,ang in giros],seca=True)
def pos(i,x,y,t,ang,w=0,h=0):
 a=radians(ang)
 return move(t,960+i*260*cos(a)+x-w,607+i*260*sin(a)+y-h,.62)
A='mistério';E='balança reta';T=at('vou tirar um melão',.24);Q=at('vou tirar um melão',1.04);L='separar as oito';V='vou tirar um grupo';W=at('vou tirar um grupo',.86);J='vamos fazer';K='quando os dois lados'
r=inicia([act(H,229,144,1.14),act(D,1660,208,1.05,A)])
intro(A)
put('toldo',446,49,1,A,E)
balanca(A,J,[(Q,14),(W,0)])
for j in range(2):
 x=522+j*178
 put('melao',x,430,.93,A,J,'fruta-verde-'+str(j),mover=[move(T,302,446,.77,180)] if not j else [pos(-1,-88,-177,Q,14),pos(-1,-88,-177,W,0)])
 x=1046+j*175
 put('laranjas',x,435,.93,A,J,'quatro-'+str(j),mover=[pos(1,x-1220,-172,Q,14),pos(1,x-1220+(-19 if not j else 19),-172,L,14)]+([move(V,1444,451,.8,180)] if j else [pos(1,-86,-172,W,0)]))
put('mesmo-peso',916,409,1,E,T,'igual')
put('prato-desce',1354,306,.85,'o prato das laranjas',L)
for j,q in enumerate(['quatro aqui','quatro ali']):put('dois-grupos',1035+j*209,804,.87,q,V,'grupo-'+str(j))
s('caixote',rect(7,6,186,82,13,'#ef9855',5)+b(16,19,169,9,4,GOLD)+b(63,34,74,18,9,'#873e25')+b(16,66,169,9,4,GOLD),200,96)
for j,q in enumerate([T,V]):put('caixote',290+1141*j,620,1,q,J,'fora-'+str(j))
put('mesmo-peso',916,452,1,'a balança voltou',J,'voltou')
gest(H,'olha a balança','apresentar',2.8,alvo='esquerda')
gest(D,'do outro oito','apresentar',2.21,alvo='direita')
shot('base',1.31,960,528,E,J,'detalhe')
snd(at('vou tirar um melão',.49));snd(V)
gest(D,'abra os braços','bracos-abertos',6.27,junto=True)
shot(H,1.44,962,446,J,None,'medio-da-professora',compor=[dict(ids=[D],dx=-529,dy=-18,escala=1),dict(ids=[H],dx=273,dy=0,escala=1)])
gest(H,'vamos fazer','apresentar',1.94)
gest(H,at(K,.33),'apresentar',1.94)
finish('ideia',[('esquerda','Dois melões com o mesmo peso.'),('direita','O prato das laranjas desce quando sai o melão.'),('grupo-0','Separar em dois grupos de quatro.'),('voltou','Saiu o mesmo peso e a balança voltou a ficar reta.')])
# Segunda parte. Bolinhas de vidro e caixas de peso desconhecido.
s('vidro',ring(46,46,39,'#43bde6',5)+ob('M18 70Q43 23 81 39Q57 47 36 82Z',MINT,2)+d(30,27,8,WHITE),92,92)
def caixa():
 return rect(8,23,143,117,13,'#d69756',5)+rect(4,9,151,35,9,'#f1b571',4)+b(56,6,46,36,3,CREAM)+label('?',80,120,81,WHITE,85)
s('mist-caixa',caixa(),160,150)
s('trio',arc('M8 9H160M8 9V29M160 9V29',DARK,7)+label('3',84,88,71,DARK,86),170,97)
s('duas-contas',rect(10,12,570,120,37,WHITE)+label('4 + 3 = 5 + 2',295,99,81,NAVY,515),590,144)
for i,t in enumerate(['4 + 3','5 + 2','7']):s('peso-conta-'+str(i),rect(8,8,271,104,29,[GOLD,SKY,CREAM][i],5)+label(t,143,89,76,NAVY,238),288,121)
r=inicia([act(H,222,144,1.14),act(B,1662,213,1.05,'a debinha colocou')])
T='primeiro eu';J='com números';P='agora é a sua';F='na rodada';C='no último desafio';Q='repartindo igual'
balanca(None,P)
gest(H,at('balança está',.26),'apresentar',2.55,alvo='base')
put('mesmo-peso',916,445,1,'os dois lados pesam',J,'peso-igual')
for i in range(2):
 put('mist-caixa',534+i*172,456,1,'duas caixinhas iguais',J,'caixinha-'+str(i),pulsar=[at('três para cada',i*.58)])
for i in range(2):
 put('vidro',[653,1174][i],[365,439][i],1,['uma bolinha num','sete bolinhas'][i],J,'bolinha-solta-'+str(i),mover=[move('eu tiro uma bolinha',[345,1482][i],583,.93,155)])
 put('caixote',[291,1429][i],673,1,T,J,'apoio-'+str(i))
for i in range(6):
 j=i//3
 x=1040+90*(i%4);y=515
 if i>3:x=1085+180*(i-4);y=439
 put('vidro',x,y,1,'sete bolinhas',J,'vidrinho-'+str(i),mover=[move(Q,1034+202*j+[0,88,44][i%3],515-76*(i%3==2),.77)])
for i in range(2):put('trio',1048+202*i,784,1,at('três para cada',.4*i),J,'trio-'+str(i))
gest(B,'cada caixa pesa','pensar',2.51)
shot('base',1.29,960,532,at(T,.28),'se eu tiro','detalhe')
gest(B,'se eu tiro','comemorar',1.81)
for i,t in enumerate(['quatro mais três','cinco mais dois']):
 x=556+520*i
 put('peso-conta-'+str(i),x,484,1,t,P,'expressao-'+str(i))
 put('peso-conta-2',x+35,376,.73,at('dá sete',0,i+1),P,'sete-'+str(i))
put('duas-contas',665,716,1,'contas diferentes',P)
shot('base',1.36,960,527,J,P,'detalhe')

# A mesma disposição de pratos, peças, bandejas e alternativas de BalancaGame.
roxo='#6d3bf5'
def bloco(x,y,grande=False,k=1):
 u=100 if grande else 56
 cor=roxo if grande else GOLD
 return f'<rect x="{x+4*k}" y="{y+4*k}" width="{(u-8)*k}" height="{(u-8)*k}" rx="{u*.15*k}" fill="{cor}" stroke="{NAVY}" stroke-width="{3*k}"/>'
def jogo(n,segunda=False):
 e=0 if segunda else int(n>0)
 a=n//2 if segunda else max(0,n-1)
 soltas=4-(n+1)//2 if segunda else 0
 dir=12-a if segunda else 6-a
 ang=(n%2*28) if segunda else [0,40,33,27,0][n]
 y=346-ang;z=346+ang
 m=rect(4,4,1144,544,38,'#f6f3ff',3)+label('inclinada' if ang else 'igual',576,47,31,RED if ang else DARK,220)
 m+=arc('M576 84V410',roxo,23)+p('M506 432H646L616 396H536Z',roxo)
 for x,h in [(276,y),(876,z)]:
  m+=arc(f'M{x-158} {h}L{x} {h-262}L{x+158} {h}','#8b6cc4',5)+p(f'M{x-170} {h}q170 48 340 0Z','#c4b2ef')+arc(f'M{x-170} {h}h340',roxo,7)
 m+=arc(f'M276 {84-ang}L876 {84+ang}','#8b6cc4',19)+ring(576,84,12,GOLD,3)
 for x in [16,936]:m+=rect(x,436,200,104,21,WHITE,2)+label('fora',x+46,467,22,NAVY,72)
 if segunda:
  for i in range(2):m+=g(caixa(),181+i*102,y-84,.55)
 else:
  for i in range(2-e):m+=bloco(170+56*e+112*i,y-100,True)
  if e:m+=bloco(45,475,True,.54)
 for i in range(soltas):m+=bloco(278-30*soltas+60*i,y-150)
 for i in range(4-soltas if segunda else 0):m+=bloco(34+i*42,493,False,.6)
 for i in range(a):m+=bloco(952+i*42,493,False,.6)
 u=4 if segunda else 3
 for i in range(dir):m+=bloco(876-30*u+60*(i%u),z-58*(1+i//u))
 if n==(8 if segunda else 4):
  for i,t in enumerate([4,6,8]if segunda else [2,3,6]):
   x=363+i*148
   m+=rect(x,441,130,91,21,WHITE,3)+label(str(t),x+65,506,56,NAVY,98)
 return m
def toca(x,y,de,ate,n):put('dedo',x-52,y-5,1,de,ate,n,frente=True,seca=True)
et=[P,at('toque numa peça',.95),at('toque numa amarela',.69),at('de cada vez',.16),at('até a balança',.44),F]
for j in range(5):
 nome='bal-jogo-'+str(j)
 s(nome,jogo(j),1152,552)
 put(nome,384,257,1,et[j],F if j==0 else et[j+1],seca=True)
for j,(x,y,t,u) in enumerate([(716,543,at('toque numa peça',.33),et[1]),(1310,551,'toque numa amarela',et[2]),(1252,551,at('toque numa amarela',.78),et[3]),(1192,545,at('de cada vez',.22),et[4])]):
 toca(x,y,t,u,'retira-'+str(j))
s('contorno-cartas',arc('M12 36Q12 9 39 9H440Q473 9 473 36V98Q473 129 444 129H42Q12 129 12 98Z',ORANGE,8),485,139)
put('contorno-cartas',718,675,1,'escolha o número',F)
gest(B,'quanto vale uma peça','pensar',1.34)
shot('bal-jogo-0',1.48,960,542,P,F,'detalhe')
et=[F]+[at('tire uma amarela',.34+i*.53)for i in range(8)]+[C]
for i in range(9):
 nome='bal-teste-'+str(i)
 s(nome,jogo(i,True),1152,552)
 put(nome,384,257,1,et[i],C if i==0 else et[i+1],seca=True)
 if i!=8:
  h=i//2
  toca(1348-60*h if i%2 else 750-h*30,490 if i%2 else 479,at('tire uma amarela',.53*i),et[i+1],'par-tira-'+str(i))
shot('bal-teste-0',1.48,960,537,F,C,'detalhe')
put('contorno-cartas',718,675,1,'quanto vale cada uma',C,'cartas-caixas')
def quadro(valor):
 a=rect(7,7,969,682,40,'#edf6ff',4)
 for i in range(3):
  y=29+166*i
  a+=rect(26,y,932,146,24,WHITE,3)
  for j in range(2):
   x=106+341*j
   a+=b(x,y+18,274,111,24,'#ecf4ff')+label(str(valor) if not i+j and valor else '?',x+137,y+98,64,NAVY,80)
   for k,txt in enumerate(['−','+']):
    a+=rect(x+10+177*k,y+33,77,78,19,BLUE if k else WHITE,2)+label(txt,x+48+177*k,y+88,49,WHITE if k else BLUE,67)
  a+=label('+',412,y+94,62,BLUE,55)+label('= 12',819,y+94,57,NAVY,167)
 return a+rect(258,546,461,111,36,DARK,4)+arc('M311 601L330 620L363 580',WHITE,11)+label('Conferir',531,623,56,WHITE,275)
et=[C,at('toque no mais',.61),at('toque no mais',1.25),at('no menos',.5),None]
s('juntar-contas-0',quadro(0),984,696)
put('juntar-contas-0',468,160,1,C,None,seca=True)
for i,v in enumerate([1,2,1]):
 nome='soma-valor-'+str(v)
 s(nome,b(0,0,80,90,5,'#ecf4ff')+label(str(v),40,70,64,NAVY,80),80,90)
 put(nome,671,217,1,et[i+1],et[i+2],'altera-'+str(i),seca=True)
for i,(t,u) in enumerate([('toque no mais',et[1]),(at('toque no mais',.8),et[2]),('no menos',et[3])]):
 toca(799 if i!=2 else 620,262,t,u,'tocar-conta-'+str(i))
toca(1084,776,'toque em conferir',None,'onde-conferir')
shot('juntar-contas-0',1.27,960,520,C,None,'detalhe')
finish('ideia-1',[('bolinha-solta-0','Uma bolinha sai de cada prato.'),('trio-1','Seis bolinhas formam dois grupos iguais.'),('duas-contas','Os dois pratos mostram sete.'),('bal-jogo-1','A peça roxa sai e o outro prato desce.'),('bal-teste-2','Tocar em uma amarela de cada lado.'),('onde-conferir','Usar os botões de mais e de menos e localizar Conferir.')])
# O prato do abacaxi desce. A inclinação fica visível até o fim.
folhas=ob('M80 111Q74 70 15 43Q55 36 74 58Q50 26 58 15Q85 22 92 56Q97 22 121 7Q129 45 113 64Q149 32 172 49Q126 83 110 116Z',DARK,5)+arc('M92 99L93 64M98 94L141 55M90 100L49 57',MINT,7)
casca=ob('M94 87C25 85 11 126 13 194C12 262 48 282 94 282C153 282 179 256 177 188C176 119 153 87 94 87Z',GOLD)
for j in range(4):
 for i in range(3 if j%2==0 else 2):
  x=46+46*i+23*(j%2);y=131+36*j
  casca+=arc(f'M{x-13} {y}l13 14 13 -14','#d97729',7)
s('abacaxi',folhas+casca+arc('M31 163Q33 116 70 108','#fff39a',8),190,288)
s('laranja',lar,94,96)
r=inicia([act(H,1644,141,1.13),act(D,225,193,1.09)])
r['tratamentoVoz']=dict(sha256='ddfd56787b638a0ba32559d74503187c129c6e28dfa88a7fbf441066d45a684f',tempos=[[8.27,8.27],[9.02,8.69],[9.21,9.09],[9.33,9.37],[10.81,10.76],[10.94,11.82],[11.23,12.07],[12.17,12.16],[12.47,12.42],[12.94,12.75],[13.81,12.8],[13.93,13.53],[14.38,14.3],[14.69,14.69]])
r['dialogos']=[dict(ator=D,fala='Pronto, o abacaxi vale três laranjas!',tomada='fala-dede-exp-mat-9')]
t='balança ficou';R='ainda não';Q='aponte para';U='foi o do'
balanca(None,None,[(t,-14)])
put('abacaxi',605,320,1,'um abacaxi',None,mover=[pos(-1,-95,-287,t,-14)])
for i in range(3):
 x=i*98-145
 put('laranja',1220+x,511,1,'três laranjas no',None,'laranja-'+str(i),mover=[pos(1,x,-96,t,-14)])
gest(H,'o dedé pôs','apresentar',2.2)
shot('base',1.35,960,511,t,'pronto','detalhe')
gest(D,'pronto','apresentar',2.78,alvo='abacaxi')
gest(H,'ele pode dizer','e-agora',1.1)
gest(D,'ele pode dizer','pensar',1.25)
shot('base',1.4,960,505,at(R,.29),'só a balança','detalhe')
put('prato-desce',493,429,.92,'o prato que desce','só a balança','peso-maior')
s('nivel-pratos',arc('M5 12H900',DARK,7),911,26)
put('nivel-pratos',507,128,1,'balança reta mostra',Q)
gest(H,'balança reta mostra','apresentar',2.64)
gest(H,Q,'escuta',4.22,junto=True)
gest(D,at('deles desceu',.23,fim=True),'apresentar',4.4,junto=True,alvo='abacaxi')
put('prato-desce',786,349,.96,at(U,.4),None,'mostra-lado')
finish('conferir',[('abacaxi','O abacaxi faz o prato descer.'),('laranja-2','Três laranjas não equilibram o abacaxi.'),('mostra-lado','Dedé aponta para o prato que desceu.')])
