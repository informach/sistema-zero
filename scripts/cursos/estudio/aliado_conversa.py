"""Aula 3. Reutiliza o elenco, a sala e a pista da aula 2, sem alterar suas receitas."""
import aliado_pista as ed
from aliado_pista import *

def cap(i,words,icon,co,t,a=None):
    key='conversa-cap'+str(i)
    img=b(0,0,1920,1080,0,co)+d(-60,1110,476,'#326CA3')+d(1859,-165,410,'#377EA0' if co!=V else '#725DB9')
    img+=star(317,334,1.1)+star(1583,671,.8)+star(1669,698,.35,W)+star(275,408,.4,W)
    img+=txt(words,960,644,129,W,0,1600)+b(795,735,330,16,8,Y)+g(icon,960,315)
    art(key,img)
    obj=layer(key,a,t)
    ed.r['situacoes'].append(dict(acao=words,ilustracao=obj))

def coracao():
    return p('M0 110L-103 7C-194 -94 -64 -151 0 -75C67 -152 189 -81 107 8Z','#F1786F',9,N)+ln('M-95 -43 Q-90 -74 -62 -68','#FFCBAF',15)

def casinha():
    return b(-125,-57,250,182,18,P,10,N)+b(66,-130,44,79,6,O,8,N)+p('M-172 -39L-13 -154Q1 -165 16 -154L172 -39L144 -4L0 -108L-144 -4Z',R,10,N)+g(coracao(),0,32,.52)

def primeiro():
    return g(controle(),-21,-7,.88)+star(-191,-73,.84,T)+star(191,45,1.1)+d(125,-68,70,Y,8,N)+txt('1',125,-29,119)
def criacao():
    return b(-179,-130,360,251,21,W,8,A)+b(-175,-125,350,49,12,B)+d(-142,-101,9,Y)+d(-114,-101,9,R)+g(caminho('M0 87H30Q52 86 62 44T135 9H240',B,N,17),-139,-21,1.02)+g(lapis(),162,70,.89)
def palestra():
    a=b(-197,-122,394,193,16,W,7,N)+b(-209,-132,417,26,8,A)+g(controle(),0,-41,.49)
    for i in [-143,0,143]: a+=g(b(-60,79,120,45,21,T,6,N)+d(0,41,39,P,6,N)+p('M-40 36Q-31 -29 28 6L39 39Q-4 19 -40 36Z',N),i,0)
    return a
def lado(id,linhas,arte,z=1):
    art(id,card(linhas,g(arte,476,189,z)),962,630)
def historia():
    start(5)
    actor(H,present(None,None))
    cap(1,'Lá em casa',casinha(),A,at(111,-.08))
    perto(at(111,-.08),at('Ele sempre gostou',-.09))
    objetos=[
        ('gosto-jogo',['Ele adorava','jogar'],controle(),.99,'Ele sempre gostou','E eu queria'),
        ('menos-relogio',['E o tempo','na tela?'],clock(),.91,'E eu queria','Só que em muitos'),
        ('conversa-tech',['O que a gente','sabia fazer'],monitor(),.87,112,'com uma coisa'),
        ('conversa-criar',['Fazer os','próprios jogos'],criacao(),1.06,'E se a gente',114),
        ('conversa-primeiro',['“Esse foi','o primeiro.”'],primeiro(),1.01,'Eu já jogava','Imagina a alegria'),
        ('conversa-faculdade',['Ensinar a','fazer jogos'],palestra(),.99,115,'Eu fiquei tão'),
        ('conversa-mudou',['Uma coisa','pra ensinar'],dialogo(),1.09,'virou uma coisa',116),
        ('interesse-casa',['O que ele adora','te mostrar?'],coracao(),1.04,'sobre o que seu',None)]
    for key,words,icon,z,a,t in objetos:
        lado(key,words,icon,z)
        quadro(key,at(a,-.06),at(t,-.06) if t else None,True)
    quadro('gosto-jogo',at('com uma coisa',-.06),at('E se a gente',-.06))
    perto(at('Só que em muitos',-.06),at(112,-.06))
    perto(at(114,-.06),at('Eu já jogava',-.06))
    perto(at('Imagina a alegria',-.06),at(115,-.06))
    perto(at('Eu fiquei tão',-.06),at('virou uma coisa',-.06))
    gest(H,at(111,.43),'cara-feliz',1.77)
    gest(H,'o nosso Dedé','cara-feliz',1.31)
    gest(H,'eu queria que','cara-curiosa',1.93)
    gest(H,'Tirar aquela tela','pensar',1.64)
    gest(H,at(112,.5),'apresentar',1.72)
    gest(H,'E se a gente','cara-curiosa',2.01)
    gest(H,'que eu adoro','cara-feliz',2.09)
    gest(H,'esse foi o primeiro','apresentar',1.9)
    gest(H,'Imagina a alegria','cara-feliz',2.2)
    gest(H,'ensinando uma turma','apresentar',2)
    gest(H,'Eu fiquei tão','cara-feliz',1.96)
    gest(H,'E sabe o que','cara-curiosa',2.4)
    gest(H,'virou uma coisa','cara-feliz',2.46)
    gest(H,at(116,.22),'cara-curiosa',1.72)
    save()


