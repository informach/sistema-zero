"""Detetives dos números e das formas. O trem de blocos e os saltos."""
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
def s(n,a,w=120,h=120):save('detetive-trem-'+n,a,w,h)
def put(n,x,y,k,de,ate,key=None,**opts):add('detetive-trem-'+n,x,y,k,de,ate,key or n,**opts)
def finish(parte,events):
 c.r['situacoes']=[dict(acao=t,ilustracao=k) for k,t in events]
 salvar_json(DEST/f'video-12-{parte}.json',c.r)

def inicia(atores):
 c.r=start(atores)
 return c.r

def bloco(c):
 return rect(6,6,83,80,12,c,5)+arc('M17 40V26Q17 16 29 16H49',CREAM,6)+arc('M18 74H78',NAVY,4)
def vagao(c):
 return bloco(c)+arc('M2 87H95',NAVY,7)+ring(22,95,9,GOLD,4)+ring(73,95,9,GOLD,4)
def trem(n,novos=0):
 return ''.join(g(vagao(ORANGE if i>=n-novos else SKY),100*i,0) for i in range(n))
# A locomotiva só aparece na estação. Nas figuras contamos somente os vagões.
s('motor',rect(36,73,138,90,31,RED)+rect(116,19,87,138,12,MINT)+rect(106,7,107,20,9,GOLD)+rect(129,39,57,62,9,SKY,4)+rect(59,44,26,40,4,NAVY)+rect(48,31,48,20,6,RED)+rect(11,141,206,29,9,GOLD)+ring(156,165,34,RED)+ring(156,165,17,GOLD,3)+ring(57,173,24,RED)+d(57,173,10,NAVY)+ring(34,109,13,CREAM,4),226,211)
fundo=rect(8,8,1080,526,47,'#bcecf9')+cloud(99,65,1.1)+cloud(756,127,.92)+d(903,86,53,GOLD)
fundo+=b(13,321,1070,204,36,'#b7dd80')+g(tree(0,0),842,171,.89)
fundo+=rect(355,165,385,208,6,CREAM)+ob('M306 177L389 101H707L790 177Z',RED)+rect(484,225,115,151,5,'#a86f52')+rect(384,222,74,88,9,SKY)+rect(629,222,74,88,9,SKY)+ring(549,144,38,WHITE,5)+arc('M549 119V144L569 149',NAVY,5)
fundo+=''.join(b(34+65*i,410,35,65,8,'#ab6341')for i in range(16))+arc('M24 428H1071M24 462H1071',NAVY,9)
s('estacao',fundo,1096,542)
for i in range(1,6):
 n=i*2
 s('fila-'+str(i),trem(n),100*n,110)
 s('pos-'+str(i),ring(46,46,39,WHITE,5)+label(str(i),46,70,62,NAVY,68),92,92)
s('novos',trem(2,2),200,110)
s('duvida',label('?',53,92,108,NAVY,100),106,120)
s('cartao',rect(8,8,1024,753,42,CREAM,6),1040,769)
def linha(i,t,u,n,novo=None):
 y=194+175*(i-1)
 put('pos-'+str(i),548,y,1,t,u,n+'-pos-'+str(i))
 put('fila-'+str(i),694,y-7,.91,t,u,n+'-trem-'+str(i),seca=True)
 if novo:
  put('novos',694+182*(i-1),y-7,.91,novo,u,n+'-novos-'+str(i),seca=True)
A='a debinha está';B2='na figura um';C='eu pinto';Q='então quantos';R='seis e mais';J='é como um';U='uma fila também';L='de volta ao trem';T='mostre nos dedos';F='o trem ganha'
r=inicia([act(H,233,152,1.13),act(B,1674,194,1.14,A)])
r['tratamentoVoz']=dict(sha256='a09db398c19bd341d29da29fa84f44745f78dc04857e66a380c32d35ae0629a3',tempos=[[0,0],[.08,.68],[.31,1.08],[1.12,1.16],[1.48,1.48],[2.06,2.15],[2.14,2.75],[2.57,3.13],[2.75,3.44],[3.59,3.49],[4.04,4.04],[4.42,4.85],[5.24,5.24],[26.06,26.1],[26.45,26.67],[27.08,27.08]])
intro(A)
put('fila-1',729,368,2.32,A,B2,'trem-inicial')
gest(B,'cada bloquinho','apresentar',1.91,alvo='trem-inicial')
put('cartao',440,128,1,B2,J)
for i,t in enumerate([B2,'na figura dois','na figura três']):
 linha(i+1,t,J,'primeira',None if not i else at('laranja só',.36*i))
