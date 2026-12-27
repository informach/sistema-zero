"""Detetives dos números e das formas. As caixas do Dedé e os pares de meias."""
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
def s(n,a,w=120,h=120):save('detetive-caixas-'+n,a,w,h)
def put(n,x,y,k,de,ate,key=None,**opts):add('detetive-caixas-'+n,x,y,k,de,ate,key or n,**opts)
def finish(parte,events):
 c.r['situacoes']=[dict(acao=t,ilustracao=k) for k,t in events]
 salvar_json(DEST/f'video-13-{parte}.json',c.r)

def inicia(atores):
 c.r=start(atores)
 return c.r


# Uma faixa branca acompanha cada bola durante a troca.
def bola(cor):
 return ring(67,67,60,cor,5)+arc('M15 94Q82 108 97 17',CREAM,14)+arc('M27 44Q35 28 51 25',WHITE,7)
def caixa():
 return ob('M9 66L49 12H264L303 66Z','#ffcb82')+rect(13,67,286,176,18,'#fff2d8',6)+b(24,212,263,20,7,'#ffe1ab')+rect(5,57,302,28,12,ORANGE,5)+b(118,64,76,13,7,NAVY)
def fileira():
 return ''.join(g(caixa(),355*j,0) for j in range(3))
s('prateleira',fileira(),1022,252)
for i,cor in enumerate([BLUE,MINT,'#9155e2',RED]):s('bola-'+str(i+1),bola(cor),134,134)
s('brilho',spark(29,52,.79)+spark(65,20,.44),100,90)
A='vai guardar';W='vamos tentar';I='se eu guardar';P='eu trocar';T='mostre nos dedos';F='três caixas e quatro'
r=inicia([act(H,231,150,1.14),act(D,1675,200,1.09,A)])
r['tratamentoVoz']=dict(sha256='33c35a2f89c3ba738a6b7a10f8cd462fa31d88ce0c7967e52c9c374e11bcca1d',tempos=[[0,0],[.22,.57],[.39,1.05],[1.2,1.2],[23.33,23.33],[23.65,24.02],[23.89,24.32],[24.63,24.63]])
intro(A)
put('prateleira',449,487,1,A,None)
for i,t in enumerate(['uma bola nesta','uma nesta e','e uma nesta',I]):
 movimentos=[move(t,[474,894,1314,602][i],583,.83,60)]
 if i==3:movimentos.append(move(P,1185,583,1.26,264))
 put('bola-'+str(i+1),579+i*209,216,.96,A,None,mover=movimentos)
 snd(at(t,.84),'madeira',.115)
put('brilho',1326,196,.93,'quarta bola',I,'sobra')
shot('prateleira',1.48,960,488,at(W,.17),T,'detalhe')
put('brilho',679,444,1,'olha só',P)
put('brilho',1304,444,1,'mudou a caixa',T,'mudou')
gest(D,'será que ele','pensar',3.34)
gest(H,'sem pôr','escuta',1.86)
gest(H,T,'escuta',5.6,junto=True)
gest(D,at('a gente tinha',.27,fim=True),'mostrar-tres',4.22,junto=True)
gest(H,'uma caixa vai','apresentar',2.11)
finish('ideia',[('prateleira','As três caixas têm espaço para comparar.'),('bola-3','Cada caixa recebe uma bola.'),('bola-4','A quarta muda de caixa.'),('mudou','Duas continuam juntas, mesmo depois da troca.')])

# Duas cores. A terceira meia só pode combinar com a primeira ou a segunda.
def meia(cor):
 return ob('M62 23H147V154Q147 174 127 187L66 222C25 247 -16 193 21 166L62 136Z',cor,7)+rect(53,8,102,43,10,'#ffbc48',6)+arc('M62 30H146',CREAM,8)+arc('M67 77H142 M67 94H142',SKY,8)+p('M144 135Q106 137 111 193L125 184Q144 173 144 155Z','#fd8e49')+p('M21 171Q50 181 51 224Q5 229 10 192Q11 181 21 171','#ffbe51')
