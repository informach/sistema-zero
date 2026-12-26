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
 (DEST/f'olitef-explorador-fundamentos-a14-p{parte:02}.json').write_text(json.dumps(c.r,ensure_ascii=False,indent=2)+'\n','utf8')

def inicia(atores):
 c.r=start(atores)
 c.r['cenario']='clube-vila-rua'
 return c.r
def faixa(text,w=410,cor=WHITE):
 return rect(8,7,w-17,96,23,cor)+label(text,w/2,76,60,NAVY,w-44)

seta=ob('M8 37H97V8L144 57L97 108V77H8Z',GOLD)
tesouro=rect(16,40,151,127,17,BLUE)+rect(30,53,122,101,12,SKY)+ring(89,103,32,WHITE)+ring(89,103,10,GOLD)+arc('M89 71V92M89 114V136M59 103H78M100 103H119',NAVY,6)+ob('M6 45L89 6L176 45Z',GOLD)+d(91,30,9,NAVY)
familia=g(item('house'),0,5,1.23)+g(item('people'),63,69,1.09)
caminho=g(familia,12,0)+g(seta,233,50,1.04)+g(tesouro,414,13)
for name,obj,w0,h0 in [('seta-cofre',seta,155,117),('cofre-governo',tesouro,187,180),('familia-casa',familia,201,208),('caminho-tesouro',caminho,613,211)]:s(name,obj,w0,h0)
(ART/'explorador/tesouro-vila.json').write_text(json.dumps(dict(caminhoTesouro=f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 613 211">{caminho}</svg>'),indent=2)+'\n','utf8',newline='\n')

def dia(num,mes):
 return rect(9,28,284,251,20,WHITE)+rect(9,29,284,76,16,BLUE)+arc('M47 9V44M255 9V44',NAVY,13)+label(mes,150,87,47,WHITE)+label(num,150,242,140,NAVY)
s('marco-cinco',dia('5','Março'),305,291)
s('marco-vinte',dia('20','Março'),305,291)
s('abril-cinco',dia('5','Abril'),305,291)
for obj in ['cake','car','school','paper']:s('bem-'+obj,item(obj))
s('ato-poupar',faixa('Poupar',355),355,116)
s('ato-poupanca',faixa('Poupança',432),432,116)
s('dia-sacar',faixa('Pode tirar',360),360,116)
s('dia-rende',faixa('Rendimento',384),384,116)
s('dia-inicial',faixa('Guardou',343),343,116)
s('aniversario-cofre',faixa('Aniversário',510),510,116)
s('dia-cerca',arc('M31 9H310Q335 9 335 37V289Q335 318 307 318H33Q8 318 8 291V36Q8 9 31 9Z',ORANGE,13),346,329)
s('saude-rua',rect(12,75,215,136,10,WHITE)+rect(61,10,120,201,12,'#d7f6ff')+rect(92,139,59,73,5,DARK)+arc('M121 36V104M89 71H153',RED,26)+arc('M29 101H43M29 129H43M200 101H213M200 129H213',BLUE,15),242,225)
s('pracinha',tree(0,16,1.04)+tree(149,23,.98)+b(3,174,282,20,10,DARK)+arc('M91 143V181M200 143V181M77 139H213M82 113H207',NAVY,14)+arc('M79 138H210M84 112H204',ORANGE,7),292,201)
s('nome-titulo',faixa('Título público',513),513,115)
s('nome-tesouro',faixa('Tesouro Nacional',653),653,116)
s('nome-investir',faixa('Investir',374),374,116)
s('via-trecho',arc('M8 27L67 7',DARK,14),77,37)
s('via-ponta',ob('M7 8L67 48L7 87Z',GOLD),76,94)
s('via-volta',arc('M18 47H386M65 8L18 47L65 88',DARK,14),400,104)
for i in range(2):
 a=rect(7,7,919,208,31,WHITE)+label('10 anos' if i else '1 ano',145,89,52,NAVY)+label('Comprido' if i else 'Curto',145,157,43,DARK)
 a+=arc('M281 123H'+str(339+522*i),NAVY,11)+ring(281,123,17,SKY)
 for j in range(10 if i else 1):a+=ring(339+58*j,123,17,GOLD)
 s('prazo-investir-'+str(i),a,946,225)

def borda(k,w,h):
 s(k,arc(f'M35 9H{w-35}Q{w-9} 9 {w-9} 35V{h-35}Q{w-9} {h-9} {w-35} {h-9}H35Q9 {h-9} 9 {h-35}V35Q9 9 35 9Z',ORANGE,12),w,h)
borda('cerca-etapa',437,123)
borda('cerca-dois-planos',708,211)
borda('cerca-tres-lugares',720,241)
borda('cerca-lugares',557,279)
def ajuda(y):
 return rect(240,y,283,64,16,WHITE,3)+arc(f'M262 {y+19}v25l16 -12Z',NAVY,5)+label('Ver como',398,y+46,39,NAVY)
def meses(i):
 a=rect(9,8,764,594,29,'#eff9ff')
 for col,(x,w0,nome) in enumerate([(25,226,''),(257,127,'Dia 5'),(390,135,'Dia 20'),(531,225,'Próximo dia 5')]):
  if col:a+=b(x,31,w0,87,17,DARK if col==i+1 else '#dceaff')+label(nome,x+w0/2,88,40,WHITE if col==i+1 else NAVY,w0-20)
  for ro,tit in enumerate(['Pode tirar?','Ficha a mais']):
   tt=tit if col==0 else '?' if col>i+1 else 'Sim' if ro==0 else 'Chegou' if col==3 else 'Ainda não'
   a+=b(x,124+ro*91,w0,85,15,'#dceaff' if not col else '#bdf8e1' if col==i+1 else WHITE)+label(tt,x+w0/2,180+ro*91,41,NAVY,w0-10)
 if i==2:return a+label('Se tirar tudo no dia 20, o que leva?',389,365,40,NAVY,699)+''.join(rect(94,395+91*h,590,74,14,WHITE,2)+label(txt,389,446+91*h,38,NAVY,552) for h,txt in enumerate(['Só o que guardou','O que guardou e a ficha a mais']))
 y=450-91*i
 if not i:a+=ajuda(342)
 return a+b(192,y,400,83,17,BLUE)+label('Dia 20' if not i else 'Próximo dia 5',361,y+56,42,WHITE)+arc(f'M518 {y+41}h46l-21 -21M564 {y+41}l-21 21',WHITE,7)
for i in range(3):s('tela-meses-'+str(i),meses(i),785,618)
def verificar(y):return b(244,y,277,66,19,'#dceaff')+label('Conferir',382,y+49,40,NAVY)
a=rect(8,8,748,621,28,'#eff9ff')
for i,(obj,txt,destino) in enumerate([('car','Viagem daqui a 1 ano','comprido'),('cake','Festa daqui a 10 anos','curto')]):
 a+=rect(43,28+i*95,678,83,20,WHITE,3)+g(item(obj),65,29+i*95,.65)+label(txt,417,86+i*95,43,NAVY,528)
 x=42+i*352
 a+=rect(x,231,328,181,20,'#dcf9ee' if i else '#dceaff',3)+label('Combinado',x+164,287,41,NAVY)+label(destino,x+164,341,41,NAVY)+label('+',x+164,396,44,BLUE)
s('tela-planos',a+ajuda(452)+verificar(541),772,650)
a=rect(8,8,750,715,29,'#eff9ff')
for i,(obj,txt,destino) in enumerate([('paper','Título público','Fica em casa'),('pig','Cofrinho','Vai para o banco'),('bank','Poupança','Vai para o governo')]):
 a+=rect(123,29+87*i,512,77,18,WHITE,3)+g(item(obj),157,30+87*i,.61)+label(txt,435,82+87*i,43,NAVY)
 a+=rect(41,311+76*i,684,67,17,['#daeaff','#dcfaee','#fff3c8'][i],3)+label(destino,337,358+76*i,43,NAVY)+label('+',664,358+76*i,44,BLUE)
s('tela-lugares',a+ajuda(558)+verificar(640),770,742)

z='Então poupar'
a='A poupança é um jeito'
m='Olha a regra'
v='Só chega no dia'
k='Se a família tirar'
q='ela leva o rendimento'
w='São duas perguntas'
r=inicia([act(H,211,135,1.1),act(B,1655,184,1.07,None,m),act(Z,1232,182,.86,at(z,-.3),a),act(D,1664,181,1.07,m,None)])
r['dialogos']=[dict(ator=Z,fala='Então poupar e poupança são a mesma coisa?',tomada='fala-zappy-exp-fin-14',retiming=[[0,0],[.65,.11],[.71,.79],[1.57,.91],[1.8,1.57],[1.86,1.64],[2.46,2.55],[2.57,2.64],[3.14,3.25],[3.19,3.32],[3.49,3.82],[4,4]])]
r['tratamentoVoz']=dict(sha256='4ff08684dcd95669bbd6efdc89711f91804ae70367af5fe66825692824538d54',tempos=[[5.1,5.1],[5.42,5.81],[5.48,6.29],[6.82,6.82],[9.18,9.24],[9.68,9.68],[40.8,40.8],[40.99,41.17],[41.61,41.63],[42.06,42.06]])
put('pig',556,352,2.8,None,m)
put('coin',664,171,1,None,z,mover=[move('Debinha faz',666,320,.78,5)])
put('ato-poupar',548,713,1,'guardar uma parte',m)
put('ato-poupanca',976,713,1,z,m)
put('bank',1054,370,2.5,a,m)
gest(B,z,'pensar',3.05)
gest(H,'mas são coisas','mostrar-dois',1.39)
for i,(obj,de) in enumerate([('marco-cinco',m),('marco-vinte',m),('abril-cinco',m)]):
 put(obj,450+359*i,248,1,de,None)
put('dia-inicial',449,590,.91,'guardou dinheiro',None)
put('coin',552,721,.9,'guardou dinheiro',None,'valor')
put('dia-cerca',431,229,1,'guardou dinheiro',v,'primeiro-dia')
put('dia-cerca',1149,229,1,v,k,'aniversario')
put('dia-rende',1149,590,.91,v,None)
put('coin',1268,723,.9,'É o dia cinco de abril',None,'extra')
put('aniversario-cofre',992,104,1,'Esse dia',k)
put('bem-cake',1387,711,1,'Esse dia',k)
shot('aniversario',1.21,966,469,v,k,'detalhe')
put('dia-cerca',790,229,1,'no dia vinte',w,'sacar')
gest(H,q,'escuta',4.92,junto=True)
gest(D,q,'pensar',4.77,junto=True)
put('dia-sacar',801,590,.91,'Tirar pode',None)
put('wallet',900,712,1.14,'ela leva só o que guardou',None)
gest(H,w,'mostrar-dois',1.95)
gest(D,'quando dá para tirar','apresentar',1.44,alvo='marco-vinte')
gest(H,'quando o rendimento chega','apresentar',1.49,alvo='abril-cinco')
finish(1,[('coin','Debinha guarda uma moeda em casa.'),('bank','A poupança é uma opção do banco.'),('primeiro-dia','O depósito foi em março.'),('aniversario','O mesmo dia do mês seguinte é em abril.'),('sacar','É possível retirar antes, sem o ganho daquele mês.')])

m='Emprestar é outro'
a='Pense na escola'
u='As famílias podem'
q='Siga a seta'
v='O dinheiro sai'
w='No combinado tem'
k='Tem combinado curto'
j='Para uma viagem'
y=at('O curto',.27)
t='Agora é a sua vez'
l='No calendário toque'
h='Depois em Próximo'
z='Compare as duas'
e='Em seguida'
n='Por fim toque'
r=inicia([act(H,222,135,1.1),act(B,1656,185,1.06,m,l)])
r['tratamentoVoz']=dict(sha256='0c161fc97bdb71a65573d6f4dbda21dca335d65565247f319a915822b2f7c403',tempos=[[26.34,26.34],[27.14,27.39],[27.8,27.81],[28.42,28.42]])
intro(m)
put('dois-bancos',567,272,1.83,m,a)
put('bem-school',450,457,2.31,a,u)
put('saude-rua',813,462,1.16,'posto de saúde',u)
put('pracinha',1147,515,1.13,'pracinha da Vila',u)
put('treasury',830,143,2.05,'Quem cuida',u)
gest(H,a,'apresentar',1.73)
put('nome-titulo',695,163,1,'esse combinado',q)
put('familia-casa',465,342,1.16,u,k)
put('cofre-governo',1236,222,1.24,'título público',k)
put('bem-paper',830,336,1.8,'esse combinado',q)
def junto(t):return at('junto com a Debinha',t,fim=True)
put('via-ponta',694,421,1,q,w,junto=True,mover=[move(junto(.22+.53*i),769+75*i,396-25*i,.52,0) for i in range(6)])
for i in range(6):
 put('via-trecho',697+i*75,448-i*25,1,junto(.44+.49*i),w,'traco-'+str(i),junto=True)
# Acompanhe cada trecho sem voltar ao repouso enquanto a seta avança.
for i in range(6):
 r['gestos'].append(dict(ator=B,em=junto(.49+.49*i),pose='apresentar',alvo='traco-'+str(i),junto=True))
gest(B,junto(3.53),'apresentar',.54,alvo='via-ponta',junto=True)
gest(H,q,'escuta',5.49,junto=True)
put('coin',541,345,1.03,v,'nessa data',mover=[move('sai da família',1291,273,2.37,26)])
put('nome-tesouro',780,664,1,'que se chama Tesouro',w)
put('calendar',891,200,1.19,w,'Colocar o dinheiro')
put('via-volta',761,426,1,'nessa data',k)
put('dinheiro-volta',1277,260,1,'nessa data',k,mover=[move('o dinheiro volta',517,362,1.68,17)])
put('nome-investir',762,637,1,'se chama investir',k)
put('prazo-investir-0',481,258,1,k,t)
put('prazo-investir-1',481,526,1,'tem combinado comprido',t)
put('bem-car',1197,105,1.35,j,t,mover=[move(y,758,207,.87,0)])
gest(H,j,'escuta',5.73,junto=True)
gest(B,'qual deles serve','pensar',4.31,junto=True)
gest(H,y,'apresentar',2.09,alvo='prazo-investir-0')
gest(B,y,'comemorar',1.19)
gest(H,t,'apresentar',1.38)
for key,x0,y0,zoom,de,ate in [('tela-meses-0',568,176,1.27,l,h),('tela-meses-1',568,176,1.27,h,z),('tela-meses-2',568,176,1.27,z,e),('tela-planos',574,157,1.24,e,n),('tela-lugares',575,116,1.12,n,None)]:
 put(key,x0,y0,1,de,ate,seca=True)
 shot(key,zoom,960,499,de,ate,'detalhe')
put('cerca-etapa',741,606,1,'toque em Dia vinte',h,'primeiro-toque')
put('cerca-etapa',741,515,1,at(h,.24),z,'segundo-toque')
put('cerca-dois-planos',601,174,1,e,'e no combinado')
put('regiao-grupos',598,380,1,'e no combinado',n)
put('cerca-lugares',676,130,1,n,'e no lugar')
put('cerca-tres-lugares',597,418,1,'e no lugar','Quando terminar')
put('cerca-confirma',810,750,1,'Quando terminar',None)
finish(2,[('bem-school','Uma escola pública atende as famílias.'),('saude-rua','O posto de saúde e a praça completam a rua.'),('bem-paper','Um título registra o combinado.'),('via-ponta','Debinha acompanha o trajeto da casa para o Tesouro.'),('dinheiro-volta','Ao vencer, o dinheiro volta com juros.'),('bem-car','A viagem combina com o prazo de um ano.'),('tela-meses-0','A criança avança para o dia vinte.'),('tela-planos','O plano e o prazo formam uma dupla.'),('tela-lugares','Os três cartões têm destinos diferentes.')])
