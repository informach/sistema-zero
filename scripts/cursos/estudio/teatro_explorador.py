"""Teatro de bolso. Cenários e movimentos do sapo, encenação e convite para jogar."""
import json
import clube_explorador as c
from clube_explorador import (
 DEST,H,B,D,NAVY,BLUE,SKY,MINT,DARK,CREAM,WHITE,GOLD,ORANGE,RED,
 g,d,b,rect,ring,ob,arc,p,label,save,spark,at,act,add,move,snd,
 start,gest,shot,intro,
)
def finish(n,actions):
 c.r['situacoes']=[dict(acao=t,ilustracao=k) for k,t in actions]
 (DEST/f'computacao-explorador-a06-p{n:02}.json').write_text(json.dumps(c.r,ensure_ascii=False,indent=2)+'\n',encoding='utf8')

green='#86d841';shade='#47ac65'
def frog(sleep=False,skate=False):
 a=ring(56,159,37,shade)+ring(184,159,37,shade)
 a+=rect(50,81,140,115,46,green,7)+d(120,149,44,'#fff3b6')
 a+=rect(19,38,202,94,44,green,7)
 for x in (66,174):
  a+=d(x,49,47,NAVY)+d(x,49,40,green)+d(x,72,34,green)
  if sleep:a+=g(arc('M-24 0Q0 20 24 0',NAVY,9),x,51)
  else:a+=d(x,48,30,WHITE)+d(x,49,19,NAVY)+d(x+5,42,6,WHITE)
  a+=g(b(0,0,27,13,7,'#ff9481'),x-13,89)
  a+=rect(x-33,177,61,23,11,ORANGE if skate else green,5)
  if skate:a+=arc('M'+str(x)+' 204v10m-40 0h69q11 0 11-10',NAVY,7)
 if sleep:a+=d(120,101,14,NAVY)
 else:a+=ob('M91 92Q120 103 149 92Q119 142 91 92',NAVY,3)+p('M107 110Q120 102 133 110Q120 122 107 110',RED)
 if skate:a+=rect(42,130,153,22,10,RED,4)+ob('M59 134Q35 160 9 135L6 158Q28 186 72 150Z',RED,4)
 return a
for name,body in [('sapo',frog()),('soneca',frog(True)),('patins',frog(False,True))]:
 save(name,body,240,225)
save('sono',label('z',28,100,48,NAVY)+label('z',70,76,65,NAVY)+label('Z',131,55,74,NAVY),168,110)
def pad(x,y):
 return g(ob('M-115 0C-105 -53 102 -53 115 -6L42 -1L113 15C79 57 -114 49 -115 0Z',shade,5)+arc('M-70 -3Q-36 -13 14 -12',green,10),x,y)
pond=rect(8,8,944,461,32,'#9be5fd')+d(732,101,59,'#ffe183')+c.cloud(130,62,1.3)+c.cloud(486,38,.95)
pond+=p('M13 263Q75 148 238 225T505 226Q656 126 820 206T948 215V310H13Z','#88d874')
pond+=b(12,276,936,188,24,'#4cc6db')+b(13,264,934,39,9,'#4cc6db')
for x in (92,416,737):
 pond+=g(arc('M-28 0Q-17 -11 0 0T26 0','#cbffff',7),x,416)
for x in (245,708):pond+=pad(x,370)
for x in (73,871):
 pond+=g(arc('M0 0V-104M-23 0V-73',DARK,8)+b(-9,-140,19,56,9,'#ad6139')+b(-32,-95,19,48,10,'#bc6939'),x,297)
save('lagoa',pond,960,477)
ice=rect(8,8,944,461,32,'#b6cbfa')+p('M12 263L234 76L360 188L569 46L945 259V344H12Z','#8297cf')
ice+=p('M135 160L234 76L322 154L240 138L219 162L197 140ZM438 135L569 46L718 130L593 112L546 133L505 99Z',WHITE)
ice+=b(13,259,934,203,30,WHITE)+b(43,301,873,135,65,'#91deff')+arc('M132 357l102-24m113 62l85-18m145-25l132-23',WHITE,12)
for x,y in [(110,80),(385,109),(774,94),(680,175),(850,161)]:ice+=spark(x,y,.66,WHITE)
for x in (104,810):
 ice+=g(ob('M0 0L-45 81H-24L-61 152H61L24 81H45Z','#51a899')+p('M0 4L-27 55L-6 45L10 58L27 54Z',WHITE),x,142)
