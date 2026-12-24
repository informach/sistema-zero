"""Gera aula-NN.storyboard.md e cenas.json do Explorador a partir de um só conjunto de dados (AULAS, abaixo).

Uso, na raiz do repositório:
    python docs/aulas-interativas/explorador/educacao-financeira/producao-flat2d/gerar_storyboards.py

A fala vem de roteiros/curso.json; aqui ficam só a cena, a atuação, as pausas e o último quadro de cada clipe.
Cada âncora precisa existir literalmente na fala: o gerador recusa a âncora que não está lá. Depois de gerar,
rode conferir.py. O "Na tela" de roteiros/curso.json também sai daqui, então rode este gerador antes do
faisca_derivados.py.
"""
import json
import re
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
    'jornal-padaria': 'jornal da Vila, sorveteria e padaria',
    'rua-manha': 'rua da Vila de manhã: padaria, oficina e calçada',
    'mesa-cofrinho': 'mesa com o cofrinho e o extrato',
    'caixas-calendario': 'mesa com as caixas A e B e a faixa de calendário',
    'quadra-bilhetes': 'quadra da Vila e mesa com os três bilhetes',
    'mesa-cartoes': 'mesa com os cartões, a cesta e a seta',
    'casa-calendario': 'casa de Debinha e o calendário de dois meses',
    'rua-governo': 'rua da Vila com o prédio do governo',
    'cartoes-setas': 'mesa da casa com os dois cartões e as setas',
    'vitrine-banco': 'vitrine de um banco da Vila',
    'sorveteria': 'sorveteria da Vila e a bifurcação dos dois caminhos',
    'feira-bolsa': 'feira dos pedacinhos, painel fictício e placar',
    'computador-casa': 'mesa de casa com o computador desenhado',
    'mesa-fichas': 'mesa com as oito fichas',
}


# zappy: pose oficial do Zappy quando a âncora é a fala dele; voz: Dedé ou Debinha, quando a âncora é a fala deles;
# junto: na pausa de brincar, a pose que Dedé e Debinha fazem com a criança (STORYBOARD-EDISVG.md, Pausa de participação).
# As expressões e as poses de Dedé e Debinha saem do texto da atuação, entre crases.
# tom: direção de voz da lista da casa para a fala que não é alegre (objeção, desânimo, plano), em zappy_no_video.tom()
def L(ancora, plano, imagem, atuacao, fica, funcao, alvo, mecanismo, pose=None, pausa=None, plano_alvo=None, zappy=None, voz=None, tom=None, junto=None):
    return dict(ancora=ancora, plano=plano, imagem=imagem, atuacao=atuacao, fica=fica, funcao=funcao,
                alvo=alvo, mecanismo=mecanismo, pose=pose, pausa=pausa, plano_alvo=plano_alvo, zappy=zappy, voz=voz, tom=tom, junto=junto)


AULAS = {
1: dict(
    objetivo='Mostrar por que a troca direta trava, pagar com fichas e acompanhar o dinheiro que muda de conta no Pix.',
    bncc='EF02MA20 · EF03MA24 · EF02MA06',
    faca='Como no vídeo: pagar o livro com três das cinco fichas. A novidade é decidir se ainda dá para levar o jogo de três fichas. Agora outro caso: passar o lanche por Pix e dizer quanto ficou na conta quando o celular desliga.',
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
            L('Será que essa troca vai dar certo?', 'conjunto', 'Uma seta de troca tracejada liga a bola ao livro. **Pausa de 3 s.**', 'Helena `escuta`, expressão `curiosa`; Debinha e Dedé se olham, expressão `duvida`', 'tudo', 'participação: prever', 'seta-troca', 'contorno progressivo', pose='escuta', pausa=3),
            L('Não deu, porque Dedé não quer o que Debinha tem', 'conjunto', 'A metade da seta que chega a Dedé se apaga; o balão de Dedé continua mostrando o jogo de cartas.', 'Dedé balança a cabeça, expressão `duvida`; Helena `pensar`', 'bola e livro', 'a troca trava', 'seta-troca', 'troca de estado', pose='pensar'),
            L('É aí que o dinheiro ajuda', 'médio', 'Helena em plano médio; ao lado dela, uma ficha grande, amarela com estrela, a mesma do Faça você.', 'Helena `apresentar` a ficha', 'ficha', 'nomear a ideia', 'ficha', 'aparecer', pose='apresentar'),
            L('Aqui cada ficha vale um real de brincadeira', 'conjunto', 'Corte para a livraria: o livro na prateleira com três contornos de ficha ao lado e três lugares vazios no tampo do balcão; o livreiro, figurante, atrás do balcão.', 'Helena sai do quadro; Debinha chega ao balcão com a carteira aberta', 'livraria', 'mostrar o preço', 'balcao-lugares', 'aparecer'),
            L('Debinha tem cinco fichas', 'detalhe', 'Carteira aproximada com cinco fichas em fila.', 'sem personagem no quadro', 'fichas', 'localizar', 'carteira', 'aparecer', plano_alvo='carteira'),
            L('Ela entrega uma, duas, três para a livraria', 'conjunto', 'Uma ficha por número falado sai da carteira e encaixa num lugar do balcão, com som curto de encaixe; depois o livro desce para a mão de Debinha.', 'Debinha estende a mão; no fim, `comemorar` curto', 'livro e fichas da carteira', 'pagar', 'ficha', 'mover'),
            L('Mostre nos dedos.', 'detalhe', 'Carteira com as fichas que sobraram, meio cobertas pela aba; as três do balcão continuam no canto. **Pausa de 4 s.**', 'Helena `escuta`, expressão `curiosa`; Debinha e Dedé pensam junto, de mãos fechadas na frente: os dedos só abrem na resposta', 'tudo', 'brincar: contar nos dedos', 'carteira', 'lugar vazio pulsando', pose='escuta', pausa=4, plano_alvo='carteira', junto='pensar'),
            L('Duas!', 'detalhe', 'As duas fichas da carteira acendem, uma por vez.', 'Helena `contar-dedos`, expressão `satisfeita`; Debinha `contar-dedos`', 'balcão', 'conferir', 'ficha', 'contar', pose='contar-dedos', plano_alvo='carteira'),
            L('As fichas gastas mudaram de dono', 'conjunto', 'O plano abre: as três fichas ficam com o livreiro, e as duas, na carteira de Debinha, que segura o livro.', 'Debinha `comemorar`, expressão `satisfeita`; Helena `apresentar`', 'fichas', 'guardar a ideia', 'ficha', 'comparar lado a lado', pose='apresentar'),
        ],
        termina='As três fichas com o livreiro, o livro na mão de Debinha e as duas fichas à vista na carteira.'),
    K + 'a01-p02': dict(
        elenco=['helena', 'debinha-crianca'], cenario='contas-pix',
        objetos=['maquininha', 'celular', 'meme-notas-asas', 'caixa-conta', 'seta-pix', 'ficha', 'predio-banco', 'figurante-avo'],
        linhas=[
            L('Quando a gente paga com fichas', 'médio', 'As fichas da parte anterior passam da mão de Debinha para o balcão, num quadro pequeno ao lado de Helena.', 'Helena `apresentar`, expressão `satisfeita`', 'fundo', 'retomar a parte 1', 'ficha', 'mover', pose='apresentar'),
            L('quando um adulto paga com Pix, pelo celular', 'próximo', 'Inserto desenhado: a mão da avó segura um celular com a tela de Pix, sem marca, banco, nome nem número de verdade.', 'Helena `apontar-d`, expressão `curiosa`', 'fundo', 'situação do dia a dia', 'celular', 'aparecer', pose='apontar-d', plano_alvo='celular'),
            L('Será que ele sumiu?', 'médio', 'O celular parado, com um lugar vazio de ficha pulsando ao lado. **Pausa de 3 s.**', 'Helena `escuta`, expressão `duvida`', 'tudo', 'participação: prever', 'celular', 'lugar vazio pulsando', pose='escuta', pausa=3),
            L('Não sumiu!', 'médio', 'Meme vetorial de 2 s: notas com asinhas saem voando do celular e um risco cruza o desenho.', 'Helena balança a cabeça, expressão `satisfeita`', 'inserto', 'surpresa', 'meme-notas-asas', 'troca de estado', pose='apresentar'),
            L('Ele mudou de lugar', 'comparação', 'Duas caixas de conta, uma de cada lado, ligadas por uma seta desenhada por contorno progressivo.', 'Helena `apontar-d` para a seta', 'caixas', 'nomear a ideia', 'seta-pix', 'contorno progressivo', pose='apontar-d'),
            L('Olha a conta de brincadeira da família de Debinha', 'comparação', 'A caixa da esquerda vira a conta da família, com dez fichas em duas fileiras de cinco; a da direita, a conta da lanchonete, vazia. Debinha e a avó, figurante de corpo inteiro, ficam embaixo da conta da família.', 'Helena sai do quadro; Debinha `apontar-e` para a conta da família', 'conta da lanchonete', 'localizar', 'caixa-conta', 'aparecer'),
            L('uma, duas, três, quatro fichas saem da conta da família', 'comparação', 'Um número grande conta na tela, e uma ficha por número falado percorre a seta e acende ao chegar à conta da lanchonete. Origem e chegada sempre à vista; nada se duplica.', 'a avó segura o celular; Debinha `contar-dedos`, no ritmo da contagem', 'fichas que ficam', 'pagar por Pix', 'ficha', 'trajeto'),
            L('Quem guarda o registro dessas contas é o banco', 'conjunto', 'O prédio do banco aparece atrás das duas caixas, sem logotipo.', 'Helena volta, `apresentar`', 'contas', 'nomear quem guarda', 'predio-banco', 'aparecer', pose='apresentar'),
            L('O celular só levou a ordem', 'médio', 'O celular aparece pequeno, com uma setinha só até o banco; a avó cobre a tela com a mão ao digitar.', 'Helena `apontar-d` para o celular', 'contas', 'o celular não cria dinheiro', 'celular', 'troca de estado', pose='apontar-d'),
            L('Agora é a sua vez!', 'comparação', 'As dez fichas voltam à conta da família; a da lanchonete fica vazia, e um dedo desenhado mostra o toque numa ficha.', 'Helena `apresentar`, expressão `satisfeita`, olhando para a câmera', 'tudo', 'passar a vez', 'caixa-conta', 'troca de estado', pose='apresentar'),
        ],
        termina='As duas contas lado a lado, as dez fichas na conta da família e o toque numa ficha, sem número escrito.'),
    }),
