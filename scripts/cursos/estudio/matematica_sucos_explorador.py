"""Detetives dos números e das formas. A pesquisa da turma."""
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
artes={}
def s(n,a,w=120,h=120):
 if n in artes and artes[n]!=(a,w,h):raise ValueError(f'Duas artes diferentes com o mesmo nome: {n}')
 artes[n]=(a,w,h)
 save('detetive-sucos-'+n,a,w,h)
def put(n,x,y,k,de,ate,key=None,**opts):add('detetive-sucos-'+n,x,y,k,de,ate,key or n,**opts)
def finish(parte,events):
 c.r['situacoes']=[dict(acao=t,ilustracao=k) for k,t in events]
 salvar_json(DEST/f'video-31-{parte}.json',c.r)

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



ROXO='#9958ef';LIMA='#94d93c'
sabores=['Laranja','Uva','Limão']
cores=[ORANGE,ROXO,LIMA]
def fruta(i):
 if i==1:
  a=arc('M49 37Q47 21 56 7','#70482c',6)+ob('M50 20Q62 1 88 12Q77 32 50 20Z',MINT,3)
  for x,y in [(28,40),(51,39),(73,40),(39,60),(61,60),(50,80)]:
   a+=ring(x,y,14,ROXO,3)+d(x-4,y-5,4,'#dfb6ff')
  return a
 if i==3:return ob('M13 22Q16 86 82 84Q98 77 87 67Q52 61 32 15Z',YEL,4)+arc('M24 33Q36 67 78 74',ORANGE,4)+ob('M12 22L16 7L28 5L32 16Z','#9a633e',3)+d(89,74,5,NAVY)
 a=arc('M50 33Q50 18 42 9','#7b482a',5)+ob('M48 21Q52 1 82 8Q75 27 48 21Z',MINT,3)
 if i==2:
  return a+ring(50,57,37,LIMA,4)+d(50,57,30,'#f8ffe2')+g(''.join(group(p('M-1 -4L-1 -26Q-15 -26 -18 -18Z','#8fc928'),f'rotate({45*j})') for j in range(8)),50,57)
 if i==4:return a+ob('M50 29Q7 8 13 56Q24 105 50 89Q83 104 89 53Q91 10 50 29Z',RED,4)+arc('M24 52Q25 38 35 38',WHITE,6)
 return a+ring(50,57,37,cores[i],4)+arc('M24 51Q29 34 41 33',WHITE,6)+d(69,65,3,DARK)+d(63,73,2,DARK)
def suco(i):
 return arc('M55 82L74 12H95',NAVY,11)+arc('M55 82L74 12H95',PINK,5)+ob('M9 30H91L77 112H23Z',WHITE,4)+p('M15 49Q34 40 52 50T85 49L75 109H25Z',cores[i])+arc('M25 58L30 87',WHITE,5)+g(fruta(i),57,57,.69)
for i in range(3):
 s('suco-'+str(i),suco(i),134,128)
 s('cartao-'+str(i),rect(5,5,110,110,22,WHITE,5)+g(fruta(i),10,10),120,120)
s('visto',ring(30,30,26,'#0e976b',3)+arc('M17 30L26 39L44 21',WHITE,6),60,60)
s('risco',arc('M16 6L7 57',NAVY,8),24,64)
def quadro(titulo,nomes,imgs):
 a=rect(6,6,866,685,47,WHITE)+label(titulo,440,89,60,NAVY,808)
 for j,(nome,img) in enumerate(zip(nomes,imgs)):
  x=180+j*255
  a+=b(x-61,133,122,364,12,'#e8f0fb')+g(img,x-50,517,1)+label(nome,x,661,44,NAVY,241)
 return a+arc('M62 496H818',NAVY,6)
def bloco(i,cor=None):
 return rect(4,3,112,54,11,cor or cores[i],4)+b(17,12,68,6,3,WHITE)
for i in range(3):s('bloco-'+str(i),bloco(i),120,60)
s('grafico',quadro('Suco preferido da turma',sabores,[fruta(i) for i in range(3)]),880,700)
def grafico(t,u,n):
 put('grafico',520,156,1,t,u,n)
