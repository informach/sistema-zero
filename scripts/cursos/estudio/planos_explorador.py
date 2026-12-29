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
 (DEST/f'olitef-explorador-fundamentos-a04-p{parte:02}.json').write_text(json.dumps(c.r,ensure_ascii=False,indent=2)+'\n','utf8')

def inicia(atores):
 c.r=start(atores)
 c.r['cenario']='clube-vila-rua'
 return c.r
def faixa(text,w=410,cor=WHITE):
 return rect(8,7,w-17,96,23,cor)+label(text,w/2,76,60,NAVY,w-44)

# A mesma caixa e o mesmo livro no desafio e na história.
suco=rect(36,24,111,26,7,RED)+ob('M11 81L36 44H147L172 81V215H11Z',GOLD)+p('M146 50L168 82V211H132V81Z',ORANGE)+arc('M11 81H172M132 214V82L145 47',NAVY,5)
suco+=arc('M54 69V21L91 7',NAVY,17)+arc('M54 69V21L91 7',SKY,8)+d(71,153,44,WHITE)+ring(70,155,31,ORANGE,4)+p('M68 124Q71 95 101 99Q103 123 68 124',DARK)+arc('M48 152Q49 145 55 141',CREAM,6)+d(65,163,4,NAVY)+d(87,163,4,NAVY)+arc('M71 170Q76 175 81 170',NAVY,3)
livro=rect(12,13,162,196,13,DARK)+rect(15,182,158,28,12,CREAM)+rect(12,9,162,176,15,MINT)+b(28,12,10,170,5,DARK)+d(104,98,59,CREAM)
livro+=ob('M70 120L52 102L76 98L62 74L88 73L83 48L111 63',GOLD,4)+ob('M68 148Q68 47 110 57Q129 58 134 82Q160 83 155 108Q153 126 109 122L110 157Q91 161 68 148Z','#70c750',5)
livro+=d(110,83,10,WHITE)+d(112,84,6,NAVY)+d(144,96,3,NAVY)+arc('M117 105Q130 117 151 107',NAVY,4)+d(94,102,6,'#ff9b79')+spark(142,38,.49)+spark(58,156,.36)
extras={}
for nome,elementos in [('caixaSuco',suco),('metaLivro',livro)]:
 s(nome.lower(),elementos,184,224)
 extras[nome]='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 184 224">'+elementos+'</svg>'
(ART/'explorador/planos-vila.json').write_text(json.dumps(extras,indent=2)+'\n','utf8',newline='\n')


def vitrine(nome,cor):
 a=rect(37,67,367,398,18,WHITE)+b(53,137,335,215,18,'#e2f5ff')
 a+=ob('M13 92L49 12H393L428 92Z',cor)
 for i in range(7):
  x=13+i*59
  if i%2:a+=p(f'M{x} 91L{49+49*i} 15H{98+49*i}L{x+58} 91Z',WHITE)
  a+=b(x,85,60,37,14,WHITE if i%2 else cor)
 return a+rect(99,35,239,73,20,CREAM)+label('Loja '+nome,219,89,52,NAVY)+g(suco,153,156,.76)+rect(6,331,428,30,9,cor)
s('loja-a',vitrine('A',RED),442,476)
s('loja-b',vitrine('B',MINT),442,476)
def frete(num):
 a=rect(8,9,404,128,29,WHITE)+ob('M110 48H145L174 79V98H110Z',SKY)+rect(31,30,90,69,9,GOLD)+rect(134,60,13,14,3,WHITE,2)+spark(77,65,.76,WHITE)
 for x in [60,142]:a+=ring(x,102,15,NAVY,3)+d(x,102,7,WHITE)
 return a+label('+ R$ '+str(num),294,90,54,NAVY,200)
for v in [0,6]:s('frete-'+str(v),frete(v),420,146)
s('cesta',item('basket'))
for n in range(10,17):
 s('conta-'+str(n),label(str(n),106,110,118,NAVY),212,127)
 if n in [10,14]:s('custo-'+str(n),label('R$ '+str(n),143,64,62,NAVY),286,85)
 if n in [14,16]:s('total-'+str(n),rect(8,8,416,102,22,MINT if n==14 else CREAM)+label('Total  R$ '+str(n),216,79,61,NAVY,391),434,121)
