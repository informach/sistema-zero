"""Detetives dos números e das formas. O menor contorno."""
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
def s(n,a,w=120,h=120):save('detetive-retangulos-'+n,a,w,h)
def put(n,x,y,k,de,ate,key=None,**opts):add('detetive-retangulos-'+n,x,y,k,de,ate,key or n,**opts)
def finish(parte,events):
 c.r['situacoes']=[dict(acao=t,ilustracao=k) for k,t in events]
 salvar_json(DEST/f'video-18-{parte}.json',c.r)

def inicia(atores):
 c.r=start(atores)
 return c.r


ROSA='#ff96aa'
def coelho():
 a=ring(193,232,36,WHITE,7)+ob('M72 202Q28 283 109 285C193 301 222 263 182 180Z','#ebeaf6')
 a+=ob('M72 136C-10 -18 73 -33 105 109M126 101C132 -38 222 -12 163 136',WHITE,8)
 a+=arc('M64 44Q62 65 85 109M168 40Q155 52 149 104',ROSA,15)
 a+=ob('M120 92C200 92 232 187 176 213Q122 238 62 212C7 189 32 92 120 92Z',WHITE,8)
 for x in (84,150):
  a+=d(x,160,11,NAVY)+d(x+3,156,4,WHITE)+d(x+(19 if x>100 else -19),182,10,'#ffc4bf')
 a+=ob('M108 170Q118 165 127 170Q123 180 118 180Q113 180 108 170',ROSA,4)+arc('M118 180Q111 195 103 185M118 180Q125 195 133 185',NAVY,5)
 a+=ob('M86 255Q32 248 42 278Q54 293 99 285L99 265M157 254Q203 242 205 271Q200 288 146 285L145 267',WHITE)
 a+=arc('M119 246L100 231M122 249L130 228M121 243L149 235',DARK,10)+ob('M98 248Q118 233 138 250Q136 279 119 295Q104 277 98 248',ORANGE,4)
 return a+ring(88,251,17,WHITE,4)+ring(149,251,17,WHITE,4)
s('coelho',coelho(),240,301)
def campo(m,n,z):
 a=''
 for i in range(n):
  for j in range(m):
   a+=g(rect(2,2,96,96,5,'#8ce292' if (i+j)%2 else '#a3ed9b',2)+arc('M36 67l-6 -10M47 63l2 -17M58 66l9 -9','#48b578',6)+d(75,24,4,'#6ac774'),j*z,i*z,z/100)
 return a
def cerca(m,n,z,lado):
 h=n*z;w=m*z
 a=''
 for j in range(m if lado%2==0 else n):
  x,y=[(j*z,0),(w,j*z),(w-(j+1)*z,h),(0,h-(j+1)*z)][lado]
  q=rect(2,-10,z-4,20,5,'#ffa847',4)+b(7,-7,z-14,5,2,'#ffe7a1')
  a+=group(q,f'translate({x} {y}) rotate({90 if lado%2 else 0})')
 return a
def todo(m,n,z):return campo(m,n,z)+''.join(cerca(m,n,z,i) for i in range(4))
def quadro(nome,m,n,z,x,y,t,u,lados=(),k=1):
 w=m*z;h=n*z
 s(nome,g(campo(m,n,z),16,16),w+32,h+32)
 put(nome,x-16*k,y-16*k,k,t,u,seca=True)
 for i,em in enumerate(lados):
  key=nome+'-lado-'+str(i)
  s(key,g(cerca(m,n,z,i),16,16),w+32,h+32)
  put(key,x-16*k,y-16*k,k,em,u,seca=True)
def texto(n,txt,x,y,t,u,w=320,k=71,cor=CREAM,**opts):
 s(n,rect(6,6,w-12,96,21,cor)+label(txt,w/2,78,k,NAVY,w-33),w,110)
 put(n,x-w/2,y,1,t,u,**opts)
s('jardim',rect(9,9,1038,554,60,SKY)+cloud(170,93,1.25)+cloud(690,89,1.46)+d(555,108,61,'#ffdc70')+p('M12 342Q300 193 538 305Q800 205 1044 341V502Q1044 560 985 560H76Q12 560 12 503Z','#b7ed99')+tree(60,152,1.35)+tree(833,169,1.28)+flower(105,423,.98)+flower(932,398,1.32)+flower(859,462,.8),1058,574)

