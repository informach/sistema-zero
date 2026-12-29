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
 (DEST/f'olitef-explorador-fundamentos-a17-p{parte:02}.json').write_text(json.dumps(c.r,ensure_ascii=False,indent=2)+'\n','utf8')

def inicia(atores):
 c.r=start(atores)
 c.r['cenario']='clube-vila-rua'
 return c.r
def faixa(text,w=410,cor=WHITE):
 return rect(8,7,w-17,96,23,cor)+label(text,w/2,76,60,NAVY,w-44)

sol=ring(60,60,32,GOLD,5)+d(48,47,7,CREAM)+''.join(group(arc('M60 6V15',ORANGE,9),f'rotate({i*45} 60 60)') for i in range(8))
frio=ring(60,18,13,WHITE,5)+ob('M16 86Q15 30 60 28Q105 30 104 86Z',BLUE)+arc('M25 60L37 69L49 59L60 69L72 59L83 69L97 60',SKY,6)+rect(12,82,96,24,9,SKY,5)
rosa='#ff8da6'
cone=ob('M36 52H85L61 106Z',GOLD)+arc('M50 69L70 82M69 67L55 79',ORANGE,4)+ring(60,39,25,rosa,5)+rect(28,49,64,14,7,WHITE,4)+d(53,29,6,WHITE)
loja=rect(12,43,96,69,6,CREAM,5)+rect(23,56,74,31,3,'#aeefff',4)+rect(8,87,104,10,5,rosa,4)+ob('M5 45L20 17H100L115 45Z',RED,5)+p('M28 43L35 19H49L48 43ZM72 43L71 19H85L92 43Z',WHITE)+''.join(b(7+21*i,43,21,11,6,WHITE if i%2 else RED) for i in range(5))+g(cone,30,0,.5)+g(cone,29,57,.26)+g(cone,55,57,.26)
extras=dict(solVerao=sol,gorroFrio=frio,lojaGelada=loja)
for n,o in extras.items():s(n.lower(),o)
(ART/'explorador/sorveteria-vila.json').write_text(json.dumps({n:f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">{o}</svg>' for n,o in extras.items()},indent=2)+'\n','utf8')

def tag(x):
 return rect(6,6,277,116,32,WHITE)+g(item('coin'),14,10,.91)+label(str(x),185,97,93,NAVY,135)
for n in (10,12,8):s('preco-'+str(n),tag(n),290,130)
s('acao-gelada',rect(7,7,194,223,24,WHITE)+g(loja,36,12,1.1)+label('Ação',104,204,54,NAVY,169),208,238)
s('sorvetes-seis',''.join(g(cone,i*85,0,.95) for i in range(6)),550,108)
s('sorvete-so',cone)
s('lugar-venda',rect(8,7,965,546,44,WHITE)+b(22,22,935,248,24,'#e4f3ff')+b(22,285,935,252,24,CREAM),981,568)
s('preco-caixa',arc('M28 6 H912 Q933 6 933 26V207Q933 227 912 227H28Q6 227 6 207V26Q6 6 28 6Z',ORANGE,10),941,235)
s('preco-igual',rect(15,47,154,32,8,SKY)+rect(15,111,154,32,8,SKY),185,186)
s('variavel',faixa('Renda variável',515),515,110)
s('duvida-valor',ring(70,70,60,WHITE)+label('?',70,106,99,NAVY,86),140,140)
def locutor(palavra,tomada):
 r=inicia([act(H,212,135,1.1),act(B,1664,197,1.06)])
 r['dialogos']=[dict(ator=B,fala=palavra,tomada='fala-debinha-exp-fin-17'+tomada)]
 return r
r=locutor('Agora eu sou dona da sorveteria!','')
r['dialogos'][0]['retiming']=[[0,0],[.49,.02],[.57,.58],[.68,.72],[.93,1.03],[1.48,1.11],[1.57,1.46],[1.61,1.65],[1.97,2.74],[2.88,2.88]]
r['tratamentoVoz']=dict(sha256='987533fb495d4a0e33cb1cc085e621aed7697c7674de6d13c7f6b5bdcd036518',tempos=[[9.97,9.97],[10.52,10.48],[11.10,10.88],[11.77,11.77],[13.2,13.16],[13.47,13.48],[13.88,13.88]])
a='Imagine que a sorveteria'
b1='Debinha comprou'
n='Agora eu sou'
m='Dona de uma partezinha'
v='Só que o preço'
u='Se chega o verão'
f='Se vem o frio'
q='Em qual dos dois'
y='No caminho do frio'
e='Mas o frio'
h='Amanhã'
j='Por isso a ação'
k='Esse é o risco'
put('fatia-empresa',593,265,1.93,None,a)
put('nome-acao',885,365,1.16,'um nome',a)
put('lojagelada',642,180,3.42,a,v,mover=[move('foi dividida',457,217,.91)])
put('acao-gelada',959,310,.94,'muitos pedacinhos',v,mover=[move(b1,1272,348,.95,80),move(m,1128,261,.82)])
put('preco-10',881,590,1.1,b1,v)
gest(B,n,'comemorar',1.85)
gest(H,m,'apresentar',1.65,alvo='acao-gelada')
put('lugar-venda',470,190,1,v,e,seca=True)
for i,(init,ico,price) in enumerate([(f,'gorrofrio',8),(u,'solverao',12)]):
 t=277+i*262
 put('preco-10',740,t,.88,v,e,'inicio-'+str(i))
 put(ico,537,t-38,1.53,init,e)
 put('seta-cofre',1022,t+22,.73,init,e,'caminho-'+str(i))
 put('preco-'+str(price),1143,t,.88,'passar para oito' if i==0 else 'passar para doze',e)
put('sorvetes-seis',1141,562,.49,'sorveteria vende muito',at('ele pode passar'))
put('sorvete-so',1227,281,.79,'ela vende pouco',at('ele pode passar',0,2))
put('preco-caixa',490,219,1,y,e)
gest(H,q,'escuta',5.22,junto=True)
gest(B,q,'pensar',5.07,junto=True)
gest(B,at(y,.3),'apresentar',2.4,alvo='preco-8')
shot('lugar-venda',1.41,958,470,f,q,'detalhe')
put('duvida-valor',863,252,1.4,e,h)
put('cota-sobe',534,309,1.26,'ele pode subir',None,mover=[move(at('ele pode subir',.09),534,182,.48)])
put('cota-desce',1149,178,1.26,'cair ou até',None,mover=[move(at('cair ou até',.05),1149,350,.48)])
put('preco-igual',844,265,1.2,'ficar igual',None)
put('variavel',695,647,1.03,j,None)
gest(B,'Quem compra','apresentar',1.8,alvo='cota-sobe')
gest(H,k,'pensar',1.88)
finish(1,[('fatia-empresa','A fatia da aula anterior dá lugar a um cartão da sorveteria.'),('acao-gelada','Debinha comprou apenas uma parte.'),('lugar-venda','Cada linha parte das mesmas dez fichas.'),('preco-caixa','O gorro destaca a queda só após a pausa.'),('preco-igual','O preço também pode ficar igual.'),('variavel','O resultado não é garantido.')])

def quadro(c):
 v=rect(9,8,850,752,40,'#eef8ff')
 v+=g(loja,21,16,1.39)+g(item('coin'),742,47,.79)
 v+=label('Preço da ação' if c else 'Lucro e dividendo',448,111,55,NAVY,480)
 for i,nome in enumerate(['Começo','Depois'] if c else ['Verão','Inverno']):
  x=343+i*249
  v+=b(x,186,244,105,17,DARK if i==0 else '#d8eafa')
  if not c:v+=g(sol if i==0 else frio,x+7,204,.56)
  v+=label(nome,x+(122 if c else 154),254,44,WHITE if i==0 else NAVY,216 if c else 162)
 for i,titulo in enumerate(['No frio','No verão'] if c else ['Lucro','Dividendo']):
  t=297+i*111
  v+=b(28,t,308,105,17,'#dcecff')+b(343,t,244,105,17,'#c3f0e3')+b(592,t,244,105,17,WHITE)
  if c:v+=g(frio if i==0 else sol,40,t+12,.67)
  v+=label(titulo,225 if c else 179,t+69,43,NAVY,205 if c else 285)+label('10' if c else ['Teve','1 ficha'][i],465,t+71,50,NAVY,216)+label('?',714,t+71,50,NAVY,155)
 v+=rect(255,546,356,81,28,WHITE,4)+arc('M306 568L329 586L306 605Z',NAVY,5)+label('Ver como',461,602,41,NAVY,221)
 v+=b(254,651,360,88,31,BLUE)+label('Depois' if c else 'Inverno',401,712,47,WHITE,204)+arc('M518 695H566M545 676L566 695L545 714',WHITE,6)
 return v
s('mesa-preco',quadro(True),870,772)
s('mesa-vez',quadro(False),870,772)
def foco(name,w,h):
 s(name,arc(f'M28 6H{w-28}Q{w-6} 6 {w-6} 28V{h-28} Q{w-6} {h-6} {w-28} {h-6}H28Q6 {h-6} 6 {h-28}V28Q6 6 28 6Z',ORANGE,10),w,h)
foco('toque-sorvete',388,114)
foco('leia-sorvete',837,134)
foco('compare-sorvete',269,243)
for i,nome in enumerate(['10','8','12','Nada']):
 s('valor-gelado-'+str(i),b(1,1,243,104,17,'#bff0df')+label(nome,122,70,48,NAVY,224),245,106)
s('valor-sem-lucro',b(1,1,243,104,17,'#bff0df')+label('Não teve',122,69,44,NAVY,223),245,106)
maquina=rect(17,9,148,163,15,SKY)+rect(26,23,129,48,9,WHITE)+ring(49,47,9,MINT,4)+arc('M89 47H136',BLUE,7)+b(35,85,111,75,8,NAVY)+g(cone,60,102,.52)+b(74,81,33,24,6,WHITE)
s('maquina-gelada',maquina,184,182)
s('frutas-geladas',g(item('banana'),3,13,.94)+g(item('apple'),73,21,.82),178,134)
s('sorvete-equipe',item('people'))
s('lampada-loja',ob('M45 91C45 73 23 68 23 44A37 37 0 1 1 97 44C97 68 75 73 75 91Z',GOLD)+arc('M44 46L60 65L76 46M60 65V89',WHITE,6)+rect(43,87,34,22,7,SKY,5))
for i,(pergunta,escolhas) in enumerate([('Em qual caminho o preço caiu?',['No frio','No verão']),('Quando Debinha recebeu dividendo?',['No verão','No inverno'])]):
 a=b(2,4,798,213,10,'#eef8ff')+label(pergunta,400,74,43,NAVY,771)
 for j,vv in enumerate(escolhas):
  a+=rect(38+379*j,99,343,99,26,WHITE,4)+label(vv,209+379*j,166,45,NAVY,308)
 s('escolha-loja-'+str(i),a,805,219)
s('dividendo',faixa('Dividendo'),410,110)
s('lucro-loja',faixa('Lucro'),410,110)
s('ficha-loja',item('coin'))
s('nenhum',faixa('Sem dividendo',540),540,110)

r=locutor('Vou ganhar uma ficha todo mês!','-p2')
r['dialogos'][0]['retiming']=[[0,0],[.35,.33],[.75,.73],[.99,.94],[1.34,1.46],[2.34,1.59],[2.4,2.03],[2.5,2.62],[2.84,2.84]]
r['tratamentoVoz']=dict(sha256='b2e45f6f82f6b3a995d7a061870138ad3ad9fba9f82b03c410338af272ab696d',tempos=[[30.76,30.76],[31.18,31.13],[31.57,31.33],[32.08,32.08],[33.53,33.53],[33.96,34.09],[34.42,34.42],[35.01,35.11],[35.2,35.35],[35.66,35.94],[36.15,36.14],[36.54,36.54]])
a='No verão'
n='Ela pagou'
u='e ainda sobraram'
m='A sorveteria guardou'
h='e dividiu a outra'
l=at('Debinha recebeu')
v='Vou ganhar'
q='Será que dá'
y='Não dá'
f='No inverno'
k='Agora é a sua vez'
w='Toque em Depois'
z='No outro quadro'
end='Olhe a linha'
put('acao-gelada',853,224,1.11,None,a)
put('cota-sobe',554,269,1,None,a,mover=[move('pode subir',554,141,.51)])
put('cota-desce',1220,141,1,'ou cair',a,mover=[move('ou cair',1220,325,.51)])
gest(B,'quem é dono','apresentar',1.5,alvo='acao-gelada')
put('lojagelada',758,122,2.31,a,m)
put('solverao',1093,140,1.35,a,m)
put('sorvetes-seis',541,444,1.54,'vendeu muito',n)
for i,(em,icon) in enumerate([('as frutas','frutas-geladas'),('a luz','lampada-loja'),('quem trabalha','sorvete-equipe')]):
 x=432+i*172
 put(icon,x,474,.92 if i==0 else 1.06,em,u)
 put('ficha-loja',x+31,681,.84,n,u,'gasto-'+str(i),mover=[move(em,x+31,595,.4)])
for i in range(3):
 x=948+i*172
 x2=[565,1060,1217][i]
 put('ficha-loja',x+31,681,.84,n,q,'saldo-'+str(i),mover=[move(u,775+i*135,459,.82,50),move(m if not i else h,x2,420,.82,50)]+([move(l,1384,279,.76,68)] if i==2 else []))
shot('lojagelada',1.27,953,459,n,m,'detalhe')
put('lucro-loja',760,622,1,'se chama lucro',m)
put('maquina-gelada',466,150,1.32,m,q)
put('sorvete-equipe',1055,128,2,h,q,'donos-loja')
put('dividendo',976,621,1,'se chama dividendo',q)
gest(B,v,'comemorar',2.13)
gest(H,q,'escuta',4.73,junto=True)
gest(B,q,'pensar',4.58,junto=True)
put('duvida-valor',849,280,1.61,q,f)
put('gorrofrio',480,284,1.8,f,k)
put('lojagelada',750,190,3,f,k,'loja-frio')
put('sorvete-so',1187,296,1.72,'vender pouco',k)
put('nenhum',691,627,1,'não ter lucro',k)
gest(B,'uma mesada','pensar',2.1)
gest(H,k,'apresentar',1.3)

for i,(de,ate) in enumerate([(w,z),(z,None)]):
 key=['mesa-preco','mesa-vez'][i]
 put(key,525,96,1,de,ate,seca=True)
 shot(key,1.12,960,510,de,ate,'detalhe')
put('toque-sorvete',766,735,1,w,'Compare cada')
put('compare-sorvete',856,381,1,'Compare cada','Em qual linha')
put('valor-gelado-1',1117,393,1,'Compare cada',z,seca=True)
put('valor-gelado-2',1117,504,1,'Compare cada',z,seca=True)
put('toque-sorvete',766,735,1,'toque em Inverno',end,'agora-inverno')
put('valor-sem-lucro',1117,393,1,end,None,seca=True)
put('valor-gelado-3',1117,504,1,end,None,seca=True)
put('escolha-loja-0',560,620,1,'Compare cada',z,seca=True)
put('escolha-loja-1',560,620,1,end,None,seca=True)
put('leia-sorvete',540,489,1,end,None)
finish(2,[('sorvetes-seis','O verão traz vendas.'),('gasto-0','As frutas são um dos gastos.'),('lucro-loja','Restam três fichas.'),('maquina-gelada','Uma das fichas fica para a máquina.'),('dividendo','Os donos dividem duas. Uma vai para Debinha.'),('nenhum','Neste inverno não sobrou lucro para dividir.'),('mesa-preco','O botão Depois revela os preços.'),('mesa-vez','O botão Inverno completa a segunda coluna.'),('leia-sorvete','Leia a linha de Debinha sem indicar a resposta.')])