s('marca-total',arc('M11 29Q11 9 32 9H201Q223 9 223 29V97Q223 117 201 117H31Q11 117 11 97Z',DARK,12)+spark(220,18,.6),239,128)
def tabela(linhas):
 a=rect(9,9,1002,418,36,'#eaf6ff')
 for j,row in enumerate(linhas):
  for i,txt in enumerate(row):
   if not txt and not j:continue
   x=27+i*244;y=28+j*129
   a+=b(x,y,234,119,25,WHITE if i*j else '#cde7ff')+label(txt,x+117,y+79,56 if j else 49,NAVY,216) if txt else b(x,y,234,119,25,WHITE)
 return a
s('lojas',tabela([['','Preço','Entrega','Total'],['Loja A','10','',''],['Loja B','14','','']]),1022,441)
for v in [0,6]:s('soma-'+str(v),label('+ '+str(v),94,80,77,NAVY),188,96)
s('pista-fichas',''.join(ring(68+119*i,70,48,CREAM,4) for i in range(6)),740,144)
s('trio',g(item('basket'),8,51,2.1)+g(suco,276,38,1.25)+g(item('apple'),524,86,1.8),760,340)

a='Ela achou a mesma caixa'
q='Qual parece mais barata'
z=q
j='tem mais um número'
u='a loja B entrega'
v='A entrega também'
m='Vamos juntar'
t='Conte comigo'
l='A loja B continua'
h='Agora com tudo junto'
f=at('A loja B Antes',.32)
e='Antes de escolher'
r=inicia([act(H,202,136,1.11),act(B,1688,231,.96),act(Z,432,226,.61,z,j)])
r['dialogos']=[dict(ator=Z,fala='Dez é menos que catorze, eu levo a da loja A!',tomada='fala-zappy-exp-fin-4')]
r['tratamentoVoz']=dict(sha256='ef988574b1f45310617105662ecf9c08258d719e7e0e4c8220c9798b2bb98dab',tempos=[[16.16,16.16],[16.81,17.12],[16.87,17.55],[17.27,18.15],[18.18,18.18],[18.87,18.87],[41.4,41.4],[41.83,41.56],[42.16,42.05],[42.22,42.22]])
put('trio',513,234,1.18,None,a)
gest(H,.38,'apresentar')
gest(B,1.35,'cara-curiosa',1.75)
for i,x in enumerate([518,1002]):
 nome=['a','b'][i]; valor=[10,14][i]; frete=[6,0][i]
 put('loja-'+nome,x,122,1,a,m)
 put('custo-'+str(valor),x+76,498,1,['Na loja A custa','e na loja B custa'][i],m)
 put('frete-'+str(frete),x+13,617,1,[j,u][i],m,mover=[move(at([j,u][i],.32),x+13,602,.51,13)])
 put('loja-'+nome,x,102,1,e,None,'volta-'+nome)
 put('custo-'+str(valor),x+76,478,1,e,None,'custa-'+nome)
 put('frete-'+str(frete),x+13,582,1,e,None,'entrega-'+nome)
 put('total-'+str(valor+frete),x+5,749,1,e,None,'final-'+nome)
shot('loja-a',1.68,982,374,a,q,'detalhe')
gest(H,q,'escuta',2.4,junto=True)
gest(B,q,'pensar',2.87,junto=True)
gest(H,'Espera aí','cara-surpresa',1.4)
gest(H,j,'apresentar',1.53,alvo='frete-6')
shot('frete-6',1.39,961,452,'a loja A cobra',v,'detalhe')
gest(B,v,'cara-curiosa',2.3)
put('lojas',449,167,1,m,e)
put('soma-6',985,331,1,'mais seis Conte',e)
put('soma-0',985,460,1,l,e)
put('pista-fichas',532,665,1,t,h)
conta=['onze','doze','treze','catorze quinze','quinze','dezesseis']
put('conta-10',1251,674,.87,t,conta[0],'partida',seca=True)
for i,palavra in enumerate(conta):
 put('coin',542+i*119,677,.97,palavra,h,'passo-'+str(i),seca=True)
 put('conta-'+str(11+i),1251,674,.87,palavra,conta[i+1] if i<5 else h,'contagem-'+str(i),seca=True)
