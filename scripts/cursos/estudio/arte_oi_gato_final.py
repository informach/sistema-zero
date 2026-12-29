"""Variações do Andar e comandos de entrega da aula, com texto em curvas."""
import re
from arte_cena_viva import SAIDA, curvas, grava


def texto(s, x, y, tam, cor, familia='Baloo', peso=800):
    d, *_ = curvas(s, familia, peso, tam=tam)
    return f'<path transform="translate({x} {y})" d="{d}" fill="{cor}"/>'


def botao(rotulo, w, x=0, y=0):
    aviao = ('<path d="M4 17L42 3 28 41 20 24Z M20 24L42 3" stroke="white"'
             ' stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round" fill="none"/>')
    icone = f'<g transform="translate(29 22)">{aviao}</g>'
    return (f'<g transform="translate({x} {y})"><rect y="6" width="{w}" height="84" rx="24" fill="#1741ad"/>'
            f'<rect width="{w}" height="84" rx="24" fill="#2563eb"/>{icone}'
            f'{texto(rotulo, 89, 56, 40, "#fff")}</g>')


def gerar():
    # A captura do exemplo final tem três casas. O exemplo da Helena usa duas.
    def ler(nome):
        return (SAIDA / f'faisca-cv-oi-gato-{nome}.svg').read_text(encoding='utf8')

    menu = ler('menu-casas')
    bloco = ler('bloco-01-andar')
    # Reaproveitar o 2 e os dois quadradinhos do menu real. A largura de uma casa é 18 px.
    dois = re.search(r'<g transform="matrix\(1 0 0 1 286 298\)".*?</g>(?:<rect [^>]+/>){2}', menu)
    if not dois:
        raise ValueError('Reconferir as medidas do menu de casas do Estúdio.')
    ini = bloco.index('<g transform="matrix(1 0 0 1 397.824 195)')
    fim = bloco.index('<path d="M3 6l5', ini)
    bloco = bloco[:ini] + dois.group().replace('286 298', '397.824 195') + bloco[fim:]
    bloco = (bloco.replace('365.82 84', '347.82 84').replace('311.823974609375', '293.823974609375')
             .replace('width="120" height="58"', 'width="102" height="58"').replace('487.824 211', '469.824 211'))
    (SAIDA / 'faisca-cv-oi-gato-andar-dois.svg').write_text(bloco, encoding='utf8', newline='\n')
    menu = menu.replace('#f2f6ff', '#ffffff')
    (SAIDA / 'faisca-cv-oi-gato-escolha.svg').write_text(menu, encoding='utf8', newline='\n')

    grava('botao-enviar', botao('Enviar meu projeto', 485), 485, 90)
    # Copiar os dizeres da confirmação do studio-block.tsx e de lesson-copy.ts.
    caixa = ('<rect y="10" width="864" height="360" rx="34" fill="#b7c8e5"/>'
             '<rect width="864" height="360" rx="34" fill="white"/>'
             '<path d="M795 40l24 24m-24 0 24-24" fill="none" stroke="#57667e" stroke-linecap="round" stroke-width="5"/>')
    caixa += texto('Enviar o seu projeto?', 44, 75, 48, '#142343')
    for i, linha in enumerate(['A equipe vai receber o seu projeto do jeito que está',
                              'agora. Você pode continuar editando e enviar de',
                              'novo quando quiser.']):
        caixa += texto(linha, 44, 127 + i * 39, 30, '#475972', 'Nunito', 600)
    caixa += '<rect x="358" y="236" width="209" height="84" rx="24" fill="white" stroke="#d2dbe9" stroke-width="3"/>'
    caixa += texto('Cancelar', 388, 291, 36, '#36496b')
    caixa += botao('Enviar', 231, 589, 236)
    grava('confirmar-projeto', caixa, 864, 370)
    grava('sombra-envio', '<rect width="1280" height="800" rx="21" fill="#101e3b" opacity=".53"/>', 1280, 800)


if __name__ == '__main__':
    gerar()
