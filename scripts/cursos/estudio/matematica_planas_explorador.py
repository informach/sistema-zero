"""Detetives dos números e das formas. Figuras planas e iguais."""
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
def s(n,a,w=120,h=120):save('detetive-planas-'+n,a,w,h)
def put(n,x,y,k,de,ate,key=None,**opts):add('detetive-planas-'+n,x,y,k,de,ate,key or n,**opts)
def finish(parte,events):
 c.r['situacoes']=[dict(acao=t,ilustracao=k) for k,t in events]
 salvar_json(DEST/f'video-26-{parte}.json',c.r)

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


from math import sin,cos,pi,radians
def girar(angulo,k,centro,instante,duracao,passos,ini=0,final=None):
 # Onde fica a origem da arte quando seu centro fica fixo durante a rotação?
 x,y=centro
 x2,y2=final or centro
 a=[]
 for j in range(1,passos+1):
  f=j/passos
  grau=ini+f*(angulo-ini)
  r=radians(grau)
  a.append(dict(move(at(instante,(j-1)*duracao/passos),x+(x2-x)*f-k*(cos(r)-sin(r)),y+(y2-y)*f-k*(sin(r)+cos(r)),duracao/passos-.003),graus=grau))
 return a
def traço(n,path,cor,w=10):
 s(n,arc(path,cor,w),500,500)
s('papel',ob('M250 10L490 250L250 490L10 250Z',CYAN,8),500,500)
pontos=[(250,10),(490,250),(250,490),(10,250)]
for i,(x,y) in enumerate(pontos):
 a,b2=pontos[(i+1)%4]
 traço('aresta-'+str(i),f'M{x} {y}L{a} {b2}',YEL,15)
 s('canto-'+str(i),group(ob('M250 10L384 144L314 214L180 80Z',WHITE,5)+arc('M232 28L250 46L268 28',RED,6)+arc('M241 60L333 152M227 74L319 166',SKY,7),f'rotate({i*90} 250 250)'),500,500)
s('ponto',ring(22,22,16,RED),44,44)
s('tres',ob('M50 14L90 84H10Z','#34d399',3),100,100)
s('quatro',ob('M6 28H94V72H6Z',YEL,3),100,100)
s('outro',rect(19,19,62,62,0,CYAN,2),100,100)
s('trilhos',''.join(rect(x,18,30,201,4,'#c68348',5)for x in range(52,922,78)),975,238)
s('par',ob('M30 26H94L70 74H6Z',VIO,3),100,100)
s('trap',ob('M32 24H68L94 76H6Z',PINK,3),100,100)

A='um quadrado de papel';O='olha agora';Q='será que';K=at('vamos conferir',.23);L='continua sendo um quadrado olhe';V='cada canto';T='junte três';E='agora veja';R='lembra do quadrado';M='imagine dois';P='veja o paralelogramo';U='e no trapézio';G='desenhe no ar';Y=at('mesmo de ponta',.24)
r=inicia([act(H,229,147,1.14),act(D,1660,183,1.08,A)])
r['dialogos']=[dict(ator=D,fala='Olha, agora ele virou um balão!',tomada='fala-dede-exp-mat-26',retiming=[[0,0],[.54,.55],[.63,.93],[1.07,1.07],[2.14,2.14]])]
r['tratamentoVoz']=dict(sha256='8f571f78a17643dff66379b16075542b7d512aca78b313eaaf25902a62cb0b83',tempos=[[0,0],[.21,.05],[.48,.48],[7,7],[7.18,7.45],[8.67,7.85],[8.72,8.52],[9,8.99],[9.42,9.42],[11.66,11.66],[12.32,12.84],[12.4,13.16],[13.17,13.18],[13.63,13.63]])
intro(A)
s('papel-reto',group(ob('M250 10L490 250L250 490L10 250Z',CYAN,8),'rotate(-45 250 250)'),500,500)
put('papel-reto',710,258,1,A,'com uma ponta','recorte',mover=girar(45,250,(960,508),'como ele pendurou',1.24,9))
put('papel',710,258,1,'com uma ponta',T,'folha',seca=True,mover=girar(45,250,(960,508),L,1.08,8)+girar(0,250,(960,508),'olhe os lados',1.67,10,45))
gest(D,O,'apresentar',1.94,alvo='folha')
gest(H,O,'escuta',1.98)
gest(H,Q,'escuta',3.95,junto=True)
gest(D,Q,'pensar',3.95,junto=True)
shot('folha',1.52,960,523,K,V,'detalhe')
for i,(x,y) in enumerate(pontos):
 put('aresta-'+str(i),710,258,1,['um dois','dois três','três quatro','quatro lados todos'][i],'e os cantos vou',tracarS=.44)
 put('canto-'+str(i),710,258,1,['vou encostar','e cabe',at('e cabe',.98),at('e cabe',1.93)][i],['e cabe',at('e cabe',.98),at('e cabe',1.93),L][i],seca=True)
 put('ponto',688+x,236+y,1,at(V,.53*i),T,'vertice-'+str(i),seca=True)