put('conta-16',1200,318,1,at('dezesseis',.45),e,'total-loja')
put('conta-14',1200,447,1,'continua em catorze',e,'outra-loja')
put('marca-total',1205,450,1,f,e)
shot('lojas',1.47,965,485,t,h,'detalhe')
gest(H,m,'apresentar',2.2)
gest(H,h,'escuta',2.55,junto=True)
gest(B,h,'pensar',2.65,junto=True)
gest(H,f,'apresentar',1.35)
finish(1,[('trio','Reconhecer o suco do piquenique.'),('loja-a','Comparar o mesmo produto.'),('custo-14','Observar os dois preços.'),('frete-6','Descobrir o custo de entrega.'),('frete-0','Identificar a entrega grátis.'),('lojas','Juntar o frete ao preço.'),('pista-fichas','Contar do onze ao dezesseis.'),('marca-total','Conferir o menor total depois da pausa.'),('final-b','Voltar às lojas com os totais.')])

# O contador de seis janelas permanece na mesma escala ao receber o depósito.
porco=rect(146,365,124,93,31,'#ff93ad')+rect(654,365,124,93,31,'#ff93ad')+arc('M95 240C-6 230 75 120 80 186Q80 242 10 166',NAVY,11)
porco+=ob('M244 67H680L826 10Q853 53 826 128C965 258 845 419 705 419H242C3 419 8 67 244 67Z','#ff99b9',9)+arc('M270 96H530','#ffcee5',15)
porco+=rect(313,60,248,14,7,NAVY)+d(796,142,21,NAVY)+d(790,136,7,WHITE)+d(748,170,19,'#ff6d8b')+rect(848,190,94,103,36,'#ff7599')+d(878,240,9,NAVY)+d(910,240,9,NAVY)+arc('M755 315Q793 351 826 311',NAVY,8)
porco+=rect(104,193,620,134,52,'#fff8fc')+''.join(ring(162+i*100,260,42,'#e5edff',3) for i in range(6))
s('cofre-seis',porco,960,468)
s('cabe-ficha',arc('M10 48A38 38 0 1 0 86 48A38 38 0 1 0 10 48',GOLD,13),96,96)
s('preco-livro',rect(9,7,300,111,31,WHITE)+label('6',92,95,99,NAVY)+g(item('coin'),145,9,.88),320,130)
for i,titulo in enumerate(['Hoje','1ª semana','2ª semana']):
 for k in [0,1]:
  a=rect(8,7,311,107,26,GOLD if k else WHITE)+label(titulo,164,82,57,NAVY,274)
  s('dia-'+str(i)+'-'+str(k),a,329,124)
def acao(t):
 return b(8,14,429,120,39,NAVY)+b(8,6,429,118,39,'#1859cd')+label(t,190,84,55,WHITE,297)+arc('M358 65H404M385 45L405 65L385 86',WHITE,9)
for nome,titulo in [('frete','Entrega'),('tudo','Total'),('semana','1ª semana'),('proxima','2ª semana')]:
 s('botao-'+nome,acao(titulo),447,143)
s('jogo-gratis',tabela([['','Preço','Entrega','Total'],['Loja A','10','+ 0','?'],['Loja B','14','+ 0','?']]),1022,441)
for i in range(2):
 s('jogo-lojas-'+str(i),tabela([['','Preço','Entrega','Total'],['Loja A','10','+ 6' if i else '?','?'],['Loja B','14','+ 0' if i else '?','?']]),1022,441)
 s('jogo-cofre-'+str(i),tabela([['','Hoje','1ª semana','2ª semana'],['Guardou','2','4' if i else '?','?'],['Meta','6','6' if i else '?','?']]),1022,441)

