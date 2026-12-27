"""Detetives dos números e das formas. Sólidos e caixa aberta."""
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
def s(n,a,w=120,h=120):save('detetive-solidos-'+n,a,w,h)
def put(n,x,y,k,de,ate,key=None,**opts):add('detetive-solidos-'+n,x,y,k,de,ate,key or n,**opts)
def finish(parte,events):
 c.r['situacoes']=[dict(acao=t,ilustracao=k) for k,t in events]
 salvar_json(DEST/f'video-25-{parte}.json',c.r)

def inicia(atores):
 c.r=start(atores)
 return c.r


PINK='#ff7696';TEAL='#39d3b0';YEL='#ffbc32';VIO='#ae92ff';CYAN='#47c9ff'
def faixa(n,txt,x,y,t,u,w=350,k=65,cor=CREAM,**kw):
 s(n,rect(5,5,w-10,92,23,cor,5)+label(txt,w/2,74,k,NAVY,w-26),w,103)
 put(n,x-w/2,y,1,t,u,**kw)
def foco(n,x,y,w,h,t,u,cor=BLUE,**kw):
 s(n,arc(f'M6 6H{w-6}V{h-6}H6Z',cor,9),w,h)
 put(n,x,y,1,t,u,**kw)


from math import sin,cos,pi,radians
def oval(x,y,w,h,cor,k=3):
 return ob(f'M{x-w} {y}a{w} {h} 0 1 1 {2*w} 0a{w} {h} 0 1 1 {-2*w} 0Z',cor,k)
def caixa(w,h,cores):
 return ob(f'M11 33L33 11h{w}l-22 22Z',cores[1],3)+ob(f'M{w+11} 33l22 -22v{h}l-22 22Z',cores[2],3)+rect(12,34,w-2,h-2,0,cores[0],2)
cubo=caixa(56,56,('#3b82f6','#93c5fd','#1d4ed8'))
bloco=caixa(104,56,('#43dea6','#90f9cb','#068861'))
dado=caixa(56,56,(WHITE,'#ebf7ff','#acbeda'))+''.join(d(x,y,4.6,RED) for x,y in [(25,48),(53,76),(39,62),(53,48),(25,76)])+oval(50,22,6,3.5,RED,.25)+''.join(oval(78,y,3.5,5,RED,.25) for y in [36,50,64])
caixote=caixa(56,56,('#ffc770','#ffdfa0','#df9240'))+p('M33 33L55 11H67L45 33V49L39 46L33 49Z','#ad613d')
bola=ring(50,50,37,WHITE,3)+p('M50 34l15 11-6 18H41l-6-18zM37 15l13 8 13-8q-13-5-26 0M21 28l2 14-10 8q0-12 8-22M79 28l-2 14 10 8q0-12-8-22M21 73l12-3 7 16q-11-3-19-13M79 73l-12-3-7 16q11-3 19-13',NAVY)+arc('M50 34V13M65 45l21-7M59 63l12 18M41 63L29 81M35 45l-21-7',NAVY,3)
lata=ob('M22 18v64a28 10 0 0 0 56 0V18z','#cbd5e1',3)+ob('M22 36a28 10 0 0 0 56 0v28a28 10 0 0 1-56 0z',RED,3)+oval(50,18,28,10,'#e2e8f0')+oval(50,18,9,4,WHITE)+arc('M31 48q9 10 21 5t17-2',WHITE,5)
chapeu=ob('M50 6L22 80a28 9 0 0 0 56 0z','#ec4899',3)+arc('M40 34l22 8M32 56l38 10','#fde047',6)+ring(50,8,5,YEL,2)
cil=ob('M20 22v56a30 12 0 0 0 60 0V22Z',VIO,3)+oval(50,22,30,12,'#ded8ff')+arc('M20 78Q21 74 24 73M31 70L36 68M43 67H48M54 67H59M66 68L71 70M76 73L80 78',NAVY,2)
cone=ob('M50 8L16 78a34 12 0 0 0 68 0Z','#fb923c',3)+arc('M16 78Q17 74 21 73M28 70L33 68M40 67H45M52 67H57M64 68L69 70M77 72L84 78',NAVY,2)
esfera=ring(50,50,37,PINK,3)+arc('M12 50a38 12 0 0 0 76 0',NAVY,2)+arc('M26 37Q30 25 44 23',WHITE,5)
pir=ob('M50 10L12 74l28 16Z','#ffdc63',3)+ob('M50 10L40 90l48-18Z','#ff9024',3)
fig={'lata':lata,'chapeu':chapeu,'bola':bola,'dado':dado,'caixa':caixote,'cilindro':cil,'cone':cone,'esfera':esfera,'cubo':cubo,'piramide':pir}
for n,v in fig.items():s(n,v,100,100)
s('bloco',bloco,148,100)
s('rampa',ob('M10 10L986 254H10Z','#e69352')+ob('M10 10L986 254H839L10 48Z','#ffcb6e')+d(42,200,12,CREAM)+d(87,200,12,CREAM),1000,268)

