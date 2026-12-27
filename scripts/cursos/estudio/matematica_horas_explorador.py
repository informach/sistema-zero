"""Detetives dos números e das formas. Horas, minutos e segundos."""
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
 save('detetive-horas-'+n,a,w,h)
def put(n,x,y,k,de,ate,key=None,**opts):add('detetive-horas-'+n,x,y,k,de,ate,key or n,**opts)
def finish(parte,events):
 c.r['situacoes']=[dict(acao=t,ilustracao=k) for k,t in events]
 salvar_json(DEST/f'video-28-{parte}.json',c.r)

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


from math import sin,cos,radians
AZUL='#155ce0';LAR='#ff832d';TIN='#10223e';VERDE='#a5f3d0'
def ponta(v,r=216,x=300,y=300):
 a=radians(6*v)
 return x+r*sin(a),y-r*cos(a)
def arco(v,u,r=258,col=MINT,w=14):
 x,y=ponta(v,r);X,Y=ponta(u,r)
 return arc(f'M{x} {y}A{r} {r} 0 0 {int(u>v)} {X} {Y}',col,w)
def mostrador():
 a=ring(300,300,277,WHITE,19)+d(300,300,294,AZUL)+d(300,300,275,WHITE)
 for i in range(60):
  x,y=ponta(i,260 if i%5 else 251)
  X,Y=ponta(i,271)
  a+=arc(f'M{x} {y}L{X} {Y}','#62718c',4 if i%5 else 8)
 for i in range(1,13):
  x,y=ponta(i*5)
  a+=label(str(i),x,y+18,53,TIN,75)
 return a
def ponteiro(m,hr,cor=None):
 x,y=ponta(m/12 if hr else m%60,122 if hr else 171)
 return arc(f'M300 300L{x} {y}',cor or (TIN if hr else LAR),25 if hr else 14)
def painel(txt):
 return rect(5,5,390,153,25,TIN,4)+label(txt,200,122,117,VERDE,366)
def digital(n,txt,x,y,t,u,k=1,**kw):
 s(n,painel(txt),400,163)
 put(n,x,y,k,t,u,**kw)
s('mostrador',mostrador(),600,600)
s('pino',d(24,24,20,TIN)+d(24,24,6,WHITE),48,48)
def rel(n,m,x,y,k,t,u,passos=()):
 put('mostrador',x-300*k,y-300*k,k,t,u,n,seca=True)
 for hr in (True,False):
  id=n+('-hora' if hr else '-min')
  s(id,ponteiro(m,hr),600,600)
  seq=[]
  anterior=0
  for quando,fim,dur in passos:
   angulo=(fim-m)*(.5 if hr else 6)
   partes=max(2,round(abs(angulo)/8))
   for j in range(1,partes+1):
    grau=anterior+(angulo-anterior)*j/partes
    a=radians(grau)
    pos=dict(quando) if isinstance(quando,dict) else at(quando)
    pos['offset']+=(j-1)*dur/partes
    seq.append(dict(move(pos,x-300*k*(cos(a)-sin(a)),y-300*k*(sin(a)+cos(a)),dur/partes-.003),graus=grau))
   anterior=angulo
  # A caixa virtual gira além da margem. A tinta fica dentro do disco de raio 180.
  put(id,x-300*k,y-300*k,k,t,u,seca=True,**({'mover':seq,'bordaLivre':True} if seq else {}))
 put('pino',x-24*k,y-24*k,k,t,u,n+'-pino',seca=True)
def marca(n,x,y,r,t,u,cor=GOLD):
 s(n,arc(f'M{r+5} 5A{r} {r} 0 1 1 {r+4} 5Z',cor,9),2*r+10,2*r+10)
 put(n,x-r-5,y-r-5,1,t,u)
def bola(n,x,y,num,t,u,cor=GOLD):
 s(n,ring(43,43,37,cor,5)+label(str(num),43,65,61,TIN,69),86,86)
 put(n,x-43,y-43,1,t,u,seca=True)
