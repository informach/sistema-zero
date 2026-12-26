"""Detetives dos números e das formas. Combinações na sorveteria, na lanchonete e na mala."""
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
 salvar_json(DEST/f'video-7-{parte}.json',c.r)

def inicia(atores):
 c.r=start(atores)
 return c.r

# Sorveteria. Os mesmos potes viram cabeçalhos e as mesmas coberturas vão para as casquinhas.
rosa='#ff90a9';cacau='#935138'
def doce(i):
 if i==1:return ob('M-47 -7Q-40 -43 0 -42Q43 -41 46 -10Q45 4 33 -2Q24 -7 23 11Q14 31 6 9Q2 -6 -9 -3Q-20 4 -27 -3Q-42 5 -47 -7Z','#e33d59',3)+arc('M-20 -28Q-10 -34 3 -32','#ffadbb',4)
 a=''
 for j,(x,y) in enumerate([(-34,-10),(-30,-23),(-19,-32),(-17,-11),(-5,-24),(3,-38),(20,-28),(14,-9),(35,-16),(0,2),(31,0),(-26,7)]):
  a+=arc(f'M{x} {y}l{6 if j%2 else -5} 7','#492736' if j%2 else '#572b23',6) if i==0 else d(x,y,6,[GOLD,RED,BLUE,MINT,WHITE][j%5])
 return a
def bola(i):
 return ob('M-51 4C-51 -61 51 -63 51 4C72 28 43 41 32 31Q14 47 0 34Q-18 46 -34 31C-52 42 -69 22 -51 4Z',[rosa,cacau][i],5)+arc('M-38 -7Q-32 -24 -15 -29',['#ffdeec','#d58b61'][i],8)
def pote(arte,cor):
 return g(arte+ob('M-65 0H65L54 49Q52 56 44 56H-44Q-52 56 -54 49Z',cor,5)+rect(-68,-3,136,12,6,WHITE,4)+spark(0,32,.5,WHITE),75,55)
cone=ob('M-45 52H45L6 153Q1 164 -6 153Z','#ffc96d',5)+arc('M-30 77L12 119M-15 68L23 105M28 77L-14 119M15 68L-22 105','#d08330',4)
for i in range(2):
 s(f'sabor-{i}',pote(bola(i),['#ea547a','#b46c43'][i]),150,120)
 for j in range(3):s(f'gelato-{i}-{j}',g(cone+g(bola(i)+doce(j),0,46),65,4),130,170)
for j in range(3):s(f'doce-{j}',pote(g(doce(j),0,0,1.13),[MINT,RED,BLUE][j]),150,120)
loja=rect(9,66,922,589,42,CREAM)+b(20,210,900,155,25,'#ffedcc')+b(20,392,900,244,30,'#d4f5f3')
for i in range(10):
 x=10+i*92
 loja+=ob(f'M{x} 83L{x+46-i*10} 14H{x+128-i*10}L{x+92} 83V108q-46 67 -92 0Z',RED if i%2==0 else WHITE,4)
for y in [337,570]:loja+=rect(54,y,832,28,12,'#cd7745',4)+b(60,y,818,9,4,'#ffb563')
s('sorveteria',loja+spark(125,229)+spark(816,245,.7,RED)+spark(466,209,.62,MINT),940,666)
def grade(n,m,x,y,dx,dy,cor):
 return rect(10,10,x+n*dx+2,y+m*dy+2,32,WHITE)+''.join(b(x+18+i*dx,y+17+j*dy,dx-14,dy-14,21,cor if j%2==0 else '#e5f2ff') for i in range(n) for j in range(m))
s('cardapio',grade(3,2,182,139,228,217,'#ffebf0'),890,595)
def borda(w,h):
 return rect(6,6,w-12,h-12,23,GOLD,3)+b(13,13,w-26,h-26,17,CREAM)
s('linha-gelato',borda(680,211),680,211)
for i in [2,3,4,5,6,8,9]:
 s(f'quantia-{i}',ring(75,75,66,GOLD)+label(str(i),75,108,95,NAVY,118),150,150)
