"""Detetives dos números e das formas. Direita, passos e planta do quarto."""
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
 salvar_json(DEST/f'video-6-{parte}.json',c.r)

def inicia(atores):
 c.r=start(atores)
 return c.r

import subprocess
import xml.etree.ElementTree as ET
ET.register_namespace('', 'http://www.w3.org/2000/svg')
def pino(nome,costas=False):
 svg=(BASE/f'art/aulas/flat-2d/prototipos/{nome}-crianca.svg').read_text(encoding='utf8')
 svg=re.sub(r'<ellipse[^>]*rx="104" ry="9"[^>]*/>','',svg)
 if costas:
  svg=subprocess.check_output(['bun','-e',"import {deCostas} from './scripts/cursos/estudio/dede-de-costas.ts';process.stdout.write(deCostas(await Bun.stdin.text()))"],cwd=BASE,input=svg.encode()).decode()
 model=ET.fromstring(svg)[-1]
 def still(el):
  for child in list(el):
   if 'display:none' in child.get('style','').replace(' ','') or child.get('display')=='none':el.remove(child)
   else:still(child)
  for k in list(el.attrib):
   if k.startswith('data-'):del el.attrib[k]
 still(model)
 return ET.tostring(model,encoding='unicode').replace('id="','id="pino-').replace('url(#','url(#pino-')
for n in ['dede','debinha','costas']:s('pino-'+n,pino(n if n!='costas' else 'dede',n=='costas'),480,760)
def grade(nx,ny,u):
 return rect(4,4,u*nx,u*ny,6,CREAM,4)+''.join(arc(f'M{4+u*i} 4v{ny*u}','#c99c62',3)for i in range(1,nx))+''.join(arc(f'M4 {4+u*i}h{nx*u}','#c99c62',3)for i in range(1,ny))
s('quintal',grade(5,4,160),809,649)
s('bau',rect(7,9,145,111,20,'#b36037')+b(14,14,130,22,11,ORANGE)+arc('M11 54H147',NAVY,8)+rect(22,7,21,114,5,GOLD,4)+rect(113,7,21,114,5,GOLD,4)+rect(56,35,49,46,7,GOLD,4)+d(80,53,8,NAVY)+arc('M80 55v13',NAVY,7),160,132)
s('saida',b(2,2,150,150,12,'#c6d1e4')+arc('M30 121V21',NAVY,8)+ob('M35 27L116 49L35 76Z',MINT),154,154)
def flecha(cor):return ob('M9 33H89V8L141 54L89 100V75H9Z',cor,4)
for k,cor in enumerate([GOLD,MINT]):
 s('indo-'+str(k),flecha(cor),150,108)
 s('subindo-'+str(k),group(flecha(cor),'translate(0 150) rotate(-90)'),108,150)
for n in range(1,6):s('etapa-'+str(n),ring(46,46,39,DARK,5)+label(str(n),46,66,59,WHITE),93,93)
s('quarto',grade(6,4,126),764,512)
s('cama',rect(12,5,100,115,12,'#91c3ff',5)+rect(20,14,84,34,13,WHITE,4)+arc('M16 59h90',NAVY,6),125,126)
s('mesa-alta',rect(9,17,109,89,17,'#eab474',6)+ring(63,59,23,WHITE,5),127,127)
s('janela',rect(7,46,111,34,3,SKY,5)+arc('M62 46v34M7 63h111',NAVY,4),125,126)
s('porta',arc('M17 17v92','#b45414',12)+'<path d="M17 17Q104 17 106 109H17" stroke="#1f3059" stroke-width="6" stroke-dasharray="9 6" fill="none"/>',125,126)
A='Do lugar dele';Q='Quantos passos';F=at('Um passo é ir',.33);V='Os quadradinhos também';K='De volta ao mapa';R='São cinco passos'
r=inicia([act(H,211,148,1.11),act(D,1665,159,1.1)])
put('quintal',550,196,1,None,V,'mapa',seca=True)
put('bau',1034,377,.99,None,V,'tesouro')
put('saida',557,683,1,'de onde ele saiu',V)
x0,y0=634,760
pontos=[(x0+min(i,3)*160,y0-max(i-3,0)*160) for i in range(6)]
def seta(i,t,ate,id,junto=False):
 x,y=pontos[i]
 put('indo-0'if i<3 else 'subindo-0',x+36 if i<3 else x-31,y-32 if i<3 else y-123,.59,t,ate,id,seca=True,**(dict(junto=True)if junto else {}))
