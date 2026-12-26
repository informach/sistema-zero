"""Detetives dos números e das formas. A pesquisa de bichos e a banca do Dedé."""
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
 salvar_json(DEST/f'video-8-{parte}.json',c.r)

def inicia(atores):
 c.r=start(atores)
 return c.r

def bicho(i):
 if i==2:
  return ob('M35 50L7 23Q-2 49 7 79Z','#ff8959',4)+ob('M24 50Q54 -8 103 50Q54 108 24 50Z','#ffb335',4)+p('M41 44Q24 38 33 13L66 23Z',ORANGE)+arc('M55 30Q38 47 55 70',WHITE,9)+d(81,45,6,NAVY)+d(83,43,2,WHITE)
 if i==1:
  a=ob('M12 49L13 5L40 24Q55 21 69 24L96 5L97 49Q119 93 54 96Q-8 93 12 49Z','#fba856',4)+p('M18 16L31 28L18 33ZM91 16L78 28L91 33Z','#db6d5a')+arc('M44 28V38M55 27V42M66 28V38','#c6573f',5)+arc('M20 65L1 61M20 73L2 77M89 65L107 61M89 73L107 77',NAVY,3)
 else:
  a=ob('M18 32Q16 9 55 10Q93 10 92 32L96 59Q97 96 55 95Q11 96 14 58Z','#d98d55',4)+ob('M27 20Q-4 19 4 65Q17 77 27 20ZM83 20Q115 19 106 65Q93 77 83 20Z','#914331',4)+d(37,47,16,CREAM)+b(47,73,16,19,8,RED)
 return a+d(55,69,17,CREAM)+d(54,62,6,NAVY)+arc('M54 65Q51 79 41 72M54 65Q58 79 68 72',NAVY,3)+''.join(d(x,50,6,NAVY)+d(x+2,48,2,WHITE)for x in [35,74])
cores=['#ff9962','#ac89f6','#68d7d1']
nomes=['cachorro','gato','peixe']
s('pesquisa',rect(6,6,830,638,33,WHITE)+arc('M31 451H807',NAVY,5),844,652)
for i,n in enumerate(nomes):
 s('bicho-'+str(i),g(bicho(i),65,2)+label(n,119,153,46,NAVY,224),238,170)
 s('voto-'+str(i),rect(6,6,88,88,13,cores[i],4)+b(15,14,68,10,5,WHITE),100,100)
 s('votos-'+str(i),''.join(g(rect(6,6,88,88,13,cores[i],4)+b(15,14,68,10,5,WHITE),0,j*104)for j in range([4,2,1][i])),100,[412,204,100][i])
s('lupa-nome',arc('M10 12H213',ORANGE,13),224,24)
s('escolha-bicho',rect(8,8,853,344,55,WHITE)+''.join(g(bicho(i),65+270*i,87,1.71)for i in range(3))+label('?',438,317,71,NAVY,92)+spark(131,77)+spark(727,282,.9,MINT),870,360)
for i,t in enumerate(['4','4 + 2','4 + 2 = 6','6 + 1','6 + 1 = 7']):
 s('votos-conta-'+str(i),rect(5,5,488,90,31,CREAM,4)+label(t,249,76,70,NAVY,459),500,102)
for i in [7,8]:s('total-bichos-'+str(i),ring(75,75,68,GOLD,5)+label(str(i),75,110,99,NAVY,120),150,150)
def grafico(de,ate,etapas):
 put('pesquisa',535,242,1,de,ate,'grafico',seca=True)
 for i,n in enumerate(nomes):
  t=at(n) if etapas else de
  put('bicho-'+str(i),578+255*i,703,1,de,ate,n,**(dict(pulsar=[t])if etapas else {}))
  put('votos-'+str(i),648+255*i,689-[412,204,100][i],1,t,ate,'coluna-'+n,**(dict(pulsar=[['quatro mais','mais dois','mais um'][i]])if etapas else {}))
A='uma pesquisa';G='ela desenhou';C='primeiro eu leio';J='então junto';R='sete pessoas';P='aponte para'
r=inicia([act(H,229,144,1.14),act(B,1663,225,1.09,A)])
intro(A)
put('escolha-bicho',519,306,1,A,G,'preferido')
gest(B,'qual é o seu','pensar',2.57)
gest(H,'cada pessoa escolheu','apresentar',1.82,alvo='preferido')
grafico(G,None,True)
put('voto-0',648,589,1,G,at('cachorro'),'primeiro-voto',seca=True,pulsar=['uma pessoa'])
shot('grafico',1.42,956,555,G,J,'detalhe')
for i,t in enumerate(['leio o nome','para saber','cada barra conta']):
 put('lupa-nome',585+255*i,867,1,t,J,'nome-'+str(i))
