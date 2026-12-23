"""As variações do Toca que eu pulo: o Som na palma, a Carinha feliz, os menus sem escolha e os contornos.

    python scripts/cursos/estudio/arte_toca_que_eu_pulo.py

A captura vem do projeto pronto, que já tem o bicho e a surpresa escolhidos. No vídeo, os blocos entram como saem da gaveta.
O arte_cena_viva.py apaga as faisca-cv-* e chama este arquivo no fim.
"""
import re

from arte_cena_viva import SAIDA, grava

AULA = 'faisca-cv-toca-que-eu-pulo-'
FIGURA = r'(?:<(?:circle|path)[^>]*transform="matrix\(0\.8333 0 0 0\.8333 {} {}\)"[^>]*/>)+'


def ler(nome):
    return (SAIDA / f'{AULA}{nome}.svg').read_text(encoding='utf8')


def como_na_gaveta(bloco, gaveta, no_bloco, na_gaveta, nome):
    """Põe no bloco da mesa a figura que ele tem na gaveta."""
    figura = re.search(FIGURA.format(*map(re.escape, na_gaveta)), ler(gaveta))
    desenho = ler(bloco)
    velha = re.search(FIGURA.format(*map(re.escape, no_bloco)), desenho)
    if not figura or not velha:
        raise ValueError(f'Reconferir a figura do {bloco} na captura do Estúdio.')
    nova = figura.group().replace(' '.join(na_gaveta), ' '.join(no_bloco))
    (SAIDA / f'{AULA}{nome}.svg').write_text(desenho.replace(velha.group(), nova), encoding='utf8', newline='\n')


def gerar():
    como_na_gaveta('bloco-02-som', 'gaveta-som', ('290.992', '264'), ('282.992', '113'), 'som-palma')
    como_na_gaveta('bloco-03-cara', 'gaveta-jeito', ('277.132', '338'), ('269.132', '113'), 'cara-feliz')
    for menu in ('sons', 'carinhas'):
        (SAIDA / f'{AULA}escolha-{menu}.svg').write_text(ler('menu-' + menu).replace('#f2f6ff', '#ffffff'), encoding='utf8', newline='\n')
    for nome, w, h, r in [('tocar', 272, 80, 14), ('som', 217, 84, 14), ('cara', 203, 84, 14), ('campo', 80, 58, 18),
                          ('opcao', 88, 88, 18), ('mesa', 566, 690, 24), ('pergunta', 266, 44, 16)]:
        caixa = f'x="7" y="7" width="{w}" height="{h}" rx="{r}" fill="none"'
        grava(f'contorno-{nome}', f'<rect {caixa} stroke="#ffffff" stroke-width="13"/><rect {caixa} stroke="#ffc02e" stroke-width="7"/>', w + 14, h + 14)


if __name__ == '__main__':
    gerar()