for i in range(5):seta(i,at('três quadradinhos',.34*i) if i<3 else at('depois dois',.43*(i-3)),V,'ir-'+str(i))
conta=['um dois três','dois três para','três para cima quatro','quatro cinco','cinco cinco passos']
put('pino-dede',588,680,.19,None,V,'dede-mapa',mover=[move(w,pontos[i+1][0]-46,pontos[i+1][1]-80,.45,18)for i,w in enumerate(conta)])
for i,t in enumerate(conta):
 x,y=pontos[i+1]
 put('etapa-'+str(i+1),x+20,y-79,.6,at(t,.41),V,'passo-'+str(i),seca=True)
 snd(t,v=.11)
gest(H,1.06,'apresentar',2.42,alvo='tesouro')
shot('mapa',1.41,954,515,A,'Num caminho','detalhe')
gest(D,'Num caminho','mao-pare',2.47)
put('quarto',556,222,1.03,V,K,'planta',seca=True)
for k,x,y,w in [('porta',0,3,'a porta'),('janela',3,0,'a janela'),('cama',1,1,'os móveis'),('mesa-alta',2,1,'os móveis')]:
 put(k,561+x*130,226+y*130,1.02,w,K,'planta-'+k)
shot('planta',1.55,940,472,V,K,'detalhe')
put('quintal',550,196,1,K,None,'retorno')
put('pino-dede',588,680,.19,K,None,'inicio')
put('bau',1034,377,.99,K,None,'premio')
def junto(t):return at('três para a direita e dois para cima',t,vez=1,fim=True)
put('dedo',579,765,1,K,R,'mover',mover=[move(junto(.15+.72*i),x-55,y+5,.7) for i,(x,y) in enumerate(pontos[1:])],junto=True,frente=True)
for i in range(5):
 t=junto(.36+.72*i)
 key='repete-'+str(i)
 seta(i,t,None,key,True)
 if i<4:r['gestos'].append(dict(ator=D,em=t,pose='apresentar',alvo=key,junto=True))
 else:gest(D,t,'apresentar',.63,alvo=key,junto=True)
put('cubos-5',792,307,1,R,None,'total')
finish('ideia',[('mapa','Mapa de quadrados no quintal.'),('dede-mapa','Dedé avança de vizinho em vizinho.'),('saida','Separar o ponto de partida dos cinco passos.'),('planta','O quarto visto de cima.'),('mover','Dedé acompanha o caminho com a criança.')])

# O ponto de vista de quem olha aparece de novo no cruzamento da atividade.
s('bandeirinhas',arc('M7 12Q601 140 1210 12',NAVY,4)+''.join(g(ob('M0 0H82L68 92L39 68L11 92Z',[RED,GOLD,MINT,BLUE][i%4],3),29+i*110,22+60*(1-((i-5)/5)**2)) for i in range(11)),1220,188)
s('esquerda',group(flecha(GOLD),'translate(150 0) scale(-1 1)'),150,108)
s('mapa-jogo',rect(5,5,1100,590,26,'#ebf7ef',4)+g(grade(6,4,98).replace(CREAM,WHITE).replace('#c99c62','#9cd1b5'),29,69)+g(ob('M44 3L57 30L87 35L65 58L71 87L44 73L17 87L23 58L2 35L32 30Z',GOLD,3),431,174,.95)+arc('M46 376v76',NAVY,4)+ob('M46 376l24 9l-24 9Z',MINT,3),1110,602)
for i,(ang,txt) in enumerate([(0,'direita'),(-90,'para cima'),(180,'desfazer')]):
 a=group(arc('M-29 0H29M5 -23L29 0L5 23',WHITE if i<2 else NAVY,9),f'translate(67 42) rotate({ang})') if i<2 else arc('M37 38H74Q115 38 89 66M52 19L36 38L52 56',NAVY,8)
 s('passo-botao-'+str(i),rect(4,5,128,112,22,DARK if i<2 else WHITE,4)+a+label(txt,68,101,25,WHITE if i<2 else NAVY,121),136,123)
