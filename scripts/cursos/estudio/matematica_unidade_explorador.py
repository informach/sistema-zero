"""Detetives dos números e das formas. A unidade importa."""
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
def s(n,a,w=120,h=120):save('detetive-unidade-'+n,a,w,h)
def put(n,x,y,k,de,ate,key=None,**opts):add('detetive-unidade-'+n,x,y,k,de,ate,key or n,**opts)
def finish(parte,events):
 c.r['situacoes']=[dict(acao=t,ilustracao=k) for k,t in events]
 salvar_json(DEST/f'video-16-{parte}.json',c.r)

def inicia(atores):
 c.r=start(atores)
 return c.r


def pacote(feijao):
 cor=RED if feijao else BLUE
 a=ob('M12 10H248L236 42Q256 122 238 296L248 324H12L22 296Q5 116 23 42Z',cor)
 a+=arc('M30 28H229 M30 306H229',WHITE,5)+rect(29,106,202,173,32,'#ffebb8',5)
 a+=label('FEIJÃO' if feijao else 'ARROZ',130,87,44,WHITE,175)
 for j in range(4):
  for i in range(4):
   ang=45*((i+j)%3-1)
   grao=ob('M-19 4C-25 -12 1 -19 15 -10Q26 -2 15 9Q9 15 3 10Q-2 6 -7 11Q-15 16 -19 4Z','#9b4433',2)+arc('M-11 -3Q-6 -9 4 -7','#f69672',3) if feijao else ob('M-18 2Q-17 -11 6 -10Q23 -8 17 3Q12 13 -8 10Q-21 8 -18 2Z',WHITE,2)
   a+=g(group(grao,'rotate('+str(ang)+')'),61+46*i,132+40*j)
 return a
for i in (0,1):s(['arroz','feijao'][i],pacote(i),260,338)
def texto(nome,txt,x,y,t,u,larg=338,tam=70,cor=CREAM):
 s(nome,rect(7,7,larg-14,96,23,cor)+label(txt,larg/2,79,tam,NAVY,larg-38),larg,110)
 put(nome,x-larg/2,y,1,t,u)
def borda(w,h,cor=BLUE):
 return arc(f'M8 8H{w-8}V{h-8}H8Z',cor,8)
def banca():
 a=rect(34,458,990,90,20,'#eda457')+rect(11,442,1035,53,18,'#ffd887')
 for i in range(11):
  x=i*94+11
  a+=rect(x,10,94,70,21,RED if i%2==0 else CREAM,4)
 return a
s('feira',banca(),1060,556)
def balanca():
 a=rect(78,48,967,161,33,'#6396ce')+rect(76,34,973,158,28,WHITE)
 a+=rect(8,4,1100,39,16,MINT)+arc('M165 104H965',NAVY,5)
 for j in range(11):
  x=165+80*j
  a+=arc(f'M{x} 102v17',NAVY,4)
  if j%2==0:a+=label(str(100*j),x,164,42,NAVY,103)
 return a
