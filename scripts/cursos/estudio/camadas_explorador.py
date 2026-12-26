"""Detetives dos números e das formas. O que fica escondido em cada vista."""
import json
import re
import clube_explorador as c
from clube_explorador import (
 BASE,H,B,D,Z,NAVY,BLUE,SKY,MINT,DARK,CREAM,WHITE,GOLD,ORANGE,RED,
 g,d,b,rect,ring,ob,arc,p,label,save,spark,at,act,add,move,snd,
 start,gest,shot,intro,cloud,tree,flower,group
)
DEST=BASE/'art/aulas/receitas/matematica-olimpica-explorador'
DEST.mkdir(parents=True,exist_ok=True)
def s(n,a,w=120,h=120):save('detetive-'+n,a,w,h)
def put(n,x,y,k,de,ate,key=None,**opts):add('detetive-'+n,x,y,k,de,ate,key or n,**opts)
def finish(parte,events):
 c.r['situacoes']=[dict(acao=t,ilustracao=k) for k,t in events]
 (DEST/f'video-3-{parte}.json').write_text(json.dumps(c.r,ensure_ascii=False,indent=2)+'\n','utf8')

def inicia(atores):
 c.r=start(atores)
 return c.r

TOPO='#ffd666';FACE='#7fb0ff';LADO='#f8b4cf'
def malha(xs,ys,tom=TOPO,l=100):
 return ''.join(rect(4+l*i,4+l*j,l,l,2,tom,3) for j in range(ys) for i in range(xs))
def iso(nx,ny,nz=1,a=100,destaque=None):
 # Mesma projeção do painel x1-vistas, com a camada do fundo desenhada primeiro.
 dx=a*.866;dy=a*.5
 def pt(x,y,z):return f'{8+(ny+x-y)*dx:.2f} {8+(x+y)*dy+(nz-z)*a:.2f}'
 def lado(v,t):return ob('M'+'L'.join(pt(*u) for u in v)+'Z',t,4)
 out=''
 for z in range(nz):
  for y in range(ny):
   for x in range(nx):
    cor=(x,y,z)==destaque
    if z==nz-1:out+=lado([(x,y,z+1),(x+1,y,z+1),(x+1,y+1,z+1),(x,y+1,z+1)],MINT if cor else TOPO)
    if y==ny-1:out+=lado([(x,y+1,z),(x+1,y+1,z),(x+1,y+1,z+1),(x,y+1,z+1)],FACE)
    if x==nx-1:out+=lado([(x+1,y,z),(x+1,y+1,z),(x+1,y+1,z+1),(x+1,y,z+1)],LADO)
 return out
def placa(n,t=WHITE):
 return rect(6,6,141,108,23,t)+label(str(n),76,88,78,NAVY,125)
for v in range(1,13):s('cubos-'+str(v),placa(v),154,120)
s('muro',malha(3,1,FACE),308,108)
s('superior',malha(3,1),308,108)
s('nivel',iso(3,2),450,366)
s('duplo',iso(3,2,2),450,466)
for i,cor in enumerate([BLUE,MINT,RED]):
 pessoa=rect(21,107,155,133,42,cor)+rect(80,81,41,52,12,'#ef9961',4)+ring(100,66,55,NAVY)+d(100,78,49,'#ffc18d')+p('M51 71Q38 18 106 12Q159 12 153 70L127 35Q102 66 51 71',NAVY)+d(82,77,5,NAVY)+d(120,77,5,NAVY)+arc('M91 99Q101 108 111 99',NAVY,5)
 s('pessoa-'+str(i),pessoa,201,248)
T='De frente eu';Q='Será que';A='Vamos olhar';F='Uma fila de três';E='É como uma';L='de frente você';V='Agora o Dedé';K='Quantos bloquinhos o muro';P='Seis embaixo';Y='Mostre nos dedos';U='Duas camadas'
r=inicia([act(H,209,133,1.13),act(D,1662,170,1.12)])
gest(H,'montou um muro','apresentar',1.98)
put('muro',567,394,2.53,None,at(A,.23),'frente',pulsar=[at('vejo três')])
gest(H,Q,'escuta',2.91,junto=True)
gest(D,'muro só','pensar',2.74,junto=True)
put('superior',613,436,2.26,at(A,.26),E,'primeira',pulsar=[at(F)])
put('superior',613,210,2.26,'atrás da primeira',E,'fundo',pulsar=[at('outra de três')])
shot('primeira',1.45,960,476,'Olha só',E,'detalhe')
put('cubos-6',1325,394,.93,'Seis bloquinhos',E,'uma-camada')
for i in [2,1,0]:
 put('pessoa-'+str(i),860+(i-1)*305,343,1.19,at(E,(2-i)*.17),V,'fila-'+str(i),mover=[move(L,863,342,.79)]if i!=1 else [])
