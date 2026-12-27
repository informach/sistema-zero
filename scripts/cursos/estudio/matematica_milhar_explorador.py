"""Detetives dos números e das formas. Números até o milhar."""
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
def s(n,a,w=120,h=120):save('detetive-milhar-'+n,a,w,h)
def put(n,x,y,k,de,ate,key=None,**opts):add('detetive-milhar-'+n,x,y,k,de,ate,key or n,**opts)
def finish(parte,events):
 c.r['situacoes']=[dict(acao=t,ilustracao=k) for k,t in events]
 salvar_json(DEST/f'video-19-{parte}.json',c.r)

def inicia(atores):
 c.r=start(atores)
 return c.r


PINK='#f472b6';CYAN='#38bdf8';YEL='#fbbf24';VIO='#a78bfa'
cores=[VIO,PINK,CYAN,YEL]
nomes=['milhar','centena','dezena','unidade']
def cartao(tipo=0):
 a=rect(5,5,130,166,12,WHITE,4)+b(13,13,114,150,9,'#314c9e' if not tipo else '#643ea2')
 a+=spark(33,43,.4)+spark(104,122,.4,WHITE)+spark(99,36,.31,SKY)+d(35,124,4,WHITE)+d(28,67,3,WHITE)
 if tipo:
  return a+ring(69,86,32,GOLD,4)+arc('M37 88Q-2 114 49 105Q158 72 100 77',ROSA,8)+d(72,71,7,'#ffe8a6')+d(55,84,5,'#ffe8a6')
 return a+g(group(ob('M-10 17Q-20 36 0 57Q23 33 11 17Z',GOLD,4)+ob('M-15 4Q-36 8 -34 32L-11 24M16 4Q36 8 34 32L11 24',RED,4)+ob('M-15 24Q-31 -23 0 -50Q31 -23 15 24Z',WHITE,4)+p('M-15 -25Q-9 -42 0 -48Q9 -42 15 -25Z',RED)+ring(0,-4,10,SKY,4),'rotate(25)'),69,85)
ROSA='#ffa3ba'
def pacote():
 return rect(8,6,130,171,9,CYAN,5)+arc('M12 20H135M12 162H135','#175794',5)+ring(73,69,31,GOLD,4)+arc('M42 74Q2 102 52 90Q155 58 105 62',WHITE,6)+spark(108,47,.42,WHITE)+label('10',73,151,41,NAVY,89)
def caixa():
 return ob('M10 72L56 10H242L286 72V221H10Z','#a73d77')+rect(57,20,78,68,9,CYAN,4)+rect(154,20,78,68,9,CYAN,4)+arc('M60 33H131M159 33H228',NAVY,4)+ob('M9 75H286V222H9Z',PINK)+ob('M9 75L29 37H4L1 75M286 75L265 37H290L294 75','#fca9c6',4)+rect(60,112,174,81,19,WHITE,4)+label('100',147,173,66,NAVY,156)
def texto(n,txt,x,y,t,u,w=320,k=71,cor=CREAM,**opts):
 s(n,rect(6,6,w-12,96,21,cor)+label(txt,w/2,78,k,NAVY,w-33),w,110)
 put(n,x-w/2,y,1,t,u,**opts)
def foco(k,x,y,w,h,t,u,cor=BLUE,**opts):
 s(k,arc(f'M7 7H{w-7}V{h-7}H7Z',cor,11),w,h)
 put(k,x,y,1,t,u,**opts)
def torre(valor,tam=3):
 w=1030//tam
 a=''
 for j,n in enumerate(str(valor).zfill(tam)):
  x=j*w+7;i=j+4-tam
  a+=rect(x,6,w-14,268,20,WHITE,4)+b(x+7,13,w-28,78,16,cores[i])+label(nomes[i],x+w/2-7,70,52,NAVY,w-55)+label(n,x+w/2-7,239,157,NAVY,160)
 return a