s('balanca',balanca(),1120,225)
s('ponteiro',ob('M6 8H52L29 48Z',RED,4),58,55)
A='à feira com';Q='qual pacote';V='o arroz porque';T='repare nas letras';L='um quilo são mil';I='vamos pesar';R='agora no lugar';J='vamos pôr';K='do oitocentos até';M='diga em voz';F=at('um quilo e mil',.06)
r=inicia([act(H,229,147,1.14),act(D,1650,203,1.11,A)])
r['tratamentoVoz']=dict(sha256='790a1568c1a77a6fd8916e2f813766f32ccc462d749a82aff5d97fc133c44392',tempos=[[0,0],[.24,.79],[.42,1.01],[.86,1.04],[1.09,1.11],[2.36,2.8],[2.42,2.95],[2.97,3],[3.43,3.43],[11.1,11.06],[11.7,11.74],[12,12.4],[12.65,12.69],[15.02,15.07],[15.57,15.48],[15.94,15.94],[33.63,34.12],[33.69,34.36],[34.41,34.41],[45.88,46.01],[46.29,46.29]])
r['dialogos']=[dict(ator=D,fala='O arroz, porque oitocentos é muito mais que um!',tomada='fala-dede-exp-mat-16',retiming=[[0,0],[.39,.79],[.87,.88],[1.16,1.16]])]
intro(A)
put('feira',430,135,1,A,I)
put('feijao',560,242,1,'olhe estes',I)
put('arroz',1087,242,1,'olhe estes',I,pulsar=[at(V,.47)])
texto('feijao-kg','1 kg',690,722,'pesa um quilo',at(L,.78))
texto('feijao-g','1000 g',690,722,at(L,.78),I,338,70,'#a2efd0')
texto('arroz-g','800 g',1217,722,'pesa oitocentos',I)
gest(H,Q,'escuta',4.25,junto=True)
gest(D,Q,'pensar',4.15,junto=True)
gest(D,at(V,.24),'apresentar',2.73,alvo='arroz')
shot('feira',1.34,960,498,T,I,'detalhe')
for i,(x,t,u) in enumerate([(679,'aqui quilo','ali grama'),(1255,'ali grama','para comparar')]):
 s('foco-'+str(i),borda(130 if i==0 else 85,101),135,104)
 put('foco-'+str(i),x,727,1,t,u)
put('balanca',400,598,1,I,K)
shot('balanca',1.29,960,560,I,K,'detalhe')
put('arroz',1260,261,1,I,J,'pesar-arroz',mover=[move(at(I,.06),830,261,.93,64),move(R,1280,261,1,53)])
put('feijao',438,261,1,J,K,'pesar-feijao',mover=[move(J,830,261,.89,77)])
put('ponteiro',536,650,1,I,K,mover=[move(at(I,.87),1176,650,.67),move(at(R,.32),536,650,.62),move(at(J,.87),1336,650,.65)])
texto('marca-arroz','800 g',1205,821,'parou no',R,252,62)
texto('marca-feijao','1000 g',1365,821,'o ponteiro chegou',K,274,62)
s('linha',rect(8,7,1084,556,27,CREAM)+arc('M118 315H983',NAVY,8)+''.join(arc(f'M{x} 292v44',NAVY,9) for x in (159,550,941)),1100,575)
put('linha',410,228,1,K,M,seca=True)
shot('linha',1.47,960,524,K,M,'detalhe')
for i,t in enumerate([K,'novecentos',at('mil o feijão')]):
 texto('passo-'+str(i),str(800+100*i)+' g',569+391*i,586,t,M,276,67,WHITE)
 if i:
  s('salto',arc('M13 145 Q196 -86 369 143L365 104 M369 143L326 136',DARK,10)+label('+100 g',190,134,48,DARK,216),390,160)
  put('salto',572+391*(i-1),376,1,t,M,'pulo-'+str(i))
  snd(t,'madeira',.094)
texto('diferenca','+200 g',960,247,'duzentos gramas',M,300,68,'#a2efd0')
put('feijao',799,382,1.22,M,None,'feijao-final')
texto('equivalencia','1 kg = 1000 g',960,218,M,None,676,85)
gest(H,M,'escuta',5.8,junto=True)
gest(D,at('um quilo mil gramas',.12,fim=True),'comemorar',3.06,junto=True)
finish('ideia',[('feira','Os dois produtos aparecem na banca.'),('arroz','Dedé escolhe o arroz.'),('feijao-g','O mesmo pacote em gramas.'),('marca-arroz','O ponteiro se move até oitocentos.'),('marca-feijao','Sem o arroz, pesamos só o feijão.'),('diferenca','Dois saltos de cem gramas.'),('equivalencia','Dois nomes para o mesmo peso.')])
def bicicleta():
 a=''
 for x in [152,662]:
  a+=ring(x,430,137,WHITE,15)+ring(x,430,128,WHITE,5)
  for ang in range(0,180,30):a+=g(group(arc('M0 -125V125','#aac3d6',4),'rotate('+str(ang)+')'),x,430)
 for k,col in [(31,NAVY),(19,'#fa6c8b')]:
  a+=arc('M152 430L296 262L573 254L375 432L152 430 M375 432L280 212 M662 430L536 128',col,k)
 a+=rect(196,181,155,39,19,'#734660')+arc('M536 128H462',NAVY,23)+d(152,430,18,NAVY)+d(662,430,18,NAVY)
 a+=ring(376,430,49,MINT)+arc('M376 430L416 488H453M376 430L336 372H299',NAVY,12)
 a+=ob('M568 110L610 240H764L798 110Z',GOLD)+arc('M606 157H763M618 201H753M642 123L659 231M699 123L693 230M753 123L736 231','#bf7432',8)
 return a+rect(558,95,248,32,13,'#ffae44')
