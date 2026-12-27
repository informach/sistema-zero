"""Detetives dos números e das formas. O bilhete secreto."""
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
def s(n,a,w=120,h=120):save('detetive-codigo-'+n,a,w,h)
def put(n,x,y,k,de,ate,key=None,**opts):add('detetive-codigo-'+n,x,y,k,de,ate,key or n,**opts)
def finish(parte,events):
 c.r['situacoes']=[dict(acao=t,ilustracao=k) for k,t in events]
 salvar_json(DEST/f'video-14-{parte}.json',c.r)

def inicia(atores):
 c.r=start(atores)
 return c.r


def bilhete():
 return rect(14,20,1084,578,28,'#d1a86a')+rect(14,10,1084,567,28,CREAM)+''.join(arc(f'M44 {y}H1064','#eee4ce',3) for y in range(115,565,94))+b(420,0,250,36,8,GOLD)
s('bilhete',bilhete(),1112,610)
def coracao():
 return ob('M84 148C46 122 4 90 7 50C11 4 61 -3 84 33C106 -2 160 3 162 51C165 92 118 126 84 148Z',RED,7)+arc('M24 52Q28 28 51 29','#ffbecb',9)
s('coracao',coracao(),170,159)
s('carta',ob('M12 28L271 6L533 28V353H12Z',GOLD)+ob('M13 26L267 227L533 26Z','#ffd673')+arc('M14 351L189 170 M531 351L354 169','#ab6641',7)+ring(268,205,63,WHITE)+g(coracao(),224,162,.51),546,368)
def texto(n,txt,x,y,t,u,k=1,cor=NAVY):
 s(n,label(str(txt),72,109,97,cor,141),144,145)
 put(n,x-72*k,y-72*k,k,t,u)
def pip(cor):return ring(32,32,26,cor,4)+d(24,24,7,WHITE)
s('bolinha',pip(BLUE),64,64)
s('amarela',pip(GOLD),64,64)
A='o dedé achou';J='o bilhete diz';L=at('olha as dez',.25);I='primeiro eu tiro';R='sobram oito';D1='eu divido';F='o coração vale';C='vamos conferir';V='com as duas';T='mostre nos dedos';U=at('quatro cada coração',.33)
r=inicia([act(H,231,150,1.13),act(D,1596,201,1.09,A)])
r['tratamentoVoz']=dict(sha256='58cc9b44456a90be1ccddf9c845c56e4a00409a5e6488baa03757a930ba66dab',tempos=[[0,0],[.26,.06],[.65,.69],[1.2,1.2],[29.44,29.44],[29.96,30.07],[30.14,30.38],[30.49,30.53],[31.14,31.14]])
intro(A)
put('carta',604,265,1.3,A,J)
gest(D,'cada desenho','apresentar',1.84,alvo='carta')
put('bilhete',404,211,1,J,T,seca=True)
shot('bilhete',1.46,960,516,J,T,'detalhe')
for i,t in enumerate(['coração mais coração','mais coração mais']):
 put('coracao',496+248*i,347,1,t,T,'segredo-'+str(i))
texto('soma','+',705,429,'mais coração mais',T,.71)
texto('igual','=',1182,429,'dá dez quanto',T,.8)
for nm,t,u in [('inicio','mais dois dá',at(I,1.91)),('volta',V,T)]:
 texto('mais-'+nm,'+',951,429,t,u,.71)
 texto('dois-'+nm,'2',1063,429,t,u,1,'#a25c16')