def roupa(i):
 cor=[GOLD,'#ec587a','#57c3bf'][i]
 return ob('M40 15L60 9Q73 31 90 9L110 15L143 43L125 70L113 62V130Q75 137 37 130V62L23 70L7 43Z',cor,5)+arc('M57 13Q72 42 94 13M42 121H108',WHITE,6)+[spark(74,69,.78,WHITE),d(73,67,19,WHITE)+d(80,61,17,cor),arc('M38 60H112M38 81H112',WHITE,10)][i]
def bermuda(j):
 return ob('M23 25H126L138 116L83 124L75 74L65 124L11 116Z',[BLUE,'#18ad71','#a879dc'][j],5)+arc('M25 43H125M19 104L58 109M90 109L130 104',WHITE,5)+arc('M74 44l-9 17M74 44l10 14',CREAM,5)
s('armario',rect(9,9,850,550,39,WHITE)+''.join(arc(f'M183 {152+260*i}L669 {103+174*j}',[ORANGE,MINT][i],7)for j in range(3)for i in range(2))+''.join(g(roupa(i),50,82+i*260)for i in range(2))+''.join(g(bermuda(j),665,28+j*174)for j in range(3)),870,570)
A='ela pode escolher';T=at('para não esquecer',.23);L='como combinar';F='mostre nos dedos'
r=inicia([act(H,229,147,1.14),act(B,1661,240,1.1,A)])
intro(A)
put('sorveteria',490,184,1,A,T)
for i,t in enumerate([at('morango'),at('chocolate')]):put(f'sabor-{i}',656+362*i,315,1.71,t,T)
for i,t in enumerate(['granulado','calda','confete']):put(f'doce-{i}',589+286*i,562,1.55,at(t),T)
gest(H,at('morango'),'apresentar',2.1,alvo='sabor-0')
gest(B,'quantos sorvetes diferentes','pensar',2.13)
def gelato(de,ate,key,novo):
 put('cardapio',478,216,1,de,ate,key,seca=True)
 for i in range(2):put(f'sabor-{i}',501,413+217*i,1,de,ate,key+'-s'+str(i),seca=True)
 for j in range(3):put(f'doce-{j}',709+228*j,240,.97,de,ate,key+'-t'+str(j),seca=True)
 if novo:
  put('linha-gelato',673,368,1,'cada sabor ganha','cada linha tem','primeira',seca=True)
  put('linha-gelato',673,585,1,'cada linha tem',ate,'segunda',seca=True)
 elif de:put('linha-gelato',673,368,1,de,ate,'linha-um',pulsar=['cada sabor ganhou'])
 for i,v in enumerate(['morango','chocolate']):
  for j,cob in enumerate(['granulado','calda','confete']):
   t=v+' com '+cob
   put(f'gelato-{i}-{j}',717+j*228,379+i*217,1.09,t if novo else de,ate,key+'-casca-'+str(i)+str(j),**({} if novo else dict(seca=True)))
   if novo and j==2:snd(t)
gelato(T,L,'sabores',True)
shot('sabores',1.52,949,509,T,'seis sorvetes','detalhe')
put('quantia-3',1362,414,.75,'três e mais','cada sabor ganha','um-trio')
put('quantia-3',1362,632,.75,'mais três','cada sabor ganha','outro-trio')
put('quantia-6',877,51,1,'seis sorvetes','cada sabor ganha')
gest(H,'seis sorvetes','apresentar',2.15,alvo='quantia-6')
put('armario',525,224,1,L,F)
shot('armario',1.48,960,511,L,F,'detalhe')
gelato(F,None,'lembrete',False)
gest(B,at('sabor ganhou',.17,fim=True),'mostrar-tres',3.44,junto=True)
gest(H,at('três para cada',.35),'mostrar-tres',2.38)
finish('ideia',[('sorveteria','Debinha escolhe entre dois sabores e três coberturas.'),('sabores','A primeira linha recebe todas as coberturas antes de trocar de sabor.'),('armario','Cada camiseta pode ir com cada bermuda.'),('lembrete','Debinha mostra nos dedos quantas casquinhas há na primeira linha.')])


