"""Detetives da verdade. Propósitos das peças e sincronização das três partes."""
import json
import clube_explorador as c
from clube_explorador import (
 DEST,H,B,D,Z,NAVY,BLUE,SKY,MINT,DARK,CREAM,WHITE,GOLD,ORANGE,RED,
 g,d,b,rect,ring,ob,arc,p,label,save,spark,at,act,add,move,snd,
 start,gest,shot,intro,
)
def finish(n,actions):
 c.r['situacoes']=[dict(acao=t,ilustracao=k) for k,t in actions]
 (DEST/f'computacao-explorador-a05-p{n:02}.json').write_text(json.dumps(c.r,ensure_ascii=False,indent=2)+'\n',encoding='utf8')

save('lente',arc('M148 150L240 242',NAVY,43)+arc('M148 150L240 242',RED,27)+ring(103,103,92,BLUE,8)+ring(103,103,73,'#d6f7ff')+arc('M55 98Q57 66 88 55',WHITE,15)+spark(130,110,.7,WHITE),268,270)
save('tapetinho',b(5,6,1024,124,62,'#85bfd9')+b(23,16,988,83,42,'#a6e4ed'),1036,140)
ball=ring(120,120,111,'#ffdc50',7)+p('M43 40C119 40 173 71 167 138C133 60 84 89 11 143Q1 76 43 40',RED)
ball+=p('M165 134Q125 191 36 192Q88 251 174 217Q186 195 165 134M170 132Q186 74 224 82Q248 157 198 199Q201 156 170 132',BLUE)
ball+=ring(165,134,19,WHITE,4)+arc('M67 54Q82 41 104 40',WHITE,12)
save('bola-listrada',ball,240,240)
save('cesto-tras',rect(8,8,391,151,70,'#885138',6)+b(23,19,359,134,67,'#aa693d'),410,171)
vime=ob('M23 29H390L353 211Q350 228 323 228H85Q64 227 60 210Z','#d17935',8)
for i in range(4):
 for j in range(5):
  vime+=b(47+i*8+j*(65-i*4),55+i*40,55-i*4,31,12,'#ffbf61')
vime+=rect(6,9,398,38,17,'#ffce75',5)+b(23,16,360,9,4,CREAM)
save('cesto-frente',vime,412,235)
chair=rect(45,7,307,348,45,BLUE)+rect(60,21,277,281,29,SKY,4)
for x in (55,292):chair+=rect(x,322,42,115,14,BLUE)
chair+=rect(20,292,350,69,24,BLUE)+b(27,302,330,27,12,'#84c9ff')
bear=ring(180,209,92,'#b9724c')+d(180,209,63,'#ffe0b1')
for x in (89,271):
 bear+=ring(x,175,40,'#d99255')+ring(x,263,51,'#d99255')+d(x,274,28,'#ffcf9a')+ring(x,45,40,'#db975d')+d(x,45,22,'#ffcca5')
bear+=rect(74,15,212,158,76,'#df9656')+d(180,121,44,'#ffe1b9')
for x in (130,230):
 bear+=d(x,86,12,NAVY)+d(x+3,82,4,WHITE)+d(x,116,10,'#fc9b85')
bear+=p('M160 108Q160 95 180 97Q203 95 200 108Q180 139 160 108',NAVY)+arc('M180 115V127Q169 143 158 128M180 127Q192 142 202 128',NAVY,5)
bear+=ob('M180 183Q131 152 130 183Q125 225 180 200Q232 224 229 190Q232 153 180 183Z',RED,4)+ring(180,192,15,RED,4)
save('cadeira-urso',chair+g(bear,32,18,.92),401,448)
for code,title,col,sign in [('v','Verdadeiro',BLUE,'M90 63L119 92L177 30'),('f','Falso','#7441bd','M106 36L162 92M162 36L106 92')]:
 save('cartao-'+code,rect(8,8,253,181,25,'#f3f6ff',5)+arc(sign,col,15)+label(title,135,155,36,NAVY),270,200)
for key,c1,c2 in [('r',RED,'#ff98a0'),('a',BLUE,SKY)]:
 # A linha de base fica na mesma altura, de modo que o tamanho se compare pela largura e pela altura.
 a=arc('M186 421Q210 455 185 481T190 563',NAVY,5)+ob('M186 390L164 429H207Z',c1,6)
 a+=ob('M186 8C-120 8 21 404 186 408C352 404 493 8 186 8Z',c1,8)
 a+=arc('M75 138Q86 78 142 63',c2,28)+d(72,183,12,WHITE)
 save('balao-'+key,a,376,570)
def card(key,title,neg=False):
 bg=rect(9,8,1040,101,29,CREAM if neg else WHITE,5)
 save('fala-'+key,bg+label(title,530,77,49,NAVY),1060,119)