def dino(small=False):
    base,spot,light=(('#FFAD51','#CF5C36','#FFE69F') if small else ('#5ED2B2','#198477','#C6F3C3'))
    rim='#203A54'
    a=e(217,278,202,15,'#C2895D')
    for x,y in [(95,146),(138,119),(187,120),(228,145),(259,180)]:
        a+=p(f'M{x-22} {y+20}l12 -45q7 -14 20 -2l28 49Z',spot,6,rim)
    a+=p('M16 166Q35 197 86 160Q145 99 228 157Q286 216 303 102Q248 11 343 13Q393 14 393 58Q451 65 421 114Q403 137 363 127Q368 215 307 240L307 266Q305 278 290 278H253Q238 274 245 243H154V268Q152 281 135 279H98Q82 279 85 218Q21 227 9 174Q6 162 16 166Z',base,7,rim)
    a+=p('M118 207Q188 189 244 210Q308 221 328 111L354 124Q348 248 248 233L153 234Z',light)
    a+=d(343,63,19,W,5,rim)+d(348,64,10,N)+d(351,60,3,W)+d(399,85,5,rim)+ln('M362 94Q375 110 391 100',rim,5)
    a+=e(317,91,17,10,'#F78974')+ln('M105 257V275M126 257V275M268 257V275M287 257V275',spot,5)
    for x,y,r in [(127,173,14),(169,151,12),(205,180,15),(98,186,7),(171,183,6)]:a+=d(x,y,r,spot)
    return a