def pista(arte,base,angle=14):
 return group(arte,f'translate(105 118) rotate({angle}) translate(-50 {-base})')
s('patim',pista(caixote,91),214,158)
s('patim-lata',pista(lata,93),214,158)
s('deitada',group(lata,'translate(105 118) rotate(104) translate(-80 -50)'),214,178)
s('fundo',oval(50,78,30,12,YEL),100,100)
s('tampa',oval(50,22,30,12,YEL),100,100)
s('ponta',ring(50,9,6,YEL,2),100,100)
s('base-cone',oval(50,78,34,12,YEL),100,100)
s('torre',ob('M12 8L40 24V111L12 97Z','#aaa7ed',3)+ob('M40 24L88 6V95L40 111Z','#d7e3ff',3)+ob('M55 68V52Q64 32 73 45V61Z',BLUE,3),100,113)
s('vista',ring(170,170,158,'#e2e8f0')+ring(170,170,132,'#bbcfe6',4)+oval(170,126,49,39,NAVY)+oval(170,191,31,51,WHITE)+oval(170,199,18,26,'#9eafc3',4),340,340)
def rolando(ancora,x,y,raio,tempo,meia=None):
 # Compensar a rotação em torno da origem do SVG para manter contato com o plano.
 passos=[]
 for i in range(1,21):
  a=i*pi/10
  dx=raio*a/(1+.25**2)**.5
  h=meia or raio/.8
  px=x+dx-h*(cos(a)-sin(a))
  py=y+.25*dx-h*(sin(a)+cos(a))
  passos.append(dict(move(at(ancora,(i-1)*tempo/20),px,py,tempo/20-.002),graus=i*18))
 return passos
def face(n,w):
 s('topo-'+n,ob(f'M11 33L33 11h{w}l-22 22Z',YEL,3),w+44,100)
 s('baixo-'+n,ob(f'M11 89L33 67h{w}l-22 22Z',YEL,3),w+44,100)
 s('lado-'+n,rect(12,34,w-2,54,1,YEL,2),w+44,100)
face('grande',104)
face('pequeno',56)

A='ela trouxe';Q='qual deles desce';E=at('a caixa olhe',.29);K='já a caixa';P='cada lado';F='esses objetos';V='a bola parece';L='a lata em pé';W='a lata lembra';Y='e a caixa quadradinha';C='lembra um cubo';T='agora olha';G='olhe a tampa';R='as faces dos';U='e o telhado';J='vamos olhar';I='desenhe no ar';X=at('o cilindro tem um',.28)
r=inicia([act(H,229,147,1.14),act(B,1669,224,1.1,A),act(Z,1250,234,.83,at(Y,-.32),T)])
r['dialogos']=[dict(ator=Z,fala='E a caixa quadradinha igual em todos os lados?',tomada='fala-zappy-exp-mat-25',retiming=[[0,0],[.19,.23],[.22,.31],[.53,.35],[.63,.59],[.69,.64],[1.78,1.78],[2.42,2.33],[2.6,2.42],[2.86,2.86]])]
r['tratamentoVoz']=dict(sha256='9d93dd0493e1af2e7af27c6396b4745abc63f5cd0a8a7171118cdcec9ef1fa88',tempos=[[0,0],[.26,.055],[.43,.43],[13.61,13.61],[13.64,14.16],[13.67,14.39],[14.69,14.41],[14.89,15.08],[14.96,15.49],[15.11,15.56],[15.61,15.61],[39.23,39.23],[39.48,39.7],[40.12,40.12],[47.62,47.66],[47.65,48.1],[48.13,48.13],[54.4,54.4],[54.82,55.26],[54.85,55.4],[54.88,55.54],[55.59,55.59],[58.35,58.35],[69.31,69.31],[70.03,69.83],[70.1,70.1],[85.44,85.44],[86.11,85.81],[86.2,86.08],[86.54,86.54]])
intro(A)
def objetos(k,t,u):
 for i,n in enumerate(['lata','chapeu','caixa','bola']):
  put(n,443+268*i,301,2.3,t,u,k+n,pulsar=[['uma lata','um chapéu','uma caixa','uma bola'][i]] if k=='em-' else [])
