"""Detetives dos números e das formas. Espelho, dobra e deslize."""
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
def s(n,a,w=120,h=120):save('detetive-espelho-'+n,a,w,h)
def put(n,x,y,k,de,ate,key=None,**opts):add('detetive-espelho-'+n,x,y,k,de,ate,key or n,**opts)
def finish(parte,events):
 c.r['situacoes']=[dict(acao=t,ilustracao=k) for k,t in events]
 salvar_json(DEST/f'video-27-{parte}.json',c.r)

def inicia(atores):
 c.r=start(atores)
 return c.r


PINK='#ff7696';TEAL='#39d3b0';YEL='#ffbc32';VIO='#ae92ff';CYAN='#47c9ff'
def faixa(n,txt,x,y,t,u,w=350,k=65,cor=CREAM,**kw):
 s(n,rect(5,5,w-10,92,23,cor,5)+label(txt,w/2,74,k,NAVY,w-26),w,103)
 k=kw.pop('escala',1)
 put(n,x-w*k/2,y,k,t,u,**kw)
def foco(n,x,y,w,h,t,u,cor=BLUE,**kw):
 s(n,arc(f'M6 6H{w-6}V{h-6}H6Z',cor,9),w,h)
 put(n,x,y,1,t,u,**kw)

def toque(k,x,y,t,u):
 add('detetive-dedo',x-52,y-5,1,t,u,k,frente=True,seca=True)
def bot(txt,x,y,w,fill=WHITE,cor=NAVY):
 a=rect(x,y,w,73,18,fill,4)
 if txt=='↶':return a+g(arc('M18 28A22 22 0 1 1 19 51M16 10V31H33',WHITE,6),x,y)
 if txt.startswith('✓'):return a+g(arc('M84 39L97 52L120 22',WHITE,8),x,y)+label('Conferir',x+235,y+51,45,WHITE,197)
 return a+label(txt,x+w/2,y+51,40,cor,w-17)
def controles():
 return bot('?',246,477,78,YEL)+bot('↶',340,477,78,PINK)+bot('✓ Conferir',438,477,398,'#069976',WHITE)

def malha(col,lin,tam,fundo=WHITE):
 w,h=col*tam,lin*tam
 return rect(6,6,w+20,h+20,20,fundo,6)+''.join(b(17+i*tam,17+j*tam,tam-2,tam-2,9,'#d5e6fa')+b(20+i*tam,20+j*tam,tam-8,tam-8,7,fundo) for j in range(lin) for i in range(col))
def asa(inv=False):
 return ''.join(b(4+(3-i if inv else i)*105,4+j*105,97,97,13,BLUE) for i,j in casas)
casas=[(1,0),(1,1),(2,1),(1,2),(2,2),(3,2),(2,3),(3,3),(1,4),(2,4),(3,4),(2,5)]
def detalhes():
 a=arc('M411 244Q399 156 367 142M429 244Q441 156 473 142',NAVY,10)+ring(367,142,11,GOLD)+ring(473,142,11,GOLD)
 a+=rect(397,272,46,215,23,NAVY)+ring(420,260,38,NAVY)+d(405,252,8,WHITE)+d(435,252,8,WHITE)+arc('M411 272Q420 281 429 272',PINK,5)
 for x,y in [(157,158),(262,263),(262,473),(157,473)]:
  for X in (x,840-x):a+=d(X,y,29,CYAN)+d(X,y,17,GOLD if x==157 else WHITE)
 return a
