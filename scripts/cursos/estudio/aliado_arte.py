"""Família e gato. Cenários, planos de detalhe e ilustrações da aula 1."""
from pathlib import Path
from math import sin,cos,pi
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.roundingPen import RoundingPen
import json,base64
root=Path(__file__).resolve().parents[3]
course='transformando-o-vilao-em-aliado'
dst=root/'art/aulas/estudio'
cache=root/'.cache/estudio-aulas'
fontdir=root/'docs/aulas-interativas-tecnico/educacao-financeira/_producao/fontes'
fonts=[TTFont(fontdir/(n+'-Bold.ttf')) for n in ['Baloo2','Nunito']]
N='#162F56';W='#FFFEFA';Y='#FFCA44';O='#F79040';R='#F06156';T='#0D7777';M='#52C6B3';A='#2254AA';B='#4476D8';L='#DBF1FC';P='#FFE8C4';V='#634C9F';K='#F1B28B';S='#B86852'
def g(s,x=0,y=0,z=1,a=0):return f'<g transform="translate({x} {y}) scale({z}) rotate({a})">{s}</g>'
def p(q,c=N,k=0,l=N):return f'<path d="{q}" fill="{c}" stroke="{l}" stroke-width="{k}" stroke-linecap="round" stroke-linejoin="round"/>'
def ln(q,c=N,k=6):return p(q,'none',k,c)
def b(x,y,w,h,r,c,k=0,s=N):return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{c}" stroke-width="{k}" stroke="{s}"/>'
def d(x,y,r,c,k=0,s=N,h=None):return f'<ellipse cx="{x}" cy="{y}" rx="{r}" ry="{h or r}" fill="{c}" stroke-width="{k}" stroke="{s}"/>'
def e(x,y,r,h,c,k=0,s=N):return d(x,y,r,c,k,s,h)
def star(x,y,z=1,c=Y):return g(p('M0 -34 Q4 -5 28 0 Q4 4 0 34 Q-4 5 -28 0 Q-5 -4 0 -34',c),x,y,z)
def txt(t,x,y,f,c=N,font=0,maxw=None):
    ft=fonts[font];gl=ft.getGlyphSet()
    names=[ft.getBestCmap()[ord(a)] for a in t]
    w=sum(gl[n].width for n in names)
    z=f/ft['head'].unitsPerEm
    if maxw and w*z>maxw:z=maxw/w
    x-=w*z/2
    pen=SVGPathPen(gl)
    for n in names:
        gl[n].draw(TransformPen(RoundingPen(pen),(z,0,0,-z,x,y)))
        x+=gl[n].width*z
    return p(pen.getCommands(),c)
def art(key,s,w=1920,h=1080):
    (dst/('aliado-'+key+'.svg')).write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}">{s}</svg>'+'\n',encoding='utf8')
def label(key,t,w=920,c=N,fg=W):
    art(key,b(0,5,w,124,50,c)+txt(t,w/2,91,75,fg,0,w-55),w,132)
def leaf(x,y,z=1):
    a=ln('M0 0Q2 -116 -25 -210M5 0Q25 -133 91 -156M0 -9Q-22 -80 -85 -93','#26816E',11)
    for xx,yy,ang,co in [(-12,-180,-15,'#399B80'),(65,-132,49,'#52B994'),(-60,-90,-63,'#67BC90'),(31,-66,53,'#178D7C'),(-20,-77,-31,'#269371')]:
        a+=g(p('M0 25 Q-66 -3 -8 -87 Q61 -28 0 25Z',co)+ln('M0 19L-6 -48','#238573',5),xx,yy,1,ang)
    return g(a+p('M-85 -6H85L65 108Q59 126 40 126H-40Q-59 126 -65 108Z','#D26447')+b(-95,-14,190,31,10,'#F09062')+ln('M-68 52Q-48 82 -27 52T13 52T53 52','#FFCA85',8),x,y,z)
