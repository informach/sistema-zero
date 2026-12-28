"""Piloto histórico da primeira aula. Execute a partir da raiz do repositório."""
from pathlib import Path
from math import sin,cos,pi
import json
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.roundingPen import RoundingPen
root=Path(__file__).resolve().parents[3]
course='transformando-o-vilao-em-aliado'
dst=root/'docs/aulas-interativas/pais'/course/'producao-flat2d/piloto-1'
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
# Fim de tarde. A janela, a planta e a luz pendente reaparecem na volta pra casa.
wall=b(0,0,1920,1080,0,'#fff2dc')+b(0,705,1920,86,0,'#f2d3b2')+b(0,735,1920,345,0,'#e8b386')
for i in range(-8,10):wall+=line(f'M{960+i*155} 738l{i*65} 360','#dda578',4)
wall+=e(970,900,830,145,'#77beb8')+e(970,897,780,120,'#a0d7c6')
window=b(0,0,635,493,30,'#f2c995')+b(10,0,615,473,22,W)+b(30,14,575,435,14,'#93c8df')+b(30,165,575,284,0,'#ffcd97')+d(447,224,75,'#ffefac')
window+=path('M30 212V142Q136 178 241 143T474 141Q554 126 605 151V194Q532 176 466 197T215 193Q137 169 30 212','#ffcd97')
for i,h in enumerate([105,134,94,148,114,80,116]):
 x=30+i*82
 window+=b(x,449-h,83,h,3,'#789aaa')+b(x+18,462-h,14,23,1,T)+b(x+46,462-h,14,23,1,'#b6d6ce')
window+=path('M30 363Q93 292 171 379Q244 323 327 395Q386 335 495 383Q531 322 605 358V449H30Z','#5e9c91')+b(305,9,23,444,0,W)+b(-18,460,671,30,12,'#daa372')
def plant():
 a=''
 for x,y,s in [(-65,-94,1),(58,-143,1),(94,-68,1),(-21,-184,1),(-99,-158,1),(38,-101,1)]:
  a+=line(f'M0 0Q{int(x*.2)} {int(y*.7)} {x} {y}','#338578',6)+g(e(0,0,24,55,'#63ae8e' if x>0 else '#409d8e'),x,y,s,42 if x>0 else -42)
 return a+path('M-85 -12H85L62 102Q0 128 -62 102Z','#dc7e57')+b(-91,-21,182,35,14,'#f49b62')+line('M-62 39Q0 56 62 39','#ffd395',10)
wall+=g(window,559,32,1.13)+g(plant(),130,686,1.35)+g(plant(),1297,375,.72)
wall+=b(1167,449,260,28,10,'#e0ac79')+b(203,93,191,210,14,'#edbe91')+b(220,110,157,177,5,W)+d(300,183,41,'#ffca70')+path('M232 267L232 218Q297 176 365 245V267Z','#7bc0ab')
wall+=b(1476,52,351,698,31,'#eac49a')+b(1498,76,307,674,23,'#96c5be')+b(1526,116,251,294,18,'#afd6ca')+d(1555,491,21,'#367978')+d(1553,487,14,Y)
for x,y in [(475,114),(1395,119)]:
 wall+=g(line('M0 -125V-37','#926245',7)+d(0,27,27,'#ffde87')+path('M-72 19Q-64 -42 0 -42Q64 -42 72 19Z','#267a7c')+e(0,19,72,9,'#ffd072'),x,y)
