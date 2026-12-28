"""Receita da aula 1 para validação, diálogos da família, da partida ao jogo de mesa."""
import hashlib, subprocess, re
from pathlib import Path
from math import sin,cos,pi
import json
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.roundingPen import RoundingPen
root=Path(__file__).resolve().parents[3]
course='transformando-o-vilao-em-aliado'
clips=json.loads((root/'art/aulas/direcao'/(course+'.json')).read_text(encoding='utf8'))['clipes']
if 'jantar' not in json.dumps(clips[:2]).lower():
 raise SystemExit('Este gerador requer a direção histórica do jantar. A edição atual usa outro roteiro.')
dst=root/'docs/aulas-interativas/pais'/course/'producao-flat2d/piloto-3'
dst.mkdir(parents=True,exist_ok=True)
N='#203457'; W='#fffef8'; Y='#ffbf42'; R='#ee584b'; M='#1c9d90'; A='#315dd5'; L='#cdeef8'; T='#fff4d9'; U='#124d57'
def save(name,s,w=200,h=200):
 (root/'art/aulas/estudio'/('jantar-'+name+'.svg')).write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}">{s}</svg>',encoding='utf8')
def g(s,x=0,y=0,z=1,a=0):return f'<g transform="translate({x} {y}) scale({z}) rotate({a})">{s}</g>'
def path(q,c=N,k=0,l=N):return f'<path d="{q}" fill="{c}" stroke="{l}" stroke-width="{k}" stroke-linecap="round" stroke-linejoin="round"/>'
def line(q,c=N,k=6):return path(q,'none',k,c)
def b(x,y,w,h,r,c,k=0,s=N):return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{c}" stroke-width="{k}" stroke="{s}"/>'
def d(x,y,r,c,k=0,s=N,h=None):return f'<ellipse cx="{x}" cy="{y}" rx="{r}" ry="{h or r}" fill="{c}" stroke-width="{k}" stroke="{s}"/>'
def e(x,y,r,h,c,k=0,s=N):return d(x,y,r,c,k,s,h)
gs=TTFont(root/'docs/aulas-interativas-tecnico/educacao-financeira/_producao/fontes/Nunito-Bold.ttf')
glyph=gs.getGlyphSet()
def txt(t,x,y,f,c=N):
 names=[gs.getBestCmap()[ord(a)] for a in t]
 scale=f/gs['head'].unitsPerEm
 x-=sum(glyph[n].width for n in names)*scale/2
 pen=SVGPathPen(glyph)
 for n in names:
  glyph[n].draw(TransformPen(RoundingPen(pen),(scale,0,0,-scale,x,y)))
  x+=glyph[n].width*scale
 return path(pen.getCommands(),c)
def spark(x,y,z=1,c=Y):return g(path('M0 -32 Q4 -5 28 0 Q4 4 0 32 Q-4 5 -28 0 Q-5 -4 0 -32',c),x,y,z)
H,J,D,B,Z='helena','julio','dede-inventor','debinha-crianca','zappy'
def at(f,o=0,i=1,fim=False):return dict(fala=f,offset=o,vez=i,fim=fim)
def span(a,t):return {k:v for k,v in [('de',a),('ate',t)] if v is not None}
def actor(key,x,y,z,a=None,t=None,**kw):return dict(id=key,x=x,y=y,escala=z,**span(a,t),**kw)
def start(actors):return dict(versao=1,cenario='jantar-casa',atores=actors,pecas=[],camera=[],gestos=[],situacoes=[],dialogos=[],som=dict(ambiente='nenhum',volume=.74,abelha=.15,efeitos=[]))
def fx(t,k='tecido',v=.1):r['som']['efeitos'].append(dict(em=t,efeito=k,volume=v))
def add(n,x,y,z,a,t,key=None,front=False,pop=False,**kw):
 if not pop:kw.update(entrada='fixa',seca=True)
 else:kw.update(entrada='crescer')
 r['pecas'].append(dict(arte='jantar-'+n,**actor(key or n,x,y,z,a,t),frente=front,**kw))
def move(t,x,y,s=.7,h=0,**kw):return dict(em=t,x=x,y=y,duracao=s,arco=h,**kw)
def gest(who,t,pose,s=1.35,target=None):
 r['gestos'].append(dict(ator=who,em=t,pose=pose,segundos=s,**(dict(alvo=target) if target else {})))
def shot(target,z,x,y,a,t,kind='proximo',**kw):
 r['camera'].append(dict(alvo=target,zoom=z,centroX=x,centroY=y,entradaS=0,saidaS=0,plano=kind,**span(a,t),**kw))