2: dict(
    objetivo='Escolher pelo que protege agora e anotar o que entrou e o que saiu até reconhecer o saldo.',
    bncc='EF02MA20 · EF03MA06 · EF02MA06',
    faca='Como no vídeo: separar a capa e a bola entre o que protege da chuva e o que pode esperar. A novidade é escolher de novo no dia do treino, com a bola do time furada. Agora outro caso: passar o lanche e o suco para os gastos e decidir se o saldo paga um caderno de quatro fichas.',
    clipes={
    K + 'a02-p01': dict(
        elenco=['helena', 'debinha-crianca'], cenario='vitrine-chuva',
        objetos=['capa-chuva', 'bola', 'placa-desconto', 'retrato-quarto', 'gotas', 'sol', 'figurantes-turma'],
        linhas=[
            L('Está chovendo na Vila', 'conjunto', 'Rua com chuva; Debinha com um capuz improvisado diante da vitrine. Helena entra pela esquerda, de guarda-chuva.', 'Helena `apresentar`; Debinha olha o céu', 'rua', 'situar', 'cena', 'aparecer', pose='apresentar'),
            L('uma capa de chuva do tamanho dela e uma bola nova', 'próximo', 'Na vitrine, a capa e a bola lado a lado, do mesmo tamanho.', 'Helena sai do quadro', 'chuva', 'mostrar as opções', 'capa-chuva', 'comparar lado a lado', plano_alvo='vitrine'),
            L('uma placa piscando', 'próximo', 'A placa de desconto pisca uma única vez sobre a bola.', 'Debinha olha a bola, expressão `curiosa`', 'capa', 'a força do anúncio', 'placa-desconto', 'troca de estado', plano_alvo='vitrine'),
            L('Eu quero a bola nova!', 'próximo', 'Debinha fala, de olho na bola; a capa e a bola continuam lado a lado na vitrine.', 'Debinha fala, expressão `curiosa`', 'vitrine', 'mostrar o que ela quer', 'debinha-crianca', 'troca de estado', plano_alvo='vitrine', voz='debinha-crianca'),
            L('O que ajuda agora?', 'conjunto', 'Capa e bola paradas na vitrine, com o mesmo destaque. **Pausa de 3 s.**', 'Helena volta, `escuta`', 'tudo', 'participação: escolher', 'capa-chuva', 'lugar vazio pulsando', pose='escuta', pausa=3),
            L('A capa!', 'próximo', 'A capa ganha um contorno na vitrine.', 'Helena `apontar-d`, expressão `satisfeita`', 'bola', 'conferir', 'capa-chuva', 'contorno progressivo', pose='apontar-d', plano_alvo='vitrine'),
            L('Querer a bola é natural', 'médio', 'Helena em plano médio, sorrindo.', 'Helena `apresentar`, expressão `satisfeita`', 'vitrine ao fundo', 'acolher o desejo', 'helena', 'aparecer', pose='apresentar'),
            L('Mas Debinha já tem uma bola em casa', 'próximo', 'Um pequeno retrato da bola no quarto de Debinha abre no canto.', 'Helena `apontar-d` para o retrato', 'vitrine', 'informação nova', 'retrato-quarto', 'aparecer', pose='apontar-d'),
            L('é a capa que impede a roupa de molhar', 'conjunto', 'Debinha veste a capa e as gotas escorrem por ela.', 'Debinha `comemorar` curto, protegida', 'bola na vitrine', 'consequência', 'capa-chuva', 'troca de estado'),
            L('No outro dia, o sol apareceu', 'conjunto', 'Fusão para a mesma rua com sol: a turma, figurantes, de mochila; a capa pendurada num gancho.', 'Debinha `apresentar`, expressão `satisfeita`', 'rua', 'a situação muda', 'sol', 'troca de estado'),
            L('A capa ainda vem primeiro?', 'conjunto', 'A rua com sol e a capa pendurada, sem destaque. **Pausa de 3 s.**', 'Helena `escuta`, expressão `curiosa`; Debinha `pensar`', 'tudo', 'participação: escolher de novo', 'capa-chuva', 'lugar vazio pulsando', pose='escuta', pausa=3),
            L('Agora não!', 'conjunto', 'A capa fica no gancho; Debinha sai com a turma.', 'Debinha `comemorar`; Helena `apresentar`, expressão `descoberta`', 'rua', 'sintetizar', 'capa-chuva', 'troca de estado', pose='apresentar'),
        ],
        termina='Rua com sol, a capa no gancho e Debinha saindo com a turma.'),
    K + 'a02-p02': dict(
        elenco=['helena', 'dede-crianca', 'zappy'], cenario='folha-colunas',
        objetos=['ficha', 'carteira', 'folha-colunas', 'seta-entrou', 'seta-saiu', 'lanche', 'copo-suco', 'caderno'],
        linhas=[
            L('Dedé ganhou oito fichas da avó para o passeio', 'conjunto', 'Dedé à mesa com a carteira e oito fichas numa fileira. Helena entra pela esquerda.', 'Helena `apresentar`; Dedé `comemorar` curto', 'mesa', 'situar', 'cena', 'aparecer', pose='apresentar'),
            L('anotar tudo numa folha com duas colunas', 'superior', 'Vista de cima da folha: uma seta entrando no alto de uma coluna e uma seta saindo no alto da outra, sem palavras.', 'Helena sai do quadro', 'fichas', 'organizar', 'folha-colunas', 'aparecer', plano_alvo='folha'),
            L('o lanche custou três fichas', 'superior', 'Três fichas passam da carteira para a coluna do que saiu, uma por vez; o lanche aparece desenhado ao lado.', 'sem personagem no quadro', 'outras fichas', 'primeira saída', 'ficha', 'mover', plano_alvo='folha'),
            L('depois o suco custou mais duas', 'superior', 'Mais duas fichas passam para a mesma coluna, separadas das três por um pequeno espaço; o copo de suco aparece ao lado.', 'sem personagem no quadro', 'as três já movidas', 'segunda saída', 'ficha', 'mover', plano_alvo='folha'),
            L('Ih, as fichas sumiram!', 'superior', 'O Zappy pousa na beirada da folha, longe das colunas, e olha a carteira; as cinco fichas continuam à vista na coluna do que saiu.', 'Zappy fala, espantado; Helena, fora do quadro, de boca parada', 'fichas', 'engano comum do Zappy', 'zappy', 'mover', plano_alvo='folha', zappy='falando'),
            L('Quantas fichas saíram ao todo?', 'superior', 'As três e as duas na coluna do que saiu, separadas por um pequeno espaço. **Pausa de 4 s.**', 'Helena `escuta`, expressão `curiosa`', 'tudo', 'participação: juntar', 'folha-colunas', 'lugar vazio pulsando', pose='escuta', pausa=4, plano_alvo='folha'),
            L('Três do lanche e duas do suco: cinco!', 'superior', 'As três acendem, depois as duas, e as cinco ficam juntas.', 'Helena `contar-dedos`, expressão `satisfeita`', 'fichas da carteira', 'conferir', 'ficha', 'contar', pose='contar-dedos', plano_alvo='folha'),
            L('têm um nome: saldo', 'superior', 'Contorno nas fichas que ficaram na carteira, sem número.', 'Helena `apontar-d`, expressão `atencao`', 'colunas', 'nomear a ideia', 'carteira', 'contorno progressivo', pose='apontar-d', plano_alvo='folha'),
            L('Na volta, Dedé viu um caderno na vitrine', 'conjunto', 'O caderno aparece na vitrine, sem preço à vista; Dedé olha a carteira.', 'Dedé `pensar`, expressão `curiosa`', 'folha', 'para que serve o saldo', 'caderno', 'aparecer'),
            L('Agora é a sua vez!', 'superior', 'As oito fichas voltam à carteira; o lanche e o suco esperam na coluna do que saiu.', 'Helena `apresentar`, expressão `satisfeita`, olhando para a câmera', 'tudo', 'passar a vez', 'folha-colunas', 'troca de estado', pose='apresentar', plano_alvo='folha'),
        ],
        termina='As oito fichas de volta à carteira, o lanche e o suco desenhados na coluna do que saiu.'),
    }),
3: dict(
    objetivo='Comparar o preço com tudo junto e prever quando uma meta de poupança fica pronta.',
    bncc='EF03MA24 · EF02MA06 · EF02MA18',
    faca='Como no vídeo: abrir preço, entrega e total da caixa de suco e escolher onde se gasta menos. A novidade é a entrega de A ficar grátis. Agora outro caso: avançar as semanas do cofrinho até a meta e prever o que muda se uma semana ficar sem depósito.',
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
            L('tem mais um número embaixo do preço', 'detalhe', 'Aproximar a etiqueta da loja A: embaixo, um caminhãozinho de entrega com 6.', 'Helena `surpresa` e depois `apontar-d`', 'loja B', 'surpresa', 'caminhao-entrega', 'aparecer', pose='apontar-d', plano_alvo='etiqueta da loja A'),
            L('a loja B entrega sem cobrar nada', 'detalhe', 'O caminhãozinho da loja B com 0.', 'sem gesto novo', 'loja A', 'comparar', 'caminhao-entrega', 'aparecer', plano_alvo='etiqueta da loja B'),
            L('Vamos juntar na loja A', 'comparação', 'Quadro com preço, entrega e total, uma coluna por vez. Na contagem a partir do dez, o número falado aparece grande e uma ficha acende a cada um, até dezesseis.', 'Helena `contar-dedos`, expressão `atencao`; Debinha `contar-dedos`, no ritmo da contagem', 'linha da loja B', 'juntar', 'quadro-tres-colunas', 'contar', pose='contar-dedos'),
            L('qual loja custa menos?', 'comparação', 'Totais 16 e 14 lado a lado, na mesma escala. **Pausa de 3 s.**', 'Helena `escuta`', 'tudo', 'participação: escolher', 'quadro-tres-colunas', 'lugar vazio pulsando', pose='escuta', pausa=3),
            L('A loja B!', 'comparação', 'Contorno no total da loja B.', 'Helena `apresentar`, expressão `satisfeita`', 'linha A', 'conferir', 'quadro-tres-colunas', 'contorno progressivo', pose='apresentar'),
            L('Antes de escolher, olhe sempre o preço com tudo junto', 'conjunto', 'Volta às duas vitrines com as etiquetas e os caminhõezinhos, com o total de cada uma.', 'Helena `apresentar`, expressão `satisfeita`', 'tudo', 'guardar a ideia', 'cena', 'troca de estado', pose='apresentar'),
        ],
        termina='As duas vitrines com preço, entrega e total à vista.'),
    K + 'a03-p02': dict(
        elenco=['helena', 'dede-crianca'], cenario='estante-cofrinho',
        objetos=['livro-dinossauro', 'cofrinho-seis-lugares', 'ficha', 'calendario-semanas', 'balao-pensamento'],
        linhas=[
            L('Dedé quer um livro de dinossauros', 'conjunto', 'Dedé diante da estante; o livro com seis contornos de ficha ao lado. Helena entra pela esquerda.', 'Helena `apresentar`; Dedé `apontar-d` para o livro', 'estante', 'situar', 'cena', 'aparecer', pose='apresentar'),
            L('Olha o cofrinho com seis lugares', 'próximo', 'Cofrinho transparente visto de frente, seis lugares em fila, dois com ficha.', 'Helena sai do quadro', 'livro', 'localizar', 'cofrinho-seis-lugares', 'aparecer', plano_alvo='cofrinho'),
            L('Mostre nos dedos.', 'próximo', 'Os lugares vazios pulsam devagar, todos juntos. **Pausa de 4 s.**', 'Helena `escuta`, expressão `curiosa`; quem está na cena pensa junto, de mãos fechadas na frente: os dedos só abrem na resposta', 'tudo', 'brincar: contar nos dedos', 'cofrinho-seis-lugares', 'lugar vazio pulsando', pose='escuta', pausa=4, plano_alvo='cofrinho', junto='pensar'),
            L('Faltam quatro, os quatro lugares vazios', 'próximo', 'Os quatro lugares vazios acendem, um por vez.', 'Helena `contar-dedos`', 'fichas guardadas', 'conferir', 'cofrinho-seis-lugares', 'contar', pose='contar-dedos', plano_alvo='cofrinho'),
            L('Toda semana eu vou guardar mais duas fichas!', 'conjunto', 'Dedé fala, com duas fichas na mão; uma faixa de calendário com hoje, primeira semana e segunda semana aparece embaixo do cofrinho.', 'Dedé fala e mostra duas fichas na mão', 'cofrinho', 'o plano', 'calendario-semanas', 'aparecer', voz='dede-crianca', tom='[confident, clear, unhurried voice]'),
            L('O dinheiro que a gente coloca para juntar se chama depósito', 'médio', 'Helena ao lado do cofrinho.', 'Helena `apresentar`', 'cofrinho e calendário', 'nomear a ideia', 'helena', 'aparecer', pose='apresentar'),
            L('Na primeira semana, mais dois lugares se enchem', 'próximo', 'Duas fichas entram juntas pela fenda e ocupam o terceiro e o quarto lugares; a primeira semana ganha um traço.', 'Dedé solta as fichas', 'calendário', 'primeiro depósito', 'ficha', 'mover', plano_alvo='cofrinho'),
            L('Com o plano, dá para descobrir o dia do livro', 'conjunto', 'A faixa do calendário inteira, com o livro numa nuvem de pensamento sobre Dedé.', 'Dedé `pensar`, expressão `curiosa`; Helena `apontar-d`, expressão `atencao`', 'cofrinho', 'para que serve o plano', 'calendario-semanas', 'aparecer', pose='apontar-d'),
            L('Agora é a sua vez!', 'conjunto', 'O cofrinho volta a ter dois lugares cheios, e o calendário volta para hoje, com a seta de avançar.', 'Helena `apresentar`, expressão `satisfeita`, olhando para a câmera', 'tudo', 'passar a vez', 'calendario-semanas', 'troca de estado', pose='apresentar'),
        ],
        termina='Cofrinho com dois lugares cheios e o calendário em hoje, com a seta de avançar; nenhuma semana marcada.'),
    }),