save('casa',wall,1920,1080)
# Mobília com camadas independentes de encosto, mesa e mantinha.
seat=b(8,35,426,326,67,'#2a7780',6,U)+b(22,9,398,295,69,'#42979a',6,U)+line('M57 92Q56 48 111 46','#69c0b4',10)
save('sofa',seat,444,375)
blanket=b(7,28,430,139,36,'#267882',6,U)+b(13,11,418,88,36,'#52b6ac',6,U)+path('M100 12Q205 0 340 15L369 241H67Z','#f19458',5,'#ac5638')
for y in [64,135,192]:blanket+=line(f'M96 {y}l39 21 39 -21 39 21 39 -21 39 21 39 -21','#ffdb91',12)
save('manta',blanket,444,247)
save('cadeira',b(6,7,242,368,46,'#bd6146')+b(17,8,220,358,44,'#eb9966')+b(40,45,174,258,26,'#fdd9aa')+line('M106 52V300M157 52V300','#eb9966',18),255,384)
table=b(116,104,66,250,8,'#9c503a')+b(1084,104,66,250,8,'#9c503a')+b(6,151,1253,84,24,'#bd6847')+path('M100 15Q110 6 134 6H1131Q1156 6 1166 15L1254 164Q1264 189 1232 189H32Q0 189 10 164Z','#ec9966',6,'#b86042')+path('M145 16H1122L1190 188H77Z','#f9c687')
for x in [190,492,795,1096]:table+=e(x,105,128,67,'#fff3da')
table+=path('M78 191H1189L1199 321Q1177 337 1152 324H116Q87 338 68 321Z','#e28b58')+line('M87 289H1179','#ffd48d',10)
save('mesa',table,1266,355)
plate=e(110,89,105,42,'#bfcfd6',4)+e(110,80,105,42,W,5)+e(110,79,87,32,'#dbedf6',4,A)
plate+=e(110,70,76,30,Y)+e(110,57,65,24,'#f2982e')+e(110,49,50,17,R)
for x in range(4):
 plate+=line(f'M{46+x*22} 80q4 -32 31 -23t27 17q-9 12 -27 6','#fff0a1',6)
for x,y in [(68,54),(115,39),(145,62)]:plate+=d(x,y,14,'#ac4c33',3,'#8d3527')+d(x-4,y-4,4,'#eb8551')
plate+=g(e(0,0,13,6,M),85,37,1,28)+g(e(0,0,11,6,U),101,31,1,-55)
save('massa',plate,220,140)
save('vapor',line('M18 85C-3 44 48 51 21 13M55 78C33 47 84 29 61 5M97 90C78 54 120 56 100 27',W,9),120,100)
pad=path('M19 128Q31 23 64 26H165Q202 23 215 128Q217 170 189 155L156 125H79L48 155Q10 172 19 128Z','#3c537d',8)+line('M49 76H87M68 56V95',W,11)+d(164,66,11,Y)+d(186,88,10,R)+d(100,103,9,L)+d(133,103,9,L)
save('controle',pad,234,176)
head=line('M22 140C-3 -23 222 -23 202 140',N,18)+line('M19 90C37 -12 184 -12 204 90','#719de9',8)+b(5,106,31,70,15,A,7)+b(186,106,31,70,15,A,7)+line('M201 164Q203 196 158 191',N,7)+b(141,184,29,14,6,N)
save('fone',head,223,205)
save('fala',path('M64 12H373Q431 12 431 71V198Q431 250 376 250H184L91 299L106 250H66Q12 250 12 198V70Q12 12 64 12Z',W,8),445,310)
save('ideia',e(175,115,166,106,W,6)+d(77,220,17,W,5)+d(43,248,10,W,4),350,268)
save('escorrer',line('M21 36H230M75 108L61 127H193L176 107',N,12)+path('M31 37H220Q195 126 125 119Q59 123 31 37Z',M,6)+e(125,33,88,23,Y,4)+''.join(d(75+24*i,74+i%2*13,5,W) for i in range(5)),252,144)
pot=line('M12 98H232',N,15)+path('M32 83H212V160Q212 179 190 179H56Q32 179 32 156Z',R,6)+e(122,82,90,18,L,6)+line('M56 115V146Q56 156 69 156','#ffb195',9)
for x,y in [(64,49),(105,20),(149,47),(180,25)]:pot+=d(x,y,13,L,4,A)
save('panela',pot,244,189)
clock=d(138,138,128,Y,7)+d(138,138,108,W,5)
for i in range(12):clock+=g(line('M0 -96V-81',N,6),138,138,1,i*30)
save('relogio',clock+line('M138 138L88 165',N,13),276,276)
save('ponteiro',line('M138 138V55',R,10)+d(138,138,12,N),276,276)
save('celular',b(6,6,112,202,20,N)+b(15,16,94,173,13,'#83bcf7')+b(39,14,47,11,5,N)+d(62,78,25,W)+path('M50 93L45 110L72 95',W)+d(62,198,5,W),124,214)
save('cesto',path('M8 18H283L256 158Q148 181 35 158Z','#db8d46',6)+b(5,6,282,36,13,Y,5)+line('M45 74H246M49 110H241M73 50L87 145M210 50L196 145M146 51V151','#ffcc78',8),292,177)
for n,c in [(10,M),(15,'#be4f33')]:
 save(str(n),b(6,6,300,115,30,c,6)+txt(str(n)+' min',156,89,76,W),312,128)
