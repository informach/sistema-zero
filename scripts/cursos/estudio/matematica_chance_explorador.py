"""Detetives dos números e das formas. Vai sair? A chance."""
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
artes={}
def s(n,a,w=120,h=120):
 if n in artes and artes[n]!=(a,w,h):raise ValueError(f'Duas artes diferentes com o mesmo nome: {n}')
 artes[n]=(a,w,h)
 save('detetive-chance-'+n,a,w,h)
def put(n,x,y,k,de,ate,key=None,**opts):add('detetive-chance-'+n,x,y,k,de,ate,key or n,**opts)
def finish(parte,events):
 c.r['situacoes']=[dict(acao=t,ilustracao=k) for k,t in events]
 salvar_json(DEST/f'video-30-{parte}.json',c.r)

def inicia(atores):
 c.r=start(atores)
 return c.r


PINK='#ff7696';TEAL='#39d3b0';YEL='#ffbc32';VIO='#ae92ff';CYAN='#47c9ff'
def faixa(n,txt,x,y,t,u,w=350,k=65,cor=CREAM,**kw):
 s(n,rect(5,5,w-10,92,23,cor,5)+label(txt,w/2,74,k,NAVY,w-26),w,103)
 k=kw.pop('escala',1)
 put(n,x-w*k/2,y,k,t,u,**kw)
def foco(n,x,y,w,h,t,u,cor=BLUE,**kw):
 s(n,arc(f'M6 6H{w-6}V{h-6}H6Z',cor,9),w,h)
 put(n,x,y,1,t,u,**kw)

def toque(k,x,y,t,u):
 add('detetive-dedo',x-52,y-5,1,t,u,k,frente=True,seca=True)
def bot(txt,x,y,w,fill=WHITE,cor=NAVY):
 a=rect(x,y,w,73,18,fill,4)
 if txt=='↶':return a+g(arc('M18 28A22 22 0 1 1 19 51M16 10V31H33',WHITE,6),x,y)
 if txt.startswith('✓'):return a+g(arc('M84 39L97 52L120 22',WHITE,8),x,y)+label('Conferir',x+235,y+51,45,WHITE,197)
 return a+label(txt,x+w/2,y+51,40,cor,w-17)
def controles():
 return bot('?',246,477,78,YEL)+bot('↶',340,477,78,PINK)+bot('✓ Conferir',438,477,398,'#069976',WHITE)


CORES={'Az':'#408bff','Am':'#ffcf27','Vm':'#fc6464','Vd':'#32cf7b'}
def saco():
 return ob('M72 46Q64 20 46 6Q74 18 86 6Q102 20 120 8Q138 20 154 6Q166 18 194 6Q176 20 168 46Z','#c3a5fa',3)+ob('M74 40H166Q228 80 228 152Q228 222 120 222Q12 222 12 152Q12 80 74 40Z','#a67ff0',4)+arc('M83 61Q56 76 47 104M112 58L104 78','#d9bcff',6)+rect(62,34,116,18,9,GOLD,3)+b(45,40,23,9,4,GOLD)+b(172,40,23,9,4,GOLD)+b(35,90,170,115,32,WHITE)
def bola(cor,extra=True):
 return ring(50,50,45,CORES[cor],4)+d(32,25,9,WHITE)+(label(cor,50,72,48,NAVY,67) if extra else '')
s('saco',saco(),240,230)
for cor in CORES:s('bola-'+cor.lower(),bola(cor),100,100)
def bal(cor,x,y,t,u,n,k=1,**kw):put('bola-'+cor.lower(),x-k*50,y-k*50,k,t,u,n,**kw)
def aro(n,x,y,t,u,cor=GOLD,r=65):
 s(n,arc(f'M{r+6} 6A{r} {r} 0 1 1 {r+5} 6Z',cor,11),2*r+12,2*r+12)
 put(n,x-r-6,y-r-6,1,t,u)
def ceu():
 a=rect(9,9,926,646,49,'#bde9ff')+b(17,541,909,98,38,MINT)
 for x,y,k in [(72,98,2.4),(538,101,2.7),(292,64,3.1)]:
  a+=cloud(x,y,k).replace(WHITE,'#5f7197')
 return a+g(tree(0,0),63,306,1.68)+g(tree(0,0),715,372,1.26)+arc('M434 374V347C434 301 497 304 497 347V394',NAVY,19)+ob('M490 361Q529 432 565 544L510 585L438 563Q464 396 490 361Z',RED,8)+arc('M491 399L475 555M502 407L530 544',PINK,9)+ob('M446 493L548 476L554 504L443 521Z',GOLD,6)+arc('M504 587L510 617',NAVY,14)
s('ceu',ceu(),946,668)

