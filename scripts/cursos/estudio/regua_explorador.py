"""Detetives dos números e das formas. Medir com a régua e com o palmo."""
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
def s(n,a,w=120,h=120):save('detetive-'+n,a,w,h)
def put(n,x,y,k,de,ate,key=None,**opts):add('detetive-'+n,x,y,k,de,ate,key or n,**opts)
def finish(parte,events):
 c.r['situacoes']=[dict(acao=t,ilustracao=k) for k,t in events]
 salvar_json(DEST/f'video-5-{parte}.json',c.r)

def inicia(atores):
 c.r=start(atores)
 return c.r

def regua(a,z,u,quebra=False):
 w=(z-a)*u+120
 corpo=ob(f'M36 6H{w-24}Q{w-6} 6 {w-6} 23V122Q{w-6} 138 {w-24} 138H31L9 117L32 88L8 69L39 43L12 24Z',GOLD)if quebra else rect(6,6,w-12,132,14,GOLD)
 return corpo+''.join(arc(f'M{60+i*u} 8v54',NAVY,6)+label(str(a+i),60+i*u,117,53,NAVY)for i in range(z-a+1))+label('cm',w-31,56,23,NAVY)
s('regua-partida',regua(2,8,154,True),1044,146)
s('lapis-escola',ob('M38 6H673L765 52L673 98H38Q5 98 5 66V38Q5 6 38 6Z','#ffcb91')+rect(6,6,106,91,31,'#ff7a8f',4)+rect(92,6,568,91,5,GOLD,4)+b(113,13,539,21,4,'#ffe994')+b(111,73,542,18,5,ORANGE)+rect(75,6,51,91,6,SKY,4)+arc('M99 13V88',WHITE,6)+ob('M663 7L672 7L765 52L672 97H663L649 75L663 53L649 30Z','#ffcd99',4)+p('M728 33L767 52L728 71Z',NAVY),770,105)
s('espaco-cm',rect(5,5,144,24,10,MINT,3),154,35)
s('traco-cm',arc('M8 6V68',RED,12),16,78)
s('circulo-cm',f'<circle cx="51" cy="51" r="42" stroke="{RED}" stroke-width="9" fill="none"/>',102,102)
s('cinco-cm',rect(6,6,287,115,31,WHITE)+label('5 cm',149,93,91,DARK),299,128)
s('um-cm',label('1 cm',76,51,54,NAVY),154,68)
# Cada viagem percorre um intervalo entre pisos consecutivos.
s('andares',rect(6,6,610,742,33,'#acbbfc')+rect(71,21,254,705,18,NAVY)+''.join(g(rect(0,0,234,87,12,WHITE,4)+label(str(7-j),46,64,57,NAVY)+rect(102,12,113,63,6,SKY,4)+arc('M159 17v53M109 43H208',WHITE,6),352,39+115*j)for j in range(6)),624,758)
s('cabine',rect(5,5,211,94,7,GOLD,4)+rect(24,12,172,86,4,'#f2f5fe',4)+arc('M110 16v76',NAVY,4)+d(14,44,5,DARK),222,104)
A='Ele pôs o lápis'; Q='Quanto mede o lápis';ZP=at('termina no sete então',.03);C='Vamos contar';V='É como subir';U='Comece no dois';R=at('Cinco espaços',.3)
r=inicia([act(H,201,136,1.13),act(D,1673,180,1.1),act(Z,1355,3,.55,at(Q,.39),C)])
r['dialogos']=[dict(ator=Z,fala='Termina no sete, então mede sete!',tomada='fala-zappy-exp-mat-5',retiming=[[0,0],[.36,.41],[.99,.45],[1.03,.56],[1.32,1.26],[1.71,1.42],[1.94,1.95],[2,1.99],[2.3,2.32],[2.7,2.36],[2.98,2.96],[3.28,3.28]])]
put('regua-partida',446,467,1,None,V,'regua')
put('lapis-escola',502,235,1,None,V,'lapis',mover=[move(A,504,357,1.03)])
gest(H,1,'apresentar',2.45,alvo='regua')
shot('regua',1.42,960,476,A,Q,'detalhe')
put('espaco-cm',506,637,1,'Cada espaço',Q,'unidade')
put('um-cm',506,676,1,'vale um centímetro',Q)
gest(D,Q,'pensar',3.7,junto=True)
gest(H,Q,'escuta',3.86,junto=True)
put('circulo-cm',1225,506,1,at(ZP['fala'],.42),C,'fim-sete',pulsar=['sete marca'])
gest(H,'Mas o sete','apresentar',2.05,alvo='lapis')
shot('lapis',1.38,962,455,C,V,'detalhe')
for i,w in enumerate(['um dois três','dois três quatro','três quatro cinco','quatro cinco','cinco o lápis']):
 x=506+154*i
 put('espaco-cm',x,625,1,w,V,'vaos-'+str(i),seca=True)
 put('cubos-'+str(i+1),x+27,680,.65,w,V,'ordem-'+str(i))
 snd(w,v=.095)