card('bola','A bola está na cesta.')
card('urso','O urso está na cesta.')
card('contrario','A bola NÃO está na cesta.',True)
card('maior','O vermelho é maior que o azul.')
card('negar','NÃO É VERDADE QUE…',True)
save('negacao',rect(5,5,250,113,17,GOLD,5)+label('NÃO',130,88,70,NAVY),260,123)
save('inversao',arc('M15 59H163M124 19L166 59L124 98',NAVY,15),185,118)

# Mesma pose da atividade. Extração das formas SVG estáticas do componente, sem rasterização.
from pathlib import Path
import re
src=Path('packages/member-shell/src/components/activity-library/games/explorador/aula-exp-computacao.tsx').read_text('utf8')
drawing=src.split('function RoboNaCaixa(')[1].split('<ellipse')[1].split('</svg>')[0]
drawing=re.sub(r'\{dentro \? (?:\'|")([^\'"]+)(?:\'|") : (?:\'|")[^\'"]+(?:\'|")\}',r'"\1"',drawing)
for prop in ['Width','Linecap','Linejoin']:
 drawing=drawing.replace('stroke'+prop,'stroke-'+prop.lower())
assert '{' not in drawing
save('caixa-do-robo','<g stroke-linecap="round" stroke-linejoin="round" stroke-width="4"><ellipse'+drawing+'</g>',292,159)
towers=arc('M12 321H426','#498190',13)
for i,n in enumerate((5,3)):
 for j in range(n):
  towers+=rect(66+i*208,261-60*j,103,52,11,GOLD if i else '#3f8cff',4)
save('duas-torres',towers,440,338)


def decision(girl,question,answer,is_true,end,key):
 gest(H,question,'escuta',1.75,junto=True)
 gest(girl,at(question,.18,fim=True),'pensar',2.25,junto=True)
 pose='joinha-cima' if is_true else 'joinha-baixo'
 gest(girl,at(answer,.28),pose,1.43)
 gest(H,at(answer,.27),pose,1.42)
 add('cartao-v' if is_true else 'cartao-f',857,743,.79,at(answer,.31),end,key)

def toys(de,ate,*,roll=None):
 add('tapetinho',460,649,1,de,ate,'tapete-sala')
 add('cesto-tras',513,453,1,de,ate,'cestinha')
 if roll:
  moves=[move(roll,707,277,.49,31),move('colocou no chão',1129,485,.71,44),move(at('colocou no chão',.75),1190,485,.39,33)]
  add('bola-listrada',601,328,.95,de,ate,'bola',mover=moves)
  add('cesto-frente',513,488,1,de,ate,'borda')
 else:
  add('bola-listrada',601,328,.95,de,ate,'bola')
  add('cesto-frente',513,488,1,de,ate,'frente')
  add('cadeira-urso',1016,277,1,de,ate,'urso')

def pair(de,ate):
 add('cartao-v',581,352,1.23,de,ate,'certo')
 add('cartao-f',1032,352,1.23,de,ate,'errado')

a='Eu digo uma frase';f='Se a frase combina';z='Olha a sala'
q='A bola está na cesta';u='Agora eu digo uma';w='Quem decide';v='Detetive bom'
r=c.r=start([act(H,235,133,1.14),act(D,1663,235,.97,z,None),act(Z,1481,15,.57,at(u,-.54),at('Faça o joinha',-.21))])
r['dialogos']=[dict(ator=Z,fala='Agora eu digo uma: o urso está na cesta!',tomada='fala-zappy-exp-comp-5',retiming=[[0,0],[.30,.29],[.49,.57],[.59,.65],[.83,.90],[.96,1.27],[1.02,1.30],[1.67,1.68],[2.17,2.15],[2.2,2.17],[2.37,2.50],[2.8,2.53],[2.84,2.71],[3.4,3.4]])]
r['tratamentoVoz']=dict(sha256='f5b56f241d0ff5ad3db1d205a01a8ea2458784034ae6bb82344721179ba2310f',tempos=[[24.8,24.8],[26.41,25.72],[26.5,26.02],[26.81,26.81]])
intro(a)
add('lente',761,231,1.49,a,f,'detetive')
hand='Combinado assim'
down='joinha para baixo é falso'
pair(f,hand)
shot(H,1.93,502,366,hand,z,'medio-da-professora')
add('cartao-v',579,263,1.22,hand,down,'modelo-v')
add('cartao-f',579,263,1.22,down,z,'modelo-f')
gest(H,f,'apresentar',1.56,alvo='certo')
gest(H,'Se não combina','apresentar',1.51,alvo='errado')
gest(H,'joinha para cima','joinha-cima',1.45)
gest(H,'joinha para baixo é falso','joinha-baixo',1.34)
toys(z,None)
add('fala-bola',468,116,.94,q,u,'pergunta-bola')
decision(D,q,'É verdade Dá',True,u,'resposta-bola')
add('fala-urso',433,130,.75,u,w,'pergunta-urso')
decision(D,'Faça o joinha','Joinha para baixo O urso',False,w,'resposta-urso')
shot('urso',1.3,960,495,'O urso está sentado',w,'comparacao')
gest(H,w,'apresentar',2.03)
add('lente',535,230,.7,v,None,'lupa',mover=[move(at(v,.19),1291,347,1.88,110)])
finish(1,[('detetive','Investigar a frase antes de responder.'),('certo','Distinguir o visto e o xis.'),('bola','Localizar a bola na cesta.'),('urso','Conferir que o urso está na cadeira.')])