4: dict(
    objetivo='Repartir em duas partes iguais, ver que a metade depende do todo e separar o desconto do preço a pagar.',
    bncc='EF02MA08 · EF03MA24',
    faca='Como no vídeo: dividir oito fichas em duas metades. A novidade é manter as metades quando chegam mais duas. Agora outro caso: tirar do preço de dez fichas só o desconto e dizer quanto se paga com metade de desconto.',
    clipes={
    K + 'a04-p01': dict(
        elenco=['helena', 'debinha-crianca', 'dede-crianca', 'zappy'], cenario='mesa-gincana',
        objetos=['ficha', 'cartao-azul-circulo', 'cartao-verde-triangulo'],
        linhas=[
            L('Debinha e Dedé vão dividir oito fichas da gincana da Vila', 'conjunto', 'Mesa da gincana: oito fichas em fila no meio; à esquerda o cartão azul com um círculo, à direita o cartão verde com um triângulo. Debinha de um lado, Dedé do outro, os dois de colete de gincana.', 'Helena `apresentar`; Debinha e Dedé `curiosa`', 'mesa', 'situar', 'cena', 'aparecer', pose='apresentar'),
            L('Como dá para dividir sem errar?', 'superior', 'Fichas paradas no meio da mesa. **Pausa de 3 s.**', 'Helena `escuta`', 'tudo', 'participação: propor', 'ficha', 'lugar vazio pulsando', pose='escuta', pausa=3, plano_alvo='mesa'),
            L('Um jeito bom é dar uma ficha para cada lado', 'superior', 'As fichas vão uma para cada lado, alternando; as de lados opostos ficam alinhadas em pares.', 'Helena sai do quadro', 'cartões', 'repartir', 'ficha', 'separar e juntar', plano_alvo='mesa'),
            L('Pronto, quatro de cada lado', 'superior', 'Cada grupo acende ficha por ficha.', 'sem personagem no quadro', 'pares', 'conferir', 'ficha', 'contar', plano_alvo='mesa'),
            L('cada parte é a metade', 'superior', 'Um contorno envolve um dos grupos.', 'Helena volta, `apontar-d`', 'outro grupo', 'nomear a ideia', 'ficha', 'contorno progressivo', pose='apontar-d', plano_alvo='mesa'),
            L('Então a metade é sempre quatro?', 'superior', 'O Zappy pousa na beirada da mesa, longe dos grupos, e fala; os dois grupos de quatro continuam parados.', 'Zappy fala, curioso; Helena, de boca parada', 'grupos', 'a pergunta do Zappy', 'zappy', 'mover', plano_alvo='mesa', zappy='falando'),
            L('depende de quantas fichas tem no todo', 'superior', 'Um contorno envolve os dois grupos juntos, o todo.', 'Helena `pensar`, expressão `atencao`', 'grupos', 'o todo decide', 'ficha', 'contorno progressivo', pose='pensar', plano_alvo='mesa'),
            L('Olha esta outra mesa, com seis fichas', 'superior', 'Corte para outra mesa: seis fichas em fila no meio e os dois cartões, azul com círculo e verde com triângulo.', 'Dedé `apresentar`; Debinha `apontar-d`', 'cartões', 'outro todo', 'ficha', 'aparecer', plano_alvo='mesa'),
            L('Mostre nos dedos.', 'superior', 'As seis fichas em fila, sem se separar. **Pausa de 4 s.**', 'Helena `escuta`, expressão `curiosa`; Debinha e Dedé pensam junto, de mãos fechadas na frente: os dedos só abrem na resposta', 'tudo', 'brincar: mostrar a metade nos dedos', 'ficha', 'lugar vazio pulsando', pose='escuta', pausa=4, plano_alvo='mesa', junto='pensar'),
            L('Três para cada lado', 'superior', 'As fichas vão uma para cada lado, e cada grupo de três acende.', 'Helena `contar-dedos`, expressão `satisfeita`; Debinha e Dedé `comemorar`', 'cartões', 'conferir', 'ficha', 'separar e juntar', pose='contar-dedos', plano_alvo='mesa'),
        ],
        termina='A mesa das seis fichas com três de cada lado, cada grupo junto do seu cartão.'),
    K + 'a04-p02': dict(
        elenco=['helena', 'dede-crianca'], cenario='vitrine-brinquedos',
        objetos=['carrinho', 'ficha', 'cartaz-desconto', 'etiqueta', 'area-paga', 'area-desconto-tesoura'],
        linhas=[
            L('Repartir em duas partes iguais dá a metade', 'médio', 'Os dois grupos de três da parte anterior, num quadro pequeno.', 'Helena `apresentar`, expressão `satisfeita`', 'fundo', 'retomar a parte 1', 'ficha', 'aparecer', pose='apresentar'),
            L('Dedé quer um carrinho que custava dez fichas', 'conjunto', 'Dedé diante da vitrine; ao lado do carrinho, dez fichas em duas fileiras de cinco. Helena entra pela esquerda.', 'Helena `apresentar`; Dedé aponta o carrinho', 'vitrine', 'situar', 'cena', 'aparecer', pose='apresentar'),
            L('desconto!', 'próximo', 'O cartaz de desconto aparece uma vez, sem piscar sem parar.', 'Dedé `surpresa`', 'carrinho', 'anúncio', 'cartaz-desconto', 'aparecer', plano_alvo='vitrine'),
            L('Agora o carrinho custa oito', 'próximo', 'A etiqueta 10 ganha um risco e a etiqueta 8 aparece ao lado.', 'sem gesto novo', 'fichas', 'preço novo', 'etiqueta', 'troca de estado', plano_alvo='etiquetas'),
            L('Oba, o carrinho ficou mais barato!', 'conjunto', 'Dedé fala, encostado na vitrine; as etiquetas 10 e 8 continuam lado a lado.', 'Dedé fala, `comemorar` curto', 'fichas', 'mostrar o que ele sente', 'dede-crianca', 'troca de estado', voz='dede-crianca'),
            L('Quanto a loja tirou do preço?', 'conjunto', 'A etiqueta 10 riscada e a etiqueta 8, paradas. **Pausa de 3 s.**', 'Helena `escuta`, expressão `curiosa`; Dedé `pensar`', 'tudo', 'participação: estimar', 'etiqueta', 'lugar vazio pulsando', pose='escuta', pausa=3),
            L('Duas fichas!', 'superior', 'As dez fichas do preço de antes aparecem em duas fileiras de cinco.', 'Helena `contar-dedos`, expressão `satisfeita`', 'etiquetas', 'conferir', 'ficha', 'aparecer', pose='contar-dedos', plano_alvo='fichas'),
            L('A gente separa oito de um lado', 'superior', 'Oito fichas deslizam para a área do que Dedé paga, uma fileira por vez; as outras ficam na área do desconto, marcada por uma tesourinha.', 'Helena sai do quadro', 'etiquetas', 'separar', 'ficha', 'separar e juntar', plano_alvo='fichas'),
            L('um é o que você paga, e o outro é o que sai do preço', 'superior', 'A área do que se paga acende, depois a área do desconto.', 'Helena volta, `apontar-e` e depois `apontar-d`', 'fichas', 'nomear os dois grupos', 'area-desconto-tesoura', 'comparar lado a lado', pose='apontar-d', plano_alvo='fichas'),
            L('Agora é a sua vez!', 'conjunto', 'As dez fichas voltam a ficar juntas, com as duas áreas vazias ao lado do carrinho.', 'Helena `apresentar`, expressão `satisfeita`, olhando para a câmera', 'tudo', 'passar a vez', 'ficha', 'troca de estado', pose='apresentar'),
        ],
        termina='Dez fichas juntas ao lado do carrinho, com as duas áreas vazias.'),
    }),
5: dict(
    objetivo='Separar o emprestado do juro de cada rodada e comparar uma trilha que soma sempre o mesmo com outra que dobra.',
    bncc='EF02MA10 · EF03MA10 · EF03MA07',
    faca='Como no vídeo: avançar duas rodadas do empréstimo e achar só o que foi acrescentado. A novidade é prever a rodada seguinte. Agora outro caso: avançar as duas trilhas, achar quando elas se separam e dizer quantas entram na próxima rodada da trilha que dobra.',
    clipes={
    K + 'a05-p01': dict(
        elenco=['helena', 'dede-crianca', 'zappy'], cenario='banco-brincadeira',
        objetos=['ficha-azul', 'ficha-dourada', 'quadro-rodadas', 'figurante-caixa-banco'],
        linhas=[
            L('Às vezes, quem empresta uma coisa', 'médio', 'Helena em plano médio; ao fundo, a praça.', 'Helena `apresentar`, expressão `curiosa`', 'praça', 'situação conhecida', 'helena', 'aparecer', pose='apresentar'),
            L('Dedé pegou dez fichas emprestadas', 'conjunto', 'Balcão do banco de brincadeira: dez fichas azuis em duas fileiras passam para a mão de Dedé; a atendente, figurante, sorri atrás do balcão.', 'Helena sai do quadro; Dedé recebe as fichas', 'balcão', 'situar', 'ficha-azul', 'mover'),
            L('Ué, por que devolver mais do que pegou?', 'conjunto', 'O Zappy pousa no balcão, longe das fichas, e fala; as dez fichas azuis continuam na mão de Dedé.', 'Zappy fala, curioso; Helena, fora do quadro, de boca parada', 'fichas azuis', 'a pergunta do Zappy', 'zappy', 'mover', zappy='falando'),
            L('Essa ficha a mais se chama juro', 'próximo', 'Uma ficha dourada aparece ao lado das dez, com contorno.', 'Helena volta, `apontar-d`', 'fichas azuis', 'nomear a ideia', 'ficha-dourada', 'aparecer', pose='apontar-d', plano_alvo='fichas'),
            L('depois da primeira rodada', 'comparação', 'Quadro com as colunas início, primeira e segunda rodada; na primeira, as dez azuis e uma dourada.', 'sem gesto novo', 'coluna início', 'primeira rodada', 'quadro-rodadas', 'aparecer'),
            L('Depois da segunda rodada', 'comparação', 'Entra mais uma dourada; as dez azuis não se movem.', 'Helena `apontar-d`, expressão `atencao`', 'fichas azuis', 'segunda rodada', 'ficha-dourada', 'mover', pose='apontar-d'),
            L('Mostre nos dedos.', 'comparação', 'As doze fichas à vista, as douradas sem contorno. **Pausa de 4 s.**', 'Helena `escuta`, expressão `curiosa`; quem está na cena pensa junto, de mãos fechadas na frente: os dedos só abrem na resposta', 'tudo', 'brincar: contar nos dedos', 'ficha-dourada', 'lugar vazio pulsando', pose='escuta', pausa=4, junto='pensar'),
            L('São duas, uma de cada rodada', 'comparação', 'As duas douradas acendem, uma por vez.', 'Helena `contar-dedos`', 'azuis', 'conferir', 'ficha-dourada', 'contar', pose='contar-dedos'),
            L('Quanto mais tempo passa', 'comparação', 'A faixa de rodadas continua para a direita, com setas de tempo, sem novas fichas.', 'Dedé `surpresa`; Helena `pensar`, expressão `atencao`', 'fichas', 'consequência', 'quadro-rodadas', 'contorno progressivo', pose='pensar'),
        ],
        termina='Quadro com início, primeira e segunda rodada preenchidas e as duas fichas douradas à vista.'),
    K + 'a05-p02': dict(
        elenco=['helena'], cenario='mesa-trilhas',
        objetos=['meme-bola-neve', 'trilha-quadrado', 'trilha-estrela', 'ficha', 'contorno-pontilhado', 'seta-avancar'],
        linhas=[
            L('No empréstimo de Dedé, entrava sempre uma ficha', 'médio', 'O quadro das rodadas aparece pequeno, com as duas fichas douradas.', 'Helena `apresentar`, expressão `satisfeita`', 'fundo', 'retomar a parte 1', 'ficha', 'aparecer', pose='apresentar'),
            L('A bola de neve que desce o morro', 'médio', 'Meme vetorial de 2 a 3 s: uma bola de neve rolando morro abaixo e crescendo.', 'Helena `surpresa`, expressão `descoberta`', 'fundo', 'analogia', 'meme-bola-neve', 'troca de estado', pose='surpresa'),
            L('imagine duas trilhas de fichas', 'superior', 'Duas trilhas horizontais, a de cima marcada com um quadrado e a de baixo com uma estrela, cada uma com duas fichas no início.', 'Helena sai do quadro', 'trilhas', 'situar', 'trilha-quadrado', 'aparecer', plano_alvo='trilhas'),
            L('entram sempre mais duas por rodada', 'superior', 'Duas fichas entram na trilha de cima.', 'sem personagem no quadro', 'trilha de baixo', 'regra que soma', 'trilha-quadrado', 'mover', plano_alvo='trilhas'),
            L('entra um grupo igual ao que já está lá', 'superior', 'Um contorno pontilhado do mesmo tamanho aparece ao lado do grupo de baixo, ainda vazio.', 'sem personagem no quadro', 'trilha de cima', 'regra que dobra', 'trilha-estrela', 'contorno progressivo', plano_alvo='trilhas'),
            L('Na primeira rodada, quantas fichas entram embaixo?', 'superior', 'As duas fichas da trilha da estrela, e um espaço vazio ao lado. **Pausa de 3 s.**', 'Helena `escuta`, expressão `curiosa`', 'tudo', 'participação: prever', 'trilha-estrela', 'lugar vazio pulsando', pose='escuta', pausa=3, plano_alvo='trilhas'),
            L('Duas, porque havia duas', 'superior', 'O grupo é copiado por um contorno pontilhado, e o contorno vira ficha; as duas trilhas ficam com quatro, alinhadas por pares.', 'Helena `contar-dedos`, expressão `satisfeita`', 'trilha de cima', 'conferir', 'trilha-estrela', 'copiar', pose='contar-dedos', plano_alvo='trilhas'),
            L('Uma dívida deixada para depois também pode crescer assim', 'médio', 'A bola de neve volta pequena no canto por um instante.', 'Helena `pensar`, expressão `atencao`', 'trilhas', 'ligar à vida', 'meme-bola-neve', 'aparecer', pose='pensar'),
            L('Agora é a sua vez!', 'superior', 'As duas trilhas voltam ao começo, com duas fichas cada uma e a seta de avançar.', 'Helena `apresentar`, expressão `satisfeita`, olhando para a câmera', 'tudo', 'passar a vez', 'trilha-estrela', 'troca de estado', pose='apresentar', plano_alvo='trilhas'),
        ],
        termina='As duas trilhas no começo, com duas fichas cada uma e a seta de avançar.'),
    }),