# Jogo de papel, sem interface eletrônica.
island=path('M54 338Q66 281 177 296Q235 294 238 348Z','#ebae58',5)
tower=path('M559 126H618L645 276H530Z',W,6)+path('M552 160H622L627 194H546ZM538 228H637L642 258H533Z',R)+b(534,111,109,17,8,N)+b(550,50,77,59,6,Y,6)+path('M531 52L588 14L645 52Z',R,7)+path('M537 67L362 26V140L537 91Z','#fff5b0')+e(589,278,103,25,'#26a699',5)
paper=b(6,6,773,451,27,W,6)+b(29,28,726,405,20,'#a1e3ed')+line('M390 37V425','#74c4d2',4)+g(tower,5,19)+island
for i in range(9):paper+=d(234+i*37,312-70*sin(i*pi/6),9,W,3)
save('mapa',paper,785,465)
save('barco',path('M6 51H135L103 91H40Z',Y,6)+path('M40 51L85 6L113 51Z',W,5)+line('M85 8L77 49',N,4),141,98)
save('estrela',spark(48,48,1.3)+spark(107,74,.65,R)+spark(104,23,.56,M),140,101)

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
a='Hoje eu quero'; f='E o Dedé'; k='Essa foi'; w='E se eu desligar'; o='Olha Zappy'; j='Só que antes'; m='Na minha cabeça'; v='Deixa eu voltar'; u='A água ainda'; n='Filho daqui'; q='Quinze'; l='E olha quem'; h='Eu achava'; y='E até o fim'; end='Na hora de desligar'
r=start([actor(H,290,111,1.15),actor(J,592,162,1.03,a,j,retornos=[ret(592,162,1.03,l,y)]),actor(B,895,239,.86,a,j,retornos=[ret(895,239,.86,l,y)]),actor(D,1614,230,.97,a,l,retornos=[ret(1196,195,.94,at(l,.18),y)]),actor(Z,1220,46,.94,k,j)])
r['tratamentoVoz']=dict(sha256='e639ea64503f4b8bb37b879aa78f9b62fb7b520d0b335cbb5baa8e2acbbb31d4',tempos=[[6.05,6.05],[6.32,6.57],[6.67,6.67],[7.09,7.39],[7.66,7.66],[9.43,9.43],[9.54,9.91],[9.61,10.02],[10.16,10.16],[12.46,12.46],[12.74,13.25],[12.86,13.55],[12.94,14.29],[12.98,14.46],[13.05,14.63],[14.65,14.65],[17.93,17.93],[18.31,18.56],[18.44,18.88],[18.73,18.93],[19.24,19.24]])
r['dialogos']=[dict(ator=Z,fala='E se eu desligar logo esse jogo?',tomada='fala-zappy-vilao-1')]
shot(H,2.13,955,318,None,a,'medio-da-professora',compor=[dict(ids=[H],dx=665,dy=-48)])
gest(H,'Oi','aceno',1.45)
dinner(a,j,'inicio')
couch(a,l,1614,230,.97)
controller(1614,519,a,l,mover=[move('então deixa essa',1378,665,.83,28,proporcao=.69)])
gest(H,'Dedé vem','olhar',1.4,D)
for i in range(3):add('vapor',254+301*i,524,.65,'O macarrão já',f,'fumaca'+str(i),True,mover=[move(at('O macarrão já',.12+i*.25),254+301*i,456,2.2,0)])
gest(B,'a Debinha já','cara-feliz',1.42)
gest(H,at(f,-.18),'cara-curiosa',1.8)
shot(D,1.87,1405,435,at(f,-.1),k,compor=[hide(B)])
gest(D,'de fone','cara-feliz',.88)
gest(H,k,'mostrar-tres',1.45)
shot(H,1.83,530,354,k,w,'medio',compor=[hide(B),dict(ids=[H],dx=50)])
gest(H,at(w,-.1),'escuta',2.18)
shot(Z,1.89,1230,356,w,o,compor=[hide(B,D,'fone','controle','sofa','manta')])
gest(H,o,'cara-cansada',2)
gest(H,'na terceira vez','pensar',1.62)
gest(H,'sabe o que','e-agora',1.47)
add('fala',478,164,1.26,'Daqui a pouco',m,pop=True)
save('pouco',txt('Daqui a',171,80,72)+txt('pouco…',171,163,72),342,183)
add('pouco',585,213,1,'Daqui a pouco',m,pop=True)
add('ideia',451,151,1.22,m,v,pop=True)
add('escorrer',531,202,1.03,'faltava escorrer',v,pop=True)
add('ideia',972,151,1.22,'Na do Dedé',v,'ideia-dede',pop=True)
add('controle',1069,193,1,'ainda dava',v,'mais-uma',pop=True)
gest(D,'ainda dava','cara-surpresa',1.49)
gest(H,v,'apresentar',1.13)
add('relogio',777,185,1.35,v,n)
for i in range(11):
 name='volta-'+str(i)
 save(name,g(line('M0 0V-83',R,10)+d(0,0,12,N),138,138,1,-6*i),276,276)
 add(name,777,185,1.35,v if not i else at(v,.2+i*.08),n if i==10 else at(v,.28+i*.08))
