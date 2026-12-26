"""Detetives dos números e das formas. Os caminhos do bairro."""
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
def s(n,a,w=120,h=120):save('detetive-bairro-'+n,a,w,h)
def put(n,x,y,k,de,ate,key=None,**opts):add('detetive-bairro-'+n,x,y,k,de,ate,key or n,**opts)
def finish(parte,events):
 c.r['situacoes']=[dict(acao=t,ilustracao=k) for k,t in events]
 salvar_json(DEST/f'video-10-{parte}.json',c.r)

def inicia(atores):
 c.r=start(atores)
 return c.r
# Ruas de comprimentos iguais. As esquinas são o início e o fim de cada passo.
def local(i):
 if i==0:
  return rect(23,74,134,88,8,CREAM)+rect(119,13,21,56,3,'#e97a49',4)+ob('M8 80L90 9L173 80L160 95L90 39L20 95Z',RED)+rect(40,101,34,36,3,SKY,4)+arc('M57 102V135M41 119H72',WHITE,4)+rect(94,92,41,69,8,BLUE,4)+d(123,129,4,WHITE)+b(21,159,141,7,3,NAVY)
 if i==1:
  return rect(18,67,146,94,8,'#f9b362')+rect(29,95,84,52,9,CREAM,4)+rect(121,89,31,72,5,'#729dd6',4)+ob('M10 67L26 21H153L170 67Z',RED)+''.join(b(10+32*j,58,32,27,12,WHITE if j%2 else RED)for j in range(5))+p('M46 62L53 25H73L73 62ZM109 62L106 25H125L138 62Z',WHITE)+ob('M43 127Q46 106 74 105Q99 105 101 123Q100 138 71 138Q41 138 43 127Z',GOLD,3)+arc('M57 111L62 121M73 109L79 119',WHITE,5)+b(18,155,146,8,3,NAVY)
 return b(4,108,172,55,26,'#89cf68')+tree(11,7,.75)+g(flower(0,0,.61),43,112)+arc('M89 129V153M151 129V153',NAVY,6)+rect(80,87,81,36,8,ORANGE,4)+rect(74,123,96,13,5,GOLD,4)
for i,n in enumerate(['casa','padaria','praca']):s(n,local(i),182,174)
AZ='#2062ed';LAR='#e86522'
def ruas():
 a=rect(9,9,1010,675,53,'#b9e59d',7)
 for x in [205,515,825]:a+=arc(f'M{x} 59V629',WHITE,66)
 for y in [200,510]:a+=arc(f'M45 {y}H985',WHITE,66)
 for x in [205,515,825]:a+=arc(f'M{x} 62V624','#bcc8e1',5)
 for y in [200,510]:a+=arc(f'M46 {y}H984','#bcc8e1',5)
 for x in [205,515,825]:
  for y in [200,510]:a+=ring(x,y,18,WHITE,5)
 for x,y in [(81,267),(43,321),(904,251),(315,553),(641,58),(264,51),(875,566),(345,56)]:
  a+=tree(x,y,.52)
 for x,y in [(295,279),(590,280)]:
  a+=b(x-17,y-16,199,188,42,'#91d271')+g(tree(7,8),x+39,y+9,.8)+flower(x+25,y+106,.68)+flower(x+134,y+121,.62)
 return a
s('bairro',ruas(),1030,694)
s('esquina',ring(41,41,33,GOLD)+d(41,41,16,NAVY),82,82)
s('tracado',arc('M18 20H308',GOLD,23),330,42)
s('aro',f'<circle cx="100" cy="100" r="91" stroke="{DARK}" stroke-width="11" fill="none"/>',200,200)
def bairro(de,ate):
 put('bairro',445,168,1,de,ate,seca=True)
 put('casa',475,689,.88,de,ate)
 put('padaria',1283,193,.88,de,ate)
 put('praca',466,205,.88,de,ate)
def rota(seq):
 x=650;y=678
 out=[]
 for passo in seq:
  u=x+310*(passo=='R');v=y-310*(passo=='U')
  out.append((x,y,u,v))
  x,y=u,v
 return out
def linhas(seq,cor,chave,times,ate,junto=False):
 for j,(x,y,u,v) in enumerate(rota(seq)):
  n=chave+'-'+str(j)
  s(n,arc('M22 22L332 22' if y==v else 'M22 332L22 22',cor,25)+p('M166 2L201 22L166 42Z' if y==v else 'M2 193L22 156L42 193Z',WHITE),354 if y==v else 44,44 if y==v else 354)
  put(n,x-22,v-22,1,times[j],ate,**(dict(junto=True)if junto else {}))
