"""Gera producao-flat2d/aula-NN.storyboard.md e cenas.json a partir de um só conjunto de dados."""
import json
import re
import sys
from pathlib import Path

PASTA = Path(__file__).resolve().parents[2]
SAIDA = PASTA / 'producao-flat2d'
sys.path.insert(0, str(PASTA.parents[3] / 'docs/propostas/aulas-animadas-2026-12-21'))
from zappy_no_video import linha_da_voz, lotes  # noqa: E402
curso = json.loads((PASTA / 'roteiros/curso.json').read_text(encoding='utf-8'))
partes = {p['key']: (li, p) for li, l in enumerate(curso['lessons'], 1) for p in l['parts']}

NOMES = {'helena': 'Helena', 'debinha-crianca': 'Debinha criança', 'dede-crianca': 'Dedé criança', 'zappy': 'Zappy'}
CENARIOS = {
    'loja-brincadeira': 'loja de brincadeira (balcão modular)',
    'mesa-desenho': 'mesa de desenho',
    'quintal': 'quintal',
    'pracinha-barracas': 'pracinha com as barracas do Sol e da Lua',
    'mesa-trilha': 'mesa com a trilha de seis lugares (vista de cima)',
    'mesa-caixa': 'mesa com a caixa de guardar',
    'calcada-pipoca': 'calçada com o carrinho de pipoca',
    'barraca-suco': 'barraca de suco',
    'praca-governo': 'praça com o prédio do governo e o parquinho',
    'barraca-limonada': 'barraca de limonada',
    'feira-rua': 'feira de rua',
    'feira-cartoes': 'feira dos cartões com estrela',
}

# Cada linha: âncora, plano, imagem e movimento, atuação, fica parado, função, dados do cenas.json
# dados: alvo, mecanismo, pose (de Helena, quando muda), pausa (s), plano_alvo, zappy (pose oficial do Zappy),
# voz (Dedé ou Debinha, quando a âncora é a fala dele)
def L(ancora, plano, imagem, atuacao, fica, funcao, alvo, mecanismo, pose=None, pausa=None, plano_alvo=None, zappy=None, voz=None):
    return dict(ancora=ancora, plano=plano, imagem=imagem, atuacao=atuacao, fica=fica, funcao=funcao,
                alvo=alvo, mecanismo=mecanismo, pose=pose, pausa=pausa, plano_alvo=plano_alvo, zappy=zappy, voz=voz)