s('asa',asa(),420,630)
s('virada',asa(True),420,630)
s('papel',malha(8,6,105),872,662)
s('rosa',b(2,1,12,656,6,'#fa4386'),16,658)
s('borboleta',g(asa()+g(asa(True),420,0)+detalhes(),0,0),840,630)
s('miolo',detalhes(),840,630)
s('azul',b(4,4,97,97,13,BLUE),105,105)
s('ponta',arc('M12 65L48 92L84 65M48 92V10',NAVY,22)+arc('M12 65L48 92L84 65M48 92V10',GOLD,11),100,105)
A='metade de uma';Q='olhe a pontinha';F=at('vou contar',.28);T='agora olhe';U='para cada casa';ZP='então é só';L='veja a asa';S='se eu só';E='no espelho em pé a asa';P='já a água';G='faça como';Y='uma palma fica'
r=inicia([act(H,229,147,1.14,None,G),act(B,1660,222,1.08,A),act(Z,1640,224,.86,'olha só a borboleta',G)])
r['dialogos']=[dict(ator=Z,fala='Então é só copiar igualzinho do lado?',tomada='fala-zappy-exp-mat-27',retiming=[[0,0],[.38,.06],[.55,.43],[.94,.77],[1.4,1.3],[2.03,1.93],[2.48,2.45],[2.96,2.96]])]
r['tratamentoVoz']=dict(sha256='79c2a9a6d2726360756261fcd4d249977daf08881f040c054ccb1cafa0bfd1db',tempos=[[0,0],[.22,.05],[.39,.39],[3.51,3.51],[4.36,3.67],[4.42,3.95],[4.45,4],[4.53,4.32],[4.82,4.82],[7.84,7.84],[7.97,8.6],[8.03,8.82],[8.11,8.89],[8.9,8.9],[39.44,39.44],[39.79,40.44],[39.99,40.79],[40.21,40.89],[40.91,40.91],[42.81,42.81]])
intro(A)
put('papel',524,209,1,A,P)
put('asa',540,225,1,A,P)
put('rosa',952,211,1,'linha rosa no meio',P)
gest(B,'borboleta olha','apresentar',2.6,alvo='asa')
gest(H,'imagine','apresentar',1.72,alvo='rosa')
put('ponta',648,116,1,Q,F,seca=True)
gest(B,'onde fica','pensar',4.21,junto=True)
gest(H,'onde fica','escuta',4.2,junto=True)
shot('papel',1.33,960,531,F,'olha só a borboleta','detalhe')
foco('linha',544,227,832,101,F,at('uma duas',0,1))
for i in range(3):
 n='conta-'+str(i)
 s(n,ring(50,50,40,GOLD,4)+label(str(i+1),50,73,61,NAVY,64),100,100)
 for lado in [-1,1]:
  put(n,912+lado*(52+i*105),228,1,at(['uma duas','duas três','três'][i],0,1 if lado==-1 else 2),'volto pra linha' if lado==-1 else 'é aqui',n+('a' if lado<0 else 'b'),seca=True)
put('azul',1170,225,1,'é aqui',L,'primeira')
for i in range(2):
 t=[T,'do outro lado ela'][i]
 if i:put('azul',960,435,1,t,L,'vizinha')
 foco('perto-'+str(i),855+i*105,435,105,105,t,U,GOLD)
for i,(x,y) in enumerate(casas[1:]):
 if (x,y)!=(3,2):put('azul',960+(3-x)*105,225+y*105,1,at(U,.28+i*.39),L,'quadrinho-'+str(i))
put('miolo',540,225,1,'olha só a borboleta',L)
snd('inteira então')
c.r['camera'].append(dict(alvo=Z,plano='proximo',zoom=1,centroX=960,centroY=540,entradaS=0,saidaS=0,de='olha só a borboleta',ate=L,compor=[dict(ids=[B],ocultar=True,firme=True)]))
gest(H,ZP,'escuta',2.16)
shot('papel',1.06,960,547,L,P,'detalhe')
put('ponta',648,117,1,'a ponta está',S,'distante')
put('asa',540,225,1,S,E,'desliza',seca=True,mover=[move('deslizar',960,225,1.36)])
faixa('deslizar','deslizar',960,858,S,E,465,73,escala=.86)
put('ponta',1068,117,1,'a ponta vai',E,'perto-deslize')
put('virada',960,225,1,E,P)
faixa('espelho','espelhar',960,858,E,P,465,73,'#b2ffdf',escala=.86)
put('ponta',1173,117,1,'e a ponta continua',P,'distante-outra')
s('lago',rect(7,7,862,737,45,'#cef4ff')+b(14,375,848,362,36,SKY)+b(13,369,850,30,0,SKY)+d(159,123,67,GOLD)+cloud(542,104,.97)+b(26,347,824,33,16,MINT)+tree(295,36,2.18)+flower(178,307,.77)+flower(669,299,.86),876,751)
s('reflexo',group(tree(0,0,2.18),'translate(0 350) scale(1 -1)')+arc('M12 187H99M195 84H320M143 264H296',WHITE,7),330,356)
shot('lago',1.27,960,540,P,G,'detalhe')
put('lago',522,157,1,P,G)
put('reflexo',817,539,1,'no reflexo',G)