def dedo(seq,tempo,dur,ate,k):
 mv=[move(t,u-52,v-5,dur)for t,(_,_,u,v)in zip(tempo,rota(seq))]
 add('detetive-dedo',598,673,1,tempo[0],ate,k,mover=mv,frente=True,junto=True,seca=True)
A='aqui é a casa';M='neste mapa';J='pelo caminho azul';T='vamos contar';P='para explicar';E='com o dedo';U='chegamos'
r=inicia([act(H,228,145,1.12),act(D,1664,203,1.05,A)])
r['tratamentoVoz']=dict(sha256='ea4ebbefaa90d0dadb211bcee06465adb839dc012634836b5a77f248e5dfa5c7',tempos=[[23.85,23.85],[24.43,24.89],[24.77,25.47],[25.54,25.58],[26.07,26.07]])
intro(A)
bairro(A,None)
gest(H,A,'apresentar',1.49,alvo='casa')
gest(D,'ali fica','apresentar',1.88,alvo='padaria')
shot('bairro',1.39,960,523,M,'o dedé fez','detalhe')
put('tracado',637,658,1,'de uma esquina',J)
put('esquina',609,637,1,'de uma esquina',J,'origem')
put('esquina',919,637,1,'até a próxima',J,'destino')
linhas('RRU',AZ,'azul',['o dedé anda',at('o dedé anda',.86),'e sobe um'],P)
linhas('URR',LAR,'laranja',['ele sobe primeiro','depois anda',at('depois anda',.86)],E)
for i,(seq,cor) in enumerate([('RRU',AZ),('URR',LAR)]):
 for j,(x,y,u,v) in enumerate(rota(seq)):
  n=f'passo-{i}-{j}'
  s(n,ring(44,44,38,cor,5)+label(str(j+1),44,67,60,WHITE,64),88,88)
  t=at(['um dois três','dois três','três'][j],0,i+1)
  put(n,(x+u)/2-44+(56 if x==u else 0),(y+v)/2-44-(61 if x!=u else 0),1,t,P)
gest(D,'o dedé fez','comemorar',1.63)
gest(H,'mesma distância','apresentar',1.39)
put('aro',442,177,1.02,'primeiro pela praça','depois chega','passeio')
put('aro',1264,175,1.01,'depois chega',E,'pao')
gest(D,E,'apresentar',7.87,alvo='padaria',junto=True)
linhas('URR',LAR,'siga',['suba um','vá dois',at('vá dois',.72)],None,True)
dedo('URR',['suba um','vá dois',at('vá dois',.72)],.64,at(U,.25),'mao-guia')
put('aro',1264,175,1.01,at(U,.22),None,'chegada')
finish('ideia',[('casa','O Dedé sai de casa.'),('destino','Um quarteirão de uma esquina até a outra.'),('azul-2','O azul primeiro vai para a direita.'),('laranja-2','O laranja sobe primeiro.'),('mao-guia','O dedo segue o caminho laranja para a criança acompanhar.')])
# Do bairro para a malha do jogo. Um segmento corresponde a um toque.
def mini(rota,cor,dy=1):
 a=rect(6,6,144,105,21,WHITE,4)
 x=42;y=96
 for i in range(3):a+=arc(f'M{42+36*i} 24v72M42 {24+36*i}h72','#dcdaf2',4)
 for letra in rota:
  u=x+36*(letra=='R');v=y-36*dy*(letra=='U')
  a+=arc(f'M{x} {y}L{u} {v}',cor,8)
  x=u;y=v
 return a
M='a debinha vai';J='ela pode subir';V='olha o do meio';P='agora é a sua';A='o mapa do jogo';F='cada risquinho';Q='escolha o número';Z2='na outra rodada';E='o último mapa'
r=inicia([act(H,225,146,1.11),act(B,1656,219,1.06,M)])
bairro(None,A)
linhas('RRU',AZ,'relembra-azul',['dois caminhos']*3,M)
linhas('URR',LAR,'relembra-laranja',['dois caminhos']*3,M)
gest(H,'no mapa do dedé','apresentar',2.16,alvo='bairro')
gest(B,'quantos caminhos diferentes','pensar',2.14)
for i,(t,seq,cor) in enumerate([('logo no começo','URR',LAR),('no meio','RUR',DARK),('ou no fim','RRU',AZ)]):
 s('opcao-'+str(i),mini(seq,cor,2),156,116)
 put('opcao-'+str(i),524+303*i,95,1.48,t,at(V,.33),pulsar=[at(t,.28)])