fx(v)
add('panela',827,564,1.07,u,n,pop=True)
shot('relogio',1.32,960,502,v,n,'detalhe',compor=[hide(H,D,'controle','fone','sofa','manta')])
add('panela',535,278,1.18,n,l,'fervura',pop=True)
add('10',512,544,1,n,l,pop=True)
gest(H,'dez minutos','apresentar',1.39,'10')
add('controle',998,285,1.17,'Quanto tempo',l,'partida',pop=True)
add('15',983,544,1,q,l,pop=True)
gest(H,'Quanto tempo','cara-curiosa',1.7)
gest(H,'Ah então','mao-pare',1.12)
fx('depois do jantar','toque-mesa',.13)
dinner(l,y,'volta')
add('celular',408,446,.7,l,h,front=True,mover=[move('Vou guardar',483,592,.92,89)])
add('cesto',414,631,.73,l,h,front=True)
shot(H,1.22,791,516,l,h,'medio')
gest(H,'Eu vou guardar','cara-surpresa',.83)
fx('o meu também','tecido',.17)
gest(H,h,'pensar',1.8)
gest(H,'só precisei','apresentar',1.81)
shot(H,1.2,805,530,h,y,'conjunto')
add('mapa',535,220,1.09,y,end)
add('barco',678,485,1,'inventar um jogo',end,mover=[move('pra você experimentar',848,376,1,42),move('com seu filho',1032,492,.97,33)])
add('estrela',1200,242,.87,'até no papel',end,pop=True)
shot('mapa',1.52,960,477,y,end,'superior',compor=[hide(H)])
fx(y,'tecido',.17)
add('fala',784,235,1.25,end,None,'resposta')
add('relogio',476,284,.89,end,None,'hora')
add('ponteiro',476,284,.89,end,None,'hora-ponteiro')
add('massa',1395,329,1.45,end,None,'jantar')
gest(H,end,'cara-curiosa',4.32)
gest(H,'você já falou','escuta',2.21)
finish('abertura',[('mesainicio','Um lugar vazio enquanto os outros jantam'),('controle','Uma nova partida pouco antes de comer'),('escorrer','Dois sentidos para daqui a pouco'),('volta-10','Recuar dez minutos'),('15','Quinze minutos de jogo e dez até o jantar'),('celular','Helena guarda o próprio celular'),('mapa','Uma partida de papel até o farol')])

# A segunda conversa: a chave, o desenho no papel e a saída.
key=d(73,53,46,Y,7)+d(73,53,24,T,5)+path('M93 89L109 71L187 147L169 167L151 149L135 163L118 144L132 131Z',Y,6)+line('M59 23L34 17L18 36',N,6)+b(8,30,37,57,12,M,6)
save('chave',key,196,177)
bag=b(66,6,91,64,27,T,9)+b(11,43,198,219,54,A,7)+b(29,131,162,107,23,'#80caf7',6)+line('M35 160H185M156 162V183',N,8)+d(110,89,29,Y,5)+spark(110,89,.64,W)
save('mochila',bag,220,272)
shoe=path('M15 38L58 11L127 62Q175 99 204 89Q251 85 251 141H15Z',R,7)+b(7,129,252,35,12,W,6)+line('M102 51L81 77M133 78L115 100M162 90L148 109',W,9)+d(49,70,15,W)
save('tenis',shoe,267,173)
save('gancho',d(61,34,28,'#f4aa5a',5)+line('M61 34V80Q61 104 38 101Q18 98 18 74',N,10),104,112)
save('recado',b(8,7,781,468,24,W,7)+b(8,8,781,57,19,M)+b(307,13,182,24,10,'#8cdebd')+line('M397 100V430','#a3ccc3',5)+b(49,352,302,72,19,'#ffebbb')+b(441,352,302,72,19,'#ffebbb'),798,485)
for n,lab in [('aviso','17h50'),('saida','18h')]:
 save(n,b(4,8,288,112,21,U,5)+txt(lab,148,94,82,W),296,133)
