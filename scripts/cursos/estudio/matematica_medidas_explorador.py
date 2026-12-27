"""Detetives dos números e das formas. Litro, quilo e metro."""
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
 save('detetive-medidas-'+n,a,w,h)
def put(n,x,y,k,de,ate,key=None,**opts):add('detetive-medidas-'+n,x,y,k,de,ate,key or n,**opts)
def finish(parte,events):
 c.r['situacoes']=[dict(acao=t,ilustracao=k) for k,t in events]
 salvar_json(DEST/f'video-29-{parte}.json',c.r)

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


def copo(cheio=True):
 return ob('M6 7H151L134 181Q133 194 119 194H39Q24 194 23 181Z','#dcf7ff',8)+(p('M17 26Q54 40 91 29T140 26L127 179Q126 186 118 186H38Q31 186 30 179Z',CYAN) if cheio else '')+arc('M34 40L44 153',WHITE,11)+arc('M5 7H152',NAVY,9)
def jarra(ml):
 a=arc('M276 145C415 80 424 338 281 306',NAVY,43)+arc('M276 145C415 80 424 338 281 306',SKY,27)
 a+=ob('M10 11H301L295 66V392Q295 424 263 424H84Q50 424 50 392V68L10 23Z','#e4f7ff',10)
 if ml:
  y=414-ml*.31
  a+=p(f'M60 {y}H285V390Q285 414 259 414H87Q60 414 60 390Z','#3dbffe')+b(60,y,225,8,4,'#2496db')
 a+=arc('M79 140V343',WHITE,16)+arc('M55 103H291',RED,10)+label('1 L',170,80,64,'#b92642',160)
 return a
def maca():
 return ob('M105 53C17 1 -18 100 36 174Q63 210 102 186C181 234 233 65 170 43Q143 33 105 53Z','#fa5266',8)+arc('M104 61Q102 31 83 11',NAVY,9)+ob('M109 38Q113 1 165 8Q163 42 109 38Z',MINT)+arc('M36 106Q35 73 62 69',WHITE,14)
def melancia():
 a=ring(170,170,159,'#3bb56c',9)
 for x in [-1,1]:
  a+=group(arc('M25 27Q118 165 25 313M85 59Q179 163 86 282',DARK,20),f'translate(170 0) scale({x} 1)')
 a+=arc('M68 115Q84 79 120 63','#a1ed87',15)
 return a+ob('M148 194H431A142 139 0 0 1 148 194Z','#54bf74',8)+p('M161 201H418A129 119 0 0 1 161 201Z',CREAM)+p('M174 202H405A116 106 0 0 1 174 202Z',RED)+''.join(d(x,y,7,NAVY) for x,y in [(222,228),(267,260),(291,230),(317,268),(360,230)])
def balanca():
 return ob('M13 9H414Q401 67 253 67V89H172V67Q42 67 13 9Z','#a1c6ef',9)+ob('M28 280L53 109Q57 82 86 82H343Q371 82 376 109L398 280Z',RED,9)+rect(85,126,264,110,17,NAVY,5)+b(14,264,397,36,13,NAVY)
s('maca',maca(),210,206)
s('melancia',melancia(),440,350)
s('balanca',balanca(),426,310)
s('copo',copo(),160,200)
s('vazio',copo(False),160,200)
def peso(n,txt,x,y,t,u):
 s(n,label(txt,132,72,69,WHITE,225),264,100)
 put(n,x+85,y+133,1,t,u)
def pacote():
 a=ob('M12 8H481L462 63V540L481 604H12L25 540V63Z',YEL,9)+b(20,25,450,13,6,ORANGE)+b(20,567,450,13,6,ORANGE)
 for i in range(2):
  a+=g(ring(86,86,78,'#ee9149',6)+''.join(d(x,y,11,'#743628') for x,y in [(78,38),(58,89),(126,66),(97,125),(128,108),(42,62)]),85+i*120,61+i*9)
 a+=rect(48,255,394,262,18,WHITE)+label('Biscoitos',245,317,52,NAVY,360)+label('200 g',245,382,66,NAVY,339)+arc('M68 401H419',NAVY,3)+label('Sódio por porção',245,445,39,NAVY,337)+label('90 mg',245,498,52,NAVY,330)
 return a
s('pacote',pacote(),493,612)