shot('bairro',1.17,960,492,at(J,.32),V,'detalhe')
linhas('RUR',DARK,'meio',['primeiro ela vai','depois sobe','depois vai para'],A)
dedo('RUR',['primeiro ela vai','depois sobe','depois vai para'],.76,'cada caminho que','guia-debinha')
for i in range(3):
 put('opcao-'+str(i),1518,147+248*i,1.83,at('cada caminho que',i*.68),P,'arquivo-'+str(i))
 s('tres-'+str(i),ring(35,35,30,[LAR,DARK,AZ][i],3)+label('3',35,55,54,WHITE,59),70,70)
 put('tres-'+str(i),1760,235+248*i,1,at('todos têm três',i*.28),P)
shot('bairro',1.13,1065,510,'cada caminho que',P,'detalhe')
gest(H,P,'apresentar',1.58)
def dedoem(x,y,t,u,n):add('detetive-dedo',x-52,y-5,1,t,u,n,frente=True,seca=True)
def seta(x,y,c,up=False):
 return g(b(1,1,56,56,12,c)+arc('M29 44V13M15 27L29 13L43 27' if up else 'M13 29H44M30 15L44 29L30 43',WHITE,7),x,y)
RX='#6d3bf5';BG='#f6f4ff';LI='#c7b6f7'
def mapa():
 a=rect(6,6,1140,540,28,BG,3)+label('só vale',115,54,30,NAVY,104)+seta(189,14,DARK)+seta(260,14,DARK,True)
 for i in range(3):a+=arc(f'M141 {118+i*150}h300M{141+150*i} 118v300',LI,10)
 for i in range(3):
  for j in range(3):a+=ring(141+i*150,418-j*150,36,WHITE,3)
 a+=label('partida',141,497,26,NAVY,128)+arc('M576 37V515',LI,3)
 return a+rect(608,23,250,92,22,WHITE,3)+label('passos',692,81,31,NAVY,139)+rect(880,28,240,84,22,WHITE,3)+label('Desfazer',1000,83,31,NAVY,221)
