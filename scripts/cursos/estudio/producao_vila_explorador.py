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
 (DEST/f'olitef-explorador-fundamentos-a10-p{parte:02}.json').write_text(json.dumps(c.r,ensure_ascii=False,indent=2)+'\n','utf8')

def inicia(atores):
 c.r=start(atores)
 c.r['cenario']='clube-vila-rua'
 return c.r
def faixa(text,w=410,cor=WHITE):
 return rect(8,7,w-17,96,23,cor)+label(text,w/2,76,60,NAVY,w-44)

chave=ob('M34 147L97 84Q80 51 106 25Q121 9 142 14L121 39L128 60L150 65L172 42Q179 69 159 90Q142 109 116 102L53 165Q34 182 20 165Q6 149 25 135Z','#a4dbf6',8)+ring(35,153,6,WHITE,4)
roda=ring(94,96,76,NAVY)+d(94,96,65,WHITE)+d(94,96,57,SKY)+arc('M94 39V153M37 96H151M54 56L134 136M54 136L134 56',WHITE,7)+ring(94,96,13,ORANGE)
extras=dict(consertoVila=(roda+chave,190,188))
s('chave-roda',chave,190,188)
s('roda',roda,190,188)
s('factory',item('factory'))
for n,(a,w,h) in extras.items():s(n.lower(),a,w,h)
(ART/'explorador/producao-vila.json').write_text(json.dumps({n:f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}">{a}</svg>' for n,(a,w,h) in extras.items()},indent=2)+'\n','utf8',newline='\n')


forno=rect(7,7,350,324,24,SKY)+rect(17,16,330,65,13,WHITE)+ring(59,49,14,ORANGE)+ring(115,49,14,RED)+rect(209,32,101,34,7,NAVY)+label('180°',261,61,30,WHITE)+rect(35,119,295,186,22,NAVY)+b(50,140,265,136,16,'#90483c')+arc('M67 249H298',WHITE,10)
s('forno',forno,367,343)
s('pao-vapor',arc('M31 64C15 40 58 36 30 10M81 65C64 34 101 38 85 9M134 66C119 49 154 25 139 9',WHITE,10),165,76)
s('luz-oficina',spark(37,49,1)+spark(93,22,.53,WHITE)+spark(108,70,.68),139,105)
s('pib',faixa('PIB',321),321,113)
s('produzido',rect(8,8,622,376,26,WHITE)+label('Feito hoje',318,84,64,DARK)+arc('M319 116V345',SKY,6),642,394)
s('revenda',rect(8,8,421,376,26,CREAM)+label('Mudou de dono',219,76,48,NAVY,390)+g(item('calendar'),92,92,2.07),441,394)
s('casas-renda',''.join(g(item('house'),i*198,0,1.52)+g(ring(60,60,49,WHITE)+label('?',60,87,77,BLUE),i*198+111,96,.73) for i in range(3)),601,188)
s('antes-ontem',faixa('Já existia',380),380,114)
s('servico',faixa('Serviço',380),380,114)
pele='#a56038'
amigo=arc('M103 354V486M171 354V486',pele,39)+rect(64,473,59,29,11,WHITE,4)+rect(150,473,59,29,11,WHITE,4)+ob('M70 300H201L209 402H145L135 357L130 402H66Z',NAVY)
amigo+=arc('M85 233L53 301L108 296M192 233L225 298L168 298',pele,35)+ob('M84 193L117 182H159L197 193L233 251L202 268L201 325H71V268L41 251Z',BLUE)+arc('M114 186L138 211L162 186',WHITE,12)
amigo+=ring(138,109,76,pele)+ob('M64 118Q29 77 60 55Q56 22 93 31Q131 -7 166 25Q211 10 220 59Q246 96 210 117L201 80Q152 100 119 69Q101 91 76 86Z',NAVY)
for x in [102,165]:amigo+=d(x,118,18,WHITE)+d(x-4,117,12,NAVY)+d(x-6,112,4,WHITE)
amigo+=arc('M111 151Q135 170 155 151',NAVY,6)
s('amigo',amigo,277,510)
s('pegar-bola',arc('M24 13Q40 48 80 44M188 13Q175 48 133 44',pele,32)+d(81,41,19,pele)+d(131,41,19,pele),213,71)

m='Hoje a Vila'
a='A padaria fez'
u='a oficina consertou'
z='E Dedé vendeu'
y='Pense no pão'
q='O que só mudou'
k='A bola porque'
l='Já o pão'
e='A bicicleta já existia'
t='O pão é uma coisa'
v='Quando os adultos'
f='esse número se chama'
j='E o PIB conta'
r=inicia([act(H,222,135,1.1),act(B,1651,197,1.07,m,z),act(D,683,181,1.08,z,y)])
r['dialogos']=[dict(ator=B,fala='Minha bicicleta ficou novinha!',tomada='fala-debinha-exp-fin-10-bike',retiming=[[0,0],[.09,.09],[.39,.41],[1.13,1.33],[1.32,1.78],[2.49,1.88],[2.75,2.86],[3.11,3.11]])]
put('jornalvila',756,178,2.1,None,m)
put('cestavila',575,583,.92,None,m)
put('dial',1096,543,2.38,None,m)
gest(H,.39,'apresentar',1.44)
put('padoca',493,234,.9,m,a)
put('consertovila',1080,256,1.49,m,a)
put('forno',684,218,1.39,a,u)
put('bread',788,384,2.56,a,u,'quentinho',mover=[move(at('A padaria fez',.82),1088,369,.63,29)])
put('pao-vapor',1161,344,1,'pão quentinho',u)
shot('forno',1.53,990,468,a,u,'detalhe')
put('bicicletavila',689,265,1.82,u,z)
put('chave-roda',788,207,1.18,u,'Minha bicicleta',mover=[move(at(u,.18),760,375,.66,25)])
put('luz-oficina',1132,184,1.36,'Minha bicicleta',z)
gest(B,'Minha bicicleta','comemorar',1.91)
put('amigo',1267,177,1.38,z,y)
gest(D,z,'apresentar',2.13)
put('ball',806,360,1.63,at(z,.33),y,'venda',mover=[move('a bola que ele',1360,430,.72,122)])
put('pegar-bola',1352,559,1,z,y)
for i,obj in enumerate(['bread','consertovila','ball']):
 put(obj,483+i*343,318,2.06 if i!=1 else 1.35,y,l,'caso-'+str(i))
put('antes-ontem',1108,589,.95,at(k,.26),l)
gest(H,q,'escuta',4.41,junto=True)
gest(H,at(k,.32),'apontar-d',1.45,alvo='caso-2')
put('bread',652,343,2.2,l,e,'novo')
put('consertovila',1109,353,1.26,l,e,'feito')
put('bicicletavila',577,245,1.54,e,t,'usada')
put('antes-ontem',645,641,1,e,t,'velha')
put('chave-roda',1091,163,1.42,'O que a oficina fez',t,'chave',mover=[move(at('O que a oficina fez',.44),961,392,.79,49)])
gest(H,e,'apontar-d',1.66,alvo='usada')
put('bread',581,253,2.34,t,v,'bem')
put('consertovila',1019,248,1.56,'O conserto é um serviço',v,'trabalho')
put('servico',981,561,1,'O conserto é um serviço',v)
gest(H,'um trabalho','apresentar',2.48)
put('produzido',480,155,1,v,None)
put('bread',552,315,1.65,'valor das coisas',None,'produto',mover=[move(at('valor das coisas',.11),561,278,.43,17)])
put('consertovila',868,302,1,'e dos serviços',None,'servico-feito',mover=[move(at('e dos serviços',.12),859,278,.47,16)])
put('revenda',1206,155,1,v,j)
put('ball',1343,340,1.5,v,j,'usado')
put('pib',635,590,1,f,None)
gest(H,f,'apontar-d',2.05,alvo='pib')
put('casas-renda',1154,277,1,j,None)
gest(H,'não conta quanto','pensar',2.25)
finish(1,[('quentinho','A padaria assou pão.'),('chave-roda','A oficina consertou uma bicicleta que já existia.'),('venda','A bola de Dedé troca de dono.'),('produzido','O trabalho do dia inclui o pão e o conserto.'),('casas-renda','O valor da produção não informa quanto cada família recebeu.')])

s('cartao-ativo',arc('M30 7H340Q366 7 366 34V144Q366 165 338 165H30Q6 165 6 141V34Q6 7 30 7Z',ORANGE,12),377,178)
s('resumo-pib',g(item('bread'),0,0,1.64)+g(roda+chave,261,0)+g(faixa('PIB',322),62,231),460,353)
s('cesta-cara',rect(8,8,610,229,28,CREAM)+g(item('basket'),72,23,1.56)+ob('M296 119L386 35L476 119H426V207H346V119Z',RED),630,251)
def painel(primeiro):
 rows=[('Pão quentinho',item('bread')),('Bola usada',item('ball')),('Conserto da bicicleta',g(roda+chave,0,0,.63))] if primeiro else [('Os juros subiram',item('dial')),('A Vila produziu mais',item('factory')),('A cesta ficou mais cara',item('basket'))]
 a=rect(7,7,727,623,28,'#eff9ff')
 for i,(texto,icone) in enumerate(rows):
  a+=rect(49,29+90*i,644,74,16,WHITE,3)+g(icone,62,29+90*i,.62)+label(texto,417,79+90*i,40,NAVY,528)
 if primeiro:
  for i,(l1,l2,cor) in enumerate([('Entra no PIB','de hoje','#dbeaff'),('Só mudou','de dono','#dcfff0')]):
   x=28+i*352
   a+=rect(x,321,330,153,20,cor,3)+label(l1,x+165,372,40,NAVY)+label(l2,x+165,417,40,NAVY)+label('+',x+165,459,42,BLUE)
  a+=b(231,515,283,85,22,'#dbeaff')+label('Conferir',372,574,47,NAVY)
 else:
  for i,(nome,cor) in enumerate(zip(['IPCA','Selic','PIB'],['#dbeaff','#dcfff0','#ffedbf'])):
   a+=rect(31,313+96*i,678,77,19,cor,3)+label(nome,321,366+96*i,43,NAVY)+label('+',651,366+96*i,41,NAVY)
 s('notas-'+str(primeiro),a,748,647)
painel(1);painel(0)
s('verificando',b(0,0,283,85,22,BLUE)+label('Conferir',141,59,47,WHITE),284,86)
s('regiao-grupos',arc('M30 7H689Q712 7 712 30V165Q712 185 685 185H33Q8 185 8 163V30Q8 7 30 7Z',ORANGE,10),724,196)
m='Já são três'
a='Vamos arrumar'
u='O IPCA fica'
n='A Selic fica'
k='o PIB fica'
j='Agora escute'
q='Qual dos três'
l=at('O IPCA',.28,2)
v='Quando esquecer'
e='Agora é a sua vez'
t='Toque num cartão'
f='Quando terminar'
w='Depois toque em cada'
r=inicia([act(H,222,135,1.1),act(B,1654,197,1.06)])
r['dialogos']=[dict(ator=B,fala='Que confusão de letrinhas!',tomada='fala-debinha-exp-fin-10-2',retiming=[[0,0],[.08,.08],[.15,.21],[.25,.28],[.6,1.27],[1.98,1.32],[2.02,1.48],[2.26,2.47],[2.71,2.71]]),dict(ator=H,fala='O IPCA! Quando esquecer a sigla, comece pela pergunta: a notícia fala de preços, de juros ou do que foi feito?',tomada='fala-helena-exp-fin-10-sigla',regravacao=True)]
r['tratamentoVoz']=dict(sha256='e606cf8a7745ff2c4a9da3cade6cb61b6ebdfedf56b2f07e882e0278c44038aa',tempos=[[7.14,7.14],[7.65,7.43],[7.9,8.38],[8.1,8.51],[8.69,8.69]])
put('resumo-pib',659,199,1.35,None,m)
gest(H,m,'mostrar-tres',2.03)
gest(B,'Que confusão','e-agora',2.02)
gest(H,a,'apresentar',1.68)
for i,(obj,em,entrada) in enumerate([('ipca','IPCA Selic',u),('selic','Selic e PIB',n),('pib','PIB Que confusão',k)]):
 x=427+i*375
 put(obj,x,322-i%2*106,1,em,j,'nome-'+obj,mover=[move(entrada,x,615,.66,14)])
 put(obj,x,586,1,j,e,'rotulo-'+obj)
put('cestavila',413,272,.83,u,j)
put('maestro-1',794,167,.98,n,j)
put('forno',1172,204,.91,k,j)
put('bread',1236,314,1.66,k,j,'assando',mover=[move('padaria trabalhando',1298,401,.87,12)])
shot('nome-ipca',1.37,974,456,u,j,'detalhe')
put('cesta-cara',653,183,1,j,v)
gest(H,q,'escuta',4.65,junto=True)
gest(B,q,'pensar',4.23,junto=True)
put('cartao-ativo',403,559,1,l,'comece pela pergunta',seca=True)
gest(B,l,'comemorar',.91)
for i,(obj,de,scale) in enumerate([('basket','de preços de juros',1.87),('dial','de juros ou',1.87),('factory','ou do que',1.87)]):
 put(obj,465+i*375,290,scale,de,e)
gest(H,e,'apresentar',1.43)
for i,(de,ate) in enumerate([(t,w),(w,None)]):
 key='notas-'+str(1-i)
 put(key,586,143,1,de,ate,seca=True)
 shot(key,1.34,960,480,de,ate,'detalhe')
put('grupos-tres',610,159,.95,t,'depois no grupo','escolher-caso')
put('regiao-grupos',598,445,1,'depois no grupo',f)
put('verificando',817,658,1,f,w,seca=True)
put('cerca-botao',796,641,.96,f,w)
put('grupos-tres',610,159,.95,w,'na sigla','escolher-noticia')
put('grupos-tres',589,442,1,'na sigla',None,'escolher-sigla')
finish(2,[('nome-ipca','Os nomes ganham desenhos de referência.'),('maestro-1','A batuta recorda o ritmo dos juros.'),('assando','O pão sai do forno da Vila.'),('cesta-cara','A alta do custo da cesta é a pista.'),('notas-1','Os cartões levam a dois grupos e ao botão Conferir.'),('notas-0','Cada notícia vai para uma das três siglas.')])