put('borboleta',536,301,.59,G,None,'inteira')
c.r['camera'].append(dict(alvo=B,plano='proximo',zoom=1.78,centroX=960,centroY=409,entradaS=0,saidaS=0,de=G,compor=[dict(ids=[B],dx=-438,dy=-63,escala=1)]))
gest(B,'palmas das mãos','palmas-juntas',8.96,junto=True)
finish('ideia',[('asa','Localizar a metade azul da borboleta.'),('ponta','Antecipar a outra ponta.'),('conta-2b','Contar da linha em dois sentidos.'),('vizinha','Comparar as duas casas junto à linha.'),('miolo','Completar a borboleta.'),('desliza','Deslizar sem virar.'),('virada','Ver a outra asa refletida.'),('reflexo','Reconhecer o reflexo na água.'),('inteira','Juntar as palmas com a Debinha.')])


# A dobra vista por cima. O verso da meia folha passa para a esquerda.
def grade(cols,passo,cor,linhas=4):
 w,h=passo*cols,passo*linhas
 return b(0,0,w,h,2,cor)+''.join(arc(f'M{i*passo} 0V{h}','#a7bfd5',2) for i in range(1,cols))+''.join(arc(f'M0 {i*passo}H{w}','#a7bfd5',2) for i in range(1,linhas))+arc(f'M0 0H{w}V{h}H0Z',NAVY,5)
def vinco(h):
 return ''.join(arc(f'M6 {i}v12','#fc4581',8) for i in range(6,h-10,23))
def abrir(nome,t,u,inverso):
 for i in range(13):
  j=i if inverso else 12-i
  k=round(__import__('math').cos(j*__import__('math').pi/12),4)
  if not k:continue
  n=nome+'-'+str(i)
  w=round(360*abs(k),2)
  fig=grade(3,120,WHITE if k>0 else '#feecae')
  if not inverso:fig+=d(180,180,31,NAVY)
  s(n,group(fig,f'translate(4 4) scale({abs(k)} 1)'),w+8,488)
  put(n,956-(w if k<0 else 0),276,1,at(t,i*.087),at(t,(i+1)*.087) if i<12 else u,seca=True)