door=b(15,7,155,168,11,'#4f79b4',6)+path('M15 8L120 40V185L15 173Z','#76c4bc',5)+d(96,113,11,Y,5)+line('M132 97H221M199 71L225 97L199 124',N,12)
save('porta',door,235,198)
save('hora-de-sair',b(7,6,322,126,22,'#b94b33',5)+txt('18h',169,100,90,W),336,140)
save('bilhete',b(6,7,363,300,18,W,6)+b(112,4,152,36,5,'#ffd27d')+d(186,173,104,L,7)+d(186,173,77,W,5)+line('M52 101V130Q52 150 66 150Q80 150 80 130V101M66 104V240M309 240V100Q281 158 309 170',N,7),376,314)
save('caderno',b(9,15,510,363,24,A,8)+b(21,6,486,348,22,W,6)+line('M85 14V340','#fba599',4)+''.join(b(6,43+i*45,48,17,8,N) for i in range(7))+d(413,86,42,Y)+path('M111 282Q184 198 280 261Q350 175 481 259V310H111Z','#8cd6a9')+b(186,145,144,130,5,'#ffe098',6)+b(236,206,44,69,4,R,5)+path('M157 154L258 74L355 154Z',R,6),530,389)
save('capa',b(7,7,504,368,18,A,7)+b(30,7,32,368,7,'#234999')+b(125,96,286,113,13,W)+g(spark(261,153,1.35)),520,385)
save('lapis',path('M12 179L32 110L143 7L188 53L81 159Z',Y,5)+path('M12 179L32 110L81 159Z','#f8cea7',5)+path('M11 180L20 152L40 172Z',N)+line('M63 129L158 36',R,9),196,191)
save('traco',line('M8 11Q28 35 72 13Q96 2 111 18',M,7),120,42)
for i,n in enumerate(['cinco','dois','acabou']):
 save(n,b(6,7,346,128,25,[U,A,'#b24632'][i],5)+txt(['5 min','2 min','Acabou'][i],179,97,77,W),360,142)
def frame(i):
 t=b(6,6,390,270,19,W,7)+b(22,24,358,225,8,L)
 if not i:
  t+=d(299,83,36,Y)+path('M22 211L112 71L169 126L218 96L379 232V246H22Z','#428b88')+path('M22 233Q110 169 191 212Q298 160 379 223V249H22Z','#81cb88')+g(plant(),112,205,.26)
 else:
  t+=d(123,122,68,'#ffcf5a')+path('M22 184Q60 146 116 178T221 178T317 177L380 173V249H22Z','#39aea9')+g(path('M6 51H135L103 91H40Z',R,6)+path('M40 51L85 6L113 51Z',W,5)+line('M85 8L77 49',N,4),164,79,1.38)
 return t
save('filme',b(6,6,873,366,18,'#284764',6)+g(frame(0),28,48)+g(frame(1),453,48)+''.join(b(28+i*48,y,25,17,4,T) for i in range(18) for y in [19,340]),886,378)
save('moldura',b(10,10,425,311,29,'none',17,Y),445,331)
save('dobra',path('M5 88L88 6V88Z','#ffda6c',6),95,95)
save('equipe',''.join(g(d(60,46,36,col,6)+path('M9 144V121Q9 88 60 88Q111 88 111 121V144Z',col,6),127*i,5) for i,col in enumerate([A,M,Y])),378,158)
save('colega',d(60,46,36,R,6)+path('M9 144V121Q9 88 60 88Q111 88 111 121V144Z',R,6),120,150)
save('coracao',path('M100 175C-75 60 46 -41 100 48C158 -41 276 60 100 175Z',R,7)+line('M39 65Q41 40 63 42',W,8),200,185)
save('pontos',''.join(d(x,20,14,N) for x in [22,70,118]),140,40)

