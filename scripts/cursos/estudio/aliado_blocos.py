"""Aula 4 dos responsáveis. Receitas do EdiSVG para a corrida e a cozinha."""
from aliado_conversa import *

def fonte():
    ed.text=(root/'docs/aulas-interativas-tecnico/recursos'/course/'aulas-4-5.txt').read_text('utf8').splitlines()

def placa(id,frase,larg,co=N):
    art(id,bloco(frase,larg,co),larg,106)
def bloco_encaixe(frase,larg,co,entrada=True,saida=True):
    a=b(2,8,larg-4,109,25,co,4,N)
    if entrada:a+=p('M-1 42H17Q56 63 17 86H-1',N)
    if saida:a+=p(f'M{larg-8} 44h21q34 19 0 40h-21Z',co)
    return a+txt(frase,larg/2+4,85,67,W,0,larg-95)
def guarda():
    return ln('M0 -144V94Q0 151 45 136Q62 130 61 99',N,18)+p('M-156 -12Q-157 -109 0 -124Q140 -111 156 -12Q135 -37 85 -12Q41 -41 0 -12Q-41 -41 -85 -12Q-123 -36 -156 -12Z',R,8,N)+p('M-85 -12Q-80 -91 0 -124Q77 -91 85 -12Q41 -41 0 -12Q-41 -41 -85 -12Z',Y,8,N)
def dobra():
    return ln('M0 136V-108Q-2 -154 37 -151Q72 -150 71 -112',N,17)+p('M-44 -73L-11 121Q0 138 11 121L42 -73Z',R,8,N)+p('M-21 -75L0 117L21 -75Z',Y,5,N)+b(-37,-3,74,23,11,B,7,N)
def barreira(abriu=False):
    a=b(8,-21,295,42,14,W,7,N)
    a+=''.join(p(f'M{x} -18h29l-23 36h-29Z',R) for x in range(53,296,58))
    return g(a,0,0,1,-66 if abriu else 0)+b(-22,-19,44,119,7,Y,7,N)+d(0,0,33,N)+d(0,0,18,Y)
def circuito4(longe=False):
    fundo=b(0,0,1920,1080,0,'#D5F1FF')+d(39,2,407,'#B5E4F8')+d(1920,1000,460,'#B5E4F8')
    a=fundo+b(94,244,1732,683,57,'#67AD93')+b(94,219,1732,682,57,'#A8E5BA')
    for x,y,z in [(166,306,2.4),(1731,352,2.36),(164,798,2.3),(1710,794,2.32)]:
        a+=arvore(x,y,z)
    for x,y in [(347,300),(339,771),(714,326),(787,394),(1421,744),(1578,393),(880,760),(1666,700)]:
        a+=star(x,y,.55,W)+star(x+21,y+6,.32,Y)
    a+=g(caminho(curvas(),'#4B607D',N,34)+chegada(),189,122,3.38)
    a+=g(caminho('M55 129C85 129 78 200 121 200S160 129 190 129' if longe else 'M55 129C85 129 78 174 121 174S160 129 190 129','#4B607D',N,32),189,122,3.38)
    a+=ln('M820 558H1567',N,128)+ln('M820 558H1567','#4B607D',110)+ln('M830 558H883M944 558H980M1411 558H1453M1498 558H1550',W,8)
    a+=b(1090,679,265,82,41,N)+txt('Túnel',1222,739,64,W)+txt('Largada',350,432,63,N)
    a+=ln('M1552 410V289',N,11)+p('M1556 292H1678L1651 330L1678 368H1556Z',R,7,N)
    return a

def carro_jogo():
    return p('M-47 -37H-20V37H-47ZM23 -37H50V37H23Z',N)+b(-59,-32,117,64,20,Y,4,N)+p('M-27 -24L11 -24Q35 0 11 24H-27Z',N)+p('M10 -20Q29 0 10 20L5 16V-16Z','#98E0EF')+b(-39,-22,42,44,8,Y,3,N)+b(-32,-16,26,32,8,W)+b(-27,-12,9,24,4,Y)+b(-62,-31,10,62,4,'#D6851A',3,N)
def carrinho(a,t,x=304,y=558,moves=None):
    piece('carro-jogo',x-60,y-36,a,t,.91,mover=moves or [])
    layer('teto-tunel',a,t)