objetos('em-',A,E)
put('rampa',460,541,1,A,E,'teste')
gest(B,Q,'pensar',5.55,junto=True)
gest(H,'mesmo se você','escuta',5.33,junto=True)
def plano(k,t,u):
 put('rampa',460,529,1,t,u,k,seca=True)
 shot(k,1.35,960,538,t,u,'detalhe')
plano('pista',E,F)
def deslize(k,n,x,t,u,m,dest,tempo=1.35):
 def coord(pos):return (pos-210,536+(pos-460)/4-236)
 put(n,*coord(x),2,t,u,k,mover=[move(m,*coord(dest),tempo)],seca=True)
put('bola',502,386,2,E,K,'girando',mover=rolando('a bola vai',602,486,80,1.33))
deslize('escorrega','patim',595,K,'ela cai','desliza apoiada',1215,1.76)
s('face',pista(rect(12,34,54,54,1,YEL,3),91),214,158)
put('face',1005,489,2,'é uma face','se eu virar')
s('virada',pista(caixa(56,56,('#ffc770','#df9240','#ffdfa0'))+p('M67 55L88 34V46L67 67H44L47 61L44 55Z','#ad613d'),91),214,158)
put('virada',1005,489,2,'ela cai',F,seca=True)
objetos('solidos-',F,V)
faixa('titulo','sólidos geométricos',960,593,'os sólidos geométricos',V,701,57)
put('bola',589,295,3.2,V,L,'redonda')
put('esfera',1005,295,3.2,'uma esfera',L)
faixa('nome-esfera','esfera',1165,645,'uma esfera',L,326)
gest(B,'tem algum','e-agora',2.1)
plano('pista-lata',L,W)
deslize('lata-alta','patim-lata',615,L,'deite a lata','em pé desliza',983,.89)
put('deitada',773,431,2,'deite a lata','e ela rola',seca=True)
put('vista',920.5,546.5,.35,'e ela rola',W,'lata-rolando',seca=True,mover=rolando('e ela rola',980,606,57,.98,59.5))
put('lata',423,319,2.3,W,Y,'comparar-lata')
put('cilindro',667,319,2.3,W,Y,'comparar-cilindro')
put('chapeu',1020,319,2.3,'o chapéu de',Y,'comparar-chapeu')
put('cone',1262,319,2.3,'o chapéu de',Y,'comparar-cone')
faixa('nome-cilindro','cilindro',661,624,W,Y,366)
faixa('nome-cone','cone',1251,624,'lembra o cone',Y,300)
for i,n in enumerate(['tampa','fundo','base-cone','ponta']):
 put(n,667 if i<2 else 1262,319,2.3,['tem dois círculos',at('tem dois círculos',.45),'cone tem um','uma ponta e'][i],Y)
shot('comparar-cilindro',1.34,960,525,W,Y,'comparacao')
put('caixa',555,316,2.93,Y,C,'pergunta')
put('cubo',555,316,2.93,C,U,'quadrado')
faixa('nome-cubo','cubo',701,662,C,U,316)
put('dado',890,330,2.47,'seis faces quadradas',T,'exemplo')
put('bloco',972,316,2.93,T,U)
faixa('nome-bloco','bloco retangular',1184,662,'um bloco retangular',U,526,53)
for n,x in [('grande',972),('pequeno',555)]:
 for t,h,u in [('topo',G,R),('baixo','e o fundo',R),('lado',R,'essas duas formas')]:
  put(t+'-'+n,x,316,2.93,h,u)
