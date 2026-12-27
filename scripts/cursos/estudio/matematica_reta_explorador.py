"""Detetives dos números e das formas. A reta dos números e a conta de cabeça."""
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
def s(n,a,w=120,h=120):save('detetive-reta-'+n,a,w,h)
def put(n,x,y,k,de,ate,key=None,**opts):add('detetive-reta-'+n,x,y,k,de,ate,key or n,**opts)
def finish(parte,events):
 c.r['situacoes']=[dict(acao=t,ilustracao=k) for k,t in events]
 salvar_json(DEST/f'video-20-{parte}.json',c.r)

def inicia(atores):
 c.r=start(atores)
 return c.r


def texto(n,txt,x,y,t,u,w=320,k=71,cor=CREAM,**opts):
 s(n,rect(6,6,w-12,96,21,cor)+label(txt,w/2,78,k,NAVY,w-33),w,110)
 put(n,x-w/2,y,1,t,u,**opts)
def foco(k,x,y,w,h,t,u,cor=BLUE,**opts):
 s(k,arc(f'M7 7H{w-7}V{h-7}H7Z',cor,11),w,h)
 put(k,x,y,1,t,u,**opts)
def toque(k,x,y,t,u):
 add('detetive-dedo',x-52,y-5,1,t,u,k,frente=True,seca=True)
def pino(cor=BLUE):
 return ob('M44 111L14 64A37 37 0 1 1 74 64Z',cor,5)+ring(44,43,16,WHITE,4)
s('pino',pino(),88,118)
def bandeira():
 return arc('M12 189V10',NAVY,10)+ob('M12 12H141L112 50L141 88H12Z',GOLD,7)+ring(12,10,6,WHITE,4)
s('bandeira',bandeira(),150,197)
def pista(inicio,fim,passo,marca,z=990):
 a=arc(f'M10 47H{z+143}l-22 -20M{z+143} 47l-22 20',NAVY,8)
 for j in range(inicio,fim+1,passo):
  x=68+z*(j-inicio)/(fim-inicio)
  l=31 if (j-inicio)%marca==0 else 14
  a+=arc(f'M{x} {47-l}v{2*l}',NAVY,6 if l>20 else 4)
  if l>20:a+=label(str(j),x,135,56,NAVY,144)
 return a
s('reta',pista(0,300,10,100,960),1120,151)
s('praca',rect(6,6,1128,606,41,SKY)+cloud(201,42,1.21)+cloud(655,40,1.38)+d(512,80,52,'#ffda78')+p('M7 269Q97 135 356 199Q480 240 821 186Q1040 171 1133 234V568Q1133 610 1086 610H50Q7 610 7 563Z','#a4e79c')+tree(62,51,1.36)+tree(907,54,1.33)+flower(277,197,.83)+flower(853,186,.96)+b(10,285,1120,274,17,'#fff6df'),1140,620)
def salto(m,alt,cor=BLUE):
 return arc(f'M6 {alt+6}q{m/2} {-2*alt} {m} 0',cor,6 if m<80 else 10)
s('salto',salto(320,129),332,142)
s('passo',salto(32,35,DARK),44,48)
s('voltar',salto(32,35,RED),44,48)
def x(v):return round(458+3.2*v,2)
def desloc(t,v):
 return dict(t,offset=t.get('offset',0)+v) if isinstance(t,dict) else at(t,v)
def saltos(k,tempos,u,y=652,junto=False):
 mov=[]
 for i,t in enumerate(tempos):
  ini=[0,100,200,210,220,230,240][i];fim=[100,200,210,220,230,240,250][i]
  longo=i<2
  mov.append(move(t,x(fim)-28,y-72,.81 if longo else .395,127 if longo else 40))
  put('salto' if longo else 'passo',x(ini)-6,y-(135 if longo else 41),1,t,u,k+'-arco-'+str(i),seca=True,**(dict(junto=True)if junto else {}))
 return mov
s('direita',arc('M13 55H436l-43 -43M437 55l-44 44',DARK,19)+label('+',210,195,104,DARK,105),465,210)
s('esquerda',arc('M436 55H18l43 -43M18 55l43 44',RED,19)+label('−',220,195,104,RED,105),465,210)
def escada():
 return ob('M15 533V443H211V343H407V243H603V143H799V43H995V533Z','#d1f2ff',7)+''.join(label(str(210+10*i),112+196*i,508-100*i,57,NAVY,160)for i in range(5))