s('passos-jogo',rect(5,6,423,88,17,WHITE,3)+label('passos',56,59,25,NAVY),434,102)
s('rotulo-passos',label('Quantos passos?',183,49,43,NAVY),366,68)
s('cruzamento',rect(6,6,1094,569,18,'#e9f8ef')+b(11,293,1084,107,0,'#99a6ba')+b(497,11,109,557,0,'#99a6ba')+''.join(b(29+i*48,342,26,6,3,WHITE)for i in range(22))+''.join(b(548,16+i*47,6,26,3,WHITE)for i in range(12)),1108,585)
for ang,n in [(0,'d'),(-90,'c'),(90,'b'),(180,'e')]:
 s('giro-'+n,rect(4,4,99,84,22,WHITE,4)+group(arc('M-27 0H27M4 -23L27 0L4 23',NAVY,9),f'translate(54 46) rotate({ang})'),109,94)
s('conferir-quarto',rect(4,4,263,82,19,DARK,4)+arc('M21 41L37 57L62 29',WHITE,8)+label('Conferir',164,59,44,WHITE,181),273,92)
A='A Debinha está';Q='Será que ela errou';M='Ela está de frente';F='Para achar';U='Agora é a sua vez';P='Quantos passos ela';J='Depois no cruzamento';E='ou de costas';O='Por último';G='toque numa peça';C='depois toque em conferir'
r=inicia([act(H,207,136,1.14),act(B,1034,206,1.17,A,F),act(Z,1602,228,.96,at('olhe a mão',.1),F)])
r['tratamentoVoz']=dict(sha256='f563a46a24e690e2c2cba905df19a07624245b605371f17d7481502438363e11',tempos=[[11.77,11.77],[12.06,12.17],[12.07,12.44],[12.19,12.88],[13.17,13.17]])
r['dialogos']=[dict(ator=Z,fala='Ué, essa mão está do nosso lado esquerdo!',tomada='fala-zappy-exp-mat-6',retiming=[[0,0],[.28,.09],[.59,.55],[.87,.81],[1.11,1.10],[3.06,3.06]])]
put('quintal',610,227,.81,None,A,'quadras')
put('pino-dede',636,617,.153,None,A,'lembra',mover=[move('cada quadradinho',764,617,.52,12)])
put('bandeirinhas',490,38,.92,A,F)
gest(H,A,'apresentar',2.39)
gest(B,'ela levanta','mao-direita',18.45,junto=True)
gest(H,Q,'escuta',4.25,junto=True)
put('esquerda',510,357,1.18,'olhe a mão',F,'mao-dela')
put('indo-1',1263,631,1.22,'por isso a direita',F,'nossa')
put('pino-dede',564,219,.8,F,U,'de-frente')
put('pino-costas',1005,219,.8,'imagine você',U,'de-costas')
put('esquerda',514,536,1.11,F,U,'dele-frente')
put('indo-0',1270,536,1.11,'olhando para onde',U,'dele-costas')
gest(H,F,'apresentar',2.14)
put('mapa-jogo',415,211,1,U,J,'tela',seca=True)
put('pino-debinha',467,578,.13,U,J,'debinha-jogo',mover=[move('cada toque',565,578,.42,16)]+[move('ou para cima',565,480,.34,6)]+[move(at('Quando chegar',.31+.32*i),x,y,.31,6)for i,(x,y)in enumerate([(663,480),(761,480),(859,480),(859,382)])])
put('passos-jogo',1067,432,1,U,J,'trilha')
for i in range(3):put('passo-botao-'+str(i),1067+148*i,265,1,U,J,'botao-'+str(i))
put('dedo',1074,325,.91,'toque nas setas','ou para cima','clicar-dir',frente=True)
put('dedo',1228,325,.91,'ou para cima',P,'clicar-cima',frente=True)
gest(H,P,'escuta',4.28,junto=True)
shot('tela',1.4,970,517,'toque nas setas',J,'detalhe')
for i,(x,y) in enumerate([(565,578),(565,480),(663,480),(761,480),(859,480),(859,382)]):
 w=at(['cada toque','ou para cima'][i],.4) if i<2 else at('Quando chegar',.6+.32*(i-2))
 put('cubos-'+str(i+1),x+38,y,.28,w,J,'passinho-'+str(i),seca=True)
 put('cubos-'+str(i+1),1167+i*54,463,.32,w,J,'etapa-jogo-'+str(i),seca=True)