def frutas():
 a=''
 for x,y,cor in [(38,49,RED),(108,38,'#67c967'),(169,52,ORANGE)]:
  a+=ring(x,y+18,35,cor,4)+arc(f'M{x} {y-16}l4 -14',NAVY,6)+g(p('M0 0Q4 -22 30 -17Q21 4 0 0',DARK),x+2,y-23)+d(x-12,y+7,6,WHITE)
 return a
s('bike',bicicleta(),824,600);s('frutas',frutas(),216,110)
A='a cestinha da';Q='quantos gramas ainda';J='como faço';P='primeiro a mesma';T='cada espaço';U='as frutas já';K='e dois quilos';M='agora é a sua';F='a linha vermelha';C='chegou e agora';O='na outra rodada';N='só os pesos que você';X='use os pesos'
r=inicia([act(H,229,147,1.14),act(B,1650,207,1.12,A),act(Z,951,111,.61,at('seiscentos gramas',.88),P)])
r['tratamentoVoz']=dict(sha256='e625d0cd62ad75a7d09aaacbe2333f71f722c0ca6eb0bf905ba2fe6f236a2b93',tempos=[[0,0],[.18,.11],[.83,.83],[11.28,11.33],[11.86,11.84],[15.74,15.73],[15.98,16.02],[16.44,16.44],[38.74,39.06],[38.83,39.16],[39.18,39.2],[39.45,39.45],[79.07,79.5],[79.1,79.63],[79.65,79.65],[83.33,83.33],[84.15,84.04],[84.62,84.62],[94.94,95.35],[95,95.5],[95.56,95.56],[96.75,96.65],[97.11,97.11]])
r['dialogos']=[dict(ator=Z,fala='Como faço a conta se um está em quilos e o outro em gramas?',tomada='fala-zappy-exp-mat-16',retiming=[[0,0],[.47,.11],[.62,.53],[.91,.91],[2.62,2.71],[2.92,2.88],[3.66,3.66],[4.56,4.56]])]
put('feijao',809,332,1.12,None,A,'quilo')
texto('ideia-anterior','1 kg = 1000 g',960,171,None,A,661,83)
put('frutas',1083,342,1,'já pôs',P)
put('bike',503,344,1,A,P)
texto('limite-bike','1 kg',699,190,'aguenta um quilo',P,263,68)
texto('ja-bike','600 g',1189,596,'seiscentos gramas',P,252,65)
gest(B,Q,'pensar',5.06,junto=True)
gest(H,Q,'escuta',5.03,junto=True)
shot('limite-em-kg',1.35,965,501,P,at('um quilo são',.85,2),'detalhe')
shot('limite-em-g',1.35,965,501,at('um quilo são',.85,2),K,'detalhe')
texto('limite-em-kg','1 kg',960,211,P,at('um quilo são',.85,2),292,74)
texto('limite-em-g','1 kg = 1000 g',960,211,at('um quilo são',.85,2),K,617,77)
s('dez',rect(6,6,1110,121,22,CREAM)+''.join(b(16+110*j,16,99,101,12,'#d7e6f4')for j in range(10)),1123,136)
put('dez',400,419,1,T,K)
put('frutas',782,416,1.63,P,T,'fruteira')
texto('peso-das-frutas','600 g',960,635,P,T,272,66,MINT)
for n,cor in [('verde',MINT),('mel',GOLD)]:s(n,b(0,0,99,101,12,cor)+label('100',50,66,45,NAVY,95),99,102)
for i in range(6):put('verde',416+i*110,435,1,at(U,.23*i),K,'fruta-'+str(i))
texto('cem','100 g',465,588,at(T,1.04),U,204,57)
seq=[U,'setecentos oitocentos','oitocentos','novecentos','mil mais quatro','mais quatro espaços']
for i in range(4):
 put('mel',1076+i*110,435,1,seq[i+1],K,'novo-'+str(i))
 snd(seq[i+1],'madeira',.102)
