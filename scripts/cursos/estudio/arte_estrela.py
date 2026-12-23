"""Peças do quintal, da janela do jogo e do menu de direção."""
import re
import xml.etree.ElementTree as ET
from arte_barra_estudio import caixa
from arte_cena_viva import grava
from arte_oi_gato import dentro


def flor(x,y,cor):
    return (f'<g transform="translate({x} {y})">'
            + ''.join(f'<ellipse rx="10" ry="15" cy="-13" fill="{cor}" transform="rotate({a})"/>' for a in range(0,360,72))
            + '<circle r="9" fill="#ffbc33"/></g>')


def quintal():
    # Seis lajotas quadradas. As juntas e os tufos dão contraste sem indicar a solução.
    cena = '''<path fill="#b6edf9" d="M0 0H1920V1080H0Z"/>
    <circle cx="1607" cy="85" r="63" fill="#fff3a2"/>
    <path fill="#7acea2" d="M0 154Q254 35 513 132T1050 119Q1260 11 1580 152L1920 120V290H0Z"/>
    <path fill="#81d69a" d="M0 162Q260 107 606 166T1240 172Q1660 115 1920 174V1080H0Z"/>
    <path fill="#6fc98e" d="M0 680Q370 624 557 934Q1351 1046 1920 838V1080H0Z"/>
    <path fill="#fffdf7" d="M548 83a31 31 0 0 1 30-32q25-56 78-10q43-20 58 20q25 0 30 22Z M1240 69q13-31 43-21q43-65 91-5q42-3 50 26Z"/>
    <path fill="none" stroke="#ffe4bf" stroke-width="22" d="M0 164H1920"/>'''
    for x in range(0,1920,109):
        cena += f'<path fill="#fff6de" d="M{x} 210v-87l28-25 28 25v87Z"/>'
    for x,y,r in [(47,75,154),(199,29,123),(1851,72,173),(1730,10,99)]:
        cena+=f'<circle cx="{x}" cy="{y}" r="{r}" fill="#32ac78"/><circle cx="{x-24}" cy="{y-49}" r="{r*.86}" fill="#50c381"/>'
    for x,y in [(40,951),(1722,992),(1756,809),(1752,294),(436,976),(103,330),(540,473),(1249,1004),(650,1008),(1551,984),(1810,597)]:
        cena+=f'<g transform="translate({x} {y})"><path d="M0 0q-27-59 18-26q7-48 22-4q39-27 12 20Z" fill="#40ab70"/><path d="M70 16q7-20 17-3l16-7-8 14Z" fill="#baf285"/></g>'
    for j,(x,y) in enumerate([(105,907),(475,965),(1784,747),(1843,789),(1749,343),(550,442),(1604,997),(925,1009)]):
        cena+=flor(x,y,['#fffdf8','#ff7297','#ffe77d'][j%3])
    cena+=caixa(600,209,1080,752,49,'#459c79')+caixa(600,202,1080,748,49,'#d69e6e')+caixa(600,190,1080,748,49,'#ffdc96')
    for i in range(3):
        for j in range(2):
            x,y=636+i*340,246+j*340
            cena+=caixa(x,y-8,328,328,31,'#eaaa73')+caixa(x,y-17,328,328,31,'#fff6df' if (i+j)%2==0 else '#ffedce')
            cena+=f'<path d="M{x+18} {y+44}q0-41 33-41h75" stroke="#fff" stroke-width="9" fill="none" stroke-linecap="round"/>'
    grava('estrela-quintal',cena,1920,1080)
    for nome,cor in [('azul','#2876e3'),('laranja','#f47532')]:
        for eixo in ['lado','sobe']:
            x,y,w,h=(340,0,390,50) if eixo=='lado' else (0,-340,50,390)
            d=f'M25 {h-25}l{x} {y}'
            linha=f'<path d="{d}" stroke="white" stroke-width="26" stroke-linecap="round"/>'
            pontos='stroke-dasharray="1 25"' if nome=='laranja' else ''
            linha+=f'<path d="{d}" stroke="{cor}" stroke-width="16" stroke-linecap="round" {pontos}/>'
            for cx,cy in [(25,h-25),(w-25,25)]:
                linha+=f'<circle cx="{cx}" cy="{cy}" r="18" fill="white" stroke="{cor}" stroke-width="9"/>'
            grava(f'estrela-{nome}-{eixo}',linha,w,h)
    boneca=dentro('../flat-2d/prototipos/debinha-crianca')
    boneca=re.sub(r'<title.*?</desc>','',boneca,flags=re.S)
    # A figura do tabuleiro é independente do avatar que fala. Renomear também
    # as referências url(#...) para que o cenário não assuma o controle do rosto.
    boneca=boneca.replace('debinha-crianca-', 'estrela-passos-')
    boneca=boneca.replace('translate(184 270.44) rotate(10)','translate(184 270.44) rotate(34)').replace('translate(296 270.44) rotate(-10)','translate(296 270.44) rotate(-34)')
    boneca=boneca.replace('translate(214.0 417)','translate(214.0 417) rotate(6)').replace('translate(266.0 417)','translate(266.0 417) rotate(-6)')
    raiz=ET.fromstring('<svg>'+boneca+'</svg>')
    for grupo in raiz.iter():
        for filho in list(grupo):
            if filho.get('data-viseme','rest')!='rest' or 'display:none' in filho.get('style',''):
                grupo.remove(filho)
        for chave in list(grupo.attrib):
            if chave.startswith('data-'):
                del grupo.attrib[chave]
    grava('estrela-debinha',''.join(ET.tostring(g,encoding='unicode') for g in raiz),480,760)