def window(x,y,w,h):
    a=b(0,0,w,h,34,'#CBE8FB')+d(.78*w,.28*h,72,'#FFF0B7')
    for cx,cy in [(.2*w,.28*h),(.6*w,.49*h)]:
        a+=g(p('M-80 16C-78 -10 -53 -18 -34 -13C-18 -69 45 -54 52 -17Q97 -15 95 16Z',W),cx,cy)
    a+=p(f'M0 {h*.68} Q{w*.22} {h*.44} {w*.53} {h*.74}Q{w*.8} {h*.52} {w} {h*.61}V{h}H0Z','#98CEB4')
    a+=p(f'M0 {h*.84}Q{w*.24} {h*.60} {w*.56} {h*.87}Q{w*.8} {h*.65} {w} {h*.75}V{h}H0Z','#6FBAAA')
    a+=b(0,0,w,h,24,'none',26,'#FFFDFA')+b(w/2-9,0,18,h,0,W)+b(0,h*.42,w,14,0,W)+b(-30,h-4,w+60,32,14,'#E2A776')
    return g(a,x,y)
def shelves(x,y):
    a=b(-45,0,520,27,10,'#CF895C')+b(-23,27,476,15,7,'#E8B788')
    for i,co in enumerate(['#538CBF',T,'#F18663','#FFD055','#7194C1']):
        z=118+i%2*35
        a+=g(b(0,-z,41,z,5,co)+b(0,-z+23,41,9,0,'#FFF0C2')+b(0,-27,41,7,0,'#FFEBC3'),i*49,0,1,12 if i==4 else 0)
    return g(a+leaf(360,-69,.54),x,y)
def base():
    study=b(0,0,1920,1080,0,'#F9E5CB')+b(0,757,1920,323,0,'#F3D2AA')+window(79,44,632,661)+shelves(1428,303)
    study+=b(1244,812,676,268,0,'#B7795C')+b(1213,780,707,38,14,'#D49872')
    study+=leaf(1756,662,.93)+b(1415,698,178,82,23,'#FFC864')+ln('M1460 694V642Q1460 570 1553 577','#D18A40',13)+p('M1515 522Q1575 485 1617 557L1641 613L1482 598Z','#ED9371')
    study+=leaf(110,870,1.43)
    art('estudio',study)
    room=b(0,0,1920,1080,0,'#FFE7C6')+window(66,62,526,549)+shelves(1580,208)+b(0,760,1920,320,0,'#F1CCAB')
    room+=b(746,105,220,220,15,'#C78461')+b(760,119,192,192,5,W)+d(849,189,47,Y)+p('M780 274L823 217L880 254L919 210L933 283H780Z','#64C2B4')
    room+=b(790,495,1170,600,114,'#356993')+b(808,505,577,449,93,'#5D96C4')+b(1395,505,575,449,93,'#5D96C4')+b(780,914,1150,206,52,'#72ACD9')+b(724,768,183,350,76,'#4884AF')
    for xx,co in [(955,'#F9B354'),(1770,'#8ADCCD')]:room+=g(b(-131,-137,262,274,45,co)+ln('M-115 -82L80 115M-44 -122L121 43',W,12),xx,761,1,12 if xx>1000 else -13)
    art('sala',room)
    for i,t in enumerate(['Só mais um, pai','O que te preocupa?','A mesma meia hora','Pra que serve essa tela?','O que mais eu posso oferecer?']):
        co=[N,T,A,V,N][i]
        a=b(0,0,1920,1080,0,co)+d(-60,1110,476,'#254977' if i in (0,4) else '#326CA3')+d(1859,-165,410,'#377EA0' if i!=3 else '#725DB9')
        a+=star(317,334,1.1)+star(1583,671,.8)+star(1669,698,.35,W)+star(275,408,.4,W)
        a+=txt(t,960,644,129,W,0,1600)+b(795,735,330,16,8,Y)
        art('capitulo'+str(i),a)
    for key,t,w in [('depois','Um tempo depois',721),('outro','Já começou outro',730),('tirar','E se eu tirar a tela?',785),('casa','A cena da sua casa',780)]:
        label(key,t,w)
    art('curso',b(6,17,930,334,64,'#B87C54')+b(4,0,930,334,64,N)+txt('Transformando',469,136,110,W)+txt('o vilão em aliado',469,249,109,Y)+star(840,65,.65)+star(91,277,.45,M),948,360)
if __name__=='__main__':base()
