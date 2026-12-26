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
 (DEST/f'olitef-explorador-fundamentos-a08-p{parte:02}.json').write_text(json.dumps(c.r,ensure_ascii=False,indent=2)+'\n','utf8')

def inicia(atores):
 c.r=start(atores)
 c.r['cenario']='clube-vila-rua'
 return c.r
def faixa(text,w=410,cor=WHITE):
 return rect(8,7,w-17,96,23,cor)+label(text,w/2,76,60,NAVY,w-44)

def ficha(x,y,k=.6):return g(item('coin'),x,y,k)
def fruta(x,y,k=1):return g(item('apple'),x,y,k)
bike=''
for x in (62,265):
 bike+=ring(x,163,53,NAVY)+d(x,163,44,WHITE)+d(x,163,38,'#c1eafa')+arc(f'M{x} 126v74M{x-37} 163h74m-63 -26l52 52m0 -52l-52 52',WHITE,5)+ring(x,163,9,GOLD,4)
bike+=arc('M62 163L113 79H235L155 163H62M155 163L103 57M265 163L222 26H267',NAVY,19)+arc('M62 163L113 79H235L155 163H62M155 163L103 57M265 163L222 26H267',RED,9)+rect(75,44,65,13,6,BLUE)+rect(249,19,27,12,5,BLUE,4)+ring(155,163,17,GOLD)+arc('M155 163l16 27h18',NAVY,8)+ob('M243 55H309L298 96H256Z',GOLD)+arc('M261 66l4 18M277 66v18M294 66l-4 18',WHITE,5)+spark(42,47,.59)
extras=dict(bicicletaVila=(bike,330,230))
for nome,(svg,w,h) in extras.items():s(nome.lower(),svg,w,h)
(ART/'explorador/parcelas-vila.json').write_text(json.dumps({n:f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}">{a}</svg>' for n,(a,w,h) in extras.items()},indent=2)+'\n','utf8',newline='\n')

for key in ['apple','card','calendar','banana','bread']:s(key,item(key))
def linha(n):return ''.join(ficha(8+82*i,0,.69) for i in range(n))
s('seisavista',rect(7,8,511,139,24,WHITE)+label('À vista',264,61,50,NAVY)+g(linha(6),10,65),532,158)
s('precohoje',rect(7,8,511,139,24,WHITE)+label('Hoje',264,61,50,NAVY)+g(linha(6),10,65),532,158)
for j in range(3):
 s(f'semana-{j+1}',rect(7,15,279,280,26,WHITE)+b(8,16,277,86,24,BLUE)+label(f'{j+1}ª semana',146,77,44,WHITE,244)+''.join(ring(63+i*82,163,31,CREAM,3) for i in range(3)),296,310)
 s(f'acumula-{j+1}',label(str(3*(j+1)),100,66,74,DARK),200,80)
s('parcelinha',linha(3),258,85)
for j in [6,9]:
 s(f'prazos-{j}',rect(8,8,840,160,20,WHITE)+label('À vista' if j==6 else 'Em parcelas',121,104,48,NAVY,209)+g(linha(j),238,51,.79),856,177)
s('diferenca',arc('M9 6h195v99H9Z',RED,10),217,113)
s('mesmo-preco',rect(8,8,912,139,21,WHITE)+label('Outra oferta',180,103,52,NAVY)+label('6 = 2 + 2 + 2',648,103,68,DARK),932,156)
s('fatura',ob('M12 8H340V406L300 384L260 406L220 384L180 406L140 384L100 406L60 384L12 406Z',WHITE)+label('Fatura',175,99,68,BLUE)+arc('M46 141H305M46 170H187M46 199H153',SKY,13)+g(item('book'),115,221),355,415)
s('seta-cobranca',ob('M5 42H135V8L205 68L135 128V94H5Z',GOLD),215,136)
v='ela custa seis'
m='Mas tem outro jeito'
q='Mas quantas fichas'
t='Vamos juntar'
j='Nessa loja'
u='Em outra oferta'
a='E tem mais uma coisa'
l='E o cartão de crédito'
k='Com ele a loja'
y='a família paga'
f='que se chama fatura'
r=inicia([act(H,222,135,1.1),act(B,1659,196,1.04)])
r['dialogos']=[dict(ator=H,fala='Mas tem outro jeito: três parcelas de três fichas, uma por semana.',tomada='fala-helena-exp-fin-8',regravacao=True),dict(ator=B,fala='Três fichas por semana é pouquinho!',tomada='fala-debinha-exp-fin-8',retiming=[[0,0],[.15,.32],[.62,.4],[.79,.81],[1,1],[1.54,1.75],[1.57,1.96],[2.24,2.05],[2.59,2.69],[2.95,2.95]])]
r['tratamentoVoz']=dict(sha256='79c46eca256d48ce987018d1b726926de27148e909e11c4d4a2ca179b216217e',tempos=[[8.42,8.42],[8.74,9.19],[8.96,9.63],[10.14,10.14],[14.1,14.14],[14.92,14.52],[15.82,15.82],[16.61,16.72],[16.96,16.96]])
put('bicicletavila',687,156,1.67,None,m)
gest(H,.3,'apresentar',1.73)
gest(B,v,'comemorar',1.58)
put('precohoje',694,610,1,v,'Isso se chama')
put('seisavista',694,610,1,'Isso se chama',m,seca=True)
shot('bicicletavila',1.28,960,479,v,m,'detalhe')
for i,(de,quant,ate) in enumerate([('primeira semana','primeira semana três','Segunda semana'),('Segunda semana','mais três seis','Terceira semana'),('Terceira semana','mais três nove',j)]):
 x=483+i*330
 put(f'semana-{i+1}',x,240,1,m,j)
 put('parcelinha',x+14,361,1,at(quant,1.17 if not i else 0),j,'grupo-'+str(i))
 put(f'acumula-{i+1}',x+45,444,1,at(quant,1.35 if not i else .99),j)
 put(f'semana-{i+1}',x,470,1,a,l,'prazo-'+str(i))
 put('parcelinha',x+14,591,1,'Debinha leva' if i==0 else ('as próximas semanas' if i==1 else 'já têm fichas'),l,'previsao-'+str(i))
gest(H,'três parcelas','mostrar-tres',2)
gest(B,'Três fichas por semana é','apresentar',2.38)
gest(H,q,'escuta',4.55,junto=True)
gest(B,q,'pensar',4.87,junto=True)
shot('semana-2',1.52,960,418,t,j,'detalhe')
put('prazos-6',522,192,1,j,u)
put('prazos-9',522,395,1,j,u)
put('diferenca',1144,429,1,'saem mais fichas',u)
put('mesmo-preco',495,321,1,u,a)
gest(H,'Por isso faça','apresentar',1.36)
put('bicicletavila',637,128,1.25,a,l,'levou',mover=[move('Debinha leva',1012,139,1.2,24)])
gest(B,'leva a bicicleta','comemorar',1.69)
gest(H,'Parcela é um compromisso','pensar',2.15)
shot('prazo-2',1.28,960,462,'antes de parcelar',l,'detalhe')
put('card',508,275,2.45,l,None)
put('shop',1070,226,2.46,k,y)
put('seta-cobranca',849,359,.9,k,None)
put('fatura',1064,166,1,y,None)
put('wallet',554,569,1.62,f,None)
put('parcelinha',773,616,1,'quando chega',None,'pagamento',mover=[move(f,1114,602,1.05,26)])
gest(H,l,'apresentar',1.59)
gest(B,y,'cara-curiosa',1.96)
gest(H,'Dá até pra','apresentar',2.05)
shot('fatura',1.41,976,469,'Mas o cartão',None,'detalhe')
finish(1,[('bicicletavila','Debinha escolhe a bicicleta e compara as ofertas.'),('semana-2','As semanas recebem as parcelas e o total vai crescendo.'),('diferenca','As três fichas extras ficam destacadas.'),('fatura','A família paga a fatura com as fichas da carteira.')])

def banca(name,price,frutinha):
 a=rect(22,46,302,247,17,CREAM)+ob('M9 78L45 9H300L336 78Z',RED)+p('M74 75L97 12H147L138 75ZM205 75L197 12H248L270 75Z',WHITE)+''.join(b(12+65*i,70,63,28,14,RED if not i%2 else WHITE) for i in range(5))+g(item(frutinha),37,106,1.25)+label(str(price),221,207,73,NAVY)+ficha(247,149,.52)+rect(13,245,318,46,13,GOLD)
 s(name,a,348,301)
banca('banca-antes',2,'apple')
banca('banca-hoje',5,'apple')
banca('banca-pao',4,'bread')
banca('banca-banana',3,'banana')
s('mesa-par',rect(7,7,956,307,33,WHITE)+''.join(b(24+186*i,25,169,268,22,'#def2ff') for i in range(5)),973,323)
s('mesa-cinco',rect(7,7,956,307,33,WHITE)+''.join(b(24+469*i,25,455,268,22,'#dbffef') for i in range(2)),973,323)
s('poder',faixa('Poder de compra',613),613,115)
s('inflacao',faixa('Inflação',384),384,115)
for n,titulo in [(2,'Hoje'),(5,'Antes')]:
 s(f'sacola-{n}',rect(7,7,427,385,30,CREAM)+label(titulo,222,68,54,NAVY)+''.join(fruta(20+131*i if n==5 else 86+131*i,79 if n==5 else 183,1.1) for i in range(min(n,3)))+''.join(fruta(86+131*i,183,1.1) for i in range(max(n-3,0)))+ob('M40 280H399L374 362H64Z',GOLD)+arc('M100 320H338',ORANGE,12),442,405)
def demo(n):
 feira=n==0
 cab=['Antes','Hoje'] if feira else ['1ª','2ª','3ª']
 rows=[['Cada maçã','2','5'],['Pode levar','5','2']] if feira else [['Já pagou','3','6','9'],['À vista','6','6','6']]
 a=rect(7,7,716,452,40,'#eff9ff')+(fruta(50,18,.9)+label('Dedé tem 10 fichas',422,92,46,NAVY) if feira else g(bike,62,20,.39)+label('3 parcelas de 3',444,92,47,NAVY))
 for i,col in enumerate(cab):
  x=323+i*(185 if feira else 124)
  w=178 if feira else 115
  a+=b(x,137,w,61,12,DARK if i==int(n==3) else '#daeafa')+label(col,x+w/2,181,37,WHITE if i==int(n==3) else NAVY)
 for j,row in enumerate(rows):
  y=204+j*68
  a+=b(37,y,278,61,15,'#daeafa')+label(row[0],176,y+44,37,NAVY)
  for i,col in enumerate(cab):
   x=323+i*(185 if feira else 124)
   a+=b(x,y,w,61,12,'#bcf6df' if i==int(n==3) else WHITE)+label(row[i+1] if not i or (n==3 and i==1) else '?',x+w/2,y+44,37,NAVY)
 a+=rect(69,351,295,88,21,WHITE,3)+arc('M99 378V418L129 398Z',NAVY,5)+label('Ver como',238,410,40,NAVY)+b(400,349,262,92,22,BLUE)+label(('Hoje' if feira else f'{n}ª'),499,412,49,WHITE)+arc('M578 394H623M602 373L623 394L602 415',WHITE,8)
 s('tocar-'+str(n),a,735,475)
for i in [0,2,3]:demo(i)
s('realce-botao',arc('M27 8H278Q302 8 302 30V102Q302 125 275 125H28Q6 125 6 101V30Q6 8 27 8Z',ORANGE,10),313,134)
a=rect(7,7,632,533,30,'#ecf7ff')
for i,(text,ic,grupo,cor) in enumerate(zip(['Paga na fatura','Tudo hoje, de uma vez','Um pouco por mês'],['card','coin','calendar'],['À vista','Em parcelas','No cartão de crédito'],['#dceaff','#d6faea','#fff1c6'])):
 a+=rect(37,29+85*i,567,72,15,WHITE,2)+g(item(ic),57,29+85*i,.6)+label(text,360,80+85*i,36,NAVY,443)
 a+=rect(29,282+83*i,585,70,16,cor,2)+label(grupo,289,330+83*i,38,NAVY)+label('+',573,332+83*i,42,NAVY)
s('formas',a,650,556)
s('contorno-pistas',arc('M30 6H594Q617 6 617 30V241Q617 264 594 264H30Q6 264 6 241V30Q6 6 30 6Z',ORANGE,9),627,273)

a='Dedé foi'
m='ele separa'
z='Meses depois'
j='Só duas'
q='Com dez fichas quantas'
n='O dinheiro é'
p0='Só o preço da maçã'
l='Então precisamos'
e='Agora é a sua vez'
t='Primeiro junte'
u='Toque na segunda'
v='depois na terceira'
y='Na feira toque'
w='Por último'
r=inicia([act(H,222,135,1.1),act(D,1674,196,1.04,a,e),act(Z,597,144,.74,z,n)])
r['dialogos']=[dict(ator=Z,fala='Mesmas dez fichas, mesmas cinco maçãs!',tomada='fala-zappy-exp-fin-8',retiming=[[0,.08],[.32,.61],[.62,.69],[1.01,1.02],[1.36,1.6],[1.81,1.85],[2.38,2.42],[2.51,2.5],[2.79,2.94],[2.95,3.37],[3.59,3.59]])]
r['tratamentoVoz']=dict(sha256='580a8578ef9e2baf55227744263bdd11a8d0323820b8674d4e3144c9873830c7',tempos=[[29.4,29.4],[29.99,30.54],[30.18,31.02],[30.21,31.09],[30.82,31.11],[31.56,31.56]])
intro('E o preço das coisas')
put('prazos-9',511,336,1,'E o preço das coisas',a,'lembrete')
put('banca-antes',785,112,1.05,a,z)
put('mesa-par',474,492,1,m,z)
for i,contagem in enumerate(['um par dois','dois três','três quatro','quatro cinco','cinco pares']):
 x=506+186*i
 for h in range(2):
  put('coin',529+86*(i*2+h),604,.64,'com dez fichas para',z,'custo-'+str(i)+str(h),mover=[move(at(contagem,-.08),x+h*76,664,.46,34)])
 put('apple',x+11,513,1.08,contagem,z,'levou-'+str(i))
gest(D,'para comprar maçãs','apresentar',2.02)
gest(H,'duas fichas','mostrar-dois',1.85)
shot('banca-antes',1.26,961,468,'Então para cada',z,'detalhe')
put('banca-hoje',798,124,1.03,z,n)
put('sacola-5',1214,197,.62,z,n,'lembranca')
put('mesa-cinco',474,492,1,z,n)
for i in range(2):
 for h in range(5):
  put('coin',530+86*(i*5+h),612,.64,'Dedé voltou',n,'agora-'+str(i)+str(h),mover=[move(at(j,.03),518+469*i+83*h,666,.4,15)])
 put('apple',659+469*i,511,1.08,at(j,.21),n,'hoje-'+str(i))
gest(H,'Olha a etiqueta','apontar-d',2.61,alvo='banca-hoje')
gest(D,q,'pensar',5.7,junto=True)
gest(H,q,'escuta',5.9,junto=True)
gest(H,at(j,.27),'mostrar-dois',1.19)
put('sacola-5',481,243,1,n,p0)
put('sacola-2',1022,243,1,n,p0)
put('poder',646,697,1,'ele perdeu',p0)
shot('sacola-5',1.26,961,489,n,p0,'detalhe')
put('banca-hoje',807,279,.94,p0,e,'maca-sozinha')
put('banca-pao',461,279,.94,l,e)
put('banca-banana',1150,279,.94,'olhar os outros',e)
put('inflacao',769,640,1,'isso tem um nome',e)
gest(H,p0,'pensar',1.91)
gest(H,'Quando os preços','apresentar',2.31)
gest(D,'nome inflação','cara-curiosa',1.68)
gest(H,e,'apresentar',1.49)
put('tocar-2',597,225,1,t,v)
put('tocar-3',597,225,1,v,y,seca=True)
put('tocar-0',597,225,1,y,w)
for i,(de,ate) in enumerate([(u,v),(v,y),('toque em hoje',w)]):
 put('realce-botao',979,553,.98,de,ate,'escolha-'+str(i),seca=True)
put('formas',636,173,1,w,None)
put('contorno-pistas',648,189,1,'toque num cartão','depois no nome','pistas')
put('contorno-pistas',648,441,1,'depois no nome',None,'nomes')
shot('tocar-2',1.69,965,461,t,v,'detalhe')
shot('tocar-3',1.69,965,461,v,y,'detalhe')
shot('tocar-0',1.69,965,461,y,w,'detalhe')
shot('formas',1.53,960,482,w,None,'detalhe')
finish(2,[('mesa-par','A cada par de fichas Dedé ganha uma maçã.'),('mesa-cinco','O preço muda e cada maçã passa a custar cinco fichas.'),('sacola-2','A comparação das duas compras mostra o poder de compra.'),('banca-pao','A feira se abre para outros preços.'),('tocar-2','O botão da segunda semana fica ao lado de Ver como.'),('formas','Primeiro as pistas e depois os nomes dos pagamentos.')])