for i,t in enumerate(['quatro mais','mais dois','seis mais','mais um','sete sete']):
 fim=['mais dois','seis mais','mais um','sete sete',P][i]
 put('votos-conta-'+str(i),706,107,1,t,fim,'calculo-'+str(i),seca=True)
gest(H,R,'apresentar',1.82,alvo='grafico')
s('seta-cao',ob('M190 22H64V5L8 43L64 82V64H190Z',GOLD,5),198,88)
put('seta-cao',765,320,1,at('ela conta',.55,2,True),None,'marca-cao',junto=True)
gest(B,at('ela conta',.14,2,True),'apresentar',3.32,junto=True,alvo='coluna-cachorro')
gest(H,P,'escuta',4.56,junto=True)
put('lupa-nome',585,867,1,at('a do cachorro',.3),None,'acerto')
finish('ideia',[('preferido','Uma escolha de animal por pessoa.'),('grafico','Debinha conta os votos usando um quadradinho por pessoa.'),('calculo-4','Os dois primeiros grupos têm seis votos. Com o voto do peixe são sete.'),('coluna-cachorro','Debinha aponta para a barra mais alta.')])

# Com a chegada da vovó, uma pessoa a mais no gráfico de votos.
pele='#edab7b'
cabelo='#d1d2e5'
avo=ring(140,141,131,'#ffe898')+ring(141,51,39,cabelo,4)+ring(140,141,97,cabelo,5)+ob('M69 142Q106 143 135 85Q156 126 210 141Q211 228 139 231Q68 228 69 142Z',pele,4)+ob('M70 249Q94 222 113 222Q141 260 166 222Q187 227 208 249Q140 290 70 249Z','#b375cd',4)
avo+=arc('M75 153H207',NAVY,6)+''.join(ring(x,154,25,CREAM,4)+arc(f'M{x-10} 156q10 -15 20 0',NAVY,5)for x in [108,172])+arc('M125 195Q139 210 154 195','#9e4439',6)+d(71,183,8,WHITE)+d(209,183,8,WHITE)
s('avo',avo+g(bicho(1),181,171,1.3),332,315)

frutas=['maçã','banana','uva']
cor=['#e23b3b','#ffd23f','#7d3cc8']
def fruta(i):
 if i==0:return ob('M50 25C4 -6 -10 83 37 92L50 89C93 112 113 0 50 25Z','#ed414f',4)+arc('M50 25Q49 9 57 5','#754421',7)+p('M56 20Q64 -2 85 8Q76 27 56 20',DARK)+arc('M25 40L23 49','#ffe5d3',7)
 if i==1:return ob('M13 20Q9 76 84 90Q96 91 92 78Q47 66 35 19L30 9L19 7Z',GOLD,4)+arc('M22 26Q31 66 79 81','#fff2a0',7)+arc('M22 7L19 15','#794622',10)
 return arc('M45 27L60 6',DARK,7)+p('M52 24Q68 1 87 14Q84 33 52 24',MINT)+''.join(ring(x,y,14,'#8e54dc',3)+d(x-6,y-5,4,'#d5a9ff')for x,y in [(36,29),(64,29),(22,51),(50,51),(78,51),(38,73),(64,73),(51,86)])
def tela():
 a=rect(6,6,1140,540,31,'#e9faf1',4)+rect(420,18,458,514,26,WHITE,3)
 for j in range(8):
  y=476-j*52
  a+=arc(f'M486 {y}H861','#bbd2cf',3)+label(str(j),466,y+8,24,NAVY,31)
 for i in range(3):
  y=34+i*110
  a+=rect(28,y,376,100,22,WHITE,3)+g(fruta(i),42,y+17,.66)+label(frutas[i],160,y+63,29,NAVY,102)+g(fruta(i),544+i*116,482,.39)
 return a+rect(28,372,376,160,22,WHITE,3)
s('tela-frutas',tela(),1152,552)
for i,q in enumerate([5,3,3]):
 for k in range(q,q+(3 if i==1 else 1)):
  s(f'fruta-{i}-{k}',rect(4,4,88,k*52-8,11,cor[i],3),96,k*52)
for i in [3,4,5]:s(f'fruta-num-{i}',label(str(i),38,60,61,NAVY,67),76,78)
def soma(txt,v='?',nome='total'):
 return label(nome,109,41,28,DARK,192)+(label(txt,131,110,39,NAVY,226) if txt else '')+label(v,303,112,68,NAVY,102)