s('foguete',cartao(),140,177)
s('planeta',cartao(1),140,177)
s('pacote',pacote(),146,186)
s('caixa',g(caixa(),5,4),305,233)
def colecao(t,u,prefixo,y=409,contar=False):
 put('caixa',477,y-47,.91,t,u,prefixo+'-cem')
 for i in range(3):
  put('pacote',791+117*i,y,.75,at('três pacotes com',.26*i) if contar else t,u,prefixo+'-pacote-'+str(i),**(dict(pulsar=[['dez vinte','vinte trinta','trinta e mais'][i]]) if prefixo=='soma' else {}))
 for j,k in enumerate(['foguete','planeta']):
  put(k,1193+111*j,y,.75,at('e duas figurinhas soltas',.42*j) if contar else t,u,prefixo+'-'+k)

A='figurinhas do dedé';Q='quantas figurinhas ele';E=at('a caixa vale',.27);K='agora olhe';T='vou juntar';V='e com dez pacotes';N='cada casa vale';O='veja o número';I='mostre junto';F=at('três pacotes fora',.23)
r=inicia([act(H,229,147,1.14),act(D,1650,205,1.11,A)])
r['tratamentoVoz']=dict(sha256='c6fe221098f5b254907bebaaa464f3739790beb420acffb3b0fd2ecfa501a9a2',tempos=[[0,0],[.29,.045],[.54,.46],[.75,.76],[1.03,1.37],[1.5,1.5],[16.22,16.14],[16.46,16.69],[16.98,17.03],[17.65,17.65],[18.69,18.69],[18.95,19.15],[19.54,19.54],[26.44,26.44],[26.66,26.83],[26.82,27.24],[27.32,27.32],[50.26,50.07],[50.79,50.79],[62.75,62.8],[63.4,63.2],[63.71,63.71]])
intro(A)
colecao('na caixa tem',E,'inicio',428,True)
gest(H,'na caixa tem','apresentar',2.66,alvo='inicio-cem')
gest(D,'dez figurinhas em cada','apresentar',3.04,alvo='inicio-pacote-2')
gest(H,Q,'escuta',4.03,junto=True)
gest(D,Q,'pensar',4.21,junto=True)
colecao(E,K,'soma')
shot('soma-cem',1.43,951,537,E,K,'detalhe')
for i,(x,k,t) in enumerate([(617,'100',E),(952,'30','pacotes valem trinta'),(1300,'2','e mais duas soltas')]):
 texto('parcela-'+str(i),k,x,599,t,K,216,70,cores[i+1],pulsar=[['cem mais trinta','mais trinta mais','mais dois cento'][i]])
 if i:
  s('mais',label('+',31,64,74,NAVY,54),64,80)
  put('mais',x-201,611,1,t,K,'somar-'+str(i))
texto('total','132',957,210,'cento e trinta e duas',K,265,77,WHITE)
s('casas',torre(132),1030,286)
put('casas',445,240,1,K,T)
colecao(K,T,'casas-quantidades',668)
shot('casas',1.3,960,536,K,T,'detalhe')
for i,(t,u) in enumerate([('unidades dezenas','dezenas e centenas'),('dezenas e centenas','e centenas o três'),('e centenas o três','o três está')]):
 foco('destaque-'+str(i),1128-i*343,231,353,304,t,u)