s('escada',escada(),1010,554)

A='debinha na praça';Q='que número está';G='vamos voltar ao';R='quando o pino';T='estou no';E='é como uma escada';L='volte ao zero';F=at('dois de cem',.35)
r=inicia([act(H,229,147,1.14),act(B,1662,198,1.11,A)])
r['tratamentoVoz']=dict(sha256='b5b145d3a84c365278dc3ddf270c930203f79a0a1baffa77c82609eae7010727',tempos=[[0,0],[.25,.045],[.39,.39],[5.5,5.3],[5.6,5.6],[7.44,7.3],[8.41,8.41],[8.81,8.68],[9.4,9.4],[19.71,19.71],[19.98,20.38],[20.02,20.56],[20.12,20.87],[20.44,20.89],[21.09,21.1],[21.89,21.89],[37.64,37.64],[38.47,37.93],[38.56,38.56],[69.77,69.79],[70.23,69.83],[70.32,70.17],[70.35,70.24],[70.93,70.93]])
intro(A)
put('praca',380,228,1,A,G)
put('reta',390,605,1,'uma linha reta',E)
put('bandeira',x(250)-10,490,.85,'ali tem',R,'alvo')
gest(H,'aqui está o zero','apresentar',1.48,alvo='reta')
gest(B,'ali tem','apresentar',1.97,alvo='alvo')
m=saltos('ida',[at('primeiro dois',.35),at('primeiro dois',1.64)]+[at('cinco saltos pequenos',.56*i)for i in range(5)],G)
put('pino',430,580,.64,'o pino da debinha',G,'inicio',mover=m)
gest(H,Q,'escuta',4.3,junto=True)
gest(B,Q,'pensar',4.16,junto=True)
shot('reta',1.51,956,534,G,E,'detalhe')
tempos=['cem duzentos','duzentos agora','duzentos e dez duzentos','dez duzentos e vinte','vinte duzentos e trinta','trinta duzentos e quarenta','quarenta duzentos e cinquenta']
tempos=[desloc(t,.36 if i>=3 else .01)for i,t in enumerate(tempos)]
put('pino',430,580,.64,G,R,'conta',mover=saltos('contar',tempos,R))
for i,(t,u,n) in enumerate(zip(tempos,tempos[1:]+[R],[100,200,210,220,230,240,250])):
 texto('valor-'+str(n),str(n),x(n),306,t,u,194,74,GOLD if i==6 else CREAM,seca=True)
put('direita',1031,313,1,R,'para a esquerda o número')
put('esquerda',940,313,1,'para a esquerda o número',T)
put('pino',x(250)-28,580,.64,R,T,'direcoes',seca=True,mover=[move('vai para a direita',x(300)-28,580,1.22,54),move('para a esquerda o número',x(250)-28,580,1.22,54)])
voltas=['esquerda duzentos e quarenta','quarenta duzentos e trinta','trinta duzentos e vinte']
voltas=[desloc(t,.6)for t in voltas]
put('pino',x(250)-28,580,.64,T,E,'recuar',seca=True,mover=[move(t,x(240-i*10)-28,580,.61,51) for i,t in enumerate(voltas)])
for i,(t,u) in enumerate(zip([T]+voltas,voltas+[E])):
 texto('menos-'+str(i),str(250-10*i),x(250-i*10),315,t,u,214,78,CREAM,seca=True)
 if i:put('voltar',x(250-i*10)-6,611,1,t,E,'regresso-'+str(i),seca=True)
texto('tirar','−30',749,314,'quero tirar',E,237,78,'#ffb6aa')
put('escada',455,339,1,E,L)
put('pino',729,610,.64,E,L,'degraus',mover=[move('subir aumenta',925,510,.52,34),move(at('subir aumenta',.57),1121,410,.45,39),move('descer diminui',925,510,.51,40),move(at('descer diminui',.61),729,610,.51,40)])
put('praca',380,228,1,L,None,'volta-praca')
put('reta',390,605,1,L,None,'volta-reta')
put('bandeira',x(250)-10,490,.85,L,None,'chegada')
juntos=[at('pequenos até a bandeira',t,fim=True)for t in (.26,1.5,2.85,3.46,4.07,4.68,5.29)]
mov=saltos('gesto',juntos,None,junto=True)
add('detetive-dedo',406,647,1,'com o dedo',F,'seguir',frente=True,junto=True,mover=[dict(m,x=m['x']-24,y=647)for m in mov])
for i,t in enumerate(juntos):
 k='gesto-arco-'+str(i)
 if i<6:r['gestos'].append(dict(ator=B,em=t,pose='apresentar',alvo=k,junto=True))
 else:gest(B,t,'apresentar',1.38,alvo=k,junto=True)
