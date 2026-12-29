"""O mural é de todos. Retrato do Dedé e ilustração do jogo."""
import json
import xml.etree.ElementTree as ET
import clube_explorador as c
from clube_explorador import (
 BASE,DEST,H,B,D,NAVY,BLUE,SKY,MINT,DARK,CREAM,WHITE,GOLD,ORANGE,RED,
 g,d,b,rect,ring,ob,arc,p,label,save,spark,at,act,add,move,snd,
 start,gest,shot,intro,cloud,tree,flower,group
)
def finish(n,actions):
 ids={v['id'] for v in c.r['pecas']}
 for k,_ in actions:
  if k not in ids: raise ValueError('Peça ausente '+k)
 c.r['situacoes']=[dict(acao=t,ilustracao=k) for k,t in actions]
 (DEST/f'computacao-explorador-a12-p{n:02}.json').write_text(json.dumps(c.r,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
def s(name,a,w,h):save('mur-'+name,a,w,h)
def put(name,x,y,scale,t,u,key=None,**opts):add('mur-'+name,x,y,scale,t,u,key or name,**opts)
ui=(BASE/'packages/member-shell/src/components/activity-library/games/explorador/aula-exp-computacao.tsx').read_text('utf8')
def figura(titulo):
 i=ui.index('aria-label="'+titulo+'"')
 a=ui[ui.index('>',i)+1:ui.index('</svg>',i)].strip()
 for k in ('Width','Linecap','Linejoin'):a=a.replace('stroke'+k,'stroke-'+k.lower())
 return a
ET.register_namespace('', 'http://www.w3.org/2000/svg')
def cabeca(nome):
 model=ET.parse(BASE/('art/aulas/flat-2d/prototipos/'+nome+'.svg')).getroot()[-1]
 def still(el):
  for child in list(el):
   if 'display:none' in child.get('style','').replace(' ','') or child.get('display')=='none':
    el.remove(child)
   else: still(child)
  for k in list(el.attrib):
   if k.startswith('data-'):del el.attrib[k]
  return ET.tostring(el,encoding='unicode')
 return still(model[-1])
def cadeado():
 return arc('M34 70V47C34 -6 108 -6 108 47V70',NAVY,16)+rect(10,63,122,94,20,GOLD)+d(70,101,15,NAVY)+arc('M70 99V129',NAVY,13)
def fundo():
 return rect(9,9,383,376,26,WHITE)+b(22,22,357,330,20,SKY)
def aviso():
 return rect(10,10,620,238,54,'#ffefbe')+ob('M93 239L52 283L173 239', '#ffefbe')+b(76,224,118,20,5,'#ffefbe')
def grupo():
 return ''.join(g(b(0,76,84,100,36,col)+ring(42,45,39,pele)+d(29,37,5,NAVY)+d(54,37,5,NAVY)+arc('M28 56Q40 65 56 56',NAVY,4),x,y) for x,y,col,pele in [(14,30,RED,'#c37952'),(216,30,MINT,'#f8c391'),(114,6,BLUE,'#ffd5ae')])
def tag(txt,w=392):
 return rect(6,8,w-12,114,39,CREAM)+label(txt,w/2,88,53,NAVY,w-63)
pic=fundo()+b(173,245,58,64,11,'#efaa7b')+ob('M84 351Q93 283 202 283Q303 285 319 351Z',NAVY)+spark(200,331,.64)+g(cabeca('dede-crianca'),-45,34,1.02)
pic+=d(252,211,14,WHITE)+d(245,207,10,WHITE)+d(260,208,8,'#895243')+d(248,230,6,WHITE)
s('dede',pic,402,401)
s('colega',figura('Foto da colega'),190,167)
s('cadeado',cadeado(),144,170)
s('grupo',grupo(),316,215)
s('pergunta',tag('Posso?'),392,132)
s('nao',tag('Não'),392,132)
s('outra',tag('?'),392,132)
s('pasta',ob('M13 412V17H182L253 74H497V412Z',ORANGE),510,425)
s('fechada',rect(12,10,480,270,36,GOLD)+g(cadeado(),179,57,1),505,296)
s('cartaz',rect(10,10,528,461,22,'#d99b55')+b(25,25,499,428,12,'#ffe1b0')+ring(273,68,18,RED)+label('Mural',273,290,91,NAVY),551,481)
s('foto-bolo',fundo()+g(''.join(ET.tostring(el,encoding='unicode') for el in ET.parse(BASE/'art/aulas/estudio/clube-arq-bolo.svg').getroot()),53,57,.99),402,401)
s('envio',arc('M18 56H234M179 13L234 56L179 99',DARK,19),252,115)
def tarefa(n,t,x,y,k):
 add('duas-escolhas',554,422,1,t,None)
 put(n,x,y,k,t,None)
 gest(H,t,'apresentar',1.7)
 shot(H,1.23,785,478,t,None,'medio-da-professora')
a='a Debinha tirou'
v='quis mandar'
m='a foto pode ser copiada'
q='Dedé posso mandar'
w='O Dedé fez'
u='A Debinha respeitou'
i='Se fosse'
y='O que ela pode'
t=at('Uma foto do bolo',.26)
e='Agora sua colega'
r=c.r=start([act(H,235,133,1.14),act(B,1651,226,.97,a,i),act(D,635,203,1,at(q,-.38),i)])
r['dialogos']=[dict(ator=B,fala='Dedé, posso mandar essa foto para o grupo?',tomada='fala-debinha-exp-comp-12')]
intro(a)
put('dede',535,278,1,a,at(q,-.38),'retrato')
shot('retrato',1.83,737,475,'com a bochecha',v,'detalhe')
put('grupo',1191,365,1,v,at(q,-.38))
put('envio',965,408,.77,v,'Mas a foto')
for k in range(3):put('dede',706,483,.29,at(m,.14+k*.39),at(q,-.38),'copia-'+str(k),mover=[move(at(m,.54+k*.39),1043+k*143,218,.88,76)])
put('pergunta',938,280,1,at(q,-.34),w)
put('nao',938,280,1,w,u)
gest(D,at(w,.29),'mao-pare',1.48)
put('pasta',884,331,1,u,i)
put('dede',1010,485,.63,at(q,-.34),i,'guardar',mover=[move(u,1010,228,.5),move('guardou a foto',1010,455,.77)])
put('fechada',887,467,1,'guardou a foto',i)
shot('fechada',1.63,1118,504,'e não mandou',i,'detalhe')
put('cadeado',828,207,2.17,i,y,'privado')
gest(H,'você ia querer','escuta',2.8,junto=True)
put('outra',775,321,1,y,t)
gest(H,y,'pensar',2.36,junto=True)
put('foto-bolo',757,187,1.23,t,e)
shot('foto-bolo',1.55,999,429,t,e,'detalhe')
tarefa('colega',e,1103,349,1.69)
finish(1,[('retrato','Reconhecer o Dedé na foto.'),('grupo','Pensar em quem vê a imagem.'),('nao','Respeitar o sinal de não.'),('fechada','Guardar a foto.'),('foto-bolo','Sugerir uma foto sem pessoas.'),('colega','Considerar a vontade da colega.')])

def casa():
 return rect(42,99,155,124,14,'#ffe29e')+ob('M15 111L119 15L228 111Z',RED)+rect(97,151,45,73,5,BLUE)+rect(52,125,31,35,6,SKY,4)+rect(156,125,31,35,6,SKY,4)
def chave():
 return ob('M71 130C-16 135 -7 10 71 17Q128 21 129 73H229V123H201V103H178V123H151V98H123Q107 133 71 130Z',GOLD)+ring(49,72,15,WHITE,5)
def escola():
 return rect(31,102,195,104,8,ORANGE)+ob('M16 99L126 29L242 99Z',RED)+ring(126,73,17,WHITE,4)+arc('M125 60V74H133',NAVY,4)+rect(104,132,41,76,3,WHITE)+rect(50,130,30,45,6,SKY,4)+rect(170,130,30,45,6,SKY,4)
def moedas():
 return ''.join(rect(15,162-21*j,119,27,9,GOLD,4) for j in range(6))+ring(127,119,66,GOLD)+label('100',126,137,47,NAVY)
def tela():
 return rect(8,8,744,436,57,NAVY)+b(39,35,679,376,36,WHITE)
def adulto():
 return rect(5,6,218,230,49,WHITE)+b(43,87,137,119,25,'#392620')+b(92,138,38,65,12,'#edb38b')+p('M27 221Q32 180 86 178L110 209L139 178Q186 182 199 221Z',ORANGE)+g(cabeca('helena'),-85,-4,.82)
s('tela',tela(),762,453)
s('jogo',b(4,4,616,315,32,SKY)+cloud(11,9,1.3)+cloud(319,32,1)+b(3,211,617,112,16,MINT)+g(grupo(),64,118,.65)+g(moedas(),368,31,.87),625,329)
s('recado',aviso()+g(casa(),46,15,.87)+label('?',317,167,117,RED)+g(moedas(),389,14,1.04),644,291)
s('alarme',ob('M98 11L185 166H12Z',GOLD)+label('!',100,148,106,NAVY),199,177)
s('casa',casa(),247,236)
s('chave',chave(),243,148)
s('escola',escola(),257,222)
s('prof',adulto(),228,304)
s('senha',aviso()+g(chave(),19,71,.77)+label('Mande a senha',412,103,54,NAVY,371)+label('para ganhar!',417,176,54,NAVY,354),644,291)
s('parar',ring(111,111,96,RED)+b(72,60,27,102,8,WHITE)+b(123,60,27,102,8,WHITE),222,222)
s('balao',aviso()+d(185,120,24,BLUE)+d(320,120,24,BLUE)+d(455,120,24,BLUE),644,291)
s('risco',arc('M16 16L268 178M268 16L16 178',RED,21),288,198)
a='O Dedé está'
m='chega uma mensagem'
v='Opa cuidado'
q='Endereço senha'
w='Com o endereço'
u='Se pedirem'
i='O Dedé fez'
y='Mostre comigo'
j=at('Muito bem',.37)
t=at('Pode ser alguém',.34)
e='Agora apareceu'
r=c.r=start([act(H,235,133,1.14),act(D,1607,207,1,a,e)])
put('cadeado',816,247,1.88,None,a,'protegido')
put('tela',613,251,1,a,q,'aberto')
put('jogo',678,308,1,a,m)
put('recado',670,339,1,m,q)
shot('aberto',1.75,995,463,m,v,'detalhe')
put('alarme',1255,161,1,v,q)
gest(H,v,'mao-pare',1.52)
put('casa',530,348,.9,q,w,'lar')
put('chave',779,394,.87,'senha foto',w,'segredo')
put('dede',1041,342,.54,'foto e o nome',w,'retrato')
put('escola',1276,352,.88,'o nome da sua escola',w)
shot('lar',1.57,996,458,q,w,'detalhe')
put('casa',854,216,1.49,w,u)
put('parar',592,337,1,'você para',i)
put('balao',904,387,.43,'não responde',i)
put('risco',917,349,.84,at('não responde',.37),i)
put('prof',1232,327,.9,'chama um adulto',i)
gest(D,'parou e me chamou','mao-pare',1.35)
gest(H,i,'apresentar',1.32)
put('parar',787,276,1.32,y,j,'pare')
gest(H,at(y,.28),'mao-pare',3.65,junto=True)
gest(D,at('Mostre comigo a mão de pare',.16,fim=True),'mao-pare',2.46,junto=True)
put('outra',755,356,1,'quem é um adulto',t)
gest(H,'quem é um adulto','escuta',2.76,junto=True)
put('grupo',633,299,1.06,t,e)
put('prof',1076,271,1,'ou a sua professora',e,'escolha')
tarefa('senha',e,1093,386,.68)
finish(2,[('jogo','Ver o jogo do Dedé.'),('recado','Reconhecer o pedido de endereço.'),('segredo','Identificar informações pessoais.'),('parar','Parar sem responder.'),('prof','Pedir ajuda.'),('pare','Ensaiar o gesto junto com o Dedé.'),('senha','Identificar o pedido do jogo.')])
def capa(msg):
 return rect(6,6,404,330,46,WHITE)+label(msg,210,286,45,NAVY,341)
s('conta',b(0,0,620,94,28,SKY)+label('Debinha',172,65,53,NAVY)+b(426,7,187,80,23,BLUE)+label('Sair',519,64,49,WHITE),620,100)
s('realce',arc('M39 8H185Q215 8 215 38V82Q215 112 185 112H39Q9 112 9 82V38Q9 8 39 8Z',ORANGE,13),224,122)
s('toque',arc('M39 49L65 75M9 47L67 48M63 8L67 48',GOLD,8)+ob('M65 45L79 142L101 116L129 151L151 133L124 98L158 89Z',WHITE),166,160)
s('janela',b(4,2,620,341,20,SKY)+g(grupo(),187,104,.85),631,345)
s('login',g(cadeado(),125,4,1.04)+b(4,195,398,94,26,BLUE)+label('Entrar',204,262,57,WHITE),410,296)
s('raio',capa('Raio Azul')+ob('M216 35L120 150H191L164 227L297 99H222L292 35Z',BLUE),418,346)
s('nome',capa('Nome e escola')+g(escola(),111,34,.82),418,346)
s('certo',ring(65,65,58,MINT)+arc('M34 64L56 91L99 40',NAVY,15),132,132)
s('perfil',tela()+label('Conta da Debinha',380,130,54,NAVY,615)+d(380,273,124,SKY)+b(362,280,36,68,13,'#f4aa76')+ob('M302 364Q314 328 357 326Q380 351 403 326Q446 328 458 364Q380 425 302 364Z','#ff819b',4)+g(cabeca('debinha-crianca'),224,145,.65),762,453)
s('apelido',capa('Apelido no jogo')+label('?',208,188,144,BLUE),418,346)
a='O tablet do clube'
m='A Debinha entrou'
v='desenhou e foi brincar'
q='Quando o Dedé'
w='os desenhos dela'
u='O Dedé não mexeu'
i='O que a Debinha'
y=at('Sair da conta',.28)
j='Fechar a janela'
f=at(j,.16)
l=at('pode deixar',.45)
t='Procure o botão'
k=at('botão Sair',.46,fim=True)
e='E no jogo'
o='Qual dá menos'
pista=at('Raio Azul Agora',.32)
z='Agora é a sua vez'
r=c.r=start([act(H,235,133,1.14),act(B,1624,198,1,m,'foi brincar'),act(D,1624,203,1,q,y)])
put('cadeado',816,247,1.88,None,a)
put('tela',613,251,1,a,e,'tablet')
put('grupo',838,356,1,a,m)
put('conta',680,306,1,m,f,'perfil')
put('janela',679,304,1,f,l)
put('conta',680,306,1,l,k,'retorno')
for num in range(3):
 for ini,end,prefix in [(at(v,num*.28),f,'desenho'),(l,k,'volta')]:
  add('arq-arq'+str(num),685+207*num,432,.56,ini,end,prefix+str(num))
shot('tablet',1.79,994,457,w,u,'detalhe')
gest(H,i,'escuta',2.06,junto=True)
put('realce',1088,293,1,y,f,'sair')
shot('tablet',1.81,995,460,y,'a próxima pessoa','detalhe')
put('realce',1088,293,1,t,k,'botao')
put('toque',1284,483,.82,t,k,mover=[move(at(t,.16),1160,333,.67)])
put('login',786,326,1,k,e)
put('apelido',788,280,1,e,o,'jogador')
put('raio',548,277,1,o,z)
put('nome',1034,277,1,o,pista)
put('certo',882,218,.93,pista,z)
gest(H,at('Raio Azul ou',-.25),'escuta',2.36,junto=True)
put('perfil',648,301,.74,z,'Depois escolha','tablet-turma')
put('apelido',738,305,1,'Depois escolha',None,'nick')
gest(H,z,'apresentar',1.49)
shot(H,1.31,735,482,z,None,'medio-da-professora')
finish(3,[('tablet','Reconhecer o aparelho compartilhado.'),('desenho0','Encontrar os desenhos abertos.'),('sair','Localizar Sair dentro da conta.'),('retorno','Rever a galeria depois de fechar a janela.'),('login','Ver o pedido de entrada depois de sair.'),('raio','Escolher um apelido.'),('tablet-turma','Devolver o tablet da turma.'),('nick','Pensar nas pistas do apelido.')])