a='Olha a cara'; k='Mãe é com'; o='Ah se ele sair'; v='Agora quando'; f='Filho às seis'; t='Dez pras seis'; u='Dá tempo de jogar'; j='Com a Debinha'; q='Faltam cinco'; p2='A gente fez uma'; m='Desenhei um prato'; s='você salva'; z='E sabe aquele'; y='Eu vi começou'; w='Vou pausar'; g2='Depois com calma'; c='Agora se já'; x='Eu sei filho'; h='E se eu já gritei'; l='Quando a gente se acalma'; i='Filho desculpa'; d2='Às vezes ele'; practice='Na prática aqui'; end='Imagina que vocês'
r=start([actor(H,404,119,1.13),actor(D,1440,202,1.01,None,end),actor(B,1345,257,.91,j,z),actor(J,1661,145,1.05,p2,z)])
r['dialogos']=[dict(ator=D,fala='Mãe, é com o pessoal da escola, não dá pra pausar!',tomada='fala-dede-inventor-vilao-1',retiming=[[0,0],[.07,.07],[.19,.18],[.38,.55],[.41,.7],[.81,.81],[1.06,1.09],[1.52,1.52],[2.26,2.37],[2.43,2.45],[3.73,3.72],[3.92,3.92]])]
r['tratamentoVoz']=dict(sha256='7a6d52e39b32594e48ef80253a9d2492b27efa508ccf30a113c5d17dfeca6d7d',tempos=[[1.85,1.85],[2.14,2.12],[2.33,2.21],[2.41,2.23],[2.59,2.71],[2.64,3.08],[2.69,3.22],[3.4,3.23],[3.58,3.64],[3.85,3.85],[4.34,4.27],[4.4,4.69],[4.48,5.11],[5.22,5.12],[5.24,5.28],[5.75,6.08],[5.8,6.43],[5.86,6.51],[6.68,6.63],[6.94,6.94],[72.95,72.95],[73.17,73.43],[73.26,73.66],[73.48,73.69],[73.83,73.83],[74,74],[74.48,74.76],[74.52,74.99],[75.37,75.01],[75.63,75.63]])
couch(None,v,1440,202,1.01,False)
add('fone',1328,202,1.01,None,o,front=True,mover=[move(at(a,.51),1303,189,.44)])
controller(1440,501,None,v)
add('mochila',1624,590,.88,None,v)
add('chave',482,528,.82,None,v,front=True,pulsar=['chave na mão'])
gest(H,'pronta pra sair','cara-feliz',1.42)
gest(H,'pausa aí','cara-curiosa',1.44)
gest(H,'a cara que','escuta',1.2)
gest(D,at(a,.41),'cara-preocupada',1.39)
gest(D,k,'cara-brava',3.62)
shot(H,1,960,540,None,a,'conjunto')
shot(D,2.24,1430,379,a,o,'proximo',compor=[hide('mochila')])
add('equipe',660,332,1.05,o,v)
add('colega',1068,337,1.05,o,v,mover=[move(at('o time fica',.1),1075,581,.96,28,proporcao=.65)])
gest(H,'o time fica','cara-preocupada',1.61)
add('recado',553,234,1.01,v,j)
add('porta',1034,326,.82,f,j,pop=True)
add('saida',1008,528,.97,'às seis a gente',j,pop=True)
add('tenis',618,339,.99,t,j,pop=True)
add('aviso',606,528,.97,t,j,pop=True)
fx(v)
shot('recado',1.59,959,494,at(v,.8),u,'detalhe',compor=[hide(H,D,'sofa','manta','controle','mochila')])
gest(D,u,'cara-curiosa',1.52)
gest(H,'Se não der','cara-feliz',1.62)
gest(D,'a gente deixa pra volta','cara-feliz',1.1)
# Debinha termina o telhado. A mão de Júlio indica o aviso, sem cobrir o desenho.
shot(H,1,960,540,j,z,'conjunto',compor=[hide(D)])
add('caderno',689,410,.97,j,z)
add('lapis',945,485,.62,j,s,mover=[move(at('o que me desgasta',.42),1006,489,.84,15),move(at('indo e voltando',.1),972,537,1.03,17)])
gest(H,'o que me desgasta','cara-cansada',2.25)
gest(H,'indo e voltando','pensar',1.15)
for n1,n2,tag in [(q,'Faltam dois','cinco'),('Faltam dois','Agora acabou','dois'),('Agora acabou',p2,'acabou')]:
 add(tag,734,188,1,n1,n2,pop=True)
