"""O clube das invenções. Desenhos, encenação e receita da aula 1."""
import json
from pathlib import Path
from arte import box as b, dot as d, line as l, path as p, label, piece, group
BASE=Path(__file__).resolve().parents[3]
DEST=BASE/'art/aulas/receitas/computacao-explorador'
DEST.mkdir(exist_ok=True,parents=True)
NAVY='#1f3059';BLUE='#315ae5';SKY='#85d9fe';MINT='#39bca0';DARK='#14796c'
CREAM='#fff7df';WHITE='#ffffff';GOLD='#ffbf39';ORANGE='#ee8041';RED='#f25464';ROSE='#ff779c'
def g(a,x=0,y=0,s=1):return group(a,f'translate({x} {y}) scale({s})')
def arc(a,c,w=7):return l(a,c,w)
def ob(a,c,w=6):return p(a,c)+l(a,NAVY,w)
def ring(x,y,r,c,w=6):return d(x,y,r+w,NAVY)+d(x,y,r,c)
def rect(x,y,w,h,r,c,k=6):return b(x-k,y-k,w+2*k,h+2*k,r+k,NAVY)+b(x,y,w,h,r,c)
def save(name,a,w=200,h=200):piece('clube-'+name,a,w,h)
def spark(x,y,s=1,c=GOLD):return g(p('M0 -32 Q5 -4 28 0 Q4 5 0 32 Q-5 4 -28 0 Q-5 -4 0 -32',c),x,y,s)
def rays(x,y,c=GOLD):return g(arc('M-29 -22l-18 -18 M0 -33v-26 M29 -22l18 -18',c,9),x,y)
def wheel(x,y,r):return ring(x,y,r,NAVY,2)+d(x,y,r*.63,WHITE)+d(x,y,r*.28,'#8eb3d8')
def cloud(x,y,s=1):return g(d(34,35,26,WHITE)+d(67,28,36,WHITE)+d(103,37,22,WHITE)+b(20,36,95,24,12,WHITE),x,y,s)
def tree(x,y,s=1):
 return g(d(60,74,55,DARK)+d(35,66,31,'#44b982')+d(75,45,44,'#43c484')+d(99,73,31,'#44b982')+d(58,23,9,'#8bdf92')+arc('M65 155V78M65 115L38 92M65 99L85 79','#815639',12),x,y,s)
def flower(x,y,s=1):
 return g(arc('M0 0V52M0 41Q-1 26 -20 25 Q-16 44 0 41M1 47Q8 32 23 34Q22 48 1 47',DARK,7)+''.join(group(d(0,-17,13,RED),f'rotate({a})') for a in range(0,360,72))+d(0,0,13,GOLD),x,y,s)
def booth(x,y,s=1):
 return g(rect(20,60,142,105,5,'#ad5542')+b(33,70,116,64,4,CREAM)+rect(8,128,166,42,6,'#ffc35a')+b(12,135,156,9,2,'#ffdd7c')+ob('M-2 60L27 8H155L184 60Z',RED)+p('M35 58L55 11H77L73 58ZM109 58L104 11H127L146 58Z',WHITE)+''.join(b(i*37,58,36,21,10,WHITE if i%2 else RED) for i in range(5))+arc('M0 60H182',NAVY,5)+d(52,116,12,RED)+d(77,116,12,GOLD)+d(119,114,14,MINT),x,y,s)
def bridge(x,y,s=1):
 return g(ob('M6 96Q176 -2 350 96V124Q176 26 6 124Z','#f5a949')+arc('M8 94Q176 -4 349 94','#ffdc88',10)+arc('M10 96V43M87 62V13M175 50V3M264 62V13M348 96V43M10 43Q177 -37 348 43','#82442b',11),x,y,s)
def bird(x,y,s=1):
 return g(ob('M11 49L1 32L23 35Q27 2 58 9Q80 12 78 37Q75 72 34 67Q17 66 11 49Z',GOLD,4)+d(62,27,5,NAVY)+p('M79 26L98 35L78 41',ORANGE)+ob('M46 48Q21 5 10 14Q-2 31 22 49Q37 58 46 48Z',ORANGE,4),x,y,s)
