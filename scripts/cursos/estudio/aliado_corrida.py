"""A pista da prática dos pais. Mesma curva na televisão, no papel e no retorno à corrida."""
from aliado_caderno import *
from math import atan2, degrees, radians

def veiculo(amarelo=True):
    co,cl,sh=(Y,'#FFF498','#D6851A') if amarelo else ('#FF5349','#FF9A81','#BF2C47')
    a=b(-57,-30,118,65,23,'#152440')
    for x in [-47,23]:
        for y in [-37,21]:a+=b(x,y,27,16,5,'#0C2241')+b(x+4,y+3,18,4,2,'#466082')
    a+=b(-59,-32,117,64,20,co,4,N)+b(-55,18,103,11,5,sh)
    a+=p('M-27 -24L11 -24Q35 0 11 24H-27Z',N)+p('M10 -20Q29 0 10 20L5 16V-16Z','#98E0EF')
    a+=b(-39,-22,42,44,8,co,3,N)+b(-32,-16,26,32,8,W)+b(-27,-12,9,24,4,co)
    a+=ln('M-43 -22H29',cl,4)+b(-62,-31,10,62,4,sh,3,N)
    for y in [-22,10]:a+=b(43,y,10,13,5,W)
    return a
def bloco(texto,larg,cor=N,fg=W):
    return b(1,1,larg-2,102,46,cor)+txt(texto,larg/2,74,68,fg,0,larg-64)
def arvore(x,y,z):
    tree=d(2,8,17,'#549E82')+d(0,0,17,'#22796A')+d(0,-3,14,'#35A584')+d(-4,-7,8,'#64C686')
    return g(tree,x,y,z)
def curvas():
    return 'M0 129H196C260 129 228 55 307 55S353 129 411 129H456'
def caminho(linha,cor=N,cl=W,s=39):
    a=ln(linha,cl,s+6)+ln(linha,cor,s)
    return a+('<g stroke-dasharray="8 7">'+ln(linha,'#FFF2CC',1.65)+'</g>')
def chegada():
    a=''
    for i in range(2):
        for j in range(6):a+=b(427+i*6.6,109.25+j*6.6,6.65,6.65,0,N if (i+j)%2 else W)
    return a
def circuito():
    a=b(0,0,456,213,7,'#98DEB1')+p('M0 77 Q48 44 115 76T217 44Q222 31 236 0H0Z','#7ED0A2')
    a+=p('M13 202Q77 148 155 178T312 183T449 198V213H13Z','#83D5A7')
    for x,y,z in [(22,65,.93),(39,69,.70),(188,29,.76),(202,42,.57),(406,37,1.12),(429,48,.89),(429,185,.92),(410,188,.62),(30,184,.71),(51,180,.83),(312,94,.60),(299,97,.44)]:
        a+=arvore(x,y,z)
    for x,y in [(73,86),(402,68),(154,180),(249,22),(328,169),(374,183),(125,61)]:
        a+=d(x,y,2,W)+d(x-6,y+3,1.6,Y)+d(x+3,y+5,1.5,W)
    a+=ln(curvas(),'#338D81',48)+ln(curvas(),W,45)+'<g stroke-dasharray="12 10">'+ln(curvas(),R,45)+'</g>'+caminho(curvas(),'#394A63',W,38).replace('stroke-width="44"','stroke-width="40"')
    return a+chegada()
def controle():
    return pad()+d(-57,65,24,'#514498',6,'#332D68')+d(51,65,24,'#514498',6,'#332D68')+d(-57,61,14,'#786BD0')+d(51,61,14,'#786BD0')
def punhos():
    a=p('M-328 263L-226 72Q-203 -22 -122 -12Q-101 -14 -85 10Q-79 30 -101 41L-125 51Q-144 135 -177 158L-216 268Z','#F4B788',5,'#9C5E4C')
    a+=p('M-326 185L-216 234L-227 311L-403 305Z','#C8434D',4,N)
    a+=p('M-198 35Q-193 6 -159 -1L-111 -10Q-83 -4 -92 21L-144 51L-158 76','#F8BF93',4,'#AB6453')
    return a+'<g transform="scale(-1 1)">'+a+'</g>'