6: dict(
    objetivo='Juntar parcelas e comparar com o preço para pagar hoje, e ver que o mesmo dinheiro compra menos quando o preço sobe.',
    bncc='EF03MA07 · EF03MA24 · EF02MA06',
    faca='Como no vídeo: passar as três parcelas e achar o total. A novidade é dizer quanto sai a mais. Agora outro caso: virar o dia na barraca e decidir se o preço de uma fruta basta para falar da feira inteira.',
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
            L('Vamos juntar as parcelas no calendário', 'comparação', 'Cada semana se enche com três fichas quando é falada; um total corre embaixo: 3, 6, 9.', 'Helena `contar-dedos`, expressão `atencao`; Debinha `contar-dedos`, no ritmo da contagem', 'fichas à vista', 'juntar', 'calendario-semanas', 'contar', pose='contar-dedos'),
            L('saem mais fichas do que pagando hoje', 'comparação', 'As seis fichas de hoje e as nove das parcelas lado a lado, na mesma escala.', 'Helena `apontar-d`, expressão `atencao`', 'calendário', 'comparar', 'ficha', 'comparar lado a lado', pose='apontar-d'),
            L('Debinha leva a bicicleta hoje', 'conjunto', 'Debinha sai com a bicicleta; as duas semanas seguintes do calendário continuam com os lugares marcados.', 'Debinha `comemorar` curto; Helena `pensar`', 'calendário', 'compromisso', 'calendario-semanas', 'troca de estado', pose='pensar'),
            L('Parcela é um compromisso', 'conjunto', 'As semanas do calendário ganham um laço que as liga à loja.', 'Helena `apresentar`, expressão `atencao`', 'bicicleta', 'nomear a ideia', 'calendario-semanas', 'contorno progressivo', pose='apresentar'),
        ],
        termina='Debinha com a bicicleta e as semanas do calendário ligadas à loja por um laço.'),
    K + 'a06-p02': dict(
        elenco=['helena', 'dede-crianca', 'zappy'], cenario='feira-frutas',
        objetos=['ficha', 'maca', 'etiqueta', 'sacola', 'foto-moldura', 'calendario-folhas', 'interrogacao', 'figurantes-feira'],
        linhas=[
            L('Parcelas pequenas também somam', 'médio', 'O calendário das três parcelas aparece pequeno ao lado de Helena.', 'Helena `apresentar`, expressão `satisfeita`', 'fundo', 'retomar a parte 1', 'calendario-folhas', 'aparecer', pose='apresentar'),
            L('Dedé foi à feira com dez fichas', 'conjunto', 'Feira de rua: Dedé na barraca de frutas com dez fichas na mão; as maçãs com a etiqueta 2; a feirante, figurante, atrás da barraca. Helena entra pela esquerda.', 'Helena `apresentar`; Dedé de boné, com a sacola', 'feira', 'situar', 'cena', 'aparecer', pose='apresentar'),
            L('ele separa um par de fichas', 'próximo', 'As fichas se juntam em pares e cada par puxa uma maçã para a sacola, um par por número falado.', 'Helena sai do quadro', 'etiqueta', 'contar por pares', 'ficha', 'contar', plano_alvo='barraca'),
            L('Couberam cinco maçãs na sacola', 'próximo', 'A sacola com cinco maçãs vai para o canto esquerdo, numa moldura de foto.', 'Dedé `comemorar` curto', 'barraca', 'guardar a comparação', 'foto-moldura', 'copiar', plano_alvo='barraca'),
            L('Meses depois', 'conjunto', 'As folhas do calendário viram; a mesma barraca, agora com a etiqueta 5.', 'Dedé chega de casaco, com as mesmas dez fichas', 'foto', 'passa o tempo', 'calendario-folhas', 'troca de estado'),
            L('Mesmas dez fichas, mesmas cinco maçãs!', 'conjunto', 'O Zappy pousa no toldo da barraca, longe da etiqueta, e fala; a etiqueta 5 continua à vista.', 'Zappy fala, animado; Helena, de boca parada', 'foto', 'engano comum do Zappy', 'zappy', 'mover', zappy='falando'),
            L('Com dez fichas, quantas maçãs ele leva?', 'próximo', 'As dez fichas em fila e a etiqueta 5; a foto da sacola de antes no canto. **Pausa de 4 s.**', 'Helena `escuta`, expressão `curiosa`; Dedé `pensar`', 'tudo', 'participação: prever', 'ficha', 'lugar vazio pulsando', pose='escuta', pausa=4, plano_alvo='barraca'),
            L('Só duas!', 'próximo', 'As dez fichas formam dois grupos de cinco e cada grupo puxa uma maçã; a sacola de hoje fica ao lado da foto.', 'Dedé `surpresa`, expressão `descoberta`', 'foto', 'conferir', 'ficha', 'separar e juntar', plano_alvo='barraca'),
            L('O dinheiro é o mesmo, mas comprou menos', 'comparação', 'As duas sacolas lado a lado, na mesma escala.', 'Helena `apresentar`, expressão `atencao`', 'tudo', 'sintetizar', 'sacola', 'comparar lado a lado', pose='apresentar'),
            L('isso tem um nome: inflação', 'conjunto', 'O quadro abre para a feira inteira, com várias barracas e etiquetas sem destaque.', 'Helena `apresentar` com os braços abertos', 'sacolas', 'nomear a ideia', 'figurantes-feira', 'aparecer', pose='apresentar'),
            L('Agora é a sua vez!', 'próximo', 'A barraca volta ao começo, com a etiqueta 2 e a seta de avançar para hoje.', 'Helena `apresentar`, expressão `satisfeita`, olhando para a câmera', 'tudo', 'passar a vez', 'etiqueta', 'troca de estado', pose='apresentar', plano_alvo='barraca'),
        ],
        termina='A barraca com a etiqueta 2, as dez fichas e a seta de avançar.'),
    }),
7: dict(
    objetivo='Achar numa notícia o que mudou e quem decidiu e separar o que foi feito hoje do que já existia.',
    bncc='EF03MA27 · EF35LP03 · EF02MA20',
    faca='Como no vídeo: abrir a notícia do sorvete e ver o que subiu. A novidade é dizer quem decidiu. Agora outro caso: separar o que a Vila fez hoje do que já existia e pensar no que esse quadro não conta.',
    clipes={
    K + 'a07-p01': dict(
        elenco=['helena', 'debinha-crianca', 'zappy'], cenario='jornal-padaria',
        objetos=['jornal-vila', 'lupa', 'etiqueta-sorvete', 'etiqueta-pao', 'caixa-fruta', 'figurantes-lojas'],
        linhas=[
            L('Chegou o jornal da Vila, com uma notícia', 'conjunto', 'Debinha abre o jornal da Vila no banco da praça; na página, só o desenho de um sorvete com uma seta para cima. Helena entra pela esquerda.', 'Helena `apresentar`, expressão `satisfeita`; Debinha segura o jornal, expressão `curiosa`', 'praça', 'situar', 'jornal-vila', 'aparecer', pose='apresentar'),
            L('Então tudo ficou mais caro?', 'médio', 'O Zappy pousa no canto do jornal, longe do desenho, e fala.', 'Zappy fala, curioso; Helena sorri, de boca parada', 'jornal', 'a pergunta do Zappy', 'zappy', 'mover', pose='repouso', zappy='falando'),
            L('Vamos procurar no desenho', 'próximo', 'Uma lupa passa pelo jornal e para sobre o sorvete.', 'Helena `apontar-d`, expressão `atencao`; Debinha `apontar-d`', 'página', 'como ler a notícia', 'lupa', 'mover', pose='apontar-d', plano_alvo='jornal'),
            L('Ontem o sorvete custava dois reais', 'comparação', 'A etiqueta do sorvete, ontem com 2 e hoje com 3, lado a lado.', 'Helena sai do quadro', 'jornal', 'o que mudou', 'etiqueta-sorvete', 'comparar lado a lado'),
            L('Agora olhe a padaria, no mesmo dia', 'comparação', 'Embaixo, a etiqueta do pão, 2 ontem e 2 hoje, na mesma posição.', 'sem personagem no quadro', 'etiqueta do sorvete', 'o que ficou igual', 'etiqueta-pao', 'comparar lado a lado'),
            L('O que subiu: o pão, o sorvete ou os dois?', 'comparação', 'As quatro etiquetas paradas, sem destaque. **Pausa de 3 s.**', 'Helena `escuta`, expressão `curiosa`; Debinha `pensar`', 'tudo', 'participação: escolher', 'etiqueta-pao', 'lugar vazio pulsando', pose='escuta', pausa=3),
            L('Só o sorvete!', 'comparação', 'Contorno na etiqueta 3 do sorvete.', 'Helena `apontar-e`, expressão `satisfeita`', 'etiqueta do pão', 'conferir', 'etiqueta-sorvete', 'contorno progressivo', pose='apontar-e'),
            L('cada loja escolhe o preço do que ela vende', 'conjunto', 'A sorveteria e a padaria lado a lado, cada dono, figurante, com a sua etiqueta na mão.', 'Helena `apresentar`, expressão `atencao`', 'rua', 'quem decide', 'figurantes-lojas', 'aparecer', pose='apresentar'),
            L('A fruta do sorvete ficou mais cara', 'conjunto', 'Uma caixa de fruta com a seta para cima entra na sorveteria; a padaria não muda.', 'sem gesto novo', 'padaria', 'o motivo', 'caixa-fruta', 'mover'),
            L('procure o que mudou e quem decidiu', 'conjunto', 'O jornal aberto e as duas lojas ao fundo.', 'Helena `apresentar`, expressão `satisfeita`; Debinha fecha o jornal', 'tudo', 'guardar a ideia', 'jornal-vila', 'troca de estado', pose='apresentar'),
        ],
        termina='O jornal aberto, a etiqueta 3 no sorvete e a etiqueta 2 no pão.'),
    K + 'a07-p02': dict(
        elenco=['helena', 'debinha-crianca', 'dede-crianca'], cenario='rua-manha',
        objetos=['jornal-vila', 'pao', 'bicicleta', 'bola', 'folha-calendario', 'cesta-do-dia', 'figurante-padeiro', 'figurante-mecanico', 'figurante-amigo'],
        linhas=[
            L('Uma notícia pode contar um preço', 'médio', 'O jornal da parte anterior, pequeno, com o sorvete na página.', 'Helena `apresentar`, expressão `satisfeita`', 'fundo', 'retomar a parte 1', 'jornal-vila', 'aparecer', pose='apresentar'),
            L('Hoje a Vila acordou cedo', 'conjunto', 'Rua da Vila de manhã com a padaria, a oficina e a calçada. Helena entra pela esquerda.', 'Helena `apresentar`', 'rua', 'situar', 'cena', 'aparecer', pose='apresentar'),
            L('A padaria fez pão quentinho', 'próximo', 'O pão sai do forno, com vapor.', 'Helena sai do quadro; o padeiro, figurante, tira a forma', 'rua', 'produzir um bem', 'pao', 'aparecer', plano_alvo='padaria'),
            L('a oficina consertou a bicicleta de Debinha', 'próximo', 'O mecânico, figurante de macacão, aperta a corrente e a bicicleta brilha uma vez.', 'Debinha espera ao lado, de capacete na mão', 'rua', 'produzir um serviço', 'bicicleta', 'troca de estado', plano_alvo='oficina'),
            L('Minha bicicleta ficou novinha!', 'próximo', 'Debinha fala e segura pelo guidão a bicicleta consertada.', 'Debinha fala, `comemorar` curto', 'rua', 'mostrar o que ela sente', 'debinha-crianca', 'troca de estado', plano_alvo='oficina', voz='debinha-crianca'),
            L('Dedé vendeu para um amigo a bola que ele já tinha', 'próximo', 'A bola passa da mão de Dedé para a do amigo, figurante.', 'Dedé `apresentar` a bola', 'rua', 'revenda', 'bola', 'mover', plano_alvo='calçada'),
            L('Qual dessas coisas já existia ontem?', 'comparação', 'As três cenas lado a lado, paradas. **Pausa de 3 s.**', 'Helena `escuta`, expressão `curiosa`; Debinha e Dedé `pensar`', 'tudo', 'participação: classificar', 'cena', 'lugar vazio pulsando', pose='escuta', pausa=3),
            L('A bola, porque ela foi feita muito antes', 'comparação', 'A folha do calendário volta a ontem e a bola aparece nela.', 'Helena `apontar-d`', 'pão e conserto', 'conferir', 'folha-calendario', 'troca de estado', pose='apontar-d'),
            L('O conserto é um serviço', 'comparação', 'O pão ganha o desenho de uma mão que pega; o conserto, o de uma ferramenta trabalhando.', 'Helena `apresentar`, expressão `atencao`', 'bola', 'distinguir', 'bicicleta', 'comparar lado a lado', pose='apresentar'),
            L('os adultos juntam as coisas e os serviços', 'comparação', 'O pão e o conserto entram numa cesta grande com o desenho do dia; a bola fica fora, na folha de ontem.', 'Helena `apontar-d`, expressão `atencao`', 'bola', 'juntar o que foi feito', 'cesta-do-dia', 'separar e juntar', pose='apontar-d'),
            L('Agora é a sua vez!', 'comparação', 'O pão, a bola e o conserto voltam a ficar soltos, com dois espaços vazios: o dia de hoje e a folha de ontem.', 'Helena `apresentar`, expressão `satisfeita`, olhando para a câmera', 'tudo', 'passar a vez', 'cena', 'troca de estado', pose='apresentar'),
        ],
        termina='O pão, a bola e o conserto soltos, com dois espaços vazios: o dia de hoje e a folha de ontem.'),
    }),