def dinossauros():
    # O filhote olha para a mãe. Os dois se apoiam sobre a mesa.
    for little,key in [(False,'mae'),(True,'filhote')]:
        a=dino(little)
        if little:a='<g transform="translate(440 0) scale(-1 1)">'+a+'</g>'
        art('dino-'+key,a,440,298)
    # A mão acompanha o brinquedo até a metade do caminho.
    for i in range(9):
        # A manga fica presa ao ombro. A mão acompanha a peça sem cobrir o rosto da menina.
        x=1205-i*34
        y=779-i*3
        braco=ln(f'M1247 683L1228 752L{x+18} {y}',INK,65)+ln(f'M1247 683L1228 752L{x+18} {y}','#F5B88C',56)
        braco+=g(p('M62 -25Q22 -49 -9 -29L-47 -14Q-63 -2 -48 12Q-42 39 16 31L65 22','#F5B88C',5,INK)+ln('M-32 7H-2M-25 21H9','#C67F60',4),x,y,.82)
        braco+=p('M1203 717Q1208 634 1264 664L1289 723L1244 738Z','#F899AC',6,INK)
        art('passa-dino'+str(i),braco)
    art('dino-plano',detalhe()+b(202,196,1516,657,58,P)+g(dino(),346,340,1.44)+'<g transform="translate(1530 508) scale(-.84 .84)">'+dino(True)+'</g>'+g(bloco('E se o pai olhar?',707,N),607,238))
    lado('tema-dino',['E se ele gostar','de dinossauro?'],g(dino(),-212,-135,.93))
    lado('plano-dino',['Planejar'],g(dino(),-282,-118,.81)+'<g transform="translate(298 -8) scale(-.42 .42)">'+dino(True)+'</g>',1)
    # Cabeça de costas e ombros do pai, à esquerda do plano da mesa.
    body=p('M175 820L195 609Q206 539 318 500L476 461L649 502Q781 530 785 620L816 837Z','#424C65',8,N)
    body+=p('M377 479L386 384H596L597 491Q503 542 377 479Z','#D39877',6,INK)
    body+=p('M328 494Q493 561 656 491L617 465Q482 516 369 467Z','#64718C',6,N)
    body+=ln('M285 582Q319 609 326 765M722 581Q666 602 664 778','#313855',9)
    body+=e(263,316,46,62,K,6,INK)+e(710,316,47,62,K,6,INK)
    body+=p('M278 348Q187 249 262 157Q265 97 396 71Q519 42 576 77Q716 85 730 199Q751 286 692 365L669 391L625 428L575 410L544 433L435 417L407 436L348 414L284 396Z','#56372E',9,'#39283B')
    body+=p('M275 272Q385 409 658 302L694 267Q703 333 642 380Q410 417 307 348Z','#452D2C')+ln('M326 175Q389 97 528 120','#785348',25)
    art('costas-pai',body)
    lado('rodada-unica',['Uma rodada só?'],clock(),.9)
    lado('mesmo-time',['Do mesmo lado'],g(controle(),-180,0,.69)+g(controle(),173,0,.69)+star(0,-79,.85,O))
    lado('convite-vez',['Como convidar?'],dialogo())
    art('sem-pressa',bloco('Hoje não, pai.',515),515,106)

def mapa_a3():
    # Mesmas curvas, distância e escala do papel, desta vez com o carro solto.
    via=papel()+g(caminho(curvas(),'#617899',N,34)+chegada(),189,122,3.38)
    via+=ln('M1552 416V239',N,14)+p('M1556 244H1688L1663 286L1688 328H1556Z',R,7,N)
    via+=txt('Largada',340,427,69,N)
    art('pista-sem-carro',via)
    # Manter só o teto por cima do carro. Ele some ao passar por baixo.
    roof=b(1083,454,286,206,46,'#14273F',12,N)+b(1114,448,220,218,26,'#457D99',12,N)+ln('M1177 463V647M1267 463V647','#275F7F',14)
    art('teto-tunel',roof)
    art('carrinho-papel',g(veiculo(),66,40),132,80)
    art('marca-toque',e(121,92,110,78,'none',13,'#F2883A'),242,184)
    art('mostra-chave',bloco('Chave',275,T),275,106)
    art('com-chave',b(0,2,392,102,45,T)+g(chave(),82,53,.63)+txt('Peguei!',252,72,59,W),394,107)
    art('faltou-chave',bloco('Sem a chave',506,N),506,106)
    art('o-caminho',bloco('Por onde você iria?',694,N),694,106)
    art('so-aponta',bloco('E se ele falar pouco?',817,N),817,106)
    art('seta-desvio',p('M5 52L79 109L54 132L138 145L121 61L101 86L29 23Z','#EF7248',8,N),152,157)
    for name,skin,sleeve in [('dedo-dede','#F6BA90','#C84143'),('dedo-pai','#ECAC7F','#515F77')]:
        a=p('M85 858L87 283Q43 242 42 190L8 112Q5 82 32 80Q48 80 69 117L70 38Q71 9 97 9Q123 8 126 38V103Q151 87 170 113Q198 100 214 130Q261 117 249 215Q245 251 211 285L245 858Z',skin,6,INK)
        a+=p('M53 862L76 288L227 280L301 862Z',sleeve,6,N)+ln('M126 102V147M170 114V151M214 130V163','#BA634A',5)
        art(name,a,314,880)
    arm=b(170,170,42,207,14,W,7,N)+''.join(p(f'M175 {y}l33 -20v25l-33 20Z',R) for y in [231,275,319,360])
    art('cancela-a3',arm+d(191,190,37,Y,7,N)+d(191,190,14,N),382,380)
    art('cancelinha',b(9,6,18,100,6,W,5,N)+''.join(b(10,k,15,12,1,R) for k in [25,53,81])+d(18,15,12,Y,4,N),36,110)