for cor,n in [(BLUE,'azul'),(WHITE,'branca')]:s('meia-'+n,meia(cor),166,236)
def quarto():
 noite=rect(7,7,1080,620,46,'#304782')+d(138,142,72,CREAM)+d(168,121,65,'#304782')+''.join(spark(x,y,k)for x,y,k in [(72,236,.6),(220,181,.54),(273,100,.92),(771,94,.61),(891,183,.8),(975,66,.53)])+b(14,499,1065,111,34,'#495b97')
 gaveta=rect(121,344,850,225,26,'#995038')+rect(91,313,913,187,29,'#d58048')+b(109,336,877,139,32,'#632f3c')
 for i,x in enumerate([137,275,414,554,693,830]):
  gaveta+=g(meia([BLUE,WHITE,WHITE,BLUE,WHITE,BLUE][i]),x,210+(i%2)*41,.86)
 return noite+gaveta+rect(92,413,913,120,20,'#ffbd6e')+arc('M112 438H983',CREAM,8)+rect(470,451,152,42,20,ORANGE)+arc('M487 465H603',GOLD,7)
s('quarto',quarto(),1094,640)
s('duvida',ring(66,66,59,GOLD)+label('?',66,98,91,NAVY,91),132,132)
s('quadro',rect(9,9,1084,567,33,'#d7edff'),1102,585)
s('par',arc('M14 12V38H351V12',DARK,11)+ring(183,43,35,DARK,4)+arc('M164 41l15 16 25 -29',WHITE,9),370,85)
def comparacao(t,u):
 put('quadro',409,221,1,t,u,'escolhas',seca=True)
 for j in range(2):
  x=466+j*590
  put('meia-azul',x,260,.72,t,u,'esq-'+str(j),seca=True)
  put('meia-branca',x+131,260,.72,t,u,'dir-'+str(j),seca=True)
  put('meia-'+['azul','branca'][j],x+260,260,.72,['seja azul','ou branca'][j],u,'opcao-'+str(j))
  if j==0:s('seta',arc('M7 8H271 M139 9V55 M117 38L139 56L161 38',DARK,7),280,66)
  put('seta',x+46,428,.99,at('combina com',.31*j),u,'seta-'+str(j))
  for k in range(2):
   put('meia-'+['azul','branca'][j],x+52+k*144,494,.78,at('combina com',.31*j),u,'par-'+str(j)+'-'+str(k))
  put('par',x+5,687,1,'com três meias',u,'par-ok-'+str(j))
 s('ou',label('ou',50,54,51,NAVY,90),100,80)
 put('ou',910,333,1,'ou branca',u)
A='a luz do';C='vamos imaginar';T='a terceira';P='para ter certeza pense';J='agora é a sua vez';K='na outra rodada';U='essa caixa fica';Q='nos cartões'
r=inicia([act(H,233,150,1.11),act(B,1663,191,1.13,A)])
r['tratamentoVoz']=dict(sha256='9a0a6fc4fe2ccb75478b6b0cb314b59ce7adffd16603d34dc786d359b901b97e',tempos=[[14.54,14.54],[14.87,15.35],[15.16,15.66],[15.68,15.7],[16.43,16.53],[16.52,16.96],[17.33,17.35],[17.74,17.74],[36.91,36.91],[37.36,38.1],[38.44,38.44],[49.5,49.66],[49.87,49.99],[50.4,50.4],[52.5,52.78],[52.99,52.99],[73.28,73.35],[73.67,73.37],[73.72,73.46],[74.12,74.12],[77.44,77.56],[77.91,77.93],[78.02,78.02]])
put('prateleira',449,397,1,None,A)
for j,x in enumerate([474,894,1314,1185]):put('bola-'+str(j+1),x,493,.96,None,A)
gest(H,'duas bolas tiveram','apresentar',1.96)
put('quarto',413,200,1,A,'a primeira meia')
gest(B,'meias na gaveta','apresentar',1.86,alvo='quarto')
gest(B,'quantas meias','pensar',3.83)
gest(H,'ter certeza de pegar','escuta',2.26)
put('duvida',894,251,1,at(C,.24),'a primeira meia')
shot('quarto',1.46,960,512,C,'a primeira meia','detalhe')
put('quadro',409,221,1,'a primeira meia',T,seca=True)
put('meia-azul',621,314,1.62,'a primeira meia',T,'primeira')
put('meia-branca',1012,314,1.62,'a segunda sai',T,'segunda')
shot('quadro',1.44,960,518,'a primeira meia',T,'detalhe')
comparacao(T,J)
shot('escolhas',1.54,960,521,T,P,'detalhe')
gest(B,at(P,.34),'comemorar',2.12)
gest(H,'espalhar o máximo','apresentar',1.9)