A='a debinha a montar';I='cada pedaço';Q='vamos fazer';E='eu testo';G='se eu virar';C='na fila comprida';Duas='e nas duas';J='a grama é';L='comece lá';F='a volta completa'
r=inicia([act(H,229,147,1.14),act(B,1653,207,1.13,A)])
r['tratamentoVoz']=dict(sha256='5864340938c1ebe768cb505bdedb8eda9c5e448de67f4bcf0a5be407f303b60d',tempos=[[0,0],[.25,.05],[.29,.39],[.47,.44],[.68,.68],[7.07,6.93],[7.61,7.61],[8.7,8.68],[8.99,8.71],[9.02,8.98],[9.39,9.39],[12.31,12.04],[12.91,12.91],[13.6,13.01],[13.71,13.71],[15,15],[15.72,15.42],[16.08,16.08],[23.87,23.87],[23.96,24.39],[24.46,24.41],[24.99,24.99],[57.74,57.98],[58.07,58.07]])
intro(A)
put('jardim',429,246,1,A,I)
put('coelho',541,487,.77,A,I,mover=[move('para o coelho',694,416,.64,105)])
s('placa',campo(1,1,111),111,111)
for i in range(6):
 put('placa',982+(i%3)*130,408+133*(i//3),1,at('ela tem',.18*i),I,'grama-'+str(i))
gest(H,A,'apresentar',2.22,alvo='coelho')
gest(B,'seis placas quadradas','apresentar',2.1,alvo='grama-2')
quadro('uma',1,1,295,813,352,I,Q,['cobre um lado','a cerca vai','só por','essa volta'])
texto('nome','contorno',960,718,'chama contorno',Q,450)
gest(H,I,'apresentar',2.8,alvo='uma')
gest(B,'só por','pensar',2.33)
quadro('longa',6,1,108,630,304,'uma fila comprida',G)
quadro('curta',3,2,108,792,606,'duas filas mais',G)
gest(H,'mesma quantidade','escuta',4.34,junto=True)
gest(B,'vão gastar','pensar',4.7,junto=True)
shot('longa',1.28,962,543,E,G,'detalhe')
texto('seis','6',1370,303,'uma fila de seis',G,131)
texto('tres','3',1220,605,'ou duas filas',G,131)
texto('outros','3',1220,718,at('ou duas filas',.46),G,131)
s('virar',g(todo(3,2,137),-205.5,-137),2,2)
put('virar',960,513,1,G,C,seca=True,mover=[dict(move('virar o',960,513,1.39),graus=90)])
gest(B,'a volta continua','apresentar',1.26,alvo='virar')
def conta(k,m,n,x,y,lados,ate,z):
 quadro(k,m,n,z,x,y,lados[0],ate,lados[1:])
 for i,(t,a,u,v) in enumerate(zip(lados[1:],[m,n,m,n],[x+m*z/2,x+m*z+76,x+m*z/2,x-76],[y-61,y+n*z/2,y+n*z+61,y+n*z/2])):
  ka=k+'-numero-'+str(i)
  s(ka,ring(37,37,34,WHITE,3)+label(str(a),37,55,54,NAVY,54),75,75)
  put(ka,u-37,v-37,1,t,ate)
conta('fila',6,1,503,462,[C,'conto seis','um do lado','seis embaixo','um do outro'],Duas,111)
texto('catorze','14',1386,464,'catorze',Duas,151)
shot('fila',1.37,955,530,C,Duas,'detalhe')
conta('dupla',3,2,632,414,[Duas,'três em cima','dois do lado','três embaixo','dois do outro'],J,117)
texto('dez','10',1288,476,'são dez',J,151,71,GOLD)
shot('dupla',1.46,960,538,Duas,J,'detalhe')
def pronto(k,m,n,z,x,y,t,u):
 s(k,g(todo(m,n,z),18,18),m*z+36,n*z+36)
 put(k,x-18,y-18,1,t,u,seca=True)
pronto('comparar-um',6,1,96,538,316,J,L)
pronto('comparar-dois',3,2,96,682,572,J,L)
texto('antes','14',1322,309,J,L,163)
texto('depois','10',1322,618,J,L,163,71,GOLD,pulsar=['menos cerca'])
gest(B,'mas com duas','apresentar',2.76,alvo='depois')
pronto('toca',3,2,173,693,340,L,None)
put('coelho',853,382,.81,L,None,'feliz',mover=[move('tem dez',900,382,.68,59)])
def durante(t):return at('toda com a debinha',t,fim=True)
pontos=[(693,340),(1212,340),(1212,686),(693,686),(693,340)]
mov=[]
for i,(x,y) in enumerate(pontos):
 t=durante([.16,1.23,1.99,3.06,3.82][i])
 k='canto-'+str(i)
 s('pingo',ring(16,16,13,RED,3),32,32)
 if i<4:put('pingo',x-16,y-16,1,'no cantinho' if not i else t,F,k,junto=True)
 if i<4:
  r['gestos'].append(dict(ator=B,em=t,pose='apresentar',alvo=k,junto=True))
  a,v=pontos[i+1]
  mov.append(move(t,a-52,v-5,.71 if i%2 else 1.03))
 else:gest(B,t,'apresentar',1.13,alvo='toca',junto=True)
add('detetive-dedo',641,335,1,'no cantinho',F,'percurso',mover=mov,junto=True,frente=True)
gest(H,'desenhe no','escuta',6.66,junto=True)
texto('resultado','10',960,739,F,None,188,72,GOLD)
finish('ideia',[('jardim','A Debinha prepara o quintal do coelho.'),('uma','Um lado da placa recebe um pedaço de cerca.'),('virar','Girar a cerca não altera a volta.'),('fila','Contar cada lado do primeiro cercado.'),('dupla','Agora contar os quatro lados do outro.'),('depois','A mesma grama com menos cerca.'),('percurso','Acompanhar a volta completa com Debinha.')])
S='a gente contou';A='o dedé também';Q='será que existe';U='ainda falta';T='eu guardo';I='no jogo';J=at('toque em guardar a linha',.64);K=at('toque no mais',.72);L=at('toque em guardar de novo',.78);M=at('olhe o que',.76);N=at('só virou',.28);O='quando tiver';P='na outra rodada';V='um quadrado também';W='e se sobrar';X='não mude'
r=inicia([act(H,229,147,1.14),act(D,1654,198,1.13,A)])
r['tratamentoVoz']=dict(sha256='8f729913b2c1ae115ccea832e151ada37f7f707ef2fd6158b49081f16b96dd6d',tempos=[[16.47,16.47],[16.94,16.75],[17.53,17.53],[18.49,18.32],[18.93,19.22],[19.01,19.65],[19.05,19.76],[19.46,19.77],[20.21,20.21],[21.17,21.32],[21.8,21.8],[32.72,32.72],[33.2,33.09],[33.48,33.12],[33.55,33.54],[35.46,35.59],[35.7,35.61],[36.05,36.05],[41.71,41.6],[41.99,41.99],[42.42,42.55],[43.12,43.12],[60.84,60.84],[61.46,61.2],[61.62,61.62],[84.35,84.4],[84.36,84.79],[84.42,85.06],[85.12,85.12],[87.47,87.55],[87.88,87.88]])
r['dialogos']=[dict(ator=D,fala='Achei, esse é o meu cercadinho!',tomada='fala-dede-exp-mat-18',retiming=[[0,0],[1.23,.03],[1.3,1.18],[1.45,1.48],[1.48,1.56],[1.52,1.65],[1.68,1.89],[2.06,2.77],[3.04,3.04]])]
intro(S)
pronto('lembrar',3,2,164,703,344,S,A)
put('coelho',865,369,.85,S,A)
texto('volta','10',952,740,'por fora para',A,163,71,GOLD)
gest(H,S,'apresentar',3.73,alvo='lembrar')
quadro('oito',8,1,102,487,321,'com oito',T,['ele montou',at('ele montou',.71),at('ele montou',.99),'e contou'])
texto('primeiro','18',1415,318,'dezoito pedaços',T,139)
gest(D,'achei','apresentar',2.72,alvo='primeiro')
gest(H,Q,'escuta',4.52,junto=True)
gest(D,at(Q,.36),'pensar',3.67,junto=True)
quadro('quatro',4,2,102,690,552,'duas filas de quatro',T,['em volta doze',at('em volta doze',.25),at('em volta doze',.54),at('em volta doze',.83)])
texto('segundo','12',1415,600,'doze pedaços',T,139,71,GOLD,pulsar=['doze é menos'])
gest(D,'não era a','comemorar',1.41)
s('tabela',rect(8,8,988,494,28,CREAM)+arc('M11 250H992M758 13V493',NAVY,5)+g(todo(8,1,78),72,95)+g(todo(4,2,78),228,297)+label('18',874,158,88,NAVY,160)+ring(873,371,84,GOLD)+label('12',873,402,88,NAVY,160),1004,511)
put('tabela',456,277,1,T,I)
shot('tabela',1.51,960,540,T,I,'detalhe')
vinho='#a3195b';borda='#e0a0bf';rosa='#f368a6'
def btn(x,y,w,h,cor,cont=borda):
 return b(x-3,y-3,w+6,h+8,22,cont)+b(x,y,w,h,20,cor)
def grade(m,n,z):
 a=''.join(f'M{j*z} 0v{n*z}' for j in range(m+1))+''.join(f'M0 {i*z}h{m*z}' for i in range(n+1))
 return b(0,0,m*z,n*z,2,rosa)+arc(a,'#741040',1.8)
def palco(n,linhas,Ls):
 a=rect(7,7,1138,538,30,'#fff5fa')+label('linhas',65,66,24,NAVY,80)
 for x,k in [(112,'−'),(198,str(linhas)),(292,'+')]:
  a+=btn(x,16,76,76,vinho if x==198 else WHITE)+label(k,x+38,71,48,WHITE if x==198 else vinho,65)
 a+=btn(400,16,220,76,vinho,'#741040')+p('M435 40H454L462 48V68H435Z',WHITE)+b(441,41,12,8,1,vinho)+b(440,58,16,9,2,vinho)+label('Guardar',532,66,32,WHITE,132)
 a+=btn(652,16,476,520,WHITE)+label('Lista · '+str(len(Ls))+' de 3',760,46,24,NAVY,181)+label('Contorno',1030,45,22,NAVY,133)
 for i,(m,h) in enumerate(Ls):
  y=64+156*i;z=min(150/m,96/h,30)
  a+=btn(668,y,444,136,WHITE)+g(grade(m,h,z),759-m*z/2,y+68-h*z/2)+label(str(h)+(' linha' if h==1 else ' linhas'),913,y+61,26,NAVY,130)+label('de '+str(m),913,y+91,26,NAVY,130)+b(996,y+28,100,80,20,'#fde1ee')+label(str(2*m+2*h),1046,y+85,50,vinho,92)
 z=46 if n==12 else 36
 x=322-((n+linhas-1)//linhas)*z/2;y=308-linhas*z/2
 a+=g(grade(n//linhas,linhas,z),x,y)
 if n%linhas:
  for j in range(n%linhas):
   a+=g(b(1,1,z-2,z-2,5,'#ffe5dc')+''.join(group(arc(f'M{l} 2h4',RED,3),f'rotate({90*o} {z/2} {z/2})')for o in range(4)for l in range(4,z-4,9)),x+z*(n//linhas),y+j*z)
  a+=label('Sobrou! Mude as linhas.',321,509,30,vinho,563)
 return a
def tab(k,num,h,lista,t,u,**kw):
 s(k,palco(num,h,lista),1152,552)
 put(k,384,264,1,t,u,seca=True,**kw)
def toque(k,x,y,t,u):
 add('detetive-dedo',x-52,y-5,1,t,u,k,frente=True,seca=True)
def cercaJogo(k,m,h,t):
 x=706-23*m;y=572-23*h
 pts=[(x,y),(x+46*m,y),(x+46*m,y+46*h),(x,y+46*h),(x,y)]
 for i in range(2*(m+h)):
  l=0 if i<m else 1 if i<m+h else 2 if i<2*m+h else 3
  a,b=pts[l];e,f=pts[l+1];j=i-[0,m,m+h,m+h+m][l]
  dx=0 if e==a else (46 if e>a else -46);dy=0 if f==b else (46 if f>b else -46)
  ax=a+j*dx;ay=b+j*dy
  a1=min(ax,ax+dx);b1=min(ay,ay+dy)
  id=k+'-borda-'+str(i)
  s(id,arc(f'M{ax-a1+7} {ay-b1+7}l{dx} {dy}','#b98100',13)+arc(f'M{ax-a1+7} {ay-b1+7}l{dx} {dy}',GOLD,9),61,61)
  put(id,a1-7,b1-7,1,dict(t,offset=t['offset']+.095*(i+1)),dict(t,offset=t['offset']+.095*2*(m+h)+.6),seca=True)

um=[(12,1)];dois=um+[(6,2)]
s('base',b(3,3,1146,546,30,WHITE),1152,552)
put('base',384,264,1,I,V,seca=True)
tab('jogo',12,1,[],I,J)
tab('guardou',12,1,um,J,K)
tab('mudou',12,2,um,K,L)
a3=at('para mudar as linhas',.07);a4=at('para mudar as linhas',.82)
tab('guardou-dois',12,2,dois,L,a3)
tab('tres-linhas',12,3,dois,a3,a4)
tab('quatro-linhas',12,4,dois,a4,M)
tab('sobra',12,5,dois,M,N)
tab('girou',12,6,dois,N,P)
tab('dezesseis',16,1,[],P,V)
tab('sobra-um',16,3,[],W,None)
shot('base',1.48,960,540,I,V,'detalhe')
shot('sobra-um',1.40,960,540,W,None,'detalhe')
toque('salvar',886,333,'toque em guardar a linha',at('a linha amarela',.1))
toque('numero',1430,417,'o número na lista','toque no mais')
toque('mais',714,333,'toque no mais','agora são duas')
toque('salvar-dois',886,333,'toque em guardar de novo','a lista tem')
cercaJogo('um',12,1,J)
cercaJogo('dois',6,2,L)
for t in [J,K,L]:snd(t,'madeira',.105)
toque('indica-mais',714,333,'use o mais','ou o menos')
toque('indica-menos',534,333,'ou o menos',at('para mudar as linhas',-.32))
for i,t in enumerate([a3,a4,M,N]):
 toque('linhas-'+str(i),714,333,dict(t,offset=t['offset']-.22),dict(t,offset=t['offset']+.29))
 snd(t,'madeira',.072)
toque('sobraram',756,551,'sobraram dois','esse não vale')
toque('mesmo',1142,551,'ele não entra',O)
def foco(k,x,y,w,h,t,u):
 s(k,arc(f'M6 6H{w-6}V{h-6}H6Z','#e5741a',8),w,h)
 put(k,x,y,1,t,u)
foco('lista',1358,319,144,321,'compare os números',P)
foco('total',1041,278,206,50,O,'compare os números')
s('exemplo',rect(8,8,396,396,24,WHITE)+g(grade(2,2,141),65,65)+arc('M206 42v30M206 338v30 M42 206h30 M338 206h30',NAVY,9),412,412)
put('exemplo',753,328,1,V,W)
gest(H,V,'apresentar',2.8,alvo='exemplo')
gest(D,'quatro lados','pensar',1.27)
toque('um-fora',796,560,W,'dá para guardar')
foco('trocar',496,274,263,96,'mude as linhas até','guarde os três')
foco('fechar',1042,277,200,47,'guarde os três',None)
finish('aplicar',[('lembrar','Retomar a volta do coelho.'),('oito','O Dedé conta dezoito.'),('quatro','Ele testa uma segunda forma.'),('tabela','Comparar as duas voltas.'),('jogo','Localizar Guardar.'),('guardou','Acompanhar o amarelo até fechar o contorno.'),('mudou','O botão mais muda as linhas.'),('sobra','Restam duas peças fora.'),('girou','Não duplicar a mesma forma.'),('exemplo','Reconhecer o quadrado.'),('sobra-um','Decidir o que fazer quando sobra um quadradinho.')])