# Lanches. Um ingrediente por coluna e o mesmo cadeado que a criança encontra na atividade.
def pao(i):
 if i==0:return ob('M-77 0Q-76 -28 -43 -34Q0 -44 43 -34Q77 -28 77 0Q77 30 39 31H-39Q-77 30 -77 0Z','#ffaf45',4)+arc('M-45 -23l17 29M-10 -27L7 4M26 -26L43 3','#fff0b9',8)
 if i==1:return ob('M-61 -5Q-87 -48 0 -48Q87 -48 61 -5V26Q61 38 48 38H-48Q-61 38 -61 26Z','#c4763a',4)+p('M-49 -10Q-65 -35 0 -35Q65 -35 49 -10V25H-49Z',CREAM)
 return ob('M-69 11Q-65 -37 0 -40Q63 -37 69 11Q66 34 0 34Q-66 34 -69 11Z','#d88846',4)+arc('M-48 -7Q-31 -30 -21 -13Q-7 4 5 -13Q22 -34 43 -10',WHITE,8)
def recheio(j):
 if j==0:return ob('M-70 -8L9 -30L72 -9V8L-6 28L-70 10Z',GOLD,4)+p('M-64 -9L9 -27L65 -9L-6 9Z','#ffeb68')+d(-22,-9,5,ORANGE)+d(16,-18,5,ORANGE)
 if j==1:return ob('M-71 -7Q-62 -36 -24 -22Q18 -34 66 -14Q86 13 31 21Q-6 35 -27 18Q-70 26 -71 -7Z',rosa,4)+arc('M-57 -6Q-55 -19 -33 -15M5 12Q38 19 59 1','#ffe6ee',6)
 return ob('M-64 -17Q-6 28 57 -28L62 -35L71 -30L64 -20Q36 48 -44 14Q-64 6 -68 -12Z',GOLD,4)+arc('M-32 6Q13 21 48 -10','#fff5b3',6)
def tranca():
 return arc('M29 54V30A21 21 0 1 1 71 30V54',NAVY,10)+rect(16,43,68,49,10,GOLD,5)+d(50,64,7,NAVY)+b(47,66,6,13,2,NAVY)
s('bloqueio',tranca(),100,100)
s('tabela-paes',grade(3,3,187,105,223,157,'#fff1d3'),880,600)
for i in range(3):
 s(f'pao-{i}',g(pao(i),85,55),170,105)
 s(f'recheio-{i}',g(recheio(i),85,42),170,84)
 for j in range(3):
  s(f'lanche-{i}-{j}',g(pao(i),85,86,.95)+g(recheio(j),85,72,1.08)+g(pao(i),85,41,.86),170,130)
s('conta-lanches',rect(6,6,434,94,32,GOLD)+label('9 − 1 = 8',223,79,74,NAVY,405),446,106)
s('linha-lanche',borda(662,151),662,151)
def simbolo(i):
 return [
 ob('M0 -35L11 -11L38 -10L17 8L24 34L0 20L-24 34L-17 8L-38 -10L-11 -11Z',GOLD,4),
 ob('M7 -33C-2 -7 5 12 32 14C5 55 -51 15 -25 -21Q-13 -36 7 -33Z','#9869ff',4),
 ob('M0 33C-67 -6 -19 -48 0 -20C18 -48 65 -7 0 33Z',RED,4),
 ob('M0 -34Q39 8 19 25Q0 43 -19 25Q-39 8 0 -34Z',SKY,4),
 ob('M-1 -35L-31 7H-5L-10 35L30 -8H6L15 -35Z',ORANGE,4)][i]
def moldura(i):
 return [ring(0,0,43,WHITE,5),rect(-42,-42,84,84,6,WHITE,5),ob('M0 -49L49 39H-49Z',WHITE,5),ob('M0 -49L49 0L0 49L-49 0Z',WHITE,5)][i]
