"""Detetives dos números e das formas. Somar e tirar com troca."""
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
def s(n,a,w=120,h=120):save('detetive-troca-'+n,a,w,h)
def put(n,x,y,k,de,ate,key=None,**opts):add('detetive-troca-'+n,x,y,k,de,ate,key or n,**opts)
def finish(parte,events):
 c.r['situacoes']=[dict(acao=t,ilustracao=k) for k,t in events]
 salvar_json(DEST/f'video-21-{parte}.json',c.r)

def inicia(atores):
 c.r=start(atores)
 return c.r


from math import cos,sin,pi
PINK='#fb7598';TEAL='#37ccb0';YEL='#ffbf38';CYAN='#38bdf8';VIO='#a78bfa'
palette=[PINK,TEAL,YEL,VIO,CYAN]
def bola(i):
 return ring(24,24,21,palette[i%5],4)+d(16,15,5,WHITE)+ring(27,26,4,NAVY,2)
def cordao():
 return arc('M8 28H494',NAVY,5)+''.join(g(bola(i),12+47*i,4) for i in range(10))
def joia():
 a=ring(295,211,181,CREAM,8)
 for i in range(24):
  t=i*pi/12
  a+=g(bola(i),271+181*cos(t),187+181*sin(t))
 return a+g(ob('M0 36C-90 -18 -24 -57 0 -27C24 -57 90 -18 0 36Z',PINK,5)+d(-17,-21,7,WHITE),295,399)+spark(86,70,.8)+spark(509,327,.91)+spark(81,385,.42)
def baseconta(op):
 return rect(6,6,395,568,33,WHITE)+b(100,19,143,537,19,'#d9f2ff')+b(252,19,136,537,19,'#fff1c3')+label('dezena',172,69,37,NAVY,134)+label('unidade',320,69,37,NAVY,126)+label(op,56,362,81,RED,63)+arc('M35 401H371',NAVY,9)
def alg(id,n,x,y,t,u,k=90,cor=NAVY,**kw):
 s(id,label(str(n),67,83,k,cor,124),134,111)
 put(id,x-67,y,1,t,u,**kw)
def foco(n,x,y,w,h,t,u,cor=BLUE,**kw):
 s(n,arc(f'M6 6H{w-6}V{h-6}H6Z',cor,9),w,h)
 put(n,x,y,1,t,u,**kw)
def faixa(n,txt,x,y,t,u,w=336,k=65,cor=CREAM,**kw):
 s(n,rect(5,5,w-10,92,23,cor,5)+label(txt,w/2,74,k,NAVY,w-26),w,103)
 put(n,x-w/2,y,1,t,u,**kw)