gest(B,'Faltam dois','cara-cansada',1.8)
add('bilhete',888,107,.8,m,z,front=True,pop=True)
gest(J,at('Quando eu aparecer',.1),'olhar',1.43,'bilhete')
gest(H,at('Quando eu aparecer',.1),'apresentar',1.43,'bilhete')
gest(B,'com esse prato','cara-feliz',1.62)
add('traco',996,664,1,s,z,tracarS=.75)
add('lapis',988,564,.62,s,'vem me ajudar','fim-do-traco',mover=[move(at(s,.1),1090,564,.8,9)])
add('capa',688,412,.97,'vem me ajudar',z,front=True)
fx('vem me ajudar','tecido',.16)
gest(H,'me ajudar a pôr','apresentar',1.34)
# A moldura anda sem nenhum clique. O canto dobrado marca onde voltar.
add('filme',490,275,1.06,z,c)
add('moldura',516,302,1.06,z,c,mover=[move('já emenda outro',965,302,.68)])
add('dobra',1323,553,.82,w,c,pop=True)
shot('filme',1.61,960,488,z,y,'superior',compor=[hide(H,D)])
shot(H,1.05,946,516,y,c,'conjunto',compor=[hide(D),dict(ids=[H],dx=-134),dict(ids=['filme','moldura','dobra'],dx=185)])
gest(H,'a gente combinou','cara-curiosa',1.68)
gest(H,w,'mao-pare',1.35)
fx(w,'tecido',.11)
gest(H,g2,'pensar',1.43)
gest(H,'desligar a reprodução','apresentar',1.59)
add('hora-de-sair',760,180,1,c,h)
add('chave',488,538,.82,c,x,'correria',True)
add('tenis',1041,710,.99,c,h,'pega-tenis',pulsar=['e pega o tênis'])
for num,(xx,yy,xx2,yy2) in enumerate([(581,428,723,466),(943,482,955,503)]):
 add('fala',xx,yy,.67,'ele tá bravo',x,'balao'+str(num),mover=[move('a conversa é',xx2,yy2,.94,0,proporcao=.52)])
add('fala',777,363,.76,x,h,'curta',pop=True)
gest(D,'ele tá bravo','cara-brava',6.34)
gest(H,'eu tô atrasada','cara-preocupada',1.87)
gest(H,x,'escuta',1.37)
gest(D,'Se despede','cara-triste',2.17)
gest(H,'Se despede','apresentar',1.66)
shot(H,1.99,489,342,h,l,'medio-da-professora')
gest(H,h,'cara-preocupada',1.66)
gest(H,'Já aconteceu','pensar',1.36)
add('gancho',1435,241,.9,l,practice)
add('chave',1460,302,.68,l,practice,'guardada')
shot(H,1.30,968,436,l,practice,'medio',compor=[dict(ids=[H],dx=314,dy=19),dict(ids=[D],dx=-273,dy=-48)])
gest(H,i,'cara-triste',2.6)
gest(D,l,'cara-triste',5.6)
gest(H,'Eu tava com pressa','cara-preocupada',2.31)
gest(D,d2,'cara-brava',2.45)
gest(H,'Eu dou um tempo','escuta',1.36)
add('fala',697,276,1.09,practice,end,'conversa')
add('pontos',863,394,1,practice,end)
gest(H,practice,'apresentar',1.62)
gest(D,'ensaiar essa conversa','cara-curiosa',1.09)
add('recado',712,232,1.04,end,None,'bilhete-final')
add('relogio',807,358,.77,end,None,'fim-relogio')
add('ponteiro',807,358,.77,end,None,'fim-hora')
add('controle',1214,364,1.01,'acabou de pegar',None,'fim-controle',pop=True)
gest(H,end,'cara-curiosa',4.2)
gest(H,'O que você fala','escuta',.89)
finish('pergunta',[('chave','Sair com o jogo em andamento'),('colega','O time perde um participante'),('aviso','Pôr o tênis às 17h50'),('saida','Sair às seis'),('bilhete','Mostrar o desenho do prato'),('traco','Guardar o desenho'),('moldura','O vídeo muda sozinho'),('dobra','Onde continuar'),('curta','Uma frase na hora de sair'),('guardada','Voltar para pedir desculpas'),('bilhete-final','Ensaiar o aviso e o que vem em seguida')])