for i in range(4):
 w=at('Quando chegar',.28+.32*i)
 put('dedo',1074 if i<3 else 1228,321,.87,w,at('Quando chegar',.52+.32*i),'rever-toque-'+str(i),seca=True,frente=True)
put('rotulo-passos',1092,546,.93,at('toque no número',.55),J)
for i,n in enumerate([4,6,8]):put('cubos-'+str(n),1077+i*142,641,.84,at('toque no número',.55),J,'botao-conta-'+str(i))
put('dedo',1220,720,.88,at('número de passos',.42),J,'toque-seis',frente=True)
s('olhar-chao',arc('M28 6V52M6 30L28 52L51 30',GOLD,10),58,60)
s('olhar-chao-cima',group(arc('M28 6V52M6 30L28 52L51 30',GOLD,10),'translate(58 60) rotate(180)'),58,60)
put('cruzamento',412,216,1,J,O,'ruas')
for n,x,y in [('e',687,518),('d',1124,518),('c',909,242),('b',909,678)]:put('giro-'+n,x,y,1,J,O,'botao-seta-'+n)
put('pino-dede',898,364,.27,J,E,'rua-frente',seca=True)
put('pino-costas',898,364,.27,E,O,'rua-costas',seca=True)
put('olhar-chao',935,583,1,J,E,'de-frente-para-nos',seca=True)
put('olhar-chao-cima',940,338,.71,E,O,'de-costas-para-nos',seca=True)
shot('ruas',1.43,965,518,J,O,'detalhe')
put('quarto',579,297,.9,O,None,'planta')
for i,(n,x,y,t)in enumerate([('porta',587,641,'depois num quadradinho'),('janela',925,303,'a janela na beirada'),('cama',699,417,'A mesa fica'),('mesa-alta',812,417,'ao lado da cama')]):
 put(n,679+122*i,149,.86,O,None,'coloca-'+n,mover=[move(t,x,y,.49,12)])
put('conferir-quarto',985,796,.97,'ao lado da cama',None)
put('dedo',685,221,.83,G,'ponha a porta','usar-peca',frente=True,mover=[move('depois num quadradinho',590,707,.49,12)])
put('dedo',1100,860,.81,C,None,'tocar-confere',frente=True)
shot('planta',1.11,953,530,O,None,'detalhe')
finish('ideia-1',[('mao-dela','Debinha ergue a direita dela.'),('de-costas','A direita acompanha o Dedé quando ele muda o olhar.'),('tela','A estrela fica quatro casas à direita e duas acima da partida.'),('ruas','Reconhecer a posição do Dedé no cruzamento.'),('coloca-porta','Levar a peça da porta para a parede.'),('tocar-confere','Conferir a montagem do quarto.')])