put('cinco-cm',752,191,1,'o lápis mede',V,'tamanho')
put('andares',589,148,1,V,U)
put('cabine',674,755,1,V,U,mover=[move(at('no elevador',.03+i*.53),674,640-115*i,.49)for i in range(5)])
for i in range(5):put('cubos-'+str(i+1),1247,653-115*i,.66,at('no elevador',.39+i*.53),U,'pisos-'+str(i),seca=True)
gest(H,'do segundo ao sétimo','apresentar',2,alvo='andares')
put('regua-partida',446,467,1,U,None,'volta-regua')
put('lapis-escola',504,357,1,U,None,'volta-lapis')
def durante(t):return at('contando os espaços',t,fim=True)
put('dedo',450,628,1,U,R,'dedo-conta',mover=[move(durante(.15+.69*i),604+154*i,628,.67)for i in range(5)],junto=True)
for i in range(5):
 k='mede-'+str(i)
 t=durante(.26+i*.69)
 put('espaco-cm',506+154*i,623,1,t,None,k,junto=True)
 if i<4:r['gestos'].append(dict(ator=D,em=t,pose='apresentar',alvo=k,junto=True))
 else:gest(D,t,'apresentar',.72,alvo=k,junto=True)
gest(H,U,'escuta',6.65,junto=True)
put('traco-cm',498,473,1,'primeiro tracinho',None)
finish('ideia',[('regua','Régua quebrada antes do dois.'),('lapis','Alinhar as extremidades com dois e sete.'),('unidade','O espaço de um centímetro.'),('vaos-4','O quinto intervalo termina na marca sete.'),('cabine','O elevador sobe cinco andares.'),('dedo-conta','Acompanhar o gesto do Dedé e contar os intervalos.')])

# Corda com punhos e trama em relevo. Primeiro enrolada, depois esticada na mesma escala.
def corda(w,cor):
 a=rect(4,16,w-8,29,13,cor,4)+''.join(arc(f'M{i} 22l-15 16',WHITE,4)for i in range(83,w-58,34))
 for x in [5,w-69]:a+=rect(x,6,64,49,12,cor,4)+arc(f'M{x+16} 19v22m13 -22v22',WHITE,5)
 return a
for nome,cor,w in [('rosa','#ff7baf',800),('azul',SKY,600)]:
 t='M53 228C52 128 240 8 307 105C376 207 105 302 61 159C16 13 234 27 282 212'
 a=arc(t,NAVY,31)+arc(t,cor,19)+''.join(rect(x,y,46,86,16,cor,6)+arc(f'M{x+12} {y+19}h22m-22 16h22',WHITE,6)for x,y in [(29,206),(258,206)])
 s('laco-'+nome,a,370,308)
 s('corda-'+nome,corda(w,cor),w,61)