def colunas(t,u,n,tempos=None):
 for i,num in enumerate([5,3,2]):
  for j in range(num):
   put('bloco-'+str(i),640+255*i,592-60*j,1,tempos(i,j) if tempos else t,u,f'{n}-{i}-{j}',seca=True)

A='a debinha fez';C='cada um escolheu';Q='como contar';T='conte cada resposta';R='agora faço';G='posso mostrar';M='é como empilhar';L='mostre nos dedos';F='três pessoas'
r=inicia([act(H,229,147,1.14),act(B,1660,203,1.08,A)])
intro(A)
for i in range(3):put('suco-'+str(i),472+350*i,337,2.16,A,'e aqui estão',pulsar=[C])
S=[0,1,2,1,0,0,2,0,1,0]
for j,i in enumerate(S):
 x=506+j%5*186;y=350+j//5*187;tx=435+j%2*148;ty=182+j//2*144
 put('cartao-'+str(i),x,y,1.16,'e aqui estão',G,'voto-'+str(j),mover=[move(T,tx,ty,.76)])
gest(H,Q,'escuta',5.61,junto=True)
gest(B,Q,'pensar',5.6,junto=True)
a=rect(5,5,708,496,36,WHITE)+label('Suco preferido',360,79,58,NAVY,601)
for i in range(3):
 y=100+i*131
 a+=b(22,y,674,120,16,'#edf4fc')+g(fruta(i),28,y+7,1)+label(sabores[i],206,y+76,39,NAVY,147)
s('tabela',a,720,512)
put('tabela',760,274,1,T,G)
shot('tabela',1.17,960,532,T,G,'detalhe')
for j,i in enumerate(S):
 x=435+j%2*148;y=182+j//2*144
 t=['marco o cartão','marco e faço'][j] if j<2 else at(R,.48*(j-2))
 u=['faço um risquinho na linha da laranja','faço um risquinho na linha da uva'][j] if j<2 else at(R,.48*(j-2)+.22)
 put('visto',x+95,y-15,.84,t,G,'marcado-'+str(j),seca=True)
 put('risco',1075+S[:j].count(i)*54,402+131*i,1,u,G,'votou-'+str(j),seca=True)
 if j<2:snd(u,'madeira',.14)
for i,t in enumerate(['laranja tem cinco','uva tem três','e limão dois']):
 n='soma-'+str(i)
 s(n,ring(46,46,40,cores[i],4)+label(str(S.count(i)),46,65,53,NAVY,68),92,92)
 put(n,1354,388+131*i,1,t,G)
grafico(G,M,'preferido')
colunas(G,M,'suco-votos',lambda i,j:at(['cinco pra laranja','três pra uva','dois pro limão'][i],j*.23))
shot('preferido',1.32,960,509,G,'qual suco ganhou','detalhe')
foco('campea',625,339,150,326,'olhe a coluna','e olha a coluna',YEL)
foco('menos',1135,520,150,147,'e olha a coluna',M,BLUE)
gest(H,'a laranja tem','apresentar',2.3,alvo='campea')
for i,num in enumerate([5,3,2]):
 a=b(0,550,220,15,6,NAVY)
 for j in range(num):
  y=448-101*j
  a+=rect(36,y,148,101,12,cores[i])+g(ring(14,14,10,WHITE,3)+ring(96,14,10,WHITE,3),53,y+30)
 s('pilha-'+str(i),a,222,570)
 put('pilha-'+str(i),540+310*i,220,1,M,L)
grafico(L,None,'volta')
colunas(L,None,'respostas')
gest(H,L,'escuta',5.83,junto=True)
gest(B,at('quantas pessoas escolheram',.62),'mostrar-tres',4.81,junto=True)
foco('uva',880,459,150,203,F,None,BLUE)
finish('ideia',[('voto-0','Escolher uma resposta.'),('marcado-0','Marcar o primeiro cartão.'),('votou-0','Transferir o voto para a linha certa.'),('soma-1','Contar risquinhos.'),('preferido','Subir um quadradinho por voto.'),('campea','Comparar as frequências.'),('pilha-2','Comparar pilhas de blocos.'),('volta','Mostrar três dedos com a Debinha.')])