A='colocar um litro';C='ele vai usar';Q='quantas vezes';U=at('litro e mililitro',.24);T='o dedé enche o copo';M='e pra saber quanto';P='olha o pacote';L='vamos voltar';Y=at('mil mililitros é a mesma',.25)
r=inicia([act(H,229,147,1.14),act(D,1660,183,1.08,A)])
r['tratamentoVoz']=dict(sha256='16bef687caaee3cd6ee7d1227624a901c4f389b104745a8f5308ed286904e569',tempos=[[11.42,11.42],[12.35,12.03],[12.43,12.43],[39.67,39.67],[39.89,40.11],[40.78,40.43],[41.35,41.35],[48.12,48.12],[48.13,48.51],[48.66,48.68],[49.1,49.1]])
intro(A)
for ml in range(0,1251,50):s('jarra-'+str(ml),jarra(ml),420,440)
put('jarra-0',557,292,1.03,A,T,'litro')
foco('risco',602,377,264,46,'olha a marca',C,GOLD)
put('copo',1092,399,1.49,C,T,'medida')
faixa('rotulo','200 mL',1210,725,'nele cabem',T,315,59)
gest(D,'este copo','apresentar',2.22,alvo='medida')
gest(H,Q,'escuta',6.28,junto=True)
gest(D,Q,'pensar',6.11,junto=True)
faixa('equivale','1 L = 1 000 mL',760,777,'aqui na jarra',T,519,58)
shot('litro',1.24,956,539,U,T,'detalhe')
# O mesmo copo se inclina cinco vezes sobre a boca da jarra.
instantes=[('despeja a água',.02),('novo e despeja',.11),('lá vai mais',.02),('mais um oitocentos',-.09),('e agora mil',-.22)]
def despejo(i,dt=0):
 t,f=instantes[i]
 return at(t,f+dt)
put('jarra-0',735,366,1,T,M,'comeco',seca=True)
for i in range(5):
 proximo=despejo(i+1,-.22) if i<4 else M
 t=T if not i else despejo(i,-.22)
 # Gire sobre a boca do copo. A água sobe até a marca e a contagem fica visível.
 n='verter-'+str(i)
 s(n,group(copo(),'translate(31 177) rotate(-98 7 7)'),254,220)
 put('copo',1051,146,.93,t,despejo(i,.19),'encher-'+str(i),seca=True,mover=[dict(move(despejo(i,-.165),993,207,.15),graus=-32),dict(move(despejo(i,-.01),936,256,.14),graus=-67),dict(move(despejo(i,.135),917,312,.051),graus=-98)])
 put(n,889,146,.94,despejo(i,.19),despejo(i,.88),seca=True)
 if i==0:s('deitado',group(copo(False),'translate(31 177) rotate(-98 7 7)'),254,220)
 put('deitado',889,146,.94,despejo(i,.88),despejo(i,1.19),'virou-'+str(i),seca=True,mover=[dict(move(despejo(i,.9),1007,82,.13),graus=48),dict(move(despejo(i,1.04),1221,129,.14),graus=98)])
 put('vazio',1051,146,.93,despejo(i,1.19),proximo,'esvaziou-'+str(i),seca=True)
 altura=465-62*i
 s('fluxo-'+str(i),arc(f'M94 10Q6 13 7 94V{altura}',CYAN,16),106,altura+14)
 put('fluxo-'+str(i),822,316,1,despejo(i,.2),despejo(i,.87),seca=True,frente=True)
 for j in range(4):
  ml=200*i+(j+1)*50
  put('jarra-'+str(ml),735,366,1,despejo(i,.46+.11*j),despejo(i,.57+.11*j) if j!=3 else (M if i==4 else despejo(i+1,.46)),'altura-'+str(ml),seca=True)
 n='conta-'+str(i)
 s(n,ring(42,42,36,YEL)+label(str(i+1),42,60,53,NAVY,59),84,84)
 put(n,521,297+96*i,1,despejo(i,.85),M)
 faixa('soma-'+str(i),str((i+1)*200)+' mL',1303,526,despejo(i,.83),M if i==4 else despejo(i+1,.83),287,56,CREAM,seca=True)