def ficha(n,t,w,col=WHITE):
 s(n,rect(5,5,w-10,87,20,col,4)+label(t,w/2,70,62,NAVY,w-26),w,98)
for n,t,w,col in [('metros','2 m',218,'#ffe2e9'),('cento','150 cm',299,'#dbedff'),('soma','200 cm',309,'#ffe2e9'),('metade','50 cm',201,GOLD),('parcial','100 cm',389,'#ffe2e9'),('quatro-m','4 m',111,WHITE),('quatro-cm','435 cm',158,WHITE)]:
 ficha('fita-'+n,t,w,col)
s('nome-b',label('Debinha',103,57,52,NAVY,200),206,76)
s('nome-d',label('Dedé',103,57,52,NAVY,200),206,76)
s('traco-final',arc('M6 5V357',NAVY,6),13,363)
s('sobra-corda',arc('M9 8v20h182V8',DARK,9),200,38)
s('tela-regua',rect(6,6,1110,585,27,'#f1f9f6',4),1122,597)
s('regua-inteira',regua(0,10,90),1020,146)
s('fita-rosa',rect(3,3,264,74,11,'#f8b4cf',3)+''.join(arc(f'M{x} 8v64','#ffe4f2',9)for x in range(39,258,49)),270,80)
s('guias-fita',''.join(arc(f'M{x} 5v16M{x} 31v16M{x} 57v13',NAVY,4)for x in (4,274)),279,76)
s('fita-baixo',rect(5,5,860,80,9,'#acdfc0',4)+''.join(arc(f'M{x} 11v68','#dbf9db',9)for x in range(51,864,52)),870,90)
s('fita-sobra',rect(4,4,62,80,11,GOLD,4)+label('?',35,66,57,NAVY),70,88)
for k,txt in enumerate(['1 m','100 cm']):
 s('metro-'+str(k),rect(4,5,192,80,12,MINT if k else '#ffea9d',4)+label(txt,100,62,46,NAVY,183),200,90)
for k in range(1,5):s('soma-cm-'+str(k),label(str(k*100)+' cm',85,49,42,DARK,165),170,66)
for k in [31,35,431]:ficha('chute-'+str(k),str(k),141)
A='Na praça';Q='Qual corda';C=at('cento e cinquenta parece',.24);V='Um metro tem';J='Agora sim';P='para comparar';U='Agora é a sua vez';G='Quanto mede a fita';T=at('Conte os espaços a partir',.24);K='quando acertar';Y='Ela vai até';O='Depois toque';ZP='Quantos centímetros';W='olhe o pedacinho'
r=inicia([act(H,195,150,1.11),act(B,518,162,1.03,A,C),act(D,1681,186,1.07,A,C)])
put('regua-partida',475,419,.92,None,A,'rever-regua')
put('lapis-escola',529,318,.92,None,A,'rever-lapis')
gest(H,'a gente conta','apresentar',2.7,alvo='rever-regua')
for n,x,w,nome in [('rosa',707,'a da debinha tem','metros'),('azul',1121,'a do dedé tem','cento')]:
 put('laco-'+n,x,272,.96,A,C)
 put('fita-'+nome,x+(54 if n=='rosa' else 10),596,1,w,C,'medida-'+n)
for ator in [H,B,D]:gest(ator,Q,'escuta' if ator==H else 'pensar',3.52,junto=True)
for i,(n,cor,y)in enumerate([('b','rosa',335),('d','azul',604)]):
 put('nome-'+n,429,y,.98,C,U)
 put('corda-'+cor,660,y,1,V,U)
