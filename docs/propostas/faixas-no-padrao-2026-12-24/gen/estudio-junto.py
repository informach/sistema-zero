"""O lado esquerdo do Estúdio do Explorador (gavetas, blocos e mesa) sai da foto do Estúdio de verdade, sem os controles antigos.
Os botões novos (centralizar, aumentar, diminuir, lixeira) entram por cima, em HTML: gen/estudio-explorador.mjs. Prova de que o Blockly
aceita: provas/botoes-blockly.mjs.   python gen/estudio-junto.py"""
import os
from PIL import Image
A = os.path.join(os.path.dirname(__file__), '..', 'assets', ''); P = 26  # o fundo de pontinhos repete a cada 26 px
def limpa(im, caixas):
    for x0, y0, x1, y1, *k in caixas:  # repete a faixa limpa de 26 px logo acima da caixa; k = quantas faixas mais acima buscar
        s = y0 - P * (k[0] if k else 1); faixa = im.crop((x0, s, x1, s + P))
        for y in range(y0, y1, P): im.paste(faixa.crop((0, 0, x1 - x0, min(P, y1 - y))), (x0, y))
    return im
def cresce(im, h):  # a mesa vai mais para baixo: gavetas brancas e pontinhos continuam iguais
    n = Image.new('RGB', (im.width, h)); n.paste(im, (0, 0)); return limpa(n, [(0, im.height - 2, im.width, h)])
def faz(de, para, corte, caixas, h=0):
    im = limpa(Image.open(A + de + '.webp').convert('RGB').crop(corte), caixas)
    if h: im = cresce(im, h)
    im.save(A + para + '.webp', quality=92, method=6); print(para, im.size)
livre = [(690, 150, 808, 820), (170, 790, 690, 820)]
faz('l-blocos', 'j-livre-blocos', (0, 0, 808, 820), livre)
faz('l-escolhendo', 'j-livre-gaveta', (0, 0, 808, 820), [(690, 150, 808, 820), (590, 790, 690, 820)])
faz('l-tablet', 'j-tablet', (0, 0, 662, 740), [(560, 250, 662, 740), (170, 712, 560, 740)])
for n in ('mesa', 'blocos', 'rodando'): faz('g-' + n, 'j-aula-' + n, (17, 139, 806, 768), [(690, 150, 789, 629), (0, 525, 690, 629)], 756)
faz('g-dentro-falta', 'j-dentro-falta', (0, 124, 662, 638), [(560, 60, 662, 514), (112, 440, 560, 514)])
faz('g-dentro-pronto', 'j-dentro-pronto', (0, 124, 662, 638), [(560, 60, 662, 514), (112, 484, 560, 514, 10)])
faz('g-setas', 'j-menu-setas', (0, 0, 788, 632), [(694, 340, 788, 632), (748, 160, 788, 632), (120, 596, 694, 632)])
casas = limpa(Image.open(A + 'g-casas.webp').convert('RGB'), [(748, 160, 788, 190), (120, 596, 694, 632)])  # a sombra do menu cobre a faixa limpa: o canto vem do menu das setas
casas.paste(Image.open(A + 'j-menu-setas.webp').convert('RGB').crop((694, 326, 788, 632)), (694, 326)); casas.save(A + 'j-menu-casas.webp', quality=92, method=6)
# No jogo pronto dentro da aula sobrava um pedaço do antigo botão azul por cima do Menos estrelas: o canto do bloco vem do Mais estrelas, igual e 271 px acima.
d = Image.open(A + 'j-dentro-pronto.webp').convert('RGB'); d.paste(d.crop((430, 168, 536, 243)), (458, 439)); d.save(A + 'j-dentro-pronto.webp', quality=92, method=6)
# O segundo monte de blocos sobe três passos da malha de pontos (78 px), para o Rodar do canto não cobrir o Menos estrelas.
d = Image.open(A + 'j-dentro-pronto.webp').convert('RGB'); d.paste(d.crop((124, 288, 546, 474)), (124, 210)); chao = d.crop((124, 474, 546, 500))
for y in range(396, 474, P): d.paste(chao, (124, y))
d.save(A + 'j-dentro-pronto.webp', quality=92, method=6)