def garagem():
    lado('guarda-perto',['Na hora de sair'],dobra(),.86)
    lado('chuva-janela',['Tá chovendo?'],g(chuva(),-245,-125,.95))
    lado('chove-levar',['Levo o','guarda-chuva'],guarda())
    lado('seco-deixar',['Deixo em casa'],g(casinha(),-89,-5,.88)+g(dobra(),135,0,.82))
    lado('condicao-clima',['Uma condição'],g(chuva(),-237,-128,.92))
    art('pares-blocos',panel()+g(bloco_encaixe('Quando',366,A,False),117,123)+g(bloco_encaixe('Fazer',334,T,True,False),482,123)+txt('Blocos de',471,393,90)+txt('instruções',471,487,90),962,630)
    art('cancela-ideia',panel()+g(barreira(),334,167,.99)+txt('Quem abre',465,398,87)+txt('a cancela?',465,493,87),962,630)
    art('chave-prova',panel()+g(chave(),473,171,2.16)+txt('Testar dos',469,393,90)+txt('dois jeitos',469,493,90),962,630)
    art('jogo-perto',circuito4())
    art('desvio-longo',b(272,616,544,279,3,'#A8E5BA')+g(caminho('M55 129C85 129 78 200 121 200S160 129 190 129','#4B607D',N,32),189,122,3.38))
    room=b(0,0,1920,1080,0,'#FFE7C6')+b(68,63,526,550,25,'#CAF1FF',24,W)+ln('M330 65V615M67 300H590',W,24)
    room+=b(745,110,206,208,16,W,14,'#C78461')+d(825,188,47,Y)+p('M765 282L821 223L871 264L905 220L933 282Z',M)
    room+=b(790,495,1170,600,114,'#356993')+b(808,505,1170,449,93,'#5D96C4')+b(724,768,183,350,76,'#4884AF')
    for xx,co in [(955,'#F9B354'),(1770,'#8ADCCD')]:room+=g(b(-131,-137,262,274,45,co)+ln('M-115 -82L80 115M-44 -122L121 43',W,12),xx,761,1,12 if xx>1000 else -13)
    art('sala-jogo',room)
    art('carro-jogo',g(carro_jogo(),66,40),132,80)
    art('chave-solta',g(chave(),86,49,1),174,102)
    for nome,frase,c,l,esq,dir in [('chegou','Ao chegar',A,442,False,True),('se','Se tiver a chave',V,585,True,True),('abrir','Abrir a cancela',T,574,True,False)]:
        art('comando-'+nome,bloco_encaixe(frase,l,c,esq,dir),l+40,124)
    for k,msg,w,co in [('primeiro-teste','Primeira tentativa',715,N),('jogo-chave','Com a chave',503,T),('jogo-vazio','Sem a chave',490,N),('jogo-fechado','Fechada',376,N),('pode-entrar','Abriu!',301,T),('jogo-empacado','E se emperrasse?',712,V),('local-chave','Chave mais longe',681,N),('ponto-chave','A chave',336,N),('largada-igual','Mesmo carro e velocidade',998,N),('nova-rota','Qual caminho você escolheria?',1167,N)]:
        placa(k,msg,w,co)
    for pegou,abriu,key in [(False,False,'nao'),(True,True,'sim'),(True,False,'travada')]:
        a=panel()+g(barreira(abriu),442,215,.69)+g(carro_jogo(),254,213,1.48)
        if pegou:a+=g(chave(),235,105,.84)
        a+=txt('Com a chave' if pegou else 'Sem a chave',469,405,81)
        a+=txt('Abriu' if abriu else 'Fechada',469,513,92,T if abriu else N)
        art('testou-'+key,a,962,630)
    lado('lembrar-regra',['Memória de','trabalho'],g(chave(),0,-11,2.39))
    lado('tempo-atalho',['Compensa buscar','a chave?'],g(clock(),-83,0,.93)+g(chave(),133,54,1.06))
    lado('mudar-uma',['E se mudar só','uma coisa?'],g(chave(),0,7,1.75)+star(202,-48,1.35,O))
    lado('outra-missao',['E na cozinha?'],g(esponja(),0,0,1.53))
    lado('programar',['Programar'],g(bloco_encaixe('Instrução',451,T,False,False),-228,-47))
    modo=b(112,236,737,122,51,'#D7E9FB')
    for i,t in enumerate(['Perto','No meio','Longe']):
        if i==1:modo+=b(345,243,273,107,49,A)
        modo+=txt(t,[235,483,729][i],318,60,W if i==1 else N)
    art('pratica-pista',panel()+txt('Pista do Dedé',474,171,81)+modo+txt('Teste os dois',477,465,77)+txt('caminhos',477,545,77),962,630)
    for i in [2,3,4,5]:
        a=b(0,0,1920,1080,0,'#E1F5FF')+d(1861,85,552,'#C1E8F8')+d(40,1025,441,'#BBE6F9')
        a+=txt('Onde está a chave?',960,179,96)
        a+=g(bloco('Perto' if i<3 else 'Mais longe',573,N),675,232)
        for j,(rota,cron) in enumerate([('Pela curva','8 s'),('Pelo túnel',['','7 s','7 s','7 s + 2 s','9 s','9 s'][i])]):
            x=161+j*825
            vencedor=(i==2 and j==1) or (i==5 and j==0)
            a+=b(x,399,768,456,48,W,10,T if vencedor else '#AECDE6')
            if j:
                a+=g(chave(),x+135,509,1.16)
            else:
                a+=g(caminho('M0 54C71 54 56 0 98 0S127 54 185 54',B,N,22),x+44,483,.91)
            a+=txt(rota,x+463,543,76,N)
            a+=txt(cron or '?',x+387,742,147,T if vencedor else N,0,647)
            if vencedor:a+=g(bloco('Mais rápido',451,T),x+160,791,.99)
        art('placar-'+str(i),a)

