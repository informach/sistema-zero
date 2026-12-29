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
 (DEST/f'olitef-explorador-fundamentos-a06-p{parte:02}.json').write_text(json.dumps(c.r,ensure_ascii=False,indent=2)+'\n','utf8')

def inicia(atores):
 c.r=start(atores)
 c.r['cenario']='clube-vila-rua'
 return c.r
def faixa(text,w=410,cor=WHITE):
 return rect(8,7,w-17,96,23,cor)+label(text,w/2,76,60,NAVY,w-44)

def painel(n):
 a=rect(9,9,538,538,21,WHITE)
 for cor in (BLUE,ORANGE,'#deebf9'):
  marcas=[]
  for j in range(10):
   for i in range(10):
    tinta=BLUE if n==100 or (n in (50,75) and i<5) or (n==25 and i<5 and j<5) or (n==10 and j==0) else ORANGE if n==75 and j<5 else '#deebf9'
    if tinta==cor:marcas.append(f'M{20+52*i} {20+52*j}h48v48h-48Z')
  if marcas:a+=p(''.join(marcas),cor)
 return a
def tinta(w,h,cor):
 return p(''.join(f'M{2+52*i} {2+52*j}h48v48h-48Z' for j in range(h) for i in range(w)),cor)
caneta=ob('M28 131L135 19Q159-1 177 18Q195 37 175 57L67 166Z',GOLD)+ob('M34 103L92 152L67 180L11 132Z',SKY)+ob('M15 132L67 178Q39 218 2 182Q17 167 15 132Z',BLUE,3)
jogo=rect(26,19,264,230,24,MINT)+rect(17,9,264,218,24,BLUE)
jogo+=arc('M56 67H225V125H81V189H230',SKY,21)+spark(229,187,1.08,GOLD)
for x,y,cor in [(57,66,GOLD),(222,123,RED)]:
 jogo+=ob(f'M{x-22} {y+19}l13-32h18l13 32Z',cor,4)+ring(x,y-13,14,cor,4)