for i,t in enumerate(['','5 =','5 + 3 =','5 + 3 + 3 =','5 + 5 + 3 =']):s('soma-feira-'+str(i),soma(t,nome='total agora' if i==4 else 'total'),364,151)
s('soma-antes',soma('5 + 3 + 3 =','11','total antes'),364,151)
s('mais-fruta',b(0,0,86,72,17,'#008364')+label('+1',43,50,41,WHITE,72),86,72)
s('visto-fruta',d(29,29,28,DARK)+arc('M14 29l9 10L44 18',WHITE,7),58,58)
for n in [1,2]:s('recebe-'+str(n),rect(6,6,222,239,22,WHITE,4)+label('chegaram' if n==2 else 'falta',117,51,30,NAVY,185)+label(str(n),117,106,54,DARK,94)+''.join(g(fruta(1),116-n*48+i*96,116,.94)for i in range(n)),234,256)
for j,t in enumerate([[8,11,13],[11,13,15]]):
 s('respostas-'+str(j),label(['Qual é o total?','E o total agora?'][j],118,59,31,DARK,224)+''.join(rect(18,92+i*122,196,99,22,WHITE,4)+label(str(k),116,163+i*122,61,NAVY,170)for i,k in enumerate(t)),236,467)
V='a vovó chegou';Q='qual barra';A='só a barra';M='agora é a sua vez';J=at('toque em cada barra',.26);N='na outra rodada';E='na tabela';F='confira a barra'
r=inicia([act(H,229,144,1.14),act(B,1679,231,1.07,None,V)])
grafico(None,M,False)
put('avo',1426,289,1.12,V,'quando chega um','vovo',pulsar=['dela é o gato'])
gest(H,Q,'pensar',3.65,junto=True)
put('voto-1',1482,669,1,'ganha um quadradinho',M,'voto-vovo',mover=[move(at('ganha um quadradinho',.32),903,381,.88,130)])
snd(at('ganha um quadradinho',1.19))
put('total-bichos-7',884,56,1,V,'para oito','antes')
put('total-bichos-8',884,56,1,'para oito',M,'depois')
gest(H,'quando chega um','apresentar',2.6,alvo='coluna-gato')
def palco(n,x,y,de,ate=None,key=None,**kw):
 put(n,383+x,255+y,1,de,ate,key,**kw)
def ponteiro(x,y,de,ate,key):
 palco('dedo',x-52,y-5,de,ate,key,frente=True,seca=True)
palco('tela-frutas',0,0,M,key='atividade',seca=True)
shot('atividade',1.49,959,531,'com um gráfico',None,'detalhe')
vezes=[J,'veja a conta','a conta se formar']
vezes[2]=at('a conta se formar',.49)
fim=['veja a conta',vezes[2],'some e escolha']
mais=['toque no mais',at('uma vez para cada',.54)]
for i,(q,t) in enumerate(zip([5,3,3],['maçã','banana e uva','uva'])):
 x=516+116*i
 palco(f'fruta-{i}-{q}',x,476-52*q,at(t),mais[0] if i==1 else None)
 palco('fruta-num-'+str(q),217,44+i*110,at(t),mais[0] if i==1 else None,'tabela-'+str(i))
 ponteiro(x+48,460-24*q,vezes[i],fim[i],'barra-'+str(i))
 palco('visto-fruta',x+20,412-52*q,vezes[i],N,'contada-'+str(i))
 palco('mais-fruta',306,48+i*110,E,None,'adicionar-'+str(i))
palco('soma-feira-0',32,378,M,J,seca=True)
for i,t in enumerate(vezes):
 palco('soma-feira-'+str(i+1),32,378,t,vezes[i+1] if i<2 else N,seca=True)
palco('respostas-0',892,36,'some e escolha',N)
palco('soma-antes',32,378,N,mais[1],seca=True)
palco('recebe-2',893,36,N,mais[0])
palco('recebe-1',893,36,mais[0],mais[1],seca=True)
ponteiro(682,352,'toque na barra',E,'seleciona-banana')
palco('visto-fruta',652,256,'barra que vai crescer',mais[0],'escolhida')
for i,t in enumerate(mais):
 fim=mais[1] if i==0 else None
 ponteiro(349,193,at('toque no mais',-.46) if not i else 'uma vez para cada',at('toque no mais',.59) if not i else 'banana que chegou','mais-'+str(i))
 palco(f'fruta-1-{4+i}',632,476-52*(4+i),t,fim,seca=True)
 palco('fruta-num-'+str(4+i),217,154,t,fim,'bananas-'+str(i),seca=True)
 palco('visto-fruta',652,412-52*(4+i),t,fim,'confirma-'+str(i),seca=True)
 snd(t,'clique',.13)