def bola():
    # Gomos que se encontram fora do centro e sombra de contato no piso.
    grava('estrela-bola', '''<ellipse cx="101" cy="193" rx="74" ry="10" fill="#d99455" opacity=".40"/>
    <circle cx="100" cy="100" r="93" fill="#fff8dc"/>
    <path d="M7 100C7 56 37 19 79 9C52 25 44 52 55 77C31 88 23 111 20 148C11 134 7 118 7 100Z" fill="#159cce"/>
    <path d="M79 9C113 1 148 15 170 39C130 22 84 35 55 77C44 52 52 25 79 9Z" fill="#ffbf2b"/>
    <path d="M55 77C95 44 157 54 192 85C197 113 187 146 165 167C147 119 105 87 55 77Z" fill="#fa5456"/>
    <path d="M55 77C102 103 128 146 118 191C88 198 56 184 39 170C33 136 39 103 55 77Z" fill="#11b8c8"/>
    <path d="M55 77C39 103 33 136 39 170Q27 160 20 148C23 111 31 88 55 77Z" fill="#ffbe2d"/>
    <path d="M55 77C82 36 129 22 170 39Q186 57 192 85C153 63 107 53 55 77Z" fill="#fff6d5"/>
    <path d="M16 140C61 199 160 172 184 62C216 134 148 210 74 189Q33 178 16 140Z" fill="#48245e" opacity=".15"/>
    <path d="M25 77Q35 46 65 32" fill="none" stroke="#fffbe1" stroke-width="9" stroke-linecap="round" opacity=".72"/>
    <circle cx="100" cy="100" r="93" fill="none" stroke="#83385c" stroke-width="3.5"/>''',200,212)


def gerar():
    quintal()
    bola()
    jogo=dentro('faisca-cv-jogo-pronto')
    fundo=dentro('faisca-cv-cenario-praia')
    assert fundo in jogo
    grava('estrela-pronto',jogo.replace(fundo,dentro('faisca-cv-cenario-floresta')),960,600)
    # A ponta chega ao centro da próxima casa. A borda clara separa a seta do gramado.
    seta='<path d="M4 16H37V5L57 23L37 41V30H4Z" fill="#1459e8" stroke="#fff" stroke-width="4" stroke-linejoin="round"/>'
    grava('estrela-direita',seta,62,46)
    grava('estrela-cima','<g transform="translate(0 62) rotate(-90)">'+seta+'</g>',46,62)
    grava('estrela-rastro','<path d="M6 6H90" stroke="#1b56f5" stroke-width="5" stroke-linecap="round" stroke-dasharray="2 10"/><circle cx="6" cy="6" r="5" fill="#1b56f5"/>',96,12)
    # Mesmo menu. O foco marca a seta selecionada.
    menu=dentro('faisca-cv-oi-gato-menu-setas')
    menu=menu.replace('#f2f6ff','#ffffff').replace('x="297" y="278" width="88" height="88" rx="18" fill="#ffffff"', 'x="297" y="278" width="88" height="88" rx="18" fill="#f2f6ff"')
    grava('estrela-menu-cima',menu,312,312)
    grava('estrela-convite',caixa(6,6,361,42,17,'none','#fff',9)+caixa(6,6,361,42,17,'none','#ffac0a',5),373,54)


if __name__=='__main__':
    gerar()
