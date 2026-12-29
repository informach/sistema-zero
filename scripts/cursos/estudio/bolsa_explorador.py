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
 (DEST/f'olitef-explorador-fundamentos-a18-p{parte:02}.json').write_text(json.dumps(c.r,ensure_ascii=False,indent=2)+'\n','utf8')

def inicia(atores):
 c.r=start(atores)
 c.r['cenario']='clube-vila-rua'
 return c.r
def faixa(text,w=410,cor=WHITE):
 return rect(8,7,w-17,96,23,cor)+label(text,w/2,76,60,NAVY,w-44)

def antiga(nome):
 return (BASE/f'art/aulas/estudio/clube-vila-{nome}.svg').read_text('utf8').split('>',1)[1].replace('</svg>','')
loja=antiga('lojagelada')
tela=rect(12,9,194,125,12,SKY)+rect(93,137,31,19,4,WHITE)+arc('M64 157H154',NAVY,10)+b(21,18,176,107,5,WHITE)+g(loja,28,29,.67)+g(item('people'),108,34,.66)
placar=rect(9,8,206,145,15,NAVY)+label('100',112,100,92,GOLD,176)+label('pontos',112,138,31,WHITE,170)
acao=rect(45,6,129,148,16,WHITE)+g(loja,69,8,.67)+label('Ação',110,134,37,NAVY,115)
extras=dict(placarBolsa=placar,telinhaBolsa=tela,acaoDaLoja=acao)
for nome,fig in extras.items():s(nome.lower(),fig,224,166)
(ART/'explorador/bolsa-vila.json').write_text(json.dumps({n:f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 224 166">{o}</svg>' for n,o in extras.items()},indent=2)+'\n','utf8')

s('casa-venda',item('house'))
s('feira-troca',g(c.booth(0,0),29,18,1.05)+g(c.booth(0,0),271,19,1.05)+g(item('people'),119,102,1.82),494,321)
s('bolsa-nome',faixa('Bolsa de valores',589),589,111)
s('brasil-bolsa',faixa('B3',270),270,111)
s('fixa-bolsa',faixa('Renda fixa',490),490,111)
s('pedidos-um',g(item('people'),47,5,1.37)+g(item('people'),176,37,1.3)+g(item('people'),3,42,1.18),345,214)
s('pedido-so',item('people'))
s('pouca-oferta',rect(8,7,1025,557,37,WHITE)+b(30,32,470,496,24,'#e6f6ff')+b(531,32,476,496,23,CREAM)+label('Quer comprar',263,116,56,NAVY,428)+label('Quer vender',770,116,56,NAVY,418),1042,573)
s('venda-solo',g(item('people'),0,0,1.33)+g(acao,82,59,.65),231,169)
s('venda-muita',''.join(g(antiga('venda-solo'),i*146,0,.97) for i in range(3)),524,165)
a='Vou vender'
n='Só que é difícil'
f='ajuda ter um lugar'
l='esse lugar'
m='No Brasil'
u='Se muita gente'
q='o preço costuma subir'
y='Subir! E se'
w='E se quase'
z='Por isso a ação'
h='No CDB'
r=inicia([act(H,212,135,1.1),act(B,1664,197,1.06)])
r['dialogos']=[dict(ator=B,fala='Vou vender na porta da minha casa!',tomada='fala-debinha-exp-fin-18',retiming=[[0,0],[.3,.35],[.71,.78],[.81,.94],[1.96,1.02],[2.03,1.37],[2.11,1.56],[2.21,1.88],[2.41,2.58],[2.67,2.67]])]
put('casa-venda',865,213,3.68,None,f)
put('feira-troca',583,184,1.53,f,m)
put('acao-gelada',1283,487,.91,None,m,mover=[move(a,1308,328,.69,35),move(f,612,388,.96,70),move(l,1144,382,1.19,71)])
gest(B,at(a,.72),'apresentar',1.62,alvo='acao-gelada')
gest(B,n,'pensar',2.21)
put('bolsa-nome',669,717,1,l,m)
put('telinhabolsa',651,257,2.71,m,u)
put('brasil-bolsa',821,122,1,m,u)
shot('telinhabolsa',1.31,962,424,'Em vez de barracas',u,'detalhe')
put('pouca-oferta',438,168,1,u,z)
put('pedidos-um',501,327,1.12,u,w)
put('venda-solo',1074,331,1.16,'e pouca gente',w)
put('duvida-valor',861,512,1.39,q,at(y,.25))
gest(B,q,'pensar',4.73,junto=True)
gest(H,q,'escuta',4.86,junto=True)
put('cota-sobe',869,611,1,y,at('e muita gente quer vender'),mover=[move(at(y,.17),869,426,.66)])
put('pedido-so',625,348,1.21,w,z)
put('venda-muita',997,338,.77,'e muita gente quer vender',z)
put('cota-desce',869,437,1,'o preço costuma cair',z,mover=[move(at('o preço costuma cair',.16),869,625,.61)])
put('acao-gelada',611,244,1.25,z,None,'partezinha')
put('variavel',477,624,1,z,None)
put('bancovilacdb',1057,167,1.26,h,None)
put('publicovila',1057,391,1.26,'e no título público',None)
put('fixa-bolsa',1018,624,1,'o nome é renda fixa',None)
gest(H,z,'apresentar',1.5,alvo='partezinha')
gest(B,'A regra é combinada','apresentar',2,alvo='publicovila')
gest(H,'Isso não quer','pensar',2)
finish(1,[('casa-venda','Debinha ainda não encontrou um comprador.'),('feira-troca','Um lugar facilita o encontro.'),('telinhabolsa','Os pedidos se encontram na tela do computador.'),('pouca-oferta','Compare quantos querem comprar e vender.'),('cota-sobe','A seta aparece só depois da pausa.'),('cota-desce','Ao inverter a situação, muda a pressão sobre o preço.'),('fixa-bolsa','O CDB e o título público têm regras combinadas.')])

def camisa(n):
 return ob('M48 7L74 21L99 7L141 31L124 64L110 54V136H34V54L21 64L5 31Z',BLUE)+arc('M48 14Q73 51 98 14',SKY,6)+label(str(n),72,109,65,WHITE,73)
for n in [7,9,11]:s('jogadora-'+str(n),camisa(n),146,145)
s('placar-time',rect(7,8,417,191,23,NAVY)+label('GOLS',129,137,78,WHITE,207)+label('3',324,152,133,GOLD,90),433,207)
s('ibov',faixa('Ibovespa'),410,112)
s('nome-b3',faixa('B3',410),410,112)
s('time-empresas',rect(11,11,956,316,32,WHITE)+g(loja,24,46,1.37)+g(item('factory'),329,47,1.36)+g(item('shop'),643,42,1.4),980,340)
s('grupo-sobe',rect(7,8,477,175,28,NAVY)+label('Grupo',176,129,81,WHITE,252)+g(antiga('cota-sobe'),316,25,.77),494,193)
s('aviso-placar',rect(10,10,161,167,21,WHITE)+g(antiga('cota-desce'),23,23,.76),182,188)
quadros=[
 (['bancovilacdb','acaodaloja','publicovila'],['CDB','Ação','Título público'],['Renda fixa','Renda variável']),
 (['placarbolsa','telinhabolsa'],['Ibovespa','B3'],['Lugar','Número'])]
for i,(figs,itens,grupos) in enumerate(quadros):
 a=rect(8,8,753,684,29,'#eff9ff')
 for j,(fig,txt) in enumerate(zip(figs,itens)):
  a+=rect(44,26+(90+i*43)*j,675,80+38*i,18,WHITE,3)+g(antiga(fig),110 if fig in ['acaodaloja','placarbolsa','telinhabolsa'] else 62,32+(90+i*43)*j,.42+i*.22)+label(txt,456,82+i*20+(90+i*43)*j,42,NAVY,441)
 for j,txt in enumerate(grupos):
  a+=rect(40+j*353,311,327,157,18,['#daedff','#d0f9e9'][j],3)+label(txt,204+j*353,389,43,NAVY,302)+label('+',204+j*353,446,42,BLUE)
 a+=rect(240,545,283,64,16,WHITE,3)+arc('M262 564v25l16 -12Z',NAVY,5)+label('Ver como',398,591,39,NAVY)
 a+=b(244,622,277,66,19,'#dceaff')+label('Conferir',382,671,40,NAVY)
 s('jogo-bolsa-'+str(i),a,773,710)

r=inicia([act(H,278,125,1.12)])
r['dialogos']=[dict(ator=H,fala='Pense na feira e no placar.',tomada='fala-helena-exp-fin-18-fim',regravacao=True)]
r['tratamentoVoz']=dict(sha256='22e4243460cd4074d5c84a2c09738e3703ed303100b42e098f55bacb511eb37c',tempos=[[68.68,68.68],[69.07,69.24],[69.44,69.44]])
a='São muitas empresas'
n='Olha este placar'
q='Dá para saber'
y='Não dá'
v='Pode ter sido'
w='Ou três jogadoras'
k='O placar mais famoso'
e='Ele é um número'
j='Se o Ibovespa subiu'
h='a ação de uma'
z='Então são duas'
m='Agora é a sua vez'
u='Toque num cartão'
t='No outro desafio'
put('telinhabolsa',701,201,2.22,None,a)
put('nome-b3',740,613,1,None,a)
for i,(de,ate) in enumerate([(a,n),(e,z)]):
 put('time-empresas',464,396,1,de,ate,'lojas-'+str(i))
 for b2 in range(3):
  if b2==1 and i:
   put('aviso-placar',965,472,.74,h,ate)
  else:
   put('cota-desce' if b2==1 else 'cota-sobe',662+b2*307,483,.77,'cada preço' if not i else e,ate,'marca-loja-'+str(i)+'-'+str(b2))
put('duvida-valor',880,153,1.18,'a bolsa usa',n)
put('placar-time',728,127,1.04,'o time fez três',k)
put('golvila',821,401,2.46,n,v)
gest(H,'São muitas empresas','apresentar',2.1,alvo='lojas-0')
gest(H,q,'escuta',4.65,junto=True)
for i in range(3):
 x=584+i*272
 put('bolavila',x+37,627,1.03,'marcou os três',k,'gol-'+str(i))
 put('jogadora-'+str([7,9,11][i]),x,379,1.37,v if i==1 else w,k)
shot('placar-time',1.32,955,427,v,k,'detalhe')
put('ibov',741,148,1.08,k,j)
put('grupo-sobe',696,143,1.04,j,z,mover=[move(at(j,.24),696,97,.53)])
gest(H,h,'apresentar',1.99,alvo='aviso-placar')
put('telinhabolsa',538,209,1.72,z,u,'mercado')
put('nome-b3',524,566,1,z,u,'nome-lugar')
s('exemplo-pontos',faixa('Exemplo',363),363,111)
put('exemplo-pontos',1062,92,.91,'e o Ibovespa é',u)
put('placarbolsa',1035,209,1.73,'e o Ibovespa é',u)
put('ibov',1021,566,1,'e o Ibovespa é',u,'nome-numero')
gest(H,m,'apresentar',1.24)
for i,(de,ate) in enumerate([(u,t),(t,None)]):
 key='jogo-bolsa-'+str(i)
 put(key,574,131,1,de,ate,seca=True)
 shot(key,1.14,960,492,de,ate,'detalhe')
put('grupos-tres',589,143,.99,u,'Depois, toque')
put('cerca-taxas',600,431,1,'Depois, toque','Separe os três')
put('grupos-tres',589,143,.99,'Separe os três','e toque em Conferir','cartoes-tres')
put('cerca-confirma',807,748,1,'e toque em Conferir',t)
put('grupos-tres',589,143,.99,t,'separe o lugar','cartoes-dois')
put('cerca-taxas',600,431,1,'separe o lugar',None,'destinos-dois')
finish(2,[('lojas-0','Cada loja tem um preço.'),('placar-time','O placar indica três gols.'),('jogadora-9','Uma jogadora pode fazer três gols.'),('jogadora-11','Ou cada uma das três jogadoras pode marcar um.'),('grupo-sobe','O conjunto subiu.'),('aviso-placar','A ação da fábrica caiu mesmo assim.'),('mercado','A tela é o lugar e o placar é o número.'),('jogo-bolsa-0','Toque no cartão e no grupo e confira.'),('jogo-bolsa-1','Lugar ou número.')])
