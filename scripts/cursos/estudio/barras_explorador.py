"""Detetives dos números e das formas. O pedaço que falta."""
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
def s(n,a,w=120,h=120):save('detetive-'+n,a,w,h)
def put(n,x,y,k,de,ate,key=None,**opts):add('detetive-'+n,x,y,k,de,ate,key or n,**opts)
def finish(parte,events):
 c.r['situacoes']=[dict(acao=t,ilustracao=k) for k,t in events]
 salvar_json(DEST/f'video-4-{parte}.json',c.r)

def inicia(atores):
 c.r=start(atores)
 return c.r

LAR='#ffb27a'; AZ='#7fb0ff'; VER='#8ee0b4'; ROX='#d8c8ff'
def barra(n,cor,u=100,valor='',grade=True):
 w=u*n
 a=rect(4,5,w-8,106,14,cor,4)+b(11,12,w-22,7,4,WHITE)
 if grade:a+=''.join(arc(f'M{i*u} 14V103',NAVY,3)for i in range(1,n))
 if valor:a+=b(w/2-36,24,72,68,19,WHITE)+label(valor,w/2,79,59,NAVY)
 return a
for n,cor in [(9,LAR),(6,AZ),(3,VER),(1,VER)]:s('adesivos-'+str(n),barra(n,cor),100*n,116)
s('vazio',rect(4,5,292,106,14,WHITE,3)+''.join(arc(f'M{x} 12v14m0 11v14m0 11v14m0 11v14',RED,5)for x in [100,200]),300,116)
s('nivel-jogo',rect(8,7,656,425,58,NAVY)+rect(33,34,606,303,20,'#c4ecff')+cloud(70,71,.78)+cloud(404,55,1.1)+tree(486,93,.95)+flower(130,218,.7)+b(38,236,596,96,12,MINT)+arc('M83 385h60m-30 -30v60',SKY,18)+d(530,392,16,RED)+d(580,371,16,GOLD)+rect(84,261,501,49,14,WHITE,4),674,443)
s('progresso',b(2,3,321,35,10,DARK)+b(8,7,310,7,4,MINT),326,40)
s('album',rect(10,23,947,423,35,BLUE)+rect(22,10,453,414,18,CREAM)+rect(485,10,454,414,18,CREAM)+''.join(arc(f'M450 {y}h60',NAVY,22)+arc(f'M450 {y-2}h60',SKY,11) for y in range(70,401,77))+''.join(rect(54+131*(i%3),47+180*(i//3),117,159,18,WHITE,3)for i in range(6)),964,456)
s('tracado',arc('M10 12h75',DARK,15),96,25)
r=inicia([act(H,205,145,1.13),act(B,1627,193,1.12)])
A=at('Vamos desenhar',.22); E='Embaixo uma barra'; Q='quantos adesivos'; G='É como a barrinha'; F='Passe o dedo'; R='É o pedacinho'
put('album',468,262,1,None,A)
for i in range(9):
 x=531+131*(i%3);y=322+180*(i//3)
 put('figura-'+str(i%5),x if i<6 else x+463,y if i<6 else 420,1,'ganhou nove',A,'folha-'+str(i),**(dict(pulsar=[at('já colou',.12)])if i<6 else {}))
gest(H,.36,'apresentar',2.7,alvo='album')
gest(H,Q,'escuta',4.1,junto=True)
gest(B,Q,'pensar',3.84,junto=True)
put('adesivos-9',510,272,1,A,G,'todas')
for i in range(9):
 put('figura-'+str(i%5),534+100*i,296,.52,'em cima uma barra',G,'cima-'+str(i))
put('adesivos-6',510,524,1,E,G,'coladas')
for i in range(6):
 put('figura-'+str(i%5),534+100*i,548,.52,E,G,'baixo-'+str(i))
put('vazio',1110,524,1,'começando',at('sete',-.08),'faltam',pulsar=['Repare no pedaço'])
for i,w in enumerate(['sete','oito','nove faltam']):
 put('adesivos-1',1110+i*100,524,1,w,G,'nova-'+str(i),seca=True)
 put('figura-'+str((6+i)%5),1134+100*i,548,.52,w,G,'sorriso-'+str(i))
 snd(w,v=.09)
put('cubos-3',1190,667,1,'faltam três',G,'tres')
shot('todas',1.52,961,491,A,G,'detalhe')
put('nivel-jogo',608,237,1.1,G,F)
put('progresso',710,533,1.1,'carregar',F)
shot('nivel-jogo',1.67,976,478,G,F,'detalhe')
for n,x,y in [(9,510,292),(6,510,509),(3,1110,509)]:put('adesivos-'+str(n),x,y,1,F,None,'volta-'+str(n),seca=True)
def junto(t):return at('que faltava',t,fim=True)
for i in range(3):
 t=junto(.18+.74*i)
 key='seguir-'+str(i)
 put('tracado',1112+100*i,647,1,t,None,key,junto=True)
 if i<2:r['gestos'].append(dict(ator=B,em=t,pose='apresentar',alvo=key,junto=True))
 else:gest(B,t,'apresentar',.82,alvo=key,junto=True)
put('dedo',1061,672,.9,F,R,'guia',junto=True,mover=[move(junto(.13),1358,672,2.24)])
gest(H,F,'escuta',4.9,junto=True)
put('cubos-3',1184,708,1,R,None,'diferenca')
finish('ideia',[('album','A Debinha tem seis adesivos colados e três avulsos.'),('todas','Nove adesivos alinhados com os seis que já foram colados.'),('faltam','Três adesivos preenchem as casas durante a contagem.'),('nivel-jogo','A barrinha de progresso também mostra quanto falta.'),('guia','Acompanhar com a Debinha o pedaço de três.')])


# Bolinhas de vidro com um veio colorido. Os dois potes começam fechados.
def bola(x,y,k=1):
 return g(ring(42,42,37,SKY,4)+p('M8 44Q30 11 66 22Q33 23 23 70Q11 61 8 44',BLUE)+p('M20 71Q40 74 74 34Q61 90 20 71',DARK)+d(30,19,7,WHITE)+d(21,31,4,WHITE),x,y,k)
s('gude',bola(0,0),84,84)
s('pote-fechado',rect(19,47,242,272,59,'#ffdb9c')+rect(35,16,211,64,19,ORANGE)+''.join(arc(f'M{x} 34v27',CREAM,6)for x in range(54,241,24))+b(38,119,207,147,26,WHITE)+label('?',140,233,112,NAVY)+arc('M42 124q0 -20 22 -20',WHITE,9),280,334)
for n,cor in [(13,LAR),(10,LAR),(5,ROX),(5,VER),(3,AZ),(2,VER),(3,VER),(4,VER),(8,LAR),(5,AZ),(4,ROX),(12,LAR),(4,AZ)]:
 val='?'if cor==ROX else str(n)
 s('trilho-'+str(n)+cor[1:],barra(n,cor,80,val,cor!=ROX),n*80,116)
def tr(n,cor,*a,**kw):put('trilho-'+str(n)+cor[1:],*a,**kw)
r=inicia([act(H,211,152,1.11),act(D,1686,209,1.07)])
A='O Dedé tem';Q='quantas bolinhas'; F=at('No desenho',.24);E='Embaixo um pedaço';T='Primeiro eu tiro';X='Sobram dez'; C='para conferir';V='Agora é a sua vez';U='Qual peça completa';K=at('Toque na barra azul',.26); J='No outro desafio';W='toque na peça azul';P='quanto vale cada'
put('adesivos-9',500,269,1,None,A,'lembranca-nove')
put('adesivos-6',500,466,1,None,A,'lembranca-seis')
put('vazio',1100,466,1,'mostram',A,'falta')
gest(H,.2,'apresentar',2.2)
for i in range(2):put('pote-fechado',458+i*347,295,1,A,F,'vidro-'+str(i),pulsar=['mesma quantidade'])
for i in range(3):put('gude',1135+98*i,541,1.03,'mais três bolinhas',F,'solta-'+str(i))
gest(D,'dois potes com','mostrar-dois',2.39)
gest(H,Q,'escuta',4.2,junto=True)
gest(D,Q,'pensar',4.12,junto=True)
s('total-treze',rect(5,5,169,122,17,WHITE,4)+label('13',90,100,96,NAVY),180,133)
put('total-treze',873,681,.97,'são treze',F,'total')
tr(13,LAR,440,211,1,F,X,'inteira',seca=True)
for i in range(13):
 inicio='barra grande'
 p1=i<10
 put('gude',452+80*i,127,.68,inicio,V,'bola-'+str(i),mover=([move('cinco e cinco' if i<5 else 'cinco cada pote',452+80*i,568,.6,18)] if p1 else [move(T,452+80*i,677,.81,0),move(C,452+80*i,568,.6,5)]))
for i,w in enumerate(['cinco e cinco','cinco cada pote']):
 tr(5,ROX,440+400*i,428,1,E,w,'pergunta-'+str(i),seca=True)
 tr(5,VER,440+400*i,428,1,w,V,'contada-'+str(i),seca=True,pulsar=['conferir cinco' if i==0 else 'mais cinco mais'])
 snd(w,v=.11)
tr(3,AZ,1240,428,1,'pedaço pequeno',V,'separadas',mover=[move(T,1240,756,.81),move(C,1240,428,.6)])
tr(10,LAR,440,211,1,X,C,'restantes',seca=True)
tr(13,LAR,440,211,1,C,V,'confere',seca=True,pulsar=['dá treze'])
shot('inteira',1.16,960,485,F,X,'detalhe')
shot('restantes',1.18,960,483,X,C,'detalhe')
gest(D,'dá treze','apresentar',1.27)
# O jogo revela uma decisão por vez. Encaixar o cinco libera as barras verdes.
s('mesa-trilho',rect(6,6,1128,645,37,'#f3f7ff',4),1141,662)
s('espaco-trilho',rect(4,4,630,108,13,WHITE,3),640,116)
s('limite-trilho',''.join(arc(f'M8 {i}v12',NAVY,6)for i in range(5,321,24)),16,345)
put('mesa-trilho',386,164,1,V,None,'mesa',seca=True)
tr(8,LAR,613,216,1,V,J,'oito')
put('espaco-trilho',613,399,1,V,J)
put('limite-trilho',1248,196,1,V,J,'alinha-oito')
tr(5,AZ,613,605,1,V,J,'peca-cinco',mover=[move('azul de cinco',613,399,.68)])
gest(H,V,'apresentar',2.03,alvo='oito')
gest(H,U,'escuta',5,junto=True)
put('dedo',758,694,.92,K,'depois toque','toque-cinco',frente=True,mover=[move('azul de cinco',758,488,.68)])
for i,n in enumerate([2,3,4]):tr(n,VER,[540,746,1032][i],605,1,'depois toque',J,'opcao-'+str(n))
tr(12,LAR,473,216,1,J,'tirar as quatro','doze',seca=True)
tr(8,LAR,473,216,1,'tirar as quatro',None,'resto',seca=True)
for i in range(2):tr(4,ROX,473+i*320,399,1,J,None,'roxa-'+str(i),pulsar=[P])
tr(4,AZ,1113,399,1,J,None,'retira',mover=[move('para tirar',1139,601,.77)])
put('dedo',1212,484,.93,W,'tirar as quatro','toque-quatro',frente=True)
for i in [3,4,5]:put('cubos-'+str(i),501+(i-3)*199,606,.99,'quatro unidades',None,'escolha-'+str(i))
shot('mesa',1.37,955,516,K,None,'detalhe')
finish('ideia-1',[('vidro-0','Os potes têm a mesma quantidade de bolinhas.'),('inteira','A barra de treze representa toda a coleção.'),('separadas','Separar as soltas antes de repartir.'),('contada-0','Conferir os dois grupos de cinco e as três soltas.'),('peca-cinco','Tocar na barra azul para revelar as opções verdes.'),('retira','Separar o quatro e comparar os dois pedaços roxos.')])

# Duas quantidades diferentes. Os nomes ficam ao lado da barra correspondente em todos os planos.
s('caderno',rect(7,12,1108,532,35,'#768ce3')+rect(22,6,1078,510,27,CREAM)+''.join(ring(51+i*60,21,10,SKY,3) for i in range(18)),1123,557)
for nome,cor in [('Debinha','#ffe1ec'),('Dedé','#d5efff')]:
 s('nome-'+nome[:3].lower(),rect(5,5,231,92,19,cor,3)+label(nome,120,69,53,NAVY,212),242,104)
s('faixa-rosa',barra(5,'#ff9cba'),500,116)
s('faixa-azul',barra(5,AZ),500,116)
s('constelacao',''.join(g(ob('M0 -32L10 -11L34 -8L16 9L21 32L0 21L-21 32L-16 9L-34 -8L-10 -11Z',GOLD,3),50+100*i,58,.9)for i in range(5)),500,116)
A='Ele fez';Q='Esse desenho';F=at('Ainda não',.26);J='Então a barra';V='com um pedaço';K='de quem é';R=at('a da Debinha',.23)
r=inicia([act(H,212,144,1.14),act(B,1652,148,.93),act(D,1282,150,.96,None,A)])
put('caderno',382,253,1,A,None,'pagina',seca=True)
for i in range(3):put('figura-'+str(i+1),522+176*i,329,1.42,at('três figurinhas a mais que',-.18+.17*i),A,'a-mais-'+str(i))
gest(H,0.18,'apresentar',1.85)
for i,(n,cor) in enumerate([('deb','rosa'),('ded','azul')]):
 y=367+i*214
 put('nome-'+n,412,y+7,.96,A,None,'autor-'+n,seca=True)
 put('faixa-'+cor,655,y,1,A,None,'linha-'+n,seca=True)
 put('constelacao',655,y,1,'com estrelinhas',F,'estrelas-'+n)
shot('pagina',1.44,941,514,A,Q,'detalhe')
gest(H,Q,'escuta',3.72,junto=True)
gest(B,Q,'pensar',3.18,junto=True)
shot('pagina',1.45,941,514,F,K,'detalhe')
put('adesivos-3',1155,367,1,'fica mais comprida',None,'extensao',pulsar=['três a mais no fim'])
for i in range(3):put('figura-'+str(i+1),1174+100*i,385,.61,at(V,.24*i),None,'extra-'+str(i))
gest(H,K,'escuta',5.2,junto=True)
gest(B,R,'apresentar',1.06,alvo='extensao')
finish('conferir',[('a-mais-0','Debinha tem três figurinhas a mais.'),('pagina','Dedé desenha duas barras iguais.'),('estrelas-deb','Retirar o enfeite preserva os comprimentos.'),('extensao','As três figurinhas ampliam apenas a barra da Debinha.')])
