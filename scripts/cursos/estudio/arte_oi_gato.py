"""A arte da parte 1 do Oi, Gato!: a meia por cima do tênis, os três cartões e o jogo pronto como a aula o mostra.

    python scripts/cursos/estudio/arte_oi_gato.py

Escreve art/aulas/estudio/faisca-cv-{parede,meia-esticada,cartao-*,jogo-pronto}.svg. O pé, a meia e o tênis são os da Computação
(faisca-ordem-*), com os mesmos 444 × 344. O arte_cena_viva.py apaga as faisca-cv-* e chama este arquivo no fim.
"""
import re

from arte_cena_viva import PALCO, SAIDA, grava, n

CARTAO = (350, 430)
CHAO = 318                    # onde pisa quem fica dentro do cartão
JOGO = (960, 600)
BARRA = 100
K = JOGO[0] * .9 / PALCO[0]        # a cena ocupa 90% do jogo, como no motor
CENA_EM = ((JOGO[0] - PALCO[0] * K) / 2, BARRA + (JOGO[1] - BARRA - PALCO[1] * K) / 2)
BANDEIRA = (56, 50)
ESTRELA = 'M24 5l5.8 12 13.2 1.9-9.5 9.3 2.2 13.1L24 35l-11.7 6.3 2.2-13.1L5 18.9 18.2 17z'


def dentro(nome):
    """O desenho de uma peça pronta, sem a tag svg."""
    return re.sub(r'^<svg[^>]*>|</svg>\s*$', '', (SAIDA / f'{nome}.svg').read_text(encoding='utf8').strip())


def parede():
    """A parede do quarto sem a janela e a estante, para os cartões e o jogo ficarem sozinhos na tela."""
    quarto = dentro('faisca-fin-quarto')
    grava('parede', quarto[:quarto.index('<g')], 1920, 1080)


def meia_esticada():
    """A meia por cima do tênis (mesmo lugar do faisca-ordem-tenis): os cadarços fazem calombos e o bico sobra, torto."""
    corpo = 'M150 176C170 156 196 138 222 146C240 150 246 170 262 176C280 172 292 184 300 196C330 200 366 206 396 214C424 220 436 214 452 198C470 180 500 178 512 198C524 220 506 246 484 262C462 280 446 300 424 316C404 332 380 334 350 334H150C132 334 126 318 128 300Z'
    bico = 'M404 216C430 219 440 210 452 198C470 180 500 178 512 198C524 220 506 246 484 262C462 280 446 300 424 316C414 324 404 329 392 331C376 300 378 246 404 216Z'
    s = f'<path d="{corpo}" fill="#0f8f86" transform="translate(0 6)"/><path d="{corpo}" fill="#21b8ab"/><path d="{bico}" fill="#ffc638"/>'
    s += '<path d="M470 214C482 208 490 212 490 222M452 236C462 238 468 244 468 252" fill="none" stroke="#d99b12" stroke-width="6" stroke-linecap="round"/>'
    # Calombos e pregas: a meia está esticada em cima do tênis.
    s += '<path d="M214 176C232 170 246 180 250 194M264 202C280 196 292 204 296 218M196 214C232 226 268 238 312 240M190 262C240 276 300 276 356 268M196 300C240 308 296 308 340 302" fill="none" stroke="#0f8f86" stroke-width="7" stroke-linecap="round"/>'
    s += ''.join(f'<circle cx="{x}" cy="{y}" r="8" fill="#fffdf5"/>' for x, y in ((214, 244), (262, 258), (318, 254), (232, 288), (290, 290), (352, 288)))
    # O cano da meia não passa do meio do tênis.
    s += '<path d="M158 160C176 158 188 168 186 184L166 318C163 336 148 342 134 336C120 330 116 318 119 304L136 182C138 168 146 161 158 160Z" fill="#117d7e"/>'
    s += '<path d="M160 172L140 326" fill="none" stroke="#ffe788" stroke-width="11" stroke-linecap="round"/>'
    grava('meia-esticada', s, 530, 350)


def cartao(nome, fundo, frente=''):
    w, h = CARTAO
    s = f'<defs><clipPath id="v"><rect x="16" y="14" width="{w - 32}" height="{h - 40}" rx="30"/></clipPath></defs>'
    s += f'<rect y="10" width="{w}" height="{h - 10}" rx="44" fill="#c9b6d8"/><rect width="{w}" height="{h - 12}" rx="44" fill="#ffffff"/>'
    grava(f'cartao-{nome}', s + f'<g clip-path="url(#v)">{fundo}</g>{frente}', w, h)


