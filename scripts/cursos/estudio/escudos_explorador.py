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
 (DEST/f'olitef-explorador-fundamentos-a16-p{parte:02}.json').write_text(json.dumps(c.r,ensure_ascii=False,indent=2)+'\n','utf8')

def inicia(atores):
 c.r=start(atores)
 c.r['cenario']='clube-vila-rua'
 return c.r
def faixa(text,w=410,cor=WHITE):
 return rect(8,7,w-17,96,23,cor)+label(text,w/2,76,60,NAVY,w-44)

def antiga(nome):
 return (BASE/f'art/aulas/estudio/clube-vila-{nome}.svg').read_text('utf8').split('>',1)[1].replace('</svg>','')
fatia=ob('M15 12A108 108 0 0 1 124 121H15Z',GOLD)+arc('M21 26Q98 36 109 113',ORANGE,12)+d(40,65,13,RED)+d(72,99,12,RED)+d(32,105,8,DARK)
pizza=ring(129,128,118,GOLD)+ring(129,128,103,ORANGE,0)+d(129,128,96,'#ffdc69')
for i in range(4):
 pizza+=group(d(88,70,15,RED)+d(68,102,9,DARK)+d(104,104,8,RED),f'rotate({90*i} 129 128)')
pizza+=arc('M129 10V245M11 128H246',NAVY,6)
coop=g(item('house'),1,0,1)+g(item('people'),45,36,.9)
seta=antiga('seta-cofre')
fabricante=g(item('factory'),0,19,.84)+g(item('bike'),75,44,.73)
def par(de,ate):return g(de,2,9,.97)+g(seta,122,36,.55)+g(ate,208,8,1.03)
extras=dict(fatiaVila=g(fatia,4,3,.95)+g(item('factory'),131,12,1.07),emprestaVila=par(item('paper'),item('factory')),poupancaVila=par(item('coin'),item('bank')),coopVila=coop)
dim=[(274,150),(342,147),(342,147),(159,147)]
for (name,obj),(ww,hh) in zip(extras.items(),dim):s(name.lower(),obj,ww,hh)
(ART/'explorador/escudos-vila.json').write_text(json.dumps({n:f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {ww} {hh}">{obj}</svg>' for (n,obj),(ww,hh) in zip(extras.items(),dim)},indent=2)+'\n','utf8',newline='\n')
s('fatia-empresa',fatia,135,135)
s('pizza-vila',pizza,260,260)
s('montadora',fabricante,173,142)

s('nome-debenture',faixa('Debênture',467),467,114)
s('nome-acao',faixa('Ação',299),299,114)
s('nome-coop',faixa('Cooperativa',509),509,114)
s('nome-banco',faixa('Banco',308),308,114)
s('so-ate',faixa('Até um limite',493),493,114)
s('fabrica-prensa',rect(9,7,168,133,14,BLUE)+rect(36,39,104,101,8,SKY)+rect(14,134,156,25,4,GOLD)+rect(64,42,51,39,5,RED)+d(34,23,9,MINT),190,172)
s('quarto-pizza',ob('M130 128H246A118 118 0 1 1 129 10Z',GOLD)+arc('M129 129V245M11 128H128',NAVY,6)+''.join(group(d(88,70,15,RED)+d(68,102,9,DARK)+d(104,104,8,RED),f'rotate({90*i} 129 128)') for i in (0,2,3)),260,260)
for i,(nome,cor) in enumerate([('FGC',MINT),('FGCoop',BLUE)]):
 a=ob('M161 9Q213 66 306 66L286 194Q259 294 161 329Q58 284 31 190L12 66Q104 62 161 9Z',cor,11)
 a+=arc('M121 100L151 128L204 73',WHITE,16)+label(nome,160,212,60,WHITE,229)
 s('garantia-'+str(i),a,327,345)
s('banco-fechou',g(item('bank'),17,14,1.7)+rect(10,135,220,70,12,RED)+label('Fechado',119,184,40,WHITE),242,229)
s('escudo-pista',rect(8,8,489,178,28,WHITE)+b(183,23,293,143,20,GOLD)+label('FG',98,129,102,NAVY)+label('Coop',328,128,98,NAVY,254),514,197)
s('pista-coop',rect(8,8,690,178,28,WHITE)+b(18,23,267,143,20,GOLD)+label('Coop',151,128,98,NAVY,238)+label('erativa',482,128,98,NAVY,369),711,197)
s('cota-sobe',ob('M89 5L166 93H117V173H60V93H10Z',MINT),182,186)
s('cota-desce',ob('M89 176L166 88H117V8H60V88H10Z',RED),182,186)
s('trava-caixa',g(item('coin'),17,31)+g(item('coin'),130,31)+g(item('coin'),243,31)+arc('M379 5V167',RED,14)+g(item('coin'),406,31),544,181)
# A cabeça e o joelho permanecem nas mesmas coordenadas durante a demonstração.
pele='#f4a170'
s('cabeca-ciclista',ring(139,143,99,pele)+ob('M42 145C17 34 102 4 178 45Q239 66 233 137L178 94L157 118L121 96L98 124L88 101Z',NAVY)+d(108,152,9,NAVY)+d(180,152,9,NAVY)+arc('M120 191Q145 210 165 191',NAVY,7),292,260)
s('capacete-vila',arc('M39 120Q51 259 140 259Q220 259 242 120',NAVY,11)+ob('M12 111Q24 8 136 6Q239 5 263 110L276 130H18Z',GOLD,9)+arc('M42 95H226M99 36L81 66M142 36L124 66M185 36L167 66',NAVY,10),287,272)
s('perna-vila',arc('M40 42H173L148 207',NAVY,78)+arc('M40 42H173L148 207',pele,64)+rect(7,7,99,69,12,BLUE)+ob('M99 209H170Q222 213 221 248H99Z',MINT)+arc('M97 247H219',NAVY,8),239,271)
s('joelheira-vila',rect(8,9,99,108,24,BLUE)+rect(36,22,82,85,21,SKY)+arc('M55 52H98M55 75H98',BLUE,9),131,132)
s('bike-vila',item('bike'))

quadros=[
 (['fatiavila','emprestavila','bancovilacdb'],['Ação da fábrica','Debênture da fábrica','CDB do banco'],['Empréstimo','Parte da empresa']),
 (['bancovilacdb','emprestavila','poupancavila'],['CDB','Debênture','Poupança'],['Com o escudo','Sem o escudo']),
 (['coopvila','emprestavila','poupancavila'],['Conta na cooperativa','Debênture da fábrica','Poupança no banco'],['FGC','FGCoop','Sem escudo'])]
for i,(figs,itens,grupos) in enumerate(quadros):
 a=rect(8,8,753,684,29,'#eff9ff')
 for j,(fig,txt) in enumerate(zip(figs,itens)):
  a+=rect(44,26+90*j,675,80,18,WHITE,3)+g(antiga(fig),106 if fig=='coopvila' else 62,32+90*j,.47)+label(txt,456,82+90*j,42,NAVY,441)
 for j,txt in enumerate(grupos):
  if i==2:a+=rect(38,312+j*74,690,65,21,['#daedff','#d0f9e9','#fff3c8'][j],2)+label(txt,327,358+74*j,43,NAVY)+label('+',666,358+74*j,46,BLUE)
  else:a+=rect(40+j*353,311,327,157,18,['#daedff','#d0f9e9'][j],3)+label(txt,204+j*353,389,43,NAVY,302)+label('+',204+j*353,446,42,BLUE)
 a+=rect(240,545,283,64,16,WHITE,3)+arc('M262 564v25l16 -12Z',NAVY,5)+label('Ver como',398,591,39,NAVY)
 a+=b(244,622,277,66,19,'#dceaff')+label('Conferir',382,671,40,NAVY)
 s('jogo-escudo-'+str(i),a,773,710)

a='No primeiro'
n='Olha a seta'
q='Quem combinou devolver'
y=at('A fábrica Foi ela',.26)
v='O papel desse'
m='O segundo jeito'
h='como uma pizza'
u='e a avó comprou'
w='Aqui ninguém'
k='Se a fábrica vai'
j='Se ela vai mal'
e='Então a diferença'
r=inicia([act(H,212,135,1.1),act(B,1664,197,1.06)])
put('avo',454,239,1.31,None,v)
put('dez-da-avo',623,641,.96,None,v,mover=[move('saem da avó',1112,637,1.48),move(at('Foi ela',.14),628,640,1.12)])
put('montadora',1109,273,2.26,a,v)
put('fabrica-prensa',882,158,.99,'comprar uma máquina',v)
put('seta-cofre',740,371,1.92,n,y)
gest(B,n,'apresentar',2.13,alvo='montadora')
gest(H,q,'escuta',4.39,junto=True)
gest(B,q,'pensar',4.18,junto=True)
put('via-volta',722,411,.93,y,v)
put('emprestavila',618,257,2,v,m)
put('nome-debenture',727,637,1,'se chama debênture',m)
shot('emprestavila',1.4,954,463,v,m,'detalhe')
put('montadora',543,277,2.12,m,k,'empresa')
put('pizza-vila',1004,249,1.48,h,u,seca=True)
put('quarto-pizza',1004,249,1.48,u,w,seca=True)
put('fatia-empresa',1180,246,1.53,u,w,mover=[move(at(u,.07),1322,142,.81,38)],seca=True)
put('fatia-empresa',1065,284,2.04,w,e,'acao')
put('nome-acao',1051,605,1,'É uma ação',e)
gest(B,w,'apresentar',1.75,alvo='acao')
put('cota-sobe',744,457,1.27,k,j,mover=[move('pode valer mais',744,256,.78)])
put('cota-desce',744,258,1.27,j,e,mover=[move('pode valer menos',744,439,.83)])
put('nome-debenture',497,542,1,e,None,'emprestimo')
put('emprestavila',476,254,1.51,e,None,'debenture')
put('nome-acao',1105,541,1,'e quem compra',None,'rotulo-parte')
put('fatiavila',1054,234,1.46,'e quem compra',None)
gest(H,'na debênture','apresentar',1.6,alvo='debenture')
finish(1,[('dez-da-avo','As fichas vão para a fábrica e voltam para a avó.'),('fabrica-prensa','O empréstimo ajuda a comprar uma máquina.'),('quarto-pizza','A fatia representa uma parte da empresa.'),('cota-desce','A ação pode perder valor.'),('debenture','O papel é o símbolo da dívida.'),('fatiavila','A ação representa uma parte da fábrica.')])

m='Na poupança'
q='Mas o que acontece'
v=at('Para isso existe',.27)
h='Ela funciona'
u='Só que esse escudo'
k='É como o capacete'
n='Por isso antes'
a='A poupança e o CDB'
y='A debênture e a ação'
r=inicia([act(H,212,135,1.1),act(B,1658,197,1.06,m,None)])
r['tratamentoVoz']=dict(sha256='330a2b7a2d0731e9857b88187e2b5cac0fc7e6d3c70f31156bdb201893ca4a03',tempos=[[5.17,5.17],[5.37,6.11],[5.45,6.31],[5.66,6.51],[7.03,6.54],[7.17,7.17],[9.76,9.82],[10.34,10.34]])
put('emprestavila',658,308,1.87,None,m)
put('poupancavila',659,203,1.81,m,q,'poupanca')
put('bancovilacdb',659,513,1.82,'e no CDB',q)
put('banco-fechou',766,282,1.64,q,h)
gest(H,'e não conseguir devolver','escuta',4.31,junto=True)
gest(B,'se um banco fechar','pensar',5.13,junto=True)
put('garantia-0',1092,131,1.07,v,h,'chegada',mover=[move('proteção chamada',791,297,.8)])
put('garantia-0',817,165,.88,h,u,'cobertura')
put('trava-caixa',638,498,1.26,h,u)
put('so-ate',714,733,1,'até um limite',u)
shot('cobertura',1.31,961,487,h,u,'detalhe')
put('garantia-0',534,292,1.01,u,k,'selecao')
put('trava-caixa',873,347,1.1,u,k,'limite')
gest(H,u,'pensar',1.58)
put('bike-vila',416,459,1.82,k,n)
s('prancha-protege',rect(8,8,852,527,33,WHITE)+b(32,29,392,411,31,'#e0edff')+b(444,29,392,411,31,'#e2fbf1')+label('Cabeça',230,504,49,NAVY)+label('Joelho',640,504,49,NAVY),881,551)
put('prancha-protege',637,213,1,k,n)
put('cabeca-ciclista',685,297,1.27,k,n)
put('capacete-vila',688,156,1.27,k,n,mover=[move('da bicicleta',688,294,.45)])
put('perna-vila',1097,289,1.3,k,n)
put('joelheira-vila',1254,272,1.26,'põe também',n)
gest(B,'mas não protege','apresentar',1.67,alvo='perna-vila')
put('garantia-0',805,131,.91,n,None,'regra-fgc',mover=[move(a,536,131,.71)])
for i,(obj,texto) in enumerate([('poupancavila','Poupança'),('bancovilacdb','CDB'),('emprestavila','Debênture'),('fatiavila','Ação')]):
 key='carta-vitrine-'+str(i)
 s(key,rect(8,8,238,214,24,WHITE)+g(antiga(obj),18,41,.67 if i!=3 else .79)+label(texto,127,190,40,NAVY,208),260,236)
 put(key,429+i*270,486,1,n,None,mover=[move(y,429+i*270,597,.55)] if i>1 else [])
gest(H,'A poupança e o CDB estão','apresentar',2.4,alvo='carta-vitrine-0')
gest(B,y,'apresentar',1.59,alvo='carta-vitrine-3')
finish(2,[('banco-fechou','A pergunta sobre o fechamento vem antes do escudo.'),('cobertura','A proteção tem limite.'),('capacete-vila','O capacete protege a cabeça.'),('joelheira-vila','O joelho recebe sua própria proteção.'),('regra-fgc','Só a poupança e o CDB da vitrine ficam sob o escudo.')])

m='mas tem outro nome'
a='Lá os donos'
n='E se a cooperativa'
u='Ela tem um escudo'
h='O FGC cuida'
v='Olhe e escute'
q='Ele lembra o começo'
y=at('Cooperativa Agora',.27)
k='Agora é a sua vez'
j='Toque num cartão'
t='Depois veja'
w='E no último'
r=inicia([act(H,210,135,1.1),act(D,1650,192,1.08,m,k)])
r['tratamentoVoz']=dict(sha256='3e99911dd1347310b0ba2c36812c79b58072b50ab86bd0d741cfde615b5cba28',tempos=[[33.96,33.96],[34.19,34.98],[34.39,35.36],[35.44,35.44],[41.94,41.94],[42.31,42.32],[42.98,43.4],[43.73,43.73]])
put('avo',553,235,1.31,None,a)
put('bank',969,328,2.27,None,m)
put('coopvila',934,280,2.45,m,a)
put('nome-coop',880,660,1,'cooperativa de crédito Lá',a)
put('coopvila',725,230,2.99,a,h,'associados')
gest(H,'as pessoas','apresentar',2.37)
gest(D,n,'e-agora',2.04)
put('garantia-1',1077,142,1.08,u,h,'protege-coop')
put('bank',560,468,1.85,h,v,'banco-cuidado')
put('coopvila',1089,465,1.55,h,v,'coop-cuidada')
put('garantia-0',535,163,.83,h,v)
put('garantia-1',1083,160,.84,'e o FGCoop cuida',v,'escudo-coop')
put('so-ate',707,736,1,'Os dois têm',v)
put('escudo-pista',673,251,1.13,v,k)
gest(H,q,'escuta',5.12,junto=True)
gest(D,q,'pensar',5.03,junto=True)
put('pista-coop',597,507,1,y,k)
gest(D,y,'comemorar',1.12)
gest(H,k,'apresentar',1.4)
for i,(de,ate) in enumerate([(j,t),(t,w),(w,None)]):
 key='jogo-escudo-'+str(i)
 put(key,574,131,1,de,ate,seca=True)
 shot(key,1.14,960,492,de,ate,'detalhe')
put('grupos-tres',589,143,.99,j,'e depois no grupo')
put('cerca-taxas',600,431,1,'e depois no grupo',t)
put('grupos-tres',589,143,.99,t,'veja o que tem','vitrine-cartoes')
put('cerca-taxas',600,431,1,'veja o que tem',w,'vitrine-destinos')
put('grupos-tres',589,143,.99,w,'escolha o escudo','tres-cartoes')
put('cerca-tres-lugares',598,431,1,'escolha o escudo','Quando separar')
put('cerca-confirma',807,748,1,'Quando separar',None)
finish(3,[('associados','Os associados são os donos da cooperativa.'),('protege-coop','A cooperativa tem outro fundo.'),('so-ate','Os dois têm regras e limites.'),('escudo-pista','O fim da sigla dá uma pista.'),('pista-coop','A mesma cor destaca o começo da palavra depois da pausa.'),('jogo-escudo-0','Ação e empréstimo.'),('jogo-escudo-1','Com e sem o escudo.'),('jogo-escudo-2','A última versão do painel traz os dois fundos.')])
