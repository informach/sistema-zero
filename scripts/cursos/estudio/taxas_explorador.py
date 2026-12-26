"""A Vila das Moedas. A mesa do jogo e o vídeo usam as mesmas peças."""
import json
import re
import clube_explorador as c
from clube_explorador import (
 BASE,H,B,D,Z,NAVY,BLUE,SKY,MINT,DARK,CREAM,WHITE,GOLD,ORANGE,RED,
 g,d,b,rect,ring,ob,arc,p,label,save,spark,at,act,add,move,snd,
 start,gest,shot,intro,cloud,tree,flower,group
)
DEST=BASE/'art/aulas/receitas/olitef-explorador-fundamentos'
DEST.mkdir(parents=True,exist_ok=True)
ART=BASE/'packages/member-shell/src/components/activity-library/games'
vila=json.loads((ART/'vila/art.json').read_text('utf8'))
def item(key):
 # Converter a raiz em grupo para manter traços e curvas no EdiSVG.
 return re.sub(r' (viewBox|xmlns|width|height)="[^"]*"','',vila[key].split('>',1)[0]).replace('<svg','<g')+'>'+vila[key].split('>',1)[1].replace('</svg>','</g>')
def s(n,a,w=120,h=120):save('vila-'+n,a,w,h)
def put(n,x,y,k,de,ate,key=None,**opts):add('vila-'+n,x,y,k,de,ate,key or n,**opts)
def finish(parte,events):
 c.r['situacoes']=[dict(acao=t,ilustracao=k) for k,t in events]
 (DEST/f'olitef-explorador-fundamentos-a13-p{parte:02}.json').write_text(json.dumps(c.r,ensure_ascii=False,indent=2)+'\n','utf8')

def inicia(atores):
 c.r=start(atores)
 c.r['cenario']='clube-vila-rua'
 return c.r
def faixa(text,w=410,cor=WHITE):
 return rect(8,7,w-17,96,23,cor)+label(text,w/2,76,60,NAVY,w-44)

s('sigla-cdi',faixa('CDI',314),314,114)
s('taxa-cartaz',rect(8,7,532,275,27,CREAM)+label('100%',273,135,120,BLUE)+label('do CDI',275,234,85,NAVY),550,292)
s('taxa-ganhos',faixa('Quanto rendeu?',553),553,114)
s('duvida-cdi',rect(7,8,283,131,20,WHITE)+g(item('calendar'),18,14,.97)+label('?',213,119,114,NAVY),300,150)
setas=ob('M10 31H133V7L186 49L133 91V67H10Z',SKY)+ob('M185 131H63V107L9 149L63 191V167H185Z',GOLD)
s('setas-banco',setas,195,200)
s('dois-bancos',g(item('bank'),12,10)+g(setas,157,11,.64)+g(item('bank'),295,11),424,153)
s('dinheiro-volta',g(item('coin'),1,10,.98)+g(item('coin'),71,35,.71),161,138)
s('sinal-metade',faixa('Metade',356),356,113)
s('combinar-dia',faixa('Mesmo dia',442),442,113)
for i in range(2):
 a=rect(9,9,417,286,27,WHITE)+arc('M49 46V255H386',NAVY,9)
 a+=arc('M68 224L178 164L264 185L376 73' if i else 'M68 235L178 174L264 194L376 91',BLUE if i else DARK,17)
 for x,y in [(68,224),(178,164),(264,185),(376,73)]:a+=ring(x,y+11*(1-i),13,GOLD,5)
 s('sobem-'+str(i),a,444,315)
for pct in [50,100]:s('taxa-pista-'+str(pct),rect(8,8,1077,432,28,WHITE)+b(32,31,1027,170,21,'#daedff')+b(32,222,1027,174,21,'#d4fae5')+label('CDI',152,132,61,NAVY)+label(str(pct)+'%',152,337,61,NAVY),1100,453)

