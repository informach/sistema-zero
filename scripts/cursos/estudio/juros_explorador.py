"""A Vila das Moedas. A mesa do jogo e o vídeo usam as mesmas peças."""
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
 (DEST/f'olitef-explorador-fundamentos-a07-p{parte:02}.json').write_text(json.dumps(c.r,ensure_ascii=False,indent=2)+'\n','utf8')

def inicia(atores):
 c.r=start(atores)
 c.r['cenario']='clube-vila-rua'
 return c.r
def faixa(text,w=410,cor=WHITE):
 return rect(8,7,w-17,96,23,cor)+label(text,w/2,76,60,NAVY,w-44)

def ficha(x=0,y=0,k=1):
 return g(ring(58,58,51,BLUE)+d(58,58,40,SKY)+d(58,58,35,BLUE)+spark(58,58,.92,WHITE),x,y,k)
s('ficha-azul',ficha(),119,119)
banco=g(item('bank'),16,0,1.82)+ficha(130,137,.83)+g(item('coin'),13,144,.77)
trilhas=rect(7,7,267,95,24,'#d8ecff')+rect(7,123,267,95,24,'#dbfff0')
for i in range(2):
 trilhas+=ficha(49+97*i,13,.7)+g(item('coin'),48+97*i,128,.7)
