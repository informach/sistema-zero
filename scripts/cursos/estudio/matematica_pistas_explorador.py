"""Detetives dos números e das formas. Pistas, pares e verdade."""
from json_editorial import salvar_json
import re
import clube_explorador as c
from clube_explorador import (
 BASE,H,B,D,Z,NAVY,BLUE,SKY,MINT,DARK,CREAM,WHITE,GOLD,ORANGE,RED,
 g,d,b,rect,ring,ob,arc,p,label,save,spark,at,act,add,move,snd,
 start,gest,shot,intro,cloud,tree,flower,group
)
DEST=BASE/'art/aulas/receitas/matematica-olimpica-explorador'
DEST.mkdir(parents=True,exist_ok=True)
artes={}
def s(n,a,w=120,h=120):
 if n in artes and artes[n]!=(a,w,h):raise ValueError(f'Duas artes diferentes com o mesmo nome: {n}')
 artes[n]=(a,w,h)
 save('detetive-pistas-'+n,a,w,h)
def put(n,x,y,k,de,ate,key=None,**opts):add('detetive-pistas-'+n,x,y,k,de,ate,key or n,**opts)
def finish(parte,events):
 c.r['situacoes']=[dict(acao=t,ilustracao=k) for k,t in events]
 salvar_json(DEST/f'video-32-{parte}.json',c.r)

def inicia(atores):
 c.r=start(atores)
 return c.r


PINK='#ff7696';TEAL='#39d3b0';YEL='#ffbc32';VIO='#ae92ff';CYAN='#47c9ff'
def faixa(n,txt,x,y,t,u,w=350,k=65,cor=CREAM,**kw):
 s(n,rect(5,5,w-10,92,23,cor,5)+label(txt,w/2,74,k,NAVY,w-26),w,103)
 k=kw.pop('escala',1)
 put(n,x-w*k/2,y,k,t,u,**kw)
def foco(n,x,y,w,h,t,u,cor=BLUE,**kw):
 s(n,arc(f'M6 6H{w-6}V{h-6}H6Z',cor,9),w,h)
 put(n,x,y,1,t,u,**kw)

def toque(k,x,y,t,u):
 add('detetive-dedo',x-52,y-5,1,t,u,k,frente=True,seca=True)
def bot(txt,x,y,w,fill=WHITE,cor=NAVY):
 a=rect(x,y,w,73,18,fill,4)
 if txt=='↶':return a+g(arc('M18 28A22 22 0 1 1 19 51M16 10V31H33',WHITE,6),x,y)
 if txt.startswith('✓'):return a+g(arc('M84 39L97 52L120 22',WHITE,8),x,y)+label('Conferir',x+235,y+51,45,WHITE,197)
 return a+label(txt,x+w/2,y+51,40,cor,w-17)
def controles():
 return bot('?',246,477,78,YEL)+bot('↶',340,477,78,PINK)+bot('✓ Conferir',438,477,398,'#069976',WHITE)


def carro(cor):
 a=ob('M8 62Q8 44 25 40L38 16Q44 6 63 6H81Q96 6 104 20L117 39Q141 41 141 61V69Q141 78 128 78H20Q8 78 8 62Z',cor,5)
 a+=ob('M36 39L48 20Q52 16 59 16H65V39ZM74 16H82Q89 16 94 23L104 39H74Z','#b9eeff',4)
 a+=arc('M14 57H27M70 50H81',WHITE,5)+b(125,50,12,10,4,CREAM)+arc('M55 66H92',NAVY,4)
 for x in (37,111):a+=c.wheel(x,76,17)
 return a

def bola(cor):
 return ring(67,67,60,cor,5)+arc('M15 94Q82 108 97 17',CREAM,14)+arc('M27 44Q35 28 51 25',WHITE,7)

def meia(cor):
 return ob('M62 23H147V154Q147 174 127 187L66 222C25 247 -16 193 21 166L62 136Z',cor,7)+rect(53,8,102,43,10,'#ffbc48',6)+arc('M62 30H146',CREAM,8)+arc('M67 77H142 M67 94H142',SKY,8)+p('M144 135Q106 137 111 193L125 184Q144 173 144 155Z','#fd8e49')+p('M21 171Q50 181 51 224Q5 229 10 192Q11 181 21 171','#ffbe51')