def esponja():
    return g(b(-124,-55,248,134,28,T,7,N)+b(-124,-81,248,124,24,Y,7,N)+''.join(d(x,y,r,'#E8902C') for x,y,r in [(-90,-17,14),(-31,10,12),(25,-22,17),(93,8,8),(-32,-50,8),(84,-53,10)])+d(86,-80,26,W,6,N)+d(39,-93,15,L,5,N)+d(113,-126,13,W,6,N),0,17,1,-8)
def rule(a,t,cond=False):
    off=159 if cond else 452
    if cond:piece('comando-se',off+442,76,a,t)
    piece('comando-abrir',off+442+(585 if cond else 0),76,a,t)
    piece('comando-chegou',off,76,a,t)
def pista(a,t,longe=False,chave_fim=None):
    if longe:layer('desvio-longo',a,t)
    piece('chave-solta',511,749 if longe else 660,a,chave_fim or t)
def cancela(a,t,ref=None,start=0):
    steps=[]
    if ref:
        for k in range(1,7):
            ang=radians(k*15)
            steps.append(move(at(ref,start+(k-1)*.09),1035-191*cos(ang)-190*sin(ang),458+191*sin(ang)-190*cos(ang),.09,graus=-k*15))
        fx(at(ref,start+.55),'clique',.098)
    piece('cancela-a3',844,268,a,t,mover=steps,bordaLivre=True)
def mudar_curva(a,t):
    rota=[move(at(19,-1.28),793,521,1.0)]
    for j in range(1,21):
        x,y,angulo=pos(j/10,0,oy=122,car=.91)
        rota.append(move(at(19,-.22+(j-1)*.073),x,y,.072,graus=angulo))
    rota.append(move(at(19,1.27),1590,522,.44,graus=0))
    carrinho(a,t,moves=rota)