def tv():
 a=arc('M70 212L44 265M280 212L306 265',TIN,19)+rect(12,12,325,211,28,TIN,5)+b(27,27,295,181,18,SKY)+d(274,65,24,YEL)+cloud(52,60,.45)
 a+=ob('M105 114L107 58L153 86Q177 79 201 86L249 58L249 122C264 220 84 220 105 114Z',YEL,6)
 for x in [144,209]:
  a+=ring(x,128,11,WHITE,4)+d(x,130,7,TIN)
 a+=d(177,143,8,RED)+arc('M158 153Q166 167 177 153Q185 167 197 153',TIN,5)
 return a+arc('M124 148L77 139M124 158L77 169M227 148L274 139M227 158L274 169',TIN,5)
s('desenho',tv(),350,280)

A='dedé começa';R='vamos descobrir';Q='qual dos dois';S=at('o pequeno o ponteiro',.25);T='agora siga';U='são quatro horas e dez';O=at('o ponteiro está',-.22);W='seriam duas horas';L='e o desenho do dedé';P='aponte na tela';V=at('vamos contar',.29);Y='então às quatro'
r=inicia([act(H,229,147,1.14),act(D,1660,183,1.08,A),act(Z,1640,240,.86,O,L)])
r['dialogos']=[dict(ator=Z,fala='O ponteiro está no dois. Não são dois minutos?',tomada='fala-zappy-exp-mat-28',retiming=[[0,0],[1.83,1.83],[2.42,2.17],[2.62,2.43],[2.7,2.73],[3.76,3.76],[4,4]])]
r['tratamentoVoz']=dict(sha256='d92a11ed9ec5b70997729dac06d54469013a98bbcacfae9e806f81ca8cb9d839',tempos=[[35.93,35.93],[36.37,36.71],[36.51,37.28],[37.63,37.63]])
intro(A)
def programa(t,u,id):
 put('desenho',692,193,1.52,t,u,id)
 digital(id+'-programa','4:30',734,638,t,u,1.13)
programa(A,R,'televisao')
gest(D,'será que já','pensar',2.39)
rel('relogio',250,960,530,1,R,U)
gest(H,Q,'escuta',5.1,junto=True)
gest(D,Q,'pensar',5.1,junto=True)
shot('relogio',1.36,960,521,S,T,'detalhe')
for i,(txt,cor,x,y,t,u) in enumerate([('horas',TIN,1320,680,S,'e o grande conta'),('minutos',LAR,1320,280,'e o grande conta','olha o pequeno'),('4 h',TIN,1320,680,'já passou do quatro',T)]):
 n='guia-'+str(i)
 faixa(n,txt,x+62,y,t,u,287,57)
 if i!=2:
  a,bx=ponta(250/12 if i==0 else 10,51)
  ex,ey=ponta(250/12 if i==0 else 10,114 if i==0 else 166)
  path=f'M{a} {bx}L{ex} {ey}'
  s(n+'-indicador',arc(path,GOLD if i==0 else TIN,39 if i==0 else 24)+arc(path,cor,25 if i==0 else 14),600,600)
  put(n+'-indicador',660,230,1,t,u,seca=True)
marca('quatro',*ponta(20,216,960,530),35,'já passou do quatro',T)
marca('cinco',*ponta(25,216,960,530),35,'chegou ao cinco',T,SKY)
shot('relogio',1.30,1030,475,T,U,'detalhe')
marca('longo',*ponta(10,143,960,530),38,T,'cada risquinho')
for i,t in enumerate(['um dois três','dois três quatro','três quatro cinco','quatro cinco de um','cinco de um número']):
 x,y=ponta(i+1,265,960,530)
 s('risco-'+str(i),ring(14,14,10,ORANGE,3),28,28)
 put('risco-'+str(i),x-14,y-14,1,t,'de um número para o outro',seca=True)
 bola('quantos-'+str(i),1323,369,i+1,t,at('um dois três',[.61,1.43,2.23,3.05,3.93][i]))
bola('zero',960,176,0,'comece no doze','um dois três')
marca('minuto',*ponta(1,265,960,530),18,'cada risquinho','comece no doze')
def grupo(n,i,t,u,x=960,y=530,cor=GOLD):
 s(n,arco(i*5,(i+1)*5,261,cor,19),600,600)
 put(n,x-300,y-300,1,t,u,seca=True)
 X,Y=ponta((i+1)*5,348,x,y)
 bola(n+'-total',X,Y,(i+1)*5,t,u,cor)