gest(H,'até a bandeira dois de cem','escuta',6.59,junto=True)
texto('final','250',1177,329,F,None,229,74,GOLD)
finish('ideia',[('praca','Debinha desenha na praça.'),('alvo','Localizar o zero e a bandeira.'),('inicio','Dois saltos grandes e cinco pequenos.'),('conta','Marcar o valor de cada salto.'),('direcoes','A direita aumenta, a esquerda diminui.'),('recuar','Voltar três casas de dez.'),('degraus','Subir e descer um degrau de cada vez.'),('seguir','Fazer o percurso com a Debinha.')])
A='cada número tem';B1='o dedé contou';Q='oitenta fica mais perto de duzentos';I=at('olhe na reta',.31);T='a reta ajuda';Z1=at('por que não dar',-.58);U='agora é a sua vez';L='na outra rodada';M='no desafio';P='agora a pergunta';K=at('um salto de trinta',.36)
r=inicia([act(H,229,147,1.14),act(D,1662,218,1.1,B1,U),act(Z,1654,250,.82,Z1,U)])
r['tratamentoVoz']=dict(sha256='bfa6b21467a3fab0511cc9056feb3f3afd852365ca894820dbda4a59c0901ced',tempos=[[13.13,13.13],[14,13.54],[14.1,14.04],[14.7,14.7],[16.25,16.3],[16.29,16.78],[16.9,16.89],[17.04,17.04],[45.19,45.19],[45.3,45.63],[45.34,46.11],[46.14,46.14],[46.39,46.39],[46.79,46.61],[47.18,47.18],[48.07,48.22],[48.58,48.58],[50.56,50.74],[51.12,51.12],[56.5,56.5],[56.9,57.21],[56.97,57.55],[57.01,57.76],[57.88,57.77],[57.92,57.92],[58.64,58.81],[58.88,58.88],[59.82,59.85],[60.13,60.17],[87.35,87.5],[87.9,87.9],[90.76,90.98],[91.35,91.35]])
r['dialogos']=[dict(ator=Z,fala='Por que não dar dezenove saltinhos de um?',tomada='fala-zappy-exp-mat-20',retiming=[[0,0],[.09,.04],[.26,.33],[.35,.36],[.94,.94],[1.47,1.64],[1.73,1.7],[2.83,2.83]])]
intro(A)
put('reta',390,531,1,A,B1)
put('pino',430,506,.64,A,B1,'lembrar',mover=[move('hoje vamos',1070,506,1.03,152),move('quais ficam',1230,506,1.1,72)])
def botao(x,y,cor):
 return g(ring(0,0,33,cor,4)+''.join(d(x,y,4.5,NAVY) for x in (-9,9)for y in (-9,9)),x,y)
def pote():
 a=ob('M82 62H315V104Q382 121 382 197V446Q382 511 310 511H83Q18 511 18 446V197Q18 121 82 104Z','#d2f5ff',9)
 for i in range(4):
  for j in range(4):
   a+=botao(81+j*79,207+i*79,[RED,SKY,GOLD,MINT][(i+j*(i+1))%4])
 return a+rect(52,17,295,66,21,'#197cbc')+arc('M72 127H325',WHITE,15)+rect(58,244,286,132,28,CREAM)+label('280',201,341,90,NAVY,230)
