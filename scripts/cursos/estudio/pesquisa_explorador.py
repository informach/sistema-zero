"""Detetives da pesquisa. Experiências simuladas e leitura de fontes."""
import json
import clube_explorador as c
from clube_explorador import (
 BASE,DEST,H,B,D,Z,NAVY,BLUE,SKY,MINT,DARK,CREAM,WHITE,GOLD,ORANGE,RED,
 g,d,b,rect,ring,ob,arc,p,label,save,spark,at,act,add,move,snd,
 start,gest,shot,intro,cloud,tree,flower,group
)
def finish(n,actions):
 ids={v['id'] for v in c.r['pecas']}
 for k,_ in actions:
  if k not in ids: raise ValueError('Peça ausente '+k)
 c.r['situacoes']=[dict(acao=t,ilustracao=k) for k,t in actions]
 (DEST/f'computacao-explorador-a11-p{n:02}.json').write_text(json.dumps(c.r,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
def s(name,a,w,h):save('pes-'+name,a,w,h)
def put(name,x,y,scale,t,u,key=None,**opts):add('pes-'+name,x,y,scale,t,u,key or name,**opts)
ui=(BASE/'packages/member-shell/src/components/activity-library/games/explorador/aula-exp-computacao.tsx').read_text('utf8')
def figura(titulo):
 i=ui.index('aria-label="'+titulo+'"')
 a=ui[ui.index('>',i)+1:ui.index('</svg>',i)].strip()
 for k in ('Width','Linecap','Linejoin'):a=a.replace('stroke'+k,'stroke-'+k.lower())
 return a
rabbit=figura('Coelho do guia de animais')
s('coelho',rabbit,156,174)
def foco(w,h):
 return f'<rect x="9" y="9" width="{w-18}" height="{h-18}" rx="32" stroke="#f19e16" fill="none" stroke-width="16"/>'
def lupa(x,y,k=1):
 return g(arc('M53 52L87 87',NAVY,17)+ring(34,34,26,SKY,7)+arc('M20 34Q19 22 32 20',WHITE,6),x,y,k)
def tart():
 a=ob('M46 182L10 143L69 156Z',DARK)+rect(55,158,58,62,20,MINT)+rect(178,158,59,62,20,MINT)
 a+=ob('M201 183Q249 184 263 146C206 66 306 27 339 83Q385 161 293 163Q291 198 239 201Z','#7ed580')
 a+=ob('M41 171C32 -7 249 -5 257 171Z',DARK)+arc('M98 57L122 85H176L196 55M123 85L105 126L60 112M105 126L125 164M176 85L196 126L178 164M196 126L234 111','#8fd471',10)
 return a+rect(31,156,235,33,14,'#f9cf71')+d(306,97,12,NAVY)+d(311,94,4,WHITE)+arc('M315 131Q329 139 347 125',NAVY,5)+d(284,126,10,'#ffa099')
def card(x=341,y=308,col=WHITE):
 return rect(9,9,x-18,y-18,20,col)
def busca(t,w=866):
 return rect(8,8,w-16,116,51,WHITE)+lupa(42,32,.77)+(label(t,w/2+42,84,55,NAVY,w-170) if t else '')
def wheel(x):
 return ring(x,205,22,BLUE)+d(x,205,10,WHITE)
def livro(a,t):
 return rect(10,10,287,344,25,DARK)+b(21,313,265,31,13,WHITE)+b(24,24,259,239,17,CREAM)+a+label(t,151,300,34,WHITE,262)
s('tartaruga',tart(),361,229)
s('brinquedo',card()+g(tart()+wheel(83)+wheel(206),31,30,.78)+label('Brinquedo',171,272,45,NAVY),341,308)
s('desenho',card()+g(tart(),32,24,.73)+arc('M47 209Q101 193 164 215T306 203',BLUE,9)+label('Desenho',171,272,45,NAVY),341,308)
s('bolo',card()+rect(55,136,222,81,19,'#ee9541')+b(60,162,212,16,2,'#ffdd85')+rect(53,121,225,28,13,'#fa80ae')+g(tart(),85,17,.47)+rect(31,207,274,19,9,SKY)+label('Bolo',171,278,45,NAVY),341,308)
s('guia',livro(g(tart(),39,64,.66),'Guia de animais'),310,370)
s('lupa',lupa(4,5),103,103)
for i,t in enumerate(['','tartaruga','?','tartaruga comida']):s('busca'+str(i),busca(t),866,136)
s('foco',foco(357,324),357,324)
s('prato',ring(106,105,95,SKY)+ring(106,105,70,WHITE,4)+label('?',106,142,101,BLUE),215,215)
def escolhas(n,t):
 s(n,card(446,126,'#f3f8ff')+label(t,226,82,42,NAVY,378),446,126)
def jogo(n,t):
 put('coelho',854,138,1.85,t,None)
 for k in range(2):put(n+str(k),523+478*k,555,1,t,None)
 gest(H,t,'apresentar',1.62)
 shot(H,1.18,831,472,t,None,'medio-da-professora')
for k,t in enumerate(['Comida','Coelho e comida','Coelhos','Aves']):escolhas('termo'+str(k),t)
a=at('Eu quero saber',-.21)
l='O Dedé vai'
m='Aqui no clube'
v='escreveu só tartaruga'
w='uma tartaruga de brinquedo'
q='Por que esse bolo'
u='A palavra tartaruga'
i='Que palavras'
y=at('Tartaruga e comida',.24)
t='numa página'
e='Sua vez'
r=c.r=start([act(H,235,133,1.14),act(D,1726,188,1,a,e)])
r['dialogos']=[dict(ator=D,fala='Eu quero saber o que a tartaruga come!',tomada='fala-dede-exp-comp-11')]
intro(a)
put('tartaruga',597,291,1.45,a,m)
put('prato',1158,358,1,a,m,'pergunta')
put('busca0',573,165,1,m,v)
gest(D,'o lugar da pesquisa','apresentar',1.83)
put('busca1',573,165,1,v,i)
shot('busca1',1.71,1003,328,v,w,'detalhe')
for k,(n,b1) in enumerate([('brinquedo',w),('desenho','desenho de tartaruga'),('bolo','até um bolo')]):
 put(n,453+k*375,374,1,b1,i)
shot('brinquedo',1.39,998,426,w,u,'detalhe')
put('foco',1195,366,1,q,u)
gest(H,u,'pensar',1.83)
put('busca2',573,165,1,i,y)
gest(H,i,'escuta',2.6,junto=True)
put('busca3',573,165,1,y,e)
put('tartaruga',534,406,.94,y,e,'bicho')
put('prato',930,416,.88,at('Tartaruga e comida',.74),e,'comer')
put('guia',1226,336,.91,t,e)
shot('guia',1.47,1010,433,t,e,'detalhe')
jogo('termo',e)
finish(1,[('pergunta','Perguntar o que o animal come.'),('busca1','Pesquisar com uma só palavra.'),('bolo','Avaliar se o resultado ajuda.'),('busca3','Combinar dois termos.'),('guia','Procurar uma fonte sobre bichos.'),('coelho','Pensar na busca do jogo.')])

for k,t in enumerate(['Coelhos','Aves']):escolhas('capitulo'+str(k),t)
def pinguim():
 a=ob('M54 113C-13 168 12 249 56 175L173 166C235 211 219 143 169 116Z',NAVY)
 a+=ob('M42 80C38 -8 174 -7 171 82C170 112 204 222 122 223C13 231 41 154 42 80Z',NAVY)
 a+=ob('M50 222Q42 201 99 210L102 226H55ZM115 226L117 210Q177 202 164 226Z',ORANGE)
 return a+d(88,75,33,WHITE)+d(126,75,33,WHITE)+b(58,68,98,133,48,WHITE)+d(89,70,8,NAVY)+d(126,70,8,NAVY)+ob('M88 88L108 81L126 88L108 103Z',GOLD,3)+d(71,94,7,'#ff9999')+d(143,94,7,'#ff9999')
def nadar():
 return group(pinguim(),'translate(6 204) rotate(-86)')
def pagina():
 return rect(8,9,472,431,26,WHITE)+b(18,20,451,321,17,SKY)
s('pinguim',pinguim(),226,239)
s('nadar',nadar(),265,225)
s('palpite',pagina()+cloud(35,38,1.07)+cloud(272,95,1.26)+cloud(25,215,.83)+label('Palpite',244,407,61,NAVY),489,453)
s('nada',pagina()+b(19,114,450,224,18,'#489aff')+label('Guia',244,407,61,NAVY)+arc('M64 291Q66 242 47 233M71 300L89 251M371 296L402 227M393 287L421 275',DARK,13)+d(342,163,10,WHITE)+d(367,135,15,WHITE),489,453)
s('indice',rect(10,11,572,362,18,DARK)+rect(30,26,528,332,12,CREAM)+label('Índice',290,96,62,NAVY)+g(rabbit,54,100,.67)+label('Coelho',316,181,50,NAVY)+g(pinguim(),43,220,.53)+label('Pinguim',321,301,50,NAVY),597,389)
s('linha',foco(513,133),513,133)
for idx,a in enumerate([arc('M42 42L104 104M42 104L104 42',RED,17),arc('M35 77L64 105L115 42',DARK,17),label('?',73,105,98,BLUE)]):s('selo'+str(idx),ring(73,73,65,WHITE)+a,147,147)
a='A Debinha quis'
l='o palpite'
m='Sim o pinguim'
q='ou para baixo se acha que não'
v='Faça o joinha'
w='Mesmo assim'
u='A Debinha abriu'
i='O pinguim tem'
y='Joinha para baixo'
e='Agora o que cobre'
r=c.r=start([act(H,235,133,1.14),act(B,1643,190,1.03,a,e),act(Z,1294,288,1.13,v,u)])
r['dialogos']=[dict(ator=Z,fala='Mas a resposta veio com tanta certeza!',tomada='fala-zappy-exp-comp-11')]
put('guia',768,248,1.23,None,a,'lembrar')
put('pinguim',811,193,1.87,a,l,'ave')
gest(B,'se o pinguim voa','pensar',1.74)
put('palpite',595,211,1,l,u)
put('pinguim',735,304,.97,l,u,'voar',mover=[move(m,737,223,.78,0),move(at(m,.84),718,277,.8,0),move(at(m,1.72),755,233,.6,0)])
shot(H,1.66,588,381,'Faça o joinha','se acha que não','medio-da-professora')
gest(H,'Faça o joinha','joinha-cima',1.74)
gest(H,q,'joinha-baixo',1.51)
gest(B,at(q,.18,fim=True),'pensar',1.92,junto=True)
put('selo2',960,553,.89,w,u)
put('indice',652,228,1.05,u,i)
put('linha',689,456,1.05,'pinguim no índice',i)
shot('indice',1.88,965,437,u,i,'detalhe')
put('nada',964,229,1,i,e)
put('nadar',1162,329,1,i,e,'movel',mover=[move('Ele nada',1002,341,1.48,35)])
put('palpite',472,229,.94,i,e,'errado')
put('pinguim',587,279,.99,i,e,'falso')
shot('nada',1.63,969,467,i,y,'detalhe')
gest(H,y,'joinha-baixo',1.34)
gest(B,y,'joinha-baixo',1.34)
put('selo0',840,172,.89,y,e,'xis')
put('selo1',1338,172,.89,y,e,'visto')
jogo('capitulo',e)
finish(2,[('ave','Perguntar se o pinguim voa.'),('palpite','Destacar que a afirmação é um palpite.'),('linha','Localizar o pinguim no índice.'),('movel','Ver o pinguim nadar.'),('visto','Conferir o palpite com o guia.'),('coelho','Escolher o capítulo do livro.')])

def janela(t,cor):
 return rect(9,9,580,664,34,WHITE)+b(13,14,572,82,22,cor)+label('Navegador '+t,300,70,46,WHITE)+b(36,113,524,83,41,'#eaf3ff')+lupa(59,131,.5)
def historia():
 a=arc('M96 61Q80 34 108 31Q133 29 135 53V88L59 120H204L135 88',NAVY,6)
 a+=ob('M57 156Q57 83 129 87Q207 89 205 156Z',DARK)+arc('M128 94V154M73 118L128 143L183 118',MINT,9)
 a+=ring(340,86,59,'#9edb66')+ob('M269 77Q255 8 341 9Q425 9 404 58Q354 34 269 77Z','#fda3cf')+d(362,76,8,NAVY)+arc('M351 106Q368 117 389 99',NAVY,6)
 a+=ob('M184 158H475Q469 252 429 252H247Q188 248 184 158Z',SKY)+rect(168,140,325,37,18,WHITE)
 return a+d(212,109,21,SKY)+d(240,75,13,SKY)+d(439,106,16,SKY)
s('janela-a',janela('Azul',BLUE),598,683)
s('janela-b',janela('Verde',DARK),598,683)
s('pergunta-casco',label('tartaruga casco',217,49,43,NAVY,411),435,73)
s('fato',g(tart(),100,12,.99)+label('Casco duro',279,304,44,NAVY)+label('Parte do corpo',279,377,42,NAVY),559,396)
s('conto',g(historia(),10,0,.94)+label('Casco duro',279,304,44,NAVY)+label('Sai para o banho',279,377,42,NAVY),559,396)
s('comum',foco(441,79),441,79)
s('bio',lupa(19,11,.6)+label('Bióloga',279,53,44,DARK),554,77)
s('autor',spark(58,36,1)+label('Contador de histórias',303,51,39,DARK,450),554,77)
s('pesquisar',label('coelho comida',217,49,43,NAVY,405),433,73)
s('moldura',foco(490,120),490,120)
for k,n in enumerate(['Lupa','Foguete']):
 s('botao-'+str(k),rect(8,9,460,96,22,'#eff7ff',5)+lupa(29,30,.58)+label('Busca '+n,261,71,43,NAVY,357),477,116)
 s('fonte-'+str(k),rect(19,5,227,56,14,'#fff1ad',3)+label('Textos',131,45,34,NAVY)+rect(280,5,223,56,14,WHITE,3)+label('Imagens',391,45,34,NAVY)+label(['Clínica dos Bichos','Fã de Desenhos'][k],263,128,43,NAVY,512)+g(rabbit,189,138,.92)+label('Quem escreveu?',263,382,43,NAVY),533,406)
s('assinatura',foco(487,91),487,91)
a='E na internet'
l='Eu abri dois'
m='o Dedé pesquisou'
v='Um site diz'
w='O outro diz'
q='O que os dois sites'
u=at('Que o casco é duro a gente',.25)
i='A gente olha'
y='Em qual você'
j=at('No da bióloga',.27)
e='Agora é a sua vez'
f='Toque em Busca'
z='e em Busca Foguete'
h='dizem igual sobre o coelho'
ponto='Depois veja'
r=c.r=start([act(H,235,133,1.14),act(D,1760,220,.91,l,v)])
r['tratamentoVoz']=dict(sha256='a0f733be7e17affc5fe297a1ab3f604ef5c1139b290d26a7f4fa4831ed27f149',tempos=[[22.15,22.15],[22.52,22.7],[22.59,23.23],[23.26,23.29],[23.37,23.37]])
put('guia',729,168,1.41,None,a,'livro')
put('lupa',797,251,3,a,l,'pesquisa')
gest(H,'Navegador é','apresentar',1.73)
for k,x in enumerate([410,1042]):
 side=str(k)
 put(['janela-a','janela-b'][k],x,127,1,l,None,'janela-'+side)
 put('pergunta-casco',x+113,247,1,m,e,'assunto-'+side)
 put(['fato','conto'][k],x+21,330,1,[v,w][k],e)
 put('comum',x+80,577,1,u,i,'duro-'+side)
 put(['bio','autor'][k],x+25,720,1,i,e)
 put('pesquisar',x+113,247,1,e,None,'termos-'+side)
 put('botao-'+side,x+60,468,1,e,[z,h][k])
 put('moldura',x+54,465,1,[f,z][k],[z,h][k],'toque-'+side,seca=True)
 put('fonte-'+side,x+35,349,1,[z,h][k],None)
 put('assinatura',x+56,671,1,ponto,None,'quem-'+side)
shot('janela-0',1.35,1024,466,v,i,'detalhe')
gest(H,y,'escuta',2.38,junto=True)
put('selo1',842,317,.97,j,e,'certo')
shot('janela-0',1.36,1022,468,j,e,'detalhe')
shot('janela-0',1.34,1022,468,f,None,'detalhe')
finish(3,[('pesquisa','Abrir um navegador.'),('janela-0','Pesquisar a mesma coisa nos dois navegadores.'),('conto','Comparar uma história com a página sobre animais.'),('duro-0','Achar a informação comum.'),('bio','Conferir a autoria.'),('toque-0','Indicar as duas buscas da atividade.'),('quem-1','Localizar a indicação de autoria.')])