put('nivel',761,422,1,V,None,'baixo',pulsar=[])
put('nivel',761,158,1,'põe outra',None,'alto',mover=[move('igual em cima',761,322,.83),move(at(P,.41),761,122,.76)])
gest(H,K,'escuta',2.68,junto=True)
gest(D,K,'pensar',2.8,junto=True)
put('cubos-6',577,636,1,at(P,.34),Y,'valor-inferior')
put('cubos-6',577,258,1,'seis em cima',Y,'valor-superior')
put('cubos-12',1261,406,1.25,'cima doze',Y,'total')
gest(H,'quantas camadas','escuta',2.43,junto=True)
gest(D,at('quantas camadas o muro tem',.42,fim=True),'mostrar-dois',3.43,junto=True)
put('cubos-2',1296,422,1.02,at(U,.3),None,'dois-andares')
finish('ideia',[('frente','De frente, só se vê uma fila.'),('fundo','A vista superior revela outra fila de três.'),('fila-0','Vistos de frente, os colegas se escondem.'),('baixo','Juntar duas camadas de seis e separá-las para conferir.'),('dois-andares','Dedé mostra dois dedos com a criança.')])

# Uma mesma cor por face, inclusive ao trocar de vista no jogo.
for h in range(2,7):s('torre-'+str(h),malha(1,h,FACE),108,8+100*h)
s('tampa',malha(1,1),108,108)
s('tabua',rect(5,5,915,27,12,'#efa05d'),925,39)
s('vista-jogo',rect(8,8,1116,538,31,'#f2f6ff')+rect(24,22,653,503,28,WHITE,3),1132,555)
s('completo',iso(5,2,2,68),432,391)
s('cima',malha(5,2,TOPO),508,208)
s('parede',malha(5,2,FACE),508,208)
for n,t,cor in [('bloco','o bloco',WHITE),('colunas','as colunas',WHITE),('cima','de cima',TOPO),('frente','de frente',FACE),('lado','do lado',LADO)]:
 for marcado in [0,1]:
  s('botao-'+n+str(marcado),rect(4,4,194,73,18,BLUE if marcado else WHITE,3)+rect(16,28,24,24,6,cor,3)+label(t,117,51,32,WHITE if marcado else NAVY,139),204,82)
for n,t,opcoes in [('folha','uma camada?',[7,10,12]),('bloco','o bloco todo?',[10,14,20]),('torres','quantos cubinhos?',[3,6,15,18])]:
 k=.62 if len(opcoes)>3 else .81
 s('respostas-'+n,label(t,209,47,38,NAVY,410)+''.join(g(placa(num),6+i*170*k,77,k)for i,num in enumerate(opcoes)),427,186)
s('contada',''.join(ring(57,60+100*i,37,WHITE,3)+label(str(6-i),57,83+100*i,55,NAVY) for i in range(6)),114,606)
A='A Debinha fez';Q='Quantos bloquinhos tem';ZP='Daqui de cima';F='De frente a altura';M='Conto cada';V='Agora é a sua';K='Quantos cubinhos tem';Y='Toque em de cima';U='Depois toque';T='No desafio das torres'
r=inicia([act(H,203,144,1.13),act(B,1662,236,1.03,A,at(Q,.37)),act(Z,1670,220,.81,at('torres juntas',-.38),F)])
r['dialogos']=[dict(ator=Z,fala='Daqui de cima, as três torres parecem iguais!',tomada='fala-zappy-exp-mat-3')]
r['tratamentoVoz']=dict(sha256='e6c8dd4087542b07b42cadd660be4721a722a8030b81aeadd3d91616661658d1',tempos=[[17.02,17.02],[17.59,17.51],[17.62,17.91],[17.65,18.12],[18.27,18.22],[18.52,18.52]])
for i in range(2):put('nivel',688,473-272*i,1,None,A,'lembrar-'+str(i))
gest(H,.54,'apresentar',1.86)
for etapa,de,ate in [('inicial',A,at(ZP,.27)),('frontal',F,V)]:
 put('tabua',482,698,1,de,ate,'apoio-'+etapa)
 for i,h in enumerate([2,3,4]):
  x=587+i*292
  put('torre-'+str(h),x,696-118*h,1.18,(['uma de dois','uma de três','uma de quatro'][i] if de==A else F),ate,etapa+'-'+str(h),**(dict(pulsar=[at(['junto dois','mais três cinco','mais quatro nove'][i])]) if de==F else {}))
  if de==F: put('cubos-'+str(h),x,755,.88,['junto dois','mais três cinco','mais quatro nove'][i],V,'valor-torre-'+str(i))
  else:put('tampa',x,376,1.18,at(ZP,.27),F,'tampa-'+str(i))
