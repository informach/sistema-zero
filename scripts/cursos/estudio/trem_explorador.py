"""A hora de parar. Trilhos, bandeira e controles do mesmo jogo nas duas partes."""
import json
import clube_explorador as c
from clube_explorador import (
 DEST, H, B, D, Z, NAVY, BLUE, SKY, MINT, DARK, CREAM, WHITE, GOLD, ORANGE, RED,
 g, d, b, rect, ring, ob, arc, p, label, save, spark, at, act, add, move, snd,
 start, gest, shot, intro,
)
def finish(n,actions):
 c.r['situacoes']=[dict(acao=t,ilustracao=k) for k,t in actions]
 (DEST/f'computacao-explorador-a04-p{n:02}.json').write_text(json.dumps(c.r,ensure_ascii=False,indent=2)+'\n',encoding='utf8')

# A locomotiva é feita de peças grandes para continuar legível no celular.
loco=arc('M130 49V25',NAVY,21)+ob('M112 14H149L143 39H119Z',GOLD)
loco+=rect(62,48,99,56,16,BLUE)+b(87,55,61,11,5,SKY)+arc('M134 50V100',NAVY,5)
loco+=ob('M149 99H160L178 124H148Z',RED)+ring(160,77,10,GOLD,4)
loco+=rect(20,20,61,84,6,RED)+rect(8,8,86,12,5,NAVY,3)+rect(31,34,37,34,6,SKY,5)
loco+=arc('M37 57L53 41',WHITE,6)+rect(14,98,143,13,6,'#bd343e',4)
for x in (40,89,137):
 loco+=ring(x,115,19,CREAM,5)+d(x,115,8,ORANGE)
save('locomotiva',loco,186,144)
flag=arc('M14 103V12','#954419',9)+p('M14 16C52 -14 61 42 102 14V73C64 100 47 46 14 74Z',GOLD)
flag+=arc('M14 16C52 -14 61 42 102 14V73C64 100 47 46 14 74Z','#954419',8)+d(14,10,8,'#954419')
save('bandeirinha',flag,112,112)
rail=rect(9,9,974,332,34,'#a3e0fa')+c.cloud(223,16,.8)+c.cloud(631,12,.83)
rail+=p('M15 230Q110 115 232 186T450 190Q560 86 710 175T976 159V306H15Z','#77d3af')
for x in (20,263,506,749):
 rail+=b(x,39,221,259,26,'#f4fcff')
 rail+=b(x+6,281,209,12,6,'#c6ebef')
for x in range(39,954,53):rail+=rect(x,299,23,32,4,'#d2936e',3)
rail+=arc('M25 302H966M25 322H966',NAVY,8)
save('trilhos',rail,992,352)
save('aqui',rect(5,5,211,249,24,'#fff6d7',4)+b(12,236,196,11,5,'#ffdc75'),222,260)
for i in range(1,4):
 save(f'passo-{i}',ring(53,53,45,BLUE,4)+label(str(i),53,71,54,WHITE),106,106)
for key,word in [('andar','Andar 3'),('ate','Até a bandeira')]:
 icon=g(flag,32,23,.59) if key=='ate' else arc('M38 53V41Q38 32 51 32H87L76 20M87 32L76 44M87 59V72Q87 80 76 80H39L51 68M39 80L51 92',NAVY,7)
 save('trem-'+key,rect(7,7,421,100,24,WHITE,5)+icon+label(word,256,71,39,NAVY),436,115)
save('festa',spark(43,64,1.15)+spark(116,28,.77,WHITE)+spark(187,67,.93),222,108)
save('ja-cheguei',rect(7,7,378,100,35,CREAM,5)+label('Já cheguei?',197,74,51,NAVY),394,115)
panel=rect(8,7,972,509,42,WHITE,5)+b(25,19,938,197,24,'#def8f1')+label('1 · Regra',496,71,46,NAVY)
panel+=b(25,228,938,188,24,'#def8f1')+label('2 · Quantos passos?',496,279,44,NAVY)
for j in range(4):panel+=rect(60+226*j,303,180,90,22,WHITE,4)+label(str(j),150+j*226,366,48,NAVY)
save('painel-trem',panel,992,528)
save('realce-trem',arc('M12 9H933V127H12Z',BLUE,9),946,136)
save('ver-como',rect(6,7,252,109,23,WHITE,4)+label('Ver como',131,77,39,NAVY),266,132)


def trip(key,de,ate,goal,steps,*,together=False,flag_at=None):
 add('trilhos',462,327,1,de,ate,key)
 add('bandeirinha',536+243*goal,371,.93,flag_at or de,ate,key+'-alvo')
 opts={'junto':True} if together else {}
 moves=[]
 for j,em in enumerate(steps,1):
  moves.append(move(em,500+j*243,478,.43,5))
  add('passo-'+str(j),539+j*243,700,1,em,ate,key+'-n'+str(j),**opts)
  if not together:snd(em,'madeira',.10)
 add('locomotiva',500,478,1,de,ate,key+'-trem',mover=moves,**opts)