faixa('vertices','4 vértices',960,767,'o quadrado tem',T,440,60,YEL)
for i,path in enumerate(['M50 14L90 84','M90 84H10','M10 84L50 14']):
 n='juntar-'+str(i)
 s(n,arc(path,NAVY,4),100,100)
 put(n,772,248,3.76,at(T,i*.69),'é um triângulo',tracarS=.6)
put('tres',772,248,3.76,'é um triângulo',E,'tres-lados',seca=True)
faixa('triangulo','triângulo',960,635,'é um triângulo',E,441)
put('quatro',747,271,4.26,E,M,'fig-ret',mover=[move(R,977,271,.63)])
faixa('retangulo','retângulo',960,642,E,R,472)
for i,(x,y) in enumerate([(6,28),(94,28),(94,72),(6,72)]):
 put('ponto',725+x*4.26,249+y*4.26,1,at('ele tem quatro',i*.37),'aqui tem dois','reto-'+str(i),seca=True)
s('longos',arc('M6 28H94M6 72H94',BLUE,4),100,100)
s('curtos',arc('M6 28V72M94 28V72',RED,4),100,100)
put('longos',747,271,4.26,'aqui tem dois',R)
put('curtos',747,271,4.26,'e dois curtos',R)
put('outro',487,292,3.84,R,M)
faixa('tambem','retângulos',960,721,'ele também',M,488)
put('trilhos',476,353,1,M,P)
for i,y in enumerate([406,539]):
 n='trilho-'+str(i)
 s(n,rect(5,5,961,25,6,'#7698bd',5)+b(8,7,955,7,3,WHITE),971,35)
 put(n,478,y,1,M,P)
 s(n+'-longo',arc('M8 8H1178',BLUE,11),1186,16)
 put(n+'-longo',367,y+9,1,'continue os trilhos',P,tracarS=1.4)
faixa('paralelos','paralelos',960,672,'são paralelos veja',P,480)
put('par',448,337,4.94,P,G)
put('trap',979,337,4.94,U,G)
faixa('paralelogramo','paralelogramo',695,771,P,G,509,53)
faixa('trapezio','trapézio',1226,771,U,G,431,53)
for n,path,x,t,cor in [('par-um','M30 26H94M6 74H70',448,'em cima e embaixo',BLUE),('par-dois','M30 26L6 74M94 26L70 74',448,'nas laterais',RED),('trap-um','M32 24H68M6 76H94',979,'só os lados de cima',BLUE)]:
 s(n,arc(path,cor,4),100,100)
 put(n,x,337,4.94,t,G)
for i,x in enumerate([1137,1315]):
 n='encontro-'+str(i)
 s(n,arc('M'+str(x-1080)+' 201L146 23',RED,9),293,215)
 put(n,1080,255,1,'se eu prolongar',G,tracarS=1.23)
put('ponto',1204,256,1,'dois eles se',G,'cruzou')
put('papel',710,258,1,G,None,'desenho')
gest(D,'com o dedo','apresentar',4.54,alvo='desenho',junto=True)
mov=[]
for i,(x,y) in enumerate(pontos[1:]+pontos[:1]):
 t=at('ponta para cima',.08+.65*i,fim=True)
 mov.append(move(t,658+x,253+y,.643))
 put('aresta-'+str(i),710,258,1,at('ponta para cima',.72+.65*i,fim=True),None,'seguiu-'+str(i),seca=True,junto=True)
add('detetive-dedo',908,263,1,'um quadrado de ponta',Y,'dedo',mover=mov,junto=True,frente=True)
finish('ideia',[('folha','Girar sem mudar de figura.'),('aresta-1','Contar os lados.'),('canto-2','Testar cada canto com uma folha.'),('vertice-0','Reconhecer vértices.'),('tres-lados','Fechar o triângulo.'),('fig-ret','Conferir cantos e lados.'),('trilho-0','Entender lados paralelos.'),('cruzou','Prolongar os lados inclinados do trapézio.'),('dedo','Desenhar o quadrado com o Dedé.')])