def blocos():
    garagem()
    start(8)
    t=at(4,-.09)
    cap(6,'Quem levanta a cancela?',g(barreira(),-150,-14),A,t)
    abrir=at(6,-.14)
    pai=at('Escuta a primeira',-.04)
    demo=at(10,-.34)
    novo=at(14,-2.57)
    volta=at(14,-.05)
    olhar=at(17,-.42)
    pista2=at('O Dedé marcou',-.09)
    q=at(20,-.39); z=at(22,-.33)
    actor(H,present(None,abrir),present(olhar,pista2),present(at(25,-.23),at(26,1.19,True)))
    actor(J,present(pai,demo,452,53,2.35),present(volta,olhar,452,53,2.35),present(q,z,452,53,2.35))
    actor(D,present(pai,demo,1339,207,2.1),present(volta,olhar,1339,207,2.1),present(q,z,1339,207,2.1))
    # Reutilizar o fundo da pista. Sala e estúdio cobrem o tabuleiro nos diálogos.
    layer('jogo-perto',abrir,olhar,False)
    layer('jogo-perto',pista2,at('O caminho da curva',-.14),False)
    layer('sala-jogo',pai,demo,False)
    layer('sala-jogo',volta,olhar,False)
    layer('sala-jogo',q,z,False)
    for a,b1 in [(pai,demo),(volta,olhar),(q,z)]:
        layer('manta',a,b1);layer('no-sofa',a,b1)
    t1=at('Quando a pista',-.09); t2=at('É aí que entra',-.07)
    via(t,t1);layer('chave-no-mapa',t,t1);carrinho(t,t1,928,558)
    piece('seta-desvio',329,516,t,t1,.89)
    levanta(t,t1,4,1.55)
    quadro('cancela-ideia',t1,t2)
    quadro('pares-blocos',t2,at('E você consegue',-.13))
    perto(at('E você consegue',-.13),at(5,-.13))
    gest(H,'quem faz isso','cara-curiosa',1.61)
    gest(H,'encaixando blocos','apresentar',1.74)
    gest(H,'mesmo sem saber','cara-feliz',1.47)
    a=at(5,-.13)
    for key,fim in [('guarda-perto','Antes de sair'),('chuva-janela','Então você leva'),('chove-levar','Se não tá'),('seco-deixar','Pra decidir')]:
        quadro(key,a,at(fim,-.04));a=at(fim,-.04)
    perto(a,at('Isso é uma condição',-.11))
    quadro('condicao-clima',at('Isso é uma condição',-.11),abrir)
    gest(H,'Tá chovendo','cara-curiosa',1.13);gest(H,'você conferiu','pensar',1.91)
    pista(abrir,pai);carrinho(abrir,pai);cancela(abrir,pai)
    piece('ponto-chave',444,794,at('E a chave continua',.22),pai)
    piece('primeiro-teste',563,91,pai,demo)
    gest(D,at(8,.18),'cara-feliz',1.23)
    gest(J,at(9,.06),'cara-feliz',1.73)
    # Primeiro teste sem verificar a chave. A resposta só aparece depois da pausa.
    pista(demo,novo);rule(demo,novo)
    carrinho(demo,novo,moves=trajeto('por onde o pai',-.05,[(939,558,2.59,0)])+trajeto(12,.96,[(1460,558,1.17,0)]))
    cancela(demo,novo,12,.33)
    piece('jogo-vazio',823,770,at('na entrada sem',.14),at(12,.39))
    piece('pode-entrar',834,777,at(12,.55),at(12,4.86),pop=True)
    cap(7,'E se ele vier sem chave?',g(chave(),0,12,2.55),V,volta,novo)
    gest(D,at(14,.12),'cara-surpresa',1.12)
    a=at('Só abre se',-.12)
    k=at(16,.22)
    layer('jogo-perto',a,olhar)
    pista(a,olhar,chave_fim=k)
    piece('comando-abrir',1186,76,a,olhar)
    piece('comando-se',601,76,at('se o carro tiver',-.21),olhar,pop=True)
    piece('comando-chegou',159,76,a,olhar)
    fx(at('se o carro tiver',.12),'clique',.09)
    sem=trajeto(15,.01,[(940,558,1.57,0)])+trajeto(15,2.95,[(304,558,.87,0)])
    carrinho(a,olhar,moves=sem+pela_chave(16,-.63)+trajeto(16,2.14,[(1495,558,.98,0)]))
    cancela(a,olhar,16,1.51)
    piece('jogo-fechado',843,781,at(15,1.73),at(15,3.10))
    piece('com-chave',835,782,k,olhar,pop=True)
    quadro('chave-prova',olhar,at('Imagina se a cancela',-.05))
    quadro('testou-nao',at('Imagina se a cancela',-.05),at('Aí ele voltava',-.06))
    quadro('testou-travada',at('Aí ele voltava',-.06),at('Por isso é tão',-.07))
    piece('jogo-empacado',978,119,at('Imagina se a cancela',-.05),at('Por isso é tão',-.07))
    quadro('testou-sim',at('Por isso é tão',-.07),at('Pra conferir os dois',-.07))
    quadro('lembrar-regra',at('Pra conferir os dois',-.07),at(18,-.10))
    gest(H,at(17,.1),'cara-curiosa',1.9)
    gest(H,'Até aí ia parecer','pensar',1.6)
    gest(H,'Por isso é tão','apresentar',1.88)
    gest(H,'Olha a memória','cara-feliz',1.71)
    perto(at(18,-.1),at('Será que compensa',-.06))
    quadro('tempo-atalho',at('Será que compensa',-.06),pista2,True)
    gest(H,'Será que compensa','cara-curiosa',1.72)
    # Percursos resumidos. Só o placar compara os tempos do jogo.
    tunnel=at(19,2.07)
    placa1=at(19,5.31)
    pista(pista2,tunnel);mudar_curva(pista2,tunnel);cancela(pista2,tunnel)
    piece('largada-igual',475,87,pista2,at(19,-.13))
    placa('volta-curva','Curva   8 s',447,A)
    placa('volta-tunel','Túnel   7 s',447,T)
    piece('volta-curva',389,87,at(19,.68),placa1)
    pista(tunnel,placa1,chave_fim=at(19,2.99))
    carrinho(tunnel,placa1,moves=pela_chave(19,2.13)+trajeto(19,4.42,[(1640,558,.76,0)]))
    cancela(tunnel,placa1,19,3.86)
    piece('volta-tunel',1039,87,at(19,4.37),placa1)
    layer('placar-2',placa1,q)
    gest(J,at(20,.12),'cara-curiosa',1.52)
    gest(D,at(21,.11),'cara-feliz',1.56)
    l=at(22,.54)
    pista(z,l);carrinho(z,l);cancela(z,l)
    pista(l,at('O caminho da curva',-.14),True)
    carrinho(l,at('O caminho da curva',-.14));cancela(l,at('O caminho da curva',-.14))
    piece('local-chave',611,78,l,at('O caminho da curva',-.14))
    layer('placar-3',at('O caminho da curva',-.14),at('buscar a chave nove',.59))
    layer('placar-4',at('buscar a chave nove',.59),at('A curva leva oito',-.05))
    layer('placar-5',at('A curva leva oito',-.05),at(25,-.23))
    perto(at(25,-.23),at('E se a gente mudar',-.09))
    quadro('mudar-uma',at('E se a gente mudar',-.09),at('Quer testar na corrida',-.08))
    quadro('pratica-pista',at('Quer testar na corrida',-.08),at(26,-.12))
    gest(H,'experimenta perguntar','apresentar',1.51)
    gest(H,'o que você acha','cara-curiosa',1.22)
    gest(H,'abra a Pista','apresentar',2.32)
    quadro('programar',at(26,-.12),at('Quer sentir como',-.06))
    quadro('outra-missao',at('Quer sentir como',-.06),None)
    gest(H,'Isso é programar','cara-feliz',1.4)
    gest(H,'até na cozinha','cara-curiosa',1.14)
    save()