s('pote',pote(),401,521)
put('pote',769,272,.96,B1,I)
gest(D,'botões e quer','apresentar',1.88,alvo='pote')
texto('duzentos','200',586,462,'perto de duzentos',I,228,71,WHITE)
texto('trezentos','300',1336,462,'ou de trezentos',I,228,71,WHITE)
gest(H,Q,'escuta',6.3,junto=True)
gest(D,'ou de trezentos','pensar',3.55,junto=True)
s('distancia',pista(200,300,10,100,940),1100,153)
put('distancia',420,599,1,I,T)
shot('distancia',1.35,951,536,I,T,'detalhe')
put('pino',1208,560,.72,I,T,'local')
texto('ponto','280',1240,416,I,T,173,65)
s('curto',salto(188,81,DARK),202,100)
s('longo',salto(752,198,ORANGE),767,212)
put('curto',1234,559,1,'até o trezentos',T)
put('longo',482,442,1,'de volta até',T)
texto('vinte','20',1420,422,'faltam vinte',T,145,66,MINT)
texto('oitenta','80',841,300,'são oitenta',T,191,71,GOLD)
foco('perto',1340,678,182,83,'então duzentos',T,DARK)
texto('aproximar','quase 300',935,769,'dá para dizer',T,407,60)
s('conta',pista(40,70,1,5,960),1120,151)
put('conta',390,628,1,T,U)
texto('enunciado','45 + 19',949,207,'quarenta e cinco mais dezenove salto',U,455,70)
s('mais-vinte',salto(640,150),659,164)
put('mais-vinte',612,519,1,'mais vinte chego',U)
put('voltar',1220,634,1,'volto um e chego',U)
put('pino',590,603,.64,'começo no',U,'atalho',mover=[move('mais vinte chego',1230,603,1.23,147),move('volto um e chego',1198,603,.74,46)])
texto('adicionar','+20',845,358,'mais vinte chego',U,216,67,SKY)
texto('um','−1',1109,358,'andei um a mais',U,180,68,'#ffbebf')
texto('chegou','64',1252,791,'ao sessenta e quatro',U,171,71,GOLD)
shot('conta',1.18,954,530,T,Z1,'detalhe')
shot(H,1.04,960,536,Z1,U,'proximo',compor=[dict(ids=[D],ocultar=True,firme=True)])
gest(H,'daria certo','apresentar',2.41)

def controles(p1,p2,y):
 a=''
 for j,(n,sentido) in enumerate([(p1,-1),(p1,1),(p2,-1),(p2,1)]):
  x=256+j*149
  c=BLUE if sentido==-1 else WHITE
  a+=rect(x,y,131,72,19,WHITE if sentido==-1 else BLUE,4).replace(NAVY,BLUE if sentido==1 else '#a9caff')
  a+=label(str(n),x+(83 if sentido<0 else 47),y+51,37,c,70)
  a+=g(arc('M-16 0H16L1 -13M16 0L1 13',c,5),x+(28 if sentido<0 else 101),y+35,sentido)
 return a
def botoes(y):
 return g(b(220,0,96,94,27,GOLD)+label('?',268,70,60,NAVY,64)+b(339,0,96,94,27,RED)+arc('M366 48a22 22 0 1 1 10 21M364 29l3 23 18 -6',WHITE,6)+b(461,0,403,94,25,'#00a87b')+arc('M495 48l16 16 34 -41',WHITE,8)+label('Conferir',692,66,54,WHITE,268),0,y)
def jogo(k,v0,v1,passo,marca,maior,menor,y,t,u,flag=False):
 a=rect(7,7,1086,y+113,30,WHITE,4).replace(NAVY,'#c9d7e7')
 a+=arc('M13 180H1080l-19 -17M1080 180l-19 17',NAVY,6)
 for j in range(v0,v1+1,passo):
  ax=jogoX(j,v0,v1)-410
  grande=(j-v0)%marca==0
  comprimento=19 if grande else 9
  a+=arc(f'M{ax} {180-comprimento}v{comprimento*2}',NAVY,4 if grande else 2)
  if grande:a+=label(str(j),ax,242,34 if flag else 40,NAVY,88)
 a+=controles(maior,menor,y-109)+botoes(y)
 if flag:
  a+=g(bandeira(),724,30,.79)
 s(k,a,1100,y+128)
 put(k,410,247,1,t,u,seca=True)
def jogoX(n,v0,v1):return round(460+1000*(n-v0)/(v1-v0),2)
def jogar(k,passos,v0,v1,t,u,show=True):
 put('pino',jogoX(passos[0][1],v0,v1)-21,374,.48,t,u,k+'-pino',seca=True,mover=[move(a,jogoX(n,v0,v1)-21,374,.31)for a,n in passos[1:]])
 for i,(a,n) in enumerate(passos):
  if show:
   nome=k+'-n-'+str(i)
   s(nome,b(2,2,103,64,17,BLUE)+label(str(n),53,49,44,WHITE,95),107,70)
   put(nome,jogoX(n,v0,v1)-53,270,1,a,passos[i+1][0]if i+1<len(passos)else u,seca=True)
  if i:
   dif=n-passos[i-1][1];idx=(0 if abs(dif)==passos[1][1]-passos[0][1]else 2)+(1 if dif>0 else 0)
   toque(k+'-toque-'+str(i),733+149*idx,247+(389 if show else 443)-62,desloc(a,-.08),desloc(a,.225))
