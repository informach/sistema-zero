"""Salvei, e agora? As figuras das capas e dos convites vêm do jogo."""
import json, re
import clube_explorador as c
from clube_explorador import (
 BASE,DEST,H,B,D,Z,NAVY,BLUE,SKY,MINT,DARK,CREAM,WHITE,GOLD,ORANGE,RED,
 g,d,b,rect,ring,ob,arc,p,label,save,spark,at,act,add,move,snd,
 start,gest,shot,intro,cloud,tree,flower,group
)
def finish(n,actions):
 ids={v['id'] for v in c.r['pecas']}
 for k,_ in actions:
  if k not in ids: raise ValueError('Peça ausente '+k)
 c.r['situacoes']=[dict(acao=t,ilustracao=k) for k,t in actions]
 (DEST/f'computacao-explorador-a10-p{n:02}.json').write_text(json.dumps(c.r,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
def s(name,a,w,h):save('arq-'+name,a,w,h)
def put(name,x,y,scale,t,u,key=None,**opts):add('arq-'+name,x,y,scale,t,u,key or name,**opts)
ui=(BASE/'packages/member-shell/src/components/activity-library/games/explorador/aula-exp-computacao.tsx').read_text('utf8')
def icon(t):
 i=ui.index("nome === '"+t+"'")
 a=ui[ui.index('<g',i):ui.index('</g>',i)+4]
 for k in ['Width','Linejoin','Linecap']:a=a.replace('stroke'+k,'stroke-'+k.lower())
 return ' '.join(a.split())
def tile(col=WHITE,w=340,h=314):
 return rect(10,10,w-20,h-20,38,col,7)
def foco(w,h):
 return f'<rect x="9" y="9" width="{w-18}" height="{h-18}" rx="39" stroke="#0d906d" fill="none" stroke-width="16"/>'
def badge(t,j):
 return tile(['#eef6ff','#f8f0ff'][j%2])+g(icon(t),76,21,1.89)+label(t,170,272,55,NAVY,300)
for j,t in enumerate(['Estrela','Sol','Flor','Coração']):s('op'+str(j),badge(t,j),340,314)
def task(t,j):
 for k in [0,1]:put('op'+str(k+j),612+410*k,341,1,t,None)
 gest(H,t,'apresentar',1.6)
 shot(H,1.28,785,471,t,None,'medio-da-professora')
def borboleta():
 return ob('M48 46C-5 -24 -7 51 19 57C-1 87 38 99 49 67C70 105 100 87 82 57C111 47 96 -17 48 46Z','#b288ff',4)+d(23,40,9,CREAM)+d(76,40,9,CREAM)+arc('M50 38L39 21M50 38L61 21',NAVY,4)+b(43,35,14,38,8,NAVY)
def garrafa(t,a):
 return rect(80,26,102,82,19,'#23bbac')+rect(60,22,142,49,14,BLUE)+ob('M80 97Q26 116 26 166V387Q26 427 66 427H194Q234 427 234 387V166Q234 111 182 97Z',SKY)+arc('M47 183V152Q52 131 77 122',WHITE,11)+rect(18,191,224,175,23,CREAM,5)+g(a,77,202,1.06)+label(t,130,343,42,NAVY,187)
for idx,(t,a) in enumerate([('Debinha',borboleta()),('Dedé',icon('Sol')),('Helena',icon('Flor'))]):s('garrafa-'+str(idx),garrafa(t,a),260,446)
s('foco',foco(262,196),262,196)
s('caixa',rect(10,10,1000,218,30,'#d1703e')+rect(427,34,163,39,20,NAVY)+b(34,122,955,75,8,'#ffb768'),1020,239)
def foguete():
 a=ob('M90 163L112 232L137 163Z',GOLD)+ob('M74 107Q28 130 32 200L91 161L137 161L193 198Q196 136 151 107Z',RED)
 a+=ob('M78 172Q43 81 113 14Q183 81 148 172Z',BLUE)+ob('M81 61Q92 32 113 14Q138 35 145 61Z',SKY)
 return a+ring(113,108,24,WHITE)+d(113,108,17,SKY)+spark(36,66,.84)+spark(195,117,.73)
def gato():
 a=ob('M49 139Q46 94 54 43L106 69Q130 64 160 71L207 43Q222 97 217 146C213 227 58 232 49 139Z','#ffb34d')
 a+=p('M65 62L91 77L65 93ZM193 62L171 77L199 98Z','#f88077')+d(82,155,13,'#ff8b65')+d(181,155,13,'#ff8b65')
 return a+arc('M75 126Q92 113 105 126M159 126Q174 113 189 126M132 150Q122 167 109 154M132 150Q142 167 155 154M64 156L24 151M65 170L29 179M196 156L237 151M196 170L233 179',NAVY,6)+ob('M122 141H142L132 152Z',RED,4)
def chapeu():
 return ob('M66 144L132 17L197 144Q133 172 66 144Z',MINT)+arc('M93 115L151 76M115 140L168 106',CREAM,12)+ring(132,20,15,GOLD,4)
s('rotulo',tile(CREAM,420,140)+label('?',210,101,78,NAVY),420,140)
for i,(obj,txt) in enumerate([(g(foguete(),76,5,.84),'Foguete azul'),(g(gato(),31,3,1.06),'Gato'),(g(icon('Flor'),88,26,1.66),'Flor')]):
 s('arq'+str(i),tile()+obj+label(txt,170,271,45,NAVY,294),340,314)
s('pasta',ob('M15 91V42Q15 17 39 17H296L367 82H1096Q1120 82 1120 106V453Q1120 479 1096 479H39Q15 479 15 454Z',GOLD)+rect(12,95,1112,384,34,'#ffe6a4'),1139,496)
s('aba',rect(12,12,581,406,40,NAVY)+b(34,34,537,361,20,WHITE)+g(foguete(),188,45)+b(61,292,483,86,17,'#e0eeff'),607,433)
s('nome',label('Foguete azul',241,57,52,NAVY),483,80)
a='todas as garrafinhas'
l=at('Cadê a minha',-.63)
m='pela etiqueta'
v='Quando você salva'
w='mesmo que os arquivos'
q='Olha o Dedé'
u='Aponte a garrafinha'
i=at('A da borboleta',.29)
y='Se você salvasse'
t=at('Um nome bom',.29)
e='Agora toque'
r=c.r=start([act(H,235,133,1.14),act(B,1648,203,.99,l,v),act(D,1664,197,.98,q,y)])
r['dialogos']=[dict(ator=B,fala='Cadê a minha garrafinha no meio de tantas?',tomada='fala-debinha-exp-comp-10',retiming=[[0,0],[.11,.02],[.31,.32],[.45,.69],[1.19,.71],[1.39,1.41],[1.75,1.8],[1.91,1.95],[2.39,2.08],[2.87,2.74],[2.96,2.96]])]
r['tratamentoVoz']=dict(sha256='064414e181f16c202ffa6d7a1ade4ecbcdb95ba2d5d7f52a0353c07718bb4d6b',tempos=[[5.54,5.54],[6.43,6.05],[7.09,6.91],[7.96,7.28],[8.21,7.92],[9.11,9.11],[28.33,28.33],[28.86,29.0],[28.9,29.44],[29.47,29.49],[29.59,29.59],[36.86,36.86],[37.37,37.14],[37.53,37.35],[37.62,37.69],[37.98,37.98]])
intro(a)
for j,(x,o) in enumerate([(a,v),(q,y)]):
 put('caixa',465,549,1,x,o,'caixa-'+str(j))
 for k in range(3):
  z=[526,845,1164]
  put('garrafa-'+str(k),z[k],182,1,x,o,'squeeze-'+str(j)+str(k),mover=[move('misturou as garrafinhas',z[2-k],182,1.33,166*(1-k))] if j and k!=1 else [])
gest(H,at(a,.5),'apresentar',1.67)
shot('squeeze-00',2.04,699,405,m,v,'detalhe')
put('foco',525,362,1,m,v,'pista')
put('aba',711,265,1,v,w)
put('nome',772,557,1,'dá um nome',w)
shot('aba',1.75,1015,467,v,w,'detalhe')
put('pasta',393,184,1,w,q)
for k in range(3):
 put('arq'+str(k),461+354*k,325,.88,w,q,'arquivo-'+str(k),mover=[move(at('troquem de lugar',.1),461+354*(2-k),325,1.51,(1-k)*202)] if k!=1 else [])
shot('pasta',1.43,960,483,w,q,'detalhe')
gest(D,at(q,.45),'apresentar',1.74)
gest(H,u,'escuta',2.15,junto=True)
put('foco',1163,362,1,i,y,'resposta')
shot('resposta',1.77,1230,450,i,y,'detalhe')
put('rotulo',669,303,1.14,y,t)
gest(H,'que nome você daria','pensar',2.38,junto=True)
put('arq0',714,229,1.35,t,e,'azul')
shot('azul',1.6,960,444,t,e,'detalhe')
task(e,0)
finish(1,[('caixa-0','Olhar a caixa de achados e perdidos.'),('pista','Reconhecer nome e figura.'),('nome','Salvar com nome.'),('pasta','Procurar o arquivo pelo nome.'),('resposta','Achar a garrafinha depois da troca.'),('op0','Escolher uma capa.')])

s('gato',tile(WHITE,393,432)+g(gato(),12,100,1.38),393,432)
s('chapeu',chapeu(),265,174)
s('borda',foco(408,446),408,446)
s('estrelinha',icon('Estrela'),100,100)
s('ideia',ring(94,88,75,WHITE)+ring(53,184,17,WHITE)+d(28,223,10,NAVY)+g(chapeu(),8,29,.65),185,240)
a='A Debinha desenhou'
l='Quer colocar'
m=at('Eu desenharia',-.55)
v='Ela faz uma cópia'
w='a mudança vai'
q='Agora ela tem'
u='Aponte a versão nova'
i=at('A do chapéu',.32)
y='se amanhã'
t=at('Existe sim',.3)
e='Agora escolha'
r=c.r=start([act(H,235,133,1.14),act(B,1656,224,.94,a,m),act(Z,1320,194,1.15,m,v)])
r['dialogos']=[dict(ator=Z,fala='Eu desenharia o chapéu direto no gato e pronto!',tomada='fala-zappy-exp-comp-10',retiming=[[0,0],[.14,.1],[.93,.91],[1.41,1.46],[1.8,1.98],[1.84,2.12],[3.3,2.16],[3.36,2.74],[3.39,3.06],[3.53,3.5],[3.92,3.92]])]
put('arq1',741,222,1.22,None,a,'arquivo-gato')
put('gato',538,229,1,a,e,'original')
put('ideia',1309,146,1,l,m)
gest(B,'sem perder','pensar',1.74)
gest(H,'Se salvar por cima','pensar',1.56)
put('gato',538,229,1,v,e,'copia',mover=[move(at(v,.32),1072,229,.96,89)])
put('chapeu',1131,275,1.03,w,e)
shot('copia',1.66,1000,454,v,q,'detalhe')
gest(H,q,'apresentar',1.59)
gest(H,u,'escuta',2.3,junto=True)
put('borda',1065,222,1,i,y,'nova')
gest(H,'ele ainda existe','escuta',2.35,junto=True)
put('borda',531,222,1,t,e,'antiga')
shot('original',1.53,944,461,t,e,'detalhe')
task(e,2)
put('estrelinha',937,212,.9,'A cópia ganha uma estrela',None)
finish(2,[('original','Manter o original.'),('copia','Deslizar a cópia para o lado.'),('chapeu','Editar somente a cópia.'),('antiga','Confirmar que o original continua lá.'),('op2','Escolher qual desenho copiar.')])

def bolo():
 a=rect(34,116,221,117,20,'#ec8850')+b(37,180,215,22,0,CREAM)+rect(14,229,264,19,10,SKY)
 a+=rect(131,61,23,74,4,BLUE,4)+ob('M142 53Q106 49 146 4Q180 48 142 53Z',GOLD,4)
 a+=ob('M34 145V124Q34 107 54 107H236Q255 107 255 124V155Q241 175 224 157T190 157T155 157T120 157T85 157T51 157Q34 171 34 145Z','#ff83a6')
 return a+spark(58,64,.92)+spark(232,64,.75)
def mic():
 return rect(48,9,63,104,31,RED)+arc('M20 80Q19 144 80 144Q138 144 139 80M80 144V179M39 179H121',NAVY,12)+arc('M53 42H75M53 66H75',WHITE,7)
def ondas():
 return ''.join(b(15*k,62-h,10,2*h,5,DARK) for k,h in enumerate([9,19,45,18,29,55,27,21,45,30,24,16,7]))
def msg():
 return label('Parabéns,',153,79,52,NAVY,291)+label('vovó!',153,147,71,DARK,264)
def tela():
 return rect(9,9,688,390,32,NAVY)+b(30,30,646,349,20,WHITE)+b(282,401,134,45,2,NAVY)+rect(201,434,292,20,9,SKY)
def formato(k):
 arts=[g(msg(),17,47),g(bolo(),51,21,.81),g(mic(),21,60,.76)+g(ondas(),154,84,.83),g(bolo(),51,21,.81)+arc('M29 99L17 80M32 126L16 116M306 105L323 87M309 130L325 117',DARK,7)]
 return tile()+arts[k]+label(['Texto','Imagem','Som','Animação'][k],170,281,45,NAVY)
s('bolo',bolo(),290,261)
s('voz',mic(),159,195)
s('onda',ondas(),196,124)
s('mensagem',msg(),306,168)
s('tela',tela(),710,469)
s('oculos',arc('M18 117L93 17M390 117L311 17M180 124Q209 101 232 124',NAVY,17)+ring(101,125,79,SKY,13)+ring(307,125,79,SKY,13)+arc('M73 106L102 73M285 104L314 73',WHITE,12),410,220)
s('destaque',foco(356,330),356,330)
for k in range(4):s('forma-'+str(k),formato(k),340,314)
def botao(x,y,t):
 return g(rect(4,4,372,98,24,WHITE,4)+label(t,209,68,46,NAVY,280),x,y)
def mural():
 a=tile(WHITE,865,716)+rect(54,39,755,85,22,'#ffdfab',4)+g(icon('Estrela'),223,45,.66)+label('Feira do clube',471,97,46,NAVY)
 for k,t in enumerate(['Para ler','Para ouvir','Para ver mexer']):
  a+=g(rect(0,0,236,106,22,CREAM,4)+label(t,118,66,36,NAVY,214),55+k*259,162)
 for k,t in enumerate(['Desenho','Gravador','Texto','Animação']):
  ic=[rect(0,0,40,36,4,WHITE,3)+p('M2 34L15 16L24 25L29 20L38 34Z',BLUE)+d(29,9,5,BLUE),g(mic(),3,-4,.25),arc('M6 8V0H41V8M24 0V38M15 38H33',BLUE,6),ob('M3 12L36 12V36H3ZM2 11L0 1L35 -6L38 4Z',BLUE,4)][k]
  x,y=50+k%2*391,307+k//2*119
  a+=botao(x,y,t)+g(ic,x+28,y+33)
 return a+rect(54,562,364,97,24,'#eef6ff',4)+label('Ver como',236,624,45,NAVY)+rect(438,562,380,97,24,'#154e92',4)+p('M488 588L528 610L488 635Z',WHITE)+label('Testar',658,627,48,WHITE)
s('mural',mural(),865,716)
s('lugar',foco(254,125),254,125)
s('teste',foco(403,120),403,120)
a='Mas como mandar'
l='A vovó da Debinha'
m='No programa de texto'
v='No programa de desenho'
w='No gravador'
q='no programa de animação'
u='O que essas quatro'
i=at('Todas dizem parabéns',.28)
y='O que muda'
z='a vovó está'
j='Qual formato'
t=at('O som que ela escuta',.29)
e='Agora é a sua vez'
r=c.r=start([act(H,235,133,1.14),act(B,1678,247,.93,l,u)])
r['tratamentoVoz']=dict(sha256='63f61a934dfba6d0cfd3bd01fccbcfde1e676b866310e16b201151caded0a814',tempos=[[26.19,26.19],[27.08,26.68],[27.15,27.13],[27.63,27.63],[41.31,41.31],[42.4,41.8],[42.43,42.02],[42.5,42.5]])
for k in range(2):put('gato',607+382*k,223,.87,None,a,'versao-'+str(k))
put('chapeu',1040,263,.89,None,a,'festa')
put('rotulo',718,320,1,a,l)
put('tela',627,220,1,l,u)
put('mensagem',751,291,1.5,'a Debinha escreve',v)
put('bolo',810,260,1.2,v,w,'desenho')
put('voz',739,304,1.26,w,q)
put('onda',991,338,1.08,'ela grava a voz',q)
put('bolo',828,274,1.04,q,u,'danca',mover=[move(at(q,.94),956,274,.65,16),move(at(q,1.63),711,274,.66,17),move(at(q,2.32),848,274,.68,17)])
shot('tela',1.9,987,445,m,u,'detalhe')
for k in range(4):
 x=468+k*345
 put('forma-'+str(k),x,317,.93,u,e)
 put('destaque',x-7,310,.93,i,y,'grupo-'+str(k))
 tt=['texto imagem','imagem som','som ou animação','ou animação']
 put('destaque',x-7,310,.93,tt[k],tt[k+1] if k<3 else 'Agora pense','ordem-'+str(k),seca=True)
shot('forma-1',1.29,1146,460,y,'Agora pense','detalhe')
gest(H,u,'escuta',2.52,junto=True)
put('oculos',880,650,1.09,z,j)
gest(H,j,'pensar',2.52,junto=True)
put('destaque',1151,310,.93,t,e,'ouvindo')
shot('forma-2',1.29,1146,460,t,e,'detalhe')
put('mural',648,108,1,e,None)
gest(H,e,'apresentar',1.4)
tt=['para ler o convite','em outro para ouvir','em outro para ver','Toque em Testar']
for k in range(3):put('lugar',694+259*k,260,1,tt[k],tt[k+1],'lugar-'+str(k),seca=True)
put('teste',1074,659,1,tt[3],None)
shot('mural',1.29,1082,466,'No mural',None,'detalhe')
finish(3,[('mensagem','Ler a mensagem para a avó.'),('desenho','Representar a festa com um bolo.'),('voz','Identificar o microfone.'),('danca','Ver o mesmo bolo em movimento.'),('oculos','Escolher o formato adequado.'),('mural','Mostrar a ordem dos lugares.'),('teste','Indicar onde testar.')])