def panel(de,goal,rule,number,go):
 add('trilhos',491,61,.94,de,None,'estacoes')
 add('aqui',510,98,.94,de,None)
 add('bandeirinha',561+228*goal,102,.86,de,None,'destino')
 add('locomotiva',526,203,.94,de,None,'maquina')
 add('painel-trem',491,409,.94,de,None,'painel')
 add('trem-andar',532,489,.94,de,None,'tres')
 add('trem-ate',969,489,.94,de,None,'ate')
 add('ver-como',638,798,.76,de,None)
 add('testar',1058,798,.76,de,None,'botao',pulsar=[go])
 add('realce-trem',516,475,.94,rule,number,'escolher')
 add('realce-trem',516,673,.94,number,go,'quantidade')
 gest(H,rule,'apresentar',1.46,alvo='painel')
 shot('painel',1.12,971,493,number,None,'superior')

a='A missão é parar';f='Qual é o plano';q='Agora a bandeira ficou';w=at('Olha só',.24)
v='Vamos tentar';u='Agora a bandeira mudou'
r=c.r=start([act(H,235,133,1.14),act(D,1672,242,.97,at(f,-.44),v)])
r['dialogos']=[dict(ator=D,fala='Eu vou mandar o trem andar três passos!',tomada='fala-dede-exp-comp-4')]
intro(a)
trip('modelo',a,f,3,['muda de casa'])
gest(H,a,'apresentar',1.66,alvo='modelo-alvo')
shot('modelo',1.5,960,517,'Cada vez',f,'detalhe')
trip('primeira',f,q,3,[at('Um dois três',0,1),'dois três Parou','três Parou'])
add('trem-andar',741,152,1,'mandar o trem',v,'plano')
gest(H,f,'pensar',1.32)
add('festa',1209,228,1,'Parou bem',q,'acerto')
gest(D,'Parou bem','comemorar',1.17)
trip('prever',q,w,1,[])
gest(H,'onde vai parar','escuta',2.27,junto=True)
trip('segunda',w,v,1,[at('Um dois três',0,2),'dois três Passou','três Passou'])
gest(D,'Passou da bandeira','pensar',1.31)
shot('segunda',1.34,960,471,at(w['fala'],.37),v,'detalhe')
trip('terceira',v,u,1,['anda uma casa'])
add('trem-ate',786,99,1,v,u,'regra')
add('ja-cheguei',450,233,.72,'já estou na bandeira','Ele anda','pergunta-um')
add('ja-cheguei',695,233,.72,'pergunta de novo','Sim Então','pergunta-dois')
add('festa',710,208,1,'Sim Então',u,'chegou')
gest(H,v,'pensar',1.56)
shot('terceira',1.36,959,462,'Antes de andar',u,'detalhe')
panel(u,2,'Escolha a regra','Marque quantos passos','Toque em Testar')
finish(1,[('modelo','Uma mudança de casa vale um passo.'),('primeira','Três passos bastam na primeira viagem.'),('segunda','Mudar o destino altera a distância.'),('terceira','Consultar antes de cada avanço.'),('painel','Escolher a regra e marcar a previsão.')])

a='A missão é parar';f='E se a bandeira estiver';q='conte cada mudança de casa'
w='Antes de cada passo';v='E se o trem já';u='Agora escolha a regra'
r=c.r=start([act(H,235,133,1.14),act(B,1656,260,.95,'A Debinha escolheu',v),act(Z,600,122,.65,at(f,-.41),'Acompanhe o trem')])
r['dialogos']=[dict(ator=Z,fala='E se a bandeira estiver lá no fim?',tomada='fala-zappy-exp-comp-4',retiming=[[0,0],[.10,.09],[.17,.24],[.47,.25],[.50,.33],[.82,.84],[1.40,1.32],[1.52,1.51],[1.73,1.55],[1.77,1.70],[2.11,2.11]])]
r['tratamentoVoz']=dict(sha256='23224d144669d61428d565c07299ba9300fcad6ebef3b702bb7f3de10c10ec5c',tempos=[[6.86,6.86],[7.15,7.57],[7.24,7.68],[8.07,8.07],[15.15,15.15],[15.80,15.44],[15.87,15.87]])
intro(a)
add('trem-ate',790,99,1,'A Debinha escolheu',u,'regra')
trip('acompanhar',a,v,3,[at(q,t,fim=True) for t in (.39,1.53,2.68)],together=True,flag_at=f)
gest(B,'A Debinha escolheu','apresentar',1.43,alvo='regra')
gest(B,at(q,.25,fim=True),'apresentar',3.51,alvo='acompanhar-alvo',junto=True)
gest(H,q,'escuta',2.59,junto=True)
for i in range(3):
 add('pergunta',546+i*243,439,.67,at(w,.98*i),'Quando chegou','confere-'+str(i))
add('festa',1211,211,1,'Quando chegou',v,'fim-viagem')
shot('acompanhar',1.31,962,470,w,v,'detalhe')
trip('inicio',v,u,0,[])
gest(H,'Ele precisa sair','escuta',2.28,junto=True)
add('ja-cheguei',461,235,.75,'Repare na primeira',u,'onde')
shot('inicio-alvo',1.56,870,433,'Repare na primeira',u,'detalhe')
panel(u,0,u,'marque quantos','toque em Testar')
finish(2,[('acompanhar','Contar as mudanças de casa durante a pausa.'),('inicio','Observar a casa antes de sair do lugar.'),('painel','Escolher a regra e o número de passos.')])
