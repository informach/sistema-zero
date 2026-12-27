"""Detetives dos números e das formas. Grupos iguais e fileiras."""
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
def s(n,a,w=120,h=120):save('detetive-fileiras-'+n,a,w,h)
def put(n,x,y,k,de,ate,key=None,**opts):add('detetive-fileiras-'+n,x,y,k,de,ate,key or n,**opts)
def finish(parte,events):
 c.r['situacoes']=[dict(acao=t,ilustracao=k) for k,t in events]
 salvar_json(DEST/f'video-22-{parte}.json',c.r)

def inicia(atores):
 c.r=start(atores)
 return c.r


from math import sin,cos,pi
PINK='#ff7593';TEAL='#2cd3ae';YEL='#ffc53d';VIO='#aa96ff';CYAN='#58c9ff'
def flor(x,y,i):
 cor=[PINK,YEL,VIO,'#ff894e'][i]
 a=''.join(ring(26*cos(i*pi/3),26*sin(i*pi/3),18,cor,4)for i in range(6))
 a+=ring(0,0,22,CREAM,4)+d(-7,-3,3,NAVY)+d(7,-3,3,NAVY)+arc('M-6 5Q0 11 6 5',NAVY,2)
 return g(a,x,y)
def vaso(n=4):
 coords=[(56,168),(104,60),(215,60),(262,168)] if n==4 else [(91,123),(221,123)]
 a=''
 for i,(x,y) in enumerate(coords):
  a+=arc(f'M{x} {y}Q{x} 193 161 257','#177352',8)
 a+=ob('M157 236Q72 249 65 192Q118 185 157 236Z',TEAL,4)+ob('M174 241Q182 189 253 202Q237 253 174 241Z','#55cf76',4)
 for i,(x,y) in enumerate(coords):a+=flor(x,y,i)
 a+=ob('M49 253L73 380Q156 399 245 380L269 253Z','#e67955')+p('M70 272L91 366Q131 381 214 372L229 272Z','#f99b5d')
 a+=rect(32,225,254,54,18,'#ffad75',6)+b(53,235,71,10,5,CREAM)
 return a+g(ob('M0 29C-67 -11 -20 -50 0 -22C21 -50 65 -11 0 29Z',CREAM,4),158,335)