def robo():
    return ln('M0 -40V-95',N,15)+d(0,-103,21,R,7,N)+b(-107,-65,214,156,46,'#76C4FB',8,N)+b(-93,-55,186,135,40,N)+d(-43,0,23,W)+d(43,0,23,W)+ln('M-21 48H21',Y,13)
def pia():
    return (ln('M45 0V-60Q45 -132 -20 -111Q-53 -98 -53 -64',N,34)+ln('M45 0V-60Q45 -132 -20 -111Q-53 -98 -53 -64','#7AB9CE',19)
      +b(-79,-74,52,25,11,L,7,N)+ln('M45 -44H82V-66',N,12)+b(62,-73,41,20,7,R,6,N)
      +p('M-120 -8H120L95 70Q91 94 66 94H-66Q-91 94 -95 70Z','#77B3C7',8,N)+p('M-113 -5H104L76 55Q71 69 49 69H-90Z',L)+b(-132,-25,264,44,18,W,8,N)
      +d(2,-37,20,W,7,N)+d(-11,-74,9,W,5,N))
def seta4(cor=A,rot=0):
    return b(-80,-73,160,160,30,N)+b(-80,-80,160,160,30,cor,7,N)+g(ln('M-43 0H39M4 -36L42 0L4 36',N if cor==Y else W,20),0,0,1,rot)
def piso4(i):
    return (b(2,17,298,368,36,'#87BDCB')+b(2,2,298,368,36,W,5,N)+b(20,20,262,243,30,'#E2F5F6')+
        d(151,310,45,N)+txt(str(i),151,337,80,W))
def toalha():
    a=b(0,0,1920,1080,0,L)
    for x in range(-60,1920,250):a+=b(x,0,123,1080,0,'#C6E7FA')
    for y in range(-70,1080,250):a+=b(0,y,1920,121,0,'#D1ECF8')
    return a+b(79,57,1762,958,68,'#97C5D9')+b(79,44,1762,954,68,'#FFF2D7',7,N)
def pecas_cozinha():
    art('toalha',toalha())
    for i in range(1,6):art('piso-'+str(i),piso4(i),306,390)
    for id,des in [('pia',pia()),('robo',robo()),('espuma',esponja())]:art('brinca-'+id,g(des,150,140),300,270)
    for ang,dir in [(0,'dir'),(-90,'cima'),(90,'baixo'),(180,'esq')]:
        for suf,co in [('',A),('-acesa',Y),('-bateu','#AD362C'),('-feita',T)]:
            art('seta-'+dir+suf,g(seta4(co,ang),88,88),176,180)
    for key,fr,lar,co in [('anda-um','Uma seta, uma casa',915,A),('onde-para','Onde ele vai parar?',893,N),('quantas-setas','Quantas setas até a pia?',1114,N),('robot-pia','Até a pia',474,T),('robot-faltou','Faltou um passo!',773,V),('robot-conta','Conte as mudanças de casa',1211,A),('robot-total','Cinco casas, quatro passos',1254,T)]:
        placa(key,fr,lar,co)