extras=dict(bancoVila=(banco,240,244),trilhasJuros=(trilhas,286,230))
for nome,(svg,w,h) in extras.items():s(nome.lower(),svg,w,h)
(ART/'explorador/juros-vila.json').write_text(json.dumps({n:f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}">{a}</svg>' for n,(a,w,h) in extras.items()},indent=2)+'\n','utf8',newline='\n')


def quadro(linhas,completo):
 a=rect(8,8,1030,376,32,CREAM)
 for j,linha in enumerate(linhas):
  for i,txt in enumerate(linha):
   if i==j==0:continue
   x=[25,387,601,816][i]
   w=347 if not i else 204
   a+=b(x,32+110*j,w,100,23,WHITE if i*j else '#d7edff')
   v=txt if not j or i<=completo else '?'
   a+=label(v,x+w/2,100+110*j,59 if i and j else 51,NAVY,w-27)
 return a
pegou=[['','Início','1ª','2ª'],['Pegou','10','10','10'],['A devolver','10','11','12']]
trilha=[['','Início','1ª','2ª'],['Simples','2','4','6'],['Compostos','2','4','8']]
for valor in range(1,4):
 s('rodadas-'+str(valor),quadro(pegou,valor),1049,395)
 s('comparar-'+str(valor),quadro(trilha,valor),1049,395)
s('banco-fichas',''.join(ficha(i%5*108,i//5*117,.88) for i in range(10)),548,227)
s('juro',faixa('Juro',218,GOLD),218,111)
s('taxa',faixa('Taxa',252,WHITE),252,111)
s('destaque-ouro',arc('M10 83A73 73 0 1 0 156 83A73 73 0 1 0 10 83',DARK,11),166,166)
s('juro-simples',faixa('Juro simples',512),512,113)
s('juro-composto',faixa('Juros compostos',591),591,115)

a='Na brincadeira da Vila'
m='A cada rodada que ele esperar'
z=at('Ué por que',-.75)
p0='Essa ficha a mais'
q='Se ele pagar'
n='depois da primeira rodada'
v='Depois da segunda rodada'
t='Então das doze'
l=at('São duas uma',.31)
u='E como o banco'
f='Usou uma taxa'
r=inicia([act(H,224,135,1.11),act(D,1664,202,1.02,a),act(Z,620,195,.75,z,p0)])
intro(a)
r['dialogos']=[dict(ator=Z,fala='Ué, por que devolver mais do que pegou?',tomada='fala-zappy-exp-fin-7',retiming=[[0,0],[.30,.14],[.32,.26],[.42,.6],[.92,.94],[1.05,1.12],[1.09,1.29],[1.58,1.31],[1.60,1.43],[1.62,1.54],[1.67,1.67],[1.81,1.81],[3,3]])]
r['tratamentoVoz']=dict(sha256='b260d22052c8b14581e94c500c710c934a09196f200560826acf121a49d69b10',tempos=[[16.67,16.67],[17.28,17.03],[17.52,17.52],[19.14,19.14],[19.64,19.61],[19.9,19.87],[20.27,20.27]])
gest(H,.59,'apresentar',1.69)
put('bank',756,200,3.5,a,q)
put('banco-fichas',663,623,1,'Dedé pegou dez',q,'emprestimo',mover=[move(at('pegou dez fichas',.27),921,610,.93,46)])
gest(D,'tudo de uma vez','cara-curiosa',1.98)
put('coin',1255,333,1.08,'terá que devolver',q,'extra')
put('juro',1216,463,1,p0,q)
gest(H,'Boa pergunta','apresentar',1.67)
put('rodadas-1',449,145,1,q,'vai devolver dez')
put('rodadas-2',449,145,1,'vai devolver dez','chega mais uma',seca=True)
put('rodadas-3',449,145,1,'chega mais uma',None,seca=True)
put('banco-fichas',578,575,1,q,u,'principais')
put('coin',1166,622,1,'dez e mais uma',u,'primeiro')
put('coin',1317,622,1,'chega mais uma',u,'segundo')
shot('principais',1.21,978,469,n,t,'detalhe')
gest(H,t,'escuta',3.99,junto=True)
gest(D,t,'pensar',4.12,junto=True)
gest(H,l,'mostrar-dois',1.89)
gest(D,l,'mostrar-dois',1.97)
put('destaque-ouro',1143,599,1,l,u,'foco-um')
put('destaque-ouro',1294,599,1,at('São duas uma',.77),u,'foco-dois')
s('periodo',faixa('Por rodada',392,CREAM),392,115)
put('periodo',1069,742,.92,f,None)
put('taxa',452,734,1,f,None)
put('percentual-10',713,734,1,'Aqui a taxa',None)
for i in range(10):put('ficha-azul',519+i*83,601,.65,u,None,'base-'+str(i))
put('coin',1369,582,.91,u,None,'acrescimo')
gest(D,'Aqui a taxa','cara-curiosa',2.25)
finish(1,[('bank','Localizar o banco de brincadeira.'),('emprestimo','Receber dez fichas.'),('extra','Observar o custo de esperar.'),('juro','Dar nome ao acréscimo.'),('rodadas-2','Comparar a primeira possibilidade de pagamento.'),('rodadas-3','Ver quanto devolver se esperar duas rodadas.'),('foco-dois','Contar apenas os juros.'),('taxa','Relacionar uma ficha a dez por cento.')])

def pinheiro(x,y,k):
 return g(b(0,0,20,129,9,NAVY)+ob('M10 -140L-78 78H98Z',DARK,5)+p('M10 -134L-44 -4L-22 -16L9 13L31 -19L63 -6Z',WHITE),x,y,k)
morro=rect(8,8,1273,684,39,'#a2dffb')
morro+=cloud(440,99,1.32)+cloud(824,71,.9)+pinheiro(1098,413,1.3)+pinheiro(956,412,.73)
morro+=p('M14 189L1274 605V654Q1274 686 1242 686H48Q14 686 14 655Z',WHITE)+arc('M11 188L1277 606',NAVY,7)+arc('M127 274L1024 572','#bae4ff',21)
s('morro',morro,1294,708)
bola=ring(173,173,161,WHITE,9)+arc('M157 303Q274 315 303 200','#c3e6ff',26)+d(81,143,16,'#c6ebff')+d(122,106,12,'#bee1f9')
s('neve',bola,346,346)
s('trilhas',rect(9,9,1097,209,35,'#dfedff')+rect(9,258,1097,207,35,'#dbfaef')+label('Simples',148,130,54,NAVY,255)+label('Compostos',148,375,50,NAVY,259),1124,484)
s('somar-duas',faixa('+ 2',201,CREAM),201,113)
s('dobrar',faixa('Dobrar',287,CREAM),287,113)
for i in [1,2]:
 s('vez-'+str(i),rect(8,9,400,116,32,BLUE)+label(str(i)+'ª',176,97,80,WHITE)+arc('M272 64H344M315 37L344 64L315 94',WHITE,12),422,136)

a='A bola de neve'
m='Vamos mudar a regra'
u='Na trilha de cima'
v='Na trilha de baixo'
q='Na primeira rodada quantas'
n=at('Duas porque havia',.32)
j='Na próxima rodada'
i='Quando o juro novo'
p0='Dobrou porque'
l='Uma dívida deixada'
e='Agora é a sua vez'
z='Comece pelas dez'
y='Toque na primeira'
w='depois na segunda'
f='Depois compare as duas'
r=inicia([act(H,209,130,1.12)])
put('rodadas-3',518,215,1,None,a)
put('coin',912,643,1.18,'sempre uma ficha','Esse é o juro','juros-a')
put('coin',1069,643,1.18,'por rodada porque','Esse é o juro','juros-b')
put('juro-simples',796,658,1,'Esse é o juro',a)
gest(H,1.31,'apresentar',1.54)
put('morro',321,146,1,a,m)
put('neve',379,276,1,a,m,'bola-neve',mover=[dict(move(at(a,0),379,276,.03),proporcao=.25),dict(move(at('que desce o morro',.01),714,285,1.42),proporcao=.59),dict(move(at('quanto maior ela fica',.06),1188,320,2.91),proporcao=1)])
shot('morro',1.16,963,500,a,m,'detalhe')
put('trilhas',445,302,1,m,l)
put('percentual-100',789,123,1,'de cem por cento por rodada',l)
put('somar-duas',1188,346,.91,'entram sempre mais',j)
put('dobrar',1171,596,.91,'ou seja o grupo',j)
for faixa,nome in enumerate(['ficha-azul','coin']):
 for pos in range(6+faixa*2):
  if pos<2:inicio=at('imagine duas trilhas',.47*pos+.12*faixa)
  elif pos<4:inicio=at('entram sempre mais',.33*(pos-1)) if faixa==0 else at('Duas porque havia',.41+.45*(pos-2))
  elif faixa==0:inicio=at('a de cima soma',.2+.47*(pos-4))
  else:inicio=at('a de baixo dobra',.35+.37*(pos-4))
  put(nome,750+pos*98,363+faixa*247,.76,inicio,l,'pista-'+str(faixa)+'-'+str(pos),mover=[move(dict(inicio,offset=inicio['offset']+.07),733+pos*98,363+faixa*247,.27,13)])
gest(H,'Cada uma começa','mostrar-dois',1.94)
shot('trilhas',1.23,995,463,u,q,'detalhe')
gest(H,q,'escuta',3.72,junto=True)
gest(H,n,'mostrar-dois',1.74)
shot('trilhas',1.26,1007,456,j,i,'detalhe')
put('juro-composto',717,798,.93,'o nome é juros compostos',l)
gest(H,p0,'apresentar',1.82)
put('morro',582,177,.74,l,z,'volta-neve')
put('neve',702,226,.43,l,z,'bola-final',mover=[move(at(l,.5),1309,427,2.44)])
gest(H,e,'apresentar',1.45)
put('rodadas-1',450,218,1,z,w,'inicial')
put('rodadas-2',450,218,1,w,'Quanto foi acrescentado','uma',seca=True)
put('rodadas-3',450,218,1,'Quanto foi acrescentado',f,'duas',seca=True)
put('vez-1',783,662,1,z,w)
put('vez-2',783,662,1,w,'Quanto foi acrescentado',seca=True)
put('cursor',1279,727,.72,y,'Quanto foi acrescentado','demonstrar',mover=[move(at(y,.17),1057,729,.49),move(at(w,.12),1103,785,.23),move(at(w,.47),1058,735,.41)])
put('comparar-1',429,212,1,f,None)
put('vez-1',766,668,1,f,None,'passo-final')
gest(H,f,'cara-curiosa',2.31)
finish(2,[('rodadas-3','Lembrar a regra do empréstimo.'),('bola-neve','Observar a bola crescer ladeira abaixo.'),('trilhas','Começar com a mesma quantidade.'),('somar-duas','Somar sempre duas.'),('dobrar','Duplicar a quantidade da trilha de baixo.'),('juro-composto','Lembrar que juros acumulados entram no cálculo.'),('demonstrar','Abrir as rodadas.'),('comparar-1','Comparar as duas regras.')])
