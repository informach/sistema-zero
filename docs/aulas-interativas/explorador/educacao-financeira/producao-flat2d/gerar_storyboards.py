"""Gera aula-NN.storyboard.md e cenas.json do Explorador a partir de um só conjunto de dados (AULAS, abaixo).

Uso, na raiz do repositório:
    python docs/aulas-interativas/explorador/educacao-financeira/producao-flat2d/gerar_storyboards.py

A fala vem de roteiros/curso.json; aqui ficam só a cena, a atuação, as pausas e o último quadro de cada clipe.
Cada âncora precisa existir literalmente na fala: o gerador recusa a âncora que não está lá. Depois de gerar,
rode conferir.py.
"""
import json
import subprocess
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[5] / 'docs/propostas/aulas-animadas-2026-12-21'))
from zappy_no_video import linha_da_voz, lotes  # noqa: E402

SAIDA = Path(__file__).resolve().parent
PASTA = SAIDA.parent
curso = json.loads((PASTA / 'roteiros/curso.json').read_text(encoding='utf-8'))
partes = {p['key']: (li, p) for li, l in enumerate(curso['lessons'], 1) for p in l['parts']}
K = 'olitef-explorador-fundamentos-'

NOMES = {'helena': 'Helena', 'debinha-crianca': 'Debinha criança', 'dede-crianca': 'Dedé criança', 'zappy': 'Zappy'}
CENARIOS = {
    'calcada-livraria': 'calçada da Vila e livraria (balcão modular)',
    'contas-pix': 'quadro das duas contas com o prédio do banco',
    'vitrine-chuva': 'rua com chuva e vitrine; depois a quadra com sol',
    'folha-colunas': 'mesa com a folha de duas colunas',
    'vitrines-ab': 'duas vitrines, loja A e loja B',
    'estante-cofrinho': 'livraria e mesa com o cofrinho transparente',
    'mesa-gincana': 'mesa da gincana com os cartões das equipes',
    'vitrine-brinquedos': 'vitrine da loja de brinquedos',
    'banco-brincadeira': 'balcão do banco de brincadeira da praça',
    'mesa-trilhas': 'mesa com as duas trilhas de fichas',
    'loja-calendario': 'loja de brinquedos com a faixa de calendário',
    'feira-frutas': 'feira de rua com a barraca de frutas',
    'jornal-padaria': 'jornal da Vila, sala do Copom e padaria',
    'rua-manha': 'rua da Vila de manhã: padaria, oficina e calçada',
    'mesa-cofrinho': 'mesa com o cofrinho e o extrato',
    'caixas-calendario': 'mesa com as caixas A e B e a faixa de calendário',
    'mesa-envelopes': 'mesa com os três envelopes e a legenda',
    'mesa-cartoes': 'mesa com os cartões, a cesta e o ponteiro',
    'casa-calendario': 'casa de Debinha e o calendário de dois meses',
    'rua-governo': 'rua da Vila com o prédio do Tesouro',
    'cartoes-setas': 'mesa com os três cartões e as setas',
    'vitrine-banco': 'vitrine de um banco da Vila',
    'sorveteria': 'sorveteria da Vila e a bifurcação dos dois caminhos',
    'feira-bolsa': 'feira dos pedacinhos e painel fictício',
    'computador-casa': 'mesa de casa com o computador desenhado',
    'mesa-fichas': 'mesa com as oito fichas',
}


# zappy: pose oficial do Zappy quando a âncora é a fala dele; voz: Dedé ou Debinha, quando a âncora é a fala deles;
# tom: direção de voz da lista da casa para a fala que não é alegre (objeção, desânimo, plano), em zappy_no_video.tom()
def L(ancora, plano, imagem, atuacao, fica, funcao, alvo, mecanismo, pose=None, pausa=None, plano_alvo=None, zappy=None, voz=None, tom=None):
    return dict(ancora=ancora, plano=plano, imagem=imagem, atuacao=atuacao, fica=fica, funcao=funcao,
                alvo=alvo, mecanismo=mecanismo, pose=pose, pausa=pausa, plano_alvo=plano_alvo, zappy=zappy, voz=voz, tom=tom)