foco('dezena',785,231,353,304,'o três está',T)
texto('vale','30',958,526,'por isso ele',T,195,70,CYAN)
def junta(arte,prefixo,t,u,de,k):
 for j in range(10):
  x=554+170*(j%5);y=276+230*(j//5)
  put(arte,x,y,k,t,u,prefixo+str(j),seca=True,mover=[move(at(de,.026*j),893,426,.56,26)])
junta('foguete','solta-',T,'dez unidades formam','soltas num pacote',.91)
put('pacote',845,325,1.58,'dez unidades formam',V,'juntou-dez')
texto('uma-dezena','1 dezena',960,696,'formam uma dezena',V,474,68,CYAN)
junta('pacote','pac-',V,'dez dezenas formam','encho uma caixa',.91)
put('caixa',766,316,1.27,'dez dezenas formam',N,'juntou-cem')
texto('uma-centena','1 centena',960,684,'formam uma centena',N,470,66,PINK)
for i,(k,x,v) in enumerate([('caixa',479,'100'),('pacote',886,'10'),('planeta',1233,'1')]):
 put(k,x,374,1,N,O,'escala-'+str(i))
 texto('valor-'+str(i),v,631+i*336,662,N,O,220,71,cores[i+1])
gest(H,N,'apresentar',2.55,alvo='escala-0')
s('onze',torre(11,2),1030,286)
put('onze',445,230,1,O,I)
shot('onze',1.24,960,536,O,I,'detalhe')
put('pacote',629,538,1,'o primeiro um',I,'onze-pacote')
put('planeta',1141,541,1,'o último um',I,'onze-solta')
texto('dez','10',701,748,'dez mais um',I,166,66,CYAN)
texto('um','1',1211,748,'mais um onze',I,166,66,YEL)
colecao(I,None,'vez',454)
gest(H,I,'escuta',8.88,junto=True)
gest(D,at('fora da caixa de cem',.22,fim=True),'mostrar-tres',4.2,junto=True)
foco('pacotes',774,427,379,194,F,None)
texto('final','30',962,657,'eles valem',None,190,73,CYAN)
finish('ideia',[('inicio-cem','Caixa com cem figurinhas.'),('soma-pacote-1','Contar os pacotes de dez.'),('total','Juntar cem, trinta e dois.'),('casas','Localizar a casa das dezenas.'),('juntou-dez','Formar um pacote de dez.'),('juntou-cem','Formar uma caixa.'),('onze','Comparar o valor dos dois algarismos.'),('pacotes','Contar os pacotes de fora com o Dedé.')])
A='uma caixa vale';B1='a debinha comparou';Q='qual álbum';Z1=at('qual álbum',.07);G='boa pergunta';P='para comparar comece';U='vamos para as dezenas';I='agora imagine';L='dez centenas formam';M='e se eu juntar mais';N='fico com mil';T='vamos ver outra';J='ele ganhou';R='fecham um pacote';V='cabe tudo';W='agora são duas caixas';F='no jogo monte';C='na outra rodada';E='no desafio';Y=at('a das dezenas',.3)
r=inicia([act(H,229,147,1.14),act(B,1650,209,1.11,B1,P),act(Z,1650,267,.87,Z1,P),act(D,1651,209,1.11,T,F)])
r['tratamentoVoz']=dict(sha256='3e1fde620d3daf65724efad89aab2163ad3d96c811224c82082b192db941fc41',tempos=[[20.75,20.75],[21.38,21.41],[24.9,24.91],[25.2,25.24],[41.54,41.67],[41.88,41.74],[42.33,42.33],[42.98,42.8],[43.08,43.09],[46.64,46.8],[46.95,46.84],[47.6,47.6],[50.92,51.07],[51.38,51.13],[52.3,52.3],[69.33,69.33],[69.71,69.55],[70.17,70.17],[72.86,73],[73.21,73.04],[73.41,73.41],[74.9,74.97],[74.94,75.39],[74.98,75.4],[75.02,75.53],[75.25,75.54],[75.75,75.75],[79.5,79.75],[80.1,80.1],[150.23,150.39],[150.72,150.72],[157.05,157.05]])
r['dialogos']=[dict(ator=Z,fala='O trezentos e dezoito tem um oito no fim. Ele ganha?',tomada='fala-zappy-exp-mat-19',retiming=[[0,0],[.56,.69],[.78,.73],[.85,.85],[1.41,1.5],[1.59,1.54],[1.8,1.8],[3.26,3.23],[3.9,3.53],[4.02,4.02],[4.32,4.32]])]
intro(A)
put('caixa',494,398,1,A,B1)
put('pacote',910,433,1,'um pacote vale',B1,'um-pacote')
put('planeta',1230,431,1,'uma figurinha solta',B1,'uma-solta')
gest(H,A,'apresentar',1.53,alvo='caixa')
def album(i):
 return rect(11,13,280,334,22,WHITE)+rect(11,7,280,319,22,[SKY,'#ffa3ba'][i])+arc('M43 12V319',NAVY,5)+g(cartao(i),71,36,1.36)+spark(77,253,.59,WHITE)
for j,(k,t,v) in enumerate([('azul','um tem trezentas','318'),('rosa','e o outro','381')]):
 s(k,album(j),305,360)
 put(k,576+462*j,279,1,B1,P)
 texto('valor-'+k,v,730+462*j,668,t,P,278,79,[SKY,'#ffa3ba'][j])
gest(B,'trezentas e dezoito','pensar',3.45)
gest(H,Q,'escuta',4.7,junto=True)
shot(H,1.07,957,519,Z1,P,'proximo',compor=[dict(ids=[B],ocultar=True,firme=True)])
gest(H,G,'apresentar',1.26)
for j,v in enumerate([318,381]):
 k='comparar-'+str(v)
 s(k,torre(v),1030,286)
 put(k,380,220+338*j,1,P,I,seca=True)
shot('comparar-318',1.28,960,530,P,I,'detalhe')
foco('empate',375,211,354,646,'nas centenas',U)
foco('diferenca',718,211,354,646,U,'aqui o oito')
foco('oito-solto',1062,215,353,298,'aqui o oito','no outro álbum')
texto('soltos','8',1532,316,'vale só oito',I,166,68,YEL)
foco('oitenta',717,550,356,305,'no outro álbum','oito dezenas ganham')
texto('pacotes','80',1532,646,'vale oito dezenas',I,166,68,CYAN)
foco('maior-dezena',718,211,354,646,'oito dezenas ganham','o álbum com')
foco('maior',370,550,1052,308,'o álbum com',I,DARK)
s('livro',rect(7,12,164,205,11,WHITE)+rect(7,6,164,197,10,SKY)+arc('M28 9V198',NAVY,5)+spark(95,66,1.14)+label('100',98,164,54,NAVY,118),180,226)
put('livro',852,363,1.29,I,'cem duzentas')
gest(H,I,'apresentar',2.51,alvo='livro')
tempos=['cem duzentas','duzentas trezentas','trezentas quatrocentas','quatrocentas','quinhentas','seiscentas','setecentas','oitocentas','novecentas mil','mil dez centenas']
for i,t in enumerate(tempos):
 put('livro',449+210*(i%5),202+242*(i//5),.94,t,L,'album-'+str(i),seca=True)
 texto('conta-'+str(i),str(100*(i+1)),960,734,t,(tempos+[L])[i+1],281,74,VIO if i==9 else CREAM,seca=True)
shot('album-0',1.16,960,521,tempos[0],L,'detalhe')
def casas(k,v,t,u):
 s(k,torre(v,4),1030,286)
 put(k,445,297,1,t,u,seca=True)
casas('mil',1000,L,N)
foco('nova',440,287,270,306,'uma casa nova',M)
for i in range(4):
 put('pacote',697+139*i,655,.76,at('quatro pacotes',.32*i),N,'extra-'+str(i))
casas('mil-quarenta',1040,N,T)
shot('mil-quarenta',1.45,960,508,N,T,'detalhe')
for j,(t,u) in enumerate([( 'um milhar nenhuma','nenhuma centena'),('nenhuma centena','quatro dezenas'),('quatro dezenas','nenhuma unidade'),('nenhuma unidade','o zero guarda')]):
 foco('valor-casa-'+str(j),440+257*j,286,270,305,t,u)
for i in [1,3]:foco('vazia-'+str(i),440+257*i,286,270,305,'o zero guarda',T)
texto('quarenta','1040',960,676,N,T,327,76)
put('caixa',459,430,.93,T,F,'caixa-inicial')
texto('valor-inicial','199',960,214,'cento e noventa',J,300,74)
texto('mais-uma','199 + 1',960,214,J,W,410,74)
s('mini',rect(6,6,128,160,7,WHITE)+b(13,13,114,145,7,'#643ea2')+d(69,85,31,GOLD)+arc('M40 89Q1 113 48 105Q152 74 100 75',ROSA,9),140,177)
s('envelope',rect(6,6,130,171,9,CYAN)+d(69,62,32,GOLD)+label('10',71,148,52,NAVY,107),146,186)
for i in range(10):
 k='embrulho-'+str(i)
 put('envelope',778+87*(i%5),414+132*(i//5),.56,R if i==9 else T,W,k,seca=True,mover=[move(at(V,.062*i),919,454,.83,52)])
 put('mini',1257+72*(i%3),404+87*(i//3),.45,J if i==9 else T,R,'solta-'+str(i),seca=True,mover=[move(at('as nove soltas',.37+.047*i),1137,564,.68,43)])
gest(D,J,'apresentar',1.72,alvo='solta-9')
foco('grupo',765,389,466,284,'são dez pacotes',V)
put('caixa',968,430,.93,W,F,'caixa-dois')
texto('duzentos','200',960,214,W,F,300,73,PINK)
gest(D,W,'comemorar',3.01)

def placa(x,y):
 return g(rect(0,0,60,60,3,PINK,2)+arc(''.join(f'M0 {i*6}h60M{i*6} 0v60' for i in range(1,10)),NAVY,1),x,y)
def cubo(x,y):
 return g(ob('M0 0L22 -22H82L60 0Z','#d9ceff',2)+ob('M60 0L82 -22V38L60 60Z','#8561d1',2)+arc(''.join(f'M{i*6} 0l22 -22M60 {i*6}l22 -22M{i*2.2} {-i*2.2}h60v60' for i in range(1,10)),NAVY,1)+placa(0,0),x,y).replace(PINK,VIO)
def tira(x,y):
 return rect(x,y,14,100,3,CYAN,2)+arc(''.join(f'M{x} {y+10*i}h14'for i in range(1,10)),NAVY,1)
def botoes():
 return b(169,31,87,96,26,GOLD)+label('?',213,101,67,NAVY,66)+b(278,31,87,96,26,RED)+arc('M303 81a23 23 0 1 1 10 20M300 65l2 19 17 -5',WHITE,6)+b(388,31,447,96,30,'#00a97c')+arc('M428 76l17 17 36 -40',WHITE,9)+label('Conferir',649,100,60,WHITE,302)
def papel(x,y,w,h):
 return rect(x,y,w,h,26,WHITE,4).replace(NAVY,'#c9d7e7')
def jogo(n):
 a=papel(6,6,988,480)
 for j in range(n):
  i=j+4-n;x=(j+.5)*1000/n
  a+=papel(x-450/n,24,900/n,440)+label(nomes[i],x,71,40,NAVY,192)+b(x-64,88,128,51,22,cores[i])+label(str(10**(3-i)),x,127,43,NAVY,102)
  a+=b(x-38,261,76,72,22,'#1559ee')+label('+',x,317,55,WHITE,55)+label('0',x,382,49,NAVY,65)+papel(x-38,393,76,60)+label('−',x,441,49,'#7698d7',52)
 return a+g(botoes(),0,477)
def toque(k,x,y,t,u):
 add('detetive-dedo',x-52,y-5,1,t,u,k,frente=True,seca=True)
def valor(k,x,v,t,u):
 s(k,b(1,2,86,56,8,WHITE)+label(str(v),44,48,49,NAVY,64)+papel(6,59,76,60)+label('−',44,107,49,BLUE,52),88,124)
 put(k,x-44,521 if k.startswith('mudou') else 551,1,t,u,seca=True)
s('painel',jogo(3),1000,616)
H1=at('uma placa duas',.28);H2=at('duas placas',.32);H3='vai aparecer uma pergunta';H4='toque em conferir e pense';H5='depois de conferir'
put('painel',460,187,1,F,H3,seca=True)
texto('alvo','243',960,57,F,H3,300,78)
shot('painel',1.21,960,463,F,H3,'detalhe')
foco('centena',516,259,220,82,'a placa rosa','toque duas vezes')
foco('por',574,433,105,101,'toque duas vezes','uma placa duas')
s('peca-cem',placa(5,5),70,70)
for i,t in enumerate([H1,H2]):
 put('peca-cem',556+75*i,353,1,t,H3,'placa-'+str(i))
 toque('dedo-primeiro-'+str(i),628,487,dict(t,offset=t['offset']-.26),dict(t,offset=t['offset']+.36))
 valor('mudou-'+str(i),627,i+1,t,H3 if i else H2)
 snd(t,'madeira',.1)
s('barra',tira(5,4),24,110)
s('unidade',rect(4,4,31,31,5,YEL,3),40,40)
for k,x,t in [('barra',960,'a barrinha azul'),('unidade',1293,'o quadradinho amarelo')]:
 foco('indica-'+k,x-90,259,180,83,t,'use o mais')
for i in range(4):
 t=at('a barrinha azul',.44+i*.4)
 put('barra',911+26*i,342,.84,t,H3,'barra-'+str(i))
 valor('mudou-barra-'+str(i),960,i+1,t,at('a barrinha azul',.84+i*.4)if i<3 else H3)
 toque('por-barra-'+str(i),960,484,dict(t,offset=t['offset']-.13),dict(t,offset=t['offset']+.13))
vezes=[at('o quadradinho amarelo',.35+i*.51)for i in range(3)]+['use o mais']
for i,t in enumerate(vezes):
 u=vezes[i+1] if i<3 else 'para tirar'
 put('unidade',1219+40*i,372,.87,t,H3 if i<3 else u,'quadrado-'+str(i))
 valor('mudou-solta-'+str(i),1293,i+1,t,u)
 if i<3:toque('por-um-'+str(i),1293,484,dict(t,offset=t['offset']-.15),dict(t,offset=t['offset']+.18))
valor('mudou-fim',1293,3,'para tirar',H3)
toque('somar',1293,484,'use o mais','para colocar')
toque('tirar',1293,608,'e o menos','quando terminar')
toque('conferir',1070,736,'toque em conferir vai',H3)
def respostas(a,k,t,u):
 s(k,papel(7,7,984,314)+label(a,500,88,50,NAVY,906)+''.join(papel(105+j*274,132,235,128)+label(v,223+j*274,218,62,NAVY,191)for j,v in enumerate(['4','40','400'])),1000,330)
 put(k,460,353,1,t,u)
respostas('Quanto vale o 4 em 243?','pergunta',H3,C)
foco('escolher',537,464,831,174,'toque na resposta',C)
s('ordem',papel(6,6,988,339)+''.join(papel(84+212*i,68,188,211)+label(v,178+212*i,153,61,NAVY,158)+d(178+212*i,220,35,'#d5dfec')for i,v in enumerate(['532','325','523','352']))+g(botoes(),0,352),1000,503)
put('ordem',460,245,1,C,'e pense no',seca=True)
shot('ordem',1.56,960,517,C,'e pense no','detalhe')
for i in [1,3]:
 foco('par-'+str(i),566+i*212,328,58,89,'comece pelas','se empatar')
 foco('decide-'+str(i),610+i*212,328,58,89,'se empatar',H4)
s('primeiro',d(36,36,35,BLUE)+label('1',36,53,48,WHITE,54),72,72)
put('primeiro',814,429,1,'compare as dezenas','e pense no')
toque('menor',851,394,'compare as dezenas',at('compare as dezenas',.4))
for j,(x,o) in enumerate([(1274,2),(1062,3),(638,4)]):
 t=at('compare as dezenas',.51+.44*j)
 k='posicao-'+str(o)
 s(k,d(36,36,35,BLUE)+label(str(o),36,53,48,WHITE,54),72,72)
 put(k,x-36,429,1,t,'e pense no',seca=True)
 toque('ordena-'+str(o),x,394,t,dict(t,offset=t['offset']+.32))
foco('confira',839,617,467,118,H4,'e pense no')
texto('seguinte','399 + 1 = ?',960,462,'e pense no',E,788,82)
s('desafio',jogo(4),1000,616)
put('desafio',460,217,1,E,None,seca=True)
shot('desafio',1.35,960,523,E,None,'detalhe')
s('cubo',cubo(5,26),94,94)
put('cubo',538,365,1,'um milhar três',None)
foco('valor-roxo',492,293,184,86,'o cubo roxo','um milhar três')
valor('milhar',585,1,'um milhar três',None)
for i in range(3):
 put('peca-cem',750+58*i,379,.79,at('três centenas e cinco',i*.17),None,'placa-desafio-'+str(i))
valor('centenas',835,3,'três centenas e cinco',None)
for i in range(5):
 put('unidade',1250+35*i,389,.76,at('cinco unidades',.12*i),None,'solto-desafio-'+str(i))
valor('unidades',1335,5,'cinco unidades',None)
foco('zero',983,242,204,436,Y,H5)
foco('verificar',838,714,467,118,H5,None)
finish('aplicar',[('azul','Comparar a coleção da Debinha.'),('empate','As duas centenas são iguais.'),('oitenta','Oito dezenas valem oitenta.'),('livro','Cada álbum tem cem.'),('mil','A casa que recebe as dez centenas.'),('mil-quarenta','O zero guarda as casas vazias.'),('mais-uma','Uma figurinha fecha um pacote e mais uma caixa.'),('painel','Localizar o mais da centena.'),('ordem','Comparar os números e marcar o menor.'),('desafio','Construir o número com quatro casas.'),('zero','A dezena fica vazia.')])
