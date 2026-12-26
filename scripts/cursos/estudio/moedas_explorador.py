"""Cédulas, moedas e troco. A mesa do jogo e o vídeo usam as mesmas peças."""
import json
import re
import clube_explorador as c
from clube_explorador import (
 BASE,H,B,D,Z,NAVY,BLUE,SKY,MINT,DARK,CREAM,WHITE,GOLD,ORANGE,RED,
 g,d,b,rect,ring,ob,arc,p,label,save,spark,at,act,add,move,snd,
 start,gest,shot,intro,cloud,tree,flower,group
)
DEST=BASE/'art/aulas/receitas/olitef-explorador-fundamentos'
DEST.mkdir(parents=True,exist_ok=True)
ART=BASE/'packages/member-shell/src/components/activity-library/games'
vila=json.loads((ART/'vila/art.json').read_text('utf8'))
def item(key):
 # Converter a raiz em grupo para manter traços e curvas no EdiSVG.
 return re.sub(r' (viewBox|xmlns|width|height)="[^"]*"','',vila[key].split('>',1)[0]).replace('<svg','<g')+'>'+vila[key].split('>',1)[1].replace('</svg>','</g>')
def s(n,a,w=120,h=120):save('vila-'+n,a,w,h)
def put(n,x,y,k,de,ate,key=None,**opts):add('vila-'+n,x,y,k,de,ate,key or n,**opts)
def finish(parte,events):
 c.r['situacoes']=[dict(acao=t,ilustracao=k) for k,t in events]
 (DEST/f'olitef-explorador-fundamentos-a02-p{parte:02}.json').write_text(json.dumps(c.r,ensure_ascii=False,indent=2)+'\n','utf8')

def moeda(n):
 base={1:GOLD,5:'#e29666',10:'#f1ce65',25:'#ffdc78',50:'#d9e4ed'}[n]
 face=base if n!=1 else '#edf6fa'
 return ring(81,81,72,base,5)+d(81,81,58,NAVY)+d(81,81,55,face)+label(str(n),81,100 if n!=1 else 96,74,NAVY)+label('real' if n==1 else 'centavos',81,120,18,NAVY,74)+arc('M26 53Q32 38 49 28',WHITE,5)
def nota(n):
 base={2:'#97ceff',5:'#d6b5fa',10:'#ff9b9e',20:'#ffda6a',50:'#edb480',100:'#79e0df',200:'#bebfc7'}[n]
 return rect(6,6,253,126,16,base)+b(21,21,223,96,12,'#fffaf1')+spark(46,68,.66,base)+label(str(n),142,96,87,NAVY,147)+spark(222,68,.66,base)
for n in [1,5,10,25,50]:s('metal-'+str(n),moeda(n),162,162)
for n in [2,5,10,20,50,100,200]:s('papel-'+str(n),nota(n),268,140)
def pilha(k,n):
 return ''.join(g(moeda(n),116-39*(k-1)+78*j,2+j%2*24,.57) for j in range(k))
ilust={'doisCinquenta':pilha(2,50),'quatroCinquenta':pilha(4,50),'quatroVinteCinco':pilha(4,25),
 'valorSuco':g(moeda(1),30,5,.58)+g(moeda(1),122,5,.58)+g(moeda(50),220,12,.5),
 'valorBala':g(moeda(50),101,2,.67),'valorCinco':g(nota(5),57,2,.81)}
# Os números ficam maiores nos cartões pequenos do jogo.
extras={}
for nome,elementos in ilust.items():
 s(nome.lower(),elementos,330,120)
 extras[nome]='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 330 120">'+elementos+'</svg>'
(ART/'explorador/moedas-vila.json').write_text(json.dumps(extras,indent=2)+'\n','utf8',newline='\n')
def inicia(atores):
 c.r=start(atores)
 c.r['cenario']='clube-vila-rua'
 return c.r
def faixa(text,w=410,cor=WHITE):
 return rect(8,7,w-17,96,23,cor)+label(text,w/2,76,60,NAVY,w-44)