shot('bloco',1.38,960,521,G,U,'comparacao')
faixa('prismas','prismas',960,201,'essas duas formas',U,382,61,TEAL)
put('torre',676,422,3.54,U,J)
put('piramide',676,188,3.54,U,J,'telhado')
faixa('nome-piramide','pirâmide',1211,411,'parece uma pirâmide',J,406,60,YEL)
s('vertice',ring(50,10,5,RED,2),100,100)
put('vertice',676,188,3.54,'lá no alto',J)
put('vista',870,275,1.35,J,X,'vista-lata')
put('lata',462,337,2.5,J,X,'lata-real')
gest(B,'com o dedo','apresentar',5.09,alvo='vista-lata',junto=True)
for i in range(24):
 a=i*pi/12
 p1=f'{170+158*sin(a)} {170-158*cos(a)}'
 p2=f'{170+158*sin(a+pi/12)} {170-158*cos(a+pi/12)}'
 n='risco-'+str(i)
 s(n,arc(f'M{p1}A158 158 0 0 1 {p2}',BLUE,9),340,340)
 put(n,870,275,1.35,at('da tampa',.16+.098*i,fim=True),X,seca=True,junto=True)
mov=[]
for i in range(1,25):
 a=i*pi/12
 mov.append(move(at('da tampa',.08+.098*(i-1),fim=True),1047+213*sin(a),500-213*cos(a),.096))
add('detetive-dedo',1047,287,1,at('da tampa',.03,fim=True),X,'dedo',frente=True,junto=True,seca=True,mover=mov)
put('cilindro',730,238,4.6,X,None,'final')
put('tampa',730,238,4.6,'círculo em cima',None,'alto')
put('fundo',730,238,4.6,'e outro embaixo',None,'baixo')
finish('ideia',[('teste','Prever o que acontece na rampa.'),('girando','Observar a rotação da bola.'),('escorrega','A caixa mantém uma face apoiada.'),('lata-rolando','Comparar duas posições da mesma lata.'),('comparar-cilindro','Procurar as bases.'),('quadrado','Reconhecer um cubo.'),('prismas','Descobrir o que as caixas têm em comum.'),('telhado','Ver a pirâmide na torre.'),('dedo','Traçar um círculo com a Debinha.')])

def rede(f):
 # A face central fica de frente. A última aba gira com a lateral direita.
 th=f*pi/2
 a=cos(th);z=sin(th)
 def painel(cantos,cor):
  def ponto(x,y,z):
   return f'{200+130*(x+.38*z+.31*f):.2f} {210+130*(y-.38*z+.19*f):.2f}'
  return ob('M'+'L'.join(ponto(*p) for p in cantos)+'Z',cor,5)
 def parede(x1,z1,x2,z2,cor):
  return painel([(x1,-.5,z1),(x2,-.5,z2),(x2,.5,z2),(x1,.5,z1)],cor)
 def aba(l,cor):
  return painel([(-.5,l*.5,0),(.5,l*.5,0),(.5,l*(.5+a),z),(-.5,l*(.5+a),z)],cor)
 return (parede(.5+a,z,.5+a+cos(2*th),z+sin(2*th),'#8fc1ff')+
         parede(-.5-a,z,-.5,0,'#549aff')+aba(1,'#86baff')+
         parede(.5,0,.5+a,z,'#4279dd')+aba(-1,'#b7e3ff')+parede(-.5,0,.5,0,'#70b1ff'))
for i in range(17):s('dobra-'+str(i),rede(i/16),530,420)
pirc=ob('M34 34h32v32H34Z','#ff9f2d',3)+ob('M34 34L50 4l16 30ZM34 66l16 30 16-30ZM34 34L4 50l30 16ZM66 34l30 16-30 16Z','#fde68a',3)
cilc=rect(11,31,78,38,0,'#ddd6fe',2)+ring(50,16,12,VIO,2)+ring(50,84,12,VIO,2)
conec=ob('M50 4L16 58a62 62 0 0 0 68 0Z','#fed7aa',3)+ring(50,83,12,ORANGE,2)
for n,v in [('pir',pirc),('cil',cilc),('cone',conec)]:s('papel-'+n,v,100,100)
s('aresta',arc('M11 33H67',YEL,5),100,100)
s('pingo',ring(8,8,6,RED,2),16,16)
def toque(k,x,y,t,u):
 add('detetive-dedo',x-52,y-5,1,t,u,k,frente=True,seca=True)