def azulejos(a,t,quinto=None,frente=False):
    layer('toalha',a,t,frente)
    for i in range(4):piece('piso-'+str(i+1),153+i*328,274,a,t,front=frente)
    if quinto is not None:piece('piso-5',1465,274,quinto,t,front=frente,pop=quinto!=a)
def na_mesa(a,t):
    layer('sala',a,t,False)
    layer('bancada',a,t)

def passo():
    pecas_cozinha()
    start(9)
    a=at(29,-.07); t=at(31,-.18)
    r=at(35,-.17); s=at(36,-.14)
    cap(8,'O robô da cozinha',robo(),T,a)
    actor(J,present(a,t,488,60,2.21),present(r,s,488,60,2.21))
    actor(E,present(a,t,1382,116,2.06),present(r,s,1382,116,2.06))
    actor(H,present(t,r),present(s,at(37,5.27,True)))
    na_mesa(a,t);na_mesa(r,s)
    for de,fim in [(a,t),(r,s)]:
        piece('brinca-espuma',1189,721,de,fim,.79)
        piece('brinca-robo',444,723,de,fim,.75)
    gest(J,at(29,.08),'cara-curiosa',1.83)
    gest(E,at(30,.1),'cara-feliz',1.39)
    gest(J,at(30,.47),'cara-surpresa',.98)
    gest(E,at(35,.26),'cara-feliz',2.43)
    gest(J,at(35,1.33),'cara-surpresa',1.56)
    lado('a-pia',['A pia de brinquedo'],pia(),1.21)
    quadro('a-pia',t,at('Olha o tabuleiro',-.18))
    gest(H,'Pra sorte','cara-feliz',2.21)
    c=at('Olha o tabuleiro',-.18)
    azulejos(c,r,frente=True)
    piece('robot-pia',723,108,c,at(32,-.15))
    piece('brinca-pia',1148,290,c,r,.96)
    piece('brinca-robo',164,292,c,r,.94,mover=[move(at(34,5.67),492,292,.71,99),move(at(34,7.88),820,292,.66,99)])
    piece('anda-um',503,108,at(32,-.15),at(33,-.11))
    piece('onde-para',514,108,at(33,-.11),at(34,.35))
    piece('anda-um',503,108,at(34,.35),at(34,9.92))
    piece('robot-faltou',574,108,at(34,9.92),r,pop=True)
    for i,ts in enumerate([5.15,7.43]):
        x=756+i*224
        piece('seta-dir',x,737,at(32,4.84+i*.62),at(34,ts),pop=True)
        piece('seta-dir-acesa',x,737,at(34,ts),at(34,ts+1.37))
        piece('seta-dir-feita',x,737,at(34,ts+1.37),r)
        fx(at(34,ts+1.21),'clique',.098)
    azulejos(s,None,at(36,3.63),True)
    piece('brinca-robo',820,292,s,None,.94,mover=[move(at(36,.66),164,292,.96,101)])
    piece('brinca-pia',1148,290,s,None,.96,mover=[move(at(36,5.14),1476,290,.89,103)])
    piece('robot-pia',723,108,s,at(37,-.08))
    piece('quantas-setas',403,108,at(37,-.08),None)
    fx(at(36,4.09),'tecido',.1)
    save()


def copo4():
    return (p('M-84 -104H84L60 111H-60Z',W,10,N)+p('M-67 -33Q-36 -54 0 -32T67 -38L52 100H-52Z','#4CBDDD')+
        d(-26,8,13,L)+d(21,50,18,L)+ln('M-60 -72L-58 -55',L,9))
def caixa4():
    return (b(-111,-103,222,206,23,'#BC642E',9,N)+b(-91,-82,182,164,8,'#A74D26',6,'#783818')
        +ln('M-84 -76L84 76M-84 76L84 -76','#FBBB68',29)
        +''.join(d(x,y,7,'#743811') for x in (-83,83) for y in (-75,75)))
