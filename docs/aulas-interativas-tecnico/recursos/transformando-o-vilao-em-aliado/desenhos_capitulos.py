"""Desenhos próprios das aulas 4 a 10: a meia, a curva, a chamada, o corredor, o mapa, as cartas e as ilhas.

Entram na galeria de `ilustracoes.py`. A caixa é a mesma (108 x 88) e o contorno vem de lá.
"""
import re
from pathlib import Path

def _texto(x,y,t,tam=11,cor='#142d53',peso=800,ancora='middle'):
    return f'<text x="{x}" y="{y}" font-family="Nunito,sans-serif" font-size="{tam}" font-weight="{peso}" fill="{cor}" stroke="none" text-anchor="{ancora}">{t}</text>'

MEIA='<path d="M0 0H15V17L6 26Q-5 33 -12 25Q-15 17 0 12Z" fill="#ffca45"/><path d="M1 6H14" stroke="#fff7d1"/>'
CAO='''<path d="M22 30Q8 26 9 44T24 56" fill="#8f5a32"/><path d="M76 30Q90 26 89 44T74 56" fill="#8f5a32"/>
<path d="M22 42Q20 14 49 14T76 42Q78 66 49 66T22 42Z" fill="#d79a5b"/><path d="M34 50Q34 38 49 38T64 50Q64 64 49 64T34 50Z" fill="#fbe3c1"/>
<circle cx="37" cy="33" r="3" fill="#142d53"/><circle cx="61" cy="33" r="3" fill="#142d53"/><path d="M43 42h12l-6 7Z" fill="#142d53"/>'''

def _curva(solta,fim,giro):
    """A mesma pista nas duas tentativas. Muda onde o dedo solta e onde o carro sai."""
    pista='M4 70H50Q82 70 82 40V4'
    return f'''<rect x="1" y="1" width="106" height="86" rx="9" fill="#a8dfb0"/>
<path d="{pista}" stroke="#142d53" stroke-width="27"/><path d="{pista}" stroke="#4d6284" stroke-width="22"/><path d="{pista}" stroke="#fff" stroke-width="1.8" stroke-dasharray="5 6"/>
<path d="M47 57V42" stroke-width="3"/><rect x="38" y="27" width="18" height="15" rx="3" fill="#2f7df0"/><path d="M43 35h8m-3-3 3 3-3 3" stroke="#fff" stroke-width="2"/>
<circle cx="{solta}" cy="70" r="5.5" fill="#ffd45c"/>
<g transform="translate({fim}) rotate({giro})"><rect x="-10" y="-6" width="20" height="12" rx="4" fill="#ff7b52"/><path d="M-2 -5V5M4 -5V5" stroke-width="2"/></g>'''

def _portoes(seta=None):
    base='''<path d="M2 78H106" stroke-width="3"/><rect x="4" y="30" width="100" height="47" rx="4" fill="#ffeccb"/><path d="M4 41H104" stroke-width="2"/>
<rect x="15" y="44" width="25" height="33" fill="#ff9a4d"/><path d="M27.500 44V77" stroke-width="2"/><rect x="57" y="44" width="25" height="33" fill="#4f86f0"/><path d="M69.500 44V77" stroke-width="2"/>
<path d="M94 77V60" stroke="#8a5a32" stroke-width="5"/><circle cx="94" cy="52" r="12" fill="#5cc78d"/>'''
    if seta: base+=f'<path d="M{seta} 5V33M{seta-8} 25L{seta} 34L{seta+8} 25" stroke="#142d53" stroke-width="8"/><path d="M{seta} 5V33M{seta-8} 25L{seta} 34L{seta+8} 25" stroke="#ff5e5e" stroke-width="4.5"/>'
    return base

SOFA='<path d="M8 80V44Q8 34 18 34H90Q100 34 100 44V80Z" fill="#7da7f2"/><rect x="3" y="50" width="17" height="30" rx="7" fill="#5e8be6"/><rect x="88" y="50" width="17" height="30" rx="7" fill="#5e8be6"/><rect x="20" y="58" width="68" height="17" rx="6" fill="#a9c6fa"/>'
PELUCIA='<g transform="translate(35 23) scale(.36)"><path fill="#ffae59" d="M18 42l3-27 13 9q13-5 24 0l14-9 3 27q0 20-28 20T18 42" stroke-width="7"/><rect x="25" y="56" width="42" height="40" rx="16" fill="#ffae59" stroke-width="7"/><path d="M28 38q5 6 10 0m16 0q5 6 10 0" stroke-width="7"/><path d="M34 62l12 7 12-7v16l-12-7-12 7Z" fill="#3f7bf0" stroke-width="6"/></g>'
def _quadro(miolo,mao=False):
    extra='<path d="M106 34L86 39Q78 41 80 46T90 48L106 47" fill="#e8b083"/>' if mao else ''
    return f'<g>{miolo}{extra}</g><rect x="2" y="16" width="104" height="70" rx="9" stroke-width="4"/>'

def _carta(x,y,bicho,agua,apagada,alvo):
    arvore='<path d="M22 27V20" stroke="#8a5a32" stroke-width="5"/><path d="M22 3Q32 4 31 13T22 22T13 13T22 3Z" fill="#5cc78d"/>'
    pedra='<path d="M10 27Q9 14 19 11T35 19Q37 27 34 27Z" fill="#b3bfd0"/><path d="M17 17q4-3 8-2" stroke-width="2"/>'
    rio='<path d="M5 33q4-4 8 0t8 0t8 0t8 0" stroke="#2f8bd8" stroke-width="3"/>' if agua else '<path d="M7 32H38" stroke="#6fb36f" stroke-width="3"/>'
    borda='#0f8f5f' if alvo else '#142d53'
    return f'<g transform="translate({x} {y})" opacity="{.28 if apagada else 1}"><rect width="45" height="39" rx="7" fill="{"#d9f7e4" if alvo else "#fffdf4"}" stroke="{borda}" stroke-width="{4.5 if alvo else 3}"/>{arvore if bicho=="a" else pedra}{rio}</g>'
def _cartas(fica='',fora=''):
    lugares=[('ac',6,3,'a',True),('pc',57,3,'p',True),('ab',6,46,'a',False),('pb',57,46,'p',False)]
    return ''.join(_carta(x,y,b,g,k in fora.split(),k in fica.split()) for k,x,y,b,g in lugares)

def _regua(amarelo,azul):
    chao='<rect x="1" y="1" width="106" height="86" rx="9" fill="#fff4de"/><path d="M12 8V80" stroke="#ff5e5e" stroke-width="4"/>'
    for m in range(1,5): chao+=f'<path d="M{12+m*21} 76V82" stroke-width="2.500"/>'+_texto(12+m*21,73,m,9)
    voo=lambda y,m,c,asa: f'<path d="M14 {y}H{2+m*21}" stroke="{c}" stroke-dasharray="4 5" stroke-width="3"/><path d="M{asa(m)[0]} {y-8}L{16+m*21} {y}L{asa(m)[0]} {y+8}L{asa(m)[0]+6} {y}Z" fill="{c}"/>'
    return chao+voo(24,amarelo,'#ffca45',lambda m:(m*21-8,))+voo(49,azul,'#58a6f5',lambda m:(m*21-3,))

def _marcas(rodadas=3):
    # Amarelo à frente na primeira. Azul nas outras duas.
    fundo='<rect x="1" y="1" width="106" height="86" rx="9" fill="#fff4de"/><path d="M24 6V82" stroke="#ff5e5e" stroke-width="4"/>'
    for n,(a,z) in enumerate([(92,70),(62,86),(66,95)]):
        y=17+n*27
        fundo+=_texto(12,y+5,f'{n+1}ª',12)
        if n>=rodadas: continue
        fundo+=f'<path d="M27 {y-6}H{a-7}" stroke="#e0a91c" stroke-dasharray="3 5" stroke-width="2.500"/><circle cx="{a}" cy="{y-6}" r="6" fill="#ffca45" stroke-width="2.500"/>'
        fundo+=f'<path d="M27 {y+8}H{z-7}" stroke="#3c86d8" stroke-dasharray="3 5" stroke-width="2.500"/><rect x="{z-6}" y="{y+2}" width="12" height="12" rx="2" fill="#58a6f5" stroke-width="2.500"/>'
    return fundo