# As costas da Debinha aproveitam o cabelo e o vestido originais.
def costas_debinha():
 svg=(BASE/'art/aulas/flat-2d/prototipos/debinha-crianca.svg').read_text(encoding='utf8')
 svg=re.sub(r'<ellipse[^>]*rx="104" ry="9"[^>]*/>','',svg)
 corpo=ET.fromstring(svg)[-1]
 cabelo=corpo.find("./*[@data-part='cabelo-tras']")
 corpo.remove(corpo.find("./*[@data-part='cabeca']"))
 corpo.remove(cabelo)
 corpo.append(cabelo)
 def limpar(el):
  for child in list(el):
   if 'display:none' in child.get('style','').replace(' ','') or child.get('display')=='none':el.remove(child)
   else:limpar(child)
  for a in list(el.attrib):
   if a=='id'or a.startswith('data-'):del el.attrib[a]
 limpar(corpo)
 return ET.tostring(corpo,encoding='unicode')+arc('M205 80Q143 124 165 188T175 238M233 63Q190 94 201 161T212 251M284 76Q335 123 314 183T304 233M256 71Q281 121 268 172T269 246','#594033',8)
s('pino-virada',costas_debinha(),480,760)
s('praca',rect(6,6,1271,830,47,'#96dbac')+b(12,333,1258,410,0,'#fce6b4')+b(530,14,243,814,0,'#fce6b4')+''.join(flower(x,y,.84)for x,y in [(114,769),(294,752),(1180,752),(808,753),(300,189),(972,88)]),1285,844)
s('arvore-alta',tree(16,12,1.88),285,327)
s('escorrega',arc('M69 223V47H159V223M70 181H157M70 134H157M70 89H157',NAVY,14)+rect(37,15,152,44,15,BLUE)+ob('M139 39H201C232 120 257 175 318 179V216Q202 239 139 39Z',GOLD)+arc('M197 44Q238 179 316 180',ORANGE,9),336,239)
A='Debinha vira para a direita'; J='mas a Debinha';Q='Por que a Debinha';F=at('O Dedé usou',.31);U='Levante a sua'; V='Imagine que ele';R=at('Agora a direita dele está',.32)
r=inicia([act(H,182,159,1.11),act(D,1092,108,.71,None,V),act(B,1091,658,.38,None,'que vem andando')])
r['dialogos']=[dict(ator=D,fala='Debinha, vira para a direita!',tomada='fala-dede-exp-mat-6')]
put('praca',442,96,1,None,U,'parque')
put('escorrega',524,219,.92,None,U,'brinquedo')
put('arvore-alta',1409,126,.91,None,U,'arvore')
put('pino-virada',1000,658,.38,'que vem andando',U,'debinha-praca',mover=[move('vem andando',1000,594,1.3),move('vira para o lado',1350,540,1.28,17),move('Como os dois',1000,594,.88)])
gest(H,1,'apresentar',2.45,alvo='parque')
gest(D,A,'apresentar',4.14,alvo='brinquedo')
put('esquerda',768,457,1,A,U,'vira-esquerda',pulsar=[F])
put('indo-0',1201,589,1,at('vira para o lado',.65),U,'vira-direita',pulsar=['A Debinha virou'])
gest(H,Q,'escuta',3.97,junto=True)
gest(D,Q,'pensar',3.5,junto=True)
gest(D,F,'apresentar',1.98,alvo='brinquedo')
gest(H,'quando a direita importa','apresentar',2.3)
gest(D,U,'mao-direita',2.1,junto=True)
put('pino-costas',829,109,1.1,V,None,'virado',seca=True)
put('indo-0',1227,485,1.34,R,None,'resposta')
gest(H,'Agora para que lado','escuta',4.25,junto=True)
finish('conferir',[('brinquedo','Dedé aponta para a sua direita.'),('debinha-praca','Debinha vem ao encontro dele e segue para a árvore.'),('vira-direita','Os dois olham em sentidos opostos.'),('virado','Dedé levanta a mão direita e reaparece de costas.'),('resposta','A seta acompanha a nova orientação.')])