def pacote():
 a=rect(7,14,295,371,33,TEAL)+rect(18,66,273,268,21,CREAM,4)
 for y in [30,348]:
  a+=arc(f'M24 {y}H285M24 {y+12}H285',DARK,5)
 for i in range(4):
  a+=g(ring(0,0,57,'#b56735',4)+d(-3,-5,49,'#fab465')+''.join(d(x,y,8,'#834127') for x,y in [(-20,0),(4,-33),(19,20),(13,-2),(-12,26)]),91+126*(i%2),135+128*(i//2))
 return a
def faixa(n,txt,x,y,t,u,w=350,k=65,cor=CREAM,**kw):
 s(n,rect(5,5,w-10,92,23,cor,5)+label(txt,w/2,74,k,NAVY,w-26),w,103)
 put(n,x-w/2,y,1,t,u,**kw)
def foco(n,x,y,w,h,t,u,cor=BLUE,**kw):
 s(n,arc(f'M6 6H{w-6}V{h-6}H6Z',cor,9),w,h)
 put(n,x,y,1,t,u,**kw)
s('vaso',vaso(),320,399)
s('duas',vaso(2),320,399)
s('pacote',pacote(),310,403)
s('jardim',b(2,4,1136,224,55,'#bbf0ff')+b(2,154,1136,74,31,'#8ade95')+''.join(g(ob('M8 180V43L34 12L60 43V180Z',CREAM,4),i*82,0) for i in range(14))+rect(3,86,1130,38,11,'#f2d790',4),1140,235)
def vasos(k,t,u,menos=False):
 for i in range(3):
  put('duas' if menos and i==2 else 'vaso',473+349*i,268,.86,t,u,k+'-'+str(i),seca=True)

A='ele plantou';Q='quantas flores são';C=at('cada vaso é',.21);V='somamos';M='o três mostra';F='essa cruzinha';K='o quatro mostra';R='três vezes quatro são';W='e se um vaso';I='vamos experimentar';P='pense em três';J='voltamos ao';G='mostre três';U='conte as flores';Y='chegamos ao'
r=inicia([act(H,229,147,1.14),act(D,1674,223,1.05,A),act(Z,1506,37,.56,at(W,-.77),P)])
r['dialogos']=[dict(ator=Z,fala='E se um vaso tiver só duas flores?',tomada='fala-zappy-exp-mat-22')]
r['tratamentoVoz']=dict(sha256='6fa70bb5d8a8ba91f76579db80bc5e53185947a807fdb8009cec3ff9fa273665',tempos=[[0,0],[.25,.055],[.45,.41],[.64,.64],[.93,1],[1.28,1.08],[1.96,1.96],[4.67,4.67],[5.22,4.76],[5.42,5.42],[17.72,17.72],[18.2,17.94],[18.51,18.45],[18.69,18.69],[34.23,34.23],[34.47,34.67],[34.5,35.11],[34.67,35.19],[35.21,35.25],[35.72,35.72]])
intro(A)
put('jardim',390,428,1,A,P)
vasos('flores',A,I)
gest(D,'em três vasos','apresentar',2.28,alvo='flores-2')
gest(H,Q,'escuta',4.5,junto=True)
gest(D,Q,'pensar',4.49,junto=True)
shot('flores-0',1.41,960,515,C,W,'detalhe')
for i,(t,v) in enumerate(zip(['no primeiro','com mais quatro','oito mais quatro doze'],['quatro flores com','já são oito','doze somamos'])):
 x=610+i*349
 foco('olhar-'+str(i),x-153,260,306,358,t,V)
 faixa('contar-'+str(i),str(4*i+4),x,658,v,V,160,73,YEL)
faixa('adicao','4 + 4 + 4 = 12',960,655,V,M,652,74)
for i,(v,t,cor) in enumerate(zip(['3','×','4','= 12'],[M,F,K,R],[CYAN,WHITE,YEL,CREAM])):
 faixa('multiplica-'+str(i),v,[678,827,974,1194][i],655,t,W,134 if i<3 else 279,69,cor)
gest(H,W,'escuta',2.22)
vasos('teste',I,P,True)
foco('mudou',1158,315,302,302,I,'vezes conta grupos',RED)
faixa('oito','4 + 4 = 8',960,658,'zappy quatro', 'mais duas dez',579,68)
faixa('dez','4 + 4 + 2 = 10',960,658,'mais duas dez',P,627,68)
gest(D,'se eu contasse','pensar',1.79)
for i in range(3): put('pacote',467+349*i,259,.92,P,J,'doce-'+str(i))
faixa('biscoitos','3 × 4 = 12',960,664,'três vezes quatro de novo',J,571,72,YEL)
put('jardim',390,428,1,J,None,'volta')
vasos('volta-vaso',J,None)
gest(D,'três dedos com','mostrar-tres',9.6,junto=True)
gest(H,U,'escuta',4.7,junto=True)
for i,t in enumerate([at('flores de quatro em quatro',.19+i*.86,fim=True) for i in range(3)]):
 x=610+i*349
 foco('juntos-'+str(i),x-153,260,306,358,t,None,junto=True)
 faixa('fim-'+str(i),str((i+1)*4),x,657,at('flores de quatro em quatro quatro',-.39+.77*i,fim=True),None,161,73,YEL)
finish('ideia',[('flores-0','Cada vaso é um grupo.'),('olhar-2','Contar quatro flores de cada vez.'),('adicao','Somar as três parcelas.'),('multiplica-1','Entender o sinal de vezes.'),('mudou','Ver a diferença com duas flores no último vaso.'),('doce-2','Contar quatro biscoitos por pacote.'),('juntos-0','Levantar três dedos com o Dedé.')])

def estrela(x,y,k=1):
 pts=[(50+sin(a*pi/5)*(46 if a%2==0 else 24),51-cos(a*pi/5)*(46 if a%2==0 else 24))for a in range(10)]
 a=ob('M'+'L'.join('%d %d'%pt for pt in pts)+'Z',YEL,4)+arc('M41 44v3M59 44v3M44 56Q50 63 56 56',NAVY,5)
 return g(a,x-50*k,y-50*k,k)
def cartela(l,c):
 return rect(4,4,32+c*85,32+l*85,23,WHITE,6)+''.join(estrela(62+i*85,62+j*85,.78) for i in range(c) for j in range(l))
def giro(t):return [dict(de=t,ate=dict(t,offset=t['offset']+1),voltasPorSegundo=.25)]
s('cartela',cartela(2,6),550,210)
s('seis',cartela(2,3),295,210)
A='quatro flores em';U='a debinha tem uma';W='vou virar';Q='se ela virar';C=at('vamos contar uma',.2);T='agora vire';L='temos seis';R='duas vezes seis e seis';F='a tabuada';N='na do quatro';D5='na do cinco';D10='na do dez';J='e você também';K='duas vezes seis a debinha';G='no jogo';M='toque no mais';V='viu onde';E='com as estrelas';X='imagine o desenho';I='no final crie';P='se são seis';Y='conte de três em três'
r=inicia([act(H,229,147,1.14),act(B,1674,218,1.1,U)])
r['dialogos']=[dict(ator=B,fala='Vou virar a cartela de lado!',tomada='fala-debinha-exp-mat-22',retiming=[[0,0],[.26,.19],[.6,.51],[.61,.55],[.82,1.05],[.9,1.16],[1.62,1.17],[2.04,1.89],[2.16,2.16]])]
r['tratamentoVoz']=dict(sha256='58627972f0a753839dc4c8015c155f5946b2cd3e4b48ac741db4f564cb7175bd',tempos=[[10.87,10.87],[11.6,11.29],[11.98,12.04],[12.25,12.3],[14,14],[14.64,14.21],[15.69,15.49],[15.97,16.04],[16.27,16.14],[16.88,16.86],[17.03,17.34],[17.73,17.73],[31.82,31.82],[32.37,32.02],[32.67,32.67]])
intro(A)
def miniatura():
 a=ob('M23 164L54 279H177L210 164Z','#f58660')+rect(8,147,216,36,13,'#ffad75',4)
 for i in range(4):
  x,y=32+55*i,61 if i in [1,2] else 104
  a+=arc(f'M{x} {y}L{98+i*10} 147','#177352',6)
  a+=g(p('M-10 -7Q-22 -36 3 -26Q21 -31 14 -8Q46 -4 22 12Q23 39 0 24Q-29 36 -19 11Q-44 -8 -10 -7Z',[PINK,YEL,VIO,'#ff894e'][i])+ring(0,0,11,CREAM,2),x,y)
 return a
s('mini',miniatura(),232,292)
for i in range(3):put('mini',467+345*i,261,1.26,A,U,'lembrar-'+str(i))
faixa('memoria','3 × 4',960,665,'três grupos de quatro',U,320)
put('cartela',685,416,1,U,F,giro=giro(at(T,.52)),entrada='fixa',seca=True)
gest(B,W,'apresentar',1.7,alvo='cartela')
gest(B,Q,'pensar',5.6,junto=True)
gest(H,Q,'escuta',5.83,junto=True)
shot('cartela',1.35,960,522,C,F,'detalhe')
for i,t in enumerate(['seis doze agora','doze agora vire']):
 foco('fila-'+str(i),701,431+85*i,517,94,t,T)
 faixa('seis-'+str(i),str(6+6*i),1340,423+90*i,t,T,152,55)
for i,t in enumerate(['dois quatro seis','quatro seis oito','seis oito dez','oito dez doze','dez doze duas','doze duas vezes']):
 foco('virou-'+str(i),871,260+i*85,179,94,t,R)
 s('valor-par-'+str(i),rect(5,5,115,72,20,YEL,4)+label(str(2*i+2),62,60,52,NAVY,103),125,82)
 put('valor-par-'+str(i),1077,266+85*i,1,t,R)
faixa('antes','2 × 6 = 12',634,460,R,F,368,59)
faixa('depois','6 × 2 = 12',1286,460,'e seis vezes dois',F,368,59)
def tabela(n,t0,tempos,fim):
 k='tab-'+str(n)
 faixa(k,'× '+str(n),960,190,t0,fim,194,63,TEAL if n==3 else YEL)
 for i,t in enumerate(tempos):
  nome=k+'-linha-'+str(i)
  a=rect(5,5,821,104,20,WHITE,4)+label(f'{i+1} × {n} = {(i+1)*n}',612,77,61,NAVY,357)
  a+=''.join(estrela(66+j*97,55,.89)for j in range(n))
  s(nome,a,832,115)
  put(nome,544,314+123*i,1,t,fim,seca=True)
tabela(3,F,['uma vez três','duas vezes três','três vezes três','quatro vezes três'],N)
tabela(4,N,['quatro oito doze dezesseis','oito doze dezesseis','doze dezesseis','dezesseis'],D5)
faixa('cinco','5    10    15    20',960,345,D5,J,717,79)
faixa('dezenas','10   20   30   40',960,541,D10,J,717,79)
gest(H,'desenhe os grupos','apresentar',1.62,alvo='dezenas')
faixa('problema','2 × 6',960,295,K,G,314)
for i in range(2):put('seis',553+411*i,453,1.35,'duas cartelas',G,'historia-'+str(i))
gest(B,'quantos adesivos','pensar',1.23)
def toque(k,x,y,t,u):
 add('detetive-dedo',x-52,y-5,1,t,u,k,frente=True,seca=True)
def bot(txt,x,y,w,fill=WHITE,cor=NAVY):
 a=rect(x,y,w,73,18,fill,4)
 if txt=='↶':return a+g(arc('M18 28A22 22 0 1 1 19 51M16 10V31H33',WHITE,6),x,y)
 if txt.startswith('✓'):return a+g(arc('M84 39L97 52L120 22',WHITE,8),x,y)+label('Conferir',x+235,y+51,45,WHITE,197)
 return a+label(txt,x+w/2,y+51,40,cor,w-17)
def controles():
 return bot('?',246,477,78,YEL)+bot('↶',340,477,78,PINK)+bot('✓ Conferir',438,477,398,'#069976',WHITE)

def jogo(n,m,stars=False):
 a=''
 if not n:a+=label('Toque no + de grupos para começar.',540,183,36,BLUE,551)
 sil='';er='';ponta=''
 for j in range(n):
  y=167-(n-1)*35+70*j
  a+=rect(526-m*34,y-31,28+m*68,62,17,'#e4eeff',2)
  for i in range(m):
   x=540+(i-(m-1)/2)*68
   if stars:a+=estrela(x,y,.58)
   else:
    sil+=f'M{x+3} {y-14}l11 11 -23 23 -14 3 3 -14Z'
    er+=f'M{x+3} {y-14}l8 -8q3 -3 6 0l7 7 -10 12Z'
    ponta+=f'M{x-21} {y+16}l5 5 -8 3Z'
 if sil:a+=ob(sil,YEL,2.4)+p(er,PINK)+p(ponta,NAVY)
 return a+label(str(n),373,427,60,NAVY,70)+label(str(m),707,427,60,NAVY,70)
def botoes():
 a=rect(7,5,1065,449,28,WHITE,4)+controles()+rect(242,19,594,295,29,WHITE,3)
 for i,nm in enumerate(['grupos','em cada grupo']):
  x=373+334*i
  a+=label(nm,x,354,41,NAVY,296)+bot('−',x-128,366,84,WHITE,BLUE)+bot('+',x+44,366,84,BLUE,WHITE)
 return a
s('inicio',jogo(0,1),1080,567)
s('base',botoes(),1080,580)
put('base',420,215,1,G,X)
shot('base',1.49,960,525,'vamos montar quatro',X,'detalhe')
TAPS=['uma fileira duas','duas três quatro já','três quatro já','quatro já tem','dois três quatro','três quatro cinco','quatro cinco se','cinco se passar']
put('inicio',420,215,1,G,TAPS[0],seca=True)
for i,t in enumerate(TAPS):
 u=TAPS[i+1] if i<7 else E
 k='lapis-'+str(i)
 s(k,jogo(min(i+1,4),max(i-2,1)),1080,567)
 put(k,420,215,1,t,u,seca=True)
 toque('mais-'+str(i),879 if i<4 else 1213,619,at(t,-.24),at(t,.16))
foco('grupos',648,533,290,137,M,TAPS[0])
foco('cada',964,530,322,138,V,TAPS[4])
foco('passou',987,570,105,97,'se passar','toque em conferir e escolha o total')
toque('conferir',1057,732,'toque em conferir e escolha o total','e escolha o total')
s('opcoes',rect(4,4,796,97,26,WHITE,4)+''.join(bot(txt,25+j*256,16,240,'#e6eeff')for j,txt in enumerate(['9','20','25'])),805,110)
put('opcoes',557,675,1,'e escolha o total',E,seca=True)
s('outra',jogo(4,3,True),1080,567)
put('outra',420,215,1,E,X,seca=True)
toque('comparar',1057,732,'depois de conferir',X)
s('virar',cartela(4,3),295,380)
put('virar',723,232,1.6,X,I,giro=giro(at(X,.72)),entrada='fixa',seca=True)
s('pote',ob('M32 34V58Q12 72 12 91V190Q12 212 32 212H124Q144 212 144 190V90Q144 72 124 58V34Z','#d0f5ff',6)+rect(20,13,116,31,10,TEAL)+''.join(ring(x,y,26,c,4)for x,y,c in [(47,171,PINK),(110,171,VIO),(78,115,YEL)]),157,222)
s('placa',rect(6,5,1065,558,36,WHITE),1080,573)
put('placa',420,214,1,I,P,'base-historia',seca=True)
def montar(i,t,u):
 k='potes-'+str(i) if u else 'encerrar'
 op=[['A Debinha','O Dedé','A Helena'],['2 potes','6 potes'],['3','9'],['figurinhas','bolinhas','conchas'],['Quantas são ao todo?','Quantas sobraram?']][i]
 a=rect(5,5,1070,558,35,WHITE)+label('6 × 3',539,95,62,NAVY)+controles()+rect(26,128,1026,114,22,'#fff2c1',4)
 x=45
 for j,(nm,w,f) in enumerate([('O Dedé',149,'tem'),('6 potes',158,'com'),('3',60,''),('bolinhas',162,'em cada um.'),('',69,'')]):
  sz=w if j<i else 64
  a+=bot(nm if j<i else str(j+1),x,148,sz,WHITE,BLUE)
  x+=sz+8
  if f:
   w2=78 if j<3 else 175
   a+=label(f,x+w2/2,197,37,NAVY,w2)
   x+=w2+8
 if not u:
  a=b(6,5,1068,558,35,WHITE)+label('6 × 3',539,95,62,NAVY)+controles()+rect(26,128,1026,167,22,'#fff2c1',4)+label('O Dedé tem 6 potes com 3 bolinhas em cada um.',540,193,40,NAVY,978)+label('Quantas são ao todo?',540,252,40,BLUE,680)
 a+=ring(67,361,28,BLUE,3)+label(str(i+1),67,374,34,WHITE,40)
 w=924/len(op)
 for j,v in enumerate(op):a+=bot(v,110+j*w,323,w-10,YEL if j==0 and not u else '#e6eeff')
 s(k,a,1080,576)
 put(k,420,214,1,t,u,seca=True)
tt=[I,'quantos potes','quantas coisas','agora escolha','termine com']
for i,t in enumerate(tt):
 u=tt[i+1] if i<4 else P
 montar(i,t,u)
 if i<4:toque('escolha-'+str(i),[990,1220,752,990][i],574,at(u,-.63),u)

shot('base-historia',1.39,960,515,I,P,'detalhe')
for i in range(6):
 put('pote',464+167*i,394,.95,P,'toque em conferir e escolha a resposta','pote-'+str(i),seca=True)
gest(H,P,'escuta',7.9,junto=True)
gest(B,'com três coisas','pensar',6.65,junto=True)
faixa('de-tres','3 + 3 + 3 + 3 + 3 + 3',960,676,at(Y,.25),'toque em conferir e escolha a resposta',966,61)
montar(4,'toque em conferir e escolha a resposta',None)
foco('fim-historia',845,680,427,101,'toque em conferir e escolha a resposta',None)
finish('aplicar',[('lembrar-0','Retomar os três grupos de quatro.'),('cartela','Girar a cartela sem acrescentar adesivos.'),('antes','Ler o mesmo total em duas ordens.'),('tab-3','Contar as linhas de três.'),('tab-4','Comparar com grupos de quatro.'),('historia-1','Formar duas cartelas.'),('inicio','Distinguir os controles.'),('lapis-7','Montar as quatro fileiras de cinco lápis.'),('virar','Girar as estrelas na imaginação.'),('potes-0','Escolher cada trecho da história.'),('pote-5','Contar de três em três.'),('fim-historia','Conferir a história.')])