texto('dez',10,1344,429,'dá dez quanto',at(I,1.91))
texto('oito',8,1344,429,R,V)
texto('soma-dez',10,1344,429,V,T)
for j in range(10):
 x=570+79*j
 y=610
 if j<8:
  destino=512+248*(j//4)+72*(j%2)
  put('bolinha',x,y,.94,L,T,'valor-'+str(j),mover=[move(at(D1,j*.23),destino,539+72*((j%4)//2),.72,52)])
 else:
  put('amarela',x,y,.94,L,at(I,1.91),'extra-'+str(j),pulsar=['duas são'])
  put('amarela',994+(j-8)*76,564,.94,V,T,'volta-'+str(j))
s('corte',arc('M12 86L165 7',RED,12),178,106)
for j,(x,y) in enumerate([(979,380),(1194,592)]):put('corte',x,y,1,at(I,.37+j*.41),at(I,1.91),'risco-'+str(j))
for j,t in enumerate(['quatro aqui','quatro ali']):texto('valor-coracao-'+str(j),4,580+j*248,419,t,T,.82,WHITE)
snd('quatro aqui','madeira',.115)
snd('quatro ali','madeira',.115)
put('coracao',762,266,2.31,T,None,'pergunta')
texto('quatro-final',4,960,439,U,None,1.76,WHITE)
gest(H,T,'escuta',4.42,junto=True)
gest(D,at('quanto vale um coração',.19,2,True),'mostrar-quatro',4.57,junto=True)
finish('ideia',[('carta','O selo de coração anuncia o código.'),('dez','Dois corações e duas bolinhas somam dez.'),('risco-1','Retiramos dois de cada lado.'),('valor-coracao-1','Dois grupos de quatro.'),('soma-dez','Conferência com as duas bolinhas de volta.'),('quatro-final','Dedé mostra o valor nos dedos.')])

# A segunda parte liga o bilhete ao jogo. Cada troca de suporte tem uma pista em comum.
A='a debinha recebeu';E='oba mais';P='primeira pista';Q='segunda pista sol';G=at('pela que só',.24);N='agora a segunda';C='comece pela pista';J='agora é a sua vez';R='na outra rodada';V='no desafio das compras';M='toque no lápis';F='no fim a compra';B2=at('o do caderno',.22)
r=inicia([act(H,234,150,1.12),act(B,1637,203,1.1,A)])
r['tratamentoVoz']=dict(sha256='f48d71011785b263c9c1b4f93f45519aebfdb642f9f14aa99d0aedc8a05bf9d5',tempos=[[8.02,8.02],[8.48,8.28],[8.97,8.97],[29.87,29.87],[30.45,30.67],[30.68,31.44],[31.7,31.54],[32.18,32.18],[139.09,139.16],[139.54,139.22],[139.84,139.84]])
r['dialogos']=[dict(ator=B,fala='Oba, mais um código para eu descobrir!',tomada='fala-debinha-exp-mat-14',retiming=[[0,0],[.16,.1],[.23,.66],[.89,.92],[1.2,1.41],[1.74,1.47],[1.94,1.96],[2.22,2.32],[2.39,3.1],[3.28,3.28]])]
put('coracao',762,266,2.31,None,A,'anterior')
texto('codigo-anterior',4,960,439,None,A,1.76,WHITE)
put('carta',636,287,1.18,A,P)
gest(B,E,'comemorar',2.24)
gest(H,E,'escuta',2.34)
s('sol',''.join(group(arc('M90 8V23','#e08125',10),f'rotate({45*i} 90 90)') for i in range(8))+ring(90,90,55,GOLD,6),180,180)
s('nuvem',ob('M42 132C-8 132 -6 60 41 59C50 -4 139 6 143 61C187 60 188 132 142 132Z',SKY,6),180,153)
def borda(w,h,cor=DARK,k=7):
 return arc(f'M30 6H{w-30}Q{w-6} 6 {w-6} 30V{h-30}Q{w-6} {h-6} {w-30} {h-6}H30Q6 {h-6} 6 {h-30}V30Q6 6 30 6Z',cor,k)
put('bilhete',404,211,1,P,J,seca=True)
shot('bilhete',1.49,960,514,P,C,'detalhe')
s('realce',borda(875,204),875,204)
for i,t in enumerate([P,Q]):
 y=263+219*i
 su=str(i+1)
 put('sol',582,y,1,t,J,'sol-'+su)
 put('sol'if not i else'nuvem',891,y+11*i,1,t,J,'segundo-'+su)
 for txt,x in [('+',821),('=',1156),(str(8-i),1291)]:
  texto(('soma-'if x==821 else'igual-'if x==1156 else'total-')+su,txt,x,y+91,t,J,.92)
 put('realce',534,y-13,1,G if not i else N,N if not i else 'cinco seis','pista-'+su,seca=True)
for j,(x,y,t)in enumerate([(672,355,'então o sol'),(981,355,'então o sol'),(672,574,'pista o sol'),(981,574,'a nuvem vale')]):
 texto('interno-'+str(j),3 if j==3 else 4,x,y,t,J,.67)
for i,t in enumerate(['cinco seis','seis sete','sete a nuvem']):
 put('bolinha',905+i*56,676,.68,t,'vamos conferir','passo-'+str(i))
gest(B,C,'apresentar',2.67)
# As posições dos pratos, das bandejas e dos cartões seguem x4-codigo.tsx.
def dedo(n,x,y,t,u):
 add('detetive-dedo',384+x-52,245+y-5,1,t,u,n,frente=True,seca=True)
def painel(nome,de,ate):
 s(nome,rect(7,7,1138,557,33,'#fff8ee',5),1152,571)
 put(nome,384,245,1,de,ate,seca=True)
 shot(nome,1.46,960,530,de,ate,'detalhe')
# Caminhos compostos mantêm cada fileira editável sem duplicar objetos para cada cubo.
def cubos(pontos):
 if not pontos:return ''
 contorno=''.join(f'M{x+9} {y}h32q9 0 9 9v32q0 9 -9 9h-32q-9 0 -9 -9v-32q0 -9 9 -9Z' for x,y in pontos)
 return ob(contorno,GOLD,3)+arc(''.join(f'M{x+7} {y+18}v-9h32' for x,y in pontos),CREAM,5)
def peso(tam):
 return rect(5,5,84,85,15,'#8256e3',5)+b(38,0,16,30,6,GOLD)+label(str(tam),47,80,56,WHITE,57)
def prato(esq,qtd,y):
 a=arc(f'M13 {y}L210 {y-220}L407 {y}','#cc9169',5)+arc(f'M2 {y}H418','#a5421d',9)
 if esq:a+=g(peso('?'),21,y-100)+g(peso('?'),125,y-100)
 a+=cubos([((231 if esq else 24)+(j%(3 if esq else 6))*56,y-57-(j//(3 if esq else 6))*56)for j in range(qtd)])
 return a
def balanca(e,direita):
 dy=28*(e-direita)
 a=b(566,82,20,294,10,'#8d411a')+p('M520 389L551 353H600L630 389Z','#8d411a')
 a+=g(prato(True,6-e,235),97,89-dy)+g(prato(False,16-direita,235),635,89+dy)
 a+=arc(f'M304 {88-dy}L848 {88+dy}','#b64216',17)+ring(576,88,12,GOLD,4)
 for x,n in [(116,e),(828,direita)]:
  a+=rect(x,404,196,132,18,WHITE,3)+label('tirados',x+98,392,21,NAVY,160)
  a+=cubos([(x+12+60*(j%3),414+58*(j//3))for j in range(n)])
 sinal='='if e==direita else'≠'
 conta=('? + ?'+(f' + {6-e}' if e<6 else '')+' '+sinal+' '+str(16-direita))
 a+=rect(404,7,344,50,16,WHITE,2)+label(conta,576,45,37,NAVY,318)
 return a
def cartas(nums,x,y,w=118,step=135):
 return ''.join(g(rect(4,4,w,98,21,WHITE,3)+label(str(valor),w/2+4,72,59,NAVY,w-10),x+i*step,y) for i,valor in enumerate(nums))
painel('balanca',J,R)
ts=[J,'peças roxas a balança','do outro lado viu']+[at('continue tirando',.33+.48*j)for j in range(10)]+[R]
for j,(t,u) in enumerate(zip(ts,ts[1:])):
 n='pratos-'+str(j)
 s(n,balanca((j+1)//2,j//2)+(cartas([4,5,10],380,415)if j==12 else''),1152,571)
 put(n,384,245,1,t,u,seca=True)
 if j in (1,2,12):snd(t,'madeira',.115)
dedo('tira-esq',484,238,'toque num cubinho amarelo','peças roxas a balança')
dedo('tira-dir',852,209,'agora toque','do outro lado viu')
s('uma-peca',borda(111,119),111,119)
put('uma-peca',493,461,1,'quanto vale uma peça',R)
s('cartoes',borda(440,145),440,145)
put('cartoes',740,641,1,'toque no cartão que mostra','quanto vale uma peça')
def estrela():
 return ob('M60 6L77 39L115 45L87 72L94 111L60 92L26 111L32 72L6 45L44 39Z',GOLD,5)
def lua():
 return ob('M73 11C-6 0 -12 116 66 111Q96 106 109 84C64 104 21 49 73 11Z','#a4c4fa',5)
def pistas(feito):
 a=''
 for j in range(2):
  y=24+j*180
  a+=rect(126,y,900,150,25,WHITE,4)+label('pista '+str(j+1),188,y+38,25,NAVY,109)
  a+=label('+',454,y+102,70,NAVY,85)+label('=',652,y+102,70,NAVY,85)+label(str(12-2*j),747,y+103,75,NAVY,130)
  for k in range(2):
   x=296+198*k
   sol=not (j and k)
   a+=b(x,y+15,120,120,22,CREAM if sol!=feito else WHITE)+g(estrela()if sol else lua(),x,y+15)
   if feito and sol:a+=label('6',x+60,y+93,45,NAVY,49)
 if feito:a+=b(821,65,169,64,25,'#d0f8da')+label('confere',905,108,36,DARK,148)
 return a+cartas([4,5,6,7],336,426,114,136)+label('para a lua'if feito else'para a estrela',204,477,28,NAVY,214)
S='o número aparece';K='use a segunda'
painel('simbolos',R,V)
for j,t in enumerate([R,S]):
 s('duas-pistas-'+str(j),pistas(j==1),1152,554)
 put('duas-pistas-'+str(j),384,245,1,t,V if j else S,seca=True)
s('fileira',borda(935,180),935,180)
put('fileira',491,253,1,'comece pelas duas','toque no cartão que vale')
dedo('leva-seis',665,483,at('cartão que vale',.39),S)
put('fileira',491,433,1,K,V,'procura-lua')
def caderno():
 return rect(16,8,75,88,9,WHITE,4)+rect(16,6,75,81,9,BLUE,4)+b(32,18,44,29,6,WHITE)+arc('M41 28H67 M41 36H58','#91adde',4)+arc('M7 20H23 M7 37H23 M7 54H23 M7 71H23',NAVY,6)+arc('M58 62l9 8 13 -17',GOLD,7)
def lapis():
 return group(ob('M36 16Q36 5 47 5H53Q64 5 64 16V69L50 96L36 69Z',GOLD,4)+b(38,8,24,14,4,'#ff85ae')+b(38,19,24,9,1,'#d6deed')+p('M39 69H61L50 91Z','#ffe2be')+p('M43 82H57L50 97Z',NAVY),'rotate(45 50 50)')
def compra(qtd,valor):
 return g(caderno(),0,0,.93)+label('+',118,66,51,NAVY,41)+''.join(g(lapis(),142+i*83,4,.86) for i in range(qtd))+label('= R$ '+str(valor),525,70,59,NAVY,268)
s('dois-lapis',borda(168,106),168,106)
s('valores',borda(287,234),287,234)
s('nota',rect(6,6,1080,561,30,CREAM),1092,573)
Y='um caderno e um';Z2='um caderno e três';W=at('dois lápis a mais',.29)
put('nota',414,238,1,V,M,seca=True)
shot('nota',1.52,960,508,V,M,'detalhe')
for j,t in enumerate([Y,Z2]):
 nome='compra-'+str(j+1)
 s(nome,compra(1+2*j,9+6*j),681,103)
 put(nome,550,317+150*j,1.23,t,M)
put('dois-lapis',820,462,1.23,W,M)
put('valores',1014,310,1.23,'veja quanto',M)
s('diferenca',label('15 − 9 = 6',201,75,74,NAVY,391)+''.join(g(pip(GOLD),433+61*j+(34 if j>2 else 0),26,.86) for j in range(6)),840,111)
put('diferenca',536,632,1,'esse dinheiro',M)
s('divide',arc('M10 6V90',DARK,7),20,96)
put('divide',1158,643,1,'divida essa diferença',M)
def miniatura():
 a=rect(6,6,1136,612,32,WHITE,5)+b(148,18,852,150,19,CREAM)+g(compra(1,9),202,23,.65)+g(compra(3,15),202,93,.65)
 a+=ring(940,91,33,WHITE,3)+p('M917 86H925L936 76V106L925 96H917Z',BLUE)+arc('M945 79Q958 91 945 103',BLUE,5)
 for j in range(3):
  a+=b(34+j*365,310,348,157,23,'#ebf1fc')+label(str(3+3*j)+' reais',208+j*365,352,33,NAVY,190)
 a+=b(442,492,413,104,26,DARK)+arc('M513 546L530 563L556 525',WHITE,8)+label('Conferir',691,561,51,WHITE,240)
 a+=b(236,492,87,104,22,GOLD)+label('?',279,567,64,NAVY,65)+b(339,492,87,104,22,RED)+arc('M366 534C414 510 407 582 365 557 M369 521L359 537L375 543',WHITE,6)
 return a
s('papelaria',miniatura(),1152,626)
put('papelaria',384,220,1,M,F,seca=True)
shot('papelaria',1.41,960,534,M,F,'detalhe')
for j,obj in enumerate([caderno(),lapis()]):
 nome='etiqueta-'+str(j)
 s(nome,rect(4,4,100,99,16,WHITE,3)+g(obj,21,7,.65)+label('lápis'if j else'caderno',54,95,21,NAVY,94),108,109)
 t=at('no preço dele',.17,2-j)
 destino=157 if j else 522
 put(nome,839+j*128,404,1,M,F,mover=[move(t,384+destino,577,.48,-48)])
 dedo('destino-'+str(j),destino+54,375,at('no preço dele',0,2-j),at('no preço dele',.37,2-j))
dedo('pegue-lapis',639,187,M,'e depois no preço')
s('precos',borda(1097,178),1097,178)
put('precos',405,519,1,'e depois no preço','use a primeira')
s('conta-um',borda(462,75),462,75)
put('conta-um',568,240,1,'use a primeira','toque no caderno')
dedo('pegue-caderno',508,187,'toque no caderno','e no preço dele')
put('precos',405,519,1,'e no preço dele','toque em conferir','precos-caderno')
dedo('confira',684,534,'toque em conferir',F)
s('novo',rect(7,7,1084,535,31,CREAM)+g(caderno(),139,92,1.51)+label('+',334,194,72,NAVY,92)+g(caderno(),383,92,1.51)+label('+',596,194,72,NAVY,92)+g(lapis(),660,92,1.51)+label('= ?',927,197,86,NAVY,189),1100,550)
put('novo',410,240,1,F,None,seca=True)
s('dobro',borda(444,198),444,198)
put('dobro',526,308,1,B2,None)
s('totais',''.join(g(rect(5,5,219,97,26,WHITE,4)+label(str(n)+' reais',111,68,43,NAVY,198),j*261,0) for j,n in enumerate([12,15,18])),755,110)
put('totais',587,596,1,'junte o preço',None)
gest(B,'qual preço vai','pensar',1.68)
gest(H,'junte o preço','escuta',3.85)
finish('aplicar',[('bilhete','A primeira pista só tem sóis.'),('passo-2','Mais três até sete.'),('pratos-1','A balança inclina.'),('pratos-12','Restam dez cubinhos e duas peças.'),('duas-pistas-1','O seis preenche as três estrelas.'),('dois-lapis','A segunda compra acrescenta dois lápis.'),('confira','Conferir está no rodapé.'),('novo','A compra final troca os objetos de lugar e de quantidade.')])