a='Agora presta atenção';f='A bola está na cesta';t='Agora eu digo'
q='Faça o joinha';w='Só que o Dedé';x='Ele tirou a bola';y='E agora joinha'
r=c.r=start([act(H,235,133,1.14),act(D,1663,235,.97,f,None)])
r['dialogos']=[dict(ator=D,fala='Agora a bola vai passear no chão!',tomada='fala-dede-exp-comp-5',retiming=[[0,0],[1.03,1.04],[1.88,1.17],[2.13,1.68],[2.19,1.82],[2.27,2.27]])]
intro(a)
add('negacao',734,355,1.81,a,f,'nao',pulsar=['muda tudo não'])
toys(f,None,roll=x)
add('fala-bola',468,116,.94,f,t,'afirmacao')
add('cartao-v',1124,361,.89,'isso é verdade',t,'primeira')
add('fala-contrario',468,116,.94,t,None,'negada')
add('negacao',1112,385,.93,at('bola não está',.4),q,'palavra')
shot('negada',1.31,958,454,'Ela nem se mexeu',q,'comparacao')
decision(D,q,'Para baixo Agora',False,w,'falsa')
gest(H,w,'apresentar',1.48)
gest(D,x,'apresentar',1.42,alvo='bola')
snd(at('colocou no chão',.7),'madeira',.12)
decision(D,y,'Para cima A frase',True,None,'verdadeira')
finish(2,[('nao','Isolar a palavra que inverte o sentido.'),('afirmacao','Ver a bola dentro da cesta.'),('negada','Mudar a frase sem mover a bola.'),('bola','Reavaliar a mesma frase com a bola no chão.')])


a='Olha os dois balões';f='Primeiro eu digo';w='Agora escute';k='Quando ouvir'
l='Primeiro confira';t='Depois troque';v='Agora é a sua vez';z='Depois faça'
r=c.r=start([act(H,235,133,1.14),act(B,1661,242,.98,a,v)])
r['tratamentoVoz']=dict(sha256='7468f7e569f819a35a83ee2539773295ead026069a5af360bbb81ed254a94f77',tempos=[[27.09,27.09],[27.96,27.69],[28.27,28.27]])
intro(a)
add('balao-r',574,289,.88,a,t,'vermelho',pulsar=['o vermelho é grande'])
add('balao-a',1110,420,.56,a,t,'azul',pulsar=['azul é pequeno'])
gest(B,a,'apresentar',1.61,alvo='azul')
add('fala-maior',489,163,.91,f,t,'comparar')
add('fala-negar',575,64,.75,w,l,'negacao')
decision(B,'Joinha para cima','Para cima É verdadeiro',True,w,'maior')
decision(B,'como fica o joinha','Para baixo O vermelho',False,k,'resposta')
gest(H,k,'pensar',1.88)
shot('comparar',1.25,960,451,l,t,'comparacao')
add('negacao',846,141,.87,t,v,'troca')
add('inversao',873,465,1,t,v,'inverter')
u='e o falso vira'
for j,code in enumerate(('v','f')):
 for i in range(2):
  add('cartao-'+code,521+539*(j^i),375,1.17,t if i==0 else u,u if i==0 else v,'sinal-'+code+str(i))
shot('inverter',1.34,960,443,t,v,'comparacao')
card('robo','O robô está na caixa.')
card('robo-nao','O robô NÃO está na caixa.',True)
add('caixa-do-robo',636,85,2.23,v,z,'caixa')
add('fala-robo',559,465,.75,v,'A frase vai mudar','frase-um')
add('fala-robo-nao',559,465,.75,'A frase vai mudar',z,'frase-dois')
add('cartao-v',594,597,1.17,v,None,'botao-v',pulsar=['Toque em verdadeiro'])
add('cartao-f',1010,597,1.17,v,None,'botao-f',pulsar=['ou falso'])
gest(H,v,'apresentar',1.36,alvo='caixa')
add('duas-torres',709,126,1.22,z,None,'torres')
gest(H,z,'apresentar',1.41,alvo='torres')
finish(3,[('vermelho','Comparar os tamanhos dos dois balões.'),('negacao','Ressaltar o começo da frase.'),('inverter','Inverter a avaliação da frase original.'),('caixa','Localizar o robô e os botões.'),('torres','Preparar a comparação das torres sem sugerir a resposta.')])
