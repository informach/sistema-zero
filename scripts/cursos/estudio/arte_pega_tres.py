"""Objetos de papel da brincadeira e marcadores do jogo Pega três estrelas!"""
import re
from xml.etree import ElementTree as et

from arte_cena_viva import grava
from arte_oi_gato import ESTRELA, dentro


def gerar():
    grava('tres-ponto',f'<path d="{ESTRELA}" fill="#ffcf37" stroke="#ffb523" stroke-width="3" stroke-linejoin="round"/>',48,48)
    grava('tres-papel',"""<path d="M90 10L115 61 172 70 131 111 141 168 90 141 39 168 49 111 8 70 65 61Z" fill="#ffda48" stroke="#d76822" stroke-width="9" stroke-linejoin="round"/>
    <path fill="#fff28a" d="M90 10V94L65 61ZM8 70L90 94 49 111ZM172 70L90 94 115 61Z"/>
    <path fill="#ffad29" d="M39 168L90 94 90 141ZM141 168L90 94 131 111Z"/>
    <path d="M63 86v8M117 86v8M78 103q12 15 24 0" fill="none" stroke="#63304a" stroke-width="7" stroke-linecap="round"/>
    <ellipse cx="54" cy="102" rx="9" ry="5" fill="#ff8350"/><ellipse cx="126" cy="102" rx="9" ry="5" fill="#ff8350"/>""",180,180)
    grava('tres-caixa',"""<ellipse cx="358" cy="267" rx="342" ry="21" fill="#27365c" opacity=".16"/>
    <path d="M13 62L59 9H643L689 62V112H13Z" fill="#0d4365" stroke="#196688" stroke-width="12" stroke-linejoin="round"/>
    <path d="M24 74H678L649 242Q647 263 621 263H81Q56 263 53 241Z" fill="#27bbb4" stroke="#15657c" stroke-width="9"/>
    <path d="M39 113H669L665 142H43Z" fill="#098e99"/>
    <rect x="7" y="64" width="688" height="50" rx="16" fill="#55e2cf" stroke="#15657c" stroke-width="9"/>
    <path d="M29 80H668" stroke="#c2ffdf" stroke-width="8" stroke-linecap="round"/>
    <path d="M102 156V226M142 156V226M560 156V226M600 156V226" stroke="#109da6" stroke-width="19" stroke-linecap="round"/>
    <rect x="209" y="151" width="284" height="84" rx="42" fill="#fff5dc" stroke="#188896" stroke-width="7"/><path d="M351 219L321 190C300 166 337 154 351 177C365 154 402 166 381 190Z" fill="#ef6480"/>""",716,290)
    cores=['#20d9aa','#ff6681','#ffad18','#8671ff']
    confete=''.join(f'<rect x="{x}" y="{y}" width="14" height="31" rx="5" fill="{cores[i%4]}" transform="rotate({i*73} {x} {y})"/>' for i,(x,y) in enumerate([(45,128),(120,60),(231,92),(280,28),(387,103),(474,69),(542,33),(653,117),(710,45),(765,199),(69,209),(714,249)]))
    grava('tres-festa',confete,810,310)
    # A moldura alta com a seleção de duas voltas, antes de abrir o menu.
    moldura=dentro('faisca-cv-de-novo-de-novo-cheio-repetir')
    campo=dentro('faisca-cv-de-novo-de-novo-dois-repetir')
    grava('tres-repetir-dois',moldura.rsplit('<rect',1)[0]+'<rect'+campo.rsplit('<rect',1)[1],258.88,255)
    # A mesa rola horizontalmente ao inserir a terceira pilha.
    lateral='<defs><clipPath id="mesa"><rect width="192" height="705"/></clipPath></defs><g clip-path="url(#mesa)">'
    for i,(nome,x,y) in enumerate([('04-comecar',0,0),('05-repetir',0,70),('06-andar',16,144),('07-pular',16,218),
                                   ('00-encostar',0,418),('01-andar',0,488),('02-estrela',0,562),('03-som',0,627)]):
        svg=dentro('faisca-cv-pega-tres-estrelas-bloco-'+nome)
        svg=re.sub(r'(id="|url\(#)([a-zA-Z0-9_-]+)',lambda m:m[1]+'g'+str(i)+m[2],svg)
        lateral+=f'<g transform="translate({x-212} {y})">{svg}</g>'
    grava('tres-lateral',lateral+'</g>',192,705)
    # Nas trocas de personagem basta atualizar a faixa abaixo do palco.
    et.register_namespace('', 'http://www.w3.org/2000/svg')
    for quem,sufixo in [('gato',''),('estrela','-estrela'),('praia','-praia')]:
        raiz=et.fromstring('<svg xmlns="http://www.w3.org/2000/svg">'+dentro('faisca-cv-pega-tres-estrelas-base'+sufixo)+'</svg>')
        faixa=raiz[-1]
        primeiro=next(i for i,q in enumerate(faixa) if q.get('y')=='534' and q.get('fill')=='#1b2547')
        faixa[:]=faixa[primeiro:]
        grava('tres-faixa-'+quem,'<g transform="translate(-719 -534)">'+''.join(et.tostring(q,encoding='unicode') for q in raiz)+'</g>',561,266)