AULAS = {
1: dict(
    objetivo='Mostrar por que a troca direta trava, pagar com fichas e acompanhar o dinheiro que muda de conta no Pix.',
    bncc='EF02MA20 · EF03MA24 · EF02MA06',
    faca='Como no vídeo: pagar o livro com três das cinco fichas e decidir se ainda dá para levar o jogo de três. Agora outro caso: passar quatro fichas por Pix e dizer quanto ficou na conta quando o celular desliga.',
    clipes={
    K + 'a01-p01': dict(
        elenco=['helena', 'debinha-crianca', 'dede-crianca', 'zappy'], cenario='calcada-livraria',
        objetos=['ficha', 'carteira', 'bola', 'livro', 'jogo-cartas', 'balao-pensamento', 'seta-troca', 'balcao-lugares', 'figurante-livreiro', 'abertura-curso', 'desenho-pagar', 'desenho-comparar', 'desenho-juntar'],
        linhas=[
            L('Oi! Eu sou a Helena', 'médio', 'Abertura do curso: Helena em plano médio, sobre o fundo claro da Vila; ao lado dela, uma ficha grande, amarela com estrela.', 'Helena `apresentar`', 'fundo', 'apresentar o curso', 'abertura-curso', 'aparecer', pose='apresentar'),
            L('Dinheiro é só para gastar?', 'médio', 'O Zappy entra voando, pousa longe da ficha e fala.', 'Zappy fala; Helena sorri, de boca parada', 'ficha', 'apresentar o companheiro', 'zappy', 'mover', pose='repouso', zappy='falando'),
            L('Aqui, você vai pagar e ver o que sobra', 'comparação', 'Três desenhos entram um por vez, cada um quando é falado: uma ficha indo para um balcão (pagar), duas etiquetas lado a lado (comparar) e um cofrinho com lugares (juntar), sem nenhum caso da atividade.', 'Helena `contar-dedos`, um a três', 'Zappy', 'o que a criança vai fazer', 'desenho-pagar', 'aparecer', pose='contar-dedos'),
            L('Primeiro a gente assiste, e depois é você quem brinca', 'médio', 'Os três desenhos se juntam num quadro vazio do Faça você.', 'Helena `apontar-d` para o quadro', 'desenhos', 'como as aulas funcionam', 'desenho-comparar', 'separar e juntar', pose='apontar-d'),
            L('Vamos começar?', 'médio', 'A abertura sai da tela por fusão; o Zappy voa para fora.', 'Helena `apresentar`', 'fundo', 'passar para a história', 'abertura-curso', 'mover', pose='apresentar'),
            L('Debinha tem uma bola e quer muito um livro de histórias', 'conjunto', 'Calçada da Vila: Debinha à esquerda com a bola e um balão de pensamento com o livro; Dedé à direita com o livro e um balão com o jogo de cartas. Helena entra pela esquerda.', 'Helena `apresentar`; Debinha olha o livro, expressão `curiosa`; Dedé segura o livro junto ao peito', 'calçada', 'situar', 'cena', 'aparecer', pose='apresentar'),
            L('E agora, será que essa troca vai dar certo?', 'conjunto', 'Uma seta de troca tracejada liga a bola ao livro. **Pausa de 3 s.**', 'Helena `escuta`, boca em repouso', 'tudo', 'participação: prever', 'seta-troca', 'contorno progressivo', pose='escuta', pausa=3),
            L('Não deu, porque Dedé não quer o que Debinha tem', 'conjunto', 'A metade da seta que chega a Dedé se apaga; o balão de Dedé continua mostrando o jogo de cartas.', 'Dedé balança a cabeça, expressão `duvida`; Helena `pensar`', 'bola e livro', 'a troca trava', 'seta-troca', 'troca de estado', pose='pensar'),
            L('É aí que o dinheiro ajuda', 'médio', 'Helena em plano médio; ao lado dela, uma ficha grande, amarela com estrela, a mesma do Faça você.', 'Helena `apresentar` a ficha', 'ficha', 'nomear a ideia', 'ficha', 'aparecer', pose='apresentar'),
            L('Aqui cada ficha vale um real de brincadeira', 'conjunto', 'Corte para a livraria: o livro na prateleira com três contornos de ficha ao lado e três lugares vazios no tampo do balcão; o livreiro, figurante, atrás do balcão.', 'Helena sai do quadro; Debinha chega ao balcão com a carteira aberta', 'livraria', 'mostrar o preço', 'balcao-lugares', 'aparecer'),
            L('Debinha tem cinco fichas', 'detalhe', 'Carteira aproximada com cinco fichas em fila.', 'sem personagem no quadro', 'fichas', 'localizar', 'carteira', 'aparecer', plano_alvo='carteira'),
            L('Ela entrega uma, duas, três fichas para a livraria', 'conjunto', 'Uma ficha por número falado sai da carteira e encaixa num lugar do balcão, com som curto de encaixe; depois o livro desce para a mão de Debinha.', 'Debinha estende a mão; no fim, `comemorar` curto', 'lápis e fichas da carteira', 'pagar', 'ficha', 'mover'),
            L('E na carteira, quantas fichas ficaram?', 'detalhe', 'Carteira com as fichas que sobraram; as três do balcão continuam no canto. **Pausa de 3 s.**', 'Helena volta em plano médio, `escuta`', 'carteira inteira', 'participação: contar', 'carteira', 'lugar vazio pulsando', pose='escuta', pausa=3, plano_alvo='carteira'),
            L('Duas', 'detalhe', 'As duas fichas da carteira acendem, uma por vez.', 'Helena `contar-dedos`', 'balcão', 'conferir', 'ficha', 'contar', pose='contar-dedos', plano_alvo='carteira'),
            L('Só que Debinha também gostou do jogo de cartas', 'conjunto', 'O jogo de cartas aparece na prateleira com três contornos de ficha ao lado das duas fichas da carteira.', 'Debinha olha o jogo, expressão `curiosa`', 'carteira e livro', 'nova situação', 'jogo-cartas', 'comparar lado a lado'),
            L('Será que dá para levar?', 'conjunto', 'Imagem parada: três contornos ao lado do jogo e as duas fichas na carteira, sem juntar nada. **Pausa de 3 s.**', 'Helena `escuta`', 'tudo', 'passar a vez', 'jogo-cartas', 'lugar vazio pulsando', pose='escuta', pausa=3),
        ],
        termina='Jogo de cartas na prateleira com três contornos de ficha e a carteira de Debinha com as fichas que sobraram, sem nada se mover.'),
    K + 'a01-p02': dict(
        elenco=['helena', 'debinha-crianca'], cenario='contas-pix',
        objetos=['maquininha', 'celular', 'meme-notas-asas', 'caixa-conta', 'seta-pix', 'ficha', 'predio-banco', 'figurante-avo'],
        linhas=[
            L('Sabe quando um adulto paga alguma coisa pelo celular', 'próximo', 'Inserto desenhado: uma mão adulta segura um celular com a tela de Pix, sem marca, banco, nome nem número de verdade.', 'Helena em plano médio ao lado do inserto, `apresentar`, expressão `curiosa`', 'fundo', 'situação do dia a dia', 'celular', 'aparecer', pose='apresentar', plano_alvo='celular'),
            L('Parece que o dinheiro sumiu no ar', 'médio', 'Meme vetorial de 2 s: notas com asinhas saem voando do celular e um risco cruza o desenho.', 'Helena `surpresa` e depois `pensar`', 'inserto', 'surpresa', 'meme-notas-asas', 'troca de estado', pose='pensar'),
            L('Ele mudou de lugar', 'comparação', 'Duas caixas de conta, uma de cada lado, ligadas por uma seta desenhada por contorno progressivo.', 'Helena `apontar-d` para a seta', 'caixas', 'nomear a ideia', 'seta-pix', 'contorno progressivo', pose='apontar-d'),
            L('Olha a conta de brincadeira da família de Debinha', 'comparação', 'A caixa da esquerda vira a conta da família, com dez fichas em duas fileiras de cinco; a da direita, a conta da lanchonete, vazia. Debinha e a avó, figurante de corpo inteiro, ficam embaixo da conta da família.', 'Helena sai do quadro; Debinha `apontar-e` para a conta da família', 'conta da lanchonete', 'localizar', 'caixa-conta', 'aparecer'),
            L('Uma, duas, três, quatro fichas saem da conta da família', 'comparação', 'Uma ficha por número falado percorre a seta e acende ao chegar à conta da lanchonete. Origem e chegada sempre à vista; nada se duplica.', 'a avó segura o celular; Debinha acompanha com os olhos', 'fichas que ficam', 'pagar por Pix', 'ficha', 'trajeto'),
            L('Quem guarda o registro dessas contas é o banco', 'conjunto', 'O prédio do banco aparece atrás das duas caixas, sem logotipo.', 'Helena volta, `apresentar`', 'contas', 'nomear quem guarda', 'predio-banco', 'aparecer', pose='apresentar'),
            L('O celular só levou a ordem', 'médio', 'O celular aparece pequeno, com uma setinha só até o banco; a avó cobre a tela com a mão ao digitar.', 'Helena `apontar-d` para o celular', 'contas', 'o celular não cria dinheiro', 'celular', 'troca de estado', pose='apontar-d'),
            L('se o celular desligar depois do Pix, quanto vai ter na conta da família?', 'comparação', 'A tela do celular apaga. As fichas da conta da família ficam à vista, sem número escrito e sem contagem. **Pausa de 4 s.**', 'Helena `escuta`, boca em repouso', 'tudo', 'passar a vez', 'caixa-conta', 'lugar vazio pulsando', pose='escuta', pausa=4),
        ],
        termina='As duas contas lado a lado com o celular apagado; as fichas que ficaram na conta da família à vista, sem número escrito.'),
    }),
2: dict(
    objetivo='Escolher pelo que protege agora e anotar o que entrou e o que saiu até reconhecer o saldo.',
    bncc='EF02MA20 · EF03MA06 · EF02MA06',
    faca='Como no vídeo: separar a capa e a bola entre o que protege da chuva e o que pode esperar, e escolher de novo no dia do treino. Agora outro caso: passar o lanche e o suco para os gastos e decidir se o saldo paga um caderno de quatro.',
    clipes={
    K + 'a02-p01': dict(
        elenco=['helena', 'debinha-crianca'], cenario='vitrine-chuva',
        objetos=['capa-chuva', 'bola', 'placa-desconto', 'retrato-quarto', 'gotas', 'bola-furada', 'figurantes-time'],
        linhas=[
            L('Está chovendo na Vila', 'conjunto', 'Rua com chuva; Debinha com um capuz improvisado diante da vitrine. Helena entra pela esquerda, de guarda-chuva.', 'Helena `apresentar`; Debinha olha o céu', 'rua', 'situar', 'cena', 'aparecer', pose='apresentar'),
            L('uma capa de chuva do tamanho dela e uma bola nova', 'próximo', 'Na vitrine, a capa e a bola lado a lado, do mesmo tamanho.', 'Helena sai do quadro', 'chuva', 'mostrar as opções', 'capa-chuva', 'comparar lado a lado', plano_alvo='vitrine'),
            L('uma placa piscando', 'próximo', 'A placa de desconto pisca uma única vez sobre a bola.', 'Debinha olha a bola, expressão `curiosa`', 'capa', 'a força do anúncio', 'placa-desconto', 'troca de estado', plano_alvo='vitrine'),
            L('Eu quero a bola nova!', 'próximo', 'Debinha fala, de olho na bola; a capa e a bola continuam lado a lado na vitrine.', 'Debinha fala, expressão `curiosa`', 'vitrine', 'mostrar o que ela quer', 'debinha-crianca', 'troca de estado', plano_alvo='vitrine', voz='debinha-crianca'),
            L('O que ajuda agora?', 'conjunto', 'Capa e bola paradas na vitrine, com o mesmo destaque. **Pausa de 3 s.**', 'Helena volta, `escuta`', 'tudo', 'participação: escolher', 'capa-chuva', 'lugar vazio pulsando', pose='escuta', pausa=3),
            L('Querer a bola é natural', 'médio', 'Helena em plano médio, sorrindo.', 'Helena `apresentar`, expressão `satisfeita`', 'vitrine ao fundo', 'acolher o desejo', 'helena', 'aparecer', pose='apresentar'),
            L('Mas Debinha já tem uma bola em casa', 'próximo', 'Um pequeno retrato da bola no quarto de Debinha abre no canto.', 'Helena `apontar-d` para o retrato', 'vitrine', 'informação nova', 'retrato-quarto', 'aparecer', pose='apontar-d'),
            L('é a capa que impede a roupa de molhar', 'conjunto', 'Debinha veste a capa e as gotas escorrem por ela.', 'Debinha `comemorar` curto, protegida', 'bola na vitrine', 'consequência', 'capa-chuva', 'troca de estado'),
            L('Uma semana depois, o sol apareceu', 'conjunto', 'Fusão para a quadra com sol: o time, figurantes, sem bola; a bola do time murcha no chão, furada.', 'Debinha de camiseta do time, olha a bola murcha; Helena `pensar`', 'quadra', 'a situação muda', 'bola-furada', 'troca de estado', pose='pensar'),
            L('E agora, o que faz falta?', 'conjunto', 'Quadra parada, sem bola nova e sem destaque. **Pausa de 3 s.**', 'Helena `escuta`', 'tudo', 'passar a vez', 'bola-furada', 'lugar vazio pulsando', pose='escuta', pausa=3),
        ],
        termina='Quadra com sol, o time parado e a bola furada no chão; nada é escolhido.'),
    K + 'a02-p02': dict(
        elenco=['helena', 'dede-crianca', 'zappy'], cenario='folha-colunas',
        objetos=['ficha', 'carteira', 'folha-colunas', 'seta-entrou', 'seta-saiu', 'lanche', 'copo-suco', 'caderno'],
        linhas=[
            L('Dedé ganhou oito fichas da avó para o passeio', 'conjunto', 'Dedé à mesa com a carteira e oito fichas numa fileira. Helena entra pela esquerda.', 'Helena `apresentar`; Dedé `comemorar` curto', 'mesa', 'situar', 'cena', 'aparecer', pose='apresentar'),
            L('anotar tudo numa folha com duas colunas', 'superior', 'Vista de cima da folha: uma seta entrando no alto de uma coluna e uma seta saindo no alto da outra, sem palavras.', 'Helena sai do quadro', 'fichas', 'organizar', 'folha-colunas', 'aparecer', plano_alvo='folha'),
            L('o lanche custou três fichas', 'superior', 'Três fichas passam da carteira para a coluna do que saiu, uma por vez; o lanche aparece desenhado ao lado.', 'sem personagem no quadro', 'outras fichas', 'primeira saída', 'ficha', 'mover', plano_alvo='folha'),
            L('depois o suco custou mais duas', 'superior', 'Mais duas fichas passam para a mesma coluna, separadas das três por um pequeno espaço; o copo de suco aparece ao lado.', 'sem personagem no quadro', 'as três já movidas', 'segunda saída', 'ficha', 'mover', plano_alvo='folha'),
            L('Ih, as fichas sumiram!', 'superior', 'O Zappy pousa na beirada da folha, longe das colunas, e olha a carteira; as cinco fichas continuam à vista na coluna do que saiu.', 'Zappy fala, espantado; Helena, fora do quadro, de boca parada', 'fichas', 'engano comum do Zappy', 'zappy', 'mover', plano_alvo='folha', zappy='falando'),
            L('tem um nome: saldo', 'superior', 'Contorno nas fichas que ficaram na carteira, sem número.', 'Helena volta em plano médio, `apontar-d`', 'colunas', 'nomear a ideia', 'carteira', 'contorno progressivo', pose='apontar-d', plano_alvo='folha'),
            L('E quantas ficaram?', 'superior', 'Folha inteira à vista, nada acende. **Pausa de 4 s.**', 'Helena `escuta`', 'tudo', 'participação: contar', 'folha-colunas', 'lugar vazio pulsando', pose='escuta', pausa=4, plano_alvo='folha'),
            L('Na volta, Dedé viu um caderno de quatro fichas', 'conjunto', 'O caderno aparece com quatro contornos de ficha ao lado da carteira.', 'Dedé olha o caderno, expressão `curiosa`', 'folha', 'nova situação', 'caderno', 'comparar lado a lado'),
            L('Com o saldo que sobrou, será que dá para comprar?', 'conjunto', 'Imagem parada, sem juntar fichas e contornos. **Pausa de 3 s.**', 'Helena `escuta`', 'tudo', 'passar a vez', 'caderno', 'lugar vazio pulsando', pose='escuta', pausa=3),
        ],
        termina='O caderno com quatro contornos de ficha ao lado da carteira com o saldo; nenhum par feito.'),
    }),
3: dict(
    objetivo='Comparar o preço com tudo junto e prever quando uma meta de poupança fica pronta.',
    bncc='EF03MA24 · EF02MA06 · EF02MA18',
    faca='Como no vídeo: abrir preço, entrega e total da caixa de suco e escolher onde se gasta menos; depois a entrega de A fica grátis. Agora outro caso: avançar as semanas do cofrinho até a meta e prever o que muda se uma semana ficar sem depósito.',
    clipes={
    K + 'a03-p01': dict(
        elenco=['helena', 'debinha-crianca', 'zappy'], cenario='vitrines-ab',
        objetos=['cesta-piquenique', 'caixa-suco', 'etiqueta', 'caminhao-entrega', 'quadro-tres-colunas', 'ficha'],
        linhas=[
            L('Debinha vai fazer um piquenique', 'conjunto', 'Debinha com uma cesta de piquenique e um balão com a caixa de suco. Helena entra pela esquerda.', 'Helena `apresentar`; Debinha `curiosa`', 'rua', 'situar', 'cena', 'aparecer', pose='apresentar'),
            L('Ela achou a mesma caixa em duas lojas da Vila', 'comparação', 'Duas vitrines lado a lado, a mesma caixa nas duas, as letras A e B nos toldos.', 'Helena sai do quadro', 'caixas', 'mesmo produto', 'caixa-suco', 'comparar lado a lado'),
            L('Na loja A custa dez reais', 'comparação', 'Etiqueta 10 embaixo da caixa da loja A; na fala da loja B, etiqueta 14.', 'sem personagem no quadro', 'caixas', 'preços', 'etiqueta', 'aparecer'),
            L('Qual parece mais barata?', 'comparação', 'As duas etiquetas paradas. **Pausa de 3 s.**', 'Helena volta, `escuta`', 'tudo', 'participação: prever', 'etiqueta', 'lugar vazio pulsando', pose='escuta', pausa=3),
            L('Dez é menos que catorze, eu levo a da loja A!', 'comparação', 'O Zappy pousa no toldo da loja A, longe das etiquetas, e fala; as etiquetas 10 e 14 continuam paradas.', 'Zappy fala, animado; Helena, de boca parada', 'etiquetas', 'engano comum do Zappy', 'zappy', 'mover', zappy='falando'),
            L('tem uma letra pequena embaixo do preço', 'detalhe', 'Aproximar a etiqueta da loja A: embaixo, um caminhãozinho de entrega com 6.', 'Helena `surpresa` e depois `apontar-d`', 'loja B', 'surpresa', 'caminhao-entrega', 'aparecer', pose='apontar-d', plano_alvo='etiqueta da loja A'),
            L('a loja B entrega sem cobrar nada', 'detalhe', 'O caminhãozinho da loja B com 0.', 'sem gesto novo', 'loja A', 'comparar', 'caminhao-entrega', 'aparecer', plano_alvo='etiqueta da loja B'),
            L('Vamos juntar na loja A', 'comparação', 'Quadro com preço, entrega e total, uma coluna por vez. Na contagem a partir do dez, uma ficha acende a cada número falado até dezesseis.', 'Helena `contar-dedos`', 'linha da loja B', 'juntar', 'quadro-tres-colunas', 'contar', pose='contar-dedos'),
            L('qual loja custa menos?', 'comparação', 'Totais 16 e 14 lado a lado, na mesma escala. **Pausa de 3 s.**', 'Helena `escuta`', 'tudo', 'participação: escolher', 'quadro-tres-colunas', 'lugar vazio pulsando', pose='escuta', pausa=3),
            L('A loja B!', 'comparação', 'Contorno no total da loja B.', 'Helena `apresentar`, expressão `satisfeita`', 'linha A', 'conferir', 'quadro-tres-colunas', 'contorno progressivo', pose='apresentar'),
            L('Antes de escolher, olhe sempre o preço com tudo junto', 'conjunto', 'Volta às duas vitrines com as etiquetas e os caminhõezinhos, sem total.', 'Helena olha para a câmera e termina em `escuta`', 'tudo', 'passar a vez', 'cena', 'troca de estado', pose='escuta'),
        ],
        termina='As duas vitrines com preço e entrega à vista e o total ainda não montado.'),
    K + 'a03-p02': dict(
        elenco=['helena', 'dede-crianca'], cenario='estante-cofrinho',
        objetos=['livro-dinossauro', 'cofrinho-seis-lugares', 'ficha', 'calendario-semanas', 'nuvem-cinza'],
        linhas=[
            L('Dedé quer um livro de dinossauros', 'conjunto', 'Dedé diante da estante; o livro com seis contornos de ficha ao lado. Helena entra pela esquerda.', 'Helena `apresentar`; Dedé `apontar-d` para o livro', 'estante', 'situar', 'cena', 'aparecer', pose='apresentar'),
            L('Olha o cofrinho com seis lugares', 'próximo', 'Cofrinho transparente visto de frente, seis lugares em fila, dois com ficha.', 'Helena sai do quadro', 'livro', 'localizar', 'cofrinho-seis-lugares', 'aparecer', plano_alvo='cofrinho'),
            L('Quantas fichas ainda faltam?', 'próximo', 'Os quatro lugares vazios pulsam devagar. **Pausa de 3 s.**', 'Helena volta, `escuta`', 'cofrinho', 'participação: contar', 'cofrinho-seis-lugares', 'lugar vazio pulsando', pose='escuta', pausa=3, plano_alvo='cofrinho'),
            L('Faltam quatro, os quatro lugares vazios', 'próximo', 'Os quatro lugares vazios acendem, um por vez.', 'Helena `contar-dedos`', 'fichas guardadas', 'conferir', 'cofrinho-seis-lugares', 'contar', pose='contar-dedos', plano_alvo='cofrinho'),
            L('Toda semana eu vou guardar mais duas fichas!', 'conjunto', 'Dedé fala, com duas fichas na mão; uma faixa de calendário com hoje, primeira semana e segunda semana aparece embaixo do cofrinho.', 'Dedé fala e mostra duas fichas na mão', 'cofrinho', 'o plano', 'calendario-semanas', 'aparecer', voz='dede-crianca', tom='[confident, clear, unhurried voice]'),
            L('O dinheiro que a gente coloca para juntar se chama depósito', 'médio', 'Helena ao lado do cofrinho.', 'Helena `apresentar`', 'cofrinho e calendário', 'nomear a ideia', 'helena', 'aparecer', pose='apresentar'),
            L('Na primeira semana, mais dois lugares se enchem', 'próximo', 'Duas fichas entram juntas pela fenda e ocupam o terceiro e o quarto lugares; a primeira semana ganha um traço.', 'Dedé solta as fichas', 'calendário', 'primeiro depósito', 'ficha', 'mover', plano_alvo='cofrinho'),
            L('em que semana o cofrinho fica cheio?', 'conjunto', 'Os dois lugares vazios pulsam. **Pausa de 3 s.**', 'Helena `escuta`', 'calendário', 'participação: prever', 'cofrinho-seis-lugares', 'lugar vazio pulsando', pose='escuta', pausa=3),
            L('o dia do livro muda?', 'conjunto', 'Uma semana do calendário ganha uma nuvem cinza e nenhuma ficha. **Pausa de 3 s.**', 'Helena `escuta`', 'tudo', 'passar a vez', 'nuvem-cinza', 'troca de estado', pose='escuta', pausa=3),
        ],
        termina='Cofrinho com dois lugares vazios e o calendário com uma semana de nuvem cinza, sem ficha; nenhuma semana marcada como a da meta.'),
    }),
4: dict(
    objetivo='Repartir em duas partes iguais, ler 50% como metade e separar o desconto do preço a pagar.',
    bncc='EF02MA08 · EF03MA09 · EF03MA24',
    faca='Como no vídeo: dividir oito fichas em duas metades e manter as metades quando chegam mais duas. Agora outro caso: tirar do preço de dez fichas só o desconto e dizer quanto se paga com metade de desconto.',
    clipes={
    K + 'a04-p01': dict(
        elenco=['helena', 'debinha-crianca', 'dede-crianca', 'zappy'], cenario='mesa-gincana',
        objetos=['ficha', 'cartao-azul-circulo', 'cartao-verde-triangulo', 'etiqueta-50'],
        linhas=[
            L('Debinha e Dedé vão dividir oito fichas da gincana da Vila', 'conjunto', 'Mesa da gincana: oito fichas em fila no meio; à esquerda o cartão azul com um círculo, à direita o cartão verde com um triângulo. Debinha de um lado, Dedé do outro, os dois de colete de gincana.', 'Helena `apresentar`; Debinha e Dedé `curiosa`', 'mesa', 'situar', 'cena', 'aparecer', pose='apresentar'),
            L('Como dá para dividir sem errar?', 'superior', 'Fichas paradas no meio da mesa. **Pausa de 3 s.**', 'Helena `escuta`', 'tudo', 'participação: propor', 'ficha', 'lugar vazio pulsando', pose='escuta', pausa=3, plano_alvo='mesa'),
            L('Um jeito bom é dar uma ficha para cada lado', 'superior', 'As fichas vão uma para cada lado, alternando; as de lados opostos ficam alinhadas em pares.', 'Helena sai do quadro', 'cartões', 'repartir', 'ficha', 'separar e juntar', plano_alvo='mesa'),
            L('Pronto, quatro de cada lado', 'superior', 'Cada grupo acende ficha por ficha.', 'sem personagem no quadro', 'pares', 'conferir', 'ficha', 'contar', plano_alvo='mesa'),
            L('cada parte é a metade', 'superior', 'Um contorno envolve um dos grupos.', 'Helena volta, `apontar-d`', 'outro grupo', 'nomear a ideia', 'ficha', 'contorno progressivo', pose='apontar-d', plano_alvo='mesa'),
            L('Cinquenta por cento é cinquenta fichas?', 'superior', 'O Zappy pousa na beirada da mesa, longe dos grupos, e fala; os dois grupos de quatro continuam parados.', 'Zappy fala, curioso; Helena, de boca parada', 'grupos', 'a pergunta do Zappy', 'zappy', 'mover', plano_alvo='mesa', zappy='falando'),
            L('cinquenta por cento', 'superior', 'A etiqueta 50% aparece ao lado do grupo contornado.', 'Helena `apresentar`', 'grupos', 'ler a etiqueta', 'etiqueta-50', 'aparecer', pose='apresentar', plano_alvo='mesa'),
            L('Aí chegaram mais duas fichas', 'superior', 'Duas fichas entram no meio da mesa e param.', 'Dedé traz as fichas', 'grupos', 'mudança', 'ficha', 'mover', plano_alvo='mesa'),
            L('Como você faria para as duas equipes continuarem com a metade?', 'superior', 'As duas fichas paradas no meio, sem ir para lado nenhum. **Pausa de 4 s.**', 'Helena `escuta`', 'tudo', 'passar a vez', 'ficha', 'lugar vazio pulsando', pose='escuta', pausa=4, plano_alvo='mesa'),
        ],
        termina='Dois grupos de quatro com a etiqueta 50% e duas fichas paradas no meio da mesa.'),
    K + 'a04-p02': dict(
        elenco=['helena', 'dede-crianca'], cenario='vitrine-brinquedos',
        objetos=['carrinho', 'ficha', 'cartaz-desconto', 'etiqueta', 'area-paga', 'area-desconto-tesoura'],
        linhas=[
            L('Dedé quer um carrinho que custava dez fichas', 'conjunto', 'Dedé diante da vitrine; ao lado do carrinho, dez fichas em duas fileiras de cinco. Helena entra pela esquerda.', 'Helena `apresentar`; Dedé aponta o carrinho', 'vitrine', 'situar', 'cena', 'aparecer', pose='apresentar'),
            L('desconto!', 'próximo', 'O cartaz de desconto aparece uma vez, sem piscar sem parar.', 'Dedé `surpresa`', 'carrinho', 'anúncio', 'cartaz-desconto', 'aparecer', plano_alvo='vitrine'),
            L('Agora o carrinho custa oito', 'próximo', 'A etiqueta 10 ganha um risco e a etiqueta 8 aparece ao lado.', 'sem gesto novo', 'fichas', 'preço novo', 'etiqueta', 'troca de estado', plano_alvo='etiquetas'),
            L('Oba, o carrinho ficou mais barato!', 'conjunto', 'Dedé fala, encostado na vitrine; as etiquetas 10 e 8 continuam lado a lado.', 'Dedé fala, `comemorar` curto', 'fichas', 'mostrar o que ele sente', 'dede-crianca', 'troca de estado', voz='dede-crianca'),
            L('quanto a loja tirou do preço?', 'conjunto', 'Tudo parado. **Pausa de 3 s.**', 'Helena `escuta`', 'tudo', 'participação: estimar', 'etiqueta', 'lugar vazio pulsando', pose='escuta', pausa=3),
            L('a gente separa oito de um lado', 'superior', 'Oito fichas deslizam para a área do que Dedé paga, uma fileira por vez; as outras ficam na área do desconto, marcada por uma tesourinha.', 'Helena sai do quadro', 'etiquetas', 'separar', 'ficha', 'separar e juntar', plano_alvo='fichas'),
            L('um é o que sai do preço e o outro é o que você paga', 'superior', 'A área do desconto acende, depois a área do que se paga.', 'Helena volta, `apontar-e` e depois `apontar-d`', 'fichas', 'nomear os dois grupos', 'area-desconto-tesoura', 'comparar lado a lado', pose='apontar-d', plano_alvo='fichas'),
            L('metade de desconto!', 'conjunto', 'As dez fichas voltam a ficar juntas e um cartaz novo aparece.', 'Dedé `curiosa`', 'carrinho', 'nova situação', 'cartaz-desconto', 'troca de estado'),
            L('quanto Dedé vai pagar?', 'conjunto', 'As dez fichas juntas, sem separar. **Pausa de 4 s.**', 'Helena `escuta`', 'tudo', 'passar a vez', 'ficha', 'lugar vazio pulsando', pose='escuta', pausa=4),
        ],
        termina='Dez fichas juntas ao lado do carrinho, com o cartaz de metade de desconto e as duas áreas vazias.'),
    }),
5: dict(
    objetivo='Separar o emprestado do juro de cada rodada e comparar uma soma constante com uma regra de bola de neve.',
    bncc='EF02MA10 · EF03MA10 · EF03MA07',
    faca='Como no vídeo: avançar duas rodadas do empréstimo, achar só o acréscimo e prever a rodada seguinte. Agora outro caso: avançar as duas trilhas, achar quando elas se separam e dizer quantas entram na próxima rodada da trilha que dobra.',
    clipes={
    K + 'a05-p01': dict(
        elenco=['helena', 'dede-crianca', 'zappy'], cenario='banco-brincadeira',
        objetos=['ficha-azul', 'ficha-dourada', 'quadro-rodadas', 'figurante-caixa-banco'],
        linhas=[
            L('Sabe quando alguém empresta uma coisa', 'médio', 'Helena em plano médio; ao fundo, a praça.', 'Helena `apresentar`, expressão `curiosa`', 'praça', 'situação conhecida', 'helena', 'aparecer', pose='apresentar'),
            L('Dedé pegou dez fichas emprestadas', 'conjunto', 'Balcão do banco de brincadeira: dez fichas azuis em duas fileiras passam para a mão de Dedé; a atendente, figurante, sorri atrás do balcão.', 'Helena sai do quadro; Dedé recebe as fichas', 'balcão', 'situar', 'ficha-azul', 'mover'),
            L('Ué, por que devolver mais do que pegou?', 'conjunto', 'O Zappy pousa no balcão, longe das fichas, e fala; as dez fichas azuis continuam na mão de Dedé.', 'Zappy fala, curioso; Helena, fora do quadro, de boca parada', 'fichas azuis', 'a pergunta do Zappy', 'zappy', 'mover', zappy='falando'),
            L('Essa ficha a mais se chama juro', 'próximo', 'Uma ficha dourada aparece ao lado das dez, com contorno.', 'Helena volta, `apontar-d`', 'fichas azuis', 'nomear a ideia', 'ficha-dourada', 'aparecer', pose='apontar-d', plano_alvo='fichas'),
            L('depois da primeira rodada', 'comparação', 'Quadro com as colunas início, primeira e segunda rodada; na primeira, as dez azuis e uma dourada.', 'sem gesto novo', 'coluna início', 'primeira rodada', 'quadro-rodadas', 'aparecer'),
            L('Depois da segunda rodada', 'comparação', 'Entra mais uma dourada; as dez azuis não se movem.', 'Helena `contar-dedos`', 'fichas azuis', 'segunda rodada', 'ficha-dourada', 'mover', pose='contar-dedos'),
            L('das doze, quantas são de juro?', 'comparação', 'As douradas à vista, sem contorno. **Pausa de 3 s.**', 'Helena `escuta`', 'tudo', 'participação: contar', 'ficha-dourada', 'lugar vazio pulsando', pose='escuta', pausa=3),
            L('São duas, uma de cada rodada', 'comparação', 'As duas douradas acendem, uma por vez.', 'Helena `contar-dedos`', 'azuis', 'conferir', 'ficha-dourada', 'contar', pose='contar-dedos'),
            L('ele se chama juro simples', 'comparação', 'As duas douradas ganham o mesmo contorno.', 'Helena `apresentar`', 'azuis', 'nomear a ideia', 'ficha-dourada', 'contorno progressivo', pose='apresentar'),
            L('E se passar mais uma rodada', 'comparação', 'A coluna da terceira rodada aparece vazia e pulsando. **Pausa de 3 s.**', 'Helena `escuta`', 'tudo', 'passar a vez', 'quadro-rodadas', 'lugar vazio pulsando', pose='escuta', pausa=3),
        ],
        termina='Quadro com início, primeira e segunda rodada preenchidas e a coluna da terceira vazia pulsando.'),
    K + 'a05-p02': dict(
        elenco=['helena'], cenario='mesa-trilhas',
        objetos=['meme-bola-neve', 'trilha-quadrado', 'trilha-estrela', 'ficha', 'contorno-pontilhado', 'selo-brincadeira'],
        linhas=[
            L('Sabe a bola de neve que desce o morro?', 'médio', 'Meme vetorial de 2 a 3 s: uma bola de neve rolando morro abaixo e crescendo.', 'Helena `apresentar`, expressão `curiosa`', 'fundo', 'analogia', 'meme-bola-neve', 'troca de estado', pose='apresentar'),
            L('imagine duas trilhas de fichas', 'superior', 'Duas trilhas horizontais, a de cima marcada com um quadrado e a de baixo com uma estrela, cada uma com duas fichas no início.', 'Helena sai do quadro', 'trilhas', 'situar', 'trilha-quadrado', 'aparecer', plano_alvo='trilhas'),
            L('entram sempre mais duas por rodada', 'superior', 'Duas fichas entram na trilha de cima.', 'sem personagem no quadro', 'trilha de baixo', 'regra que soma', 'trilha-quadrado', 'mover', plano_alvo='trilhas'),
            L('entra um grupo igual ao que já está lá', 'superior', 'O grupo de baixo é copiado por um contorno pontilhado, e o contorno vira ficha.', 'sem personagem no quadro', 'trilha de cima', 'regra que dobra', 'trilha-estrela', 'copiar', plano_alvo='trilhas'),
            L('Deu empate', 'superior', 'As duas trilhas com quatro fichas, alinhadas por pares.', 'Helena volta, `comemorar` curto', 'tudo', 'comparar', 'trilha-estrela', 'comparar lado a lado', pose='comemorar', plano_alvo='trilhas'),
            L('a gente chama de juros compostos', 'médio', 'A bola de neve volta pequena no canto por um instante.', 'Helena `apresentar`', 'trilhas', 'nomear a ideia', 'meme-bola-neve', 'aparecer', pose='apresentar'),
            L('Essas regras são de brincadeira', 'médio', 'Um selo de brincadeira aparece no canto do quadro.', 'Helena `pensar`', 'trilhas', 'limite do exemplo', 'selo-brincadeira', 'aparecer', pose='pensar'),
            L('E na próxima rodada, embaixo, quantas fichas vão entrar?', 'superior', 'O espaço da próxima rodada vazio nas duas trilhas. **Pausa de 4 s.**', 'Helena `escuta`', 'tudo', 'passar a vez', 'trilha-estrela', 'lugar vazio pulsando', pose='escuta', pausa=4, plano_alvo='trilhas'),
        ],
        termina='As duas trilhas empatadas em quatro e o espaço da próxima rodada vazio nas duas; nenhuma ficha nova entra.'),
    }),
6: dict(
    objetivo='Juntar parcelas e comparar com o preço à vista, e ver que o mesmo dinheiro compra menos quando o preço sobe.',
    bncc='EF03MA07 · EF03MA24 · EF02MA06',
    faca='Como no vídeo: passar as três parcelas, achar o total e quanto sai a mais. Agora outro caso: virar o dia na barraca e decidir se o preço de uma fruta basta para falar de inflação.',
    clipes={
    K + 'a06-p01': dict(
        elenco=['helena', 'debinha-crianca'], cenario='loja-calendario',
        objetos=['bicicleta-brinquedo', 'ficha', 'calendario-semanas', 'total-corrido'],
        linhas=[
            L('Debinha quer uma bicicleta de brinquedo', 'conjunto', 'Loja de brinquedos: Debinha diante da bicicleta. Helena entra pela esquerda.', 'Helena `apresentar`; Debinha `curiosa`', 'loja', 'situar', 'cena', 'aparecer', pose='apresentar'),
            L('ela custa seis fichas para pagar hoje', 'próximo', 'Seis fichas em fila ao lado da etiqueta.', 'Helena sai do quadro', 'bicicleta', 'preço à vista', 'ficha', 'aparecer', plano_alvo='etiqueta'),
            L('três parcelas de três fichas', 'comparação', 'Faixa de calendário com três semanas, cada uma com três lugares de ficha vazios.', 'sem personagem no quadro', 'fichas à vista', 'outro jeito de pagar', 'calendario-semanas', 'aparecer'),
            L('Três fichas por semana é pouquinho!', 'comparação', 'Debinha fala, apontando a faixa do calendário; os lugares das três semanas continuam vazios.', 'Debinha fala, expressão `satisfeita`', 'calendário', 'a opinião dela', 'debinha-crianca', 'troca de estado', voz='debinha-crianca', tom='[confident, clear, unhurried voice]'),
            L('quantas fichas vão sair até o fim?', 'comparação', 'Tudo parado. **Pausa de 3 s.**', 'Helena volta, `escuta`', 'tudo', 'participação: prever', 'calendario-semanas', 'lugar vazio pulsando', pose='escuta', pausa=3),
            L('Vamos juntar as parcelas no calendário', 'comparação', 'Cada semana se enche com três fichas quando é falada; um total corre embaixo: 3, 6, 9.', 'Helena `contar-dedos`', 'fichas à vista', 'juntar', 'calendario-semanas', 'contar', pose='contar-dedos'),
            L('três a mais do que pagando hoje', 'comparação', 'As seis fichas à vista alinhadas por pares com as nove; as três sem par ganham contorno.', 'Helena `apontar-d`', 'calendário', 'comparar', 'ficha', 'comparar lado a lado', pose='apontar-d'),
            L('Debinha leva a bicicleta hoje', 'conjunto', 'Debinha sai com a bicicleta; as duas semanas seguintes do calendário continuam com os lugares marcados.', 'Debinha `comemorar` curto; Helena `pensar`', 'calendário', 'compromisso', 'calendario-semanas', 'troca de estado', pose='pensar'),
            L('Agora é a sua vez de juntar as parcelas', 'conjunto', 'A cena volta à loja com a bicicleta, os dois jeitos de pagar e o calendário vazio.', 'Helena `apresentar` para a câmera e termina em `escuta`', 'tudo', 'passar a vez', 'calendario-semanas', 'troca de estado', pose='escuta'),
        ],
        termina='A loja com a bicicleta, as seis fichas à vista e o calendário de três semanas vazio.'),
    K + 'a06-p02': dict(
        elenco=['helena', 'dede-crianca', 'zappy'], cenario='feira-frutas',
        objetos=['ficha', 'maca', 'etiqueta', 'sacola', 'foto-moldura', 'calendario-folhas', 'interrogacao', 'figurantes-feira'],
        linhas=[
            L('Dedé foi à feira com dez fichas', 'conjunto', 'Feira de rua: Dedé na barraca de frutas com dez fichas na mão; as maçãs com a etiqueta 2; a feirante, figurante, atrás da barraca. Helena entra pela esquerda.', 'Helena `apresentar`; Dedé de boné, com a sacola', 'feira', 'situar', 'cena', 'aparecer', pose='apresentar'),
            L('ele separa um par de fichas', 'próximo', 'As fichas se juntam em pares e cada par puxa uma maçã para a sacola, um par por número falado.', 'Helena sai do quadro', 'etiqueta', 'contar por pares', 'ficha', 'contar', plano_alvo='barraca'),
            L('Couberam cinco maçãs na sacola', 'próximo', 'A sacola com cinco maçãs vai para o canto esquerdo, numa moldura de foto.', 'Dedé `comemorar` curto', 'barraca', 'guardar a comparação', 'foto-moldura', 'copiar', plano_alvo='barraca'),
            L('Meses depois', 'conjunto', 'As folhas do calendário viram; a mesma barraca, agora com a etiqueta 5.', 'Dedé chega de casaco, com as mesmas dez fichas', 'foto', 'passa o tempo', 'calendario-folhas', 'troca de estado'),
            L('Mesmas dez fichas, mesmas cinco maçãs!', 'conjunto', 'O Zappy pousa no toldo da barraca, longe da etiqueta, e fala; a etiqueta 5 continua à vista.', 'Zappy fala, animado; Helena, de boca parada', 'foto', 'engano comum do Zappy', 'zappy', 'mover', zappy='falando'),
            L('ele só consegue levar duas', 'próximo', 'As dez fichas formam dois grupos de cinco e cada grupo puxa uma maçã; a sacola de hoje fica ao lado da foto.', 'Dedé `surpresa`', 'foto', 'consequência', 'ficha', 'separar e juntar', plano_alvo='barraca'),
            L('A gente diz que ele perdeu poder de compra', 'comparação', 'As duas sacolas lado a lado, na mesma escala.', 'Helena volta, `apresentar`', 'tudo', 'nomear a ideia', 'sacola', 'comparar lado a lado', pose='apresentar'),
            L('isso tem um nome: inflação', 'conjunto', 'O quadro abre para a feira inteira, com várias barracas e etiquetas sem destaque.', 'Helena `apresentar` com os braços abertos', 'sacolas', 'nomear a ideia', 'figurantes-feira', 'aparecer', pose='apresentar'),
            L('dá para dizer que tudo na Vila ficou mais caro?', 'conjunto', 'Só a etiqueta da maçã destacada; as outras barracas ganham um ponto de interrogação. **Pausa de 4 s.**', 'Helena `escuta`', 'tudo', 'passar a vez', 'interrogacao', 'lugar vazio pulsando', pose='escuta', pausa=4),
        ],
        termina='A feira inteira com só a etiqueta da maçã destacada e pontos de interrogação nas outras barracas.'),
    }),
7: dict(
    objetivo='Ler uma notícia sobre a Selic separando quem decide o quê e separar o que foi produzido do que já existia.',
    bncc='EF03MA27 · EF03MA28 · EF35LP03',
    faca='Como no vídeo: abrir a notícia, ver que só a meta subiu e dizer quem decidiu. Agora outro caso: separar a produção de hoje da revenda e decidir se o PIB sozinho mostra quanto cada família recebeu.',
    clipes={
    K + 'a07-p01': dict(
        elenco=['helena', 'debinha-crianca', 'zappy'], cenario='jornal-padaria',
        objetos=['jornal-vila', 'selo-exemplo', 'mostrador-ponteiro', 'mesa-copom', 'predio-banco-central', 'etiqueta-pao', 'figurantes-copom', 'figurante-padeiro'],
        linhas=[
            L('Chegou uma notícia de mentirinha no jornal da Vila', 'conjunto', 'Debinha abre o jornal da Vila no banco da praça; um selo de exemplo no canto do jornal. Helena entra pela esquerda.', 'Helena `apresentar`; Debinha `curiosa`', 'praça', 'situar', 'jornal-vila', 'aparecer', pose='apresentar'),
            L('Selic é nome de bicho?', 'médio', 'Helena em plano médio, com a palavra Selic grande ao lado; o Zappy pousa no canto do jornal, longe da palavra, e fala.', 'Zappy fala, curioso; Helena sorri, de boca parada', 'jornal', 'a pergunta do Zappy', 'zappy', 'mover', pose='repouso', zappy='falando'),
            L('A Selic é um número que serve de referência para os juros', 'próximo', 'Um mostrador com ponteiro aparece ao lado da palavra Selic.', 'Helena `apontar-d` para o mostrador', 'palavra', 'nomear a ideia', 'mostrador-ponteiro', 'aparecer', pose='apontar-d', plano_alvo='mostrador'),
            L('Quem decide esse número', 'conjunto', 'Mesa redonda com figurantes adultos sem rosto detalhado; a palavra Copom no alto e o prédio do Banco Central ao fundo, sem brasão.', 'Helena sai do quadro', 'mostrador no canto', 'quem decide', 'mesa-copom', 'aparecer'),
            L('estava em dez por cento ao ano e passou para doze', 'detalhe', 'O ponteiro anda de 10% para 12%, marca por marca, com ao ano sempre à vista.', 'sem personagem no quadro', 'escala', 'a mudança', 'mostrador-ponteiro', 'troca de estado', plano_alvo='mostrador'),
            L('Agora olhe a padaria da Vila', 'comparação', 'Corte para a padaria: a etiqueta do pão com 2 reais, ontem e hoje lado a lado; o padeiro, figurante, atrás do balcão.', 'Debinha entra na padaria com o jornal debaixo do braço', 'etiquetas', 'outro dado', 'etiqueta-pao', 'comparar lado a lado'),
            L('o que subiu', 'comparação', 'O mostrador e a etiqueta lado a lado, parados. **Pausa de 3 s.**', 'Helena volta, `escuta`', 'tudo', 'participação: escolher', 'mostrador-ponteiro', 'lugar vazio pulsando', pose='escuta', pausa=3),
            L('Só a Selic', 'comparação', 'Contorno no mostrador; a etiqueta do pão continua parada.', 'Helena `apontar-e` para o mostrador', 'etiqueta', 'conferir', 'mostrador-ponteiro', 'contorno progressivo', pose='apontar-e'),
            L('A notícia não troca a etiqueta do pão na mesma hora', 'comparação', 'Nada muda na etiqueta.', 'Helena `apresentar` e termina em `escuta`', 'tudo', 'passar a vez', 'etiqueta-pao', 'aparecer', pose='escuta'),
        ],
        termina='Mostrador em 12% ao ano ao lado da etiqueta do pão parada em 2 reais.'),
    K + 'a07-p02': dict(
        elenco=['helena', 'debinha-crianca', 'dede-crianca'], cenario='rua-manha',
        objetos=['pao', 'bicicleta', 'bola', 'folha-calendario', 'caixa-pib', 'casas-interrogacao', 'figurante-padeiro', 'figurante-mecanico', 'figurante-amigo'],
        linhas=[
            L('Hoje a Vila acordou cedo', 'conjunto', 'Rua da Vila de manhã com a padaria, a oficina e a calçada. Helena entra pela esquerda.', 'Helena `apresentar`', 'rua', 'situar', 'cena', 'aparecer', pose='apresentar'),
            L('A padaria fez pão quentinho', 'próximo', 'O pão sai do forno, com vapor.', 'Helena sai do quadro; o padeiro, figurante, tira a forma', 'rua', 'produzir um bem', 'pao', 'aparecer', plano_alvo='padaria'),
            L('a oficina consertou a bicicleta de Debinha', 'próximo', 'O mecânico, figurante de macacão, aperta a corrente e a bicicleta brilha uma vez.', 'Debinha espera ao lado, de capacete na mão', 'rua', 'produzir um serviço', 'bicicleta', 'troca de estado', plano_alvo='oficina'),
            L('Minha bicicleta ficou novinha!', 'próximo', 'Debinha fala e segura pelo guidão a bicicleta consertada.', 'Debinha fala, `comemorar` curto', 'rua', 'mostrar o que ela sente', 'debinha-crianca', 'troca de estado', plano_alvo='oficina', voz='debinha-crianca'),
            L('Dedé vendeu para um amigo a bola que ele já tinha', 'próximo', 'A bola passa da mão de Dedé para a do amigo, figurante.', 'Dedé `apresentar` a bola', 'rua', 'revenda', 'bola', 'mover', plano_alvo='calçada'),
            L('Qual dessas coisas já existia ontem?', 'comparação', 'As três cenas lado a lado, paradas. **Pausa de 3 s.**', 'Helena volta, `escuta`', 'tudo', 'participação: classificar', 'cena', 'lugar vazio pulsando', pose='escuta', pausa=3),
            L('A bola, porque ela foi feita muito antes', 'comparação', 'A folha do calendário volta a ontem e a bola aparece nela.', 'Helena `apontar-d`', 'pão e conserto', 'conferir', 'folha-calendario', 'troca de estado', pose='apontar-d'),
            L('chega a um número chamado PIB', 'comparação', 'O pão e o conserto entram numa caixa grande com a palavra PIB; a bola fica fora, na folha de ontem.', 'Helena `apresentar`', 'bola', 'nomear a ideia', 'caixa-pib', 'separar e juntar', pose='apresentar'),
            L('este ano a Vila produziu mais', 'conjunto', 'A caixa do PIB cresce.', 'Helena `pensar`', 'rua', 'nova situação', 'caixa-pib', 'troca de estado', pose='pensar'),
            L('dá para saber se cada família da Vila ganhou mais?', 'conjunto', 'Três casas com pontos de interrogação, sem dividir nada. **Pausa de 4 s.**', 'Helena `escuta`', 'tudo', 'passar a vez', 'casas-interrogacao', 'lugar vazio pulsando', pose='escuta', pausa=4),
        ],
        termina='A caixa do PIB maior ao lado de três casas com pontos de interrogação, sem nenhuma divisão desenhada.'),
    }),
8: dict(
    objetivo='Dizer de onde veio o aumento do dinheiro guardado e escolher a caixa pelo dia em que o dinheiro vai ser usado.',
    bncc='EF02MA06 · EF02MA18 · EF03MA22',
    faca='Como no vídeo: separar das cinco fichas só o depósito novo e dizer de onde vem o próximo aumento. Agora outro caso: avançar o calendário, achar a caixa que serve amanhã e quais servem no dia cinco.',
    clipes={
    K + 'a08-p01': dict(
        elenco=['helena', 'debinha-crianca'], cenario='mesa-cofrinho',
        objetos=['cofrinho', 'ficha', 'meme-cofrinho-cartola', 'extrato-tres-linhas'],
        linhas=[
            L('Debinha abre o cofrinho e encontra três fichas', 'conjunto', 'Mesa do quarto: o cofrinho aberto com três fichas; Debinha segura duas na mão. Helena entra pela esquerda.', 'Helena `apresentar`; Debinha de roupa de casa, `curiosa`', 'mesa', 'situar', 'cena', 'aparecer', pose='apresentar'),
            L('coloca lá dentro', 'próximo', 'As duas fichas entram pela fenda, com origem e chegada à vista, e a tampa fecha.', 'Helena sai do quadro', 'cofrinho', 'depositar', 'ficha', 'mover', plano_alvo='cofrinho'),
            L('Agora feche os olhos por um instante', 'próximo', 'A tela escurece devagar e clareia de novo.', 'sem personagem no quadro', 'cofrinho fechado', 'suspense', 'cofrinho', 'troca de estado', plano_alvo='cofrinho'),
            L('quantas fichas você espera encontrar?', 'próximo', 'Cofrinho fechado. **Pausa de 3 s.**', 'Helena volta, `escuta`', 'tudo', 'participação: prever', 'cofrinho', 'lugar vazio pulsando', pose='escuta', pausa=3, plano_alvo='cofrinho'),
            L('Cinco!', 'próximo', 'A tampa abre e as fichas acendem uma por número, as três de antes num grupo e as duas novas noutro.', 'Debinha `comemorar` curto', 'grupos', 'conferir', 'ficha', 'contar', plano_alvo='cofrinho'),
            L('O cofrinho não fabrica fichas', 'médio', 'Meme vetorial de 2 s: o cofrinho com chapéu de mágico e um X por cima.', 'Helena `pensar` e depois `apresentar`', 'fichas', 'surpresa', 'meme-cofrinho-cartola', 'troca de estado', pose='apresentar'),
            L('Num banco, às vezes o dinheiro guardado ganha um pouquinho a mais', 'comparação', 'Um extrato desenhado com três linhas: o que tinha, depósito e rendimento, cada uma com um ícone.', 'Helena `apontar-d` para o extrato', 'cofrinho', 'nomear rendimento', 'extrato-tres-linhas', 'aparecer', pose='apontar-d'),
            L('No cofrinho de Debinha não tem rendimento', 'comparação', 'A linha do rendimento fica vazia.', 'sem gesto novo', 'outras linhas', 'distinguir', 'extrato-tres-linhas', 'troca de estado'),
            L('de onde vai vir esse aumento?', 'conjunto', 'Uma ficha na mão de Debinha, ainda fora do cofrinho. **Pausa de 3 s.**', 'Helena `escuta`', 'tudo', 'passar a vez', 'ficha', 'lugar vazio pulsando', pose='escuta', pausa=3),
        ],
        termina='Debinha segura uma ficha perto do cofrinho, sem colocá-la; o extrato com a linha do rendimento vazia continua no canto.'),
    K + 'a08-p02': dict(
        elenco=['helena', 'dede-crianca'], cenario='caixas-calendario',
        objetos=['bilhete-passeio', 'caixa-a-aberta', 'caixa-b-cadeado', 'calendario-dias', 'ficha'],
        linhas=[
            L('Dedé vai precisar de fichas amanhã', 'conjunto', 'Dedé com o bilhete do passeio, desenhado com um ônibus. Helena entra pela esquerda.', 'Helena `apresentar`; Dedé de mochila', 'mesa', 'situar', 'cena', 'aparecer', pose='apresentar'),
            L('Oba, amanhã tem passeio!', 'conjunto', 'Dedé fala e mostra o bilhete do passeio.', 'Dedé fala, `comemorar` curto', 'mesa', 'mostrar o que ele sente', 'dede-crianca', 'troca de estado', voz='dede-crianca'),
            L('Ele guardou fichas em duas caixas', 'comparação', 'Duas caixas iguais: a A com a tampa aberta e a letra A, a B com cadeado e a letra B.', 'Helena sai do quadro', 'bilhete', 'as opções', 'caixa-b-cadeado', 'comparar lado a lado'),
            L('hoje ainda é dia um', 'comparação', 'Faixa de calendário com hoje, amanhã e dia cinco; hoje destacado.', 'sem personagem no quadro', 'caixas', 'o tempo', 'calendario-dias', 'aparecer'),
            L('qual caixa ajuda Dedé?', 'comparação', 'O destaque passa para amanhã; as caixas paradas. **Pausa de 3 s.**', 'Helena volta, `escuta`', 'tudo', 'participação: escolher', 'calendario-dias', 'troca de estado', pose='escuta', pausa=3),
            L('A caixa A, porque ela já abre', 'conjunto', 'Dedé tira fichas da caixa A.', 'Dedé `comemorar` curto', 'caixa B', 'conferir', 'caixa-a-aberta', 'mover'),
            L('As fichas da caixa B existem, mas ainda estão presas', 'próximo', 'As fichas aparecem por uma janelinha da caixa B, com o cadeado fechado.', 'Helena `apontar-d` para o cadeado', 'caixa A', 'distinguir', 'caixa-b-cadeado', 'aparecer', pose='apontar-d', plano_alvo='caixa B'),
            L('tem um nome: liquidez', 'comparação', 'A palavra liquidez aparece junto da caixa A.', 'Helena `apresentar`', 'calendário', 'nomear a ideia', 'caixa-a-aberta', 'aparecer', pose='apresentar'),
            L('imagine que o passeio foi adiado para o dia cinco', 'comparação', 'O bilhete do passeio desliza no calendário até o dia cinco.', 'Helena `pensar`', 'caixas', 'mudar uma condição', 'bilhete-passeio', 'trajeto', pose='pensar'),
            L('quais caixas servem?', 'comparação', 'Calendário no dia cinco e o cadeado da B ainda fechado. **Pausa de 4 s.**', 'Helena `escuta`', 'tudo', 'passar a vez', 'caixa-b-cadeado', 'lugar vazio pulsando', pose='escuta', pausa=4),
        ],
        termina='O bilhete no dia cinco, a caixa A aberta e a caixa B ainda com o cadeado fechado; nada é escolhido.'),
    }),
9: dict(
    objetivo='Ligar cartões de renda fixa às suas regras com a legenda e separar os nomes que acompanham preços dos que acompanham juros.',
    bncc='EF03MA27 · EF15LP03 · EF02MA20',
    faca='Como no vídeo: ligar cada cartão à regra prefixada, pós-fixada ou híbrida e dizer se conhecer a regra garante o resultado. Agora outro caso: montar o grupo dos preços e o dos juros com a legenda e escolher o nome que acompanha a cesta.',
    clipes={
    K + 'a09-p01': dict(
        elenco=['helena', 'debinha-crianca'], cenario='mesa-envelopes',
        objetos=['ficha', 'envelope', 'cartao-taxa', 'cadeado', 'ponteiro', 'legenda-lateral', 'seta-volta', 'interrogacao'],
        linhas=[
            L('Quando alguém empresta dinheiro', 'médio', 'Uma ficha vai de uma mão a outra e volta com uma ficha a mais, por um trajeto em arco, ao lado de Helena.', 'Helena `apresentar`', 'fundo', 'situação', 'ficha', 'trajeto', pose='apresentar'),
            L('Debinha abriu três envelopes', 'superior', 'Vista de cima da mesa: três envelopes fechados; as mãos de Debinha abrem o primeiro.', 'Helena sai do quadro', 'mesa', 'situar', 'envelope', 'aparecer', plano_alvo='mesa'),
            L('No primeiro está escrito: nove por cento ao ano', 'superior', 'O primeiro envelope mostra o cartão 9% ao ano e um cadeado ao lado.', 'sem personagem no quadro', 'outros envelopes', 'regra fixa', 'cadeado', 'aparecer', plano_alvo='mesa'),
            L('essa regra se chama prefixada', 'superior', 'A legenda abre na lateral com o cadeado e a palavra prefixada.', 'Helena volta, `apontar-d`', 'cartão', 'nomear', 'legenda-lateral', 'aparecer', pose='apontar-d', plano_alvo='mesa'),
            L('No segundo envelope, o juro acompanha um número que pode mudar', 'superior', 'O segundo cartão mostra CDI e um ponteiro que oscila; a legenda ganha o ponteiro e a palavra pós-fixada.', 'Helena `apresentar`', 'primeiro cartão', 'regra que acompanha', 'ponteiro', 'troca de estado', pose='apresentar', plano_alvo='mesa'),
            L('No terceiro, aparecem as duas coisas juntas', 'superior', 'O terceiro cartão mostra o ponteiro e o cadeado juntos; a legenda ganha a palavra híbrida.', 'sem gesto novo', 'dois cartões', 'mistura', 'cartao-taxa', 'aparecer', plano_alvo='mesa'),
            L('Mas saber a regra garante que tudo vai dar certo?', 'superior', 'Os três cartões parados. **Pausa de 3 s.**', 'Helena `escuta`', 'tudo', 'participação: duvidar', 'cartao-taxa', 'lugar vazio pulsando', pose='escuta', pausa=3, plano_alvo='mesa'),
            L('quem pegou emprestado pode não conseguir pagar', 'médio', 'A seta de volta fica tracejada, com um ponto de interrogação.', 'Helena `pensar`', 'cartões', 'risco', 'seta-volta', 'troca de estado', pose='pensar'),
            L('Agora é a sua vez de ligar cada cartão à sua regra', 'superior', 'Os três cartões soltos sobre a mesa; a legenda continua aberta.', 'Helena `apresentar` e termina em `escuta`', 'legenda', 'passar a vez', 'cartao-taxa', 'troca de estado', pose='escuta', plano_alvo='mesa'),
        ],
        termina='Três cartões soltos na mesa e a legenda aberta com cadeado, ponteiro e os três nomes.'),
    K + 'a09-p02': dict(
        elenco=['helena', 'debinha-crianca'], cenario='mesa-cartoes',
        objetos=['jornal-vila', 'cartao-sigla', 'meme-sopa-letrinhas', 'cesta-compras', 'ponteiro', 'legenda-lateral'],
        linhas=[
            L('O jornal da Vila trouxe uns cartões com letras juntas', 'conjunto', 'Quatro cartões saem do jornal, misturados: CDI, IPCA, IGP-M e Selic. Debinha segura o jornal.', 'Helena `apresentar`; Debinha `curiosa`', 'mesa', 'situar', 'cartao-sigla', 'aparecer', pose='apresentar'),
            L('Parece sopa de letrinhas!', 'médio', 'Meme vetorial de 2 s: as letras dos cartões boiando numa tigela de sopa; Debinha fala, olhando a tigela.', 'Debinha fala; Helena sorri, de boca parada', 'cartões', 'humor', 'meme-sopa-letrinhas', 'troca de estado', voz='debinha-crianca'),
            L('esses números são de dois tipos', 'superior', 'Dois espaços vazios abrem na mesa, um com a cesta de compras e outro com o ponteiro.', 'Helena sai do quadro', 'cartões', 'organizar', 'cesta-compras', 'aparecer', plano_alvo='mesa'),
            L('Alguns acompanham os preços', 'superior', 'A cesta se enche de desenhos de maçã, pão e passagem de ônibus.', 'sem personagem no quadro', 'ponteiro', 'grupo dos preços', 'cesta-compras', 'troca de estado', plano_alvo='mesa'),
            L('Outros acompanham os juros', 'superior', 'O ponteiro oscila.', 'sem personagem no quadro', 'cesta', 'grupo dos juros', 'ponteiro', 'troca de estado', plano_alvo='mesa'),
            L('Ela é do grupo do ponteiro', 'superior', 'Só o cartão Selic desliza para o espaço do ponteiro; os outros três continuam soltos.', 'Helena volta, `apontar-d`', 'outros cartões', 'retomar a aula 7', 'cartao-sigla', 'mover', pose='apontar-d', plano_alvo='mesa'),
            L('a legenda fica aberta o tempo todo', 'superior', 'A legenda aparece na lateral, só com os desenhos da cesta e do ponteiro.', 'Helena `apresentar`', 'cartões', 'apoio de consulta', 'legenda-lateral', 'aparecer', pose='apresentar', plano_alvo='mesa'),
            L('Em qual grupo ela deve procurar?', 'superior', 'Os três cartões ainda soltos. **Pausa de 4 s.**', 'Helena `escuta`', 'tudo', 'passar a vez', 'cartao-sigla', 'lugar vazio pulsando', pose='escuta', pausa=4, plano_alvo='mesa'),
        ],
        termina='Selic no espaço do ponteiro, a cesta e o ponteiro na legenda e os outros três cartões soltos.'),
    }),
10: dict(
    objetivo='Separar quando dá para tirar o dinheiro da poupança e quando o rendimento chega, e seguir o empréstimo até o governo.',
    bncc='EF02MA18 · EF03MA22 · EF02MA20',
    faca='Como no vídeo: avançar o calendário da poupança até o aniversário e dizer o que se recebe no dia vinte. Agora outro caso: ligar os planos aos anos de renda e dizer quem recebeu o empréstimo.',
    clipes={
    K + 'a10-p01': dict(
        elenco=['helena', 'debinha-crianca', 'dede-crianca', 'zappy'], cenario='casa-calendario',
        objetos=['cofrinho', 'ficha', 'caderneta', 'calendario-dois-meses', 'bolo-aniversario', 'figurante-avo'],
        linhas=[
            L('Poupar é guardar uma parte para usar depois', 'conjunto', 'Em casa, Debinha coloca uma ficha no cofrinho. Helena entra pela esquerda.', 'Helena `apresentar`; Debinha de roupa de casa', 'casa', 'situar', 'cofrinho', 'aparecer', pose='apresentar'),
            L('Então poupar e poupança são a mesma coisa?', 'conjunto', 'O Zappy pousa perto do cofrinho, longe da mesa, e fala.', 'Zappy fala, curioso; Helena, de boca parada', 'cofrinho', 'a pergunta do Zappy', 'zappy', 'mover', zappy='falando'),
            L('Os nomes são parecidos', 'comparação', 'As palavras poupar e poupança lado a lado, com o cofrinho embaixo de uma e a caderneta embaixo da outra.', 'Helena `apresentar`', 'tudo', 'distinguir', 'caderneta', 'comparar lado a lado', pose='apresentar'),
            L('A poupança, ou caderneta de poupança', 'próximo', 'Um cartão do banco com o desenho de uma caderneta.', 'Helena `apontar-d`', 'cofrinho', 'outra coisa', 'caderneta', 'aparecer', pose='apontar-d', plano_alvo='cartão'),
            L('Olha a regra da poupança no calendário', 'comparação', 'Calendário de dois meses com o dia cinco marcado nos dois; Dedé e a avó, figurante, ao lado.', 'Helena sai do quadro', 'calendário', 'situar a regra', 'calendario-dois-meses', 'aparecer'),
            L('guardou dinheiro na poupança no dia cinco', 'comparação', 'Fichas entram na caderneta no primeiro dia cinco.', 'a avó entrega as fichas', 'mês seguinte', 'depósito', 'ficha', 'mover'),
            L('Esse dia se chama aniversário da poupança', 'comparação', 'Um pequeno bolo desenhado aparece no dia cinco do mês seguinte.', 'Dedé `surpresa` e sorri', 'calendário', 'nomear', 'bolo-aniversario', 'aparecer'),
            L('no dia vinte?', 'comparação', 'O destaque para no dia vinte. **Pausa de 3 s.**', 'Helena volta, `escuta`', 'tudo', 'participação: prever', 'calendario-dois-meses', 'troca de estado', pose='escuta', pausa=3),
            L('leva só o que guardou', 'comparação', 'As fichas saem da caderneta no dia vinte, e o bolo continua lá na frente, sem ganho.', 'Helena `apontar-d` para o bolo', 'bolo', 'consequência', 'ficha', 'mover', pose='apontar-d'),
            L('Agora é a sua vez de olhar o calendário', 'comparação', 'O calendário inteiro à vista, com o dia cinco, o dia vinte e o bolo.', 'Helena `apresentar` e termina em `escuta`', 'tudo', 'passar a vez', 'calendario-dois-meses', 'aparecer', pose='escuta'),
        ],
        termina='Calendário de dois meses com o depósito no dia cinco, o dia vinte destacado e o bolo do aniversário.'),
    K + 'a10-p02': dict(
        elenco=['helena', 'debinha-crianca'], cenario='rua-governo',
        objetos=['escola', 'posto-saude', 'pracinha', 'predio-tesouro', 'cartao-titulo', 'seta-emprestimo', 'calendario-data', 'linhas-do-tempo', 'figurante-avo'],
        linhas=[
            L('Sabe a escola pública, o posto de saúde e a pracinha da Vila?', 'conjunto', 'Os três desenhos aparecem um por vez numa rua da Vila.', 'Helena `apresentar`, expressão `curiosa`', 'rua', 'situação conhecida', 'cena', 'aparecer', pose='apresentar'),
            L('Quem cuida deles é o governo', 'conjunto', 'Um prédio com escadaria e colunas, sem bandeira, brasão ou texto, liga-se aos três por linhas finas.', 'Helena `apontar-d` para o prédio', 'rua', 'quem cuida', 'predio-tesouro', 'contorno progressivo', pose='apontar-d'),
            L('Um jeito de emprestar para o governo é comprar um título do Tesouro Nacional', 'próximo', 'Um cartão de título aparece na mão da avó, figurante, com Debinha ao lado.', 'Helena sai do quadro', 'prédio', 'o título', 'cartao-titulo', 'aparecer', plano_alvo='cartão'),
            L('Olha a seta', 'conjunto', 'Uma seta sai da família carregando fichas e chega ao prédio, desenhada por contorno progressivo.', 'Debinha acompanha a seta com o dedo', 'família e prédio', 'seguir o dinheiro', 'seta-emprestimo', 'trajeto'),
            L('No combinado tem uma data', 'comparação', 'Um calendário com uma data marcada e uma seta de volta tracejada, com uma ficha a mais.', 'Helena volta, `apresentar`', 'seta', 'o combinado', 'calendario-data', 'aparecer', pose='apresentar'),
            L('Tem títulos com objetivos diferentes', 'comparação', 'Duas linhas do tempo, uma curta com um capelo de formatura e outra comprida.', 'Helena `apontar-d`', 'prédio', 'objetivos', 'linhas-do-tempo', 'comparar lado a lado', pose='apontar-d'),
            L('durante cinco anos', 'comparação', 'A linha curta ganha cinco marcas.', 'sem gesto novo', 'linha comprida', 'prazo', 'linhas-do-tempo', 'contar'),
            L('quem recebeu o empréstimo e combinou devolver?', 'conjunto', 'Volta ao plano da seta, sem contorno em ninguém. **Pausa de 4 s.**', 'Helena `escuta`', 'tudo', 'passar a vez', 'seta-emprestimo', 'lugar vazio pulsando', pose='escuta', pausa=4),
        ],
        termina='A seta da família até o prédio, sem destaque em ninguém, e as duas linhas do tempo no canto.'),
    }),
11: dict(
    objetivo='Seguir a seta até quem combinou devolver e reconhecer que a proteção do FGC depende de regras.',
    bncc='EF15LP03 · EF02MA20 · EF03MA27',
    faca='Como no vídeo: separar ação, CDB e debênture entre empréstimo e participação e dizer quem deve no CDB. Agora outro caso: separar os cartões com e sem proteção e decidir se o nome do banco basta.',
    clipes={
    K + 'a11-p01': dict(
        elenco=['helena', 'debinha-crianca'], cenario='cartoes-setas',
        objetos=['cartao-cdb', 'cartao-debenture', 'cartao-acao', 'predio-banco', 'fabrica-bicicletas', 'seta-emprestimo', 'seta-volta', 'meme-pizza'],
        linhas=[
            L('Debinha quer descobrir quem combinou devolver o dinheiro', 'conjunto', 'Debinha com três cartões em leque, de lupa na mão. Helena entra pela esquerda.', 'Helena `apresentar`; Debinha `curiosa`', 'mesa', 'situar', 'cena', 'aparecer', pose='apresentar'),
            L('No primeiro está escrito CDB', 'próximo', 'O cartão CDB vai para o centro.', 'Helena sai do quadro', 'outros cartões', 'primeiro cartão', 'cartao-cdb', 'mover', plano_alvo='cartão'),
            L('Siga a seta', 'conjunto', 'Uma seta sai da mão de um adulto carregando fichas e chega ao prédio do banco, sem logotipo.', 'sem personagem no quadro', 'cartão', 'seguir o dinheiro', 'seta-emprestimo', 'trajeto'),
            L('quem pegou emprestado e combinou devolver foi o banco', 'conjunto', 'Uma seta de volta tracejada sai do banco em direção à pessoa.', 'Helena volta, `apontar-d` para o banco', 'seta de ida', 'quem deve', 'seta-volta', 'contorno progressivo', pose='apontar-d'),
            L('No segundo cartão está escrito debênture', 'conjunto', 'O cartão debênture vai para o centro; a seta chega a uma fábrica de bicicletas, com a seta de volta tracejada.', 'Helena `apresentar`', 'banco no canto', 'outro empréstimo', 'fabrica-bicicletas', 'trajeto', pose='apresentar'),
            L('O terceiro cartão é diferente', 'conjunto', 'O cartão ação aparece com a fábrica dividida em fatias e uma fatia destacada, sem seta de volta.', 'Helena `pensar`', 'outros cartões', 'participação', 'cartao-acao', 'aparecer', pose='pensar'),
            L('como uma fatia de uma pizza', 'médio', 'Meme vetorial de 2 s: uma pizza com uma fatia saindo.', 'Helena sorri', 'fábrica', 'analogia', 'meme-pizza', 'troca de estado'),
            L('quais são empréstimo e qual é participação?', 'superior', 'Os três cartões soltos e dois espaços vazios, um com a seta de volta e outro com a fatia. **Pausa de 3 s.**', 'Helena `escuta`', 'tudo', 'passar a vez', 'cartao-acao', 'lugar vazio pulsando', pose='escuta', pausa=3, plano_alvo='mesa'),
        ],
        termina='Três cartões soltos e dois espaços vazios, um com a seta de volta e outro com a fatia.'),
    K + 'a11-p02': dict(
        elenco=['helena'], cenario='vitrine-banco',
        objetos=['cartao-cdb', 'seta-volta', 'escudo-fgc', 'folha-regras', 'cartao-cooperativa', 'cartao-acao'],
        linhas=[
            L('Lembra do CDB', 'médio', 'O cartão CDB com a seta de volta tracejada do banco, ao lado de Helena.', 'Helena `apresentar`', 'fundo', 'retomar', 'cartao-cdb', 'aparecer', pose='apresentar'),
            L('E se o banco quebrar e não conseguir pagar?', 'médio', 'A seta de volta se apaga. **Pausa de 3 s.**', 'Helena `escuta`', 'cartão', 'participação: prever', 'seta-volta', 'troca de estado', pose='escuta', pausa=3),
            L('existe uma proteção chamada FGC', 'próximo', 'Um escudo com as letras FGC desce e cobre o cartão CDB.', 'Helena `apontar-d`', 'fundo', 'nomear a ideia', 'escudo-fgc', 'aparecer', pose='apontar-d', plano_alvo='cartão'),
            L('Só que esse escudo não protege tudo', 'próximo', 'O escudo encolhe até o tamanho do cartão.', 'Helena `pensar`', 'cartão', 'limite', 'escudo-fgc', 'troca de estado', pose='pensar', plano_alvo='cartão'),
            L('essas regras ficam escritas', 'médio', 'Uma folha de regras com três ícones em linha (produto, lugar e limite), sem texto miúdo.', 'Helena `apresentar`', 'escudo', 'regras', 'folha-regras', 'aparecer', pose='apresentar'),
            L('Na vitrine de um banco da Vila', 'conjunto', 'Vitrine com três cartões lado a lado, CDB, depósito na cooperativa e ação, nenhum com escudo.', 'Helena sai do quadro', 'vitrine', 'nova situação', 'cartao-acao', 'comparar lado a lado'),
            L('Será que todos ficam protegidos pelo escudo', 'conjunto', 'O escudo parado acima da vitrine, sem cobrir nenhum cartão. **Pausa de 4 s.**', 'Helena volta, `escuta`', 'tudo', 'passar a vez', 'escudo-fgc', 'lugar vazio pulsando', pose='escuta', pausa=4),
        ],
        termina='Vitrine com os três cartões e o escudo do FGC parado acima, sem cobrir nenhum.'),
    }),
12: dict(
    objetivo='Ver que o preço de uma ação pode subir ou cair e separar a bolsa, o lugar, do Ibovespa, o número que resume.',
    bncc='EF02MA21 · EF03MA25 · EF03MA27',
    faca='Como no vídeo: revelar os dois caminhos do preço, achar a queda e dizer o que pode acontecer amanhã. Agora outro caso: ligar B3 e Ibovespa ao que fazem e decidir se o índice em alta quer dizer que toda ação subiu.',
    clipes={
    K + 'a12-p01': dict(
        elenco=['helena', 'debinha-crianca'], cenario='sorveteria',
        objetos=['meme-pizza', 'fachada-quebra-cabeca', 'ficha', 'bifurcacao', 'sol', 'casacos', 'interrogacao', 'figurantes-fila'],
        linhas=[
            L('Lembra da fatia de pizza?', 'médio', 'A pizza da aula anterior aparece por um instante no canto.', 'Helena `apresentar`', 'fundo', 'retomar', 'meme-pizza', 'aparecer', pose='apresentar'),
            L('Imagine que a sorveteria da Vila foi dividida em muitos pedacinhos', 'conjunto', 'A fachada da sorveteria se divide em pedacinhos, como um quebra-cabeça.', 'Helena sai do quadro', 'rua', 'situar', 'fachada-quebra-cabeca', 'troca de estado'),
            L('Debinha comprou um por dez fichas', 'conjunto', 'Um pedacinho vai para a mão de Debinha, e dez fichas vão para o balcão.', 'Debinha `comemorar` curto', 'sorveteria', 'comprar a parte', 'ficha', 'mover'),
            L('Agora eu sou dona da sorveteria!', 'conjunto', 'Debinha fala, segurando o pedacinho no alto; a fachada continua dividida em pedacinhos.', 'Debinha fala, `comemorar` curto', 'sorveteria', 'a opinião dela', 'debinha-crianca', 'troca de estado', voz='debinha-crianca'),
            L('Só que o preço desse pedacinho pode mudar', 'comparação', 'Do pedacinho saem dois caminhos, um para cima e outro para baixo.', 'sem personagem no quadro', 'pedacinho', 'possibilidades', 'bifurcacao', 'contorno progressivo'),
            L('Se chega o verão', 'comparação', 'Caminho de cima: sol, fila na sorveteria e doze fichas na mesma escala das dez.', 'sem personagem no quadro', 'caminho de baixo', 'pode subir', 'sol', 'aparecer'),
            L('Se vem o frio', 'comparação', 'Caminho de baixo: casacos e cachecóis, a sorveteria vazia e oito fichas.', 'sem personagem no quadro', 'caminho de cima', 'pode cair', 'casacos', 'aparecer'),
            L('Qual dos dois mostra uma queda?', 'comparação', 'Os dois caminhos parados. **Pausa de 3 s.**', 'Helena volta, `escuta`', 'tudo', 'participação: apontar', 'bifurcacao', 'lugar vazio pulsando', pose='escuta', pausa=3),
            L('No caminho do frio', 'comparação', 'As oito fichas ficam lado a lado com as dez, por pares; as duas sem par ganham contorno.', 'Helena `apontar-d`', 'caminho de cima', 'conferir', 'ficha', 'comparar lado a lado', pose='apontar-d'),
            L('E amanhã, sobe ou cai?', 'comparação', 'Um ponto de interrogação no céu; os dois caminhos piscam juntos, com o mesmo destaque.', 'Helena `pensar`', 'caminhos', 'incerteza', 'interrogacao', 'aparecer', pose='pensar'),
            L('Agora é a sua vez de comparar os caminhos', 'comparação', 'A bifurcação parada, sem caminho marcado.', 'Helena `apresentar` e termina em `escuta`', 'tudo', 'passar a vez', 'bifurcacao', 'troca de estado', pose='escuta'),
        ],
        termina='A bifurcação com o caminho do verão e o do frio com o mesmo destaque e um ponto de interrogação no céu.'),
    K + 'a12-p02': dict(
        elenco=['helena'], cenario='feira-bolsa',
        objetos=['pedacinhos-lojas', 'feira-pedacinhos', 'painel-ficticio', 'cartao-b3', 'cartao-ibovespa', 'contorno-tracejado', 'meme-placar', 'jogadores', 'cartoes-virados'],
        linhas=[
            L('Onde as pessoas compram e vendem pedacinhos de empresas?', 'médio', 'Pedacinhos de várias lojas da Vila flutuam no quadro ao lado de Helena.', 'Helena `apresentar`, expressão `curiosa`', 'fundo', 'pergunta de entrada', 'pedacinhos-lojas', 'aparecer', pose='apresentar'),
            L('Num lugar parecido com uma feira', 'conjunto', 'Uma feira com barracas em que figurantes trocam cartões de pedacinhos; logo depois ela vira um painel de computadores fictício, sem botão de compra.', 'Helena sai do quadro', 'feira', 'analogia', 'feira-pedacinhos', 'troca de estado'),
            L('No Brasil, a bolsa se chama B3', 'conjunto', 'O cartão B3 aparece sobre a feira, com um contorno tracejado em volta do lugar.', 'sem personagem no quadro', 'painel', 'nomear o lugar', 'cartao-b3', 'contorno progressivo'),
            L('E o Ibovespa?', 'comparação', 'O cartão Ibovespa aparece do outro lado.', 'Helena volta, `apontar-d`', 'cartão B3', 'outro nome', 'cartao-ibovespa', 'aparecer', pose='apontar-d'),
            L('como o placar de um time', 'médio', 'Meme vetorial de 2 s: um placar de futebol com o time na frente.', 'Helena `apresentar`', 'cartões', 'analogia', 'meme-placar', 'troca de estado', pose='apresentar'),
            L('não conta o que cada jogador fez', 'comparação', 'Os jogadores ficam lado a lado, de costas, sem mostrar quem jogou bem.', 'Helena `pensar`', 'placar', 'limite do índice', 'jogadores', 'aparecer', pose='pensar'),
            L('Hoje o jornal da Vila disse que o Ibovespa subiu', 'comparação', 'O placar do Ibovespa ganha uma seta para cima.', 'sem gesto novo', 'jogadores', 'nova situação', 'cartao-ibovespa', 'troca de estado'),
            L('dá para dizer que todas as ações do grupo subiram?', 'comparação', 'As ações do grupo cobertas por cartões virados. **Pausa de 4 s.**', 'Helena `escuta`', 'tudo', 'passar a vez', 'cartoes-virados', 'lugar vazio pulsando', pose='escuta', pausa=4),
        ],
        termina='O placar do Ibovespa com a seta para cima e as ações do grupo cobertas por cartões virados.'),
    }),
13: dict(
    objetivo='Comparar ofertas pelo total mesmo com pressa, parar diante de um pedido de senha e achar a palavra que decide a pergunta.',
    bncc='EF03MA24 · EF15LP03 · EF02MA06',
    faca='Como no vídeo: abrir o frete, comparar os totais das duas lojas e decidir o que fazer com a mensagem que pede senha. Agora outro caso: mostrar quantas fichas saíram e, com a mesma mesa, dizer quantas ficaram.',
    clipes={
    K + 'a13-p01': dict(
        elenco=['helena', 'debinha-crianca', 'zappy'], cenario='computador-casa',
        objetos=['computador', 'anuncio-mochila', 'relogio-contagem', 'quadro-tres-colunas', 'balao-mensagem', 'cadeado', 'figurante-avo'],
        linhas=[
            L('Debinha está escolhendo uma mochila pela internet', 'conjunto', 'Mesa de casa: Debinha e a avó, figurante, diante de um computador desenhado. Helena entra pela esquerda.', 'Helena `apresentar`; Debinha de uniforme da escola, `curiosa`', 'casa', 'situar', 'cena', 'aparecer', pose='apresentar'),
            L('Lembra do suco com entrega?', 'médio', 'O quadro da aula 3 aparece pequeno por um instante.', 'Helena `apontar-d` para o quadro', 'computador', 'retomar', 'quadro-tres-colunas', 'aparecer', pose='apontar-d'),
            L('Um anúncio da loja A pisca', 'próximo', 'A tela mostra o anúncio da mochila e um relógio de contagem, sem marca, link ou botão.', 'Helena sai do quadro', 'mesa', 'pressão', 'anuncio-mochila', 'troca de estado', plano_alvo='tela'),
            L('Na loja B, a mesma mochila custa cinquenta', 'comparação', 'A página da loja B aparece ao lado, com a mesma mochila.', 'sem personagem no quadro', 'loja A', 'comparar', 'anuncio-mochila', 'comparar lado a lado'),
            L('Qual parece mais barata?', 'comparação', 'As duas etiquetas paradas. **Pausa de 3 s.**', 'Helena volta, `escuta`', 'tudo', 'participação: prever', 'anuncio-mochila', 'lugar vazio pulsando', pose='escuta', pausa=3),
            L('olhe o frete, que é o preço da entrega', 'detalhe', 'A linha do frete aparece embaixo de cada preço.', 'Helena `apontar-d`', 'etiquetas', 'achar o dado escondido', 'anuncio-mochila', 'aparecer', pose='apontar-d', plano_alvo='linha do frete'),
            L('Quarenta e quinze dão cinquenta e cinco', 'comparação', 'Quadro com preço, frete e total, uma coluna por vez.', 'Helena `contar-dedos`', 'linha B', 'juntar', 'quadro-tres-colunas', 'aparecer', pose='contar-dedos'),
            L('a loja B sai cinco reais mais barata', 'comparação', 'Os totais 55 e 50 lado a lado, com contorno no 50.', 'Helena `apresentar`', 'quadro', 'conferir', 'quadro-tres-colunas', 'contorno progressivo', pose='apresentar'),
            L('chega uma mensagem', 'próximo', 'Um balão de mensagem desenhado com um cadeado e a palavra senha, sem link, botão ou campo de dados.', 'Debinha `surpresa`', 'quadro', 'pressão', 'balao-mensagem', 'aparecer', plano_alvo='tela'),
            L('Eu mando a senha e ganho o desconto?', 'médio', 'O Zappy pousa ao lado do computador, longe do balão da mensagem, e fala.', 'Zappy fala, curioso; Helena, de boca parada', 'tela', 'a pergunta do Zappy', 'zappy', 'mover', zappy='falando'),
            L('O certo é parar', 'conjunto', 'Debinha tira as mãos do teclado e se vira para a avó, que se aproxima.', 'Debinha `apontar-d` para a tela; Helena `apresentar`', 'tela', 'proteger os dados', 'figurante-avo', 'troca de estado', pose='apresentar'),
            L('Agora é a sua vez de comparar as lojas com calma', 'comparação', 'As duas lojas de volta, sem o total.', 'Helena `apresentar` e termina em `escuta`', 'tudo', 'passar a vez', 'anuncio-mochila', 'troca de estado', pose='escuta'),
        ],
        termina='As páginas das duas lojas lado a lado com preço e frete, sem o total montado.'),
    K + 'a13-p02': dict(
        elenco=['helena', 'dede-crianca'], cenario='mesa-fichas',
        objetos=['ficha', 'lanche', 'balao-pergunta', 'icone-olho', 'icone-lupa', 'icone-visto'],
        linhas=[
            L('Na mesa de Dedé chegaram oito fichas', 'superior', 'Vista de cima: oito fichas em duas fileiras de quatro; as mãos de Dedé na borda da mesa. Helena em plano médio no canto.', 'Helena `apresentar`', 'mesa', 'situar', 'ficha', 'aparecer', pose='apresentar', plano_alvo='mesa'),
            L('três fichas saíram para pagar um lanche', 'superior', 'Três fichas deslizam para o lado direito, com o lanche ao lado; as outras ficam.', 'Helena sai do quadro', 'cinco fichas', 'separar', 'ficha', 'mover', plano_alvo='mesa'),
            L('quantas fichas saíram?', 'superior', 'A pergunta aparece num balão grande, com a palavra saíram sublinhada.', 'sem personagem no quadro', 'fichas', 'ler a pergunta', 'balao-pergunta', 'aparecer', plano_alvo='mesa'),
            L('Antes de contar, ache a palavra que decide o grupo', 'superior', 'Tudo parado. **Pausa de 3 s.**', 'Helena volta, `escuta`', 'tudo', 'participação: achar a palavra', 'balao-pergunta', 'lugar vazio pulsando', pose='escuta', pausa=3, plano_alvo='mesa'),
            L('É saíram', 'superior', 'Contorno no grupo da direita; as três acendem uma por número.', 'Helena `contar-dedos`', 'grupo da esquerda', 'conferir', 'ficha', 'contar', pose='contar-dedos', plano_alvo='mesa'),
            L('Numa prova ou num jogo', 'médio', 'Três ícones em fila: um olho lendo, uma lupa nos dados e um visto de conferir, sem relógio nem nota.', 'Helena `apresentar`', 'mesa', 'estratégia', 'icone-lupa', 'aparecer', pose='apresentar'),
            L('Agora a pergunta mudou', 'superior', 'O balão troca a pergunta e a palavra ficaram aparece sublinhada; as fichas continuam nos mesmos lugares.', 'Dedé olha o balão, `curiosa`', 'fichas', 'nova pergunta', 'balao-pergunta', 'troca de estado', plano_alvo='mesa'),
            L('qual grupo você vai contar?', 'superior', 'Nenhum grupo contornado. **Pausa de 4 s.**', 'Helena `escuta`', 'tudo', 'passar a vez', 'ficha', 'lugar vazio pulsando', pose='escuta', pausa=4, plano_alvo='mesa'),
        ],
        termina='As oito fichas nos mesmos lugares, o balão com a palavra ficaram sublinhada e nenhum grupo contornado.'),
    }),
}