def jogo():
    # TV vista pelo Dedé. A pista acompanha as coordenadas da prática, em unidades de 3,38 px.
    a=b(0,0,1920,1080,0,'#F4DABE')+b(0,840,1920,240,0,'#B57A61')+b(0,839,1920,42,5,'#D49979')+leaf(43,752,1.43)
    for x in [403,1517]:
        a+=ln(f'M{x} 793l{(-72 if x<900 else 72)} 78',N,32)
    a+=b(153,66,1614,763,53,'#C69673')+b(153,49,1614,772,50,N)+b(167,59,1586,739,41,'#233E65')
    a+=g(circuito().replace('stroke-linecap="round"','stroke-linecap="butt"'),189,64,3.38)+d(1682,803,6,M)
    art('tv-pista',a)
    # Na TV, a barra de reprodução só aparece no vídeo.
    a=b(268,686,1384,66,30,'#163354')+b(371,713,1200,13,6,'#728BA3')+p('M309 696L309 742L350 719Z',W)
    art('tv-filme',a)
    art('tv-tempo',d(16,16,15,R,3,W),32,32)
    art('tv-controle',g(controle()+punhos(),942,822,1.02))
    art('tv-freio',g(d(0,0,33,'none',10,Y)+d(0,0,47,'none',5,W),1075,802))
    art('tv-reprise',g(bloco('No vídeo',364),257,112))
    for i,cor in enumerate(['amarelo','vermelho']):
        art('auto-'+cor,g(veiculo(i==0),64,38),128,76)
    base=p('M1145 826L1188 821L1198 860L1247 813L1283 859L1181 936Q1126 956 1145 826Z','#EAB18B')
    base+=p('M1489 829L1534 819L1540 887Q1546 960 1485 926L1408 855L1443 800L1493 850Z','#EAB18B')
    back=b(-169,-57,338,115,48,'#4A397E',6,N)+b(-156,-34,312,88,42,V)+b(-38,3,76,12,6,L)
    for sign in [1,-1]:
        f=p('M-180 57Q-211 -13 -178 -26Q-159 -32 -136 -10L-111 -10Q-82 -9 -88 11Q-76 19 -85 36Q-79 49 -96 55Q-103 80 -151 74Z','#F5BD93',4,'#AC634C')+ln('M-136 14L-89 11M-125 36L-86 33M-117 55L-98 54','#BA755E',4)
        back+='<g transform="scale('+str(sign)+' 1)">'+f+'</g>'
    art('no-sofa',base+g(back,1339,807,.92))
    # Plano da entrega. As mangas chegam às duas bordas. O corte seguinte mostra quem recebeu.
    table=b(0,0,1920,1080,0,'#EFBF8F')
    for i in range(5):table+=ln(f'M0 {210*i}H1920','#DEA477',10)
    art('mesa-livre',table)
    pai=p('M0 503L559 520L773 462Q845 408 939 442L1127 526Q1186 641 960 694L587 732H0Z','#E8A077',7,INK)+p('M0 433L492 444Q545 444 548 502L526 750Q522 790 487 790H0Z','#565C74',7,N)
    filho=p('M1920 561L1475 579Q1331 530 1206 495L1043 524Q981 537 1003 587L1034 619Q961 685 1070 764L1478 797L1920 811Z','#F6B88A',7,INK)+p('M1920 507L1508 526Q1468 528 1469 568L1481 817Q1485 869 1534 869L1920 874Z','#BF4042',7,N)
    art('passe',table+pai+filho+g(controle(),960,464,1.42)+p('M578 526Q608 465 663 467L720 492Q747 517 716 534L641 534','#E8A077',6,INK)+ln('M566 654L630 659M1382 693L1449 686','#C77B5D',7)+p('M1266 625Q1320 501 1189 513Q1157 527 1176 569L1232 617','#F9BD97',6,INK))
    for name,t,w,c in [('pronto','O que já veio pronto?',803,N),('ver','1. Assistir',396,N),('pilotar','2. Jogar',364,T),('autoria','3. Criar',364,V),('pensaria','O que você faria?',642,N),('desenhou','Quem fez a curva?',684,N),('dirige','Você decide',490,T),('regra-pai','Quem inventou a regra?',874,N),('comece','Por onde começar com meu filho?',1190,N)]:
        art(name,bloco(t,w,c),w,106)
    for ix,(t,co,icon) in enumerate([('A mesma tela',A,monitor()),('Primeiro, com o manual',T,pageIcon()),('Agora, é do seu jeito',V,star(0,0,3)+star(118,-30,1.7,M)+star(-107,57,1.1,W)),('De volta à corrida',A,g(veiculo(),0,0,2.5)),('E a meia hora?',N,clock())]):
        a=b(0,0,1920,1080,0,co)+d(-60,1110,476,'#254977' if ix==4 else '#326CA3')+d(1859,-165,410,'#377EA0' if ix!=2 else '#725DB9')
        a+=star(317,334,1.1)+star(1583,671,.8)+star(1669,698,.35,W)+star(275,408,.4,W)
        a+=txt(t,960,644,129,W,0,1600)+b(795,735,330,16,8,Y)
        art('pista-cap'+str(ix),a+g(icon,960,324,1))
    for key,words,figure in [('escolha',['Quem toma','as decisões?'],g(txt('?',0,81,247,T)+star(-133,-15,.78,O)+star(128,44,.6,B),476,188)),('volante',['Quem estava','no controle?'],g(controle(),476,163,.92)),('fazer',['Quem pôs','a curva ali?'],g(caminho(curvas(),B,N,22),115,39,1.58))]:
        art('pista-'+key,card(words,figure),962,630)
    art('lista-usos',panel(),962,630)
    for i,(name,word,co,icon) in enumerate([('ver','Assistir',A,d(0,0,60,B)+p('M-16 -30L31 0L-16 30Z',W)),('jogo','Jogar',T,g(controle(),0,-14,.40)),('criar','Criar',V,star(0,0,1.8,O)+star(51,-29,.77,V))]):
        art('item-'+name,g(icon,105,85)+b(225,12,552,143,51,co)+txt(word,498,112,86,W),805,176)
    art('curva-papel',g(caminho(curvas(),B,N,20),0,0,1.7),778,277)

if __name__=='__main__':jogo()
