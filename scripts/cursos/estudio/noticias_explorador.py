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
 (DEST/f'olitef-explorador-fundamentos-a09-p{parte:02}.json').write_text(json.dumps(c.r,ensure_ascii=False,indent=2)+'\n','utf8')

def inicia(atores):
 c.r=start(atores)
 c.r['cenario']='clube-vila-rua'
 return c.r
def faixa(text,w=410,cor=WHITE):
 return rect(8,7,w-17,96,23,cor)+label(text,w/2,76,60,NAVY,w-44)

onibus=rect(7,12,106,84,17,GOLD,5)+b(14,19,92,35,7,SKY)+arc('M49 21V55M83 21V55M12 57H109',NAVY,4)+rect(14,55,26,39,5,BLUE,4)+ring(13+15,99,10,WHITE)+ring(91,99,10,WHITE)+d(102,74,6,WHITE)
caixa=rect(15,21,90,88,8,WHITE,5)+b(17,23,86,21,4,BLUE)+arc('M60 55V94M40 75H80',RED,14)
frente=ob('M7 22H421L383 143Q380 159 357 159H71Q50 159 45 143Z','#e5974f')+arc('M55 77H376M65 116H363M114 41L129 149M209 41V148M311 41L295 148','#ad552c',11)+rect(8,8,412,37,15,GOLD)
conteudo=''.join(g(a,15+98*i,10+i%2*8,.95) for i,a in enumerate([item('apple'),item('coat'),onibus,caixa]))
cesta=conteudo+g(frente,0,90)
jornal=rect(21,29,165,124,13,'#bddafa')+rect(7,7,157,147,9,WHITE)+b(18,17,136,28,4,BLUE)+b(19,56,67,59,6,'#ffde8c')+g(item('ice'),20,54,.49)+arc('M103 63h43M103 84h43M103 106h43M22 133H148',NAVY,8)
extras=dict(cestaVila=(cesta,435,260),jornalVila=(jornal,198,164))
for nome,(svg,w,h) in extras.items():s(nome.lower(),svg,w,h)
(ART/'explorador/noticias-vila.json').write_text(json.dumps({n:f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}">{a}</svg>' for n,(a,w,h) in extras.items()},indent=2)+'\n','utf8',newline='\n')
s('frente-cesta',frente,435,169)
s('onibus',onibus)
s('remedio',caixa)
for n in ['ice','people','dial','treasury','basket']:s(n,item(n))


def noticia(nome,icone,antes,agora):
 s(nome,rect(7,7,860,227,29,WHITE)+g(icone,34,11,1.78)+label('Antes',388,78,44,NAVY)+label('Agora',702,78,44,NAVY)+label(antes,388,182,71,BLUE)+label(agora,702,182,71,DARK)+arc('M503 140H588M563 118L588 140L563 162',NAVY,9),884,244)
noticia('sorvete-alta',item('ice'),'R$ 2','R$ 3')
noticia('pao-igual',item('bread'),'R$ 2','R$ 2')
for nome,titulo,valor in [('passado','Mês passado',100),('atual','Este mês',105)]:
 s('cesta-'+nome,rect(7,7,455,494,29,WHITE)+label(titulo,234,83,54,NAVY,398)+g(cesta,41,124,.9)+label(f'R$ {valor}',235,454,73,BLUE),474,516)
s('sobe-cesta',arc('M11 11H357V124H11Z',ORANGE,10)+ob('M368 62L415 8L462 62H437V124H395V62Z',GOLD),470,136)
s('mais-cinco',faixa('+ R$ 5 = + 5%',537),537,111)
mapa=ob('M17 226L70 169L66 114L123 120L144 93L187 104L193 62L245 43L263 91L304 105L336 77L351 29L381 90L369 131L432 151L452 136L514 168L568 164L628 208L614 248L551 296L529 367L487 419L418 431L401 461L384 482L367 541L308 606L276 565L245 550L310 489L295 460L310 439L267 420L254 372L193 353L192 307L142 294L121 313L91 292L58 297L55 256Z','#abe6cb',8)
for x,y in [(163,181),(357,170),(557,218),(498,312),(371,356),(417,410),(334,489)]:
 mapa+=ring(x,y,11,RED,5)
s('mapa-cidades',mapa,660,620)
for nome,titulo in [('ipca','IPCA'),('ibge','IBGE'),('selic','Selic'),('copom','Copom')]:
 s(nome,faixa(titulo,322),322,112)
m='O sorvete custava'
u='Mas olhe a padaria'
a='É como encher'
n='No mês passado'
y='Neste mês'
q='Ela subiu'
l=at('Subiu',.25,2)
k='No Brasil'
v='Na nossa brincadeira'
j='Então quando o jornal'
r=inicia([act(H,222,135,1.1),act(B,1656,197,1.04),act(Z,576,220,.74,'o sorvete ficou',m)])
r['dialogos']=[dict(ator=Z,fala='Então isso já é inflação?',tomada='fala-zappy-exp-fin-9-1',retiming=[[0,0],[.11,.11],[.24,.72],[.85,.86],[1.22,1.22],[2.29,2.39],[2.71,2.71]])]
r['tratamentoVoz']=dict(sha256='b0e9e48920bf6550acf0e6a7c9df3749aaf0c316d7649aa55152cdd4fa44532c',tempos=[[5.05,5.05],[6,5.42],[6.67,6.53],[7.13,7.25],[7.77,7.77]])
put('jornalvila',758,218,2.64,None,m)
gest(H,.32,'apresentar',2.12)
gest(B,'o sorvete ficou','cara-curiosa',2.52)
put('sorvete-alta',518,173,1,m,a)
put('pao-igual',518,462,1,u,a)
gest(B,u,'apontar-e',2.29,alvo='pao-igual')
shot('sorvete-alta',1.58,960,457,'o pão custava','Para saber','detalhe')
gest(H,'Para saber','apresentar',2.33)
for i,(obj,em) in enumerate(zip(['apple','coat','onibus','remedio'],['comida','roupa','passagem de ônibus','remédio'])):
 x=585+i*196
 put(obj,x,132,1.9,em,n,'item-'+str(i),mover=[move(at(em,.05),x,288+16*(i%2),.51,9)])
put('frente-cesta',555,448,1.89,a,n)
shot('frente-cesta',1.41,960,440,a,n,'detalhe')
for i,(de,ate) in enumerate([(n,k),(v,j)]):
 put('cesta-passado',461,163,1,de,ate,'anterior-'+str(i))
 put('cesta-atual',974,163,1,y if not i else 'de cem para',ate,'agora-'+str(i))
gest(H,q,'escuta',4.94,junto=True)
gest(B,q,'pensar',5.03,junto=True)
put('sobe-cesta',1023,529,.96,l,k)
gest(B,l,'comemorar',1.04)
put('mapa-cidades',452,138,1,k,v)
put('cestavila',1031,245,.99,'acompanha uma cesta',v)
put('ipca',1086,542,1,'Ele se chama',v)
put('ibge',1086,679,1,'É o IBGE',v)
gest(H,'em várias cidades','apontar-d',1.69,alvo='mapa-cidades')
put('mais-cinco',695,709,1,'subiu cinco por cento',j)
put('cestavila',671,288,1.34,j,None,'total-cesta')
put('ice',484,361,1.34,'só do sorvete',None)
put('bread',1264,367,1.34,'só do pão',None)
put('ipca',802,654,1,'Ele fala da cesta',None,'indice')
gest(H,'Ele fala da cesta','apresentar',1.65)
finish(1,[('sorvete-alta','O sorvete subiu e o pão não mudou.'),('frente-cesta','A cesta recebe quatro exemplos no instante em que são citados.'),('agora-0','Compare os dois meses antes da resposta.'),('mapa-cidades','O índice considera famílias de várias cidades.'),('mais-cinco','A alta é de cinco reais em cem.')])

def musico(pele,cor,tipo,alto=False):
 a=rect(81,191,150,152,45,cor)+ob('M116 194L156 284L194 194Z',WHITE)+ob('M124 199L156 212L189 199V233L156 221L124 233Z',RED)
 a+=ring(157,115,78,pele)+ob('M82 109Q49 41 122 38C164 -18 217 20 224 59Q256 61 234 122Q188 100 172 65Q138 103 82 109Z',NAVY)
 a+=d(135,120,7,NAVY)+d(195,120,7,NAVY)+arc('M151 155Q165 169 183 154',NAVY,6)
 if tipo==0:
  a+=arc('M84 243L46 195M228 252L284 212',NAVY,33)+ring(44,187,18,pele)
  a+=arc('M283 212L354 45' if alto else 'M283 212L385 163',NAVY,10)+ring(283,212,21,pele)
 if tipo==1:
  a+=arc('M159 162L327 182',NAVY,19)+arc('M159 162L327 182',GOLD,9)+ob('M283 176L351 128L341 229L283 186Z',GOLD)+rect(190,175,91,59,18,GOLD)+ring(207,210,18,pele)+ring(124,185,18,pele)
 if tipo==2:
  a+=rect(47,258,230,89,23,RED)+rect(36,248,253,21,10,CREAM)+arc('M88 269L115 341L155 269L201 341L237 269',GOLD,7)+arc('M65 226L119 176M258 226L209 177',NAVY,9)+ring(65,226,17,pele)+ring(258,226,17,pele)
 return a
for h in [0,1]:s('maestro-'+str(h),musico('#bf7957',NAVY,0,h),408,359)
s('banda',g(musico('#ffe1ad',BLUE,1),0,0)+g(musico('#ca835a',DARK,2),378,0),701,361)
def banda(de,ate,beats):
 put('banda',1030,343,1,de,ate,mover=[move(at(beats,.26+i*.42),1030,343,.31,17) for i in range(3)])
 for i in range(4):
  put('maestro-'+str(i%2),517,259,1.2,de if i==0 else at(beats,.38*i),at(beats,.38*(i+1)) if i<3 else ate,'regente-'+str(i),seca=True)
for i in [10,12]:
 dial=item('dial') if i==12 else item('dial').replace('L81 43','L39 43')
 s('sinal-'+str(i),rect(8,8,377,441,27,WHITE)+label('Selic',196,88,65,NAVY)+g(dial,38,80,2.62)+label(str(i)+'%',196,413,70,BLUE),399,462)
 s('juros-'+str(i),rect(7,7,528,219,27,CREAM)+label('Juros do empréstimo',274,68,44,NAVY,490)+''.join(g(item('coin'),190+(j-(i-10)/2)*122,83,1.15) for j in range(i-9)),545,238)
for i in [11,12]:
 s(f'devolver-{i}',rect(8,8,1140,169,26,WHITE)+''.join(g(item('coin'),17+78*j,52,.66) for j in range(i))+label(str(i),1047,126,85,BLUE),1160,186)
s('so-uma',arc('M9 9H102V109H9Z',RED,10),112,120)
s('pergunta-juros',rect(7,7,529,218,25,CREAM)+label('Juros do empréstimo',276,68,44,NAVY,484)+label('?',271,194,105,BLUE),547,238)
s('taxa-basica',faixa('Taxa básica de juros',700),700,114)
m='Outra notícia'
z='nela aparece'
a='A Selic é a taxa'
u='As outras taxas'
f='E o que muda'
t='para doze por cento'
y='Imagine dois'
j='E quando a Selic desce'
q='Um empréstimo novo'
l=at('Mais barato',.27,2)
h='Então guarde'
k='quando a Selic sobe os'
w='Quando ela desce'
p0='Mas quem'
r=inicia([act(H,222,135,1.1),act(Z,1548,220,.87,z,a)])
r['dialogos']=[dict(ator=Z,fala='Selic é nome de bicho?',tomada='fala-zappy-exp-fin-9-bicho',retiming=[[0,0],[.16,.11],[.76,.79],[.99,.86],[1.03,1.02],[1.35,1.49],[1.5,1.65],[1.77,2.23],[2.46,2.46]])]
r['tratamentoVoz']=dict(sha256='bb9450cda7ea87b0bb174625d98677fe3d095611c08608823fcf6c17a43b70c6',tempos=[[8.03,8.03],[8.54,8.76],[9.13,9.08],[10.43,10.57],[10.9,10.9]])
put('cestavila',737,201,1.17,None,m)
put('ipca',832,541,1,None,m)
put('jornalvila',755,208,2.37,m,a)
put('selic',836,639,1,z,a)
gest(H,'Bicho não','cara-curiosa',1.62)
put('dial',803,131,3.11,a,u)
put('taxa-basica',639,558,1,'taxa básica',u)
banda(u,f,'como a banda')
for i,(de,ate,num) in enumerate([(f,t,10),(t,y,12),(j,h,10),(h,w,12),(w,None,10)]):
 put('sinal-'+str(num),535,212,1,de,ate,'medidor-'+str(i),seca=True)
for i,(de,ate,num) in enumerate([(f,'pegar emprestado costuma',10),('pegar emprestado costuma',y,12),(l,h,10),(k,w,12),(w,p0,10)]):
 put('juros-'+str(num),1044,318,1,de,ate,'preco-credito-'+str(i),seca=True)
gest(H,'pegar emprestado costuma','apontar-d',1.81,alvo='preco-credito-1')
put('calendar',650,134,1.84,y,j)
put('wallet',1138,137,1.75,y,j)
put('devolver-11',477,392,1,'Num deles',j)
put('devolver-12',477,616,1,'No outro devolve',j)
put('so-uma',1344,647,1,'O de doze',j)
shot('devolver-11',1.29,1058,487,'No outro devolve',j,'detalhe')
put('pergunta-juros',1044,318,1,j,l)
gest(H,q,'escuta',5.63,junto=True)
gest(H,l,'apresentar',1.11)
gest(H,'os outros juros','apontar-d',1.57,alvo='preco-credito-3')
put('duvida',1104,285,1,p0,None)
gest(H,p0,'pensar',2.39)
finish(2,[('selic','Zappy pergunta sobre a palavra do jornal.'),('regente-1','A banda acompanha a batuta do maestro.'),('medidor-1','O ponteiro sobe de dez para doze na notícia fictícia.'),('so-uma','Uma ficha a mais no segundo empréstimo de mesmo valor e prazo.'),('medidor-4','O ponteiro recua e os juros tendem a acompanhar.')])

s('bc',g(item('treasury'),63,-4,3.5)+g(faixa('Banco Central',523),9,407),540,525)
s('mesa-copom',g(item('people'),57,-17,2.72)+rect(12,248,423,94,25,GOLD)+label('Copom',222,316,59,NAVY),454,357)
s('padoca',g(item('shop'),0,8,2.22)+g(item('bread'),199,117,1.87)+g(faixa('Padaria',416),0,325),429,445)
s('padoca-preco',faixa('R$ 2',231),231,110)
s('alta',ob('M7 61L65 7L123 61H91V121H39V61Z',MINT),132,128)
s('baixa',ob('M7 64L65 119L123 64H91V7H39V64Z',GOLD),132,128)
s('mesma',arc('M13 41H115M13 84H115',BLUE,19),132,128)
def tela(um):
 titulo,antes,depois,l1,l2=('Cesta da Vila','Mês passado','Este mês',['Pão','2 reais'],['Cesta inteira','100 reais']) if um else ('Reunião do Copom','Antes','Depois',['Meta Selic','10%'],['Pão','2 reais'])
 a=rect(8,8,750,546,35,'#eff8ff')+label(titulo,451,82,52,NAVY)+ (g(cesta,45,24,.31) if um else g(item('treasury'),67,11,.81))
 for i,col in enumerate([antes,depois]):
  a+=b(302+i*217,125,208,63,13,'#daeafa' if i else DARK)+label(col,406+i*217,168,32,NAVY if i else WHITE,190)
 for i,row in enumerate([l1,l2]):
  for ii,word in enumerate([*row,'?']):
   x=[29,302,519][ii]
   w=[264,208,208][ii]
   a+=b(x,196+i*73,w,65,15,['#dceaff','#bcf6df',WHITE][ii])+label(word,x+w/2,241+i*73,36,NAVY,w-18)
 a+=rect(240,362,285,67,16,WHITE,3)+arc('M260 382V413L281 397Z',NAVY,4)+label('Ver como',400,411,40,NAVY)
 a+=b(231,449,302,79,19,BLUE)+label(depois,360,502,39,WHITE)+arc('M465 489H502M485 472L502 489L485 506',WHITE,7)
 s('noticia-'+str(um),a,767,570)
tela(1);tela(0)
a=rect(8,8,743,521,30,'#e9f6ff')
for i,(x,y,ic,nome,grupo,cor) in enumerate([(56,26,'people','Copom','Cesta de preços','#dbeaff'),(395,26,'basket','IPCA','Taxa básica de juros','#d6faea'),(227,126,'dial','Selic','Grupo que decide','#fff1c6')]):
 a+=rect(x,y,307,88,21,WHITE,2)+g(item(ic),x+23,y+1,.73)+label(nome,x+190,y+61,42,NAVY)+rect(33,246+i*91,693,76,16,cor,2)+label(grupo,341,297+i*91,42,NAVY)+label('+',678,298+i*91,49,NAVY)
s('tres-nomes',a,768,545)
s('pistas-tres',arc('M25 7H685Q708 7 708 32V186Q708 205 685 205H25Q7 205 7 186V32Q7 7 25 7Z',ORANGE,10),718,215)
s('grupos-tres',arc('M26 7H717Q734 7 734 33V257Q734 282 713 282H25Q6 282 6 257V34Q6 7 26 7Z',ORANGE,10),745,291)
s('cerca-botao',arc('M33 7H312Q332 7 332 32V85Q332 107 311 107H29Q7 107 7 85V30Q7 7 33 7Z',ORANGE,10),341,115)
m='Pense numa banda'
u='E na Selic'
n='O Brasil tem'
z='Ele ajuda a cuidar'
y='um grupo chamado'
k='a meta da Selic'
v='Antes de decidir'
q='E o preço do pão'
a=at('A padaria',.24,2)
j='Então são três'
l='Agora é a sua vez'
e='Na primeira notícia'
p0='Na notícia da reunião'
t='Por fim toque'
r=inicia([act(H,222,135,1.1)])
intro(m)
banda(m,u,'O maestro da banda')
put('dial',757,146,3.43,u,n)
put('duvida',931,602,1.11,u,n)
put('bc',701,162,1,n,y)
gest(H,'o Banco Central','apontar-d',1.69,alvo='bc')
put('pig',1311,389,1.63,'nem leva o cofrinho',z)
for i,ic in enumerate(['house','shop','bank']):
 put(ic,487+i*380,678,1.43,at(z,.31*i),y)
put('mesa-copom',513,302,1,y,q)
put('dial',1142,136,2.36,'o grupo se reúne',v,'referencia')
put('selic',1122,400,1,k,v)
for i,(obj,em) in enumerate([('alta','sobe desce'),('baixa','desce ou fica'),('mesma','fica igual')]):
 put(obj,1072+144*i,534,.86,em,v)
shot('mesa-copom',1.32,1003,464,y,v,'detalhe')
put('cestavila',1063,335,1,v,q)
gest(H,v,'apresentar',1.85)
put('mesa-copom',492,232,1,q,j,'grupo-reunido')
put('padoca',1111,146,1,q,j)
put('padoca-preco',1212,612,1,a,j)
gest(H,'quem escolhe','escuta',5.3,junto=True)
gest(H,a,'apontar-d',1.01,alvo='padoca')
gest(H,j,'mostrar-tres',2.28)
for i,(nome,ic,em,scale,off) in enumerate([('ipca','cestavila','O IPCA mostra',.69,10),('selic','dial','a Selic é a taxa',2.19,35),('copom','people','e o Copom decide',2.23,24)]):
 put(ic,515+382*i+off,290,scale,at(j,.31*i),l,'resumo-'+ic)
 put(nome,515+382*i,575,1,em,l,'nome-'+nome)
gest(H,l,'apresentar',1.46)
for i,(de,toque,ate) in enumerate([(e,'toque em Este',p0),(p0,'toque em Depois',t)]):
 obj='noticia-'+str(1-i)
 put(obj,577,162,1,de,ate)
 put('cerca-botao',790,592,1,toque,ate,'noticia-acao-'+str(i))
 shot(obj,1.51,961,477,de,ate,'detalhe')
put('tres-nomes',578,181,1,t,None)
put('pistas-tres',598,194,1,'toque em cada','depois na frase')
put('grupos-tres',588,410,1,'depois na frase',None)
shot('tres-nomes',1.48,961,470,t,None,'detalhe')
finish(3,[('bc','O Banco Central ajuda a cuidar do dinheiro do país.'),('mesa-copom','O grupo considera alta, queda ou manutenção da meta.'),('padoca','Quem decide o preço do pão é a padaria.'),('noticia-1','O botão Este mês fica embaixo de Ver como.'),('tres-nomes','Ligue os cartões às explicações do jornal.')])