def duracao(parte, linhas):
    palavras = len(parte['script'].split())
    return round(palavras / 2.3 + sum(l['pausa'] or 0 for l in linhas))


def objetos_md(objs):
    return ', '.join('`' + o + '`' for o in objs)


cenas = dict(curso='olitef-explorador-fundamentos', versao=1, clipes=[])
for n, aula in AULAS.items():
    licao = curso['lessons'][n - 1]
    md = [f'# Aula {n} · {licao["title"]}', '',
          f'**Objetivo observável:** {aula["objetivo"]} · **BNCC:** {aula["bncc"].replace(" · ", ", ")} · **Faça você:** {aula["faca"]}', '',
          'A fala vem de `roteiros/curso.json` e não é reescrita aqui. Cada âncora é um trecho exato da fala; o tempo vem do áudio gerado. Texto na cena só em números, letras de loja e rótulos curtos (no mínimo 56 px, até seis palavras); a fala explica.', '']
    for chave, clipe in aula['clipes'].items():
        li, parte = partes[chave]
        assert li == n, chave
        linhas = clipe['linhas']
        for l in linhas:
            assert l['ancora'] in parte['script'], (chave, l['ancora'])
        seg = duracao(parte, linhas)
        pausas = [l['pausa'] for l in linhas if l['pausa']]
        md += [f'## Clipe {chave} · {parte["title"]}',
               f'Duração estimada: {seg} s (pela fala, com {sum(pausas)} s de pausas) · Elenco: ' + ', '.join(NOMES[e] for e in clipe['elenco']) + f' · Cenário: {CENARIOS[clipe["cenario"]]}', '',
               '| # | Âncora (fala exata) | Plano | Imagem e movimento | Atuação | Fica parado | Função |',
               '| --- | --- | --- | --- | --- | --- | --- |']
        for i, l in enumerate(linhas, 1):
            md.append(f'| {i} | “{l["ancora"]}” | {l["plano"]} | {l["imagem"]} | {l["atuacao"]} | {l["fica"]} | {l["funcao"]} |')
        md += linha_da_voz([dict(alvo=l['voz'] or 'zappy', pose='falando' if l['voz'] else l['zappy'], ancora=l['ancora']) for l in linhas if l['zappy'] or l['voz']])
        md += ['', f'**Pausas de participação:** {len(pausas)}, somando {sum(pausas)} s. Nelas a imagem fica parada, Helena fica em escuta com a boca em repouso e nada se revela antes do fim.',
               '', f'**Último quadro:** {clipe["termina"]}', '',
               '**Acervo usado:** elenco ' + ', '.join('`' + e + '`' for e in clipe['elenco']) + f'; cenário `{clipe["cenario"]}`; objetos {objetos_md(clipe["objetos"])}. O que ainda falta desenhar está no [README](README.md).', '']
        planos, eventos, ultimo = [], [], None
        for l in linhas:
            if (l['plano'], l['plano_alvo']) != ultimo:
                p = dict(ancora=l['ancora'], plano=l['plano'])
                if l['plano_alvo']:
                    p['alvo'] = l['plano_alvo']
                planos.append(p)
                ultimo = (l['plano'], l['plano_alvo'])
            if l['alvo'] != 'helena':
                eventos.append(dict(ancora=l['ancora'], alvo=l['alvo'], mecanismo=l['mecanismo'], detalhe=l['imagem'].replace('**', '')))
            if l['zappy']:
                eventos.append(dict(ancora=l['ancora'], alvo='zappy', pose=l['zappy'], **({'tom': l['tom']} if l.get('tom') else {})))
            if l['voz']:
                eventos.append(dict(ancora=l['ancora'], alvo=l['voz'], pose='falando', **({'tom': l['tom']} if l.get('tom') else {})))
            if l['pose']:
                e = dict(ancora=l['ancora'], alvo='helena', pose=l['pose'])
                if l['pausa']:
                    e['pausaS'] = l['pausa']
                eventos.append(e)
            elif l['pausa']:
                raise ValueError('pausa sem pose: ' + chave)
        cenas['clipes'].append(dict(clipe=chave, aula=n, duracaoEstimadaS=seg, elenco=clipe['elenco'], cenario=clipe['cenario'], objetos=clipe['objetos'], planos=planos, eventos=eventos, terminaEm=clipe['termina']))
    (SAIDA / f'aula-{n:02d}.storyboard.md').write_bytes(('\n'.join(md)).encode('utf-8'))
(SAIDA / 'cenas.json').write_bytes((json.dumps(cenas, ensure_ascii=False, indent=2) + '\n').encode('utf-8'))
# Um lote de voz por personagem que fala além da Helena (zappy_no_video.py).
for arquivo, texto in lotes(cenas['clipes']).items():
    (PASTA / 'vozes' / arquivo).write_bytes(texto.encode('utf-8'))
# O repositório formata JSON com o Biome; sem ele o cenas.json sai válido, só com outra quebra de linha.
RAIZ = SAIDA.parents[4]
biome = RAIZ / 'node_modules/.bin' / ('biome.exe' if sys.platform == 'win32' else 'biome')
if biome.exists():
    subprocess.run([str(biome), 'format', '--write', (SAIDA / 'cenas.json').relative_to(RAIZ).as_posix()], cwd=RAIZ, check=True, capture_output=True)
total = sum(c['duracaoEstimadaS'] for c in cenas['clipes'])
print(f"{len(cenas['clipes'])} clipes; duração total estimada {total} s.")