palco('soma-feira-4',32,378,mais[1],seca=True)
palco('respostas-1',892,36,F)
finish('ideia-1',[('vovo','A avó escolhe o gato.'),('voto-vovo','Apenas a coluna do gato aumenta.'),('atividade','O gráfico das três frutas espelha o jogo.'),('seleciona-banana','Chegam duas bananas e a mão toca na barra amarela.'),('mais-1','O segundo toque no mais um atualiza o total a descobrir.')])

# Na feira, cada desenho pertence a uma única caixa. A chave reúne as duas sem criar outra.
s('mesa-feira',rect(30,320,840,92,22,'#b9663b')+b(44,332,800,19,9,'#e59e56')+rect(17,14,866,319,24,'#ffdf9a')+b(38,36,824,278,13,'#ffeecb')+arc('M450 22V315',NAVY,7)+''.join(d(x,369,9,GOLD)for x in [82,817]),900,426)
s('ficha-feira',rect(9,9,888,297,31,WHITE)+arc('M25 103H876M25 195H876','#c7d6ef',5),910,317)
for i,(k,q) in enumerate([('maçãs',5),('bananas',3),('todas as frutas',8)]):
 s(f'linha-feira-{i}',label(k,303,66,56,NAVY,528)+label(str(q),726,67,69,NAVY,90),804,86)
s('fita-total',b(1,1,843,90,28,'#ffdf7f'),847,94)
s('soma-errada',rect(8,8,604,94,24,CREAM)+label('5 + 3 + 8 = 16 ?',307,78,67,NAVY,560),620,111)
s('soma-certa',rect(8,8,604,94,24,'#a1efcf')+label('5 + 3 = 8',307,78,70,NAVY,558),620,111)
s('juntar-frutas',arc('M8 11H89V226H11M9 102H89',DARK,10)+p('M5 226L48 204V248Z',DARK),104,258)
s('risco-feira',arc('M5 7L140 76M5 76L140 7',RED,13),146,83)
s('caixa-macas',''.join(g(fruta(0),x,y,1.28)for x,y in [(29,29),(154,29),(277,29),(89,165),(216,165)]),437,315)
s('caixa-bananas',''.join(g(fruta(1),x,y,1.51)for x,y in [(46,28),(231,24),(135,151)]),437,315)
O='cinco mais';Q='o que aconteceu';A=at('olhe a última',.24);T='a banca tem';E='explique com';F='cada fruta entra'
r=inicia([act(H,229,144,1.14),act(D,1665,197,1.09)])
r['tratamentoVoz']=dict(sha256='30129139cfd797891d10f0b917189aa73c2a971616937c8b918bacb075d04bc8',tempos=[[18.35,18.35],[19.21,18.58],[19.30,18.67],[19.34,18.78],[19.52,19.59],[20.03,20.03]],silenciar=[[40.70,40.99]])
r['dialogos']=[dict(ator=D,fala='Cinco, mais três, mais oito: dezesseis frutas!',tomada='fala-dede-exp-mat-8')]
put('mesa-feira',568,563,.87,None,None,'banca',seca=True)
put('caixa-macas',577,568,.87,None,None,'macas',pulsar=[at('maçãs'),'a banca tem'])
put('caixa-bananas',955,568,.87,None,None,'bananas',pulsar=[at('bananas')])
put('ficha-feira',563,258,.87,'a tabela da banca',None,'tabela')
put('fita-total',586,432,.87,A,None,'todas',pulsar=['já mostra','nome de cada linha'])
for i,t in enumerate(['maçãs','bananas','todas as frutas']):
 put('linha-feira-'+str(i),584,269+81*i,.87,at(t),None,'tipo-'+str(i),pulsar=[['cinco mais','três mais','mais oito'][i]])
gest(H,'a tabela da banca','apresentar',1.72,alvo='banca')
shot('tabela',1.35,954,561,'ele quis saber',O,'detalhe')
gest(D,O,'apresentar',2.72,alvo='tabela')
gest(H,Q,'escuta',3.37,junto=True)
put('soma-errada',655,108,1,at('dezesseis frutas'),T,'engano')
put('juntar-frutas',1255,296,.79,A,T,'junta')
put('risco-feira',906,138,.68,'esse oito',T,'duas-vezes')
shot('tabela',1.19,959,505,A,T,'detalhe')
put('soma-certa',655,108,1,T,None,'correto')
gest(D,'como a própria','apresentar',1.9,alvo='banca')
gest(H,'antes de somar','apresentar',1.82,alvo='tabela')
gest(H,E,'escuta',4.98,junto=True)
gest(D,at(F,.32),'apresentar',1.57,alvo='correto')
finish('conferir',[('banca','A banca contém cinco maçãs e três bananas.'),('engano','Dedé soma as três linhas da tabela.'),('junta','A chave mostra que o total representa as duas caixas.'),('correto','A fruta entra uma vez só na soma.')])