a='Dedé quer um livro'
m='Olha o cofrinho'
j='Quantas fichas'
u=at('Faltam quatro',.32)
h='O livro é a meta'
k='Então ele fez'
t='Toda semana eu'
v='Quando a gente põe'
l='Aqui vamos brincar'
f='Na primeira semana mais'
w='Com o plano'
e='Agora é a sua vez'
z='Primeiro compare'
y='Depois ajude'
q='Toque na primeira'
r=inicia([act(H,209,135,1.11),act(D,1671,208,1.01,a,z)])
r['dialogos']=[dict(ator=D,fala='Toda semana eu vou guardar mais duas fichas!',tomada='fala-dede-exp-fin-4')]
put('loja-b',533,182,1.09,None,a)
put('custo-14',615,591,1,None,a)
put('wallet',1074,323,2.27,None,a)
put('duvida',1287,275,1.05,'ainda falta dinheiro',a)
gest(H,'Mas e quando','cara-curiosa',1.65)
gest(H,'Vamos fazer um plano','apresentar',1.29)
put('metalivro',574,200,2.02,a,m,'livro')
put('preco-livro',602,666,1,'que custa seis',m)
put('cofre-seis',974,279,.52,'já guardou duas',m,'pequeno')
for i in range(2):put('coin',1027+i*52,387,.45,'já guardou duas',m,'mini-'+str(i))
put('cofre-seis',462,249,1,m,z)
for i in range(2):put('coin',571+i*100,456,.89,m,z,'comeco-'+str(i))
shot('cofre-seis',1.61,953,490,m,j,'detalhe')
gest(D,j,'pensar',3.82,junto=True)
gest(H,'Mostre nos dedos','escuta',3.52,junto=True)
gest(H,u,'mostrar-quatro',2.57)
gest(D,u,'mostrar-quatro',2.49)
for i in range(4):
 put('cabe-ficha',776+i*100,461,1,at('Faltam quatro',.35+i*.39),h,'vazio-'+str(i))
put('metalivro',1279,56,.73,h,z,'sonho')
gest(D,'meta de Dedé','cara-curiosa',1.46)
gest(H,k,'apresentar',1.32)
for i in range(3):
 put('dia-'+str(i)+'-'+str(int(i==0)),458+334*i,743,1,k,f if i<2 else z,'semana-'+str(i))
 if i<2:put('dia-'+str(i)+'-'+str(i),458+334*i,743,1,f,z,'passou-'+str(i),seca=True)
put('bank',604,64,1.53,v,l)
for i in range(2):
 put('coin',849+i*116,114,.89,t,z,'deposito-'+str(i),mover=[move(at(f,.58+i*.5),771+i*100,456,.78,15)])
gest(H,v,'apresentar',1.7)
shot('cofre-seis',1.17,963,487,l,w,'detalhe')
gest(D,w,'pensar',2.39)
gest(H,'olhar o calendário','apresentar',1.88,alvo='passou-1')
gest(H,e,'apresentar',1.28)
for nome,peca,btn,seg,inicio,um,dois,fim in [
 ('lojas','caixasuco','frete','tudo',z,'Toque em Entrega','depois em Total',y),
 ('cofre','metalivro','semana','proxima',y,q,'depois na segunda',None)]:
 put(peca,732,89,.65,inicio,fim,'assunto-'+nome)
 if nome=='cofre':put('cofre-seis',916,82,.34,inicio,fim,'volta')
 else:
  put('frete-0',938,109,.67,'se a entrega ficar',fim,'gratis')
  put('jogo-gratis',448,252,1,'se a entrega ficar',fim,'sem-custo',seca=True)
 put('jogo-'+nome+'-0',448,252,1,inicio,dois,'tela-'+nome)
 put('jogo-'+nome+'-1',448,252,1,dois,'se a entrega ficar' if nome=='lojas' else fim,'seguinte-'+nome,seca=True)
 put('botao-'+btn,759,725,.91,inicio,dois,'toque-'+nome)
 put('botao-'+seg,759,725,.91,dois,'se a entrega ficar' if nome=='lojas' else fim,'avance-'+nome,seca=True)
 put('cursor',1211,819,.57,um,'se a entrega ficar' if nome=='lojas' else fim,'seta-'+nome,mover=[move(at(um,.05),1085,779,.43),move(at(dois,.01),1131,827,.25),move(at(dois,.34),1087,778,.37)])
 shot('assunto-'+nome,1.13,966,496,inicio,fim,'detalhe')
for i in range(2):put('coin',953+i*34,152,.29,y,None,'reinicio-'+str(i))
finish(2,[('livro','Ver o livro de dinossauros do Dedé.'),('preco-livro','Fixar a meta de seis fichas.'),('cofre-seis','Observar o que já está guardado.'),('vazio-3','Contar os quatro lugares depois da tentativa.'),('deposito-0','Guardar duas fichas por semana.'),('passou-1','Marcar o primeiro depósito.'),('toque-lojas','Localizar Entrega e Total.'),('toque-cofre','Voltar a duas fichas antes de avançar as semanas.')])
