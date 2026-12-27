"""Detetives dos números e das formas. Semanas, meses e intervalos de tempo."""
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
def s(n,a,w=120,h=120):save('detetive-tempo-'+n,a,w,h)
def put(n,x,y,k,de,ate,key=None,**opts):add('detetive-tempo-'+n,x,y,k,de,ate,key or n,**opts)
def finish(parte,events):
 c.r['situacoes']=[dict(acao=t,ilustracao=k) for k,t in events]
 salvar_json(DEST/f'video-17-{parte}.json',c.r)

def inicia(atores):
 c.r=start(atores)
 return c.r


from math import pi,sin,cos
def polar(x,y,r,i,n=12):
 a=2*pi*i/n
 return round(x+r*sin(a),2),round(y-r*cos(a),2)
def face():
 a=ring(300,300,290,'#ffc268',8)+ring(300,300,263,WHITE,5)
 for j in range(60):
  x,y=polar(300,300,249,j,60)
  a+=d(x,y,6 if j%5==0 else 2,NAVY)
 for i in range(1,13):
  x,y=polar(300,300,213,i)
  a+=label(str(i),x,y+19,55,NAVY,84)
 return a
def agulha(minuto,grande):
 x,y=polar(300,300,179 if grande else 123,minuto,60)
 return arc(f'M0 0L{x-300} {y-300}',RED if grande else NAVY,13 if grande else 19)+ring(0,0,10,GOLD,5)
s('face',face(),600,600)
s('grande',agulha(45,True),2,2)
s('curto',agulha(13.75,False),2,2)
s('doze',agulha(0,True),2,2)
s('tres',agulha(15,False),2,2)
s('tv',rect(176,349,240,37,12,BLUE)+rect(257,263,85,100,7,NAVY)+rect(9,11,576,323,32,'#338bd9')+rect(25,27,544,271,21,SKY)+cloud(49,56)+cloud(345,78,1.25)+p('M31 227Q120 135 252 222 Q410 165 563 223 V277Q563 292 548 292H47Q31 292 31 277Z',MINT)+tree(390,107,.89)+flower(87,234,.77)+d(531,316,9,GOLD),596,399)
s('passaro',g(c.bird(0,0),8,5),113,92)
def texto(n,txt,x,y,t,u,w=320,k=71,cor=CREAM,**opts):
 s(n,rect(6,6,w-12,96,21,cor)+label(txt,w/2,78,k,NAVY,w-33),w,110)
 put(n,x-w/2,y,1,t,u,**opts)
def moldura(w,h,cor=BLUE):return arc(f'M7 7H{w-7}V{h-7}H7Z',cor,9)
def giro(t,x,y,ang,dur):return dict(move(t,x,y,dur),graus=ang)
def tocar(k,x,y,t,u):
 add('detetive-dedo',x-52,y-5,1,t,u,k,frente=True,seca=True)
A='o desenho favorito';Q='quantos minutos de';P=at('primeiro eu',.34);I='ele sai do';T='veja a linha';J='o ponteiro grande vai';E='uma volta inteira';M='faça junto';U='aponte o dedo';L='um quarto de volta passaram'

r=inicia([act(H,229,147,1.14),act(D,1616,209,1.11,A)])
r['tratamentoVoz']=dict(sha256='6d8c2517263dc14b8c1c4b63dbfd1a0e3fed08ee915689ea5913bc4259a481b5',tempos=[[0,0],[.21,.09],[.68,.71],[1.17,1.17],[13.01,13],[13.64,13.57],[14.1,14.1],[16.98,17.18],[17.51,17.56],[17.82,17.82],[41.19,41.2],[41.74,41.26],[41.84,41.84],[52.89,53.17],[53.3,53.33],[53.77,53.73],[54.15,54.13],[54.83,54.83]])
put('tv',454,288,.86,A,P)
put('passaro',522,414,1,A,P,mover=[move('começa às',744,397,3.31,76)])
put('face',1031,272,.64,'começa às',P,'mostrador')
for n in ['curto','grande']:put(n,1223,464,.64,'começa às',P,'inicio-'+n,seca=True)
texto('hora','2h45',1223,671,'começa às',P)
texto('duracao','30 min',702,671,'são trinta',P)
gest(H,Q,'escuta',6.51,junto=True)
gest(D,Q,'pensar',6.51,junto=True)
def relogio(de,ate,chave,transicao):
 put('face',497,219,1,de,ate,'face-'+chave,seca=True)
 for n,a in [('grande',90),('curto',7.5)]:
  put(n,797,519,1,de,ate,n+'-'+chave,seca=True,mover=[giro(transicao,797,519,a*(2 if chave=='fim' else 1),1.35)] if chave=='inicio' else [giro(de,797,519,a,.05),giro(transicao,797,519,a*2,1.35)])
 shot('face-'+chave,1.46,960,521,de,ate,'detalhe')
