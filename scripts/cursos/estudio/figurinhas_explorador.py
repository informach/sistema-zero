"""Detetives dos números e das formas. A mesa de figurinhas."""
import json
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
 (DEST/f'video-1-{parte}.json').write_text(json.dumps(c.r,ensure_ascii=False,indent=2)+'\n','utf8')

def inicia(atores):
 c.r=start(atores)
 return c.r

def carta(i):
 cor=[MINT,ORANGE,BLUE,RED,'#904eda'][i%5]
 animal=ring(50,61,27,GOLD,3)+d(41,56,4,NAVY)+d(58,56,4,NAVY)+arc('M42 66Q50 76 58 66',NAVY,4)+spark(17,23,.4)+spark(81,38,.4,WHITE)
 return rect(5,5,90,118,12,WHITE,4)+b(11,11,78,106,9,cor)+animal+arc('M35 103H65',WHITE,6)
pack=rect(6,6,115,144,14,WHITE,4)+arc('M13 24H115V142M21 15H115V131',NAVY,3)+g(carta(0),2,22)+rect(3,71,120,19,6,GOLD,3)
s('pacote',pack,127,157)
for i in range(5):s('figura-'+str(i),carta(i),100,130)
s('caixa',rect(24,44,243,176,19,ORANGE)+rect(10,25,272,55,13,GOLD)+rect(81,103,132,87,14,WHITE,4)+label('100',147,166,59,NAVY),295,230)
s('lupa',arc('M145 147L206 209',NAVY,34)+arc('M145 147L206 209',GOLD,21)+ring(94,94,80,BLUE,9)+ring(94,94,65,'#c6f4ff',5)+arc('M47 84Q52 57 80 49',WHITE,12),230,230)
s('mesa',rect(8,8,1064,616,48,'#ffc685')+rect(39,38,1001,550,37,CREAM,4),1080,636)
s('caminho',rect(8,8,266,212,23,'#99e7be')+arc('M35 180H133V95H238V53',WHITE,36)+ring(35,180,14,BLUE)+ring(235,55,18,RED)+tree(50,25,.52),288,230)
s('pecinhas',rect(8,103,114,113,9,GOLD)+ring(200,162,54,MINT)+ob('M6 93L64 10L125 93Z',RED),267,227)
s('fruta',ob('M101 63Q105 24 158 17Q154 65 101 63Z',MINT)+arc('M103 91L88 35',NAVY,12)+ob('M99 79C-2 26 -15 183 62 197Q82 201 99 188C164 240 224 98 166 74Q140 59 99 79Z',RED)+arc('M47 107L42 121',WHITE,10),200,214)
s('nota',rect(9,9,280,140,14,'#ffa78c')+ring(150,79,54,CREAM,4)+label('10',150,106,76,NAVY)+spark(49,79,.6,WHITE)+spark(247,79,.6,WHITE),300,160)
s('moeda',ring(50,50,43,GOLD,5)+ring(50,50,31,CREAM,3)+label('1',50,69,53,NAVY),100,100)
for i in [0,1,2,3,4,5,6,7,10,20,30,40,43,100,110,120,124]:
 s('valor-'+str(i),rect(7,8,200,121,24,WHITE)+label(str(i),107,104,98,NAVY,181),214,138)
A='Números e formas estão';ZP='Detetive de números';C='Você vai descobrir';V='Primeiro a gente';T='O Dedé coleciona';Q='Como dá para';M='O Dedé faz';U='prende cada';E='quando junta';F='eles cabem';J='Agora o Dedé';K='Quantas figurinhas';G='Vamos contar';P='Escrito com';R='É como dinheiro';Y='Mostre nos dedos'
r=inicia([act(H,230,142,1.14),act(Z,1615,222,.9,at(ZP,-.3),V),act(D,1660,220,1.07,T)])
r['dialogos']=[dict(ator=Z,fala='Detetive de números também usa lupa?',tomada='fala-zappy-exp-mat-1')]
r['tratamentoVoz']=dict(sha256='7a7a49dc9a3ed4d139296b07d1fab25cbb86c899376fdd5c859a5fc56fb6fbaf',tempos=[[10.62,10.62],[11.35,11.02],[11.54,11.46],[11.7,11.7]])
intro(A)
gest(H,.41,'aceno',1.9)
gest(H,A,'apresentar',2)
for n,x,y,k,u in [('figura-0',530,290,2.3,'nas figurinhas'),('pecinhas',803,307,1.2,'nos brinquedos'),('fruta',1170,296,1.33,'na feira')]:
 put(n,x,y,k,u,ZP,'inicio-'+n)
