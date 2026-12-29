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
 (DEST/f'olitef-explorador-fundamentos-a12-p{parte:02}.json').write_text(json.dumps(c.r,ensure_ascii=False,indent=2)+'\n','utf8')

def inicia(atores):
 c.r=start(atores)
 c.r['cenario']='clube-vila-rua'
 return c.r
def faixa(text,w=410,cor=WHITE):
 return rect(8,7,w-17,96,23,cor)+label(text,w/2,76,60,NAVY,w-44)

cadeado=arc('M27 51V39C27 -2 93 -2 93 39V51',NAVY,17)+arc('M27 51V39C27 -2 93 -2 93 39V51',WHITE,6)+rect(12,47,96,63,15,GOLD)+d(60,72,12,NAVY)+arc('M60 73V92',NAVY,10)
def medidor(x,y):
 return ring(60,60,50,WHITE)+arc('M24 56A36 36 0 0 1 96 56',MINT,11)+arc(f'M60 64L{x} {y}',RED,10)+d(60,64,9,NAVY)
ponteiro=medidor(86,38)
misto=g(cadeado,1,0,.71)+g(ponteiro,37,38,.7)
def moedas(n):
 return ''.join(g(item('coin'),x,y,.54) for x,y in ([(0,43),(56,43)] if n==2 else [(0,55),(56,55),(28,0)]))
rede=rect(7,10,106,81,5,WHITE,5)+b(13,17,94,73,4,'#b8f6ef')+''.join(arc(f'M{26+i*22} 17v70',DARK,3) for i in range(4))+''.join(arc(f'M14 {32+i*22}h92',DARK,3) for i in range(3))+arc('M9 90h102',NAVY,6)
bola=ring(60,60,49,WHITE)+ob('M60 35L82 52L74 79H46L38 52Z',NAVY,3)
for i in range(5):
 bola+=group(p('M39 15Q60 5 81 15L72 24H48Z',NAVY)+arc('M60 23V45',NAVY,4),f'rotate({72*i} 60 60)')