def quadro(m):
 n=8-m
 grid=rect(9,9,832,751 if m==5 else 654,33,'#edfff5')
 for i in range(n):
  x=251+i*209 if m==5 else 227+i*156
  grid+=b(x-71,25,142,91,18,'#b5e5d1')+g(moldura(i),x,70,.77)
 for j in range(m):
  y=176+j*105
  grid+=rect(29,y-45,106,90,16,WHITE,3)+g(simbolo(j),82,y)
  for i in range(n):
   x=251+i*209 if m==5 else 227+i*156
   grid+=b(x-72,y-45,144,90,12,WHITE)
   if m==4 and (i,j)==(1,2):
    grid+=g(moldura(1),x,y,.7)+g(simbolo(2),x,y,.59)+arc(f'M{x-37} {y-35}l74 70m-74 0l74 -70','#cb4140',9)+g(tranca(),x+20,y-6,.52)
 if m==4:grid+=b(34,554,770,86,16,WHITE)+label('Toque em um símbolo',419,613,47,NAVY,660)
 return grid
for m in [4,5]:s('quadro-'+str(m),quadro(m),852,775 if m==5 else 680)
for i in range(5):
 for j in range(4):
  s(f'par-{i}-{j}',g(moldura(j)+g(simbolo(i),0,8 if j==2 else 0,.46 if j==2 else .61),55,55,.93),110,110)
for i,col in zip([2,5,10],['#93dafe','#d0affc','#ffba97']):
 s('cedula-'+str(i),rect(8,8,235,109,14,col,7)+rect(19,19,213,87,8,col,2)+label('R$ '+str(i),126,86,61,NAVY,198),251,125)
s('valor-seis',rect(7,7,235,106,22,WHITE)+label('6 reais',125,81,58,NAVY,210),249,120)
s('grupos-pagar',rect(9,9,404,211,21,'#e2edff')+rect(475,9,404,211,21,'#e2edff')+label('dá para pagar',212,71,43,NAVY,361)+label('não dá',677,71,43,NAVY,355),890,230)
s('resumo-sete',rect(7,7,496,95,26,CREAM)+label('2 + 5 = 7',255,81,77,NAVY,452),510,110)
s('dez-maior',rect(7,7,263,95,26,CREAM)+label('10 > 6',139,79,69,NAVY,220),278,110)
s('opcoes-pares',label('Quantos pares?',144,57,35,NAVY,272)+''.join(rect(300+i*160,8,139,71,18,WHITE,3)+label(str(k),369+i*160,61,48,NAVY,116)for i,k in enumerate([8,15,18])),780,86)

A='agora o Dedé';P=at('primeiro a tabela',.26);T='agora é a sua vez';Q='na outra tabela';N='no desafio';R='vamos testar';U='então seis';W='toque em cada preço'
r=inicia([act(H,229,147,1.14),act(D,1687,186,1.08,A,T)])
gelato(None,A,'lembranca',False)
gest(H,1.1,'apresentar',2.2,alvo='lembranca')
put('tabela-paes',518,240,1,A,T,'padaria')
for i,t in enumerate(['pão francês','pão de forma','pão doce']):
 put(f'pao-{i}',539,389+i*157,.97,at(t),T)
for j,t in enumerate(['queijo','presunto','banana']):
 put(f'recheio-{j}',757+j*223,264,.95,at(t),T)
gest(D,'ele não gosta','pensar',2.4)
put('bloqueio',981,692,.98,'com presunto','agora tiro','proibido',frente=True)
s('trancado',g(tranca(),66,23,.95)+arc('M48 13L174 129M174 13L48 129','#e54a4c',10),220,145)
put('trancado',942,675,1,'agora tiro',T,'tirado',pulsar=['só a casa do cadeado'])
gest(H,'quantos lanches','e-agora',1.98)
shot('padaria',1.52,958,533,P,'nove menos','detalhe')
for i,k in enumerate(['três seis','seis nove','nove casas']):
 fim=['seis nove','nove casas','agora tiro'][i]
 put('quantia-'+str(3*(i+1)),1415,401+157*i,.57,k,'agora tiro','conta-'+str(i),seca=True)
 put('linha-lanche',720,359+157*i,1,k,fim,'linha-pao-'+str(i),seca=True)
 for j in range(3):
  if (i,j)!=(2,1):put(f'lanche-{i}-{j}',745+223*j,369+157*i,.98,k,T,seca=True)
