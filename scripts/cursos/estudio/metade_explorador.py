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
 (DEST/f'olitef-explorador-fundamentos-a05-p{parte:02}.json').write_text(json.dumps(c.r,ensure_ascii=False,indent=2)+'\n','utf8')

def inicia(atores):
 c.r=start(atores)
 c.r['cenario']='clube-vila-rua'
 return c.r
def faixa(text,w=410,cor=WHITE):
 return rect(8,7,w-17,96,23,cor)+label(text,w/2,76,60,NAVY,w-44)

def moeda(x,y,k=.88):return g(item('coin'),x-60*k,y-60*k,k)
def time(x,y,verde):
 return d(x,y,37,BLUE) if not verde else p(f'M{x} {y-41}l44 78h-88Z',DARK)
def campo(verde,nome):
 return rect(9,9,441,430,40,'#d6f8ef' if verde else '#dcedff')+label(nome,229,96,55,DARK if verde else NAVY,407)
car=ob('M34 164L44 113Q52 94 93 89L124 43Q137 23 172 23H247Q277 24 306 88L350 104Q368 111 368 175H34Z',RED,9)
car+=ob('M125 87L145 53Q148 48 173 48H198V87Z',SKY)+ob('M217 48H242Q257 49 278 87H217Z',SKY)+rect(18,165,365,21,10,GOLD)
car+=rect(326,119,39,23,10,WHITE,4)+rect(44,119,23,17,6,ORANGE,3)+spark(207,137,.94,WHITE)+arc('M90 98L131 98','#ffadbd',7)
for x in [105,293]:car+=ring(x,177,47,NAVY,1)+ring(x,177,30,WHITE)+d(x,177,13,SKY)
equipes=time(53,114,False)+time(218,114,True)+ring(136,121,31,DARK,1)+g(item('coin'),99,82,.62)
extras=dict(carrinho=(car,401,232),equipes=(equipes,272,214))
for i in range(2):
 s('area-'+['azul','verde'][i],campo(i,['Grupo azul','Grupo verde'][i]),462,451)
 s('area-'+['pagar','desconto'][i],campo(i,['Preço a pagar','Desconto'][i]),462,451)