save('gelo',ice,960,477)
snow=ice+ring(460,313,72,WHITE,5)+ring(460,205,56,WHITE,5)+d(440,199,6,NAVY)+d(480,199,6,NAVY)+p('M460 210L510 224L460 230Z',ORANGE)+b(400,242,120,29,9,RED)+d(461,316,8,NAVY)
save('neve',snow,960,477)
stage=rect(6,6,1068,590,39,'#853d5a')+rect(40,58,1000,490,8,'#ffe6b7')
stage+=rect(12,543,1053,51,12,'#e59755')+arc('M33 557H1042','#ffe8a5',9)
for j in range(7):
 stage+=g(ob('M0 0H149V37Q73 114 0 37Z',RED,5)+spark(75,30,.51),19+149*j,8)
stage+=ob('M14 48H116Q115 225 49 323Q86 428 83 536H14Z',RED)+ob('M1066 48H964Q965 225 1031 323Q994 428 997 536H1066Z',RED)
for x in (12,1009):stage+=rect(x,295,56,25,10,GOLD,5)
save('palquinho',stage,1080,602)
bag=rect(62,8,101,107,29,RED)+rect(8,47,212,209,56,BLUE)+rect(20,65,188,54,20,NAVY)
save('mochila',bag,230,268)
save('bolso',rect(9,10,210,132,28,BLUE)+rect(41,21,146,97,22,SKY)+arc('M45 52H182M161 54V71',NAVY,6)+spark(117,80,.6),230,151)
save('estojo',rect(8,10,149,52,18,RED)+arc('M22 29H138M35 29V48',CREAM,7),165,70)
save('caderno',rect(14,7,130,163,10,GOLD)+rect(35,41,90,58,7,CREAM,3)+arc('M50 61H106M50 77H89',NAVY,4)+''.join(arc('M6 '+str(y)+'H22',NAVY,5) for y in range(29,157,22)),155,180)


items=[
 ('onde','Lugar',g(pond,12,22,.216)),('como','Movimento',g(frog(),15,21,.48)+arc('M135 74Q168 0 208 69L186 63M208 69L210 45',BLUE,9)),
 ('sono','Movimento',g(frog(True),43,20,.52)+label('z',183,62,63,NAVY)),
 ('pista','Lugar',g(ice,12,22,.216)),('patinar','Movimento',g(frog(False,True),55,13,.51))]
for key,word,icon in items:
 save('parte-'+key,rect(6,6,225,173,22,WHITE,5)+icon+label(word,118,163,31,NAVY),238,186)
save('foco-parte',arc('M5 8H252V201H5Z',ORANGE,10),258,210)
for key,pic in [('ideia-sono',frog(True)),('ideia-gelo',frog(False,True))]:
 save(key,rect(6,8,251,214,58,WHITE)+ring(232,246,13,WHITE,4)+ring(267,269,8,WHITE,4)+g(pic,37,25,.80),283,283)

def scene(de,ate,key,land):
 add('palquinho',420,94,1,de,ate,key)
 if land:add(land,536,170,.885,de,ate,key+'-fundo')
def hop(key,de,ate,moves,back=False):
 add('sapo',1057 if back else 648,317,.87,de,ate,key,mover=[move(em,648 if (j+back)%2 else 1057,317,.88,132) for j,em in enumerate(moves)])
def cards(de,ate,key,place,motion):
 add('parte-'+place,644,730,1.09,de,ate,key+'-lugar')
 add('parte-'+motion,1019,730,1.09,de,ate,key+'-mov')
def bag(de,ate):
 add('mochila',777,327,1.56,de,ate)
 add('estojo',504,203,1.34,de,ate,mover=[move('primeiro o estojo',860,530,.76,84)])
 add('caderno',1211,126,1.29,de,ate,mover=[move('depois o caderno',875,389,.85,41)])
 add('bolso',777,489,1.56,de,ate)
 shot('mochila',1.42,960,440,de,ate,'detalhe')