AULAS = {
1: dict(
    objetivo='Mostrar, com fichas e com bolinhas na tela, o que sai e o que fica depois de pagar.',
    bncc='EF01MA19 · EF01MA08 · EI03ET07',
    olitef='MA01/MT01',
    faca='Como no vídeo: pagar o lápis com três fichas e mostrar quantas ficaram. Agora outro caso: pagar o picolé com duas bolinhas do celular e mostrar quantas ficaram na tela.',
    clipes={
    'olitef-faisca-fundamentos-a01-p01': dict(
        elenco=['helena', 'debinha-crianca', 'zappy'], cenario='loja-brincadeira',
        objetos=['quadrinho-pagar', 'quadrinho-escolher', 'quadrinho-guardar', 'mao-crianca', 'ficha', 'carteira', 'lapis', 'balcao-lugares', 'seta-troca', 'moeda-um-real'],
        linhas=[
            L('Oi! Eu sou a Helena,', 'médio', 'Helena acena; a loja de brincadeira ao fundo.', 'Helena `apresentar`, sorrindo', 'fundo', 'vínculo', 'helena', 'aparecer', pose='apresentar'),
            L('Comigo está o Zappy, o vaga-lume.', 'conjunto', 'O Zappy entra voando, aceso, e pousa ao lado de Helena.', 'Helena `apontar-d` para ele; Zappy acena', 'fundo', 'apresentar o companheiro', 'zappy', 'mover', pose='apontar-d', zappy='saudacao'),
            L('Para que serve o dinheiro?', 'conjunto', 'Uma ficha grande aparece ao lado do Zappy, e ele fala olhando para ela.', 'Zappy fala; Helena `escuta`, sorrindo', 'fundo', 'abrir a curiosidade', 'fichas', 'aparecer', pose='escuta', zappy='falando'),
            L('você vai pagar com fichas,', 'conjunto', 'Três quadrinhos do curso entram um por um, cada um na sua frase: fichas no balcão, bola e picolé lado a lado e um cofrinho.', 'Helena `apontar-d` para cada quadrinho', 'quadrinhos que já entraram', 'mostrar o que ela vai fazer', 'quadrinhos-do-curso', 'aparecer', pose='apontar-d'),
            L('depois é você quem brinca.', 'próximo', 'Uma mão indica a ficha do primeiro quadrinho.', 'Helena `apresentar` para a câmera', 'os outros quadrinhos', 'explicar como é a aula', 'quadrinho-pagar', 'mover', pose='apresentar', plano_alvo='quadrinhos do curso'),
            L('Vamos começar?', 'médio', 'Os quadrinhos saem e o Zappy acena e voa para fora; fica a loja.', 'Helena `comemorar` curto', 'fundo', 'abrir a primeira brincadeira', 'quadrinhos-do-curso', 'mover', pose='comemorar', zappy='saudacao'),
            L('Debinha quer um lápis novo para desenhar', 'conjunto', 'Loja de brincadeira: balcão à direita com o lápis na prateleira e três lugares vazios marcados no tampo; Debinha à esquerda com a carteira aberta. Helena entra pela esquerda.', 'Helena `apresentar`, olha o lápis; Debinha `apontar-d` para o lápis, expressão `curiosa`', 'loja e lápis', 'situar', 'cena', 'aparecer', pose='apresentar'),
            L('Sabe a moeda de um real?', 'detalhe', 'Desenho simplificado de uma moeda de um real, grande, com o numeral 1. Em “cada ficha”, a ficha amarela com estrela aparece ao lado, do mesmo tamanho.', 'Helena sai do quadro', 'moeda', 'ligar a ficha ao dinheiro de verdade', 'moeda-um-real', 'comparar lado a lado', plano_alvo='moeda e ficha'),
            L('Olha a carteira dela', 'próximo', 'Aproximar a carteira: cinco fichas grandes em fila, todas com a mesma arte de moeda amarela com estrela.', 'Helena sai do quadro; a voz continua', 'fichas', 'localizar', 'carteira', 'aparecer', plano_alvo='carteira'),
            L('Vamos contar juntos?', 'detalhe', 'Cada ficha acende no número falado, da esquerda para a direita.', 'sem personagem no quadro', 'fichas ainda apagadas', 'contar junto', 'fichas', 'contar', plano_alvo='carteira'),
            L('O lápis custa três fichas', 'conjunto', 'Volta ao conjunto. Três contornos de ficha aparecem abaixo do lápis, e os três lugares do balcão pulsam uma vez.', 'Debinha olha o lápis', 'carteira', 'mostrar o preço', 'balcao-lugares', 'aparecer'),
            L('Então Debinha entrega uma ficha para a loja', 'conjunto', 'A primeira ficha sai da carteira e encaixa no primeiro lugar do balcão; em “mais uma e mais uma”, as duas seguintes, uma por vez, com um som curto de encaixe. Origem e chegada sempre à vista.', 'Debinha `apresentar`, mão estendida para o balcão', 'lápis e fichas da carteira', 'pagar', 'fichas', 'mover'),
            L('e a loja entrega o lápis para ela', 'conjunto', 'O lápis passa da loja para o lado da Debinha.', 'Debinha `comemorar` curto, expressão `satisfeita`', 'fichas no balcão', 'receber', 'lapis', 'mover'),
            L('Isso é uma troca', 'comparação', 'Comparar o lápis recebido com as três fichas entregues.', 'Helena volta em plano médio, `apresentar`', 'tudo', 'nomear a ideia', 'seta-troca', 'contorno progressivo', pose='apresentar'),
            L('E na carteira, quantas fichas ficaram? Aponte com o dedo.', 'detalhe', 'Aproximar a carteira com as fichas que sobraram; as três do balcão continuam no canto do quadro. **Pausa de 3 s.**', 'Helena `escuta`, boca em repouso', 'carteira inteira', 'participação: apontar', 'carteira', 'lugar vazio pulsando', pose='escuta', pausa=3, plano_alvo='carteira'),
            L('Uma, duas!', 'detalhe', 'As duas fichas da carteira acendem, uma por número falado.', 'Helena `contar-dedos`', 'fichas do balcão', 'conferir', 'fichas', 'contar', pose='contar-dedos', plano_alvo='carteira'),
            L('As outras três agora são da loja', 'comparação', 'Carteira e balcão lado a lado; as três fichas do balcão ganham contorno.', 'Helena `apontar-d` para o balcão', 'carteira', 'consequência', 'balcao-lugares', 'comparar lado a lado', pose='apontar-d'),
            L('E será que dá pra pagar com o celular?', 'conjunto', 'Helena apresenta o celular de brincadeira.', 'Helena em escuta', 'celular', 'antecipar a nova situação', 'celular-brincadeira', 'aparecer', pose='escuta'),
        ],
        termina='Helena com o celular de brincadeira, sem mostrar o pagamento.'),
    'olitef-faisca-fundamentos-a01-p02': dict(
        elenco=['helena', 'debinha-crianca', 'zappy'], cenario='loja-brincadeira',
        objetos=['maquininha', 'celular-brincadeira', 'bolinha-azul', 'picole', 'balcao-lugares', 'cartola', 'moeda-um-real', 'nota-dois-reais'],
        linhas=[
            L('Na lojinha, a Debinha entregou três fichas', 'conjunto', 'Abrir com o lápis e as três fichas no balcão.', 'Helena `apresentar`', 'fundo', 'retomar a ideia', 'retomada', 'aparecer', pose='apresentar'),
            L('A gente pode pagar com moeda', 'próximo', 'Uma moeda de um real e uma nota de dois reais, em desenho simplificado, aparecem uma de cada vez; depois o celular.', 'Helena `apresentar`', 'fundo', 'reconhecer moeda e nota', 'moeda-um-real', 'aparecer', pose='apresentar', plano_alvo='moeda e nota'),
            L('Sabe quando um adulto encosta o celular na maquininha?', 'próximo', 'Inserto desenhado: um celular se aproxima e encosta numa maquininha, sem marca, sem aplicativo e sem números.', 'Helena em plano médio ao lado do inserto, `apresentar`, expressão `curiosa`', 'fundo', 'situação do dia a dia', 'maquininha', 'aparecer', plano_alvo='maquininha'),
            L('Isso é mágica?', 'médio', 'O Zappy aparece do lado oposto ao celular com uma cartola de mágico e fala. Em “Não é, não, Zappy!”, a cartola cai e some.', 'Zappy fala; Helena `repouso`, sorrindo para ele', 'inserto', 'dúvida curta do Zappy', 'cartola', 'troca de estado', pose='repouso', zappy='falando'),
            L('Debinha tem um celular de faz de conta', 'conjunto', 'Corte para a loja: Debinha apresenta o celular de brinquedo ao lado dela; aproximar a tela com cinco bolinhas azuis grandes.', 'Debinha `apresentar` com o celular; Helena sai do quadro', 'loja', 'localizar', 'celular-brincadeira', 'aparecer'),
            L('Conte comigo', 'detalhe', 'Cada bolinha acende no número falado.', 'sem personagem no quadro', 'tela', 'contar junto', 'bolinha-azul', 'contar', plano_alvo='tela do celular'),
            L('O picolé custa duas fichas', 'conjunto', 'Picolé no balcão com dois contornos de ficha ao lado e dois lugares vazios no tampo.', 'Debinha `apontar-d` para o picolé', 'celular', 'preço', 'picole', 'aparecer'),
            L('uma bolinha sai da tela e vai para a loja', 'conjunto', 'Uma bolinha sai da tela por um trajeto pontilhado e chega ao primeiro lugar do balcão como bolinha azul, do jeito que aparece no Faça você.', 'Debinha observa', 'outras bolinhas', 'pagar pelo celular', 'bolinha-azul', 'trajeto'),
            L('A segunda faz o mesmo caminho', 'conjunto', 'A segunda bolinha segue o mesmo trajeto. O picolé passa para o lado da Debinha.', 'Debinha `comemorar` curto', 'trajeto', 'repetir', 'bolinha-azul', 'trajeto'),
            L('E na tela, quantas bolinhas ficaram? Conte com o dedo, bem devagar.', 'detalhe', 'Aproximar a tela com as bolinhas restantes; nada acende e nenhum número aparece. **Pausa de 4 s.**', 'Helena `escuta`, boca em repouso', 'tela inteira', 'participação: contar', 'bolinha-azul', 'lugar vazio pulsando', pose='escuta', pausa=4, plano_alvo='tela do celular'),
            L('Vamos conferir?', 'detalhe', 'Realçar as três bolinhas da tela na contagem e separar visualmente as duas da loja.', 'Helena conta', 'loja', 'conferir a sobra', 'bolinha-azul', 'contar', plano_alvo='tela do celular'),
            L('Primeiro, o lápis!', 'conjunto', 'Voltar à carteira com cinco fichas e ao lápis com três lugares vazios.', 'Helena apresenta', 'loja', 'retomar a primeira compra', 'carteira', 'aparecer', pose='apresentar'),
            L('Quantas fichas você vai mandar pra loja?', 'comparação', 'Manter todas as fichas na carteira. **Pausa de 3 s.**', 'Helena em escuta', 'todos os objetos', 'prever', 'carteira', 'lugar vazio pulsando', pose='escuta', pausa=3),
            L('Agora é a sua vez!', 'médio', 'Mostrar as fichas e os lugares vazios com Helena. Destacar a origem e a confirmação, sem mover a resposta.', 'Helena convida', 'fichas', 'passar a vez', 'carteira', 'aparecer', pose='apresentar'),
            L('Quando aparecerem os cartões', 'conjunto', 'Apresentar os grupos sem assinalar uma escolha.', 'Helena apresenta', 'carteira', 'ligar a contagem à escolha', 'cartoes', 'aparecer', pose='apresentar'),
            L('Depois, faça o mesmo', 'conjunto', 'Lembrar o picolé e preservar a primeira compra no encerramento.', 'Helena em escuta', 'carteira e loja', 'antecipar o segundo caso', 'picole', 'aparecer', pose='escuta'),
        ],
        termina='Helena ao lado das cinco fichas na carteira e do lápis com três vagas vazias na loja.'),
    }),
2: dict(
    objetivo='Escolher pelo que se quer fazer agora e prever que usar menos fichas deixa mais na carteira.',
    bncc='EF01MA03 · EF01MA08',
    olitef='MA01/MT04',
    faca='Como no vídeo: escolher o lápis para terminar o desenho e a bola para brincar no quintal. Agora outro caso: pagar o picolé com duas das cinco fichas e dizer se sobrou mais antes ou agora.',
    clipes={
    'olitef-faisca-fundamentos-a02-p01': dict(
        elenco=['helena', 'debinha-crianca', 'dede-crianca', 'zappy'], cenario='mesa-desenho',
        objetos=['folha-casa', 'lapis-quebrado', 'lapis', 'bola', 'ficha', 'balcao-lugares', 'meme-bola-sem-traco'],
        linhas=[
            L('Oi! Você pode ajudar a Debinha?', 'médio', 'Helena acena e convida a criança a ajudar.', 'Helena acena', 'sala', 'acolher', 'helena', 'aparecer', pose='apresentar'),
            L('Ela está desenhando uma casa', 'conjunto', 'Debinha diante da folha com a casa sem telhado.', 'Debinha observa', 'casa', 'objetivo', 'folha-casa', 'aparecer'),
            L('a ponta do lápis quebrou', 'detalhe', 'A ponta se solta com um estalo.', 'Debinha se surpreende', 'folha', 'problema', 'lapis-quebrado', 'troca de estado'),
            L('A Debinha tem cinco fichas', 'próximo', 'Cinco fichas na carteira.', 'Helena apresenta', 'carteira', 'recurso', 'fichas', 'aparecer', plano_alvo='carteira'),
            L('Na loja tem um lápis', 'comparação', 'Lápis e bola com três lugares cada. Um destaque para cada lugar na contagem.', 'Helena conta', 'produtos', 'preços', 'balcao-lugares', 'contar'),
            L('São seis lugares', 'comparação', 'Alinhar as cinco fichas acima dos seis lugares sem fazer compra. Evidenciar a falta de uma ficha.', 'Helena compara', 'produtos', 'restrição', 'fichas', 'comparar lado a lado'),
            L('Pra terminar o desenho, o que ajuda agora? O lápis ou a bola? Aponte com o dedo.', 'comparação', 'Casa sem telhado e duas opções sem destaque. **Pausa de 3 s.**', 'Helena em escuta', 'tudo', 'escolher', 'folha-casa', 'lugar vazio pulsando', pose='escuta', pausa=3),
            L('É o lápis!', 'conjunto', 'Levar três fichas ao lápis. Duas ficam com Debinha.', 'Helena confirma', 'bola', 'compra', 'fichas', 'mover'),
            L('Com o lápis novo', 'detalhe', 'A ponta acompanha o telhado até a cumeeira e desce pelo outro lado.', 'Debinha comemora', 'casa', 'resultado', 'folha-casa', 'contorno progressivo', plano_alvo='telhado'),
            L('Ué, com a bola eu não consigo desenhar!', 'conjunto', 'A bola rola no papel e não deixa traço.', 'Zappy fala', 'papel', 'humor', 'meme-bola-sem-traco', 'trajeto', zappy='falando'),
            L('Agora a Debinha quer brincar', 'conjunto', 'Dedé e Debinha no quintal diante do gol.', 'Dedé acena', 'gol', 'novo objetivo', 'quintal', 'aparecer'),
            L('E agora, o que você escolheria pra chutar a gol? Aponte pra sua escolha.', 'comparação', 'Mesmo preço e as duas opções. **Pausa de 3 s.**', 'Helena em escuta', 'tudo', 'nova escolha', 'balcao-lugares', 'lugar vazio pulsando', pose='escuta', pausa=3),
            L('A bola! Lá vai o chute', 'conjunto', 'A bola entra na rede.', 'Dedé e Debinha comemoram', 'gol', 'confirmar', 'bola', 'trajeto'),
            L('Pra desenhar, o lápis', 'comparação', 'Retomar a casa e o gol com os respectivos objetos.', 'Helena resume', 'objetos', 'comparar', 'quintal', 'comparar lado a lado'),
        ],
        termina='Lápis e casa de um lado, bola e gol do outro.'),
    'olitef-faisca-fundamentos-a02-p02': dict(
        elenco=['helena', 'debinha-crianca'], cenario='loja-brincadeira',
        objetos=['carteira', 'ficha', 'lapis', 'picole', 'foto-moldura', 'interrogacao', 'icone-mao-cima', 'icone-mao-baixo', 'folha-casa', 'bola'],
        linhas=[
            L('A Debinha escolheu o lápis', 'conjunto', 'Reapresentar as duas escolhas com a casa e o gol.', 'Helena apresenta', 'objetos', 'retomar', 'retomada', 'aparecer', pose='apresentar'),
            L('A Debinha tinha cinco fichas', 'comparação', 'Mostrar cinco fichas e mover três para pagar o lápis.', 'Helena conta', 'lápis', 'retomar compra', 'fichas', 'mover'),
            L('Uma, duas!', 'detalhe', 'Contar as duas restantes e conservar a imagem em uma moldura.', 'Helena conta', 'loja', 'referência', 'foto-moldura', 'copiar', plano_alvo='carteira'),
            L('Agora começa outra rodada', 'conjunto', 'Carteira nova com cinco fichas e a foto anterior.', 'Debinha observa', 'foto', 'nova rodada', 'carteira', 'aparecer'),
            L('Eu quero um picolé!', 'médio', 'Debinha fala e aparece o picolé.', 'Debinha fala', 'foto', 'escolha', 'debinha-crianca', 'troca de estado', voz='debinha-crianca'),
            L('O lápis custou três', 'comparação', 'Três lugares para o lápis e dois para o picolé.', 'Helena compara', 'produtos', 'preços', 'balcao-lugares', 'comparar lado a lado'),
            L('Depois de pagar o picolé', 'comparação', 'Exibir a foto do saldo e a carteira nova com o preço do picolé.', 'Helena pergunta', 'carteiras', 'prever', 'foto-moldura', 'comparar lado a lado'),
            L('Pra cima se você acha', 'médio', 'Mostrar os dois gestos na ordem da fala.', 'Helena demonstra', 'carteiras', 'imitar', 'icone-mao-cima', 'aparecer'),
            L('Pra baixo se acha que vai sobrar menos.', 'médio', 'Voltar ao repouso. **Pausa de 3 s.**', 'Helena em escuta', 'tudo', 'prever', 'icone-mao-baixo', 'lugar vazio pulsando', pose='escuta', pausa=3),
            L('Agora é a sua vez!', 'conjunto', 'Mostrar a casa sem telhado e depois o gol, com as duas escolhas.', 'Helena apresenta', 'opções', 'iniciar jogo', 'folha-casa', 'aparecer', pose='apresentar'),
            L('Depois, na lojinha', 'comparação', 'Cinco fichas, picolé e duas vagas. A marca de certo aparece depois.', 'Helena orienta', 'fichas', 'pagar', 'picole', 'aparecer'),
            L('Vão aparecer duas carteiras', 'comparação', 'Identificar cada uma pelo produto. Manter o resultado da segunda em aberto.', 'Helena orienta', 'produtos', 'comparar as sobras', 'carteira', 'comparar lado a lado'),
            L('Vamos começar pelo desenho?', 'médio', 'Helena ao lado do primeiro desafio sem resposta marcada.', 'Helena convida', 'casa', 'passar a vez', 'folha-casa', 'aparecer', pose='escuta'),
        ],
        termina='Debinha, casa sem telhado e opções de lápis e bola ao lado da Helena.'),
    }),
3: dict(
    objetivo='Comparar preços do mesmo lápis por pares de fichas e mostrar quanto falta para uma meta pelos lugares vazios.',
    bncc='EF01MA03 · EF01MA08 · EI03ET07',
    olitef='MA01/MT02 e MT04',
    faca='Como no vídeo: escolher a barraca que pede menos fichas e escolher de novo quando a placa vira. Agora outro caso: guardar duas fichas na trilha e contar os lugares que ficaram vazios.',
    clipes={
    'olitef-faisca-fundamentos-a03-p01': dict(
        elenco=['helena', 'debinha-crianca'], cenario='pracinha-barracas',
        objetos=['barraca-sol', 'barraca-lua', 'lapis', 'ficha', 'linha-de-par', 'placa-preco', 'verso-da-placa'],
        linhas=[
            L('Oi! Hoje a Debinha veio à pracinha', 'médio', 'Helena e Debinha na pracinha.', 'Helena acena', 'pracinha', 'acolher', 'helena', 'aparecer', pose='apresentar'),
            L('Olha só, tem duas barracas!', 'conjunto', 'As barracas do Sol e da Lua, com o símbolo no toldo e o mesmo lápis em cada uma. Debinha no meio.', 'Debinha observa', 'barracas', 'situar', 'barraca-sol', 'aparecer'),
            L('Olhe bem os dois lápis', 'comparação', 'Os dois lápis chegam grandes, lado a lado, com o símbolo da barraca de cada um.', 'sem personagem no quadro', 'barracas', 'mesmo item', 'lapis', 'comparar lado a lado'),
            L('O preço! A Debinha quer gastar menos fichas.', 'médio', 'Helena conclui e, no “A Debinha quer”, a Debinha aparece.', 'Helena explica', 'pracinha', 'critério', 'helena', 'aparecer', pose='apresentar'),
            L('Na barraca do Sol, o lápis custa duas fichas', 'comparação', 'Duas fichas em pé na placa do Sol; depois, três na placa da Lua, na mesma altura.', 'sem personagem no quadro', 'lápis', 'preços', 'fichas', 'aparecer'),
            L('Um par!', 'detalhe', 'Uma linha liga a primeira ficha de cada placa. Em “Dois pares!”, a segunda linha.', 'sem personagem no quadro', 'fichas', 'correspondência um a um', 'linha-de-par', 'contorno progressivo', plano_alvo='fichas'),
            L('De que lado ela ficou? Aponte.', 'comparação', 'Dois pares ligados e uma ficha sem linha, sem destaque. **Pausa de 4 s.**', 'Helena em escuta', 'tudo', 'participação: apontar', 'fichas', 'lugar vazio pulsando', pose='escuta', pausa=4),
            L('Ficou do lado da Lua!', 'comparação', 'Um anel marca a ficha sem par.', 'Helena confirma', 'pares', 'diferença', 'fichas', 'contorno progressivo'),
            L('Ela paga duas fichas', 'próximo', 'Duas fichas vão ao balcão do Sol e o lápis vai para Debinha.', 'Debinha comemora', 'barraca do Sol', 'efeito da escolha', 'fichas', 'mover', plano_alvo='barraca do Sol'),
            L('as placas começaram a virar', 'comparação', 'As duas placas giram juntas e param no verso, com um ponto de interrogação.', 'sem personagem no quadro', 'lápis', 'surpresa', 'placa-preco', 'troca de estado'),
            L('O que você acha?', 'médio', 'Helena ao lado das barracas com as placas no verso. **Pausa de 3 s.**', 'Helena em escuta', 'tudo', 'prever', 'placa-preco', 'lugar vazio pulsando', pose='escuta', pausa=3),
            L('Guarde o seu palpite', 'médio', 'As placas continuam no verso.', 'Helena convida', 'placas', 'passar a vez', 'helena', 'aparecer', pose='apresentar'),
        ],
        termina='Helena ao lado das barracas do Sol e da Lua, com as duas placas no verso e nenhum preço à vista.'),
    'olitef-faisca-fundamentos-a03-p02': dict(
        elenco=['helena', 'debinha-crianca', 'zappy'], cenario='mesa-trilha',
        objetos=['barraca-sol', 'lapis', 'bola', 'ficha', 'trilha-seis', 'lugar-vazio', 'marca-de-certo', 'cartoes-de-quantidade'],
        linhas=[
            L('Lembra da pracinha?', 'conjunto', 'Debinha atrás da mesinha com o lápis, ao lado da barraca do Sol.', 'Debinha contente', 'barraca', 'retomar a ideia', 'retomada', 'aparecer'),
            L('Mas e quando as fichas ainda não dão', 'médio', 'Helena fala com quem assiste.', 'Helena pergunta', 'mesa', 'problema', 'helena', 'aparecer', pose='apresentar'),
            L('Olha só essa bola!', 'próximo', 'Debinha olha a bola, com seis lugares de ficha embaixo. Em “só tem duas”, as duas fichas dela.', 'Debinha admira a bola', 'bola', 'meta e recurso', 'bola', 'aparecer', plano_alvo='bola'),
            L('Desenhou uma trilha com seis lugares', 'superior', 'O caminho é traçado, os seis lugares aparecem em ordem e a bola surge no fim.', 'sem personagem no quadro', 'papel', 'representar a meta', 'trilha-seis', 'contorno progressivo', plano_alvo='trilha'),
            L('As duas fichas que ela tem', 'superior', 'As duas fichas vão para os dois primeiros lugares.', 'sem personagem no quadro', 'lugares vazios', 'ponto de partida', 'fichas', 'mover', plano_alvo='trilha'),
            L('Já dá pra levar a bola?', 'conjunto', 'O Zappy pergunta ao lado da trilha, que está em pé num cavalete.', 'Zappy fala', 'trilha', 'pressa do Zappy', 'trilha-seis', 'aparecer', zappy='falando'),
            L('Olhe a trilha.', 'superior', 'Trilha inteira, com duas fichas e quatro lugares vazios, sem destaque. **Pausa de 3 s.**', 'Helena em escuta', 'tudo', 'participação: decidir', 'trilha-seis', 'lugar vazio pulsando', pose='escuta', pausa=3, plano_alvo='trilha'),
            L('Aponte um por um.', 'superior', 'A mesma trilha parada. **Pausa de 4 s.**', 'Helena em escuta', 'tudo', 'participação: contar os vazios', 'lugar-vazio', 'lugar vazio pulsando', pose='escuta', pausa=4, plano_alvo='trilha'),
            L('Um, dois, três, quatro!', 'superior', 'Cada lugar vazio recebe um anel com o número falado.', 'sem personagem no quadro', 'fichas guardadas', 'contar o que falta', 'lugar-vazio', 'contar', plano_alvo='trilha'),
            L('Ela vai guardando um pouco de cada vez', 'conjunto', 'Debinha ao lado da trilha no cavalete.', 'Debinha comemora', 'trilha', 'nomear a ideia', 'helena', 'aparecer', pose='apresentar'),
            L('chegaram mais duas fichas!', 'superior', 'Duas fichas novas aparecem ao lado da trilha e ficam fora dela.', 'sem personagem no quadro', 'trilha', 'novo caso', 'fichas', 'aparecer', plano_alvo='trilha'),
            L('Agora é a sua vez!', 'comparação', 'As duas barracas com os preços do primeiro desafio. Em “Quando as placas virarem”, elas mostram o verso.', 'Helena apresenta', 'lápis', 'iniciar o jogo', 'placa-preco', 'aparecer', pose='apresentar'),
            L('Depois, ajude a Debinha', 'superior', 'A trilha com duas fichas guardadas e as duas novas ao lado. Depois aparece a marca de certo.', 'Helena orienta', 'trilha', 'guardar', 'fichas', 'aparecer', plano_alvo='trilha'),
            L('Toque no cartão', 'comparação', 'Três cartões, com duas, três e quatro fichas, sem destaque.', 'Helena orienta', 'tudo', 'responder', 'cartoes-de-quantidade', 'comparar lado a lado'),
            L('Vamos começar pelas barracas?', 'médio', 'Helena ao lado das duas barracas, sem escolha marcada.', 'Helena convida', 'barracas', 'passar a vez', 'barraca-sol', 'aparecer', pose='escuta'),
        ],
        termina='Helena ao lado das barracas do Sol e da Lua, com os preços do primeiro desafio e nenhuma escolha marcada.'),
    }),
4: dict(
    objetivo='Mostrar de onde veio a ficha nova da caixa e escolher a caixa que abre a tempo.',
    bncc='EF01MA08 · EF01MA17',
    olitef='MA02/MT01 e MT02',
    faca='Como no vídeo: guardar a ficha de Debinha e mostrar de onde veio a ficha nova. Agora outro caso: escolher a caixa que abre a tempo para amanhã e, depois dos três dias, uma caixa que já abre.',
    clipes={
    'olitef-faisca-fundamentos-a04-p01': dict(
        elenco=['helena', 'debinha-crianca', 'zappy'], cenario='mesa-caixa',
        objetos=['caixa-guardar', 'ficha', 'trajeto-pontilhado'],
        linhas=[
            L('Debinha tem uma caixa de guardar fichas', 'conjunto', 'Debinha ao lado de uma caixa de madeira com tampa, sobre a mesa.', 'Debinha `apresentar`; Helena `apresentar`', 'mesa', 'situar', 'caixa-guardar', 'aparecer', pose='apresentar'),
            L('Espie lá dentro', 'detalhe', 'A tampa abre; as duas fichas lá dentro acendem uma de cada vez.', 'Helena sai do quadro', 'caixa', 'estado inicial', 'fichas', 'contar', plano_alvo='caixa'),
            L('Agora ela fecha a tampa', 'conjunto', 'A tampa fecha.', 'Debinha `repouso`', 'caixa', 'esperar', 'caixa-guardar', 'troca de estado'),
            L('Quando abrir, vai ter mais fichas?', 'conjunto', 'O Zappy aparece ao lado da mesa, olhando a caixa fechada.', 'Zappy fala; Helena volta em plano médio', 'caixa', 'dúvida curta do Zappy', 'caixa-guardar', 'aparecer', pose='repouso', zappy='falando'),
            L('O que você acha?', 'conjunto', 'Caixa fechada, parada, sem som e sem brilho. **Pausa de 3 s.**', 'Helena `escuta`, expressão `curiosa`; Zappy parado', 'tudo', 'participação: prever', 'caixa-guardar', 'lugar vazio pulsando', pose='escuta', pausa=3),
            L('Vamos abrir a caixa', 'detalhe', 'A tampa abre; as mesmas duas fichas, nos mesmos lugares, acendem em “Uma, duas”.', 'Helena `contar-dedos`', 'caixa', 'conferir a previsão', 'fichas', 'contar', pose='contar-dedos', plano_alvo='caixa'),
            L('Continuam duas!', 'detalhe', 'Nada novo aparece na caixa.', 'Helena expressão `descoberta`', 'caixa', 'descoberta', 'caixa-guardar', 'troca de estado', plano_alvo='caixa'),
            L('Agora olha a mão de Debinha', 'conjunto', 'A mão de Debinha com uma ficha, em destaque.', 'Debinha `apresentar`, mão aberta', 'caixa', 'nova origem', 'ficha', 'aparecer'),
            L('Siga essa ficha com o dedo até a caixa', 'conjunto', 'A ficha vai da mão de Debinha até a caixa por um trajeto pontilhado, que fica visível.', 'Debinha acompanha com o olhar', 'caixa e fichas', 'guardar', 'ficha', 'trajeto'),
            L('Pronto, agora tem três fichas na caixa', 'detalhe', 'Três fichas na caixa.', 'Helena `apresentar`', 'trajeto', 'estado', 'fichas', 'aparecer', pose='apresentar', plano_alvo='caixa'),
            L('De onde veio a ficha nova?', 'conjunto', 'Trajeto pontilhado à vista e a mão de Debinha vazia. **Pausa de 3 s.**', 'Helena `escuta`', 'tudo', 'participação: apontar a origem', 'trajeto-pontilhado', 'lugar vazio pulsando', pose='escuta', pausa=3),
            L('A caixa guarda as fichas para depois', 'conjunto', 'A tampa fecha; o trajeto continua desenhado.', 'Helena `apresentar`', 'tudo', 'nomear a ideia', 'caixa-guardar', 'troca de estado', pose='apresentar'),
            L('Agora é a sua vez de guardar uma ficha', 'conjunto', 'A cena volta ao começo: duas fichas na caixa aberta e a terceira na mão de Debinha.', 'Helena termina em `escuta`', 'tudo', 'passar a vez', 'ficha', 'troca de estado', pose='escuta'),
        ],
        termina='Caixa aberta com duas fichas e a terceira ficha ainda na mão de Debinha.'),
    'olitef-faisca-fundamentos-a04-p02': dict(
        elenco=['helena', 'debinha-crianca'], cenario='calcada-pipoca',
        objetos=['caixa-guardar', 'cadeado', 'calendario-sois', 'ficha', 'carrinho-pipoca', 'figurante-pipoqueiro', 'pipoca', 'interrogacao'],
        linhas=[
            L('Fechar a caixa não faz aparecer mais fichas', 'conjunto', 'Mostrar a caixa fechada e as duas fichas que continuam dentro.', 'Helena `apresentar`', 'fundo', 'retomar a ideia', 'retomada', 'aparecer', pose='apresentar'),
            L('Debinha guardou uma ficha em cada caixa', 'comparação', 'Duas caixas iguais, cada uma com uma ficha: a da esquerda com a tampa solta e a da direita com um cadeado fechado.', 'Debinha `apresentar`; Helena `apresentar`', 'caixas', 'situar', 'caixa-guardar', 'comparar lado a lado', pose='apresentar'),
            L('Esta caixa abre hoje mesmo', 'detalhe', 'A tampa da esquerda levanta um pouco e volta.', 'Helena `apontar-e`', 'caixa do cadeado', 'estado da primeira caixa', 'caixa-guardar', 'troca de estado', pose='apontar-e', plano_alvo='caixa da esquerda'),
            L('Esta outra tem um cadeado', 'detalhe', 'Aproximar o cadeado fechado.', 'Helena `apontar-d`', 'caixa da esquerda', 'estado da segunda caixa', 'cadeado', 'aparecer', pose='apontar-d', plano_alvo='cadeado'),
            L('Olha os três sóis no calendário', 'detalhe', 'Uma faixa de calendário acima da caixa do cadeado; três sóis acendem um por vez.', 'Helena sai do quadro', 'caixas', 'tempo concreto', 'calendario-sois', 'contar', plano_alvo='calendário'),
            L('Agora passou o carrinho de pipoca', 'conjunto', 'O pipoqueiro empurra o carrinho de pipoca pela direita e para.', 'Debinha `apontar-d` para o carrinho, expressão `curiosa`', 'caixas', 'necessidade', 'carrinho-pipoca', 'mover'),
            L('Eu quero uma pipoca hoje!', 'conjunto', 'Debinha fala, olhando o carrinho.', 'Debinha fala', 'caixas', 'mostrar o que ela quer', 'debinha-crianca', 'troca de estado', voz='debinha-crianca'),
            L('Qual caixa ajuda agora?', 'comparação', 'As duas caixas lado a lado. **Pausa de 3 s.**', 'Helena volta, `escuta`', 'tudo', 'participação: apontar', 'caixa-guardar', 'lugar vazio pulsando', pose='escuta', pausa=3),
            L('A caixa que abre hoje!', 'conjunto', 'Debinha abre a caixa da esquerda, pega a ficha e troca pela pipoca; o cadeado continua fechado.', 'Debinha `comemorar`', 'caixa do cadeado', 'confirmar', 'ficha', 'mover'),
            L('A do cadeado ainda está fechada', 'detalhe', 'O cadeado em detalhe, com os três sóis acima.', 'sem personagem no quadro', 'tudo', 'consequência', 'cadeado', 'aparecer', plano_alvo='cadeado'),
            L('Então, para escolher a caixa', 'comparação', 'As duas caixas e o calendário de volta ao quadro.', 'Helena `apresentar`', 'tudo', 'nomear a ideia', 'helena', 'aparecer', pose='apresentar'),
            L('E quando os três dias passarem', 'detalhe', 'Cadeado fechado em detalhe com os três sóis; um ponto de interrogação aparece ao lado.', 'Helena `pensar` e termina em `escuta`', 'tudo', 'pergunta e passar a vez', 'interrogacao', 'aparecer', pose='escuta', pausa=2, plano_alvo='cadeado'),
        ],
        termina='Cadeado fechado em detalhe com os três sóis do calendário à vista e um ponto de interrogação; nada se abre.'),
    }),
5: dict(
    objetivo='Acompanhar o caminho de uma ficha emprestada e mostrar quem combinou devolver.',
    bncc='EI03EO03 · EI03EO07 · EF01MA17',
    olitef='MA02/MT01 e MT02',
    faca='Como no vídeo: mostrar quem recebe a ficha emprestada e para quem ela vai no dia combinado. Agora outro caso: seguir a seta até o governo e mostrar quem combinou devolver.',
    clipes={
    'olitef-faisca-fundamentos-a05-p01': dict(
        elenco=['helena', 'debinha-crianca', 'dede-crianca', 'zappy'], cenario='barraca-suco',
        objetos=['ficha', 'copo-suco', 'calendario-sois', 'meme-laco-presente'],
        linhas=[
            L('Dedé quer comprar um suco', 'conjunto', 'Dedé diante da barraca de suco, com os bolsos vazios virados para fora; Debinha ao lado com uma ficha.', 'Dedé `pensar`, expressão `duvida`; Helena `apresentar`', 'barraca', 'situação', 'cena', 'aparecer', pose='apresentar'),
            L('Então ele pede uma ficha emprestada para Debinha', 'conjunto', 'Dedé estende a mão aberta para Debinha.', 'Dedé `apresentar`', 'barraca', 'pedido', 'dede-crianca', 'aparecer'),
            L('Antes de entregar, Debinha pergunta quando ele vai devolver', 'próximo', 'Balão de pensamento sobre Debinha com um calendário desenhado.', 'Debinha `pensar`, dedo no queixo', 'Dedé', 'combinado', 'calendario-sois', 'aparecer', plano_alvo='Debinha'),
            L('os dois combinam que a ficha volta amanhã', 'conjunto', 'Os dois apertam as mãos; um sol aparece no calendário no alto do quadro.', 'Debinha e Dedé `apresentar`, mãos unidas', 'ficha', 'combinar', 'calendario-sois', 'aparecer'),
            L('Hoje, Debinha entrega a ficha', 'conjunto', 'A ficha vai da mão de Debinha até a mão de Dedé.', 'Helena sai do quadro', 'resto da cena', 'emprestar', 'ficha', 'mover'),
            L('Com quem a ficha ficou agora?', 'conjunto', 'Imagem parada. **Pausa de 3 s.**', 'Helena volta, `escuta`', 'tudo', 'participação: apontar', 'ficha', 'lugar vazio pulsando', pose='escuta', pausa=3),
            L('Com Dedé!', 'detalhe', 'Contorno na ficha na mão de Dedé.', 'Dedé `comemorar` curto', 'tudo', 'confirmar', 'ficha', 'contorno progressivo', plano_alvo='mão de Dedé'),
            L('Então ela é dele para sempre?', 'conjunto', 'O Zappy aparece atrás da barraca, longe da ficha.', 'Zappy fala; Helena `repouso`', 'personagens e ficha', 'dúvida curta do Zappy', 'ficha', 'aparecer', pose='repouso', zappy='falando'),
            L('emprestar não é dar de presente', 'comparação', 'Meme vetorial de 2 s: um laço de presente aparece sobre a ficha e é riscado com um X desenhado.', 'Helena `apresentar`', 'personagens', 'distinguir de presente', 'meme-laco-presente', 'troca de estado', pose='apresentar'),
            L('Agora o sol se põe e nasce de novo', 'conjunto', 'O céu escurece e clareia; um segundo sol aparece no calendário.', 'personagens em `repouso`', 'personagens e ficha', 'passagem do tempo', 'calendario-sois', 'troca de estado'),
            L('O que você acha: a ficha fica com Dedé ou volta para Debinha?', 'conjunto', 'Imagem parada, a ficha na mão de Dedé.', 'Helena `pensar`', 'tudo', 'pergunta', 'ficha', 'aparecer', pose='pensar'),
            L('Mostre com o dedo para onde ela vai', 'conjunto', 'Nada se move e nenhuma seta aparece. **Pausa de 3 s.**', 'Helena `escuta`', 'tudo', 'passar a vez', 'ficha', 'lugar vazio pulsando', pose='escuta', pausa=3),
        ],
        termina='Ficha na mão de Dedé no dia combinado, Debinha ao lado e nenhuma seta; a ficha não se move.'),
    'olitef-faisca-fundamentos-a05-p02': dict(
        elenco=['helena', 'debinha-crianca'], cenario='praca-governo',
        objetos=['caixa-guardar', 'predio-governo', 'parquinho', 'ficha', 'seta'],
        linhas=[
            L('O Dedé pegou uma ficha emprestada', 'conjunto', 'Retomar a ficha emprestada e a seta de volta.', 'Helena `apresentar`', 'fundo', 'retomar a ideia', 'retomada', 'aparecer', pose='apresentar'),
            L('Já a caixa de guardar', 'médio', 'Helena ao lado da caixa da aula anterior, parada num canto.', 'Helena `apontar-d` para a caixa', 'caixa', 'retomar', 'caixa-guardar', 'aparecer', pose='apontar-d'),
            L('Ela só guarda as fichas', 'detalhe', 'A caixa parada; nenhuma ação acontece.', 'Helena `repouso`', 'caixa', 'contraste', 'caixa-guardar', 'aparecer', pose='repouso', plano_alvo='caixa'),
            L('Emprestar é diferente', 'comparação', 'Miniatura da cena anterior ao lado da caixa: Dedé e Debinha de mãos dadas no combinado.', 'Helena `apresentar`', 'caixa', 'lembrar o combinado', 'helena', 'comparar lado a lado', pose='apresentar'),
            L('Agora olha este prédio', 'conjunto', 'Corte para a praça: prédio do governo com escadaria e colunas, uma escola e uma rua ao fundo e o parquinho com o escorregador quebrado ao lado.', 'Helena `apontar-d` para o prédio', 'praça', 'situar', 'predio-governo', 'aparecer', pose='apontar-d'),
            L('O governo quer consertar o parquinho da praça', 'detalhe', 'O escorregador quebrado em detalhe, com cones de obra.', 'Helena sai do quadro', 'prédio', 'motivo', 'parquinho', 'aparecer', plano_alvo='parquinho'),
            L('Eu empresto duas fichas!', 'conjunto', 'Debinha fala, com duas fichas na mão; uma seta é desenhada da mão dela até a porta do prédio.', 'Debinha fala e mostra as fichas', 'prédio', 'emprestar', 'seta', 'contorno progressivo', voz='debinha-crianca'),
            L('Siga a seta com o dedo', 'conjunto', 'As duas fichas percorrem a seta devagar até a porta do prédio.', 'Debinha acompanha com o olhar', 'resto da cena', 'trajeto', 'ficha', 'trajeto'),
            L('Onde as fichas chegaram?', 'conjunto', 'Imagem parada. **Pausa de 3 s.**', 'Helena volta, `escuta`', 'tudo', 'participação: apontar', 'ficha', 'lugar vazio pulsando', pose='escuta', pausa=3),
            L('quem recebeu as fichas emprestadas', 'comparação', 'A caixa à esquerda e o prédio à direita, lado a lado; a seta à vista e as fichas paradas na porta do prédio. **Pausa de 2 s.**', 'Helena `pensar` e depois `escuta`', 'tudo', 'participação: escolher', 'predio-governo', 'comparar lado a lado', pose='escuta', pausa=2),
            L('E quem combinou devolver?', 'comparação', 'Nada muda e nenhum símbolo de combinado aparece. **Pausa de 3 s.**', 'Helena `escuta`', 'tudo', 'participação: escolher', 'predio-governo', 'lugar vazio pulsando', pose='escuta', pausa=3),
            L('Pense na seta', 'comparação', 'A seta pulsa uma vez; nada mais muda.', 'Helena `apresentar` e termina em `escuta`', 'tudo', 'passar a vez', 'seta', 'lugar vazio pulsando', pose='escuta'),
        ],
        termina='Caixa e prédio lado a lado, a seta à vista e as duas fichas paradas na porta do prédio, sem símbolo de combinado.'),
    }),
6: dict(
    objetivo='Mostrar que o valor do cartão pode subir ou descer e separar o que se vende do lugar onde se vende.',
    bncc='EF01MA20 · EF01MA03 · EI03ET05',
    olitef='MA03/MT01 a MT03',
    faca='Como no vídeo: mostrar o caminho em que o cartão vale menos e o caminho em que vale mais. Agora outro caso: na feira dos cartões, mostrar o que está à venda e o lugar onde as pessoas se encontram.',
    clipes={
    'olitef-faisca-fundamentos-a06-p01': dict(
        elenco=['helena', 'debinha-crianca', 'dede-crianca', 'zappy'], cenario='barraca-limonada',
        objetos=['cartao-estrela', 'barraca-miniatura', 'ficha', 'sol', 'nuvem-chuva', 'figurantes-fila', 'bifurcacao', 'interrogacao'],
        linhas=[
            L('Dedé montou uma barraca de limonada', 'conjunto', 'Barraca de limonada; Dedé de avental atrás do balcão e Debinha ao lado com a jarra.', 'Dedé `apresentar`; Debinha `comemorar` curto; Helena `apresentar`', 'barraca', 'situar', 'cena', 'aparecer', pose='apresentar'),
            L('Por isso ela ganhou este cartão com uma estrela', 'próximo', 'O cartão com estrela aparece na mão de Debinha; a câmera se aproxima dele.', 'Debinha `apresentar` o cartão', 'barraca', 'apresentar o cartão', 'cartao-estrela', 'aparecer', plano_alvo='cartão'),
            L('que mostra que um pedacinho da barraca é dela', 'detalhe', 'Ao lado do cartão, uma barraca em miniatura com uma fatia acesa: o pedacinho de Debinha.', 'Helena sai do quadro', 'cartão', 'significado', 'barraca-miniatura', 'troca de estado', plano_alvo='cartão'),
            L('Hoje, o cartão vale cinco fichas', 'comparação', 'Cinco fichas alinhadas ao lado do cartão.', 'sem personagem no quadro', 'cartão', 'valor de hoje', 'fichas', 'aparecer'),
            L('Só que o valor do cartão pode mudar', 'comparação', 'Do cartão saem dois caminhos, um para cima e outro para baixo.', 'sem personagem no quadro', 'cinco fichas', 'abrir possibilidades', 'bifurcacao', 'contorno progressivo'),
            L('Num dia de sol', 'comparação', 'Caminho de cima: sol, fila de clientes na barraca e seis fichas na mesma escala das cinco.', 'sem personagem no quadro', 'caminho de baixo', 'possibilidade de subir', 'sol', 'aparecer'),
            L('Num dia de chuva', 'comparação', 'Caminho de baixo: nuvem de chuva, barraca vazia e quatro fichas na mesma escala.', 'sem personagem no quadro', 'caminho de cima', 'possibilidade de descer', 'nuvem-chuva', 'aparecer'),
            L('Mostre o caminho em que o cartão vale menos', 'comparação', 'Os dois caminhos parados. **Pausa de 3 s.**', 'Helena volta, `escuta`', 'tudo', 'participação: apontar', 'bifurcacao', 'lugar vazio pulsando', pose='escuta', pausa=3),
            L('E amanhã, vai fazer sol ou vai chover?', 'comparação', 'Volta à bifurcação com um ponto de interrogação no céu. O Zappy olha para o alto, do lado de fora dos dois caminhos.', 'Zappy fala; Helena `pensar`, de boca parada', 'caminhos', 'incerteza', 'interrogacao', 'aparecer', pose='pensar', zappy='falando'),
            L('talvez suba, talvez desça', 'comparação', 'Os dois caminhos piscam juntos, com o mesmo destaque.', 'Helena `apresentar` com uma mão para cima e outra para baixo', 'tudo', 'nomear a ideia', 'bifurcacao', 'troca de estado', pose='apresentar'),
            L('E aí, dá para prometer que amanhã o cartão vai valer mais?', 'comparação', 'Imagem parada, nenhum caminho marcado. **Pausa de 3 s.**', 'Helena `escuta`', 'tudo', 'passar a vez', 'bifurcacao', 'lugar vazio pulsando', pose='escuta', pausa=3),
        ],
        termina='Bifurcação com o caminho do sol e o da chuva com o mesmo destaque e um ponto de interrogação no céu; nenhum caminho marcado.'),
    'olitef-faisca-fundamentos-a06-p02': dict(
        elenco=['helena', 'debinha-crianca', 'dede-crianca'], cenario='feira-rua',
        objetos=['barraca-feira', 'laranjas', 'figurantes-feira', 'contorno-continuo', 'contorno-tracejado', 'cartao-estrela'],
        linhas=[
            L('Na barraca do Dedé', 'conjunto', 'Retomar a barraca de limonada e o cartão com a estrela.', 'Helena `apresentar`', 'fundo', 'retomar a ideia', 'retomada', 'aparecer', pose='apresentar'),
            L('Você já foi a uma feira', 'conjunto', 'Feira de rua com barracas de fruta e de pastel; uma pessoa compra laranjas.', 'Helena `apresentar`', 'feira', 'situação conhecida', 'cena', 'aparecer', pose='apresentar'),
            L('As laranjas são o que se vende', 'detalhe', 'Um contorno de traço contínuo envolve as laranjas.', 'Helena `apontar-d`', 'feira', 'o que se vende', 'laranjas', 'contorno progressivo', pose='apontar-d', plano_alvo='laranjas'),
            L('E a feira é o lugar', 'conjunto', 'Um contorno tracejado envolve a feira inteira; os dois contornos ficam um instante.', 'Helena `apresentar` com os braços abertos', 'laranjas', 'o lugar', 'feira-rua', 'contorno progressivo', pose='apresentar'),
            L('Uma coisa é o que se vende', 'comparação', 'Os dois contornos piscam alternados: primeiro o das laranjas, depois o da feira.', 'Helena `apontar-d` e depois `apresentar`', 'tudo', 'distinguir', 'laranjas', 'comparar lado a lado'),
            L('Agora imagine uma feira diferente', 'conjunto', 'Fusão para a feira dos cartões com estrela: Debinha de um lado com o cartão e Dedé chegando do outro.', 'Debinha `apresentar` o cartão; Dedé `apontar-e` para o cartão; Helena sai do quadro', 'feira', 'transferir a ideia', 'cena', 'aparecer'),
            L('Os dois se encontram ali', 'conjunto', 'Debinha e Dedé param frente a frente no meio da feira.', 'Debinha e Dedé em três quartos, frente a frente', 'feira', 'encontro', 'debinha-crianca', 'mover'),
            L('o que está à venda?', 'conjunto', 'Imagem parada, sem contorno nenhum. **Pausa de 3 s.**', 'Helena volta, `escuta`', 'tudo', 'participação: apontar', 'cartao-estrela', 'lugar vazio pulsando', pose='escuta', pausa=3),
            L('qual é o lugar onde os dois se encontraram?', 'conjunto', 'Imagem parada, ainda sem contorno. **Pausa de 3 s.**', 'Helena `escuta`', 'tudo', 'participação: apontar', 'feira-cartoes', 'lugar vazio pulsando', pose='escuta', pausa=3),
            L('Depois é a sua vez de mostrar', 'conjunto', 'Nada muda.', 'Helena `apresentar` e termina em `escuta`', 'tudo', 'passar a vez', 'helena', 'aparecer', pose='escuta'),
        ],
        termina='Feira dos cartões com Debinha e Dedé frente a frente e o cartão na mão de Debinha, sem nenhum contorno.'),
    }),
}