novas=rect(14,136,445,334,38,'#dcedff')+rect(497,136,445,334,38,'#d6f8ef')
for i in range(8):novas+=moeda(153+166*(i%2)+483*(i//4),230+144*(i//2%2),1.21)
novas+=moeda(405,65,1.05)+moeda(549,65,1.05)
oferta=rect(12,9,935,360,40,CREAM)+''.join(moeda(110+i%5*183,101+i//5*177,1.42) for i in range(10))
extras.update(duasNovas=(novas,962,487),outraOferta=(oferta,962,384))
for nome,(svg,w,h) in extras.items():s(nome.lower(),svg,w,h)
(ART/'explorador/metade-vila.json').write_text(json.dumps({n:f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}">{a}</svg>' for n,(a,w,h) in extras.items()},indent=2)+'\n','utf8',newline='\n')


s('lado-azul',rect(8,8,377,277,35,'#deedff')+time(73,62,False)+label('Azul',222,83,58,NAVY),396,296)
s('lado-verde',rect(8,8,377,277,35,'#daf8ed')+time(73,62,True)+label('Verde',228,83,58,NAVY),396,296)
s('metade',faixa('Metade',381,GOLD),381,112)
s('contorno-metade',arc('M40 8H380Q414 8 414 42V264Q414 303 375 303H46Q10 303 10 265V39Q10 8 40 8Z',ORANGE,11),425,316)
for i in [3,4,6,8]:
 s('grupo-'+str(i),rect(8,8,180,108,25,WHITE)+label(str(i),98,91,84,NAVY),198,128)
a='Como dá para dividir'
m='Um jeito bom'
q='Pronto quatro'
v='cada parte é a metade'
z='Então a metade é'
j='Olha esta outra mesa'
h='Qual é a metade de seis'
w=at('Três Três',.32)
r=inicia([act(H,181,132,1.12),act(B,1414,301,.83),act(D,1680,253,.92),act(Z,1124,58,.64,at(z,-.76),j)])
r['tratamentoVoz']=dict(sha256='bc1988cdbe9b25467954a166923c30301ccb941241d2f4a58df3fa66c3157a8e',tempos=[[12.95,12.95],[13.46,13.38],[13.69,13.75],[14.44,14.13],[14.47,14.31],[14.67,14.67],[42.92,42.92],[43.48,43.34],[43.8,43.8]])
r['dialogos']=[dict(ator=Z,fala='Então a metade é sempre quatro?',tomada='fala-zappy-exp-fin-5')]
put('lado-azul',430,429,1,None,None)
put('lado-verde',884,429,1,None,None)
gest(H,1.52,'apresentar',1.75)
gest(B,'duas equipes','cara-curiosa',2.45)
gest(H,a,'escuta',2.62,junto=True)
gest(B,a,'pensar',3.37,junto=True)
gest(D,a,'cara-curiosa',3.48,junto=True)
put('grupo-8',752,109,1,'oito fichas',j)
put('grupo-6',752,109,1,j,None)
for n,tempos in [(8,[at('dar uma ficha',.1),at('para cada lado',.09),at('de novo e de novo',.15),at('de novo e de novo',1),at('uma para a azul',.05),at('uma para a verde',.05),at('assim por diante',.03),at('assim por diante',.68)]),(6,[at('Três para cada lado',i*.35) for i in range(6)])]:
 for i,em in enumerate(tempos):
  x=459+(i%2)*454+(4-n//2)*42+(i//2)*86
  put('coin',852-51*(n-1)+102*i-46,264,.77,None if n==8 else j,j if n==8 else None,'gincana-'+str(n)+'-'+str(i),mover=[move(em,x,581,.53,19)])
 for lado,x in enumerate([532,986]):put('grupo-'+str(n//2),x,746,.91,q if n==8 else 'O todo mudou',j if n==8 else None,'equipe-'+str(lado)+'-'+str(n))
shot('lado-azul',1.19,862,488,m,'Quando a gente reparte','detalhe')
put('contorno-metade',416,421,1,v,'depende de quantas')
put('metade',436,295,1,v,'depende de quantas')
gest(H,v,'apresentar',1.67,alvo='lado-azul')
gest(H,'Nem sempre','cara-curiosa',1.51)
for ator in [H,B,D]:
 gest(ator,h,'escuta' if ator==H else 'pensar',4.23,junto=True)
 gest(ator,w,'mostrar-tres',2.96)
finish(1,[('grupo-8','Contar as fichas da gincana.'),('lado-azul','Reconhecer o círculo da equipe azul.'),('lado-verde','Reconhecer o triângulo verde.'),('equipe-0-8','Conferir as quantidades iguais.'),('metade','Nomear a metade.'),('grupo-6','Mudar o total e prever o resultado.'),('equipe-1-6','Conferir a metade de seis.')])

s('retoma',g(campo(False,'Azul'),0,0,1)+g(campo(True,'Verde'),510,0,1)+''.join(moeda(103+127*(i%3)+510*(i//3),244,1.02) for i in range(6)),977,454)
s('tesoura',ring(32,33,21,RED)+ring(32,96,21,RED)+arc('M48 44L154 107M48 85L154 23',NAVY,17)+d(81,65,6,WHITE),170,136)
s('oferta',faixa('Desconto!',509,GOLD),509,118)
s('riscado',arc('M9 93L189 12',RED,12),201,112)
s('custo-dez',rect(9,9,227,119,23,WHITE)+label('10',82,99,87,NAVY)+moeda(180,66,.79),246,142)
s('custo-oito',rect(9,9,227,119,23,'#dbfff0')+label('8',77,99,87,NAVY)+moeda(163,66,.79),246,142)
s('vila-confere',b(10,15,336,102,33,NAVY)+b(10,7,336,102,33,'#1859cd')+label('Conferir',152,76,53,WHITE,225)+arc('M272 60L288 77L319 42',WHITE,8),362,127)
s('selecionar',arc('M43 9H442Q478 9 478 49V436Q478 467 442 467H43Q9 467 9 436V45Q9 9 43 9Z',ORANGE,14),490,480)

a='Olha só o que aconteceu'
m='Hoje a vitrine'
v='Agora o carrinho'
q='Quanto a loja tirou'
l=at('Duas fichas Vamos',.32)
j='Vamos ver na mesa'
n='A gente separa oito'
t='São dois grupos diferentes'
h='um é o que você paga'
w='e o outro é o que sai'
e='Agora é a sua vez'
z='Primeiro as oito fichas'
y='Toque numa ficha'
f='E se chegarem'
k='Depois vem o carrinho'
u='E se o desconto'
r=inicia([act(H,205,137,1.11),act(D,1650,218,.99,a,z)])
r['dialogos']=[dict(ator=D,fala='Oba, o carrinho ficou mais barato!',tomada='fala-dede-exp-fin-5',retiming=[[0,0],[.06,.19],[.07,.31],[.10,.76],[.17,.85],[1.11,.87],[1.12,.91],[1.13,.95],[1.14,1],[1.17,1.104],[1.21,1.21],[1.5,1.50],[1.69,1.69],[1.78,1.85],[2.06,2.08],[2.07,2.17],[2.10,2.45],[2.72,2.69]])]
put('retoma',496,219,1,None,a)
put('duvida',887,641,.83,'grupos de tamanhos',a)
gest(H,1.13,'apresentar')
put('carrinho',670,297,1.47,a,j,'brinquedo')
put('custo-dez',674,675,1,'custava dez',j)
put('oferta',709,122,1,'cartaz desconto',j)
put('riscado',691,688,1,v,j)
put('custo-oito',1007,675,1,'custa oito',j)
shot('brinquedo',1.3,965,469,m,at('Oba o carrinho',-.25),'detalhe')
gest(H,'Dedé quer um carrinho','apresentar',1.78,alvo='brinquedo')
gest(D,'Oba o carrinho','comemorar',1.32)
gest(H,q,'escuta',2.75,junto=True)
gest(D,q,'pensar',2.91,junto=True)
gest(H,l,'mostrar-dois',1.58)
put('area-pagar',484,363,1,j,z)
put('area-desconto',994,363,1,j,z)
for i in range(10):
 x=502+(i%4)*106 if i<8 else 1117+(i-8)*114
 d1=at(n,.03+i*.25) if i<8 else at('as que sobram',.2+(i-8)*.44)
 put('coin',707+i%5*105,107+i//5*107,.86,j,z,'valor-'+str(i),mover=[move(d1,x,521+i//4*129 if i<8 else 576,.54,19)])
put('tesoura',1157,187,.98,'são o desconto',z)
put('carrinho',561,137,.88,t,z,'pagamento')
put('selecionar',470,350,1,h,w,'primeiro')
put('selecionar',980,350,1,w,'Então quando','segundo')
shot('area-pagar',1.29,966,469,n,t,'detalhe')
gest(H,e,'apresentar',1.44)
put('area-azul',484,211,1,z,f)
put('area-verde',994,211,1,z,f)
for i in range(8):
 opts={}
 if i%4>=2:
  ordem={3:0,2:1,6:2,7:3}[i]
  em=at(y,.74) if not ordem else at('Deixe os dois grupos',.04+(ordem-1)*.42)
  opts=dict(mover=[move(em,1023+(ordem%2)*103,370+(ordem//2)*113,.58,49)])
 put('coin',510+i%4*103,370+i//4*113,.81,z,f,'mudar-'+str(i),**opts)
put('vila-confere',792,713,1,'Deixe os dois grupos',f)
put('cursor',1104,591,.68,y,f,'demonstrar',mover=[move(at(y,.08),877,435,.37),move(at(y,.78),1090,438,.72,74),move(at('e toque em Conferir',.06),1010,774,.54)])
put('duasnovas',481,180,1,f,k)
put('carrinho',789,118,.77,k,u,'novo')
put('area-pagar',484,338,1,k,u,'preco-todo')
put('area-desconto',994,338,1,k,u,'oferta-jogo')
for i in range(10):put('coin',496+i%5*89,522+i//5*91,.69,k,u,'das-dez-'+str(i))
put('selecionar',980,323,1,'passe para o desconto',u,'destino')
put('carrinho',781,108,.89,u,None,'nova-oferta')
put('outraoferta',479,354,1,u,None)
shot('area-azul',1.25,965,508,z,f,'detalhe')
shot('duasnovas',1.39,964,444,f,k,'detalhe')
shot('preco-todo',1.21,974,467,k,u,'detalhe')
shot('outraoferta',1.3,960,433,u,None,'detalhe')
finish(2,[('retoma','Retomar a metade de seis.'),('brinquedo','Descobrir o preço do carro.'),('riscado','Comparar o novo preço com o antigo.'),('area-pagar','Separar o que se paga.'),('area-desconto','Isolar o valor do desconto.'),('demonstrar','Passar uma ficha do azul ao verde.'),('duasnovas','Observar as duas extras.'),('oferta-jogo','Localizar o desconto.'),('outraoferta','Partir novamente de dez fichas.')])
