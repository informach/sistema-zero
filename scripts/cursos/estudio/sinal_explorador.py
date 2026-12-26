"""O caminho do sinal. Demonstração do gesto, da resposta e das peças."""
import json
import clube_explorador as c
from clube_explorador import (
 DEST,H,B,D,Z,NAVY,BLUE,SKY,MINT,DARK,CREAM,WHITE,GOLD,ORANGE,RED,
 g,d,b,rect,ring,ob,arc,p,label,save,spark,at,act,add,move,snd,
 start,gest,shot,intro,cloud,tree,flower,wheel
)
def finish(n,actions):
 c.r['situacoes']=[dict(acao=t,ilustracao=k) for k,t in actions]
 (DEST/f'computacao-explorador-a08-p{n:02}.json').write_text(json.dumps(c.r,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
def save8(name,a,w,h):
 save('sinal-'+name,a,w,h)
def part(name,x,y,s,t,u,key=None,**opts):
 add('sinal-'+name,x,y,s,t,u,key or 'sinal-'+name,**opts)
def foco(w,h):
 return arc(f'M50 9H9V50 M{w-50} 9H{w-9}V50 M9 {h-50}V{h-9}H50 M{w-50} {h-9}H{w-9}V{h-50}',GOLD,16)
save8('entrada',rect(8,9,277,72,25,CREAM)+label('Entrada',146,61,48,DARK),294,91)
save8('saida',rect(8,9,277,72,25,CREAM)+label('Saída',146,61,48,BLUE),294,91)
save8('porta',rect(7,7,220,468,7,'#94b6dc')+b(24,21,33,435,8,'#abd2f5')+arc('M75 77L132 26M75 123L170 33','#b2daff',9),234,482)
hall=rect(9,10,674,666,28,'#88a5ce')+rect(106,145,478,509,15,CREAM)+b(127,172,436,316,3,SKY)+cloud(179,244)+cloud(381,201)+tree(425,326,.95)+b(123,478,446,97,3,MINT)+b(122,556,448,83,3,'#f7bb6a')+g(flower(0,0),225,478,1)
save8('hall',hall,695,686)
for i in [1,2,3]:
 save8('andar'+str(i),rect(8,9,205,90,13,NAVY)+label(str(i),109,79,78,WHITE)+p('M26 67L51 33L76 67Z',MINT),222,109)
save8('foco-andar',foco(252,142),252,142)
save8('botao',ring(60,60,51,WHITE)+label('3',60,82,62,NAVY),122,122)
save8('apertou',ring(60,60,51,GOLD)+label('3',60,82,62,NAVY),122,122)
save8('painel',rect(11,10,144,390,30,'#9eb7e7')+ring(83,191,50,WHITE)+label('2',83,211,59,NAVY)+ring(83,319,50,WHITE)+label('1',83,339,59,NAVY),167,410)
save8('controle',rect(7,9,130,299,33,NAVY)+d(73,69,32,RED)+''.join(d(x,y,13,WHITE) for x in (40,73,106) for y in (132,167,202,237)),147,318)
save8('chamada',rect(7,7,252,216,18,WHITE)+label('A',133,172,161,BLUE),266,232)
save8('sino',ring(129,191,31,ORANGE)+ring(129,36,22,GOLD)+ob('M34 185 Q29 165 54 157 Q65 144 65 92 C65 5 193 5 193 92 Q193 148 209 157 Q231 164 224 185Z',GOLD)+arc('M87 92Q88 69 107 62',CREAM,12),257,232)
def conv(art,t):
 add('duas-escolhas',560,395,1,t,None)
 add(art,1112,345,1,t,None)
 gest(H,t,'apresentar',1.7)
 shot(H,1.32,775,440,t,None,'medio-da-professora')

a='Para chegar'
j='Ele aperta'
m='a porta fecha'
s='O botão recebe'
v='Depois o número'
w='A resposta é a saída'
t='Agora imagine'
q='Aperte junto com o Dedé'
y='O toque foi a entrada'
u='E onde dá'
i='No número que muda'
z='No controle'
e='Agora é com você'
r=c.r=start([act(H,235,133,1.14),act(D,1618,207,.99,a,z)])
r['tratamentoVoz']=dict(sha256='c1d090ec0b94245191f4243dd9cea2922b660ff5226dac42cf77c49ee234fe95',tempos=[[27.16,27.16],[27.5,27.59],[28.51,28.11],[28.57,28.36],[28.76,28.75],[29.04,29.04]])
intro(a)
part('hall',567,145,1,a,z)
part('painel',1288,405,1,a,z)
part('botao',1311,418,1,a,z,'tres')
part('apertou',1311,418,1,at(j,.51),v,'toque-tres',seca=True)
for k,(x,tx) in enumerate([(424,682),(1053,913)]):
 part('porta',x,300,1,a,z,'porta'+str(k),mover=[move(m,tx,300,.72),move('a porta abre',x,300,.74)])
for k,(n,startat,endat) in enumerate([(1,a,at('e o elevador sobe',.29)),(2,at('e o elevador sobe',.29),at('e o elevador sobe',1.02)),(3,at('e o elevador sobe',1.02),z)]):
 part('andar'+str(n),806,169,1,startat,endat,'numero'+str(k),seca=True)
gest(D,at(j,.42),'pressionar',1.05,alvo='tres')
snd(at(j,.51),'clique',.15)
r['camera'].append(dict(alvo=D,plano='conjunto',zoom=1.41,centroX=1237,centroY=496,entradaS=0,saidaS=0,de=j,ate=m,compor=[dict(ids=[H],ocultar=True,firme=True)]))
part('entrada',1224,275,1,s,v)
part('saida',771,65,1,w,t)
gest(H,s,'apresentar',1.5)
gest(H,w,'apresentar',1.35)
def pausa(sec):return at(q,sec,fim=True)
gest(D,pausa(.54),'pressionar',1.23,alvo='tres',junto=True)
part('apertou',1311,418,1,pausa(.62),y,'junto-tres',junto=True,seca=True)
r['som']['efeitos'].append(dict(em=pausa(.62),efeito='clique',volume=.15,junto=True))
r['camera'].append(dict(r['camera'][-1],de=t,ate=at(y,.45)))
gest(H,u,'escuta',2.5,junto=True)
part('foco-andar',791,152,1,at(i,.23),z,'resposta')
shot('resposta',1.88,900,325,at(i,.23),z,'detalhe')
part('controle',524,338,1,z,e,'controle')
add('pc-visor',770,217,1,z,e,'televisao')
add('pc-music',802,246,1,z,'o canal muda','canal-um')
add('pc-pista-digital',802,246,1,'o canal muda',e,'canal-dois')
add('pc-carrinho',812,430,.88,'o canal muda',e,'piloto',mover=[move(at('o canal muda',.15),1175,430,.73)])
add('foto-toque',566,381,.49,'Você aperta',e,'troca')
snd('Você aperta','clique',.12)
conv('sinal-chamada',e)
finish(1,[('sinal-hall','Conhecer o elevador.'),('tres','Tocar no número do andar.'),('numero2','Ver a mudança no visor.'),('junto-tres','Apertar junto com o Dedé.'),('piloto','Trocar o canal.'),('sinal-chamada','Planejar como mostrar uma letra.')])


# Micro-ondas com painel à esquerda, junto à mão de Helena.
for n in range(4):
 save8('hora'+str(n),rect(6,6,185,79,13,NAVY)+label('0:0'+str(n),99,63,55,'#6aebae'),199,92)
micro=rect(10,9,872,474,42,'#8fabe0')+rect(242,47,598,398,30,NAVY)+b(263,73,556,348,19,'#49608e')+b(34,44,190,391,14,'#cceefe')+arc('M53 186H204 M53 219H204','#8ea6da',13)+d(128,324,41,NAVY)
save8('micro',micro,893,495)
save8('iniciar',ring(56,56,47,MINT)+p('M42 26L86 57L42 82Z',WHITE),112,112)
save8('luz',b(0,0,556,348,19,'#ffe993')+d(274,161,151,CREAM),556,348)
bag=ob('M29 77L243 77L224 235H50Z',RED)+p('M54 83L84 83L97 226H68ZM118 83H150V226H118ZM182 83H212L200 226H173Z',WHITE)+ring(132,147,44,CREAM)+d(132,147,25,GOLD)
save8('pacote',bag,273,242)
save8('pipoca',''.join(ring(x,y,32,WHITE,4)+d(x-7,y+2,11,GOLD) for x,y in [(41,98),(227,98),(98,56),(181,57),(136,36),(83,102),(181,102),(132,95)]),270,141)
save8('ondas',arc('M18 72Q64 108 18 147M48 46Q120 109 48 171M76 20Q182 110 76 200',BLUE,13),153,223)
save8('livro',ob('M9 16Q92 -1 155 38Q226 -2 304 16V199Q239 170 155 210Q82 173 9 197Z',CREAM)+arc('M155 42V205',NAVY,6)+''.join(arc(f'M30 {y}l99 14M178 {y+14}l98 -14','#7794bf',10) for y in (62,95,128)),314,217)
save8('foco-tempo',foco(224,119),224,119)
save8('foco-luz',foco(600,392),600,392)
speak=ob('M8 29H24L46 11V76L24 58H8Z',WHITE)+arc('M61 29Q77 45 61 58M73 17Q101 44 73 70',NAVY,6)
save8('ouvir',rect(8,8,414,110,27,WHITE)+g(speak,32,27,.81)+label('Tocar sino',250,79,47,NAVY),432,126)
a=at('Resposta de máquina',-.47)
j='Olha o micro-ondas'
t='Eu aperto'
luz='A luz acende'
som='o micro-ondas apita'
q='A Debinha está lendo'
w='Pelo apito'
y='E qual é a saída'
v='A luz de dentro'
e='Agora faça'
r=c.r=start([act(H,235,133,1.14),act(Z,1015,87,1.27,a,j),act(B,1686,237,.94,j,e)])
r['dialogos']=[dict(ator=Z,fala='Resposta de máquina é sempre uma luz acendendo, né?',tomada='fala-zappy-exp-comp-8',retiming=[[0,0],[2.34,2.34],[2.55,3.05],[3.08,3.09],[3.40,3.40]])]
intro(a)
shot(H,1.37,716,446,a,j,'medio-da-professora')
gest(H,a,'cara-curiosa',2.13)
part('micro',452,216,1,j,e,'forno')
part('iniciar',524,484,1,j,e,'iniciar')
gest(H,at(t,.47),'pressionar',1.12,alvo='iniciar')
snd(at(t,.54),'clique',.14)
part('luz',715,289,1,luz,e,'luz')
part('pacote',868,364,.94,j,e,'saco')
part('pipoca',867,338,.94,'os números mudam',e,'pipoca')
for k,(ini,fim) in enumerate([(j,'os números mudam'),('os números mudam','Essa saída é para os olhos'),('Essa saída é para os olhos','Quando termina'),('Quando termina',e)]):
 part('hora'+str(3-k),480,286,1,ini,fim,'tempo'+str(k),seca=True)
shot('forno',1.62,895,464,luz,'Quando termina','detalhe')
for k,(ini,fim) in enumerate([(som,q),(at(w,.26),y)]):
 part('ondas',1364,368,1.08,ini,fim,'ondas'+str(k))
 snd(at('apita',.09,fim=True) if not k else at(w,.85),'sinal',.98)
part('livro',1553,539,.83,q,at(w,.23),'leitura',frente=True)
gest(H,'como ela vai saber','pensar',2.1)
gest(B,at(w,.31),'comemorar',1.07)
gest(H,y,'escuta',1.95,junto=True)
part('foco-luz',694,267,1,at(v,.23),'ou os números','marca-luz')
part('foco-tempo',469,272,1,'ou os números',e,'marca-hora')
conv('sinal-sino',e)
part('ouvir',1018,613,.99,'No final',None,'tocar')
finish(2,[('forno','Explorar uma resposta de uma máquina.'),('iniciar','Identificar o toque como entrada.'),('pipoca','Observar a luz e os números.'),('ondas0','Ouvir o apito.'),('leitura','Descobrir como perceber o fim sem olhar.'),('tocar','Experimentar o sino na atividade.')])


# A torre recebe o sinal à esquerda e devolve a resposta pela direita.
save8('torre',rect(11,7,242,367,24,BLUE)+rect(37,44,191,170,18,NAVY)+d(133,282,31,WHITE)+d(133,282,18,MINT)+arc('M76 335H176',SKY,9),264,386)
printer=rect(76,8,186,160,8,WHITE)+rect(9,86,320,152,21,'#99bce6')+rect(64,181,213,50,8,NAVY)+d(288,124,12,MINT)+rect(87,203,166,121,7,WHITE)+g(flower(0,0),171,254,.78)
save8('impressora',printer,340,335)
save8('seta',arc('M16 56H128M84 14L129 56L84 96',DARK,19),145,111)
save8('mira',foco(157,184),157,184)
a='E no computador'
t='O teclado manda'
v='São as peças de entrada'
w='São as peças de saída'
q='O Dedé vai'
k='Pelo microfone'
j='E quando o Dedé'
s='Pela caixa de som'
m='A voz entrou'
e='Agora é a sua vez'
r=c.r=start([act(H,235,133,1.14),act(D,1703,209,.91,q,e)])
intro(a)
part('torre',854,317,.8,a,e,'computador')
for name,x,y,scale,ini in [
 ('pc-teclas',451,199,.57,t),('pc-ratinho',544,373,.8,'O mouse manda'),
 ('foto-mic',532,576,.52,'O microfone manda'),
 ('pc-visor',1182,138,.4,'A tela mostra'),('pc-som-azul',1277,372,.65,'a caixa de som toca'),
 ('sinal-impressora',1211,539,.61,'e a impressora')]:
 add(name,x,y,scale,ini,e)
for idx,(n,x,y,u) in enumerate([('entrada',457,791,v),('saida',1160,791,w)]):
 part('seta',719+idx*354,432,.81,u,q,'seta'+str(idx))
 part(n,x,y,.91,u,q,'tipo'+str(idx))
 part('seta',719+idx*354,432,.81,m,e,'retoma'+str(idx))
shot('computador',1.55,838,446,t,v,'detalhe')
shot('computador',1.25,941,524,'A tela mostra',q,'comparacao')
gest(H,v,'apresentar',1.52)
gest(H,w,'apresentar',1.43)
gest(D,q,'apresentar',1.3)
gest(H,'Por qual peça','escuta',2.6,junto=True)
part('mira',516,558,1,at(k,.24),j,'entrada-mic')
part('ondas',693,558,.66,at(k,.26),j,'recado')
gest(H,'por onde sai o som','escuta',2.32,junto=True)
part('mira',1239,350,1,at(s,.24),m,'saida-som')
part('ondas',1388,377,.64,at(s,.31),m,'ouvi')
gest(D,at(s,.25),'comemorar',1.25)
conv('cartaz-flor',e)
finish(3,[('computador','Identificar a máquina.'),('pc-teclas','Levar um sinal para o computador.'),('sinal-impressora','Receber o papel impresso.'),('entrada-mic','Gravar o recado.'),('saida-som','Ouvir o recado.'),('cartaz-flor','Planejar como desenhar e imprimir a flor.')])