def cartoes():
    praia = ('<rect width="350" height="430" fill="#9fdcff"/><circle cx="278" cy="78" r="34" fill="#ffd34d"/><rect y="300" width="350" height="130" fill="#f4d58d"/>'
             '<path d="M0 300q60-18 120 0t120 0 120 0v16H0z" fill="#4fb3e8" opacity=".6"/>')
    noite = '<rect width="350" height="430" fill="#253a73"/><rect y="300" width="350" height="130" fill="#3b4d7a"/>'
    noite += ''.join(f'<circle cx="{x}" cy="{y}" r="4" fill="#ffffff" opacity=".7"/>' for x, y in ((58, 72), (112, 48), (292, 66), (250, 110), (48, 150)))
    luz = '<circle cx="175" cy="208" r="150" fill="#ffe680" opacity=".16"/><circle cx="175" cy="208" r="108" fill="#ffe680" opacity=".22"/>'
    mata = '<rect width="350" height="430" fill="#bde5a8"/><rect y="300" width="350" height="130" fill="#3f8f4a"/>'
    figura = lambda peca, x, y, k: f'<g transform="translate({n(x - 55 * k)} {n(y - 102 * k)}) scale({k})">{dentro(peca)}</g>'
    # Sem a sombra do chão: as estrelas ficam no ar.
    no_ar = lambda x, y, k: f'<g transform="translate({n(x - 55 * k)} {n(y - 54 * k)}) scale({k})">{re.sub(r"<ellipse[^>]*/>", "", dentro("faisca-cv-ator-estrela"), count=1)}</g>'
    cartao('gato', praia)
    # Apagada, a lâmpada fica cinza: a diferença se vê sem som.
    cartao('lampada', noite, figura('faisca-cv-ator-lampada', 175, CHAO, 1.9).replace('#ffe680', '#aab4cf').replace('#e0a800', '#76829f'))
    cartao('lampada-acesa', noite + luz, figura('faisca-cv-ator-lampada-2', 175, CHAO, 1.9))
    cartao('estrela', mata, no_ar(175, 190, 1.75) + no_ar(86, 104, .8) + no_ar(270, 112, .8))


def jogo_pronto():
    """O jogo como a criança vê embaixo do vídeo: a bandeira, o parar e as três estrelas em cima da praia."""
    w, h = JOGO
    botao = lambda x, cor, icone: (f'<circle cx="{x}" cy="{BANDEIRA[1] + 3}" r="36" fill="{cor}" /><circle cx="{x}" cy="{BANDEIRA[1] + 3}" r="36" fill="#000000" opacity=".25"/>'
                                   f'<circle cx="{x}" cy="{BANDEIRA[1]}" r="36" fill="{cor}"/>{icone}')
    x, y = BANDEIRA
    s = f'<defs><clipPath id="v"><rect width="{w}" height="{h}" rx="26"/></clipPath></defs><g clip-path="url(#v)"><rect width="{w}" height="{h}" fill="#22305d"/><rect width="{w}" height="{BARRA}" fill="#1b2547"/>'
    s += botao(x, '#1fa35b', f'<g transform="translate({x - 20} {y - 20}) scale(.8333)"><path d="M14 42V6" stroke="#ffffff" stroke-width="4" stroke-linecap="round"/><path d="M14 8h20l-5 7 5 7H14" fill="#ffffff"/></g>')
    s += botao(x + 86, '#d93636', f'<rect x="{x + 86 - 10}" y="{y - 10}" width="20" height="20" rx="4" fill="#ffffff"/>')
    s += ''.join(f'<path transform="translate({796 + 52 * i} 28) scale(.9167)" d="{ESTRELA}" fill="none" stroke="#ffc02e" stroke-width="3.4" stroke-linejoin="round"/>' for i in range(3))
    s += f'<g transform="translate({n(CENA_EM[0])} {n(CENA_EM[1])}) scale({K:.5f})">{dentro("faisca-cv-cenario-praia")}</g></g>'
    grava('jogo-pronto', s, w, h)


def gerar():
    parede()
    meia_esticada()
    cartoes()
    jogo_pronto()


if __name__ == '__main__':
    gerar()