put('conta-lanches',723,98,1,'oito lanches',T)
gest(H,'monte a tabela','apresentar',2.2,alvo='tirado')
put('quadro-5',537,135,1,T,Q,'primeira-tabela')
shot('primeira-tabela',1.24,959,522,'são cinco','conte os pares','detalhe')
put('dedo',569,315,.95,at('toque na estrela',.26),'olha como','indica-estrela',seca=True,frente=True)
for j in range(3):put(f'par-0-{j}',742+j*209,265,.84,at('olha como',.09*j),Q,'estrela-'+str(j))
snd('olha como','clique',.17)
put('dedo',571,421,.94,'faça o mesmo','conte os pares','indica-lua',frente=True)
for j in range(3):put(f'par-1-{j}',742+j*209,370,.84,'outros símbolos',Q,'lua-'+str(j))
for i in range(2,5):
 for j in range(3):put(f'par-{i}-{j}',742+j*209,265+i*105,.84,at('conte os pares',.22*(i-2)),Q,f'outros-{i}-{j}')
put('opcoes-pares',574,792,1,'escolha o número',Q)
put('quadro-4',534,184,1,Q,N,'outra-tabela')
shot('outra-tabela',1.35,957,528,Q,N,'detalhe')
put('dedo',568,575,.94,'pule a casa','conte só','indica-coracao',frente=True)
for j in [0,2,3]:put(f'par-2-{j}',715+j*156,524,.84,'conte só',N,'coracao-'+str(j))
put('grupos-pagar',520,593,1,N,None,'resposta')
for i,(valor,t) in enumerate(zip([2,5,10],['de dois reais','uma de cinco','uma de dez'])):
 put('cedula-'+str(valor),553+i*284,226,1,t,None,pulsar=[[at('dois ou cinco',.21),'juntos'],['cinco sozinhos','juntos'],['a nota de dez']][i])
put('valor-seis',831,394,1,'pagar seis reais',W,'preco',mover=[move('grupo não dá',1073,683,.75,44)])
shot('resposta',1.35,955,502,R,U,'detalhe')
put('resumo-sete',551,96,.95,'já dão sete',U)
put('dez-maior',1118,96,.95,'passa de seis',U)
gest(H,'então seis','apresentar',2.6,alvo='resposta')
put('valor-seis',831,394,1,W,None,'repete',mover=[move('grupo certo',1073,683,.54)])
put('dedo',912,464,1,W,'a cada preço','tocar',mover=[move('depois no grupo',1150,709,.55)],frente=True)
finish('ideia-1',[('padaria','Um pão por linha e um recheio por coluna.'),('proibido','Dedé marca com cadeado o pão doce com presunto.'),('primeira-tabela','A estrela monta uma linha com três pares.'),('outra-tabela','O coração pula o quadrado bloqueado.'),('resposta','Dois e cinco já passam de seis e a nota de dez também.')])


# Três camisetas e duas bermudas. A contagem de peças é útil, mas responde a outra pergunta.
s('cama-viagem',rect(17,96,862,525,46,'#9c543d')+rect(10,41,876,522,56,CREAM)+rect(180,11,540,120,48,WHITE)+rect(5,120,886,461,38,'#aedbec')+''.join(b(19,163+j*71,858,16,7,'#cbe9ed') for j in range(6))+rect(5,561,886,65,24,'#be774e')+d(44,594,8,GOLD)+d(850,594,8,GOLD),902,640)
s('ideia-cinco',ring(387,152,13,WHITE,4)+ring(353,128,19,WHITE,4)+rect(8,8,363,103,41,WHITE)+label('3 + 2 = 5',189,83,66,NAVY,341),410,176)
for i in range(3):s('blusa-'+str(i),roupa(i),150,150)
for j in range(2):s('short-'+str(j),bermuda(j),150,150)
s('mala-pares',grade(2,3,179,121,284,171,'#ffefcc'),774,655)
s('linha-roupa',borda(555,163),555,163)
for i in range(3):
 for j in range(2):s(f'look-{i}-{j}',g(bermuda(j),24,73,.67)+g(roupa(i),18,2,.75),150,165)