for i in range(5):texto('total-'+str(i),str(600+i*100)+' g',960,631,at(U,1.04) if i==0 else seq[i],seq[i+1],300,65)
texto('ja-ocupado','600 g',737,613,seq[-1],K,296,65,MINT)
texto('resposta','400 g',1294,613,'cabem mais',K,296,65,GOLD)
s('mil',rect(7,7,967,115,21,'#9ae6d6')+label('1000 g',493,89,73,NAVY,320),982,131)
put('mil',474,363,1,'mil mais mil',M,'um-mil')
put('mil',474,518,1,'mais mil dois',M,'dois-mil')
texto('limite-dois','2 kg',960,206,K,'dois mil gramas')
texto('dois-quilos','2 kg = 2000 g',960,206,'dois mil gramas',M,652,75)
gest(B,'troque tudo','apresentar',2.56,alvo='dois-mil')

def peso(v):
 a=arc('M27 16C27 -1 45 -1 45 16',NAVY,5)
 return a+ob('M14 14H58L69 57H3Z' if v==100 else 'M22 14H50L62 57H10Z','#7d8aa3' if v==100 else '#a7b3c8',3)
def tela(k,ja):
 a=rect(8,8,1136,536,26,'#fff9f0',4)+rect(38,21,1070,165,27,WHITE,3)
 a+=arc('M96 110H1056',NAVY,4)
 for i in range(21):
  x=96+48*i
  a+=arc(f'M{x} 110v'+('-37' if i%2==0 else '-21'),NAVY,4)
  if i%2==0:a+=label(str(k*1000-1000+50*i),x,145,28,NAVY,83)
 a+=b(137,476,415,46,14,'#46536e')+rect(96,451,500,36,12,'#7d8aa3',4)
 a+=rect(129,338,412,110,10,'#f5daab',4)+rect(328,401,197,39,10,WHITE,3)+label('aguenta '+str(k)+' kg',428,429,25,NAVY,178)
 return a+ob('M156 428 Q140 379 181 362 L166 338Q200 350 228 338L216 362Q258 376 244 428Z','#d9a066',4)+label(str(ja)+' g',199,412,23,NAVY,81)
def cartas(pergunta,op):
 a=label(pergunta,250,50,36,NAVY,493)
 for i,n in enumerate(op):a+=g(rect(5,90,145,110,24,WHITE,4)+label(str(n),78,163,52,NAVY,132),172*i,0)
 return a
def opcoes():
 a=label('Complete até a linha',250,48,36,NAVY,478)
 for j,n in enumerate([100,50]):a+=g(rect(5,91,198,211,21,WHITE,3)+g(peso(n),44,125,1.64)+label(str(n)+' g',102,287,41,NAVY,174),240*j,0)
 return a
for k,ja in [(6,5650),(2,1700)]:
 s('tela-'+str(k),tela(k,ja),1152,552)
 s('conversao-'+str(k),cartas(str(k)+' kg = ? g',[10*k,100*k,1000*k]),502,213)
