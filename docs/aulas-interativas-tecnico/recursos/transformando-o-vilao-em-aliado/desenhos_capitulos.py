"""Desenhos próprios das aulas 4 a 10: a meia, a curva, a chamada, o corredor, o mapa, os quatro lugares e a fase do avião.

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
def _mao(x,y,e=1.05):
    """O dedo que toca na tela. A ponta fica em x, y."""
    return f'<g transform="translate({x-11*e} {y-4*e}) scale({e})"><path d="M8 22V7q0-3 3-3t3 3v9l8 2q4 1 4 5l-1 8q-1 5-6 5h-6q-4 0-6-3l-5-8q-1-3 2-3z" fill="#e8b083" stroke-width="2.4"/></g>'

def _quadro(miolo,mao=False,gravando=False):
    """O que aparece na tela do celular deitado: gravando (bolinha vermelha) ou passando de volta."""
    extra='<path d="M106 34L86 39Q78 41 80 46T90 48L106 47" fill="#e8b083"/>' if mao else ''
    alto='<circle cx="17" cy="22" r="3.6" fill="#ff4d4d" stroke="none"/><path d="M24 22H36" stroke="#ff4d4d" stroke-width="3"/>' if gravando else ''
    baixo='' if gravando else '<path d="M15 71H79" stroke="#fff" stroke-width="3"/><path d="M15 71H%d" stroke="#ff5e5e" stroke-width="3"/>'%(36 if mao else 70)
    botao='<circle cx="98" cy="44" r="5.4" fill="#ff4d4d" stroke="#fff" stroke-width="2.4"/>' if gravando else '<path d="M95.500 38.500V49.500L102.500 44Z" fill="#fff" stroke="#fff" stroke-width="1.500"/>'
    return f'''<rect x="1.500" y="7" width="105" height="74" rx="11" fill="#243f73"/><rect x="8" y="14" width="82" height="60" rx="4" fill="#ffeccb" stroke-width="2"/>
<svg x="9" y="15" width="80" height="58" viewBox="9 15 80 58"><g transform="translate(10.500 10) scale(.71)" stroke-width="3.800">{miolo}{extra}</g>{alto}{baixo}</svg><rect x="8" y="14" width="82" height="60" rx="4" stroke-width="2"/>{botao}'''

def _app(miolo,dedo='',ativa=0,desfaz=False):
    """Um programa de desenho aberto no tablet: ferramentas de um lado, cores embaixo, a folha no meio."""
    gl=['<path d="M-2.600 2.600L2.600 -2.600" stroke="#fff" stroke-width="2.600"/>','<circle r="3" fill="#fff" stroke="none"/>','<path d="M-3 2.500L0 -3L3 2.500Z" fill="#fff" stroke="none"/>']
    lado=''.join(f'<g transform="translate(17 {22+i*14})"><rect x="-5.500" y="-5.500" width="11" height="11" rx="3" fill="{c}" stroke="{"#ffce3d" if i==ativa else "none"}" stroke-width="2.400"/>{gl[i]}</g>' for i,c in enumerate(['#e0762b','#7a4df0','#17966b']))
    cores=''.join(f'<circle cx="{33+i*11}" cy="70" r="3.700" fill="{c}" stroke="none"/>' for i,c in enumerate(['#ff5e5e','#ffca45','#35bd79','#3f86f5','#8d5cf0','#f28cb8']))
    volta='<g transform="translate(17 64)"><rect x="-5.500" y="-5.500" width="11" height="11" rx="3" fill="%s" stroke="none"/><path d="M-2.500 -1H1.200Q3.200 -1 3.200 1T1.200 3M-0.400 -3.400L-2.800 -1L-0.400 1.400" stroke="%s" stroke-width="1.700"/></g>'%(('#ffce3d','#142d53') if desfaz else ('#dbe6f8','#5b7196'))
    return f'''<rect x="1.500" y="5" width="105" height="78" rx="11" fill="#315abe"/><rect x="8" y="11.500" width="92" height="65" rx="5" fill="#e9effa" stroke-width="2"/>{lado}{volta}{cores}
<rect x="27" y="15" width="69" height="48" rx="3" fill="#fff" stroke="#b9c8e2" stroke-width="1.400"/><svg x="27.700" y="15.700" width="67.600" height="46.600" viewBox="27.700 15.700 67.600 46.600">{miolo}</svg>{dedo}'''

def _notebook(miolo,fundo='#fff'):
    return f'''<rect x="9" y="3" width="90" height="65" rx="7" fill="#315abe"/><rect x="14.500" y="8.500" width="79" height="54" rx="3.500" fill="{fundo}" stroke-width="2"/><svg x="15.500" y="9.500" width="77" height="52" viewBox="15.500 9.500 77 52">{miolo}</svg><path d="M2 73H106L101 83H7Z" fill="#d5e0f4"/><path d="M45 73H63L61 77H47Z" fill="#9fb4d8" stroke-width="1.600"/>'''

def _celular(miolo,fundo='#fff'):
    return f'''<rect x="27" y="1.500" width="54" height="85" rx="9" fill="#243f73"/><rect x="32" y="9" width="44" height="68" rx="3.500" fill="{fundo}" stroke-width="2"/><svg x="33" y="10" width="42" height="66" viewBox="33 10 42 66">{miolo}</svg><path d="M50 81.700H58" stroke="#fff" stroke-width="2.400"/>'''

DINO='<path fill="#5fc6a1" d="M18 51Q36 65 47 29Q53 7 72 8Q88 7 89 23Q104 24 100 36Q98 43 74 42L69 67V80H58V69L40 70V80H29L28 68Q16 64 9 43Z"/><circle fill="#193357" cx="76" cy="21" r="2"/><path d="M78 33H99"/>'
def _asa(e=1):
    """A asa de borboleta do dinossauro. Nasce sempre no mesmo lugar das costas e muda de tamanho."""
    return f'''<g transform="translate(44 50) scale({e})"><path d="M0 0Q-31 -3 -37 -24Q-36 -40 -20 -35Q-3 -27 0 0Z" fill="#ffca45"/><path d="M0 0Q-25 -2 -30 10Q-29 23 -15 19Q-3 13 0 0Z" fill="#ff9d5c"/><circle cx="-22" cy="-22" r="5" fill="#8d5cf0" stroke-width="2.400"/><circle cx="-18" cy="9" r="3.200" fill="#8d5cf0" stroke-width="2.400"/></g>'''
def _dinotela(grande=False):
    """O dinossauro olha pra esquerda, com a asa do lado em que a mão chega. Assim o dedo não tapa a asa."""
    vira=lambda e,x,y,m: f'<g transform="translate({x} {y}) scale(-{e} {e})" stroke-width="4.300">{m}</g>'
    if grande:
        return _app(vira(.5,84,21.5,DINO+_asa(1.35))+'<path d="M62 46V17.500H89" stroke="#3f86f5" stroke-width="1.600" stroke-dasharray="3 3"/><rect x="87" y="15.500" width="5" height="5" rx="1" fill="#fff" stroke="#3f86f5" stroke-width="1.600"/>',_mao(91.500,20,.72),1)
    return _app(vira(.53,87,18,DINO+_asa()),_mao(86,49,.9))

def _foguetinho(extra=''):
    return '<g transform="translate(61 39)"><path d="M-6 13L-13 20V9L-7 4ZM6 13L13 20V9L7 4Z" fill="#3f86f5" stroke-width="2.200"/><path d="M-5 14L0 24L5 14Z" fill="#ffb03d" stroke-width="2.200"/><path d="M0 -21Q12 -10 7 14H-7Q-12 -10 0 -21Z" fill="#ff7b6a" stroke-width="2.400"/><circle cy="-4" r="4" fill="#cdf1ff" stroke-width="2.200"/></g><path d="M37 24v6M34 27h6M86 45v6M83 48h6" stroke="#ffca45" stroke-width="2.200"/>'+extra

def _musica():
    cores=['#ff7b6a','#ffca45','#4bbf92','#3f86f5']
    acesos=[(0,0),(0,3),(1,1),(1,4),(1,5),(2,0),(2,2),(2,4),(3,1),(3,3),(3,5)]
    grade=''.join(f'<rect x="{29+c*10.400:.1f}" y="{22+l*9.600:.1f}" width="8.200" height="7.200" rx="2" fill="{cores[l] if (l,c) in acesos else "#dfe8f7"}" stroke="none"/>' for l in range(4) for c in range(6))
    lados=''.join(f'<circle cx="22" cy="{25.600+l*9.600:.1f}" r="2.900" fill="{cores[l]}" stroke="none"/>' for l in range(4))
    return _notebook('<path d="M20 13V19L25.500 16Z" fill="#142d53" stroke-width="1.400"/><path d="M31 16H88" stroke="#c4d3ec" stroke-width="2.600"/><path d="M31 16H52" stroke="#ff8a4a" stroke-width="2.600"/>'+lados+grade+'<path d="M56.500 19.500V60" stroke="#142d53" stroke-width="1.700"/>','#f7faff')

def _jogotela():
    peca=lambda y,c,w: f'<rect x="19" y="{y}" width="{w}" height="8.500" rx="2.400" fill="{c}" stroke="none"/>'
    return _notebook('<rect x="15" y="9" width="36" height="53" fill="#eef3fc" stroke="none"/>'+peca(14,'#e8a01e',25)+peca(23,'#3f86f5',21)+peca(32,'#3f86f5',25)+peca(45,'#e8a01e',21)+peca(54,'#17966b',25)+'<rect x="51" y="9" width="42" height="53" fill="#bfe9ff" stroke="none"/><path d="M50 50Q62 44 72 49T94 47V63H50Z" fill="#7fd3a2" stroke="none"/><path d="M51 9V62" stroke-width="1.800"/><g transform="translate(55 32) scale(.21)" stroke-width="7">@HEROI@</g><g transform="translate(74 30) scale(.145)" stroke-width="9"><path fill="#ffcb47" d="M54 5L68 30L96 35L76 56L80 82L54 70L28 82L32 56L12 35L40 30Z"/></g>')

def _aulatela(jogo=False):
    """A aula de um lado, com a professora, e a ferramenta do outro. É a tela da plataforma, em desenho."""
    prof='<rect x="17.500" y="15" width="33" height="26" rx="3" fill="#cfe4fd" stroke-width="1.800"/><svg x="18.500" y="16" width="31" height="24" viewBox="18.500 16 31 24"><path d="M20 41Q20 32 28 32T36 41Z" fill="#dd9340" stroke-width="1.600"/><path d="M20 31Q17 19 28 18.500T36 31Q34 34 28 34T20 31Z" fill="#33231f" stroke-width="1.400"/><path d="M23.500 25Q24 21.500 28 21.500T32.500 25Q32.500 32 28 32T23.500 25Z" fill="#e8b083" stroke-width="1.400"/><circle cx="26" cy="26.300" r="1.700" stroke-width="1"/><circle cx="30.200" cy="26.300" r="1.700" stroke-width="1"/><rect x="38.500" y="21" width="10" height="13" rx="1.600" fill="#fff" stroke-width="1.400"/><circle cx="43.500" cy="27.500" r="3" stroke="#17966b" stroke-width="1.800"/></svg><path d="M19 46H49M19 51H44" stroke="#a9bbda" stroke-width="2.600"/><rect x="17.500" y="55" width="14" height="5" rx="2.500" fill="#3f86f5" stroke="none"/>'
    fer='<rect x="55" y="13" width="36" height="47" rx="3" fill="#fff" stroke-width="1.800"/><g stroke="none"><rect x="58" y="17" width="6" height="6" rx="1.600" fill="#e0762b"/><rect x="58" y="26" width="6" height="6" rx="1.600" fill="#7a4df0"/><rect x="58" y="35" width="6" height="6" rx="1.600" fill="#17966b"/><circle cx="62" cy="55" r="2" fill="#ff5e5e"/><circle cx="68.500" cy="55" r="2" fill="#ffca45"/><circle cx="75" cy="55" r="2" fill="#35bd79"/><circle cx="81.500" cy="55" r="2" fill="#3f86f5"/></g><circle cx="78" cy="33" r="9.500" fill="#35bd79" stroke="#17794f" stroke-width="2.800"/>'
    if jogo:
        bloco=lambda y,c: f'<path d="M58 {y}H62L63.500 {y+1.500}H66.500L68 {y}H76Q77.500 {y} 77.500 {y+1.500}V{y+6.500}Q77.500 {y+8} 76 {y+8}H68L66.500 {y+9.500}H63.500L62 {y+8}H58Z" fill="{c}" stroke-width="1.500"/>'
        fer='<rect x="55" y="13" width="36" height="47" rx="3" fill="#fff" stroke-width="1.800"/>'+bloco(17,'#ffbf3d')+bloco(26.500,'#8d5cf0')+bloco(36,'#3f86f5')+'<g transform="translate(83.500 51)"><path d="M-5 1Q-5 -5 0 -5T5 0Q5 4.500 0 4.500T-5 1Z" fill="#3f86f5" stroke-width="1.500"/><path d="M5 -1L8.500 .500L5 2Z" fill="#ffca45" stroke-width="1.200"/><circle cx="2" cy="-1.500" r=".900" fill="#142d53" stroke="none"/></g>'
        return _notebook(prof+fer,'#eaf0fa')+_mao(70,44,.9)
    return _notebook(prof+fer,'#eaf0fa')+_mao(84,40,.95)

def _convitetela():
    balao=lambda x,y,c: f'<path d="M{x} {y+6}Q{x-2} {y+12} {x} {y+18}" stroke-width="1.400"/><ellipse cx="{x}" cy="{y}" rx="5" ry="6" fill="{c}" stroke-width="1.800"/>'
    return _celular(balao(43,20,'#ff7b6a')+balao(54,17,'#ffca45')+balao(65,20,'#4bbf92')+_texto(54,46,'Festa da',7.500)+_texto(54,55,'Debinha',8.500,'#7a4df0')+'<circle cx="54" cy="67" r="6.500" fill="#17966b" stroke="none"/><path d="M50.500 67H57M54.500 64L57.500 67L54.500 70" stroke="#fff" stroke-width="1.800"/>','#fff4de')

def _mapatela(seta,dedo=False):
    """O mapa que o Dedé fez no tablet. Depois do conserto, aparece de onde a seta saiu."""
    antes='<path d="M58.300 17V33M54 28.500L58.300 33.500L62.600 28.500" stroke="#ff9d9d" stroke-width="2.200" stroke-dasharray="2.500 3.500"/><path d="M61.500 20.500H66M64 18.300L66.300 20.500L64 22.700" stroke="#3f86f5" stroke-width="1.800"/>' if dedo else ''
    return _app('<rect x="27" y="15" width="70" height="49" fill="#e2f5e6" stroke="none"/>'+antes+'<g transform="translate(29.500 13.500) scale(.6)" stroke-width="4.200">'+_portoes(seta)+'</g>','',1)

def _mapacelular():
    return _celular('<rect x="32" y="9" width="44" height="68" fill="#e2f5e6" stroke="none"/><rect x="32" y="9" width="44" height="13" fill="#fff" stroke="none"/>'+_texto(54,18.500,'É aqui!',7.500)+'<g transform="translate(33 28) scale(.385)" stroke-width="5">'+_portoes(69)+'</g><circle cx="54" cy="69" r="5" fill="#17966b" stroke="none"/><path d="M51.500 69L53.500 71L57 67" stroke="#fff" stroke-width="1.700"/>')

def _cartaztela():
    return _notebook('<rect x="28" y="12" width="51" height="47" rx="2" fill="#fff4c4" stroke-width="1.800"/>'+''.join(f'<circle cx="{36.500+i*11.500}" cy="24" r="5" fill="#ff9a4d" stroke-width="1.800"/>' for i in range(4))+_texto(53.500,47,'4 por 25',11)+'<path d="M82 40V53L85.500 50L88 55.500L90 54.500L87.700 49.300H92Z" fill="#fff" stroke-width="1.500"/>','#e9effa')

def _slidetela():
    return _notebook('<rect x="18" y="13" width="13" height="10" rx="1.500" fill="#fff" stroke="#3f86f5" stroke-width="1.800"/><rect x="18" y="27" width="13" height="10" rx="1.500" fill="#fff" stroke="#a9bbda" stroke-width="1.400"/><rect x="18" y="41" width="13" height="10" rx="1.500" fill="#fff" stroke="#a9bbda" stroke-width="1.400"/><rect x="35" y="13" width="54" height="42" rx="2" fill="#fff" stroke-width="1.800"/><path d="M39 49L52 27H60L72 49Z" fill="#b9805a" stroke-width="1.800"/><path d="M52 27Q56 33 60 27L63 33Q58 38 55 34Q51 38 49 32Z" fill="#ff7b52" stroke-width="1.500"/><path d="M75 24H85M75 31H85M75 38H82" stroke="#7f95ba" stroke-width="2.400"/>','#e9effa')

def _programacheio():
    botoes=''.join(f'<rect x="{18+c*9.300:.1f}" y="12" width="7" height="6" rx="1.500" fill="{["#ff7b6a","#ffca45","#4bbf92","#3f86f5","#8d5cf0","#f28cb8","#7f95ba","#ff9d5c"][c]}" stroke="none"/>' for c in range(8))
    trilhas=''.join(f'<rect x="{x}" y="{y}" width="{w}" height="6" rx="1.500" fill="{c}" stroke="none"/>' for x,y,w,c in [(20,43,24,'#3f86f5'),(46,43,18,'#8d5cf0'),(66,43,22,'#3f86f5'),(28,51,34,'#4bbf92'),(66,51,16,'#ffca45')])
    return _notebook(botoes+'<rect x="18" y="21" width="16" height="18" rx="2" fill="#dbe6f8" stroke="none"/><rect x="37" y="21" width="34" height="18" rx="2" fill="#243f73" stroke="none"/><path d="M50 25V35L59 30Z" fill="#fff" stroke="none"/><rect x="74" y="21" width="16" height="18" rx="2" fill="#dbe6f8" stroke="none"/>'+trilhas+'<path d="M57 41V60" stroke="#ff4d4d" stroke-width="1.700"/>','#f7faff')

def _borboleta(asa='#ffca45',baixo='#ff9d5c'):
    return f'<path d="M0 -2Q-15 -18 -17 -4Q-18 6 0 3ZM0 -2Q15 -18 17 -4Q18 6 0 3Z" fill="{asa}"/><path d="M0 2Q-13 4 -10 14Q-4 18 0 5ZM0 2Q13 4 10 14Q4 18 0 5Z" fill="{baixo}"/><path d="M0 -7V11" stroke-width="4"/>'
def _tabletinho(x,miolo):
    return f'<g transform="translate({x} 14)"><rect width="33" height="46" rx="6" fill="#315abe" stroke-width="2.600"/><rect x="4" y="5" width="25" height="36" rx="2" fill="#fff" stroke-width="1.500"/><g transform="translate(16.500 23)">{miolo}</g></g>'
def _tresiguais():
    b='<g transform="scale(.62)" stroke-width="3.600">'+_borboleta()+'</g>'
    return ''.join(_tabletinho(x,b) for x in (1.5,37.5,73.5))+'<rect x="30" y="66" width="48" height="16" rx="8" fill="#ffce3d" stroke-width="2.600"/>'+_texto(54,77.500,'Fazer',9.500)
def _tresdiferentes():
    dino='<g transform="translate(-12 -9) scale(.225)" stroke-width="7">'+DINO+_asa()+'</g>'
    peixe='<g transform="rotate(-18) scale(.8)" stroke-width="2.800"><path d="M-6 0Q2 -10 12 0Q2 10 -6 0ZM-6 0L-13 -7V7Z" fill="#3f86f5"/><path d="M2 -5V5M6 -4V4" stroke="#ffca45"/></g>'
    return _tabletinho(1.5,'<g transform="translate(-13 -11) scale(.24)" stroke-width="6">@HEROI@</g>')+_tabletinho(37.5,dino)+_tabletinho(73.5,peixe)+''.join(f'<g transform="translate({x} 66)">{_lapis()}</g>' for x in (10,46,82))
def _lapis():
    return '<path d="M0 12L3 4L11 -4Q14 -5 16 -2T15 3L7 10Z" fill="#ffca45" stroke-width="2.200" transform="translate(0 4)"/>'

def _campo(fica='',fora='',vai=None):
    """Os quatro lugares do jogo da Debinha, desenhados numa folha só. A água fica à esquerda, perto de dois deles.

    `vai` troca o lugar de um desenho e deixa a marca de onde ele estava: {'pb': (46, 49)}.
    """
    arvore='<path d="M0 0V-7" stroke="#8a5a32" stroke-width="4"/><path d="M0 -22Q8 -21 7.500 -14T0 -6T-7.500 -14T0 -22Z" fill="#35a86b" stroke-width="2.200"/>'
    pedra='<path d="M-10 0Q-11 -10 -3 -12.500T9 -7Q11 0 9 0Z" fill="#b3bfd0" stroke-width="2.200"/><path d="M-4 -8q3 -2 6 -1.500" stroke-width="1.500"/>'
    lugares={'ac':(54,37,arvore),'pc':(54,60,pedra),'ab':(83,37,arvore),'pb':(83,60,pedra)}
    o='<rect x="27" y="15" width="70" height="49" fill="#cdeebc" stroke="none"/><path d="M27 15H37Q41 23 36.500 31T38 47T35 64H27Z" fill="#7cc8f2" stroke="none"/><path d="M29 23q2 -2 4 0M29 37q2 -2 4 0M29 52q2 -2 4 0" stroke="#fff" stroke-width="1.500"/>'
    for k,(x,y,m) in lugares.items():
        if vai and k in vai:
            o+=f'<g transform="translate({x} {y}) scale(.850)" opacity=".25">{m}</g>'
            x,y=vai[k]
        if k in fica.split(): o+=f'<ellipse cx="{x}" cy="{y-(9.200 if m is arvore else 5)}" rx="{11 if m is arvore else 12.500}" ry="{11 if m is arvore else 9}" fill="#fff6c9" stroke="#0f8f5f" stroke-width="2.200"/>'
        o+=f'<g transform="translate({x} {y}) scale(.850)" opacity="{.25 if k in fora.split() else 1}">{m}</g>'
    return o
def _filhote(x,y,e=.2):
    """O filhote com os pés em x, y."""
    return f'<g transform="translate({x-54*e} {y-80*e}) scale({e})" stroke-width="8.500">{DINO}</g>'
def _lugares(fica='',fora='',vai=None,dedo='',filhote=''):
    return _app(_campo(fica,fora,vai)+filhote,dedo,2)

def _ceu_da_fase(chao=60):
    return f'<rect x="8" y="11" width="93" height="67" fill="#bfe6fb" stroke="none"/><path d="M6 {chao}H102V80H6Z" fill="#8fd6a4" stroke-width="2"/>'
def _aviaozinho(x,y,giro=0,e=.62):
    return f'<g transform="translate({x} {y}) rotate({giro}) scale({e})" stroke-width="3.600"><path d="M14 0Q14 -4 8 -4H-9L-14 -9H-16L-13 0L-16 9H-14L-9 4H8Q14 4 14 0Z" fill="#ff7b52"/><path d="M4 -4L-4 -15H-8L-5 -4M4 4L-4 15H-8L-5 4" fill="#ffb199"/></g>'
def _montanha(x,y,e=1,contorno=False):
    """A montanha com o pé no chão, em x, y."""
    if contorno: return f'<path transform="translate({x} {y}) scale({e})" d="M-15 0L0 -29L15 0Z" fill="#8d9ab5" fill-opacity=".45" stroke="#142d53" stroke-width="2.200" stroke-dasharray="4 3"/>'
    return f'<g transform="translate({x} {y}) scale({e})"><path d="M-15 0L0 -29L15 0Z" fill="#8d9ab5" stroke-width="2.400"/><path d="M-5.200 -19L0 -29L5.200 -19L2 -21.500L0 -18L-2 -21.500Z" fill="#fff" stroke-width="1.700"/></g>'
def _nuvem(x,y,e=1,clara=False):
    """A nuvem com a base em x, y. Clara, deixa ver o que está atrás."""
    return f'<path transform="translate({x} {y}) scale({e})" d="M-16 0Q-24 -2 -21 -10Q-20 -16 -14 -16Q-14 -27 -4 -29Q3 -36 11 -28Q20 -27 18 -16Q25 -12 21 -5Q19 0 14 0Z" fill="#fff" fill-opacity="{.55 if clara else 1}" stroke="#7fa6cf" stroke-width="2.200"/>'
def _pista(x,y,larg):
    return f'<rect x="{x}" y="{y-2}" width="{larg}" height="6.500" rx="1.500" fill="#5a6780" stroke-width="1.800"/><path d="M{x+3} {y+1.300}H{x+larg-2}" stroke="#fff" stroke-width="1.500" stroke-dasharray="4 3"/>'
def _fase(miolo,dedo='',barra=False):
    """O jogo de avião aberto no tablet. Com a barra embaixo, é a hora de montar."""
    pe=''
    if barra:
        pe='<rect x="8" y="62.500" width="92" height="15" fill="#fff" stroke="none"/>'+''.join(f'<rect x="{x}" y="64.300" width="17" height="11" rx="2.600" fill="#eaf1fd" stroke="#9fb4d8" stroke-width="1.400"/>' for x in (12,32,52))+_montanha(20.500,73.600,.29)+_nuvem(40.500,73.300,.25)+'<rect x="54.500" y="68.300" width="12" height="3.400" rx="1" fill="#5a6780" stroke="none"/><circle cx="88" cy="69.800" r="5.600" fill="#35bd79" stroke="none"/><path d="M86.200 66.800V72.800L91 69.800Z" fill="#fff" stroke="none"/>'
    return f'<rect x="1.500" y="5" width="105" height="78" rx="11" fill="#315abe"/><rect x="8" y="11.500" width="92" height="65" rx="5" fill="#bfe6fb" stroke-width="2"/><svg x="8.800" y="12.300" width="90.400" height="63.400" viewBox="8.800 12.300 90.400 63.400">{miolo}{pe}</svg><rect x="8" y="11.500" width="92" height="65" rx="5" stroke-width="2"/>{dedo}'
def _batida(x,y):
    return f'<path transform="translate({x} {y})" d="M0 -11L3 -4L10 -7L6 0L12 5L4 5L3 12L-2 6L-9 9L-6 2L-12 -2L-5 -4Z" fill="#ffd45c" stroke="#d9482b" stroke-width="2.200"/>'

# ---- O jogo das tocas: três telas num programa de slides, ligadas uma na outra ----
def _toca(x,y,e=1):
    """Uma toca no morrinho. A boca fica em x, y."""
    return f'<g transform="translate({x} {y}) scale({e})"><path d="M-13 9Q-13 -11 0 -11T13 9Z" fill="#8fd08a" stroke-width="2"/><path d="M-7.500 9Q-7.500 -4 0 -4T7.500 9Z" fill="#3a2a22" stroke-width="1.700"/><path d="M-10 9q2 -4 3.500 0M6.500 9q2 -4 3.500 0" stroke="#3f9a55" stroke-width="1.500"/></g>'
def _coelho(x,y,e=1):
    """O coelho com os pés em x, y."""
    return f'<g transform="translate({x} {y}) scale({e})" stroke-width="{2/e:.2f}"><path d="M-4 -19Q-9 -35 -4.500 -36T-1 -20ZM4 -19Q9 -35 4.500 -36T1 -20Z" fill="#fff"/><path d="M-9 0Q-10 -11 0 -11T9 0Z" fill="#fff"/><path d="M-9 -15Q-9 -23 0 -23T9 -15Q9 -7 0 -7T-9 -15Z" fill="#fff"/><circle cx="-3.500" cy="-16" r="1.400" fill="#142d53" stroke="none"/><circle cx="3.500" cy="-16" r="1.400" fill="#142d53" stroke="none"/><path d="M-1.600 -13H1.600L0 -11.300Z" fill="#ff8fb0" stroke="none"/></g>'
def _tatu(x,y,e=1):
    """O tatu bravo, com os pés em x, y."""
    return f'<g transform="translate({x} {y}) scale({e})" stroke-width="{2/e:.2f}"><path d="M17 -5Q26 -5 29 -1" stroke-width="{3.4/e:.2f}"/><path d="M-12 0V-5H-6V0ZM7 0V-5H13V0Z" fill="#c79a72"/><path d="M-17 -4Q-18 -21 2 -21T20 -4Z" fill="#b98a63"/><path d="M-8 -5Q-9 -14 -5 -19.500M-1 -5V-20.800M6 -5Q7 -14 5 -20.300M13 -5Q13 -12 10 -18" stroke-width="{1.5/e:.2f}"/><path d="M-15 -5Q-21 -3 -29 -6Q-27 -14 -18 -15Z" fill="#d9b08a"/><path d="M-19 -14Q-22 -21 -16 -19Z" fill="#d9b08a"/><circle cx="-22" cy="-9.300" r="1.300" fill="#142d53" stroke="none"/><path d="M-25.500 -12.500L-20 -11.500" stroke-width="{1.8/e:.2f}"/></g>'
def _campotocas(pegadas=False,meio=''):
    """A tela em que a pessoa escolhe a toca. O quadro tem 54 x 40."""
    o='<rect width="54" height="40" fill="#cdeeff" stroke="none"/><path d="M0 22Q14 16 28 20T54 18V40H0Z" fill="#dff3c4" stroke="none"/>'
    o+=''.join(_toca(x,23,.62) for x in (10,27,44))
    if pegadas:
        o+=''.join(f'<g transform="translate({x} {y}) rotate({g})" fill="#8a5a32" stroke="none"><ellipse cx="-1.100" rx=".800" ry="1.500"/><ellipse cx="1.100" rx=".800" ry="1.500"/></g>' for x,y,g in [(4,35,80),(10,34,86),(16,34.500,92),(22,34,88),(28,34.500,92),(34,34,86),(39.500,33,60),(43,29.800,20)])
    return o+meio
def _telacoelho():
    return '<rect width="54" height="40" fill="#cdeeff" stroke="none"/><path d="M0 27Q20 22 54 26V40H0Z" fill="#dff3c4" stroke="none"/>'+_toca(39,28,.95)+'<path d="M39 22Q36 8 25 14" stroke="#ff8a4a" stroke-width="1.700" stroke-dasharray="2.500 2.500"/>'+_coelho(17,31,.82)+'<path d="M6 8v5M3.500 10.500h5M47 6v5M44.500 8.500h5" stroke="#ffb020" stroke-width="1.800"/>'
def _setavolta(x,y,e=1):
    return f'<g transform="translate({x} {y}) scale({e})"><circle r="5.500" fill="#ffce3d" stroke-width="1.600"/><path d="M3 0H-2.800M-.500 -2.600L-3.100 0L-.500 2.600" stroke-width="1.700"/></g>'
def _telatatu(seta=True):
    return '<rect width="54" height="40" fill="#ffe6cf" stroke="none"/><path d="M0 29H54V40H0Z" fill="#e9c79c" stroke="none"/>'+_tatu(29,33,.92)+(_setavolta(9,8,1) if seta else '')
def _quadrinho(x,y,e,miolo,cor='#142d53',l=1.8):
    return f'<svg x="{x}" y="{y}" width="{54*e}" height="{40*e}" viewBox="0 0 54 40">{miolo}</svg><rect x="{x}" y="{y}" width="{54*e}" height="{40*e}" rx="1.500" stroke="{cor}" stroke-width="{l}"/>'
def _slides(tela,ativa=0,quantas=3,extra='',pegadas=False):
    """O programa de slides: a fila de telas de um lado e a tela escolhida no meio."""
    mini=[_campotocas(pegadas),_telacoelho(),_telatatu()][:quantas]
    fila=''.join(_quadrinho(17.500,12+i*15.500,.265,m,'#3f86f5' if i==ativa else '#a9bbda',2 if i==ativa else 1.200) for i,m in enumerate(mini))
    return _notebook(fila+_quadrinho(35,14.500,1,tela)+extra,'#e9effa')
def _tocasfila(pegadas=False):
    """As três telas do jogo e para onde cada toque leva."""
    seta=lambda d,p,c: f'<path d="{d}{p}" stroke="{c}" stroke-width="1.900"/>'
    return _notebook(_quadrinho(39,11.500,.560,_campotocas(pegadas))+_quadrinho(18,39,.520,_telacoelho())+_quadrinho(62,39,.520,_telatatu(False))
        +seta('M45 35.500L36 37','M38.600 34.300L35.300 37.200L39.400 38.600','#17966b')+seta('M62 34.500L68 37.500','M67 33.800L69.300 38L64.700 38.600','#d9482b')+seta('M84 37.500Q84 23 71.500 23','M74.800 19.800L71.200 23L74.800 26.200','#e0a21b'),'#f7faff')
def _tocaslink():
    """A toca escolhida e a lista das telas do próprio jogo, pra dizer qual vai abrir."""
    marca='<rect x="35.500" y="13.500" width="17" height="17" stroke="#3f86f5" stroke-width="1.500" stroke-dasharray="2.500 2"/>'
    menu='<rect x="46" y="17" width="31" height="35" rx="3" fill="#fff" stroke-width="1.700"/>'+_texto(61.500,23.700,'Abrir a tela',4.300)
    menu+=''.join(f'<rect x="49" y="{27+i*8}" width="25" height="6.600" rx="1.800" fill="{"#ffe28a" if i==1 else "#eaf1fd"}" stroke="{"#142d53" if i==1 else "#b9c8e2"}" stroke-width="1.100"/>'+_texto(61.500,31.900+i*8,n,4.200) for i,n in enumerate(['1. Tocas','2. Coelho','3. Tatu']))
    return _slides(_campotocas(True,marca),0,3,menu,True)+_mao(75,38.500,.8)
def _tocasachou():
    """O jogo na tela inteira. A terceira toca foi tocada, e o coelho aparece."""
    return _notebook('<svg x="15" y="9" width="78" height="53" viewBox="0 0 54 36.700"><g transform="translate(0 -1)">'+_campotocas(True)+_coelho(44,27.500,.420)+'</g></svg><path d="M69 18v5M66.500 20.500h5M88 15v5M85.500 17.500h5" stroke="#ffb020" stroke-width="2"/>')+_mao(82,50,.9)
def _usos(quantos=5):
    """O jogo no meio e o que a criança usa pra criar. Cada uso chega na hora da fala e entra no jogo."""
    def cartao(x,y,nome,miolo,cor):
        return f'<rect x="{x}" y="{y}" width="29" height="25.500" rx="3.700" fill="{cor}" stroke-width="1.600"/><svg x="{x+1.800}" y="{y+1.800}" width="25.400" height="16.200" viewBox="0 0 29 18.500">{miolo}</svg><rect x="{x+1.800}" y="{y+1.800}" width="25.400" height="16.200" rx="1.600" stroke-width="1.200"/>'+_texto(x+14.500,y+23.200,nome,4.500)
    def seta(d,p): return f'<path d="{d}{p}" stroke="#ff7b52" stroke-width="2.400"/>'
    video='<svg width="29" height="18.500" viewBox="0 2.500 54 34.500">'+_telatatu(False)+'</svg><rect y="14.800" width="29" height="4" fill="#243f73" stroke="none"/><path d="M8 16.700H26" stroke="#fff" stroke-width="1.300"/><path d="M8 16.700H16" stroke="#ff7b6a" stroke-width="1.300"/><path d="M3.300 15.200V18.200L6 16.700Z" fill="#fff" stroke="none"/>'
    fala='<rect width="29" height="18.500" fill="#eaf1fd" stroke="none"/><path d="M5 2.500H15Q17 2.500 17 4.500V7.500Q17 9.500 15 9.500H8L5 11.800V9.300Q3 9 3 7.500V4.500Q3 2.500 5 2.500Z" fill="#fff" stroke-width="1.200"/><path d="M6 6H14" stroke="#9fb4d8" stroke-width="1.400"/><path d="M15 8.500H24Q26 8.500 26 10.500V13.300Q26 15.200 24 15.300V17.500L21 15.300H15Q13 15.300 13 13.300V10.500Q13 8.500 15 8.500Z" fill="#8fd9c2" stroke-width="1.200"/><path d="M16 12H23" stroke="#fff" stroke-width="1.400"/>'
    pesquisa='<rect width="29" height="18.500" fill="#fff" stroke="none"/><rect x="2.500" y="2" width="24" height="4" rx="2" fill="#eaf1fd" stroke="#9fb4d8" stroke-width=".900"/><path d="M5 4H14" stroke="#9fb4d8" stroke-width="1.200"/><rect x="2.500" y="7.500" width="12" height="10" rx="1" fill="#dff3c4" stroke="#9fb4d8" stroke-width=".900"/><svg x="2.500" y="7.500" width="12" height="10" viewBox="0 0 27 22.500">'+_coelho(13.500,21.500,.560).replace('#fff','#c9a27a')+'</svg><path d="M17 10H26M17 12.800H26M17 15.600H23" stroke="#9fb4d8" stroke-width="1.200"/>'
    jogar='<rect width="29" height="18.500" fill="#fff6d6" stroke="none"/><circle cx="9" cy="9.300" r="5.800" fill="#35bd79" stroke-width="1.200"/><path d="M7.300 6.300V12.300L12.300 9.300Z" fill="#fff" stroke="none"/><path d="M25.300 7.300A4.600 4.600 0 1 0 25.600 11M25.800 4.300L25.500 7.700L22.200 7.300" stroke-width="1.500"/>'+_mao(10.500,10.500,.4)
    criar='<rect width="29" height="18.500" fill="#fff" stroke="none"/><rect x="2" y="2" width="14.500" height="14.500" rx="1" fill="#eaf1fd" stroke="#9fb4d8" stroke-width=".900"/><svg x="2" y="2.500" width="13" height="14" viewBox="0 0 30 34">'+_coelho(14,32,.820)+'</svg><path d="M12.300 15.200L13 12.500L17.700 7.800L19.700 9.800L15 14.500Z" fill="#ffca45" stroke-width="1"/><path d="M21.300 13.800V5.500L26 4.300V12.600" stroke-width="1.500"/><circle cx="20" cy="13.900" r="1.600" fill="#8d5cf0" stroke-width="1"/><circle cx="24.700" cy="12.700" r="1.600" fill="#8d5cf0" stroke-width="1"/>'
    itens=[cartao(1,1,'Assistir',video,'#ffd9a8')+seta('M30.800 25L36.200 31','M31.800 31.200L36.600 31.400L36.300 26.700'),
        cartao(39.500,1,'Conversar',fala,'#bfeadb')+seta('M54 27.800V33','M50.800 30L54 33.400L57.200 30'),
        cartao(78,1,'Pesquisar',pesquisa,'#cfe2ff')+seta('M77.200 25L71.800 31','M76.200 31.200L71.400 31.400L71.700 26.700'),
        cartao(1,60.500,'Criar',criar,'#dccbff')+seta('M31 68L36.800 62','M32.300 61.900L37.100 61.600L36.900 66.400'),
        cartao(78,60.500,'Jogar',jogar,'#ffe28a')+seta('M77 68L71.200 62','M75.700 61.900L70.900 61.600L71.100 66.400')]
    jogo='<rect x="30.500" y="34" width="47" height="26" rx="4.200" fill="#315abe" stroke-width="1.900"/><svg x="33.200" y="36.500" width="41.600" height="21" viewBox="3 11 48 24.500">'+_campotocas(True)+('<svg x="36.500" y="11.500" width="15" height="17" viewBox="0 0 30 34">'+_coelho(15,33,.860)+'</svg><path d="M35.500 14v4M33.500 16h4" stroke="#ffb020" stroke-width="1.500"/>' if quantos>4 else '')+'</svg><rect x="33.200" y="36.500" width="41.600" height="21" rx="1.500" stroke-width="1.400"/>'
    return jogo+''.join(itens[:quantos])
def _historiatela():
    """Uma história em que quem joga escolhe o caminho."""
    return _notebook('<rect x="15" y="9" width="78" height="53" fill="#2b3f6b" stroke="none"/><circle cx="80" cy="18" r="5" fill="#ffe9a8" stroke="none"/><path d="M15 46H93V62H15Z" fill="#3d5a4a" stroke="none"/><path d="M40 46V28L54 17L68 28V46Z" fill="#8d6aa8" stroke-width="1.900"/><rect x="50" y="34" width="8" height="12" fill="#ffcf70" stroke-width="1.500"/><rect x="43.500" y="29" width="5" height="5" fill="#ffcf70" stroke-width="1.300"/><rect x="59.500" y="29" width="5" height="5" fill="#ffcf70" stroke-width="1.300"/><rect x="19" y="49.500" width="32" height="9.500" rx="4.700" fill="#fff" stroke-width="1.500"/><rect x="57" y="49.500" width="32" height="9.500" rx="4.700" fill="#fff" stroke-width="1.500"/>'+_texto(35,56,'Entrar',5)+_texto(73,56,'Ir embora',5))

# ---- A fase do aeroporto: o piloto, a chave, a porta do hangar e o avião ----
def _chavinha(x,y,e=1,luz=False):
    halo='<circle r="8.500" fill="#fff6c9" stroke="#e0a21b" stroke-width="1.700"/>' if luz else ''
    return f'<g transform="translate({x} {y}) scale({e})">{halo}<g stroke-width="1.500"><path d="M-.500 -1.300H6.500V3.200H4.300V1.300H2.800V2.800H.900V1.300H-.500Z" fill="#ffca45"/><circle cx="-3" r="3.300" fill="#ffca45"/><circle cx="-3" r="1" fill="#fff"/></g></g>'
def _piloto(x,y,e=1):
    """O piloto com os pés em x, y."""
    return f'<g transform="translate({x} {y}) scale({e})" stroke-width="1.700"><path d="M-3.800 0V-7H3.800V0H.800V-3H-.800V0Z" fill="#33508c"/><path d="M-4.300 -5Q-4.500 -11.500 0 -11.500T4.300 -5Z" fill="#3f86f5"/><circle cy="-15" r="4.400" fill="#f0b98a"/><path d="M-4.800 -16Q-4.500 -21 0 -21T4.800 -16Z" fill="#243f73"/><path d="M3.500 -16H7" stroke-width="2"/><circle cx="1.800" cy="-14.300" r=".800" fill="#142d53" stroke="none"/></g>'
def _hangar(aberta=False,aviao=True,chao=60):
    """O hangar cortado de lado. A porta fica à esquerda, e dá pra ver o que tem lá dentro."""
    o=f'<path d="M51 {chao}V{chao-22}Q74 {chao-42} 97 {chao-22}V{chao}Z" fill="#f4f7fd" stroke-width="2.200"/><path d="M48.500 {chao-21}Q74 {chao-44} 99.500 {chao-21}" stroke="#d9482b" stroke-width="4"/>'
    if aviao: o+=_aviaozinho(83,chao-7,0,.52)
    if aberta: o+=f'<path d="M51 {chao-1}V{chao-15}" stroke="#f4f7fd" stroke-width="3.400"/><rect x="47.500" y="{chao-20}" width="6.500" height="5" rx="1" fill="#c98a4b" stroke-width="1.700"/>'
    else: o+=f'<rect x="47.500" y="{chao-20}" width="6.500" height="20" rx="1" fill="#c98a4b" stroke-width="1.900"/><circle cx="50.700" cy="{chao-9.500}" r="2.300" fill="#ffe9a8" stroke-width="1.200"/><path d="M50.700 {chao-10}v2" stroke-width="1.300"/>'
    return o
def _plataforma(x,y,w=17):
    return f'<rect x="{x}" y="{y}" width="{w}" height="4.500" rx="1.500" fill="#c98a4b" stroke-width="1.700"/>'
def _aero(chave=(64,50),piloto=(18,60),aberta=False,luz=False,extra='',dedo='',barra=False,aviao=True):
    return _fase(_ceu_da_fase()+_hangar(aberta,aviao)+_plataforma(23,38)+(_chavinha(*chave,.95,luz) if chave else '')+(_piloto(*piloto,.92) if piloto else '')+extra,dedo,False)
def _aeromonta():
    """A hora de montar a fase: as peças embaixo e o dedo trazendo a chave."""
    pecas='<rect x="8" y="62.500" width="92" height="15" fill="#fff" stroke="none"/>'+''.join(f'<rect x="{x}" y="64.300" width="17" height="11" rx="2.600" fill="#eaf1fd" stroke="#9fb4d8" stroke-width="1.400"/>' for x in (12,32,52))+_chavinha(19.500,69.800,.9)+'<rect x="37.700" y="65.800" width="5" height="8" rx=".800" fill="#c98a4b" stroke-width="1.300"/>'+_plataforma(54,68.500,13)+'<circle cx="88" cy="69.800" r="5.600" fill="#35bd79" stroke="none"/><path d="M86.200 66.800V72.800L91 69.800Z" fill="#fff" stroke="none"/>'
    return _fase(_ceu_da_fase()+_hangar()+_plataforma(23,38)+_piloto(18,60,.92)+_chavinha(64,49,.95)+pecas,_mao(66,51,.9))
def _aeroapaga():
    botao='<rect x="30" y="17" width="48" height="13" rx="6.500" fill="#d9482b" stroke="#fff" stroke-width="2"/>'+_texto(54,25.700,'Apagar tudo',5.900,'#fff')
    return _aero(piloto=(43,60),extra='<path d="M8 11H101V62H8Z" fill="#142d53" fill-opacity=".28" stroke="none"/>'+botao,dedo=_mao(68,27,.95))
CAMINHO='<path d="M22 56H39" stroke="#ff7b52" stroke-width="2.200" stroke-dasharray="3.500 3.500"/>'
TRAVOU='<g transform="translate(44 33)"><path d="M-3.500 -3.500L3.500 3.500M3.500 -3.500L-3.500 3.500" stroke="#d9482b" stroke-width="3"/></g>'
SAIU='<path d="M84 53H54Q24 54 17 40Q13 30 21 26" stroke="#ff7b52" stroke-width="2.200" stroke-dasharray="3.500 3.500"/>'

def _dinodesenho(dentes=0):
    """O dinossauro da Debinha, com a boca aberta. Os dentes entram um por um."""
    boca='<path d="M75 31L101 25.500Q104 34 99 40.500Q86 42.500 75 31Z" fill="#c9414b" stroke-width="2.600"/>'
    posto=[(81,30),(87,28.700),(93,27.400),(98.400,26.300)][:dentes]
    return DINO.replace('<path d="M78 33H99"/>','')+boca+''.join(f'<path d="M{x-2.700} {y}L{x+2.700} {y-.900}L{x+.700} {y+6}Z" fill="#fff" stroke-width="1.700"/>' for x,y in posto)
def _dinotablet(modo):
    if modo=='pequeno': return _app(f'<g transform="translate(29 18.500) scale(.5)" stroke-width="4.400">{_dinodesenho()}</g>',_mao(75,36,.95))
    if modo=='pronto': return _app(f'<g transform="translate(33 18) scale(.53)" stroke-width="4.200">{_dinodesenho(4)}</g>')
    return _app(f'<g transform="translate(-103 0) scale(1.850)" stroke-width="1.700">{_dinodesenho(2)}</g>',_mao(75,52,.95))

def _cincousos(escolhido=None):
    """Os cinco usos da tela, com nome. Quando um é escolhido, ele ganha cor forte e os outros ficam claros."""
    from ilustracoes import D
    D=dict(D,desenho=_app(_foguetinho(),_mao(72,46,.95)))
    usos=[('Assistir','filme','#ffd9a8'),('Jogar','jogar','#ffe28a'),('Conversar','fala','#bfeadb'),('Pesquisar','busca','#cfe2ff'),('Criar','desenho','#dccbff')]
    o=''
    for i,(nome,icone,cor) in enumerate(usos):
        x,y=(2+i*35.5,2) if i<3 else (19.8+(i-3)*35.5,46)
        foco=escolhido==nome; fora=escolhido and not foco
        o+=f'<g{" opacity=\".38\"" if fora else ""}><rect x="{x}" y="{y}" width="33" height="40" rx="5.500" fill="{cor}" stroke="{"#ff6a3d" if foco else "#142d53"}" stroke-width="{3.400 if foco else 1.900}"/><svg x="{x+4}" y="{y+5}" width="25" height="20.400" viewBox="0 0 108 88"><g stroke-width="5">{D[icone]}</g></svg>'+_texto(x+16.500,y+34.600,nome,5.400)+'</g>'
    return o
def _reuniao():
    """A reunião do Júlio no computador: quatro pessoas, com a câmera e o microfone ligados."""
    def gente(x,y,fundo,pele,cabelo,roupa): return f'<rect x="{x}" y="{y}" width="35" height="20" rx="2.500" fill="{fundo}" stroke-width="1.300"/><svg x="{x}" y="{y}" width="35" height="20" viewBox="0 0 35 20"><path d="M8 20Q9 14 17.500 14T27 20Z" fill="{roupa}" stroke-width="1.300"/><circle cx="17.500" cy="9.500" r="4.600" fill="{pele}" stroke-width="1.300"/><path d="M12.700 9Q12.500 3.500 17.500 3.500T22.300 9Q17.500 5.500 12.700 9Z" fill="{cabelo}" stroke-width="1.100"/></svg>'
    return _notebook(gente(17.500,11,'#cfe2ff','#e8b083','#4a2f24','#35bd79')+gente(55.500,11,'#ffe6c2','#a86b45','#21324f','#ff7b6a')+gente(17.500,33,'#e4dbff','#f2c9a0','#a4562a','#ffca45')+gente(55.500,33,'#d6f3e4','#c98a5c','#2b2440','#3f86f5')
        +'<rect x="15" y="54" width="78" height="9" fill="#243f73" stroke="none"/><circle cx="46" cy="57.800" r="3" fill="#35bd79" stroke="none"/><circle cx="54" cy="57.800" r="3" fill="#35bd79" stroke="none"/><circle cx="62" cy="57.800" r="3" fill="#ff4d4d" stroke="none"/>','#f4f7fd')
PASSOS=['Do que ele gosta?','O que vale a pena exercitar?','Como vai ser o meu dia?','O que ele vai fazer na tela?','O que eu vou dizer?']
DIAS={
 'sab':('Sábado','#17966b',['Avião','Explicar','Com tempo','Criar uma fase','“Me ensina a montar?”']),
 'ter':('Terça-feira','#c2620c',['Avião','Explicar','Corrido','Assistir ao vídeo','“Repara e me explica?”']),
 'qui':('Quinta-feira','#6a48c9',['Avião','Explicar','Sem poder parar','Criar, com uma aula','“Me mostra o que fez?”']),
 'voce':('Na sua casa','#315abe',[None]*5),
}
def _plano(dia,ate=5,focos=()):
    """O plano de um dia: os cinco passos, com número. Só aparecem as respostas que já foram dadas.

    Na casa de quem assiste, o passo respondido ganha um visto. O passo da vez fica em amarelo.
    """
    nome,cor,respostas=DIAS[dia]
    o='<rect x="1.500" y="1.500" width="105" height="85" rx="7" fill="#fff" stroke-width="2"/><path d="M1.500 13V8.500Q1.500 1.500 8.500 1.500H99.500Q106.500 1.500 106.500 8.500V13Z" fill="'+cor+'" stroke-width="2"/>'+_texto(54,10.300,nome,7.200,'#fff',900)
    for i,(pergunta,resposta) in enumerate(zip(PASSOS,respostas)):
        y=15.300+i*14.100; foco=i+1 in focos; cheio=i<ate
        o+=f'<rect x="4.500" y="{y:.1f}" width="99" height="12.900" rx="3.400" fill="{"#fff0b8" if foco else "#f4f7fd"}" stroke="{"#ff7b52" if foco else "#d5dfef"}" stroke-width="{1.700 if foco else .900}"/>'
        o+=f'<circle cx="11.800" cy="{y+6.450:.1f}" r="4.500" fill="{"#ff7b52" if foco else cor if cheio else "#9fb4d8"}" stroke="none"/>'+_texto(11.800,f'{y+8.650:.1f}',i+1,6.200,'#fff',900)
        o+=_texto(19.500,f'{y+4.450:.1f}',pergunta,3.950,'#4a6285',700,'start')
        if cheio and resposta: o+=_texto(19.500,f'{y+11:.1f}',resposta,6,'#142d53',900,'start')
        elif cheio: o+=f'<path d="M91.500 {y+6.700:.1f}l2.700 2.700 5 -5.600" stroke="#17966b" stroke-width="2.400"/>'
        else: o+=f'<path d="M20 {y+10.500:.1f}H{[62,70,58,74,90][i]}" stroke="#b9c8e2" stroke-width="1.300" stroke-dasharray="2.600 2.600"/>'
    return o
def _planos():
    """Todos os momentos do plano que a aula 10 mostra: um passo por vez, no dia do Júlio e na casa de quem assiste."""
    d={'plan'+x:_plano(x) for x in ('sab','ter','qui')}
    d.update({f'plan{x}{n}':_plano(x,n,(n,)) for x,ns in (('sab',range(1,6)),('ter',(3,4,5)),('qui',(3,4,5))) for n in ns})
    d.update({f'plan{x}falta{n}':_plano(x,n-1,(n,)) for x,n in (('ter',5),('qui',5))})
    d.update({f'plan{x}casa':_plano(x,2) for x in ('ter','qui')})
    d.update({f'plan{x}iguais':_plano(x,5,(1,2)) for x in ('sab','ter','qui')})
    d.update({f'plan{x}muda':_plano(x,5,(3,4,5)) for x in ('sab','ter','qui')})
    d.update({f'planvoce{n}':_plano('voce',n-1,(n,)) for n in range(1,6)})
    d.update(planvoce=_plano('voce',0),planvocedois=_plano('voce',2),planvocepronto=_plano('voce'),planliga=_plano('sab',5,(1,2,5)))
    return d
def _pistanoite(luz=True):
    """A fase de noite. Com as luzes acesas, o avião enxerga onde a pista começa."""
    o='<rect x="8" y="11" width="93" height="67" fill="#22335f" stroke="none"/><g fill="#ffe9a8" stroke="none">'+''.join(f'<circle cx="{x}" cy="{y}" r="{r}"/>' for x,y,r in ((20,20,1),(36,28,.8),(52,18,1),(88,24,1),(70,31,.8)))+'</g><circle cx="90" cy="38" r="0" fill="#fff"/>'
    o+='<path d="M8 62H101V78H8Z" fill="#33473f" stroke-width="1.900"/><rect x="18" y="62" width="74" height="7" rx="2" fill="#5a6780" stroke-width="1.700"/>'
    if luz: o+=''.join(f'<path d="M{x} 61L{x-3.400} 51H{x+3.400}Z" fill="#ffe28a" fill-opacity=".55" stroke="none"/><circle cx="{x}" cy="61" r="2.300" fill="#ffca45" stroke-width="1.300"/>' for x in range(24,90,13))
    return _fase(o+_aviaozinho(38,35,14,.9)+_piloto(13.500,69,.72))
def _frasecel():
    return _celular('<rect x="32" y="9" width="44" height="68" fill="#eaf6ff" stroke="none"/><path d="M37 22H71Q73.500 22 73.500 24.500V50Q73.500 52.500 71 52.500H50L42 60V52.500H37Q34.500 52.500 34.500 50V24.500Q34.500 22 37 22Z" fill="#fff" stroke-width="2.200"/><path d="M39.500 30H68.500M39.500 36H61" stroke="#e0a21b" stroke-width="3.200"/><path d="M39.500 43.500H66" stroke="#17966b" stroke-width="3.200"/>')
def _perguntascel():
    b=lambda y,a,b2,c: f'<rect x="35.500" y="{y}" width="37" height="25" rx="5" fill="{c}" stroke-width="1.800"/>'+_texto(54,y+10.500,a,6.600)+_texto(54,y+19,b2,6.600)
    return _celular('<rect x="32" y="9" width="44" height="68" fill="#eaf6ff" stroke="none"/>'+b(15,'O que','ele fez?','#fff2c4')+b(45,'O que eu','mudo?','#d9f7e4'))
def _separada():
    """A atividade que já ficou escolhida, com a estrela, na tela do tablet."""
    return '<rect x="1.500" y="5" width="105" height="78" rx="11" fill="#315abe"/><rect x="8" y="11.500" width="92" height="65" rx="5" fill="#eaf1fd" stroke-width="2"/><rect x="14" y="18" width="56" height="52" rx="6" fill="#fff" stroke-width="2.200"/><rect x="19" y="23" width="46" height="27" rx="3" fill="#cdeebc" stroke="none"/><circle cx="35" cy="36.500" r="7.500" fill="#ff7b6a" stroke-width="2"/><rect x="45" y="29" width="13" height="13" rx="3" fill="#ffca45" stroke-width="2"/><rect x="26" y="55" width="32" height="10" rx="5" fill="#35bd79" stroke="none"/><path d="M39.500 57.300V62.700L44.500 60Z" fill="#fff" stroke="none"/><path d="M85 27L88 34L95.500 34.500L89.700 39.500L91.600 47L85 43L78.400 47L80.300 39.500L74.500 34.500L82 34Z" fill="#ffd45c" stroke-width="2.200"/><path d="M78 56H93M78 63H89" stroke="#9fb4d8" stroke-width="3"/>'
def _jogosimples():
    """Um jogo simples de criança na tela do computador."""
    return _notebook('<rect x="15" y="9" width="78" height="53" fill="#cdeeff" stroke="none"/><path d="M15 53H93V63H15Z" fill="#7fd08c" stroke-width="1.800"/><rect x="42" y="38" width="20" height="5" rx="2" fill="#c98a4b" stroke-width="1.600"/><rect x="70" y="28" width="18" height="5" rx="2" fill="#c98a4b" stroke-width="1.600"/><rect x="22" y="42" width="11" height="11" rx="3" fill="#ff7b6a" stroke-width="2"/><circle cx="25.500" cy="46.500" r="1" fill="#142d53" stroke="none"/><circle cx="29.500" cy="46.500" r="1" fill="#142d53" stroke="none"/><path d="M34 38Q40 26 49 33" stroke="#ff7b6a" stroke-width="1.800" stroke-dasharray="3 3"/><circle cx="52" cy="31" r="3.600" fill="#ffd45c" stroke-width="1.800"/><circle cx="79" cy="21" r="3.600" fill="#ffd45c" stroke-width="1.800"/>'+_texto(27,18,'10',7.500))
def _labirinto():
    return _notebook('<rect x="15" y="9" width="78" height="53" fill="#fff4de" stroke="none"/><path d="M20 14H88V57H20V24M30 14V34H44M54 14V26M30 46H54V36H66V24M78 24V46H66M42 57V46" stroke="#7a4df0" stroke-width="3"/><circle cx="25" cy="19" r="2.800" fill="#ff5e5e" stroke-width="1.500"/><path d="M83 52l-3 -4h6z" fill="#35bd79" stroke-width="1.500"/>')
def _corrida():
    return _notebook('<rect x="15" y="9" width="78" height="53" fill="#a9dcae" stroke="none"/><path d="M28 48Q18 34 32 24T62 22T84 34T66 50T28 48Z" stroke="#5a6780" stroke-width="10"/><path d="M28 48Q18 34 32 24T62 22T84 34T66 50T28 48Z" stroke="#fff" stroke-width="1.300" stroke-dasharray="4 4"/><rect x="45" y="16" width="10" height="6.500" rx="2.500" fill="#ff5e5e" stroke-width="1.700"/>')
def _camadas():
    """Um caminho de blocos sendo montado, peça por peça."""
    b=''.join(f'<rect x="{x}" y="{y}" width="11" height="11" rx="1.500" fill="{c}" stroke-width="1.800"/>' for x,y,c in [(18,50,'#c98a4b'),(29,50,'#c98a4b'),(40,50,'#c98a4b'),(40,39,'#ffca45'),(62,50,'#c98a4b'),(73,50,'#c98a4b'),(73,39,'#ffca45'),(73,28,'#ff7b6a')])
    return _notebook('<rect x="15" y="9" width="78" height="53" fill="#dff1ff" stroke="none"/>'+b+'<rect x="51" y="28" width="11" height="11" rx="1.500" fill="#8d5cf0" stroke-width="1.800" transform="rotate(-8 56 33)"/>')+_mao(58,34,.9)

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
 'brigadeiro':'<path d="M6 60H102L93 78H15Z" fill="#cfdcf2"/><g><path d="M14 60L18 48H36L40 60ZM41 60L45 48H63L67 60ZM68 60L72 48H90L94 60Z" fill="#ff8fb0"/><circle cx="27" cy="42" r="12" fill="#6b4028"/><circle cx="54" cy="42" r="12" fill="#6b4028"/><circle cx="81" cy="42" r="12" fill="#6b4028"/></g><path d="M22 38l3 3M30 45l3 1M50 37l3 2M57 45l3-2M77 38l2 3M85 44l3-1" stroke="#ffd9b0" stroke-width="2.500"/>',
 'lixo':'<path d="M34 26Q10 40 14 66Q17 82 54 82T94 66Q98 40 74 26Z" fill="#4d6284"/><path d="M34 26Q44 18 40 8L54 15L68 8Q64 18 74 26Q54 33 34 26Z" fill="#6c82a6"/><path d="M30 44Q26 56 31 66" stroke="#a9bad6" stroke-width="4"/>',
 # Os três dias da semana: com tempo (coração), corrido (balão) e sem poder parar (estrela).
 'semana3':_semana((1,'#ffd45c','f'),(3,'#b3a6f5','e'),(5,'#8fd9c2','c')),
 'semanatempo':_semana((5,'#8fd9c2','c')),
 'semanaum':_semana((1,'#ffd45c','f')),
 'semanadois':_semana((1,'#ffd45c','f'),(3,'#ffd45c','f'),(5,'#8fd9c2','c'),(6,'#8fd9c2','c')),
 'semanacorrida':_semana(*((d,'#ffd45c','f') for d in (0,1,3,4))),
 'semanavazia':_semana(),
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
 'corredorsoum':'<rect x="1" y="1" width="106" height="86" rx="9" fill="#fff4de"/><path d="M12 8V80" stroke="#ff5e5e" stroke-width="4"/><path d="M14 28H78" stroke="#e0a91c" stroke-dasharray="4 5" stroke-width="3"/><path d="M76 20L100 28L76 36L82 28Z" fill="#ffca45"/><path d="M20 52L44 60L20 68L26 60Z" fill="#58a6f5" stroke-dasharray="4 4"/>'+_texto(74,67,'?',26),
 'marcaszero':_marcas(0),
 'marcasuma':_marcas(1),
 'marcas':_marcas(),
 'portoesmeio':_mapatela(48),
 'portoescerto':_mapatela(69,True),
 'sofagato':_quadro(SOFA+PELUCIA,gravando=True),
 'sofamao':_quadro(SOFA,mao=True),
 'sofavazio':_quadro(SOFA),
 'gatomochila':'<path d="M34 24Q34 6 54 6T74 24" stroke-width="5"/><path d="M58 24L62 8L72 17L82 10L84 28" fill="#ffae59"/><rect x="22" y="22" width="64" height="60" rx="15" fill="#4f86f0"/><rect x="31" y="49" width="46" height="25" rx="7" fill="#86adf7"/><path d="M31 57H77" stroke-width="2.500"/><path d="M22 38Q12 42 13 62M86 38Q96 42 95 62" stroke-width="5"/>',
 # O dinossauro ainda sem a asa, na folha que escorrega: é o que a Debinha não consegue desenhar.
 'lugares':_lugares(),
 'lugaresfilhote':_lugares(filhote=_filhote(68,48,.23),dedo=_mao(73,47,.9)),
 'lugaresagua':_lugares('ac pc','ab pb'),
 'lugaresarvore':_lugares('ac','pc ab pb'),
 'lugaresarvores':_lugares('ac ab','pc pb'),
 'lugaresnenhuma':_lugares('','ac pc ab pb'),
 'lugarespedra':_lugares('pc pb','ac ab'),
 'lugareslonge':_lugares('pb','ac pc ab'),
 'lugaresachou':_lugares(vai={'ac':(69,50)},filhote=_filhote(53,37,.23),dedo=_mao(71,45,.9)),
 'lugarespedraachou':_lugares(vai={'pb':(69,48)},filhote=_filhote(82,60,.23),dedo=_mao(70,45,.9)),
 'lugaresarrasta':_lugares(vai={'pb':(46,49)},dedo=_mao(48,46,.9)),
 'lugaresnovo':_lugares('','ab',vai={'pb':(46,49)}),
 'lugaresnote':_notebook('<g transform="translate(-16.700 -7.800) scale(1.150)" stroke-width="3">'+_campo()+'</g>'),
 'fasemonta':_fase(_ceu_da_fase()+_pista(70,60,27)+_nuvem(24,38,.5)+_montanha(50,40,.62),_mao(53,38,.95),True),
 'fasepronta':_fase(_ceu_da_fase()+_pista(82,62,16)+_montanha(57,61)+_nuvem(57,62,1.050)+_aviaozinho(20,38)),
 'fasebatida':_fase(_ceu_da_fase()+_pista(82,62,16)+_montanha(57,61)+_nuvem(57,62,1.050)+_aviaozinho(35,42)+_batida(48,42)),
 'fasenuvem':_fase(_ceu_da_fase()+_pista(82,62,16)+_montanha(57,61)+_nuvem(57,62,1.050,True)+_montanha(57,61,1,True)+'<path d="M14 42H49" stroke="#ff7b52" stroke-width="2.400" stroke-dasharray="4 4"/>'+_batida(50,43)),
 'fasearrasta':_fase(_ceu_da_fase()+_pista(82,62,16)+_montanha(57,61)+_nuvem(30,58,.850),_mao(35,48,.95),True),
 'fasecerta':_fase(_ceu_da_fase()+_pista(82,62,16)+_montanha(57,61)+_nuvem(27,58,.750)+'<path d="M12 34Q50 6 88 56" stroke="#ff7b52" stroke-width="2.400" stroke-dasharray="4 4"/>'+_aviaozinho(73,31,32,.560)),
 # O jogo das tocas, no programa de slides, e a fase do aeroporto, no tablet.
 'slidesvazio':_notebook(_quadrinho(17.500,12,.265,'<rect width="54" height="40" fill="#fff" stroke="none"/>','#3f86f5',2)+_quadrinho(35,14.500,1,'<rect width="54" height="40" fill="#fff" stroke="none"/><path d="M27 13V27M20 20H34" stroke="#a9bbda" stroke-width="3"/>'),'#e9effa'),
 'tocas':_slides(_campotocas(),0,1),
 'tocacoelho':_slides(_telacoelho(),1,2),
 'tocatatu':_slides(_telatatu(False),2),
 'tocavolta':_slides(_telatatu(),2),
 'tocaspegadas':_slides(_campotocas(True),0,3,'',True),
 'tocasfila':_tocasfila(),
 'tocaslink':_tocaslink(),
 'tocasachou':_tocasachou(),
 'historiatela':_historiatela(),
 'usosnojogo':_usos(0),
 'usosassistir':_usos(1),
 'usospesquisar':_usos(3),
 'usoscriar':_usos(4),
 'usostodos':_usos(),
 'aeromonta':_aeromonta(),
 'aerofase':_aero(),
 'aeroapaga':_aeroapaga(),
 'aeroporta':_aero(piloto=(43,60),extra=CAMINHO+TRAVOU),
 'aerodentro':_aero(piloto=(43,60),luz=True,extra=CAMINHO),
 'aeroperto':_aero(chave=(30,55),dedo=_mao(32,57,.9)),
 'aeroalto':_aero(chave=(31.500,32.500),dedo=_mao(34,34,.9)),
 'aerocerta':_aero(chave=(31.500,32.500),luz=True),
 'aerovoou':_aero(chave=None,piloto=None,aberta=True,aviao=False,extra=SAIU+_aviaozinho(35,22,-16,.66)),
 'pao':'<path d="M24 30H84L79 82H29Z" fill="#d9a866"/><path d="M24 30L30 22H78L84 30Z" fill="#c08f4e"/><path d="M36 24Q30 4 42 4T50 24ZM51 24Q48 -1 59 2T65 24ZM66 24Q68 6 77 9T76 25Z" fill="#f0bf7a"/><path d="M39 11l5 2M39.500 17l6 1.500M55 9l5 1.500M55 16l6 1M71 15l4 1.500" stroke-width="2"/><path d="M41 50Q54 42 67 50M44 60Q54 54 64 60" stroke="#a8763a" stroke-width="2.600"/>',
 'pistacurta':_fase(_ceu_da_fase(56)+_pista(18,58,30)+'<path d="M20 57H72" stroke="#ff7b52" stroke-width="2.200" stroke-dasharray="4 4"/>'+_aviaozinho(80,54)+_texto(80,38,'!',18,'#d9482b')),
 'pistaponta':_fase(_ceu_da_fase(56)+_pista(18,58,30)+_aviaozinho(80,54),_mao(49,60,.78)),
 'pistalonga':_fase(_ceu_da_fase(56)+_pista(18,58,74)+_aviaozinho(70,53.500),_mao(91,60,.78)),
 'dinodente':_dinotablet('pequeno'),
 'dinodentegrande':_dinotablet('grande'),
 'dinodentes':_dinotablet('pronto'),
 **_planos(),
 'pistanoite':_pistanoite(),
 'pistaescura':_pistanoite(False),
 'cincousos':_cincousos(),
 'usocriarfoco':_cincousos('Criar'),
 'usoassistirfoco':_cincousos('Assistir'),
 'reuniao':_reuniao(),
 'frasecel':_frasecel(),
 'perguntascel':_perguntascel(),
 'separada':_separada(),
 'jogosimples':_jogosimples(),
 'labirinto':_labirinto(),
 'corrida':_corrida(),
 'montablocos':_camadas(),
 'aulajogo':_aulatela(True),
 'aviaoagua':_celular('<rect x="33" y="10" width="42" height="66" fill="#cdeeff" stroke="none"/><g transform="translate(45 19) scale(.42)" stroke-width="3.400"><path d="M-14 8Q-20 8 -20 1T-12 -6Q-9 -15 1 -13T12 -4Q20 -4 20 2T14 8Z" fill="#fff" stroke="#7fa3cf"/></g><path d="M33 53H75V76H33Z" fill="#5fb7ea" stroke="none"/><path d="M33 53H75" stroke-width="2"/><g stroke-width="2"><path d="M46 44L44 51M60 44L61 51" stroke-width="2.200"/><path d="M38 51.500H67Q66 56.500 61 56.500H42Q38.500 56.500 38 51.500Z" fill="#ffd45c"/><path d="M38 33L41 25H45L46 33" fill="#ffb199"/><path d="M37 34Q39 32.500 44 32.500H60Q69 33 69 38.500T60 44H46Q40 43 37 34Z" fill="#ff7b52"/><path d="M58 34.500H62.500Q65 35.500 65.500 37.500H58Z" fill="#dff4ff" stroke-width="1.500"/><path d="M48 31H60" stroke-width="3.600"/><path d="M71.500 33.500V43.500" stroke-width="1.800"/></g><path d="M37 63Q40 60.500 43 63T49 63M57 68Q60 65.500 63 68T69 68M41 71Q43.500 69 46 71" stroke="#fff" stroke-width="1.800"/>'),
 'pulotela':_notebook('<g transform="translate(12.500 5) scale(.770)" stroke-width="3.600">'+_pulo(20,(62,56))+'</g>'),
 'caotela':_fase('<rect x="8" y="11" width="93" height="67" fill="#ffeccb" stroke="none"/><path d="M8 62H101" stroke="#d8a86b" stroke-width="2.500"/><g transform="translate(18 14) scale(.660)" stroke-width="4">'+CAO+'<path d="M42 55Q49 60 57 54L60 68Q55 77 48 70Q43 73 40 66Z" fill="#ffca45"/></g>'),
 'memoriatela':_fase('<rect x="8" y="11" width="93" height="67" fill="#e6ecfb" stroke="none"/>'+''.join(f'<rect x="{x}" y="{y}" width="20" height="24" rx="3.500" fill="{"#fff" if v else "#7a4df0"}" stroke-width="2"/>'+(f'<circle cx="{x+10}" cy="{y+12}" r="6" fill="#ff7b6a" stroke-width="1.800"/>' if v else f'<path d="M{x+6} {y+12}H{x+14}M{x+10} {y+8}V{y+16}" stroke="#fff" stroke-width="2"/>') for x,y,v in [(17,17,0),(44,17,1),(71,17,0),(17,47,0),(44,47,0),(71,47,1)])),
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
 # Aula 8: tudo o que se cria aparece dentro de uma tela, com o programa aberto.
 'desenhotela':_app(_foguetinho(),_mao(72,46,.95)),
 'desfazer':_app(_foguetinho('<path d="M44 26Q58 50 66 28T84 40" stroke="#142d53" stroke-width="3"/>'),_mao(18.500,65.500,.62),0,True),
 'musicatela':_musica(),
 'dinotela':_dinotela(),
 'dinoasa':_dinotela(True),
 'convitetela':_convitetela(),
 'mapacelular':_mapacelular(),
 'cartaotela':_app('<rect x="27" y="15" width="70" height="49" fill="#ffe3ee" stroke="none"/><path d="M46 58V45Q46 41 50 41H74Q78 41 78 45V58Z" fill="#fff" stroke-width="2.400"/><path d="M46 48Q50 53 54 48T62 48T70 48T78 48" stroke="#ff7b6a" stroke-width="3"/><path d="M62 40V31" stroke="#3f86f5" stroke-width="3.400"/><path d="M62 21Q67 27 62 30Q57 27 62 21Z" fill="#ffca45" stroke-width="1.900"/><path d="M41 60H83" stroke-width="2.400"/><path d="M37 26Q33 21 36.500 20T38.500 23Q40 19 42.500 21T38 28ZM86 30Q82 25 85.500 24T87.500 27Q89 23 91.500 25T87 32Z" fill="#ff7b6a" stroke="none"/>','',1),
 'cartaztela':_cartaztela(),
 'slidetela':_slidetela(),
 'programacheio':_programacheio(),
 'tresiguais':_tresiguais(),
 'aulatela':_aulatela(),
 'videotela':'<rect x="2" y="5" width="104" height="78" rx="10" fill="#243f73"/><rect x="9" y="12" width="90" height="44" rx="4" fill="#ffeccb" stroke-width="2"/><svg x="10" y="13" width="88" height="42" viewBox="10 13 88 42"><g transform="translate(25 10) scale(.56)" stroke-width="4.400">'+SOFA+PELUCIA+'</g></svg><g stroke="none"><rect x="9" y="62" width="27" height="13" rx="3" fill="#3f86f5"/><rect x="39" y="62" width="20" height="13" rx="3" fill="#8d5cf0"/><rect x="62" y="62" width="37" height="13" rx="3" fill="#4bbf92"/></g><path d="M47 59V79" stroke="#ff5e5e" stroke-width="3"/>',
}
# O personagem que a Debinha desenha na demonstração da aula 8, a partir da arte exportada do programa.
_heroi=(Path(__file__).with_name('telas')/'heroi.svg').read_text('utf8')
CAPITULOS['heroi']='<g transform="translate(10 0) scale(1.375)">'+re.sub(r'^<svg[^>]*>|</svg>\s*$','',_heroi.strip())+'</g>'
# Os desenhos que mostram esse personagem dentro da tela.
_h=CAPITULOS['heroi']
CAPITULOS['jogotela']=_jogotela().replace('@HEROI@',_h)
CAPITULOS['tresdiferentes']=_tresdiferentes().replace('@HEROI@',_h)
CAPITULOS['heroitela']=_app(f'<g transform="translate(37.500 15.500) scale(.52)" stroke-width="4">{_h}</g>')
CAPITULOS['heroinovo']=_app(f'<g transform="translate(37.500 19) scale(.48)" stroke-width="4">{_h}</g><path d="M50 24.500L48.500 16.500L55 20.500L60 15.500L65.500 20.500L72 16.500L70.500 24.500Z" fill="#ffca45" stroke-width="1.900"/><circle cx="54" cy="50.500" r="2.300" fill="#ff7b6a" stroke="none"/><circle cx="60.500" cy="53" r="2.300" fill="#ffca45" stroke="none"/><circle cx="67" cy="50.500" r="2.300" fill="#8d5cf0" stroke="none"/>')