s('taxas-jornal',rect(8,8,725,286,28,WHITE)+g(item('bread'),61,31,1.29)+g(item('bank'),291,31,1.29)+g(item('basket'),525,31,1.29)+label('Preço',142,249,50,NAVY)+label('CDI',364,249,50,NAVY)+label('IPCA',607,249,50,NAVY),745,309)
s('caldo',ob('M11 77H441Q404 263 226 263Q46 263 11 77Z',SKY)+rect(66,241,321,32,16,NAVY)+rect(9,28,434,102,51,GOLD)+arc('M91 180Q118 214 159 215',WHITE,13),453,290)
for i in range(3):s('caldo-n'+str(i),label(str([3,7,5][i]),56,99,107,NAVY),114,119)
s('pergunta-ipca',rect(7,7,291,168,17,WHITE)+label('IPCA',149,117,74,NAVY),309,182)
s('tipo-preco',faixa('Preços',335),335,114)
s('tipo-juro',faixa('Juros',335),335,114)
s('maca-preco',g(item('apple'),18,19,1.2)+g(item('coin'),154,68,.73)+g(item('coin'),236,68,.73),330,169)

u='Os bancos também'
m='A avó de Debinha'
z='Oba o dinheiro'
w='Cem por cento do CDI quer'
a='Vamos fazer'
d1='Se o CDI rendeu'
q='E cinquenta'
y=at('Cinco a metade',.28)
k='O CDI costuma'
t='Então num cartaz'
r=inicia([act(H,211,135,1.1),act(B,1664,189,1.07,m,k),act(Z,1210,167,.77,at(z,-.37),w)])
r['tratamentoVoz']=dict(sha256='79e58c002b5857acb92deea4fbb60ba4d07f7e31babb1d21bb0f83f4993d7a18',tempos=[[28.02,28.02],[28.9,28.34],[28.96,28.89],[29.38,29.38],[30.3,30.49],[30.82,30.82],[50.98,51.09],[51.35,51.52],[51.94,52.02],[52.89,52.89]])
r['dialogos']=[dict(ator=Z,fala='Oba, o dinheiro dela vai dobrar!',tomada='fala-zappy-exp-fin-13',retiming=[[0,0],[.40,.11],[.51,.79],[.9,.89],[1.54,1.59],[2.02,2.15],[2.34,2.22],[2.73,2.86],[2.96,2.96]])]
put('contrato-1',684,214,1.2,None,u)
put('sigla-cdi',1104,330,1,'o CDI Você',u)
gest(H,'precisa de um número','apresentar',2.23)
put('bank',475,329,2.5,u,m,'empresta')
put('bank',1183,329,2.5,u,m,'recebe')
put('coin',654,371,1.2,'emprestam dinheiro uns','e devolve',mover=[move('uns para os outros',1214,384,1.45,127)])
put('dinheiro-volta',1214,384,1,'e devolve',m,mover=[move('um pouco a mais',667,391,1.23,127)])
put('sigla-cdi',801,155,1,'A média desses',m,'taxa')
shot('empresta',1.39,959,453,'Um banco recebe',m,'detalhe')
put('avo',459,261,1.38,m,w)
put('taxa-cartaz',734,476,.93,m,w)
gest(B,'rende cem por cento','apresentar',2,alvo='taxa-cartaz')
gest(H,'Não é isso','mao-pare',1.48)
put('sigla-cdi',501,269,1.2,w,a,'direita')
put('taxa-cartaz',482,424,.8,w,a,'esquerda')
put('amigo',1071,318,1.11,'como quem anda',a,mover=[move('lado a lado',1250,319,.98,18)])
put('combinar-dia',732,160,1,a,q)
put('taxa-pista-100',410,318,1,a,q,'taxa-pista',seca=True)
put('taxa-pista-50',410,318,1,q,k,'taxa-cinquenta',seca=True)
for i in range(10):
 x=681+77*i
 put('coin',x,388,.62,at(d1,.079*i),k,'referencia-'+str(i))
 put('coin',x,585,.62,at('o combinado também',.079*i),q,'todo-'+str(i))
 if i<5:put('coin',x,585,.62,at('Cinco a metade',.28+.083*i),k,'metade-'+str(i))