8: dict(
    objetivo='Dizer de onde veio o aumento do dinheiro guardado e escolher a caixa pelo dia em que o dinheiro vai ser usado.',
    bncc='EF02MA06 · EF02MA18 · EF03MA22',
    faca='Como no vídeo: separar das cinco fichas só o depósito novo. A novidade é dizer de onde vem o próximo aumento. Agora outro caso: avançar o calendário, achar a caixa que serve amanhã e quais servem no dia cinco.',
    clipes={
    K + 'a08-p01': dict(
        elenco=['helena', 'debinha-crianca'], cenario='mesa-cofrinho',
        objetos=['cofrinho', 'ficha', 'meme-cofrinho-cartola', 'extrato-tres-linhas'],
        linhas=[
            L('Debinha abre o cofrinho e encontra três fichas', 'conjunto', 'Mesa do quarto: o cofrinho aberto com três fichas; Debinha segura duas na mão. Helena entra pela esquerda.', 'Helena `apresentar`; Debinha de roupa de casa, `curiosa`', 'mesa', 'situar', 'cena', 'aparecer', pose='apresentar'),
            L('coloca lá dentro e fecha a tampa', 'próximo', 'As duas fichas entram pela fenda, com origem e chegada à vista, e a tampa fecha.', 'Helena sai do quadro', 'cofrinho', 'depositar', 'ficha', 'mover', plano_alvo='cofrinho'),
            L('Mostre nos dedos.', 'próximo', 'Cofrinho fechado. **Pausa de 4 s.**', 'Helena `escuta`, expressão `curiosa`; quem está na cena pensa junto, de mãos fechadas na frente: os dedos só abrem na resposta', 'tudo', 'brincar: contar nos dedos', 'cofrinho', 'lugar vazio pulsando', pose='escuta', pausa=4, plano_alvo='cofrinho', junto='pensar'),
            L('Cinco!', 'próximo', 'A tampa abre e as fichas acendem uma por número, as três de antes num grupo e as duas novas noutro.', 'Debinha `comemorar` curto', 'grupos', 'conferir', 'ficha', 'contar', plano_alvo='cofrinho'),
            L('O cofrinho não fabrica fichas', 'médio', 'Meme vetorial de 2 s: o cofrinho com chapéu de mágico e um X por cima.', 'Helena `pensar` e depois `apresentar`', 'fichas', 'surpresa', 'meme-cofrinho-cartola', 'troca de estado', pose='apresentar'),
            L('Num banco, às vezes o dinheiro guardado ganha um pouquinho a mais', 'comparação', 'Um extrato desenhado com três linhas: o que tinha, depósito e rendimento, cada uma com um ícone.', 'Helena `apontar-d` para o extrato', 'cofrinho', 'nomear rendimento', 'extrato-tres-linhas', 'aparecer', pose='apontar-d'),
            L('a linha do rendimento fica vazia', 'comparação', 'A linha do rendimento fica vazia.', 'sem gesto novo', 'outras linhas', 'distinguir', 'extrato-tres-linhas', 'troca de estado'),
        ],
        termina='O cofrinho com as cinco fichas e o extrato com a linha do rendimento vazia.'),
    K + 'a08-p02': dict(
        elenco=['helena', 'dede-crianca'], cenario='caixas-calendario',
        objetos=['bilhete-passeio', 'caixa-a-aberta', 'caixa-b-cadeado', 'calendario-dias', 'ficha'],
        linhas=[
            L('Poupar é guardar para depois', 'médio', 'O cofrinho da parte anterior, pequeno, ao lado de uma folha de calendário.', 'Helena `apresentar`, expressão `satisfeita`', 'fundo', 'retomar a parte 1', 'calendario-dias', 'aparecer', pose='apresentar'),
            L('Dedé vai precisar de fichas amanhã', 'conjunto', 'Dedé com o bilhete do passeio, desenhado com um ônibus. Helena entra pela esquerda.', 'Helena `apresentar`; Dedé de mochila', 'mesa', 'situar', 'cena', 'aparecer', pose='apresentar'),
            L('Oba, amanhã tem passeio!', 'conjunto', 'Dedé fala e mostra o bilhete do passeio.', 'Dedé fala, `comemorar` curto', 'mesa', 'mostrar o que ele sente', 'dede-crianca', 'troca de estado', voz='dede-crianca'),
            L('Ele guardou fichas em duas caixas', 'comparação', 'Duas caixas iguais: a A com a tampa aberta e a letra A, a B com cadeado e a letra B.', 'Helena sai do quadro', 'bilhete', 'as opções', 'caixa-b-cadeado', 'comparar lado a lado'),
            L('hoje ainda é dia um', 'comparação', 'Faixa de calendário com hoje, amanhã e dia cinco; hoje destacado.', 'sem personagem no quadro', 'caixas', 'o tempo', 'calendario-dias', 'aparecer'),
            L('qual caixa ajuda Dedé?', 'comparação', 'O destaque passa para amanhã; as caixas paradas. **Pausa de 3 s.**', 'Helena `escuta`, expressão `curiosa`; Dedé `pensar`', 'tudo', 'participação: escolher', 'calendario-dias', 'troca de estado', pose='escuta', pausa=3),
            L('A caixa A, porque ela já abre', 'conjunto', 'Dedé tira fichas da caixa A.', 'Dedé `comemorar` curto', 'caixa B', 'conferir', 'caixa-a-aberta', 'mover'),
            L('As fichas da caixa B existem, mas ainda estão presas', 'próximo', 'As fichas aparecem por uma janelinha da caixa B, com o cadeado fechado.', 'Helena `apontar-d` para o cadeado', 'caixa A', 'distinguir', 'caixa-b-cadeado', 'aparecer', pose='apontar-d', plano_alvo='caixa B'),
            L('poder usar na hora em que precisa é outra', 'comparação', 'As duas caixas lado a lado, uma aberta e a outra com o cadeado.', 'Helena `apresentar`, expressão `atencao`', 'calendário', 'sintetizar', 'caixa-b-cadeado', 'comparar lado a lado', pose='apresentar'),
            L('vale pensar no dia em que você vai usar', 'comparação', 'O bilhete do passeio para sobre um dia do calendário e pisca uma vez.', 'Helena `apontar-d`, expressão `atencao`; Dedé `pensar`', 'caixas', 'guardar a ideia', 'bilhete-passeio', 'trajeto', pose='apontar-d'),
            L('Agora é a sua vez!', 'comparação', 'O calendário volta para hoje, com as duas caixas fechadas e a seta de avançar.', 'Helena `apresentar`, expressão `satisfeita`, olhando para a câmera', 'tudo', 'passar a vez', 'calendario-dias', 'troca de estado', pose='apresentar'),
        ],
        termina='O calendário em hoje, as duas caixas fechadas e a seta de avançar; nada é escolhido.'),
    }),
9: dict(
    objetivo='Ligar três bilhetes ao que já está decidido, ao que pode mudar ou aos dois juntos e separar números de preço dos de empréstimo.',
    bncc='EF03MA27 · EF02MA21 · EF02MA20',
    faca='Como no vídeo: ligar cada bilhete ao que já está decidido, ao que pode mudar ou aos dois juntos. A novidade é pensar se todo combinado é cumprido. Agora outro caso: separar os cartões de preço dos de empréstimo e achar onde procurar o preço da cesta.',
    clipes={
    K + 'a09-p01': dict(
        elenco=['helena', 'debinha-crianca'], cenario='quadra-bilhetes',
        objetos=['bola', 'bilhete', 'ficha', 'cadeado', 'ponteiro', 'figurantes-time', 'figurantes-adultos'],
        linhas=[
            L('O time da Vila pediu a bola de Debinha emprestada', 'conjunto', 'Quadra da Vila: o time, figurantes, recebe a bola de Debinha. Helena entra pela esquerda.', 'Helena `apresentar`, expressão `satisfeita`; Debinha `apresentar`, expressão `satisfeita`', 'quadra', 'situar', 'bola', 'mover', pose='apresentar'),
            L('Ela abriu três bilhetes', 'superior', 'Vista de cima da mesa: três bilhetes fechados; as mãos de Debinha abrem o primeiro.', 'Helena sai do quadro', 'mesa', 'as opções', 'bilhete', 'aparecer', plano_alvo='mesa'),
            L('No primeiro estão desenhadas três fichas', 'superior', 'O primeiro bilhete mostra três fichas.', 'sem personagem no quadro', 'outros bilhetes', 'número decidido', 'ficha', 'aparecer', plano_alvo='mesa'),
            L('como se tivesse um cadeado', 'superior', 'Um cadeado fecha ao lado das três fichas.', 'Helena `apontar-d`, expressão `atencao`', 'três fichas', 'imagem da ideia', 'cadeado', 'aparecer', pose='apontar-d', plano_alvo='mesa'),
            L('No segundo bilhete, é uma ficha para cada gol', 'superior', 'O segundo bilhete mostra uma bola no gol, uma seta e uma ficha.', 'sem gesto novo', 'primeiro bilhete', 'número que muda', 'bilhete', 'aparecer', plano_alvo='mesa'),
            L('quantas fichas Debinha ganha?', 'superior', 'Dois gols desenhados ao lado do segundo bilhete, com dois lugares vazios de ficha escondidos numa nuvem. **Pausa de 3 s.**', 'Helena `escuta`, expressão `curiosa`', 'tudo', 'participação: prever', 'ficha', 'lugar vazio pulsando', pose='escuta', pausa=3, plano_alvo='mesa'),
            L('Duas!', 'superior', 'Uma ficha aparece para cada gol, uma por vez.', 'Helena `contar-dedos`, expressão `satisfeita`; Debinha `comemorar`', 'bilhetes', 'conferir', 'ficha', 'contar', pose='contar-dedos', plano_alvo='mesa'),
            L('Esse número pode mudar, como um ponteiro', 'superior', 'Um ponteiro oscila ao lado do segundo bilhete.', 'Helena `pensar`, expressão `atencao`', 'primeiro bilhete', 'imagem da ideia', 'ponteiro', 'troca de estado', pose='pensar', plano_alvo='mesa'),
            L('duas fichas certas e mais uma por gol', 'superior', 'O terceiro bilhete mostra duas fichas com o cadeado e uma ficha com o ponteiro.', 'sem gesto novo', 'dois bilhetes', 'mistura', 'bilhete', 'aparecer', plano_alvo='mesa'),
            L('Os adultos também combinam assim', 'médio', 'Dois adultos, figurantes, apertam as mãos ao lado dos três bilhetes.', 'Helena `apresentar`, expressão `satisfeita`', 'bilhetes', 'ligar à vida', 'figurantes-adultos', 'aparecer', pose='apresentar'),
            L('também conhecer quem prometeu', 'conjunto', 'O time e Debinha com a bola, e os três bilhetes embaixo.', 'Debinha `pensar`; Helena `apontar-d`, expressão `atencao`', 'bilhetes', 'guardar a ideia', 'figurantes-time', 'aparecer', pose='apontar-d'),
        ],
        termina='Os três bilhetes abertos, com o cadeado, o ponteiro e os dois juntos, e o time ao fundo com a bola.'),
    K + 'a09-p02': dict(
        elenco=['helena', 'debinha-crianca'], cenario='mesa-cartoes',
        objetos=['jornal-vila', 'cartao-numero', 'meme-sopa-numeros', 'cesta-compras', 'seta-vai-e-volta', 'cadeado', 'ponteiro'],
        linhas=[
            L('Um combinado pode ter números que ficam', 'médio', 'O cadeado e o ponteiro da parte anterior, pequenos, ao lado de Helena.', 'Helena `apresentar`, expressão `satisfeita`', 'fundo', 'retomar a parte 1', 'cadeado', 'aparecer', pose='apresentar'),
            L('veio cheio de cartões com números', 'conjunto', 'Vários cartões com um desenho e um número saem do jornal, misturados. Debinha segura o jornal.', 'Debinha `surpresa`, expressão `descoberta`; Helena `apontar-d`', 'mesa', 'situar', 'cartao-numero', 'aparecer', pose='apontar-d'),
            L('Parece sopa de números!', 'médio', 'Meme vetorial de 2 s: os números dos cartões boiando numa tigela de sopa; Debinha fala, olhando a tigela.', 'Debinha fala; Helena sorri, de boca parada', 'cartões', 'humor', 'meme-sopa-numeros', 'troca de estado', voz='debinha-crianca'),
            L('Alguns contam preços', 'superior', 'Uma cesta de compras aparece num espaço vazio; uma maçã com etiqueta entra nela.', 'Helena sai do quadro', 'cartões', 'grupo dos preços', 'cesta-compras', 'aparecer', plano_alvo='mesa'),
            L('Outros contam um empréstimo', 'superior', 'Uma seta que vai e volta aparece no outro espaço, com fichas passando de uma mão para outra.', 'sem personagem no quadro', 'cesta', 'grupo do empréstimo', 'seta-vai-e-volta', 'trajeto', plano_alvo='mesa'),
            L('o leite custa quatro reais', 'superior', 'Um cartão com o leite e o número 4 vai para o meio da mesa.', 'sem personagem no quadro', 'cesta e seta', 'o caso', 'cartao-numero', 'mover', plano_alvo='mesa'),
            L('Ele vai para a cesta ou para a seta?', 'superior', 'O cartão do leite parado, à mesma distância da cesta e da seta. **Pausa de 3 s.**', 'Helena `escuta`, expressão `curiosa`; Debinha `pensar`', 'tudo', 'participação: escolher', 'cartao-numero', 'lugar vazio pulsando', pose='escuta', pausa=3, plano_alvo='mesa'),
            L('Para a cesta, porque conta um preço!', 'superior', 'O cartão do leite entra na cesta.', 'Helena `apontar-e`, expressão `satisfeita`; Debinha `comemorar`', 'seta', 'conferir', 'cartao-numero', 'mover', pose='apontar-e', plano_alvo='mesa'),
            L('Agora é a sua vez!', 'superior', 'Quatro cartões virados para baixo no meio da mesa, com a cesta e a seta dos lados.', 'Helena `apresentar`, expressão `satisfeita`, olhando para a câmera', 'tudo', 'passar a vez', 'cartao-numero', 'troca de estado', pose='apresentar', plano_alvo='mesa'),
        ],
        termina='A cesta de um lado, a seta do outro e quatro cartões virados no meio.'),
    }),