A='o dedé fez';Q='mais gente vai';T=at('vou juntar',.36);F='e quantas pessoas';U='e se o dedé';V='confere com o gráfico';J='no jogo';R='na outra rodada';L='qual fruta você'
r=inicia([act(H,229,147,1.14),act(D,1661,178,1.08,A,T),act(Z,1660,275,.89,at(F,-.19),U)])
r['dialogos']=[dict(ator=Z,fala='E quantas pessoas responderam ao todo?',tomada='fala-zappy-exp-mat-31')]
grafico(None,A,'lembrar')
colunas(None,A,'relembrar')
pe=ob('M12 13H45V44L59 54Q89 54 92 71V83H12Z',PINK,5)+rect(9,74,86,14,6,WHITE,4)+arc('M42 49L33 59M55 56L47 67',WHITE,5)
bus=rect(3,17,94,59,12,YEL,4)+''.join(rect(8+22*i,24,19,26,4,SKY,2)for i in range(4))+ring(24,76,10,WHITE,5)+ring(75,76,10,WHITE,5)
bike=ring(20,66,16,WHITE,4)+ring(80,66,16,WHITE,4)+arc('M20 66L38 37H70L49 66H20M49 66L34 27M25 27H41M80 66L66 18H76',NAVY,6)+d(48,66,6,RED)
nomes=['A pé','Ônibus','Bicicleta']
s('trajeto',quadro('Como vamos à escola?',nomes,[pe,bus,bike]),880,700)
def trajeto(t,u,n,primeiro=False):
 put('trajeto',520,156,1,t,u,n)
 for i,num in enumerate([6,4,2]):
  for j in range(num):
   put('bloco-'+str(i),640+255*i,592-60*j,1,at(['seis vão','quatro de ônibus','duas de bicicleta'][i],j*.17) if primeiro else t,u,f'{n}-{i}-{j}',seca=True)
trajeto(A,T,'escola',True)
gest(H,Q,'escuta',7.32,junto=True)
gest(D,'mas quantas pessoas','pensar',4.51,junto=True)
k=at(F,-.22)
a=rect(5,5,868,710,38,WHITE)
for i,item in enumerate([pe,bike]):
 a+=g(item,177+i*241,505)+label(nomes[i*2],227+i*241,656,48,NAVY,249)
 for j in range([6,2][i]):a+=g(bloco(i*2),166+i*241,427-60*j)
s('pares',a,880,724)
put('pares',520,168,1,T,k)
shot('pares',1.29,960,525,T,k,'detalhe')
for i,t in enumerate(['um par aqui','mais um par']):
 foco('par-'+str(i),672,590-60*i,402,67,t,k,BLUE)
 snd(t,'madeira',.11)
for i,t in enumerate([at('um dois três',o)for o in [0,.68,1.59,2.37]]):
 n='sobra-'+str(i)
 s(n,ring(28,28,25,YEL,3)+label(str(i+1),28,44,44,NAVY,44),56,56)
 put(n,825,477-60*i,1,t,k,seca=True)
 snd(t,'madeira',.13)
faixa('conta','6 − 2 = 4',1131,337,'quatro pessoas',k,370,56,CREAM)
trajeto(k,U,'total')
gest(H,F,'escuta',2.57)
faixa('adicao','6 + 4 + 2 = 12',956,844,'seis mais quatro',U,549,55)
def tab(leg,vals,atv=False):
 a=rect(7,7,859,592,34,WHITE)
 if leg:a+=label(leg,440,88,56,NAVY,804)
 for i,col in enumerate(['manhã','tarde']):
  x=359+i*238
  a+=b(x,121,222,86,18,'#eaf2fc')+label(col,x+111,180,50,NAVY,207)
 for j,txt in enumerate(['a pé','de ônibus','de bicicleta']):
  y=220+120*j
  a+=b(29,y,312,105,18,'#eaf2fc')+label(txt,185,y+68,47,NAVY,291)
  for i,num in enumerate(vals[j]):
   x=359+i*238
   a+=rect(x,y,222,105,18,WHITE,3) if atv else b(x,y,222,105,18,CREAM)
   a+=label(str(num),x+111,y+76,65,NAVY,154)
 return a