s('mapa-jogo',mapa(),1152,552)
s('lapis',ring(40,40,32,WHITE,6)+ob('M18 61L22 47L52 16L65 29L33 60Z',GOLD,4)+arc('M24 48L33 58',NAVY,4),80,80)
s('alvo',ob('M35 5L44 25L66 27L50 42L55 64L35 52L15 64L20 42L4 27L26 25Z',GOLD,3),70,70)
s('vizinho',f'<circle cx="42" cy="42" r="37" fill="none" stroke="{GOLD}" stroke-width="7"/>',84,84)
def cartaz(t):return label(t,242,35,32,NAVY,475)
s('titulo-galeria',cartaz('galeria'),484,50)
s('titulo-feitos',cartaz('caminhos feitos'),484,50)
s('vaga',rect(6,6,144,105,21,WHITE,4)+label('?',78,81,62,LI,61),156,116)
s('pergunta',cartaz('Quantos passos?')+''.join(rect(9+159*j,65,138,110,24,WHITE,4)+label(str(3+j),77+159*j,147,67,NAVY,101) for j in range(3)),484,185)
def jogo(n,x,y,t,u,k=None,**opts):put(n,x+384,y+255,1,t,u,k,seca=True,**opts)
jogo('mapa-jogo',0,0,A,E)
shot('mapa-jogo',1.47,956,535,A,E,'detalhe')
jogo('titulo-feitos',607,122,A,Z2)
jogo('titulo-galeria',607,122,Z2,E)
for i in range(6):jogo('vaga',616+166*(i%3),168+128*(i//3),A if i<2 else Z2,E,'vazia-'+str(i))
jogo('alvo',406,83,A,E)
jogo('vizinho',249,376,A,at('lápis anda',.25),'viz-direita',pulsar=['vizinho à direita'])
jogo('vizinho',99,226,A,at('lápis anda',.25),'viz-cima',pulsar=['ou acima'])
dedoem(525,679,'veja onde está','toque no ponto','aqui-lapis')
dedoem(675,681,'ponto vizinho','ou acima','aqui-direita')
dedoem(525,523,'ou acima','o lápis anda','aqui-cima')
steps=['lápis anda','continue assim',at('continue assim',.72),at('continue assim',1.38)]
def percurso(pts,tempos,u):
 for j,(t,(x,y),(m,n)) in enumerate(zip(tempos,pts,pts[1:])):
  nome='passada-'+str(j)
  dx=abs(x-m);dy=abs(y-n)
  a=arc(f'M40 {40+dy}L{40+dx} 40',RX,15)+d(40,40+dy,36,RX)+d(40+dx,40,36,RX)
  a+=g(d(23,23,23,NAVY)+label(str(j+1),23,36,34,WHITE,38),17+dx/2+(35 if dy else 0),17+dy/2-(35 if dx else 0))
  s(nome,g(a,0,22),dx+102,dy+110)
  jogo(nome,x-40,n-62,t,u)
pts=[(141,418),(141,268),(291,268),(441,268),(441,118)]
N='e faça outro'
percurso(pts,steps,N)
jogo('lapis',101,378,A,at('continue assim',1.71),'movendo',mover=[move(t,344+x,215+y,.32)for t,(x,y)in zip(steps,pts[1:])])
jogo('alvo',406,83,at('continue assim',1.69),N,'estrela-acesa')
jogo('pergunta',610,304,at('continue assim',1.8),N)
for j,(t,u)in enumerate(zip([A]+steps+[N],steps+[N,E])):
 s('conta-'+str(j),label(['0','1','2','3','?','0'][j],45,56,54,RX,85),90,77)
 jogo('conta-'+str(j),760,31,t,u)
jogo('lapis',101,378,N,E,'reinicio')
s('rota-a',mini('URRU',RX),156,116)
s('rota-b',mini('RRUU',LAR),156,116)
jogo('rota-a',616,168,N,Z2,'guardada')
jogo('rota-a',616,168,'cada caminho novo',E,'primeira',pulsar=['se repetir'])
jogo('rota-b',782,168,'mude a hora',E,'segunda')
# Planta do jogo. Mesmas posições das duas árvores, mesas, bebedouro e portões.
def portao(c):
 return arc('M8 16V65M72 16V65',NAVY,9)+arc('M20 40H58M43 25L58 40L43 55',c,8)
def escola():
 a=rect(8,8,630,450,9,'#ecfccb',7)
 for i in range(1,7):a+=arc(f'M{8+90*i} 10v446','#acd773',2)
 for i in range(1,5):a+=arc(f'M10 {8+90*i}h626','#acd773',2)
 a+=b(10,370,86,86,4,'#fdba74')+g(portao(DARK),13,373)+g(portao(RED),553,13)
 a+=g(rect(10,9,60,61,9,'#e2e8f0',4)+ob('M40 18Q73 57 40 60Q7 57 40 18Z',SKY,3),283,193)
 for x,y in [(103,193),(283,283)]:a+=g(ring(24,38,18,MINT,3)+ring(53,40,19,MINT,3)+d(40,23,20,MINT)+d(40,56,18,MINT)+d(40,40,9,'#904623'),x,y)
 for x,y in [(193,13),(463,103)]:a+=g(rect(11,17,58,46,6,'#dfac77',4)+ring(40,40,10,WHITE,3),x,y)
 return a
s('escola',escola(),646,466)
s('botao',rect(6,7,354,86,26,DARK,4)+arc('M34 48L48 62L76 32',WHITE,8)+label('Conferir',211,69,49,WHITE,233),367,101)
s('foco',f'<circle cx="51" cy="51" r="46" fill="none" stroke="{ORANGE}" stroke-width="8"/>',102,102)
s('piso',b(1,1,86,86,4,'#fdba74'),88,88)
put('escola',637,187,1,E,None,seca=True)
put('botao',778,755,1,E,None,seca=True)
shot('escola',1.36,960,529,E,None,'detalhe')
for j,(x,y,t,u) in enumerate([(0,4,'comece na seta','toque num quadradinho'),(3,2,'passe pelo bebedouro','e siga até'),(6,0,'e siga até','desvie das')]):
 put('foco',639+90*x,189+90*y,1,t,u,'guia-'+str(j))
for j in range(2):
 t=at('toque num quadradinho',.72+j*.71)
 dedoem(783+90*j,606,at('toque num quadradinho',.23+j*.71),t,'piso-'+str(j))
 put('piso',736+j*90,556,1,t,None,'marca-'+str(j))
dedoem(1095,784,'toque em conferir',None,'conferir')
finish('ideia-1',[('meio-1','Debinha descobre o caminho que sobe no meio.'),('arquivo-2','A galeria guarda cada rota.'),('movendo','O lápis vai de um ponto ao vizinho.'),('pergunta','Contar os riscos.'),('escola','Da seta verde até a gota e depois até a seta vermelha.'),('conferir','Conferir a rota no fim.')])
# A contagem enganosa marca os pontos. A segunda marca os intervalos.
r=inicia([act(H,218,145,1.11),act(D,1666,195,1.1)])
# O riso de transição começa no meio do silêncio de resposta.
r['tratamentoVoz']=dict(sha256='373cc7bf4ac6a0bdfbb36ac454bc8fa11d88638236d86c5b9d6f4f0d94ded2f0',silenciar=[[13.19,13.92]])
r['dialogos']=[dict(ator=D,fala='Um, dois, três, quatro, cinco: cinco passos!',tomada='fala-dede-exp-mat-10')]
U='um dois três';Q='o dedé contou';C='ele contou as';T='um passo é';P='conte em voz';F='quatro riscos'
pontos=[(660,764),(960,764),(960,504),(1260,504),(1260,244)]
folha=rect(11,11,954,746,44,CREAM)+rect(36,31,904,706,32,WHITE,3)
for x in [188,488,788]:
 for y in [124,384,644]:folha+=d(x,y,14,LI)
trilha=arc('M188 644H488V384H788V124',AZ,22)
for x,y in pontos:trilha+=ring(x-472,y-120,32,WHITE,6)
s('folha',folha+trilha,976,768)
s('inicio',f'<circle cx="50" cy="50" r="45" fill="none" stroke="{ORANGE}" stroke-width="8"/>',100,100)
put('folha',472,120,1,None,None)
gest(H,'desenhou','apresentar',1.84,alvo='folha')
gest(D,at(U),'apresentar',4.36,alvo='folha')
gest(D,Q,'pensar',2.25)
gest(H,Q,'e-agora',2.23)
for i,((x,y),t)in enumerate(zip(pontos,[U,'dois três','três quatro','quatro cinco','cinco cinco'])):
 n='bolinha-'+str(i)
 s(n,ring(40,40,36,GOLD,5)+label(str(i+1),40,60,56,NAVY,60),80,80)
 put(n,x-40,y-40,1,at(t),T,seca=True)
 dedoem(x,y+26,at(t),at(['dois três','três quatro','quatro cinco','cinco cinco',Q][i]),'conta-ponto-'+str(i))
put('inicio',610,714,1,'até a bolinha',T)
shot('folha',1.29,960,515,C,'então num caminho','detalhe')
s('entre',arc('M14 20H220',GOLD,22),234,40)
put('entre',693,744,1,'o risco entre',at(U,0,2))
times=[at(t,0,2) for t in [U,'dois três','três quatro','quatro']]
espera=[at('caminho do dedé',.21+.64*i,fim=True)for i in range(4)]
for i,((x,y),(u,v))in enumerate(zip(pontos,pontos[1:])):
 n='risco-'+str(i)
 h=y==v
 a=arc('M52 107H262' if h else 'M20 55V225',DARK,24)
 a+=ring(157 if h else 86,49 if h else 140,43,DARK,4)+label(str(i+1),157 if h else 86,74 if h else 165,66,WHITE,75)
 s(n,a,314 if h else 140,130 if h else 280)
 for j,t in enumerate([times[i],espera[i]]):
  put(n,x-(7 if h else 20),v-(107 if h else 10),1,t,P if not j else None,n+'-volta-'+str(j),seca=True,**(dict(junto=True)if j else {}))
gest(H,P,'escuta',4.9,junto=True)
gest(D,espera[0],'apresentar',2.8,alvo='folha',junto=True)
add('detetive-dedo',608,759,1,espera[0],at(F,.22),'segue-riscos',frente=True,junto=True,seca=True,mover=[move(t,x-52,y-5,.55)for t,(x,y)in zip(espera,pontos[1:])])
gest(D,at(F,.29),'comemorar',1.52)
finish('conferir',[('bolinha-4','Dedé conta cinco pontos.'),('inicio','O ponto de partida também entrou na conta.'),('risco-3-volta-0','Helena conta quatro intervalos.'),('segue-riscos','A mão percorre os quatro passos com a criança.')])
