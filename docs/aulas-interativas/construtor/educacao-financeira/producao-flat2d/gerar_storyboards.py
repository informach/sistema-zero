"""Gera aula-NN.storyboard.md e cenas.json do Construtor a partir de um só conjunto de dados (AULAS, abaixo).

Uso, na raiz do repositório:
    python docs/aulas-interativas/construtor/educacao-financeira/producao-flat2d/gerar_storyboards.py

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

CONFERIR = '--check' in sys.argv


def emitir(arquivo, texto):
    if not CONFERIR:
        arquivo.write_text(texto, encoding='utf-8', newline='\n')
        return
    atual = arquivo.read_text(encoding='utf-8')
    iguais = json.loads(atual) == json.loads(texto) if arquivo.suffix == '.json' else atual == texto
    if not iguais:
        sys.exit(f'Arquivo fora da fonte: {arquivo}')


SAIDA = Path(__file__).resolve().parent
PASTA = SAIDA.parent
curso = json.loads((PASTA / 'roteiros/curso.json').read_text(encoding='utf-8'))
partes = {p['key']: (li, p) for li, l in enumerate(curso['lessons'], 1) for p in l['parts']}
K = 'olitef-construtor-fundamentos-'

NOMES = {'helena': 'Helena', 'debinha-crianca': 'Debinha criança', 'dede-crianca': 'Dedé criança', 'zappy': 'Zappy'}
CENARIOS = {
    'sala-turma': 'sala da turma com a mesa de cartolinas e a barra do caixa',
    'padaria-contas': 'balcão da padaria e o quadro das duas contas',
    'vitrine-papelaria': 'calçada com a vitrine da papelaria e as três colunas',
    'mesa-colunas': 'mesa de casa com a folha de duas colunas',
    'computador-lojas': 'mesa de casa com o computador e as páginas das lojas A e B',
    'estante-cofrinho': 'estante com o jogo e a mesa com o cofrinho e a barra da meta',
    'mesa-faixa': 'mesa da turma com as faixas de papel',
    'vitrine-bicicleta': 'vitrine da loja de bicicletas e as barras de segmentos',
    'banco-brincadeira': 'balcão do banco de brincadeira da feira e as barras de capital e juros',
    'quadro-planos': 'quadro dos dois planos, simples e compostos',
    'vitrine-mochila': 'vitrine da mochila e o calendário de quatro meses',
    'banca-cesta': 'banca de jornal, rua com etiquetas e a cesta da família',
    'jornal-copom': 'jornal da cidade, mesa do Copom e a escala da taxa',
    'rua-manha': 'rua da cidade de manhã: padaria, oficina e calçada',
    'casa-extrato': 'casa de Debinha com o extrato e a barra de saldo',
    'mesa-caixas': 'mesa com as duas caixas e o calendário da semana',
    'mesa-contratos': 'mesa com os três contratos e a legenda lateral',
    'mesa-siglas': 'mesa com os cartões de sigla e os dois grupos',
    'casa-calendario': 'casa de Debinha e o calendário de março e abril',
    'rua-governo': 'rua da cidade com a escola, o posto, a pracinha e o prédio do governo',
    'cartoes-setas': 'mesa com os cartões de dívida e as setas',
    'vitrine-escudo': 'vitrine de um banco e o escudo do FGC',
    'sorveteria': 'sorveteria da cidade e a linha do tempo da ação',
    'feira-bolsa': 'feira dos pedacinhos e painel fictício',
    'computador-casa': 'mesa de casa com o computador desenhado',
    'mesa-figurinhas': 'mesa com as figurinhas e o cartão da questão',
}


# zappy: pose oficial do Zappy quando a âncora é a fala dele; voz: Dedé ou Debinha, quando a âncora é a fala deles;
# tom: direção de voz da lista da casa para a fala que não é alegre (objeção, desânimo, plano), em zappy_no_video.tom()
def L(ancora, plano, imagem, atuacao, fica, funcao, alvo, mecanismo, pose=None, pausa=None, plano_alvo=None, zappy=None, voz=None, tom=None):
    return dict(ancora=ancora, plano=plano, imagem=imagem, atuacao=atuacao, fica=fica, funcao=funcao,
                alvo=alvo, mecanismo=mecanismo, pose=pose, pausa=pausa, plano_alvo=plano_alvo, zappy=zappy, voz=voz, tom=tom)


def ESCUTA(ancora, plano, imagem, segundos, funcao, alvo, atuacao='Helena `escuta`, boca em repouso', plano_alvo=None):
    return L(ancora, plano, imagem + f' **Pausa de {segundos} s.**', atuacao, 'tudo', funcao, alvo, 'lugar vazio pulsando',
             pose='escuta', pausa=segundos, plano_alvo=plano_alvo)


AULAS = {
1: dict(
    objetivo='Separar a reserva antes de escolher, somar preços com centavos e reconhecer o saldo e o limite de uma conta.',
    bncc='EF04MA25 · EF04MA10 · EF05MA07',
    faca='Como no vídeo: escolher papel e uma forma de colorir sem mexer na reserva e calcular o troco de uma nota de cinquenta. Agora outro caso: marcar só os movimentos de hoje no extrato da turma e prever o saldo depois da conta de amanhã.',
    clipes={
    K + 'a01-p01': dict(
        elenco=['helena', 'debinha-crianca', 'dede-crianca', 'zappy'], cenario='sala-turma',
        objetos=['cartolina', 'meme-bolo-balcao', 'etiqueta', 'caixa-turma', 'barra-blocos', 'cadeado-reserva', 'moeda-centavos', 'nota-cinquenta', 'figurante-papeleiro', 'abertura-curso', 'desenho-somar', 'desenho-comparar', 'desenho-planejar'],
        linhas=[
            L('Oi! Eu sou a Helena', 'médio', 'Abertura do curso: Helena em primeiro plano, centralizada e olhando para a criança desde o Oi. Abrir o plano na palavra dinheiro e revelar a moeda de um real.', 'Helena `apresentar`', 'fundo', 'apresentar o curso', 'abertura-curso', 'aparecer', pose='apresentar'),
            L('Promoção é sempre uma boa?', 'médio', 'O Zappy entra voando, pousa longe da moeda e fala.', 'Zappy fala; Helena sorri, de boca parada', 'moeda', 'apresentar o companheiro', 'zappy', 'mover', pose='repouso', zappy='falando'),
            L('Aqui, você vai somar preços com centavos', 'comparação', 'Três desenhos entram um por vez, cada um quando é falado: duas moedas que se juntam (somar), duas etiquetas lado a lado (comparar) e um cofrinho com uma faixa de semanas (planejar), sem nenhum caso da atividade.', 'Helena `contar-dedos`, um a três', 'Zappy', 'o que a criança vai fazer', 'desenho-somar', 'aparecer', pose='contar-dedos'),
            L('Primeiro a gente assiste, e depois é você quem faz', 'médio', 'Os três desenhos se juntam num quadro vazio do Faça você.', 'Helena `apontar-d` para o quadro', 'desenhos', 'como as aulas funcionam', 'desenho-comparar', 'separar e juntar', pose='apontar-d'),
            L('Vamos começar?', 'médio', 'A abertura sai da tela por fusão; o Zappy voa para fora.', 'Helena `apresentar`', 'fundo', 'passar para a história', 'abertura-curso', 'mover', pose='apresentar'),
            L('A turma de Debinha e Dedé vai fazer cartazes', 'conjunto', 'Sala da turma: Debinha e Dedé diante de uma mesa com cartolinas e pincéis. Helena entra pela esquerda.', 'Helena `apresentar`; as crianças olham as cartolinas, expressão `curiosa`', 'sala', 'situar', 'cena', 'aparecer', pose='apresentar'),
            L('levar um bolo', 'médio', 'Meme vetorial de 2 s: o dono da papelaria olha um bolo no balcão com cara de dúvida.', 'Helena `pensar` e sorri', 'fundo', 'analogia', 'meme-bolo-balcao', 'troca de estado', pose='pensar'),
            L('todos os preços ficam na mesma medida', 'comparação', 'Etiquetas de papel, canetas e giz em reais, lado a lado e do mesmo tamanho.', 'Helena `apontar-d` para as etiquetas', 'mesa', 'nomear a ideia', 'etiqueta', 'comparar lado a lado', pose='apontar-d'),
            L('Na caixa da turma tem oitenta reais', 'comparação', 'A caixa da turma aberta e, ao lado, uma barra de oitenta em oito blocos de dez.', 'Helena sai do quadro; Dedé segura a caixa', 'etiquetas', 'situar o dinheiro', 'barra-blocos', 'barra em escala fixa'),
            L('esse dinheiro separado tem um nome: reserva', 'comparação', 'Quatro blocos da barra ganham um cadeado; os outros quatro ficam livres.', 'sem personagem no quadro', 'blocos livres', 'nomear a ideia', 'cadeado-reserva', 'troca de estado'),
            ESCUTA('quanto a turma pode gastar hoje?', 'comparação', 'A barra parada, com o cadeado nos quatro blocos.', 3, 'participação: calcular', 'barra-blocos', atuacao='Helena volta, `escuta`'),
            L('O papel custa vinte e dois reais e cinquenta centavos', 'comparação', 'As etiquetas do papel e das canetas em destaque; a do giz fica apagada ao fundo.', 'Helena `apontar-d`', 'barra', 'dados', 'etiqueta', 'aparecer', pose='apontar-d'),
            L('Junte primeiro os centavos', 'detalhe', 'As duas moedas de cinquenta centavos deslizam uma para a outra e viram uma moeda de um real.', 'Helena `contar-dedos`', 'etiquetas', 'juntar centavos', 'moeda-centavos', 'separar e juntar', pose='contar-dedos', plano_alvo='moedas'),
            L('Depois os reais', 'comparação', 'A conta 22 + 17 = 39 e, com o real, 40, ao lado da parte livre da barra, que fica exatamente cheia.', 'Helena `apresentar`', 'cadeado', 'conferir', 'barra-blocos', 'barra em escala fixa', pose='apresentar'),
            ESCUTA('quanto volta de troco?', 'comparação', 'Uma nota de cinquenta ao lado do kit, sem troco desenhado.', 4, 'passar a vez', 'nota-cinquenta'),
        ],
        termina='O kit de papel e canetas ao lado de uma nota de cinquenta, sem troco desenhado; a reserva continua trancada na barra.'),
    K + 'a01-p02': dict(
        elenco=['helena', 'debinha-crianca'], cenario='padaria-contas',
        objetos=['celular', 'meme-notas-asas', 'caixa-conta', 'seta-pix', 'nota-dez', 'predio-banco', 'etiqueta-limite', 'calendario', 'extrato-quatro-linhas', 'figurante-avo', 'figurante-padeiro'],
        linhas=[
            L('Sabe quando um adulto paga a padaria pelo celular', 'conjunto', 'Balcão da padaria: a avó, figurante, com um celular desenhado, sem marca nem tela real de banco; Debinha ao lado; o padeiro atrás do balcão.', 'Helena em plano médio ao lado, `apresentar`, expressão `curiosa`', 'padaria', 'situação do dia a dia', 'celular', 'aparecer', pose='apresentar'),
            L('parece que o dinheiro sumiu no ar', 'médio', 'Meme vetorial de 2 s: notas com asinhas saem do celular e um risco cruza o desenho.', 'Helena `surpresa` e depois `pensar`', 'padaria', 'surpresa', 'meme-notas-asas', 'troca de estado', pose='pensar'),
            L('esses vinte saíram da conta dela', 'comparação', 'Duas caixas de conta, a da avó com cinquenta reais e a da padaria; duas notas de dez percorrem a seta, com origem e chegada à vista.', 'Helena sai do quadro', 'notas que ficam', 'o Pix muda o dinheiro de conta', 'seta-pix', 'trajeto'),
            L('O celular só levou a ordem', 'comparação', 'O celular pequeno com uma setinha até o prédio do banco, sem logotipo.', 'Helena volta, `apontar-d`', 'contas', 'o celular não cria dinheiro', 'predio-banco', 'aparecer', pose='apontar-d'),
            L('se chama saldo', 'comparação', 'Contorno nos trinta reais que ficaram na conta da avó.', 'Helena `apresentar`', 'conta da padaria', 'nomear a ideia', 'caixa-conta', 'contorno progressivo', pose='apresentar'),
            L('limite do cartão, cem reais', 'comparação', 'Uma etiqueta tracejada de cem aparece fora da caixa da conta.', 'Helena `pensar`', 'saldo', 'nova informação', 'etiqueta-limite', 'aparecer', pose='pensar'),
            ESCUTA('Dá para somar esse limite ao saldo?', 'comparação', 'A etiqueta parada fora da caixa.', 3, 'participação: decidir', 'etiqueta-limite'),
            L('vira uma conta para pagar depois', 'comparação', 'A etiqueta ganha uma seta tracejada até um calendário.', 'Helena `apontar-d`', 'saldo', 'crédito é pagar depois', 'calendario', 'trajeto', pose='apontar-d'),
            L('olhe o extrato da caixa da turma', 'superior', 'Extrato desenhado com quatro linhas sem valores: depósito, Pix, limite e conta de amanhã.', 'Helena sai do quadro', 'linhas', 'nova situação', 'extrato-quatro-linhas', 'aparecer', plano_alvo='extrato'),
            ESCUTA('Quais desses movimentos já mudaram o saldo de hoje', 'superior', 'Nenhuma linha marcada.', 4, 'passar a vez', 'extrato-quatro-linhas', atuacao='Helena volta, `escuta`', plano_alvo='extrato'),
        ],
        termina='O extrato da turma com as quatro linhas sem valores e nenhuma marcada.'),
    }),
2: dict(
    objetivo='Separar o que já se tem, o que faz falta e o que só cria pressa, e organizar entradas, saídas e saldo de um período.',
    bncc='EF04MA25 · EF04MA03 · EF35LP04',
    faca='Como no vídeo: ligar a cartolina, os lápis e o anúncio ao papel de cada um e decidir o que fazer quando a cartolina é doada. Agora outro caso: registrar só as despesas pagas da semana e calcular o novo saldo quando o transporte fica mais barato.',
    clipes={
    K + 'a02-p01': dict(
        elenco=['helena', 'dede-crianca', 'debinha-crianca'], cenario='vitrine-papelaria',
        objetos=['cartaz-relogio', 'caixa-lapis', 'balao-pensamento', 'cartolina', 'tres-colunas', 'verba'],
        linhas=[
            L('A exposição da turma é amanhã', 'conjunto', 'Calçada: Dedé, de mochila azul, diante da vitrine da papelaria. Helena entra pela esquerda.', 'Helena `apresentar`; Dedé olha a vitrine', 'calçada', 'situar', 'cena', 'aparecer', pose='apresentar'),
            L('um cartaz pisca', 'próximo', 'O cartaz de lápis, com um relógio de contagem, pisca uma única vez.', 'Helena sai do quadro; Dedé, expressão `curiosa`', 'vitrine', 'a força do anúncio', 'cartaz-relogio', 'troca de estado', plano_alvo='vitrine'),
            L('Corre, que a promoção vai acabar!', 'conjunto', 'Dedé fala, já virando para a porta da papelaria; o cartaz continua parado.', 'Dedé fala, apressado', 'cartaz', 'a pressa dele', 'dede-crianca', 'troca de estado', voz='dede-crianca', tom='[excited]'),
            L('a turma já tem lápis para todo mundo', 'conjunto', 'Balão de pensamento sobre Dedé com a caixa de lápis cheia.', 'Dedé lembra, olhar para cima', 'cartaz', 'informação', 'balao-pensamento', 'aparecer'),
            L('O que ainda falta mesmo é uma cartolina', 'conjunto', 'No mesmo balão, o lugar da cartolina vazio e pulsando.', 'sem gesto novo', 'lápis', 'necessidade', 'cartolina', 'lugar vazio pulsando'),
            ESCUTA('o que tem pressa de verdade aqui', 'conjunto', 'O cartaz e o balão parados.', 3, 'participação: escolher', 'cartaz-relogio', atuacao='Helena volta, `escuta`'),
            L('vale separar três coisas', 'comparação', 'Três colunas desenhadas com um ícone em cada, sem palavras: caixa cheia, lugar vazio e relógio.', 'Helena `contar-dedos` até três', 'vitrine', 'organizar', 'tres-colunas', 'aparecer', pose='contar-dedos'),
            L('Os lápis já estão na caixa', 'comparação', 'Os lápis, a cartolina e o relógio vão, um por vez, para a sua coluna.', 'Helena `apontar-d` para cada coluna', 'colunas', 'classificar', 'tres-colunas', 'mover', pose='apontar-d'),
            L('Querer aproveitar uma promoção é natural', 'médio', 'Helena em plano médio, sorrindo; as colunas ao fundo.', 'Helena `apresentar`, expressão `satisfeita`', 'colunas', 'acolher o desejo', 'helena', 'aparecer', pose='apresentar'),
            L('a escola doou uma cartolina', 'conjunto', 'Uma cartolina chega à mesa da turma; a verba continua à vista, do mesmo tamanho.', 'Debinha e Dedé recebem a cartolina, expressão `descoberta`', 'verba', 'a situação muda', 'cartolina', 'mover'),
            ESCUTA('o que você faria primeiro?', 'conjunto', 'A cartolina e a verba paradas.', 4, 'passar a vez', 'verba'),
        ],
        termina='A mesa da turma com a cartolina doada e a verba do mesmo tamanho; nada foi comprado.'),
    K + 'a02-p02': dict(
        elenco=['helena', 'debinha-crianca', 'zappy'], cenario='mesa-colunas',
        objetos=['carteira', 'folha-colunas', 'nota-dez', 'moeda', 'copo-suco', 'sanduiche', 'bilhete-passeio', 'quadro-plano', 'cartoes-despesa'],
        linhas=[
            L('Debinha cuida do dinheiro do lanche', 'conjunto', 'Debinha à mesa de casa, com a carteira e uma folha de duas colunas: uma seta que entra e uma que sai, sem palavras. Helena entra pela esquerda.', 'Helena `apresentar`; Debinha de roupa de casa', 'casa', 'situar', 'cena', 'aparecer', pose='apresentar'),
            L('ganhou vinte reais da avó', 'superior', 'Duas notas de dez entram na coluna da seta que entra.', 'Helena sai do quadro', 'folha', 'entrada', 'nota-dez', 'mover', plano_alvo='folha'),
            L('gastou seis no suco', 'superior', 'Seis reais passam para a coluna da seta que sai; um copo de suco desenhado ao lado.', 'sem personagem no quadro', 'entrada', 'primeira saída', 'moeda', 'mover', plano_alvo='folha'),
            L('cinco no sanduíche', 'superior', 'Mais cinco reais vão para a mesma coluna, separados por um pequeno espaço; o sanduíche ao lado.', 'sem personagem no quadro', 'as seis já movidas', 'segunda saída', 'moeda', 'mover', plano_alvo='folha'),
            L('Seis mais cinco dão onze reais de saídas', 'superior', 'As saídas se juntam e o número 11 aparece embaixo da coluna.', 'Helena volta em plano médio, `contar-dedos`', 'entrada', 'juntar', 'folha-colunas', 'separar e juntar', pose='contar-dedos', plano_alvo='folha'),
            L('ficam nove', 'superior', 'Contorno no que ficou na carteira e o número 9.', 'Helena `apontar-d`', 'colunas', 'saldo', 'carteira', 'contorno progressivo', pose='apontar-d', plano_alvo='folha'),
            L('Já vou tirar os quatro do saldo!', 'superior', 'O Zappy pousa na beirada da folha, longe do saldo, e fala; o bilhete do passeio continua fora das colunas.', 'Zappy fala, apressado; Helena, de boca parada', 'colunas', 'engano comum do Zappy', 'zappy', 'mover', plano_alvo='folha', zappy='falando', tom='[confident, clear, unhurried voice]'),
            ESCUTA('ele já entra na coluna do que saiu?', 'superior', 'O bilhete do passeio aparece fora das colunas.', 3, 'participação: decidir', 'bilhete-passeio', plano_alvo='folha'),
            L('Ele fica anotado no plano', 'superior', 'O bilhete vai para um quadrinho de plano, ao lado da folha, sem tocar nas colunas.', 'Helena `apresentar`', 'colunas', 'o que não foi pago fica no plano', 'quadro-plano', 'mover', pose='apresentar', plano_alvo='folha'),
            L('Agora olhe o caixa da feira da turma', 'superior', 'Folha nova com a entrada de oitenta e três cartões sem valor: materiais, transporte e lanche da semana que vem.', 'Helena sai do quadro', 'folha', 'nova situação', 'cartoes-despesa', 'aparecer', plano_alvo='folha'),
            ESCUTA('Quais dessas despesas entram no saldo desta semana', 'superior', 'Os três cartões fora das colunas.', 4, 'passar a vez', 'cartoes-despesa', atuacao='Helena volta, `escuta`', plano_alvo='folha'),
        ],
        termina='A folha da turma com a entrada de oitenta e os três cartões de despesa fora das colunas; nenhum saldo escrito.'),
    }),
3: dict(
    objetivo='Comparar ofertas pelo total com a entrega e prever quando uma meta fica pronta com aportes iguais.',
    bncc='EF04MA25 · EF04MA03 · EF04MA06',
    faca='Agora, no Mercado, compare o preço do mesmo jogo de montar nas duas lojas, com a entrega. Depois, abra Banco e acompanhe o dinheiro da turma, semana por semana.',
    clipes={
    K + 'a03-p01': dict(
        elenco=['helena', 'dede-crianca'], cenario='computador-lojas',
        objetos=['computador', 'caixa-tintas', 'paginas-loja', 'etiqueta', 'linha-frete', 'selo-entrega', 'quadro-tres-colunas'],
        linhas=[
            L('Dedé precisa de uma caixa de tintas', 'conjunto', 'Dedé diante do computador de casa, com a caixa de tintas num balão. Helena entra pela esquerda.', 'Helena `apresentar`; Dedé, expressão `curiosa`', 'casa', 'situar', 'cena', 'aparecer', pose='apresentar'),
            L('Na loja A, ela custa quarenta reais', 'comparação', 'Duas páginas de loja desenhadas lado a lado, com A e B no alto, a mesma caixa nas duas e as etiquetas 40 e 44.', 'Helena sai do quadro', 'caixas', 'mesmo produto', 'paginas-loja', 'comparar lado a lado', plano_alvo='tela'),
            ESCUTA('qual parece mais barata?', 'comparação', 'As duas etiquetas paradas.', 3, 'participação: prever', 'etiqueta', atuacao='Helena volta, `escuta`', plano_alvo='tela'),
            L('Quarenta é menos, vou comprar na loja A!', 'conjunto', 'Dedé fala, com a mão no mouse, diante das duas páginas.', 'Dedé fala, expressão `satisfeita`', 'etiquetas', 'a opinião dele', 'dede-crianca', 'troca de estado', voz='dede-crianca', tom='[confident, clear, unhurried voice]'),
            L('tem uma letrinha embaixo do preço', 'detalhe', 'Aproximar a linha do frete embaixo da etiqueta de A; em B, o selo de entrega incluída.', 'Helena `apontar-d`', 'etiquetas', 'achar o dado escondido', 'linha-frete', 'aparecer', pose='apontar-d', plano_alvo='linha do frete'),
            L('Quarenta mais seis dão quarenta e seis', 'comparação', 'Um quadro com preço, frete e total abre uma coluna por vez, só na linha A.', 'Helena `contar-dedos`', 'linha B', 'juntar', 'quadro-tres-colunas', 'aparecer', pose='contar-dedos'),
            L('a loja B sai dois reais mais barata', 'comparação', 'Os totais 46 e 44 lado a lado, na mesma escala, com contorno no 44.', 'Helena `apresentar`', 'quadro', 'conferir', 'quadro-tres-colunas', 'contorno progressivo', pose='apresentar'),
            L('Repare que a menor etiqueta nem sempre é o menor total', 'médio', 'Helena em plano médio com as duas páginas pequenas ao lado.', 'Helena `pensar`', 'páginas', 'a ideia', 'helena', 'aparecer', pose='pensar'),
            ESCUTA('o que pode mudar nessa comparação?', 'comparação', 'O frete de A tracejado e pulsando, sem número novo.', 4, 'passar a vez', 'linha-frete'),
        ],
        termina='As duas lojas com os totais 46 e 44 e o frete de A tracejado, sem número novo.'),
    K + 'a03-p02': dict(
        elenco=['helena', 'debinha-crianca', 'zappy'], cenario='estante-cofrinho',
        objetos=['jogo-tabuleiro', 'etiqueta', 'cofrinho', 'barra-meta', 'bloco-dez', 'faixa-semanas'],
        linhas=[
            L('Debinha quer um jogo de tabuleiro', 'conjunto', 'Debinha diante da estante, olhando o jogo com a etiqueta 40. Helena entra pela esquerda.', 'Helena `apresentar`; Debinha, expressão `curiosa`', 'estante', 'situar', 'cena', 'aparecer', pose='apresentar'),
            L('ela já tem dez guardados no cofrinho', 'comparação', 'O cofrinho transparente e, ao lado, uma barra de quarenta com o trecho de dez preenchido.', 'Helena sai do quadro', 'estante', 'situar o dinheiro', 'barra-meta', 'barra em escala fixa'),
            L('Ih, ainda faltam os quarenta inteiros!', 'comparação', 'O Zappy pousa em cima da estante, longe da barra, e fala; o trecho de dez continua preenchido.', 'Zappy fala, desanimado; Helena, de boca parada', 'barra', 'engano comum do Zappy', 'zappy', 'mover', zappy='falando'),
            L('faltam trinta reais', 'comparação', 'O trecho vazio da barra ganha contorno e o número 30.', 'Helena volta, `apontar-d`', 'trecho preenchido', 'quanto falta', 'barra-meta', 'contorno progressivo', pose='apontar-d'),
            L('Cada depósito que faz parte do plano tem um nome: aporte', 'comparação', 'Um bloco de dez entra no cofrinho, com a faixa das semanas ao lado.', 'Helena `apresentar`', 'barra', 'nomear a ideia', 'bloco-dez', 'mover', pose='apresentar'),
            L('vinte na primeira semana', 'comparação', 'Cada bloco encaixa na barra quando a semana é falada, com o total embaixo: 20, 30, 40.', 'Helena `contar-dedos`', 'meta', 'contar semanas', 'faixa-semanas', 'contar', pose='contar-dedos'),
            L('o cofrinho não rende nada', 'detalhe', 'O cofrinho de perfil, sem nada saindo dele.', 'Helena `pensar`', 'barra', 'aporte não é rendimento', 'cofrinho', 'troca de estado', pose='pensar', plano_alvo='cofrinho'),
            L('Agora a turma tem uma meta maior', 'comparação', 'Uma barra nova de noventa e cinco com o trecho de vinte preenchido e o resto vazio.', 'Helena sai do quadro', 'cofrinho', 'nova situação', 'barra-meta', 'barra em escala fixa'),
            ESCUTA('Em que semana a turma chega lá?', 'comparação', 'A faixa das semanas vazia e pulsando; nenhum bloco novo.', 4, 'passar a vez', 'faixa-semanas', atuacao='Helena volta, `escuta`'),
        ],
        termina='A barra de noventa e cinco com vinte preenchidos e a faixa das semanas vazia; nenhum aporte desenhado.'),
    }),
4: dict(
    objetivo='Relacionar metade, um quarto e o inteiro a 50%, 25% e 100% e calcular um segundo desconto sobre a etiqueta nova.',
    bncc='EF05MA06 · EF04MA09 · EF04MA25',
    faca='Como no vídeo: ligar metade, um quarto e o todo aos valores da faixa de quarenta e dizer quanto vale um quarto de oitenta. Agora outro caso: reconstruir dois descontos seguidos de dez por cento e comparar com um desconto único de vinte.',
    clipes={
    K + 'a04-p01': dict(
        elenco=['helena', 'dede-crianca', 'zappy'], cenario='mesa-faixa',
        objetos=['faixa-papel', 'etiqueta-porcento'],
        linhas=[
            L('Dedé tem uma faixa de papel', 'conjunto', 'Dedé à mesa da turma segura uma faixa comprida com o número 40. Helena entra pela esquerda.', 'Helena `apresentar`; Dedé de avental da feira', 'sala', 'situar', 'faixa-papel', 'aparecer', pose='apresentar'),
            L('Ele dobra a faixa ao meio', 'próximo', 'A faixa dobra uma vez, e cada metade mostra 20.', 'Helena sai do quadro; Dedé dobra a faixa', 'mesa', 'metade', 'faixa-papel', 'troca de estado', plano_alvo='faixa'),
            L('Depois dobra de novo e abre', 'próximo', 'A segunda dobra, e a faixa abre com quatro partes alinhadas, sem números.', 'Dedé abre a faixa', 'mesa', 'quatro partes', 'faixa-papel', 'separar e juntar', plano_alvo='faixa'),
            ESCUTA('quanto vale cada uma?', 'próximo', 'As quatro partes vazias.', 3, 'participação: dividir', 'faixa-papel', atuacao='Helena volta, `escuta`', plano_alvo='faixa'),
            L('cada uma vale dez reais', 'próximo', 'O número 10 aparece em cada parte, uma por vez.', 'Helena `contar-dedos`', 'faixa', 'conferir', 'faixa-papel', 'contar', pose='contar-dedos', plano_alvo='faixa'),
            L('vinte e cinco por cento', 'próximo', 'Uma parte ganha contorno e a etiqueta 25%.', 'Helena `apontar-d`', 'outras partes', 'nomear', 'etiqueta-porcento', 'contorno progressivo', pose='apontar-d', plano_alvo='faixa'),
            L('Então um quarto vale vinte e cinco reais?', 'próximo', 'O Zappy pousa na ponta da faixa, longe da parte contornada, e fala; a etiqueta 25% e o número 10 continuam à vista.', 'Zappy fala, curioso; Helena, de boca parada', 'faixa', 'engano comum do Zappy', 'zappy', 'mover', plano_alvo='faixa', zappy='falando'),
            L('Duas partes são a metade', 'próximo', 'Duas partes com contorno e a etiqueta 50%.', 'sem gesto novo', 'outras partes', 'metade', 'etiqueta-porcento', 'contorno progressivo', plano_alvo='faixa'),
            L('é cem por cento', 'próximo', 'A faixa inteira com 100%.', 'Helena `apresentar`', 'faixa', 'o inteiro', 'etiqueta-porcento', 'contorno progressivo', pose='apresentar', plano_alvo='faixa'),
            L('outra faixa do mesmo tamanho', 'comparação', 'Uma segunda faixa, igual em tamanho, com o número 80, alinhada embaixo da primeira e já dividida em quatro.', 'Helena `pensar`', 'faixa de quarenta', 'nova situação', 'faixa-papel', 'comparar lado a lado', pose='pensar'),
            ESCUTA('quanto vale essa parte agora?', 'comparação', 'Um quarto da faixa de oitenta com contorno e sem número.', 4, 'passar a vez', 'faixa-papel'),
        ],
        termina='As duas faixas alinhadas, a de quarenta com 10, 25%, 50% e 100%, e um quarto da de oitenta com contorno e sem número.'),
    K + 'a04-p02': dict(
        elenco=['helena'], cenario='vitrine-bicicleta',
        objetos=['etiqueta-desconto', 'bicicleta', 'barra-segmentos', 'tesoura', 'etiqueta', 'jogo-caixa'],
        linhas=[
            L('Sabe quando a loja anuncia dez por cento de desconto?', 'médio', 'Helena ao lado de uma vitrine com a bicicleta e a etiqueta 10% piscando uma vez.', 'Helena `apresentar`, expressão `curiosa`', 'vitrine', 'situação conhecida', 'etiqueta-desconto', 'troca de estado', pose='apresentar'),
            L('dividir a etiqueta em dez partes iguais', 'comparação', 'A etiqueta de 200 vira uma barra de dez segmentos iguais de 20.', 'Helena sai do quadro', 'bicicleta', 'décima parte', 'barra-segmentos', 'separar e juntar'),
            L('ela passa a custar cento e oitenta', 'comparação', 'Uma tesoura corta um segmento da barra; a etiqueta nova mostra 180.', 'sem personagem no quadro', 'segmentos', 'primeiro desconto', 'tesoura', 'troca de estado'),
            ESCUTA('Sobre qual preço ela calcula agora', 'comparação', 'As etiquetas 200 e 180 lado a lado.', 3, 'participação: escolher a base', 'etiqueta', atuacao='Helena volta, `escuta`'),
            L('É sobre a etiqueta nova', 'comparação', 'A etiqueta de 200 fica apagada.', 'Helena `apontar-d` para o 180', 'etiqueta 180', 'nova base', 'etiqueta', 'troca de estado', pose='apontar-d'),
            L('A décima parte de cento e oitenta é dezoito', 'comparação', 'A barra de 180 em dez segmentos de 18; um segmento sai.', 'Helena `contar-dedos`', 'etiqueta', 'calcular', 'barra-segmentos', 'separar e juntar', pose='contar-dedos'),
            L('cento e sessenta e dois', 'comparação', 'A etiqueta 162.', 'sem gesto novo', 'barra', 'resultado', 'etiqueta', 'aparecer'),
            L('o segundo desconto foi menor que o primeiro', 'comparação', 'Os dois segmentos cortados, 20 e 18, lado a lado na mesma escala.', 'Helena `pensar`', 'etiquetas', 'comparar', 'barra-segmentos', 'comparar lado a lado', pose='pensar'),
            L('um jogo de cem reais', 'comparação', 'Uma etiqueta 100 ao lado de duas etiquetas vazias.', 'Helena `apresentar`', 'vitrine', 'nova situação', 'etiqueta', 'aparecer', pose='apresentar'),
            ESCUTA('Qual é o preço depois do segundo desconto?', 'comparação', 'As etiquetas vazias.', 4, 'passar a vez', 'etiqueta'),
        ],
        termina='A etiqueta 100 e duas etiquetas vazias ao lado; nenhum desconto calculado.'),
    }),
5: dict(
    objetivo='Distinguir capital, juros e montante e comparar juros simples e compostos pela base de cada período.',
    bncc='EF05MA06 · EF05MA12 · EF04MA03',
    faca='Volte ao empréstimo do Dedé e separe os juros dos dois primeiros períodos. Depois, abra Investimentos e avance dois períodos. O que muda quando o rendimento entra na conta do período seguinte?',
    clipes={
    K + 'a05-p01': dict(
        elenco=['helena', 'dede-crianca'], cenario='banco-brincadeira',
        objetos=['barra-azul', 'barra-dourada', 'seta-base', 'chave-montante', 'figurante-atendente'],
        linhas=[
            L('Sabe quando alguém empresta uma coisa', 'médio', 'Helena em plano médio, com a praça ao fundo.', 'Helena `apresentar`, expressão `curiosa`', 'praça', 'situação conhecida', 'cena', 'aparecer', pose='apresentar'),
            L('Dedé pegou oitenta reais emprestados', 'conjunto', 'Balcão do banco de brincadeira da feira: uma barra azul de oitenta passa para a mão de Dedé; a atendente, figurante, atrás do balcão.', 'Helena sai do quadro; Dedé, de avental da feira, recebe a barra', 'balcão', 'situar', 'barra-azul', 'mover'),
            L('Oitenta reais, agora estou rico!', 'conjunto', 'Dedé fala, abraçado à barra azul; a atendente sorri atrás do balcão.', 'Dedé fala, `comemorar` curto', 'balcão', 'o que ele sente', 'dede-crianca', 'troca de estado', voz='dede-crianca'),
            L('tem um nome: capital', 'comparação', 'A barra azul ganha o rótulo capital.', 'Helena volta, `apontar-d`', 'balcão', 'nomear', 'barra-azul', 'aparecer', pose='apontar-d'),
            L('A décima parte de oitenta é oito', 'comparação', 'A barra de oitenta aparece em dez segmentos de oito, sem tirar nenhum.', 'Helena `contar-dedos`', 'rótulo', 'décima parte', 'barra-azul', 'separar e juntar', pose='contar-dedos'),
            L('esse acréscimo se chama juros', 'comparação', 'Uma barrinha dourada de oito encosta na barra azul, com o rótulo juros; o brilho no contorno da dourada é a pista além da cor.', 'Helena `apresentar`', 'barra azul', 'nomear', 'barra-dourada', 'aparecer', pose='apresentar'),
            L('No segundo, a conta volta aos oitenta do começo', 'comparação', 'Uma seta sai da barra azul, e não do total, e outra barrinha dourada de oito encosta.', 'Helena `apontar-d` para a barra azul', 'primeira dourada', 'mesma base', 'seta-base', 'trajeto', pose='apontar-d'),
            L('a gente chama de juros simples', 'comparação', 'As duas barrinhas douradas ganham o mesmo contorno.', 'sem gesto novo', 'barra azul', 'nomear', 'barra-dourada', 'contorno progressivo'),
            L('também tem nome: montante', 'comparação', 'Uma chave junta a barra azul e as douradas, com o rótulo montante e o número 96.', 'Helena `apresentar`', 'barras', 'nomear', 'chave-montante', 'aparecer', pose='apresentar'),
            ESCUTA('quanto é só de juros?', 'comparação', 'Nenhum número somado nas barrinhas douradas.', 4, 'passar a vez', 'barra-dourada'),
        ],
        termina='O capital, as duas barrinhas de juros e a chave do montante com 96; a soma dos juros não aparece.'),
    K + 'a05-p02': dict(
        elenco=['helena', 'zappy'], cenario='quadro-planos',
        objetos=['meme-bola-neve', 'quadro-planos', 'seta-base', 'selo-brincadeira'],
        linhas=[
            L('Sabe a bola de neve que desce o morro', 'médio', 'Meme vetorial de 2 a 3 s: uma bola de neve rola morro abaixo e cresce.', 'Helena `apresentar`, expressão `curiosa`', 'fundo', 'analogia', 'meme-bola-neve', 'troca de estado', pose='apresentar'),
            L('Imagine dois planos de brincadeira', 'comparação', 'Quadro com duas linhas, simples em cima e compostos embaixo, e as colunas começo, primeiro período e segundo período; 100 no começo das duas.', 'Helena sai do quadro', 'quadro', 'situar', 'quadro-planos', 'aparecer'),
            L('os dois ganham dez de juros e chegam a cento e dez', 'comparação', 'As duas linhas preenchem a coluna do primeiro período com 110, uma de cada vez.', 'sem personagem no quadro', 'começo', 'primeiro período', 'quadro-planos', 'aparecer'),
            L('No plano de juros simples, a conta sempre volta aos cem do começo', 'comparação', 'Uma seta sai do 100 da linha de cima até a coluna do segundo período.', 'Helena volta, `apontar-d`', 'linha de baixo', 'base fixa', 'seta-base', 'trajeto', pose='apontar-d'),
            L('No plano de juros compostos', 'comparação', 'Uma seta sai do 110 da linha de baixo até a mesma coluna; a bola de neve pequena aparece no canto por um instante.', 'Helena `apresentar`', 'linha de cima', 'base que muda', 'seta-base', 'trajeto', pose='apresentar'),
            L('Juros em cima de juros?', 'comparação', 'O Zappy pousa no canto do quadro, longe das colunas, e fala; a bola de neve pequena continua no canto oposto.', 'Zappy fala, espantado; Helena, de boca parada', 'quadro', 'a pergunta do Zappy', 'zappy', 'mover', zappy='falando'),
            L('Esses planos são de brincadeira', 'médio', 'Um selo de brincadeira no canto do quadro.', 'Helena `pensar`', 'quadro', 'limite do exemplo', 'selo-brincadeira', 'aparecer', pose='pensar'),
            ESCUTA('qual dos dois termina maior?', 'comparação', 'A coluna do segundo período vazia e pulsando nas duas linhas.', 4, 'passar a vez', 'quadro-planos'),
        ],
        termina='O quadro com 100 e 110 nas duas linhas, as duas setas de base e a coluna do segundo período vazia.'),
    }),
6: dict(
    objetivo='Somar parcelas e comparar com o preço à vista, e reconhecer a perda de poder de compra quando muitos preços sobem.',
    bncc='EF04MA06 · EF04MA07 · EF04MA25',
    faca='Na Planilha, registre as quatro parcelas da mochila, some a coluna e compare com o preço à vista. Depois, compare o que faltou para a cesta em cada mês.',
    clipes={
    K + 'a06-p01': dict(
        elenco=['helena', 'debinha-crianca'], cenario='vitrine-mochila',
        objetos=['mochila', 'cartaz-parcelas', 'recibo', 'calendario-meses', 'cadeado', 'total-parcelado', 'figurante-avo'],
        linhas=[
            L('Debinha precisa de uma mochila nova', 'conjunto', 'Debinha e a avó, figurante, diante da vitrine da loja, com a mochila exposta. Helena entra pela esquerda.', 'Helena `apresentar`; Debinha aponta a mochila', 'rua', 'situar', 'cena', 'aparecer', pose='apresentar'),
            L('oitenta reais à vista, ou quatro parcelas de vinte e cinco', 'próximo', 'O cartaz com a etiqueta 80 de um lado e quatro recibos de 25 do outro.', 'Helena sai do quadro', 'vitrine', 'duas formas de pagar', 'cartaz-parcelas', 'comparar lado a lado', plano_alvo='cartaz'),
            L('Vinte e cinco por mês é baratinho!', 'conjunto', 'Debinha fala, apontando um recibo de 25; a avó olha o cartaz.', 'Debinha fala, expressão `satisfeita`', 'cartaz', 'a opinião dela', 'debinha-crianca', 'troca de estado', voz='debinha-crianca', tom='[confident, clear, unhurried voice]'),
            ESCUTA('quanto a família pagaria, ao todo', 'próximo', 'Os recibos parados.', 3, 'participação: prever', 'recibo', atuacao='Helena volta, `escuta`', plano_alvo='cartaz'),
            L('a gente põe todos os pagamentos numa fila', 'comparação', 'Os quatro recibos vão para uma fila sobre um calendário de quatro meses, um por mês; a etiqueta 80 fica fora da fila.', 'Helena `apontar-d`', 'etiqueta 80', 'organizar', 'calendario-meses', 'mover', pose='apontar-d'),
            L('Duas parcelas dão cinquenta', 'comparação', 'Os recibos se agrupam em pares: 50 e depois 100.', 'Helena `contar-dedos`', 'calendário', 'somar', 'recibo', 'separar e juntar', pose='contar-dedos'),
            L('cada parcela é um compromisso', 'comparação', 'Cada mês do calendário ganha um cadeado pequeno.', 'Helena `apresentar`', 'recibos', 'compromisso', 'calendario-meses', 'troca de estado', pose='apresentar'),
            L('mesmo quando a mochila já estiver nas costas de Debinha', 'conjunto', 'Debinha anda com a mochila enquanto as folhas do calendário viram.', 'Debinha `comemorar` curto', 'cadeados', 'o tempo do compromisso', 'calendario-meses', 'troca de estado'),
            L('Agora compare os cem do parcelado com os oitenta à vista', 'comparação', 'O total 100 e a etiqueta 80 lado a lado, na mesma escala.', 'Helena `pensar`', 'calendário', 'comparar', 'total-parcelado', 'comparar lado a lado', pose='pensar'),
            ESCUTA('o que ainda não dá para saber?', 'comparação', 'Nada marca a diferença entre as duas barras.', 4, 'passar a vez', 'total-parcelado'),
        ],
        termina='O total 100 e a etiqueta 80 lado a lado, na mesma escala, sem a diferença marcada.'),
    K + 'a06-p02': dict(
        elenco=['helena', 'dede-crianca', 'zappy'], cenario='banca-cesta',
        objetos=['pacote-figurinhas', 'nota-dez', 'moeda', 'foto-moldura', 'etiquetas-cidade', 'lupa', 'cesta-compras', 'barra-cem', 'barra-cento-dez', 'figurante-jornaleiro'],
        linhas=[
            L('Dedé leva vinte reais à banca', 'conjunto', 'Dedé, de boné azul-marinho, diante da banca, com vinte reais em notas e moedas na mão; o jornaleiro, figurante, atrás do balcão. Helena entra pela esquerda.', 'Helena `apresentar`', 'banca', 'situar', 'cena', 'aparecer', pose='apresentar'),
            L('quatro, oito, doze, dezesseis, vinte', 'comparação', 'Grupos de quatro reais se formam, um por número falado, cada um ao lado de um pacote.', 'Helena `contar-dedos`', 'banca', 'contar grupos', 'pacote-figurinhas', 'contar', pose='contar-dedos'),
            L('o pacote agora custa cinco', 'comparação', 'A foto da compra de antes fica pequena no canto, e os vinte reais se reagrupam em grupos de cinco.', 'Dedé, agora de casaco, expressão `duvida`', 'foto', 'o preço sobe', 'foto-moldura', 'copiar'),
            L('Mesmos vinte reais, mesmos cinco pacotes!', 'comparação', 'O Zappy pousa no toldo da banca, longe dos pacotes, e fala; os grupos de cinco continuam à vista.', 'Zappy fala, animado; Helena, de boca parada', 'foto', 'engano comum do Zappy', 'zappy', 'mover', zappy='falando'),
            L('cabem só quatro', 'comparação', 'Quatro pacotes na mão de Dedé, ao lado da foto com cinco.', 'sem gesto novo', 'foto', 'consequência', 'pacote-figurinhas', 'comparar lado a lado'),
            L('perdeu poder de compra', 'comparação', 'A foto e a cena de agora lado a lado.', 'Helena `apresentar`', 'pacotes', 'nomear', 'foto-moldura', 'comparar lado a lado', pose='apresentar'),
            L('isso tem um nome: inflação', 'conjunto', 'Várias etiquetas da cidade sobem um pouco ao mesmo tempo.', 'Helena `apontar-d`', 'rua', 'nomear', 'etiquetas-cidade', 'troca de estado', pose='apontar-d'),
            L('é preciso acompanhar muitos preços', 'conjunto', 'Uma lupa passa por várias etiquetas, uma por vez.', 'Helena `pensar`', 'rua', 'como se mede', 'lupa', 'trajeto', pose='pensar'),
            L('Ela separou cem reais para a cesta de compras do mês', 'comparação', 'A cesta da família e uma barra de cem.', 'Helena sai do quadro', 'cesta', 'nova situação', 'barra-cem', 'barra em escala fixa'),
            L('a mesma cesta custa cento e dez', 'comparação', 'Uma barra de cento e dez alinhada embaixo da de cem, na mesma escala.', 'sem personagem no quadro', 'barra de cem', 'comparar', 'barra-cento-dez', 'barra em escala fixa'),
            ESCUTA('o que acontece agora?', 'comparação', 'O trecho que passa da barra de cem continua sem marca.', 4, 'passar a vez', 'barra-cento-dez', atuacao='Helena volta, `escuta`'),
        ],
        termina='As barras de cem e de cento e dez alinhadas na mesma escala, sem o trecho que passa marcado.'),
    }),
7: dict(
    objetivo='Separar um preço em reais de uma taxa em por cento ao ano, reconhecer o Copom e explicar o que o PIB conta e o que ele não mostra.',
    bncc='EF05MA06 · EF35LP03 · EF05MA24',
    faca='Abra o Jornal. Compare a taxa das duas edições. Quantos pontos percentuais ela subiu? Depois, escolha o que entra na produção da cidade neste ano.',
    clipes={
    K + 'a07-p01': dict(
        elenco=['helena', 'zappy'], cenario='jornal-copom',
        objetos=['jornal', 'selo-exemplo', 'etiqueta-pao', 'noticia-selic', 'mostrador-ponteiro', 'mesa-copom', 'predio-banco-central', 'cartao-unidade', 'escala-taxa', 'figurantes-copom'],
        linhas=[
            L('O jornal da cidade chegou com duas notícias', 'conjunto', 'Um jornal desenhado com selo de exemplo e as duas notícias recortadas lado a lado. Helena entra pela esquerda.', 'Helena `apresentar`, expressão `curiosa`', 'fundo', 'situar', 'jornal', 'aparecer', pose='apresentar'),
            L('o pão da padaria continua custando dois reais', 'próximo', 'A etiqueta do pão com R$ 2 em destaque.', 'Helena sai do quadro', 'notícia da Selic', 'um preço', 'etiqueta-pao', 'aparecer', plano_alvo='jornal'),
            L('a Selic passou de dez para doze por cento ao ano', 'próximo', 'A notícia da Selic com 10% e 12% ao ano.', 'sem personagem no quadro', 'etiqueta do pão', 'uma taxa', 'noticia-selic', 'aparecer', plano_alvo='jornal'),
            L('Que nome estranho, né?', 'médio', 'Helena volta com a expressão de surpresa por um instante.', 'Helena `surpresa`', 'jornal', 'surpresa', 'helena', 'aparecer', pose='surpresa'),
            L('como um ponteiro', 'médio', 'Um mostrador com ponteiro que mostradores menores acompanham.', 'Helena `apontar-d`', 'jornal', 'analogia', 'mostrador-ponteiro', 'troca de estado', pose='apontar-d'),
            L('Quem decide a Selic é o Copom', 'conjunto', 'Uma mesa com figurantes de terno e blazer diante de um prédio de colunas sem bandeira nem brasão.', 'Helena sai do quadro', 'prédio', 'quem decide', 'mesa-copom', 'aparecer'),
            L('Repare nas unidades', 'comparação', 'Os cartões reais e por cento ao ano em destaque, um de cada vez.', 'Helena volta, `apontar-d`', 'notícias', 'unidades', 'cartao-unidade', 'aparecer', pose='apontar-d'),
            L('de dez até doze são dois passos', 'comparação', 'Um marcador caminha na escala de 10 a 12 em dois passos, e cada passo acende.', 'Helena `contar-dedos`', 'cartões', 'pontos percentuais', 'escala-taxa', 'contar', pose='contar-dedos'),
            L('Então a Selic subiu dois reais?', 'comparação', 'O Zappy pousa no alto da escala, longe dos cartões, e fala; o marcador continua no 12.', 'Zappy fala, curioso; Helena, de boca parada', 'escala', 'engano comum do Zappy', 'zappy', 'mover', zappy='falando'),
            L('não são dois reais', 'comparação', 'O cartão R$ 2 fica riscado ao lado da escala.', 'Helena `apresentar`', 'escala', 'separar as unidades', 'cartao-unidade', 'troca de estado', pose='apresentar'),
            ESCUTA('a padaria é obrigada a aumentar o pão?', 'comparação', 'A etiqueta do pão parada em R$ 2 ao lado da escala, sem seta entre elas.', 4, 'passar a vez', 'etiqueta-pao'),
        ],
        termina='A escala da Selic em 12% e a etiqueta do pão parada em R$ 2, sem seta entre elas.'),
    K + 'a07-p02': dict(
        elenco=['helena'], cenario='rua-manha',
        objetos=['pao', 'barra-pao', 'saco-farinha', 'barra-farinha', 'bicicleta', 'caixa-pib', 'casas-interrogacao', 'figurante-padeiro', 'figurante-mecanico', 'figurantes-familias'],
        linhas=[
            L('Hoje a cidade acordou cedo', 'conjunto', 'A rua da cidade de manhã: padaria aberta, oficina ao lado e famílias na calçada, figurantes. Helena entra pela esquerda.', 'Helena `apresentar`', 'rua', 'situar', 'cena', 'aparecer', pose='apresentar'),
            L('A padaria vendeu cinquenta reais de pão', 'comparação', 'Uma barra de cinquenta ao lado dos pães.', 'Helena sai do quadro', 'rua', 'produção', 'barra-pao', 'barra em escala fixa'),
            L('usou vinte reais de farinha', 'comparação', 'Um saco de farinha com uma barra de vinte, na mesma escala.', 'sem personagem no quadro', 'barra do pão', 'o que entrou no pão', 'barra-farinha', 'barra em escala fixa'),
            ESCUTA('soma os cinquenta do pão e mais os vinte da farinha?', 'comparação', 'A barra da farinha flutua ao lado da barra do pão.', 3, 'participação: decidir', 'barra-farinha', atuacao='Helena volta, `escuta`'),
            L('a farinha já está dentro do pão', 'comparação', 'A barra da farinha encaixa dentro da barra do pão, sem aumentar o tamanho dela.', 'Helena `apontar-d`', 'barra do pão', 'não contar duas vezes', 'barra-farinha', 'separar e juntar', pose='apontar-d'),
            L('como um conserto de bicicleta', 'conjunto', 'O mecânico, figurante, entrega uma bicicleta consertada.', 'Helena `apresentar`', 'padaria', 'serviço', 'bicicleta', 'aparecer', pose='apresentar'),
            L('um número chamado PIB', 'comparação', 'Uma caixa com o rótulo PIB recebe a barra do pão e o conserto.', 'sem gesto novo', 'rua', 'nomear', 'caixa-pib', 'mover'),
            L('este ano a cidade produziu mais', 'comparação', 'A caixa do PIB fica maior que a do ano passado.', 'Helena `pensar`', 'caixa do ano passado', 'comparar anos', 'caixa-pib', 'comparar lado a lado', pose='pensar'),
            ESCUTA('dá para saber se cada família da cidade passou a ganhar mais?', 'comparação', 'Casinhas com pontos de interrogação ao lado da caixa, sem divisão desenhada.', 4, 'passar a vez', 'casas-interrogacao'),
        ],
        termina='As caixas do PIB deste ano e do ano passado e as casinhas com pontos de interrogação, sem divisão desenhada.'),
    }),
8: dict(
    objetivo='Separar o saldo de hoje das previsões, distinguir aporte de rendimento e reconhecer a liquidez pela data da necessidade.',
    bncc='EF04MA03 · EF05MA19 · EF04MA25',
    faca='Como no vídeo: reconstruir o saldo de hoje só com o que entrou e dizer qual foi o rendimento do mês seguinte. Agora outro caso: ligar liquidez, crédito e mercado às pistas e escolher o prazo que serve para amanhã.',
    clipes={
    K + 'a08-p01': dict(
        elenco=['helena', 'debinha-crianca'], cenario='casa-extrato',
        objetos=['extrato', 'barra-saldo', 'bloco-quinze', 'calendario', 'etiqueta-prevista', 'figurante-avo'],
        linhas=[
            L('Debinha está juntando dinheiro para a excursão', 'conjunto', 'Debinha em casa, de roupa de casa, com o extrato de brincadeira na mesa. Helena entra pela esquerda.', 'Helena `apresentar`', 'casa', 'situar', 'cena', 'aparecer', pose='apresentar'),
            L('já tinha vinte reais guardados', 'comparação', 'A barra de saldo com vinte preenchidos.', 'Helena sai do quadro', 'extrato', 'saldo inicial', 'barra-saldo', 'barra em escala fixa'),
            L('Hoje a avó depositou mais quinze', 'comparação', 'Um bloco de quinze entra na barra, com o calendário marcando hoje.', 'a avó, figurante, entrega o depósito', 'vinte de antes', 'aporte', 'bloco-quinze', 'mover'),
            L('Obrigada, vó, a excursão está chegando!', 'conjunto', 'Debinha fala e abraça a avó; o bloco de quinze continua na barra.', 'Debinha fala, `comemorar` curto', 'barra', 'o que ela sente', 'debinha-crianca', 'troca de estado', voz='debinha-crianca', tom='[warmly]'),
            L('rendimento previsto de dois reais', 'comparação', 'Uma etiqueta tracejada de dois fica fora da barra, presa à folha do mês que vem.', 'sem gesto novo', 'barra', 'previsão', 'etiqueta-prevista', 'aparecer'),
            ESCUTA('Quanto ela tem hoje, de verdade?', 'comparação', 'A etiqueta fora da barra.', 3, 'participação: calcular', 'barra-saldo', atuacao='Helena volta, `escuta`'),
            L('Hoje são trinta e cinco', 'comparação', 'Contorno na barra com vinte e quinze e o número 35.', 'Helena `contar-dedos`', 'etiqueta', 'conferir', 'barra-saldo', 'contorno progressivo', pose='contar-dedos'),
            L('repare que todo o aumento de hoje veio do aporte', 'comparação', 'O bloco de quinze pisca uma vez.', 'Helena `apontar-d`', 'barra', 'origem do aumento', 'bloco-quinze', 'troca de estado', pose='apontar-d'),
            L('O aviso fala de outra coisa, o rendimento', 'comparação', 'A etiqueta tracejada ganha o rótulo rendimento e continua fora.', 'Helena `apresentar`', 'barra', 'nomear', 'etiqueta-prevista', 'aparecer', pose='apresentar'),
            L('Um mês depois, o extrato mostra trinta e sete reais', 'comparação', 'A folha do calendário vira e o extrato mostra 37, sem nenhuma linha nova de depósito.', 'Helena `pensar`', 'barra', 'nova situação', 'extrato', 'troca de estado', pose='pensar'),
            ESCUTA('De onde veio essa diferença', 'comparação', 'Nenhum bloco destacado.', 4, 'passar a vez', 'barra-saldo'),
        ],
        termina='O extrato com 37, sem linha nova de depósito e sem nenhum bloco destacado.'),
    K + 'a08-p02': dict(
        elenco=['helena', 'dede-crianca'], cenario='mesa-caixas',
        objetos=['calendario-semana', 'onibus', 'caixa-aberta', 'caixa-cadeado', 'linha-data', 'lugares-vazios'],
        linhas=[
            L('O passeio da escola é na sexta', 'conjunto', 'Dedé, de mochila azul, diante de um calendário da semana com a sexta marcada por um ônibus desenhado. Helena entra pela esquerda.', 'Helena `apresentar`', 'casa', 'situar', 'calendario-semana', 'aparecer', pose='apresentar'),
            L('Ele pode guardar esse dinheiro em dois lugares', 'comparação', 'Duas caixas na mesa: a primeira aberta e a segunda com um cadeado e um calendário pendurado.', 'Helena sai do quadro', 'calendário', 'duas opções', 'caixa-aberta', 'comparar lado a lado'),
            L('só pode sair no fim do mês', 'comparação', 'O calendário da segunda caixa mostra o último dia do mês marcado, depois da sexta.', 'sem personagem no quadro', 'primeira caixa', 'prazo', 'caixa-cadeado', 'aparecer'),
            ESCUTA('Qual dos dois serve para o passeio?', 'comparação', 'As duas caixas paradas.', 3, 'participação: escolher', 'caixa-cadeado', atuacao='Helena volta, `escuta`'),
            L('o dinheiro ainda estaria preso na sexta', 'comparação', 'Uma linha vertical na sexta passa pelas duas caixas: a primeira aberta, a segunda ainda trancada.', 'Helena `apontar-d`', 'caixas', 'conferir pela data', 'linha-data', 'trajeto', pose='apontar-d'),
            L('tem um nome: liquidez', 'comparação', 'A primeira caixa ganha contorno e o rótulo liquidez.', 'Helena `apresentar`', 'segunda caixa', 'nomear', 'caixa-aberta', 'contorno progressivo', pose='apresentar'),
            L('a data não é a única coisa que pode dar errado', 'comparação', 'As duas caixas se afastam, e aparecem dois lugares vazios ao lado do calendário.', 'Helena `pensar`', 'calendário', 'abrir a pergunta', 'lugares-vazios', 'aparecer', pose='pensar'),
            ESCUTA('o que mais pode acontecer com ele?', 'comparação', 'Os dois lugares vazios pulsando, sem ícone nem palavra.', 4, 'passar a vez', 'lugares-vazios'),
        ],
        termina='As duas caixas, o calendário e dois lugares vazios pulsando ao lado, sem ícone nem palavra.'),
    }),
9: dict(
    objetivo='Classificar regras de renda fixa e separar as referências de juros das referências de preços.',
    bncc='EF05MA06 · EF35LP03 · EF04MA27',
    faca='Como no vídeo: classificar as três regras com a legenda e apontar a que ainda soma uma taxa fixa quando a inflação muda. Agora outro caso: montar a legenda das referências e dizer se uma notícia de preços basta para calcular um contrato que segue o CDI.',
    clipes={
    K + 'a09-p01': dict(
        elenco=['helena', 'zappy'], cenario='mesa-contratos',
        objetos=['barra-azul', 'barra-dourada', 'seta-emprestimo', 'seta-volta', 'cartao-contrato', 'selo-exemplo', 'legenda-lateral', 'cadeado', 'ponteiro', 'figurante-familia'],
        linhas=[
            L('Lembra do empréstimo de Dedé', 'médio', 'A barra azul e as barrinhas douradas da aula de juros aparecem pequenas por um instante.', 'Helena `apresentar`', 'fundo', 'retomar', 'barra-azul', 'aparecer', pose='apresentar'),
            L('quem aplica o dinheiro é quem empresta', 'conjunto', 'Uma seta sai da família, figurante, e vai até um prédio sem logotipo; uma seta tracejada volta.', 'Helena `apontar-d`', 'prédio', 'quem empresta', 'seta-emprestimo', 'trajeto', pose='apontar-d'),
            L('Então quem aplica vira o banco da história?', 'conjunto', 'O Zappy pousa na ponta da seta, longe do prédio, e fala; as duas setas continuam à vista.', 'Zappy fala, curioso; Helena, de boca parada', 'setas', 'a pergunta do Zappy', 'zappy', 'mover', zappy='falando'),
            L('Na mesa estão três contratos de brincadeira', 'superior', 'Três cartões de contrato na mesa, com selo de exemplo, e uma legenda lateral vazia.', 'Helena sai do quadro', 'mesa', 'situar', 'cartao-contrato', 'aparecer', plano_alvo='mesa'),
            L('como um cadeado', 'superior', 'O 9% do primeiro cartão ganha um cadeado, e o cadeado vai para a legenda com a palavra prefixada.', 'sem personagem no quadro', 'outros cartões', 'prefixada', 'cadeado', 'mover', plano_alvo='mesa'),
            L('O segundo paga cem por cento do CDI', 'superior', 'O 100% e o nome CDI aparecem separados no segundo cartão.', 'Helena volta, `apontar-d`', 'legenda', 'percentual e referência', 'cartao-contrato', 'separar e juntar', pose='apontar-d', plano_alvo='mesa'),
            L('o contrato acompanha esse ponteiro', 'superior', 'Um ponteiro balança sobre o CDI e vai para a legenda com a palavra pós-fixada.', 'sem gesto novo', 'primeiro cartão', 'pós-fixada', 'ponteiro', 'mover', plano_alvo='mesa'),
            L('E o terceiro junta as duas coisas', 'superior', 'O IPCA ganha um ponteiro e o 4% um cadeado, cada um com sua cor e sua forma; os dois juntos vão para a legenda com a palavra híbrida.', 'Helena `apresentar`', 'outros cartões', 'híbrida', 'cartao-contrato', 'separar e juntar', pose='apresentar', plano_alvo='mesa'),
            L('ainda precisa conseguir pagar', 'médio', 'A seta de volta ganha um ponto de interrogação.', 'Helena `pensar`', 'cartões', 'limite da regra', 'seta-volta', 'troca de estado', pose='pensar'),
            ESCUTA('que parte da regra continua igual?', 'superior', 'O terceiro cartão com os dois pedaços no mesmo destaque, nenhum marcado.', 4, 'passar a vez', 'cartao-contrato', plano_alvo='mesa'),
        ],
        termina='Os três cartões com a legenda montada; no terceiro, ponteiro e cadeado com o mesmo destaque, nenhum marcado.'),
    K + 'a09-p02': dict(
        elenco=['helena'], cenario='mesa-siglas',
        objetos=['cartao-sigla', 'meme-sopa-letrinhas', 'grupo-ponteiro', 'grupo-cesta', 'jornal', 'cartao-contrato'],
        linhas=[
            L('Nos contratos e nas notícias aparecem umas letras juntas', 'superior', 'Quatro cartões de sigla soltos na mesa: Selic, CDI, IPCA e IGP-M; Helena em plano médio no canto.', 'Helena `apresentar`, expressão `curiosa`', 'mesa', 'situar', 'cartao-sigla', 'aparecer', pose='apresentar', plano_alvo='mesa'),
            L('Parece sopa de letrinhas, né?', 'médio', 'Meme vetorial de 2 s: uma tigela de sopa com letrinhas boiando.', 'Helena `surpresa` e sorri', 'fundo', 'humor', 'meme-sopa-letrinhas', 'troca de estado', pose='surpresa'),
            L('esses números são de dois tipos', 'superior', 'A mesa ganha dois grupos vazios, um com o desenho de um ponteiro e outro com uma cesta de mercado.', 'Helena sai do quadro', 'cartões', 'dois grupos', 'grupo-ponteiro', 'aparecer', plano_alvo='mesa'),
            L('Uns acompanham os juros, como um ponteiro', 'superior', 'O grupo do ponteiro pisca uma vez.', 'sem personagem no quadro', 'grupo da cesta', 'juros', 'grupo-ponteiro', 'troca de estado', plano_alvo='mesa'),
            L('como uma cesta de mercado', 'superior', 'O grupo da cesta pisca uma vez.', 'sem personagem no quadro', 'grupo do ponteiro', 'preços', 'grupo-cesta', 'troca de estado', plano_alvo='mesa'),
            L('Lembra da Selic, da notícia do Copom?', 'médio', 'O recorte do jornal da aula 7 aparece pequeno no canto.', 'Helena volta, `apontar-d`', 'mesa', 'retomar', 'jornal', 'aparecer', pose='apontar-d'),
            L('vai para o lado do ponteiro', 'superior', 'O cartão Selic desliza para o grupo do ponteiro; os outros continuam soltos.', 'Helena `apresentar`', 'outros cartões', 'modelar um caso', 'cartao-sigla', 'mover', pose='apresentar', plano_alvo='mesa'),
            L('o contrato da avó de Debinha segue o CDI', 'comparação', 'Um cartão de contrato com o nome CDI e, ao lado, um jornal com uma seta para cima sobre uma cesta.', 'Helena `pensar`', 'grupos', 'nova situação', 'cartao-contrato', 'comparar lado a lado', pose='pensar'),
            ESCUTA('dá para saber quanto o contrato rendeu?', 'comparação', 'Contrato e jornal lado a lado, sem ligação entre eles.', 4, 'passar a vez', 'cartao-contrato'),
        ],
        termina='O cartão Selic no grupo do ponteiro, os outros três soltos, e o contrato do CDI ao lado do jornal, sem ligação.'),
    }),
10: dict(
    objetivo='Distinguir poupar da poupança, comparar a data de acesso com a do rendimento e reconhecer o título público como empréstimo ao governo.',
    bncc='EF05MA19 · EF35LP03 · EF04MA03',
    faca='Como no vídeo: posicionar o depósito, a retirada antecipada e o aniversário e dizer o que leva quem retirou no dia vinte. Agora outro caso: ligar os títulos às suas características e dizer quem recebe o empréstimo em todos.',
    clipes={
    K + 'a10-p01': dict(
        elenco=['helena', 'debinha-crianca'], cenario='casa-calendario',
        objetos=['cofrinho', 'gaveta', 'predio-banco', 'caderneta', 'moeda', 'calendario-dois-meses', 'bolo-aniversario', 'linha-tempo', 'figurante-avo'],
        linhas=[
            L('Poupar é guardar uma parte do dinheiro para depois', 'conjunto', 'Um cofrinho, uma gaveta e um prédio de banco sem logotipo, lado a lado. Helena entra pela esquerda.', 'Helena `apresentar`', 'casa', 'situar', 'cofrinho', 'aparecer', pose='apresentar'),
            L('Já a poupança é um lugar do banco', 'conjunto', 'Só o prédio do banco fica em destaque, com uma caderneta desenhada.', 'Helena `apontar-d`', 'cofrinho e gaveta', 'nomear', 'caderneta', 'troca de estado', pose='apontar-d'),
            L('uma é o que você faz, e a outra é onde o dinheiro fica', 'comparação', 'A mão de Debinha põe uma moeda no cofrinho de um lado, e a caderneta fica do outro.', 'Debinha, de roupa de casa, põe a moeda', 'caderneta', 'distinguir', 'cofrinho', 'comparar lado a lado'),
            L('Até o dinheiro faz aniversário!', 'conjunto', 'Debinha fala, rindo, ao lado da caderneta.', 'Debinha fala, `surpresa`', 'cofrinho', 'o que ela sente', 'debinha-crianca', 'troca de estado', voz='debinha-crianca'),
            L('guardou dinheiro na poupança no dia cinco de março', 'superior', 'Um calendário de março e abril lado a lado, com o dia 5 de março marcado; a avó, figurante, entrega o depósito.', 'Helena sai do quadro', 'abril', 'depósito', 'calendario-dois-meses', 'aparecer', plano_alvo='calendário'),
            L('cinco de abril', 'superior', 'Um bolo de aniversário pequeno no dia 5 de abril.', 'sem personagem no quadro', 'março', 'aniversário', 'bolo-aniversario', 'aparecer', plano_alvo='calendário'),
            L('uma linha liga um dia cinco ao outro', 'superior', 'A linha se desenha de um dia 5 ao outro.', 'sem personagem no quadro', 'calendário', 'ciclo', 'linha-tempo', 'contorno progressivo', plano_alvo='calendário'),
            L('no dia vinte de março, a família precisou do dinheiro', 'superior', 'O dia 20 de março pisca uma vez, e a linha se divide em dois caminhos.', 'Helena volta, `pensar`', 'bolo', 'nova situação', 'linha-tempo', 'troca de estado', pose='pensar', plano_alvo='calendário'),
            L('Ela pode tirar tudo nesse dia', 'superior', 'No caminho de cima, a caderneta abre e o dinheiro sai no dia 20.', 'Helena `apontar-d`', 'caminho de baixo', 'acesso', 'caderneta', 'mover', pose='apontar-d', plano_alvo='calendário'),
            ESCUTA('leva o quê para casa?', 'superior', 'Os dois caminhos parados, nada marcado no bolo.', 4, 'passar a vez', 'bolo-aniversario', plano_alvo='calendário'),
        ],
        termina='O calendário de março e abril com os dois caminhos parados e o bolo do dia 5 de abril sem nada marcado.'),
    K + 'a10-p02': dict(
        elenco=['helena', 'debinha-crianca'], cenario='rua-governo',
        objetos=['escola', 'posto-saude', 'pracinha', 'predio-governo', 'balao-contas', 'seta-emprestimo', 'legenda-regras', 'cartao-titulo', 'figurante-avo', 'figurante-vizinho', 'figurante-familia'],
        linhas=[
            L('Sabe a escola pública, o posto de saúde e a pracinha?', 'conjunto', 'A rua da cidade com a escola, o posto de saúde e a pracinha, sem bandeira nem brasão. Helena entra pela esquerda.', 'Helena `apresentar`, expressão `curiosa`', 'rua', 'situação conhecida', 'cena', 'aparecer', pose='apresentar'),
            L('o governo precisa de dinheiro emprestado', 'conjunto', 'Um prédio de colunas sem bandeira, brasão nem texto, com um balão de contas a pagar.', 'Helena `pensar`', 'rua', 'motivo', 'predio-governo', 'aparecer', pose='pensar'),
            L('Siga a seta', 'conjunto', 'Uma seta sai da família, figurante, e chega ao prédio; uma seta tracejada de outra cor faz o caminho de volta.', 'Helena sai do quadro', 'prédio', 'empréstimo', 'seta-emprestimo', 'trajeto'),
            L('Os títulos podem ter regras diferentes', 'médio', 'O cadeado e o ponteiro da legenda da aula 9 aparecem pequenos ao lado do prédio.', 'Helena volta, `apontar-d`', 'setas', 'retomar', 'legenda-regras', 'aparecer', pose='apontar-d'),
            L('alguns têm um objetivo no próprio nome', 'comparação', 'Dois cartões de título sem nome, um com um livro e uma mochila e outro com uma cadeira de balanço.', 'Helena `apresentar`', 'prédio', 'objetivos', 'cartao-titulo', 'comparar lado a lado', pose='apresentar'),
            L('A avó de Debinha comprou um título pensando nos estudos da neta', 'conjunto', 'A avó entrega um cartão de título; Debinha, de roupa de casa, ao lado.', 'Debinha olha a avó, expressão `curiosa`', 'prédio', 'nova situação', 'cartao-titulo', 'mover'),
            L('Um vizinho comprou outro', 'conjunto', 'O vizinho, figurante, entrega o outro cartão.', 'sem gesto novo', 'avó', 'outra situação', 'cartao-titulo', 'mover'),
            ESCUTA('também muda de um título para o outro?', 'conjunto', 'As duas setas desenhadas pela metade, sem chegar a nenhum destino.', 4, 'passar a vez', 'seta-emprestimo', atuacao='Helena volta, `escuta`'),
        ],
        termina='Os dois cartões de título com as setas desenhadas pela metade, sem destino destacado.'),
    }),
11: dict(
    objetivo='Seguir o dinheiro até quem assumiu a dívida, separar dívida de participação e reconhecer a proteção do FGC com regras e limite.',
    bncc='EF35LP03 · EF04MA03 · EF05MA07',
    faca='Como no vídeo: achar os três papéis de dívida e deixar a ação de fora, e dizer como muda o papel de quem troca a debênture pela ação. Agora outro caso: somar só os depósitos protegidos do mesmo grupo e dizer se trocar o nome do produto cria outro limite.',
    clipes={
    K + 'a11-p01': dict(
        elenco=['helena'], cenario='cartoes-setas',
        objetos=['cartao-cdb', 'cartao-rdc', 'cartao-debenture', 'cartao-acao', 'selo-exemplo', 'seta-emprestimo', 'seta-volta', 'predio-banco', 'casa-cooperativa', 'fabrica-bicicletas', 'meme-pizza'],
        linhas=[
            L('quem ficou com o dinheiro e prometeu devolver?', 'superior', 'Três cartões na mesa, com selo de exemplo, e uma seta que espera; Helena em plano médio no canto.', 'Helena `apresentar`, expressão `curiosa`', 'mesa', 'pergunta de entrada', 'cartao-cdb', 'aparecer', pose='apresentar', plano_alvo='mesa'),
            L('Num CDB, a pessoa empresta para um banco', 'superior', 'A seta sai do cartão CDB até um prédio de banco sem logotipo.', 'Helena `apontar-d`', 'outros cartões', 'seguir a seta', 'seta-emprestimo', 'trajeto', pose='apontar-d', plano_alvo='mesa'),
            L('Num RDC, empresta para uma cooperativa de crédito', 'superior', 'Outra seta sai do cartão RDC até uma casa com várias pessoas lado a lado, a cooperativa.', 'sem gesto novo', 'seta do CDB', 'cooperativa', 'seta-emprestimo', 'trajeto', plano_alvo='mesa'),
            L('um papel chamado debênture', 'superior', 'A terceira seta sai do cartão debênture até a fábrica de bicicletas.', 'Helena sai do quadro', 'outras setas', 'empresa', 'fabrica-bicicletas', 'trajeto', plano_alvo='mesa'),
            L('quem empresta é credor', 'superior', 'As três setas ganham uma seta tracejada de volta.', 'Helena volta, `apresentar`', 'cartões', 'credor', 'seta-volta', 'contorno progressivo', pose='apresentar', plano_alvo='mesa'),
            L('Já a ação é diferente', 'superior', 'Um quarto cartão, ação, aparece sem seta.', 'Helena `pensar`', 'setas', 'contraste', 'cartao-acao', 'aparecer', pose='pensar', plano_alvo='mesa'),
            L('como uma fatia de pizza', 'médio', 'Meme vetorial de 2 s: uma pizza com o desenho da fábrica, e uma fatia sai.', 'Helena `apresentar`', 'fundo', 'analogia', 'meme-pizza', 'troca de estado', pose='apresentar'),
            L('Quem tem uma ação é sócio', 'superior', 'A fatia vai para o cartão ação.', 'sem gesto novo', 'cartões de dívida', 'sócio', 'cartao-acao', 'mover', plano_alvo='mesa'),
            ESCUTA('o papel dela muda como?', 'superior', 'O cartão debênture e o cartão ação lado a lado, sem seta entre eles.', 4, 'passar a vez', 'cartao-acao', plano_alvo='mesa'),
        ],
        termina='Os três cartões de dívida com suas setas e o cartão ação ao lado do cartão debênture, sem seta entre eles.'),
    K + 'a11-p02': dict(
        elenco=['helena', 'zappy'], cenario='vitrine-escudo',
        objetos=['cartao-cdb', 'cartao-rdb', 'cartao-acao', 'seta-volta', 'escudo-fgc', 'folha-regras', 'predio-banco', 'faixa-grupo', 'ficha'],
        linhas=[
            L('Lembra do CDB', 'médio', 'O cartão CDB com a seta de volta tracejada do banco.', 'Helena `apresentar`', 'fundo', 'retomar', 'cartao-cdb', 'aparecer', pose='apresentar'),
            L('E se o banco quebrar e não conseguir devolver?', 'comparação', 'O Zappy pousa ao lado do cartão, longe da seta, e fala; a seta de volta se apaga.', 'Zappy fala, preocupado; Helena, de boca parada', 'cartão', 'a pergunta do Zappy', 'seta-volta', 'troca de estado', zappy='falando'),
            L('existe uma proteção chamada FGC', 'comparação', 'Um escudo com as letras FGC cobre o cartão CDB.', 'Helena `apresentar`', 'banco', 'nomear', 'escudo-fgc', 'aparecer', pose='apresentar'),
            L('até um limite', 'comparação', 'O escudo ganha uma marca de altura, como uma régua.', 'sem gesto novo', 'cartão', 'limite', 'escudo-fgc', 'troca de estado'),
            L('Só que o escudo tem regras escritas', 'comparação', 'Uma folha de regras com três ícones em linha (produto, pessoa e limite), sem texto miúdo.', 'Helena `apontar-d`', 'escudo', 'regras', 'folha-regras', 'aparecer', pose='apontar-d'),
            L('a ação, por exemplo, fica de fora', 'comparação', 'O cartão ação aparece ao lado, fora do escudo.', 'Helena sai do quadro', 'escudo', 'fora da cobertura', 'cartao-acao', 'aparecer'),
            L('Um grupo é como uma família de bancos com o mesmo dono', 'conjunto', 'Três prédios de banco com toldos de cores diferentes, ligados por uma faixa com o mesmo desenho.', 'sem personagem no quadro', 'cartões', 'grupo', 'faixa-grupo', 'contorno progressivo'),
            L('Imagine um escudo que cobre até dez fichas', 'comparação', 'Doze fichas atrás de um escudo da altura de dez; duas ficam acima da borda.', 'Helena volta, `contar-dedos`', 'prédios', 'limite em fichas', 'ficha', 'contar', pose='contar-dedos'),
            ESCUTA('ou os dois contam juntos?', 'comparação', 'Os cartões CDB e RDB dentro da faixa do mesmo grupo, e o escudo parado acima, sem cobrir nenhum.', 4, 'passar a vez', 'escudo-fgc'),
        ],
        termina='Os cartões CDB e RDB dentro da faixa do mesmo grupo e o escudo do FGC parado acima, sem cobrir nenhum.'),
    }),
12: dict(
    objetivo='Calcular um resultado bruto de uma ação sem prometer ganho e separar a bolsa, o lugar, do Ibovespa, o número que resume.',
    bncc='EF05MA07 · EF05MA22 · EF05MA24',
    faca='Abra Investimentos. Acompanhe a compra, o dividendo e a venda. Quanto mudou o dinheiro do Dedé? Depois, monte o painel da feira com o lugar, o placar e as duas lojas.',
    clipes={
    K + 'a12-p01': dict(
        elenco=['helena', 'dede-crianca'], cenario='sorveteria',
        objetos=['meme-pizza', 'fachada-quebra-cabeca', 'sol', 'linha-tempo', 'barra-resultado', 'etiqueta', 'figurantes-fila'],
        linhas=[
            L('Lembra da fatia de pizza?', 'médio', 'A pizza da aula anterior aparece por um instante no canto.', 'Helena `apresentar`', 'fundo', 'retomar', 'meme-pizza', 'aparecer', pose='apresentar'),
            L('Dedé comprou uma ação da sorveteria da cidade por cinquenta reais', 'conjunto', 'A fachada da sorveteria vira um quebra-cabeça; um pedacinho vai para a mão de Dedé, e cinquenta reais vão para o balcão.', 'Helena sai do quadro; Dedé recebe o pedacinho', 'rua', 'comprar a parte', 'fachada-quebra-cabeca', 'mover'),
            L('No verão, a sorveteria vendeu bastante', 'conjunto', 'Sol e fila de figurantes, de roupa de verão, na porta da sorveteria.', 'sem gesto novo', 'fachada', 'lucro', 'sol', 'aparecer'),
            L('Dedé recebeu quatro reais', 'comparação', 'Quatro reais entram na carteira de Dedé, e uma linha do tempo com compra e dividendo aparece embaixo.', 'Dedé `comemorar` curto', 'sorveteria', 'dividendo', 'linha-tempo', 'aparecer'),
            L('Meses depois, Dedé vendeu a ação por quarenta e oito', 'comparação', 'A linha do tempo ganha a venda.', 'Dedé, de casaco, entrega o pedacinho', 'compra e dividendo', 'venda', 'linha-tempo', 'aparecer'),
            L('Ah, não, perdi dois reais!', 'comparação', 'Dedé fala, com a mão na testa; a linha do tempo continua parada.', 'Dedé fala, expressão `duvida`', 'linha do tempo', 'o que ele sente', 'dede-crianca', 'troca de estado', voz='dede-crianca'),
            ESCUTA('Então ele perdeu dinheiro?', 'comparação', 'A linha do tempo parada.', 3, 'participação: prever', 'linha-tempo', atuacao='Helena volta, `escuta`'),
            L('junte tudo o que voltou para ele', 'comparação', 'A venda e o dividendo se juntam numa barra de 52, ao lado da barra de 50 da compra, na mesma escala.', 'Helena `contar-dedos`', 'linha do tempo', 'juntar', 'barra-resultado', 'barra em escala fixa', pose='contar-dedos'),
            L('sobraram dois reais, sem contar taxas', 'comparação', 'O pedaço que passa da barra de 50 ganha contorno.', 'Helena `apontar-d`', 'barras', 'conferir', 'barra-resultado', 'contorno progressivo', pose='apontar-d'),
            L('o preço que a ação teve depois da venda não entra', 'comparação', 'Uma etiqueta de preço mais adiante na linha do tempo fica apagada, sem número.', 'Helena `pensar`', 'barras', 'o que não entrou', 'etiqueta', 'troca de estado', pose='pensar'),
            ESCUTA('como ficaria a conta?', 'comparação', 'A etiqueta da venda tracejada, sem número novo.', 4, 'passar a vez', 'linha-tempo'),
        ],
        termina='A linha do tempo com a compra, o dividendo e a venda tracejada, sem número novo.'),
    K + 'a12-p02': dict(
        elenco=['helena'], cenario='feira-bolsa',
        objetos=['pedacinhos-lojas', 'feira-pedacinhos', 'painel-ficticio', 'cartao-b3', 'cartao-ibovespa', 'contorno-tracejado', 'meme-placar', 'jogadores', 'cartoes-virados'],
        linhas=[
            L('Onde as pessoas compram e vendem pedacinhos de empresas?', 'médio', 'Pedacinhos de várias lojas da cidade flutuam ao lado de Helena.', 'Helena `apresentar`, expressão `curiosa`', 'fundo', 'pergunta de entrada', 'pedacinhos-lojas', 'aparecer', pose='apresentar'),
            L('Num lugar parecido com uma feira', 'conjunto', 'Uma feira em que figurantes trocam cartões de pedacinhos, que vira um painel de computadores fictício, sem botão de compra nem número real.', 'Helena sai do quadro', 'feira', 'analogia', 'feira-pedacinhos', 'troca de estado'),
            L('a bolsa se chama B3', 'conjunto', 'O cartão B3 aparece sobre o painel, com um contorno tracejado em volta do lugar.', 'sem personagem no quadro', 'painel', 'nomear o lugar', 'cartao-b3', 'contorno progressivo'),
            L('Ele não é um lugar', 'comparação', 'O cartão Ibovespa aparece do outro lado, fora do contorno.', 'Helena volta, `apontar-d`', 'cartão B3', 'outro nome', 'cartao-ibovespa', 'aparecer', pose='apontar-d'),
            L('como o placar de um time', 'médio', 'Meme vetorial de 2 s: um placar de futebol com o time na frente.', 'Helena `apresentar`', 'cartões', 'analogia', 'meme-placar', 'troca de estado', pose='apresentar'),
            L('não conta o que cada jogador fez', 'comparação', 'Os jogadores lado a lado, de costas, sem mostrar quem jogou bem.', 'Helena `pensar`', 'placar', 'limite do índice', 'jogadores', 'aparecer', pose='pensar'),
            L('Imagine duas lojas nessa feira', 'conjunto', 'Duas fachadas entram com as setas ainda cobertas.', 'sem gesto novo', 'cartões B3 e Ibovespa', 'comparar as lojas', 'cartoes-virados', 'mover'),
            L('Hoje o jornal disse que o Ibovespa subiu', 'comparação', 'O cartão Ibovespa ganha uma seta para cima.', 'sem gesto novo', 'jogadores', 'nova situação', 'cartao-ibovespa', 'troca de estado'),
            ESCUTA('dá para dizer que todas as ações do grupo subiram?', 'comparação', 'As ações do grupo cobertas por cartões virados.', 4, 'passar a vez', 'cartoes-virados'),
        ],
        termina='O cartão Ibovespa com a seta para cima e as ações do grupo cobertas por cartões virados.'),
    }),
13: dict(
    objetivo='Comparar ofertas pelo total com frete e desconto, parar diante de um pedido de senha e achar a palavra que decide uma pergunta.',
    bncc='EF04MA25 · EF35LP03 · EF04MA03',
    faca='Agora, no Mercado, a compra é um par de tênis. Compare os carrinhos com a entrega e o desconto. Depois, veja se a mensagem é segura. Por fim, descubra qual valor é o empréstimo, qual é o juro e qual é o total.',
    clipes={
    K + 'a13-p01': dict(
        elenco=['helena', 'debinha-crianca'], cenario='computador-casa',
        objetos=['computador', 'quadro-tres-colunas', 'anuncio-mochila', 'relogio-contagem', 'pagina-loja', 'selo-entrega', 'linha-frete', 'quadro-quatro-colunas', 'balao-mensagem', 'cadeado', 'figurante-avo'],
        linhas=[
            L('Debinha e a avó estão escolhendo uma mochila pela internet', 'conjunto', 'Mesa de casa: Debinha, de uniforme da escola, e a avó, figurante, diante de um computador desenhado. Helena entra pela esquerda.', 'Helena `apresentar`; Debinha, expressão `curiosa`', 'casa', 'situar', 'cena', 'aparecer', pose='apresentar'),
            L('Lembra da caixa de tintas com frete?', 'médio', 'O quadro de preço, frete e total da aula 3 aparece pequeno por um instante.', 'Helena `apontar-d` para o quadro', 'computador', 'retomar', 'quadro-tres-colunas', 'aparecer', pose='apontar-d'),
            L('um anúncio pisca', 'próximo', 'A página da loja A com a mochila e um relógio de contagem, sem marca, link ou botão.', 'Helena sai do quadro', 'mesa', 'pressão', 'anuncio-mochila', 'troca de estado', plano_alvo='tela'),
            L('Corre, vó, antes que acabe!', 'conjunto', 'Debinha fala, apontando o relógio de contagem; a avó continua sentada.', 'Debinha fala, apressada', 'tela', 'a pressa dela', 'debinha-crianca', 'troca de estado', voz='debinha-crianca', tom='[excited]'),
            L('Na loja B, a mesma mochila custa cinquenta', 'comparação', 'A página da loja B ao lado, com o selo de entrega incluída.', 'sem personagem no quadro', 'loja A', 'comparar', 'pagina-loja', 'comparar lado a lado'),
            ESCUTA('Qual parece mais barata?', 'comparação', 'As duas etiquetas paradas.', 3, 'participação: prever', 'anuncio-mochila', atuacao='Helena volta, `escuta`'),
            L('a loja A cobra quinze de frete', 'detalhe', 'A linha do frete aparece embaixo do preço de A.', 'Helena `apontar-d`', 'etiquetas', 'achar o dado escondido', 'linha-frete', 'aparecer', pose='apontar-d', plano_alvo='linha do frete'),
            L('quarenta mais quinze dão cinquenta e cinco', 'comparação', 'Um quadro com preço, frete, desconto e total abre uma coluna por vez, só na linha A.', 'Helena `contar-dedos`', 'linha B', 'juntar', 'quadro-quatro-colunas', 'aparecer', pose='contar-dedos'),
            L('tire o desconto uma vez só', 'comparação', 'O desconto de cinco sai do total uma única vez, e o total vira 50.', 'Helena `apresentar`', 'preço e frete', 'desconto', 'quadro-quatro-colunas', 'separar e juntar', pose='apresentar'),
            L('as lojas empatam', 'comparação', 'Os totais 50 e 50 lado a lado, na mesma escala.', 'sem gesto novo', 'quadro', 'conferir', 'quadro-quatro-colunas', 'comparar lado a lado'),
            L('chega uma mensagem', 'próximo', 'Um balão de mensagem desenhado com um cadeado e a palavra senha, sem link, botão ou campo de dados.', 'Debinha `surpresa`', 'quadro', 'pressão', 'balao-mensagem', 'aparecer', plano_alvo='tela'),
            L('O certo é parar', 'conjunto', 'Debinha tira as mãos do teclado e se vira para a avó, que se aproxima.', 'Helena `apresentar`', 'tela', 'proteger os dados', 'figurante-avo', 'troca de estado', pose='apresentar'),
            ESCUTA('O que você faria se recebesse essa mensagem?', 'conjunto', 'A mensagem fica parada. Nenhum campo para digitar.', 3, 'pensar na própria decisão', 'balao-mensagem', atuacao='Helena em `escuta`'),
        ],
        termina='Debinha longe do teclado, a mensagem parada e Helena em escuta.'),
    K + 'a13-p02': dict(
        elenco=['helena', 'dede-crianca', 'zappy'], cenario='mesa-figurinhas',
        objetos=['balao-pergunta', 'figurinhas', 'icone-olho', 'icone-sublinhado', 'icone-lupa', 'icone-visto', 'cartao-questao', 'figurante-amigo'],
        linhas=[
            L('Numa prova ou num jogo', 'médio', 'Helena em plano médio, com um balão de pergunta ao lado.', 'Helena `apresentar`', 'fundo', 'situar', 'balao-pergunta', 'aparecer', pose='apresentar'),
            L('Dedé tinha trinta figurinhas', 'superior', 'Dedé à mesa com trinta figurinhas em três montes de dez; um amigo, figurante, entrega mais doze.', 'Helena sai do quadro', 'mesa', 'situar', 'figurinhas', 'mover', plano_alvo='mesa'),
            L('quantas figurinhas ele ganhou?', 'superior', 'A pergunta num balão grande, com a palavra ganhou sublinhada.', 'sem personagem no quadro', 'figurinhas', 'ler a pergunta', 'balao-pergunta', 'aparecer', plano_alvo='mesa'),
            L('Trinta mais doze, ele ganhou quarenta e duas!', 'superior', 'O Zappy pousa na borda da mesa, longe das figurinhas, e fala; os montes continuam separados.', 'Zappy fala, animado; Helena, de boca parada', 'figurinhas', 'engano comum do Zappy', 'zappy', 'mover', plano_alvo='mesa', zappy='falando'),
            ESCUTA('qual é a palavra que decide?', 'superior', 'As figurinhas paradas.', 3, 'participação: achar a palavra', 'balao-pergunta', atuacao='Helena volta, `escuta`', plano_alvo='mesa'),
            L('É ganhou', 'superior', 'Contorno só nas doze figurinhas do amigo.', 'Helena `apontar-d`', 'trinta figurinhas', 'conferir', 'figurinhas', 'contorno progressivo', pose='apontar-d', plano_alvo='mesa'),
            L('quarenta e duas responderia outra pergunta', 'superior', 'Um segundo balão, com quantas ficou, aparece apagado ao lado.', 'Helena `pensar`', 'figurinhas', 'outra pergunta', 'balao-pergunta', 'aparecer', pose='pensar', plano_alvo='mesa'),
            L('vale seguir quatro passos', 'médio', 'Quatro ícones em fila, sem relógio nem nota: um olho lendo, um sublinhado, uma lupa nos dados e um visto de conferir.', 'Helena `contar-dedos` até quatro', 'mesa', 'estratégia', 'icone-lupa', 'aparecer', pose='contar-dedos'),
            L('Agora uma questão de prova', 'comparação', 'Um cartão de questão com duas barras alinhadas, uma de 80 e outra de 100, e a palavra juros ainda sem destaque.', 'Helena `apresentar`', 'ícones', 'nova situação', 'cartao-questao', 'barra em escala fixa', pose='apresentar'),
            ESCUTA('quais dados você vai usar?', 'comparação', 'Nenhuma parte das barras destacada.', 4, 'passar a vez', 'cartao-questao'),
        ],
        termina='O cartão da questão com as barras de 80 e 100 e nenhuma parte destacada.'),
    }),
}


def duracao(parte, linhas):
    palavras = len(parte['script'].split())
    return round(palavras / 2.3 + sum(l['pausa'] or 0 for l in linhas))


def objetos_md(objs):
    return ', '.join('`' + o + '`' for o in objs)


# Depois da previsão, mostrar a ordem real do Faça você. Nada já selecionado.
CASOS = {
    1: ('papel, canetas, giz e envelope da reserva', 'extrato e calendário com hoje marcado'),
    2: ('cartolina, lápis e relógio do anúncio', 'calendário com duas semanas e três recibos'),
    3: ('duas lojas, caixas iguais e uma bicicleta de entrega', 'cofrinho e três marcas de tempo'),
    4: ('faixa com quatro pedaços iguais e valores ainda soltos', 'jogo e duas etiquetas de desconto viradas para baixo'),
    5: ('empréstimo de Dedé e duas páginas do calendário', 'dois caminhos de moedas com a chegada em aberto'),
    6: ('mochila e quatro parcelas separadas', 'mesma cesta em dois meses ao lado das notas'),
    7: ('recorte do jornal com os três lugares vazios', 'padaria, oficina e bicicleta usada'),
    8: ('Debinha com o extrato da excursão', 'calendário, contrato e etiqueta de preço sem ligações'),
    9: ('três contratos e seus espaços de classificação', 'cartões de siglas separados das descrições'),
    10: ('linha do tempo vazia e três datas ainda soltas', 'três títulos ao lado dos cartões de características'),
    11: ('papéis e destinatários sem setas entre eles', 'um escudo e cartões dos dois grupos separados'),
    12: ('sorveteria e movimentos da conta de Dedé', 'B3, Ibovespa, sorveteria e loja de sucos em cartões soltos'),
    13: ('mochila e etiquetas da compra, sem soma', 'contrato com três espaços em branco'),
}
# Nas missões com computador, enquadrar o próprio aplicativo e esperar o resultado.
TELAS = {
    3: (
        'Mostre o mesmo jogo de montar nos dois carrinhos do Mercado. Destaque a entrega e a linha do total.',
        'Em Banco, mostre o saldo e o botão de mais ao lado de Semanas. Espere a mudança no saldo.',
    ),
    5: (
        'Mostre o empréstimo e os dois campos de juros.',
        'Destaque o botão de mais ao lado de Períodos, em Investimentos. Com outro valor inicial, avance uma vez e espere o saldo mudar.',
    ),
    6: (
        'Mostre a ficha de parcelas ao lado da coluna B e localize o botão Somar.',
        'Mostre a mesma cesta em dois meses ao lado das notas. Para terminar, devolver o foco ao primeiro caso. Nenhuma resposta marcada.',
    ),
    7: (
        'Alterne entre as duas edições do Jornal. Mantenha a taxa e o rótulo Ontem ou Hoje no mesmo enquadramento.',
        'Ao lado, mostrar a padaria, oficina e bicicleta usada. Para terminar, devolver o foco ao primeiro caso. Nenhuma resposta marcada.',
    ),
    12: (
        'Aproxime os três eventos do investimento fictício. Mostre a mudança no caixa em um exemplo e espere a barra se estabilizar.',
        'Ao lado, mostrar B3, Ibovespa, sorveteria e loja de sucos em cartões soltos. Para terminar, devolver o foco ao primeiro caso. Nenhuma resposta marcada.',
    ),
    13: (
        'Mostre o mesmo par de tênis nos dois carrinhos. Aproxime o frete, o desconto e o total no Mercado. Mostre a pergunta sobre a mensagem sem selecionar uma resposta.',
        'Ao lado, mostrar o contrato com três espaços em branco. Para terminar, devolver o foco ao primeiro caso. Nenhuma resposta marcada.',
    ),
}
for numero, (primeiro, segundo) in CASOS.items():
    chave = K + f'a{numero:02}-p02'
    clipe = AULAS[numero]['clipes'][chave]
    fala = partes[chave][1]['script'].split('\n\n')[-1]
    separador = 'Por fim, ' if numero == 13 else 'Depois, '
    inicio, resto = fala.rsplit(' ' + separador, 1)
    fim = separador + resto
    cena1, cena2 = TELAS.get(numero, (
        f'Depois da pausa, voltar ao caso inicial. Mostrar {primeiro}. Dar tempo para reconhecer o cenário.',
        f'Ao lado, mostrar {segundo}. Para terminar, devolver o foco ao primeiro caso. Nenhuma resposta marcada.',
    ))
    clipe['objetos'].extend(['caso-1', 'caso-2'])
    clipe['linhas'].extend([
        L(inicio, 'conjunto', cena1,
          'Helena apresenta o primeiro caso', 'objetos', 'retomar a primeira tarefa', 'caso-1', 'aparecer', pose='apresentar'),
        L(fim, 'conjunto', cena2,
          'Helena acompanha a troca com o olhar', 'primeiro caso', 'situar a segunda tarefa', 'caso-2', 'aparecer', pose='apresentar'),
    ])
    clipe['termina'] = 'Primeira tarefa em foco, sem resposta selecionada.' if numero in TELAS else f'Os dois casos na ordem da atividade. Primeiro, {primeiro}. Depois, {segundo}. O primeiro fica em destaque, sem solução.'


cenas = dict(curso='olitef-construtor-fundamentos', versao=1, clipes=[])
for n, aula in AULAS.items():
    licao = curso['lessons'][n - 1]
    md = [f'# Aula {n} · {licao["title"]}', '',
          f'**Objetivo observável:** {aula["objetivo"]} · **BNCC:** {aula["bncc"].replace(" · ", ", ")} · **Faça você:** {aula["faca"]}', '',
          'A fala vem de `roteiros/curso.json` e não é reescrita aqui. Cada âncora é um trecho exato da fala; o tempo vem do áudio gerado. Texto na cena só em números, letras de loja, siglas e rótulos curtos (no mínimo 56 px, até seis palavras); a fala explica.', '']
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
    emitir(SAIDA / f'aula-{n:02d}.storyboard.md', '\n'.join(md))
emitir(SAIDA / 'cenas.json', json.dumps(cenas, ensure_ascii=False, indent=2) + '\n')
# Um lote de voz por personagem que fala além da Helena (zappy_no_video.py).
for arquivo, texto in lotes(cenas['clipes']).items():
    emitir(PASTA / 'vozes' / arquivo, texto)
# O repositório formata JSON com o Biome; sem ele o cenas.json sai válido, só com outra quebra de linha.
RAIZ = SAIDA.parents[4]
biome = RAIZ / 'node_modules/.bin' / ('biome.exe' if sys.platform == 'win32' else 'biome')
if not biome.exists():
    biome = RAIZ / 'node_modules/.bin/biome'
if not CONFERIR and biome.exists():
    subprocess.run([str(biome), 'format', '--write', (SAIDA / 'cenas.json').relative_to(RAIZ).as_posix()], cwd=RAIZ, check=True, capture_output=True, shell=sys.platform == 'win32')
total = sum(c['duracaoEstimadaS'] for c in cenas['clipes'])
print(f"{len(cenas['clipes'])} clipes; duração total estimada {total} s; de {min(c['duracaoEstimadaS'] for c in cenas['clipes'])} a {max(c['duracaoEstimadaS'] for c in cenas['clipes'])} s por clipe.")