def _avo(extra='',boca='M46 47q8 7 16 0'):
    return f'''<rect x="3" y="6" width="102" height="76" rx="11" fill="#315abe"/><rect x="10" y="13" width="88" height="62" rx="6" fill="#d6f2ff"/>
<path d="M26 75Q28 57 54 57T82 75Z" fill="#c884d8"/><circle cx="54" cy="20" r="8" fill="#e4e8ef"/><path d="M33 40Q30 19 54 19T75 40Q76 52 70 50H38Q32 52 33 40Z" fill="#e4e8ef"/>
<path d="M38 38Q38 27 54 27T70 38Q70 57 54 57T38 38Z" fill="#f4c9a2"/><circle cx="46" cy="39" r="5.500" fill="#fff" stroke-width="2.200"/><circle cx="62" cy="39" r="5.500" fill="#fff" stroke-width="2.200"/><path d="M51.500 39h5" stroke-width="2.200"/><circle cx="46" cy="39" r="1.300" fill="#142d53"/><circle cx="62" cy="39" r="1.300" fill="#142d53"/><path d="{boca}" stroke-width="2.600"/>{extra}'''

def _polvo(cor,manchas=''):
    bracos='M42 54Q38 74 23 72Q13 70 16 61M50 57Q49 79 37 81M58 57Q59 79 71 81M66 54Q70 74 85 72Q95 70 92 61'
    return f'''<path d="{bracos}" stroke-width="14"/><path d="{bracos}" stroke="{cor}" stroke-width="8.500"/>
<path d="M33 42Q29 7 54 7T75 42Q75 53 69 60Q54 67 39 60Q33 53 33 42Z" fill="{cor}"/>{manchas}<circle cx="46" cy="38" r="5.500" fill="#fff" stroke-width="2.200"/><circle cx="62" cy="38" r="5.500" fill="#fff" stroke-width="2.200"/>
<circle cx="46" cy="38.500" r="2" fill="#142d53"/><circle cx="62" cy="38.500" r="2" fill="#142d53"/><path d="M48 49q6 5 12 0" stroke-width="2.600"/>'''

def _pele(x,raios):
    """Um pedacinho da pele do polvo, visto de perto. Os mesmos saquinhos de cor, encolhidos ou esticados."""
    pontos=zip([(-9,-12),(8,-13),(-14,4),(3,2),(13,8),(-4,15)],raios)
    return f'<circle cx="{x}" cy="44" r="24.500" fill="#f8e3c4"/>'+''.join(f'<circle cx="{x+a}" cy="{44+b}" r="{q}" fill="#ff7b52" stroke-width="1.800"/>' for (a,b),q in pontos)

def _voo(escolhido=False):
    """O mapa do copiloto: reto passa pela chuva, a volta é mais longa e passa pelo posto."""
    reto,volta='M20 68L82 24','M20 68Q44 86 63 70Q86 58 88 34'
    rota=lambda d,cor,l,extra='': f'<path d="{d}" stroke="{cor}" stroke-width="{l}" {extra}/>'
    linhas=rota(reto,'#fff',3,'stroke-dasharray="5 6"')+(rota(volta,'#142d53',8)+rota(volta,'#ffd45c',4.5) if escolhido else rota(volta,'#fff',3,'stroke-dasharray="5 6"'))
    aviao='<g transform="translate({}) rotate({}) scale(.92)"><path d="M14 0Q14 -4 8 -4H-9L-14 -9H-16L-13 0L-16 9H-14L-9 4H8Q14 4 14 0Z" fill="#ff7b52" stroke-width="2.600"/><path d="M4 -4L-4 -15H-8L-5 -4M4 4L-4 15H-8L-5 4" fill="#ffb199" stroke-width="2.600"/></g>'
    return f'''<rect x="1" y="1" width="106" height="86" rx="9" fill="#7cc8f2"/>{linhas}
<path d="M70 21Q72 10 87 11Q102 11 103 22Q100 30 86 30T70 21Z" fill="#ffe0a0"/><path d="M88 20V9" stroke="#8a5a32" stroke-width="3.500"/><path d="M88 9Q80 2 75 8M88 9Q96 2 101 8M88 9Q88 3 92 2" stroke="#2fa06a" stroke-width="4"/>
<path d="M50 72Q52 63 65 63T80 72Q78 79 65 79T50 72Z" fill="#ffe0a0"/><rect x="58" y="54" width="13" height="18" rx="2.500" fill="#ff5e5e" stroke-width="2.600"/><path d="M61 59H68" stroke="#fff" stroke-width="3"/><path d="M71 60Q77 60 76 68" stroke-width="2.600"/>
<path d="M38 42Q31 42 32 35Q33 29 40 30Q43 22 51 24Q59 24 60 31Q67 31 66 38Q65 42 60 42Z" fill="#8fa0bd"/><path d="M40 47L37 54M49 47L46 54M58 47L55 54" stroke="#1f5fb8" stroke-width="3"/>
{aviao.format('86 38',-82) if escolhido else aviao.format('17 68',-20)}'''

def _pulo(sai,cai,passou=False):
    """O mesmo buraco. O ponto amarelo mostra onde o dinossauro saiu do chão."""
    dino='<g transform="translate({}) rotate({}) scale(.3)"><path fill="#5fc6a1" d="M18 51Q36 65 47 29Q53 7 72 8Q88 7 89 23Q104 24 100 36Q98 43 74 42L69 67V80H58V69L40 70V80H29L28 68Q16 64 9 43Z" stroke-width="8"/><circle fill="#193357" cx="76" cy="21" r="4" stroke="none"/></g>'
    x,y=cai; meio=(sai+x)/2
    return f'''<rect x="1" y="1" width="106" height="86" rx="9" fill="#cdeeff"/><path d="M3 60H52V85H11Q3 85 3 77ZM76 60H105V77Q105 85 97 85H76Z" fill="#7fd08c"/><path d="M52 60V85H76V60" fill="#5b4a6e"/>
<path d="M{sai} 57Q{meio} {8 if passou else 14} {x} {y}" stroke="#ff7b52" stroke-width="3" stroke-dasharray="4 5"/>
<circle cx="{sai}" cy="60" r="5.500" fill="#ffd45c"/>
{dino.format('72 33',0) if passou else dino.format('51 57',14)}'''

