"""As peças próprias do De novo, de novo!: o passo do Dedé, o jogo da lagoa, a fila, o oito deitado e as duas montagens.

    python scripts/cursos/estudio/arte_de_novo_de_novo.py

O Repetir vazio, com 2, com 3, sem parar e com o sino dentro vem da captura do editor (`variacoes`, no captura-cena-viva.mjs).
O arte_cena_viva.py apaga as faisca-cv-* e chama este arquivo no fim.
"""
import re

from arte_cena_viva import RAIZ, SAIDA, curvas, grava, n
from arte_oi_gato import dentro

AULA = 'faisca-cv-de-novo-de-novo-'
AZUL, AMARELO, TINTA = '#1d4ed8', '#ffc02e', '#0f1e39'
# (peça, x, y) na mesa do editor.
PILHA = [('bloco-00-comecar', 153, 111), ('dois-pular', 169, 255)]
MONTAGENS = dict(dentro=[('cheio-repetir', 153, 181), *PILHA, ('cheio-nota', 169, 320)],
                 fim=[('tres-repetir', 153, 181), *PILHA, ('tres-nota', 153, 352)])


def peca(nome, x, y, marca):
    """Uma peça pronta dentro de outra, com os recortes renomeados."""
    d = dentro(AULA + nome)
    return f'<g transform="translate({x} {y})">' + re.sub(r'(id="|url\(#)r', rf'\1{marca}r', d) + '</g>'


def passo_do_dede():
    """O Dedé do acervo com os braços para cima, na mesma pose do gesto `maos-ao-alto`, dentro de um cartão."""
    s = (RAIZ / 'art/aulas/flat-2d/prototipos/dede-crianca.svg').read_text(encoding='utf8')
    s = re.sub(r'^.*?</desc>|</svg>\s*$', '', s, flags=re.S)
    for lado, ombro, braco, cotovelo in (('d', 300, -10 - 139, 5 - 22), ('e', 180, 10 + 139, -5 + 22)):
        s, a = re.subn(rf'(data-part="braco-{lado}"[^>]*)rotate\([^)]*\)', rf'\1rotate({braco})', s)
        s, b = re.subn(rf'(data-part="antebraco-{lado}"[^>]*)rotate\([^)]*\)', rf'\1rotate({cotovelo})', s)
        if a != 1 or b != 1:
            raise ValueError('Reconferir os braços do Dedé no acervo.')
    s = s.replace('<g data-hand="open">', '<g data-hand="open" style="display:none">').replace('<g data-hand="alto" style="display:none">', '<g data-hand="alto">')
    # O que está escondido não precisa entrar no filme.
    while True:
        m = re.search(r'<g[^>]*display:none[^>]*>', s)
        if not m:
            break
        fim, nivel = m.end(), 1
        for t in re.finditer(r'<g\b|</g>', s[m.end():]):
            nivel += 1 if t.group() == '<g' else -1
            if not nivel:
                fim = m.end() + t.end()
                break
        s = s[:m.start()] + s[fim:]
    s = re.sub(r'\s(?:data-[\w-]+)="[^"]*"', '', s)
    w, h = 340, 560
    fundo = (f'<rect y="10" width="{w}" height="{h - 10}" rx="40" fill="#e0b878"/><rect width="{w}" height="{h - 10}" rx="40" fill="#ffffff"/>'
             f'<rect x="14" y="14" width="{w - 28}" height="{h - 38}" rx="30" fill="#d5f3ff"/><ellipse cx="170" cy="510" rx="118" ry="17" fill="#7fd6c2"/>')
    # O cartão é outra figura: com os nomes do avatar, a boca do Dedé que fala mexeria nele.
    s = s.replace('"dede-crianca-', '"cartao-dede-').replace('#dede-crianca-', '#cartao-dede-')
    grava('dede-passo', fundo + f'<g transform="translate(8 48) scale(.675)">{s}</g>', w, h)
    c = f'x="7" y="7" width="{w}" height="{h - 10}" rx="40" fill="none"'
    grava('contorno-cartao-do-passo', f'<rect {c} stroke="#ffffff" stroke-width="13"/><rect {c} stroke="{AMARELO}" stroke-width="8"/>', w + 14, h + 4)


def fantasma_do_sapo():
    """A bandeira tracejada que pisca na mesa vazia. É a do Oi, Gato!, com o sapo no lugar do gato."""
    d = dentro('faisca-cv-oi-gato-fantasma')
    gato = d.index('<circle cx="0" cy="6" r="30"')
    corpo = re.search(r'<g transform="translate\(55 54\)[^>]*>(.*)</g>', dentro('faisca-cv-ator-sapo')).group(1)
    grava('fantasma-sapo', f'{d[:gato]}<g transform="translate(269 154) scale(.75)">{corpo}</g></g>', 196, 84)