TAG = re.compile(r'\[[^\]]+\]\s*')


def duracao(parte, linhas):
    palavras = len(parte['script'].split())
    return round(palavras / 2.3 + sum(l['pausa'] or 0 for l in linhas))


def objetos_md(objs):
    return ', '.join('`' + o + '`' for o in objs)


cenas = dict(curso='olitef-faisca-fundamentos', versao=1, clipes=[])
for n, aula in AULAS.items():
    licao = curso['lessons'][n - 1]
    md = [f'# Aula {n} · {licao["title"]}', '',
          f'**Objetivo observável:** {aula["objetivo"]} · **BNCC:** {aula["bncc"].replace(" · ", ", ")} · **Faça você:** {aula["faca"]}', '',
          f'**Base para a OLITEF:** {aula["olitef"]} da matriz do curso, como preparação de base: a olimpíada ainda não recebe esta idade. [Alinhamento da faixa](../../ALINHAMENTO.md)', '',
          'A fala vem de `roteiros/curso.json` e não é reescrita aqui. Cada âncora é um trecho exato da fala; o tempo vem do áudio gerado. Sem texto escrito na cena: números, objetos e símbolos fazem o trabalho.', '']
    for chave, clipe in aula['clipes'].items():
        li, parte = partes[chave]
        assert li == n
        linhas = clipe['linhas']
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
               f'**Acervo usado:** elenco ' + ', '.join('`' + e + '`' for e in clipe['elenco']) + f'; cenário `{clipe["cenario"]}`; objetos {objetos_md(clipe["objetos"])}. O que ainda falta desenhar está no [README](README.md).', '']
        planos, eventos, ultimo = [], [], None
        for l in linhas:
            if (l['plano'], l['plano_alvo']) != ultimo:
                p = dict(ancora=l['ancora'], plano=l['plano'])
                if l['plano_alvo']:
                    p['alvo'] = l['plano_alvo']
                planos.append(p)
                ultimo = (l['plano'], l['plano_alvo'])
            parada = l['mecanismo'] == 'lugar vazio pulsando' and 'puls' not in l['imagem']
            if l['alvo'] != 'helena' and not parada:
                eventos.append(dict(ancora=l['ancora'], alvo=l['alvo'], mecanismo=l['mecanismo'], detalhe=l['imagem'].replace('**', '')))
            if l['zappy']:
                eventos.append(dict(ancora=l['ancora'], alvo='zappy', pose=l['zappy']))
            if l['voz']:
                eventos.append(dict(ancora=l['ancora'], alvo=l['voz'], pose='falando'))
            if l['pose']:
                e = dict(ancora=l['ancora'], alvo='helena', pose=l['pose'])
                if l['pausa']:
                    e['pausaS'] = l['pausa']
                eventos.append(e)
        cenas['clipes'].append(dict(clipe=chave, aula=n, duracaoEstimadaS=seg, elenco=clipe['elenco'], cenario=clipe['cenario'], objetos=clipe['objetos'], planos=planos, eventos=eventos, terminaEm=clipe['termina']))
    (SAIDA / f'aula-{n:02d}.storyboard.md').write_bytes(('\n'.join(md)).encode('utf-8'))
(SAIDA / 'cenas.json').write_bytes((json.dumps(cenas, ensure_ascii=False, indent=2) + '\n').encode('utf-8'))
for arquivo, texto in lotes(cenas['clipes']).items():
    (SAIDA.parent / 'vozes' / arquivo).write_bytes(texto.encode('utf-8'))
total = sum(c['duracaoEstimadaS'] for c in cenas['clipes'])
print('clipes', len(cenas['clipes']), 'duração total estimada', total, 's')
for c in cenas['clipes']:
    print(c['clipe'], c['duracaoEstimadaS'])