def jogoCamera(k,z,cy,t,u):shot(k,z,960,cy,t,u,'detalhe')
A1='escolha o número mais perto';A2='e escolha o número que';A3='quando aparecer cheguei'
jogo('jogar',0,500,10,100,100,10,389,U,A1)
jogoCamera('jogar',1.52,501,U,A1)
texto('meta','340',960,128,U,A1,198,76)
p1=[(U,0),('seta para a direita o pino',100),('mais dois toques',200),(at('mais dois toques',1.13),300)]
p1+=[(at('toque no dez',.16+.61*i),310+i*10)for i in range(5)]+[(at('volte com a seta',.34),340)]
jogar('reta-um',p1,0,500,U,A1)
toque('conferir',1072,677,'toque em conferir escolha',A1)
def opcoes(k,txt,nums,t,u):
 a=rect(6,6,947,289,38,CREAM)+label(txt,480,91,52,NAVY,847)
 for j,n in enumerate(nums):
  x=480+(j-(len(nums)-1)/2)*286
  a+=rect(x-113,139,226,114,29,WHITE)+label(n,x,222,72,NAVY,196)
 s(k,a,960,305)
 put(k,480,348,1,t,u,seca=True)
opcoes('pergunta','340 está mais perto de…',['300','400'],A1,L)
jogo('bandeira-jogo',0,1000,10,100,100,10,443,L,A2,True)
jogoCamera('bandeira-jogo',1.5,536,L,A2)
p2=[(L,0)]+[(at('na outra rodada',.41+.625*i),100+100*i)for i in range(6)]+[(at('saltos de cem depois',.69+.37*i),610+10*i)for i in range(8)]
jogar('segredo',p2,0,1000,L,A2,False)
s('falta',label('Ainda falta.',150,47,44,NAVY,293),300,58)
put('falta',810,521,1,L,at('quando aparecer',.89),seca=True)
s('aviso',label('Cheguei!',150,47,44,DARK,293),300,58)
put('aviso',810,521,1,at('quando aparecer',.89),A2,seca=True)
s('verde',g(bandeira().replace(GOLD,MINT),0,0,.79)+g(pino(DARK),-11,97,.48),128,166)
put('verde',1134,277,1,at('quando aparecer',.89),A2,seca=True)
toque('conferir-bandeira',1072,733,'toque em conferir e escolha',A2)
opcoes('segredo','Qual é o número da bandeira?',['608','680','860'],A2,M)
jogo('mental',40,70,1,5,20,1,389,M,P)
jogoCamera('mental',1.52,501,M,P)
texto('somar','45 + 19',960,128,M,P,435,76)
jogar('desafio',[(M,45),('avance vinte',65),('volte um toque',64)],40,70,M,P)
toque('conferir-desafio',1072,677,'toque em conferir agora',P)
texto('nova-conta','45 + 29',960,233,P,None,524,91)
s('pulo',salto(746,132)+d(6,139,12,NAVY)+d(752,139,12,NAVY)+g(salto(66,69,RED),680,63),770,158)
put('pulo',558,531,1,'para somar vinte',None)
texto('inicio-conta','45',560,712,'para somar vinte',None,153,70)
texto('tirar-um','−1',1425,497,'antes de voltar',None,141,63,'#ffbda9')
texto('pensar','+ ?',935,377,'qual salto grande',K,219,64,WHITE,seca=True)
texto('salto-trinta','+ 30',935,377,K,None,219,64,GOLD,seca=True)
gest(H,'qual salto grande','escuta',5.91,junto=True)
gest(H,'some trinta','apresentar',2.26,alvo='salto-trinta')
finish('aplicar',[('pote','Uma coleção de botões.'),('curto','Vinte até trezentos.'),('longo','Oitenta até duzentos.'),('atalho','Avançar vinte e voltar um.'),('jogar','Mostrar cada toque e o pino na reta.'),('pergunta','Escolha a centena mais próxima.'),('aviso','A bandeira fica verde.'),('mental','Apontar as setas de vinte e um.'),('nova-conta','O segundo problema pede vinte e nove.'),('salto-trinta','Indicar a compensação e deixar a resposta para a criança.')])
