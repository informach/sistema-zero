"""Objetos didáticos da sala e do fim da tarde."""
from aliado_sala import *
def panel():
    return b(0,17,954,609,67,'#C29C74')+b(0,0,954,610,67,W)+b(25,26,904,558,47,'#E9F4FF')
def card(words,graphic):
    a=panel()+graphic
    for i,s in enumerate(words):a+=txt(s,476,431+i*87,79,N,0,821)
    return a
def phone():
    return b(-116,-173,232,346,39,N)+b(-98,-152,196,289,25,L)+b(-41,-158,82,19,6,N)+d(0,150,8,W)+d(0,-4,66,B)+p('M-22 -42L40 -4L-22 35Z',W)
def clock():
    return d(0,0,134,B,8,N)+d(0,0,113,W)+''.join(g(b(-4,-101,8,15,4,N),0,0,1,a) for a in range(0,360,30))+p('M0 0V-80A80 80 0 0 1 0 80Z',Y)+ln('M0 -83V4L53 47',N,12)+d(0,0,13,R)
def bike():
    a=e(0,171,508,34,'#B97659')
    for x in [-303,304]:
        a+=d(x,0,170,'none',27,N)+d(x,0,150,'none',6,W)
        for i in range(12):a+=g(ln('M0 0V-149','#A0ADA4',5),x,0,1,i*30)
        a+=d(x,0,22,T,7,N)
    a+=ln('M-303 0L-126 -264L229 -258L-18 0H-303M-151 -312L-18 0M304 0L185 -353',N,35)
    a+=ln('M-303 0L-126 -264L229 -258L-18 0H-303M-151 -312L-18 0M304 0L185 -353','#F65C39',22)
    a+=ln('M185 -354L155 -405H268',N,20)+ln('M208 -405H292',T,31)+b(-251,-343,177,40,19,N)+d(-16,0,54,W,11,N)+d(-16,0,16,N)+ln('M-47 57L13 -54M-67 58H-22M-13 -54H39',N,13)
    a+=p('M232 -318H455L429 -193H278Z','#E99947',7,N)+ln('M260 -278H443M273 -237H435','#FFCD70',12)
    return a
def garden(n):
    sky=['#8DCFEF','#FFA981','#394775'][n]; green=['#35998A','#438476','#235265'][n]
    a=b(0,0,1920,1080,0,sky)+b(0,714,1920,366,0,['#FBDFB3','#F1C38E','#AB9398'][n])
    if n==2:a+=d(1509,206,100,'#FFF8B5')+d(1554,174,89,sky)+''.join(star(x,y,.48,W) for x,y in [(480,140),(755,301),(1137,189),(1315,357),(1704,170),(904,89)])
    a+=p('M0 469Q114 289 424 562Q743 317 1154 518Q1558 351 1920 459V745H0Z',green)
    for x in [82,182,347,1680,1800,1910]:
        a+=b(x-14,356,28,385,12,N)+d(x,277,131,green)+d(x-69,358,103,green)+d(x+74,377,106,green)
    for x in range(0,1920,154):a+=b(x,541,31,212,9,'#F6EAD3' if n<2 else '#888DAC')
    a+=b(0,507,1920,41,0,'#FFFBDF' if n<2 else '#BBB5C5')
    a+=b(0,0,104,1080,0,'#B86C49')+b(1816,0,104,1080,0,'#B86C49')
    a+=g(bike(),952,716,1.07)+leaf(226,752,1.09)+leaf(1704,788,.74)
    if n==2:a+='<g opacity=".28">'+b(0,0,1920,1080,0,'#11284C')+'</g>'
    return a
def palm():
    return p('M-147 -2Q-89 -4 -30 29Q25 61 45 16Q30 -3 9 -24Q-35 -101 34 -72L90 -27Q146 35 127 78Q67 168 -109 94Z',K,9,INK)
def pageIcon():
    return b(-120,-128,242,250,22,W,8,N)+b(-118,-128,239,58,16,B)+ln('M-65 -12H62M-65 28H44M-65 65H60',N,12)