gest(H,'quantas fichas rendem','escuta',4.18,junto=True)
gest(B,'quantas fichas rendem','pensar',4.12,junto=True)
gest(B,y,'mao-pare',1.05)
put('sinal-metade',782,156,1,y,k)
for i,(obj,de) in enumerate([('sigla-cdi',k),('selic','perto da Selic')]):
 x=475+i*534
 put(obj,x+57,581,1,de,t,'rotulo-curva-'+str(i))
 put('sobem-'+str(i),x,297,1,de,t,mover=[move(at('Quando uma sobe',i*.27),x,195,.92)])
put('taxa-cartaz',672,155,1,t,None,'rever-cartaz')
put('duvida-cdi',788,496,1,'falta saber mais',None)
put('taxa-ganhos',679,686,1,'quanto o CDI rendeu',None)
gest(H,t,'apresentar',1.91)
finish(1,[('recebe','Um banco empresta a outro por um dia útil.'),('dinheiro-volta','O valor volta com juros.'),('taxa-cartaz','A avó lê a taxa e Zappy se engana.'),('taxa-pista','Dez fichas em cada linha antes da pergunta.'),('metade-4','Cinco aparecem depois da pausa.'),('sobem-1','As duas taxas podem andar próximas.'),('duvida-cdi','Falta descobrir o rendimento no período.')])

def tabela(i):
 a=rect(8,8,748,597,28,'#eff9ff')
 for j,(x,w,nome) in enumerate([(29,306,''),(343,117,'CDI'),(468,266,'Combinado')]):
  if j:a+=b(x,32,w,73,18,DARK if j==1+i else '#d9edff')+label(nome,x+w/2,82,43,WHITE if j==1+i else NAVY,w-14)
  for h in [0,1]:
   n=[['100% do CDI','50% do CDI'][h],'20' if i==2 else '10',['10','5'][h] if i==1 else '?'][j]
   a+=b(x,113+83*h,w,75,16,'#d9edff' if j==0 else '#bdf7df' if j==1+i or j==1 and i==2 else WHITE)+label(n,x+w/2,165+83*h,43,NAVY,w-20)
 if i==0:
  return a+rect(239,317,290,75,19,WHITE,3)+arc('M258 343V367L280 355Z',NAVY,6)+label('Ver como',399,370,40,NAVY)+b(163,447,438,96,20,BLUE)+label('Combinado',352,510,49,WHITE)+arc('M511 497H560M540 478L560 497L540 515',WHITE,7)
 if i==1:a+=label('Qual rende a metade?',380,334,46,NAVY)
 for h,txt in enumerate(['100% do CDI','50% do CDI'] if i==1 else ['100 fichas','1 ficha','20 fichas']):
  y=(369 if i==1 else 302)+95*h
  a+=rect(182,y,399,76,21,WHITE,3)+label(txt,380,y+54,42,NAVY)
 return a
for i in range(3):s('coluna-cdi-'+str(i),tabela(i),764,622)
s('moldura-cdi',arc('M28 9H440Q466 9 466 31V105Q466 130 440 130H31Q8 130 8 106V29Q8 9 28 9Z',ORANGE,12),480,144)
a=rect(9,9,726,657,22,'#eff9ff')
for i,(x,w,obj,txt) in enumerate([(227,291,'bank','CDI'),(156,435,'bread','Preço do pão'),(76,284,'basket','IPCA'),(383,284,'dial','Selic')]):
 y=31+min(2,i)*94
 a+=rect(x,y,w,79,17,WHITE,3)+g(item(obj),x+21,y+5,.57)+label(txt,x+w/2+37,y+55,44,NAVY)
for i in range(2):a+=rect(36+i*351,326,320,128,23,['#dceaff','#dcfaee'][i],3)+label(['Preços','Juros'][i],198+i*351,385,44,NAVY)+label('+',198+i*351,437,44,BLUE)
a+=rect(230,493,283,65,19,WHITE,3)+arc('M249 513V536L266 524Z',NAVY,5)+label('Ver como',393,541,39,NAVY)+b(241,584,264,62,17,'#daeaff')+label('Conferir',373,630,42,NAVY)
s('jogo-taxas',a,745,681)
s('cerca-taxas',arc('M33 8H679Q705 8 705 34V144Q705 171 678 171H31Q8 171 8 145V32Q8 8 33 8Z',ORANGE,12),715,181)