a='teatro de bolso';f='Parece muita coisa';q='Então a gente';w='É como arrumar';v='A primeira parte'
y=at('Na lagoa A segunda',.21);z='A segunda parte';k='o pulo do sapo junto com a Debinha'
t='Agora a Debinha';u='Quando uma ideia'
r=c.r=start([act(H,235,133,1.14),act(B,1695,216,.94,at('Eu quero',-.35),None)])
r['dialogos']=[dict(ator=B,fala='Eu quero um sapo pulando na lagoa!',tomada='fala-debinha-exp-comp-6',retiming=[[0,0],[.16,.18],[.24,.53],[.86,.55],[.89,.69],[.92,.81],[.97,1.02],[1.03,1.17],[1.08,1.28],[1.11,1.42],[1.14,1.65],[1.18,1.78],[2.22,1.8],[2.33,1.98],[2.56,2.09],[2.64,2.17],[2.68,2.44],[2.7,2.70],[3.04,3.04]])]
r['tratamentoVoz']=dict(sha256='e84c4bf45a57bb2749b8473e04cc8889ab907c220e5a6a7dc0166bd34a4aa112',tempos=[[29.57,29.57],[30.02,30.23],[30.10,30.95],[30.53,31.06],[31.49,31.49]])
intro(a)
scene(a,q,'teatro','lagoa')
hop('inicio',a,q,['sapo pulando',at(f,.37)])
gest(H,f,'pensar',1.82)
add('parte-onde',568,308,1.41,q,w,'lugar')
add('parte-como',996,308,1.41,q,w,'movimento')
bag(w,v)
add('lagoa',485,362,.47,v,z,'opcao-lagoa')
add('neve',1001,362,.47,v,z,'opcao-neve')
add('parte-onde',582,598,1.03,y,z,'resposta')
gest(H,'na lagoa ou na neve','escuta',2.13,junto=True)
scene(z,t,'palco',None)
add('parte-como',818,735,1,z,t,'como-pula')
add('sapo',648,439,.87,z,t,'pulo',mover=[move(at('Isso ele pula',.39),1057,439,.88,156)])
gest(B,at(k,.26,fim=True),'pulo-com-a-mao',2.52,junto=True)
gest(H,k,'escuta',2.48,junto=True)
scene(t,None,'completo','lagoa')
cards(t,None,'juntos','onde','como')
hop('pulo-lagoa',t,None,['junta as duas partes','a cena ganha vida',at(u,1.16)],True)
gest(B,'a cena ganha vida','comemorar',1.57)
gest(H,u,'apresentar',2.07)
shot('completo',1.12,957,491,'o lugar e o movimento',u,'conjunto')
finish(1,[('teatro','Antecipar o resultado no palco.'),('mochila','Separar uma tarefa conhecida em duas ações.'),('opcao-lagoa','Comparar dois cenários.'),('pulo','Imitar um salto com a mão antes de ver o resultado.'),('pulo-lagoa','Juntar o movimento à paisagem escolhida.')])


# Palco do Faça você. Os dois movimentos mantêm as direções e a ordem da interface.
boat=ob('M14 118H98L84 138H29Z','#f66052',3.5)+ob('M54 118V55L77 64L54 70',GOLD,3.5)+ob('M47 74L22 111H47ZM60 78L88 111H60Z',WHITE,3.5)+arc('M38 127H72','#ffdf8a',3.5)
hot=arc('M149 136L155 152H165L171 136',NAVY,4)+ob('M150 139C86 69 234 69 170 139Z','#fa5e74',3.5)+ob('M156 139C132 69 188 69 164 139Z',GOLD,2.5)+rect(150,150,20,13,3,'#eda659',2)
empty=b(0,0,320,176,24,'#e7f0ff')
sea=b(0,0,320,176,24,'#99defa')+d(215,34,20,'#fff0b7')+d(215,34,16,GOLD)+c.cloud(20,16,.56)+c.cloud(225,35,.61)
sea+=p('M0 127Q20 115 40 127T80 127T160 127T200 127T240 127T280 127T320 127V152Q320 176 296 176H24Q0 176 0 152Z','#389bcc')+arc('M26 152q19 8 38 0m53 8q15 7 30 0m35-11q17 7 34 0m49 10q14 7 32 0','#ddf9ff',5)
star=g(ob('M0-19L6-7L20-5L10 5L13 19L0 12L-13 19L-10 5L-20-5L-6-7Z','#ffdf5e',3),264,107)
save('barco-teatro',empty+boat,320,176)
save('barco-estrela',sea+star+boat,320,176)
save('viagem-balao',empty+hot,320,176)
waves=arc('M-54 -12q13 -17 27 0t27 0t27 0t27 0M-54 11q13 -17 27 0t27 0t27 0t27 0',BLUE,8)
for key,title,sign in [('mar','Mar',waves),('ceu','Céu',g(c.cloud(0,0),-68,-38)),('montanha','Montanha',ob('M-50 27L-20 -20L-8 0L17 -43L54 27Z',SKY,6)),('subir','Subir',arc('M0 34V-36M-31-6L0-38L31-6',BLUE,9)),('cruzar','Atravessar',arc('M-46 0H43M16-26L45 0L16 26',BLUE,9))]:
 save('acao-'+key,rect(6,7,378,154,23,'#e6edff',4)+g(sign,194,61)+label(title,194,138,38,NAVY),391,170)