grupo('primeiro',0,'de um número para o outro',U)
grupo('segundo',1,'e do um até o dois',U,cor=TEAL)
rel('lado',250,710,518,.8,U,O)
digital('painel','4:10',995,440,U,O,1.21)
for i,(x,w,t,u) in enumerate([(1086,95,'assim quatro','dois pontinhos'),(1172,52,'dois pontinhos','dez o ponteiro'),(1216,165,'dez o ponteiro',O)]):
 foco('digital-'+str(i),x,465,w,141,t,u,GOLD)
rel('duvida',250,960,530,1,O,L)
r['camera'].append(dict(alvo=Z,plano='proximo',zoom=1,centroX=960,centroY=540,entradaS=0,saidaS=0,de=O,ate=L,compor=[dict(ids=[D],ocultar=True,firme=True)]))
gest(H,O,'escuta',3.45)
marca('dois',*ponta(10,216,960,530),36,'está no dois','ele já andou')
grupo('duvida-um',0,'ele já andou',L)
grupo('duvida-dois',1,'grupos de cinco',L,cor=TEAL)
programa(L,P,'retorno')
rel('palpite',250,960,530,1,P,V)
gest(D,'onde o ponteiro grande','apresentar',5.68,alvo='palpite',junto=True)
gest(H,P,'escuta',6.33,junto=True)
momentos=['cinco dez quinze','dez quinze','quinze vinte','vinte vinte','vinte e cinco trinta','trinta no seis']
rel('contagem',240,960,530,1,V,Y,[(t,245+5*i,.36) for i,t in enumerate(momentos)])
for i,t in enumerate(momentos):grupo('trecho-'+str(i),i,t,Y,cor=[GOLD,TEAL][i%2])
rel('agora',250,711,523,.8,Y,None)
put('desenho',1088,287,1.03,Y,None,'tv')
digital('comeca','4:30',1091,616,Y,None,.88)
digital('atual','4:10',552,784,Y,None,.79)
finish('ideia',[('televisao','Identificar o início do desenho do Dedé.'),('relogio','Escolher o ponteiro das horas.'),('quatro','Ver a hora que acabou de passar.'),('minuto','Interpretar cada risco.'),('primeiro','Contar os grupos de cinco minutos.'),('painel','Ler nos dois relógios.'),('duvida','Distinguir horas e minutos com Zappy.'),('palpite','Prever a hora do desenho.'),('contagem','Contar até o seis.'),('agora','Comparar os dois horários.')])


A='de um número para';B2='são duas e quarenta';Q='quantos minutos faltam';M=at('uma hora tem',.28);F='e para saber';S='e num minuto';J='no jogo';G='na segunda rodada';K='no desafio';P='depois vem uma';X=at('sessenta segundos veja quantos',.28)
r=inicia([act(H,229,147,1.14),act(B,1660,211,1.1,B2)])
r['dialogos']=[dict(ator=B,fala='Falta muito para as três?',tomada='fala-debinha-exp-mat-28',retiming=[[0,0],[.08,.03],[.21,.48],[.29,.91],[1.03,1.09],[1.41,1.36],[1.64,1.82],[2.24,2.24]])]
r['tratamentoVoz']=dict(sha256='460a911c0b6a8ecb2226184e9338ce330f859aa38c2327ce78853d2fc0a0a6b8',tempos=[[9.71,9.71],[10.27,10.05],[10.35,10.38],[11.24,11.5],[11.92,11.92]])
intro(A)
rel('lembrar',240,960,528,1,A,B2,[('outro passam',245,.67)])
grupo('salto',0,'outro passam',B2)
s('telefone',rect(10,7,188,317,28,TIN)+b(18,17,172,296,23,SKY)+b(76,18,56,12,6,TIN)+ring(104,158,64,MINT)+g(p('M34 27Q44 18 51 30L67 52Q72 60 59 71Q69 88 84 95L96 85Q103 80 112 88L130 104Q140 114 127 124C94 154 4 62 34 27Z',WHITE),37,90,.86)+b(73,295,61,5,2,TIN),208,334)
put('telefone',1060,188,.92,'a debinha vai',M)
digital('agora-duas','2:40',522,535,B2,M,1.01)
digital('ligacao','3:00',965,535,'avó às três',M,1.01)
faixa('hoje','agora',728,370,B2,M,266)
gest(B,'falta muito','apresentar',1.41,alvo='ligacao')
gest(H,'falta muito','escuta',5.91,junto=True)
gest(B,Q,'pensar',3.91,junto=True)
rel('avancar',160,772,513,.97,M,F,[('do oito até',170,1.37),('e do dez até',180,1.23)])
digital('quarenta','2:40',1105,417,M,'do oito até',.83)
digital('cinquenta','2:50',1105,417,at('do oito até',1.37),'e do dez até',.83)
digital('hora-cheia','3:00',1105,417,at('e do dez até',1.23),F,.83)
faixa('hora','1 h = 60 min',1255,249,M,'do oito até',407,53)
marca('oito',*ponta(40,216*.97,772,513),36,'ponteiro grande no oito','do oito até')
for i,t in enumerate(['do oito até','e do dez até']):
 s('pula-'+str(i),arco(40+10*i,50+10*i,262,[GOLD,TEAL][i],18),600,600)
 put('pula-'+str(i),481,222,.97,t,F,tracarS=1.22)
 faixa('dezenas-'+str(i),'+ 10',1161+197*i,595,t,F,175,54,[GOLD,TEAL][i])