def bot(txt,x,y,w,fill=WHITE,cor=NAVY):
 a=rect(x,y,w,73,18,fill,4)
 if txt=='↶':return a+g(arc('M18 28A22 22 0 1 1 19 51M16 10V31H33',WHITE,6),x,y)
 if txt.startswith('✓'):return a+g(arc('M84 39L97 52L120 22',WHITE,8),x,y)+label('Conferir',x+235,y+51,45,WHITE,197)
 return a+label(txt,x+w/2,y+51,40,cor,w-17)
def controles():
 return bot('?',246,477,78,YEL)+bot('↶',340,477,78,PINK)+bot('✓ Conferir',438,477,398,'#069976',WHITE)

s('controles',controles(),860,560)

A='ele parece';V='a bola que';P='o dedé desmontou';Q='quantos quadrados';K=at('vamos contar',.28);L='são as seis';M='a caixa aberta';U='e se a gente';T='agora o cilindro';W='já o cone';R='volte ao';J='no jogo';C='toque no chapéu';F='e depois no cone';G='eles ficam';H2='se quiser mudar';Z2='quando terminar';E='depois escolha';O='na segunda rodada';Q2='qual papel';X=at('procure a tampa',.23);Y='agora é a sua'
r=inicia([act(H,229,147,1.14),act(D,1664,186,1.08,P)])
r['tratamentoVoz']=dict(sha256='59d7e21dd74a3b93caa4ff0a8d0dd3f0a6ea39f5fa6bd79c4e01d42216c8491c',tempos=[[2.27,2.27],[2.8,2.71],[3.38,3.22],[3.84,3.84],[33.47,33.47],[34.05,34.77],[34.09,34.87],[34.26,35.02],[34.3,35.14],[35.19,35.19],[67.76,67.76],[68.36,68.64],[68.43,68.72],[68.74,68.79],[69.31,69.31]])
intro(A)
put('dado',553,357,3.15,A,V,'rever-dado')
put('cubo',1011,357,3.15,A,V,'rever-cubo')
put('bola',553,357,3.15,V,P,'rever-bola')
put('esfera',1011,357,3.15,V,P,'rever-esfera')
put('mesa',635,297,1,K,'é a planificação',seca=True)
put('dobra-0',695,329,1,P,L,'cruz')
gest(D,Q,'pensar',5.13,junto=True)
gest(H,Q,'escuta',5.15,junto=True)
s('mesa',rect(6,6,638,476,40,WHITE,3),650,488)
shot('mesa',1.73,960,540,K,'é a planificação','detalhe')
for i,(x,y) in enumerate([(0,1),(1,1),(2,1),(3,1),(1,0),(1,2)]):
 n='numero-'+str(i)
 s(n,b(4,4,120,120,6,YEL)+label(str(i+1),64,93,81,NAVY,90),128,128)
 put(n,701+x*130,345+y*130,1,['um dois','dois três','três quatro','quatro mais','cinco e outro','seis são'][i],L)
for i in range(17):
 put('dobra-'+str(i),695,329,1,at(L,i*.085),at(L,(i+1)*.085) if i<16 else M,'fecha-'+str(i),seca=True)
 put('dobra-'+str(16-i),695,329,1,at(M,i*.085),at(M,(i+1)*.085) if i<16 else U,'abre-'+str(i),seca=True)
faixa('definicao','planificação',960,203,at('é a planificação',.12),U,520,62,YEL)
for n,a,t,u,v in [('piramide','pir',U,T,'no meio'),('cilindro','cil',T,W,'a tampa e o fundo viram'),('cone','cone',W,R,'um círculo e uma parte')]:
 put(n,528,316,3.68,t,u,'forma-'+a)
 put('papel-'+a,1030,311,3.76,v,u)
 faixa('identifica-'+a,'pirâmide' if a=='pir' else n,705,699,t,u,399,61)
 shot('forma-'+a,1.31,960,557,t,u,'comparacao')