def ovos():
 a=rect(8,10,720,284,46,'#cb9267')+rect(19,23,698,256,45,'#ffe4a0')
 for i in range(10):
  a+=g(ring(54,64,55,'#bc7441',4)+ob('M8 75C8 23 51 -21 80 22C124 94 82 117 55 117Q7 118 8 75Z',WHITE,5)+p('M21 78Q36 119 85 89C67 124 19 111 21 78Z','#ffe5c2'),39+i%5*137,22+i//5*123)
 return a
s('colar',joia(),580,458)
s('cordao',cordao(),502,57)
s('caixa',ovos(),740,304)
s('soma',baseconta('+'),408,586)
for i in range(5):s('bolinha-'+str(i),bola(i),48,48)

A='um colar de';C='ela tinha';L='e ganhou';Q='com quantas';M=at('vamos montar',.28);N='começo pelas';F='vou separar';R='e passar';J='dez unidades viram';V='sobram duas';K='e marco';U='agora as dezenas';T='a debinha ficou';O='é como encher';G='mostre as duas';Y='são dez dedos'
r=inicia([act(H,229,147,1.14),act(B,1670,208,1.11,A)])
r['tratamentoVoz']=dict(sha256='aea905ad8d2c5af4daa5f9b9f35bc92ac867e161b181c5b2fffc0d8b54977988',tempos=[[0,0],[.08,.64],[.41,1.046],[.48,1.42],[.80,1.45],[1.73,1.78],[2.5,2.5],[8.85,8.85],[9.78,9.18],[10.27,10.13],[10.91,10.91]])
intro(A)
put('colar',670,288,1,A,C)
gest(B,A,'apresentar',1.8,alvo='colar')
faixa('vinte-sete','27',599,276,C,M,160,seca=True)
faixa('mais-quinze','+ 15',594,590,L,M,218,seca=True)
for i,y in enumerate([274,349,449]):
 t=L if i==2 else C
 x=741 if i==2 else 735
 put('cordao',x,614 if i==2 else 265+i*65,1,t,O,'linha-'+str(i),mover=[move(M,522,y,.82)])
gest(H,Q,'escuta',4.32,junto=True)
gest(B,Q,'pensar',4.12,junto=True)
put('soma',1091,213,1,M,O)
shot('soma',1.43,969,523,M,T,'detalhe')
for i,(n,t,x,y) in enumerate([(2,'escrevo vinte',1263,357),(7,'escrevo vinte',1411,357),(1,'embaixo quinze',1263,490),(5,'embaixo quinze',1411,490)]):
 alg('numero-'+str(i),n,x,y,t,O)
foco('soltas',1346,339,128,261,'o cinco fica','o um fica')
foco('juntas',1197,339,128,261,'o um fica',N)
foco('unidades',1346,339,128,261,N,'sete mais cinco')
s('fio',arc('M6 29H494',NAVY,6),502,58)
put('fio',522,591,1,R,O)
for i in range(12):
 j=i if i<7 else i-7
 a=C if i<7 else L
 y=409 if i<7 else 705
 put('bolinha-'+str(i%5),749+52*j,y,1,a,O,'solta-'+str(i),mover=[move(M,536+52*j,522 if i<7 else 612,.81),move('sete mais cinco',555+69*(i%6),533+i//6*65,.51),move(at(F,.06*i),534+47*i if i<10 else 721+(i-10)*58,595 if i<10 else 708,.52)])
faixa('soma-unidades','7 + 5 = 12',755,694,'cinco doze',F,491)
foco('espaco',1349,626,126,137,'mas aqui',F,RED)
foco('nova',514,577,522,86,J,V)
foco('duas',706,694,136,78,V,'escrevo o dois')
alg('resultado-dois',2,1411,645,'escrevo o dois',O,92,BLUE)
alg('vai-um','+1',1263,279,K,O,54,RED)
snd('lá em cima')
for i,(y,t) in enumerate([(264,'dezenas duas mais'),(437,'mais uma mais'),(577,'mais a que chegou')]):
 foco('conta-linha-'+str(i),514,y,522,148 if i==0 else 86,t,T)
alg('resultado-quatro',4,1263,645,'quatro dezenas quatro',O,92,BLUE)
gest(B,T,'comemorar',1.94)
foco('resultado',1196,631,287,129,T,O)
put('caixa',590,345,1,O,G)
faixa('ovos','1 caixa = 10 ovos',960,683,'uma caixa cheia',G,649,61)
put('cordao',709,466,1,G,None,'exemplo')
gest(B,'mãos bem abertas','maos-ao-alto',7.2,junto=True)
gest(H,'quantos dedos','escuta',4.69,junto=True)
faixa('dez-dedos','10 = 1 dezena',960,594,Y,None,574)
finish('ideia',[('colar','O colar da Debinha.'),('linha-0','Contar as bolinhas de dez em dez.'),('soma','Alinhar unidade com unidade.'),('soma-unidades','Juntar as bolinhas soltas.'),('nova','Separar dez bolinhas com um fio.'),('vai-um','Anotar a nova dezena.'),('resultado','Ler a conta completa.'),('caixa','Cada caixa guarda dez ovos.'),('exemplo','Contar os dez dedos com a Debinha.')])


def bloco(cor=YEL):
 return rect(2,2,36,36,5,cor,4)+b(7,6,25,5,2,WHITE)
def barra():
 return rect(3,3,38,380,5,CYAN,5)+arc(''.join(f'M4 {3+38*i}H40' for i in range(1,10)),NAVY,3)
s('peca',bloco(),41,41)
s('barra',barra(),44,387)
s('menos',baseconta('−'),408,586)
s('trocar',arc('M12 36H124M92 7L124 36L92 65',BLUE,13),140,76)
s('abrir',arc('M129 36H12M44 7L12 36L44 65',RED,13),140,76)
s('piso',rect(3,4,158,20,10,NAVY),165,30)
A='para tirar às';L='o dedé tem';O='vai usar';Q='só tenho';P='você consegue';E='pode ser qualquer';N='ele abre';X='os dez bloquinhos';Y='agora são treze';T='daqui saem';U='agora vai';V='sobraram vinte';R='para conferir eu';J='você também';K='o dedé tinha';G='no jogo';F='na conta de menos toque';HIS='no final invente';VEZ='qual valor';END='comece pelo'
r=inicia([act(H,229,147,1.14),act(D,1666,230,1.03,L)])
r['dialogos']=[dict(ator=D,fala='Só tenho três soltos, como tiro oito?',tomada='fala-dede-exp-mat-21')]
r['tratamentoVoz']=dict(sha256='bb1d24b3fd358708c3d20ac570bda772305c71253eea81be775a21c7f736c189',tempos=[[14.36,14.36],[14.55,14.61],[14.84,15.16],[15.18,15.19],[15.55,15.55],[39.4,39.4],[39.6,39.79],[40.35,39.82],[40.5,40.5],[44.6,44.6],[44.84,45.05],[45.32,45.32]])
intro('dez unidades viram')
put('cordao',505,472,1,'dez unidades viram',L,'resumo')
put('trocar',1023,466,1,'viram uma dezena',A)
put('abrir',1023,466,1,A,L)
faixa('uma','1 dezena',1313,447,'viram uma dezena',L,295,54)
def blocos(k,t,u,demonstrar=False):
 # A torre tem duas colunas. Uma delas recebe a barra inteira.
 put('piso',920,694,1,O if demonstrar else t,u,k+'-chao')
 for i in range(4 if demonstrar else 3):
  m=[move(U,1003,311,.79,55)] if i==2 else []
  put('barra',499+i*69,311,1,t,X if i==3 and demonstrar else u,k+'-barra-'+str(i),mover=m if demonstrar else [move('usou dezoito',1003,311,.57,46)] if i==2 else [])
 for i in range(3):
  put('peca',799,655-i*39,1,t,u,k+'-solto-'+str(i))
 for i in range(10):
  m=[move(at(X,.064*i),799 if i>=8 else 858,655-(i-5 if i>=8 else i)*39,.64,50)] if demonstrar else []
  if i<8:m.append(move(at(T,.167*i) if demonstrar else at('usou dezoito',.061*i),963,655-i*38,.59,52))
  put('peca',708,655-i*38,1,X if demonstrar else t,u,k+'-unidade-'+str(i),mover=m,seca=True)
blocos('mesa',L,R,True)
put('menos',1091,213,1,L,R)
for i,(n,t,x,y) in enumerate([(4,L,1263,357),(3,L,1411,357),(1,O,1263,490),(8,O,1411,490)]):
 alg('conta-'+str(i),n,x,y,t,R)
faixa('torre','18',1001,537,O,T,130,61)
foco('oito',1349,484,126,113,'e oito soltos',at(E,.24))
gest(H,Q,'escuta',3.03)
gest(D,Q,'pensar',2.53)
gest(D,P,'pensar',5.92,junto=True)
gest(H,'qual barra','escuta',4.27,junto=True)
shot('menos',1.44,966,525,E,V,'detalhe')
foco('destaque-barra',695,296,72,415,N,X)
s('risco',arc('M6 79L86 7',RED,8),98,88)
for i,(n,x) in enumerate([(3,1263),(13,1411)]):
 put('risco',x-49,370,1,Y,R,'risca-'+str(i))
 alg('aberta-'+str(i),n,x,270,Y,R,65,BLUE)
faixa('inteiro','30 + 13 = 43',702,708,'o total continua',T,492,55)
alg('resto-cinco',5,1411,645,'cinco agora vai',R,92,BLUE)
alg('resto-dois',2,1263,645,'duas sobraram',R,92,BLUE)
foco('restou',483,296,146,420,V,R)
foco('restou-cinco',782,487,83,222,V,R)
gest(D,V,'comemorar',1.46)
faixa('subtrair','43 − 18 = 25',960,286,R,K,800,81)
faixa('somar','25 + 18 = 43',960,626,'novo vinte',K,800,81)
for i,(x,txt,t,col) in enumerate([(696,'25','novo vinte',CYAN),(964,'18','mais dezoito dá',PINK),(1227,'43','dá quarenta',YEL)]):
 faixa('valor-'+str(i),txt,x,451,t,K,179,68,col)
gest(H,'a conta de mais','apresentar',1.7,alvo='somar')
gest(H,J,'apresentar',1.9,alvo='subtrair')
blocos('rever',K,G)
faixa('inventar','43 − 18',1287,399,K,G,327,71)
faixa('sobrou','25',1287,563,'quantos sobraram',G,172)

def toque(k,x,y,t,u):
 add('detetive-dedo',x-52,y-5,1,t,u,k,frente=True,seca=True)
def bot(txt,x,y,w,fill=WHITE,cor=NAVY):
 a=rect(x,y,w,73,18,fill,4)
 if txt=='↶':return a+g(arc('M18 28A22 22 0 1 1 19 51M16 10V31H33',WHITE,6),x,y)
 if txt.startswith('✓'):return a+g(arc('M84 39L97 52L120 22',WHITE,8),x,y)+label('Conferir',x+235,y+51,45,WHITE,197)
 if txt.startswith('←'):return a+g(arc('M56 37H14L31 22M14 37L31 52',WHITE,6),x,y)+label('Trocar 10',x+145,y+51,38,WHITE,164)
 if txt.endswith('→'):return a+g(arc('M182 37H225L207 22M225 37L207 52',BLUE,6),x,y)+label('Abrir 1',x+96,y+51,40,BLUE,146)
 return a+label(txt,x+w/2,y+51,40,cor,w-17)
def controles():
 return bot('?',246,477,78,YEL)+bot('↶',340,477,78,PINK)+bot('✓ Conferir',438,477,398,'#069976',WHITE)
def rodada(a,b_,n,m,op,acao='',pronto=False):
 a1=controles()+rect(73,86,233,280,26,WHITE,4)
 for j,txt in enumerate([str(a),str(b_),str(a+b_ if op=='+' else a-b_) if pronto else '??']):
  for i,digito in enumerate(txt):
   a1+=label(digito,181+i*75,[169,246,340][j],72,NAVY if j!=2 else BLUE if pronto else RED,65)
 a1+=label(op,118,246,62,RED,48)+arc('M94 269H287',NAVY,6)
 for i,(nome,v) in enumerate([('dezena',n),('unidade',m)]):
  x=350+336*i
  a1+=rect(x,36,309,393,28,WHITE,4)+label(nome,x+154,96,49,NAVY,278)+label(str(v),x+155,305,61,NAVY,83)
  if op=='−':
   a1+=bot('−',x+22,246,75,WHITE,BLUE)+bot('+',x+209,246,75,BLUE,WHITE)
  if i:
   for j in range(v):
    row=min(v-7*(j//7),7)
    a1+=rect(x+154-row*39/2+j%7*39,118+j//7*39,33,33,5,YEL,3)
  else:
   for j in range(v):a1+=g(barra(),x+154-v*27/2+j*27,111,.33)
 if op=='−' and m<10 and not acao:acao='Abrir 1 →'
 if acao:a1+=bot(acao,720 if op=='+' else 384,339,241,'#0d9557' if op=='+' else WHITE,WHITE if op=='+' else BLUE)
 return a1
def painel(k,t,u,*args):
 if k.startswith('tirando-') and not k.startswith('tirando-dezena') or k=='repoe':
  v=args[3]
  a=b(693,100,292,139,1,WHITE)+b(784,240,110,89,0,WHITE)+label(str(v),841,305,61,NAVY,83)
  for j in range(v):
   row=min(v-7*(j//7),7)
   a+=rect(840-row*39/2+j%7*39,118+j//7*39,33,33,5,YEL,3)
  if v<10:a+=bot('Abrir 1 →',384,339,241,WHITE,BLUE)
 else:a=rodada(*args)
 s(k,a,1080,588)
 put(k,420,217,1,t,u,seca=True)
def cartas(k,lista,t,u):
 a=''.join(bot(txt,10+i*301,13,273,'#ebf3ff')for i,txt in enumerate(lista))
 s(k,rect(3,3,897,93,20,WHITE,3)+a,906,103)
 put(k,507,694,1,t,u,seca=True)
CT='dez quadradinhos viram';CC='e escolha o total';AB='olhe os dez';MIN='use o botão';MAX='o mais põe';CONF='depois de conferir';ESC='escolha a soma'
s('quadro',rect(6,6,1068,570,39,WHITE,4),1080,588)
put('quadro',420,217,1,G,None)
painel('jogo',G,CT,38,25,5,13,'+','← Trocar 10')
shot('quadro',1.42,960,533,'oito mais cinco dá',HIS,'detalhe')
foco('treze',1123,325,278,208,'as treze unidades','toque em trocar')
toque('trocar-dez',1259,598,'trocar dez',CT)
painel('somado',CT,F,38,25,6,3,'+','',True)
foco('barra-nova',841,320,186,143,CT,'leia a conta')
foco('ler',494,492,229,99,'leia a conta','toque em conferir e escolha o total')
toque('confirmar',1020,728,'toque em conferir e escolha o total',CC)
cartas('respostas',['53','63','513'],CC,F)
painel('subtracao',F,AB,52,27,5,2,'−','Abrir 1 →')
toque('abrir-dez',925,594,'abrir um',AB)
painel('abriu',AB,at(MAX,1.05),52,27,4,12,'−')
foco('doze',1118,324,287,103,AB,MIN)
toque('tirar',1166,496,'botão de menos','para tirar uma peça')
for i in range(8):
 t=at('para tirar uma peça',i*.37)
 u=at('para tirar uma peça',(i+1)*.37) if i!=7 else MAX
 painel('tirando-'+str(i),t,u,52,27,4,11-i,'−')
 if i<7:toque('tirou-'+str(i),1166,496,at('para tirar uma peça',i*.37+.14),u)
painel('repoe',MAX,at(MAX,1.05),52,27,4,5,'−')
toque('corrigir',1353,496,MAX,at(MAX,.59))
for i in range(2):
 t=at(MAX,1.05+.49*i)
 painel('tirando-dezena-'+str(i),t,at(MAX,1.54) if not i else HIS,52,27,3-i,5,'−','',bool(i))
 toque('dezena-'+str(i),830,496,at(MAX,.73+.49*i),t)
toque('conferir-mais',996,727,at(MAX,1.71),ESC)
cartas('verificar',['25 + 27 = 52','52 + 27 = 79','25 + 52 = 77'],ESC,HIS)
foco('inicial',564,318,150,87,'com o que saiu',HIS)

def historia(k,t,u,nome='',editar=False):
 a=rect(6,6,1068,570,39,WHITE,4)+controles()+label('45 − 18',540,115,72,NAVY,412)
 a+=rect(46,154,984,106,23,'#fff2bc',3)
 x=72
 for i,(txt,w) in enumerate([(nome or '1',218 if nome else 64),('tinha',111),('2',70),('.',12),('3',67),('4',67),('por',83),('5',67),('.',13),('6',67)]):
  if txt in ['tinha','por','.']:a+=label(txt,x+w/2,224,39,NAVY,w)
  else:a+=bot(txt,x,171,w,WHITE,BLUE)
  x+=w+11
 nomes=not nome or editar
 opcoes=['A Debinha','O Dedé','A Helena'] if nomes else ['18 reais','45 reais']
 a+=ring(77,363,32,BLUE,3)+label('1' if nomes else '2',77,379,43,WHITE,50)
 w=900/len(opcoes)
 for j,txt in enumerate(opcoes):a+=bot(txt,123+w*j,327,w-15,YEL if editar and j==0 else '#eaf2ff')
 s(k,a,1080,588)
 put(k,420,217,1,t,u,seca=True)
DE='depois toque nas';TR='para trocar';RE='trecho da história'
historia('historia',HIS,DE)
shot('quadro',1.37,960,524,'escolha quem',at(VEZ,-.25),'detalhe')
toque('escolher',670,577,'quem vai comprar',DE)
historia('nome',DE,RE,'A Debinha')
foco('lacuna',827,375,91,96,DE,TR)
toque('reabrir',599,420,'toque no trecho',RE)
historia('reabrir-nome',RE,at(VEZ,-.26),'A Debinha',True)
toque('repetir',685,585,at(RE,.39),at(VEZ,-.26))
historia('dinheiro',at(VEZ,-.26),None,'A Debinha')
gest(D,VEZ,'pensar',7.13,junto=True)
gest(H,'o dinheiro que','escuta',6.84,junto=True)
foco('primeiro-valor',827,375,91,96,at(END,.29),None)
foco('conferir-final',845,681,425,101,'história toque em conferir',None)
finish('aplicar',[('resumo','Abrir o grupo de dez.'),('mesa-solto-2','Três peças soltas para o Dedé.'),('destaque-barra','Abrir uma barra de dez.'),('inteiro','Verificar o total após abrir.'),('mesa-chao','Montar a torre com oito unidades e uma dezena.'),('restou','Contar as peças que ficaram na mesa.'),('somar','Usar a operação inversa.'),('inventar','Fazer uma pergunta com a conta.'),('jogo','Trocar dez unidades no jogo.'),('abriu','Retirar as peças e corrigir um toque.'),('verificar','Escolher a soma que verifica a subtração.'),('historia','Montar uma história e editar um trecho.'),('primeiro-valor','Pensar no dinheiro inicial.')])