faixa('vinte','20 min',1258,710,'dá vinte',F,309,63)
gest(B,'faltam vinte','comemorar',1.33)
def filme():
 a=rect(9,76,224,135,17,TIN)+ob('M9 72L214 6L226 40L15 104Z',WHITE)
 for i in range(4):a+=p(f'M{21+48*i} {70-i*15}l24 -8l-8 39l-23 7Z',TIN)
 return a+p('M102 114L102 189L166 152Z',WHITE)
s('filme',filme(),244,226)
put('filme',1140,169,.89,'um filme acabou',S)
rel('voltar',300,772,513,.97,F,S,[('grande voltando',290,1.13),('volto mais dez',280,1.17)])
digital('fim-filme','5:00',1087,412,'um filme acabou','grande voltando',.87)
faixa('duracao','20 min',1262,591,'durou vinte', 'grande voltando',323,57)
digital('antes','4:50',1087,412,at('grande voltando',1.13),'volto mais dez',.87)
digital('inicio-filme','4:40',1087,412,at('volto mais dez',1.17),S,.87)
for i,t in enumerate(['grande voltando','volto mais dez']):
 s('menos-'+str(i),arco(60-10*i,50-10*i,262,[GOLD,TEAL][i],18),600,600)
 put('menos-'+str(i),481,222,.97,t,S,tracarS=1.14)
 faixa('volta-'+str(i),'− 10',1161+197*i,595,t,S,175,54,[GOLD,TEAL][i])
faixa('inicio','começo',1261,710,'foi aí que',S,313,57)
s('timer',rect(198,8,104,70,10,AZUL)+arc('M377 123L434 68',TIN,43)+ring(250,300,231,AZUL,10)+d(250,300,208,WHITE)+''.join(d(*ponta(i,182,250,300),7 if i%5==0 else 3,TIN) for i in range(60)),500,550)
def timer(t,u,key):
 put('timer',710,189,1,t,u,key)
timer(S,J,'contador')
timer(P,None,'lembrete')
for i,(txt,t,u) in enumerate([('57','e num minuto','cinquenta e oito'),('58','cinquenta e oito','cinquenta e nove'),('59','cinquenta e nove','sessenta completou'),('60','sessenta completou',J),('?',P,X),('60',X,'veja quantos'),('45','veja quantos',None)]):
 digital('seg-'+str(i),txt+' s',816,430,t,u,.72,seca=True)
