"""Aula 2. Peão com o rosto original do Dedé e movimentos em casas inteiras."""
from xml.etree import ElementTree as ET
import clube_explorador as c
from clube_explorador import (
 BASE, DEST, H, B, D, Z, NAVY, BLUE, SKY, MINT, DARK, CREAM, WHITE, GOLD, ORANGE, RED,
 g, d, b, rect, ring, ob, arc, p, label, save, spark, at, act, add, move, snd,
 start, gest, shot, intro,
)
import json

def finish(n,actions):
 c.r['situacoes']=[dict(acao=t,ilustracao=k) for k,t in actions]
 (DEST/f'computacao-explorador-a02-p{n:02}.json').write_text(json.dumps(c.r,ensure_ascii=False,indent=2)+'\n',encoding='utf8')

ET.register_namespace('', 'http://www.w3.org/2000/svg')
model=ET.parse(BASE/'art/aulas/flat-2d/prototipos/dede-crianca.svg').getroot()[-1]
def still(el):
 for child in list(el):
  if 'display:none' in child.get('style','').replace(' ','') or child.get('display')=='none':
   el.remove(child)
  else: still(child)
 for k in list(el.attrib):
  if k.startswith('data-'):del el.attrib[k]
 return ET.tostring(el,encoding='unicode')
head=still(model[-1])
antenna=arc('M100 45V14',NAVY,7)+ring(100,13,9,RED,4)+rect(73,34,54,16,8,ORANGE,4)
token=ring(100,108,81,SKY,6)+d(100,108,75,CREAM)+antenna+g(head,-32,24,.55)
save('peao',token)
save('antena',antenna,200,62)

def ball(x,y,s,col):
 return g(ring(0,0,45,col,6)+arc('M-42 -16Q-5 14 42 12M-6 -44Q24 -10 8 44M-39 24Q-8 18 -25 -36M31 -30Q26 -13 43 -5',NAVY,4)+d(-13,-22,8,WHITE),x,y,s)

basket=ob('M15 81L35 170Q100 195 165 170L185 81Z','#db7942')
basket+=ball(109,53,.94,ORANGE)+ball(55,76,.89,SKY)+ball(146,78,.81,GOLD)
basket+=rect(13,90,174,21,7,'#faae55',6)+arc('M51 130L56 157 M84 133L86 162 M117 133L115 162 M149 130L144 157',CREAM,9)
save('cesto',basket)
crate=ob('M14 80L49 48H153L187 80V177H14Z','#85533e')+g(rect(33,28,67,69,8,RED)+spark(66,60,.75,WHITE),0,0)
crate+=ring(138,57,35,GOLD)+ring(138,57,14,WHITE,4)+rect(12,84,176,95,8,ORANGE)+rect(6,75,188,22,6,'#ffe89d',5)+rect(63,116,74,19,9,'#844731',4)
save('caixote',crate)
arrow=arc('M100 157V45M46 96L100 42L154 96',BLUE,21)
right=arc('M43 100H155M104 46L158 100L104 154',BLUE,21)
for key,shape in [('sobe',arrow),('direita',right)]:
 save(key,rect(9,9,182,182,32,WHITE)+shape)
save('marca',b(6,6,188,188,21,'#ffe472'))
save('passagem',b(6,6,188,188,21,'#99efcc'))
save('visto',ring(100,100,87,DARK)+arc('M49 96L86 135L153 60',WHITE,19))
save('erro',arc('M18 65V18H65M135 18H182V65M182 135V182H135M65 182H18V135',RED,17))
save('sinal',spark(26,68,.71)+spark(90,22,.68,ORANGE)+spark(154,65,.82),188,96)
save('parede',rect(9,9,160,580,13,'#efb68e')+''.join(arc(f'M12 {i}H165M{45 if i%160 else 129} {i}v79',CREAM,8) for i in range(80,520,80)),180,602)
def board(cols,rows):
 return rect(8,8,200*cols+22,200*rows+22,30,DARK)+''.join(b(25+200*j,25+200*i,188,188,21,'#e8faff' if (i+j)%2 else '#f9ffed') for i in range(rows) for j in range(cols))