s('base',g(grade(3,120,WHITE),4,4),368,488)
s('furo',d(34,34,31,NAVY),68,68)
s('dobra',vinco(496),12,496)
s('camada',g(ob('M6 15L57 5H663L615 15Z',WHITE)+ob('M6 15H615V48H6Z','#fee397')+ob('M615 15L663 5V35L615 48Z',ORANGE),0,0),670,56)
s('corte',b(1,2,68,34,1,NAVY),70,37)
s('caminho',arc('M29 10V371M8 347L29 373L50 347',RED,14),58,390)
r=inicia([act(H,229,147,1.14),act(D,1660,183,1.08,'o dedé dobrou')])
r['dialogos']=[dict(ator=D,fala='Vou abrir para ver!',tomada='fala-dede-exp-mat-27',retiming=[[0,0],[.71,.71],[.89,.94],[1.26,1.09],[1.33,1.29],[1.6,1.6]])]
r['tratamentoVoz']=dict(sha256='9affb62ce60ddcab4d6427b49c28c9dec9e2df61098cf65493deba44a816e14f',tempos=[[13.73,13.73],[13.95,14],[15.06,15.22],[15.97,15.65],[16.05,16.02],[16.44,16.44],[18.01,18.18],[18.56,18.58],[18.92,18.92]])
A='cada pontinha';F='hoje essa linha';R='o dedé dobrou';Q='quantos furos';L=at('vamos olhar',.28);U='abrindo o papel';C='duas casas de um';J='no jogo';O='depois veja';P='na outra rodada';Y='olhando o ponto';T=at('conte da dobra',.29);W='conte todos'
intro(A)
put('borboleta',540,225,1,A,F,'lembranca')
put('rosa',952,211,1,'mesma distância',F,'eixo')
for i in range(2):put('ponta',648+525*i,115,1,'mesma distância',F,'alto-'+str(i))
put('base',596,276,1,F,L)
put('base',956,276,1,F,'dobrou a folha','metade')
abrir('dobrar','dobrou a folha',L,True)
put('dobra',954,271,1,F,L)
put('furo',746,426,1,'furo longe',L)
snd('furo longe')
gest(D,'vou abrir','apresentar',1.32,alvo='base')
gest(H,'vou abrir','escuta',1.32)
gest(H,Q,'escuta',5.05,junto=True)
gest(D,Q,'pensar',4.95,junto=True)
shot('camada-a',1.42,960,520,L,U,'detalhe')
for i,t in enumerate([L,'duas camadas uma']):
 y=384+i*210
 put('camada',648,y,1,t,U,'camada-'+['a','b'][i])
 put('corte',893,y+13,1,['o furo passa','pelas duas camadas'][i],U,'corte-'+str(i))
put('caminho',899,312,1,'o furo passa',U,tracarS=1.52)
put('base',596,276,1,U,J,'aberta')
put('furo',746,426,1,U,J,'esquerdo')
abrir('abrir',U,J,False)
put('dobra',954,271,1,U,J,'vinco')
foco('fileira',595,395,730,130,'estão na mesma',C,BLUE)
for lado in range(2):
 for i in range(2):
  put('conta-'+str(i),910+(-1 if not lado else 1)*(60+120*i),409,1,at('duas casas',.45*i,1+lado),'a dobra funciona','distancia-'+str(2*lado+i))
faixa('nome','eixo de simetria',960,139,'essa linha se chama',J,665,62)
gest(H,'a dobra funciona','apresentar',2.41,alvo='vinco')
# As malhas e os botões acompanham a disposição do jogo.
def tela(cols):
 return rect(6,6,1068,580,40,WHITE,4)+g(grade(cols,100,WHITE if cols==8 else '#fff6d4'),540-50*cols,45)
s('jogo',tela(8)+controles(),1080,592)
s('jogo-dois',tela(6)+controles(),1080,592)
s('tinta',b(1,1,98,98,0,'#1d5af2'),100,100)
s('laranja',b(1,1,98,98,0,'#ff903a'),100,100)
s('centro',b(2,1,8,425,4,'#fc4581'),12,427)
s('pontilhado',vinco(426),12,426)
s('outro',d(34,34,31,'#ff903a'),68,68)
put('jogo',420,248,1,J,O)
put('centro',954,280,1,J,O)
for i,v in enumerate([2,3,10,18,25,26]):
 x,y=560+v%8*100,293+v//8*100
 put('tinta',x,y,1,J,O,'molde-'+str(i),seca=True)
 put('laranja',1820-x,y,1,at('faça o mesmo',[1.18,.25,1.91,2.76,4.02,3.36][i]),O,'resposta-'+str(i),seca=True)
shot('jogo',1.39,960,535,'comece na fileira',O,'detalhe')
foco('comece',560,293,800,100,'comece na fileira','a casa azul',BLUE)
foco('origem',859,292,102,102,'a casa azul','toque pra pintar',GOLD)
foco('parceira',959,292,102,102,'uma parceira','toque pra pintar',GOLD)
put('laranja',960,293,1,'pra pintar','se quiser apagar','exemplo',seca=True)
for i,(t,u) in enumerate([('toque pra pintar','pintar toque'),('toque de novo','quiser apagar')]):
 toque('pinte-'+str(i),1008,354,t,u)