def hide(*ids):return dict(ids=ids,ocultar=True,firme=True)
def finish(part,actions):
 r['situacoes']=[dict(acao=t,ilustracao=k) for k,t in actions]
 (dst/('video-a1-'+part+'.json')).write_text(json.dumps(r,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
def dinner(a,t,suffix):
 for i,x in enumerate([290,592,895,1196]):
  add('cadeira',x-127,373,1,a,t,'assento'+suffix+str(i))
 add('mesa',100,560,1,a,t,'mesa'+suffix,True)
 for i,x in enumerate([290,592,895,1196]):
  add('massa',x-101,592,.92,a,t,'massa'+suffix+str(i),True)
def couch(a,t,xx,yy,z,fone=True):
 add('sofa',xx-222,yy+143,1,a,t)
 add('manta',xx-222,yy+407,1,a,t,front=True)
 if fone:add('fone',xx-110*z,yy+1*z,z,a,t,front=True)
def controller(x,y,a,t,**kw):add('controle',x-105,y,.9,a,t,front=True,**kw)
def ret(x,y,z,a,t):return dict(x=x,y=y,escala=z,de=a,ate=t)

work=root/'.cache/estudio-aulas'
def piece(n,x,y,z,a,t,key=None,**kw):add(n,x,y,z,a,t,key,True,**kw)
def background(name,a,t):piece(name,0,0,1,a,t,fundoIntegral=True)
def label(n,words,width,size=72,color=U):
 save(n,b(4,4,width-8,120,44,color)+txt(words,width/2,87,size,W),width,128)
def title(i,anchor):
 tr=clip['transicoes'][i]
 name='passagem-'+tr['arte']+('-fim' if i==4 else '')
 stop=at(anchor,tr['segundos'])
 words=tr['texto']
 if tr['tipo']=='faixa':
  label(name,words,930,62,N)
  piece(name,495,42,1,anchor,stop,pop=True)
  return
 icon=(root/'art/aulas/estudio'/('jantar-'+tr['arte']+'.svg')).read_text(encoding='utf8')
 w,h=map(int,re.search('viewBox="0 0 (\\d+) (\\d+)"',icon).groups())
 z=252/max(w,h)
 icon=g(icon.split('>',1)[1].split('</svg>')[0],960-z*w/2,348-z*h/2,z)
 deco=d(55,35,365,'#234278')+d(1880,1030,382,'#166068')+d(1820,966,171,'#197974')
 deco+=spark(680,307,1.15)+spark(1265,381,1.32,M)+spark(1208,235,.78)
 save(name,b(0,0,1920,1080,0,'#142e56')+deco+d(960,348,180,T)+icon+txt(words,960,709,min(105,int(2850/len(words))),W)+b(878,794,164,13,6,Y),1920,1080)
 background(name,anchor,stop)
clip=clips[0]
# Objetos da família
cup=path('M9 22H127L110 151Q68 167 26 151Z','#80d7ec',6)+e(68,22,59,17,L,6)+line('M36 52L44 124',W,9)+line('M53 149H88',A,5)
save('copo',cup,136,165)
save('curso',b(3,3,1196,318,56,N)+txt('Transformando',600,139,110,W)+txt('o vilão em aliado',600,256,110,Y),1202,326)
save('quadro',b(4,4,1032,596,48,W,8),1040,606)
save('dez',b(4,4,470,117,24,U)+txt('10 min',235,88,78,W),478,125)
save('quinze',b(4,4,705,117,24,A)+txt('15 min',354,88,78,W),713,125)
def jersey(color,band):
 return path('M15 64L80 21L98 15Q128 51 158 15L178 22L241 64L218 115L190 99V219H66V99L38 115Z',color,8)+line('M74 119H182',band,27)+line('M84 29Q128 92 173 28',band,10)+spark(156,88,.48,W)
save('camisas',b(6,6,718,408,35,N)+g(jersey(A,L),56,85,1.15)+g(jersey(R,Y),386,85,1.15),730,420)
save('confirmar',d(53,53,47,M,7)+line('M29 51L47 70L77 36',W,12),106,106)
pitch=b(4,4,1032,654,40,N)+b(24,24,992,614,24,'#258879')
pitch+=path(''.join(f'M{49+197*i} 50h98v566h-98Z' for i in range(5)),'#329687')
pitch+=line('M26 324H1014M245 324L79 603H961L795 324',L,7)
pitch+=b(177,89,686,228,8,'#bbe6da')
pitch+=line(''.join(f'M{177+i*40} 92v219' for i in range(1,17))+''.join(f'M184 {86+38*i}H855' for i in range(1,6)),W,4)
pitch+=line('M178 320V84H862V320',N,31)+line('M178 320V84H862V320',W,18)+e(520,548,74,16,'#16655d')
save('campo',pitch,1040,662)
keeper=line('M63 146L38 195M104 146L129 195',N,18)+line('M17 197H43M123 197H149',N,17)
keeper+=line('M64 93L25 112L18 71M100 93L142 112L149 71',N,28)+line('M64 93L25 112L18 71M100 93L142 112L149 71',Y,15)
keeper+=b(48,81,70,76,16,Y,7)+b(49,139,68,22,8,N)+d(83,46,41,'#ad6549',7)+path('M43 40Q37 3 81 4Q128 0 124 42L83 26L60 36Z',N)
for x in [18,149]:keeper+=b(x-14,51,28,31,11,W,6)
keeper+=d(68,51,5,N)+d(97,51,5,N)+line('M75 68H90',N,4)+spark(83,109,.57,W)
save('goleiro',keeper,167,212)
ball=d(60,60,55,W,7)+path('M40 52L59 36L83 51L74 78H46Z',N)
def poly(i,x,y):
 u=i*2*pi/5
 return f'{60+x*cos(u)-y*sin(u):.1f} {60+x*sin(u)+y*cos(u):.1f}'
ball+=path(''.join('M'+poly(i,-15,-49)+'L'+poly(i,0,-38)+'L'+poly(i,15,-49)+'Z' for i in range(5)))+line(''.join('M'+poly(i,0,-40)+'L'+poly(i,0,-21) for i in range(5)),N,4)
save('bola',ball,120,120)
label('andamento','Em jogo',410,72,A)
label('parar','Dá pra parar',494,66,U)

def family(a):
 r=start(a)
 r['dialogos']=json.loads((work/(clip['clipe']+'-jogada-dialogos.json')).read_text('utf8'))
 return r
def align(n,x,y,z,a,t,key=None,**kw):piece(n,x,y,z,a,t,key,**kw)
def roomsvg(name):
 return (root/'art/aulas/estudio'/('jantar-'+name+'.svg')).read_text('utf8').split('>',1)[1].split('</svg>')[0]
def display(name,body):
 save(name,body,1040,650)
# A TV tem sempre o mesmo contorno, os mesmos pés e o mesmo uniforme.
studio=b(5,5,1030,568,38,N)+b(28,29,984,504,20,'#164775')
studio+=line('M174 571L140 614M864 571L900 614',N,21)+b(65,613,910,30,12,'#bc6848')+b(90,613,860,13,6,'#ffb96f')+d(518,554,8,M)
save('tv',studio+b(94,643,853,125,10,'#9c5139')+b(115,658,810,78,9,'#da9269')+line('M453 699H585',N,10),1040,770)
field=b(0,0,980,500,19,'#128677')+path('M45 25h180v450H45ZM400 25h180v450H400ZM755 25h180v450H755Z','#24998b')
field+=line('M41 28H938V472H41ZM490 28V472M42 155H149V346H42M938 155H831V346H938','#b4e5ce',6)+d(490,250,110,'none',5,'#b4e5ce')
save('gramado',field,980,500)
save('menu-jogo',b(70,87,840,326,45,N)+txt('Futebol',490,235,121,W)+b(194,280,592,87,38,Y)+txt('Jogar com amigos',490,342,57,N),980,500)
def score(a,b1):
 return b(4,4,372,101,28,N)+d(60,53,28,'#ff6856',5,W)+d(320,53,28,'#49adff',5,W)+txt(f'{a} × {b1}',190,81,78,W)
save('empatou',score(1,1),380,112)
save('uniformes',b(4,4,972,492,20,N)+txt('Escolha a camisa',490,103,79,W)+g(jersey(A,L),139,157,1.12)+g(jersey(R,Y),541,157,1.12),980,500)
save('time',d(40,40,35,'#ff6856',6,W)+path('M28 24H51V55H28Z',Y),80,80)
save('rival',d(40,40,35,A,6,W)+b(30,23,20,33,6,L),80,80)
save('bal-pai',b(8,8,464,145,46,W,8)+path('M112 143L50 209L197 144',W)+line('M104 154L50 209L182 154',N,8)+txt('Até o jantar',240,107,72),480,220)
save('bal-filho',b(8,8,556,145,46,W,8)+path('M369 145L506 209L465 145',W)+line('M380 154L506 209L473 154',N,8)+txt('Até o fim do jogo',286,103,62),572,220)
save('sobra',b(0,0,235,117,21,'#ad372b')+txt('5 min',118,85,68,W),235,117)
save('linha-limite',line('M9 9V362',N,7),18,373)
save('dez-passaram',b(4,4,470,117,24,A)+txt('10 min',229,88,75,W)+b(437,4,51,117,0,A),490,125)
# Apoios independentes. As sombras ficam nas superfícies, sem material escolar à mesa.
counter=b(88,125,663,240,16,'#286d73')+b(109,145,295,203,14,'#51978d')+b(422,145,305,203,14,'#51978d')
counter+=line('M325 174H381M450 174H506',Y,12)+b(8,82,814,70,13,'#a34b33')+path('M9 87L86 8H737L822 87Z','#ffbd80',5,'#b86042')+e(245,55,153,33,'#99523b')+e(549,56,121,20,'#d18452')
save('cozinha',counter,830,370)
save('apoio',b(12,7,233,116,16,'#8a4933')+b(21,0,214,37,17,'#ffbe84')+b(26,64,201,31,7,'#6e3729'),254,125)
save('fone-lado',line('M28 147C-6 -11 205 -28 226 108',N,18)+line('M24 100C49 -10 197 0 219 93','#719de9',8)+b(12,106,31,70,15,A,7)+b(219,84,31,70,15,A,7),256,205)
save('dedos-pad',path('M29 26Q19 51 41 67L65 84Q81 91 86 75L72 52L92 40Q102 30 87 22L55 34L48 16Z','#f3b58c',4,'#b57765')+path('M227 26Q237 51 215 67L191 84Q175 91 170 75L184 52L164 40Q154 30 169 22L201 34L208 16Z','#f3b58c',4,'#b57765'),256,99)
def game(a,t,kind,k):
 piece('tv',537,215,.81,a,t,'tv'+k)
 piece('gramado',561,239,.81,a,t,'grama'+k)
 if kind=='menu':
  piece('menu-jogo',561,239,.81,a,t,'menu'+k)
 elif kind=='playing':
  for i,(u,v) in enumerate([(758,385),(1086,536),(751,511),(1144,362),(880,475),(1006,313)]):
   piece('time' if i%2==0 else 'rival',u,v,.71,a,t,k+'atleta'+str(i))
  piece('bola',939,393,.55,a,t,k+'pelota',mover=[move(at(a,.23),832,381,.76,14,graus=53),move(at(a,1.28),1022,502,.87,9,graus=130)])
def stove(a,t,k):
 piece('cozinha',69,520,.91,a,t,'balcao'+k)
 piece('panela',154,376,1.12,a,t,'panela'+k)
 piece('escorrer',466,465,.79,a,t,'escorre'+k)
 # As bolhas e o vapor nascem na boca da panela.
 piece('vapor',176,367,.55,a,t,'vapor'+k,mover=[move(a,151,339,1.15,0)])
def couch3(a,t,k,controle=True):
 add('sofa',1392,373,1,a,t,'assento'+k)
 piece('manta',1392,637,1,a,t,'manta'+k)
 if controle:
  piece('controle',1509,519,.9,a,t,'pad'+k)
  piece('dedos-pad',1498,553,.91,a,t,'maos'+k)
def times(a,t,before,after,diff=False):
 piece('quadro',440,161,1,a,t)
 piece('massa',501,245,.94,a,t,'prato-tempo')
 piece('dez',727,262,1,before,t,pop=True)
 piece('controle',486,431,.96,a,t,'jogar-tempo')
 piece('quinze',727,463,1,after,'Olha aqui' if diff else t)
 if diff:
  piece('linha-limite',1190,219,1,'Olha aqui',t)
  piece('dez-passaram',727,463,1,'Olha aqui',t)
  piece('sobra',1201,467,1,'Olha aqui',t,pulsar=['ainda faltavam'])
def roll(a,t,k):
 piece('fone',1507,231,.97,a,t,'arco'+k)
def head(a,t,k):
 piece('fone-lado',1498,225,.97,a,t,'lado'+k)
def roomdinner(a,t,k):
 dinner(a,t,k)
 for i,x in enumerate([290,592,895,1196]):
  piece('copo',x+71,525,.6,a,t,k+'agua'+str(i))
def med(target,cx,cy,a,t,zoom=1.66,hideids=[]):
 shot(target,zoom,cx,cy,a,t,'medio',**(dict(compor=[hide(*hideids)]) if hideids else {}))
a='Pra começar'; kitchen='O jantar tá'; entrance='O Dedé tá'; father='Pode mas'; call='Dedé vem comer'; ask='Peraí pai'; answer='Mas você deixou'; rewind='E deixou mesmo'; explain='Quando o Júlio'; bars='Faltavam dez minutos'; wait='Se a família'; allow='Eu deixei mesmo'; last='Agora e se'; sit=at('vem comer tá',-.34)
r=family([actor(H,325,86,1.27,None,at(a,.31),retornos=[ret(325,86,1.27,rewind,explain),ret(325,86,1.27,last,at('hora certa',2.05))]),
 actor(J,292,133,1.09,at(a,.5),last),
 actor(D,1614,230,.97,entrance,sit,retornos=[ret(1196,195,.94,at('vem comer tá',-.27),last)]),
 actor(B,895,239,.86,at(call,-.43),rewind,retornos=[ret(895,239,.86,wait,last)])])
shot(H,1.62,642,336,None,a,'medio-da-professora')
gest(H,'Oi','aceno',1.46)
gest(H,'Seja bem','cara-feliz',2)
gest(H,'Aqui você','apresentar',2.3)
gest(H,'estimular o','pensar',1.7)
piece('identificacao',431,399,.63,'Oi',at('Oi',5))
r['pecas'][-1]['arte']='identificacao-pais-helena'
piece('curso',456,219,.61,at('Oi',5.1),a,pop=True)
stove(at(a,1.97),at(call,-.45),'inicio')
med(J,561,358,at(a,2),entrance,1.82)
couch3(entrance,rewind,'joga')
game(entrance,father,'menu','inicio')
# O fone só aparece vestido, depois da autorização e do corte temporal.
med(D,1249,475,at(entrance,.1),father,1.44)
gest(D,'Pai dá tempo','cara-curiosa',1.68)
gest(J,father,'apresentar',1.92)
med(J,602,400,father,at(call,-.45),1.61)
roomdinner(at(call,-.45),rewind,'servir')
roll(at(call,-.45),ask,'partida')
head(ask,rewind,'responde')
gest(J,call,'apresentar',1.26,'massaservir3')
med(D,1395,408,ask,'Ué filho',1.84,[B])
gest(D,at(ask,.21),'cara-surpresa',1.54)
gest(J,'Ué filho','cara-surpresa',1.31)
med(J,552,386,'Ué filho',answer,1.75)
gest(D,answer,'cara-surpresa',1.39)
med(D,1383,410,answer,rewind,1.8,[B])
med('relogio',606,352,rewind,explain,1.64,[D,J])
piece('relogio',701,205,1.18,rewind,explain)
for i in range(11):
 piece('volta-'+str(i),701,205,1.18,at(rewind,i*.135),explain if i==10 else at(rewind,(i+1)*.135))
fx(rewind)
couch3(at(explain,.53),sit,'pediu')
piece('bal-pai',422,281,1,'ele tava pensando',at(bars,.2))
piece('bal-filho',945,281,1,'O Dedé tava pensando',at(bars,.2))
gest(J,'ele tava pensando','apresentar',1.33)
gest(D,'O Dedé tava pensando','cara-feliz',1.27)
times(bars,wait,bars,'A partida levava',True)
gest(J,'Na hora que','pensar',1.43)
roomdinner(wait,last,'final')
head(wait,sit,'fim')
gest(J,allow,'cara-feliz',1.36)
piece('cesto',1364,705,.74,sit,last)
piece('controle',1390,673,.61,sit,last,'ficou')
for i,key in enumerate([a,call,explain]):title(i,key)
piece('relogio',742,253,1.38,last,None,'ultimo')
piece('ponteiro',742,253,1.38,last,None,'ult-ponteiro')
med('ultimo',692,390,last,None,1.44)
finish('abertura',[('curso','A educadora situa a proposta'),('panelainicio','O jantar quase pronto'),('menuinicio','O mesmo jogo de futebol desde o pedido'),('mesaservir','Júlio chama Dedé'),('bal-pai','O que o pai quis dizer'),('bal-filho','O que o filho ouviu'),('sobra','O tempo que faltava'),('ficou','A família volta à mesa')])
# Segunda parte. A partida de futebol na televisão vira um jogo de mesa.
clip=clips[1]
a='Vamos voltar'; same='Repara na pergunta'; time1='Filho a gente'; q='Uns quinze'; friends='Então avisa'; shirt='E dá pra eu'; choose='Quando eu for'; put='Dedé vou escorrer'; help='Me dá dois'; why='Pra parar de jogar'; compare='A camisa ele'; zappy='E depois do jantar'; after='Ficou Depois'; couchgame='o Dedé entrou'; tv='Olha a TV'; penalty='Foi pros'; first='antes do chute'; goal='Gol pai'; opinion='Dá vontade'; yes='Você esperou'; nod='Aham pai'; again='Agora escuta'; observe='Ô filho'; replay='Olha pai'; understood='Agora o pai sabe'; stationary='E se o goleiro'; cups='Pega dois copos'; leave='Os dois deixaram'; paper='na mesa Os copos'; post='Os copos viraram'; balltime='A bola é'; keeper='os dedos do Dedé'; rule='Já sei'; laugh='Ué pai'; close='Reparou quando'; old='No videogame ele tava'; new='Na mesa foi'; ask='Me dá uma dica'; tip='Tá vendo'; try1='O Júlio mirou'; hit='acertou o copo'; try2='Peraí pai'; launch='Uma pergunta ajudou'; reflect='A gente vai ver'; robot='dar uma pista'; boat='até criar'; nextone='Na próxima aula'; final='Agora pensa'
r=family([actor(J,292,133,1.09,None,at(try2,2.24)),
 actor(D,1614,230,.97,None,at(try2,2.24)),
 actor(H,314,100,1.22,close),
 actor(B,899,197,.98,at(help,-.28),at(why,.41),retornos=[ret(1392,193,1.03,nextone,final)]),
 actor(Z,993,57,.92,at(zappy,-.68),at(after,.19))])
stove(at(a,2.7),time1,'b')
couch3(at(a,2.7),put,'b')
times(time1,friends,'dez minutos',q)
gest(J,'dez minutos','apresentar',1.4)
gest(D,q,'cara-curiosa',1.48)
gest(J,at(friends,.1),'cara-feliz',1.16)
game(friends,shirt,'menu','convite')
piece('tv',537,215,.81,shirt,put,'tvuniforme')
piece('uniformes',561,239,.81,shirt,put)
piece('confirmar',1125,471,.82,'combinado',put,pop=True)
fx('combinado','clique',.08)
gest(D,shirt,'cara-curiosa',1.28)
gest(J,choose,'apresentar',1.4)
label('tempo','Dez minutos depois',825,66,N)
piece('tempo',558,39,.98,at(put,-1.62),at(put,.69))
piece('mesa',80,568,1,put,why,'mesa-copos')
piece('escorrer',184,508,.98,put,why,'sinal')
piece('cesto',1442,731,.92,put,why,'cesta')
piece('controle',1498,645,.85,put,why,'pousa',mover=[move(put,1490,685,.56,12,proporcao=.91)])
# Base de cada copo sobre a madeira, em dois pares. Sem objetos soltos.
for i,x in enumerate([651,746,999,1094]):
 piece('copo',x,535,.69,put,why,'ajuda'+str(i))
gest(J,put,'apresentar',1.1)
gest(B,help,'cara-feliz',1.18)
shot(B,1.41,1097,417,help,why,'medio')
label('minutos','15 min de partida',834,68,A)
label('pausar','Posso parar agora',834,68,U)
label('hora','Jantar em 10 min',824,72,N)
piece('hora',548,87,1,at(why,2.1),zappy)
piece('tv',537,215,.81,at(why,2.1),zappy,'tvideia')
piece('gramado',561,239,.81,at(why,2.1),compare,'ideia1')
piece('bola',879,353,1.37,at(why,2.1),compare,'bola-ideia')
piece('minutos',545,812,1,at(why,2.1),compare)
piece('uniformes',561,239,.81,compare,zappy,'ideia2')
piece('confirmar',1125,471,.82,compare,zappy,'confirmada')
piece('pausar',545,812,1,compare,zappy)
gest(J,'O horário do jantar','pensar',1.94)
piece('mesa',377,558,.91,zappy,after,'mesa-limpa')
add('cadeira',981,333,.95,zappy,after,'lugar')
shot(Z,1.69,1000,360,zappy,after,'medio',compor=[hide(D,J)])
# No sofá, o enquadramento se aproxima da mesma TV até a cobrança.
couch3(at(after,1.92),leave,'fut')
add('sofa',70,337,1,at(after,1.92),leave,'sofa-pai')
piece('manta',70,577,1,at(after,1.92),leave,'manta-pai')
roll(at(after,1.92),leave,'final')
game(couchgame,penalty,'playing','campo')
piece('empatou',803,319,.84,'terminou empatado',penalty)
label('penaltis','Pênaltis',517,78,N)
piece('tv',537,215,.81,penalty,leave,'tv-penal')
# Peças de jogo sincronizadas ao mesmo placar e à mesma trave no replay.
piece('campo',636,237,.62,penalty,leave,'visor')
piece('penaltis',732,354,.88,penalty,'Agora é o Dedé')
piece('goleiro',907,304,.62,'Agora é o Dedé',leave,mover=[
 move(at(first,1.28),808,304,.41,9),move(replay,907,304,.42,0),move('Ele foi pra',808,304,.45,12)])
piece('bola',922,519,.62,'Agora é o Dedé',leave,mover=[
 move(at(first,1.79),1082,349,.49,33,proporcao=.76),move(replay,922,519,.42,13,proporcao=1),move('Aí eu chutei',1082,349,.52,32,proporcao=.76)])
gest(J,'e o Júlio sentou','olhar',2.08,'tvcampo')
gest(D,'Gol pai','cara-feliz',1.45)
gest(J,at(opinion,.32),'pensar',1.55)
gest(D,nod,'cara-feliz',.75)
gest(J,'vi que você','cara-curiosa',1.41)
gest(J,'O que você tava','olhar',1.16,D)
gest(D,understood,'cara-feliz',1.49)
gest(J,stationary,'cara-curiosa',1.44)
gest(D,cups,'cara-feliz',1.67)
fx(at(first,1.81),'toque-mesa',.14)
fx('Aí eu chutei','toque-mesa',.14)
shot('gramacampo',1.75,960,479,tv,penalty,'detalhe')
shot('visor',1.91,960,461,penalty,goal,'detalhe')
label('adivinhar','O pai tenta adivinhar',907,68,N)
label('observar','O pai pergunta e espera',970,67,U)
piece('adivinhar',507,58,1,opinion,again)
piece('observar',475,58,1,again,replay)
label('rever','Repetição',469,66,A)
piece('rever',814,171,.62,replay,understood)
shot('visor',1.83,960,455,replay,understood,'detalhe')
# A TV sai no corte depois da proposta do Dedé. O material muda na fala da Helena.
piece('cesto',1442,731,.92,leave,paper,'guardar')
piece('controle',1498,645,.85,leave,paper,'guardado',mover=[move(leave,1490,685,.52,0)])
piece('mesa',344,553,.90,leave,paper,'nova-mesa')
label('mesmajogada','O mesmo lance na mesa',970,66,N)
piece('mesmajogada',475,181,1,leave,paper)
# Gol de mesa. A sombra e as dobras distinguem o papel da bola digital.
deck=b(6,6,1028,744,57,'#ae563c',8)+b(14,16,1012,692,46,'#f5b472')+b(46,45,948,635,27,'#ffda9d')
deck+=line('M60 340H980','#d78f51',6)+line('M275 342V448H765V342','#d78f51',6)
save('tabua',deck,1040,758)
skin='#efad7d'
fingers=path('M51 14H173L185 91Q218 174 198 252Q194 276 168 270L127 152Q112 126 103 153L67 266Q39 289 29 257L45 155Q-8 186 9 142L39 77Z',skin,7)
fingers+=line('M54 212L62 215M164 215L176 210M48 148L57 124','#b56553',6)+b(41,5,144,55,14,'#c63735',7)
save('dedos',fingers,220,285)
save('dedos-pai',fingers.replace('#c63735','#405372'),220,285)
paperball=path('M15 32L39 9L77 11L107 33L113 78L92 104L52 114L18 94L6 69Z',W,7)+line('M18 32L38 48L64 31L73 13M18 92L48 70L38 48M110 76L78 66L70 93','#9fb6cb',6)
save('papel',paperball,120,120)
label('depois','Só depois do chute',844,73,U)
label('dica','Uma dica?',503,75,N)
label('vez','Minha vez, pai!',700,73,A)
def table(a,t,name,zoom=1,x=440,y=115):
 piece('tabua',x,y,zoom,a,t,'tampo'+name)
 for i in [0,1]:piece('copo',x+(85+i*730)*zoom,y+125*zoom,1.17*zoom,a,t,'trave'+name+str(i))
def handgame(name,a,t,which,steps):
 piece(which,850,176,1,a,t,'mao'+name,mover=steps)
def kick(name,a,t,steps):piece('papel',911,645,.82,a,t,'bola'+name,mover=steps)

save('indicador',path('M9 62H51V7H83V62H125L67 121Z',Y,6),136,129)
piece('tabua',440,115,1,paper,close,'tampoa')
for i in [0,1]:piece('copo',525+i*730,240,1.17,post,close,'travea'+str(i))
handgame('a',keeper,close,'dedos',[move('mexeu os dedos primeiro',690,176,.57,9),move(rule,850,176,.66,0)])
kick('a',balltime,close,[move('o espaço do outro',1133,339,.78,44,graus=91),move(rule,911,645,.69,17,graus=0)])
shot('tampoa',1.34,960,493,paper,rule,'superior',compor=[hide(D,J)])
fx('o espaço do outro','tecido',.16)
piece('estrela',1082,197,.93,'e fez o gol',rule,'golzinho',pop=True)
piece('depois',538,50,1,'Só posso mexer',close)
gest(D,rule,'cara-feliz',1.45)
gest(J,'Dessa vez o Júlio','olhar',1.8,D)
gest(D,'E o Dedé ficou','olhar',1.4,J)
for person in [J,D]:gest(person,laugh,'cara-feliz',1.42)
# Helena compara duas ordens de ação sem adiantar a próxima tentativa.
shot(H,1.05,921,518,at(close,2.8),ask,'medio',compor=[hide(D,J)])
shot(J,1.02,956,534,ask,at(try2,2.05),'conjunto',compor=[hide(H)])
piece('campo',687,223,1,at(close,2.8),new,'ensino')
piece('goleiro',1124,331,1,at(close,2.8),new,'ensino-g',mover=[move(old,960,331,.52,14)])
piece('bola',1147,656,1,at(close,2.8),new,'ensino-b',mover=[move('ele tava jogando',1403,408,.56,41,proporcao=.76)])
gest(H,old,'apresentar',1.66)
table(new,ask,'b',1,690,106)
piece('dedos',1100,170,1,new,ask,'mao-helena')
piece('papel',1161,636,.82,new,ask,'bola-helena')
gest(H,'foi ele','cara-feliz',1.78)
table(ask,at(try2,2.05),'c')
handgame('c',ask,at(try2,2.05),'dedos',[])
kick('c',ask,at(try2,2.05),[move(at(hit,-.42),1250,393,.55,14,graus=78),move(at(hit,.14),1095,549,.37,9,graus=27),move(try2,911,645,.73,26,graus=0)])
piece('indicador',1088,212,.95,'espacinho aqui',try1,pop=True)
piece('estrela',1211,278,.94,at(hit,.14),try2,'trave',pop=True)
fx(at(hit,.14),'toque-mesa',.23)
gest(J,ask,'cara-curiosa',1.37)
gest(D,tip,'apresentar',1.36,'travec1')
gest(J,at(hit,.21),'cara-surpresa',.92)
gest(D,try2,'cara-feliz',1.28)
table(at(try2,2.05),reflect,'d',1,690,106)
piece('dedos-pai',1100,170,1,at(try2,2.05),reflect,'pai-vez',mover=[move(at(launch,.68),936,170,.55,12)])
piece('papel',1161,636,.82,at(try2,2.05),reflect,'filho-vez',mover=[move(at(launch,.12),1350,312,.68,15,graus=80)])
piece('estrela',1303,211,.8,'ajudou o Dedé',reflect,'oteste',pop=True)
gest(H,'A brincadeira','cara-feliz',1.41)
gest(H,reflect,'pensar',1.29)
gest(H,'dar uma pista','apresentar',1.6)
gest(H,'Dá pra participar','cara-feliz',1.87)
# Do papel ao barco e à próxima experiência.
save('pergunta-pai',b(6,7,1086,319,45,N)+txt('“Vi que você esperou…',549,126,79,W)+txt('O que tava olhando?”',549,240,82,Y),1100,334)
piece('pergunta-pai',648,275,1,reflect,robot)
piece('robo',825,297,1.94,robot,boat,mover=[move(at(robot,.65),1034,297,.88,17)])
piece('seta',1408,361,1.24,robot,boat,pop=True)
piece('mapa',657,188,1.38,boat,nextone)
piece('barco',820,561,1.29,'Vamos começar',nextone,mover=[move('com papel',1063,407,1.33,27),move('mesmo sem saber',1322,545,1.29,21)])
fx('com papel','tecido',.16)
piece('mesa',424,572,1.04,nextone,final,'bancada-final')
for i in [0,1]:
 for j in range(3):
  name='livro'+str(i)+str(j)
  save(name,b(6,7,240,54,11,[A,M,R][(i+j)%3],6)+b(22,16,218,34,8,T),254,68)
  piece(name,534+i*499,554-j*48,1,nextone,final)
save('folha',path('M9 77L94 11H580L680 77Z',W,6)+e(338,42,85,21,L,4,A)+e(338,42,60,13,W,4,A),690,86)
piece('folha',600,276,.93,nextone,final,mover=[move('a mesma ponte',600,385,.95)])

shot('bancada-final',1.05,960,515,nextone,final,'conjunto',compor=[hide(H)])
piece('mesa',516,566,.97,final,None,'final-mesa')
piece('controle',768,489,1.12,final,None,'seu-controle')
piece('papel',1245,538,1.13,final,None,'sua-bola')
gest(H,final,'pensar',1.55)
gest(H,'Quando ele te chamar','cara-curiosa',1.26)
gest(H,'o que você pode','escuta',2.25)
shot(H,1.22,788,451,final,None,'medio')
for i,key in enumerate([a,friends,why,after,close]):title(i,key)
finish('pergunta',[('dez','Ver o que cabe antes do jantar'),('uniformes','Escolher a camisa sem iniciar o jogo'),('ajuda3','Os dois irmãos põem os copos'),('tvcampo','Futebol no videogame'),('empatou','Empate no jogo leva aos pênaltis'),('adivinhar','A confirmação encerra a conversa'),('observar','Observar e ouvir a escolha'),('tv-penal','Rever a jogada na TV'),('maoa','Primeiro os dedos'),('depois','A nova regra'),('bolac','Bola na trave'),('filho-vez','O filho testa uma solução'),('barco','Próximas ideias'),('folha','Ponte de papel')])