# Palco da atividade em paisagem. As posições seguem x3-caixas.tsx.
def ficha(cor):
 return d(50,50,48,cor)+arc('M23 27Q47 4 77 27','#ffffff',6)
for i,col in enumerate(['#1b5cf3','#0f9a55','#ffc02e','#6d3bf5','#f368a6','#ff8a3d']):
 s('ficha-'+str(i),ficha(col),100,100)
def posto(i,nb):return (462+i*204 if nb==5 else 500+i*240)
def mao(n,x,y,t,u):add('detetive-dedo',x-52,y-5,1,t,u,n,frente=True,seca=True)
def palco(nb):
 a=rect(6,6,1140,548,39,'#fff9f1',5)
 for i in range(nb):
  x=posto(i,nb)-384
  a+=g(ob('M14 30L34 8H166L186 30Z','#ffd2ac',4)+rect(14,30,172,132,14,WHITE,4),x,71,.90 if nb==5 else 1)
 return a
s('cinco',palco(5),1152,560)
s('quatro',palco(4),1152,560)
s('bandeja',b(0,0,590,180,24,'#ffe5cc'),590,180)
for i in range(4):s('n-'+str(i),b(0,0,60,44,14,DARK if i>2 else '#ffd8b9')+label(str(i),30,35,35,WHITE if i>2 else NAVY,55),60,44)
for nb,ini,fim,a in [(5,J,K,'cinco'),(4,K,None,'quatro')]:
 put(a,384,230,1,ini,fim,seca=True)
 shot(a,1.48,960,520,ini,fim,'detalhe')
 put('bandeja',665,550,1,ini,fim or at(U,.53),'base-'+a,seca=True)
 ts=(['uma caixa vazia']+[at('se você colocar',.18+.46*i) for i in range(4)]+['qualquer caixa para'])if nb==5 else [at('desta vez',.26+.61*i)for i in range(8)]+[at(U,.23)]
 for j,t in enumerate(ts):
  cx=posto(j%nb,nb)+(90 if nb==5 else 100)
  y=604 if nb==5 else 571+76*(j//8)
  x=(694+92*j if nb==5 else 678+72*(j%8))
  k=.72 if nb==5 else .60
  tx=cx-55+(j//nb%2)*58
  ty=386 if j//nb<2 else 328
  if j==8:tx=cx-25
  id=a+'-ficha-'+str(j+1)
  put('ficha-'+str(j%6),x,y,k,ini,t,id+'-livre',seca=True)
  put('ficha-'+str(j%6),x,y,.51,t,fim,id,seca=True,mover=[move(t,tx,ty,.34,39)])
  if j==0 or j==len(ts)-1:snd(at(t,.36) if isinstance(t,str) else dict(t,offset=t['offset']+.36),'madeira',.12)
 for i in range(nb):
  etapas=[ini]+[at(t,.34)if isinstance(t,str)else dict(t,offset=t['offset']+.34)for t in ts[i::nb]]+[fim]
  for k,(v,z)in enumerate(zip(etapas,etapas[1:])):
   put('n-'+str(k),posto(i,nb)+(60 if nb==5 else 70),459,1,v,z,a+'-placa-'+str(i+1)+'-'+str(k),seca=True)
mao('escolha',731,632,'toque em uma','e depois em')
mao('destino',554,355,'e depois em','se você colocar')
mao('livre',1184,630,at('sobrou uma',.22),'qualquer caixa para')
mao('primeira-caixa',554,350,'qualquer caixa para','guardar essa')
for j in [9,10,11]:put('ficha-'+str(j%6),678+72*(j%8),647,.60,K,at(U,.53),'resto-'+str(j),seca=True)
for i in range(9):
 n='contador-'+str(i)
 s(n,rect(7,7,171,120,24,WHITE,3)+label('postas',92,44,27,NAVY,151)+label(str(i),92,111,70,'#ab4317',112),185,135)
 put(n,1305,572,1,K if not i else at('desta vez',.6+.61*(i-1)),at(U,.53) if i==8 else at('desta vez',.6+.61*i),seca=True)
mao('veja-contador',1397,664,'olhe o contador','agora coloque')
mao('ultima-peca',706,672,'só mais uma','em qualquer caixa o que')
mao('receber',601,332,'em qualquer caixa o que',at('o que acontece',.75))
s('escolher',label('Qual é o menor total?',203,36,36,NAVY,410)+''.join(g(rect(5,5,125,105,22,WHITE,4)+label(str(num),67,74,54,NAVY,111),j*149,67)for j,num in enumerate([8,9,12])),444,190)
put('escolher',580,541,1,at(U,.65),None,pulsar=[Q])
finish('ideia-1',[('quarto','Debinha encontra duas cores na gaveta.'),('opcao-1','Uma terceira meia de qualquer cor forma um par.'),('destino','Toque na peça e na caixa.'),('cinco-ficha-6','A peça que sobrou também entra.'),('contador-8','Duas peças em cada caixa.'),('escolher','A terceira peça aciona a pergunta sobre o menor total.')])

# O par do Dedé mostra o que é possível. O segundo sorteio testa a certeza.
A='ele tirou';E='duas meias já';Q='duas meias garantem';X=at('dessa vez',.27);Y='se a segunda';T='com duas ele';J='e agora diga';L=at('três com três',.31)
r=inicia([act(H,233,150,1.12),act(D,1673,198,1.08)])
r['tratamentoVoz']=dict(sha256='1456d6635478a0fb9f89993b429815eec95112e36acd139856cae063d9d21865',tempos=[[2.21,2.21],[2.6,2.93],[3.05,3.05],[8.31,8.31],[10.05,10.04],[10.96,10.08],[11.16,10.24],[11.21,10.72],[11.3,11.22],[11.58,11.55],[12.2,12.2]])
r['dialogos']=[dict(ator=D,fala='Duas meias já garantem um par!',tomada='fala-dede-exp-mat-13',retiming=[[0,0],[1.65,1.65],[1.84,1.89],[2.08,2.32],[2.56,2.56]])]
put('quarto',413,200,1,None,A)
put('quadro',409,221,1,A,X)
for j,t in enumerate([A,'e as duas']):put('meia-azul',621+j*388,271,1.62,t,X,'sorte-'+str(j))
put('par',772,676,1,'saíram azuis',X)
gest(D,E,'apresentar',1.97,alvo='sorte-1')
gest(D,Q,'pensar',1.12)
gest(H,Q,'escuta',1.18)
s('lados',rect(7,7,1092,577,37,'#d7edff')+arc('M552 47V539','#7395c6',5),1106,591)
put('lados',407,221,1,X,J,seca=True)
shot('lados',1.49,960,513,X,T,'detalhe')
for i,t in enumerate([X,Y]):
 for j in range(2):
  put('meia-branca'if j*i else'meia-azul',497+554*i+198*j,346,1.08,t,J,'caso-'+str(i)+'-'+str(j),seca=True)
put('par',494,630,1,X,J,'par-azul',seca=True)
s('diferentes',arc('M26 38H96 M26 64H96 M40 83L85 13',NAVY,10),122,94)
put('diferentes',1180,623,1,'ainda não teria',J)
gest(D,'pode dar sorte','apresentar',1.32)
put('quadro',409,221,1,J,None,'teste',seca=True)
for j,col in enumerate(['azul','branca','azul']):
 put('meia-'+col,527+j*304,309,1.29,J if j<2 else L,None,'final-'+str(j),**(dict(seca=True)if j<2 else {}))
put('duvida',1174,400,1.31,J,L,'falta')
gest(H,'diga em voz','escuta',4.9)
gest(D,'para ter certeza','pensar',3.79)
s('combina',arc('M10 18V47H620V18',DARK,11)+ring(313,54,36,DARK)+arc('M295 53L310 67L332 38',WHITE,9),638,102)
s('brilho-azul',arc('M46 8H206Q240 8 240 45V307Q240 341 208 341H46Q8 341 8 307V45Q8 8 46 8Z',DARK,9),248,350)
for i in [0,2]:put('brilho-azul',509+304*i,288,1,'uma cor vai',None,'igual-'+str(i))
put('combina',624,631,1,'uma cor vai',None)
gest(D,'uma cor vai','comemorar',1.82)
finish('conferir',[('quarto','A mesma gaveta com duas cores.'),('par','Dedé tira duas azuis.'),('lados','Uma azul e outra branca mostram por que duas meias podem não bastar.'),('combina','A terceira meia repete uma das cores.')])