def grade4():
    return (b(-527,-272,1054,565,42,'#89B5B8')+b(-527,-284,1054,565,42,W,7,N)
        +''.join(b(x-164,y-127,328,254,24,'#C8EAE8') for x in [-343,0,343] for y in [-135,135])
        +g(caixa4(),0,135,.91)+g(copo4(),385,135,.75))

def pratica_cozinha():
    pecas_cozinha()
    lado('planejou-pia',['Onde vai parar?'],g(robo(),-244,13,.95)+g(seta4(),0,11,.9)+g(pia(),243,12,.94))
    lado('comparou-pia',['Onde parou?'],g(robo(),-99,26,.8)+g(pia(),95,26,.77)+star(0,-90))
    lado('pista-de-pai',['Até onde deu certo?'],g(robo(),0,10,1.13)+star(-177,-51,1.14)+star(163,52,.74,T))
    lado('ver-o-robo',['O robô da cozinha'],g(grade4(),0,0,.5)+g(robo(),-171,67,.385))
    lado('folha-seis',['Apostila','Página 6'],b(-126,-140,252,290,13,W,8,A)+g(grade4(),0,11,.202)+g(robo(),-69,39,.15)+ln('M-91 -93H-26',A,11)+ln('M-89 115H89',B,9))
    placa('abrir-desafio','Ver o caminho do Dedé',865,A)
    placa('rodar-um','Um passo',488,T)
    art('robo-copo',toalha()+g(grade4(),960,455))
    for id,m,w,c in [('missao-copo','Chegue até o copo',827,A),('missao-borda','Bateu na borda',730,V),('missao-pista','Que pergunta você faria?',1156,N),('missao-feita','Chegou!',651,T),('missao-teste','Vamos testar?',651,A)]:
        placa(id,m,w,c)
    art('impacto',ln('M77 72L21 24M62 123H12M77 178L21 219','#AD362C',17),95,241)
    art('parabens',star(58,159,1.28)+star(79,49,.75,T)+star(16,92,.46,V),111,207)