def _folha(passo):
    """As dobras do avião da avó, na ordem em que se dobra. O amarelo mostra o pedaço que vai dobrar.

    A folha tem a proporção de uma A4 em pé, e cada dobra cai no lugar em que cai no papel de verdade:
    os cantos chegam ao risco em 45 graus, e os lados do bico chegam de novo, na metade disso.
    """
    folha='<rect x="26" y="5" width="56" height="79" rx="2" fill="#fff"/>'
    risco='<path d="M54 {}V84" stroke="#8fa8cf" stroke-width="2.500" stroke-dasharray="4 4"/>'
    seta='stroke="#ff6d5c" stroke-width="4.500"'
    bico='<path d="M54 5L82 33V84H26V33Z" fill="#fff"/><path d="M54 5V33H26ZM54 5V33H82Z" fill="#cfe2ff"/>'
    fino='<path d="M54 5L82 72.600V84H26V72.600Z" fill="#fff"/><path d="M54 5V44.600L26 72.600ZM54 5V44.600L82 72.600Z" fill="#cfe2ff"/>'
    if passo=='meio': return folha+risco.format(5)+f'<path d="M35 47Q54 28 72 45M73 33V46H60" {seta}/>'
    if passo=='aberta': return folha+risco.format(5)
    if passo=='canto': return folha+risco.format(5)+f'<path d="M26 5H54L26 33Z" fill="#ffd45c"/><path d="M31 13Q45 15 48 31M40 26L48.500 33L53 23" {seta}/>'
    if passo=='cantos': return folha+risco.format(5)+f'<path d="M26 5H54L26 33ZM82 5H54L82 33Z" fill="#ffd45c"/><path d="M31 15L46 29M36.500 30.500L47 30L46.500 19.500M77 15L62 29M71.500 30.500L61 30L61.500 19.500" {seta}/>'
    if passo=='bico': return bico+risco.format(33)
    if passo=='lados': return bico+f'<path d="M54 5L26 33V72.600ZM54 5L82 33V72.600Z" fill="#ffd45c"/>'+risco.format(33)+f'<path d="M31 47L46 53M39 58L47 53.500L42 45M77 47L62 53M69 58L61 53.500L66 45" {seta}/>'
    if passo=='fecha': return fino+'<path d="M54 5L82 72.600V84H54Z" fill="#ffd45c"/>'+risco.format(5)+f'<path d="M72 63Q54 44 37 61M36 49V62H49" {seta}/>'
    if passo=='fechada': return '<path d="M100 72L22.300 39.800H9V72Z" fill="#fff"/><path d="M9 72H100" stroke-width="5"/>'
    if passo=='asa': return '<path d="M100 72L9 53.900V72Z" fill="#fff"/><path d="M100 72L22.300 39.800H9V53.900Z" fill="#ffd45c"/><path d="M100 72L9 53.900" stroke="#8fa8cf" stroke-width="2.500" stroke-dasharray="4 4"/>'+f'<path d="M28 30Q52 14 52 62M43 54L52 64L60 53" {seta}/>'
    # Pronto pra jogar: as duas asas abertas e o corpo embaixo, por onde se segura.
    return '<path d="M103 9L38 48L42 75L53 58Z" fill="#9fc0f2"/><path d="M103 9L5 33L38 48Z" fill="#fff"/><path d="M103 9L53 58L77 79Z" fill="#fff"/><path d="M8 58L22 53M14 74L29 67" stroke="#ff6d5c" stroke-width="4"/>'

def _ilhas(fica='',fora='',aviao=False):
    """Quatro ilhas do jogo do Dedé. Duas têm coqueiro, e essas duas são grandes. Só uma tem farol."""
    def ilha(x,y,k):
        grande,coqueiro,farol,pedra,bandeira=k
        w=44 if grande else 29; cx=x+24
        o=f'<ellipse cx="{cx}" cy="{y+33}" rx="{w/2}" ry="6.500" fill="#ffe0a0" stroke-width="2.600"/>'
        if coqueiro: o+=f'<path d="M{cx-8} {y+32}Q{cx-5} {y+22} {cx-7} {y+13}" stroke="#8a5a32" stroke-width="3.500"/><path d="M{cx-7} {y+12}Q{cx-15} {y+6} {cx-19} {y+13}M{cx-7} {y+12}Q{cx+1} {y+6} {cx+5} {y+13}M{cx-7} {y+12}Q{cx-7} {y+5} {cx-3} {y+4}" stroke="#2fa06a" stroke-width="3.600"/>'
        if farol: o+=f'<path d="M{cx+8} {y+32}L{cx+10} {y+15}H{cx+17}L{cx+19} {y+32}Z" fill="#fff" stroke-width="2.200"/><path d="M{cx+9} {y+25}H{cx+18}" stroke="#ff5e5e" stroke-width="4"/><path d="M{cx+9} {y+15}L{cx+13.5} {y+9}L{cx+18} {y+15}Z" fill="#ffd45c" stroke-width="2.200"/>'
        if pedra: o+=f'<path d="M{cx-9} {y+31}Q{cx-9} {y+20} {cx} {y+19}Q{cx+10} {y+20} {cx+9} {y+31}Z" fill="#b3bfd0" stroke-width="2.600"/>'
        if bandeira: o+=f'<path d="M{cx-4} {y+32}V{y+10}" stroke-width="3"/><path d="M{cx-4} {y+10}L{cx+11} {y+15}L{cx-4} {y+21}Z" fill="#ff7b6a" stroke-width="2.400"/>'
        return o
    # chave: grande, coqueiro, farol, pedra, bandeira
    lugares={'cf':(4,2,(1,1,1,0,0)),'c':(57,2,(1,1,0,0,0)),'b':(4,44,(0,0,0,0,1)),'p':(57,44,(0,0,0,1,0))}
    out='<rect x="1" y="1" width="106" height="86" rx="9" fill="#8fd3f5"/>'
    for nome,(x,y,k) in lugares.items():
        if nome in fica.split(): out+=f'<rect x="{x}" y="{y+1}" width="48" height="41" rx="8" fill="#d9f7e4" stroke="#0f8f5f" stroke-width="3.500"/>'
        out+=f'<g opacity="{.3 if nome in fora.split() else 1}">{ilha(x,y,k)}</g>'
    if aviao: out+='<g transform="translate(26 8) rotate(12) scale(.5)"><path d="M14 0Q14 -4 8 -4H-9L-14 -9H-16L-13 0L-16 9H-14L-9 4H8Q14 4 14 0Z" fill="#ff7b52"/><path d="M4 -4L-4 -15H-8L-5 -4M4 4L-4 15H-8L-5 4" fill="#ffb199"/></g>'
    return out

def _semana(*marcas):
    """Uma semana em sete quadradinhos. Cada marca é (dia, cor, desenho)."""
    o='<rect x="4" y="12" width="100" height="68" rx="9" fill="#fff"/><path d="M4 32V21Q4 12 13 12H95Q104 12 104 21V32Z" fill="#ff7b6a"/><path d="M26 6V18M82 6V18" stroke-width="5"/>'
    m=dict((d,(c,i)) for d,c,i in marcas)
    for d in range(7):
        x=8+d*13.4
        c,i=m.get(d,('#e4ecfa',''))
        o+=f'<rect x="{x:.1f}" y="40" width="11.500" height="32" rx="3.500" fill="{c}" stroke-width="{2.600 if d in m else 1.800}"/>'
        if i=='c': o+=f'<path d="M{x+5.7:.1f} 61Q{x-1:.1f} 55 {x+2.5:.1f} 51.500Q{x+4.5:.1f} 50.500 {x+5.7:.1f} 53Q{x+7:.1f} 50.500 {x+9:.1f} 51.500Q{x+12.4:.1f} 55 {x+5.7:.1f} 61Z" fill="#fff" stroke-width="1.600"/>'
        if i=='f': o+=f'<path d="M{x+2:.1f} 50H{x+9.5:.1f}V57H{x+6:.1f}L{x+3.5:.1f} 61V57H{x+2:.1f}Z" fill="#fff" stroke-width="1.600"/>'
        if i=='e': o+=f'<path d="M{x+5.7:.1f} 49L{x+7.2:.1f} 53.500H{x+10.5:.1f}L{x+8:.1f} 56.500L{x+9:.1f} 61L{x+5.7:.1f} 58.500L{x+2.5:.1f} 61L{x+3.5:.1f} 56.500L{x+1:.1f} 53.500H{x+4.3:.1f}Z" fill="#fff" stroke-width="1.400"/>'
    return o