gest(B,'quantos bloquinhos a debinha','pensar',2.27)
shot('cartao',1.29,960,516,at(C,.21),J,'detalhe')
put('pos-4',548,719,1,Q,J)
put('duvida',846,704,1,Q,at(R,.21),seca=True)
put('fila-3',694,712,.91,at(R,.21),J,'seis',seca=True)
put('novos',1240,712,.91,'mais dois oito',J,'oito',entrada='crescer')
put('estacao',412,235,1,J,U,seca=True)
put('motor',487,458,1,J,U,seca=True)
put('fila-2',705,553,1,J,U,'prontos',seca=True)
put('novos',1259,553,1,at('ganha dois vagões'),U,'novos-estacao',mover=[move(at('ganha dois vagões',.21),1105,553,.83)])
shot('estacao',1.46,960,532,J,U,'detalhe')
snd(at('ganha dois vagões',1.12),'madeira',.15)
s('painel',rect(8,8,1134,621,43,CREAM,6),1150,638)
put('painel',385,146,1,U,L)
for i,t in enumerate(['vinte','dezoito','dezesseis']):
 a=''.join(g(bloco(SKY if j<20-2*i else '#e0e6f2'),(j%5)*66,70*(j//5),.64)for j in range(20))
 s('pilha-'+str(i),a+label(str(20-2*i),161,388,104,NAVY,288),334,420)
 put('pilha-'+str(i),423+i*374,296,1,'pode diminuir' if not i else t,L)
 if i:
  s('tirar-'+str(i),label('−2',75,77,83,RED,138),150,100)
  put('tirar-'+str(i),572+374*i,185,1,at('cada passo tira',.61*(i-1)),L)
gest(H,U,'apresentar',1.3)
put('cartao',440,128,1,L,None,'volta-trem')
for i in [1,2,3,4]:linha(i,L,None,'fim',L if i>1 else None)
gest(H,T,'escuta',5.42,junto=True)
gest(B,at('de cada vez',.25,fim=True),'mostrar-dois',4.4,junto=True)
finish('ideia',[('trem-inicial','Cada bloco é um vagão.'),('primeira-novos-3','Dois vagões novos ficam laranja.'),('oito','Seis vagões mais dois.'),('novos-estacao','O trem ganha dois vagões na estação.'),('pilha-2','Dois a menos em cada passo.'),('volta-trem','A Debinha mostra dois dedos.')])
# Cada arco liga dois dias consecutivos. O primeiro dia já tem duas moedas.
C='o dedé começou';A='do primeiro dia';J='do dia um';K='começa com duas';R='agora é a sua';M='no jogo o desenho';T='para montar a figura';S='na outra rodada';P='depois toque no botão';I='quando aparecer';U='no último desafio';E='estão diminuindo';F='e escolha a regra'
r=inicia([act(H,218,138,1.16),act(D,1663,211,1.09,C)])
put('fila-3',548,410,1.36,None,C,'retoma-trem')
put('novos',1092,410,1.36,'só o que chega',C)
rosa='#fc889d'
porco=arc('M511 211C568 161 608 219 561 232C534 240 565 172 611 187',NAVY,10)
for x in [154,414]:porco+=rect(x,358,80,88,19,rosa)
porco+=ob('M101 198Q86 67 158 105C293 29 560 71 543 257Q529 408 328 406Q64 412 101 198Z',rosa,8)
porco+=ob('M171 143Q170 54 198 34Q261 57 264 123',rosa)+p('M185 115L202 59Q234 75 242 107Z','#cd4f77')
porco+=arc('M283 97Q339 87 395 98',NAVY,14)+ring(164,208,18,NAVY,3)+d(158,201,6,WHITE)+d(215,255,21,'#f66b85')
porco+=rect(38,217,108,95,39,'#ffb7b8')+d(69,261,10,NAVY)+d(113,261,10,NAVY)+arc('M135 322Q160 341 182 305',NAVY,7)
s('porco',porco+spark(426,202,1,CREAM),634,458)
put('porco',644,259,1,C,A,'porquinho',frente=True)
for j in range(2):
 add('detetive-moeda',775+j*130,166,1,'no primeiro dia',A,'deposito-'+str(j),mover=[move(at('ele pôs',j*.33),896+j*59,371,.43)])
panel=rect(7,7,1072,480,39,WHITE,5)
for j in range(6):
 x=116+j*171
 panel+=rect(x-73,178,146,209,16,CREAM,5)+b(x-69,182,138,66,11,BLUE)+label('dia '+str(j+1),x,229,37,WHITE,130)
s('dias',panel,1086,494)
put('dias',417,235,1,A,M,seca=True)
gest(D,'quantos saltos de duas','pensar',2.36)
gest(H,C,'apresentar',2,alvo='porquinho')
shot('dias',1.47,960,515,at(J,.26),'no sexto dia','detalhe')
for j,t in enumerate([J,'do dois para','até o dia seis',at('até o dia seis',.51),at('até o dia seis',1.03)]):
 n='salto-'+str(j)
 a=arc('M11 139Q96 4 181 139',DARK,11)+ob('M151 140L187 148L187 112Z',DARK,2)+label(str(j+1),96,54,54,DARK,80)
 s(n,a,198,157)
 put(n,522+171*j,246,1,t,M)
for j,t in enumerate([A,'quatro seis','seis oito','oito dez','dez doze','doze no sexto']):
 n='total-'+str(j)
 s(n,label(str(2+2*j),68,79,85,NAVY,127),136,110)
 put(n,465+171*j,497,1,t,M)
 if j:
  s('mais-'+str(j),label('+2',70,50,56,BLUE,108),140,67)
  put('mais-'+str(j),463+171*j,641,1,t,M)
gest(D,'o dedé já','comemorar',2.06)
gest(H,R,'apresentar',1.58)
# A mesma malha e as duas colunas da tabela do jogo.
LI='#d4caf3';TX='#3a1a9e';RX='#6d3bf5';BG='#f7f4ff';LAR='#ff872b'
def fundoJ():return rect(5,5,1142,542,26,BG,4)
def jogo(n,x,y,t,u,id=None,**kw):put(n,384+x,245+y,1,t,u,id,seca=True,**kw)
def mao(n,x,y,t,u):add('detetive-dedo',x+332,y+240,1,t,u,n,frente=True,seca=True)
def trace(x,y,w,h,c):return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="9" stroke="{c}" stroke-width="4" stroke-dasharray="9 5" fill="none"/>'
def mini(n):
 return [(i,0)for i in range(2*n+1)]+[(i,1)for i in range(0,2*n+1,2)]
def grade():
 a=fundoJ()
 for j,fx in enumerate([30,190,422]):
  n=j+1
  for x,y in mini(n):
   nova=n>1 and x>2*j
   a+=rect(fx+x*36+2,62+36*(1-y),32,32,5,LAR if nova else LI,2)
  a+=label('figura '+str(n),fx+18*(2*n+1),169,28,TX,116)
  if j<2:a+=label('+3',fx+36*(2*n+1)+26,111,28,TX,47)
 a+=label('monte a figura 4',198,259,33,TX,330)
 for x in range(10):
  for y in range(3):
   u=39+60*x;v=391-60*y
   if (x,y)in mini(3):a+=b(u,v,54,54,9,'#bdc4d1')
   elif (x,y)in mini(4):a+=trace(u,v,54,54,LAR)
   else:a+=b(u,v,54,54,8,WHITE)
 a+=b(696,16,430,300,18,LI)+b(696,16,430,60,14,RX)+label('figura',786,56,31,WHITE,160)+label('peças',1001,56,31,WHITE,160)
 for j,v in enumerate(['5','8','11','?']):
  y=78+60*j
  a+=b(698,y,426,56,4,WHITE if j<3 else CREAM)+label(str(j+1),786,y+41,39,TX,98)+label(v,1001,y+41,39,TX,102)
 return a+b(696,358,430,176,24,'#e6e0f8')
s('montar',grade(),1152,552)
s('peca',rect(4,4,56,56,9,LAR,3),64,64)
s('destaque',trace(6,6,133,99,DARK),145,111)
s('realce',trace(6,6,90,90,DARK),102,102)
jogo('montar',0,0,M,S)
shot('montar',1.46,960,515,M,S,'detalhe')
jogo('destaque',11,41,'a primeira figura','olhe a parte')
for j,x in enumerate([290,594]):
 jogo('realce',x,44,at('olhe a parte',j*.65),T,'cor-'+str(j))
for j in range(5):
 op={}
 if j<3:
  t=['numa casa com',at('faça o mesmo',.49),at('faça o mesmo',1.55)][j]
  op['mover']=[move(t,384+454+60*min(j,1),245+(326 if j==2 else 386),.51,30)]
 jogo('peca',720+j*80,400,M,S,'nova-'+str(j),**op)
mao('toque-peca',753,434,'toque numa peça','e depois numa')
mao('toque-casa',482,418,'e depois numa','faça o mesmo')
s('completa',b(1,1,130,52,5,CREAM)+label('14',66,40,39,DARK,90),132,54)
jogo('completa',935,260,at('faça o mesmo',2.13),S)
mao('segunda',806,442,'faça o mesmo',at('faça o mesmo',.4))
mao('segunda-casa',548,411,at('faça o mesmo',.47),at('faça o mesmo',.92))
mao('terceira',906,442,at('faça o mesmo',1.02),at('faça o mesmo',1.45))
mao('terceira-casa',547,361,at('faça o mesmo',1.54),at('faça o mesmo',2))
# No jogo, a partida é a própria figura 1. O contador começa em zero.
def opcoes(t,nums):
 a=label(t,220,43,35,TX,430)
 for j,num in enumerate(nums):a+=rect(7+j*148,70,119,100,23,WHITE,4)+label(str(num),66+j*148,143,60,TX,104)
 return a
faixa=fundoJ()+label('peças',61,152,29,TX,106)+label('figura',61,226,30,TX,106)
for j in range(10):
 x=136+98*j
 faixa+=trace(x,94,90,90,LI)+b(x,190,90,50,12,LI)+label(str(j+1),x+45,229,37,TX,82)
faixa+=rect(734,308,150,120,21,WHITE,2)+label('saltos',810,345,29,TX,127)
s('faixa',faixa,1152,552)
s('escolha',opcoes('Saltos da figura 1 até a 10?',[9,10]),440,188)
s('escolha-fim',opcoes('Peças na figura 10?',[30,32,35]),440,188)
s('saltar',rect(5,5,191,110,22,LAR,4)+label('+3',101,82,72,WHITE,144),202,120)
s('inativo',b(5,5,191,110,22,'#ffd2aa')+label('+3',101,82,72,WHITE,144),202,120)
s('arco',arc('M7 55Q52 3 104 55',ORANGE,7)+label('+3',54,28,30,TX,98),112,66)
s('chave',arc('M7 7V20H269V7',DARK,8),277,26)
jogo('faixa',0,0,S,U)
shot('faixa',1.46,960,515,S,U,'detalhe')
jogo('escolha',136,277,S,P)
jogo('inativo',906,308,S,P,'cedo')
jogo('saltar',906,308,P,I)
jogo('inativo',906,308,I,U,'final')
jogo('chave',136,464,'e toque na resposta','a figura um é')
jogo('arco',175,36,'o primeiro salto',P,'previa')
jogo('escolha-fim',136,277,I,U)
jogo('chave',210,466,'e escolha o total',U,'opcoes')
mao('mais-tres',993,384,'toque no botão',I)
tempos=[S]+[at('botão mais três',.42+.36*i)for i in range(9)]
for j,t in enumerate(tempos):
 n='termo-'+str(j)
 s(n,rect(5,5,81,81,14,CREAM if j==9 else WHITE,4)+label(str(5+3*j)if j<9 else '?',45,62,51,TX,75),91,91)
 jogo(n,136+98*j,94,t,U)
 if j:jogo('arco',175+(j-1)*98,36,t,U,'arco-'+str(j))
 s('quantos-'+str(j),label(str(j),61,58,54,TX,100),122,72)
 jogo('quantos-'+str(j),748,342,t,tempos[j+1]if j<9 else U)
jogo('realce',914,87,'ao número anterior','e escolha o total','anterior')
# Desafio final. A seta para voltar está à esquerda, sobre o botão Conferir.
reta=rect(6,6,1140,540,34,WHITE,4)+arc('M55 248H1107M1087 230L1107 248L1087 266',NAVY,7)
for j in range(6):
 x=88+193*j
 reta+=arc(f'M{x} 229v38',NAVY,6)+label(str(20+4*j),x,312,40,NAVY,107)
reta+=rect(474,343,91,65,15,WHITE,3)+arc('M519 375H486M498 363L486 375L498 387',BLUE,5)+label('4',541,390,34,BLUE,82)+b(579,343,91,65,15,BLUE)+arc('M622 375H656M644 363L656 375L644 387',WHITE,5)+label('4',603,390,34,WHITE,82)
reta+=b(434,444,280,79,24,DARK)+arc('M461 482l10 10 20 -20',WHITE,7)+label('Conferir',595,497,41,WHITE,258)
s('reta',reta,1152,552)
s('pino',ob('M35 83L10 48Q-10 7 35 6Q80 7 60 48Z',BLUE,3)+d(35,31,13,WHITE),70,90)
jogo('reta',0,0,U,None)
shot('reta',1.46,960,515,U,None,'detalhe')
jogo('pino',632,158,U,None,mover=[move(at('use a seta',.33),823,403,.81,30)])
for j,(num,t)in enumerate(zip(['40','36','32','?','24'],['quarenta','trinta e seis','trinta e dois','falta um número','vinte e quatro'])):
 n='fila-menor-'+str(j)
 s(n,rect(5,5,115,84,18,CREAM if j==3 else BG,3)+label(num,62,65,54,TX,104),126,96)
 jogo(n,219+j*144,27,t,None)
mao('voltar',505,391,'a seta para a esquerda','toque em conferir')
mao('conferir',661,474,'toque em conferir',F)
op=b(1,1,992,200,23,WHITE)
for j,regra in enumerate(['juntar 4','tirar 2','tirar 4']):
 op+=rect(56+j*230,35,206,99,21,WHITE,4)+label(regra,159+230*j,99,42,NAVY,180)
op+=rect(751,54,193,61,26,BG,3)+label('ouvir',846,98,37,BLUE,150)
s('regra',op,996,202)
jogo('regra',78,333,F,None)
finish('ideia-1',[('porquinho','Dedé poupa duas moedas.'),('salto-4','Seis dias com cinco intervalos.'),('toque-casa','A peça entra no primeiro tracejado.'),('mais-tres','A cada salto entram mais três peças.'),('pino','A fila muda de sentido.'),('voltar','Voltar na reta leva a um número menor.')])
# O círculo marca a posição. O número de vagões é contado em pares.
E='essa tem cinco';Q='o dedé acertou';N=at('dessa vez não',.24);K='a quantidade de bloquinhos';C='dois quatro seis';T='o lugar da figura e a quantidade';R='diga em voz';L='lugar cinco'
r=inicia([act(H,218,146,1.13),act(D,1686,206,1.07,None,N),act(B,1658,193,1.12,T)])
r['tratamentoVoz']=dict(sha256='47763785b22200589f7071fee4a92ee8c96d40414b7770d66524d6d5c2dcdb2f',tempos=[[6.5,6.5],[7.3,7.05],[7.4,7.52],[7.46,7.94],[8.11,8.13],[8.73,8.84],[9.61,9.77],[10.08,10.08]],silenciar=[[9.29,9.73]])
r['dialogos']=[dict(ator=D,fala='Essa tem cinco bloquinhos, porque é a figura cinco!',tomada='fala-dede-exp-mat-12',retiming=[[0,0],[2.64,2.64],[2.88,2.85],[3.12,3.33],[3.52,3.52]])]
put('cartao',440,128,1,None,N)
for j in range(5):
 t=None if j<3 else at('de dois em dois',.47*(j-3))
 put('pos-'+str(j+1),507,179+142*j,.9,t,N)
 put('fila-'+str(j+1),642,173+142*j,.79,t,N)
gest(D,E,'apresentar',3.24,alvo='fila-5')
gest(D,Q,'pensar',1.08)
gest(H,Q,'escuta',.92)
s('ultima',trace(4,4,967,124,DARK),977,134)
put('ultima',475,721,1,E,N)
s('pergunta',label('?',45,79,88,TX,70),90,96)
put('pergunta',1324,577,1,E,N)
s('ampliada',rect(8,8,1120,570,27,CREAM,6)+label('lugar',170,113,49,NAVY,200)+label('bloquinhos',677,113,49,NAVY,498)+arc('M307 42V158',LI,5),1136,586)
shot('ampliada',1.38,960,515,at('dessa vez não',.27),T,'detalhe')
put('ampliada',392,230,1,N,None,seca=True)
put('pos-5',506,375,1.23,N,None,'lugar',seca=True,pulsar=['o número da figura',at(L,.32)])
put('fila-5',451,544,1.02,N,None,'dez-blocos',seca=True)
put('duvida',1015,371,1,K,C)
for i,t in enumerate([C,'quatro seis','seis oito','oito dez','dez a figura']):
 n='par-'+str(i)
 s(n,arc('M7 6V23H182V6',DARK,9)+label(str(2*i+2),94,88,60,DARK,106),190,105)
 put(n,459+i*204,670,1,t,T)
s('dez',label('10',120,104,102,DARK,224),240,131)
put('dez',949,365,1,'a figura cinco tem',None,pulsar=[at('dez bloquinhos',0,2)])
gest(B,T,'apresentar',2.53,alvo='dez')
gest(H,R,'escuta',4.22)
gest(B,at(L,.32),'comemorar',1.72)
finish('conferir',[('ultima','A quinta figura recebe a pergunta.'),('lugar','O número no círculo diz a posição.'),('par-4','As cinco duplas totalizam dez vagões.'),('dez','Lugar cinco e dez bloquinhos lado a lado.')])
