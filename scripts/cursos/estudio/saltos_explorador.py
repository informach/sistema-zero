"""Detetives dos números e das formas. Pousos, padrões e ritmo."""
import json
import re
import clube_explorador as c
from clube_explorador import (
 BASE,H,B,D,Z,NAVY,BLUE,SKY,MINT,DARK,CREAM,WHITE,GOLD,ORANGE,RED,
 g,d,b,rect,ring,ob,arc,p,label,save,spark,at,act,add,move,snd,
 start,gest,shot,intro,cloud,tree,flower,group
)
DEST=BASE/'art/aulas/receitas/matematica-olimpica-explorador'
DEST.mkdir(parents=True,exist_ok=True)
def s(n,a,w=120,h=120):save('detetive-'+n,a,w,h)
def put(n,x,y,k,de,ate,key=None,**opts):add('detetive-'+n,x,y,k,de,ate,key or n,**opts)
def finish(parte,events):
 c.r['situacoes']=[dict(acao=t,ilustracao=k) for k,t in events]
 (DEST/f'video-2-{parte}.json').write_text(json.dumps(c.r,ensure_ascii=False,indent=2)+'\n','utf8')

def inicia(atores):
 c.r=start(atores)
 return c.r

# Sapo e cartões derivados das curvas do próprio jogo.
jogo=(BASE/'packages/member-shell/src/components/activity-library/games/explorador/x1-saltos.tsx').read_text('utf8')
sapo=jogo.split('viewBox="0 0 70 60"',1)[1].split('>',1)[1].split('</svg>',1)[0].replace('strokeWidth','stroke-width').replace('strokeLinecap','stroke-linecap')
s('sapo',sapo,70,60)
for i in range(7):
 y=80+i*55
 s('passo-'+str(i),rect(5,6,132,y,16,'#bbeffc' if i%2 else '#8fbdfe',4)+label(str(i+1),71,65,60,NAVY),142,y+12)