def caixa(cor,tampa=True):
 a=ob('M11 34H89V83Q89 90 81 90H19Q11 90 11 83Z',cor,3)
 if tampa:
  a+=ob('M7 26L21 11H79L93 26Z',cor,3)+rect(5,25,90,16,5,cor,3)+arc('M14 31H52',WHITE,3)
 else:a+=ob('M11 34L19 20H81L89 34Z',NAVY,3)
 return a+rect(34,53,32,15,6,WHITE,3)+arc('M44 60H56',NAVY,4)
def piao():
 return ob('M44 20V6H56V20M44 79H56L50 96Z',ORANGE,4)+ob('M9 41Q15 18 50 18Q86 18 91 41Q79 66 55 82H45Q18 64 9 41Z',VIO,5)+rect(7,35,86,14,6,YEL,4)+arc('M28 60H71',WHITE,5)
brinq=[g(carro(YEL),1,17,.65),g(bola(PINK),6,6,.66),piao()]
cores=[RED,BLUE,MINT]
def certo(ok):
 return ring(43,43,37,'#0c9973' if ok else RED,4)+arc('M21 44L35 59L65 27' if ok else 'M27 27L59 59M27 59L59 27',WHITE,9)
s('sim',certo(True),86,86);s('nao',certo(False),86,86)
for i in range(3):
 s('obj-'+str(i),brinq[i],100,100)
 s('caixa-'+str(i),caixa(cores[i]),100,100)
 s('aberta-'+str(i),caixa(cores[i],False),100,100)
def pista(n,i,j,ok):
 a=rect(6,6,905,243,47,WHITE)+ring(72,130,40,YEL,3)+label(str(n),72,151,58,NAVY,63)+g(brinq[i],150,24,2.08)+g(certo(ok),434,69,1.34)+g(caixa(cores[j]),626,7,2.34)
 s('pista-'+str(n),a,920,258)
pista(1,1,1,False)
pista(2,0,0,True)
def tabela():
 a=rect(5,5,879,731,42,WHITE)
 for i in range(3):
  a+=g(caixa(cores[i]),247+210*i,18,1.46)+g(brinq[i],32,179+181*i,1.52)
  for j in range(3):a+=rect(218+210*i,170+181*j,199,170,19,'#edf4fc',3)
 return a
s('tabela',tabela(),892,744)
a=rect(5,5,541,541,22,WHITE)+p('M12 16H538V535H13Z',MINT)
a+=ob('M12 16H275V106C206 60 203 221 275 179V275H180C229 352 59 352 104 275H12Z',WHITE,5)+arc('M275 275H364C314 355 484 355 433 275H535M275 275V533',NAVY,6)
s('puzzle',a,556,556)
s('peca',ob('M12 16H275V106C206 60 203 221 275 179V275H180C229 352 59 352 104 275H12Z',YEL,5)+g(spark(130,137,1.5),0,0),285,349)
A='o dedé escondeu';T='há duas pistas';Q='qual pista você';S1='eu começo';M='veja a tabela';B1='agora a bola';V='vamos abrir';P='é como montar';L='aponte com';Y='a pista do carrinho'
r=inicia([act(H,229,147,1.14),act(D,1660,181,1.08,A)])
intro(A)
for i in range(3):
 put('obj-'+str(i),565+i*291,160,2.04,['um carrinho','uma bola','um pião'][i],T)
 put('caixa-'+str(i),432+i*367,476,3.20,['tem uma caixa','uma azul','uma verde'][i],T)
def pistas(t,u,id,outra=None):
 for i in range(2):put('pista-'+str(i+1),500,202+i*330,1,t if i==0 else outra or t,u,id+str(i))
pistas(T,M,'inicial-','outra o carrinho')
gest(D,Q,'pensar',4.58,junto=True)
gest(H,Q,'escuta',4.62,junto=True)
foco('forte',483,513,954,296,S1,M,GOLD)
put('tabela',514,108,1,M,V)
shot('tabela',1.24,960,494,M,V,'detalhe')
foco('seguir',527,275,405,179,'aqui está o','e marco um',GOLD)
for i,(x,y,t) in enumerate([(0,0,'e marco um'),(1,0,'um xis'),(2,0,at('um xis',.33)),(0,1,'na vermelha já'),(1,1,'a bola não está na azul'),(2,1,'sobra a verde'),(0,2,'qual caixa'),(2,2,at('qual caixa',.48)),(1,2,'é lá que')]):
 sim=i in [0,5,8]
 put('sim' if sim else 'nao',769+x*210,302+y*181,1.44,t,V,'casa-'+str(i))
 if sim:snd(t,'madeira',.11)