def sinal(a,t,x,y,child=True):
    piece('dedo-dede' if child else 'dedo-pai',x-86,y,a,t,.87,bordaLivre=True)
def via(a,t):
    layer('pista-sem-carro',a,t)
    layer('via-tunel',a,t)
    layer('via-desvio',a,t)
def carrinho(a,t,x=304,y=558,moves=None):
    piece('carrinho-papel',x-60,y-36,a,t,.91,mover=moves or [])
    layer('teto-tunel',a,t)
def trajeto(ref,offset,points):
    order=[]
    for x,y,duration,deg in points:
        order.append(move(at(ref,offset),x-60,y-36,duration,graus=deg))
        offset+=duration+.013
    return order
def pela_chave(ref,offset):
    return trajeto(ref,offset,[(388,561,.22,12),(451,612,.24,48),(510,681,.19,27),(598,710,.21,0),
                   (703,678,.225,-35),(762,604,.23,-42),(819,562,.21,-12),(937,558,.28,0)])

def reconhece():
    dinossauros()
    mapa_a3()
    start(6)
    a=at(120,-.37); virou=at('Senão você',-.07); h=at('Olha o planejamento',-.12)
    mapa=at(126,-.32); papel=at(128,.03,True); nova=at(133,-2.46); fala=at(133,-.04)
    sofa1=at('no meio de uma partida',-.2)
    actor(H,present(None,a),present(h,mapa),present(at('Imagina se ele insistisse',.57),nova),present(fala,sofa1))
    actor(J,present(a,virou,496,69,2.2),present(mapa,papel,496,69,2.2),present(sofa1,at(137,1.13,True),452,53,2.35))
    actor(D,present(mapa,at(128,.05,True),1347,133,2.11),present(sofa1,at(137,1.13,True),1339,207,2.1))
    actor(E,present(a,h,1382,116,2.06))
    cap(2,'Só quer saber de dinossauro',g(dino(),-214,-143,.97),T,at(119,-.07))
    perto(at(119,-.07),at('Vamos supor',-.08))
    quadro('tema-dino',at('Vamos supor',-.08),at('Imagina se eu',-.1),True)
    perto(at('Imagina se eu',-.1),a)
    gest(H,at(119,.1),'cara-curiosa',1.76)
    gest(H,'Vamos fazer uma atividade','pensar',2.4)
    gest(H,'Escuta como','cara-feliz',1.6)
    layer('sala',a,h,False)
    layer('costas-pai',virou,h)
    layer('bancada',a,h)
    piece('dino-mae',932,644,a,h,.76,mover=[move(at(121,.08),651,628,.88,5)])
    for j in range(17):
        layer('passa-dino'+str(min(j,16-j)),at(121,j*.106),at(121,(j+1)*.106))
    piece('dino-filhote',1398,728,a,h,.43)
    gest(J,at(120,.04),'olhar',2.14,E)
    gest(E,at(121,.09),'cara-feliz',1.83)
    gest(J,at(122,.05),'cara-curiosa',1.1)
    gest(E,at(123,.07),'cara-surpresa',1.01)
    gest(E,'Senão você','cara-feliz',1.94)
    gest(E,'Quem inventou a história','piscar',.37)
    gest(E,'Se o meu pai olhar','pensar',1.85)
    layer('dino-plano',at('antes de esconder',-.09),h)
    quadro('plano-dino',h,mapa,True)
    gest(H,'Ela imaginou','apresentar',1.8)
    layer('sala',mapa,papel,False)
    layer('mapinha-pronto',mapa,papel)
    piece('so-aponta',642,89,mapa,at(127,-.21),.80)
    gest(J,at(127,.18),'olhar',1.9,D)
    zoom=at('Imagina se ele insistisse',.57)
    via(papel,zoom)
    perto(zoom,nova)
    achou=at(131,1.25)
    layer('chave-no-mapa',papel,achou)
    carrinho(papel,zoom,moves=pela_chave(131,.39)+trajeto(131,2.38,[(1476,558,1.0,0)]))
    gest(D,at(128,-.32),'cara-feliz',.71)
    em=papel; sai=at(130,-.08)
    piece('dedo-dede',511,757,em,sai,.87,bordaLivre=True,mover=[move(at('Depois pro túnel',-.09),951,620,.58,13)])
    piece('marca-toque',475,617,em,at('Depois pro túnel',-.09))
    piece('marca-toque',900,465,at('Depois pro túnel',.44),sai)
    piece('o-caminho',427,142,sai,at(131,.25))
    piece('com-chave',297,175,achou,zoom,pop=True)
    fx(achou,'clique',.098)
    cap(3,'Um convite que cabe no dia',dialogo(),V,fala,nova)
    quadro('convite-vez',fala,at('Se ele quer saber',-.02))
    quadro('rodada-unica',at('Se ele quer saber',-.02),at('E se ele fica',-.08))
    quadro('mesmo-time',at('E se ele fica',-.08),at(134))
    gest(H,'Pra quê','cara-curiosa',1.44)
    gest(H,'Se ele quer saber','cara-curiosa',1.56)
    gest(H,'que tal combinar','apresentar',1.43)
    gest(H,'do seu lado','cara-feliz',2.35)
    sofa(sofa1,None)
    layer('no-sofa',sofa1,None)
    gest(J,at(135,.3),'cara-curiosa',2.02)
    gest(D,at(136,.32),'cara-curiosa',1.39)
    gest(J,at(137,.04),'cara-feliz',1.49)
    save()


