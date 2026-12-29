"""A faixa da feira. Artes da prensa, matrizes, papel e painel dos pedidos."""
import json
import clube_explorador as c
from clube_explorador import (
 DEST, H, B, D, Z, NAVY, BLUE, SKY, MINT, DARK, CREAM, WHITE, GOLD, ORANGE, RED,
 g, d, b, rect, ring, ob, arc, p, label, save, spark, at, act, add, move, snd,
 start, gest, shot, intro,
)
def finish(n,actions):
 c.r['situacoes']=[dict(acao=t,ilustracao=k) for k,t in actions]
 (DEST/f'computacao-explorador-a03-p{n:02}.json').write_text(json.dumps(c.r,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
sun=''.join(c.group(arc('M50 4V12',ORANGE,7),f'rotate({45*i} 50 50)') for i in range(8))
sun+=ring(50,50,28,GOLD,4)+d(40,47,3,NAVY)+d(60,47,3,NAVY)+arc('M44 58 Q50 64 56 58',NAVY,3)
cloud=ob('M20 78 C-3 75 0 43 20 43 C24 15 60 10 69 38 C91 32 105 69 80 78Z',SKY,4)+arc('M30 42Q36 27 51 31',WHITE,6)+d(42,54,3,NAVY)+d(61,54,3,NAVY)+arc('M46 63Q51 68 56 63',NAVY,3)
star=ob('M50 5L64 32L95 37L73 60L78 91L50 76L22 91L27 60L5 37L36 32Z',GOLD,6)
heart=ob('M50 88C20 61 3 51 5 30C9 7 33 4 50 25C64 4 91 7 95 30C99 47 80 64 50 88Z','#ff719a',6)
pairs=[sun+g(cloud,100),cloud+g(sun,100),star+g(heart,100),heart+g(star,100)]
for i,pair in enumerate(pairs):
 save('par-'+str(i),pair,200,100)
 save('selo-'+str(i),rect(9,9,218,121,18,WHITE,7)+g(pair,18,18),236,140)
save('estrela',star,100,100)
stand=rect(24,360,507,64,29,DARK)+rect(47,57,83,332,20,MINT)+rect(423,57,83,332,20,MINT)
stand+=rect(21,15,506,103,32,BLUE)+b(44,25,460,13,6,SKY)
for x in [84,461]:
 stand+=ring(x,69,22,SKY,4)+arc(f'M{x-8} 77l16 -16',NAVY,5)+arc(f'M{x-11} 149v179',DARK,8)
stand+=rect(154,44,238,49,12,NAVY)+''.join(b(171+i*54,53,42,28,6,col) for i,col in enumerate([MINT,SKY,GOLD,RED]))
stand+=rect(14,385,524,136,18,'#ffd388')+rect(44,363,465,134,16,WHITE)+b(42,493,465,9,4,'#bdc9e2')
save('prensa',stand,557,534)
stamp=rect(84,11,82,127,8,SKY)+b(99,11,13,118,6,WHITE)+rect(23,105,208,51,15,ORANGE)+rect(10,149,234,26,8,NAVY)+b(54,114,146,11,5,GOLD)
save('martelo',stamp,257,185)
save('tapete',rect(9,9,1070,234,33,'#fff3c6')+rect(23,24,1042,194,22,WHITE,4),1090,256)
save('folha',rect(9,9,550,238,24,WHITE,4),568,256)
save('carimbinho',ob('M40 102Q69 77 56 50A35 35 0 1 1 117 51Q106 73 134 102Z',RED,6)+rect(13,96,150,42,11,ORANGE)+rect(7,135,161,18,5,NAVY),180,161)
for i in range(4):
 save('conta-'+str(i+1),arc('M12 146 V158Q12 177 30 177H205Q224 177 224 158V146',BLUE,9)+ring(118,221,41,BLUE,4)+label(str(i+1),118,239,54,WHITE),236,269)
save('pergunta',ring(75,75,65,CREAM)+label('?',75,108,95,NAVY),150,150)
save('batidas',rect(6,6,273,108,22,WHITE)+''.join(ring(42+i*64,60,20,GOLD,4) for i in range(4)),290,125)
save('dupla',rect(6,6,151,108,22,WHITE)+ring(50,60,20,GOLD,4)+ring(112,60,20,GOLD,4),168,125)
calc=rect(12,9,176,182,24,DARK)+rect(26,23,148,55,8,CREAM)+label('2 e 3',100,64,44)
for i in range(8):
 calc+=b(26+(i%4)*39,92+(i//4)*44,31,35,8,GOLD if i%4==3 else WHITE)
save('calculadora',calc)
panel=rect(8,8,742,840,35,WHITE,5)+b(26,28,707,285,21,'#e5f2ff')
panel+=label('Pedido',380,82,40,NAVY)+label('Sua tira',380,219,40,NAVY)+rect(64,239,634,53,10,WHITE,3)
for i in range(3):
 panel+=rect(113+i*180,99,160,74,15,WHITE,2)+g(pairs[2],124+180*i,101,.69)
panel+=b(26,330,707,182,21,'#dcfff4')+label('1 · Carimbo',380,380,42,NAVY)
for i in range(2):
 panel+=rect(55+i*340,408,309,80,14,WHITE,3)+g(pairs[i+2],136+340*i,414,.69)
panel+=b(26,536,707,179,21,'#dcfff4')+label('2 · Batidas',380,589,42,NAVY)
for i in range(3):
 panel+=rect(50+i*226,618,207,77,14,WHITE,3)+label(str(i+2),154+226*i,673,49,NAVY)
panel+=rect(50,741,295,83,21,WHITE,4)+label('Ver como',193,798,38,NAVY)
save('pedido',panel,760,860)
save('linha',arc('M10 9H655',GOLD,13),665,20)
save('borda',arc('M9 56V11H50 M185 11H227V56 M9 91V136H50 M185 136H227V91',ORANGE,9),236,149)


# A matriz baixa e imprime o par quando alcança a folha.
def press(key,x,y,s,de,ate,beats):
 add('prensa',x,y,s,de,ate,key)
 m=[]
 for i,beat in enumerate(beats):
  a=at(beat) if isinstance(beat,str) else beat
  def off(t):return {**a,'offset':a['offset']+t}
  m.extend([move(a,x+148*s,y+207*s,.25),move(off(.39),x+148*s,y+106*s,.28)])
  snd(off(.25),'madeira',.21)
  add('par-0',x+178*s,y+381*s,s,off(.26),ate,key+'-prova-'+str(i))
 add('martelo',x+148*s,y+106*s,s,de,ate,key+'-pistao',mover=m)

a='Ela aperta';b1='O robô anda';f='O carimbo da prensa';k='A Debinha fez'
v='conte comigo';w='Quatro pares';x='E se eu mostrar';y='Nada a prensa';z='Para cada máquina'
r=c.r=start([act(H,228,112,1.14),act(B,1681,214,1.01,k,x)])
intro(a)
press('oficina',653,204,1.11,a,b1,['contra o papel'])
gest(H,'um carimbo contra','apresentar',1.52)
press('maquina',971,303,.94,b1,f,['sabe carimbar'])
add('robo',487,391,1.55,b1,f,'robo-movel',mover=[move('anda com setas',608,391,.5,23)])
add('direita',604,156,1.15,'com setas',f)
add('carimbinho',1124,117,1.01,'a prensa não anda',f)
gest(H,'Cada máquina entende','bracos-abertos',1.83)
press('detalhe',977,183,1.05,f,k,['cada batida faz'])
add('selo-0',444,302,1.94,f,k,'molde',pulsar=['um sol'])
shot('molde',1.45,982,458,f,k,'detalhe')
add('tapete',414,253,1,k,x)
for i in range(4):
 px=451+258*i
 add('par-0',px,307,1.19,k,x,'par-'+str(i))
 em=at('sol e nuvem um de cada vez',.32+.96*i,fim=True)
 add('conta-'+str(i+1),px,319,1,em,x,'conta-'+str(i+1),junto=True)
 add('carimbinho',px+65,149,.62,at('A prensa bateu',.39*i),x,'marca-'+str(i))
gest(B,'uma faixa assim','apresentar',1.72,alvo='par-3')
gest(B,at('sol e nuvem um de cada vez',.16,fim=True),'apresentar',3.6,junto=True,alvo='par-3')
gest(H,'Passe o dedo','apresentar',2.45,alvo='par-0')
gest(H,at(w,.42),'comemorar',1.19)
shot('tapete',1.53,960,449,'A prensa bateu',x,'comparacao')
press('parada',968,215,.97,x,None,[])
add('direita',528,320,1.05,'uma seta do robô',z,'seta-solta',mover=[move('para a prensa',761,325,.68),move(at(y,.35),704,629,.49)])
gest(H,'o que acontece','escuta',1.91,junto=True)
add('robo',557,390,1.52,z,None,'robo-volta')
add('direita',640,175,.93,z,None,'seta-certa')
add('carimbinho',1158,83,.78,z,None,'selo-certo')
gest(H,z,'apresentar',1.74)
finish(1,[('oficina','Ver o carimbo descer sobre o papel.'),('molde','Identificar os dois desenhos de um único carimbo.'),('conta-4','Contar por pares com a Debinha.'),('parada','Ver que a prensa não reage ao comando do robô.')])

# Comparar o pedido com o que o carimbo antigo produz.
a='uma vez a cada batida';f='Chegou um pedido novo';t='Já sei';k='Com o mesmo carimbo'
q=at('Com o sol',.22);v='As batidas mudam';w='É como o carimbo';x='Então para fazer'
y=at('Os dois',.24,2);z='Agora é a sua vez';u='Depois das duas tiras'
r=c.r=start([act(H,236,125,1.14),act(D,1551,239,.92,f,z),act(Z,618,541,.75,at(t,-.39),k)])
r['dialogos']=[dict(ator=Z,fala='Já sei: é só bater menos vezes!',tomada='fala-zappy-exp-comp-3')]
r['tratamentoVoz']=dict(sha256='49005d6d27afc7b8d95f740d252523e14236c1bac4e09a7b233e4ad6632278aa',tempos=[[17.23,17.23],[17.50,17.93],[17.57,18.22],[18.3,18.3]])
intro(a)
press('rever-prensa',682,184,1.03,a,f,[at(a,.55)])
add('selo-0',430,260,1.28,f,v,'antigo')
add('folha',819,211,1,f,v,'pedido-menor')
for i in range(2):
 add('par-1',847+262*i,263,1.28,f,v,'quer-'+str(i))
add('borda',834,252,1.08,'começando pela nuvem',t,'realcar')
gest(D,'o Dedé quer','apresentar',1.71,alvo='pedido-menor')
gest(H,'Será Zappy','pensar',1.53)
gest(H,'a faixa vai começar','escuta',2.49,junto=True)
add('folha',817,500,1,q,v,'folha-do-teste')
add('par-0',851,555,1.25,at('Com o sol',.43),v,'resultado-inicial')
snd(at('Com o sol',.56))
shot('folha-do-teste',1.27,969,473,q,v,'comparacao')
for i in range(3):
 for j in range(i+1):
  add('selo-0',619+j*244,158+i*192,.94,at(v,.43*i),w,f'tira-{i}-{j}')
shot('tira-2-0',1.36,960,444,at(v,1.01),w,'comparacao')
add('tapete',410,373,1,w,x,'alvo-estrelas')
marks=[]
for i in range(4):
 px=515+i*248
 em=at('de estrelinha',.75*i)
 marks.extend([move(em,px,317,.23),move(at('de estrelinha',.3+.75*i),px+245*(i<3),194,.39,38)])
 add('estrela',536+i*248,425,1.2,at('de estrelinha',.26+.75*i),x,f'estrela-{i}')
 snd(at('de estrelinha',.26+.75*i),'madeira',.11)
add('carimbinho',515,194,1,w,x,'carimbo-prof',mover=marks)
shot('alvo-estrelas',1.48,960,430,w,x,'detalhe')
add('folha',711,132,1,x,z,'pedido-revisto')
for i in range(2):add('par-1',740+261*i,193,1.26,x,z,'modelo-'+str(i))
add('selo-0',624,509,1.43,x,y,'comparar')
add('batidas',1024,540,1,x,y)
add('pergunta',883,720,1,'o que precisa mudar',y)
gest(H,'o que precisa mudar','e-agora',1.55)
add('selo-1',474,484,1.1,y,z,'novo')
add('dupla',520,690,1,y,z)
add('folha',781,444,1,y,z,'tira-nova')
for i in range(2):
 em=at('duas batidas',.56*i)
 add('par-1',811+i*258,510,1.22,em,z,'feito-'+str(i))
 snd(em)
gest(D,at('duas batidas',.17),'comemorar',1.13)
gest(H,z,'apresentar',1.63)
add('pedido',618,57,.89,z,u,'painel')
add('testar',1000,718,.70,z,u,'botao',pulsar=['Toque em Testar'])
add('linha',659,219,.89,'Veja qual','Escolha o carimbo','ler-pedido')
add('linha',659,505,.89,'Escolha o carimbo','conte os pares','matriz')
add('linha',659,682,.89,'marque as batidas','Toque em Testar','numero')
shot('painel',1.12,960,490,'Estrela ou coração',u,'superior')
add('calculadora',511,251,1.66,u,None,pulsar=['para a calculadora'])
add('robo',1037,244,1.73,u,None,pulsar=['outro para o robô'])
gest(H,u,'e-agora',1.43)
finish(2,[('pedido-menor','Identificar a nuvem no começo do pedido.'),('resultado-inicial','Menos batidas não alteram a ordem.'),('tira-nova','Mudar a matriz e o número de batidas.'),('painel','Escolher um carimbo e contar os pares.'),('calculadora','Confrontar os comandos possíveis para as duas máquinas.')])