def _foto(x,y,w,h):
    """A foto de mentirinha: o desenho do tucano, com moldura de foto."""
    e=h/72
    return (f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="8" fill="#fff"/><rect x="{x+7*e:.1f}" y="{y+7*e:.1f}" width="{w-14*e:.1f}" height="{h-20*e:.1f}" rx="4" fill="#bfe9ff"/>'
        f'<g transform="translate({x+w/2-5*e:.1f} {y+34*e:.1f}) scale({e:.3f})"><path d="M-14 14L-21 26L-6 21Z" fill="#183458"/><path d="M-15 16Q-20 -5 -4 -15Q10 -21 14 -6Q15 14 2 21Q-8 24 -15 16Z" fill="#26456e"/>'
        '<path d="M0 -2Q12 -4 12 5Q10 15 2 15Q-5 7 0 -2Z" fill="#fff" stroke-width="2.4"/><path d="M12 -13Q35 -17 38 1Q36 7 30 4Q26 -2 13 -1Z" fill="#ff9657"/><path d="M34 -5Q39 0 36 5" stroke-width="5"/>'
        '<circle cx="4" cy="-8" r="4.4" fill="#fff" stroke-width="2.4"/><path d="M4.500 -8v.1" stroke-width="4"/></g>')

def _rosto(x,y,cabelo):
    return (f'<circle cx="{x}" cy="{y}" r="11" fill="#ffdcb8"/><path d="M{x-11} {y-1}Q{x-10} {y-12} {x} {y-12}Q{x+10} {y-12} {x+11} {y-1}Q{x+3} {y-3} {x} {y-6}Q{x-3} {y-3} {x-11} {y-1}Z" fill="{cabelo}" stroke-width="2.6"/>'
        f'<path d="M{x-4} {y+2}v.1M{x+4} {y+2}v.1" stroke-width="3.6"/><path d="M{x-3} {y+6}q3 2.500 6 0" stroke-width="2"/>')

def _ceu(id_miolo,cor='#8fd3fa'):
    return f'<rect x="1" y="1" width="106" height="86" rx="9" fill="{cor}"/>'+id_miolo

JATO='<path d="M14 0Q14 -4 8 -4H-9L-14 -9H-16L-13 0L-16 9H-14L-9 4H8Q14 4 14 0Z" fill="#fff" stroke-width="2.600"/><path d="M4 -4L-4 -15H-8L-5 -4M4 4L-4 15H-8L-5 4" fill="#d6e4f8" stroke-width="2.600"/>'
def _risco():
    """O risco começa um pouco atrás do avião: a água precisa esfriar antes de virar gelo."""
    return _ceu('<path d="M15 74L38 59" stroke="#fff" stroke-width="14" opacity=".55"/><path d="M14 75L70 37" stroke="#fff" stroke-width="7.500"/>'
      '<g transform="translate(88 25) rotate(-34) scale(.95)">'+JATO+'</g><path d="M20 27Q14 27 15 21Q16 15 22 16Q25 9 32 12Q39 12 39 18Q45 18 44 24Q43 27 39 27Z" fill="#fff" stroke-width="2.600"/>')
def _gelinho(x,y,r):
    return f'<path d="M{x-r} {y}H{x+r}M{x-r/2:.1f} {y-r*.87:.1f}L{x+r/2:.1f} {y+r*.87:.1f}M{x-r/2:.1f} {y+r*.87:.1f}L{x+r/2:.1f} {y-r*.87:.1f}" stroke="#fff" stroke-width="2.800"/>'
def _motor():
    """De trás pra frente: ar quente saindo do motor, gotas e, mais longe, os cristais de gelo."""
    gotas=''.join(f'<path d="M{x} {y-5}Q{x+5} {y+1} {x} {y+4}Q{x-5} {y+1} {x} {y-5}Z" fill="#d9f3ff" stroke-width="1.800"/>' for x,y in [(47,33),(51,55),(41,46)])
    gelos=''.join(_gelinho(*g) for g in [(12,30,6),(25,38,6.5),(10,52,6.5),(26,58,6),(16,69,5.5),(31,24,5)])
    return _ceu(gelos+gotas+'<path d="M66 33Q61 30 57 33M66 44Q60 41 55 44M66 55Q61 52 57 55" stroke="#ff8a4a" stroke-width="4"/>'
      '<path d="M70 28H92Q104 34 104 44T92 60H70Q65 52 65 44T70 28Z" fill="#fff"/><path d="M92 28Q86 44 92 60" stroke-width="3"/><path d="M77 28L82 15H97L93 28Z" fill="#c4d3ea"/>','#4b8fe0')
FLOCO='<path d="M0 -15V15M-13 -7.500L13 7.500M-13 7.500L13 -7.500M-4 -12L0 -8L4 -12M-4 12L0 8L4 12" stroke="#2f7fd6" stroke-width="3.200"/>'
def _pagina(x,miolo,larg=48,topo='#cfe2ff'):
    return f'<rect x="{x}" y="6" width="{larg}" height="76" rx="7" fill="#fff"/><path d="M{x} 20V13Q{x} 6 {x+7} 6H{x+larg-7}Q{x+larg} 6 {x+larg} 13V20Z" fill="{topo}"/>'+miolo
def _duaspaginas():
    fumaca='<path d="M16 49Q9 49 10 42Q11 36 17 37Q20 29 28 31Q36 30 37 37Q44 37 43 44Q42 49 37 49Z" fill="#a9b1c1" stroke-width="2.600"/>'
    linhas=lambda x: f'<path d="M{x} 60H{x+32}M{x} 70H{x+22}" stroke="#9fb2cf" stroke-width="3.500"/>'
    return _pagina(3,fumaca+linhas(11))+_pagina(57,'<g transform="translate(81 39)">'+FLOCO+'</g>'+linhas(65))
def _paginanuvem():
    nuvem='<path d="M12 18Q8 18 9 14Q9 11 13 11.500Q15 8 19 9Q23 9 24 12Q28 12 27 15.500Q26 18 23 18Z" fill="#fff" stroke-width="1.800"/>'
    return _pagina(4,nuvem+'<path d="M35 13.500H70" stroke="#142d53" stroke-width="3.500"/><rect x="12" y="27" width="50" height="38" rx="4" fill="#4b8fe0" stroke-width="2.600"/>'
      +''.join(_gelinho(*g) for g in [(20,54,3.500),(28,50,3.500),(27,59,3)])+'<path d="M34 49L42 45" stroke="#d9f3ff" stroke-width="3" stroke-dasharray="1 4"/><g transform="translate(51 40) rotate(-26) scale(.52)">'+JATO+'</g>'
      '<path d="M70 32H96M70 43H96M70 54H90M12 74H84" stroke="#9fb2cf" stroke-width="3.500"/>',100,'#ffd45c')
def _congelador():
    puf=lambda x,y,s: f'<g transform="translate({x} {y}) scale({s})"><path d="M-14 6Q-21 6 -20 0Q-19 -6 -13 -5Q-10 -12 -2 -10Q6 -12 8 -5Q15 -5 15 1Q14 6 9 6Z" fill="#fff" stroke="#9cc6e8" stroke-width="2.600"/></g>'
    return ('<rect x="22" y="3" width="50" height="82" rx="8" fill="#e9f1fb"/><rect x="28" y="9" width="38" height="25" rx="3" fill="#7cc8f2"/><path d="M28 24H66" stroke-width="2.500"/><rect x="33" y="15" width="11" height="9" fill="#fff" stroke-width="2"/><rect x="49" y="13" width="11" height="11" fill="#ffb258" stroke-width="2"/>'
      '<path d="M22 41H72" /><path d="M64 51V66" stroke-width="4.500"/><path d="M70 6L98 1V42L70 37Z" fill="#cfdcee"/><path d="M92 14V27" stroke-width="4"/>'+puf(38,39,.85)+puf(56,43,.95)+puf(27,50,.7)+puf(46,54,.75))