for i,j in enumerate([0,2,1]):
 x=442+j*363
 t=['carrinho na vermelha','bola na verde','pião na azul'][i]
 put('caixa-'+str(j),x,466,3,V,t,'rever-'+str(i))
 put('aberta-'+str(j),x,466,3,t,P,seca=True)
 put('obj-'+str(i),x+38,346,2.24,t,P,'revela-'+str(i),mover=[move(at(t,.23),x+38,239,.42)])
gest(D,'cada pista tirou','comemorar',1.84)
put('puzzle',809,250,1,P,L)
put('peca',472,272,1,P,L,mover=[move('pela peça',809,250,.92,102)])
pistas(L,None,'finais-')
gest(H,L,'escuta',6.04,junto=True)
gest(D,at('o lugar de um',.54),'apresentar',4.24,alvo='finais-1',junto=True)
foco('certeira',483,513,954,296,Y,None,GOLD)
finish('ideia',[('obj-2','Reconhecer o pião.'),('inicial-0','Verificar uma exclusão.'),('forte','Usar a pista que dá um único lugar.'),('tabela','Eliminar cada casa.'),('casa-5','Localizar a bola.'),('revela-1','Conferir abrindo as caixas.'),('peca','Encaixar o canto.'),('finais-1','Apontar com o Dedé.')])


A='a debinha tem';Q='todos vão ter';J1='vamos juntar';F='e se chegar';M='é como arrumar';L='abra as duas';Y='cinco pares e'
r=inicia([act(H,229,147,1.14),act(B,1651,214,1.1,A),act(Z,978,4,.65,at(F,-.32),M)])
r['tratamentoVoz']=dict(sha256='fc82eb5ba85462c870662f90311e073f3b8949d3d1b182c9d490618bff4e83fd',tempos=[[13,13],[13.56,13.34],[13.67,13.63],[13.84,13.84],[14.74,14.74],[15.37,15.413],[15.81,15.81]],silenciar=[[15.05,15.385]])
r['dialogos']=[dict(ator=Z,fala='E se chegar mais um boneco?',tomada='fala-zappy-exp-mat-32',retiming=[[0,0],[.25,.28],[.42,.30],[.78,.74],[1.09,1.12],[1.57,1.14],[1.70,1.30],[1.83,1.33],[2.05,2.05],[2.4,2.4]])]
for i,j in enumerate([0,2,1]):
 x=510+317*i
 put('aberta-'+str(i),x,508,2.64,None,A,'ultima-'+str(i))
 put('obj-'+str(j),x+39,314,1.86,None,A,'brinquedo-'+str(i))
def boneco(cor):
 return ob('M31 59H69L96 83L85 97L68 87V153H55L50 114L45 153H30V87L14 97L4 83Z',cor,5)+ring(50,32,27,cor,5)+d(40,28,3,NAVY)+d(60,28,3,NAVY)+arc('M41 39Q50 49 59 39',NAVY,4)+d(50,76,6,WHITE)