def mapa_trabalho():
    a=b(0,0,1416,740,42,'#FFFEF3',10,N)+b(42,47,1332,649,19,'#AEE0C2')
    a+=ln('M54 622H1361M355 622V375M1035 622V375','#97B3BB',99)+ln('M54 622H1361M355 622V375M1035 622V375',W,69)
    a+=b(206,97,991,312,15,'#A0BED9',11,N)+b(197,90,1008,51,12,B,7,N)
    for x in [355,1035]:
        a+=b(x-75,247,151,161,10,'#4979A9',8,N)+ln(f'M{x} 259V406',L,6)
    for x in [507,654,801]:
        a+=b(x,184,108,139,9,'#D5F4FF',7,N)+b(x-9,325,126,14,4,W)
    for x,y in [(141,484),(1240,478),(630,498),(792,472)]:
        a+=arvore(x,y,3.72)
    return a
def escolhas():
    a=mapa_trabalho()
    art('portas-pai',b(0,0,1920,1080,0,'#F3C48B')+g(a,253,137))
    art('entraram-aqui',d(47,48,42,R,8,N)+ln('M30 31L64 65M64 31L30 65',W,12),95,96)
    art('seta-nova',p('M55 298V121H10L89 11L167 121H123V298Z',Y,10,N),179,306)
    lado('virou-assunto',['Um assunto','de vocês dois'],dialogo())
    lado('historia-chave',['A chave do jogo'],chave(),2.53)
    lado('historia-porta',['O mapa do pai'],g(a,-257,-134,.36))
    lado('normal',['“Normal.”'],g(dialogo(),0,0))
    lado('ontem',['E aquela fase?'],controle(),.95)
    lado('pergunta-ouvir',['O que você','queria saber?'],g(coracao(),0,0,.98))
    lado('sem-sugestao',['Olhar antes','de dar palpite'],g(dialogo(),0,-15,.9)+g(coracao(),128,60,.58))
    lado('pratica-tres',['Um assunto','em comum'],g(dialogo(),-38,-12)+g(coracao(),116,48,.53))
    lado('pratica-leo',['“O Léo guardou','um lugar pra mim!”'],g(controle(),-169,0,.61)+g(controle(),169,0,.61)+g(coracao(),2,-61,.46))
    lado('pratica-resposta',['O que você','diria?'],g(dialogo(),0,-8,.95))
    art('pagina-cinco',panel()+g(bloco('Apostila  •  Página 5',778,T),88,58)+txt('Que detalhe quero',477,284,74)+txt('lembrar pra continuar',477,365,74)+txt('a conversa?',477,446,74)+ln('M145 520H812','#88ABC3',6),962,630)
    lado('ponte-tela',['Como o computador','vai saber?'],monitor(),.92)
    lado('pergunta-codigo',['Preciso aprender','a programar?'],g(txt('?',0,87,253,V)+star(-142,-55,1.28,Y)+star(164,83,.73,T)))
    art('setinha-folha',p('M9 35L40 72L23 88L82 91L78 35L61 51L26 16Z',R,6,N),91,100)
    art('cancela-papel',b(0,0,772,108,46,N)+txt('Quem abre a cancela?',386,76,68,W),773,109)
    art('mao-cancela',g(p('M122 -792H239V-162Q277 -97 241 -7L148 11L91 2L29 -12L0 -41Q-4 -74 43 -77L93 -83Z',K,6,INK)+ln('M93 -83L121 -83M91 -53L83 -6M134 -40L129 4',S,5)+p('M88 -797H258L266 -156L86 -149Z','#BD3F45',6,N),6,801),293,836)