relogio(P,T,'inicio',at(I,.92))
texto('partida','2h45',1280,364,P,at(I,2.27),299)
texto('cheia','3h',1280,364,at(I,2.27),T,299)
texto('quinze','15 min',1280,553,'doze passaram quinze',T,316,67,GOLD)
s('linha',rect(8,9,1101,505,25,WHITE)+arc('M111 292H1002 M111 277V312 M559 277V312 M1002 277V312',NAVY,7)+''.join(label(txt,xx,384,60,NAVY,182) for xx,txt in zip([111,559,1002],['2h45','3h','3h15'])),1120,531)
put('linha',405,230,1,T,J)
shot('linha',1.44,960,497,T,J,'detalhe')
texto('trinta','30 min',960,256,'dos trinta',J)
for i,t in enumerate(['quinze já','sobram quinze']):texto('bloco-'+str(i),'15 min',740+443*i,387,t,J,425,67,[GOLD,'#ff8fba'][i])
relogio(J,E,'fim',at(J,1.48))
texto('tres-horas','3h',1280,364,J,at(J,2.83),299)
texto('termina','3h15',1280,364,at(J,2.83),E,299)
texto('mais-quinze','15 min',1280,553,'são mais quinze',E,316,67,'#ff8fba')
put('face',710,186,1,E,None,'participar',seca=True)
s('quarto',arc('M20 12A274 274 0 0 1 294 286',MINT,18),310,300)
s('inteira',''.join(arc(f'M{polar(300,300,274,i)[0]} {polar(300,300,274,i)[1]} A274 274 0 0 1 {polar(300,300,274,i+1)[0]} {polar(300,300,274,i+1)[1]}',MINT,15) for i in range(12)),600,600)
put('doze',1010,486,1,E,'em quinze minutos','volta-grande',seca=True,mover=[giro(at(E,.13),1010,486,360,3.34)])
put('inteira',710,186,1,E,'em quinze minutos')
put('doze',1010,486,1,'em quinze minutos',M,'quarto-grande',seca=True,mover=[giro(at('em quinze minutos',.14),1010,486,90,2.12)])
put('quarto',990,200,1,'em quinze minutos',M,'modelo')
texto('hora-inteira','60 min',1010,803,E,'em quinze minutos')
texto('um-quarto','15 min',1010,803,'em quinze minutos',M)
def durante(t):return at('uma curva até o três',t,fim=True)
def ponteiro(i):return polar(1010,486,267,i,32)
for i in range(9):
 x,y=ponteiro(i)
 k='trilha-'+str(i)
 t=durante(.27+.39*i)
 if i==0:s('ponto',d(11,11,10,MINT),22,22)
 put('ponto',x-11,y-11,1,t,None,k,junto=True)
 if i<8:r['gestos'].append(dict(ator=D,em=t,pose='apresentar',alvo=k,junto=True))
 else:gest(D,t,'apresentar',1.25,alvo=k,junto=True)
put('doze',1010,486,1,M,None,'minutos',seca=True,mover=[giro(durante(.25),1010,486,90,3.15)],junto=True)
put('tres',1010,486,1,M,None,'horas',seca=True,mover=[giro(durante(.25),1010,486,7.5,3.15)],junto=True)
add('detetive-dedo',958,214,1,U,L,'dedo-do-dede',mover=[move(durante(.27+.39*i),ponteiro(i+1)[0]-52,ponteiro(i+1)[1]-5,.37)for i in range(8)],junto=True,frente=True)
gest(H,U,'escuta',7.86,junto=True)
texto('confirmou','15 min',1010,803,L,None)
finish('ideia',[('tv','O passarinho atravessa a tela.'),('partida','A sessão começa às duas e quarenta e cinco.'),('cheia','O ponteiro vai do nove ao doze.'),('bloco-1','Distinguir os dois intervalos de quinze.'),('termina','O desenho termina às três e quinze.'),('dedo-do-dede','Acompanhar o dedo do doze ao três.')])
dias=['domingo','segunda','terça','quarta','quinta','sexta','sábado']
meses=['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro']
def pin():
 return ob('M34 6C1 5 -8 47 21 60L34 81L47 60C77 47 67 5 34 6Z',RED,5)+d(34,32,13,WHITE)