put('fita-metros',804,286,1,C,V,'metros',pulsar=['unidades diferentes'])
put('fita-cento',804,566,1,C,V,'cento-cm',pulsar=['unidades diferentes'])
put('fita-cento',799,690,1,V,U,'azul-cm')
put('traco-final',650,321,1,V,U)
for i,w in enumerate([V,'então dois metros']):put('fita-parcial',665+400*i,210,1,w,J,'pedaco-'+str(i))
put('fita-soma',915,202,1,J,U)
put('sobra-corda',1260,413,1,'de cento e cinquenta',U)
put('fita-metade',1259,472,1,'faltam cinquenta',U)
shot('nome-b',1.36,945,488,C,P,'detalhe')
gest(H,P,'apresentar',2.48,alvo='corda-rosa')
put('tela-regua',397,189,1,U,None,'painel',seca=True)
put('regua-inteira',443,456,1,U,O,'regua-jogo')
put('fita-rosa',953,333,1,U,O,'fita-jogo',mover=[move(Y,503,333,.94)])
put('guias-fita',949,403,1,U,O,'guias',mover=[move(Y,499,403,.94)])
for i,n in enumerate([3,5,8]):put('cubos-'+str(n),690+i*186,633,.89,U,K,'palpite-'+str(i))
gest(H,'ela começa no cinco','apresentar',1.78,alvo='fita-jogo')
gest(H,G,'escuta',3.82,junto=True)
shot('painel',1.42,958,511,T,None,'detalhe')
put('dedo',1028,394,.95,'toque na fita rosa',O,'levar',mover=[move(Y,578,394,.94)],frente=True)
put('fita-quatro-m',477,324,.62,O,None)
put('fita-quatro-cm',440,487,.73,O,None)
put('fita-baixo',564,478,1,O,None)
for i in range(4):
 a=at('toque em cada metro',.27+.56*i)
 x=564+200*i
 put('metro-0',x,303,1,O,a,'amarelo-'+str(i),seca=True)
 put('metro-1',x,303,1,a,None,'verde-'+str(i),seca=True)
 put('soma-cm-'+str(i+1),1230,219,1,a,at('toque em cada metro',.27+.56*(i+1))if i<3 else None,'contador-'+str(i),seca=True)
 snd(a,v=.075)
put('dedo',603,381,.93,'toque em cada metro',ZP,'tocar',frente=True,mover=[move(at('toque em cada metro',.4+.56*i),803+i*200,381,.37)for i in range(3)])
put('fita-sobra',1364,479,1,ZP,None,'sobra',pulsar=[W])
for i,n in enumerate([31,35,431]):put('chute-'+str(n),703+183*i,637,1,ZP,None,'resposta-'+str(n))
finish('ideia-1',[('laco-rosa','Comparar duas cordas enroladas.'),('pedaco-0','Trocar cada metro por cem centímetros.'),('sobra-corda','A sobra de cinquenta é a diferença.'),('fita-jogo','A fita começa no cinco e termina no oito.'),('levar','A fita desliza ao zero depois do toque.'),('tocar','Trocar os quatro metros por centímetros.'),('sobra','Localizar a diferença antes de escolher o cartão.')])