s('quadro',tab('Como vamos à escola?',[[4,2],[1,3],[1,1]]),880,610)
put('quadro',520,199,1,U,V)
shot('quadro',1.34,960,512,'olhe esta tabela',V,'detalhe')
foco('linhas',541,408,332,363,'a linha diz','e a coluna diz',BLUE)
foco('colunas',872,309,478,105,'e a coluna diz','quantas pessoas da manhã',YEL)
foco('linha',541,409,809,125,'sigo a linha',V,BLUE)
foco('coluna',868,311,244,471,'desço pela coluna','e mais duas',YEL)
foco('cruza',880,419,221,106,'no encontro',V,RED)
foco('tarde',1118,419,221,106,'e mais duas',V,RED)
faixa('confere','4 + 2 = 6',982,798,'somando dá seis',V,397,54)
trajeto(V,J,'volta')
foco('seis',625,279,150,391,V,J,BLUE)

def tela():
 a=rect(5,5,1138,474,38,WHITE,4)+rect(86,115,455,249,27,WHITE,3)
 for j,i in enumerate([4,4,4,3,1,4,4,3,1,4,4,3,3]):
  x=126+(j%5)*77+(77 if j>=10 else 0);y=134+j//5*76
  a+=b(x,y,69,69,14,'#ebf2fc')+g(fruta(i),x+6,y+6,.56)

 for j,i in enumerate([4,3,1]):
  x=646+j*168
  a+=label('0',x,60,42,NAVY,85)+b(x-37,77,74,187,5,'#edf4fc')+arc(f'M{x-37} 264H{x+37}',NAVY,6)+g(fruta(i),x-30,267,.6)

  a+=bot('−',x-63,348,58,WHITE,SKY)+bot('+',x+5,348,58,BLUE,WHITE)
 return a
s('cartoes',tela(),1150,490)
s('botoes',g(controles(),-226,-465,1),613,91)
put('botoes',650,701,1,J,None)
W=at('toque nesta',.87);P1=at('agora toque',1.43)
put('cartoes',385,188,1,J,R,seca=True)
s('risco-maca',rect(3,11,69,69,14,MINT,4)+g(fruta(4),9,17,.56)+g(artes['visto'][0],49,2,.61),90,86)
put('risco-maca',508,311,1,W,R,seca=True)
s('um-voto',b(35,21,60,47,3,WHITE)+label('1',66,60,42,NAVY,60)+b(30,248,72,12,3,RED)+bot('−',3,348,58,WHITE,BLUE),115,429)
put('um-voto',965,188,1,P1,R,seca=True)
shot('botoes',1.28,960,519,J,L,'detalhe')
for n,x,y,t in [('marca-maca',546,357,W),('sobe',1065,572,P1)]:
 toque(n,x,y,dict(t,offset=t['offset']-.54),dict(t,offset=t['offset']+.61))
 snd(t,'madeira',.12)
toque('diminuir',998,572,'use o menos','lembre de marcar')
toque('confirma',1114,744,'toque em conferir',R)
s('rodada',tab('',[[7,4],[5,6],[2,3]],True),880,610)
put('rodada',608,196,.8,R,L)
put('cartoes',385,188,1,L,None,'escolha',seca=True)
gest(H,L,'escuta',5.18,junto=True)
finish('aplicar',[('lembrar','Contar uma resposta por quadrado.'),('escola','Distinguir os meios de transporte.'),('pares','Emparelhar as colunas.'),('sobra-3','Contar as quatro diferenças.'),('total','Responder ao Zappy.'),('cruza','Ler linha e coluna.'),('cartoes','Observar treze votos.'),('risco-maca','Marcar uma resposta.'),('um-voto','Registrar o voto com o mais.'),('rodada','Procurar outro encontro sem revelar o resultado.'),('escolha','Escolher a primeira fruta.')])
