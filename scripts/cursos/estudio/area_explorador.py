"""Detetives dos números e das formas. Área e composição de figuras."""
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
def s(n,a,w=120,h=120):save('detetive-area-'+n,a,w,h)
def put(n,x,y,k,de,ate,key=None,**opts):add('detetive-area-'+n,x,y,k,de,ate,key or n,**opts)
def finish(parte,events):
 c.r['situacoes']=[dict(acao=t,ilustracao=k) for k,t in events]
 salvar_json(DEST/f'video-11-{parte}.json',c.r)

def inicia(atores):
 c.r=start(atores)
 return c.r

# A casa abre para o quarto. Nas aproximações preservamos a mesma escala do piso.
def casinha():
 a=rect(66,185,552,357,12,'#ffe4ab')+rect(481,64,72,128,6,'#da7779')+rect(467,54,100,25,6,'#ff9698')
 a+=ob('M28 225L339 17Q344 14 353 19L659 225L632 258L343 73L52 258Z','#ff799a',8)
 a+=p('M126 214L343 77L559 214Z','#ffe4ab')+ring(343,157,40,SKY,6)+arc('M306 157H380M343 120V194',WHITE,6)
 a+=rect(91,243,502,271,4,'#f7cced',5)
 for i in range(11):a+=b(98+45*i,250,16,256,3,'#ffe2f1')
 a+=rect(286,258,118,88,8,SKY,4)+arc('M346 262V343M291 300H400',WHITE,8)
 a+=rect(88,443,506,76,5,'#d79668',5)+rect(40,524,604,32,7,'#f38888')
 a+=rect(138,362,154,53,18,WHITE,5)+rect(201,365,122,57,14,MINT,5)+rect(126,411,208,25,6,ORANGE,5)+rect(117,336,23,128,6,'#965871',5)+rect(318,385,20,78,6,'#965871',5)
 a+=rect(397,382,141,81,9,CREAM,5)+arc('M401 421H534',NAVY,4)+d(469,401,6,NAVY)+d(469,442,6,NAVY)
 return a+arc('M467 373V311M447 375H487',NAVY,9)+ob('M443 281H492L513 334H420Z',GOLD,5)+spark(230,323,.66,WHITE)
s('casinha',casinha(),688,580)
def placa(w,h,cor,marca):
 a=rect(4,4,140*w-8,140*h-8,12,cor,4)
 for j in range(h):
  for i in range(w):
   x=i*140;y=j*140
   a+=b(x+6,y+6,128,128,11,marca)+b(x+6,y+6,128,116,11,cor)
   a+=arc(f'M{x+20} {y+56}v-21q0 -15 15 -15h25',CREAM,7)+g(flower(0,0,.6),x+50,y+45)
 return a
floor=rect(16,16,568,288,10,WHITE,8)
for j in range(2):
 for i in range(4):floor+=rect(23+140*i,23+140*j,134,134,9,'#e6e1fc',3)
s('piso',floor,600,320)
quadrado=placa(2,2,SKY,BLUE)
regua=placa(2,1,GOLD,'#c27934')
s('azulejo',quadrado,280,280)
s('faixa',regua,280,140)
def giro(n,a,w,h,x,y,de,ate,ang=0,junto=False):
 s(n,g(group(g(a,-w/2,-h/2),f'rotate({ang})'),176,176),352,352)
 put(n,x-176,y-176,1,de,ate,n,seca=True,entrada='fixa',giro=[dict(de=de,ate=at(de,.8),voltasPorSegundo=.3125)],**(dict(junto=True)if junto else {}))