put('lupa',765,253,1.76,ZP,C,mover=[move('lupa da cabeça',510,163,.81,65)])
gest(H,'lupa da cabeça','pensar',1.7)
put('valor-4',510,382,1.2,C,V,'numero')
put('caminho',814,340,1,'achar caminhos',V)
put('pecinhas',1146,330,1,'montar formas',V)
shot(H,1.81,948,383,V,T,'medio-da-professora',compor=[dict(ids=[H],dx=722,dy=-27,escala=1)])
gest(H,'depois é você','apresentar',1.24)
gest(H,'Vamos começar','e-agora',1.02)
put('mesa',420,143,1,T,R)
for i in range(10):
 x=584+151*(i%5);y=247+201*(i//5)
 put('figura-'+str(i%5),x+[40,-29,20,-19,61][i%5],y+[63,-42,13,-44,4][i%5],1.16,at(T,.14*i),at('com um elástico',.21),'solta-'+str(i),mover=[move(at(M,.08*i),x,y,.49),move(at(U,.06*i),898+2*(9-i),362+3*i,.49,35)])
gest(D,'se perder','cara-curiosa',1.34)
gest(H,Q,'escuta',2.98,junto=True)
shot('mesa',1.53,960,468,M,J,'detalhe')
put('pacote',879,342,1.31,at('com um elástico',.18),E,'amarrado')
snd('com um elástico')
for i in range(10):
 put('pacote',530+177*(i%5),220+221*(i//5),1.11,at(E,.115*i),at(F,.64),'dezena-'+str(i),mover=[move(at(F,.018*i),895,374,.37,34)])
put('caixa',765,287,1.33,at(F,.47),J,'caixa-cheia')
snd('numa caixa')

put('caixa',505,257,1,J,R,'centena',pulsar=[at('maior cem',.49),at('conta caixas')])
for i,t in enumerate(['cento e dez','cento e vinte e mais']):
 put('pacote',825+146*i,298,1.04,at('caixa dois pacotes',.44+.4*i),R,'dupla-de-pacotes-'+str(i),pulsar=[at(t),at('dois conta',.54*i)])
for i in range(4):
 put('figura-'+str(i),1180+110*(i%2),239+139*(i//2),.92,at('quatro figurinhas',i*.2),R,'livre-'+str(i),pulsar=[at('as quatro soltas',i*.26),at('quatro conta',i*.18)])
gest(H,K,'escuta',2.3,junto=True);gest(D,at(K,.73),'pensar',2.8,junto=True)
shot('centena',1.47,960,456,G,R,'detalhe')
for n,a,z in [(100,at('maior cem',.58),'cento e dez'),(110,'cento e dez','cento e vinte e mais'),(120,'cento e vinte e mais','cento e vinte e quatro'),(124,'cento e vinte e quatro',P)]:
 put('valor-'+str(n),837,548,1.15,a,z,'total-'+str(n),seca=True)
for x,n,t in [(554,1,'conta caixas'),(862,2,'dois conta'),(1190,4,'quatro conta')]:
 put('valor-'+str(n),x,545,.92,P,R,'algarismo-'+str(n),pulsar=[at(t)])
put('nota',500,337,1.3,R,Y)
for i in range(10):put('moeda',962+92*(i%5),315+110*(i//5),.87,at('o mesmo que',.105*i),Y,'real-'+str(i))
gest(H,R,'apresentar',2)
for i in range(2):put('pacote',670+320*i,253,1.96,Y,None,'final-'+str(i))
gest(H,'quantos pacotes','escuta',2.83,junto=True)
gest(D,at('o Dedé tem',.32,2,True),'mostrar-dois',3.53,junto=True)
put('valor-20',836,632,1.16,'valem vinte',None)
finish('ideia',[('lupa','Zappy procura pistas nos objetos da sala.'),('amarrado','Dez figurinhas se juntam sob o elástico.'),('caixa-cheia','Dez pacotes formam uma centena.'),('centena','Acompanhar a contagem e ligar cada algarismo à sua coleção.'),('nota','Trocar dez reais por dez moedas de um real.'),('final-0','Dedé mostra com a criança quantos pacotes ficaram fora da caixa.')])

# O número mais alto. O quadro conserva a ordem e as cores do jogo.
def placa():
 return rect(6,6,100,100,7,'#ff9849',3)+''.join(arc(f'M{6+i*10} 6v100 M6 {6+i*10}h100',CREAM,1.8) for i in range(1,10))
barra=rect(5,6,23,100,4,BLUE,3)+''.join(arc(f'M5 {i*10+6}h23',SKY,2) for i in range(1,10))
cubo=rect(4,4,26,26,5,MINT,3)
s('placa',placa(),112,112);s('barra',barra,34,112);s('cubo',cubo,34,34)
for n in range(7):
 s('cartao-'+str(n),rect(8,8,115,115,19,WHITE)+label(str(n),65,101,94,NAVY),132,132)
s('lugar',rect(6,6,135,137,23,'#c4d9ff',4)+b(16,16,115,117,15,WHITE),148,149)
s('foco',rect(6,6,135,137,23,GOLD,4)+b(16,16,115,117,15,WHITE),148,149)
s('estrelinhas',spark(37,55,1.16)+spark(93,27,.78)+spark(144,52,.87),180,100)
s('dedo',ob('M23 52Q18 40 27 37Q33 34 44 46L44 12C44 1 60 1 60 12V34Q69 27 76 37Q84 32 91 42Q105 40 105 55V76Q105 88 95 99H59Q49 86 40 73Z',GOLD,5),118,105)
s('quadro',rect(10,10,1230,594,38,'#f0f6ff')+b(35,36,578,507,25,WHITE)+arc('M638 61V558',SKY,4),1250,630)
for i,(nome,obj) in enumerate([('centenas',g(placa(),57,10,.43)),('dezenas',g(barra,75,10,.43)),('unidades',g(cubo,66,18,.94))]):
 s('casa-'+str(i),b(4,3,163,103,14,WHITE)+obj+label(nome,84,93,32,NAVY,148),170,110)
A='A Debinha e o';T='Os dois tiraram';N='A Debinha montou';G='Ganhou o Dedé';E='A casa da esquerda';F='Por isso';V='Agora é a sua';J='Tem cinco';U='No outro desafio'
r=inicia([act(H,211,135,1.13),act(B,747,150,.97,A,F),act(D,1332,144,1,A,F)])
gest(H,.58,'apresentar',1.3)
put('pacote',511,291,1.8,None,A,'lembrar')
put('caixa',829,250,1.52,'enchem uma caixa',A)
s('tapete',rect(10,10,1112,292,48,'#ffc685')+rect(37,34,1058,240,37,CREAM,4),1132,312)
put('tapete',480,552,1,A,F,'tapete')
for i,n in enumerate([1,3,6]):
 put('cartao-'+str(n),620+252*i,303,1.39,at(T,.2*i),N,'comum-'+str(i),seca=True,pulsar=[at('um três e seis',.5*i)])
shot('comum-0',2.17,960,297,T,N,'detalhe')
for lado,nums,t in [('dela',[1,3,6],N),('dele',[6,3,1],'O Dedé montou')]:
 x=532 if lado=='dela' else 1125
 for i,n in enumerate(nums):
  put('lugar',x+148*i,631,.92,A,F,'lugar-'+lado+str(i))
  if not i:put('foco',x,631,.92,E,F,'realce-'+lado)
  put('cartao-'+str(n),x+7+148*i,639,.92,at(t,.32*i),F,lado+str(i),**({} if i else dict(pulsar=[at('Debinha pôs' if lado=='dela' else 'Dedé pôs')])))
for who in [D,B]:gest(who,'Quem ganhou','pensar',2.67,junto=True)
put('estrelinhas',1100,526,1,G,F)
for peca in r['pecas']:
 if peca['id'].startswith(('tapete','lugar-','realce-','dela','dele','estrelinhas')):peca['frente']=True
gest(D,at(G,.38),'bracos-abertos',1.84)
gest(H,E,'apresentar',2)
for i in range(3):put('foco' if not i else 'lugar',649+229*i,268,1.3,F,V,'pos-'+str(i))
put('cartao-6',1115,527,1.3,F,V,'maior',mover=[move('o cartão maior',659,278,.96,94)])
shot('pos-0',1.78,960,477,F,V,'detalhe')
snd(at('o cartão maior',.96))
gest(H,V,'apresentar',1.51)
for i,(n,k,a,y,v) in enumerate([('placa',1.68,'Cada placa',221,100),('barra',1.68,'cada barra',221,10),('cubo',1.62,'cada cubinho',304,1)]):
 x=633+i*330
 put(n,x-[94,29,28][i],y,k,at(V,.37*i),J,'regra-'+n,pulsar=[at(a)])
 put('valor-'+str(v),x-107,481,1,a,J,'vale-'+n)
put('quadro',396,141,1,J,None,'tabuleiro',seca=True)
for i in range(3):
 put('casa-'+str(i),1074+i*183,188,1,J,None)
 put('lugar',1085+i*183,332,1,J,None,'espaco-'+str(i))
 put('cartao-'+str([2,5,3][i]),1093+i*183,558,1,at('cartões dois',.43+i*.51),at('e depois na casa',.75) if i==1 else U,'escolha-'+str(i))
 put('cartao-'+str([4,0,5][i]),1093+i*183,558,1,U,None,'outra-'+str(i),seca=True)
for n,num,k,x,y,w,t in [('placa',5,.89,453,235,105,J),('barra',3,1,455,400,53,'três barras'),('cubo',2,1,455,588,54,'dois cubinhos')]:
 for i in range(num):put(n,x+w*i,y,k,at(t,.13*i),U,n+'-jogo-'+str(i))
gest(H,'Qual cartão','escuta',2.9,junto=True)
put('dedo',1271,642,1,'Toque num cartão',U,'toque',mover=[move('e depois na casa',1102,420,.64)])
put('foco',1085,332,1,at('e depois na casa',.63),U,'casa-exemplo')
put('cartao-5',1093,340,1,at('e depois na casa',.77),U,'exemplo')
shot('tabuleiro',1.41,1016,470,'Toque num cartão',None,'detalhe')

s('desafio',label('O maior número',243,84,55,NAVY,468)+label('Cada cartão uma vez',243,166,38,BLUE,450),490,202)
put('desafio',475,287,1,U,None)
finish('ideia-1',[('lembrar','Relembrar como agrupar dez figurinhas.'),('dela0','Comparar as mesmas cartas em ordens diferentes.'),('maior','Deslocar o seis para a casa das centenas.'),('regra-placa','Ligar cada peça a seu valor.'),('tabuleiro','Mostrar as casas vazias e os cartões nos dois desafios.')])

# Festa do Dedé. Todos os pacotes mostram dez balas contáveis.
def doce(cor):
 return ob('M5 5L35 20L65 5V43L35 29L5 43Z',cor,3)+ring(35,24,18,cor,3)+arc('M31 12L26 20',WHITE,4)
s('bala',doce(RED),70,48)
s('saquinho',rect(5,5,152,292,19,'#d3f3ff',4)+b(6,16,149,15,5,SKY)+''.join(g(doce([MINT,RED,ORANGE,BLUE,RED][i//2]),14+70*(i%2),42+49*(i//2),.93)for i in range(10)),164,304)
s('pensamento',rect(6,7,240,142,54,WHITE)+label('7 ?',124,114,100,NAVY)+ring(222,178,12,WHITE,4)+ring(244,208,8,WHITE,3),260,220)
s('festa',arc('M12 12Q452 185 902 12',NAVY,6)+''.join(ob(f'M{x-38} {y}l39 71 38 -71Z',[RED,GOLD,MINT,BLUE][i%4],4) for i,x in enumerate(range(72,897,110)) for y in [round(13+342*x*(905-x)/905**2)]),919,185)
A='quatro pacotes';BALA='três balas soltas';K='Quatro e três';Q='O que o Dedé';C='Ele juntou';T='Dez vinte';R='quarenta e três balas';E='Então antes';X='Explique em';F='Só nos pacotes'
r=inicia([act(H,222,124,1.14),act(D,1661,210,1.09)])
r['dialogos']=[dict(ator=D,fala='Quatro e três são sete: sete balas!',tomada='fala-dede-exp-mat-1',retiming=[[0,0],[.44,.47],[.74,.8],[.83,1.02],[.88,1.13],[1.07,1.22],[1.22,1.36],[1.30,1.46],[1.33,1.63],[1.36,1.94],[1.39,2.14],[1.41,2.19],[1.51,2.26],[2.29,2.29],[2.7,2.69],[2.97,2.85],[3.04,3.04]])]
r['tratamentoVoz']=dict(sha256='d76a8cfd594e57fcae6b555f50a8d1dfafc1cf5e6d3e24abe92fdbde6754ed16',tempos=[[10.48,10.48],[10.86,10.87],[11.05,11.11],[11.68,11.12],[11.76,11.51],[12.28,12.28],[30.55,30.55],[31.95,30.92],[32.01,31.19],[32.13,31.58],[32.17,31.89],[32.2,31.93],[32.24,32.19],[32.61,32.61]])
put('festa',507,48,.98,None,None)
put('mesa',424,245,1,None,None)
gest(H,'arrumar a festa','apresentar',1.82)
for i,t in enumerate([T,'vinte','trinta','quarenta e mais']):
 put('saquinho',510+177*i,315,1,at(A,i*.26),None,'saco-'+str(i),pulsar=[at('quatro conta pacotes',i*.28),at(t),at(F,i*.32)])
for i in range(3):put('bala',1267,334+98*i,1.55,at(BALA,i*.26),None,'doce-'+str(i),pulsar=[at('três conta',i*.3),at('quarenta e mais',.77+i*.24)])
put('pensamento',1273,48,.97,'são sete sete',at(C,.3),'palpite')
gest(H,Q,'escuta',2.33,junto=True)
gest(D,at(Q,.25),'pensar',2.6,junto=True)
gest(H,at(C,.36),'apresentar',1.8)
shot('saco-0',1.58,960,541,'quatro conta pacotes',E,'detalhe')
for i,(n,t,end) in enumerate([(10,T,'vinte'),(20,'vinte','trinta'),(30,'trinta','quarenta e mais'),(40,'quarenta e mais',R),(43,R,None)]):
 put('valor-'+str(n),846,657,1,t,end,'contagem-'+str(n),seca=True)
gest(H,'esse número','cara-curiosa',1.3)
gest(H,'por que não são','escuta',3.67,junto=True)
gest(D,at('não são sete',.4),'pensar',2.55,junto=True)
finish('conferir',[('saco-0','Distinguir pacotes de dez e balas soltas.'),('palpite','Dedé arrisca um palpite e espera a explicação.'),('contagem-43','Contar por dezenas e juntar as três unidades.')])
