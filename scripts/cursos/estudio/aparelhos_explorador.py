"""Aparelho ou programa? O monitor nunca muda quando o programa muda."""
import json
import clube_explorador as c
from clube_explorador import (
 DEST,H,B,D,Z,NAVY,BLUE,SKY,MINT,DARK,CREAM,WHITE,GOLD,ORANGE,RED,
 g,d,b,rect,ring,ob,arc,p,label,save,spark,at,act,add,move,snd,
 start,gest,shot,intro,cloud,tree,flower,wheel
)
def finish(n,actions):
 c.r['situacoes']=[dict(acao=t,ilustracao=k) for k,t in actions]
 (DEST/f'computacao-explorador-a07-p{n:02}.json').write_text(json.dumps(c.r,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
def foco(w,h):
 return (arc(f'M50 9H9V50 M{w-50} 9H{w-9}V50 M9 {h-50}V{h-9}H50 M{w-50} {h-9}H{w-9}V{h-50}',GOLD,17))
def note():
 return arc('M44 76V20L96 10V65',NAVY,12)+arc('M44 33L96 23',NAVY,10)+d(31,77,20,NAVY)+d(83,66,20,NAVY)
def track():
 return b(0,0,600,332,12,SKY)+cloud(47,20)+cloud(388,53,.82)+d(310,77,39,GOLD)+p('M0 174Q135 60 269 153Q416 56 600 164V310H0Z',MINT)+b(0,174,600,156,9,'#82d64b')+b(0,205,600,102,0,'#495880')+''.join(b(x,248,45,8,3,WHITE) for x in range(0,580,75))+arc('M565 238V99',NAVY,7)+''.join(b(509+14*i,100+14*j,14,14,0,NAVY if (i+j)%2 else WHITE) for i in range(4) for j in range(3))
def car():
 return ob('M15 68L22 39L45 35Q55 4 82 5H105L133 36Q176 33 178 68Z',RED)+p('M60 34L75 14H99L117 34Z',SKY)+wheel(46,68,18)+wheel(140,68,18)+b(150,46,21,9,4,GOLD)
def music():
 return b(0,0,600,332,10,'#8360df')+d(300,125,97,'#ff8baa')+g(note(),241,66,1.14)+arc('M100 254H500',WHITE,9)+arc('M100 254H260',GOLD,10)+d(260,254,14,WHITE)+p('M288 274L316 290L288 307Z',WHITE)
screen=rect(12,9,640,391,20,NAVY)+rect(32,29,600,332,12,'#bbe9ff')+d(330,380,6,MINT)+ob('M280 400H378L392 452H265Z','#91aed5')+rect(206,449,251,15,6,WHITE)
keys=rect(10,10,450,112,18,'#9ebde0')+''.join(b(22+36*i,19+25*j,30,19,4,WHITE) for j in range(3) for i in range(12))+b(93,95,285,18,5,WHITE)
mouse=rect(8,8,99,142,49,WHITE)+arc('M10 65H104 M57 9V65',NAVY,6)+rect(51,21,12,31,6,BLUE,3)
speaker=rect(8,8,105,200,18,BLUE)+ring(61,57,23,WHITE)+ring(61,147,39,WHITE)+d(61,147,20,NAVY)
save('mesa-digital',rect(10,12,1050,217,30,'#efaa5e')+b(22,26,1024,179,18,'#ffd686'),1070,240)
for name,a,w,h in [('visor',screen,664,472),('teclas',keys,480,135),('ratinho',mouse,116,160),('som-azul',speaker,122,218),('music',music(),600,332),('pista-digital',track(),600,332),('carrinho',car(),184,94),('nota-digital',note(),110,100)]:
 save('pc-'+name,a,w,h)
 if name in ('visor','teclas','ratinho'):save('mira-'+name,foco(w+40,h+40),w+40,h+40)
for t in ('hardware','software'):
 save('nome-'+t,rect(8,8,350,80,30,CREAM)+label(t,183,61,49,NAVY),368,98)

def task(photo):
 a=rect(14,17,282,228,18,WHITE)
 if photo:
  a+=g(flower(0,0),154,110,2.1)
 else:
  a+=ob('M53 117L155 155L254 117V204H53Z',GOLD)+p('M56 200L155 144L250 200Z','#ffdf77')+''.join(arc(f'M{x} {91-y}v{y*2}',BLUE,12) for x,y in zip(range(66,247,22),(9,25,39,24,48,39,26,16,7)))
 return a
save('cartaz-flor',task(True),310,260)
save('convite-voz',task(False),310,260)
save('duas-escolhas',''.join(ring(x,86,69,WHITE)+label('?',x,116,85,BLUE)+arc(f'M{x+88} 85h64m-20 -20l20 20l-20 20',DARK,12) for x in (86,344)),510,172)
def passart(task,t):
 add('duas-escolhas',556,402,1,t,None)
 add(task,1081,332,1.15,t,None)
 gest(H,t,'apresentar',2)
 shot(H,1.32,775,440,t,None,'medio-da-professora')
def pc(t,u,x=960,y=190,s=1,pre=''):
 for n,dx,dy,k in [('mesa-digital',-535,430,1),('pc-visor',-332,0,1),('pc-teclas',-290,503,1),('pc-ratinho',252,490,.92),('pc-som-azul',359,292,1)]:
  add(n,x+dx*s,y+dy*s,s*k,t,u,pre+n)
def focoPc(n,t,u,key):
 x,y,k={'visor':(608,170,1),'teclas':(650,673,1),'ratinho':(1193,661,.92)}[n]
 add('mira-'+n,x,y,k,t,u,key)
def tela(n,t,u,x=960,y=190,s=1,pre='',go=None):
 add('pc-'+n,x-300*s,y+29*s,s,t,u,pre+n)
 if n=='pista-digital':
  opts=dict(mover=[move(go,x+109*s,y+202*s,1.18)]) if go else {}
  add('pc-carrinho',x+(-282 if go else 109)*s,y+202*s,s,t,u,pre+'carro',**opts)
a='Este é o computador'
q=at('Ué',-.36)
w='O aparelho continuou'
v='Qual dessas peças'
t='Agora toque'
z='E o jogo'
r=c.r=start([act(H,235,133,1.14),act(D,1700,214,.95,a,q),act(Z,1690,189,1.07,q,w)])
r['tratamentoVoz']=dict(sha256='56640d572676cb343b2ab50df00ce502ed253c763eaff34ff0b2be6c86c2cf35',tempos=[[21.76,21.76],[22.23,22.33],[22.25,22.70],[22.35,23.11],[23.38,23.38],[37,37],[38.16,38.10],[38.54,38.64],[39.26,39.04],[39.29,39.24],[39.94,39.90],[40.43,40.13],[40.51,40.32],[41.26,41.26]])
r['dialogos']=[dict(ator=Z,fala='Ué, alguém trocou o computador por outro?',tomada='fala-zappy-exp-comp-7',retiming=[[0,0],[.3,.09],[.46,.57],[.92,.89],[1.28,1.27],[1.57,1.31],[1.71,1.72],[1.76,1.8],[2.35,2.37],[2.4,2.39],[2.57,2.6],[2.77,3.12],[3.3,3.3]])]
intro(a)
pc(a,w)
gest(H,a,'apresentar',1.8)
for n,f,u in [('visor','a tela','o teclado'),('teclas','o teclado',at('o mouse')),('ratinho',at('o mouse'),'Essas peças')]:focoPc(n,f,u,'pista-'+n)
shot('pc-visor',1.4,960,510,'Olhe','Essas peças','detalhe')
add('nome-hardware',776,78,1,'O nome disso','Agora olha')
gest(H,'O nome disso','apresentar',1.7)
gest(D,'Agora olha','apresentar',1.6)
tela('music','ele abre','fecha esse')
add('pc-nota-digital',1330,454,.81,'um programa de música','fecha esse',mover=[move('de música',1350,219,1.27)])
tela('pista-digital','e abre um jogo',w,go=at('jogo de corrida'))
shot('pc-visor',1.55,963,418,'Primeiro',q,'detalhe')
snd('ele abre','madeira',.11)
snd('fecha esse','madeira',.11)
for x,prog in [(676,'music'),(1244,'pista-digital')]:
 pc(w,v,x,244,.51,prog+'-')
 tela(prog,w,v,x,244,.51,'lado-')
add('nome-hardware',776,629,1,w,v,'fisico')
add('nome-software',776,123,1,'O que mudou',v,'programas')
gest(H,w,'apresentar',2)
shot('programas',1.37,955,438,'Ele dá instruções',v,'comparacao')
pc(v,t,pre='teste-')
gest(H,v,'pensar',1.6)
gest(H,'uma rodinha','escuta',2.1,junto=True)
k=at('O mouse',0,2)
focoPc('ratinho',k,z,'resposta-mouse')
shot('teste-pc-ratinho',2.17,1195,712,k,z,'detalhe')
tela('pista-digital',z,t,pre='teste-')
gest(H,'peça ou um programa','escuta',1.98,junto=True)
add('nome-software',776,77,1,at('Um programa',0,3),t,'nome-jogo')
passart('cartaz-flor',t)
finish(1,[('pc-visor','Ver as peças que formam o aparelho.'),('music','Abrir o programa de música.'),('carro','Ver o carro correr no mesmo monitor.'),('fisico','Comparar o que ficou na mesa.'),('resposta-mouse','Identificar a rodinha.'),('cartaz-flor','Escolher um aparelho e um programa.')])


# A mesma horta no visor, na miniatura e na foto que a Debinha reabre.
def garden():
 a=b(0,0,600,332,11,SKY)+cloud(30,30)+cloud(413,15)+d(305,75,53,GOLD)+b(0,155,600,177,9,'#87cb61')+tree(504,66,.66)+tree(9,64,.71)
 for i in range(2):
  x=49+i*269
  a+=rect(x,204,232,82,14,'#c87940')+b(x+4,208,224,24,9,'#86513a')+arc(f'M{x+13} 257h206','#f4b269',5)
  for z in range(x+41,x+208,72):
   if i:
    a+=arc(f'M{z} 219V111m0 80l25 -40M{z} 164l-23 -33',DARK,8)
    for dx,dy in [(14,172),(-13,135),(-17,191)]:
     a+=ring(z+dx,dy,17,RED,3)+d(z+dx-6,dy-5,4,WHITE)+p(f'M{z+dx} {dy-14}l-14 -10l9 1l5 -8l7 8l8 -2Z',DARK)
   else:
    a+=ring(z,183,30,DARK,3)+ring(z-18,197,19,MINT,3)+ring(z+18,197,19,MINT,3)+ring(z,205,17,'#ade85b',3)
 return a
foto=garden()
lente=ring(64,62,35,BLUE)+ring(64,62,21,NAVY)+d(58,54,8,WHITE)
tablet=rect(10,10,700,430,36,NAVY)+rect(57,59,600,332,14,'#a7d7f3')+d(684,223,10,WHITE)
traseira=rect(10,10,700,430,36,BLUE)+lente+spark(365,224,2,SKY)
cam=rect(9,38,215,141,22,BLUE)+rect(75,14,81,30,9,BLUE)+ring(117,108,54,WHITE)+ring(117,108,32,NAVY)+d(107,98,11,SKY)+d(196,66,9,GOLD)
mic=rect(65,7,111,163,55,'#8654cb')+arc('M34 114C34 255 207 255 207 114 M120 220V264M62 267H176',NAVY,15)+arc('M69 69H99 M69 99H99 M144 69H173 M144 99H173',NAVY,9)
galeria=rect(9,10,270,206,18,WHITE)+g(foto,21,46,.406)+d(29,28,8,RED)+d(55,28,8,GOLD)+d(81,28,8,MINT)
for n,a,w,h in [('horta',foto,600,332),('tablet',tablet,720,450),('verso',traseira,720,450),('camera',cam,235,192),('mic',mic,240,280),('galeria',galeria,290,230),('foco',foco(125,122),125,122),('toque',ring(52,52,43,WHITE)+d(52,52,30,GOLD),104,104)]:
 save('foto-'+n,a,w,h)
def tabletFoto(t,u,key):
 add('foto-tablet',600,225,1,t,u,key)
def parTablet(t,u,key):
 add('foto-tablet',442,321,.68,t,u,key+'-frente')
 add('foto-verso',991,321,.68,t,u,key+'-costas')
m='Vamos juntar'
a='Quando a Debinha'
h='ela usa'
u='A câmera capta'
j='O programa de fotos guarda'
v='E a Debinha'
w='A gente precisa'
s='O teclado recebe'
q='Onde fica'
y='E qual é o trabalho'
t='Agora imagine'
r=c.r=start([act(H,235,133,1.14),act(B,1685,219,.94,a,t)])
intro(m)
tabletFoto(m,a,'inicial')
add('foto-camera',855,354,.83,m,a,'abrir-camera')
add('foto-horta',540,207,1.4,a,h,'canteiros')
gest(B,a,'apresentar',1.8)
add('foto-verso',600,225,1,h,u,'traseira')
add('foto-foco',602,227,1,'parece um olhinho',u,'olhinho')
shot('traseira',1.68,852,412,h,u,'detalhe')
tabletFoto(u,w,'visor-fotos')
add('foto-horta',657,284,1,u,j,'captura')
snd('A câmera capta a imagem','madeira',.15)
add('foto-galeria',685,334,.92,j,at('abrir a foto',.16),'miniatura',mover=[move('guarda a foto',966,334,.78)])
add('foto-horta',657,284,1,'abrir a foto',w,'aberta')
shot('visor-fotos',1.88,960,450,u,w,'detalhe')
gest(B,'abrir a foto','comemorar',1.5)
add('foto-camera',551,341,1.22,w,s,'par-camera')
add('foto-galeria',1070,319,1.24,w,s,'par-programa')
gest(H,w,'apresentar',1.95)
add('pc-teclas',466,406,.67,s,q,'digitar')
add('foto-mic',860,305,.89,'O microfone',q,'som-convite')
add('foto-tablet',1133,361,.48,'a tela do tablet',q,'tela-toque')
add('foto-toque',1280,438,.66,'o toque do dedo',q,'toque')
parTablet(q,y,'identificar')
gest(H,'olhinho que capta','escuta',2.15,junto=True)
add('foto-foco',992,321,.68,'Aqui',y,'lente')
shot('identificar-costas',1.78,1190,477,'Aqui',y,'detalhe')
tabletFoto(y,t,'pergunta')
add('foto-galeria',813,335,.96,y,at('Guardar a foto',.24),'galeria')
gest(H,y,'pensar',1.8)
add('foto-horta',657,284,1,at('Guardar a foto',.24),t,'guardada')
gest(B,at('Guardar a foto',.23),'comemorar',1.4)
passart('convite-voz',t)
finish(2,[('canteiros','Ver a horta da Debinha.'),('olhinho','Identificar a lente.'),('miniatura','Guardar a foto na galeria.'),('aberta','Reabrir a foto.'),('som-convite','Reconhecer a peça que recebe o som.'),('convite-voz','Planejar um convite falado.')])


# Do bolso à mesa e do código ao preço.
mapa=b(24,40,228,404,12,'#97e4b8')+arc('M25 137H250 M25 251H250 M25 374H250 M89 43V441 M206 42V440',WHITE,19)+arc('M89 393V251H206V137H89V88',BLUE,12)+ring(89,82,16,RED,5)
fone=rect(8,9,260,470,45,NAVY)+mapa+arc('M117 24h40',WHITE,6)+d(139,460,9,WHITE)
onibus=rect(7,6,92,59,13,GOLD)+b(15,14,76,27,6,SKY)+arc('M35 14V43M70 14V43',NAVY,5)+wheel(24,65,9)+wheel(79,65,9)
bolso=ob('M8 9H340V196L175 264L8 196Z','#3477cc')+arc('M22 28H326V185L175 244L22 185Z',SKY,5)
book=b(0,0,600,332,10,'#b1e8ff')+rect(57,23,486,282,10,WHITE)+g(flower(0,0),135,122,1.27)
for k in range(4):
 book+=arc(f'M221 {89+k*48}h{221-(k%2)*55}',BLUE,16)
cereal=rect(12,13,220,293,16,GOLD)+arc('M18 46H225 M18 279H225',ORANGE,12)+b(31,181,180,82,9,WHITE)+arc('M112 162L133 73 M118 128L84 90 M119 126L157 101 M123 104L104 74 M123 148L163 127 M112 151L80 118',NAVY,10)
for i in range(16): cereal+=b(47+i*10,190,3+(i%3)*2,62,0,NAVY)
caixa=rect(310,8,409,192,17,NAVY)+b(328,28,372,152,9,'#bffad7')+rect(457,206,138,201,6,'#6488be')+rect(6,416,840,85,20,'#7c98bd')+rect(138,209,214,202,30,WHITE)+rect(156,229,177,157,23,NAVY)+arc('M174 303H318',RED,12)
for n,a,w,h in [('celular',fone,278,488),('onibus',onibus,108,83),('bolso',bolso,350,274),('texto',book,600,332),('trigo',cereal,248,320),('mercado',caixa,860,510),('preco',label('R$ 4',155,95,93,NAVY),310,133),('leitura',arc('M10 11H213',RED,15),225,26)]:save('uso-'+n,a,w,h)
m='O celular é pequeno'
a='Quando saímos'
h='Já o computador'
u='E no mercado'
q='Pense na Debinha'
v='E qual tem o teclado'
t='Agora é a sua vez'
r=c.r=start([act(H,235,133,1.14),act(B,1695,221,.95,a,t)])
intro(m)
add('uso-celular',831,134,.97,m,a,'levar',mover=[move('cabe no bolso',831,331,.84)])
add('uso-bolso',794,568,1,m,a,'bolso')
add('uso-celular',788,172,1.25,a,h,'mapa')
add('uso-onibus',833,607,1.2,a,h,'onibus',mover=[move('vê nele',833,434,.57),move('mapa do ônibus',982,434,.5),move(at('mapa do ônibus',.57),982,288,.56)])
shot('mapa',1.48,960,475,'vê nele',h,'detalhe')
pc(h,u)
focoPc('visor','tela grande','e teclado','tamanho')
focoPc('teclas','e teclado','Ele fica','peca')
add('uso-texto',660,219,1,'escrever uma história',u,'conto')
shot('conto',1.65,960,431,'escrever uma história',u,'detalhe')
add('uso-mercado',536,208,1,u,q,'caixa')
add('uso-trigo',294,347,.91,u,q,'pacote',mover=[move('O leitor',658,397,.95),move('O computador procura',1114,397,.84)])
add('uso-leitura',659,583,1,at('lê as listrinhas'),'O computador procura','codigo')
snd(at('as listrinhas do pacote'),'madeira',.12)
add('uso-preco',890,244,1,'mostra no visor',q,'valor')
shot('caixa',1.42,906,471,u,q,'detalhe')
pc(q,t,1112,263,.65,'comparar-')
add('uso-celular',513,290,.82,q,t,'passeio')
gest(H,q,'pensar',1.66)
gest(H,'aparelho vai junto','escuta',2.5,junto=True)
save('foco-fone',foco(254,432),254,432)
add('foco-fone',499,275,1,at('O celular que é leve',.24),v,'resposta-fone')
gest(B,at('O celular que é leve',.25),'comemorar',1.25)
gest(H,'grande para escrever','escuta',2.2,junto=True)
add('uso-texto',917,282,.65,at('O computador',.24,3),t,'historia')
add('mira-teclas',910,577,.65,at('O computador',.24,3),'A gente olha','teclas-maiores')
gest(H,'A gente olha','apresentar',1.87)
add('foto-horta',574,318,.7,t,None,'saida-horta')
add('uso-trigo',1125,286,.89,'Depois no mercado',None,'saida-caixa')
gest(H,t,'apresentar',1.8)
shot(H,1.32,775,440,t,None,'medio-da-professora')
finish(3,[('levar','Ver o celular caber no bolso.'),('mapa','Acompanhar o trajeto do ônibus.'),('conto','Escrever na tela grande.'),('codigo','Encontrar o código do pacote.'),('valor','Ver o preço no visor.'),('saida-horta','Escolher pelo uso em dois lugares.')])