10: dict(
    objetivo='Separar quando dá para tirar o dinheiro da poupança e quando o rendimento chega, e seguir um empréstimo até o governo.',
    bncc='EF02MA18 · EF03MA22 · EF02MA20',
    faca='Como no vídeo: avançar o calendário da poupança até o aniversário e dizer o que se recebe no dia vinte. A novidade é decidir se guardar em casa também é poupar. Agora outro caso: levar cada plano para o combinado curto ou comprido e dizer quem recebeu o empréstimo.',
    clipes={
    K + 'a10-p01': dict(
        elenco=['helena', 'debinha-crianca', 'dede-crianca', 'zappy'], cenario='casa-calendario',
        objetos=['cofrinho', 'ficha', 'caderneta', 'calendario-dois-meses', 'bolo-aniversario', 'figurante-avo'],
        linhas=[
            L('Poupar é guardar uma parte para usar depois', 'conjunto', 'Em casa, Debinha coloca uma ficha no cofrinho. Helena entra pela esquerda.', 'Helena `apresentar`; Debinha de roupa de casa', 'casa', 'situar', 'cofrinho', 'aparecer', pose='apresentar'),
            L('Então poupar e poupança são a mesma coisa?', 'conjunto', 'O Zappy pousa perto do cofrinho, longe da mesa, e fala.', 'Zappy fala, curioso; Helena, de boca parada', 'cofrinho', 'a pergunta do Zappy', 'zappy', 'mover', zappy='falando'),
            L('Os nomes são parecidos', 'comparação', 'As palavras poupar e poupança lado a lado, com o cofrinho embaixo de uma e a caderneta embaixo da outra.', 'Helena `apresentar`', 'tudo', 'distinguir', 'caderneta', 'comparar lado a lado', pose='apresentar'),
            L('A poupança é um jeito de guardar dinheiro no banco', 'próximo', 'Um cartão do banco com o desenho de uma caderneta.', 'Helena `apontar-d`', 'cofrinho', 'outra coisa', 'caderneta', 'aparecer', pose='apontar-d', plano_alvo='cartão'),
            L('Olha a regra da poupança no calendário', 'comparação', 'Calendário de dois meses com o dia cinco marcado nos dois; Dedé e a avó, figurante, ao lado.', 'Helena sai do quadro', 'calendário', 'situar a regra', 'calendario-dois-meses', 'aparecer'),
            L('guardou dinheiro na poupança no dia cinco', 'comparação', 'Fichas entram na caderneta no primeiro dia cinco.', 'a avó entrega as fichas', 'mês seguinte', 'depósito', 'ficha', 'mover'),
            L('Esse dia se chama aniversário da poupança', 'comparação', 'Um pequeno bolo desenhado aparece no dia cinco do mês seguinte.', 'Dedé `surpresa` e sorri', 'calendário', 'nomear', 'bolo-aniversario', 'aparecer'),
            L('ela leva o rendimento desse mês?', 'comparação', 'O destaque do calendário para no dia vinte, e o bolo continua no dia cinco seguinte. **Pausa de 3 s.**', 'Helena `escuta`, expressão `curiosa`; Dedé `pensar`', 'tudo', 'participação: prever', 'calendario-dois-meses', 'troca de estado', pose='escuta', pausa=3),
            L('ela leva só o que guardou', 'comparação', 'As fichas saem da caderneta no dia vinte, e o bolo continua lá na frente, sem ganho.', 'Helena `apontar-d` para o bolo', 'bolo', 'consequência', 'ficha', 'mover', pose='apontar-d'),
            L('São duas perguntas diferentes', 'comparação', 'O calendário inteiro à vista, com uma mão aberta no dia vinte e o bolo no dia cinco seguinte.', 'Helena `contar-dedos`, um e dois, expressão `atencao`', 'tudo', 'guardar a ideia', 'calendario-dois-meses', 'comparar lado a lado', pose='contar-dedos'),
        ],
        termina='Calendário de dois meses com o depósito no dia cinco, a mão aberta no dia vinte e o bolo no aniversário.'),
    K + 'a10-p02': dict(
        elenco=['helena', 'debinha-crianca'], cenario='rua-governo',
        objetos=['escola', 'posto-saude', 'pracinha', 'predio-governo', 'cartao-titulo', 'seta-emprestimo', 'calendario-data', 'linhas-do-tempo', 'mala', 'ficha', 'figurante-avo'],
        linhas=[
            L('Guardar na poupança é um jeito', 'médio', 'O bolo do aniversário da poupança, pequeno, ao lado de Helena.', 'Helena `apresentar`, expressão `satisfeita`', 'fundo', 'retomar a parte 1', 'calendario-data', 'aparecer', pose='apresentar'),
            L('Pense na escola pública', 'conjunto', 'A escola, o posto de saúde e a pracinha aparecem um por vez numa rua da Vila.', 'Helena `apresentar`, expressão `curiosa`', 'rua', 'situação conhecida', 'cena', 'aparecer', pose='apresentar'),
            L('Quem cuida deles é o governo', 'conjunto', 'Um prédio com escadaria e colunas, sem bandeira, brasão ou texto, liga-se aos três por linhas finas.', 'Helena `apontar-d` para o prédio, expressão `atencao`', 'rua', 'quem cuida', 'predio-governo', 'contorno progressivo', pose='apontar-d'),
            L('As famílias podem emprestar para ele', 'próximo', 'A avó, figurante, segura as fichas e um cartão com a data; Debinha ao lado.', 'Helena sai do quadro', 'prédio', 'o combinado', 'cartao-titulo', 'aparecer', plano_alvo='cartão'),
            L('Siga a seta com o dedo, junto com a Debinha.', 'conjunto', 'Uma seta tracejada se desenha devagar da avó até o prédio, sem fichas. **Pausa de 4 s.**', 'Debinha segue a seta com o dedo no ar, no mesmo ritmo do desenho; Helena `escuta`, expressão `atencao`', 'tudo', 'brincar: seguir a seta', 'seta-emprestimo', 'contorno progressivo', pose='escuta', pausa=4, junto='apontar-d'),
            L('O dinheiro sai da família', 'conjunto', 'As fichas percorrem a seta e chegam ao prédio.', 'Debinha `apontar-d`', 'família e prédio', 'seguir o dinheiro', 'ficha', 'trajeto'),
            L('nessa data o dinheiro volta com um pouco a mais', 'comparação', 'Um calendário com uma data marcada e uma seta de volta tracejada, com uma ficha a mais.', 'Helena `apresentar`, expressão `atencao`', 'seta', 'a volta', 'calendario-data', 'aparecer', pose='apresentar'),
            L('Tem combinado curto, de um ano', 'comparação', 'Duas linhas do tempo: uma curta, com uma marca, e outra comprida, com dez.', 'Helena `apontar-d`, expressão `atencao`', 'prédio', 'prazos', 'linhas-do-tempo', 'comparar lado a lado', pose='apontar-d'),
            L('Para uma viagem no ano que vem, qual deles serve?', 'comparação', 'As duas linhas do tempo paradas e uma mala desenhada. **Pausa de 3 s.**', 'Helena `escuta`, expressão `curiosa`; Debinha `pensar`', 'tudo', 'participação: escolher', 'linhas-do-tempo', 'lugar vazio pulsando', pose='escuta', pausa=3),
            L('O curto!', 'comparação', 'A mala vai para o fim da linha curta.', 'Helena `apontar-e`, expressão `satisfeita`; Debinha `comemorar`', 'linha comprida', 'conferir', 'mala', 'mover', pose='apontar-e'),
            L('Agora é a sua vez!', 'conjunto', 'Os dois combinados soltos e, ao fundo, a seta da família até o prédio, sem destaque em ninguém.', 'Helena `apresentar`, expressão `satisfeita`, olhando para a câmera', 'tudo', 'passar a vez', 'linhas-do-tempo', 'troca de estado', pose='apresentar'),
        ],
        termina='Os dois combinados soltos, um curto e um comprido, e a seta da família até o prédio, sem destaque.'),
    }),