def water():
 return b(49,133,102,34,12,'#709bc4')+b(81,90,38,64,12,'#93b6db')+b(8,90,184,42,21,BLUE)+b(1,86,198,17,8,SKY)+arc('M100 86V22Q140 -15 173 66M99 66Q37 -7 21 72',SKY,13)+d(174,77,7,BLUE)+d(24,78,6,BLUE)
def plaza():
 a=b(0,0,1200,565,32,'#acdeff')+d(1087,91,60,'#ffdb68')+cloud(66,68,1.5)+cloud(684,17,1.24)
 a+=p('M0 251Q170 28 453 229Q741 16 952 203Q1087 103 1200 211V337H0Z','#59c0a0')
 a+=p('M0 266Q300 175 640 246T1200 236V526Q1200 565 1162 565H38Q0 565 0 526Z','#a3dd88')
 a+=p('M403 221C339 314 541 424 376 565H678C759 375 486 346 553 225Z','#42b5e5')
 a+=arc('M440 258l36 3M463 284l15 1M492 496h45M549 496h11M579 520h47M410 300h25','#b9efff',8)
 a+=arc('M14 482Q124 436 302 406 M636 411Q700 403 756 412Q852 429 947 333 M756 412Q836 506 1098 494','#ffe1a5',62)
 a+=tree(9,137,1.55)+tree(290,105,1.04)+tree(1023,127,1.12)+bridge(281,312,1.04)+booth(828,154,1.14)+flower(1105,419,1.26)
 a+=g(water(),582,163,.75)
 a+=g(arc('M13 53V84M138 53V84',NAVY,9)+b(0,0,152,39,7,'#b86736')+rect(-6,45,164,13,5,'#e99548',4),143,294,.85)
 for x,y in [(29,409),(259,535),(791,358),(701,543),(999,396),(1044,311),(315,271)]:
  a+=g(arc('M0 0l-7 -11 M5 0l7 -16 M10 1l12 -5','#5db477',5),x,y,.75)
 return a
