"""Brinquedos de encaixe e cenas de casa para a aula 2."""
from aliado_corrida import *
def cavalo():
    c='#B6633B';dark='#663739'
    ears=p('M-64 -38Q-108 -154 -36 -89L-10 -68M64 -38Q108 -154 36 -89L10 -68',c,6,dark)
    ears+=p('M-67 -72L-48 -58L-61 -49ZM67 -72L48 -58L61 -49Z','#FFBF9D')
    face=p('M-67 48Q-63 19 -66 -14Q-81 -95 1 -83Q85 -95 68 -12L65 52Z',c,7,dark)
    face+=p('M-37 -49Q0 -68 38 -49L17 -23L13 35H-11L-13 -17Z','#FFF2C9')
    face+=p('M-67 -56Q-43 -114 24 -87Q54 -81 65 -50Q21 -63 10 -35L4 -56Q-33 -33 -67 -56Z',dark,5,dark)
    for i in [-1,1]:
        face+=e(38*i,-3,8,13,N)+d(38*i-2,-9,3,W)+e(i*50,19,10,6,'#E68A5D')
    face+=e(0,59,81,42,'#F6B086',6,dark)+d(-43,53,7,dark)+d(43,53,7,dark)+ln('M-15 70Q0 87 15 70',dark,5)
    return ears+face
def ficha(big=True):
    w=564 if big else 258
    a=b(2,15,w-5,201,41,'#BB6E35')+b(1,3,w-3,197,42,'#FFEDB6',5,'#D47F39')
    for side in [0,1]:
        x=w/2+(1 if side else -1)*w*.39
        a+=e(x,122,13,23,'#CF7E48')+e(x,115,13,21,'#F6C687')
    a+=g(cavalo(),w/2,111,.94 if big else .74)
    return a
def grade(i,porta):
    c,h,sh,k=('#326ACE','#98D9FF','#16468C','#21529F') if porta else ('#FFC382','#BA6D37','#844625','#CC7F45')
    a=b(4,8,290,157,15,sh)+b(9,7,281,143,11,c,7,k)
    a+=ln('M29 26L272 134M28 132L272 26',h,18)+ln('M30 27H268M30 131H268',h,10)
    a+=ln('M25 21V129M274 21V129',k,9)
    a+=d(150,80,50,W,5,sh)+txt(str(i+1),150,108,79,sh)
    return a
def parque():
    return b(0,0,1440,846,56,'#BFEDBA',7,'#55A59B')+b(86,40,1268,350,38,'#86D29B')+ln('M95 465V42H1345V465','#AC5C36',49)+ln('M88 465V32H1339V465','#F7B46E',29)+ln('M194 281l13 21l14 -32M1110 195l19 21l13 -29M257 670l12 21l9 -24M1140 688l19 21l16 -26','#55AC79',9)+b(120,386,1200,163,20,'#69BC8D')
def preenchido(duplo=False):
    a=parque()
    for gate in [False,True]:
        indices=[i for i in range(4) if (i==1 or (duplo and i==2))==gate]
        def path(q):
            return ''.join(q(120+i*300) for i in indices)
        a+=p(path(lambda x:f'M{x+9} 396h282v141h-282Z'),B if gate else '#FFC382',12,A if gate else '#99542B')
        a+=ln(path(lambda x:f'M{x+28} 411l244 111M{x+27} 522l245 -111'),'#9FD7FF' if gate else '#B76732',16)
    a+=p(''.join(f'M{270+300*i} 410a50 50 0 1 1 -0.1 0Z' for i in range(4)),W,5,N)
    return a+''.join(txt(str(i+1),270+300*i,488,78,N) for i in range(4))
def bancadas():
    mesa=b(0,713,1920,380,0,'#D39466')+b(0,742,1920,225,0,'#F4BD83')+b(0,963,1920,36,10,'#B77450')
    mesa+=ln('M0 904H1920','#DB965A',5)
    return mesa
def detalhe():
    return b(0,0,1920,1080,0,'#39777C')+b(30,42,1860,991,64,'#4D9090')+b(77,80,1766,912,52,'#74AE9B')
def camiseta():
    return p('M-53 -104L-119 -71L-159 -4L-105 25L-82 -10L-89 123H91L84 -11L105 26L164 -6L117 -79L58 -104Q12 -56 -53 -104Z',O,8,N)+ln('M-52 -96Q0 -24 59 -96M-77 99H79','#FFE497',13)+star(0,16,1.18,W)
def meia():
    return p('M-48 -97H44V4Q132 14 110 76Q94 109 24 101Q-46 101 -48 60Z',M,8,N)+ln('M-40 -73H37M-40 -45H37',W,14)+p('M85 24Q51 48 65 93Q104 85 106 61Q109 37 85 24',T)