def olhar():
    pratica_cozinha()
    start(10)
    a=at(41,-.15);fim=at(44,-2.38)
    e=at(44,-.08);m=at(46,-2.45);p1=at(46,-.09)
    antes=at(48,-.2);i=at(49,.25);j=at(50,1.33);c=at(51,-.17)
    actor(E,present(a,fim,1382,116,2.06))
    actor(J,present(a,fim,488,60,2.21),present(antes,j,488,60,2.21))
    actor(D,present(antes,c,1353,122,2.11))
    actor(H,present(None,a),present(e,m),present(p1,antes),present(c,at(53,2.4,True)))
    # A câmera retoma o mesmo tabuleiro. As setas só entram quando Helena conta.
    azulejos(None,a,frente=True)
    piece('piso-5',1465,274,None,a)
    piece('quantas-setas',403,108,None,at(40,.83))
    piece('robot-conta',354,108,at(40,.83),at(40,10.42))
    piece('robot-total',333,108,at(40,10.42),a)
    contagem=[5.37,6.41,7.61,8.67]
    piece('brinca-pia',1476,290,None,at(40,8.06),.96)
    piece('brinca-pia',1530,345,at(40,8.06),a,.61,mover=[move(at(40,8.08),1595,345,.36)])
    saltos=[]
    for k,h in enumerate(contagem):
        x=550+k*216
        piece('seta-dir-acesa',x,738,at(40,h-.16),at(40,h+.63),pop=True)
        piece('seta-dir-feita',x,738,at(40,h+.63),a)
        saltos.append(move(at(40,h-.09),164+(k+1)*328 if k<3 else 1459,292 if k<3 else 337,.58,86))
        fx(at(40,h+.5),'clique',.084)
    piece('brinca-robo',164,292,None,at(40,8.22),.94,mover=saltos[:3])
    piece('brinca-robo',1195,337,at(40,8.22),a,.61,mover=saltos[3:])
    na_mesa(a,fim)
    piece('brinca-robo',444,723,a,fim,.75)
    piece('brinca-espuma',1189,721,a,fim,.79,mover=[move(at(42,.84),706,721,.89,16)])
    gest(J,at(41,.5),'cara-curiosa',1.47)
    gest(E,at(42,.07),'cara-feliz',1.87);gest(J,at(42,.74),'cara-surpresa',1.26)
    cap(9,'O plano e o resultado',g(seta4(),0,0,1.42),A,e,fim)
    quadro('planejou-pia',e,at('Quando o pai andou',-.12))
    quadro('comparou-pia',at('Quando o pai andou',-.12),at('E se sair diferente',-.06))
    gest(H,'ela precisou imaginar','pensar',1.81)
    gest(H,'Isso é planejar','apresentar',1.35)
    gest(H,'E se sair diferente','cara-curiosa',1.38)
    perto(at('E se sair diferente',-.06),m)
    cap(10,'Cadê o primeiro desvio?',robo(),V,p1,m)
    layer('robo-copo',p1,i)
    piece('missao-copo',546,75,p1,at(47,7.39))
    piece('missao-borda',595,75,at(47,7.39),at(48,.15))
    piece('missao-pista',382,75,at(48,.15),i)
    piece('brinca-robo',500,488,p1,i,.78,mover=[move(at(47,.78),500,218,.65),move(at(47,6.81),432,218,.36),move(at(47,7.17),500,218,.32)])
    fx(at(47,1.46),'clique',.088)
    fx(at(47,7.17),'tecido',.14)
    piece('impacto',342,202,at(47,7.12),at(47,8.36))
    for k,dr in enumerate(['cima','esq','dir','baixo']):
        x=548+216*k
        piece('seta-'+dr,x,758,at('Essas são as quatro',.32+k*.42),at(47,[.12,4.05][k]) if k<2 else i,pop=True)
    piece('seta-cima-acesa',548,758,at(47,.12),at(47,1.59))
    piece('seta-cima-feita',548,758,at(47,1.59),i)
    piece('seta-esq-acesa',764,758,at(47,4.05),at(47,7.17))
    piece('seta-esq-bateu',764,758,at(47,7.17),i)
    layer('sala',antes,j,False)
    layer('bancada',i,j)
    gest(J,at(49,.38),'cara-curiosa',1.8)
    gest(D,at(49,1.53),'pensar',1.26)
    gest(D,at(50,.09),'cara-feliz',1.02)
    art('mesa-copo',g(grade4(),325,149,.49)+g(robo(),157,79,.34),657,307)
    piece('mesa-copo',714,714,i,j,.748)
    # O pai não troca a seta. Dedé localiza o desvio e manda executar desde o início.
    layer('robo-copo',j,c)
    piece('missao-borda',595,75,j,at(50,3.88))
    piece('missao-teste',634,75,at(50,3.88),at(50,7.45))
    piece('missao-feita',634,75,at(50,7.45),c)
    piece('parabens',1498,444,at(50,7.45),c)
    piece('brinca-robo',500,218,j,at(50,4.43),.78)
    piece('seta-esq-bateu',764,758,j,at(50,3.88))
    moves=[]
    for k,(dr,x,y) in enumerate([('cima',500,218),('dir',843,218),('dir',1186,218),('baixo',1136,505)]):
        pos=548+216*k
        ts=5.13+k*.59
        piece('seta-'+dr,pos,758,at(50,3.88) if k==1 else j,at(50,ts),pop=k==1)
        piece('seta-'+dr+'-acesa',pos,758,at(50,ts),at(50,ts+.52))
        piece('seta-'+dr+'-feita',pos,758,at(50,ts+.52),c)
        moves.append(move(at(50,ts+.02),x,y,.45,0))
        fx(at(50,ts+.47),'clique',.082)
    piece('brinca-robo',500,488,at(50,4.43),at(50,6.83),.78,mover=moves[:3])
    piece('brinca-robo',1215,245,at(50,6.83),c,.59,mover=moves[3:])
    quadro('ver-o-robo',c,at('Na página seis',-.06))
    piece('abrir-desafio',909,708,at('Ver o caminho do Dedé',-.27),at('Avance um passo',-.12),pop=True)
    piece('rodar-um',1097,708,at('Avance um passo',-.12),at('Na página seis',-.06))
    quadro('folha-seis',at('Na página seis',-.06),at(53,-.08))
    gest(H,at(51,.24),'cara-feliz',1.35)
    gest(H,'Na prática O robô','apresentar',2.28)
    gest(H,'Na página seis','apresentar',1.9)
    perto(at(53,-.08),at('O pai nem precisou',-.12))
    quadro('pista-de-pai',at('O pai nem precisou',-.12),at('E se nessa hora',-.05))
    perto(at('E se nessa hora',-.05),at(53,2.4,True))
    gest(H,at(53,.08),'cara-curiosa',1.62)
    gest(H,'Deu tempo pro Dedé','apresentar',1.97)
    gest(H,'seu filho perder','cara-curiosa',1.55)
    gest(H,'na próxima aula','cara-feliz',.93)
    save()

if __name__=='__main__':
    fonte()
    globals()[sys.argv[1]]()
