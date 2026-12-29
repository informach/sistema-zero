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
 (DEST/f'olitef-explorador-fundamentos-a15-p{parte:02}.json').write_text(json.dumps(c.r,ensure_ascii=False,indent=2)+'\n','utf8')

def inicia(atores):
 c.r=start(atores)
 c.r['cenario']='clube-vila-rua'
 return c.r
def faixa(text,w=410,cor=WHITE):
 return rect(8,7,w-17,96,23,cor)+label(text,w/2,76,60,NAVY,w-44)

def antiga(nome):
 return (BASE/f'art/aulas/estudio/clube-vila-{nome}.svg').read_text('utf8').split('>',1)[1].replace('</svg>','')
cofre=antiga('cofre-governo')
seta=antiga('seta-cofre')
def destino(orig,dest,k):
 return g(orig,3,23,.8)+g(seta,100,43,.54)+g(dest,187,9,k)
itens=dict(publicoVila=destino(item('paper'),cofre,.69),bancoVilaCdb=destino(item('paper'),item('bank'),1.05),estudoVila=destino(item('school'),cofre,.69))
for n,obj in itens.items():s(n.lower(),obj,324,146)
(ART/'explorador/educa-vila.json').write_text(json.dumps({n:f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 324 146">{obj}</svg>' for n,obj in itens.items()},indent=2)+'\n','utf8',newline='\n')

capelo=ob('M44 57V117Q116 172 189 117V58Z',BLUE)+ob('M10 54L118 7L228 54L118 103Z',NAVY)+arc('M118 57L211 91V139',GOLD,9)+ring(211,143,12,GOLD,4)
s('capelo',capelo,242,164)
s('duvida-vaga',rect(9,8,342,332,20,WHITE)+g(capelo,67,53)+label('Vaga?',181,289,68,NAVY),362,356)
s('educa-caderno',rect(9,8,341,332,20,CREAM)+g(capelo,65,51)+label('Educa+',180,293,73,NAVY),362,356)
s('site-tesouro',rect(11,12,863,442,32,WHITE)+b(30,33,822,113,19,BLUE)+label('Tesouro Direto',440,114,69,WHITE)+''.join(rect(58+264*i,169,230,234,16,SKY if i!=1 else CREAM,3)+g(art,89+264*i,203,.71 if i==1 else 1.35) for i,art in enumerate([item('paper'),capelo,item('paper')]))+rect(8,441,873,45,21,SKY),901,502)
s('nome-cdb',faixa('CDB',313),313,114)
s('nome-mesada',faixa('Todo mês',430),430,114)
s('cinco-anos',faixa('5 anos',349),349,114)
s('guardar-estudo',faixa('Guardar',357),357,114)
s('fim-mesada',faixa('Acabou',342,'#fff1c9'),342,114)
s('ano-cheio',rect(7,7,175,239,22,WHITE)+b(17,17,155,41,14,BLUE)+''.join(g(item('coin'),17+52*(i%3),64+44*(i//3),.36) for i in range(12)),192,260)
s('dez-da-avo',rect(8,7,392,169,23,CREAM)+''.join(g(item('coin'),19+75*(i%5),14+76*(i//5),.61) for i in range(10)),410,184)
s('certificado-banco',rect(9,10,405,231,19,WHITE)+g(item('paper'),25,35,1.47)+label('CDB',300,98,64,NAVY)+g(item('calendar'),238,114,.92),425,254)
s('tesouro-direto',faixa('Tesouro Direto',579),579,114)
cores=['#daecff','#dcfaee','#fff2c5']
for i,(obj,name) in enumerate([('previla','Prefixado'),('posvila','Selic'),('hibridovila','IPCA+')]):
 a=rect(8,8,322,393,26,WHITE)+b(21,21,296,184,19,cores[i])+g(antiga(obj),88,29,1.36)+label('Tesouro',170,279,50,NAVY)+label(name,170,355,61,NAVY,289)
 s('nome-publico-'+str(i),a,344,414)
s('cerca-prefixado',arc('M34 9H343Q373 9 373 40V416Q373 444 346 444H34Q8 444 8 417V38Q8 9 34 9Z',ORANGE,13),383,454)
s('data-fim',faixa('Até a data',440),440,114)

def tabela(i):
 a=rect(8,8,746,521,24,'#eff9ff')
 for j,col in enumerate([['','Família','Mesada'],['Antes','Guarda','Ainda não'],['5 anos','Recebe por mês','Todo mês'],['Depois','Já recebeu','Acabou']]):
  for k,txt in enumerate(col):
   x=31+174*j
   y=33+84*k
   if not txt:continue
   a+=b(x,y,167,78,14,(DARK if j==i+1 else '#daeaff') if not k else '#c0fae2' if j==i+1 else '#daeaff' if not j else WHITE)
   if j>i+1 and k:txt='?'
   if txt=='Recebe por mês':a+=label('Recebe',x+83,y+32,34,NAVY)+label('por mês',x+83,y+67,34,NAVY)
   else:a+=label(txt,x+83,y+54,39,WHITE if not k and j==i+1 else NAVY,151)
 if i==2:return a+label('Quando recebe todo mês?',379,331,42,NAVY)+''.join(rect(149,352+55*h,461,47,14,WHITE,2)+label(txt,378,389+h*55,37,NAVY) for h,txt in enumerate(['Antes dos estudos','Durante 5 anos','Para sempre']))
 if i==0:a+=ajuda(306)
 y=415-i*85
 return a+b(195,y,370,79,23,BLUE)+label('Depois' if i else '5 anos',351,y+55,47,WHITE)+arc(f'M478 {y+41}h53l-22 -22M531 {y+41}l-22 22',WHITE,7)
def ajuda(y):
 return rect(240,y,283,64,16,WHITE,3)+arc(f'M262 {y+19}v25l16 -12Z',NAVY,5)+label('Ver como',398,y+46,39,NAVY)
for i in range(3):s('mesada-'+str(i),tabela(i),770,545)
def verificar(y):return b(244,y,277,66,19,'#dceaff')+label('Conferir',382,y+49,40,NAVY)
a=rect(9,8,750,655,29,'#eff9ff')
for i,(obj,txt) in enumerate(zip(itens.values(),['Título público','CDB','Educa+'])):
 a+=rect(44,26+90*i,675,80,18,WHITE,3)+g(obj,78,29+90*i,.51)+label(txt,459,82+90*i,44,NAVY)
for i,txt in enumerate(['O banco','O governo']):
 a+=rect(40+i*353,311,327,157,18,cores[i],3)+label(txt,204+i*353,359,43,NAVY)+label('devolve',204+i*353,405,43,NAVY)+label('+',204+i*353,451,42,BLUE)
s('setas-cdb',a+ajuda(490)+verificar(574),773,681)
a=rect(9,8,750,690,29,'#eff9ff')
for i,(obj,txt,nome) in enumerate([('posvila','Segue a Selic','Tesouro Prefixado'),('previla','Taxa decidida antes','Tesouro IPCA+'),('hibridovila','IPCA mais uma taxa fixa','Tesouro Selic')]):
 a+=rect(44,26+90*i,675,80,18,WHITE,3)+g(antiga(obj),101,29+90*i,.6)+label(txt,431,82+90*i,44,NAVY,484)
 a+=rect(38,312+i*74,690,65,21,cores[i],2)+label(nome,327,358+74*i,43,NAVY)+label('+',666,358+74*i,46,BLUE)
s('regras-publicas',a+ajuda(545)+verificar(622),773,715)

m='Uma escolha'
a='A compra é feita'
n='Ele se chama'
u='A família guarda'
v='Depois a partir'
q='Essa mesada dura'
y=at('Dura cinco anos',.14)
k='O Educa Mais ajuda'
r=inicia([act(H,212,135,1.1),act(D,1653,190,1.07)])
r['dialogos']=[dict(ator=D,fala='Eu quero estudar os dinossauros!',tomada='fala-dede-exp-fin-15',retiming=[[0,.04],[.14,.16],[.42,.46],[.86,.92],[.94,1.07],[1.98,2.03],[2.24,2.24]])]
put('avo',526,259,1.39,None,m)
put('metalivro',1024,387,1.69,None,m,mover=[move('Eu quero estudar',1147,243,.84,16)])
gest(D,'Eu quero estudar','comemorar',1.91)
put('caminho-tesouro',544,278,1.39,m,a)
put('nome-titulo',692,646,1,'com um título público',a)
put('site-tesouro',515,209,1,a,n)
put('educa-caderno',712,191,1.36,n,u)
shot('educa-caderno',1.69,961,461,n,u,'detalhe')
put('educa-caderno',978,276,1.1,u,v,'titulo-educa')
put('guardar-estudo',526,210,1,u,v)
for i in range(4):
 put('coin',490+106*i,445,.82,at('um pouco por vez',.23*i),v,'reserva-'+str(i),mover=[move(at('durante muitos',.24*i),1024+83*i,655,.56,39)])
put('nome-mesada',745,147,1,v,k)
for i in range(5):put('ano-cheio',448+210*i,339,1,at('o dinheiro volta',.55*i),k,'ano-'+str(i))
put('cinco-anos',785,684,1,'durante cinco anos','e acaba')
gest(H,q,'escuta',4.6,junto=True)
gest(D,q,'pensar',4.49,junto=True)
gest(D,y,'mao-pare',1.57)
put('fim-mesada',795,686,1,'e acaba',k)
put('educa-caderno',557,250,1,k,None,'ajuda-estudo')
put('wallet',645,626,1.4,k,None)
put('duvida-vaga',1003,250,1,'mas não garante',None)
gest(H,'São duas coisas','mostrar-dois',1.47)
gest(D,'conseguir a vaga','pensar',1.1)
finish(1,[('metalivro','Dedé retoma o livro dos dinossauros.'),('site-tesouro','O programa na internet é como uma vitrine.'),('reserva-0','A família junta dinheiro aos poucos.'),('ano-4','Cada um dos cinco anos tem doze meses.'),('fim-mesada','As parcelas acabam.'),('duvida-vaga','Ter ajuda para pagar não garante a vaga.')])

m='Mas um banco'
n='A avó de Debinha'
u='O banco combinou'
h='O banco deu'
v='Esse empréstimo'
w='Olha a seta'
q='Quem precisa devolver'
y=at('O banco Foi ele',.29)
k='No título público'
a='Os dois são'
r=inicia([act(H,217,135,1.1),act(B,1654,182,1.07,n,None)])
intro('quem pega emprestado')
put('caminho-tesouro',543,249,1.35,'quem pega emprestado',m)
put('bank',787,315,2.76,m,n)
put('avo',460,245,1.34,n,h,'vovo-chega')
put('bank',1124,293,2.46,n,h,'recebe-dez')
put('dez-da-avo',690,544,1,'entregou dez',h,'dez-na-mao',mover=[move('a um banco da Vila',1042,586,.95,0)])
put('calendar',807,221,1.37,u,h)
put('coin',821,483,1.26,'com um juro',h,'um-juro')
put('certificado-banco',613,256,1.62,h,w)
shot('certificado-banco',1.6,954,477,h,w,'detalhe')
put('avo',466,228,1.36,w,k,'vovo')
put('bank',1204,303,2.49,w,k,'emprestado')
put('seta-cofre',772,343,1.95,w,y)
put('nome-cdb',799,172,1,w,k)
put('dez-da-avo',531,666,.86,w,k,'ida-volta',mover=[move('saem da avó',1136,664,1.58),move(at('Foi ele',.24),539,663,1.03)])
gest(B,w,'apresentar',2.87,alvo='seta-cofre')
gest(H,q,'escuta',6.65,junto=True)
gest(B,'a avó ou o banco','pensar',4.52,junto=True)
put('via-volta',733,404,1.08,y,k)
put('coin',1300,554,.86,y,k,'volta-juro',mover=[move(at('Foi ele',.24),669,544,1.03)])
gest(B,y,'comemorar',1.09)
put('nome-cdb',575,322,.91,k,None,'cdb')
put('bancovilacdb',1022,263,1.27,k,None)
put('nome-titulo',456,563,1,k,None)
put('publicovila',1022,498,1.27,k,None)
put('regra-renda',731,128,1,a,None)
gest(H,'quem devolve é o governo','apresentar',1.75,alvo='publicovila')
gest(B,'o que muda','apresentar',1.27,alvo='bancovilacdb')
finish(2,[('dez-na-mao','As dez fichas da avó chegam ao banco.'),('certificado-banco','O CDB registra o combinado.'),('via-volta','A seta volta após a pausa.'),('volta-juro','O banco devolve as fichas com um juro.'),('bancovilacdb','O CDB é um empréstimo ao banco.'),('publicovila','No título público o governo recebe o dinheiro.')])

m='a loja dos títulos'
n='A família vai esperar'
a='Lá tem mais'
u='São as mesmas'
k='O primeiro é'
v='O segundo é'
h='O terceiro mistura'
w='A avó de Dedé'
q='Qual dos três'
y=at('O Prefixado O nome',.3)
z='Agora é a sua vez'
e='Primeiro acompanhe'
j='e depois no botão'
f=at('No jogo das setas',.48)
t='E no último desafio'
r=inicia([act(H,218,135,1.1),act(B,1664,181,1.06,u,z)])
intro(m)
put('site-tesouro',521,199,1,m,n)
put('calendar',806,213,2.42,n,a)
put('data-fim',733,576,1,n,a)
put('site-tesouro',521,199,1,a,u,'vitrine-regras')
gest(H,'o nome de cada','apresentar',1.84)
for i in range(3):
 put('contrato-'+str(i),424+i*366,252,1,u,k,'antigo-'+str(i))
for i,(de,ate) in enumerate([(k,v),(v,h),(h,w)]):
 key='nome-publico-'+str(i)
 put(key,504,212,1.29,de,ate)
 shot(key,1.43,951,492,de,ate,'detalhe')
put('previla',1118,229,1.92,k,v,'travado')
put('valor-fixo',993,545,1,'a taxa já',v)
put('maestro-1',1028,216,.98,v,h)
put('selic',1066,571,1,'acompanha a Selic',h)
put('cestavila',1019,206,.95,h,w)
put('mais-taxas',1162,445,.91,'e soma uma',w)
put('valor-fixo',990,561,1,'e soma uma',w,'parte-fixa')
for i in range(3):put('nome-publico-'+str(i),420+i*368,255,1,w,e,'qual-'+str(i))
gest(H,q,'escuta',5.21,junto=True)
gest(B,q,'pensar',5.09,junto=True)
put('cerca-prefixado',400,235,1,y,z)
gest(H,y,'apresentar',1.42,alvo='qual-0')
gest(B,y,'comemorar',1.02)
for key,x0,y0,zoom,de,ate in [('mesada-0',575,209,1.4,e,j),('mesada-1',575,209,1.4,j,at('que diz Depois',.55)),('mesada-2',575,209,1.4,at('que diz Depois',.55),f),('setas-cdb',574,143,1.2,f,t),('regras-publicas',574,131,1.14,t,None)]:
 put(key,x0,y0,1,de,ate,seca=True)
 shot(key,zoom,960,488,de,ate,'detalhe')
put('cerca-etapa',751,609,.94,'toque em cinco anos',j,'abrir-anos')
put('cerca-etapa',751,524,.94,at(j,.24),at('que diz Depois',.55),'abrir-depois')
put('grupos-tres',589,154,.99,f,'e em quem')
put('cerca-taxas',597,443,1,'e em quem',t)
put('grupos-tres',589,143,.99,t,'e depois no nome','opcoes')
put('cerca-tres-lugares',598,433,1,'e depois no nome','Quando terminar cada')
put('cerca-confirma',807,749,1,'Quando terminar cada',None)
finish(3,[('vitrine-regras','Há vários títulos na vitrine.'),('antigo-0','Os desenhos retomam os bilhetes do time.'),('travado','A taxa do Prefixado é definida na compra.'),('maestro-1','O segundo título segue a Selic.'),('parte-fixa','O IPCA se combina com uma taxa fixa.'),('qual-0','O primeiro título só recebe destaque na resposta.'),('mesada-0','A primeira coluna abre o período de cinco anos.'),('setas-cdb','Os cartões indicam quem recebeu o empréstimo.'),('regras-publicas','Cada regra vai para o nome de um título.')])