shot('comeco',1.16,960,504,T,'chegou na marca','detalhe')
faixa('chegou','1 L = 1 000 mL',943,821,'chegou na marca',M,549,60,GOLD)
gest(D,'o dedé encheu','comemorar',1.94)
put('balanca',493,533,1,M,P)
put('maca',597,246,1,M,P,mover=[move('põe a maçã',597,337,.75)])
peso('peso-maca','150 g',493,533,'cento e cinquenta',P)
put('balanca',996,533,1,'agora a melancia',P,'outra')
put('melancia',987,205,1,'agora a melancia',P)
peso('peso-melancia','3 kg',996,533,'três quilos',P)
faixa('quilo','1 kg = 1 000 g',960,103,'um quilo é',P,550,57)
put('pacote',714,156,1,P,L)
shot('pacote',1.21,960,521,P,L,'detalhe')
foco('gramas',804,473,312,84,'aqui está o peso','e essa medida',BLUE)
foco('sodio',768,561,381,112,'e essa medida','mil miligramas formam',BLUE)
faixa('miligrama','1 000 mg = 1 g',960,791,'mil miligramas formam',L,536,62,CREAM)
put('jarra-1000',705,196,1.36,L,None,'retorno')
gest(H,'diga em voz','escuta',6.89,junto=True)
gest(D,'diga em voz','apresentar',6.92,alvo='retorno',junto=True)
faixa('resposta','1 L = 1 000 mL',960,818,Y,None,609,62,GOLD)
finish('ideia',[('litro','Encontrar a marca de um litro.'),('medida','Comparar com a capacidade do copo.'),('equivale','Trocar de unidade.'),('comeco','Preencher a jarra em cinco etapas.'),('conta-4','Conferir o quinto copo.'),('peso-maca','Pesar em gramas.'),('peso-melancia','Pesar em quilos.'),('sodio','Distinguir gramas de miligramas no rótulo.'),('retorno','Recuperar a medida de um litro.')])


# A régua usa dez intervalos em 1 cm. A formiga mede cinco.
def regua(passo,rot):
 a=rect(7,7,10*passo+100,180,17,YEL,6)
 for i in range(11):
  x=57+i*passo
  a+=arc(f'M{x} 11v{66 if i%5==0 else 42}',NAVY,6)
  if i in rot:a+=label(rot[i],x,147,56,NAVY,107)
 return a
s('regua',regua(81,{0:'0',10:'1'}),924,194)
s('lapis',g(ob('M0 30L87 4H735Q755 4 755 24V48Q755 64 735 64H87Z',PINK,6)+p('M88 7H681V61H88Z',YEL)+p('M89 46H677V61H89Z',ORANGE)+p('M4 31L88 7V61Z','#fed6a6')+p('M1 32L36 20V43Z',NAVY)+b(672,6,36,58,2,'#d9e8f9'),5,2),768,70)
def formiga():
 a=arc('M58 116L28 57L8 39M80 112L82 43L114 14',NAVY,9)+d(8,39,8,NAVY)+d(114,14,8,NAVY)
 for i in range(3):
  a+=arc(f'M{140+i*62} 158l-32 34l-9 41h-22M{152+i*62} 155l31 42l10 36h21',NAVY,10)
 a+=ob('M219 129C268 53 411 91 399 157C389 220 253 225 219 150Z','#86472e',9)
 a+=arc('M310 97Q261 145 307 199M364 111Q322 159 357 192',YEL,16)
 a+=ring(182,146,49,'#ba6040')+ring(74,137,67,'#dd7343')+ring(51,127,21,WHITE,5)+d(44,125,11,NAVY)+d(41,119,4,WHITE)+arc('M39 167Q65 185 81 152',NAVY,7)
 return a
s('formiga',formiga(),405,240)
s('trena',b(80,9,72,55,16,NAVY)+rect(8,38,185,209,56,ORANGE,8)+ring(101,135,65,BLUE)+ring(101,135,30,WHITE),205,256)
def relogio():
 return ring(104,104,96,BLUE)+d(104,104,81,WHITE)+arc('M104 32V44M176 104H164M104 176V164M32 104H44',NAVY,7)+arc('M104 104L148 59',ORANGE,10)+arc('M104 104L65 79',NAVY,14)+d(104,104,11,NAVY)
s('relogio',relogio(),208,208)
def controlesJogo():
 return g(controles(),0,166)