A='a debinha pôs';Q='que cor tem';T='vamos conferir as';O='olhe quantas';V='vamos ver o';F='eu tirei';N='é como olhar';L='voltando ao saco';Y=at('três amarelas',vez=2)
r=inicia([act(H,229,147,1.14),act(B,1590,217,1.09,A)])
r['dialogos']=[dict(ator=B,fala='Eu tirei a azul!',tomada='fala-debinha-exp-mat-30',retiming=[[0,0],[.57,.56],[.60,.62],[1.19,.67],[1.38,1.42],[1.68,1.68]])]
r['tratamentoVoz']=dict(sha256='a8b61c7721f8286d0381f361dd20742c11b37cfcbf4e3e657e9d2c4da4089e10',tempos=[[33.49,33.49],[33.60,33.72],[34.33,33.76],[34.56,34.55],[34.60,34.72],[34.86,34.86]])
intro(A)
put('saco',528,104,3.6,A,N)
P=[(840,493),(1070,493),(840,723),(1070,723)]
for i,(x,y) in enumerate(P):
 j=(i+1)%4
 a,bx=P[j]
 mo=[move('misturar bem',a-84,bx-84,.53,64),move(at('misturar bem',.56),x-84,y-84,.57,-32)]
 if i==3:
  mo.extend([move(at('debinha tirou',.29),1272,400,.71,163),move('vou devolver',x-84,y-84,1.13,214)])
 mo.append(move('misturar de novo',a-84,bx-84,.61,52))
 bal('Az' if i==3 else 'Am',x,y,A,N,'sorteio-'+str(i),1.68,mover=mo,frente=True)
gest(B,'ela vai misturar','apresentar',2.71,alvo='saco')
gest(H,Q,'escuta',4.82,junto=True)
gest(B,Q,'pensar',4.82,junto=True)
shot('saco',1.16,960,519,T,V,'detalhe')
for i,(cor,t) in enumerate([('Am','amarela ou azul'),('Az',at('amarela ou azul',.8))]):
 bal(cor,382+1146*i,571,t,O,'opcao-'+str(i),1.68)
for i,t in enumerate([at('uma duas',vez=1),'duas três',at('duas três',.76),'uma só']):
 aro('conta-'+str(i),*P[i],t,V,BLUE if i==3 else GOLD,94)
 snd(t,'madeira',.11)
gest(B,at('vamos ver',1.26),'e-agora',9.17)
gest(H,F,'escuta',1.45)
gest(H,'que surpresa','surpresa',1.19)
gest(H,'mais chance não','pensar',1.99)
put('ceu',487,161,1,N,L)
gest(H,'o céu cheio','apresentar',2.34,alvo='ceu')
gest(B,'mas pode não','pensar',1.8)
put('saco',528,104,3.6,L,None,'quatro')
for i,(x,y) in enumerate(P):
 bal('Az' if i==0 else 'Am',x,y,L,None,'contar-'+str(i),1.68)
 if i:aro('retorno-'+str(i),x,y,Y,None,GOLD,94)
gest(H,'mostre nos dedos','escuta',6.58,junto=True)
gest(B,at('estão lá dentro',-.27),'mostrar-tres',4.92,junto=True)
finish('ideia',[('saco','Reunir as quatro bolas.'),('opcao-1','Ver duas possibilidades.'),('conta-2','Contar as amarelas.'),('sorteio-3','Acompanhar a bola que sai do saco e volta.'),('ceu','Comparar chance de chuva e certeza.'),('quatro','Contar nos dedos com Debinha.')])


A='agora o dedé';Q='se ele tirar';T='são cinco bolas';F='e sair vermelha';O='nenhuma zappy';U='agora vou pôr';M='e se fossem';J='no jogo';R='na outra rodada';L='se colocar só';Y='dá sim'
r=inicia([act(H,229,147,1.14),act(D,1661,182,1.06,A,at(F,-.28)),act(Z,1661,265,.86,at(F,-.28),J)])
r['dialogos']=[dict(ator=Z,fala='E sair vermelha, tem alguma chance?',tomada='fala-zappy-exp-mat-30',retiming=[[0,0],[1.48,1.48],[1.82,1.82],[1.93,1.97],[2.15,2],[2.34,2.44],[2.53,2.98],[3.28,3.28]])]
r['tratamentoVoz']=dict(sha256='62cf8ea561d70f81de9a4f91f71e786917ab954153324eadd1a31a117ba37dac',tempos=[[25.68,25.68],[25.92,25.96],[26.47,25.99],[26.59,26.45],[27.07,27.07],[27.14,27.23],[27.37,27.40],[28.31,28.31]])
put('saco',528,104,3.6,None,A,'lembranca')
for i,(x,y) in enumerate(P):
 bal('Am' if i<3 else 'Az',x,y,None,A,'lembra-'+str(i),1.68,mover=[move('mas ela tirou',1345,409,.86,155)] if i==3 else [])