# Palmo aberto. A ponta do polegar e a do mínimo delimitam a mesma largura nas duas escalas.
mao=ob('M82 207Q77 184 54 164L12 133Q0 123 6 115Q12 105 27 111L69 130Q79 132 74 118L37 56Q29 42 40 35Q51 30 59 43L98 100Q103 105 102 96L88 25Q85 9 98 7Q110 5 113 21L130 94Q132 101 135 94L148 37Q151 24 163 26Q176 28 172 45L161 107Q160 117 169 111L213 78Q224 70 231 80Q239 89 227 100L190 135Q176 148 168 169L154 208Q121 224 82 207Z','#ffc898',5)
mao+=arc('M69 130Q98 135 103 165','#db8357',5)+arc('M105 119Q124 110 142 118','#db8357',4)
s('mao-palmo',group(mao,'translate(120 100) scale(1.018) rotate(8.6) translate(-120 -101)'),240,224)
s('ponta-palmo',ring(19,19,13,GOLD,4),38,38)
s('medir-palmo',arc('M6 15V46H464V15',DARK,9),471,56)
s('guia-palmos',arc('M6 5V443',NAVY,7),12,450)
s('tampo',rect(60,368,69,188,11,'#b87352')+rect(974,368,69,188,11,'#b87352')+rect(6,20,1091,471,31,'#bd6e43')+rect(6,6,1091,447,27,'#ffdb9c')+arc('M21 182H1076','#e8a76c',5),1104,569)
s('tira-palmo',arc('M5 5V29H475V5',DARK,9),480,37)
T='O Dedé mediu';A='Eu medi a mesma';Q='A mesa cresceu';F=at('A mesa é a mesma',.29);U='Abra a mão como';R=at('O segundo palmo',.29)
r=inicia([act(H,209,136,1.13),act(D,1684,183,1.1)])
r['dialogos']=[dict(ator=D,fala='A mesa ficou maior quando eu medi!',tomada='fala-dede-exp-mat-5',retiming=[[0,0],[.06,.02],[.11,.13],[.20,.17],[.46,.49],[.74,.83],[1.13,.87],[1.29,1.35],[1.54,1.57],[1.63,1.67],[2.01,2.14],[2.48,2.48]])]
r['tratamentoVoz']=dict(sha256='588cb2980e0fb3b38225c190ad3d78cd621ad0e1b9f7589dae8493550c9d5369',tempos=[[12,12],[12.53,12.51],[14.51,14.72],[14.54,15.05],[15.26,15.26],[27.91,27.92],[28.62,27.96],[28.87,28.21],[29.02,28.77],[29.06,28.90],[29.4,29.41],[30.1,30.1]])
put('mao-palmo',720,218,2,None,T,'aberta')
put('ponta-palmo',702,400,1,'ponta do dedão',T,'polegar')
put('ponta-palmo',1178,400,1,'ponta do mindinho',T,'mindinho')
put('medir-palmo',724,686,1,'temos um palmo',T,'distancia')
gest(D,.23,'mao-pare',4.17)
gest(H,.15,'mao-pare',2.1)
put('tampo',410,246,1,T,None,'mesa')
for i in range(2):put('guia-palmos',475+960*i,253,1,T,None,'margem-'+str(i))
for n,inicio,y in [(6,T,269),(4,A,445)]:
 k=4/n
 for i in range(n):
  put('mao-palmo',482+i*240*k,y,k,at(inicio,.33+i*.36),U,'palmo-'+str(n)+'-'+str(i),seca=True)
 put('cubos-'+str(n),917,166 if n==6 else 752,.74,'seis palmos' if n==6 else 'contei quatro',U,'quantos-'+str(n))
gest(H,A,'apresentar',2.07,alvo='mesa')
gest(D,'a mesa ficou','cara-curiosa',1.8)
gest(H,Q,'escuta',3.84,junto=True)
gest(D,Q,'pensar',3.66,junto=True)
shot('mesa',1.27,963,501,F,'Quando a unidade','detalhe')
gest(H,'Quando a unidade','apresentar',2.83,alvo='mesa')
gest(D,U,'mao-pare',7.57,junto=True)
gest(H,U,'mao-pare',3.61,junto=True)
for i in range(2):
 w=at('com ele',.23+1.46*i,fim=True)
 put('mao-palmo',481+480*i,269,2,w,None,'acompanhe-'+str(i),junto=True)
 put('tira-palmo',481+480*i,733,1,w,None,'passo-'+str(i),junto=True)
put('ponta-palmo',942,450,1,R,None,'encostar',pulsar=['primeiro terminou'])
finish('conferir',[('aberta','Abrir a mão e localizar as duas pontas.'),('mesa','A mesma mesa medida em seis palmos do Dedé e quatro da Helena.'),('acompanhe-0','Dedé abre a mão e as duas medidas aparecem em sequência.'),('encostar','O segundo palmo começa onde o primeiro terminou.')])