def sinal_da_nota():
    """O que o jogo mostra quando o personagem toca um som: o anel amarelo e o balãozinho com a nota."""
    nota = '<path d="M9 18V5l12-2v13" stroke-linejoin="round"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>'
    grava('sinal-da-nota', '<circle cx="35" cy="60" r="29" fill="none" stroke="#ffd24d" stroke-width="7" opacity=".4"/><circle cx="35" cy="60" r="27" fill="none" stroke="#ffcf40" stroke-width="3"/>'
          f'<path d="M30.5 28H39.5L35 35Z" fill="{TINTA}"/><circle cx="35" cy="18" r="13" fill="{TINTA}"/>'
          f'<g transform="translate(27.5 10.5) scale(.62)" fill="none" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round">{nota}</g>', 70, 92)


def gerar():
    passo_do_dede()
    fantasma_do_sapo()
    sinal_da_nota()
    jogo = dentro('faisca-cv-jogo-pronto')
    praia = dentro('faisca-cv-cenario-praia')
    if jogo.count(praia) != 1:
        raise ValueError('Reconferir o cenário do jogo pronto.')
    grava('jogo-pronto-lagoa', jogo.replace(praia, dentro('faisca-cv-cenario-lagoa')), 960, 600)
    menu = (SAIDA / f'{AULA}menu-vezes.svg').read_text(encoding='utf8')
    (SAIDA / f'{AULA}escolha-vezes.svg').write_text(menu.replace('#f2f6ff', '#ffffff'), encoding='utf8', newline='\n')
    for nome, pecas in MONTAGENS.items():
        grava('de-novo-de-novo-montagem-' + nome, '<g transform="translate(-153 -111)">' + ''.join(peca(a, x, y, f'{nome}-{i}-') for i, (a, x, y) in enumerate(pecas)) + '</g>', 282, 326)
    for nome, w, h, r in [('repetir-vazio', 259, 140, 12), ('repetir', 259, 181, 12), ('repetir-cheio', 259, 255, 12), ('nota', 264, 84, 12), ('montagem', 494, 566, 34)]:
        c = f'x="7" y="7" width="{w}" height="{h}" rx="{r}" fill="none"'
        grava(f'contorno-{nome}', f'<rect {c} stroke="#ffffff" stroke-width="13"/><rect {c} stroke="{AMARELO}" stroke-width="7"/>', w + 14, h + 14)
    grava('espaco', f'<rect x="4" y="4" width="196" height="36" rx="10" fill="#dbe8ff" stroke="{AZUL}" stroke-width="5" stroke-dasharray="14 9"/>', 204, 44)
    grava('ponto', f'<circle cx="13" cy="13" r="12" fill="#ffffff"/><circle cx="13" cy="13" r="9" fill="{AZUL}"/>', 26, 26)
    for i in (1, 2, 3):
        d, w, *_ = curvas(str(i), 'Baloo', 800, tam=96)
        grava(f'conta-{i}', f'<circle cx="60" cy="60" r="57" fill="{AMARELO}"/><circle cx="60" cy="58" r="50" fill="#ffffff"/><path transform="translate({n(60 - w / 2)} 92)" d="{d}" fill="{TINTA}"/>', 120, 120)
    # O oito em pé gira e vira o desenho do sem parar. É o mesmo traço, nas duas posições.
    oito = 'M80 80C102 104 120 112 120 132A40 32 0 0 1 40 132C40 112 58 104 80 80C102 56 116 48 116 30A36 28 0 0 0 44 30C44 48 58 56 80 80Z'
    grava('oito', f'<path d="{oito}" transform="translate(0 8)" fill="none" stroke="#b45309" stroke-width="17" stroke-linejoin="round"/>', 160, 190)
    grava('cartao-do-oito', f'<rect y="6" width="232" height="154" rx="26" fill="#b8c6dd"/><rect width="232" height="154" rx="26" fill="#ffffff"/><rect x="3" y="3" width="226" height="148" rx="23" fill="none" stroke="{AMARELO}" stroke-width="6"/>', 232, 160)
    grava('balao', '<circle cx="34" cy="560" r="16" fill="#ffffff"/><circle cx="84" cy="512" r="26" fill="#ffffff"/><rect x="120" y="0" width="560" height="900" rx="70" fill="#ffffff"/>', 680, 900)
    grava('cartao-montagem', '<rect y="10" width="494" height="566" rx="34" fill="#d9b3c4"/><rect width="494" height="566" rx="34" fill="#ffffff"/>', 494, 576)
    corpo = 'M150 30C196 30 220 66 224 112L236 196C240 214 252 224 262 236H38C48 224 60 214 64 196L76 112C80 66 104 30 150 30Z'
    grava('sino', f'<circle cx="150" cy="24" r="16" fill="none" stroke="{TINTA}" stroke-width="11"/><circle cx="150" cy="254" r="22" fill="{TINTA}"/><path d="{corpo}" fill="#ff5a5a" stroke="{TINTA}" stroke-width="12" stroke-linejoin="round"/><path d="M108 118C112 88 122 74 138 66" fill="none" stroke="#ffb3b3" stroke-width="12" stroke-linecap="round"/>', 300, 284)


if __name__ == '__main__':
    gerar()