def _preto(t='',fio=2.6):
    """O avião preto visto de cima: corpo comprido, asa em triângulo e dois motores."""
    return f'<g transform="{t}" stroke-width="{fio}"><path d="M8 -4L-28 -26H-36L-31 0L-36 26H-28L8 4Z" fill="#3c4964"/><path d="M50 0L26 -4.500H-6L-46 -4L-42 0L-46 4L-6 4.500H26Z" fill="#26314a"/><path d="M-6 -18L-11 -21.500H-36V-14.500H-11ZM-6 18L-11 21.500H-36V14.500H-11Z" fill="#5b6a88"/><path d="M34 -1.500L26 -1.800V1.800L34 1.500Z" fill="#9fd8ff" stroke-width="1.200"/></g>'
def _foguete(t='',fogo=True,fio=2.6):
    """O avião de foguete visto de cima: corpo fino, asa curtinha e fogo atrás."""
    chama='<path d="M-40 -5L-58 -2.500L-52 0L-58 2.500L-40 5Z" fill="#ff8a4a"/><path d="M-40 -2.500L-49 0L-40 2.500Z" fill="#ffd45c" stroke="none"/>' if fogo else ''
    return f'<g transform="{t}" stroke-width="{fio}">{chama}<path d="M4 -5L-8 -19H-17L-14 -5ZM4 5L-8 19H-17L-14 5Z" fill="#3c4964"/><path d="M-27 -5L-34 -14H-40L-38 -5ZM-27 5L-34 14H-40L-38 5Z" fill="#3c4964"/><path d="M50 0Q40 -5 28 -6H-40V6H28Q40 5 50 0Z" fill="#26314a"/><path d="M33 -2L25 -3V3L33 2Z" fill="#9fd8ff" stroke-width="1.200"/></g>'
def _videocampeao(so_um=False):
    brilho='<path d="M62 18V26M58 22H66M88 20V28M84 24H92M86 47V55M82 51H90" stroke="#ffd45c" stroke-width="3.200"/>'
    vazio='<rect x="58" y="21" width="34" height="33" rx="5" stroke="#6b8fb8" stroke-dasharray="4 4" stroke-width="2.600"/>'+_texto(75,45,'?',21,'#315abe')
    return ('<rect x="5" y="6" width="98" height="72" rx="10" fill="#315abe"/><rect x="12" y="13" width="84" height="49" rx="5" fill="#cdf1ff"/>'
      +(_preto('translate(35 38) rotate(-90) scale(.42)',4)+vazio if so_um else brilho+_preto('translate(53 38) rotate(-14) scale(.7)',3.4))
      +'<path d="M18 70H90" stroke="#9dc0ff"/><circle cx="34" cy="70" r="4.500" fill="#fff"/>')
def _museu():
    """As barras guardam a proporção das velocidades: 3.529 e 7.274 quilômetros por hora."""
    return _pagina(4,'<path d="M10 17.500V12L18 8L26 12V17.500Z" fill="#fff" stroke-width="1.800"/><path d="M35 13.500H76" stroke="#142d53" stroke-width="3.500"/>'
      +_preto('translate(30 36) scale(.38)',4.4)+_foguete('translate(32 64) scale(.38)',True,4.4)
      +'<rect x="55" y="31" width="20.400" height="10" rx="3" fill="#8fa8cf" stroke-width="2.200"/><rect x="55" y="59" width="42" height="10" rx="3" fill="#ff8a4a" stroke-width="2.200"/>',100,'#8fd9c2')
def _carona():
    """O avião de foguete sobe preso embaixo da asa de um avião grande e é solto lá no alto."""
    return _ceu('<path d="M8 30Q9 20 22 20H86Q101 22 103 30Q100 38 86 38H24Q11 37 8 30Z" fill="#fff"/><path d="M12 24L5 5H18L31 20Z" fill="#c4d3ea"/><path d="M95 25H88V30H100" fill="#9fd8ff" stroke-width="2.200"/>'
      '<path d="M66 31H44L28 47H42Z" fill="#c4d3ea"/><path d="M41 47V55M50 43V55" stroke-width="2.600"/><g transform="translate(46 59) scale(.66)" stroke-width="3.600"><path d="M-22 -4L-31 -14H-37L-33 -4Z" fill="#3c4964"/><path d="M36 1Q28 -5 14 -5H-34V5H14Q28 6 36 1Z" fill="#26314a"/><path d="M2 2L-14 9H-20L-12 2Z" fill="#3c4964"/><path d="M22 -3L15 -4V0H25Z" fill="#9fd8ff" stroke-width="1.200"/></g>'
      '<path d="M16 79Q10 79 11 74Q12 69 18 70Q21 65 27 67Q34 67 34 72Q39 73 38 77Q37 79 34 79Z" fill="#fff" stroke-width="2.600"/>')
def _peixe():
    return ('<rect x="4" y="12" width="100" height="72" rx="9" fill="#2f5fa8"/><path d="M6 24Q18 18 30 24T54 24T78 24T102 24V75Q102 82 95 82H13Q6 82 6 75Z" fill="#4b8fe0" stroke="none"/><path d="M8 72H100V75Q100 80 94 80H14Q8 80 8 75Z" fill="#ffe0a0" stroke="none"/>'
      '<path d="M24 74Q20 62 25 52M30 74Q34 64 30 58" stroke="#5cc78d" stroke-width="4.500"/><path d="M80 50L95 40V62Z" fill="#ff9657"/><path d="M42 51Q56 34 74 42Q82 46 82 51Q82 57 74 60Q56 68 42 51Z" fill="#ffb258"/><circle cx="55" cy="49" r="3" fill="#142d53" stroke="none"/><path d="M66 45Q71 51 66 57" stroke-width="2.600"/>'
      +_texto(38,40,'?',20,'#fff'))