s('pino',pin(),70,87)
def dia(i):return polar(960,505,286,i,7)
def rota(i):
 x,y=polar(960,505,141,i,7)
 return x-27,y-30
def roda():
 a=ring(530,363,235,'#fff0c9')+ring(530,363,159,WHITE,4)
 for i,nome in enumerate(dias):
  x,y=dia(i)
  a+=g(rect(6,6,242,84,35,'#d4ecff' if 0<i<6 else '#ffd6df')+label(nome,127,60,48,NAVY,217),x-557,y-190)
 return a
s('roda',roda(),1060,731)
def cartao(m,x,y,cor):
 return g(rect(7,8,244,155,20,WHITE,5)+b(8,10,241,59,15,cor)+label(m,129,52,40,NAVY,225)+arc('M60 3V21M198 3V21',NAVY,9),x,y)
s('agenda',''.join(cartao(m,286*(i%4),200*(i//4),SKY)for i,m in enumerate(meses)),1120,580)
s('hoje',cartao('abril',0,0,GOLD)+label('30',129,142,84,NAVY,188),260,175)
s('depois',cartao('maio',0,0,MINT)+label('1º',129,142,84,NAVY,188),260,175)
A='agora vamos';Q='em que dia';P=at('o dedé começa',.35);J='na hora de marcar';L='quando um mês';M='vamos voltar';C='segunda vamos juntos';F='domingo segunda'
r=inicia([act(H,229,147,1.14),act(D,1650,205,1.11,A)])
r['tratamentoVoz']=dict(sha256='eaa8bc6ab26d1ae95bb4ecafeab08a3a5c357e7638f134b9846f70729624c1f2',tempos=[[0,0],[3.55,3.53],[4.54,3.99],[4.59,4.29],[4.62,4.41],[4.82,4.83],[4.98,4.98],[6.83,6.8],[7.03,7.2],[7.14,8.08],[7.18,8.24],[7.22,8.36],[7.51,8.65],[7.55,8.77],[8.83,8.83],[57.26,57.25],[57.78,57.83],[58.76,58.76],[59.23,59.57],[59.91,59.96],[60.55,60.55]])
intro(A)
put('roda',430,142,1,A,J,'semana')
seq=['amanhã é quarta']+[at('olhe a volta',.23+.81*j)for j in range(6)]+['quarta o passeio']
put('pino',*rota(2),.79,'hoje é terça',J,'parque',mover=[move(t,*rota((3+i)%7),.53) for i,t in enumerate(seq)])
s('parque',tree(22,4,.87)+g(c.bird(0,0),93,60,.91)+b(5,144,204,13,6,MINT),214,158)
put('parque',852,369,1,'vai ao parque',P,'arvore')
texto('oito-dias','8 dias',944,532,'daqui a oito',P,216,52,GOLD)
gest(H,Q,'escuta',4.35,junto=True)
gest(D,Q,'pensar',4.22,junto=True)
shot('semana',1.24,960,502,P,J,'detalhe')
for i,(t,u) in enumerate(zip([P]+seq,seq+[J])):
 texto('passo-'+str(i),str(i),960,449,t,u,112,71,WHITE if i<7 else GOLD,seca=True)
put('agenda',397,215,1,J,L,seca=True)
shot('agenda',1.41,960,501,J,L,'detalhe')
for i in range(12):
 n=30 if i in [3,5,8,10] else 28 if i==1 else 31
 t={3:'abril junho',5:'junho',8:'setembro',10:'novembro',1:'fevereiro tem'}.get(i,'os outros têm')
 nome='mes-'+str(i)
 s(nome,b(3,2,222,76,17,{30:GOLD,28:'#ffadbc',31:'#97e3c7'}[n])+label(str(n) if n!=28 else '28 ou 29',114,59,54,NAVY,210),229,83)
 put(nome,412+286*(i%4),290+200*(i//4),1,t,L)
put('hoje',484,343,1.51,L,M)
s('flecha',arc('M5 56H127M84 16L127 56L84 96',DARK,17),147,112)
put('flecha',889,422,1,'o outro começa',M)
put('depois',1058,343,1.51,'no dia primeiro',M)
gest(H,'depois de trinta','apresentar',1.43,alvo='hoje')
put('roda',430,142,1,M,None,'volta')
recita=[F,'segunda terça','terça quarta','quarta quinta','quinta sexta','sexta e sábado','sábado depois','volta o domingo']
put('pino',*rota(0),.79,M,None,'recitar',mover=[move(at(C,.16),*rota(1),.43),move('vamos juntos',*rota(0),.51)]+[move(t,*rota(i%7),.35)for i,t in enumerate(recita)if i])
gest(H,'qual é o dia','escuta',4.46,junto=True)
gest(D,'qual é o dia','pensar',4.22,junto=True)
finish('ideia-1',[('parque','Oito dias até o passeio.'),('passo-7','Sete passos voltam à terça.'),('passo-8','O oitavo leva à quarta.'),('agenda','Meses agrupados pelo número de dias.'),('depois','Primeiro de maio.'),('recitar','Nomear os dias seguindo o pino.')])
VINHO='#a01b51';ROSA='#f477ac';GELO='#fff5f9'
A='a debinha está';B1='hoje é dia';Q='quantos dias faltam';P='vamos andar';I='faltam três';J='agora é a sua';K='agora a festa';M='no desafio da semana';T='a debinha tem';Y='no último desafio';O='a festa é quatro';X='dia vinte e nove'
r=inicia([act(H,229,147,1.14),act(B,1640,204,1.12,A)])
r['tratamentoVoz']=dict(sha256='9b2586a5d015cc2c32535300d70ef54d9111637eb6066ba78f59ec82a77681f5',tempos=[[0,0],[2.88,2.88],[3.51,3.51],[5.7,5.82],[6.15,6.12],[8.77,8.77],[9.07,9.32],[9.14,9.97],[10.07,10.07],[11.82,11.82],[12.05,12.05],[15.25,15.25],[15.64,15.87],[15.72,16.34],[16.4,16.4],[17.16,17.16],[17.53,17.57],[17.86,17.86],[119.44,119.42],[119.68,119.72],[120.83,120.75],[121.06,121.06]])
r['dialogos']=[dict(ator=B,fala='Oba, o meu aniversário está chegando!',tomada='fala-debinha-exp-mat-17',retiming=[[0,0],[.81,.07],[.92,.85],[.95,.94],[1.13,1.13],[1.32,1.99],[2.64,2.02],[2.68,2.27],[2.84,3.1],[3.36,3.36]])]
def bolo():
 return rect(7,47,113,57,7,'#ff9aac',5)+b(8,47,111,20,6,WHITE)+rect(2,96,124,15,7,SKY,3)+b(58,22,12,30,3,BLUE)+p('M65 1Q90 25 63 25Q42 25 65 1Z',ORANGE)+''.join(d(23+20*i,75,6,WHITE)for i in range(5))
s('bolo',bolo(),130,118)
put('face',775,215,.62,None,A,'retomar')
put('tres',961,401,.62,None,A,'horas')
put('doze',961,401,.62,None,A,'minutos')
texto('inicio','3h',961,622,None,A,212)
s('folha',rect(8,10,1074,411,27,CREAM)+''.join(g(rect(8,12,206,205,24,WHITE)+label(str(i+5),111,147,100,NAVY,172),36+262*i,156)for i in range(4)),1090,438)
put('folha',412,295,1,A,J,'festa')
put('bolo',1365,339,.79,'no dia oito',J)
gest(B,'no dia oito','apresentar',1.42,alvo='bolo')
gest(H,Q,'escuta',3.42,junto=True)
gest(B,Q,'pensar',3.42,junto=True)
def arco(i):
 return arc('M9 107Q130 -59 246 107L237 65M246 107L203 92',DARK,9)+ring(126,37,32,GOLD,4)+label(str(i+1),126,57,51,NAVY,58)
passos=['seis sete','sete oito','oito três movimentos']
for i,t in enumerate(passos):
 s('salto-'+str(i),arco(i),258,119)
 put('salto-'+str(i),554+262*i,322,1,t,J)
put('pino',517,638,.94,B1,J,'salta',mover=[move(t,779+262*i,638,.49,62) for i,t in enumerate(passos)])
shot('festa',1.45,957,507,at(P,.31),I,'detalhe')
s('cinza',rect(8,12,206,205,24,'#d2dcea')+label('5',111,147,100,NAVY,172),224,228)
put('cinza',448,451,1,'a casa de hoje',J)
gest(B,I,'comemorar',2.17)
texto('resposta','3 dias',961,760,I,J)
def dedo(k,x,y,t,u):tocar(k,384+x,264+y,t,u)
def realce(k,x,y,w,h,t,u,cor=BLUE):
 s(k,moldura(w,h,cor),w,h)
 put(k,384+x,264+y,1,t,u,seca=True)
def botao(txt,x,y,w,h,k,cor=WHITE,ink=NAVY):
 return g(rect(6,6,w-12,h-12,19,cor,4)+label(txt,w/2,h/2+k*.34,k,ink,w-25),x,y)
def painel():return rect(6,6,1140,538,26,GELO,4)
def palco(n,de,ate,k=1.48):
 put(n,384,264,1,de,ate,seca=True)
 shot(n,k,960,543,de,ate,'detalhe')
def hora(i):
 m=585+15*i
 a,b=polar(0,0,22,m/60);x,y=polar(0,0,31,m,60)
 return g(ring(0,0,36,WHITE,4)+arc(f'M0 0L{a} {b} M0 0L{x} {y}',NAVY,5)+label(f'{m//60}h'+(str(m%60)if m%60 else ''),0,191,32,NAVY,134),86+163*i,69)
s('sessao',painel()+''.join(hora(i) for i in range(7))+''.join(b(89+163*i,119,157,59,12,'#eedee9')for i in range(6))+b(246,81,8,133,4,GOLD)+botao('+15 min',58,305,249,107,42,VINHO,WHITE)+botao('minutos',342,302,235,61,28),1152,552)
palco('sessao',J,K)
s('bola',ring(32,32,26,GOLD,4),64,64)
tempos=[at('toque em mais quinze',1.47)]+[at('continue tocando',.28+.61*i) for i in range(5)]
put('bola',438,380,1,J,K,'anda',frente=True,mover=[move(t,601+163*i,380,.28)for i,t in enumerate(tempos)])
for i,t in enumerate(tempos):
 nm='mais-'+str(i)
 s(nm,b(0,0,156,58,10,GOLD if i==0 else ROSA)+label('15',78,43,41,NAVY,136),157,59)
 put(nm,473+163*i,383,1,t,K,seca=True)
 dedo('toque-'+str(i),168,339,at(t['fala'],t['offset']-(1.07 if i==0 else .25)),at(t['fala'],t['offset']+.18))
for i,t in enumerate([J]+tempos):
 texto('contador-'+str(i),str(15*i),843,629,t,(tempos+[K])[i],235,61,WHITE,seca=True)
def opcoes(n,txt,vs,w=149):
 a=label(txt,254,43,38,NAVY,497)
 for i,v in enumerate(vs):a+=botao(str(v),15+(w+16)*i,71,w,100,56)
 s(n,a,540,177)
opcoes('tempo-depois','Minutos depois das 10h?',[15,75,90])
put('tempo-depois',1002,544,1,tempos[-1],K)
realce('rosa',243,106,839,87,'some só os trechos','e toque no resultado')
def cel(n):return (n+5)%7*82+30,(n+5)//7*72+62
def grade():
 a=painel()+''.join(botao(v[:3],26+i*82,12,80,47,27,VINHO,WHITE)for i,v in enumerate(dias))
 for i in range(1,32):
  x,y=cel(i)
  a+=b(x,y,76,65,12,GOLD if i==3 else SKY if i==12 else WHITE)+label(str(i),x+24,y+35,32,NAVY,42)
 x,y=cel(12)
 return a+g(bolo(),x+5,y+31,.28)+label('hoje',cel(3)[0]+28,cel(3)[1]+58,22,VINHO,48)
s('calendario',grade(),1152,552)
palco('calendario',K,M)
s('um-dia',botao('+1 dia',0,0,281,108,52,VINHO,WHITE),284,112)
avancos=[at('toque em mais um dia',1.1)]+[at('continue até o bolo',-1.16+i*.44)for i in range(8)]
put('um-dia',1051,332,1,K,M)
for i,t in enumerate(avancos):
 x,y=cel(4+i)
 nm='andou-'+str(i)
 s(nm,ring(19,19,16,'#ffbd64',2)+label(str(i+1),19,29,29,NAVY,28),39,39)
 put(nm,384+x+39,264+y+28,1,t,M,seca=True)
 dedo('dia-'+str(i),799,107,at(t['fala'],t['offset']-(.96 if i==0 else .118)),at(t['fala'],t['offset']+.08))
for i,t in enumerate([K]+avancos):
 x,y=cel(3+i)
 put('pino',384+x+45,264+y-2,.37,t,(avancos+[M])[i],'pino-'+str(i),seca=True)
opcoes('quantos','Quantos dias?',[9,10],194)
put('quantos',1035,500,1,avancos[-1],M)

def grupos(n,nomes,topo):
 a=rect(8,7,1136,535,28,WHITE)
 for i,txt in enumerate(nomes):
  x=21+i*374
  a+=b(x,148,358,211,22,'#eff6ff')+label(txt,x+179,202,42,NAVY,329)
 a+=botao('Conferir',478,395,470,123,54,DARK,WHITE)+botao('?',211,401,102,109,61,GOLD)+g(rect(6,6,92,95,19,RED)+arc('M23 47A29 29 0 1 1 36 75M18 28L23 48L44 41',WHITE,7),333,400)
 s(n,a,1152,552)
 palco(n,topo[0],topo[1])
def item(n,txt,x,w,t,u,alvo=None):
 s(n,botao(txt,0,0,w,84,38),w+2,87)
 put(n,x+384,303,1,t,u,seca=True,**(dict(mover=[move(alvo[0],384+alvo[1],505,.61,45)]) if alvo else {}))
grupos('dias',['sexta','sábado','domingo'],[M,T])
for i,v in enumerate([8,7,9]):
 item('daqui-'+str(v),f'daqui a {v} dias',176+269*i,253,M,T,('toque na sexta',72) if v==7 else None)
dedo('escolher-sete',560,74,'toque no cartão que','a semana dá')
dedo('na-sexta',199,200,at('toque na sexta',-.38),at('toque na sexta',.43))
realce('confira',461,379,496,154,'quando colocar',T)
s('antes',painel()+''.join(botao(txt,19+223*i,184,216,113,38,SKY if i==2 else WHITE)for i,txt in enumerate(['anteontem','ontem','hoje','amanhã','depois de amanhã']))+label('domingo',125,361,44,NAVY,210),1152,552)
palco('antes',T,Y)
put('pino',472,345,1,'anteontem foi domingo',Y,'semana-nova',mover=[move(at('avance dois dias',i*.81),695+223*i,345,.51,40)for i in range(2)]+[move(at('mais dois passos',i*.73),1141+223*i,345,.49,40)for i in range(2)])
s('semana-opcoes',''.join(botao(txt,313*i,3,296,111,54)for i,txt in enumerate(['terça','quarta','quinta'])),937,120)
put('semana-opcoes',487,661,1,'escolha o dia',Y)
grupos('meses',['30 dias','31 dias','28 ou 29 dias'],[Y,O])
for i,m in enumerate(['abril','janeiro','fevereiro','junho','dezembro']):
 item('mes-'+m,m,34+i*217,211,Y,O,('no grupo com',89) if i==0 else None)
dedo('abril',123,73,'toque no mês','e depois no grupo')
dedo('trinta',184,198,'e depois no grupo','número de dias')
realce('conferir-meses',459,379,501,155,at('toque em conferir',0,2),O)
s('marco',rect(9,9,1106,462,25,CREAM)+label('março',563,85,65,NAVY,305)+''.join(botao(n,31+i*214,201,197,161,78,WHITE if i!=4 else GOLD)for i,n in enumerate(['28','29','30','31','?'])),1126,486)
put('marco',399,216,1,O,None)
shot('marco',1.41,960,519,O,None,'detalhe')
put('pino',488,323,1,'vinte e oito de março',None,'inicio-marco',mover=[move(at(X,.15),702,323,.64,58),move('complete os quatro',916,323,.64,58),move(at('complete os quatro',.8),1130,323,.64,58),move('começa outro mês',1344,323,.64,58)])
s('datas',''.join(botao(txt,351*i,4,331,110,48)for i,txt in enumerate(['31 de março','32 de março','1º de abril'])),1046,124)
put('datas',432,724,1,'lembre que',None)
finish('aplicar',[('festa','O aniversário da Debinha cai no oito.'),('salta','Três saltos desde o cinco.'),('sessao','A sessão dura noventa minutos.'),('rosa','Depois das dez.'),('calendario','Andar do dia três até a festa.'),('na-sexta','Uma semana volta à sexta.'),('antes','Separar as histórias dos irmãos.'),('abril','Levar cada mês ao grupo dele.'),('marco','Começar a contar no dia vinte e nove.')])