a='A cena do sapo';f='Ele imaginou';q=at('Só o movimento',.26);m='o sapo agora';w='Depois a Debinha'
y=at('As duas',.23);z='entra a pista de gelo';k='O sapo acorda';l='Com a cena em partes'
t='Agora é a sua vez';u='Depois olhe a estrela';v='Faça o mesmo com o balão'
r=c.r=start([act(H,235,133,1.14),act(D,1705,255,.92,'mas o Dedé',w),act(B,1705,245,.94,w,t)])
r['tratamentoVoz']=dict(sha256='d86e3eb3344e48f50a764d7f54f1b42551f9f2f8596c159091479a3eb09b73f9',tempos=[[28.63,28.63],[29.13,28.97],[30.11,29.53],[30.37,29.8],[30.44,30.32],[30.66,30.66]])
intro(a)
scene(a,z,'teatro','lagoa')
scene(z,t,'pista','gelo')
hop('pulou',a,m,[at(a,.27),at(f,.64)])
cards(a,q,'escolha','onde','como')
add('ideia-sono',1303,60,.9,f,q,'ideia-do-dede')
gest(D,f,'pensar',2.4)
gest(H,'qual parte muda','escuta',2.32,junto=True)
cards(q,y,'repouso','onde','sono')
add('foco-parte',1006,717,1.10,q,m,'mudanca')
add('soneca',648,317,.87,m,k,'dorme')
add('sono',824,302,.68,m,z,'ronco',mover=[move('fecha os olhos',913,204,1.66)])
add('ideia-gelo',1303,65,.91,w,y,'ideia-da-debinha')
gest(B,w,'pensar',2.15)
gest(H,'precisa trocar desta vez','escuta',2.5,junto=True)
cards(y,t,'trocar','pista','patinar')
add('patins',648,302,.87,k,t,'patina',mover=[move('começa a patinar',1100,302,1.31),move(at(l,.75),646,302,1.46),move(at(l,2.68),1064,302,1.71)])
gest(B,'começa a patinar','comemorar',1.61)
shot('pista',1.12,956,490,l,t,'conjunto')
for start_at,end,background,left,right in [(t,u,'barco-teatro','montanha','mar'),(u,v,'barco-estrela','cruzar','subir'),(v,None,'viagem-balao','ceu','mar')]:
 add(background,555,106,2.58,start_at,end)
 add('acao-'+left,565,676,1,start_at,end,'esq-'+background)
 add('acao-'+right,982,676,1,start_at,end,'dir-'+background)
gest(H,t,'apresentar',1.89,alvo='barco-teatro')
shot('barco-estrela',1.22,954,479,u,v,'superior')
for obj in r['pecas']:
 if obj['id'] in ('dorme','pulou','patina','teatro','pista','teatro-fundo','pista-fundo'):
  obj.update(seca=True,entrada='fixa',silenciosa=True)
finish(2,[('pulou','Rever o pulo na lagoa.'),('dorme','Trocar apenas o movimento.'),('patina','Trocar o cenário e o movimento.'),('barco-teatro','Escolher o lugar.'),('barco-estrela','Usar o destino para decidir o movimento.'),('viagem-balao','Planejar outra cena.')])