s('igual',arc('M12 26H100M12 69H100',NAVY,18),116,96)
s('mais',arc('M10 55H100M55 10V100',NAVY,15),112,112)
s('valor-real',faixa('100 centavos'),410,116)
s('aro-valor',arc('M81 6A75 75 0 1 1 80 6Z',BLUE,6),162,162)
for n in [25,50,75,100]:s('soma-'+str(n),faixa(str(n)+' centavos',440,GOLD),445,115)
s('equiv',g(moeda(1),24,27,1.12)+g(arc('M12 26H100M12 69H100',NAVY,18),239,85,.69)+g(moeda(50),335,38,1)+g(moeda(50),503,38,1)+g(arc('M12 26H100M12 69H100',NAVY,18),687,85,.69)+''.join(g(moeda(25),795+n%2*129,n//2*124,.77) for n in range(4)),1057,255)
a='Mas qual'
m='No Brasil'
q='As de papel'
w='As de metal'
u='O centavo é'
i='cem centavos juntos'
y='Então a moeda'
j='quem diz'
f='Olha só'
t='E quantas'
l=at('Quatro Vinte',.27)
h='Muda a quantidade'
r=inicia([act(H,185,136,1.09),act(B,568,223,.98,t,h),act(Z,1577,236,.85,at(y,-.58),f)])
r['dialogos']=[dict(ator=Z,fala='Então a moeda maior é sempre a que vale mais?',tomada='fala-zappy-exp-fin-2')]
put('coin',778,252,3,None,a,'ficha')
gest(H,1.1,'apresentar')
put('avo',1123,226,1.37,a,q)
put('wallet',649,306,2.97,a,q)
put('metal-1',756,138,.94,m,q,'real')
put('wallet',820,272,2.27,q,'dois cinco','aberta')
for n,(v,em) in enumerate(zip([2,5,10,20,50,100,200],['dois cinco','dois cinco dez','dez vinte cinquenta','vinte cinquenta','cinquenta cem','cem e duzentos','duzentos reais'])):
 put('papel-'+str(v),399+288*(n%4)+(145 if n>=4 else 0),236+161*(n//4),1,at(em,.8) if v==5 else em,u,'nota-'+str(v))
shot('nota-2',1.41,958,450,'dois cinco',u,'detalhe')
for n,(v,em,tam) in enumerate(zip([1,5,10,25,50],['Aqui tem uma','cinco dez vinte e cinco','dez vinte e cinco','vinte e cinco e cinquenta','cinquenta O centavo'],[1.01,.83,.76,.95,.87])):
 put('metal-'+str(v),475+n*212,605+(1-tam)*81,tam,em,u,'moeda-'+str(v))
put('metal-1',606,310,1.75,u,at(y,-.44),'unidade')
put('igual',908,397,1,i,at(y,-.44),'vale')
put('valor-real',1052,392,1,i,at(y,-.44))
put('metal-5',540,261,2.2,at(y,-.44),f,'grande')
put('metal-10',1003,278,2,at(y,-.44),f,'pequena')
for n,(x,yy,k) in enumerate([(540,261,2.2),(1003,278,2)]):put('aro-valor',x,yy,k,'o número escrito',f,'leia-'+str(n))
shot('grande',1.68,931,438,j,f,'detalhe')
put('doiscinquenta',383,306,2.21,f,t)
put('igual',1002,380,1,f,t,'equivale')
put('duvida',1003,383,.85,t,l,'quantas')
put('metal-1',1191,290,1.71,f,l,'quanto')
put('metal-25',745,343,1.32,t,l,'vintec')
gest(H,t,'escuta',2.52,junto=True)
gest(B,at('Mostre nos dedos',.23,fim=True),'pensar',2.64,junto=True)
gest(H,l,'mostrar-quatro',2.49)
gest(B,l,'mostrar-quatro',2.46)
shot(H,1.59,619,395,l,'Vinte e cinco cinquenta','medio-da-professora')
conta=['Vinte e cinco cinquenta','cinquenta setenta','setenta e cinco','cem Muda']
for n,em in enumerate(conta):
 put('metal-25',759+n*172,307,.99,em,h,'contagem-'+str(n))
 put('soma-'+str((n+1)*25),876,534,1,em,conta[n+1] if n<3 else h,'passo-'+str(n),seca=True)
put('equiv',473,318,1.05,h,None)
shot('equiv',1.51,1017,454,h,None,'detalhe')
finish(1,[('avo','Localizar o dinheiro da avó.'),('nota-2','Ler as notas.'),('moeda-1','Reconhecer moedas.'),('valor-real','Ligar real e centavos.'),('grande','Comparar 5 e 10 centavos.'),('doiscinquenta','Somar duas moedas.'),('contagem-3','Somar quatro moedas.'),('equiv','Conferir três maneiras de formar um real.')])
def padaria():
 return rect(10,11,580,310,32,'#ffdc94')+b(32,49,536,249,27,CREAM)+rect(7,302,590,61,12,'#c98d6e')+g(item('bread'),83,44,2.09)+g(faixa('R$ 6',222),316,104)
s('padaria',padaria(),607,374)
s('troco',faixa('Troco',246,GOLD),249,117)
s('pao',item('bread'))
s('relogio',arc('M70 76H844',NAVY,13)+''.join(ring(70+193*n,76,53,WHITE)+label(str(n+6),70+193*n,96,64,NAVY) for n in range(5)),920,145)
s('volta',arc('M10 45H223M187 11L224 45L187 81',DARK,16),237,94)
s('seis',faixa('R$ 6',210),214,117)
s('quatro',faixa('R$ 4',210,GOLD),214,117)
s('duas-notas',g(nota(5),6,5,.88)+g(nota(5),61,133,.88),303,267)
s('quatro-reais',''.join(g(moeda(1),162*(n%2),162*(n//2)) for n in range(4)),327,327)
a='e com as cédulas'
m='Hoje Dedé foi'
q='e na carteira dele'
w='Vou pagar'
u='uma parte volta para ele'
i='Essa parte que volta'
y='O padeiro conta'
j='sete oito'
f='Quantos reais'
t=at('Quatro O troco',.31)
l='duas cédulas de dois reais'
h='Para conferir'
e='Deu certo'
r=inicia([act(H,236,127,1.13),act(D,1614,203,1.02,m,None)])
r['dialogos']=[dict(ator=D,fala='Vou pagar com uma de dez!',tomada='fala-dede-exp-fin-2')]
put('equiv',560,293,1.06,None,a)
put('duas-notas',536,255,1.25,a,m)
put('igual',969,387,1.24,'valem uma de dez',m,'mesmo')
put('papel-10',1188,289,1.59,'valem uma de dez',m,'nota')
put('padaria',485,242,1.04,m,y)
put('wallet',1166,320,1.87,q,'Dez é mais')
put('papel-10',1156,330,1.07,w,y,'entrega',mover=[move('uma de dez Dez',561,537,1,-89)])
put('volta',1119,466,1.14,u,y)
put('troco',1125,327,1,i,y)
gest(H,i,'apresentar',1.5)
put('relogio',488,476,1,y,l,'linha')
put('pao',472,243,1.56,y,l,'seis-reais')
put('papel-10',1201,276,1,y,j,'ate-dez')
for n,em in enumerate(['sete oito','oito nove','nove dez','dez Quantos']):
 put('metal-1',705+193*n,210,.57,em,l,'moeda-volta-'+str(n),mover=[move(at(em,.03),705+193*n,335,.38)])
 snd(at(em,.43),'madeira',.13)
shot('linha',1.59,948,435,'Conte comigo',f,'detalhe')
gest(H,f,'escuta',1.92,junto=True)
gest(D,at(f,.33),'pensar',2.75,junto=True)
gest(H,t,'mostrar-quatro',1.77)
gest(D,t,'mostrar-quatro',1.69)
put('troco',795,652,1.03,t,l,'devolveu')
for n in range(2):put('papel-2',564,256+161*n,1.05,l,h,'dois-'+str(n))
put('igual',888,359,1.24,'ou quatro moedas',h,'equivale')
put('quatro-reais',1072,226,1.11,'ou quatro moedas',h)
put('seis',473,364,1,h,e)
put('mais',731,373,.84,'com o troco Seis',e)
put('quatro',859,364,1,'com o troco Seis',e)
put('igual',1101,378,1,'dá dez',e,'soma')
put('papel-10',1246,362,.91,'dá dez',e,'dez')
shot('seis',1.58,993,450,h,e,'detalhe')
put('pao',656,249,2.59,e,None,'comprado')
put('wallet',1135,362,1.81,e,None,'bolso')
put('quatro',1123,187,1,e,None,'guardado',mover=[move('o troco está no bolso',1146,351,.9)])
gest(D,e,'comemorar',1.7)
finish(2,[('duas-notas','Comparar cinco mais cinco com dez.'),('padaria','Descobrir o preço do pão.'),('entrega','Acompanhar o pagamento do Dedé.'),('volta','Mostrar a direção do troco.'),('linha','Contar a partir de seis.'),('moeda-volta-3','Conferir as moedas.'),('quatro-reais','Reconhecer o mesmo valor em moedas.'),('soma','Somar o preço e o troco.')])
s('juice',item('juice'))
s('candy',ob('M33 58L8 36L8 86L33 70ZM87 58L112 36L112 86L87 70Z','#f779ab',4)+ring(60,62,32,'#fa5183',4)+arc('M60 61C59 53 51 62 58 68C71 78 83 54 66 46Q52 39 42 57',WHITE,6))
s('etiqueta',rect(9,8,526,167,29,WHITE)+d(42,91,13,SKY),546,187)
for nome,txt in [('letra','R'),('cifrao','$'),('digito','6'),('dois','2'),('virgula',','),('final','50')]:
 s(nome,label(txt,98,133,125,NAVY),194,167)
s('reais',faixa('reais',237,GOLD),240,113)
s('centavos',faixa('centavos',337,SKY),343,115)
s('par',arc('M24 6H165Q186 6 186 27V110Q186 132 163 132H24Q6 132 6 110V26Q6 6 24 6Z',DARK,10),196,141)
s('bala',faixa('R$ 0,50',408),413,118)
s('barato',g(moeda(1),7,6,.85)+g(moeda(1),151,6,.85)+g(moeda(50),382,11,.75),512,147)
def painel(cartoes,titulos,nomes):
 a=rect(6,6,1113,534,42,WHITE)+label(titulos[0],556,93,64,NAVY,1033)
 for n,(chave,nome) in enumerate(zip(cartoes,nomes)):
  x=32+362*n
  a+=rect(x,138,335,180,25,'#e6f5ff',4)+g(ilust[chave],x+34,147,.80)+label(nome,x+165,285,34,NAVY,303)
 for n,titulo in enumerate(titulos[1:]):
  largura=1000/(len(titulos)-1)
  a+=g(faixa(titulo,largura,[SKY,MINT,GOLD][n]),(1124-1050)/2+(largura+23)*n,384)
 return a
s('grupos',painel(['doisCinquenta','quatroCinquenta','quatroVinteCinco'],['Quanto vale cada grupo?','Vale 1 real','Vale 2 reais'],['Duas de 50 centavos','Quatro de 50 centavos','Quatro de 25 centavos']),1128,550)
s('etiquetas',painel(['valorSuco','valorBala','valorCinco'],['Qual etiqueta combina?','R$ 5,00','R$ 2,50','R$ 0,50'],['2 reais e 50 centavos','50 centavos','5 reais']),1128,550)
s('separar',rect(7,7,1114,534,31,WHITE)+g(item('bread'),248,6,1.17)+label('Pão por 6 reais',622,114,66,NAVY)+rect(42,180,499,308,29,'#d9ebff')+rect(587,180,499,308,29,'#d4f9eb')+label('Fica na padaria',288,250,47,NAVY)+label('Troco',825,250,47,NAVY)+''.join(g(item('coin'),78+84*(n%5),285+88*(n//5),.68) for n in range(10)),1128,550)
a='Na do pão'
m='um R um cifrão'
q='O cifrão é'
w='Juntos o R'
u='Na etiqueta do suco'
i='O que fica antes'
y='Quanto custa o suco'
j=at('Dois reais e cinquenta',.29)
f='E a bala'
t='Agora é a sua vez'
l='Depois separe'
h='Por último'
r=inicia([act(H,220,139,1.11),act(D,1642,213,1.01,None,t)])
for n,obj in enumerate(['pao','juice','candy']):
 put(obj,513+n*328,271,2.02,None,a,'vitrine-'+str(n))
 put('etiqueta',513+n*328,522,.43,None,a,'et-'+str(n))
put('pao',464,248,2.98,a,u)
put('etiqueta',835,304,1.13,a,f)
put('letra',862,316,1.08,m,f,'erre')
put('cifrao',945,316,1.08,'um cifrão e o número',f)
put('digito',1113,316,1.08,'o número seis',u)
put('par',924,336,1.08,w,u,'marcado')
put('reais',912,566,.98,'querem dizer reais',u,'unidade')
shot('etiqueta',1.65,934,453,m,u,'detalhe')
put('juice',484,269,2.83,u,f)
put('dois',1065,316,1.08,'um dois uma',f)
put('virgula',1121,316,1.08,'uma vírgula',f)
put('final',1204,316,1.08,'um cinquenta',f)
put('reais',1038,552,.8,i,j)
put('centavos',1221,552,.8,'o que fica depois',j)
shot('juice',1.53,1009,449,u,y,'detalhe')
gest(H,y,'escuta',2.38,junto=True)
gest(D,'Diga em voz alta','pensar',2.67,junto=True)
put('barato',862,530,1,j,f,'moedas')
gest(D,at('Dois reais e cinquenta',.52),'comemorar',1.53)
put('candy',510,242,2.83,f,t)
put('bala',922,291,1.16,'Nela está escrito',t)
put('metal-50',1057,488,1.09,'Zero reais',t,'metade')
shot('bala',1.71,973,420,'Zero reais',t,'detalhe')
put('grupos',453,193,1,t,l)
put('separar',453,193,1,l,h)
put('etiquetas',453,193,1,h,None)
gest(H,t,'apresentar',1.25)
shot('grupos',1.53,1017,460,'Toque num grupo',l,'detalhe')
shot('separar',1.53,1017,460,l,h,'detalhe')
shot('etiquetas',1.53,1017,460,h,None,'detalhe')
finish(3,[('pao','Reler o preço do pão.'),('cifrao','Reconhecer o cifrão ao lado do R.'),('virgula','Distinguir reais de centavos.'),('moedas','Ler o preço do suco.'),('metade','Relacionar 50 centavos com meio real.'),('grupos','Reunir as moedas.'),('separar','Separar o troco.'),('etiquetas','Associar os preços às etiquetas.')])