def chuva():
    a=b(0,0,520,270,30,'#92B9DE',8,N)+p('M5 202Q108 129 255 192Q440 124 515 190L511 259L7 263Z','#5DB48B')
    a+=p('M98 92Q76 48 161 52C178 -16 282 23 288 44Q376 21 403 84V96Z','#507199')
    for x in range(107,413,66):a+=ln(f'M{x} 116l-25 40M{x+21} 173l-21 43','#DCF4FF',9)
    return a+ln('M259 0V267M0 115H518',N,10)
def dialogo():
    a=b(-195,-115,277,141,55,B)+p('M-118 8L-157 69L-52 12Z',B)
    for j in range(3):a+=d(-122+j*61,-44,17,W)
    return a+b(12,4,211,105,49,T)+p('M148 103L185 142L188 100Z',T)+ln('M65 57H172',W,17)
def jogo_mesa():
    a=''
    for i,j,c,n in [(-86,-32,B,3),(77,12,R,2)]:
        a+=g(b(-84,-84,168,168,26,c,7,N)+''.join(d((k-1)*50,(k-1)*50,15,W) for k in [0,2]+([1] if n==3 else [])),i,j,.95,-13 if n==3 else 12)
    return a
def rotulo(key,words,illus):
    art('ideia-'+key,card(words,illus),962,630)
def montar():
    art('bancada',bancadas())
    art('tabuleiro',detalhe())
    art('curral-vazio',parque(),1440,860)
    art('curral-base',preenchido(),1440,860)
    art('curral-pronto',preenchido(True),1440,860)
    for i in range(4):art('madeira-'+str(i),grade(i,i==1),300,170)
    art('porta-2',grade(2,True),300,170)
    for n in [False,True]:art('potro' if not n else 'cavalo',ficha(n),258 if not n else 564,220)
    a=b(1,10,662,706,28,'#BD7B52')+b(0,0,660,700,32,'#FFFCED',6,N)
    a+=b(25,28,610,104,34,A)+txt('Manual',328,100,77,W)+g(preenchido(),34,177,.41)
    a+=ln('M64 614H595',A,9)+d(272,614,29,B)+d(396,614,29,B)
    art('manual',a,672,722)
    art('vago',b(6,7,284,150,16,'none',11,A)+txt('1',148,114,94,A),300,172)
    art('exige',ln('M15 8V36H547V8',N,10)+b(165,6,254,74,29,N)+txt('2 espaços',292,59,55,W),565,90)
    art('vao',bloco('1 espaço',354,A),354,106)
    art('confirmar',d(64,64,61,T,5,W)+ln('M28 63L55 90L99 38',W,15),130,130)
    art('encaixe',b(10,10,285,154,16,'none',12,Y),306,178)
    art('duas-portas',b(9,8,579,152,16,'none',12,Y),601,175)
    art('nova-peca',g(grade(2,True),0,0),300,170)
    art('so-roupa',g(camiseta(),472,295,1.47),962,630)
    art('procurar',panel()+g(camiseta(),286,298,1.12),962,630)
    art('meias',g(meia(),80,158,.95,15)+g(meia(),202,123,1,-9),356,304)
    for name,words,fig in [
        ('memoria',['Memória','de trabalho'],g(camiseta(),386,180,.75)+g(meia(),617,183,.84)),
        ('escutar',['Esperar a vez','de falar'],g(dialogo(),470,174,1.03)),
        ('freio',['Controle','inibitório'],g(controle(),467,155,1.08)),
        ('chuva',['Começou','a chover'],g(chuva(),220,52,.98)),
        ('sala',['Dá pra brincar','aqui dentro'],g(jogo_mesa(),473,195,1.06)),
        ('mudar',['Flexibilidade','cognitiva'],g(grade(1,True),230,115,.81)+g(grade(2,True),472,115,.81)),
        ('pensar',['Funções','executivas'],g(ficha(False),116,93,.82)+g(veiculo(),480,179,1.7)+g(jogo_mesa(),760,191,.64)),
        ('vez',['O que ele teve','que segurar?'],g(txt('?',0,97,277,V),477,165)),
        ('resposta',['A vontade','de falar'],g(dialogo(),475,177,1.07)),
        ('aprender',['Pensar','e aprender'],g(pageIcon(),478,170,.99))]:
        rotulo(name,words,fig)
    art('bancada-mini',bancadas()+g(preenchido(),714,707,.34))
    art('apoio4',panel()+txt('Página 4',478,130,84,N)+g(preenchido(),152,169,.45)+g(ficha(),349,426,.45),962,630)
    art('troca-pista',panel()+txt('Mude a porteira',477,147,80,N)+g(preenchido(),143,185,.47)+g(ficha(),342,449,.47),962,630)
    art('jardim-fechado',g(chuva(),0,0),526,277)
if __name__=='__main__':montar()