put('cubo',588,251,5.2,R,J,'canto')
shot('canto',1.41,960,520,R,J,'detalhe')
put('aresta',588,251,5.2,'veja a linha',J)
faixa('nome-aresta','aresta',1301,385,'é uma aresta',J,292,60,YEL)
put('pingo',612,389,4,'siga a linha',J,mover=[move('a linha até',904,389,1.43)])
faixa('nome-vertice','vértice',1301,539,'é o vértice',J,306,60,PINK)

def destino(n,txt):
 return rect(4,4,241,299,25,'#edf4ff',4)+g(fig[n],71,7,1.06)+label(txt,124,148,40,NAVY,223)
pares=[('lata','cilindro'),('bola','esfera'),('dado','cubo'),('chapeu','cone')]
for n in ['cubo','esfera','cilindro','cone','piramide']:
 s('casa-'+n,destino(n,'pirâmide' if n=='piramide' else n),249,307)
for n in ['dado','lata','chapeu','bola']:
 s('carta-'+n,rect(5,5,116,116,16,WHITE,4)+g(fig[n],12,12),126,126)
s('painel',rect(6,6,1110,534,32,WHITE,5),1122,546)
put('painel',399,166,1,J,O,'palco',seca=True)
shot('palco',1.33,960,515,J,O,'detalhe')
put('controles',419,264,1,J,E)
for i,(_,n) in enumerate(pares):
 put('casa-'+n,435+i*267,373,1,J,O,'cartao-'+n,seca=True)
for i,(obj,n) in enumerate(pares):
 x=435+i*267
 t=['os pares toque',at('os pares toque',.26),at('os pares toque',.49),G][i]
 u=[765,1049,623,907][i]
 put('carta-'+obj,u,199,1,J,O,'puxar-'+obj,mover=([move(H2,1030,536,.56,10),move('outro sólido',x+61,536,.53,20)] if obj=='bola' else [move(t,x+61,536,.43,21)]))
foco('selecionado',900,193,138,138,C,G,YEL)
toque('aqui',979,284,C,F)
toque('ali',1363,458,F,G)
foco('juntos',1231,367,259,318,at(G,.45),H2)
foco('rever',1024,530,139,139,at(H2,.62),'outro sólido',RED)
toque('mudar',1096,613,'toque de novo','e escolha')
toque('corrigir',822,460,'e escolha',at('outro sólido',.47))
toque('conferir',1051,790,'toque em conferir',E)
for i,n in enumerate(['cubo','cilindro','esfera']):
 faixa('opcao-'+n,n,628+335*i,737,E,O,305,45,WHITE)
put('painel',399,166,1,O,None,'segundo',seca=True)
put('controles',419,264,1,O,None,'novamente')
for i,(n,k,tam) in enumerate([('cubo','papel-pir',1.21),('cilindro','dobra-0',.25),('piramide','papel-cil',1.21)]):
 put('casa-'+n,532+303*i,373,1,O,None,'embaixo-'+n,seca=True)
 put(k,731+163*i,206,tam,O,None,'folha-'+n,seca=True)
gest(D,Q2,'pensar',5.18,junto=True)
gest(H,Q2,'escuta',5.23,junto=True)
foco('papel-circulos',1048,191,142,151,X,'depois de formar',BLUE)
foco('papel-quadrados',884,191,153,151,'conte os quadrados',Y,BLUE)
gest(H,Y,'apresentar',1.45)
finish('aplicar',[('cruz','Imaginar a caixa aberta.'),('numero-5','Contar seis quadrados.'),('fecha-12','Montar o cubo.'),('abre-16','Abrir o cubo.'),('papel-pir','Comparar as planificações.'),('aresta','Seguir a aresta até o vértice.'),('puxar-chapeu','Tocar na peça e no desenho correspondente.'),('conferir','Conferir os pares.'),('papel-circulos','Procurar tampa e fundo.')])