m='Lembra do cartaz'
n='O jornal da Vila'
u='Parece sopa'
v='Mas cada número'
w='Alguns acompanham'
k='Outros acompanham'
h='Olha este cartão'
q='Ele vai para'
y=at('Para a cesta porque',.29)
t='Para os outros'
a='Agora é a sua vez'
e='Toque em Combinado'
o='Compare as fichas'
j='Depois atenção'
f='No jogo dos cartões'
r=inicia([act(H,222,135,1.1),act(B,1659,184,1.07,n,a)])
intro(m)
r['dialogos']=[dict(ator=B,fala='Parece sopa de números!',tomada='fala-debinha-exp-fin-13',retiming=[[0,0],[.14,.1],[.54,.65],[.88,.78],[1.07,1.18],[1.27,1.38],[2.06,2.14],[2.48,2.48]])]
put('taxa-cartaz',680,311,1,m,n)
put('jornalvila',691,217,2.56,n,'veio cheio')
put('taxas-jornal',598,300,1,'veio cheio',u)
put('caldo',694,393,1.21,u,v)
for i in range(3):
 x=766+139*i
 put('caldo-n'+str(i),x,230,1,u,v,mover=[move(at(u,.15*i),x,394,.4),move(at(u,.75+.14*i),x,375,.45)])
gest(B,u,'e-agora',1.74)
put('taxas-jornal',598,300,1,v,w,'numeros')
gest(H,'dois tipos','mostrar-dois',1.36)
put('maca-preco',720,193,1.4,w,k)
put('basket',801,442,2.6,'Eles ficam com o desenho de uma cesta',k)
put('dois-bancos',601,209,1.67,k,h)
put('setas-banco',841,489,1.31,'Eles ficam com o desenho de uma seta',h)
put('pergunta-ipca',805,194,1,h,t,mover=[move(y,538,196,.57,0)])
put('basket',544,419,2.47,h,a,'grupo-precos')
put('setas-banco',1114,416,1.42,h,a,'grupo-juros')
gest(H,q,'escuta',4.99,junto=True)
gest(B,q,'pensar',4.82,junto=True)
put('tipo-preco',520,722,1,y,a)
put('tipo-juro',1089,722,1,t,a)
put('bread',577,240,1.31,t,a)
put('bank',1149,199,1.49,t,a)
gest(H,a,'apresentar',1.18)
for i,(de,ate) in enumerate([(e,o),(o,j),(j,f)]):
 key='coluna-cdi-'+str(i)
 put(key,578,169,1,de,ate,seca=True)
 shot(key,1.3,960,480,de,ate,'detalhe')
put('moldura-cdi',722,598,1,e,o)
put('jogo-taxas',589,140,1,f,None,seca=True)
shot('jogo-taxas',1.22,960,486,f,None,'detalhe')
s('cerca-quatro',arc('M32 8H582Q608 8 608 31V275Q608 301 582 301H31Q8 301 8 270V32Q8 8 32 8Z',ORANGE,10),618,310)
put('cerca-quatro',654,149,1,f,'e depois no grupo')
put('cerca-taxas',603,442,1,'e depois no grupo','Quando separar')
put('cerca-confirma',813,716,1,'toque em Conferir',None)
finish(2,[('taxa-cartaz','O anúncio do banco retoma o CDI.'),('caldo','Debinha encontra números na sopa.'),('maca-preco','A maçã tem preço.'),('dois-bancos','O empréstimo tem juros.'),('pergunta-ipca','O cartão se junta à cesta após a resposta.'),('coluna-cdi-2','O novo dia muda o valor de referência.'),('jogo-taxas','Os quatro cartões e os dois grupos aparecem na ordem da atividade.')])