s('ok',ring(44,44,37,DARK,5)+arc('M25 44L40 59L64 30',WHITE,10),88,88)
s('erro',rect(7,7,126,126,9,RED,4)+arc('M36 36L104 104M36 104L104 36',WHITE,12),140,140)
s('soma',label('4 + 4 = 8',338,100,110,NAVY,645),676,132)
s('area',label('área',130,75,79,DARK,245),260,96)
U='a debinha a colocar';P='olhe o chão';M='ela já pôs';A='deitada a peça';E='e se a gente';G='se eu giro';L='vou girar';V='vamos contar';T='estique um';R='agora vire';F='a peça virou'
r=inicia([act(H,219,155,1.15),act(B,1668,204,1.11,U),act(Z,1407,220,.68,at(E,-.48),G)])
r['tratamentoVoz']=dict(sha256='2482037233364c006eadd66753005ff01291e3ab3320ab459da4682771f768ac',tempos=[[25.78,25.78],[26.2,26.55],[26.28,26.65],[26.95,26.7],[27.17,27.17]],silenciar=[[23.05,23.38]])
r['dialogos']=[dict(ator=Z,fala='E se a gente cortar o pedaço que sobra?',tomada='fala-zappy-exp-mat-11',retiming=[[0,0],[.32,.29],[.64,.36],[.74,.74],[2.52,2.52]])]
intro(U)
put('casinha',616,187,1,U,P)
gest(H,U,'apresentar',2.41,alvo='casinha')
put('piso',660,340,1,P,T,seca=True)
put('azulejo',820,360,1,M,T,entrada='crescer')
shot('piso',1.41,960,499,P,E,'detalhe')
put('faixa',533,142,1,'falta encaixar',G,'esq',seca=True,mover=[move(A,540,360,.66),move(at(G,-.56),610,430,.54)])
put('faixa',1090,142,1,'de cada lado',L,'dir',seca=True,mover=[move(at(L,-.53),1030,430,.51)])
put('erro',540,360,1,'ela passa',at(G,-.56))
gest(H,'nada de cortar','e-agora',1.58)
shot('piso',1.36,960,511,G,T,'detalhe')
giro('esquerda',regua,280,140,750,500,G,T)
giro('direita',regua,280,140,1170,500,L,T)
snd('entra certinha','madeira',.13)
snd(at(L,1.17),'madeira',.13)
for i,t in enumerate(['não ficou buraco','nada passou','e nenhuma peça']):
 put('ok',741+175*i,700,1,t,V,'sim-'+str(i))