jogo+=rect(102,83,99,94,15,WHITE,5)+''.join(d(x,y,9,NAVY) for x,y in [(125,105),(178,105),(125,155),(178,155),(151,130)])
vinte=''.join(rect(11+i%5*185,15+i//5*234,165,212,28,'#dfedff')+g(item('coin'),46+i%5*185,19+i//5*234,.81)+g(item('coin'),46+i%5*185,119+i//5*234,.81) for i in range(10))
extras=dict(pincel=(g(caneta,5,0),202,211),jogoDeMesa=(jogo,305,264),vinteReais=(vinte,928,480))
for nome,n in [('painelQuarto',25),('painelMeio',50),('painelTodo',100),('painelSoma',75)]:
 extras[nome]=(painel(n),557,557)
for nome,(svg,w,h) in extras.items():s(nome.lower(),svg,w,h)
(ART/'explorador/porcentagem-vila.json').write_text(json.dumps({n:f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}">{a}</svg>' for n,(a,w,h) in extras.items()},indent=2)+'\n','utf8',newline='\n')


s('pincel-pequeno',g(caneta,0,0,.5),101,110)
s('painel-cem',painel(0),557,557)
s('fileira',tinta(10,1,BLUE),520,52)
s('coluna',tinta(1,10,BLUE),52,520)
s('quadrante',tinta(5,5,BLUE),260,260)
s('cruz-painel',arc('M280 17V541M17 280H541',NAVY,8),557,557)
s('anel-sinal',ring(101,101,87,BLUE,0)+d(101,101,41,WHITE),205,205)
s('risco-sinal',arc('M39 394L389 39',BLUE,57),431,431)
s('jornal',rect(9,9,316,371,17,WHITE)+label('Vila',167,87,73,NAVY)+b(24,102,285,11,4,NAVY)+b(24,129,124,118,8,SKY)+g(item('house'),31,136,.85)+''.join(b(160 if i<4 else 25,134+i*32,146 if i<4 else 282,13,6,'#577599') for i in range(7)),338,396)
for i in [10,25,50,100]:s('percentual-'+str(i),faixa(str(i)+'%',324),324,120)
a='dois círculos pequenos'
q='de cada cem'
u='Se a turma de Debinha'
m='Agora a turma'
z=at('Então cinquenta',-.41)
i='E se a turma'
h='Quantas partes dessas'
l=at('Quatro Quatro',.32)
r=inicia([act(H,207,137,1.11),act(B,1653,243,.94,q),act(Z,1389,181,.75,z,i)])
r['dialogos']=[dict(ator=Z,fala='Então cinquenta por cento é a mesma coisa que metade!',tomada='fala-zappy-exp-fin-6',retiming=[[0,0],[2.22,2.22],[2.53,2.73],[2.84,2.77],[3.19,3.19]])]
r['tratamentoVoz']=dict(sha256='06aa0e49a9ec2919214ae86d8f33fefe2dbdbbd41e02afc4b88ddb01d3a378bc',tempos=[[29.36,29.36],[29.47,29.48],[30.52,29.56],[30.64,30.30],[31.01,31.01],[46.53,46.53],[47.08,46.88],[47.45,47.45]])
put('shop',500,273,2.77,None,a)
put('jornal',1093,223,1,None,a)
gest(H,.7,'apresentar',1.74)
put('anel-sinal',763,225,.96,a,q,'alto')
put('anel-sinal',988,440,.96,at(a,.53),q,'baixo')
put('risco-sinal',754,220,1,'um risquinho',q)
shot('alto',1.52,964,415,a,q,'detalhe')
put('painel-cem',680,153,1,q,None)
put('pincel',1278,324,.96,'painel da escola',u)
gest(H,q,'apresentar',1.7,alvo='painel-cem')
gest(B,u,'cara-curiosa',1.49)
for linha in range(10):
 put('fileira',698,171+52*linha,1,at('pintar todos',linha*.169),m,'linha-'+str(linha),seca=True)
put('percentual-100',795,749,1,'o painel inteiro Agora',m,'cheio')
shot('painel-cem',1.17,957,490,u,z,'detalhe')
for coluna in range(5):
 put('coluna',698+52*coluna,171,1,at('turma pintou só',coluna*.31),i,'faixa-'+str(coluna),seca=True)
put('percentual-50',797,741,1,'cinquenta por cento Então',i)
put('metade',381,403,.73,'dois jeitos',i)
put('cruz-painel',680,153,1,'quatro partes iguais','dão cem por cento')
put('quadrante',698,171,1,'e pintar uma',None,'parte-pintada')
put('percentual-25',797,740,1,'vinte e cinco por cento Quantas',l)
shot('painel-cem',1.17,954,490,i,h,'detalhe')
for ator in [H,B]:
 gest(ator,h,'pensar' if ator==B else 'escuta',4.84,junto=True)
 gest(ator,l,'mostrar-quatro',2.86)
for x,y,fase in [(958,171,.21),(698,431,1.01),(958,431,1.89)]:
 put('quadrante',x,y,1,at('Quatro partes de vinte',fase),None,'pintura-'+str(y+x*2),seca=True)
put('percentual-100',797,740,1,'dão cem por cento',None,'uniao')
finish(1,[('jornal','Localizar um sinal comum.'),('risco-sinal','Completar o sinal de por cento.'),('painel-cem','Ver as dez fileiras.'),('cheio','Pintar o painel inteiro.'),('percentual-50','Pintar a metade.'),('cruz-painel','Dividir em quatro partes iguais.'),('parte-pintada','Observar vinte e cinco quadrados.'),('uniao','Completar o inteiro.')])

s('porcentagem',faixa('%',236,GOLD),236,115)
s('zero-reais',faixa('R$ 0 ?',341,CREAM),341,119)
s('dez-reais',faixa('R$ 10',340,WHITE),340,119)
s('nove-reais',faixa('R$ 9',307,WHITE),308,119)
s('espaco-desconto',rect(8,8,427,217,31,'#ddfff2')+label('Desconto',222,77,54,DARK),446,235)
s('tamanho',rect(10,10,1010,475,49,WHITE)+''.join(b(63+i*46,100,41,96,6,BLUE if not i else '#cfe1fb')+b(63+i*91,285,86,96,7,BLUE if not i else '#cfe1fb') for i in range(10))+label('10%',84,80,43,NAVY)+label('10%',105,266,43,NAVY),1031,502)
a=rect(8,8,1091,562,38,WHITE)
for i,(nome,valor) in enumerate([('painelQuarto',25),('painelTodo',50),('painelMeio',100)]):
 a+=g(extras[nome][0],53+i*357,32,.486)+rect(43+i*357,394,303,122,29,'#dcedff')+label(str(valor)+'%',194+i*357,484,80,NAVY)
s('associar',a,1110,582)
s('onde-tocar',arc('M20 62Q20 10 73 10H274Q331 10 331 60V276Q331 326 281 326H69Q20 326 20 276Z',ORANGE,12),350,339)
s('vinte-preco',faixa('R$ 20',356),356,115)

a='Agora vem uma parte'
m='Dedé quer um jogo'
j='Se fosse assim'
p0='Volte ao painel'
n='Com o preço'
u='Os dez reais viram'
q='De quantos reais'
l=at('De um real',.3)
t='Então o número'
i='Ele diz o tamanho'
e='Agora é a sua vez'
z='Toque num cartão'
f='E se a turma pintar'
y='Depois vem o jogo'
w='E se o jogo custar'
r=inicia([act(H,208,136,1.12),act(D,1642,199,1,m,z)])
r['dialogos']=[dict(ator=D,fala='Vou ganhar dez reais de desconto!',tomada='fala-dede-exp-fin-6')]
put('paineltodo',510,178,.71,None,m)
put('percentual-100',552,623,1,None,m,'painel-inteiro')
put('painelmeio',986,178,.71,'e cinquenta por cento',m)
put('percentual-50',1020,623,1,'e cinquenta por cento',m)
gest(H,a,'apresentar')
put('jogodemesa',627,225,1.49,m,p0)
put('dez-reais',688,658,1,'custa dez reais',j)
put('percentual-10',1112,274,1,'cartaz da loja',p0,'oferta')
put('oferta',1088,419,.73,'dez por cento de desconto',p0,'palavra')
gest(D,'Vou ganhar','comemorar',1.62)
gest(H,j,'pensar',2.06)
gest(D,'o jogo sairia','cara-surpresa',1.35)
put('zero-reais',687,658,1,j,p0)
put('painel-cem',680,155,1,p0,n)
put('fileira',698,173,1,'são dez de cada cem',n)
put('percentual-10',797,736,1,'uma fileira',n,'fileira-dez')
shot('painel-cem',1.19,956,487,p0,n,'detalhe')
put('espaco-desconto',1013,584,1,n,t)
put('dez-reais',556,584,1,n,'Dedé paga nove','preco-inicial')
put('nove-reais',574,584,1,'Dedé paga nove',t)
put('percentual-10',795,177,1,n,t,'parte')
for k in range(10):
 opts={} if k!=9 else dict(mover=[move(l,1185,676,.68,56)])
 put('metal-1',450+k*103,327,.62,at(u,.202*k),t,'real-'+str(k),**opts)
shot('parte',1.21,965,488,n,q,'detalhe')
gest(D,q,'pensar',2.55,junto=True)
gest(H,q,'escuta',2.42,junto=True)
gest(D,'Dedé paga nove','comemorar',1.18)
put('porcentagem',632,251,1.25,t,i)
put('metal-1',1066,217,1.4,t,i,'dinheiro')
put('tamanho',453,219,1,i,z)
gest(H,i,'apresentar',1.61)
put('associar',405,188,1,z,f)
put('onde-tocar',783,188,1,'cartão do painel',f)
put('cursor',1023,387,.71,z,f,'toque-cartao',mover=[move(at('Depois toque',.29),1293,634,.6)])
shot('associar',1.22,966,481,z,f,'detalhe')
put('painelmeio',679,173,1,f,'mais uma das quatro','azul')
put('painelsoma',679,173,1,'mais uma das quatro',y,'dois-tons',seca=True)
put('jogodemesa',689,101,.74,y,w,'volta-jogo')
put('dez-reais',974,136,1,y,w,'volta-preco')
put('area-pagar',484,337,1,y,w)
put('area-desconto',994,337,1,y,w)
for k in range(10):put('coin',496+k%5*89,522+k//5*91,.69,y,w,'ficha-'+str(k))
put('selecionar',980,323,1,'Passe para o desconto',w,'onde')
shot('area-pagar',1.2,962,468,y,w,'detalhe')
put('vinte-preco',795,136,1,w,None)
put('vintereais',490,305,1,w,None)
shot('vintereais',1.23,967,459,w,None,'detalhe')
finish(2,[('paineltodo','Retomar o painel inteiro.'),('jogodemesa','Descobrir o preço do jogo.'),('oferta','Reconhecer dez por cento na loja.'),('fileira','Marcar uma entre dez fileiras.'),('real-9','Tirar uma das dez moedas.'),('tamanho','Comparar a mesma fração de preços diferentes.'),('associar','Ligar cada área ao percentual.'),('dois-tons','Somar duas partes sem repetir quadrados.'),('area-desconto','Encontrar o grupo do desconto.'),('vintereais','Dividir o novo preço em dez grupos iguais.')])