11: dict(
    objetivo='Seguir a seta até quem combinou devolver e reconhecer que uma proteção depende da regra.',
    bncc='EF02MA20 · EF03MA27 · EF15LP03',
    faca='Como no vídeo: separar o que é empréstimo do que é parte da empresa. A novidade é dizer quem devolve quando a avó empresta ao banco. Agora outro caso: separar os cartões com e sem o escudo e decidir se estar na mesma vitrine basta.',
    clipes={
    K + 'a11-p01': dict(
        elenco=['helena', 'debinha-crianca'], cenario='cartoes-setas',
        objetos=['cartao-emprestimo', 'cartao-pedacinho', 'forno', 'fabrica-bicicletas', 'seta-emprestimo', 'seta-volta', 'seta-valor', 'meme-pizza', 'ficha', 'figurante-avo'],
        linhas=[
            L('A avó de Debinha usou fichas de dois jeitos', 'conjunto', 'Mesa da casa: a avó, figurante, mostra dois cartões virados; Debinha se debruça na mesa. Helena entra pela esquerda.', 'Helena `apresentar`, expressão `satisfeita`; Debinha olha os cartões, expressão `curiosa`', 'mesa', 'situar', 'cena', 'aparecer', pose='apresentar'),
            L('ela emprestou dez fichas para a padaria comprar um forno', 'próximo', 'O primeiro cartão vira e mostra a padaria com um forno.', 'Helena sai do quadro', 'outro cartão', 'o empréstimo', 'cartao-emprestimo', 'troca de estado', plano_alvo='cartão'),
            L('Olha a seta', 'conjunto', 'Uma seta sai da mão da avó carregando fichas e chega à padaria.', 'Debinha acompanha com os olhos', 'cartão', 'seguir o dinheiro', 'seta-emprestimo', 'trajeto'),
            L('Quem combinou devolver?', 'conjunto', 'A avó de um lado e a padaria do outro, com o mesmo destaque. **Pausa de 3 s.**', 'Helena `escuta`, expressão `curiosa`; Debinha `pensar`', 'tudo', 'participação: escolher', 'seta-volta', 'lugar vazio pulsando', pose='escuta', pausa=3),
            L('A padaria! Foi ela que pegou emprestado', 'conjunto', 'Uma seta de volta tracejada sai da padaria em direção à avó.', 'Helena `apontar-d`, expressão `satisfeita`', 'seta de ida', 'conferir', 'seta-volta', 'contorno progressivo', pose='apontar-d'),
            L('O segundo jeito é diferente', 'próximo', 'O segundo cartão vira e mostra a fábrica de bicicletas.', 'Helena `apresentar`, expressão `curiosa`', 'primeiro cartão', 'o pedacinho', 'cartao-pedacinho', 'troca de estado', pose='apresentar', plano_alvo='cartão'),
            L('como uma pizza em fatias', 'médio', 'Meme vetorial de 2 s: a fábrica dividida em fatias, como uma pizza, e uma fatia saindo.', 'Helena `surpresa`, expressão `descoberta`', 'cartão', 'analogia', 'meme-pizza', 'troca de estado', pose='surpresa'),
            L('Aqui ninguém combinou devolver', 'conjunto', 'A avó segura a fatia; nenhuma seta de volta aparece.', 'Helena balança a cabeça, `pensar`, expressão `atencao`', 'fábrica', 'distinguir', 'fabrica-bicicletas', 'comparar lado a lado', pose='pensar'),
            L('esse pedacinho pode valer mais', 'comparação', 'A fatia com uma seta para cima e, depois, com uma seta para baixo.', 'sem gesto novo', 'cartões', 'consequência', 'seta-valor', 'troca de estado'),
            L('a diferença é esta', 'comparação', 'Os dois cartões lado a lado: um com a seta de volta, o outro com a fatia.', 'Helena `apresentar`, expressão `atencao`', 'tudo', 'sintetizar', 'cartao-emprestimo', 'comparar lado a lado', pose='apresentar'),
        ],
        termina='Os dois cartões lado a lado: a padaria com a seta de volta e a fábrica com a fatia.'),
    K + 'a11-p02': dict(
        elenco=['helena', 'debinha-crianca'], cenario='vitrine-banco',
        objetos=['cartao-emprestimo', 'predio-banco', 'seta-volta', 'ficha', 'escudo', 'capacete', 'joelheira', 'bicicleta', 'cartao-vitrine'],
        linhas=[
            L('No empréstimo, alguém precisa devolver', 'médio', 'O cartão da padaria com a seta de volta, pequeno, ao lado de Helena.', 'Helena `apresentar`, expressão `satisfeita`', 'fundo', 'retomar a parte 1', 'cartao-emprestimo', 'aparecer', pose='apresentar'),
            L('Mas o que acontece se um banco fechar e não conseguir devolver?', 'médio', 'Um banco desenhado, sem nome nem logotipo, com a porta fechada; a seta de volta se apaga. **Pausa de 3 s.**', 'Helena `escuta`, expressão `duvida`', 'tudo', 'participação: prever', 'seta-volta', 'troca de estado', pose='escuta', pausa=3),
            L('Ela funciona como um escudo', 'próximo', 'Um escudo grande desce e cobre as fichas guardadas; a seta de volta reaparece, saindo dele.', 'Helena `apontar-d`, expressão `satisfeita`', 'fundo', 'a proteção', 'escudo', 'aparecer', pose='apontar-d', plano_alvo='fichas'),
            L('esse escudo não protege tudo', 'próximo', 'O escudo encolhe até o tamanho das fichas guardadas.', 'Helena `pensar`, expressão `atencao`', 'fichas', 'limite', 'escudo', 'troca de estado', pose='pensar', plano_alvo='fichas'),
            L('É como o capacete da bicicleta', 'conjunto', 'Debinha de bicicleta, com capacete.', 'Debinha `apontar-e` para o capacete, expressão `satisfeita`', 'calçada', 'analogia', 'capacete', 'aparecer'),
            L('põe também a joelheira', 'conjunto', 'Debinha põe a joelheira e sai pedalando.', 'Debinha `comemorar`', 'capacete', 'consequência', 'joelheira', 'aparecer'),
            L('Na vitrine de um banco da Vila', 'conjunto', 'Vitrine com três cartões virados, um ao lado do outro.', 'Helena `apresentar`, expressão `curiosa`', 'vitrine', 'nova situação', 'cartao-vitrine', 'comparar lado a lado', pose='apresentar'),
            L('Agora é a sua vez!', 'conjunto', 'O escudo parado acima da vitrine e dois espaços vazios embaixo, um com o escudo e outro sem.', 'Helena `apresentar`, expressão `satisfeita`, olhando para a câmera', 'tudo', 'passar a vez', 'escudo', 'troca de estado', pose='apresentar'),
        ],
        termina='Vitrine com três cartões virados, o escudo acima e dois espaços vazios.'),
    }),
12: dict(
    objetivo='Ver que o preço de um pedacinho de empresa pode subir ou cair e separar a bolsa, o lugar, do número que resume o grupo.',
    bncc='EF02MA21 · EF03MA25 · EF03MA27',
    faca='Como no vídeo: revelar os dois caminhos do preço e achar a queda. A novidade é dizer o que pode acontecer amanhã. Agora outro caso: separar lugar de número e decidir se o número do grupo conta o que houve com cada empresa.',
    clipes={
    K + 'a12-p01': dict(
        elenco=['helena', 'debinha-crianca'], cenario='sorveteria',
        objetos=['meme-pizza', 'fachada-quebra-cabeca', 'ficha', 'bifurcacao', 'sol', 'casacos', 'interrogacao', 'figurantes-fila'],
        linhas=[
            L('O pedacinho de uma empresa tem um nome: ação', 'médio', 'A fatia da aula anterior aparece por um instante no canto.', 'Helena `apresentar`, expressão `satisfeita`', 'fundo', 'retomar e nomear', 'meme-pizza', 'aparecer', pose='apresentar'),
            L('Imagine que a sorveteria da Vila foi dividida em muitos pedacinhos', 'conjunto', 'A fachada da sorveteria se divide em pedacinhos, como um quebra-cabeça.', 'Helena sai do quadro', 'rua', 'situar', 'fachada-quebra-cabeca', 'troca de estado'),
            L('Debinha comprou um por dez fichas', 'conjunto', 'Um pedacinho vai para a mão de Debinha, e dez fichas vão para o balcão.', 'Debinha `comemorar` curto', 'sorveteria', 'comprar a parte', 'ficha', 'mover'),
            L('Agora eu sou dona da sorveteria!', 'conjunto', 'Debinha fala, segurando o pedacinho no alto; a fachada continua dividida em pedacinhos.', 'Debinha fala, `comemorar` curto', 'sorveteria', 'a opinião dela', 'debinha-crianca', 'troca de estado', voz='debinha-crianca'),
            L('Só que o preço desse pedacinho pode mudar', 'comparação', 'Do pedacinho saem dois caminhos, um para cima e outro para baixo.', 'sem personagem no quadro', 'pedacinho', 'possibilidades', 'bifurcacao', 'contorno progressivo'),
            L('Se chega o verão', 'comparação', 'Caminho de cima: sol, fila na sorveteria e doze fichas na mesma escala das dez.', 'sem personagem no quadro', 'caminho de baixo', 'pode subir', 'sol', 'aparecer'),
            L('Se vem o frio', 'comparação', 'Caminho de baixo: casacos e cachecóis, a sorveteria vazia e oito fichas.', 'sem personagem no quadro', 'caminho de cima', 'pode cair', 'casacos', 'aparecer'),
            L('Em qual dos dois caminhos o preço caiu?', 'comparação', 'Os dois caminhos parados, com o mesmo destaque. **Pausa de 3 s.**', 'Helena `escuta`, expressão `curiosa`; Debinha `pensar`', 'tudo', 'participação: escolher', 'bifurcacao', 'lugar vazio pulsando', pose='escuta', pausa=3),
            L('No caminho do frio!', 'comparação', 'As oito fichas ficam lado a lado com as dez, por pares; as duas sem par ganham contorno.', 'Helena `apontar-d`, expressão `satisfeita`', 'caminho de cima', 'conferir', 'ficha', 'comparar lado a lado', pose='apontar-d'),
            L('ninguém sabe antes qual caminho vem', 'comparação', 'Um ponto de interrogação no céu; os dois caminhos piscam juntos, com o mesmo destaque.', 'Helena `pensar`, expressão `duvida`; Debinha `pensar`', 'caminhos', 'incerteza', 'interrogacao', 'aparecer', pose='pensar'),
            L('ninguém pode prometer que vai dar certo', 'conjunto', 'Debinha guarda o pedacinho no bolso e olha a sorveteria.', 'Debinha `pensar`, expressão `atencao`; Helena `apresentar`, expressão `atencao`', 'bifurcação', 'guardar a ideia', 'bifurcacao', 'troca de estado', pose='apresentar'),
        ],
        termina='A bifurcação com o caminho do verão e o do frio com o mesmo destaque e um ponto de interrogação no céu.'),
    K + 'a12-p02': dict(
        elenco=['helena'], cenario='feira-bolsa',
        objetos=['pedacinhos-lojas', 'feira-pedacinhos', 'painel-ficticio', 'meme-placar', 'jogadores', 'interrogacao', 'cartoes-virados'],
        linhas=[
            L('O preço de um pedacinho de empresa pode subir ou cair', 'médio', 'Os dois caminhos da sorveteria, pequenos, ao lado de Helena.', 'Helena `apresentar`, expressão `satisfeita`', 'fundo', 'retomar a parte 1', 'pedacinhos-lojas', 'aparecer', pose='apresentar'),
            L('num lugar parecido com uma feira', 'conjunto', 'Uma feira com barracas em que figurantes trocam cartões de pedacinhos; logo depois ela vira um painel de computadores fictício, sem botão de compra.', 'Helena sai do quadro', 'feira', 'analogia', 'feira-pedacinhos', 'troca de estado'),
            L('a bolsa de valores', 'conjunto', 'Um contorno tracejado envolve a feira inteira.', 'Helena `apontar-d`, expressão `atencao`', 'barracas', 'nomear o lugar', 'feira-pedacinhos', 'contorno progressivo', pose='apontar-d'),
            L('um número só conta como foi um grupo de empresas', 'comparação', 'Sobre a feira, um painel com um número e o desenho de um grupo de lojas.', 'sem gesto novo', 'feira', 'o número', 'painel-ficticio', 'aparecer'),
            L('Olha este placar: o time fez três gols', 'médio', 'Um placar de futebol com o número 3; embaixo, cinco jogadores de costas, lado a lado.', 'Helena `apresentar`, expressão `curiosa`', 'feira', 'analogia', 'meme-placar', 'aparecer', pose='apresentar'),
            L('Dá para saber quem fez cada gol?', 'médio', 'O placar com o 3 e os jogadores de costas, parados. **Pausa de 3 s.**', 'Helena `escuta`, expressão `curiosa`', 'tudo', 'participação: duvidar', 'jogadores', 'lugar vazio pulsando', pose='escuta', pausa=3),
            L('Não dá!', 'médio', 'Um ponto de interrogação sobre cada jogador; o placar não muda.', 'Helena balança a cabeça, `apresentar`, expressão `satisfeita`', 'placar', 'conferir', 'jogadores', 'troca de estado', pose='apresentar'),
            L('a feira é um lugar, e o placar é um número', 'comparação', 'A feira de um lado e o placar do outro, na mesma escala.', 'Helena `apontar-e` e depois `apontar-d`, expressão `atencao`', 'tudo', 'sintetizar', 'feira-pedacinhos', 'comparar lado a lado', pose='apontar-d'),
            L('Agora é a sua vez!', 'comparação', 'Dois espaços vazios, um com o desenho de um lugar no mapa e outro com o de um número.', 'Helena `apresentar`, expressão `satisfeita`, olhando para a câmera', 'tudo', 'passar a vez', 'cartoes-virados', 'troca de estado', pose='apresentar'),
        ],
        termina='Dois espaços vazios, um com um lugar no mapa e outro com um número, e dois cartões virados.'),
    }),