CAPITULOS={
 # A avó aprendendo o avião de papel pela chamada, e as dobras que o Dedé explica.
 'avodobra':_avo('<path d="M36 58H72V75H36Z" fill="#fff"/><path d="M54 60V74" stroke="#8fa8cf" stroke-width="2.200" stroke-dasharray="3 3"/><circle cx="87" cy="24" r="11" fill="#ffd45c"/>'+_texto(87,29.5,'?',16),'M47 50h12'),
 'avobico':_avo('<path d="M80 26L97 43V70H63V43Z" fill="#fff"/><path d="M80 26V43H63ZM80 26V43H97Z" fill="#cfe2ff" stroke-width="2.600"/><path d="M80 45V69" stroke="#8fa8cf" stroke-width="2.200" stroke-dasharray="3 3"/>'),
 'avoaviao':_avo('<g transform="translate(43 44) scale(.44)" stroke-width="6.500"><path d="M103 9L38 48L42 75L53 58Z" fill="#9fc0f2"/><path d="M103 9L5 33L38 48Z" fill="#fff"/><path d="M103 9L53 58L77 79Z" fill="#fff"/></g>'),
 'folhameio':_folha('meio'),
 'folhaaberta':_folha('aberta'),
 'folhacanto':_folha('canto'),
 'folhacantos':_folha('cantos'),
 'folhabico':_folha('bico'),
 'folhalados':_folha('lados'),
 'folhafecha':_folha('fecha'),
 'folhafechada':_folha('fechada'),
 'folhaasa':_folha('asa'),
 'folhaoutraasa':'<g transform="matrix(-1 0 0 1 108 0)">'+_folha('asa')+'</g>',
 'folhapronta':_folha('pronta'),
 'recadonovo':'<rect x="6" y="3" width="96" height="82" rx="11" fill="#315abe"/><rect x="12" y="10" width="84" height="66" rx="5" fill="#eaf6ff"/><path d="M16 15H92V63H46L36 72V63H16Z" fill="#c9f3d6"/>'+_texto(54,26.500,'Hoje não vou,',7.200)+_texto(54,37,'tô com dor de',7.200)+_texto(54,47.500,'cabeça. Amanhã',7.200)+_texto(54,58,'eu jogo!',7.200),
 # Pesquisa: dois gelinhos pra comparar e o "dinossauro da ilha", que tem nome de filme.
 'gelo':'<path d="M8 22H46L42 78H12Z" fill="#dff4ff"/><path d="M10 40H44L42 78H12Z" fill="#7cc8f2"/><rect x="19" y="34" width="17" height="16" rx="4" fill="#fff" transform="rotate(-9 27 42)"/><ellipse cx="80" cy="66" rx="25" ry="10" fill="#fff"/><ellipse cx="80" cy="64" rx="15" ry="5" fill="#dfe8f6" stroke-width="2"/><rect x="71" y="45" width="18" height="17" rx="4" fill="#d6f2ff"/>',
 'ilhadino':'<rect x="3" y="6" width="102" height="76" rx="10" fill="#315abe"/><rect x="10" y="13" width="88" height="62" rx="5" fill="#9fdcf7"/><path d="M12 60Q28 44 52 47T96 58V61H12Z" fill="#ffe0a0" stroke-width="2.600"/><g transform="translate(33 15) scale(.42)"><path fill="#5fc6a1" d="M18 51Q36 65 47 29Q53 7 72 8Q88 7 89 23Q104 24 100 36Q98 43 74 42L69 67V80H58V69L40 70V80H29L28 68Q16 64 9 43Z" stroke-width="7"/><circle fill="#193357" cx="76" cy="21" r="4" stroke="none"/></g>',
 'filmedino':'<rect x="3" y="6" width="102" height="76" rx="10" fill="#315abe"/><rect x="10" y="13" width="88" height="62" rx="5" fill="#9fdcf7"/><path d="M12 60Q28 44 52 47T96 58V61H12Z" fill="#ffe0a0" stroke-width="2.600"/><g transform="translate(33 15) scale(.42)"><path fill="#5fc6a1" d="M18 51Q36 65 47 29Q53 7 72 8Q88 7 89 23Q104 24 100 36Q98 43 74 42L69 67V80H58V69L40 70V80H29L28 68Q16 64 9 43Z" stroke-width="7"/><circle fill="#193357" cx="76" cy="21" r="4" stroke="none"/></g><rect x="10" y="59" width="88" height="16" fill="#142d53" stroke="none"/>'+_texto(54,70.300,'Ilha Perdida • o filme',7,'#ffd45c'),
 # Criação: o cartaz que dá pra ler de dois jeitos e a bandeja de brigadeiro.
 'cartazpreco':'<rect x="10" y="6" width="88" height="76" rx="7" fill="#fff4c8"/><g fill="#ff8f63"><circle cx="28" cy="29" r="9"/><circle cx="46" cy="29" r="9"/><circle cx="64" cy="29" r="9"/><circle cx="82" cy="29" r="9"/></g>'+_texto(54,66,'4 por 25',16.500),
 'brigadeiro':'<path d="M6 60H102L93 78H15Z" fill="#cfdcf2"/><g><path d="M14 60L18 48H36L40 60ZM41 60L45 48H63L67 60ZM68 60L72 48H90L94 60Z" fill="#ff8fb0"/><circle cx="27" cy="42" r="12" fill="#6b4028"/><circle cx="54" cy="42" r="12" fill="#6b4028"/><circle cx="81" cy="42" r="12" fill="#6b4028"/></g><path d="M22 38l3 3M30 45l3 1M50 37l3 2M57 45l3-2M77 38l2 3M85 44l3-1" stroke="#ffd9b0" stroke-width="2.500"/>',
 # O jogo do Dedé: as quatro ilhas, as que têm coqueiro e a que tem coqueiro e farol.
 'ilhas':_ilhas(),
 'ilhascoqueiro':_ilhas('cf c','b p'),
 'ilhafarol':_ilhas('cf','c b p',aviao=True),
 'cartaspedra':_cartas('pc pb','ac ab'),
 'cartaslonge':_cartas('pb','ac pc ab'),
 'lixo':'<path d="M34 26Q10 40 14 66Q17 82 54 82T94 66Q98 40 74 26Z" fill="#4d6284"/><path d="M34 26Q44 18 40 8L54 15L68 8Q64 18 74 26Q54 33 34 26Z" fill="#6c82a6"/><path d="M30 44Q26 56 31 66" stroke="#a9bad6" stroke-width="4"/>',
 # Os três dias da semana: com tempo (coração), corrido (balão) e sem poder parar (estrela).
 'semana3':_semana((1,'#ffd45c','f'),(3,'#b3a6f5','e'),(5,'#8fd9c2','c')),
 'semanatempo':_semana((5,'#8fd9c2','c')),
 'semanaum':_semana((1,'#ffd45c','f')),
 'garfo':'<g transform="rotate(-14 54 44)"><path d="M6 44H66" stroke-width="13"/><path d="M6 44H66" stroke="#cfdcf2" stroke-width="7.500"/><path d="M67 28H98M67 38.500H102M67 49.500H102M67 60H98M67 28V60" stroke-width="8"/><path d="M67 28H98M67 38.500H102M67 49.500H102M67 60H98M67 28V60" stroke="#cfdcf2" stroke-width="3.600"/></g><path d="M20 14Q34 6 50 10M12 24Q20 18 28 18M56 80Q72 82 86 74" stroke="#8fb4ee" stroke-width="3.500"/>',
 'duaspartes':'<rect x="6" y="10" width="96" height="31" rx="9" fill="#ffd45c"/><rect x="6" y="48" width="96" height="31" rx="9" fill="#8fd9c2"/>'+_texto(54,30.300,'Onde olhar',12.500)+_texto(54,67.500,'Me conta depois',10),
 'termometro':'<g transform="rotate(38 54 44)"><rect x="45" y="0" width="18" height="66" rx="9" fill="#fff"/><path d="M54 16V66" stroke="#ff5e5e" stroke-width="6"/><circle cx="54" cy="72" r="13" fill="#ff5e5e"/><path d="M63 20H57M63 31H57M63 42H57" stroke-width="2.200"/></g>',
 # O voo do copiloto (os dois caminhos e o escolhido), a curva completa e o pulo do dinossauro.
 'mapavoo':_voo(),
 'mapavolta':_voo(True),
 'curva3':_curva(16,'82 13',-90),
 'pulocedo':_pulo(20,(62,56)),
 'pulocerto':_pulo(46,(86,36),True),
 # O polvo antes e depois de esticar os saquinhos de cor. A pele de perto mostra o mesmo saquinho encolhido e esticado.
 'polvo':_polvo('#f3dcb8'),
 'polvocor':_polvo('#ff8f63','<g fill="#d9482b" stroke="none"><circle cx="43" cy="21" r="4"/><circle cx="58" cy="16" r="3.200"/><circle cx="66" cy="26" r="3.800"/><circle cx="54" cy="27" r="2.600"/></g>'),
 'saquinhos':_pele(27,[2,2.4,2.2,2.6,2,2.4])+_pele(81,[6.8,7.4,6.4,7.2,5.6,6.2]),
 # Só uma pontinha amarela aparece na boca: a meia inteira é a descoberta da Debinha.
 'caopano':CAO+'<path d="M42 55Q49 60 57 54L60 68Q55 77 48 70Q43 73 40 66Z" fill="#ffca45"/><path d="M46 60L47 67" stroke="#fff7d1" stroke-width="2.500"/>',
 'caocama':'<path d="M6 58Q6 40 54 40T102 58V70Q102 82 54 82T6 70Z" fill="#e36f5a"/><ellipse cx="54" cy="57" rx="38" ry="12" fill="#ffd9c9"/><g transform="translate(52 30) rotate(28)">'+MEIA+'</g>',
 'umameia':'<g transform="translate(50 12) scale(2.1)">'+MEIA+'</g>',
 'voltavideo':'<rect x="5" y="8" width="98" height="66" rx="10" fill="#315abe"/><rect x="12" y="15" width="84" height="45" rx="5" fill="#cdf1ff"/><path d="M50 27L38 37.500 50 48ZM66 27L54 37.500 66 48Z" fill="#ff9f67"/><path d="M18 67H90" stroke="#9dc0ff"/><circle cx="42" cy="67" r="4.500" fill="#fff"/>',
 'pausavideo':'<rect x="5" y="8" width="98" height="66" rx="10" fill="#315abe"/><rect x="12" y="15" width="84" height="45" rx="5" fill="#cdf1ff"/><path d="M45 26V49M62 26V49" stroke="#ff8a4a" stroke-width="9"/><path d="M18 67H90" stroke="#9dc0ff"/><circle cx="66" cy="67" r="4.500" fill="#fff"/>',
 'fila':'<rect x="4" y="14" width="29" height="46" rx="6" fill="#ffcf70"/><path d="M14 30V44L25 37Z" fill="#fff"/><rect x="39" y="14" width="29" height="46" rx="6" fill="#8fd9c2"/><path d="M49 30V44L60 37Z" fill="#fff"/><rect x="74" y="14" width="29" height="46" rx="6" fill="#b3a6f5"/><path d="M84 30V44L95 37Z" fill="#fff"/><path d="M16 75H88M80 67L89 75L80 83" stroke="#ff6d5c" stroke-width="5"/>',
 'parceria':'<rect x="4" y="5" width="100" height="78" rx="11" fill="#315abe"/><rect x="11" y="12" width="86" height="64" rx="6" fill="#dff4ff"/><rect x="11" y="12" width="86" height="19" rx="6" fill="#ffd45c"/>'+_texto(54,25.500,'Parceria paga',9.500)+'<g transform="translate(29 32) scale(.46)"><path d="M18 58V48C18 24 34 12 54 12S90 24 90 48V58" stroke-width="9"/><rect x="10" y="50" width="24" height="36" rx="9" fill="#ff9f67" stroke-width="7"/><rect x="74" y="50" width="24" height="36" rx="9" fill="#ff9f67" stroke-width="7"/></g>',
 'pneus':'<circle cx="29" cy="44" r="24" fill="#40506e"/><circle cx="29" cy="44" r="11" fill="#d7e0ee"/><circle cx="80" cy="44" r="24" fill="#40506e" stroke-dasharray="7 4" stroke-width="7"/><circle cx="80" cy="44" r="21" fill="#40506e" stroke="none"/><circle cx="80" cy="44" r="11" fill="#ffd45c"/><path d="M12 80H46M63 80H97" stroke="#7a8dac"/>',
 'curva1':_curva(66,'93 73',4),
 'curva2':_curva(32,'98 27',-68),
 'avo':_avo(),
 'avoduvida':_avo('<circle cx="86" cy="24" r="11" fill="#ffd45c"/>'+_texto(86,29.5,'?',16),'M47 50h12'),
 'vaso':'<path d="M54 52V24M54 40Q34 40 32 22Q52 22 54 40ZM54 32Q74 32 78 12Q56 12 54 32Z" fill="#5cc78d"/><path d="M30 52H78L72 82H36Z" fill="#e8814f"/><path d="M27 50H81V60H27Z" fill="#f49a68"/>',
 'recado':'<rect x="20" y="3" width="68" height="82" rx="11" fill="#315abe"/><rect x="26" y="12" width="56" height="62" rx="5" fill="#eaf6ff"/><path d="M32 22H76V46H52L43 55V46H32Z" fill="#ffd45c"/>'+_texto(54,37.500,'Não vou.',7.800)+'<path d="M48 80H60" stroke="#fff"/>',
 'audio':'<rect x="4" y="22" width="100" height="44" rx="22" fill="#4ebd93"/><circle cx="27" cy="44" r="13" fill="#fff"/><path d="M23 37V51L34 44Z" fill="#142d53"/><path d="M49 38V50M57 32V56M65 39V49M73 30V58M81 37V51M89 41V47" stroke="#fff" stroke-width="4"/>',
 'corredor':_regua(4,3),
 'corredoramarelo':'<rect x="1" y="1" width="106" height="86" rx="9" fill="#fff4de"/><path d="M12 8V80" stroke="#ff5e5e" stroke-width="4"/><path d="M14 44H78" stroke="#e0a91c" stroke-dasharray="4 5" stroke-width="3"/><path d="M76 36L100 44L76 52L82 44Z" fill="#ffca45"/>',
 'borboletas':'<g transform="translate(28 24)"><path d="M0 -2Q-15 -18 -17 -4Q-18 6 0 3Z" fill="#ffca45"/><path d="M0 -2Q15 -18 17 -4Q18 6 0 3Z" fill="#ffca45"/><path d="M0 2Q-13 4 -10 14Q-4 18 0 5Z" fill="#ff9d5c"/><path d="M0 2Q13 4 10 14Q4 18 0 5Z" fill="#ff9d5c"/><path d="M0 -7V11" stroke-width="4"/><path d="M0 -8L-4 -14M0 -8L4 -14" stroke-width="2"/></g><g transform="translate(80 24)"><path d="M0 -2Q-15 -18 -17 -4Q-18 6 0 3Z" fill="#ffca45"/><path d="M0 -2Q15 -18 17 -4Q18 6 0 3Z" fill="#ffca45"/><path d="M0 2Q-13 4 -10 14Q-4 18 0 5Z" fill="#ff9d5c"/><path d="M0 2Q13 4 10 14Q4 18 0 5Z" fill="#ff9d5c"/><path d="M0 -7V11" stroke-width="4"/><path d="M0 -8L-4 -14M0 -8L4 -14" stroke-width="2"/></g><g transform="translate(28 64)"><path d="M0 -2Q-15 -18 -17 -4Q-18 6 0 3Z" fill="#ffca45"/><path d="M0 -2Q15 -18 17 -4Q18 6 0 3Z" fill="#ffca45"/><path d="M0 2Q-13 4 -10 14Q-4 18 0 5Z" fill="#ff9d5c"/><path d="M0 2Q13 4 10 14Q4 18 0 5Z" fill="#ff9d5c"/><path d="M0 -7V11" stroke-width="4"/><path d="M0 -8L-4 -14M0 -8L4 -14" stroke-width="2"/></g><g transform="translate(80 64)"><path d="M0 -2Q-15 -18 -17 -4Q-18 6 0 3Z" fill="#ffca45"/><path d="M0 -2Q15 -18 17 -4Q18 6 0 3Z" fill="#ffca45"/><path d="M0 2Q-13 4 -10 14Q-4 18 0 5Z" fill="#ff9d5c"/><path d="M0 2Q13 4 10 14Q4 18 0 5Z" fill="#ff9d5c"/><path d="M0 -7V11" stroke-width="4"/><path d="M0 -8L-4 -14M0 -8L4 -14" stroke-width="2"/></g>',
 'corredorsoum':'<rect x="1" y="1" width="106" height="86" rx="9" fill="#fff4de"/><path d="M12 8V80" stroke="#ff5e5e" stroke-width="4"/><path d="M14 28H78" stroke="#e0a91c" stroke-dasharray="4 5" stroke-width="3"/><path d="M76 20L100 28L76 36L82 28Z" fill="#ffca45"/><path d="M20 52L44 60L20 68L26 60Z" fill="#58a6f5" stroke-dasharray="4 4"/>'+_texto(74,67,'?',26),
 'marcaszero':_marcas(0),
 'marcasuma':_marcas(1),
 'marcas':_marcas(),
 'portoes':_portoes(),
 'portoesmeio':_portoes(48),
 'portoescerto':_portoes(69),
 'sofagato':_quadro(SOFA+PELUCIA),
 'sofamao':_quadro(SOFA,mao=True),
 'sofavazio':_quadro(SOFA),
 'cartas':_cartas(),
 'cartasagua':_cartas('ac pc','ab pb'),
 'cartasarvore':_cartas('ac','pc ab pb'),
 'cartasarvores':_cartas('ac ab','pc pb'),
 'cartasnenhuma':_cartas('','ac pc ab pb'),
 'gatomochila':'<path d="M34 24Q34 6 54 6T74 24" stroke-width="5"/><path d="M58 24L62 8L72 17L82 10L84 28" fill="#ffae59"/><rect x="22" y="22" width="64" height="60" rx="15" fill="#4f86f0"/><rect x="31" y="49" width="46" height="25" rx="7" fill="#86adf7"/><path d="M31 57H77" stroke-width="2.500"/><path d="M22 38Q12 42 13 62M86 38Q96 42 95 62" stroke-width="5"/>',
 # O dinossauro ainda sem a asa, na folha que escorrega: é o que a Debinha não consegue desenhar.
 'dinofolha':'<g transform="rotate(-9 54 44)"><rect x="3" y="6" width="102" height="76" rx="7" fill="#fffdf4"/><g transform="translate(9 6) scale(.84)"><path fill="#5fc6a1" d="M18 51Q36 65 47 29Q53 7 72 8Q88 7 89 23Q104 24 100 36Q98 43 74 42L69 67V80H58V69L40 70V80H29L28 68Q16 64 9 43Z"/><circle fill="#193357" cx="76" cy="21" r="2"/><path d="M78 33H99"/><path d="M20 30Q26 20 36 27" stroke="#9fb2cf" stroke-dasharray="4 5"/></g></g>',
 'calendario':'<rect x="9" y="14" width="90" height="68" rx="9" fill="#fff"/><path d="M9 34V23Q9 14 18 14H90Q99 14 99 23V34Z" fill="#ff7b6a"/><path d="M30 7V21M78 7V21" stroke-width="5"/><g fill="#d8e5fb" stroke-width="2"><rect x="18" y="42" width="13" height="12" rx="3"/><rect x="38" y="42" width="13" height="12" rx="3"/><rect x="58" y="42" width="13" height="12" rx="3"/><rect x="78" y="42" width="13" height="12" rx="3"/><rect x="18" y="62" width="13" height="12" rx="3"/><rect x="38" y="62" width="13" height="12" rx="3"/><rect x="78" y="62" width="13" height="12" rx="3"/></g><rect x="57" y="60" width="16" height="16" rx="4" fill="#ffd45c"/>',
 'cartao':'<rect x="14" y="8" width="80" height="72" rx="10" fill="#fffdf4"/><rect x="24" y="19" width="14" height="14" rx="4" fill="#ffd45c"/><path d="M46 26H84M24 45H84M24 58H84M24 70H60" stroke="#7f95ba" stroke-width="4"/>',
 'foto':'<rect x="8" y="10" width="92" height="68" rx="9" fill="#fff"/><rect x="17" y="19" width="74" height="42" rx="4" fill="#bfe9ff"/><circle cx="35" cy="32" r="7" fill="#ffd45c"/><path d="M18 60L42 41L57 54L70 44L90 60" fill="#7fd3a2"/><path d="M22 70H60" stroke="#9fb2cf"/>',
 'comando':'<path d="M8 14H34L39 20H49L54 14H92Q98 14 98 20V34Q98 40 92 40H54L49 46H39L34 40H8Z" fill="#8d5cf0"/><path d="M8 48H34L39 54H49L54 48H92Q98 48 98 54V68Q98 74 92 74H54L49 80H39L34 74H8Z" fill="#ff8a3d"/>'+_texto(53,33,'Sumir',13,'#fff')+_texto(53,67,'Esperar',13,'#fff'),
    # A mesma bicicleta do mapa de interesses, com rodinhas, pra pracinha da aula 6.
    'bicicleta':'''<ellipse fill="#ade6da" cx="54" cy="80" rx="48" ry="5"/>
        <circle cx="25" cy="57" r="20" fill="#b3e7ff"/><circle cx="84" cy="57" r="20" fill="#b3e7ff"/>
        <path d="M25 57L42 27H73L52 57Z" fill="#74e0cb"/><path d="M52 57L37 17M28 17H46M84 57L69 11H85V18"/>
        <circle cx="52" cy="57" r="5" fill="#ff9657"/><path d="M25 57L35 70"/><circle cx="36" cy="73" r="7" fill="#ffce55"/>''',
 # A foto do tucano da aula 6: sozinha, indo embora, voltando pro começo e com a fila de quem ia ver.
 'fototucano':_foto(6,8,96,72),
 'fotofoi':_foto(4,4,78,60)+'<circle cx="82" cy="62" r="21" fill="#4bbf92"/><path d="M71 62H92M84 53L93 62L84 71" stroke="#fff" stroke-width="5"/>',
 'fotovolta':_foto(4,4,78,60)+'<circle cx="82" cy="62" r="21" fill="#ffce55"/><path d="M73 57A11 11 0 1 1 72 67M73 47V58H84" stroke-width="4.6"/>',
 'fotorostos':_foto(16,2,76,54)+_rosto(17,73,'#6b3f2a')+_rosto(41,73,'#2b2440')+_rosto(65,73,'#a4562a')+'<circle cx="90" cy="73" r="11" fill="#fff" stroke-dasharray="5 4"/><path d="M86.500 69Q87 65 90.500 65Q94.500 66 93.500 69.500Q90 71.500 90 75M90 79.500v.1" stroke-width="3.200"/>',
 # Aula 7: o risco no céu, as páginas da pesquisa e os dois aviões mais rápidos.
 'riscoceu':_risco(),
 'motorgelo':_motor(),
 'duaspaginas':_duaspaginas(),
 'paginanuvem':_paginanuvem(),
 'giz':'<rect x="3" y="8" width="102" height="70" rx="6" fill="#2f7d5f"/><path d="M16 56L70 28" stroke="#fff" stroke-width="5"/><g transform="translate(82 23) rotate(-27)"><rect x="-10" y="-6" width="24" height="12" rx="3" fill="#fff"/></g><path d="M3 78H105" stroke="#b9773f" stroke-width="7"/>',
 'faixarua':'<rect x="1" y="1" width="106" height="86" rx="9" fill="#5a6780"/><path d="M54 4V84" stroke="#fff" stroke-width="8" stroke-dasharray="17 13" stroke-linecap="butt"/><path d="M12 2V86M96 2V86" stroke="#ffd45c" stroke-width="4"/>',
 'tenisrisco':'<path d="M6 34Q14 40 26 36L44 25L60 45Q72 55 92 56Q103 58 103 70H6Z" fill="#659bf3"/><path d="M28 63L45 41M41 65L55 47" stroke="#fff" stroke-width="7"/><path d="M40 27L50 21M46 34L56 28" stroke="#fff" stroke-width="4"/><path d="M6 70H103V77Q103 81 98 81H11Q6 81 6 77Z" fill="#fff"/>',
 'congelador':_congelador(),
 'videocampeao':_videocampeao(),
 'videosoum':_videocampeao(True),
 'museu':_museu(),
 'carona':_carona(),
 'peixe':_peixe(),
}
# O personagem que a Debinha desenha na demonstração da aula 8, a partir da arte exportada do programa.
_heroi=(Path(__file__).with_name('telas')/'heroi.svg').read_text('utf8')
CAPITULOS['heroi']='<g transform="translate(10 0) scale(1.375)">'+re.sub(r'^<svg[^>]*>|</svg>\s*$','',_heroi.strip())+'</g>'