faixa('minuto-cheio','1 minuto',960,761,'completou um',J,424,63,GOLD)
# As três interfaces do relógio. As horas de exemplo avançam em saltos reais de cinco minutos.
def jogo(n,txt):
 a=rect(5,5,1070,463,40,WHITE,5)+controles()
 if txt:a+=label(txt,789,64,39,TIN,363)
 for i,valor in enumerate(['− 1 h','+ 1 h','− 5 min','+ 5 min']):
  x,y=560+236*(i%2),(250 if txt else 147)+i//2*101
  a+=bot(valor,x,y,211,AZUL if i%2 else WHITE,WHITE if i%2 else AZUL)
 s(n,a,1080,565)
jogo('ajustes','Faça marcar')
jogo('digital','Relógio digital')
jogo('desafio','')
C='e responda à pergunta'
put('ajustes',420,220,1,J,C)
rel('primeiro-jogo',180,712,453,.73,J,C,[('mais cinco minutos veja',185,.49),('menos cinco minutos pra voltar quando',180,.46)]+[(at('pra voltar quando',i*.404),185+5*i,.21) for i in range(5)])
digital('objetivo','3:25',1047,304,J,C,.81)
shot('ajustes',1.46,960,517,J,C,'detalhe')
toque('somar',1314,615,'toque em mais','veja o ponteiro')
toque('subtrair',1083,615,'toque em menos','pra voltar quando')
for i in range(5):toque('avance-'+str(i),1314,608,at('pra voltar quando',i*.404),at('pra voltar quando',i*.404+.27))
toque('conferir',1054,730,'toque em conferir',C)
s('alternativas',rect(6,6,1068,581,40,WHITE,4)+bot('?',940,163,79,YEL)+bot('↶',940,264,79,PINK)+''.join(bot(txt,119+195*i,469,176) for i,txt in enumerate(['5','25','50','Ouvir'])),1080,594)
put('alternativas',420,220,1,C,G)
rel('escolha',205,706,452,.71,C,G)
digital('escolhido','3:25',1015,375,C,G,.8)
put('digital',420,220,1,G,K)
rel('segundo-jogo',645,712,453,.73,G,K)
digital('dez','10:00',1047,304,G,'mudar o relógio',.81)
for i in range(9):
 t=at('mudar o relógio',i*.48)
 digital('progresso-'+str(i),'10:%02d'%(5+5*i),1047,304,t,at('mudar o relógio',(i+1)*.48) if i<8 else K,.81,seca=True)
 toque('mudar-'+str(i),1314,608,at('mudar o relógio',i*.48-.12),at('mudar o relógio',i*.48+.2))
shot('digital',1.46,960,517,G,K,'detalhe')
foco('leitura',488,230,448,448,'olhe a hora que','use os botões',GOLD)
s('falta',arco(45,60,260,TEAL,17),600,600)
put('falta',493,234,.73,'pense em quanto',K,tracarS=1.37)
put('desafio',420,220,1,K,P)
rel('ultimo-jogo',250,712,453,.73,K,P,[('cinco dez continue',245,.44),('dez continue',240,.44)])
shot('desafio',1.38,960,494,K,P,'detalhe')
faixa('tempo','50 min',1202,241,'durou cinquenta',P,291,52,CREAM,escala=.87)
foco('menos-cinco',977,466,216,82,'use o botão','conte quanto',GOLD)
for i,(txt,t,u) in enumerate([('5 min','cinco dez continue','dez continue'),('10 min','dez continue',P)]):
 toque('volte-'+str(i),1083,520,t,at(t,.57))
 faixa('ja-voltou-'+str(i),txt,1201,560,t,u,269,52,GOLD,escala=.87,seca=True)
gest(B,'quantos segundos tem','pensar',4.61,junto=True)
gest(H,'quantos segundos tem','escuta',4.56,junto=True)
faixa('objetivo-final','45 s + ? = 60 s',960,762,'e conte os que',None,599,58,CREAM)
finish('aplicar',[('lembrar','Contar cinco minutos.'),('telefone','Prever a hora de telefonar.'),('avancar','Completar uma hora em dois saltos de dez.'),('voltar','Descobrir o começo do filme.'),('contador','Ver o fim de um minuto.'),('ajustes','Avançar e recuar os ponteiros.'),('conferir','Conferir e responder.'),('digital','Acertar no digital a hora do mostrador.'),('desafio','Contar o tempo para trás.'),('lembrete','Recuperar a duração de um minuto em segundos.')])