toque('botao',1040,763,'toque em conferir',O)
def seta(x,y,direita):
 a=ob('M5 38L49 4V23H101V53H49V72Z',BLUE,5)
 return group(a,f'translate({x+105 if direita else x} {y}) scale({-1 if direita else 1} 1)')
def conferir(a):
 return g(bot('?',946,195,79,YEL)+bot('↶',946,287,79,PINK),0,0)+a
s('seta',rect(5,5,1070,744,36,WHITE,5)+conferir(seta(341,19,False)+arc('M482 11V104',PINK,8)+label('?',553,83,74,NAVY,85)+g(grade(8,100,WHITE),82,119)+''.join(b(83+100*(v%8),120+100*(v//8),98,98,0,'#1d5af2' if v%8<4 else '#ff903a') for v in [2,3,10,18,25,26,4,5,13,21,29,30])+arc('M482 112V526',PINK,8)+''.join(rect(x,551,302,145,23,WHITE,4)+seta(x+99,558,i==0)+label(txt,x+151,678,39,NAVY,278) for i,(x,txt) in enumerate([(82,'para a direita'),(409,'para a esquerda')]))+bot('Ouvir',735,561,155,WHITE,BLUE)),1080,755)
put('seta',420,159,1,O,P)
foco('pergunta',753,168,134,97,'apontando pra esquerda','pra onde a ponta',GOLD)
gest(H,'pra onde a ponta','escuta',1.89)
put('jogo-dois',420,248,1,P,W)
put('pontilhado',954,280,1,P,W)
for i,(x,y) in enumerate([(910,343),(810,543)]):
 put('furo',x-34,y-34,1,P,W,'original-'+str(i))
 put('outro',1886-x,y-34,1,[at('depois de conferir',.09),'do outro lado depois'][i],W,'furinho-'+str(i),seca=True)
foco('baixo',660,493,600,100,Y,T,BLUE)
gest(H,Y,'escuta',6.18,junto=True)
gest(D,Y,'pensar',6.22,junto=True)
for i in range(4):
 put('conta-'+str(i%2),[860,760,960,1060][i],493,1,at('conte da dobra',[.29,1.04,2.44,3.09][i]),'do outro lado depois','qual-'+str(i),seca=True)
toque('toque-baixo',1110,555,at('do outro lado depois',-.12),at('do outro lado depois',.54))
toque('toque-alto',1010,352,at('depois de conferir',-.28),at('depois de conferir',.31))
toque('conferir',1040,763,at('depois de conferir',.48),W)
s('total',rect(5,5,1070,609,36,WHITE,5)+conferir(g(grade(6,100,'#fff6d4'),180,32)+g(vinco(426),474,19)+''.join(d(x,y,31,NAVY if x<480 else '#ff903a') for x,y in [(430,82),(530,82),(330,282),(630,282)])+''.join(bot(str(i+2),180+152*i,464,131,WHITE) for i in range(3))+bot('Ouvir',643,464,158,WHITE,BLUE)),1080,620)
put('total',420,235,1,W,None)
s('aro',arc('M49 6A43 43 0 1 1 48 6Z',GOLD,9),98,98)
for i,(x,y) in enumerate([(850,317),(750,517)]):put('aro',x-49,y-49,1,'os escuros também',None,'anel-'+str(i))
finish('aplicar',[('lembranca','Rever as duas pontas.'),('dobrar-12','Dobrar a folha.'),('furo','Prever quantos furos aparecerão.'),('camada-b','Examinar as camadas.'),('abrir-12','Abrir e comparar.'),('nome','Nomear o eixo.'),('jogo','Localizar a casa vizinha.'),('exemplo','Pintar e apagar.'),('botao','Conferir.'),('seta','Prever a direção da seta.'),('jogo-dois','Localizar os dois pontos.'),('baixo','Repetir a contagem da dobra.'),('total','Incluir os furos escuros.')])