save('jogo',board(3,3),638,638)
save('piso',board(5,1),1038,238)
save('trilha',arc('M100 501V100H300',DARK,14)+arc('M261 61L300 100L261 139',DARK,14),330,530)
save('alternativa',arc('M100 500H300V100',BLUE,14)+arc('M261 139L300 100L339 139',BLUE,14),360,531)
save('desvio',arc('M100 500V300H300V100',DARK,13),350,525)
flag=ob('M49 101Q82 77 110 96Q129 106 159 90V28Q132 46 107 30Q77 16 49 35Z','#ffba65',12)+arc('M49 39V177',NAVY,12)
robot=rect(25,29,150,142,54,'#ffdb53',10)+rect(55,79,90,52,13,'#ffdf60',10)+arc('M100 80V57H84M40 103H50M151 103H161M82 99V111M116 99V111',NAVY,9)
stone=ob('M6 138L36 72L83 32L140 48L181 101L191 151L164 170H38L6 154Z','#a3b2c9',10)+p('M36 72L83 37L134 51L110 83L54 102Z','#e1eaf4')+p('M110 83L137 51L176 104L185 150L161 164H48L92 142Z','#7485a3')
field=rect(8,7,744,837,33,WHITE,5)+b(33,30,694,337,28,'#86ddc7')
for i in range(6):
 field+=b(49+224*(i%3),45+(i//3)*160,214,149,19,'#ffedaa' if i==3 else '#efffe1')
field+=g(flag,543,50,.69)+g(robot,82,202,.77)
for i in range(3):
 field+=rect(41+i*232,405,208,121,23,'#e6f1ff',4)+label(str(i+1),145+232*i,483,50,BLUE)
for i,(shape,name) in enumerate([(right,'Direita'),(arrow,'Cima')]):
 field+=rect(41+348*i,559,329,128,18,WHITE,4)+g(shape,159+348*i,558,.44)+label(name,205+348*i,666,40,NAVY)
field+=rect(43,726,304,90,21,WHITE,4)+label('Ver como',195,785,36,NAVY)
save('entrega',field,760,860)
save('obstaculo',stone)
save('bt-cima',arc('M11 123H316',GOLD,10),330,135)


# A criança vê o peão antes que ele ganhe vida no tabuleiro.
a='o Dedé é'; f='Robô anda'; t='ele foi andando'; k='Por isso'; q='Aqui a seta'
v='Agora o Dedé'; w=at('Três casas',.23); x='Será que'; y=at('Dá sim',.25); z='A ordem das'
r=c.r=start([act(H,252,117,1.14),act(D,938,221,.95,a,t),act(B,1508,239,.99,a,w)])
r['tratamentoVoz']=dict(sha256='9cd98a0cb1c21b590f3bfbc53e82e7d832c176d9eb83229cd7f48aeb29971983',tempos=[[7.63,7.63],[8.06,7.98],[8.54,9.59],[9.37,9.82],[9.58,10.33],[10.82,10.82]])
r['dialogos']=[dict(ator=B,fala='Robô, anda um pouquinho!',tomada='fala-debinha-exp-comp-2',retiming=[[0,0],[.21,.04],[.34,.84],[.56,1.21],[.7,1.43],[1.55,1.49],[2.15,2.2],[2.4,2.4]])]
intro(a)
gest(H,at(a,.3),'apresentar',1.75,alvo=D)
add('antena',843,206,.95,a,t,frente=True)
gest(B,at(f,.05),'apresentar',1.52,alvo=D)
gest(D,'nem mais','bracos-abertos',1.3)
add('piso',431,377,1,t,k)
add('parede',1456,104,1,t,k)
add('peao',450,396,1,t,k,'correr',mover=[move(at(t,.24+.32*i),650+i*200,396,.30,26) for i in range(4)])
add('sinal',1257,312,1,'na parede',k)
shot('piso',1.43,994,459,t,k,'conjunto')
snd(at(t,1.54))
add('jogo',641,120,1,k,None)
add('sobe',339,318,1.06,'cada seta','A outra leva',pulsar=['A ponta'])
add('direita',339,318,1.06,'A outra leva',v)
add('marca',860,339,1,'subir uma casa',v,'realce')
add('marca',1060,339,1,'uma casa para a direita',v,'muda')
add('peao',860,539,1,k,v,'treino',mover=[move('subir uma casa',860,339,.63,5),move('uma casa para a direita',1060,339,.62,12)])
shot('jogo',1.36,877,442,k,v,'superior')
gest(H,'Por isso','apresentar',1.51)

gest(B,at('Ponha o dedo',.21),'apresentar',2.4,alvo='inicio')
gest(B,at('Mostre com o dedo',2.56),'apresentar',3.85,junto=True,alvo='inicio')
gest(H,'Que caminho','escuta',1.58)
for i,(xx,yy,em) in enumerate([(860,339,at('duas para cima')),(860,139,at('duas para cima',.53)),(1060,139,'e uma para a direita')]):
 add('passagem',xx,yy,1,em,x,'passo-'+str(i))
add('cesto',1116,142,.71,v,z)
add('peao',860,539,1,v,x,'inicio',mover=[move(at('duas para cima'),860,339,.47),move(at('duas para cima',.55),860,139,.46),dict(move('e uma para a direita',1054,207,.44,16),proporcao=.64)])
for i,n in enumerate(['sobe','sobe','direita']):
 em=[at('duas para cima'),at('duas para cima',.55),at('e uma para a direita')][i]
 add(n,304+i*109,360,.53,em,x,'a-'+str(i))
 add(n,304+i*109,360,.53,z,None,'a-comparacao-'+str(i))
for i,n in enumerate(['direita','sobe','sobe']):
 em=[at('uma para a direita',0,2),at('duas para cima',0,2),at('duas para cima',.50,2)][i]
 add(n,1290+i*110,360,.53,em,None,'b-'+str(i))
add('trilha',860,139,1,z,None)
add('alternativa',860,139,1,z,None)
add('cesto',1060,139,1,z,None,'mesmo-cesto')
add('peao',860,539,1,x,z,'segundo',mover=[move(at('uma para a direita',0,2),1060,539,.59,12),move(at('duas para cima',0,2),1060,339,.43),dict(move(at('duas para cima',.50,2),1054,207,.35),proporcao=.64)])
add('peao',860,539,1,z,None,'saida')
shot('jogo',1.39,960,423,w,at(x,.22),'superior')
shot('jogo',1.39,960,423,y,None,'comparacao')
gest(H,x,'e-agora',1.25)
finish(1,[('piso','Dedé esbarra na parede porque um pouquinho é impreciso.'),('treino','Cada seta muda a posição por uma casa.'),('inicio','Acompanhar a tentativa da criança.'),('segundo','Mudar a ordem e chegar à mesma cesta.')])


# Repetir o erro, identificar o passo e só então mudar as duas setas de lugar.
a='O Dedé vai'; f='hoje alguém'; t='A Debinha mostrou'; k='deu um passo'
q='Então eu jogo'; v='A gente segue'; w=at('A segunda',.24); x=at('Dá para trocar',.26)
y='Agora é a sua vez'; z='Depois aparece'
r=c.r=start([act(H,246,127,1.13),act(D,1566,235,.92,'Chegou à cesta',y),act(B,1550,257,.94,t,at(q,-.52)),act(Z,1580,284,.98,at(q,-.5),v)])
r['tratamentoVoz']=dict(sha256='1b91587541d51fab99e615548009281c5cec4c4e9a604d0c9303566bc05ffd35',tempos=[[14.47,14.47],[14.61,14.8],[15.71,15.25],[15.8,15.48],[18.55,18.91],[18.85,19.63],[19.75,19.75]])
r['dialogos']=[dict(ator=Z,fala='Então eu jogo o plano inteiro fora e começo de novo?',tomada='fala-zappy-exp-comp-2',retiming=[[0,0],[.07,.02],[.16,.4],[.24,.43],[.54,.60],[.57,.61],[.94,.96],[1.14,1.09],[1.33,1.49],[1.5,2.02],[2.09,2.09],[3.37,3.36],[3.56,3.86],[3.96,3.96]])]
intro(a)
gest(H,at(a,.27),'apresentar',1.47)
add('jogo',641,49,1,a,y)
add('caixote',860,68,1,'uma caixa de brinquedos',y)
add('desvio',860,68,1,'Chegou à cesta',y)
add('cesto',1116,71,.71,a,y)
add('peao',860,468,1,a,x,'tentativa',mover=[move(k,860,268,.56),move('opa parou',860,232,.19),move(at('opa parou',.24),860,268,.31)])
snd(at('opa parou',.19),'madeira',.14)
add('sobe',665,713,.81,t,y,'um')
add('sobe',881,713,.81,'as mesmas setas',y,'dois',mover=[move(x,1097,713,.89,66)])
add('direita',1097,713,.81,'de antes',y,'tres',mover=[move(x,881,713,.89,-43)])
gest(B,'mostrou as mesmas','apresentar',2.1,alvo='um')
gest(H,at(q,.45),'pensar',1.47)
gest(H,'Calma Zappy','mao-pare',1.22)
add('bt-cima',677,831,.43,k,'opa parou','primeira-vez')
add('bt-cima',893,831,.43,'opa parou',q,'segunda-vez')
add('bt-cima',677,831,.43,'plano seta por','Aponte a seta','repassar',mover=[move('por seta',893,831,.5)])
add('erro',881,713,.81,w,x)
add('visto',640,688,.37,'A primeira fica',x)
add('peao',860,468,1,x,y,'corrigido',mover=[move(at('sobe',0,1),860,268,.32),move('vai para a direita',1060,268,.52,15),dict(move('e sobe',1054,136,.39),proporcao=.64)])
shot('jogo',1.1,960,492,v,'Chegou à cesta','superior')
gest(D,at('Chegou à cesta',.27),'comemorar',.88)
gest(H,at(y,.12),'apresentar',2)
add('entrega',625,63,.88,y,None)
add('testar',994,704,.67,y,None,pulsar=['Toque em Testar','Teste as setas','e teste de novo'])
add('bt-cima',663,551,.88,'Toque em Direita','até colocar','escolher',mover=[move('ou Cima',968,551,.32)])
add('obstaculo',891,246,.66,z,None)
for i,key in enumerate(['direita','direita','sobe']):
 add(key,712+204*i,420,.51,at('Teste as setas',.15*i),None,'dado-'+str(i))
add('erro',712,420,.51,'Troque a seta',None,'trocar')
shot('entrega',1.13,960,488,'Toque em Direita',None,'superior')
finish(2,[('tentativa','A caixa impede o segundo passo.'),('repassar','Comparar a tentativa com a fila de setas.'),('corrigido','Subir, virar à direita e subir de novo.'),('entrega','Mostrar os comandos do jogo e a nova pedra sem resolver o desafio.')])