put('saco',528,104,3.6,A,M,'saco-dede')
for i in range(5):
 bal('Vd',782+i%3*178,515+i//3*175,at(A,1.14+i*.23),M,'verde-'+str(i),1.48,pulsar=[at('olhe cada',.22*i)])
gest(H,Q,'escuta',6.1,junto=True)
gest(D,Q,'pensar',6.01,junto=True)
gest(D,'é certo','apresentar',2.02,alvo='verde-2')
gest(H,F,'escuta',2.76)
bal('Vm',420,480,O,M,'fora',1.48,mover=[move('pôr a vermelha',1064,616,1.26,371)])
aro('vaga',1138,690,'não tem nenhuma',U,RED,79)
faixa('nenhuma','Impossível',960,841,'sair vermelha é',U,403,63)
shot('saco-dede',1.12,936,536,'mudou',M,'detalhe')
aro('pouca',1138,690,'já dá pra',M,RED,80)
faixa('pouco','Pouco provável',1334,818,'é pouco provável',M,471,55)
faixa('muito','Muito provável',627,818,'e é muito',M,457,55,MINT)
a=saco().replace(b(35,90,170,115,32,WHITE),b(42,70,156,141,31,WHITE))
for i in range(100):
 x=60+12*(i%10);y=78+13*(i//10)
 a+=g(bola('Vd',False),x-6,y-6,.12)
s('cem',a,240,230)
put('cem',504,74,3.8,M,J)
bal('Vm',1188,632,'e só uma vermelha',J,'unica',.48)
aro('ache',1188,632,'tirar a vermelha seria',J,RED,34)
shot('unica',1.28,960,630,'tirar a vermelha seria',J,'detalhe')
faixa('possivel','Possível',1452,528,'mas continua',J,292,53)

def jogo(n,bolas,cores,t,u,seca=True):
 limite=6 if len(cores)==2 else 5
 a=g(saco(),260,37,1.17)+label(f'{len(bolas)} de {limite}',400,139,34,NAVY,122)
 for i in range(limite):
  x=350+50*(i%3);y=190+50*(i//3)
  a+=g(bola(bolas[i]),x-23,y-23,.46) if i<len(bolas) else ring(x,y,20,'#e4edf6',1)
 for i,cor in enumerate(cores):
  y=166+(i-(len(cores)-1)/2)*80
  a+=g(bola(cor),551,y-24,.48)+label(str(bolas.count(cor)),722,y+16,46,NAVY,52)
  for x,op,ok in [(614,'−',bolas.count(cor)>0),(754,'+',len(bolas)<limite)]:
   a+=rect(x,y-34,68,68,20,WHITE if op=='−' else BLUE if ok else '#95b9ea',2)+label(op,x+34,y+14,41,(BLUE if ok else SKY) if op=='−' else WHITE,47)
 a+=g(controles(),9,-119,1)
 s(n,a,1100,449)
 put(n,410,316,1,t,u,seca=seca)
def click(n,x,y,t):
 toque(n,x,y,t,dict(t,offset=t.get('offset',0)+.69))
 snd(dict(t,offset=t.get('offset',0)+.36),'madeira',.11)
az=at('toque no mais',1.21);vm=at('aqui você coloca',.86);menos=at('toque no menos',1.31)
ab=['Az','Vm'];abc=['Az','Am','Vd']
s('painel',rect(5,5,1090,332,42,WHITE,3),1100,345)
put('painel',410,316,1,J,None,seca=True)
jogo('inicio',[],ab,J,az)
jogo('uma-azul',['Az'],ab,az,vm)
jogo('duas',ab,ab,vm,menos)
jogo('restou',['Az'],ab,menos,R)
shot('painel',1.41,960,514,J,R,'detalhe')
faixa('regra','6 bolas',960,186,J,'a ideia é',257,52)
click('mais-azul',1198,442,at('toque no mais',.85))
click('mais-vermelha',1198,522,at('aqui você coloca',.5))
foco('total',754,413,113,53,'veja o total','quer tirar uma bola',GOLD)
click('tirar',1058,522,at('toque no menos',.95))
faixa('objetivo','Mais chance de sair azul',960,185,'a ideia é',R,661,50)
toque('conferir',1128,714,'toque em conferir',R)
jogo('segunda',[],abc,R,at(L,1.24))
faixa('nova','5 bolas',960,185,R,'mas tem uma',254,50)
for i,t in enumerate(['entre azul','amarelo e verde',at('amarelo e verde',.65)]):
 aro('escolha-'+str(i),985,402+i*80,t,'mas tem uma',GOLD,32)
faixa('outra-regra','Impossível sair verde',960,185,'tem que ser',None,614,52)
jogo('uma-verde',['Az','Az','Am','Am','Vd'],abc,at(L,1.24),at('pense em quais',1.55))
aro('pode',810,556,at(L,1.3),'pense em quais',GOLD,31)
gest(H,L,'escuta',6.26,junto=True)
jogo('faltando',['Az','Az','Am','Am'],abc,at('pense em quais',1.55),None)
click('retira',1058,562,at('pense em quais',1.19))
finish('aplicar',[('lembranca','Retomar o sorteio anterior.'),('saco-dede','Prever a cor antes de tirar a bola.'),('fora','Distinguir fora e dentro.'),('cem','Localizar uma vermelha entre cem verdes.'),('inicio','Encontrar cada controle.'),('duas','Conferir o total parcial.'),('restou','Retirar uma bola com o menos.'),('segunda','Mudar de regra.'),('uma-verde','Testar uma hipótese.'),('faltando','Deixar a escolha da última bola com a criança.')])