s('par',rect(6,6,197,211,44,'#ddfff3',4),209,224)
s('pessoa',boneco(YEL),100,160)
s('novo',boneco(CYAN),100,160)
def par(i):return ['um par dois','dois pares','três pares quatro','quatro pares'][i]
put('par',1286,401,1,'ganha dupla',M,'quinta')
for i in range(9):
 x=435+i*118
 alvo=417+i//2*219+i%2*97
 mo=[move(par(i//2),alvo,431,.55,66)] if i!=8 else [move('e sobrou',alvo,431,.57,29)]
 if i%2==0 and i<8:
  put('par',alvo-7,401,1,at(par(i//2),.3),M,'dupla-'+str(i))
  snd(at(par(i//2),.42),'madeira',.11)
 put('pessoa',x,243,1,A,M,'pessoa-'+str(i),mover=mo)
gest(H,Q,'escuta',4.61,junto=True)
gest(B,Q,'pensar',4.7,junto=True)
faixa('impar','9 é ímpar',927,712,'nove é ímpar','olhe só os',420,62)
foco('sozinho',1279,406,125,212,'e sobrou','olhe só os',RED)
faixa('oito','8 é par',845,713,'olhe só os',F,337,60,MINT)
foco('quatro-pares',398,386,893,248,'olhe só os',F,BLUE)
gest(H,F,'escuta',2.08)
put('novo',1390,195,1,'boa zappy',M,mover=[move('o que estava',1390,431,1.14)])
faixa('dez','10 é par',950,719,'dez é par',M,342,60,MINT)
def sapato(cor):
 return ob('M10 10H52V37L72 56Q106 54 108 84H10Z',cor,5)+arc('M10 24H48M45 50L55 40M54 60L64 50',WHITE,5)+rect(6,76,105,15,6,WHITE,4)
for i,cor in enumerate([RED,BLUE,MINT,YEL]):s('sapato-'+str(i),sapato(cor),120,100)
for i in range(7):
 x=458+i//2*271+i%2*115
 if i%2==0 and i<6:put('par',x-12,359,1.25,M,L,'sapatos-'+str(i))
 put('sapato-'+str(i//2),x,430,1,M if i<6 else 'só mais um sapato',L,'pe-'+str(i))
foco('solto',1259,406,143,151,'vai ficar um',L,RED)
for i in range(5):
 x=485+185*(i%3)
 put('par',x,254+180*(i//3),.82,L,None,'fila-'+str(i))
 for j in range(2):put('novo' if i==4 and j else 'pessoa',x+6+j*80,280+180*(i//3),.82,L,None,f'fim-{i}-{j}')
faixa('cinco-duplas','5 pares',680,613,Y,None,337,62)
c.r['camera'].append(dict(alvo=B,plano='proximo',zoom=1.71,centroX=960,centroY=418,entradaS=0,saidaS=0,de=L,compor=[dict(ids=[B],dx=-438,dy=-63,escala=1)]))
gest(B,L,'e-agora',1.33,junto=True)
gest(B,'uma na outra','palmas-juntas',9.4,junto=True)
finish('ideia-1',[('brinquedo-1','Relembrar o mistério.'),('pessoa-8','Contar nove bonecos.'),('dupla-4','Formar o terceiro par.'),('sozinho','Identificar a sobra.'),('quatro-pares','Separar os oito.'),('novo','Testar a chegada de mais um.'),('solto','Perceber o sapato sem par.'),('cinco-duplas','Encostar as mãos e contar pares.')])


A='o dedé escondeu';T='amarelo o botão';Q='em qual pote';Y='imagine o botão';R='e se o botão';U='falta testar';W='vamos abrir';S='para saber quem';J='no jogo';K='depois vêm';V='no quadro';X='no último desafio';L='vamos voltar';F='qual pista você'
r=inicia([act(H,229,147,1.14),act(D,1674,179,1.05,A,'e a debinha'),act(B,1651,214,1.1,'e a debinha')])
put('pista-2',511,172,1,None,A,'pista')
put('par',823,513,1.37,None,A,'dupla')
for i in range(2):put('pessoa',839+i*129,557,1.22,None,A,'papel-'+str(i))
def pote(cor,aberto=False):
 a=ob('M32 41H162V56Q187 69 187 105V154Q187 183 160 183H36Q9 183 9 154V101Q9 72 32 56Z',cor,6)+arc('M31 96V141',WHITE,9)
 if not aberto:a+=rect(21,15,153,36,9,cor,6)+arc('M34 28H107',WHITE,6)
 else:a+=rect(26,32,143,18,8,NAVY,5)
 return a
def placa(t1,t2):
 return rect(4,4,330,151,26,WHITE,5)+label(t1,169,66,45,NAVY,304)+label(t2,169,121,44,NAVY,300)
s('botao',ring(65,65,59,PINK,5)+d(65,65,44,WHITE)+d(65,65,40,RED)+''.join(d(x,y,8,NAVY)for x in [50,80]for y in [50,80]),130,130)
s('aberto',pote(CYAN,True),196,192)
for i,(cor,t1,t2,t,u) in enumerate([(YEL,'Está','aqui',T,'azul o botão'),(CYAN,'Não está','aqui','azul o botão','roxo o botão'),(VIO,'Não está','no amarelo','roxo o botão',Q)]):
 x=590+370*i
 s('vidro-'+str(i),pote(cor),196,192)
 put('vidro-'+str(i),x-137,151,1.4,A,W if i==1 else S)
 s('placa-'+str(i),placa(t1,t2),338,160)
 put('placa-'+str(i),x-169,467,1,'só uma das',S)
 foco('frase-'+str(i),x-177,458,354,181,t,u,BLUE)
put('aberto',823,151,1.4,W,S)
gest(H,Q,'escuta',4.44,junto=True)
gest(B,Q,'pensar',4.5,junto=True)
shot('placa-1',1.22,960,504,'só uma das',W,'detalhe')
put('botao',524,235,1,Y,S,mover=[move(R,1264,235,.91,118),move(U,895,235,.72,94),move(W,895,78,.72)])
for j,(t,u,oks,tempos) in enumerate([(Y,R,[1,1,0],['a placa amarela','a azul também','já são duas']),(R,U,[0,1,1],[at('a amarela erra',vez=1),'a azul acerta','roxa também']),(U,S,[0,0,1],[at('a amarela erra',vez=2),'então também erra','a roxa acerta'])]):
 for i,v in enumerate(oks):put('sim' if v else 'nao',546+i*370,662,1,tempos[i],u,f'teste-{j}-{i}')
 faixa('total-'+str(j),'2 verdades' if j!=2 else '1 verdade',960,781,['já são duas','são duas verdades de novo','uma verdade só'][j],u,501,53,PINK if j!=2 else MINT)
gest(B,'achamos o botão','comemorar',1.93)
a=rect(7,7,931,653,48,WHITE)+label('Pote',120,66,43,NAVY,147)+label('Acertos',805,66,43,NAVY,215)
for j,cor in enumerate([YEL,CYAN,VIO]):a+=rect(241+151*j,24,130,41,12,cor,4)
for i,cor in enumerate([YEL,CYAN,VIO]):
 a+=g(pote(cor),42,79+189*i,.86)
 for j,v in enumerate([[1,1,0],[0,0,1],[0,1,1]][i]):a+=g(certo(v),251+151*j,91+189*i,1.17)
 a+=label(str([2,1,2][i]),798,178+189*i,74,NAVY,98)
s('resumo',a,948,672)
put('resumo',486,176,1,S,J)
foco('uma',501,423,901,185,'veja se combina',J,MINT)

def rosto(cor):
 return ring(50,54,39,cor,4)+d(35,53,4,NAVY)+d(65,53,4,NAVY)+p('M45 62Q50 57 55 62L50 68Z',NAVY)+arc('M38 69Q45 77 50 68Q55 77 62 69',NAVY,3)
gato=rosto(ORANGE)+ob('M12 40L10 6L39 20M61 20L90 6L88 40',ORANGE,4)+arc('M4 60L27 64M4 76L27 71M73 64L97 60M73 71L97 76',NAVY,3)
cao=rosto('#d6985b')+ob('M22 20Q-5 13 6 62Q17 73 21 50L30 20ZM76 20Q105 13 94 62Q83 73 79 50L70 20Z','#794538',3)+p('M45 75Q51 92 56 75Z',PINK)
peixe=ob('M66 53L96 26V82L66 60Z',BLUE,4)+ring(41,54,35,CYAN,4)+d(26,46,10,WHITE)+d(24,46,6,NAVY)+arc('M17 65Q27 74 35 62',NAVY,4)+arc('M49 29Q65 49 49 76',BLUE,6)
def bichos():
 a=rect(6,6,1142,492,38,WHITE,3)+b(122,30,904,112,21,'#fff0bc')
 a+=label('1. O bicho da Debinha mora na água.',486,75,38,NAVY,719)+label('2. O bicho do Dedé não é o gato.',448,117,38,NAVY,638)+bot('Ouvir',867,48,137)
 for txt,x,w in [('Debinha',370,169),('Dedé',551,109),('Júlio',673,99)]:a+=bot(txt,x,171,w)
 for i,(n,img) in enumerate([('gato',gato),('cachorro',cao),('peixe',peixe)]):
  x=34+i*366
  a+=b(x,276,353,192,24,'#e6f0fb')+g(img,x+130,286,.94)+label(n,x+177,427,42,NAVY,316)
 return a
s('animais',bichos(),1156,506)
s('botoes',g(controles(),-226,-465,1),613,91)
put('botoes',653,753,1,J,X)
put('animais',382,191,1,J,K,seca=True)
shot('botoes',1.23,960,517,J,X,'detalhe')
toque('nome',839,401,'toque num nome','depois toque')
foco('escolher',404,454,1119,215,'depois toque','quando todos',BLUE)
toque('conferir',1117,786,'toque em conferir',K)
s('meias',rect(5,5,1001,333,33,WHITE,4)+bot('Separar',264,223,205)+bot('Formar par',504,223,261,BLUE,WHITE),1014,346)
put('meias',453,302,1,K,V,seca=True)
t=at('toque em formar',1.11)
s('par-meias',rect(4,4,144,99,40,'#affad9',4),154,108)
put('par-meias',509,348,1,t,V)
s('meia',meia(BLUE),166,236)
for i in range(13):
 put('meia',526+i*68,364,.36,K,V,'meia-'+str(i),seca=True,mover=[move(t,524+i*61 if i<2 else 536+i*68,361,.39)])
toque('formar',1080,563,'toque em formar','viu como duas')
snd(t,'madeira',.12)
def grade():
 sol=''.join(group(arc('M50 7V15',YEL,7),f'rotate({j*45} 50 50)')for j in range(8))+ring(50,50,26,GOLD,3)+d(42,46,3,NAVY)+d(58,46,3,NAVY)+arc('M43 55Q50 62 57 55',NAVY,3)
 lua=ob('M63 9A42 42 0 1 0 92 68Q44 70 63 9Z',VIO,3)+d(27,57,5,NAVY)+arc('M35 71Q43 79 51 71',NAVY,3)
 estrela=ob('M50 6L64 34L96 40L74 62L78 93L50 78L22 93L26 62L4 40L36 34Z',YEL,4)
 a=rect(5,4,458,448,41,WHITE,4)
 for i in range(9):
  x=24+i%3*142;y=20+i//3*141
  a+=rect(x,y,130,131,21,SKY if i in [0,3,7] else WHITE,4)
  if i in [0,3,7]:a+=g(lua if i==3 else sol,x+9,y+8,1.13)
 for i,z in enumerate([sol,lua,estrela]):a+=rect(29+142*i,476,123,100,21,CREAM if i==0 else WHITE,3)+g(z,46+142*i,478,.93)
 return a
s('grade',grade(),468,583)
put('grade',726,136,1,V,X,seca=True)
foco('selecionar',746,599,423,125,'escolha uma figura','toque numa casa',GOLD)
foco('casas-vazias',880,148,302,294,'toque numa casa','em cada linha',BLUE)
foco('fileira',735,146,448,154,'em cada linha','em cada coluna',RED)
foco('vertical',737,145,154,430,'em cada coluna',X,BLUE)

def caixas():
 a=rect(6,6,1213,533,45,WHITE)
 for i,(t1,t2,t3,n) in enumerate([('Vermelha:','a bola não','está aqui.','na vermelha'),('Azul:','a bola','está aqui.','na azul'),('Verde:','a bola não','está na azul.','na verde')]):
  x=40+337*i
  a+=rect(x,22,312,345,27,WHITE,3)+g(caixa(cores[i]),x+86,32,1.42)
  for j,t in enumerate([t1,t2,t3]):a+=label(t,x+156,215+j*58,43,NAVY,299)
  a+=bot(n,23+339*i,413,322)
 return a+bot('?',1077,110,90,GOLD)+bot('↶',1077,205,90,PINK)+bot('Ouvir',1042,410,166)
s('caixas',caixas(),1226,548)
put('caixas',347,213,1,X,L,seca=True)
shot('caixas',1.36,960,512,X,L,'detalhe')
put('animais',382,191,1,L,None,'final')
put('botoes',653,753,1,L,None,'final-controles')
gest(H,F,'escuta',4.52,junto=True)
gest(B,F,'pensar',4.54,junto=True)
finish('aplicar',[('pista','Recuperar as pistas anteriores.'),('placa-1','Ler cada placa junto ao pote.'),('botao','Testar o botão nos três potes.'),('resumo','Comparar a quantidade de verdades.'),('animais','Escolher nome e bicho.'),('par-meias','Formar o primeiro par.'),('grade','Escolher uma figura e procurar a casa.'),('caixas','Ler o desafio das placas.'),('final','Começar pelas duas pistas.')])