def levanta(a,t,ref,delay):
    # O editor gira pelo canto superior esquerdo. Fixar o pino ao papel e acompanhar a ponta.
    giro=[]; mao=[]
    for k in range(1,7):
        ang=radians(k*15)
        quando=at(ref,delay+(k-1)*.09)
        giro.append(move(quando,1035-191*cos(ang)-190*sin(ang),458+191*sin(ang)-190*cos(ang),.09,graus=-k*15))
        mao.append(move(quando,997+174*sin(ang),458+174*cos(ang)-752,.09))
    piece('cancela-a3',844,268,a,t,mover=giro,bordaLivre=True)
    mao.append(move(at(ref,delay+.56),1181,-842,.34))
    piece('mao-cancela',997,-120,at(ref,delay-.21),at(ref,delay+.92),.96,bordaLivre=True,mover=mao)
    fx(at(ref,delay+.54),'clique',.09)

def mundo():
    mapa_a3()
    escolhas()
    start(7)
    de=at(140,-.09); fim=at(151,-.28)
    actor(J,present(de,fim,496,69,2.2))
    actor(D,present(de,fim,1347,133,2.11))
    actor(H,present(fim,None))
    cap(4,'Outro dia, ele chama o pai',g(dialogo(),0,-18,1.19),A,de)
    layer('sala',de,fim,False)
    layer('mapinha-pronto',de,fim)
    piece('cancelinha',990,889,de,fim,.55)
    piece('carrinho-papel',594,915,de,fim,.41)
    gest(D,at(140,.15),'cara-feliz',1.16)
    gest(J,at(141,.10),'cara-surpresa',1.44)
    gest(D,at(142,.18),'cara-feliz',2)
    a=at('Tenta agora',-.09); t=at(144,.15)
    via(a,t)
    pegou=at(143,2.54)
    layer('chave-no-mapa',a,pegou)
    moves=trajeto('Tenta agora',.18,[(946,558,.98,0)])+trajeto(143,.64,[(304,558,.83,0)])
    moves+=pela_chave(143,1.66)+trajeto(143,4.11,[(1492,558,.82,0)])
    carrinho(a,t,moves=moves)
    piece('faltou-chave',220,174,at(143,-.04),at(143,1.46))
    piece('com-chave',296,175,pegou,t,pop=True)
    levanta(a,t,143,3.55)
    fx(at(143,-.11),'tecido',.12)
    gest(J,at(144,.46),'cara-curiosa',1.58)
    gest(D,at(145,.17),'cara-feliz',1.81)
    a=at('Aí eu desenhei',-.14); t=at(146,.8)
    via(a,t);layer('chave-no-mapa',a,t)
    piece('cancela-a3',844,268,a,t)
    piece('seta-desvio',329,516,at('essa seta aqui',-.41),t,.89,pop=True)
    carrinho(a,t)
    piece('setinha-folha',656,916,t,fim,.33)
    gest(J,at(146,.33),'cara-feliz',1.8)
    gest(D,at(147,.07),'cara-curiosa',1.3)
    q=at('pro pessoal do trabalho',.03)
    layer('portas-pai',q,fim)
    piece('entraram-aqui',561,613,at('pra entrada errada',-.21),fim,pop=True)
    piece('seta-nova',1199,491,at('uma seta também',-.18),fim,1,pop=True)
    gest(H,at(151,.05),'cara-curiosa',1.43)
    quadro('virou-assunto',fim,at('Na chave do jogo',-.08))
    quadro('historia-chave',at('Na chave do jogo',-.08),at('No trabalho do Júlio',-.08))
    quadro('historia-porta',at('No trabalho do Júlio',-.08),at('Quando o pai contou',-.05))
    perto(at('Quando o pai contou',-.05),at('e ouve',-.09))
    gest(H,'que quis saber mais','cara-feliz',1.45)
    gest(H,'Como foi o dia','cara-curiosa',1.13)
    quadro('normal',at('e ouve',-.09),at('Agora se ontem',.13),True)
    quadro('ontem',at('Agora se ontem',.13),at('você já tem o que',-.03))
    perto(at('você já tem o que',-.03),at('Pra explicar o que',-.12))
    gest(H,'E aí alguém','cara-curiosa',1.67)
    quadro('virou-assunto',at('Pra explicar o que',-.12),at('Se ele disser',-.02))
    gest(H,'vai escolhendo','apresentar',1.91)
    a=at('Se ele disser',-.02); t=at('Pode ser só',-.01)
    via(a,t);layer('chave-no-mapa',a,t);carrinho(a,t)
    sinal(at('disser Aqui',.25),t,597,760)
    perto(t,at(154,.74))
    quadro('pergunta-ouvir',at(154,.74),at(155,.26),True)
    gest(H,'Pensa na última','cara-curiosa',1.47)
    perto(at(155,.26),at('E quando ele vier',-.05))
    quadro('sem-sugestao',at('E quando ele vier',-.05),at(156,-.11))
    gest(H,'Quando você quiser','cara-feliz',1.88)
    quadro('pratica-tres',at(156,-.11),at('seu filho chega',-.1))
    quadro('pratica-leo',at('seu filho chega',-.1),at('Escolha o que você',-.01))
    quadro('pratica-resposta',at('Escolha o que você',-.01),at('na página cinco',-.35))
    quadro('pagina-cinco',at('na página cinco',-.35),at(157,-.12))
    gest(H,at(156,.13),'apresentar',1.95)
    gest(H,'todo feliz','cara-feliz',2.39)
    gest(H,'anote um detalhe','apresentar',2.21)
    perto(at(157,-.12),at(159,-2.57))
    gest(H,'Mais pra frente','cara-feliz',1.87)
    a=at(159,-.01); t=at('E na tela',-.02)
    cap(5,'E pra pôr isso na tela?',g(monitor(),0,0,.93),N,a,at(159,-2.57))
    via(a,t);layer('chave-no-mapa',a,at(159,3.87))
    piece('seta-desvio',329,516,a,t,.89)
    carrinho(a,t,moves=pela_chave(159,2.97)+trajeto(159,6.1,[(1462,558,.85,0)]))
    levanta(a,t,159,5.37)
    piece('cancela-papel',215,123,a,at(159,3.84))
    piece('com-chave',291,165,at(159,3.91),t,pop=True)
    quadro('ponte-tela',t,at('Será que pra ajudar',-.1))
    quadro('pergunta-codigo',at('Será que pra ajudar',-.1),at('Vamos ver isso',-.2))
    perto(at('Vamos ver isso',-.2),at(159,1.12,True))
    gest(H,'E na tela','cara-curiosa',1.94)
    gest(H,'aprender a programar','pensar',1.44)
    gest(H,'Vamos ver isso','cara-feliz',1.73)
    save()

if __name__=='__main__':globals()[sys.argv[1]]()
