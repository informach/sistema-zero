"""Detetives dos números e das formas. Guardar tudo ou contar só os grupos completos."""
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
def s(n,a,w=120,h=120):save('detetive-guardar-'+n,a,w,h)
def put(n,x,y,k,de,ate,key=None,**opts):add('detetive-guardar-'+n,x,y,k,de,ate,key or n,**opts)
def finish(parte,events):
 c.r['situacoes']=[dict(acao=t,ilustracao=k) for k,t in events]
 salvar_json(DEST/f'video-15-{parte}.json',c.r)

def inicia(atores):
 c.r=start(atores)
 return c.r


def carro(cor):
 a=ob('M8 62Q8 44 25 40L38 16Q44 6 63 6H81Q96 6 104 20L117 39Q141 41 141 61V69Q141 78 128 78H20Q8 78 8 62Z',cor,5)
 a+=ob('M36 39L48 20Q52 16 59 16H65V39ZM74 16H82Q89 16 94 23L104 39H74Z','#b9eeff',4)
 a+=arc('M14 57H27M70 50H81',WHITE,5)+b(125,50,12,10,4,CREAM)+arc('M55 66H92',NAVY,4)
 for x in (37,111):a+=c.wheel(x,76,17)
 return a
def casa():
 a=rect(10,67,320,247,12,'#ecb778')+rect(23,91,294,210,8,'#354869')
 for y in (100,201):
  for x in (31,173):a+=b(x,y,136,93,10,'#d7e7f5')+b(x+6,y+6,124,81,6,'#f9fcff')
 a+=ob('M7 73L27 31L169 7L313 31L333 73Z',RED)+arc('M29 54L43 42L117 30','#ff9597',7)
 return a+rect(142,19,56,49,11,BLUE,4)+label('P',170,61,47,WHITE,46)