def school():
    return b(-207,-121,414,254,18,N)+b(-186,-101,372,211,10,'#248881')+p('M-113 57L-54 -56L14 57Z','none',10,W)+d(93,-2,60,'none',9,Y)+b(-229,119,461,25,11,O)
def monitor():
    return b(-44,63,88,72,4,N)+b(-116,127,232,18,8,T)+b(-199,-129,398,233,18,N)+b(-181,-112,362,188,8,'#B4DBEB')+b(-148,-69,142,144,9,W)+ln('M-120 -34H-33M-120 -6H-50M-120 17H-62',B,10)+b(32,-3,38,78,6,R)+b(76,-23,38,98,6,O)+b(120,-53,38,128,6,T)
def avo():
    a=b(-210,-136,420,285,29,N)+b(-189,-119,379,247,16,'#FFDEA2')
    a+=d(0,-98,46,'#E5ECF0',7,N)+e(0,-32,109,87,'#FEFAEC',6,N)+p('M-118 128Q-117 43 0 47Q105 45 118 128Z',T,5,N)
    a+=e(0,0,87,78,K,6,N)+p('M-97 -16Q-93 -117 16 -93Q107 -87 92 -7Q49 -11 20 -56Q-6 -16 -97 -16Z','#F6F2E5')
    for x in [-39,39]:a+=d(x,1,27,'none',5,N)+d(x,2,7,N)
    return a+ln('M-11 0H11M-25 39Q0 60 24 39',N,5)+d(148,90,25,R)+ln('M136 90H160',W,6)
def details():
    pause=d(0,0,123,N)+b(-47,-51,31,106,10,W)+b(17,-51,31,106,10,W)
    for key,words,icon,z in [
      ('amanha',['Só mais um?','Só mais uma partida?'],phone(),.86),
      ('hora',['Na hora','de desligar'],pause,1),
      ('pedir',['Posso pegar','o celular?'],phone(),.86),
      ('pensar',['O que mais','te preocupa?'],txt('?',0,131,317,T)+star(124,-58)+star(-125,48,.6,O),1),
      ('tempo',['Ainda dá tempo','de brincar?'],bike(),.46),
      ('guardar',['Guardar por hoje'],clock(),1),
      ('escola',['Na escola'],school(),1),('trabalho',['No trabalho'],monitor(),1),('avo',['Pra falar com a avó'],avo(),1),
      ('escolher',['Como escolher?'],phone(),.85),
      ('ferramenta',['Uma ferramenta'],phone(),.84),
      ('lembrar',['Do que seu filho','mais gosta?'],g(boxcat(),0,0,.81),1),
      ('oferecer',['O que eu posso','oferecer?'],g(palm(),0,1,.94)+p('M0 -36C-157 -133 -11 -182 0 -104C25 -186 158 -132 0 -36Z',R),1),
      ('calma',['Calma, pensa','um pouquinho.'],pause,.9),
      ('tenta',['Tenta de','outro jeito.'],ln('M-190 68H-115Q-68 68 -68 -15V-39Q-68 -91 13 -91H138',T,31)+p('M117 -148L194 -91L117 -34Z',T)+d(-185,68,37,Y,9,N),1),
      ('tres',['Três jeitos de usar','a mesma tela'],''.join(d(x,0,93,c)+txt(str(j+1),x,34,113,W) for j,(x,c) in enumerate([(-223,B),(0,V),(223,T)])),1),
      ('combinado',['Dentro do tempo','combinado'],clock(),1)]:
        art(key,card(words,g(icon,478,208 if key!='tempo' else 251,z)),960,630)
    for i in range(3):art('quintal'+str(i),garden(i))
    art('sol',d(96,96,91,'#FFDE6C')+d(96,96,78,'#FFF7A6'),192,192)
    label('tarde','Fim de tarde',577)
    icons=[g(boxcat(),255,256,1.24),g(phone(),255,225,1.0),g(clock(),248,231,1.2),g(pageIcon(),250,232,1.2),g(palm(),264,292)+p('M250 249C96 140 210 50 250 143C304 49 408 137 250 249Z',R)]
    for i,icon in enumerate(icons):art('figura'+str(i),icon,520,470)