A='três camisetas';B2='duas bermudas';O='oba';Q='será que são cinco';V=at('somar conta',.3);K='cada camiseta pode ir';F='então quando';X='diga em voz alta';Y=at('a camiseta amarela',.32)
r=inicia([act(H,229,147,1.14),act(D,1677,205,1.05)])
# O alinhador atribuiu o “Oba” à pausa da voz guia. Substituir a interjeição inteira.
r['tratamentoVoz']=dict(sha256='0ac73662104e955d77737dec68b9c16fe769ac7f4904c1dde769c3a0333101f7',tempos=[[4.4,4.4],[5.4,4.68],[5.47,5.32],[5.63,5.63]])
r['dialogos']=[dict(ator=D,fala='Oba, dá para montar cinco roupas diferentes!',tomada='fala-dede-exp-mat-7',retiming=[[0,0],[.52,.72],[.78,.78],[1.05,1.05]])]
put('cama-viagem',512,212,1,None,V,'cama',seca=True)
for i in range(3):put('blusa-'+str(i),588+264*i,367,1.46,at(A,.12*i),V,'separada-'+str(i))
for j in range(2):put('short-'+str(j),719+263*j,580,1.46,at(B2,.15*j),V,'avulsa-'+str(j))
put('ideia-cinco',1164,62,.98,'montar cinco',V,'ideia')
gest(D,O,'apresentar',2.05,alvo='cama')
gest(H,Q,'pensar',3.57,junto=True)
put('mala-pares',542,190,1,V,None,'mala',seca=True)
for i in range(3):put('blusa-'+str(i),566,339+171*i,.94,V,None,'modelo-'+str(i),seca=True)
for j in range(2):put('short-'+str(j),823+284*j,195,.78,V,None,'bermuda-'+str(j),seca=True)
shot('mala',1.44,953,510,V,F,'detalhe')
for i,k in enumerate(['dois quatro','quatro seis','seis então']):
 fim=['quatro seis','seis então',F][i]
 put('linha-roupa',737,324+i*171,1,k,fim,'realce-'+str(i),seca=True)
 put('quantia-'+str(2*(i+1)),1330,356+171*i,.67,k,'monte a tabela','total-'+str(i),seca=True)
for i in range(3):
 for j in range(2):
  w=[K if not j else 'cada bermuda','quatro seis','seis então'][i]
  put(f'look-{i}-{j}',804+j*284,330+171*i,.92,w,None,f'par-roupa-{i}-{j}',frente=True,seca=True)
snd('seis então','madeira',.15)
gest(H,F,'apresentar',2.3,alvo='mala')
gest(D,'monte a tabela','apresentar',1.57,alvo='mala')
put('linha-roupa',737,324,1,X,None,'linha-camiseta',pulsar=['primeira camiseta'])
gest(H,X,'escuta',4.79,junto=True)
for j,t in enumerate(['bermuda azul','também com a verde']):
 put('dedo',828+284*j,454,.92,t,['também com a verde','duas roupas diferentes'][j],'aponta-look-'+str(j),frente=True,seca=True)
gest(D,'duas roupas diferentes','mostrar-dois',1.68)
finish('conferir',[('cama','Dedé separa cinco peças em cima da cama.'),('ideia','A soma conta peças avulsas.'),('mala','Cada linha combina uma camiseta com duas bermudas.'),('linha-camiseta','A primeira linha mostra duas roupas com a camiseta amarela.')])