gol=rede+g(bola,41,39,.66)
extras=dict(bolaVila=bola,golVila=gol,mistoVila=g(moedas(2),0,-8,.92)+g(bola,39,43,.65),tresVila=moedas(3),posVila=ponteiro,preVila=cadeado,hibridoVila=misto)
for n,a in extras.items():s(n.lower(),a)
(ART/'explorador/bilhetes-vila.json').write_text(json.dumps({n:f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">{a}</svg>' for n,a in extras.items()},indent=2)+'\n','utf8',newline='\n')

s('rede-vila',rede)
s('poucos-gols',medidor(32,36))
s('sem-gols',faixa('0 gols',330),330,119)
s('sem-fichas',faixa('0 fichas',330),330,119)
s('sem-saldo',rect(8,8,295,141,25,WHITE)+g(item('wallet'),32,21,1)+label('?',226,122,111,RED),313,159)
def time():
 a=''
 for j,(skin,top) in enumerate([('#b9734f',BLUE),('#ffa979',DARK)]):
  a+=g(rect(40,93,126,120,20,top)+arc('M43 121L16 181M165 121L192 181',NAVY,25)+arc('M43 121L16 181M165 121L192 181',skin,15)+ring(103,68,58,skin)+ob('M44 65Q35 9 95 5Q159 0 162 56L116 32L80 52L89 36Z',NAVY)+d(82,70,6,NAVY)+d(123,70,6,NAVY)+arc('M91 92Q104 105 119 92',NAVY,5)+label(str(7+j),102,193,58,WHITE),10+213*j,7)
 return a
s('time-da-vila',time(),445,235)
for i,(obj,name,titulo,fundo) in enumerate([(cadeado,'Sempre 3','Prefixada','#daeaff'),(ponteiro,'1 por gol','Pós-fixada','#d3fae9'),(misto,'2 + 1 por gol','Híbrida','#ffe9ad')]):
 a=rect(7,7,328,324,28,WHITE)+b(22,22,297,135,23,fundo)+g(obj,108,25,1.04)+label(name,171,214,48,NAVY,304)
 if i==0:a+=''.join(g(item('coin'),57+77*h,232,.62) for h in range(3))
 if i==1:a+=g(gol,60,224,.78)+arc('M152 268H188M174 254L188 268L174 282',NAVY,7)+g(item('coin'),193,229,.69)
 if i==2:a+=g(moedas(2),25,209,.93)+label('+',169,291,52,NAVY)+g(gol,191,225,.76)
 s('contrato-'+str(i),a,341,345)
 s('renda-'+str(i),faixa(titulo,350,fundo),350,115)
 s('papel-'+str(i),rect(7,7,328,324,28,fundo)+label(str(i+1),171,227,149,NAVY),341,345)
s('regra-renda',faixa('Renda fixa',460),460,114)
s('risco-bilhete',faixa('Risco',298,'#ffdedb'),298,114)
s('lugar-ficha',ring(61,60,50,WHITE)+label('?',61,85,68,NAVY))
def trio(de,ate,aberto=True,prefixo='bilhete'):
 for i in range(3):
  put(('contrato-' if aberto else 'papel-')+str(i),425+366*i,278,1,de,ate,prefixo+'-'+str(i))

m='Ela abriu'
u='No primeiro estão'
v='No segundo bilhete'
a='Se o time fizer'
q='quantas fichas'
y=at('Duas',.24)
n='Se não fizer'
j='Esse número pode'
k='No terceiro'
t='E se o time não'
z='Os adultos também'
h='Se a regra do ganho'
o='E quem prometeu'
r=inicia([act(H,222,135,1.1),act(B,1646,181,1.06)])
r['tratamentoVoz']=dict(sha256='13914b9ef123da10b914bde32f5ff376b76ba9f6663ba9c3f7c03a0535cd20bd',tempos=[[24.57,24.57],[24.94,25.22],[25.01,25.78],[26.22,26.22]])
put('time-da-vila',453,290,1.2,None,m)
put('bolavila',1207,472,1.73,None,m,mover=[move('bola de Debinha',652,512,1.15,119)])
put('tresvila',810,378,1.36,'vai dar fichas',m,'pagamento',mover=[move('em troca',1197,406,.52,35)])
trio(m,u,False,'virado')
gest(B,m,'mostrar-tres',1.28)
put('papel-1',792,278,1,u,v,'outro-papel')
put('papel-2',1159,278,1,u,v,'ultimo-papel')
put('contrato-0',425,278,1,u,v,'primeiro')
gest(H,'três fichas','mostrar-tres',1.57)
put('previla',518,635,1.32,'como se tivesse',v,'fecho')
put('contrato-1',437,274,1.09,v,k,'segundo')
for i in range(2):
 x=874+i*260
 put('rede-vila',x,239,1.78,v,n,'trave-'+str(i))
 put('bolavila',x+64,620,.91,v,n,'bola-gol-'+str(i),mover=[move(at(a,.56*i),x+56,285,.51,0)])
 put('lugar-ficha',x+37,479,1.22,q,y,'onde-'+str(i))
 put('coin',x+37,479,1.22,at('Duas',.24+.24*i),n,'ganho-'+str(i))
gest(H,q,'escuta',4.2,junto=True)
gest(B,q,'pensar',4.07,junto=True)
gest(B,y,'mostrar-dois',1.21)
gest(H,y,'mostrar-dois',1.21)
put('sem-gols',1014,252,1,n,j)
put('sem-fichas',1014,506,1,'ela não ganha',j)
put('poucos-gols',1024,243,2.5,j,'como um ponteiro')
put('posvila',1024,243,2.5,'como um ponteiro',k,'ponteiro-gols',seca=True)
put('contrato-2',504,257,1.19,k,z,'terceiro')
put('previla',1041,272,1.34,'as duas coisas',t,'parte-fixa')
put('posvila',1221,272,1.34,'coisas juntas',t,'parte-gols')
put('sem-gols',1036,251,1,t,z,'mesmo-sem-gol')
for i in range(2):
 put('coin',1036+147*i,467,1.2,'duas fichas certas',z,'base-'+str(i))
gest(B,'Mesmo assim','mostrar-dois',1.7)
put('bank',952,251,2.78,z,h)
put('wallet',559,304,1.84,z,h)
put('coin',614,340,1,'emprestar para',h,'emprestimo',mover=[move('emprestar para',1030,405,.75,78)])
trio(h,o)
put('regra-renda',731,651,1,'o nome é',o)
gest(H,'O que fica fixo','apresentar',2.1,alvo='bilhete-0')
put('time-da-vila',519,278,1.06,o,None,'time-final')
put('sem-saldo',1013,323,1.19,o,None)
gest(B,'pode não conseguir','e-agora',2.1)
gest(H,'Essa chance','pensar',2.18)
put('risco-bilhete',810,615,1,'se chama risco',None)
shot('primeiro',1.43,969,497,u,v,'detalhe')
shot('terceiro',1.4,945,462,k,t,'detalhe')
finish(1,[('bola-gol-0','A bola chega ao fundo da rede.'),('ganho-0','Uma ficha por gol, depois da pausa.'),('mesmo-sem-gol','O combinado misto conserva duas fichas.'),('emprestimo','O dinheiro vai da carteira ao banco.'),('sem-saldo','Quem prometeu pode não ter o dinheiro na hora.')])

s('quando-antes',faixa('Antes do jogo',457),457,114)
s('quando-depois',faixa('Depois do jogo',457),457,114)
s('salada-frutas',g(item('apple'),8,5,.97)+g(item('banana'),131,5,.97),262,126)
s('cerca-nome',arc('M28 8H338Q362 8 362 34V102Q362 124 338 124H28Q8 124 8 100V33Q8 8 28 8Z',RED,11),373,134)
s('varios-jogos',rect(7,7,487,338,26,WHITE)+''.join(b(24,26+103*i,452,91,16,'#def2ff')+label(['0 gols','1 gol','2 gols'][i],116,86+103*i,43,NAVY)+''.join(g(item('coin'),202+86*j,31+103*i,.65) for j in range(3)) for i in range(3)),505,358)
s('valor-fixo',faixa('Taxa decidida',473),473,114)
s('mais-taxas',label('+',52,89,94,NAVY),104,107)
for i,(lista,destinos) in enumerate([([('golVila','Uma ficha por gol'),('mistoVila','Duas certas e uma por gol'),('tresVila','Sempre três fichas')],['Sempre igual','Só por gol','Os dois juntos']),([('posVila','Segue a Selic'),('preVila','Taxa decidida antes'),('hibridoVila','IPCA mais uma taxa já decidida')],['Prefixada','Pós-fixada','Híbrida'])]):
 a=rect(9,9,747,638,27,'#eff9ff')
 for j,((obj,txt),nome) in enumerate(zip(lista,destinos)):
  a+=rect(31,26+88*j,699,76,16,WHITE,3)+g(extras[obj],62,29+88*j,.59)+label(txt,424,80+j*88,42,NAVY,536)
  a+=rect(32,302+75*j,698,67,17,['#daeaff','#dcfaee','#fff3c8'][j],2)+label(nome,285,351+75*j,43,NAVY)+label('+',663,351+75*j,48,BLUE)
 a+=rect(249,533,267,48,17,WHITE,3)+arc('M276 546V568L293 557Z',NAVY,4)+label('Ver como',398,569,34,NAVY)+b(250,589,262,50,17,'#dceaff')+label('Conferir',383,627,36,NAVY)
 s('mesa-time-'+str(i),a,764,656)
s('cerca-regras',arc('M29 8H695Q723 8 723 32V222Q723 244 697 244H32Q9 244 9 220V32Q9 8 29 8Z',ORANGE,11),734,255)
s('cerca-confirma',arc('M24 7H271Q289 7 289 28V49Q289 69 268 69H29Q8 69 8 49V26Q8 7 24 7Z',ORANGE,9),299,78)

m='Volte aos três'
u='O do cadeado'
v='O do ponteiro'
k='E o terceiro'
q='Agora olhe'
y=at('Prefixada',.25,2)
n='No dinheiro dos adultos'
z='Ele acompanha números'
w='Se a regra é seguir'
h='E se a regra junta'
t='Agora é a sua vez'
a='Toque num bilhete'
l='No outro desafio'
r=inicia([act(H,222,135,1.1),act(B,1646,181,1.06,m,None)])
intro(m)
r['tratamentoVoz']=dict(sha256='058b1b4be3b6728d326764188ff953bd0da51a889d405a09fc3c51bfc9b8dbe7',tempos=[[37.11,37.11],[37.7,37.52],[38,38.14],[38.41,38.45],[38.76,38.85],[39.25,39.68],[40.09,40.09]])
trio(m,u)
for i,(de,ate,nome) in enumerate([(u,v,'é a renda fixa prefixada'),(v,k,'é a pós-fixada'),(k,q,'é a híbrida')]):
 put('contrato-'+str(i),533,207,1.23,de,ate,'detalhe-'+str(i))
 put('renda-'+str(i),528,658,1.24,nome,ate,'nome-'+str(i))
put('previla',1097,230,1.92,u,v,'antes')
put('quando-antes',993,489,1,'Pré quer dizer',v)
put('poucos-gols',1097,230,1.92,v,'só depois do jogo')
put('posvila',1097,230,1.92,'só depois do jogo',k,'depois',seca=True)
put('quando-depois',993,489,1,'Pós quer dizer',k)
shot('detalhe-0',1.32,974,483,u,v,'detalhe')
shot('detalhe-1',1.32,974,483,v,k,'detalhe')
put('hibridovila',1078,271,2.02,k,'uma mistura')
put('salada-frutas',1060,153,1.22,'uma mistura','de duas frutas',mover=[move('como um suco',1060,329,.67,0)])
put('juice',1084,356,2.32,'como um suco',q)
gest(B,'é a híbrida','apresentar',1.64,alvo='detalhe-2')
put('contrato-0',550,224,1,q,n,'bilhete-pergunta')
put('varios-jogos',945,221,1,q,n)
for i in range(3):put('renda-'+str(i),412+i*379,664,1,'com qualquer resultado',n,'opcao-'+str(i))
gest(H,'Qual é o nome','escuta',3.89,junto=True)
gest(B,'Qual é o nome','pensar',3.87,junto=True)
put('cerca-nome',400,650,1,y,n)
gest(B,y,'comemorar',1.17)
put('golvila',985,282,2.56,n,z)
put('posvila',566,297,2.51,n,w,'acompanha',mover=[move(z,828,273,.6,0)])
put('maestro-1',410,227,.88,z,h)
put('selic',431,574,1,z,h)
put('cestavila',1120,241,.88,z,w)
put('ipca',1150,574,1,z,w)
put('posvila',880,285,2.43,w,h,'segue-selic')
put('cestavila',465,221,.94,h,t,'ipca-cesta')
put('ipca',496,554,1,h,t,'ipca-misto')
put('mais-taxas',905,408,1,'com uma taxa',t)
put('previla',1129,231,2,'com uma taxa',t,'taxa-acordada')
put('valor-fixo',1020,553,1,'com uma taxa',t)
gest(H,'Aí temos','apresentar',1.45)
gest(B,t,'apresentar',1.39)
for i,(de,ate) in enumerate([(a,l),(l,None)]):
 key='mesa-time-'+str(i)
 put(key,579,156,1,de,ate,seca=True)
 shot(key,1.24,960,481,de,ate,'detalhe')
put('grupos-tres',585,166,1,a,'Depois toque no grupo')
put('cerca-regras',594,443,1,'Depois toque no grupo','Quando separar')
put('cerca-confirma',812,735,1,'toque em Conferir',l)
put('grupos-tres',585,166,1,'Procure as pistas',None,'pistas')
finish(2,[('antes','A taxa da prefixada foi definida antes.'),('depois','A agulha muda de posição.'),('salada-frutas','A mistura lembra o suco de duas frutas.'),('varios-jogos','Três placares, o mesmo ganho.'),('segue-selic','A Selic é o índice do exemplo.'),('valor-fixo','Uma parte fixa se junta ao IPCA.'),('mesa-time-0','Primeiro o bilhete, depois o grupo e por último Conferir.'),('mesa-time-1','Os três ícones voltam nos combinados.')])