gest(H,Q,'escuta',3.54,junto=True)
gest(H,'Olha só','apresentar',1.95)
shot('frontal-3',1.4,960,517,F,V,'detalhe')
for n,de,ate in [(5,'três cinco mais','mais quatro nove'),(9,'nove nove',V)]:
 put('cubos-'+str(n),857,168,1.04,de,ate,'soma-'+str(n),seca=True)
put('vista-jogo',386,188,1,V,None,'jogo',seca=True)
for j,(de,ate,marcado,escolhas) in enumerate([(V,at(Y,.65),'bloco','folha'),(at(Y,.65),at(U,.9),'cima','folha'),(at(U,.9),T,'frente','bloco'),(T,None,'frente','torres')]):
 for i,n in enumerate(['bloco','cima','frente','lado'] if j!=3 else ['colunas','cima','frente']):
  put('botao-'+n+str(int(marcado==n)),1085+215*(i%2),224+98*(i//2),1,de,ate,'vista-'+n+'-fase-'+str(j),seca=True)
 put('respostas-'+escolhas,1083,436,1,de,ate,'opcoes-'+str(j),seca=True)
 if j<3:put(['completo','cima','parede'][j],553 if j else 539,363 if j else 291,.76 if j else .87,de,ate,'figura-bloco-'+str(j),seca=True)
gest(H,V,'apresentar',1.47)
gest(H,K,'escuta',2.83,junto=True)
put('dedo',1343,264,.85,at(Y,.27),at(Y,1.33),'toque-cima')
put('dedo',1115,364,.85,at(U,.39),at(U,1.66),'toque-frente')
shot('jogo',1.5,954,471,at(Y,.27),None,'detalhe')
for i in range(3):put('torre-'+str(4+i),599+96*i,627-(4+i)*63,.63,T,None,'coluna-'+str(i))
put('dedo',614,611,.78,'toque em cada torre',None,'contar-torre')
for i in range(4):put('digito-'+str(i+1),604,564-63*i,.54,at('toque em cada torre',.16+.24*i),None,'contado-'+str(i))
finish('ideia-1',[('inicial-4','A Debinha apresenta três torres.'),('tampa-0','Zappy vê só as faces de cima.'),('frontal-3','A vista frontal revela três alturas.'),('jogo','Localizar e tocar os controles de vista.'),('coluna-0','Tocar na primeira coluna para contar.')])

# O cubo da última parte. Só o cubinho posterior do piso de baixo fica oculto.
s('piso',iso(2,2),363,316)
s('achado',iso(2,2,destaque=(0,0,0)),363,316)
s('seta-achado',ob('M8 8H70V33L122 33V8L188 68L122 128V104L70 104V129H8Z',GOLD),196,138)
Q='Será que são';L='Tem um bloquinho';C='Contando por';E='Então num bloco';X='Aponte na';F='Lá no fundo'
r=inicia([act(H,211,145,1.13),act(D,1643,180,1.07)])
r['dialogos']=[dict(ator=D,fala='Eu contei e deu sete bloquinhos!',tomada='fala-dede-exp-mat-3')]
r['tratamentoVoz']=dict(sha256='b8b0c79a3572cb5cf0198325aa1092b53dd8046948ecbf6a7c2f0d8e62de1927',tempos=[[5.83,5.83],[6.24,6.34],[6.27,6.82],[7.13,6.98],[7.38,7.31],[7.72,7.72],[8.28,8.25],[8.75,8.48],[9.17,9.26],[9.84,9.45],[9.92,9.75],[10.12,10.12]])
put('piso',733,471,1.27,None,None,'base')
put('piso',733,344,1.27,None,None,'cobertura',mover=[move(L,733,44,.84,0)])
put('cubos-7',1278,155,1.15,'deu sete','contou só','palpite')
gest(H,'montou um cubo','apresentar',1.7)
gest(H,Q,'escuta',3.1,junto=True)
gest(D,at(Q,.3),'pensar',2.64,junto=True)
put('achado',733,471,1.27,'lá atrás',C,'revelar')
for y,t in [(166,'quatro em cima'),(624,'quatro embaixo')]:put('cubos-4',524,y,1.06,t,E,'piso-'+str(y))
put('cubos-8',1287,415,1.41,'embaixo oito',E,'soma')
gest(H,E,'apresentar',1.72)
gest(H,'o lugar do bloquinho','escuta',3.4,junto=True)
gest(D,X,'pensar',2.76,junto=True)
put('achado',733,471,1.27,at(F,.28),None,'escondido',seca=True)
put('seta-achado',712,499,.85,at(F,.35),None,'onde')
finish('conferir',[('base','Contar os cubos visíveis pelo canto.'),('palpite','Dedé chega a sete e dá tempo de conferir.'),('cobertura','Levantar a parte de cima para ver a de baixo.'),('onde','Revelar o lugar do cubo escondido depois da participação.')])