s('pouso',rect(5,6,132,80,16,GOLD,4),142,92)
for i in [1,3,5,7]:s('destaque-'+str(i),rect(5,6,132,79,15,GOLD,4)+label(str(i),71,65,60,NAVY),142,92)
s('pulo',arc('M10 188Q91 -38 272 77',DARK,12)+ob('M240 38L280 81L223 79Z',MINT,3),294,199)
s('ponto',ring(30,30,24,GOLD,5),60,60)
s('aberta',ob('M111 393C94 357 76 333 51 293L15 225C3 199 28 185 48 201L85 241L69 85C66 50 102 48 109 78L126 180L130 38C132 3 172 4 172 40L171 176L194 56C200 22 240 30 235 65L217 190L253 116C268 87 300 102 291 132L259 244C256 312 232 338 222 373L221 404H115Z','#ffc18d',7)+arc('M86 239Q138 251 144 307','#de835e',6),304,416)
T='Ele começa';A='Pula para';B1='depois para';B2='e para o sete';K='Do primeiro número';W='Boa tentativa';P='Um pulo até';U='outro até o cinco';V='outro até o sete';F='É igual aos';Y='Abra a sua';L='Quatro espaços entre'
r=inicia([act(H,223,150,1.12),act(B,1656,209,1.1),act(Z,1088,91,.68,K,F)])
r['dialogos']=[dict(ator=Z,fala='Um, três, cinco, sete: quatro pulos!',tomada='fala-zappy-exp-mat-2',retiming=[[0,0],[.03,.06],[.45,.49],[.61,.62],[.94,1.06],[1.46,1.30],[1.69,1.99],[2.46,2.11],[2.71,2.74],[3.03,3.03],[3.39,3.41],[3.76,3.51],[3.86,3.97],[4.24,4.24]])]
gest(H,'inventou','apresentar',1.54)
gest(B,'sapinho dela','bracos-abertos',1.43)
for i in range(7):
 x=453+i*146;y=721-55*i
 put('passo-'+str(i),x,y,1,at('O sapinho dela',.15*i),F)
 if i%2==0:
  put('destaque-'+str(i+1),x,y,1,[T,at(A,.51),at(B1,.58),at(B2,.55)][i//2],F,'casa-'+str(i),pulsar=[at(u)] if (u:=('o sapo já estava' if i==0 else None)) else [])
put('sapo',447,595,2.17,'O sapinho dela',F,mover=[move(A,739,485,.6,126),move(B1,1031,375,.6,126),move(B2,1323,265,.6,126)])
for t in [A,B1,B2]:snd(at(t,.59),'madeira',.16)
shot('sapo',1.41,954,526,T,K,'detalhe')
gest(H,'quantos pulos','escuta',3.63,junto=True)
gest(B,K,'pensar',2.65,junto=True)
gest(H,W,'apresentar',1.64)
for i,t in enumerate([P,U,V]):
 put('pulo',512+292*i,506-110*i,.83 if i==2 else .95,t,F,'arco-'+str(i),pulsar=[at('números cabem',i*.43)])
shot('arco-0',1.41,954,526,P,F,'detalhe')
put('aberta',713,134,1.58,F,None)
for i,(x,y) in enumerate([(56,184),(117,78),(185,61),(246,102)]):
 put('ponto',693+x*1.58,115+y*1.58,.65,at(L,i*.31),None,'intervalo-'+str(i),junto=True)
gest(B,at(Y,.31),'mao-pare',5.85,junto=True)
gest(H,'conte os espacinhos','escuta',2.61,junto=True)
finish('ideia',[('sapo','O sapo avança dois degraus a cada pulo.'),('casa-0','Distinguir a partida dos pousos.'),('arco-0','Recontar os três saltos.'),('aberta','A criança abre a mão com a Debinha e localiza os quatro espaços.')])

# O bloco de três bandeiras antecipa a sequência das formas.
for i,cor in enumerate([RED,GOLD,BLUE]):
 s('bandeira-'+str(i),ob('M5 5H113V152L59 116L5 152Z',cor,6)+arc('M17 24H101',WHITE,6),118,161)
s('fio',arc('M6 8H1270',NAVY,9),1280,18)
s('bloco',rect(8,8,302,212,31,'#fff4c8',5),320,230)
s('misterio',rect(6,5,111,148,16,WHITE,5)+label('?',61,115,99,BLUE),125,160)
s('reta',arc('M9 22H1280',NAVY,6)+''.join(arc(f'M{24+i*62} 6v32',NAVY,4)+label(str(i),24+i*62,82,37,NAVY,56)for i in range(21)),1294,92)
s('mais-tres',rect(7,7,155,94,22,BLUE)+label('+3',85,79,73,WHITE),170,110)
s('curva',arc('M7 101Q99 -65 193 101',BLUE,9),203,112)
s('fila', ''.join(rect(9+i*165,7,140,124,23,WHITE,4)+label(str(i+1)+'º',79+i*165,43,32,BLUE) for i in range(4)),666,143)
s('saltar', ''.join(rect(10+i*272,148,155,115,16,WHITE)+label(str(1+i*2),88+i*272,238,89,NAVY) for i in range(4))+''.join(g(arc('M5 102Q135 -47 270 102',MINT,11),86+i*272,24) for i in range(3)),1000,280)
s('opcoes',''.join(rect(7+i*163,8,132,99,18,WHITE,4)+label(str(v),73+i*163,84,64,NAVY) for i,v in enumerate([12,14,17])),483,117)
for n in range(1,13):s('digito-'+str(n),label(str(n),53,72,72,NAVY,98),108,89)
figs=re.findall(r"cor: '(#[a-z0-9]+)',\s*d: '([^']+)'",jogo)[:3]
assert len(figs)==3
for i in range(9):
 cor,path=figs[i%3]
 s('figura-fila-'+str(i+1),rect(6,6,111,156,14,WHITE,4)+label(str(i+1),61,52,42,NAVY)+g(ob(path,cor,3),20,61,1.36),124,170)
s('contar-fila',''.join(b(6+i*118,7,103,76,16,GOLD)+label(str(3*(i+1)),58+i*118,67,57,NAVY)for i in range(10)),1180,88)
s('numero-oculto',rect(5,6,111,156,15,BLUE,5)+label('30',60,54,47,WHITE)+label('?',60,141,83,WHITE),124,170)
A='O Dedé está';J='Repare no';P='A fila vai crescer';Q='Qual vai ser';K='Olha onde fica';T='Contando de';W='Então a bandeirinha';V='Agora é a sua';M='O cinco já';Y='Toque no mais';E='Depois nas figuras';F='Que figura fica';G='Conte de três'
r=inicia([act(H,200,144,1.14),act(D,1684,216,1.05,A,V)])
gest(H,'a gente conta','apresentar',1.26)
put('saltar',455,264,1.05,None,A)
put('fio',306,319,1,A,V)
for i in range(12):
 x=321+i*106
 if i%3==0:put('bloco',x-4,297,.99,[J,at(J,.49),K,W][i//3],V,'moldura-'+str(i))
 if i==11:put('misterio',x,328,.84,P,W,'ultima')
 if i<6:quando=at(['vermelha','amarela','azul'][i%3],0,1+i//3)
 elif i<9:quando=at(K,.15*(i-6))
 elif i<11:quando=at(T,.33*(i-9))
 else:quando=W
 put('bandeira-'+str(i%3),x,327,.82,quando,V,'bandeira-festa-'+str(i),**(dict(pulsar=[at(['vermelha','amarela','azul'][i],0,3)]) if i<3 else {}))
 if i%3==2:
  n=i+1
  put('digito-'+str(n),x,553,.9,['no três','no seis','no nove',P][i//3],V,'fim-'+str(n),pulsar=[at('três seis nove doze',.78*(i//3))])
gest(D,Q,'pensar',3.3,junto=True)
shot('fio',1.33,950,439,J,P,'detalhe')
shot('fio',1.33,950,439,K,V,'detalhe')
gest(H,V,'apresentar',1.5)
put('reta',355,605,1,V,'escolha o número',seca=True)
put('fila',531,146,1,V,E)
put('digito-5',565,206,.72,V,E,'primeiro',pulsar=[at(M)])
put('mais-tres',1242,171,1,V,'Quando a fila',pulsar=[at(Y,.43)])
put('sapo',634,529,1.53,V,'escolha o número','no-jogo',mover=[move(at(Y,.62),820,529,.58,129)])
gest(H,'Onde o sapo vai','escuta',3.94,junto=True)
put('curva',681,440,1,at(Y,.62),'escolha o número','um-salto')
put('digito-8',730,206,.72,at(Y,1.24),E,'segundo')
snd(at(Y,1.24),'madeira',.13)
put('dedo',1272,240,.85,at(Y,.31),at(Y,1.29),'toque-mais',junto=True)
L='escolha o número'
s('quarta',label('4º número?',177,76,56,NAVY),360,104)
put('quarta',512,705,.82,L,E,'pergunta-jogo',seca=True)
put('opcoes',822,699,1,L,E,seca=True)
shot('reta',1.31,998,490,at(Y,.35),L,'detalhe')
shot('opcoes',2.16,925,772,L,E,'detalhe')
for i in range(9):
 x=368+i*118
 if i%3==0:put('bloco',x-5,313,1.09,at('toque no primeiro',i*.22),None,'figuras-'+str(i))
 put('figura-fila-'+str(i+1),x,345,.89,E,None,'simbolo-'+str(i),**(dict(pulsar=[at('toque no primeiro',.42*i)])if i<3 else {}))
put('numero-oculto',1512,345,.89,E,None,pulsar=[at('lugar trinta')])
put('contar-fila',407,630,1,G,None)
shot('simbolo-3',1.36,992,487,F,None,'detalhe')
finish('ideia-1',[('saltar','Recordar as quatro casas e os três arcos.'),('bandeira-festa-2','Identificar a cor que fecha cada grupo.'),('ultima','Prever a cor da décima segunda bandeira.'),('no-jogo','Tocar no mais três e acompanhar um salto.'),('numero-oculto','Buscar o primeiro grupo da fila e localizar a pergunta.')])

# Seis contas, dois grupos de três. Uma única trilha de palmas.
s('colar',arc('M16 86Q546 92 1080 86',NAVY,12)+ring(16,84,9,GOLD,5)+ring(1080,84,9,GOLD,5),1100,180)
s('conta-estrela',g(ob(figs[0][1],GOLD,2.75),2,1,2.32)+spark(70,65,.43,CREAM),143,146)
s('conta-bola',ring(72,72,55,'#f368a6',7)+d(57,48,12,'#ffd4ec'),145,145)
s('marca-conta',rect(6,6,498,207,38,CREAM,5),512,222)
s('brilho-conta',spark(22,36,.82)+spark(76,17,.47,ORANGE)+spark(116,42,.75),144,76)
Q='O Dedé tem razão';P='o pedaço que volta';T='Então para achar';G='Bata palmas';K='mais três palmas'
r=inicia([act(H,201,134,1.1),act(B,947,98,1.12),act(D,1677,184,1.1)])
r['dialogos']=[dict(ator=D,fala='O bloco tem duas contas: estrela e bola!',tomada='fala-dede-exp-mat-2')]
r['tratamentoVoz']=dict(sha256='d5bfce2e5916a233e7c30ea3def3c20e3492464a4b8228bc0925ec73a3f7af68',tempos=[[5.46,5.46],[5.89,6.01],[5.92,6.36],[6.37,6.52],[6.9,6.9],[8.95,8.97],[9.33,9.21],[9.63,9.82],[9.66,10.14],[10.33,10.33]])
r['som']['palma']=.46
put('tapete',381,560,1,None,None,'mesa-colar',frente=True)
for i in range(2):put('marca-conta',430+i*529,622,1,at(P,i*.61),None,'pedaco-'+str(i),frente=True)
put('colar',397,641,1,None,None,'fio-colar',frente=True)
for i in range(6):
 x=461+172*i
 toque=at(K,.52+i*.66+(.68 if i>=3 else 0),fim=True)
 comeco=at('estrela',0,i//3+1) if i%3==0 else at('bola',0,i-i//3)
 put('conta-bola' if i%3 else 'conta-estrela',x,657,1,comeco,None,'pecinha-'+str(i),frente=True,junto=True,pulsar=([at('três estrela',.59+i*.7)] if i<3 else [])+[toque])
 put('brilho-conta',x,581,1,at(K,toque['offset']-.13,fim=True),at(K,toque['offset']+.42,fim=True),'brilho-'+str(i),frente=True,junto=True)
 r['gestos'].append(dict(ator=B,em=toque,pose='palma',junto=True))
gest(H,.38,'apresentar',1.87)
gest(H,Q,'escuta',3.4,junto=True)
gest(B,at(Q,.5),'pensar',2.89,junto=True)
gest(D,T,'cara-curiosa',1.49)
shot('fio-colar',1.55,960,690,P,T,'detalhe')
gest(H,G,'apresentar',1.7)
r['camera'].append(dict(alvo=B,plano='conjunto',zoom=1.24,centroX=952,centroY=466,entradaS=.35,saidaS=.23,de='Uma palma para',ate=at('Cada grupo',.37),compor=[dict(ids=[H,D],ocultar=True,firme=True)]))
gest(D,at('Cada grupo',.4),'bracos-abertos',1.75)
finish('conferir',[('fio-colar','Montar o colar da Debinha diante do Dedé.'),('pecinha-0','Ouvir o palpite sem entregar o resultado.'),('pedaco-0','Cada pedaço inclui uma estrela e duas bolas.'),('brilho-0','Marcar uma conta em cada palma da Debinha.')])