13: dict(
    objetivo='Comparar ofertas pelo total mesmo com pressa, parar diante de um pedido de senha e achar a palavra que decide a pergunta.',
    bncc='EF03MA24 · EF15LP03 · EF02MA06',
    faca='Como no vídeo: abrir o frete e comparar os totais das duas lojas. A novidade é decidir o que fazer com a mensagem que pede senha. Agora outro caso: mostrar quantas fichas saíram e, com a mesma mesa, dizer quantas ficaram.',
    clipes={
    K + 'a13-p01': dict(
        elenco=['helena', 'debinha-crianca', 'zappy'], cenario='computador-casa',
        objetos=['computador', 'anuncio-mochila', 'relogio-contagem', 'quadro-tres-colunas', 'balao-mensagem', 'cadeado', 'figurante-avo'],
        linhas=[
            L('Debinha está escolhendo uma mochila pela internet', 'conjunto', 'Mesa de casa: Debinha e a avó, figurante, diante de um computador desenhado. Helena entra pela esquerda.', 'Helena `apresentar`; Debinha de uniforme da escola, `curiosa`', 'casa', 'situar', 'cena', 'aparecer', pose='apresentar'),
            L('Um anúncio da loja A pisca', 'próximo', 'A tela mostra o anúncio da mochila e um relógio de contagem, sem marca, link ou botão.', 'Helena sai do quadro', 'mesa', 'pressão', 'anuncio-mochila', 'troca de estado', plano_alvo='tela'),
            L('Na loja B, a mesma mochila custa cinquenta', 'comparação', 'A página da loja B aparece ao lado, com a mesma mochila.', 'sem personagem no quadro', 'loja A', 'comparar', 'anuncio-mochila', 'comparar lado a lado'),
            L('Antes de correr, o que falta olhar?', 'comparação', 'As duas páginas paradas, o relógio de contagem rodando e um espaço vazio embaixo de cada preço. **Pausa de 3 s.**', 'Helena `escuta`, expressão `curiosa`; Debinha `pensar`', 'tudo', 'participação: lembrar da entrega', 'anuncio-mochila', 'lugar vazio pulsando', pose='escuta', pausa=3),
            L('O frete, que é o preço da entrega!', 'detalhe', 'A linha do frete aparece embaixo de cada preço.', 'Helena `apontar-d`', 'etiquetas', 'achar o dado escondido', 'anuncio-mochila', 'aparecer', pose='apontar-d', plano_alvo='linha do frete'),
            L('Quarenta e quinze dão cinquenta e cinco', 'comparação', 'Quadro com preço, frete e total, uma coluna por vez.', 'Helena `contar-dedos`', 'linha B', 'juntar', 'quadro-tres-colunas', 'aparecer', pose='contar-dedos'),
            L('a loja B sai mais barata', 'comparação', 'Os totais 55 e 50 lado a lado, com contorno no 50.', 'Helena `apresentar`, expressão `satisfeita`', 'quadro', 'conferir', 'quadro-tres-colunas', 'contorno progressivo', pose='apresentar'),
            L('chega uma mensagem', 'próximo', 'Um balão de mensagem desenhado com um cadeado e a palavra senha, sem link, botão ou campo de dados.', 'Debinha `surpresa`', 'quadro', 'pressão', 'balao-mensagem', 'aparecer', plano_alvo='tela'),
            L('Eu mando a senha e ganho o desconto?', 'médio', 'O Zappy pousa ao lado do computador, longe do balão da mensagem, e fala.', 'Zappy fala, curioso; Helena, de boca parada', 'tela', 'a pergunta do Zappy', 'zappy', 'mover', zappy='falando'),
            L('O certo é parar', 'conjunto', 'Debinha tira as mãos do teclado e se vira para a avó, que se aproxima.', 'Debinha `apontar-d` para a tela; Helena `apresentar`', 'tela', 'proteger os dados', 'figurante-avo', 'troca de estado', pose='apresentar'),
            L('mão aberta, bem na frente.', 'conjunto', 'Debinha faz o sinal de parar para a tela, com a avó ao lado. **Pausa de 3 s.**', 'Debinha faz o sinal de parar, com a mão aberta na frente, junto com a criança; Helena `escuta`, expressão `satisfeita`', 'tudo', 'brincar: fazer o sinal de parar', 'balao-mensagem', 'troca de estado', pose='escuta', pausa=3, junto='palma'),
            L('Muito bem!', 'conjunto', 'O balão da mensagem se fecha.', 'Debinha `comemorar`, expressão `satisfeita`; Helena `apresentar`, expressão `satisfeita`', 'computador', 'sintetizar', 'balao-mensagem', 'troca de estado', pose='apresentar'),
        ],
        termina='Debinha e a avó diante do computador, com a mensagem fechada.'),
    K + 'a13-p02': dict(
        elenco=['helena', 'dede-crianca'], cenario='mesa-fichas',
        objetos=['ficha', 'lanche', 'balao-pergunta', 'icone-ouvido', 'icone-olho', 'icone-lupa', 'icone-visto'],
        linhas=[
            L('Parar e olhar com calma também ajuda', 'médio', 'O sinal de parar da parte anterior, pequeno, ao lado de Helena.', 'Helena `apresentar`, expressão `satisfeita`', 'fundo', 'retomar a parte 1', 'icone-olho', 'aparecer', pose='apresentar'),
            L('Na mesa de Dedé chegaram oito fichas', 'superior', 'Vista de cima: oito fichas em duas fileiras de quatro; as mãos de Dedé na borda da mesa. Helena em plano médio no canto.', 'Helena `apresentar`', 'mesa', 'situar', 'ficha', 'aparecer', pose='apresentar', plano_alvo='mesa'),
            L('três fichas saíram para pagar um lanche', 'superior', 'Três fichas deslizam para o lado direito, com o lanche ao lado; as outras ficam.', 'Helena sai do quadro', 'cinco fichas', 'separar', 'ficha', 'mover', plano_alvo='mesa'),
            L('A pergunta quer saber quantas fichas saíram', 'superior', 'A pergunta aparece num balão grande, com a palavra saíram sublinhada.', 'sem personagem no quadro', 'fichas', 'ler a pergunta', 'balao-pergunta', 'aparecer', plano_alvo='mesa'),
            L('Qual é a palavra que decide o grupo?', 'superior', 'Tudo parado. **Pausa de 3 s.**', 'Helena volta, `escuta`', 'tudo', 'participação: achar a palavra', 'balao-pergunta', 'lugar vazio pulsando', pose='escuta', pausa=3, plano_alvo='mesa'),
            L('É saíram!', 'superior', 'Contorno no grupo da direita; as três acendem uma por número.', 'Helena `contar-dedos`', 'grupo da esquerda', 'conferir', 'ficha', 'contar', pose='contar-dedos', plano_alvo='mesa'),
            L('A pergunta pode mudar e o desenho continuar igual', 'médio', 'Três ícones em fila: um ouvido escutando, uma lupa no desenho e um visto de conferir, sem relógio nem nota.', 'Helena `apresentar`', 'mesa', 'estratégia', 'icone-lupa', 'aparecer', pose='apresentar'),
            L('dá para perguntar quantas ficaram', 'superior', 'O balão troca a pergunta e a palavra ficaram aparece sublinhada; as fichas continuam nos mesmos lugares.', 'Dedé olha o balão, expressão `curiosa`', 'fichas', 'nova pergunta', 'balao-pergunta', 'troca de estado', plano_alvo='mesa'),
            L('Agora é a sua vez!', 'superior', 'As oito fichas voltam juntas para a mesa, com os dois lados vazios.', 'Helena `apresentar`, expressão `satisfeita`, olhando para a câmera', 'tudo', 'passar a vez', 'ficha', 'troca de estado', pose='apresentar', plano_alvo='mesa'),
        ],
        termina='As oito fichas juntas na mesa e os dois lados vazios, sem grupo contornado.'),
    }),
}


EXPRESSOES = ('neutra', 'curiosa', 'duvida', 'descoberta', 'atencao', 'satisfeita')
CARA_DA_POSE = {'escuta': 'curiosa', 'pensar': 'duvida', 'surpresa': 'descoberta', 'apontar-e': 'atencao', 'apontar-d': 'atencao', 'contar-dedos': 'atencao'}
CRIANCAS = {'Debinha': 'debinha-crianca', 'Dedé': 'dede-crianca'}


def atuacao_de(quem, texto):
    """(pose, expressão) de um personagem no texto da atuação: a primeira de cada, no trecho em que ele é o sujeito."""
    for trecho in texto.split(';'):
        sujeito = re.split(r'`|,', trecho)[0]
        if quem in sujeito:
            marcas = re.findall(r'`([^`]+)`', trecho)
            return next((m for m in marcas if m not in EXPRESSOES), None), next((m for m in marcas if m in EXPRESSOES), None)
    return None, None


def eventos_das_criancas(l, elenco):
    eventos = []
    for nome, ator in CRIANCAS.items():
        if ator not in elenco or l['voz'] == ator:
            continue
        pose, cara = atuacao_de(nome, l['atuacao'])
        if l['junto']:
            pose = l['junto']
        if pose or cara:
            e = dict(ancora=l['ancora'], alvo=ator)
            if pose:
                e['pose'] = pose
            e['expressao'] = cara or CARA_DA_POSE.get(pose, 'satisfeita')
            if l['junto']:
                e['junto'] = True
            eventos.append(e)
    return eventos


def na_tela(linhas):
    """O "Na tela" do roteiro: a mesma imagem do storyboard, na ordem da fala."""
    frases = []
    for l in linhas:
        img = l['imagem'].replace('**', '').strip()
        if not img.startswith(('Helena', 'Dedé', 'Debinha')):
            img = img[0].lower() + img[1:]
        frases.append(f'No "{l["ancora"]}", {img}')
    return ' '.join(frases)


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
        md += ['', f'**Pausas de participação:** {len(pausas)}, somando {sum(pausas)} s. Nelas ninguém fala e nada se revela antes do fim; Helena fica em escuta, com a boca em repouso.' + (' Na pausa de brincar (`junto`), Dedé e Debinha fazem o mesmo gesto da criança.' if any(l['junto'] and l['pausa'] for l in linhas) else ''),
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
                eventos.append(dict(ancora=l['ancora'], alvo=l['voz'], pose='falando', expressao=atuacao_de({v: k for k, v in CRIANCAS.items()}[l['voz']], l['atuacao'])[1] or 'satisfeita', **({'tom': l['tom']} if l.get('tom') else {})))
            if l['pose']:
                e = dict(ancora=l['ancora'], alvo='helena', pose=l['pose'], expressao=atuacao_de('Helena', l['atuacao'])[1] or CARA_DA_POSE.get(l['pose'], 'satisfeita'))
                if l['pausa']:
                    e['pausaS'] = l['pausa']
                    if l['junto']:
                        e['junto'] = True
                eventos.append(e)
            elif l['pausa']:
                raise ValueError('pausa sem pose: ' + chave)
            eventos += eventos_das_criancas(l, clipe['elenco'])
        parte['screenDirection'] = na_tela(linhas)
        cenas['clipes'].append(dict(clipe=chave, aula=n, duracaoEstimadaS=seg, elenco=clipe['elenco'], cenario=clipe['cenario'], objetos=clipe['objetos'], planos=planos, eventos=eventos, terminaEm=clipe['termina']))
    (SAIDA / f'aula-{n:02d}.storyboard.md').write_bytes(('\n'.join(md)).encode('utf-8'))
(PASTA / 'roteiros/curso.json').write_bytes(json.dumps(curso, ensure_ascii=False, indent=2).encode('utf-8'))
(SAIDA / 'cenas.json').write_bytes((json.dumps(cenas, ensure_ascii=False, indent=2) + '\n').encode('utf-8'))
# Um lote de voz por personagem que fala além da Helena (zappy_no_video.py).
for arquivo, texto in lotes(cenas['clipes']).items():
    (PASTA / 'vozes' / arquivo).write_bytes(texto.encode('utf-8'))
# O repositório formata JSON com o Biome; sem ele o cenas.json sai válido, só com outra quebra de linha.
RAIZ = SAIDA.parents[4]
biome = RAIZ / 'node_modules/.bin' / ('biome.exe' if sys.platform == 'win32' else 'biome')
if biome.exists():
    subprocess.run([str(biome), 'format', '--write', (SAIDA / 'cenas.json').relative_to(RAIZ).as_posix(), (PASTA / 'roteiros/curso.json').relative_to(RAIZ).as_posix()], cwd=RAIZ, check=True, capture_output=True)
total = sum(c['duracaoEstimadaS'] for c in cenas['clipes'])
print(f"{len(cenas['clipes'])} clipes; duração total estimada {total} s.")