s('opcoes',opcoes(),504,319)
s('quanto',cartas('Quanto você acrescentou?',[350,450,650]),502,213)
s('linha-limite',b(2,0,8,98,3,RED),12,100)
s('centena',peso(100)+b(7,35,58,19,6,WHITE)+label('100 g',36,51,18,NAVY,53),72,62)
s('metade',peso(50)+b(11,35,50,19,6,WHITE)+label('50 g',36,51,18,NAVY,45),72,62)
s('caixa-acesa',b(2,2,267,136,19,'#fff4b5')+arc('M4 4H266V137H4Z',GOLD,4),272,142)
s('seta',p('M9 4H18V26H27L14 51L0 26H9Z',NAVY),28,52)
def foco(id,x,y,w,h,t,u):
 s(id,borda(w,h),w,h)
 put(id,384+x,264+y,1,t,u,seca=True)
def toca(id,x,y,t,u):
 add('detetive-dedo',384+x-52,264+y-5,1,t,u,id,frente=True,seca=True)
put('tela-6',384,264,1,M,O,seca=True)
put('tela-2',384,264,1,O,None,seca=True)
shot('tela-6',1.44,960,540,M,O,'detalhe')
put('conversao-6',997,469,1,M,F,seca=True)
put('conversao-2',997,469,1,O,None,seca=True)
foco('botoes',603,274,535,160,'mil e toque no cartão',F)
put('opcoes',997,464,1,F,C,seca=True)
put('linha-limite',1434,282,1,F,O)
put('caixa-acesa',647,524,1,F,C)
put('quanto',997,469,1,C,O,seca=True)
# Escala do jogo: cada intervalo de 50 g mede 48 unidades.
passos=[('ele vai para',0,5750),('que está na caixa',.42,5650),(X,.91,5750),(X,1.89,5850),(X,2.88,5950),('se passar',.21,6050),('o peso volta',.42,5950),('um mais leve',.34,6000)]
pontos=[at(t,off) for t,off,v in passos]
def px(v):return 480+(v-5000)*.96
put('seta',px(5650)-14,324,1,M,O,mover=[move(at(t,off),px(v)-14,324,.34)for t,off,v in passos])
for i,v in enumerate([5650]+[z[2] for z in passos]+[1700]):
 nm='ponteiro-'+str(v)
 s(nm,b(0,0,156,45,14,RED if v>6000 else DARK if v==6000 else NAVY)+label(str(v)+' g',78,34,31,WHITE,143),156,46)
 x=px(v) if v>2000 else px(5700)
 put(nm,min(x-78,1356),279,1,([M]+pontos+[O])[i],(pontos+[O,None])[i],'leitura-'+str(i),seca=True)
toca('p-um',715,377,'toque no peso de cem',at('ele vai para',.23))
put('centena',660,599,1,pontos[0],pontos[1],'exemplo',seca=True)
toca('p-tirar',313,369,'toque no peso que',at('que está na caixa',.64))
for i in range(3):
 t=passos[i+2][1]
 toca('p-cem-'+str(i),715,377,at(X,t-.44),at(X,t+.21))
 put('centena',660+64*i,599,1,pontos[i+2],O,'dentro-'+str(i),seca=True)
toca('tentativa',715,377,'se passar',at('se passar',.6))
put('centena',852,599,1,pontos[5],pontos[6],'passou',seca=True)
toca('leve',955,373,'experimente um',at('um mais leve',.64))
put('metade',852,599,1,pontos[7],O,'cinquenta',seca=True)
foco('pesos-novos',265,320,282,84,N,at('toque no cartão',0,2))
foco('escolha',601,271,537,170,at('toque no cartão',0,2),O)
shot('tela-2',1.41,960,540,O,None,'detalhe')
foco('saco',137,314,127,130,'já tem mil e setecentos','qual é o primeiro')
foco('comece',612,199,510,76,'troque os quilos',None)
finish('aplicar',[('bike','A cesta aguenta um quilo.'),('frutas','Frutas de seiscentos gramas.'),('novo-3','Quatro espaços completam mil.'),('dois-mil','Duas barras para dois quilos.'),('tela-6','A caixa com o saco e os cartões.'),('p-tirar','O toque no peso de dentro desfaz.'),('passou','O ponteiro passa da linha e o peso volta.'),('pesos-novos','Somar só os pesos colocados.'),('tela-2','A segunda caixa começa com outra quantidade.')])