for i in range(8):
 n='conta-'+str(i)
 s(n,ring(46,46,40,DARK,5)+label(str(i+1),46,72,67,WHITE,75),92,92)
 put(n,704+140*(i%4),384+140*(i//4),1,at('quatro quadradinhos em cima' if i<4 else 'mais quatro',.29*(i%4)),T)
put('soma',622,685,1,'oito quadradinhos',T)
put('area',830,198,1,'essa é a área',T)
gest(H,T,'escuta',4.86,junto=True)
gest(B,at(R,.12),'apresentar',5.58,junto=True,alvo='mao-vira')
dedo=(BASE/'art/aulas/estudio/clube-detetive-dedo.svg').read_text(encoding='utf8').split('>',1)[1].split('</svg>')[0]
def imitar(n,a,w,h,x):
 s(n,g(group(g(a,-w/2,-h/2),'rotate(-90)'),176,176),352,352)
 put(n,x-176,344,1,T,R,seca=True)
 giro(n+'-vira',a,w,h,x,520,R,None,-90,True)
imitar('mao',g(dedo,0,0,2.14),252,225,772)
imitar('peca',group(g(regua,-140,-70),'translate(70 140) rotate(90)'),140,280,1155)
finish('ideia',[('casinha','A casa de bonecas da Debinha.'),('piso','Duas linhas de quatro.'),('erro','Uma ponta passa para fora.'),('esquerda','A faixa cabe em pé.'),('soma','O chão tem oito quadradinhos.'),('mao-vira','A mão faz o giro com a criança.')])
# A barra na embalagem aberta tem dez partes de mesmo tamanho.
C='o dedé ganhou';M='duas linhas de cinco';Q='quantos quadradinhos tem a barra';E='conte uma linha';A='agora o dedé';R='agora é a sua';J='no jogo cubra';T='toque na peça';G='toque em girar';V='agora toque num';K='quando cobrir';P='na outra rodada';U='depois toque';W='e agora você';F='conte só os'
r=inicia([act(H,210,163,1.1),act(D,1665,219,1.07,C)])
r['tratamentoVoz']=dict(sha256='65c6a56bfd4fbfc565a7941ca5a28139de00029ea1953c607ca76c7c30c4ae5e',tempos=[[8.73,8.73],[9,9.43],[9.15,9.91],[9.95,10],[11.15,11.38],[11.94,11.94],[24.02,24.02],[24.34,24.39],[24.81,24.81]])
giro('lembra',regua,280,140,960,489,'pode caber',C)
put('faixa',820,419,1,None,'pode caber',seca=True)
gest(H,'uma peça que','apresentar',1.54,alvo='faixa')
barra=ob('M37 39L84 26L942 26L1004 39L989 81L1004 123L989 169L1004 210L989 259L1004 299L989 355L1004 393L947 411H103L37 393L52 355L37 299L52 259L37 210L52 169L37 123L52 81Z','#9d4fce',8)
barra+=rect(111,37,818,370,18,'#d5e1f6',5)+rect(133,54,774,330,15,'#fff4e7',4)
for j in range(2):
 for i in range(5):barra+=b(149+150*i,74+j*150,142,142,15,'#e9d6d9')
s('embalagem',barra,1040,445)
s('doce',rect(5,5,140,140,14,'#793724',4)+b(8,8,134,122,12,'#ba6b3e')+ob('M22 26L37 19H117L129 33V103L113 117H34L22 102Z','#8a4227',3)+b(28,22,92,86,12,'#a85934')+arc('M15 70V28Q15 15 34 15H99','#e99863',7)+g(ob('M36 61C22 34 57 23 68 43C79 23 114 34 100 61L68 92Z','#db895a',3),7,6),150,150)
s('buraco','<rect x="7" y="7" rx="14" width="436" height="136" fill="none" stroke="#bc453d" stroke-dasharray="17 16" stroke-width="8"/>',450,150)
put('embalagem',440,264,1,C,R,seca=True)
for j in range(2):
 for i in range(5):
  n=j*5+i
  t=at('comeu três',.23*(4-i))if j==0 and i>=2 else R
  put('doce',585+150*i,334+150*j,1,C,t,'doce-'+str(n),seca=True)
  s('num-'+str(n),ring(52,52,46,CREAM,5)+label(str(n+1),52,78,70,NAVY,85),104,104)
  put('num-'+str(n),608+150*i,357+150*j,1,at(E,i*.20) if not j else at('cinco dez',i*.14),A)
put('buraco',885,334,1,'veja o canto',R)
for i,(equacao,t,f) in enumerate([('5 + 5 = 10','cinco dez',A),('10 − 3 = 7','sete tirar',R)]):
 s('eq-'+str(i),label(equacao,345,90,96,NAVY,660),690,128)
 put('eq-'+str(i),615,720,1,t,f)
gest(D,Q,'pensar',2.07)
shot('embalagem',1.38,960,534,at(E,.33),R,'detalhe')
gest(H,R,'apresentar',1.52)
# O jogo nos dois formatos. Os dois cursores batem no mesmo botão.
TX='#3a1a9e';RX='#6d3bf5';BG='#f7f4ff';LI='#c0b2ee'
def fichas(w,h,i):
 cor=['#1b5cf3','#ff8a3d','#ffc02e'][i];base=['#1343b8','#c95f17','#c98d00'][i]
 return ''.join(g(b(1,1,78,78,10,base)+b(1,1,78,71,10,cor),80*x,80*y)for x in range(w)for y in range(h))
def cartas(t,nums):
 a=label(t,214,42,40,TX,425)
 for i,n in enumerate(nums):
  a+=rect(6+148*i,72,119,103,22,WHITE,4)+label(str(n),66+148*i,148,65,TX,102)
 return a
def tela(w,h,x,y):
 return rect(6,6,w-12,h-12,26,BG,5)+b(x-6,y-6,252,332,9,RX)+''.join(g(b(0,0,80,80,3,LI)+b(2,2,76,76,4,WHITE),x+i*80,y+j*80)for i in range(3)for j in range(4))
s('girar',rect(5,5,210,74,24,WHITE,4)+arc('M59 36A19 19 0 1 1 54 23L57 14M57 14V29H43',RX,6)+label('Girar',137,56,40,TX,121),220,84)
s('laranja',fichas(1,3,1),80,240)
s('deitada',fichas(3,1,1),240,80)
s('selecao','<rect x="4" y="4" width="86" height="246" fill="none" stroke="#332555" rx="15" stroke-width="7"/>',94,254)
def cursor(n,x,y,t,u,k=1):
 add('detetive-dedo',x-52*k,y-5*k,k,t,u,n,frente=True,seca=True)
def tutorial(i,x,y,k,ox,oy,bx,by,gx,gy,w,h):
 a=tela(w,h,ox,oy)+b(bx,by,764,270,22,'#e6e0f8')
 a+=g(fichas(3,1,0),bx+17,by+95)+g(fichas(3,2,2),bx+517,by+55)+g(rect(5,5,210,74,24,WHITE,4)+label('Girar',115,56,40,'#aca3cb',134),gx,gy)
 s('tela-'+i,a,w,h)
 def mostra(n,u,v,de,ate,**kw):put(n,x+u*k,y+v*k,k,de,ate,n+'-'+i,seca=True,**kw)
 def mao(n,u,v,de,ate):cursor(n+'-'+i,x+u*k,y+v*k,de,ate,k*1.18)
 put('tela-'+i,x,y,k,J,K,seca=True)
 t=at(T,.74);l=at(G,.7);e=at(V,1.37)
 mostra('laranja',bx+347,by+15,J,l)
 mostra('selecao',bx+340,by+8,t,l)
 mostra('girar',gx,gy,t,K)
 mostra('deitada',bx+267,by+95,l,K,mover=[move(e,x+ox*k,y+oy*k,.53,22)])
 mao('toque',bx+392,by+114,T,'para deixar')
 mao('botao',gx+86,gy+52,'para deixar',V)
 mao('encaixe',ox+37,oy+43,V,'para encaixar')
s('monitor',b(403,528,291,101,12,'#627591')+b(334,604,430,22,11,NAVY)+b(1,1,1115,555,26,NAVY),1117,631)
s('telefone',b(0,0,637,628,55,NAVY)+b(259,24,120,9,4,WHITE)+d(318,599,16,WHITE),637,628)
put('monitor',51,233,1,J,K,seca=True)
put('telefone',1220,210,1,J,K,seca=True)
tutorial('mesa',67,251,.94,86,88,376,12,436,308,1152,552)
tutorial('celular',1235,259,.77,70,44,12,400,436,146,788,692)
# Plano aberto só com a interface durante as duas simulações.
shot('tela-mesa',1.01,960,536,J,K,'detalhe')
s('coberto',tela(1152,552,86,88)+g(fichas(3,1,1),86,88)+g(fichas(3,1,0),86,168)+g(fichas(3,2,2),86,248)+g(cartas('Qual é a área?',[7,12,14]),416,58),1152,552)
put('coberto',384,251,1,K,P,seca=True)
shot('coberto',1.4,926,510,K,P,'detalhe')
for j in range(12):
 s('casa-'+str(j),d(29,29,27,WHITE)+label(str(j+1),29,43,40,NAVY,54),58,58)
 put('casa-'+str(j),481+80*(j%3),350+80*(j//3),1,at('conte os quadradinhos',j*.094),P)
s('opcoes',arc('M6 6V23H424V6',DARK,9),430,31)
put('opcoes',800,508,1,'no número que',P,'cartas')
# A grade do segundo momento usa o laranja do próprio jogo.
def grade(w,h,cor,borda):
 return ''.join(g(b(0,0,50,50,0,borda)+b(1.5,1.5,47,47,0,cor),50*x,50*y) for x in range(w)for y in range(h))
s('todo',rect(6,6,1140,540,25,BG,4)+g(grade(7,6,'#d4caf3',RX),76,108)+label('7',251,99,38,TX,73)+label('6',46,270,38,TX,73),1152,552)
s('retirar',grade(3,2,'#ff8a3d','#cb5916'),150,100)
s('vazio','<rect x="2" y="2" width="146" height="96" fill="#f7f4ff" stroke="#b24031" stroke-dasharray="7 7" stroke-width="4"/>',150,100)
s('linha','<rect x="4" y="4" width="350" height="50" rx="9" fill="none" stroke="#14796c" stroke-width="8"/>',358,58)
s('antes',cartas('Quantos ao todo?',[13,42,48]),430,184)
s('depois',cartas('Quantos sobram?',[36,42,48]),430,184)
s('instrucao',label('Toque no laranja para tirar.',227,57,33,TX,444),454,74)
put('todo',384,251,1,P,None,seca=True)
shot('todo',1.41,960,512,P,None,'detalhe')
put('antes',1060,409,1,P,U,seca=True)
put('linha',456,355,1,'conte cada linha','toque no total',frente=True,mover=[move(at('conte cada linha',.66),456,405,.35)])
put('opcoes',1060,610,1,'toque no total',U,'total')
put('instrucao',1009,410,1,U,at(U,1.84),seca=True)
put('vazio',660,359,1,at(U,1.84),None,seca=True)
put('retirar',660,359,1,P,None,mover=[move(at(U,1.84),880,359,.48)],seca=True)
cursor('tirar',743,432,U,at(U,1.83))
put('depois',1060,409,1,W,None,seca=True)
put('linha',456,455,1,F,None,'sobram',mover=[move(at(F,1.21),456,505,.42)])
put('opcoes',1060,610,1,'toque na sua',None,'resposta')
finish('ideia-1',[('embalagem','Dez partes na barra de chocolate.'),('buraco','Saem três quadradinhos.'),('botao-mesa','Seleção e giro da peça no computador.'),('botao-celular','Local do botão no celular.'),('retirar','A criança tira o canto laranja depois de contar tudo.'),('depois','Conta somente as casas que ficaram.')])
# Quatro casas em cada formato. Desenhar o contorno na ordem da fala.
r=inicia([act(H,298,157,1.08),act(B,1722,215,1.07)])
r['dialogos']=[dict(ator=B,fala='Tem o mesmo tanto, então cabe!',tomada='fala-debinha-exp-mat-11',retiming=[[0,0],[1.3,.067],[1.4,.27],[1.49,.37],[1.72,.39],[1.88,.94],[2.13,1.62],[2.2,2.14],[2.49,2.20],[2.93,2.93]])]
r['tratamentoVoz']=dict(sha256='7d05452e8b47805059f0e7987048ea4f6d3be9d12526733f17ac70bd00613ad2',tempos=[[15.79,15.79],[16.14,16.34],[17.15,17.18],[17.52,17.52]],silenciar=[[16.73,17.16]])
P='falta cobrir';C='a debinha pegou';DIZ='tem o mesmo';Q='a peça quadrada cabe';N='não cabe';E='a peça e o espaço';T='ter o mesmo';M='desenhe no ar';L='dá para mudar'
put('casinha',616,187,1,None,P)
s('espaco',rect(6,6,572,152,14,WHITE,4)+''.join(rect(15+140*i,15,134,134,6,'#e6e1fc',3)for i in range(4)),584,164)
put('espaco',668,590,1,P,E,seca=True)
put('azulejo',820,218,1,C,E,'quadrada',mover=[move(at(N,.25),820,462,.78)],frente=True)
gest(B,DIZ,'apresentar',2.42,alvo='quadrada')
gest(B,Q,'pensar',2.48)
gest(H,Q,'e-agora',2.03)
shot('espaco',1.45,960,524,at(N,.21),E,'detalhe')
s('falta',label('?',60,89,98,TX,100),120,120)
for i in range(2):
 put('erro',820+140*i,462,1,at('dois quadradinhos ficam',.42*i),E,'fora-'+str(i),frente=True)
 put('falta',690+420*i,612,1,at('ainda faltam',.46*i),E,'faltam-'+str(i))
s('comprida',placa(4,1,SKY,BLUE),560,140)
put('azulejo',465,361,1,E,None,'quatro',seca=True)
put('comprida',925,431,1,E,None,'em-fila',seca=True)
for i in range(4):
 for j,(x,y)in enumerate([(489+(i%2)*140,385+(i//2)*140),(949+140*i,455)]):
  put('conta-'+str(i),x,y,1,at('têm quatro quadradinhos',.32*i),M,f'mesma-area-{i}-{j}')
gest(H,T,'apresentar',2.54)
gest(B,M,'apresentar',2.82,alvo='em-fila',junto=True)
gest(H,M,'escuta',4.47,junto=True)
def desenhar(n,x,y,w,h,tempos,ate):
 a=[(x,y),(x+w,y),(x+w,y+h),(x,y+h),(x,y)]
 for i,((u,v),(l,m),t) in enumerate(zip(a,a[1:],tempos)):
  nome=n+'-lado-'+str(i)
  s(nome,arc(f'M{u-x+9} {v-y+9}L{l-x+9} {m-y+9}',DARK,14),w+18,h+18)
  put(nome,x-9,y-9,1,{**t,"offset":t["offset"]+.32},L,junto=True,seca=True)
 add('detetive-dedo',x-52,y-5,1,tempos[0],ate,n,frente=True,junto=True,seca=True,mover=[move(t,u-52,v-5,.39) for (u,v),t in zip(a[1:],tempos)])
t1=[at('a quadrada e',.43*i) for i in range(4)]
t2=[at('e a comprida',.9+.43*i) for i in range(4)]
desenhar('desenha-quadrado',458,354,294,294,t1,t2[0])
desenhar('desenha-retangulo',918,424,574,154,t2,L)
finish('conferir',[('espaco','Espaço de quatro em fila.'),('quadrada','A peça da Debinha.'),('fora-1','Duas casas ficam de fora.'),('faltam-1','Duas casas ficam abertas.'),('desenha-retangulo','A mão percorre os contornos para a criança desenhar no ar.')])