cores=[RED,GOLD,BLUE,MINT,'#b084ff',RED,'#53aad8',GOLD,MINT,'#ed83bb']
for i,cor in enumerate(cores):s('auto-'+str(i),carro(cor),150,98)
s('garagem',casa(),340,326)
s('tapete',rect(8,8,1088,196,66,'#405578')+arc('M32 107 H1071','#7790af',4)+''.join(b(j,18,37,5,2,WHITE)+b(j,187,37,5,2,WHITE) for j in range(58,1035,75)),1104,214)
def vaga(i):
 return 455+355*(i//4)+142*(i%2),315+101*((i%4)//2)
def cheio(j):
 return casa()+''.join(g(carro(cores[i]),36+142*(i%2),106+101*((i%4)//2),.84) for i in range(4*j,min(10,4*j+4)))
s('estacionados',''.join(g(cheio(i),355*i,0) for i in range(3)),1050,327)
A='o dedé a';B1='em cada garagem';C='de quantas';G='uma garagem cheia';K='duas guardam';J='pronto duas';P='olha só';S='sobraram dois';U='então são';V='repare na';M='mostre nos';F=at('três garagens a última',.23)
r=inicia([act(H,229,147,1.14),act(D,1651,210,1.1,A),act(Z,1651,266,.87,at(J,-.54),U)])

r['dialogos']=[dict(ator=Z,fala='Pronto! Duas garagens já dão, né?',tomada='fala-zappy-exp-mat-15',retiming=[[0,0],[.2,.2],[.51,.68],[.97,1.01],[1.82,2.01],[2.24,2.05],[2.28,2.26],[2.67,2.79],[3.04,3.04]])]
r['tratamentoVoz']=dict(sha256='b64e06e968202e0e78cedcfc6c1e16fc859acea0487b82effabc800406c2a24a',tempos=[[5.91,5.91],[6.36,6.35],[6.59,7.4],[6.75,7.54],[7.03,7.99],[8.02,8.02],[15.32,15.36],[16.02,15.73],[16.39,16.43],[17.75,17.78],[17.89,18.24],[18.02,18.72],[18.75,18.75],[28.49,28.59],[28.99,29.01],[29.16,29.44],[29.49,29.49],[37.88,37.89],[38.45,38.41],[39.16,39.43],[39.7,39.7]])
intro(A)
put('tapete',405,602,1,A,M)
for i,t in enumerate([B1,K,U]):put('garagem',419+i*355,209,1,t,M,'casa-'+str(i))
for i in range(10):
 x,y=vaga(i)
 t=[G,K,'e uma com'][i//4]
 put('auto-'+str(i),472+(i%5)*207,618+(i//5)*90,.84,A,M,'carro-'+str(i),mover=[move(at(t,.15+.19*(i%4)),x,y,.67,31)])
gest(D,'dez carrinhos','apresentar',2.22,alvo='tapete')
gest(H,C,'escuta',5.98,junto=True)
gest(D,C,'pensar',5.97,junto=True)
shot('tapete',1.28,960,480,G,at(J,-.58),'detalhe')
shot(H,1.07,960,513,at(J,-.58),U,'proximo',compor=[dict(ids=[D],ocultar=True,firme=True)])
s('sobra',arc('M10 6H338V112H10Z',GOLD,7),350,119)
put('sobra',1068,689,1,S,U)
shot('casa-2',1.37,962,509,U,V,'detalhe')
shot('casa-2',2.74,1298,372,V,M,'detalhe')
for i,(x,t,n) in enumerate([(589,'guarda quatro','4'),(772,'duas guardam','4 + 4 = 8')]):
 s('conta-'+str(i),rect(9,8,372 if i else 104,90,34,'#98edce',5)+label(n,195 if i else 61,79,68,NAVY,352),390 if i else 122,107)
 put('conta-'+str(i),x-(195 if i else 61),99,1,at(t,.47) if i else t,at('olha só',-.5) if i else K)
 snd(at(t,1.09) if i else t,'madeira',.11)
s('livre',arc('M5 5H129V85H5Z',MINT,6),136,93)
for i in range(2):
 put('livre',1161+142*i,410,1,at('vagas livres',.22*i),M,'lugar-'+str(i))
put('estacionados',430,319,1,M,None,'resumo')
gest(D,at('o dedé usou',.15,fim=True),'mostrar-tres',4.48,junto=True)
gest(H,M,'escuta',4.3,junto=True)
s('total',ring(70,70,61,GOLD)+label('3',70,104,92,NAVY,104),140,140)
put('total',891,661,1,F,None)
finish('ideia',[('tapete','Dez carrinhos no tapete.'),('casa-0','Quatro vagas por garagem.'),('conta-1','Duas garagens guardam oito.'),('carro-9','Dois ainda estão fora.'),('casa-2','A terceira garagem recebe o par.'),('total','Dedé conta nos dedos as três garagens usadas.')])
def selo(cor):
 a=ring(54,54,49,WHITE,4)+d(54,54,43,cor)+d(38,47,5,NAVY)+d(70,47,5,NAVY)
 a+=arc('M40 64Q54 81 68 64',NAVY,5)+arc('M18 49Q20 29 37 23',WHITE,4)
 return a
def carta():
 return ob('M9 132L163 16Q181 2 201 16L354 132V361H9Z',GOLD)+p('M13 134L182 286L350 134Z','#ef9942')+arc('M9 132L182 284L354 132M9 361L117 229M354 361L245 229','#c57236',5)+rect(39,106,284,238,19,CREAM,5)+''.join(d(110+i%2*141,168+114*(i//2),52,'#f4dab3')for i in range(4))
s('envelope',carta(),366,371)
for i,cor in enumerate(cores):s('adesivo-'+str(i),selo(cor),108,108)
s('dois-envelopes',''.join(g(carta()+''.join(g(selo(cores[j*4+i]),59+141*(i%2),117+114*(i//2),.95) for i in range(4)),401*j,0)for j in range(2)),767,371)
s('papel',rect(7,7,1086,179,32,'#faefd3')+b(408,2,271,24,7,'#ffc754'),1100,198)
A='vamos experimentar';E='um envelope para';Q='quantas amigas';P='quatro no primeiro';U='e quatro no';S='sobram dois';O='os dois que sobraram';K='com os carrinhos';F='com os adesivos';T='agora é a sua';J='na segunda rodada';L='esta caixa';R='ainda cabe';N='conte só as'
r=inicia([act(H,229,147,1.14),act(B,1652,215,1.1,A)])
r['tratamentoVoz']=dict(sha256='f5c1416ff7a51b13cb46eb032ecd5b51a77a11453aea93e6c5e0aaa014dfdbc3',tempos=[[52.45,52.45],[52.97,52.93],[53.46,53.31],[53.8,53.8],[54.71,54.67],[55.3,55.06],[55.8,55.8]])
put('estacionados',444,326,1,None,A,'lembranca')
s('ultima',arc('M8 8H352V330H8Z',BLUE,8),360,338)
put('ultima',1143,322,1,'dois ficaram','a gente usou')
gest(H,'a gente usou','apresentar',2.3)
put('papel',404,606,1,A,K)
for i,t in enumerate([E,U]):put('envelope',496+i*413,190,1,t,K,'carta-'+str(i))
for i in range(10):
 x=434+104*i
 if i<8:
  dest=555+413*(i//4)+141*(i%2)
  mov=move(at(P if i<4 else U,.12*(i%4)),dest,307+114*((i%4)//2),.67,53)
 else:mov=move(at(O,.1+(i-8)*.15),1305,383+(i-8)*137,.65,50)
 put('adesivo-'+str(i),x,647,.95,A,K,'selo-'+str(i),mover=[mov])
gest(B,'dez adesivos','apresentar',2,alvo='papel')
gest(H,Q,'escuta',4.9,junto=True)
gest(B,Q,'pensar',4.7,junto=True)
shot('papel',1.43,960,506,P,'por isso','detalhe')
s('par',arc('M8 11H232V138H8Z',BLUE,7),240,148)
put('par',1252,624,1,S,'por isso')
gest(B,'ficam com a debinha','apresentar',1.26,alvo='selo-9')
shot('as-tres',1.38,963,511,K,T,'detalhe')
put('estacionados',481,164,.9,K,T,'as-tres',seca=True)
put('dois-envelopes',586,470,.91,F,T,'os-dois')
for i in range(2):put('adesivo-'+str(i+8),1365,540+i*119,.92,F,T,'fora-'+str(i))
for i,n in enumerate([3,2]):
 s('numero-'+str(n),ring(60,60,51,GOLD)+label(str(n),60,87,79,NAVY,93),120,120)
 put('numero-'+str(n),343,261+332*i,1,[K,F][i],T)
def quadrado():
 return '<rect x="3" y="3" width="38" height="38" rx="9" fill="#ffc02e" stroke="#0f1a33" stroke-width="3"/>'+arc('M10 11H25',WHITE,4)
def caixa(n,q):
 cheia=n==q
 a=rect(6,11,170,120,20,'#93613d' if not cheia else DARK,4)+rect(6,5,170,120,20,'#f3d8a7' if q else '#fbeedd',4)
 if cheia:a+=b(6,5,170,120,18,'#f3d8a7')+arc('M9 27Q9 8 28 8H154Q173 8 173 27V103Q173 122 154 122H28Q9 122 9 103Z',DARK,5)
 for j in range(n):
  x=20+50*(j%3)+(25 if j>2 else 0)
  y=44 if n==3 else 17+52*(j//3)
  a+=g(quadrado(),x,y) if j<q else g(b(0,0,42,42,9,WHITE)+arc(''.join(f'M{v} 1h6 M{v} 41h6 M1 {v}v6 M41 {v}v6' for v in (6,18,30)),'#c69b60',3),x,y)
 return a+label('cheia' if cheia else f'{q} de {n}' if q else 'vazia',91,157,24,DARK if cheia else '#913d12',154)
def mesa():
 return rect(5,5,1141,541,24,'#fff9f1',4)+b(16,16,360,412,26,'#efd4a1')
s('jogo',mesa(),1152,552)
s('peca',quadrado(),46,46)
def caixa_xy(k):return 778+(k%4)*186,379+(k//4)*170
def dedo(id,x,y,t,u):
 add('detetive-dedo',x-52,y-5,1,t,u,id,frente=True,seca=True)
def cartas(pergunta,nums):
 a=''.join(label(t,136,46+i*34,34,'#862c12',252) for i,t in enumerate(pergunta))
 for j,v in enumerate(nums):a+=g(rect(4,4,126,104,30,WHITE,3)+label(str(v),68,78,66,NAVY,96),293+145*j,0)
 return a
s('pista',arc('M6 7H192V144H6Z',BLUE,7),200,152)
s('opcoes',arc('M6 7H463V134H6Z',BLUE,7),473,142)
s('lacuna',arc('M6 7H60V62H6Z',BLUE,7),68,70)
s('pergunta',arc('M6 7H290V121H6Z',BLUE,7),300,130)
put('jogo',384,360,1,T,None,seca=True)
shot('jogo',1.37,960,617,T,L,'detalhe')
def rodada(n,total,t,u,tempos):
 chave='cinco' if n==5 else 'tres'
 op='cartas-'+chave
 s(op,cartas(['Quantas caixas','você usou?'] if n==5 else ['Quantas caixas','ficaram cheias?'],[6,7,8] if n==5 else [2,5,6]),740,116)
 for q in (0,n,total%n):s(f'{chave}-caixa-{q}',caixa(n,q),184,164)
 put(op,705,775,1,tempos[-1],u,seca=True)
 for i,instante in enumerate([t]+tempos):
  resto=max(0,total-i*n)
  nt=f'{chave}-resto-{resto}'
  s(nt,label('peças: '+str(resto),98,39,33,'#913d12',181),202,53)
  put(nt,396,378,1,instante,tempos[i] if i<len(tempos) else u,seca=True)
 for i in range(total):
  put('peca',418+56*(i%6),430+56*(i//6),1,t,tempos[(total-1-i)//n],chave+'-solta-'+str(i),seca=True)
 for i in range(len(tempos)+1):
  x,y=caixa_xy(i)
  k=f'{chave}-vazia-{i}'
  put(chave+'-caixa-0',x,y,1,t,tempos[i] if i<len(tempos) else u,k,seca=True)
  if i<len(tempos):
   q=min(n,total-i*n)
   put(f'{chave}-caixa-{q}',x,y,1,tempos[i],u,f'{chave}-guardada-{i}',seca=True)
   base=tempos[i]
   delta=base['offset']
   dedo(f'{chave}-toque-{i}',x+91,y+47,at(base['fala'],delta-(1.34 if n==5 and i==0 else .26)),at(base['fala'],delta+.16))
rodada(5,31,T,J,[at('toque numa',1.43)]+[at('continue tocando',.2+.65*i) for i in range(6)])
rodada(3,17,J,None,[at('guarde todas',.05+.57*i) for i in range(6)])
put('opcoes',979,760,1,'aparecerem os cartões','conte até')
put('pista',1142,540,1,'conte até',J,'uma-so')
put('pergunta',690,767,1,'a pergunta mudou',L)
shot('tres-guardada-5',3.48,1056,621,L,N,'detalhe')
put('pista',956,540,1,L,N,'duas-pecas')
put('lacuna',1071,580,1,R,N)
shot('jogo',1.37,960,617,N,None,'detalhe')
put('opcoes',979,760,1,'toque no cartão',None,'escolha-final')
finish('aplicar',[('lembranca','Os carrinhos ocupam três garagens.'),('selo-7','Cada envelope leva quatro adesivos.'),('fora-1','Só dois envelopes completos.'),('cinco-toque-0','O toque enche a caixa e diminui o monte.'),('uma-so','A caixa que tem uma peça conta.'),('pergunta','Agora só as cheias.'),('lacuna','Ainda cabe uma peça.'),('escolha-final','Escolher entre os cartões sem antecipar a resposta.')])