def recorte(nn,cor):
 l=68
 w,h=3*nn*l,2*nn*l
 v=ob(f'M8 8V{h+8}H{w+8}Z',cor,6)
 for i in range(1,3*nn):v+=arc(f'M{8+l*i} {8+l*i*2/3}V{h+8}',NAVY,2)
 for i in range(1,2*nn):v+=arc(f'M8 {8+l*i}H{8+l*i*1.5}',NAVY,2)
 return v+arc(f'M8 {h-16}h24v24',NAVY,5)
s('pequeno',recorte(1,TEAL),220,220)
s('virado',group(recorte(1,VIO),'rotate(180 110 110)'),220,220)
s('maior',recorte(2,YEL),424,295)
s('grid',rect(4,4,808,404,10,WHITE,5)+''.join(b(7+i%8*101,7+i//8*101,96,96,1,BLUE if i in (1,9,17,18) else WHITE)for i in range(32))+''.join(arc(f'M{x} 6V406','#b6cde2',4) for x in range(105,812,101))+''.join(arc(f'M5 {y}H809','#b6cde2',4) for y in range(105,405,101)),816,412)
s('pintura',b(1,1,94,94,1,'#ff9036'),96,96)
s('direita',ob('M6 35H378V8L442 54L378 98V71H6Z',TEAL),452,106)
figuras=[ob('M32 24H68L94 76H6Z',PINK,3),ob('M50 14L90 84H10Z',TEAL,3),ob('M50 5L95 50L50 95L5 50Z',CYAN,3),ob('M30 26H94L70 74H6Z',VIO,3),ob('M50 86L10 16H90Z',TEAL,3),ob('M6 28H94V72H6Z',YEL,3)]
for i,a in enumerate(figuras):
 s('forma-'+str(i),rect(5,5,109,109,17,WHITE,4)+g(a,10,10),120,120)
for i,n in enumerate(['3 lados','4 lados']):
 s('grupo-'+str(i),rect(5,5,480,219,21,'#eaf3ff',4)+label(n,245,62,51,NAVY,350),490,229)
for i,(n,w) in enumerate([('trapézio',301),('paralelogramo',402),('retângulo',301)]):
 s('opcao-'+str(i),rect(5,5,w-10,152,22,WHITE,4)+label(n,w/2,137,44,NAVY,w-19)+g(figuras[[0,3,5][i]],w/2-53,1,1.06),w,163)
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

A='mesmo girando';D3='a debinha';Q='quais dois';K=at('no primeiro',.28);L='o terceiro';G='se eu girar';M='vamos colocar';N='mesmo formato e mesmo';Z1='o maior tem';F='olha o que';J='no jogo';E='esse triângulo';P='toco nele';T='comece a contar';U='depois de separar';W='a pergunta é';R='na outra rodada';I='comece no quadradinho';Q2='agora olhe';C=at('conte quatro casas',.27);Y='depois de conferir'
r=inicia([act(H,229,147,1.14),act(B,1666,218,1.1,D3),act(Z,1124,66,.55,at(Z1,-.52),F)])
r['dialogos']=[dict(ator=Z,fala='O maior tem o mesmo jeitinho. Ele também é?',tomada='fala-zappy-exp-mat-26',retiming=[[0,0],[1.42,1.39],[1.74,1.42],[2.15,2.16],[3.5,3.5]])]
r['tratamentoVoz']=dict(sha256='85735112db738e8a973df2b46d1d7e37f81bea3f7bebf30c9de5b0fd952cb462',tempos=[[40.12,40.12],[41.05,41.09],[41.56,41.44],[42.23,42.23],[43.88,43.88],[44.32,44.43],[45.24,44.83],[45.34,45.08],[45.45,45.32],[45.76,45.76]])
intro(A)
put('papel',710,258,1,A,D3,'volta',mover=girar(45,250,(960,508),'ele continua',1.51,10))
put('maior',748,332,1,D3,K,'comparar-maior',seca=True)
put('maior',748,332,1,L,J,'meio',seca=True,mover=[move('o papel do meio',455,332,1.12)])
put('pequeno',455,468,1,D3,J,'primeiro')
put('virado',1245,400,1,D3,J,'terceiro',mover=girar(180,110,(1355,510),G,1.01,18)+[dict(move(M,675,688,1.43,50),graus=180),dict(move(N,1465,620,1.21,53),graus=180)])
gest(B,Q,'pensar',4.65,junto=True)
gest(H,Q,'escuta',4.97,junto=True)
shot('primeiro',2.52,547,511,K,L,'detalhe')
for i,t in enumerate(['um dois três quadradinhos','dois três quadradinhos','três quadradinhos de','e um dois','dois de altura o']):
 x,y=(497+68*i,642) if i<3 else (425,505+68*(i-3))
 n='unidade-'+str(i)
 s(n,ring(28,28,24,YEL,3)+label(str([1,2,3,1,2][i]),28,44,43,NAVY,40),56,56)
 put(n,x-28,y-28,1,t,L,seca=True)
shot('terceiro',1.32,960,503,L,N,'detalhe')
faixa('iguais','congruentes',960,714,'dizemos que',F,499,58,YEL)
gest(H,Z1,'escuta',2.56)
gest(B,Z1,'pensar',2.81)
shot('primeiro',1.43,942,519,F,J,'comparacao')
faixa('sobra','outro tamanho',910,682,'sobra dos lados',J,580,52,YEL)
s('jogo',rect(6,6,1080,500,38,WHITE,5),1092,512)
put('jogo',414,179,1,J,R,'tela')
shot('tela',1.43,960,519,J,R,'detalhe')
put('controles',419,243,1,J,W,'comparar')
for i in range(2):put('grupo-'+str(i),453+524*i,398,1,J,R)
for i,(x,t) in enumerate([(1012,U),(557,at(U,.35)),(1159,at(U,.58)),(1306,at(U,.81)),(707,'em três lados comece')]):
 put('forma-'+str(i),614+143*i,219,1,J,R,mover=[move(t,x,479,.55,9)])
foco('virou',1178,209,139,139,E,'em três lados comece',YEL)
for i,(path,t) in enumerate([('M20 26H100','um dois três lados'),('M100 26L60 96','dois três lados'),('M60 96L20 26','três lados toco')]):
 n='conta-'+str(i)
 s(n,arc(path,RED,9),120,120)
 put(n,1186,219,1,t,P,tracarS=.46)
toque('aqui',1246,284,P,'e depois em três')
toque('ali',682,447,'e depois em três',T)
pontos=[(961,279),(912,234),(858,280),(911,324)]
add('detetive-dedo',859,229,1,T,U,'segundo-contorno',frente=True,seca=True,mover=[move(at(T,.49+i*.57),x-52,y-5,.55) for i,(x,y) in enumerate(pontos)])
toque('conferir',1040,773,'toque em conferir',W)
for i,x in enumerate([433,755,1177]):put('opcao-'+str(i),x,681,1,W,R)
put('grid',552,287,1,R,None,'malha')
put('controles',419,257,1,R,None,'segundo-jogo')
put('direita',771,154,.89,'quatro casas pra direita comece',Q2)
shot('malha',1.33,960,519,R,Q2,'detalhe')
foco('azul',655,289,105,105,I,'toque só')
for i,t in enumerate(['uma duas','duas três','três quatro toque','quatro toque']):
 n='pulo-'+str(i)
 s(n,ring(35,35,31,YEL,4)+label(str(i+1),35,55,54,NAVY,52),70,70)
 put(n,774+101*i,307,1,t,'nessa quarta',seca=True)
toque('acertou',1106,373,'toque só','se pintar')
put('pintura',1064,294,1,'nessa quarta',None,'copia',seca=True)
put('pintura',1165,294,1,'no lugar errado','pra apagar', 'extra',seca=True)
toque('apagar',1210,357,'toque de novo','pra apagar')
foco('proximo',656,390,105,105,Q2,'faça isso',YEL)
gest(H,Q2,'escuta',7.44,junto=True)
gest(B,Q2,'pensar',7.36,junto=True)
put('direita',767,409,.82,C,'faça isso','seguir')
gest(H,'faça isso','apresentar',2.16,alvo='malha')
faixa('final','mesmo formato e tamanho',960,149,'pense no nome',None,849,55,YEL)
finish('aplicar',[('volta','Rever o quadrado de ponta.'),('primeiro','Contar no papel quadriculado.'),('terceiro','Girar e comparar por sobreposição.'),('meio','Distinguir tamanho e formato.'),('tela','Separar pelos lados.'),('ali','Colocar o triângulo virado.'),('opcao-0','Comparar os pares de paralelos.'),('malha','Copiar uma casa sem contar a azul.'),('proximo','Convidar a completar a segunda linha.')])