if __name__ == '__main__':
 save('praca',plaza(),1200,565)
 save('aves',bird(8,20,.95)+bird(125,4,.74),210,104)
 # Sala do clube, com prateleiras, rodapé e piso.
 bg=b(0,0,1920,1080,0,'#edf6ff')+d(1020,387,519,'#dfedff')+b(0,774,1920,35,0,'#b0cbea')+b(0,807,1920,273,0,'#cddff7')
 for x in (0,1480):
  bg+=b(x,153,440,17,8,'#b9d5f0')+b(x+50,15,26,137,7,'#a5d9f7')+b(x+82,27,42,125,7,'#b8c7ed')+b(x+129,44,23,108,5,'#a8e5d7')
 for x in range(25,1920,193):bg+=arc(f'M{x} 812l{(x-954)*.24} 264','#c0d8f4',4)
 for x,y in [(116,302),(1744,265),(1587,680),(502,711),(1434,60)]:bg+=spark(x,y,.56,'#accaf8')
 save('sala',bg,1920,1080)
 # Porta e emblema.
 lamp=ring(102,74,53,GOLD)+rect(77,117,50,33,9,NAVY)+arc('M93 121L86 73L101 83L119 73L108 121',NAVY,6)+arc('M66 65Q73 42 91 41',WHITE,7)+arc('M87 143H117',SKY,5)+rays(102,40)
 save('porta',rect(35,20,443,542,36,'#436aaf',10)+rect(57,48,395,517,26,'#3671df')+b(87,82,330,322,20,'#2650a0')+ring(252,232,131,CREAM)+g(lamp,128,145,1.2)+ring(399,467,23,GOLD)+b(8,554,530,33,15,NAVY)+spark(477,96,1.3)+spark(39,374),548,600)
 screen=b(18,45,164,105,8,SKY)+cloud(31,58,.49)+d(145,79,17,GOLD)+p('M19 149L79 95L106 119L126 103L182 149Z',MINT)
 save('tablet',rect(1+6,29,186,140,19,NAVY)+screen+d(100,160,5,WHITE))
 save('pc',rect(83,117,34,62,5,'#91accf')+rect(52,178,96,9,4,'#b9d5e7')+rect(7,25,186,124,12,NAVY)+g(screen,0,-9))
 save('elevador',rect(23,17,154,168,13,'#adc4db')+rect(43,50,114,134,2,'#eff7ff')+arc('M100 50V184',NAVY,5)+b(74,24,52,17,6,NAVY)+arc('M90 37L100 29L110 37',GOLD,4)+d(175,104,10,NAVY))
 save('luz',ring(42,44,19,GOLD)+rays(42,52),86,80)
 save('pasta',rect(14,44,90,52,10,ORANGE)+rect(14,62,166,105,9,GOLD)+rect(27,40,116,111,6,WHITE)+d(106,66,13,GOLD)+p('M34 115L65 70L107 115',MINT)+ob('M8 100H193L170 169H17Z',GOLD))
 robot=rect(54,123,92,44,6,MINT)+arc('M71 160V189 M130 160V189 M99 40V17 M57 134L15 105 M142 137L186 94',NAVY,13)+ring(99,14,8,RED)+rect(22,39,155,86,20,'#edac54')+rect(40,57,117,53,18,NAVY)+d(71,79,10,SKY)+d(130,79,10,SKY)+arc('M90 94Q100 101 110 94',WHITE,4)
 save('robo',robot)
 pin=ob('M101 182Q32 110 32 81A69 69 0 1 1 170 81Q170 115 101 182Z',RED)+ring(101,79,29,WHITE,5)
 save('mapa',ob('M9 51L69 21L133 48L190 26V151L124 178L66 154L9 186Z',CREAM)+arc('M63 33V148M131 60V164','#c9b794',4)+arc('M28 135L70 95L85 109L125 69',BLUE,8)+g(pin,99,18,.47))
 save('chegada',pin)
 save('padaria',booth(44,86,1.98)+rect(57,52,338,79,19,WHITE)+label('PADARIA',226,110,53,NAVY)+g(tree(0,0),435,115,1.88),685,454)
 save('poste',arc('M78 472V83Q76 17 155 17H208',NAVY,17)+rect(147,21,90,45,18,GOLD),250,500)

 # Bilhete com dois campos. Os espaços só recebem o símbolo depois da pergunta.
 note=rect(12,18,532,292,24,CREAM)+b(12,19,532,45,13,GOLD)
 for xx in [46,298]:
  note+=rect(xx,90,210,186,18,WHITE,4)
 save('bilhete',note,560,326)
 save('mistura',g(tree(0,0),28,33,1.14)+booth(140,15,.96)+g(water(),301,0,.98)+bridge(90,99,.88)+flower(352,133)+bird(385,55),500,229)
 save('brilho',spark(64,50,1.3)+spark(118,83,.66,ORANGE)+spark(30,94,.55,BLUE),150,120)
 save('foco',arc('M28 4H5V27M145 4H168V27M28 149H5V126M145 149H168V126',RED,9),174,155)
H,Z,D,B='helena','zappy','dede-crianca','debinha-crianca'
def at(f,offset=0,vez=1,fim=False):return dict(fala=f,offset=offset,vez=vez,fim=fim)
def span(de=None,ate=None):return {k:v for k,v in dict(de=de,ate=ate).items() if v is not None}
def act(n,x,y,s,de=None,ate=None,**kw):return dict(id=n,x=x,y=y,escala=s,**span(de,ate),**kw)
def start(actors):
 return dict(versao=1,cenario='clube-sala',esperaViva=True,atores=actors,pecas=[],camera=[],gestos=[],situacoes=[],dialogos=[],som=dict(ambiente='jardim',volume=.38,efeitos=[]))
def add(name,x,y,s,de,ate,id=None,**kw):
 r['pecas'].append(dict(arte='clube-'+name,**act(id or name,x,y,s,de,ate),**kw))
def move(em,x,y,t=.65,h=0):return dict(em=em,x=x,y=y,duracao=t,arco=h)
def gest(ator,em,pose,secs=1.4,**kw):r['gestos'].append(dict(ator=ator,em=em,pose=pose,segundos=secs,**kw))
def snd(em,fx='madeira',v=.16):r['som']['efeitos'].append(dict(em=em,efeito=fx,volume=v))
def shot(a,z,x,y,de,ate,kind='proximo',**kw):
 if a!=H:
  kw['compor']=[dict(ids=[v['id'] for v in r['atores']],ocultar=True,firme=True)]
 r['camera'].append(dict(alvo=a,plano=kind,zoom=z,centroX=x,centroY=y,entradaS=0,saidaS=0,**span(de,ate),**kw))
