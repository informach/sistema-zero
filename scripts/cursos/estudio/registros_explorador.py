"""Os registros da horta. Ramo, sabiá e grade lidos da atividade."""
import json, re, ast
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
 (DEST/f'computacao-explorador-a09-p{n:02}.json').write_text(json.dumps(c.r,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
def s(name,a,w,h):save('reg-'+name,a,w,h)
def put(name,x,y,scale,t,u,key=None,**opts):add('reg-'+name,x,y,scale,t,u,key or name,**opts)
ui=(BASE/'packages/member-shell/src/components/activity-library/games/explorador/aula-exp-computacao.tsx').read_text('utf8')
def figura(titulo):
 i=ui.index('aria-label="'+titulo+'"')
 a=ui[ui.index('>',i)+1:ui.index('</svg>',i)].strip()
 for k in ('Width','Linecap','Linejoin'):a=a.replace('stroke'+k,'stroke-'+k.lower())
 return a
s('ramo',figura('Ramo com três folhas'),162,124)
s('sabia',figura('Sabiá cantando'),162,124)
def task(name,t):
 add('duas-escolhas',554,422,1,t,None)
 put(name,1082,360,2.07,t,None)
 gest(H,t,'apresentar',1.7)
 shot(H,1.27,777,478,t,None,'medio-da-professora')
def tag(text,w=320,col=CREAM):
 return rect(9,8,w-18,99,25,col)+label(text,w/2,79,60,NAVY,w-49)
def ovo(x,y,k=1):
 return g(ob('M0 -62 C-33 -62 -63 13 -42 43 C-24 68 24 68 42 43 C63 13 33 -62 0 -62Z',CREAM)+arc('M-23 -2Q-20 -19 -10 -29',WHITE,10),x,y,k)
def dias():
 return rect(9,28,244,191,19,WHITE)+b(13,37,236,55,7,RED)+''.join(arc(f'M{x} 11V54',NAVY,17) for x in [59,204])+''.join(b(30+i*42,117+j*45,34,34,5,SKY) for i in range(5) for j in range(2))
def amigos():
 return ''.join(g(b(0,75,68,74,27,col)+ring(34,46,33,GOLD)+d(23,42,4,NAVY)+d(45,42,4,NAVY)+arc('M22 56Q34 68 46 56',NAVY,4),x,dy) for x,dy,col in [(12,37,RED),(159,37,MINT),(84,2,BLUE)])
s('amigos',amigos(),240,191)
s('calendario',dias(),265,232)
s('dia',b(0,0,34,34,4,BLUE)+arc('M6 16L14 25L29 9',WHITE,5),34,34)
s('ovo',ovo(57,68),114,137)
s('geladeira',rect(10,10,539,701,49,'#57bde7')+b(26,23,505,660,34,'#95defd')+arc('M17 288H543',NAVY,11)+rect(45,113,24,126,10,WHITE)+rect(45,331,24,235,9,WHITE)+d(460,60,13,WHITE),561,721)
s('cinco',rect(8,7,219,202,9,'#fff1a3')+ring(119,28,18,RED)+label('5',119,174,155,NAVY),235,217)
for n,txt in [('ideia','?'),('ovos','ovos'),('dias','dias'),('velas','12 velas')]:s(n,tag(txt),320,116)

a='na porta da geladeira'
m='Podem ser ovos'
q='Pense numa ideia'
v='O cinco é um dado'
w=at('Esse bilhete',-.36)
j='Então vamos'
u='Tem cinco ovos'
i='E se a etiqueta'
y=at('Cinco dias',.24)
e='Agora conte'
r=c.r=start([act(H,235,133,1.14),act(D,1699,210,.94,w,e)])
r['dialogos']=[dict(ator=D,fala='Esse bilhete é meu, eu contei os ovos!',tomada='fala-dede-exp-comp-9',retiming=[[0,0],[.76,.8],[1.19,1.36],[1.5,1.48],[2.05,2.04],[2.11,2.15],[2.42,2.17],[2.63,2.65],[3.04,3.04]])]
intro(a)
put('geladeira',663,111,1,a,m)
put('cinco',808,156,1,a,m,'bilhete')
shot('bilhete',1.69,941,366,'Está escrito',m,'detalhe')
put('cinco',829,170,1.13,m,v,'enigma')
put('ovo',554,521,1.35,m,q,'exemplo-ovo')
put('calendario',822,494,.99,'dias para a festa',q,'exemplo-dias')
put('amigos',1163,511,1.15,'ou amigos',q)
gest(H,q,'pensar',2.7,junto=True)
put('cinco',617,225,1.12,v,e,'numero')
put('ideia',944,291,1,'Para entender',j)
gest(H,v,'apresentar',1.57)
put('ovos',944,291,1,'escrever ovos',i)
for k in range(5):put('ovo',588+k*159,528,1.16,at(u,.28*k),i,'ovo-'+str(k))
shot('numero',1.42,960,444,u,i,'detalhe')
put('dias',944,291,1,'fosse dias',e)
gest(H,'o que o cinco ia contar','escuta',2.44,junto=True)
put('calendario',755,470,1.41,y,e,'agenda-dias')
for k in range(5):put('dia',797+k*59.22,635,1.41,at('Cinco dias',.63+k*.28),e,'dia-'+str(k),seca=True)
task('ramo',e)
finish(1,[('bilhete','Imaginar o que o cinco conta.'),('exemplo-ovo','Comparar possíveis significados.'),('ovos','Completar o bilhete com a etiqueta.'),('agenda-dias','Contar os dias.'),('ramo','Observar o ramo da atividade.')])


def cake():
 a=rect(38,174,410,138,28,'#dc884f')+b(41,232,404,20,2,'#7f4639')+b(41,273,404,21,3,CREAM)
 for j in range(12):
  x=62+33*j
  a+=rect(x-7,109,14,77,4,[SKY,MINT,RED][j%3],3)+arc(f'M{x-5} 138l10 -10m-10 34l10 -10',WHITE,4)
  a+=g(ob('M0 0 Q-23 -6 2 -40 Q24 -7 0 0',GOLD,3)+d(0,-10,6,ORANGE),x,103)
 a+=ob('M38 201V181Q38 165 57 165H429Q448 165 448 181V198Q434 227 414 206T374 206T334 206T294 206T254 206T214 206T174 206T134 206T94 206T54 206Z','#ff83a6')
 return a+rect(8,309,470,19,10,SKY)+''.join(spark(x,248,.56,WHITE) for x in range(67,432,58))
def festa():
 a=b(21,19,703,398,20,'#ffefcc')+b(21,341,703,75,4,'#f4bf94')
 a+=arc('M22 29Q372 100 722 29',NAVY,4)
 for j in range(11):
  x=57+63*j
  a+=g(p('M-28 0H28L0 46Z',[MINT,RED,BLUE,GOLD][j%4]),x,65-1.25*(j-5)**2)
 a+=g(cake(),51,80,.84)
 a+=ob('M469 340L579 134L682 340Q575 379 469 340Z',BLUE)+ring(579,138,21,GOLD)
 a+=arc('M519 267L610 221M492 324L634 256',SKY,14)+spark(589,300,1.15,GOLD)
 return a
def gravacao():
 return rect(9,9,340,283,44,WHITE)+rect(38,41,280,122,22,NAVY)+''.join(b(57+15*i,102-h,9,h*2,5,MINT) for i,h in enumerate([9,16,21,43,33,17,27,38,31,6,18,30,46,31,18,12,5]))+ring(181,223,40,BLUE,3)+p('M170 202L202 223L170 244Z',WHITE)+d(74,223,17,RED)+b(250,208,30,30,4,NAVY)
s('festa',festa(),745,435)
s('foto',rect(9,9,727,454,24,WHITE)+festa(),745,475)
s('gravacao',gravacao(),358,301)
s('som',arc('M17 50Q50 80 17 110M51 21Q109 80 51 139',DARK,14),100,160)
s('quantos',rect(8,8,301,246,22,CREAM)+label('123',158,135,105,BLUE)+label('?',158,222,84,NAVY),317,263)
s('doze',rect(8,8,301,246,22,CREAM)+label('12',158,144,128,BLUE)+label('velas',158,218,62,NAVY),317,263)
a='Hoje o Dedé'
m='A Debinha tirou'
q='Na foto dá'
v='a gente usa uma gravação'
w='Escute as palmas da festa'
j=at('A foto guarda a imagem',.26)
u='E o número diz'
i='qual registro ajuda'
y=at('O número com a etiqueta velas',.26)
e='Agora ouça'
r=c.r=start([act(H,235,133,1.14),act(D,1699,210,.94,a,v),act(B,570,287,.83,m,q)])
put('cinco',607,285,1.04,None,a,'lembrar-numero')
put('ovos',902,342,1,None,a,'lembrar-etiqueta')
gest(H,at('um número',.49),'apresentar',1.65)
shot(H,1.36,721,406,None,a,'medio-da-professora')
put('festa',683,212,1,a,'uma foto do bolo')
gest(D,at(a,.39),'comemorar',1.55)
gest(B,at(m,.45),'apresentar',1.74)
put('foto',683,212,1,'uma foto do bolo',v)
shot('foto',1.9,1059,449,'A foto guarda o que',q,'detalhe')
gest(H,q,'escuta',2.35,junto=True)
put('gravacao',716,240,1.35,v,j)
shot('gravacao',1.44,960,478,v,j,'detalhe')
for k in range(3):
 beat=at(w,.25+k*.42,fim=True)
 r['som']['efeitos'].append(dict(em=beat,efeito='palma-do-jogo',volume=.49,junto=True))
 put('som',1227,274,1,beat,at(w,.53+k*.42,fim=True),'pulso-'+str(k),seca=True,junto=True)
put('foto',485,345,.52,j,e,'foto-pequena')
put('gravacao',927,345,.81,'A gravação guarda',e,'ouvir')
put('quantos',1279,345,.93,u,y)
gest(H,i,'escuta',2.1,junto=True)
put('doze',1279,345,.93,y,e)
shot('doze',1.48,1030,460,y,e,'detalhe')
r['tratamentoVoz']=dict(sha256='4be1012afaff1390f912a7a2c441a1da8146b369963b6af706de77cf1ff3e774',tempos=[[18.21,18.21],[19.14,18.72],[19.19,19.16],[19.46,19.46]])
task('sabia',e)
r['som']['efeitos'].append(dict(em=at('Agora ouça o canto do sabiá',.23,fim=True),efeito='passarinho',volume=.84,junto=True))
finish(2,[('festa','Observar o aniversário do Dedé.'),('foto','Descobrir o que ficou na foto.'),('gravacao','Ouvir a gravação das palmas.'),('doze','Conferir o número de velas.'),('sabia','Ouvir o canto antes de escolher um registro.')])

def grid():
 a=rect(9,9,542,342,16,WHITE)
 for y in range(12):
  for x in range(24):
   k='#ffefcc'
   if 1<=y<5 and 1<=x<=23 and x%2==1:k=GOLD if y==1 else BLUE
   if 5<=y<=10 and 1<=x<=22:k=['#ff83a6','#ff83a6','#dc884f','#7f4639','#dc884f',CREAM][y-5]
   if y==11:k=SKY
   a+=b(17+x*22,47+y*24,21,23,1,k)
 return a
s('grade',grid(),560,360)
s('troca',b(0,0,21,23,1,DARK),21,23)
s('pixel',rect(5,5,35,37,4,WHITE,4)+b(11,11,23,25,1,'#ff83a6'),45,47)
s('lupa',arc('M163 166L259 262',NAVY,42)+arc('M177 181L251 255',BLUE,22)+'<circle cx="107" cy="107" r="91" fill="none" stroke="'+NAVY+'" stroke-width="16"/>'+arc('M49 99Q50 62 91 51',WHITE,13),290,290)
def data():
 a=rect(10,35,794,316,33,WHITE)+b(14,40,786,105,23,RED)
 for x in [91,718]:a+=arc(f'M{x} 12V61',NAVY,20)
 for x,t in [(133,'dia'),(370,'mês'),(644,'ano')]:
  a+=label(t,x,122,53,WHITE)+b(x-98 if t!='ano' else x-130,174,196 if t!='ano' else 260,147,20,'#e4f1ff')
 return a
s('data',data(),825,363)
for k in ['07','04','2027']:
 s(k,label(k,137,100,96,NAVY),274,128)
s('vazio',label('?',137,100,96,BLUE),274,128)
coracao=ast.literal_eval(re.search(r"const CORACAO = (\[.*?\])",ui)[1])
a=''
for y,line in enumerate(coracao):
 for x,o in enumerate(line):
  if o=='r':a+=b(6+x*57,6+y*57,51,51,6,'#e5364b')
  if o=='?':a+=f'<rect x="{6+x*57}" y="{6+y*57}" width="51" height="51" rx="6" fill="#fff" stroke="#293352" stroke-width="6" stroke-dasharray="10 7"/>'
s('coracao',a,408,350)
a='A Debinha olha'
l='com uma lupa'
m='De bem perto'
q='Cada um tem'
v='De longe'
w='Já no calendário'
j='Primeiro o dia'
u='A festa foi'
i='que dia vira'
y=at('Dia quatro do mês sete',.32)
f='E se um pixel'
e='Agora é sua vez'
t='Depois marque'
r=c.r=start([act(H,235,133,1.14),act(B,1640,190,1,a,w)])
r['tratamentoVoz']=dict(sha256='6697f74bdfc6c6a6e4ad83338a376c6b5ac144985cc5d205d7dc244e2cea68ac',tempos=[[36.44,36.44],[36.92,37.06],[36.95,37.42],[37.59,37.59]])
put('foto',599,202,1,None,m,'foto-inicial')
gest(B,at(a,.26),'pensar',1.68)
put('lupa',1077,397,1,l,m,mover=[move(at(l,.15),788,384,.76)])
put('grade',658,242,1.1,m,v)
shot('grade',2.34,958,438,m,v,'detalhe')
put('pixel',658+1.1*(17+10*22-12),242+1.1*(47+5*24-12),1.1,q,v)
put('foto',599,202,1,v,w,'foto-longe')
gest(B,at(v,.23),'apresentar',1.36)
put('data',647,191,1,w,e)
shot('data',1.73,1058,413,w,'Se eu trocar','detalhe')
for k,x in enumerate([133,370,644]):
 put('vazio',647+x-137,372,1,[j,'depois o mês','por último o ano'][k],[u,'sete do mês quatro',at('último o ano',.8)][k],'duvida-'+str(k))
put('2027',1154,372,1,at('último o ano',.8),e,'ano')
put('07',643,372,1,u,e,'dia-sete',mover=[move(y,880,372,.69,113)])
put('04',880,372,1,'sete do mês quatro',e,'mes-quatro',mover=[move(y,643,372,.69,-112)])
gest(H,i,'escuta',2.2,junto=True)
put('grade',790,570,.93,f,e,'foto-mudar')
gest(H,'o que muda','pensar',2.7,junto=True)
put('troca',790+.93*(17+10*22),570+.93*(47+5*24),.93,at('A foto a data',.31),e,'cor-nova',seca=True)
shot('foto-mudar',1.37,1053,528,at('A foto a data',.31),e,'detalhe')
put('coracao',553,331,.95,e,None)
put('data',1018,335,.81,t,None,'feira')
for k,x in enumerate([133,370,644]):
 put('2027' if k==2 else 'vazio',1018+(x-137)*.81,482,.81,t,None,'campo-'+str(k))
gest(H,'Escolha a cor','apresentar',1.64)
shot('feira',1.51,1102,522,'Atenção é dia',None,'detalhe')
finish(3,[('lupa','Ampliar o bolo da foto.'),('grade','Ver os pixels.'),('data','Localizar o dia antes do mês.'),('mes-quatro','Trocar dia e mês e observar o resultado.'),('foto-mudar','Mudar um pixel e conservar a data.'),('coracao','Procurar o pixel vazio.'),('feira','Localizar os campos da data da feira.')])