def copos(valor):
 a=rect(7,6,1065,618,37,WHITE,5)+g(jarra(valor),411,12,.65)
 a+=label(str(valor)+' mL'+(' · passou da marca' if valor>1000 else ''),540,349,49,NAVY if valor<=1000 else RED,735)
 for i in [0,1]:a+=contador(i,100+i*447,381,[500,250][i],(valor//500 if not i else int(valor==1250)),True)
 return a+controlesJogo()
def contador(i,x,y,valor,qt,agua=False):
 a=rect(x,y,387,201,28,WHITE,4)
 if agua:a+=g(copo() if not i else copo(False)+p('M23 98H133L126 181H32Z',CYAN),x+70,y+10,.4)
 a+=label(str(valor)+(' mL' if agua else ' cm'),x+193+35*agua,y+69,54,NAVY,219)
 a+=bot('−',x+28,y+100,116,WHITE,BLUE)+label(str(qt),x+193,y+160,63,NAVY,67)+bot('+',x+242,y+100,116,BLUE,WHITE)
 return a
def fitas(total):
 a=rect(7,6,1065,618,37,WHITE,5)+b(104,53,697,87,13,'#c2410c')+label('1 metro',452,113,55,WHITE,422)+b(104,159,874,86,10,'#daeaff')
 x=104
 for i in range(total//50):
  a+=rect(x,159,346,86,10,'#ffd49e',3)+label('50 cm',x+173,216,43,NAVY,255)
  x+=348
 a+=label(str(total)+' cm',540,333,56,NAVY,600)
 for i,num in enumerate([50,20,10]):a+=g(contador(i,7,7,num,total//50 if not i else 0),33+343*i,376,.83)
 return a+controlesJogo()
def sala():
 return rect(6,8,90,71,4,SKY,3)+rect(14,18,26,28,2,BLUE,2)+rect(56,18,28,39,2,ORANGE,3)+ob('M7 56H94L98 90H2Z','#ffd6a2',3)+arc('M17 74H84M22 68L15 74L22 80M78 68L85 74L78 80',NAVY,5)
def corrida():
 return arc('M70 86V8M3 88H96M31 57L23 72L8 67M31 57L49 66L56 83M12 43L25 30L43 35L52 46L62 36',NAVY,7)+arc('M38 34L29 54',RED,17)+ring(47,17,11,'#ffcf89',3)+rect(69,8,27,27,1,WHITE,2)+''.join(b(69+i%3*9,8+i//3*9,9,9,0,NAVY) for i in range(0,9,2))
imgs=[sala(),g(maca(),1,2,.47),group(g(ob('M37 17H63V68L50 94L37 68Z',YEL,2)+b(37,6,26,18,7,PINK)+p('M45 84H55L50 94Z',NAVY)),'rotate(45 50 50)'),corrida(),group(rect(3,32,94,38,4,YEL,3)+arc('M12 32V50M25 32V45M38 32V50M51 32V45M64 32V50M77 32V45M90 32V50',NAVY,3),'rotate(-38 50 50)'),rect(6,65,69,18,0,YEL,3)+arc('M6 63V89M16 66V74M26 66V71M36 66V74',NAVY,3)+g(b(80,9,72,55,16,NAVY)+rect(8,38,185,209,56,ORANGE,8)+ring(101,135,65,BLUE)+ring(101,135,30,WHITE),38,10,.29),g(balanca()+d(215,182,58,WHITE)+arc('M215 182L180 149',NAVY,14),1,10,.23),g(relogio(),2,2,.46)]
def ficha(i,x,y,sel=False):
 txt=['o chão da sala','o peso da maçã','um lápis','o tempo da corrida','régua','trena','balança','relógio'][i]
 return g(rect(5,5,241,169,21,'#ffefba' if sel else WHITE,5)+g(imgs[i],72,14,1.03)+label(txt,125,153,33,NAVY,219),x,y)
s('base-pares',rect(7,6,1065,618,37,WHITE,5)+controlesJogo()+''.join(rect(20+i*260,228,252,373,20,'#e6f2ff',4)+ficha(i+4,21+260*i,233) for i in range(4)),1080,735)
A='um litro é o mesmo';R='e pra medir';Q='quantos pedaços';C=at('um metro tem',.25);ZP=at('e uma formiga eu',-.18);M='pra uma formiga';L='com a mesma régua';T='para uma sala';F='para saber o peso';O='para marcar';J='no jogo';V='na rodada das fitas';K='no desafio';P='peso da maçã';Y=at('a balança agora',.28)
r=inicia([act(H,229,147,1.14),act(B,1660,216,1.09,R),act(Z,1640,238,.86,ZP,'encoste o zero')])
r['dialogos']=[dict(ator=Z,fala='E uma formiga, eu meço em metros?',tomada='fala-zappy-exp-mat-29')]
r['tratamentoVoz']=dict(sha256='1889240eb321d3d1ca194e28af92e95836c3933564de264ce2936828ca2c3f9d',tempos=[[36.48,36.48],[36.7,37.14],[37.44,37.48],[38.46,38.46],[109.04,109.04],[109.41,109.43],[109.42,109.83],[109.49,109.95],[110.15,110.14],[110.39,110.39]])
intro(A)
put('jarra-1000',586,229,.93,A,R,'lembranca')
faixa('litro','1 L = 1 000 mL',733,682,A,R,432,55)
put('balanca',1003,333,1,'na balança um',R)
s('massa',ring(105,40,36,NAVY)+d(105,40,15,SKY)+ob('M9 170L36 57H173L202 170Z',BLUE)+label('1 kg',105,134,58,WHITE,132),211,179)
put('massa',1110,166,1,'na balança um',R)
peso('peso','1 kg',1003,333,'na balança um',R)
faixa('equivale-kg','1 kg = 1 000 g',1215,682,'na balança um',R,433,56)
s('fita',rect(5,6,984,101,17,ORANGE)+label('1 metro',497,80,65,WHITE,710),996,114)
put('fita',462,298,1,R,ZP)
for i,t in enumerate(['vinte e cinco cinquenta','cinquenta setenta','setenta e cinco','cem quatro']):
 n='parte-'+str(i)
 s(n,rect(4,4,239,92,11,[SKY,PINK,YEL,TEAL][i],4)+label('25 cm',123,66,53,NAVY,208),247,100)
 put(n,831,549,1,'pedaços de vinte' if not i else 'vamos juntar',ZP,mover=[move(at('vamos juntar',i*.66),466+i*247,717,.58,34),move(t,466+i*247,465,.44)])
 faixa('total-'+str(i),str((i+1)*25),590+247*i,590,at(t,.42),ZP,175,57,CREAM)
gest(H,Q,'escuta',4.53,junto=True)
gest(B,Q,'pensar',4.46,junto=True)
faixa('metro','100 cm',960,142,C,ZP,334,61)
gest(B,'quatro pedaços','comemorar',1.69)
put('formiga',753,377,1,ZP,L,mover=[move('melhor usar',555,334,1.6)])
r['camera'].append(dict(alvo=Z,plano='proximo',zoom=1,centroX=960,centroY=540,entradaS=0,saidaS=0,de=ZP,ate='encoste o zero',compor=[dict(ids=[B],ocultar=True,firme=True)]))
gest(H,ZP,'escuta',2.94)
put('regua',498,584,1,'encoste o zero',L)
shot('regua',1.48,960,510,'encoste o zero',L,'detalhe')
for i in range(2):
 s('limite-'+str(i),arc('M5 5V220',BLUE,8),11,225)
 put('limite-'+str(i),550+405*i,369,1,['encoste o zero','até a outra ponta'][i],L)
for i,t in enumerate(['um dois três','dois três quatro','três quatro cinco','quatro cinco milímetros','cinco milímetros']):
 n='intervalo-'+str(i)
 s(n,b(2,2,71,45,7,BLUE)+label(str(i+1),37,39,39,WHITE,57),75,50)
 put(n,558+81*i,593,1,t,L,seca=True)
faixa('milimetros','5 mm',755,195,'cinco milímetros',L,289,62)
faixa('cm','10 mm = 1 cm',1214,195,'dez milímetros',L,501,62)
s('regua-cm',rect(7,7,940,150,16,YEL)+''.join(arc(f'M{54+i*42} 9v{63 if i%5==0 else 43}',NAVY,5)+label(str(i),54+i*42,119,32,NAVY,39) for i in range(21)),954,164)
put('regua-cm',486,538,1,L,T)
put('lapis',536,440,1,L,T)
shot('regua-cm',1.53,960,548,L,T,'detalhe')
marcaL=rect(4,4,821,72,12,YEL,3)+''.join(arc(f'M{10+20*i} 4v{40 if i%5==0 else 21}',NAVY,3) for i in range(41))
s('comprida',marcaL,830,81)
put('comprida',542,536,1,T,F)
put('trena',1184,343,1,T,F,mover=[move('uso a trena',1299,340,.8)])
put('balanca',746,491,1,F,O,'pesar')
put('maca',853,297,1,F,O)
peso('maca-peso','150 g',746,491,F,O)
put('relogio',711,211,2.35,O,J)
# Mantenha os controles no mesmo quadro da atividade.
for i,(qt,t,u) in enumerate([(0,J,'que escolheu'),(500,'que escolheu','se passar da marca'),(1000,'se passar da marca','da marca toque'),(1250,'da marca toque','pra tirar um'),(1000,'pra tirar um',V)]):
 s('jarra-jogo-'+str(i),copos(qt),1080,735)
 put('jarra-jogo-'+str(i),420,156,1,t,u,seca=True)
for i,(x,t,u) in enumerate([(878,'toque no sinal de mais','olha a água'),(878,at('se passar da marca',-.37),at('se passar da marca',.26)),(1325,at('da marca toque',-.28),'no sinal de menos'),(1103,'sinal de menos','tirar um copo')]):
 toque('acionar-'+str(i),x,676,t,u)
toque('confere',1043,837,'toque em conferir','responda à pergunta')
for i,(q,t,u) in enumerate([(0,V,'mais pra juntar'),(50,'mais pra juntar','compare as pontas'),(100,'compare as pontas',K)]):
 s('fita-jogo-'+str(i),fitas(q),1080,735)
 put('fita-jogo-'+str(i),420,156,1,t,u,seca=True)
for i,t in enumerate(['mais pra juntar','compare as pontas']):
 toque('juntar-'+str(i),707,657,at(t,-.4),at(t,.32))
s('iguais',arc('M9 8V229',DARK,12),18,242)
put('iguais',1212,172,1,'as pontas a fita',K)
put('base-pares',420,156,1,K,None)
for i in range(4):
 s('ficha-'+str(i),ficha(i,0,0),253,181)
for i in [1,2]:s('acesa-'+str(i),ficha(i,0,0,True),253,181)
a1='no lápis e';a2='régua viu';a3='nele de novo';a4='outro lugar'
for i in [0,1,3]:
 put('ficha-'+str(i),441+260*i,179,1,K,P if i==1 else None,'inicio-'+str(i),seca=True,mover=[move(a2,571+260*(i if i!=3 else 2),179,.33)])
put('ficha-2',961,179,1,K,a1,'lapis-solto',seca=True)
put('acesa-2',961,179,1,a1,a2,'selecionado',seca=True)
put('ficha-2',441,572,1,a2,a3,'pares-2',seca=True)
put('acesa-2',441,572,1,a3,a4,'troca',seca=True)
put('ficha-2',441,572,1,a4,None,'manter',seca=True)
put('acesa-1',831,179,1,P,Y,'fruta',seca=True)
put('ficha-1',961,572,1,Y,None,'balanca-maca',seca=True)
for i,(x,y,t,u) in enumerate([(1089,290,'toque no lápis','depois na régua'),(564,504,'depois na régua','viu onde'),(564,679,'toque nele','escolha outro'),(951,290,'e pra saber o peso','qual instrumento'),(1081,521,Y,'agora descubra')]):
 toque('seleciona-'+str(i),x,y,t,u)
shot('base-pares',1.28,960,525,K,'e pra saber o peso','detalhe')
gest(H,'qual instrumento','escuta',4.59,junto=True)
gest(B,'qual instrumento','pensar',4.64,junto=True)
foco('escolhida',959,388,251,355,Y,'depois pense',GOLD)
finish('aplicar',[('lembranca','Rever o litro e o quilo.'),('fita','Comparar a fita com a medida de um metro.'),('parte-3','Juntar as pontas.'),('formiga','Medir desde o zero.'),('intervalo-4','Contar os espaços entre marcas.'),('trena','Escolher a unidade adequada.'),('jarra-jogo-1','Encher e tirar água.'),('fita-jogo-2','Comparar pontas.'),('pares-2','Tocar na figura e no instrumento.'),('escolhida','Escolher a balança para pesar.')])