def intro(t):
 shot(H,2.22,951,307,None,t,'medio-da-professora',compor=[dict(ids=[H],dx=722,dy=-66,escala=1)])
def finish(n,actions):
 r['situacoes']=[dict(acao=t,ilustracao=k) for k,t in actions]
 (DEST/f'computacao-explorador-a01-p{n:02}.json').write_text(json.dumps(r,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
if __name__ == '__main__':
 A='Comigo está';T='Sabe o tablet';F='Aqui você vai';P='Esta semana';Q='Se ele desenhar tudo';K='É como quando';V='Olha a praça inteira';W='E o que não pode';X='O lugar de chegada'
 r=start([act(H,230,142,1.14),act(Z,1640,240,.86,A,P),act(D,1665,266,.99,'o Dedé ficou',K)])
 r['dialogos']=[dict(ator=Z,fala='Eu quero inventar coisas com você no clube!',tomada='fala-zappy-exp-comp-1',retiming=[[0,0],[.16,.16],[.48,.41],[.86,.93],[1.16,1.01],[1.56,1.50],[1.72,1.71],[1.99,1.73],[2.13,2.09],[2.29,2.3],[2.89,2.89]])]
 intro(A)
 gest(H,1.75,'aceno',1.9);gest(H,A,'apresentar');gest(H,'Então vem','bracos-abertos');gest(H,'Vamos começar','e-agora',1)
 add('porta',675,150,1.1,A,T)
 add('brilho',1320,130,.9,A,T)
 for i,(obj,em) in enumerate([('tablet',T),('pc','o computador'),('elevador','e o elevador'),('mapa','desenhar mapas'),('robo','programar um robô'),('pasta','guardar as suas')]):
  add(obj,477+330*(i%3),314,1.42,em,F if i<3 else P,pulsar=[at(em,.34)])
 add('luz',1338,415,1.08,'aperta o botão',F)
 snd('aperta o botão','toque-mesa')
 gest(H,'Tudo isso','apresentar')
 shot('tablet',1.58,960,450,'Tudo isso','Eu quero inventar','detalhe')
 shot('robo',1.62,960,446,'guardar as suas','Primeiro a gente','conjunto')
 add('praca',425,174,.91,P,Q,'panorama')
 add('aves',1160,223,.87,'chafariz passarinhos',Q,'aves-iniciais')
 gest(D,'o Dedé ficou','pensar',1.9);gest(D,Q,'e-agora',1.8)
 snd('chafariz passarinhos','passarinho',.15)
 add('bilhete',568,206,1.4,Q,K,'lotado')
 add('mistura',610,289,1.36,'o bilhete fica cheio','Por isso um mapa')
 shot('lotado',1.68,960,438,'o bilhete fica cheio','Por isso um mapa','detalhe')
 gest(H,'Por isso um mapa','apresentar')
 add('padaria',735,204,1.14,K,V)
 for i in range(2):add('poste',428+i*169,204,.86,'cada poste',V,'poste-'+str(i))
 add('praca',409,165,1,V,W)
 add('aves',1141,212,1,V,W,mover=[move('Amanhã',1356,134,1.3,12)])
 shot('praca',1.44,1008,446,V,W,'conjunto')
 gest(H,'aponte uma coisa','escuta',1.6);snd('Amanhã','passarinho')
 add('praca',412,248,.55,W,None,'mapinha')
 add('bilhete',1086,250,1,W,None,pulsar=[at(W,.5)])
 add('chegada',1397,335,.85,X,None)
 gest(H,W,'e-agora');gest(H,at(X,.48),'apresentar')
 shot('bilhete',1.39,1030,445,X,None,'comparacao')
 finish(1,[('panorama','Identificar os pontos de referência da praça.'),('lotado','Comparar o bilhete cheio e o bilhete simples.'),('aves','Perceber que os passarinhos mudam de lugar.'),('chegada','Marcar a chegada sem revelar o destino da atividade.')])

 # Planta vista de cima, com dois destinos bem distintos.
 book=rect(10,14,180,170,9,'#d18647')+b(23,25,154,65,4,'#84482e')+b(23,103,154,64,4,'#84482e')
 for i in range(12):
  x,y=28+i%6*24,87+(i//6)*77
  h=40+(i*19)%22
  book+=b(x,y-h,20,h,4,[RED,SKY,GOLD,MINT,'#bf9ced',CREAM][i%6])+b(x+2,y-h+9,16,5,2,WHITE)
 sink=rect(14,34,174,143,28,'#bed4e4')+rect(30,63,142,95,26,WHITE)+b(41,77,119,69,25,'#c5ebff')+ring(100,118,10,'#628fbd',3)+arc('M100 80V19H135',NAVY,22)+arc('M100 80V19H135',WHITE,10)+d(47,50,10,BLUE)+d(150,50,10,RED)
 hall=rect(14,23,172,155,16,'#ffc664')+arc('M38 115H155M128 76L161 115L128 149',NAVY,13)+arc('M32 46H159',WHITE,8)
 cup=ob('M41 32H156L139 176H63Z',SKY)+p('M55 48H140L133 90H62Z',WHITE)+arc('M79 114L82 142',WHITE,9)
 for name,obj in [('estante',book),('pia',sink),('corredor',hall),('copo',cup)]:save(name,obj)
 plan=rect(19,18,609,540,10,'#fff3ce',12)+b(34,35,578,504,6,'#ffe5b6')+b(36,217,330,143,10,'#ffc664')
 plan+=arc('M320 26V210H230 M34 210H115 M320 365V550 M320 365H209 M87 362H20 M430 295H613',NAVY,16)
 plan+=g(book,399,31,.99)+g(sink,403,318,1.05)+g(hall,61,220,.76)
 plan+=rect(96,61,144,92,19,'#cc884f')+b(118,82,65,50,2,WHITE)+arc('M128 98H161 M128 112H155',BLUE,6)+g(tree(0,0),112,377,.9)
 plan+=arc('M217 294H366 M366 294V143H393 M366 295V432H391',WHITE,14)
 save('planta',plan,650,581)
 save('rota',arc('M54 20H204V159H232 M212 139L232 159L212 179',DARK,14),238,205)
 A='Olha este outro';T='o bilhete tinha';F='Agora eu quero';Q='E aí';K='porque o destino';V='Aponte a pista';W=at('A estante',.12,2);X=at('A pia',.14,2)
 r=start([act(H,230,142,1.14),act(B,1717,320,.90,at(F,-.68),K)])
 r['dialogos']=[dict(ator=B,fala='Agora eu quero levar o meu copo até a pia!',tomada='fala-debinha-exp-comp-1',retiming=[[0,0],[.5,.44],[.58,.61],[.68,.72],[1.02,.98],[1.34,1.33],[1.58,1.59],[1.79,2.04],[2.13,2.44],[2.66,2.49],[3,3.04]])]
 intro(A)
 gest(H,1.8,'apresentar');gest(H,'é a planta','apresentar');gest(B,at(F,-.08),'apresentar',1.2)
 add('planta',408,156,.94,A,None)
 add('bilhete',1060,255,.97,T,None)
 add('corredor',1115,354,.87,'o corredor e',None)
 add('estante',1355,354,.87,'o corredor e a estante',at('A estante a Debinha',.6))
 add('copo',899,394,.39,'o meu copo',K,frente=True)
 add('foco',774,452,1.2,'o meu copo',Q)
 shot('planta',1.57,719,432,A,T,'superior')
 shot('planta',1.39,1004,448,K,V,'superior')
 shot('bilhete',1.98,1324,429,V,at('A Debinha não vai',.1),'detalhe')
 r['camera'][-1]['compor'][0]['ids']+=['planta']
 add('foco',772,194,1.2,K,'uma pista pode','livro-foco')
 add('foco',774,455,1.2,'uma pista pode',V,'pia-foco')
 add('pia',794,465,.82,X,None,'pia-no-mapa',mover=[move(at('a pia e o corredor',.22),1354,352,.82,105)])
 add('rota',560,414,.94,'o caminho ainda',None)
 gest(H,'qual parte do clube','e-agora');gest(H,'o caminho ainda','apresentar')
 snd('o caminho ainda','madeira')
 r['tratamentoVoz']=dict(sha256='fbb7c03fb6db6d16a1671a48858f5bc65801b82d81f21e4bb34ebd81b8eb1e38',tempos=[[14.7,14.7],[15.11,15.35],[15.22,15.70],[15.73,15.73],[28.42,28.42],[29.29,28.85],[29.32,28.97],[29.71,29.71]])
 finish(2,[('planta','Localizar o caminho do clube em vista superior.'),('estante','Tirar a estante quando muda o destino.'),('pia-no-mapa','Conservar o corredor e colocar a pia no bilhete.')])

 # Brinquedos e caixas para a mudança de regra.
 car=ob('M8 113L37 102L66 61H131L164 100L192 111V148H8Z',RED)+ob('M54 99L76 71H97V99Z',SKY,4)+ob('M109 71H129L150 99H109Z',SKY,4)+b(15,114,16,10,5,GOLD)+b(165,114,21,10,5,WHITE)+wheel(48,145,26)+wheel(152,145,26)
 boat=ob('M12 122H188L157 163H46Z',ORANGE)+arc('M104 23V121',NAVY,6)+ob('M91 34L91 111H26Z',WHITE,5)+ob('M115 43L174 111H115Z',GOLD,5)+arc('M35 180Q55 164 77 180Q100 164 127 180Q145 164 168 180',BLUE,8)
 bike=ring(43,132,31,WHITE,8)+ring(156,132,31,WHITE,8)+arc('M41 132L74 83L96 132H42M74 83H139L96 132M156 132L127 52H150M74 83L64 59',BLUE,10)+arc('M52 60H77 M103 132L96 148H114',NAVY,9)+ring(96,132,8,SKY)
 kite=arc('M91 121C112 180 13 124 32 180',NAVY,5)+ob('M114 12L175 65L91 144L38 38Z',GOLD)+p('M113 17L105 56L47 40Z',MINT)+p('M104 56L166 67L94 135Z',RED)+arc('M114 16L92 139M44 39L170 65',NAVY,4)+p('M53 144L77 173L77 144L51 172Z',RED)
 for name,a in [('carro',car),('barco',boat),('bicicleta',bike),('pipa',kite)]:save(name,a)
 save('rodas',ring(100,100,64,NAVY)+d(100,100,42,SKY)+d(100,100,14,NAVY)+''.join(group(arc('M100 100V56',NAVY,7),f'rotate({i} 100 100)') for i in range(0,360,60)))
 save('asas',ob('M100 156Q1 164 9 62Q40 61 89 92L110 92Q149 67 190 55Q196 161 100 156Z',WHITE,7)+arc('M43 101L72 116M157 101L128 116',BLUE,8)+ring(101,136,16,BLUE))
 save('caixa',rect(12,12,620,187,20,'#af5b30')+b(26,28,590,159,13,'#723f34'),646,216)
 save('frente',rect(15,22,611,121,15,'#f6a43c')+rect(8,13,626,29,9,'#ffd67f')+b(274,68,104,25,12,'#8f4a34'),644,155)
 save('circulos',arc('M12 142A36 36 0 1 1 12 143M116 142A36 36 0 1 1 116 143',GOLD,7))
 bus=rect(11,53,178,98,15,'#f8c347')+''.join(rect(21+i*42,68,33,39,4,SKY,3) for i in range(4))+wheel(49,148,23)+wheel(152,148,23)
 truck=rect(9,42,106,102,9,MINT)+rect(119,79,66,65,7,ORANGE)+b(134,85,46,30,6,SKY)+wheel(44,147,25)+wheel(150,147,25)
 save('veiculos',g(car,25,10,1.54)+g(bus,392,10,1.54)+g(truck,755,10,1.54),1100,320)
 # O convite conserva o cenário, os três botões e o estado ainda vazio.
 mini=b(0,0,1100,820,49,WHITE)+g(plaza(),126,9,.7)+b(126,420,414,72,18,CREAM)+b(561,420,414,72,18,'#e7f1ff')+g(arc('M0 0V-55',NAVY,9)+ob('M0 -55H62L42 -38L62 -21H0Z',BLUE),164,333)+label('Ouvir',550,678,32,BLUE)+label('Ver como',326,764,36,NAVY)
 for i in range(2):mini+=label(str(i+1),336+i*432,473,40,NAVY)
 save('atividade',mini,1100,820)
 for x,n,a in [(0,'Ponte',g(bridge(0,0),19,36,.25)),(1,'Barraca',booth(20,23,.44)),(2,'Flor',flower(70,52,.87))]:
  save(n.lower(),rect(7,8,254,108,24,WHITE,5)+a+label(n,184,77,34,NAVY,120),269,132)
 save('testar',rect(6,7,224,109,23,'#e5edfa',4)+ob('M23 38L60 64L23 92Z',WHITE,4)+label('Testar',138,77,39,NAVY),238,132)
 A='Olha os brinquedos';F='A Debinha quer';K='Dois o carrinho';R='Agora a Debinha muda';T='na caixa só o que voa';Q=at('A pipa os brinquedos',.12);V='Os brinquedos são';W='Agora é a sua vez';X='No fim descubra'
 r=start([act(H,230,142,1.14),act(B,1680,254,1.02,A,W)])
 intro(A);gest(H,1.8,'apresentar');gest(B,F,'apresentar');gest(H,'Quantos vão','e-agora')
 add('caixa',655,540,1,F,V)
 for i,(obj,em) in enumerate([('carro','um carrinho'),('barco','um barco'),('bicicleta','uma bicicleta'),('pipa','e uma pipa')]):
  opts=dict(mover=[move(at(K,0.14+i*.29),745+(i//2)*230,430,.63,70),move(at(R,.12),444+271*i,136,.68,65)]) if i in [0,2] else {}
  if i==3:opts=dict(mover=[move(at('a pipa os brinquedos',.23),880,427,.88,108)])
  add(obj,444+271*i,136,1.22,em,V,**opts)
 add('frente',656,655,1,F,V,frente=True)
 add('rodas',437,523,1,'só os que têm roda',T)
 add('asas',437,523,1,T,V)
 add('circulos',745,430,1.22,'a cor não importa',R,frente=True)
 add('circulos',975,418,1.22,'a cor não importa',R,'rodas-bike',frente=True)
 gest(B,'a cor não importa','apresentar')
 gest(H,'Quem entra','e-agora',1);gest(B,'Os brinquedos são','comemorar',1.6)
 snd(F);snd(at(K,1.02));snd(at(K,1.46));snd(T,'tecido')
 shot('caixa',1.32,970,462,'Quantos vão',R,'comparacao')
 shot('caixa',1.32,970,462,T,V,'conjunto')
 for i,obj in enumerate(('rodas','asas')):
  x=419+i*590
  add('caixa',x,449,.78,V,W,'base-'+obj)
  add(obj,x+138,143,1.13,V,W,'regra-'+obj)
  add('frente',x,520,.78,V,W,'aba-'+obj,frente=True)
 for i,(n,x) in enumerate([('carro',456),('bicicleta',675),('pipa',1152)]):add(n,x,341,1,V,W,'fim-'+n)
 shot('regra-rodas',1.34,967,428,V,W,'comparacao')
 gest(H,W,'apresentar')
 add('atividade',542,63,1,W,X)
 for i,n in enumerate(['ponte','barraca','flor','testar']):
  add(n,(674+290*i if i<3 else 1167),(566 if i<3 else 749),1,W,X,pulsar=['Toque em duas pistas' if i<3 else 'em Testar'])
 shot('atividade',1.18,1095,475,'Olhe a praça',X,'superior')
 add('veiculos',559,256,1,X,None)
 gest(H,X,'e-agora')
 finish(3,[('rodas','Comparar os brinquedos pelo que têm em comum.'),('asas','Trocar a regra sem trocar os brinquedos.'),('atividade','Mostrar o bilhete vazio e como testar duas pistas.'),('veiculos','Antecipar os três veículos sem destacar a resposta.')])
