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
    'mesa-dinheiro': 'mesa da casa com a carteira, as cédulas e as moedas do Brasil em desenho simplificado',
    'balcao-padaria': 'balcão da padaria com a etiqueta e a fila de números do troco',
    'painel-escola': 'pátio da escola com o painel de cem quadradinhos',
    'loja-jogos': 'loja de jogos com o cartaz de desconto e o painel de cem quadradinhos',
    'predio-banco-central': 'prédio do Banco Central, sem marca, com a mesa de reunião do Copom',
    'mesa-noticias': 'mesa com os três cartões de siglas e o jornal da Vila',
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
    faca='Como no vídeo: pagar o livro com três das cinco fichas. A novidade é decidir se ainda dá para levar o jogo de três fichas. Agora outro caso: passar o lanche por Pix e dizer quanto ficou na conta quando o celular desliga. No desafio: separar o escambo das trocas com dinheiro.',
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
            L('se chama escambo', 'conjunto', 'A palavra escambo aparece embaixo da seta de troca, com a bola de um lado e o livro do outro.', 'Helena `apontar-d`, expressão `atencao`', 'bola e livro', 'nomear', 'seta-troca', 'aparecer', pose='apontar-d'),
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
            L('Agora é a sua vez!', 'comparação', 'A carteira e a livraria aparecem na ordem do jogo. O cursor indica uma ficha, depois Conferir. Em seguida aparecem Conta e Pix enviado. Por fim os cartões aparecem acima dos dois grupos vazios.', 'Helena `apresentar`, expressão `satisfeita`, olhando para a câmera', 'tudo', 'passar a vez', 'caixa-conta', 'troca de estado', pose='apresentar'),
        ],
        termina='Cartões acima dos grupos Com dinheiro e Escambo, sem a classificação.'),
    }),
2: dict(
    objetivo='Reconhecer as cédulas e as moedas do real, juntar moedas que valem o mesmo e montar o troco a partir do preço.',
    bncc='EF02MA20 · EF03MA24 · EF02MA06',
    faca='Como no vídeo: juntar moedas de centavos até completar um real e montar o troco do pão de seis reais. A novidade é achar quanto valem dez moedas de dez centavos. Agora outro caso: escolher as cédulas ou moedas que valem o mesmo que o troco. No desafio: ligar cada valor à etiqueta com R$ e vírgula.',
    clipes={
    K + 'a02-p01': dict(
        elenco=['helena', 'debinha-crianca', 'zappy'], cenario='mesa-dinheiro',
        objetos=['ficha', 'carteira', 'cedula-real', 'moeda-real', 'moeda-centavos', 'figurante-avo'],
        linhas=[
            L('a ficha faz de conta que é dinheiro', 'conjunto', 'Mesa da casa: Debinha segura uma ficha, e a avó, figurante, tem uma carteira. Helena entra pela esquerda.', 'Helena `apresentar`, expressão `satisfeita`; Debinha `curiosa`', 'mesa', 'situar', 'ficha', 'aparecer', pose='apresentar'),
            L('As de papel são as cédulas', 'superior', 'As sete cédulas saem da carteira e param em fila, em desenho simplificado, com a cor e o número grande de cada uma; cada número acende quando é falado.', 'Helena sai do quadro; a avó arruma as cédulas', 'mesa', 'conhecer as cédulas', 'cedula-real', 'contar', plano_alvo='mesa'),
            L('As de metal são as moedas', 'superior', 'Embaixo das cédulas aparecem as moedas de 1 real e de 5, 10, 25 e 50 centavos, com o número grande.', 'sem personagem no quadro', 'cédulas', 'conhecer as moedas', 'moeda-centavos', 'aparecer', plano_alvo='mesa'),
            L('cem centavos juntos valem um real', 'superior', 'A moeda de 1 real vai para o alto, com o número 100 e a palavra centavos ao lado.', 'Helena `apontar-d`, expressão `atencao`', 'outras moedas', 'ligar centavo e real', 'moeda-real', 'aparecer', pose='apontar-d', plano_alvo='mesa'),
            L('Então a moeda maior é sempre a que vale mais?', 'médio', 'O Zappy pousa na borda da mesa, longe das moedas, e fala.', 'Zappy fala, curioso; Helena, de boca parada', 'moedas', 'a pergunta do Zappy', 'zappy', 'mover', zappy='falando'),
            L('quem diz o valor é o número escrito nela', 'superior', 'Duas moedas de tamanhos diferentes lado a lado; o contorno passa só pelos números.', 'Helena `apontar-d`, expressão `atencao`', 'mesa', 'conferir', 'moeda-centavos', 'contorno progressivo', pose='apontar-d', plano_alvo='mesa'),
            L('duas moedas de cinquenta centavos valem um real', 'comparação', 'Duas moedas de 50 centavos de um lado e uma de 1 real do outro, com o sinal de igual no meio.', 'Helena `apresentar`', 'cédulas', 'mesmo valor', 'moeda-centavos', 'comparar lado a lado', pose='apresentar'),
            L('Mostre nos dedos.', 'comparação', 'A moeda de 1 real de um lado e um espaço vazio do outro, com uma moeda de 25 centavos na borda. **Pausa de 4 s.**', 'Helena `escuta`, expressão `curiosa`; quem está na cena pensa junto, de mãos fechadas na frente: os dedos só abrem na resposta', 'tudo', 'brincar: contar nos dedos', 'moeda-real', 'lugar vazio pulsando', pose='escuta', pausa=4, junto='pensar'),
            L('Quatro! Vinte e cinco, cinquenta', 'comparação', 'Quatro moedas de 25 centavos entram uma por número falado, e um total corre embaixo: 25, 50, 75, 100.', 'Helena `contar-dedos`, expressão `satisfeita`; Debinha `contar-dedos`', 'moeda de 1 real', 'conferir', 'moeda-centavos', 'contar', pose='contar-dedos'),
            L('Muda a quantidade de moedas', 'comparação', 'Três jeitos em fila: uma de 1 real, duas de 50 e quatro de 25 centavos, com o sinal de igual entre eles.', 'Helena `apresentar`, expressão `satisfeita`; Debinha `comemorar`', 'tudo', 'sintetizar', 'moeda-centavos', 'comparar lado a lado', pose='apresentar'),
        ],
        termina='Três jeitos de ter 1 real, em fila: uma moeda de 1 real, duas de 50 centavos e quatro de 25 centavos.'),
    K + 'a02-p02': dict(
        elenco=['helena', 'dede-crianca'], cenario='balcao-padaria',
        objetos=['cedula-real', 'moeda-real', 'pao', 'etiqueta', 'reta-do-troco', 'figurante-padeiro'],
        linhas=[
            L('Moedas diferentes podem valer o mesmo', 'médio', 'Ao lado de Helena, duas cédulas de 5 reais, o sinal de igual e uma cédula de 10.', 'Helena `apresentar`, expressão `satisfeita`', 'fundo', 'retomar a parte 1', 'cedula-real', 'comparar lado a lado', pose='apresentar'),
            L('Hoje Dedé foi à padaria', 'conjunto', 'Balcão da padaria: Dedé, o padeiro, figurante, e o pão com a etiqueta 6 reais. Helena entra pela esquerda.', 'Helena `apresentar`; Dedé abre a carteira, expressão `curiosa`', 'padaria', 'situar', 'cena', 'aparecer', pose='apresentar'),
            L('Vou pagar com uma de dez!', 'conjunto', 'Dedé fala e entrega a cédula de 10 reais ao padeiro.', 'Dedé fala, expressão `satisfeita`', 'pão', 'pagar com mais', 'dede-crianca', 'troca de estado', voz='dede-crianca'),
            L('uma parte volta para ele', 'próximo', 'A cédula de 10 fica no balcão, ao lado da etiqueta 6, e uma seta tracejada volta para Dedé.', 'Helena `apontar-d`, expressão `atencao`', 'cédula', 'o que volta', 'reta-do-troco', 'contorno progressivo', pose='apontar-d', plano_alvo='balcão'),
            L('Essa parte que volta se chama troco', 'próximo', 'A palavra troco aparece em cima da seta.', 'sem gesto novo', 'balcão', 'nomear', 'reta-do-troco', 'aparecer', plano_alvo='balcão'),
            L('sete, oito, nove, dez', 'comparação', 'Uma fila de números de 6 a 10; a cada número falado, uma moeda de 1 real cai no lugar.', 'Helena `contar-dedos`, expressão `atencao`; Dedé `contar-dedos`, no ritmo da contagem', 'etiqueta 6', 'contar a partir do preço', 'moeda-real', 'contar', pose='contar-dedos'),
            L('Quantos reais ele contou?', 'comparação', 'A fila de 6 a 10 com as moedas no lugar, paradas. **Pausa de 3 s.**', 'Helena `escuta`, expressão `curiosa`; Dedé `pensar`', 'tudo', 'participação: contar o troco', 'reta-do-troco', 'lugar vazio pulsando', pose='escuta', pausa=3),
            L('Quatro!', 'comparação', 'As quatro moedas acendem juntas e vão para a mão de Dedé.', 'Helena `apresentar`, expressão `satisfeita`; Dedé `comemorar`', 'etiqueta', 'conferir', 'moeda-real', 'mover', pose='apresentar'),
            L('duas cédulas de dois reais ou quatro moedas de um real', 'comparação', 'Dois grupos lado a lado: duas cédulas de 2 reais e quatro moedas de 1 real, com o sinal de igual.', 'Helena `apontar-d`, expressão `atencao`', 'balcão', 'mesmo valor', 'cedula-real', 'comparar lado a lado', pose='apontar-d'),
            L('Seis mais quatro dá dez', 'comparação', 'O preço 6 e o troco 4 se juntam e formam a cédula de 10.', 'Helena `apresentar`, expressão `satisfeita`', 'pão', 'conferir juntando', 'reta-do-troco', 'separar e juntar', pose='apresentar'),
            L('o troco está no bolso', 'próximo', 'Dedé guarda o troco no bolso e segura o pão; a etiqueta fica na vitrine do balcão.', 'Helena `apresentar`, expressão `satisfeita`; Dedé `comemorar`', 'etiqueta', 'fechar a compra', 'moeda-real', 'mover', pose='apresentar', plano_alvo='balcão'),
        ],
        termina='Dedé com o pão e o troco no bolso, e a etiqueta do pão na vitrine do balcão.'),
    K + 'a02-p03': dict(
        elenco=['helena', 'dede-crianca'], cenario='balcao-padaria',
        objetos=['pao', 'etiqueta', 'copo-suco', 'bala', 'moeda-real'],
        linhas=[
            L('Na padaria, Dedé leu os preços nas etiquetas', 'conjunto', 'Vitrine da padaria com três etiquetas viradas: a do pão, a do suco e a da bala. Dedé olha de perto; Helena entra pela esquerda.', 'Helena `apresentar`, expressão `satisfeita`; Dedé `curiosa`', 'vitrine', 'situar', 'cena', 'aparecer', pose='apresentar'),
            L('um R, um cifrão e o número seis', 'próximo', 'A etiqueta do pão vira e se escreve aos poucos, uma peça por palavra falada: R, cifrão e 6.', 'Helena sai do quadro', 'pão', 'ler a etiqueta', 'etiqueta', 'contorno progressivo', plano_alvo='etiqueta do pão'),
            L('querem dizer reais', 'próximo', 'O R e o cifrão ganham contorno, com a palavra reais embaixo.', 'sem personagem no quadro', 'etiqueta', 'o que o sinal diz', 'etiqueta', 'contorno progressivo', plano_alvo='etiqueta do pão'),
            L('Na etiqueta do suco', 'próximo', 'A etiqueta do suco vira: R$ 2,50.', 'Dedé `apontar-d`', 'suco', 'outra etiqueta', 'copo-suco', 'aparecer', plano_alvo='etiqueta do suco'),
            L('O que fica antes da vírgula são os reais', 'próximo', 'O 2 desce para um lugar com moedas de 1 real, e o 50 desce para um lugar com uma moeda de 50 centavos; a vírgula fica no meio.', 'Helena `apontar-d`, expressão `atencao`', 'etiqueta', 'separar as duas partes', 'etiqueta', 'separar e juntar', pose='apontar-d', plano_alvo='etiqueta do suco'),
            L('Quanto custa o suco? Diga em voz alta.', 'comparação', 'A etiqueta R$ 2,50 parada, com as duas partes acesas. **Pausa de 4 s.**', 'Helena `escuta`, expressão `curiosa`; Dedé `pensar`', 'tudo', 'participação: ler o preço', 'etiqueta', 'lugar vazio pulsando', pose='escuta', pausa=4),
            L('Dois reais e cinquenta centavos!', 'comparação', 'As duas moedas de 1 real e a de 50 centavos acendem, uma por vez.', 'Helena `apresentar`, expressão `satisfeita`; Dedé `comemorar`', 'etiqueta', 'conferir', 'moeda-real', 'contar', pose='apresentar'),
            L('Nela está escrito zero vírgula cinquenta', 'próximo', 'A etiqueta da bala vira: R$ 0,50, com uma moeda de 50 centavos ao lado.', 'Helena `apontar-d`, expressão `atencao`', 'bala', 'só centavos', 'bala', 'aparecer', pose='apontar-d', plano_alvo='etiqueta da bala'),
            L('Agora é a sua vez!', 'comparação', 'Os grupos de moedas e os dois valores aparecem sem as ligações. Em seguida, as fichas da padaria e o espaço do troco. Por último, os valores e as etiquetas.', 'Helena `apresentar`, expressão `satisfeita`, olhando para a câmera', 'tudo', 'passar a vez', 'etiqueta', 'troca de estado', pose='apresentar'),
        ],
        termina='Valores e etiquetas por combinar, sem ligações.'),
    }),
3: dict(
    objetivo='Escolher pelo que protege agora e anotar o que entrou e o que saiu até reconhecer o saldo.',
    bncc='EF02MA20 · EF03MA06 · EF02MA06',
    faca='Como no vídeo: separar a capa e a bola entre o que protege da chuva e o que pode esperar. A novidade é escolher de novo no dia do treino, com a bola do time furada. Agora outro caso: passar o lanche e o suco para os gastos e decidir se o saldo paga um caderno de quatro fichas. No desafio: dar nome à receita, à despesa e ao saldo e reconhecer um desejo.',
    clipes={
    K + 'a03-p01': dict(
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
            L('é uma necessidade', 'comparação', 'A capa e a bola lado a lado; em cima da capa entra a palavra necessidade e, em cima da bola, a palavra desejo, uma por vez, quando são faladas.', 'Helena `apontar-e`, expressão `atencao`', 'vitrine', 'nomear', 'capa-chuva', 'comparar lado a lado', pose='apontar-e'),
            L('No outro dia, o sol apareceu', 'conjunto', 'Fusão para a mesma rua com sol: a turma, figurantes, de mochila; a capa pendurada num gancho.', 'Debinha `apresentar`, expressão `satisfeita`', 'rua', 'a situação muda', 'sol', 'troca de estado'),
            L('A capa ainda vem primeiro?', 'conjunto', 'A rua com sol e a capa pendurada, sem destaque. **Pausa de 3 s.**', 'Helena `escuta`, expressão `curiosa`; Debinha `pensar`', 'tudo', 'participação: escolher de novo', 'capa-chuva', 'lugar vazio pulsando', pose='escuta', pausa=3),
            L('Agora não!', 'conjunto', 'A capa fica no gancho; Debinha sai com a turma.', 'Debinha `comemorar`; Helena `apresentar`, expressão `descoberta`', 'rua', 'sintetizar', 'capa-chuva', 'troca de estado', pose='apresentar'),
        ],
        termina='Rua com sol, a capa no gancho e Debinha saindo com a turma.'),
    K + 'a03-p02': dict(
        elenco=['helena', 'dede-crianca', 'zappy'], cenario='folha-colunas',
        objetos=['ficha', 'carteira', 'folha-colunas', 'seta-entrou', 'seta-saiu', 'lanche', 'copo-suco', 'caderno'],
        linhas=[
            L('Dedé ganhou oito fichas da avó para o passeio', 'conjunto', 'Dedé à mesa com a carteira e oito fichas numa fileira. Helena entra pela esquerda.', 'Helena `apresentar`; Dedé `comemorar` curto', 'mesa', 'situar', 'cena', 'aparecer', pose='apresentar'),
            L('anotar tudo numa folha com duas colunas', 'superior', 'Vista de cima da folha: uma seta entrando no alto de uma coluna e uma seta saindo no alto da outra, sem palavras.', 'Helena sai do quadro', 'fichas', 'organizar', 'folha-colunas', 'aparecer', plano_alvo='folha'),
            L('O que entra também se chama receita', 'superior', 'A palavra receita entra no alto da coluna do que entrou, e a palavra despesa, no alto da coluna do que saiu, uma por vez.', 'sem personagem no quadro', 'setas', 'nomear', 'folha-colunas', 'contorno progressivo', plano_alvo='folha'),
            L('o lanche custou três fichas', 'superior', 'Três fichas passam da carteira para a coluna do que saiu, uma por vez; o lanche aparece desenhado ao lado.', 'sem personagem no quadro', 'outras fichas', 'primeira saída', 'ficha', 'mover', plano_alvo='folha'),
            L('depois o suco custou mais duas', 'superior', 'Mais duas fichas passam para a mesma coluna, separadas das três por um pequeno espaço; o copo de suco aparece ao lado.', 'sem personagem no quadro', 'as três já movidas', 'segunda saída', 'ficha', 'mover', plano_alvo='folha'),
            L('Ih, as fichas sumiram!', 'superior', 'O Zappy pousa na beirada da folha, longe das colunas, e olha a carteira; as cinco fichas continuam à vista na coluna do que saiu.', 'Zappy fala, espantado; Helena, fora do quadro, de boca parada', 'fichas', 'engano comum do Zappy', 'zappy', 'mover', plano_alvo='folha', zappy='falando'),
            L('Quantas fichas saíram ao todo?', 'superior', 'As três e as duas na coluna do que saiu, separadas por um pequeno espaço. **Pausa de 4 s.**', 'Helena `escuta`, expressão `curiosa`', 'tudo', 'participação: juntar', 'folha-colunas', 'lugar vazio pulsando', pose='escuta', pausa=4, plano_alvo='folha'),
            L('Três do lanche e duas do suco: cinco!', 'superior', 'As três acendem, depois as duas, e as cinco ficam juntas.', 'Helena `contar-dedos`, expressão `satisfeita`', 'fichas da carteira', 'conferir', 'ficha', 'contar', pose='contar-dedos', plano_alvo='folha'),
            L('têm um nome: saldo', 'superior', 'Contorno nas fichas que ficaram na carteira, sem número.', 'Helena `apontar-d`, expressão `atencao`', 'colunas', 'nomear a ideia', 'carteira', 'contorno progressivo', pose='apontar-d', plano_alvo='folha'),
            L('Na volta, Dedé viu um caderno na vitrine', 'conjunto', 'O caderno aparece na vitrine, sem preço à vista; Dedé olha a carteira.', 'Dedé `pensar`, expressão `curiosa`', 'folha', 'para que serve o saldo', 'caderno', 'aparecer'),
            L('Agora é a sua vez!', 'superior', 'A capa e a bola aparecem. Depois, as oito fichas ficam do lado do saldo. Por fim, os três cartões ficam sobre os grupos Saldo, Receita e Despesa.', 'Helena `apresentar`, expressão `satisfeita`, olhando para a câmera', 'tudo', 'passar a vez', 'folha-colunas', 'troca de estado', pose='apresentar', plano_alvo='folha'),
        ],
        termina='Os cartões e os três grupos vazios.'),
    }),
4: dict(
    objetivo='Comparar o preço com tudo junto e prever quando uma meta de poupança fica pronta.',
    bncc='EF03MA24 · EF02MA06 · EF02MA18',
    faca='Como no vídeo: abrir preço, entrega e total da caixa de suco e escolher onde se gasta menos. A novidade é a entrega de A ficar grátis. Agora outro caso: avançar as semanas do cofrinho até a meta e prever o que muda se uma semana ficar sem depósito.',
    clipes={
    K + 'a04-p01': dict(
        elenco=['helena', 'debinha-crianca', 'zappy'], cenario='vitrines-ab',
        objetos=['cesta-piquenique', 'caixa-suco', 'etiqueta', 'caminhao-entrega', 'quadro-tres-colunas', 'ficha'],
        linhas=[
            L('Debinha vai fazer um piquenique', 'conjunto', 'Debinha e Helena com a cesta, a caixa de suco e a maçã.', 'Helena `apresentar`; Debinha `curiosa`', 'rua', 'situar', 'cena', 'aparecer', pose='apresentar'),
            L('Ela achou a mesma caixa em duas lojas da Vila', 'comparação', 'Duas vitrines lado a lado, a mesma caixa nas duas, as letras A e B nos toldos.', 'Helena sai do quadro', 'caixas', 'mesmo produto', 'caixa-suco', 'comparar lado a lado'),
            L('Na loja A custa dez reais', 'comparação', 'Etiqueta 10 embaixo da caixa da loja A; na fala da loja B, etiqueta 14.', 'sem personagem no quadro', 'caixas', 'preços', 'etiqueta', 'aparecer'),
            L('Qual parece mais barata?', 'comparação', 'As duas etiquetas paradas. **Pausa de 3 s.**', 'Helena volta, `escuta`', 'tudo', 'participação: prever', 'etiqueta', 'lugar vazio pulsando', pose='escuta', pausa=3),
            L('Dez é menos que catorze, eu levo a da loja A!', 'comparação', 'O Zappy fala ao lado da loja A. Os dois preços continuam visíveis.', 'Zappy fala, animado; Helena, de boca parada', 'etiquetas', 'engano comum do Zappy', 'zappy', 'mover', zappy='falando'),
            L('tem mais um número embaixo do preço', 'detalhe', 'Mostrar o caminhãozinho com mais seis reais embaixo do preço da loja A.', 'Helena `surpresa` e depois `apontar-d`', 'loja B', 'surpresa', 'caminhao-entrega', 'aparecer', pose='apontar-d', plano_alvo='etiqueta da loja A'),
            L('a loja B entrega sem cobrar nada', 'detalhe', 'O caminhãozinho da loja B com 0.', 'sem gesto novo', 'loja A', 'comparar', 'caminhao-entrega', 'aparecer', plano_alvo='etiqueta da loja B'),
            L('Vamos juntar na loja A', 'comparação', 'Quadro com preço, entrega e total, uma coluna por vez. A cada número depois do dez, acende uma ficha. A contagem fica ao lado das fichas. Só o dezesseis entra no total.', 'O quadro e as fichas ocupam o primeiro plano durante a contagem', 'linha da loja B', 'juntar', 'quadro-tres-colunas', 'contar', pose='contar-dedos'),
            L('qual loja custa menos?', 'comparação', 'Totais 16 e 14 um embaixo do outro, na mesma escala. **Pausa de 3 s.**', 'Helena `escuta`', 'tudo', 'participação: escolher', 'quadro-tres-colunas', 'lugar vazio pulsando', pose='escuta', pausa=3),
            L('A loja B!', 'comparação', 'Contorno no total da loja B.', 'Helena `apresentar`, expressão `satisfeita`', 'linha A', 'conferir', 'quadro-tres-colunas', 'contorno progressivo', pose='apresentar'),
            L('Antes de escolher, olhe sempre o preço com tudo junto', 'conjunto', 'Volta às duas vitrines com as etiquetas e os caminhõezinhos, com o total de cada uma.', 'Helena `apresentar`, expressão `satisfeita`', 'tudo', 'guardar a ideia', 'cena', 'troca de estado', pose='apresentar'),
        ],
        termina='As duas vitrines com preço, entrega e total à vista.'),
    K + 'a04-p02': dict(
        elenco=['helena', 'dede-crianca'], cenario='estante-cofrinho',
        objetos=['livro-dinossauro', 'cofrinho-seis-lugares', 'ficha', 'calendario-semanas', 'balao-pensamento'],
        linhas=[
            L('Dedé quer um livro de dinossauros', 'conjunto', 'Dedé mostra o livro de seis fichas e o cofrinho com duas.', 'Helena `apresentar`; Dedé `apontar-d` para o livro', 'estante', 'situar', 'cena', 'aparecer', pose='apresentar'),
            L('Olha o cofrinho com seis lugares', 'próximo', 'Cofrinho de lado com seis janelas em fila, duas com ficha.', 'Helena sai do quadro', 'livro', 'localizar', 'cofrinho-seis-lugares', 'aparecer', plano_alvo='cofrinho'),
            L('Mostre nos dedos.', 'próximo', 'As quatro janelas vazias ficam sem destaque até a resposta. **Pausa de 4 s.**', 'Helena `escuta`, expressão `curiosa`; quem está na cena pensa junto, de mãos fechadas na frente: os dedos só abrem na resposta', 'tudo', 'brincar: contar nos dedos', 'cofrinho-seis-lugares', 'lugar vazio pulsando', pose='escuta', pausa=4, plano_alvo='cofrinho', junto='pensar'),
            L('Faltam quatro, os quatro lugares vazios', 'próximo', 'Os quatro lugares vazios acendem, um por vez.', 'Helena `contar-dedos`', 'fichas guardadas', 'conferir', 'cofrinho-seis-lugares', 'contar', pose='contar-dedos', plano_alvo='cofrinho'),
            L('Toda semana eu vou guardar mais duas fichas!', 'conjunto', 'Dedé fala. Duas fichas aparecem sobre a fenda do cofrinho e as semanas ficam abaixo dele.', 'Dedé apresenta o plano', 'cofrinho', 'o plano', 'calendario-semanas', 'aparecer', voz='dede-crianca', tom='[confident, clear, unhurried voice]'),
            L('Aqui, vamos brincar de fazer um depósito no cofrinho', 'médio', 'Duas fichas acima da fenda.', 'Helena `apresentar`', 'cofrinho e calendário', 'nomear a ideia', 'helena', 'aparecer', pose='apresentar'),
            L('Na primeira semana, mais dois lugares se enchem', 'próximo', 'Duas fichas ocupam o terceiro e o quarto lugares. A primeira semana fica amarela.', 'Dedé solta as fichas', 'calendário', 'primeiro depósito', 'ficha', 'mover', plano_alvo='cofrinho'),
            L('Com o plano, dá para descobrir o dia do livro', 'conjunto', 'A faixa do calendário inteira, com o livro acima do cofrinho.', 'Dedé `pensar`, expressão `curiosa`; Helena `apontar-d`, expressão `atencao`', 'cofrinho', 'para que serve o plano', 'calendario-semanas', 'aparecer', pose='apontar-d'),
            L('Agora é a sua vez!', 'conjunto', 'O quadro das lojas destaca os botões Entrega e Total. Depois o cofrinho volta a duas fichas. No quadro da meta, aparecem os botões da primeira e da segunda semana, sem mostrar a solução.', 'Helena `apresentar`, expressão `satisfeita`, olhando para a câmera', 'tudo', 'passar a vez', 'calendario-semanas', 'troca de estado', pose='apresentar'),
        ],
        termina='Quadro das semanas sem a resposta, com o cofrinho em duas fichas.'),
    }),
5: dict(
    objetivo='Repartir em duas partes iguais, ver que a metade depende do todo e separar o desconto do preço a pagar.',
    bncc='EF02MA08 · EF03MA24',
    faca='Como no vídeo: dividir oito fichas em duas metades. A novidade é manter as metades quando chegam mais duas. Agora outro caso: tirar do preço de dez fichas só o desconto e dizer quanto se paga com metade de desconto.',
    clipes={
    K + 'a05-p01': dict(
        elenco=['helena', 'debinha-crianca', 'dede-crianca', 'zappy'], cenario='mesa-gincana',
        objetos=['ficha', 'cartao-azul-circulo', 'cartao-verde-triangulo'],
        linhas=[
            L('Debinha e Dedé vão dividir oito fichas da gincana da Vila', 'conjunto', 'Mesa da gincana: oito fichas em fila no meio; à esquerda o cartão azul com um círculo, à direita o cartão verde com um triângulo. Debinha e Dedé apresentam os grupos.', 'Helena `apresentar`; Debinha e Dedé `curiosa`', 'mesa', 'situar', 'cena', 'aparecer', pose='apresentar'),
            L('Como dá para dividir sem errar?', 'superior', 'Fichas paradas no meio da mesa. **Pausa de 3 s.**', 'Helena `escuta`', 'tudo', 'participação: propor', 'ficha', 'lugar vazio pulsando', pose='escuta', pausa=3, plano_alvo='mesa'),
            L('Um jeito bom é dar uma ficha para cada lado', 'superior', 'As fichas vão uma para cada lado, alternando; as de lados opostos ficam alinhadas em pares.', 'Helena sai do quadro', 'cartões', 'repartir', 'ficha', 'separar e juntar', plano_alvo='mesa'),
            L('Pronto, quatro de cada lado', 'superior', 'Cada grupo acende ficha por ficha.', 'sem personagem no quadro', 'pares', 'conferir', 'ficha', 'contar', plano_alvo='mesa'),
            L('cada parte é a metade', 'superior', 'Um contorno envolve um dos grupos.', 'Helena volta, `apontar-d`', 'outro grupo', 'nomear a ideia', 'ficha', 'contorno progressivo', pose='apontar-d', plano_alvo='mesa'),
            L('Então a metade é sempre quatro?', 'superior', 'O Zappy pousa na beirada da mesa, longe dos grupos, e fala; os dois grupos de quatro continuam parados.', 'Zappy fala, curioso; Helena, de boca parada', 'grupos', 'a pergunta do Zappy', 'zappy', 'mover', plano_alvo='mesa', zappy='falando'),
            L('depende de quantas fichas tem no todo', 'superior', 'Um contorno envolve os dois grupos juntos, o todo.', 'Helena `pensar`, expressão `atencao`', 'grupos', 'o todo decide', 'ficha', 'contorno progressivo', pose='pensar', plano_alvo='mesa'),
            L('Olha esta outra mesa, com seis fichas', 'superior', 'Corte para outra mesa: seis fichas em fila no meio e os dois cartões, azul com círculo e verde com triângulo.', 'Dedé `apresentar`; Debinha `apontar-d`', 'cartões', 'outro todo', 'ficha', 'aparecer', plano_alvo='mesa'),
            L('Mostre nos dedos.', 'superior', 'As seis fichas em fila, sem se separar. **Pausa de 4 s.**', 'Helena `escuta`, expressão `curiosa`; Debinha e Dedé pensam junto, de mãos fechadas na frente: os dedos só abrem na resposta', 'tudo', 'brincar: mostrar a metade nos dedos', 'ficha', 'lugar vazio pulsando', pose='escuta', pausa=4, plano_alvo='mesa', junto='pensar'),
            L('Três para cada lado', 'superior', 'As fichas vão uma para cada lado, e cada grupo de três acende.', 'Helena e as crianças mostram três dedos depois da pausa', 'cartões', 'conferir', 'ficha', 'separar e juntar', pose='contar-dedos', plano_alvo='mesa'),
        ],
        termina='A mesa das seis fichas com três de cada lado, cada grupo junto do seu cartão.'),
    K + 'a05-p02': dict(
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
            L('Agora é a sua vez!', 'conjunto', 'Primeiro as oito fichas no azul. Mostrar uma indo ao verde, o botão Conferir e as duas extras. Depois, as dez fichas ficam no Preço a pagar. Destacar Desconto e voltar às dez fichas para a outra oferta.', 'Helena `apresentar`, expressão `satisfeita`, olhando para a câmera', 'tudo', 'passar a vez', 'ficha', 'troca de estado', pose='apresentar'),
        ],
        termina='Dez fichas do preço original e o carrinho, sem adiantar a metade.'),
    }),
6: dict(
    objetivo='Ler o sinal de por cento como uma parte de cem, ligar 100%, 50% e 25% ao painel e achar 10% de um preço.',
    bncc='EF02MA08 · EF03MA09 · EF03MA24',
    faca='Como no vídeo: ligar o painel inteiro, a metade e uma de quatro partes ao número de cada uma. A novidade é juntar 50% com 25%. Agora outro caso: separar 10% de desconto num preço de dez reais e descobrir quanto é 10% quando o preço é de vinte.',
    clipes={
    K + 'a06-p01': dict(
        elenco=['helena', 'debinha-crianca', 'zappy'], cenario='painel-escola',
        objetos=['sinal-por-cento', 'painel-cem', 'pincel', 'figurantes-turma'],
        linhas=[
            L('Nas vitrines e no jornal aparece muito este sinal', 'médio', 'Uma vitrine e um jornal passam atrás de Helena, e o sinal de por cento fica grande no meio.', 'Helena `apresentar`, expressão `curiosa`', 'fundo', 'situação conhecida', 'sinal-por-cento', 'aparecer', pose='apresentar'),
            L('dois círculos pequenos e um risquinho no meio', 'detalhe', 'O sinal se desenha: um círculo, o risco e o outro círculo.', 'Helena sai do quadro', 'fundo', 'mostrar o sinal', 'sinal-por-cento', 'contorno progressivo', plano_alvo='sinal'),
            L('de cada cem', 'conjunto', 'Pátio da escola: Debinha e a turma, figurantes, diante de um painel de dez fileiras com dez quadradinhos.', 'Debinha segura o pincel, expressão `satisfeita`; Helena `apontar-d`', 'pátio', 'o todo de cem', 'painel-cem', 'aparecer', pose='apontar-d'),
            L('pintou cem por cento, o painel inteiro', 'próximo', 'As dez fileiras se enchem de cor e 100% aparece embaixo.', 'sem personagem no quadro', 'moldura do painel', 'o inteiro', 'painel-cem', 'troca de estado', plano_alvo='painel'),
            L('Agora a turma pintou só a metade', 'próximo', 'O painel recomeça em branco e cinco fileiras se enchem; 50% aparece embaixo.', 'sem personagem no quadro', 'moldura do painel', 'a metade', 'painel-cem', 'troca de estado', plano_alvo='painel'),
            L('Então cinquenta por cento é a mesma coisa que metade!', 'conjunto', 'O Zappy pousa no alto do painel, sem cobrir os quadradinhos, e fala.', 'Zappy fala, animado; Helena sorri, de boca parada', 'painel', 'a descoberta do Zappy', 'zappy', 'mover', zappy='falando'),
            L('são dois jeitos de dizer a mesma parte', 'próximo', 'A palavra metade e o número 50% lado a lado, embaixo da parte pintada.', 'Helena `apresentar`, expressão `satisfeita`', 'painel', 'conferir', 'painel-cem', 'comparar lado a lado', pose='apresentar', plano_alvo='painel'),
            L('dividir o painel em quatro partes iguais e pintar uma', 'próximo', 'Duas linhas dividem o painel em quatro partes iguais de cinco por cinco quadradinhos; uma se enche de cor e 25% aparece embaixo.', 'Helena `apontar-d`, expressão `atencao`', 'três partes em branco', 'uma de quatro partes', 'painel-cem', 'separar e juntar', pose='apontar-d', plano_alvo='painel'),
            L('Mostre nos dedos.', 'próximo', 'O painel dividido em quatro, com uma parte pintada. **Pausa de 4 s.**', 'Helena `escuta`, expressão `curiosa`; quem está na cena pensa junto, de mãos fechadas na frente: os dedos só abrem na resposta', 'tudo', 'brincar: contar nos dedos', 'painel-cem', 'lugar vazio pulsando', pose='escuta', pausa=4, plano_alvo='painel', junto='pensar'),
            L('Quatro! Quatro partes', 'próximo', 'As quatro partes se pintam uma por vez e 100% aparece embaixo.', 'Helena e Debinha mostram quatro dedos depois da pausa', 'moldura do painel', 'conferir', 'painel-cem', 'contar', pose='contar-dedos', plano_alvo='painel'),
        ],
        termina='O painel com as quatro partes pintadas, 25% em cada uma e 100% embaixo.'),
    K + 'a06-p02': dict(
        elenco=['helena', 'dede-crianca'], cenario='loja-jogos',
        objetos=['painel-cem', 'jogo-caixa', 'cartaz-dez-por-cento', 'moeda-real', 'etiqueta'],
        linhas=[
            L('Cem por cento é o inteiro', 'médio', 'Dois painéis pequenos ao lado de Helena: um todo pintado, com 100%, e outro pintado até a metade, com 50%.', 'Helena `apresentar`, expressão `satisfeita`', 'fundo', 'retomar a parte 1', 'painel-cem', 'aparecer', pose='apresentar'),
            L('Dedé quer um jogo que custa dez reais', 'conjunto', 'Loja de jogos: Dedé diante da caixa do jogo, com a etiqueta 10 reais e um cartaz com 10%.', 'Dedé `curiosa`; Helena `apresentar`', 'loja', 'situar', 'cartaz-dez-por-cento', 'aparecer', pose='apresentar'),
            L('Vou ganhar dez reais de desconto!', 'conjunto', 'Dedé fala, apontando o cartaz.', 'Dedé fala, `comemorar` curto', 'caixa do jogo', 'engano comum', 'dede-crianca', 'troca de estado', voz='dede-crianca'),
            L('o jogo sairia de graça', 'médio', 'A etiqueta vira zero por um instante, treme e volta para 10 reais.', 'Helena `pensar`, expressão `duvida`; Dedé `surpresa`', 'cartaz', 'testar o engano', 'etiqueta', 'troca de estado', pose='pensar'),
            L('uma fileira, de dez fileiras iguais', 'próximo', 'O painel de cem quadradinhos volta, e só a primeira fileira se pinta; 10% aparece embaixo.', 'Helena `apontar-d`, expressão `atencao`', 'nove fileiras em branco', 'dez de cada cem', 'painel-cem', 'troca de estado', pose='apontar-d', plano_alvo='painel'),
            L('Os dez reais viram dez partes iguais', 'comparação', 'Dez moedas de 1 real em fila, cada uma embaixo de uma fileira do painel.', 'Helena sai do quadro', 'painel', 'repartir o preço', 'moeda-real', 'separar e juntar'),
            L('De quantos reais é o desconto?', 'comparação', 'As dez moedas em fila e um espaço vazio com a palavra desconto. **Pausa de 3 s.**', 'Helena volta, `escuta`, expressão `curiosa`; Dedé `pensar`', 'tudo', 'participação: achar uma parte', 'moeda-real', 'lugar vazio pulsando', pose='escuta', pausa=3),
            L('De um real!', 'comparação', 'Uma moeda vai para o espaço do desconto; as nove que ficam acendem uma vez.', 'Helena `apontar-d`, expressão `satisfeita`; Dedé `comemorar`', 'nove moedas', 'conferir', 'moeda-real', 'mover', pose='apontar-d'),
            L('Ele diz o tamanho da parte', 'comparação', 'O sinal de por cento ao lado de duas fileiras pintadas de tamanhos diferentes: um preço pequeno e um preço grande.', 'Helena `apresentar`, expressão `atencao`', 'moedas', 'sintetizar', 'painel-cem', 'comparar lado a lado', pose='apresentar'),
            L('Agora é a sua vez!', 'comparação', 'Os três cartões do painel aparecem sobre os grupos. A metade e outro quarto se pintam em cores diferentes. Em seguida aparecem as dez fichas no Preço a pagar e o espaço de Desconto vazio. O novo jogo custa vinte reais.', 'Helena `apresentar`, expressão `satisfeita`, olhando para a câmera', 'tudo', 'passar a vez', 'painel-cem', 'troca de estado', pose='apresentar'),
        ],
        termina='O novo preço de vinte reais com dez grupos iguais.'),
    }),
7: dict(
    objetivo='Separar o emprestado do juro de cada rodada, conhecer a taxa e comparar o juro simples com os juros compostos.',
    bncc='EF02MA10 · EF03MA10 · EF03MA09',
    faca='Como no vídeo: avançar duas rodadas do empréstimo com taxa de 10% e achar só o juro. A novidade é prever a rodada seguinte. Agora outro caso: avançar as linhas do juro simples e dos juros compostos, achar quando elas se separam e dizer quanto entra na próxima rodada.',
    clipes={
    K + 'a07-p01': dict(
        elenco=['helena', 'dede-crianca', 'zappy'], cenario='banco-brincadeira',
        objetos=['ficha-azul', 'ficha-dourada', 'quadro-rodadas', 'figurante-caixa-banco'],
        linhas=[
            L('Num empréstimo, pode haver um combinado', 'médio', 'Helena em plano médio; ao fundo, a praça.', 'Helena `apresentar`, expressão `curiosa`', 'praça', 'situação conhecida', 'helena', 'aparecer', pose='apresentar'),
            L('Dedé pegou dez fichas emprestadas', 'conjunto', 'Balcão do banco de brincadeira: dez fichas azuis em duas fileiras passam para a mão de Dedé; a atendente, figurante, sorri atrás do balcão.', 'Helena sai do quadro; Dedé recebe as fichas', 'balcão', 'situar', 'ficha-azul', 'mover'),
            L('Ué, por que devolver mais do que pegou?', 'conjunto', 'O Zappy pousa no balcão, longe das fichas, e fala; as dez fichas azuis continuam na mão de Dedé.', 'Zappy fala, curioso; Helena, fora do quadro, de boca parada', 'fichas azuis', 'a pergunta do Zappy', 'zappy', 'mover', zappy='falando'),
            L('Essa ficha a mais se chama juro', 'próximo', 'Uma ficha dourada aparece ao lado das dez, com contorno.', 'Helena volta, `apontar-d`', 'fichas azuis', 'nomear a ideia', 'ficha-dourada', 'aparecer', pose='apontar-d', plano_alvo='fichas'),
            L('depois da primeira rodada', 'comparação', 'Quadro com as colunas início, primeira e segunda rodada; na primeira, as dez azuis e uma dourada.', 'sem gesto novo', 'coluna início', 'primeira rodada', 'quadro-rodadas', 'aparecer'),
            L('Depois da segunda rodada', 'comparação', 'Entra mais uma dourada; as dez azuis não se movem.', 'Helena `apontar-d`, expressão `atencao`', 'fichas azuis', 'segunda rodada', 'ficha-dourada', 'mover', pose='apontar-d'),
            L('Mostre nos dedos.', 'comparação', 'As doze fichas à vista, as douradas sem contorno. **Pausa de 4 s.**', 'Helena `escuta`, expressão `curiosa`; quem está na cena pensa junto, de mãos fechadas na frente: os dedos só abrem na resposta', 'tudo', 'brincar: contar nos dedos', 'ficha-dourada', 'lugar vazio pulsando', pose='escuta', pausa=4, junto='pensar'),
            L('São duas, uma de cada rodada', 'comparação', 'As duas douradas acendem, uma por vez.', 'Helena `contar-dedos`', 'azuis', 'conferir', 'ficha-dourada', 'contar', pose='contar-dedos'),
            L('Usou uma taxa de juros', 'comparação', 'A palavra taxa aparece em cima da seta que leva a ficha dourada de uma rodada para a outra.', 'Helena `apresentar`, expressão `atencao`', 'fichas', 'nomear a taxa', 'quadro-rodadas', 'contorno progressivo', pose='apresentar'),
            L('uma ficha a mais para as dez que ele pegou', 'comparação', 'As dez fichas azuis em fila e uma dourada ao lado, com 10% embaixo, como a fileira do painel de cem quadradinhos.', 'Helena `apontar-d`, expressão `atencao`; Dedé `curiosa`', 'quadro das rodadas', 'ligar a taxa aos dez por cento', 'ficha-dourada', 'comparar lado a lado', pose='apontar-d'),
        ],
        termina='Quadro com as rodadas preenchidas e, embaixo, dez fichas azuis e uma dourada com 10%.'),
    K + 'a07-p02': dict(
        elenco=['helena'], cenario='mesa-trilhas',
        objetos=['meme-bola-neve', 'trilha-quadrado', 'trilha-estrela', 'ficha', 'contorno-pontilhado', 'seta-avancar'],
        linhas=[
            L('No empréstimo de Dedé, entrava sempre uma ficha', 'médio', 'O quadro das rodadas aparece pequeno, com as duas fichas douradas.', 'Helena `apresentar`, expressão `satisfeita`', 'fundo', 'retomar a parte 1', 'ficha', 'aparecer', pose='apresentar'),
            L('Esse é o juro simples', 'médio', 'As palavras juro simples aparecem embaixo do quadro das rodadas.', 'Helena `apontar-d`, expressão `atencao`', 'quadro', 'nomear o juro simples', 'ficha', 'contorno progressivo', pose='apontar-d'),
            L('A bola de neve que desce o morro', 'médio', 'Meme vetorial de 2 a 3 s: uma bola de neve rolando morro abaixo e crescendo.', 'Helena `surpresa`, expressão `descoberta`', 'fundo', 'analogia', 'meme-bola-neve', 'troca de estado', pose='surpresa'),
            L('imagine duas trilhas de fichas', 'superior', 'Duas trilhas horizontais, a de cima marcada com um quadrado e a de baixo com uma estrela, cada uma com duas fichas no início.', 'Helena sai do quadro', 'trilhas', 'situar', 'trilha-quadrado', 'aparecer', plano_alvo='trilhas'),
            L('entram sempre mais duas por rodada', 'superior', 'Duas fichas entram na trilha de cima.', 'sem personagem no quadro', 'trilha de baixo', 'regra que soma', 'trilha-quadrado', 'mover', plano_alvo='trilhas'),
            L('entra um grupo igual ao que já está lá', 'superior', 'Um contorno pontilhado do mesmo tamanho aparece ao lado do grupo de baixo, ainda vazio.', 'sem personagem no quadro', 'trilha de cima', 'regra que dobra', 'trilha-estrela', 'contorno progressivo', plano_alvo='trilhas'),
            L('Na primeira rodada, quantas fichas entram embaixo?', 'superior', 'As duas fichas da trilha da estrela, e um espaço vazio ao lado. **Pausa de 3 s.**', 'Helena `escuta`, expressão `curiosa`', 'tudo', 'participação: prever', 'trilha-estrela', 'lugar vazio pulsando', pose='escuta', pausa=3, plano_alvo='trilhas'),
            L('Duas, porque havia duas', 'superior', 'O grupo é copiado por um contorno pontilhado, e o contorno vira ficha; as duas trilhas ficam com quatro, alinhadas por pares.', 'Helena `contar-dedos`, expressão `satisfeita`', 'trilha de cima', 'conferir', 'trilha-estrela', 'copiar', pose='contar-dedos', plano_alvo='trilhas'),
            L('o nome é juros compostos', 'superior', 'As palavras juros compostos aparecem ao lado da trilha da estrela, e juro simples, ao lado da trilha do quadrado.', 'Helena `apontar-d`, expressão `atencao`', 'trilhas', 'nomear os juros compostos', 'trilha-estrela', 'contorno progressivo', pose='apontar-d', plano_alvo='trilhas'),
            L('Uma dívida deixada para depois pode crescer assim', 'médio', 'A bola de neve volta pequena no canto por um instante.', 'Helena `pensar`, expressão `atencao`', 'trilhas', 'ligar à vida', 'meme-bola-neve', 'aparecer', pose='pensar'),
            L('Agora é a sua vez!', 'superior', 'O quadro das dez fichas mostra os botões das rodadas na ordem. Depois, as duas trilhas voltam ao começo, com duas fichas cada uma.', 'Helena `apresentar`, expressão `satisfeita`, olhando para a câmera', 'tudo', 'passar a vez', 'trilha-estrela', 'troca de estado', pose='apresentar', plano_alvo='trilhas'),
        ],
        termina='As duas trilhas no começo, com duas fichas cada uma e a seta de avançar.'),
    }),
8: dict(
    objetivo='Juntar parcelas e comparar com o preço para pagar hoje, ver que o mesmo dinheiro perde poder de compra quando o preço sobe e conhecer a inflação.',
    bncc='EF03MA07 · EF03MA24 · EF02MA06',
    faca='Como no vídeo: passar as três parcelas e achar o total. A novidade é dizer quanto sai a mais. Agora outro caso: virar o dia na barraca e decidir se o preço de uma fruta basta para falar da feira inteira. No desafio: ligar cada pagamento ao nome dele (à vista, em parcelas, no cartão de crédito) e dizer quando se paga a fatura.',
    clipes={
    K + 'a08-p01': dict(
        elenco=['helena', 'debinha-crianca'], cenario='loja-calendario',
        objetos=['bicicleta-brinquedo', 'ficha', 'calendario-semanas', 'total-corrido', 'cartao-credito', 'fatura'],
        linhas=[
            L('Debinha quer uma bicicleta de brinquedo', 'conjunto', 'Loja de brinquedos: Debinha diante da bicicleta. Helena entra pela esquerda.', 'Helena `apresentar`; Debinha `curiosa`', 'loja', 'situar', 'cena', 'aparecer', pose='apresentar'),
            L('ela custa seis fichas para pagar hoje', 'próximo', 'Seis fichas em fila ao lado da etiqueta.', 'Helena sai do quadro', 'bicicleta', 'preço à vista', 'ficha', 'aparecer', plano_alvo='etiqueta'),
            L('Isso se chama pagar à vista', 'próximo', 'As palavras à vista entram embaixo das seis fichas em fila.', 'sem personagem no quadro', 'fichas', 'nomear', 'ficha', 'contorno progressivo', plano_alvo='etiqueta'),
            L('três parcelas de três fichas', 'comparação', 'Faixa de calendário com três semanas, cada uma com três lugares de ficha vazios.', 'sem personagem no quadro', 'fichas à vista', 'outro jeito de pagar', 'calendario-semanas', 'aparecer'),
            L('Três fichas por semana é pouquinho!', 'comparação', 'Debinha fala, apontando a faixa do calendário; os lugares das três semanas continuam vazios.', 'Debinha fala, expressão `satisfeita`', 'calendário', 'a opinião dela', 'debinha-crianca', 'troca de estado', voz='debinha-crianca', tom='[confident, clear, unhurried voice]'),
            L('quantas fichas vão sair até o fim?', 'comparação', 'Tudo parado. **Pausa de 3 s.**', 'Helena volta, `escuta`', 'tudo', 'participação: prever', 'calendario-semanas', 'lugar vazio pulsando', pose='escuta', pausa=3),
            L('Vamos juntar as parcelas no calendário', 'comparação', 'Cada semana se enche com três fichas quando é falada; um total corre embaixo: 3, 6, 9.', 'Helena `contar-dedos`, expressão `atencao`; Debinha `contar-dedos`, no ritmo da contagem', 'fichas à vista', 'juntar', 'calendario-semanas', 'contar', pose='contar-dedos'),
            L('saem mais fichas do que pagando hoje', 'comparação', 'As seis fichas de hoje e as nove das parcelas lado a lado, na mesma escala.', 'Helena `apontar-d`, expressão `atencao`', 'calendário', 'comparar', 'ficha', 'comparar lado a lado', pose='apontar-d'),
            L('Debinha leva a bicicleta hoje', 'conjunto', 'Debinha sai com a bicicleta; as duas semanas seguintes do calendário continuam com os lugares marcados.', 'Debinha `comemorar` curto; Helena `pensar`', 'calendário', 'compromisso', 'calendario-semanas', 'troca de estado', pose='pensar'),
            L('Parcela é um compromisso', 'conjunto', 'As semanas do calendário ganham um laço que as liga à loja.', 'Helena `apresentar`, expressão `atencao`', 'bicicleta', 'nomear a ideia', 'calendario-semanas', 'contorno progressivo', pose='apresentar'),
            L('E o cartão de crédito?', 'médio', 'Um cartão desenhado, sem marca, nome nem número, aparece ao lado de Helena.', 'Helena `apresentar`, expressão `curiosa`', 'calendário pequeno', 'outro jeito de pagar', 'cartao-credito', 'aparecer', pose='apresentar'),
            L('que se chama fatura', 'comparação', 'As fichas do cartão chegam à loja; no mês seguinte do calendário aparece uma folha com a palavra fatura, e fichas saem da carteira da avó até ela.', 'Helena `apontar-d`, expressão `atencao`', 'loja', 'a conta vem depois', 'fatura', 'mover', pose='apontar-d'),
            L('o cartão não é dinheiro a mais', 'comparação', 'O cartão de um lado e a fatura do outro, ligados por um laço.', 'Helena `apresentar`, expressão `atencao`', 'fatura', 'guardar a ideia', 'cartao-credito', 'contorno progressivo', pose='apresentar'),
        ],
        termina='O cartão ligado à fatura por um laço, com o calendário das parcelas pequeno ao lado.'),
    K + 'a08-p02': dict(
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
            L('ele perdeu poder de compra', 'comparação', 'As palavras poder de compra ficam entre as duas sacolas, com uma seta da sacola cheia para a menor.', 'Helena `apontar-d`, expressão `atencao`; Dedé `pensar`', 'sacolas', 'nomear o poder de compra', 'sacola', 'contorno progressivo', pose='apontar-d'),
            L('isso tem um nome: inflação', 'conjunto', 'O quadro abre para a feira inteira, com várias barracas e etiquetas sem destaque.', 'Helena `apresentar` com os braços abertos', 'sacolas', 'nomear a ideia', 'figurantes-feira', 'aparecer', pose='apresentar'),
            L('Agora é a sua vez!', 'próximo', 'Na tabela da bicicleta, indicar a segunda e a terceira semanas. Na feira, destacar Hoje. Por fim, apontar um cartão e a região dos nomes.', 'Helena `apresentar`, expressão `satisfeita`, olhando para a câmera', 'tudo', 'passar a vez', 'etiqueta', 'troca de estado', pose='apresentar', plano_alvo='barraca'),
        ],
        termina='Os cartões de pagamento e os três nomes, sem mostrar a resposta.'),
    }),
9: dict(
    objetivo='Reconhecer o IPCA como o número de uma cesta de muitos preços e a Selic como a taxa de referência dos juros, com a meta decidida pelo Copom.',
    bncc='EF03MA27 · EF35LP03 · EF02MA20',
    faca='Como no vídeo: comparar o pão com a cesta inteira de um mês para o outro. A novidade é dizer que número acompanha a cesta. Agora outro caso: abrir a notícia da reunião do Copom, ver o que mudou e dizer o que costuma acontecer com o empréstimo. No desafio: ligar IPCA, Selic e Copom ao que cada um conta e prever o empréstimo quando a Selic desce.',
    clipes={
    K + 'a09-p01': dict(
        elenco=['helena', 'debinha-crianca', 'zappy'], cenario='jornal-padaria',
        objetos=['jornal-vila', 'etiqueta-sorvete', 'etiqueta-pao', 'cesta-ipca', 'total-cesta', 'mapa-brasil'],
        linhas=[
            L('Chegou o jornal da Vila, com uma notícia', 'conjunto', 'Debinha abre o jornal da Vila no banco da praça; na página, só o desenho de um sorvete com uma seta para cima. Helena entra pela esquerda.', 'Helena `apresentar`, expressão `satisfeita`; Debinha segura o jornal, expressão `curiosa`', 'praça', 'situar', 'jornal-vila', 'aparecer', pose='apresentar'),
            L('Então isso já é inflação?', 'médio', 'O Zappy pousa no canto do jornal, longe do desenho, e fala.', 'Zappy fala, curioso; Helena sorri, de boca parada', 'jornal', 'a pergunta do Zappy', 'zappy', 'mover', zappy='falando'),
            L('O sorvete custava dois reais', 'comparação', 'A etiqueta do sorvete, antes com 2 e agora com 3, lado a lado.', 'Helena sai do quadro', 'jornal', 'o que mudou', 'etiqueta-sorvete', 'comparar lado a lado'),
            L('Mas olhe a padaria', 'comparação', 'Embaixo, a etiqueta do pão, 2 antes e 2 agora, na mesma posição.', 'Debinha `apontar-d`, expressão `atencao`', 'etiqueta do sorvete', 'o que ficou igual', 'etiqueta-pao', 'comparar lado a lado'),
            L('É como encher uma cesta bem grande', 'próximo', 'Uma cesta grande recebe comida, uma camiseta, um ônibus pequeno e uma caixa de remédio, um por palavra falada.', 'Helena `apontar-d`, expressão `atencao`', 'etiquetas', 'juntar muitos preços', 'cesta-ipca', 'mover', pose='apontar-d', plano_alvo='cesta'),
            L('a cesta da brincadeira custava cem reais', 'comparação', 'A mesma cesta duas vezes, com as mesmas coisas: mês passado com 100 e este mês com 105.', 'sem personagem no quadro', 'coisas da cesta', 'comparar dois meses', 'total-cesta', 'comparar lado a lado'),
            L('Ela subiu, desceu ou ficou igual?', 'comparação', 'As duas cestas paradas, sem destaque. **Pausa de 3 s.**', 'Helena `escuta`, expressão `curiosa`; Debinha `pensar`', 'tudo', 'participação: comparar', 'total-cesta', 'lugar vazio pulsando', pose='escuta', pausa=3),
            L('Subiu!', 'comparação', 'O número 105 ganha contorno e uma seta para cima.', 'Helena `apontar-d`, expressão `satisfeita`; Debinha `comemorar`', 'cesta do mês passado', 'conferir', 'total-cesta', 'contorno progressivo', pose='apontar-d'),
            L('Ele se chama IPCA', 'conjunto', 'A cesta aparece sobre um mapa simples do Brasil com várias cidades marcadas, e a sigla IPCA fica embaixo dela.', 'Helena `apresentar`, expressão `atencao`', 'cesta', 'nomear', 'mapa-brasil', 'aparecer', pose='apresentar'),
            L('subiu cinco por cento', 'comparação', 'A cesta de 100 e a de 105 voltam lado a lado; os 5 reais a mais ganham contorno, com 5% ao lado.', 'Helena `apontar-d`, expressão `atencao`', 'cestas', 'ligar com por cento', 'total-cesta', 'contorno progressivo', pose='apontar-d'),
            L('Ele fala da cesta inteira', 'conjunto', 'O sorvete e o pão ficam pequenos ao lado da cesta grande, que pisca uma vez.', 'Helena `apresentar`, expressão `satisfeita`; Debinha fecha o jornal', 'mapa', 'guardar a ideia', 'cesta-ipca', 'comparar lado a lado', pose='apresentar'),
        ],
        termina='A cesta grande com a sigla IPCA, e o sorvete e o pão pequenos ao lado.'),
    K + 'a09-p02': dict(
        elenco=['helena', 'zappy'], cenario='mesa-noticias',
        objetos=['cesta-ipca', 'jornal-vila', 'meme-maestro', 'ponteiro', 'seta-emprestimo'],
        linhas=[
            L('O IPCA conta como andam os preços', 'médio', 'A cesta com a sigla IPCA, pequena, ao lado de Helena.', 'Helena `apresentar`, expressão `satisfeita`', 'fundo', 'retomar a parte 1', 'cesta-ipca', 'aparecer', pose='apresentar'),
            L('nela aparece a palavra Selic', 'próximo', 'Outra página do jornal, com a palavra Selic e uma seta de dinheiro emprestado.', 'Helena sai do quadro', 'jornal', 'a palavra nova', 'jornal-vila', 'troca de estado', plano_alvo='jornal'),
            L('Selic é nome de bicho?', 'médio', 'O Zappy pousa ao lado do jornal, sem cobrir a palavra, e fala.', 'Zappy fala, curioso; Helena sorri, de boca parada', 'jornal', 'a pergunta do Zappy', 'zappy', 'mover', zappy='falando'),
            L('como a banda olha para o maestro', 'médio', 'Meme vetorial de 2 a 3 s: um maestro mexe a batuta, e a banda segue no mesmo ritmo.', 'Helena `apresentar`, expressão `descoberta`', 'fundo', 'analogia', 'meme-maestro', 'troca de estado', pose='apresentar'),
            L('E o que muda para quem pede dinheiro emprestado?', 'comparação', 'De um lado, um ponteiro com 10%; do outro, um empréstimo com uma pilha pequena de juro.', 'Helena `apresentar`, expressão `curiosa`', 'ponteiro', 'ligar os dois', 'seta-emprestimo', 'comparar lado a lado', pose='apresentar'),
            L('a Selic passou de dez para doze por cento', 'comparação', 'O ponteiro sai de 10% e para em 12%.', 'sem personagem no quadro', 'pilha de juro', 'o que mudou', 'ponteiro', 'mover'),
            L('pegar emprestado costuma ficar mais caro', 'comparação', 'Ao lado do ponteiro, a pilha de juro do empréstimo fica um pouco maior.', 'Helena `apontar-d`, expressão `atencao`', 'ponteiro', 'consequência', 'seta-emprestimo', 'troca de estado', pose='apontar-d'),
            L('costuma ficar mais caro ou mais barato?', 'comparação', 'O ponteiro volta para 10%, e a pilha de juro fica escondida atrás de uma nuvem. **Pausa de 3 s.**', 'Helena `escuta`, expressão `curiosa`', 'tudo', 'participação: prever', 'seta-emprestimo', 'lugar vazio pulsando', pose='escuta', pausa=3),
            L('Mais barato!', 'comparação', 'A nuvem sai, e a pilha de juro aparece menor.', 'Helena `apresentar`, expressão `satisfeita`', 'ponteiro', 'conferir', 'seta-emprestimo', 'troca de estado', pose='apresentar'),
            L('os outros juros costumam subir com ela', 'comparação', 'Três ponteiros pequenos, sem número, sobem com o da Selic e depois descem com ele.', 'Helena `apontar-d`, expressão `atencao`', 'tudo', 'guardar a ideia', 'ponteiro', 'mover', pose='apontar-d'),
            L('Mas quem será que decide esse número?', 'comparação', 'O ponteiro da Selic parado, com um ponto de interrogação em cima.', 'Helena `pensar`, expressão `curiosa`', 'ponteiros', 'abrir a próxima parte', 'ponteiro', 'lugar vazio pulsando', pose='pensar'),
        ],
        termina='O ponteiro da Selic parado, com um ponto de interrogação em cima.'),
    K + 'a09-p03': dict(
        elenco=['helena'], cenario='predio-banco-central',
        objetos=['meme-maestro', 'predio-banco-central', 'mesa-reuniao', 'ponteiro', 'etiqueta-pao', 'figurantes-reuniao', 'cesta-ipca', 'jornal-vila'],
        linhas=[
            L('O maestro da banda é uma pessoa', 'médio', 'O maestro da parte anterior, pequeno, ao lado de Helena.', 'Helena `apresentar`, expressão `satisfeita`', 'fundo', 'retomar a parte 2', 'meme-maestro', 'aparecer', pose='apresentar'),
            L('um banco diferente dos outros: o Banco Central', 'conjunto', 'Um prédio desenhado sem marca, com o nome Banco Central.', 'Helena `apontar-d`, expressão `atencao`', 'rua', 'quem é', 'predio-banco-central', 'aparecer', pose='apontar-d'),
            L('Ele ajuda a cuidar do dinheiro do país inteiro', 'conjunto', 'Do prédio saem linhas finas até várias casas, lojas e bancos pequenos.', 'Helena `apresentar`, expressão `atencao`', 'prédio', 'para que serve', 'predio-banco-central', 'contorno progressivo', pose='apresentar'),
            L('um grupo chamado Copom', 'conjunto', 'Dentro do prédio, um grupo de figurantes em volta de uma mesa, com a palavra Copom.', 'Helena sai do quadro', 'prédio', 'quem decide', 'mesa-reuniao', 'aparecer'),
            L('sobe, desce ou fica igual', 'comparação', 'Em cima da mesa, o ponteiro da Selic com três setas: para cima, para baixo e parado, uma por palavra falada.', 'sem personagem no quadro', 'mesa', 'o que é decidido', 'ponteiro', 'contar'),
            L('ele olha a inflação', 'comparação', 'A cesta com a sigla IPCA aparece na mesa da reunião.', 'Helena `apontar-d`, expressão `atencao`', 'ponteiro', 'antes de decidir', 'cesta-ipca', 'aparecer', pose='apontar-d'),
            L('quem escolhe: o Copom ou a padaria?', 'comparação', 'De um lado, a mesa do Copom com o ponteiro; do outro, o padeiro com a etiqueta do pão em branco. **Pausa de 3 s.**', 'Helena `escuta`, expressão `curiosa`', 'tudo', 'participação: escolher', 'etiqueta-pao', 'lugar vazio pulsando', pose='escuta', pausa=3),
            L('A padaria!', 'comparação', 'O padeiro escreve o preço na etiqueta do pão.', 'Helena `apontar-e`, expressão `satisfeita`', 'mesa do Copom', 'conferir', 'etiqueta-pao', 'troca de estado', pose='apontar-e'),
            L('O IPCA mostra os preços, a Selic é a taxa, e o Copom decide a meta dela', 'comparação', 'Três desenhos entram um por vez, com o nome embaixo: a cesta com IPCA, o ponteiro com Selic e a mesa com Copom.', 'Helena `contar-dedos`, expressão `atencao`', 'tudo', 'juntar os três nomes', 'mesa-reuniao', 'contar', pose='contar-dedos'),
            L('Agora é a sua vez!', 'comparação', 'Indicar Este mês e Depois em cada quadro do jornal e destacar os nomes e os grupos correspondentes.', 'Helena `apresentar`, expressão `satisfeita`, olhando para a câmera', 'tudo', 'passar a vez', 'jornal-vila', 'troca de estado', pose='apresentar'),
        ],
        termina='Os três cartões de nomes e as três descrições, sem os pares prontos.'),
    }),
10: dict(
    objetivo='Separar o que entra no PIB do que já existia e ligar cada notícia ao IPCA, à Selic ou ao PIB.',
    bncc='EF03MA27 · EF35LP03 · EF02MA20',
    faca='Como no vídeo: separar o que a Vila fez hoje do que já existia. A novidade é pensar no que o PIB não conta. Agora outro caso: levar três notícias para o IPCA, a Selic ou o PIB e decidir se um número responde pelo outro.',
    clipes={
    K + 'a10-p01': dict(
        elenco=['helena', 'debinha-crianca', 'dede-crianca'], cenario='rua-manha',
        objetos=['jornal-vila', 'pao', 'bicicleta', 'bola', 'folha-calendario', 'cesta-do-dia', 'casas-vila', 'figurante-padeiro', 'figurante-mecanico', 'figurante-amigo'],
        linhas=[
            L('O jornal conta preços e conta juros', 'médio', 'O jornal da aula anterior, pequeno, com a cesta do IPCA e o ponteiro da Selic.', 'Helena `apresentar`, expressão `satisfeita`', 'fundo', 'retomar a aula anterior', 'jornal-vila', 'aparecer', pose='apresentar'),
            L('Hoje a Vila acordou cedo', 'conjunto', 'Rua da Vila de manhã com a padaria, a oficina e a calçada. Helena entra pela esquerda.', 'Helena `apresentar`', 'rua', 'situar', 'cena', 'aparecer', pose='apresentar'),
            L('A padaria fez pão quentinho', 'próximo', 'O pão sai do forno, com vapor.', 'Helena sai do quadro; o padeiro, figurante, tira a forma', 'rua', 'produzir um bem', 'pao', 'aparecer', plano_alvo='padaria'),
            L('a oficina consertou a bicicleta de Debinha', 'próximo', 'O mecânico, figurante de macacão, aperta a corrente e a bicicleta brilha uma vez.', 'Debinha espera ao lado, de capacete na mão', 'rua', 'produzir um serviço', 'bicicleta', 'troca de estado', plano_alvo='oficina'),
            L('Minha bicicleta ficou novinha!', 'próximo', 'Debinha fala e segura pelo guidão a bicicleta consertada.', 'Debinha fala, `comemorar` curto', 'rua', 'mostrar o que ela sente', 'debinha-crianca', 'troca de estado', plano_alvo='oficina', voz='debinha-crianca'),
            L('Dedé vendeu para um amigo a bola que ele já tinha', 'próximo', 'A bola passa da mão de Dedé para a do amigo, figurante.', 'Dedé `apresentar` a bola', 'rua', 'revenda', 'bola', 'mover', plano_alvo='calçada'),
            L('O que só mudou de dono?', 'comparação', 'As três cenas lado a lado, paradas. **Pausa de 3 s.**', 'Helena `escuta`, expressão `curiosa`; Debinha e Dedé `pensar`', 'tudo', 'participação: classificar', 'cena', 'lugar vazio pulsando', pose='escuta', pausa=3),
            L('A bola, porque ela foi feita muito antes', 'comparação', 'A folha do calendário volta a ontem e a bola aparece nela.', 'Helena `apontar-d`', 'pão e conserto', 'conferir', 'folha-calendario', 'troca de estado', pose='apontar-d'),
            L('O conserto é um serviço', 'comparação', 'O pão ganha o desenho de uma mão que pega; o conserto, o de uma ferramenta trabalhando.', 'Helena `apresentar`, expressão `atencao`', 'bola', 'distinguir', 'bicicleta', 'comparar lado a lado', pose='apresentar'),
            L('Quando os adultos somam o valor das coisas e dos serviços', 'comparação', 'O pão e o conserto entram numa cesta grande com o desenho do dia; a bola fica fora, na folha de ontem.', 'Helena `apontar-d`, expressão `atencao`', 'bola', 'juntar o que foi feito', 'cesta-do-dia', 'separar e juntar', pose='apontar-d'),
            L('esse número se chama PIB', 'comparação', 'A cesta do dia ganha um número e a sigla PIB.', 'Helena `apresentar`, expressão `atencao`', 'bola', 'nomear', 'cesta-do-dia', 'contorno progressivo', pose='apresentar'),
            L('não conta quanto cada família ganhou', 'comparação', 'Ao lado da cesta com o PIB, três casas da Vila com uma interrogação em cada uma.', 'Helena `pensar`, expressão `atencao`; Debinha e Dedé `pensar`', 'cesta', 'o que ele não conta', 'casas-vila', 'aparecer', pose='pensar'),
        ],
        termina='A cesta do dia com a sigla PIB, a bola fora dela e as três casas com uma interrogação.'),
    K + 'a10-p02': dict(
        elenco=['helena', 'debinha-crianca'], cenario='mesa-noticias',
        objetos=['cartao-sigla', 'cesta-ipca', 'meme-maestro', 'padaria-trabalhando', 'jornal-vila'],
        linhas=[
            L('O PIB conta o que um lugar produziu', 'médio', 'O pão e o conserto da parte anterior, pequenos, com a sigla PIB embaixo.', 'Helena `apresentar`, expressão `satisfeita`', 'fundo', 'retomar a parte 1', 'padaria-trabalhando', 'aparecer', pose='apresentar'),
            L('Já são três números de jornal', 'conjunto', 'Três cartões com as siglas IPCA, Selic e PIB giram, misturados, sobre a mesa.', 'Helena sai do quadro; Debinha olha os cartões, expressão `duvida`', 'mesa', 'situar', 'cartao-sigla', 'aparecer'),
            L('Que confusão de letrinhas!', 'conjunto', 'Debinha fala, com os três cartões na frente dela.', 'Debinha fala, expressão `duvida`', 'cartões', 'a dúvida dela', 'debinha-crianca', 'troca de estado', voz='debinha-crianca'),
            L('O IPCA fica com a cesta de compras', 'superior', 'O cartão IPCA para embaixo do desenho da cesta.', 'Helena `apontar-d`, expressão `atencao`', 'outros cartões', 'preços', 'cesta-ipca', 'mover', pose='apontar-d', plano_alvo='mesa'),
            L('A Selic fica com o maestro', 'superior', 'O cartão Selic para embaixo do desenho do maestro.', 'sem gesto novo', 'cesta', 'juros', 'meme-maestro', 'mover', plano_alvo='mesa'),
            L('o PIB fica com a padaria trabalhando', 'superior', 'O cartão PIB para embaixo da padaria, com o pão saindo do forno.', 'sem gesto novo', 'cesta e maestro', 'produção', 'padaria-trabalhando', 'mover', plano_alvo='mesa'),
            L('a cesta das famílias ficou mais cara neste mês', 'próximo', 'O jornal abre com o desenho de uma cesta e uma seta para cima, sem sigla.', 'Helena sai do quadro', 'cartões', 'a notícia', 'jornal-vila', 'aparecer', plano_alvo='jornal'),
            L('Qual dos três números conta isso?', 'superior', 'Os três desenhos com as siglas, com o mesmo destaque. **Pausa de 3 s.**', 'Helena `escuta`, expressão `curiosa`; Debinha `pensar`', 'tudo', 'participação: escolher', 'cartao-sigla', 'lugar vazio pulsando', pose='escuta', pausa=3, plano_alvo='mesa'),
            L('O IPCA!', 'superior', 'O jornal vai para perto da cesta, e o cartão IPCA ganha contorno.', 'Helena `apontar-e`, expressão `satisfeita`; Debinha `comemorar`', 'outros cartões', 'conferir', 'cartao-sigla', 'contorno progressivo', pose='apontar-e', plano_alvo='mesa'),
            L('de preços, de juros ou do que foi feito?', 'superior', 'As três perguntas viram três desenhos em fila: a etiqueta, a seta de empréstimo e o forno.', 'Helena `contar-dedos`, expressão `atencao`', 'siglas', 'estratégia', 'cartao-sigla', 'contar', pose='contar-dedos', plano_alvo='mesa'),
            L('Agora é a sua vez!', 'superior', 'Mostrar os cartões de pão, conserto e bola, os grupos e Conferir. Em seguida, mostrar as notícias e as siglas.', 'Helena `apresentar`, expressão `satisfeita`, olhando para a câmera', 'tudo', 'passar a vez', 'jornal-vila', 'troca de estado', pose='apresentar', plano_alvo='mesa'),
        ],
        termina='Os cartões de notícia e as siglas do segundo quadro, sem pares prontos.'),
    }),
11: dict(
    objetivo='Dizer de onde veio o aumento do dinheiro guardado e escolher a caixa com a liquidez certa para o dia em que o dinheiro vai ser usado.',
    bncc='EF02MA06 · EF02MA18 · EF03MA22',
    faca='Como no vídeo: separar das cinco fichas só o depósito novo. A novidade é dizer de onde vem o próximo aumento. Agora outro caso: avançar o calendário, achar a caixa com mais liquidez e dizer quais servem no dia cinco. No desafio: separar a surpresa do plano com data e escolher onde fica a reserva de emergência.',
    clipes={
    K + 'a11-p01': dict(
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
    K + 'a11-p02': dict(
        elenco=['helena', 'dede-crianca'], cenario='caixas-calendario',
        objetos=['bilhete-passeio', 'caixa-a-aberta', 'caixa-b-cadeado', 'calendario-dias', 'ficha', 'meme-agua'],
        linhas=[
            L('Poupar é guardar para depois', 'médio', 'O cofrinho da parte anterior, pequeno, ao lado de uma folha de calendário.', 'Helena `apresentar`, expressão `satisfeita`', 'fundo', 'retomar a parte 1', 'calendario-dias', 'aparecer', pose='apresentar'),
            L('Dedé vai precisar de fichas amanhã', 'conjunto', 'Dedé com o bilhete do passeio, desenhado com um ônibus. Helena entra pela esquerda.', 'Helena `apresentar`; Dedé de mochila', 'mesa', 'situar', 'cena', 'aparecer', pose='apresentar'),
            L('Oba, amanhã tem passeio!', 'conjunto', 'Dedé fala e mostra o bilhete do passeio.', 'Dedé fala, `comemorar` curto', 'mesa', 'mostrar o que ele sente', 'dede-crianca', 'troca de estado', voz='dede-crianca'),
            L('Ele guardou fichas em duas caixas', 'comparação', 'Duas caixas iguais: a A com a tampa aberta e a letra A, a B com cadeado e a letra B.', 'Helena sai do quadro', 'bilhete', 'as opções', 'caixa-b-cadeado', 'comparar lado a lado'),
            L('hoje ainda é dia um', 'comparação', 'Faixa de calendário com hoje, amanhã e dia cinco; hoje destacado.', 'sem personagem no quadro', 'caixas', 'o tempo', 'calendario-dias', 'aparecer'),
            L('qual caixa ajuda Dedé?', 'comparação', 'O destaque passa para amanhã; as caixas paradas. **Pausa de 3 s.**', 'Helena `escuta`, expressão `curiosa`; Dedé `pensar`', 'tudo', 'participação: escolher', 'calendario-dias', 'troca de estado', pose='escuta', pausa=3),
            L('A caixa A, porque ela já abre', 'conjunto', 'Dedé tira fichas da caixa A.', 'Dedé `comemorar` curto', 'caixa B', 'conferir', 'caixa-a-aberta', 'mover'),
            L('As fichas da caixa B existem, mas ainda estão presas', 'próximo', 'As fichas aparecem por uma janelinha da caixa B, com o cadeado fechado.', 'Helena `apontar-d` para o cadeado', 'caixa A', 'distinguir', 'caixa-b-cadeado', 'aparecer', pose='apontar-d', plano_alvo='caixa B'),
            L('a gente diz que ele tem liquidez', 'comparação', 'A palavra liquidez aparece em cima da caixa A.', 'Helena `apresentar`, expressão `atencao`', 'caixa B', 'nomear', 'caixa-a-aberta', 'contorno progressivo', pose='apresentar'),
            L('um líquido que corre fácil', 'médio', 'Meme vetorial de 2 s: a água sai fácil de um copo inclinado, e as fichas saem da caixa A do mesmo jeito.', 'Helena `apontar-d`, expressão `descoberta`', 'caixas', 'comparação do dia a dia', 'meme-agua', 'troca de estado', pose='apontar-d'),
            L('A caixa A tem mais liquidez do que a caixa B', 'comparação', 'As duas caixas lado a lado, uma aberta e a outra com o cadeado.', 'Helena `apontar-e`, expressão `atencao`', 'calendário', 'sintetizar', 'caixa-b-cadeado', 'comparar lado a lado', pose='apontar-e'),
            L('vale pensar no dia em que você vai usar', 'comparação', 'O bilhete do passeio para sobre um dia do calendário e pisca uma vez.', 'Helena `apontar-d`, expressão `atencao`; Dedé `pensar`', 'caixas', 'guardar a ideia', 'bilhete-passeio', 'trajeto', pose='apontar-d'),
            L('se chama reserva de emergência', 'comparação', 'Uma goteira no telhado e um punhado de fichas ao lado, com o nome reserva de emergência; as fichas vão para a caixa A, a que já abre.', 'Helena `apontar-e`, expressão `atencao`', 'caixa B', 'nomear', 'caixa-a-aberta', 'mover', pose='apontar-e'),
            L('Agora é a sua vez!', 'comparação', 'Mostrar as cinco fichas juntas, o destino do depósito e Conferir. Destacar Amanhã e Dia 5 e, no fim, os cartões e os dois grupos.', 'Helena `apresentar`, expressão `satisfeita`, olhando para a câmera', 'tudo', 'passar a vez', 'calendario-dias', 'troca de estado', pose='apresentar'),
        ],
        termina='Os cartões de planos e imprevistos e os dois grupos ainda vazios.'),
    }),
12: dict(
    objetivo='Reconhecer a renda fixa pela regra combinada no começo e dar nome aos combinados: prefixada, pós-fixada e híbrida.',
    bncc='EF03MA27 · EF02MA21 · EF02MA20',
    faca='Como no vídeo: ligar cada bilhete ao que já está decidido, ao que pode mudar ou aos dois juntos. A novidade é pensar no risco de o combinado não ser cumprido. Agora outro caso: dar o nome certo a três combinados dos adultos e achar o que acompanha a Selic.',
    clipes={
    K + 'a12-p01': dict(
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
            L('o nome é renda fixa', 'superior', 'Um laço junta os três bilhetes, com as palavras renda fixa.', 'Helena `apontar-d`, expressão `atencao`', 'bilhetes', 'nomear', 'bilhete', 'contorno progressivo', pose='apontar-d', plano_alvo='mesa'),
            L('O que fica fixo é a regra', 'superior', 'A linha escrita em cada bilhete fica parada, enquanto o ponteiro do segundo oscila.', 'sem gesto novo', 'regras dos bilhetes', 'evitar o engano do nome', 'ponteiro', 'troca de estado', plano_alvo='mesa'),
            L('Essa chance de alguma coisa dar errado se chama risco', 'conjunto', 'O time e Debinha com a bola; o lugar das fichas prometidas fica vazio por um instante, com uma interrogação.', 'Debinha `pensar`; Helena `apresentar`, expressão `atencao`', 'bilhetes', 'nomear o risco', 'figurantes-time', 'aparecer', pose='apresentar'),
        ],
        termina='Os três bilhetes abertos, com o cadeado, o ponteiro e os dois juntos, e o time ao fundo com a bola.'),
    K + 'a12-p02': dict(
        elenco=['helena', 'debinha-crianca'], cenario='mesa-cartoes',
        objetos=['bilhete', 'cadeado', 'ponteiro', 'ficha', 'meme-suco-misto', 'cesta-ipca', 'meme-maestro'],
        linhas=[
            L('Na renda fixa, a regra é combinada no começo', 'médio', 'Os três bilhetes da parte anterior, pequenos, ao lado de Helena.', 'Helena `apresentar`, expressão `satisfeita`', 'fundo', 'retomar a parte 1', 'bilhete', 'aparecer', pose='apresentar'),
            L('O do cadeado, com o número já decidido', 'superior', 'O bilhete das três fichas vem para o meio, com o cadeado fechado.', 'Helena sai do quadro; Debinha põe o bilhete no meio da mesa', 'outros bilhetes', 'o primeiro nome', 'cadeado', 'mover', plano_alvo='mesa'),
            L('Pré quer dizer antes', 'superior', 'Uma linha do tempo curta: o cadeado fecha antes do jogo. A palavra prefixada fica embaixo.', 'Helena `apontar-e`, expressão `atencao`', 'bilhete', 'explicar o nome', 'cadeado', 'troca de estado', pose='apontar-e', plano_alvo='mesa'),
            L('Pós quer dizer depois', 'superior', 'Na mesma linha do tempo, o ponteiro só para depois do jogo. A palavra pós-fixada fica embaixo.', 'Helena `apontar-d`, expressão `atencao`', 'bilhete do cadeado', 'o segundo nome', 'ponteiro', 'troca de estado', pose='apontar-d', plano_alvo='mesa'),
            L('como um suco de duas frutas', 'médio', 'Meme vetorial de 2 s: duas frutas caem no mesmo copo; o bilhete com o cadeado e o ponteiro aparece ao lado, com a palavra híbrida.', 'Helena `apresentar`, expressão `descoberta`', 'bilhetes', 'o terceiro nome', 'meme-suco-misto', 'separar e juntar', pose='apresentar'),
            L('Agora olhe este bilhete', 'superior', 'Um bilhete novo mostra três fichas e três jogos com resultados diferentes.', 'sem personagem no quadro', 'os três nomes', 'novo caso', 'bilhete', 'aparecer', plano_alvo='mesa'),
            L('Qual é o nome dele?', 'superior', 'O bilhete novo no meio e os três nomes embaixo, sem destaque. **Pausa de 3 s.**', 'Helena `escuta`, expressão `curiosa`; Debinha `pensar`', 'tudo', 'participação: escolher o nome', 'bilhete', 'lugar vazio pulsando', pose='escuta', pausa=3, plano_alvo='mesa'),
            L('Prefixada!', 'superior', 'O bilhete vai para perto do cadeado, que fecha.', 'Helena `apontar-e`, expressão `satisfeita`; Debinha `comemorar`', 'outros nomes', 'conferir', 'bilhete', 'mover', pose='apontar-e', plano_alvo='mesa'),
            L('Ele acompanha números do jornal', 'comparação', 'O ponteiro sai do gol e se liga ao maestro da Selic e à cesta do IPCA.', 'Helena `apontar-d`, expressão `atencao`', 'cadeado', 'ligar à vida', 'ponteiro', 'trajeto', pose='apontar-d'),
            L('Agora é a sua vez!', 'superior', 'Os três bilhetes embaralhados e três espaços vazios: o cadeado, o ponteiro e os dois juntos.', 'Helena `apresentar`, expressão `satisfeita`, olhando para a câmera', 'tudo', 'passar a vez', 'bilhete', 'troca de estado', pose='apresentar', plano_alvo='mesa'),
        ],
        termina='Três bilhetes embaralhados e três espaços vazios: o cadeado, o ponteiro e os dois juntos.'),
    }),
13: dict(
    objetivo='Entender 100% do CDI como render o mesmo que ele e separar os números de preços dos números de juros.',
    bncc='EF03MA09 · EF03MA27 · EF02MA20',
    faca='Como no vídeo: avançar a tabela e comparar 100% com 50% do CDI. A novidade é usar 100% do CDI num ano em que ele rendeu outra quantia. Agora outro caso: separar cartões de preços e de juros e achar o número que acompanha a cesta.',
    clipes={
    K + 'a13-p01': dict(
        elenco=['helena', 'debinha-crianca', 'zappy'], cenario='vitrine-banco',
        objetos=['predio-banco', 'seta-emprestimo', 'cartaz-cdi', 'dois-amigos-andando', 'ficha', 'ponteiro', 'meme-maestro', 'figurante-avo'],
        linhas=[
            L('Um combinado pós-fixado precisa de um número para seguir', 'médio', 'O bilhete do ponteiro, pequeno, com um espaço vazio na ponta.', 'Helena `apresentar`, expressão `satisfeita`', 'fundo', 'retomar a aula anterior', 'ponteiro', 'aparecer', pose='apresentar'),
            L('Os bancos também emprestam dinheiro uns para os outros', 'conjunto', 'Dois prédios de banco, sem nome nem logotipo; uma seta leva fichas de um ao outro, e no dia seguinte elas voltam com um pouco a mais.', 'Helena `apontar-d`, expressão `atencao`', 'rua', 'de onde vem o CDI', 'seta-emprestimo', 'trajeto', pose='apontar-d'),
            L('que a gente costuma chamar de CDI', 'conjunto', 'A sigla CDI aparece em cima da seta entre os dois bancos.', 'sem gesto novo', 'prédios', 'nomear', 'seta-emprestimo', 'contorno progressivo'),
            L('A avó de Debinha leu num cartaz', 'conjunto', 'Vitrine de um banco da Vila com um cartaz: 100% do CDI. A avó, figurante, e Debinha olham.', 'Helena sai do quadro; Debinha `curiosa`', 'vitrine', 'situar', 'cartaz-cdi', 'aparecer'),
            L('Oba, o dinheiro dela vai dobrar!', 'conjunto', 'O Zappy pousa em cima da vitrine, sem cobrir o cartaz, e fala.', 'Zappy fala, animado; Helena, fora do quadro, de boca parada', 'cartaz', 'engano comum do Zappy', 'zappy', 'mover', zappy='falando'),
            L('como quem anda lado a lado com um amigo', 'médio', 'Duas crianças figurantes andam no mesmo passo; embaixo de uma está a sigla CDI e, da outra, o combinado.', 'Helena `apresentar`, expressão `atencao`', 'fundo', 'analogia', 'dois-amigos-andando', 'trajeto', pose='apresentar'),
            L('Se o CDI rendeu dez fichas', 'comparação', 'Duas fileiras alinhadas: dez fichas do CDI e dez fichas do combinado de 100%.', 'Helena `apontar-d`, expressão `atencao`', 'cartaz', 'mesmo tamanho', 'ficha', 'comparar lado a lado', pose='apontar-d'),
            L('E cinquenta por cento do CDI, quantas fichas rendem?', 'comparação', 'As dez fichas do CDI e uma fileira vazia embaixo, com 50%. **Pausa de 3 s.**', 'Helena `escuta`, expressão `curiosa`; Debinha `pensar`', 'tudo', 'participação: achar a metade', 'ficha', 'lugar vazio pulsando', pose='escuta', pausa=3),
            L('Cinco, a metade!', 'comparação', 'Cinco fichas entram na fileira de 50%, uma por vez.', 'Helena `contar-dedos`, expressão `satisfeita`; Debinha `comemorar`', 'fileira do CDI', 'conferir', 'ficha', 'contar', pose='contar-dedos'),
            L('O CDI costuma andar bem perto da Selic', 'comparação', 'Dois ponteiros lado a lado, com CDI e Selic, sobem e descem quase juntos.', 'Helena `apontar-d`, expressão `atencao`', 'fichas', 'ligar à Selic', 'ponteiro', 'mover', pose='apontar-d'),
            L('quanto o CDI rendeu naquele tempo', 'conjunto', 'O cartaz de 100% do CDI ganha um espaço vazio embaixo, com o desenho de um calendário.', 'Helena `apresentar`, expressão `atencao`', 'vitrine', 'o que falta saber', 'cartaz-cdi', 'troca de estado', pose='apresentar'),
        ],
        termina='O cartaz de 100% do CDI com um espaço vazio e um calendário embaixo.'),
    K + 'a13-p02': dict(
        elenco=['helena', 'debinha-crianca'], cenario='mesa-cartoes',
        objetos=['jornal-vila', 'cartao-numero', 'meme-sopa-numeros', 'cesta-compras', 'seta-vai-e-volta', 'ponteiro'],
        linhas=[
            L('O CDI vem dos juros entre os bancos', 'médio', 'Os dois bancos da parte anterior, pequenos, com a sigla CDI entre eles.', 'Helena `apresentar`, expressão `satisfeita`', 'fundo', 'retomar a parte 1', 'ponteiro', 'aparecer', pose='apresentar'),
            L('veio cheio de cartões com números', 'conjunto', 'Vários cartões com um desenho e um número saem do jornal, misturados. Debinha segura o jornal.', 'Debinha `surpresa`, expressão `descoberta`; Helena `apontar-d`', 'mesa', 'situar', 'cartao-numero', 'aparecer', pose='apontar-d'),
            L('Parece sopa de números!', 'médio', 'Meme vetorial de 2 s: os números dos cartões boiando numa tigela de sopa; Debinha fala, olhando a tigela.', 'Debinha fala; Helena sorri, de boca parada', 'cartões', 'humor', 'meme-sopa-numeros', 'troca de estado', voz='debinha-crianca'),
            L('Alguns acompanham preços', 'superior', 'Uma cesta de compras aparece num espaço vazio; uma maçã com etiqueta entra nela.', 'Helena sai do quadro', 'cartões', 'grupo dos preços', 'cesta-compras', 'aparecer', plano_alvo='mesa'),
            L('Outros acompanham juros', 'superior', 'Uma seta que vai e volta aparece no outro espaço, com fichas passando de uma mão para outra e uma a mais na volta.', 'sem personagem no quadro', 'cesta', 'grupo dos juros', 'seta-vai-e-volta', 'trajeto', plano_alvo='mesa'),
            L('Olha este cartão: IPCA', 'superior', 'Um cartão com a sigla IPCA vai para o meio da mesa.', 'sem personagem no quadro', 'cesta e seta', 'o caso', 'cartao-numero', 'mover', plano_alvo='mesa'),
            L('Ele vai para a cesta ou para a seta?', 'superior', 'O cartão do IPCA parado, à mesma distância da cesta e da seta. **Pausa de 3 s.**', 'Helena `escuta`, expressão `curiosa`; Debinha `pensar`', 'tudo', 'participação: escolher', 'cartao-numero', 'lugar vazio pulsando', pose='escuta', pausa=3, plano_alvo='mesa'),
            L('Para a cesta, porque acompanha preços!', 'superior', 'O cartão do IPCA entra na cesta.', 'Helena `apontar-e`, expressão `satisfeita`; Debinha `comemorar`', 'seta', 'conferir', 'cartao-numero', 'mover', pose='apontar-e', plano_alvo='mesa'),
            L('Agora é a sua vez!', 'superior', 'Quatro cartões virados para baixo no meio da mesa, com a cesta e a seta dos lados.', 'Helena `apresentar`, expressão `satisfeita`, olhando para a câmera', 'tudo', 'passar a vez', 'cartao-numero', 'troca de estado', pose='apresentar', plano_alvo='mesa'),
        ],
        termina='A cesta de um lado, a seta do outro e quatro cartões virados no meio.'),
    }),
14: dict(
    objetivo='Separar quando dá para tirar o dinheiro da poupança e quando o rendimento chega, e seguir um empréstimo até o Tesouro Nacional.',
    bncc='EF02MA18 · EF03MA22 · EF02MA20',
    faca='Como no vídeo: avançar o calendário da poupança até o aniversário e dizer o que se recebe no dia vinte. A novidade é decidir se guardar em casa também é poupar. Agora outro caso: levar cada plano para o título curto ou comprido e dizer quem recebeu o empréstimo. No desafio: ver para onde vai o dinheiro em cada jeito de guardar e dizer o que é investir.',
    clipes={
    K + 'a14-p01': dict(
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
    K + 'a14-p02': dict(
        elenco=['helena', 'debinha-crianca'], cenario='rua-governo',
        objetos=['escola', 'posto-saude', 'pracinha', 'predio-governo', 'cofre-tesouro', 'cartao-titulo', 'seta-emprestimo', 'calendario-data', 'linhas-do-tempo', 'mala', 'ficha', 'figurante-avo'],
        linhas=[
            L('Guardar na poupança é um jeito', 'médio', 'O bolo do aniversário da poupança, pequeno, ao lado de Helena.', 'Helena `apresentar`, expressão `satisfeita`', 'fundo', 'retomar a parte 1', 'calendario-data', 'aparecer', pose='apresentar'),
            L('Pense na escola pública', 'conjunto', 'A escola, o posto de saúde e a pracinha aparecem um por vez numa rua da Vila.', 'Helena `apresentar`, expressão `curiosa`', 'rua', 'situação conhecida', 'cena', 'aparecer', pose='apresentar'),
            L('Quem cuida deles é o governo', 'conjunto', 'Um prédio com escadaria e colunas, sem bandeira, brasão ou texto, liga-se aos três por linhas finas.', 'Helena `apontar-d` para o prédio, expressão `atencao`', 'rua', 'quem cuida', 'predio-governo', 'contorno progressivo', pose='apontar-d'),
            L('As famílias podem emprestar para ele', 'próximo', 'A avó, figurante, segura as fichas e um cartão com a data; Debinha ao lado.', 'Helena sai do quadro', 'prédio', 'o combinado', 'cartao-titulo', 'aparecer', plano_alvo='cartão'),
            L('Siga a seta com o dedo, junto com a Debinha.', 'conjunto', 'Uma seta tracejada se desenha devagar da avó até o prédio, sem fichas. **Pausa de 4 s.**', 'Debinha segue a seta com o dedo no ar, no mesmo ritmo do desenho; Helena `escuta`, expressão `atencao`', 'tudo', 'brincar: seguir a seta', 'seta-emprestimo', 'contorno progressivo', pose='escuta', pausa=4, junto='apontar-d'),
            L('O dinheiro sai da família', 'conjunto', 'As fichas percorrem a seta e chegam ao prédio.', 'Debinha `apontar-d`', 'família e prédio', 'seguir o dinheiro', 'ficha', 'trajeto'),
            L('que se chama Tesouro Nacional', 'próximo', 'Dentro do prédio, um cofre recebe as fichas, com o nome Tesouro Nacional.', 'Helena `apontar-d`, expressão `atencao`', 'prédio', 'nomear', 'cofre-tesouro', 'aparecer', pose='apontar-d', plano_alvo='cofre'),
            L('nessa data o dinheiro volta com um pouco a mais', 'comparação', 'Um calendário com uma data marcada e uma seta de volta tracejada, com uma ficha a mais.', 'Helena `apresentar`, expressão `atencao`', 'seta', 'a volta', 'calendario-data', 'aparecer', pose='apresentar'),
            L('se chama investir', 'próximo', 'A ficha a mais acende, e a palavra investir aparece embaixo da seta de ida e da seta de volta.', 'Helena `apresentar`, expressão `atencao`', 'calendário', 'nomear', 'ficha', 'contorno progressivo', pose='apresentar', plano_alvo='calendário'),
            L('Tem combinado curto, de um ano', 'comparação', 'Duas linhas do tempo: uma curta, com uma marca, e outra comprida, com dez.', 'Helena `apontar-d`, expressão `atencao`', 'prédio', 'prazos', 'linhas-do-tempo', 'comparar lado a lado', pose='apontar-d'),
            L('Para uma viagem no ano que vem, qual deles serve?', 'comparação', 'As duas linhas do tempo paradas e uma mala desenhada. **Pausa de 3 s.**', 'Helena `escuta`, expressão `curiosa`; Debinha `pensar`', 'tudo', 'participação: escolher', 'linhas-do-tempo', 'lugar vazio pulsando', pose='escuta', pausa=3),
            L('O curto!', 'comparação', 'A mala vai para o fim da linha curta.', 'Helena `apontar-e`, expressão `satisfeita`; Debinha `comemorar`', 'linha comprida', 'conferir', 'mala', 'mover', pose='apontar-e'),
            L('Agora é a sua vez!', 'conjunto', 'Os dois combinados soltos e, ao fundo, a seta da família até o prédio, sem destaque em ninguém.', 'Helena `apresentar`, expressão `satisfeita`, olhando para a câmera', 'tudo', 'passar a vez', 'linhas-do-tempo', 'troca de estado', pose='apresentar'),
        ],
        termina='Os dois combinados soltos, um curto e um comprido, e a seta da família até o prédio, sem destaque.'),
    }),
15: dict(
    objetivo='Conhecer o Tesouro Direto e o Educa+ e reconhecer o CDB como um empréstimo que o banco devolve.',
    bncc='EF03MA22 · EF03MA27 · EF02MA20',
    faca='Como no vídeo: avançar os anos do Educa+ e achar quando o dinheiro volta mês a mês. A novidade é decidir se o título garante a vaga na faculdade. Agora outro caso: levar o título público, o CDB e o Educa+ para quem devolve e dizer o nome do que eles têm em comum. No desafio: ligar cada regra ao nome do título, Prefixado, Selic ou IPCA+.',
    clipes={
    K + 'a15-p01': dict(
        elenco=['helena', 'dede-crianca'], cenario='computador-casa',
        objetos=['computador', 'cartao-titulo', 'cofrinho', 'linhas-do-tempo', 'calendario-data', 'ficha', 'chapeu-formatura', 'figurante-avo'],
        linhas=[
            L('A família de Dedé quer guardar dinheiro para os estudos dele', 'conjunto', 'Mesa de casa: Dedé com um livro de dinossauros e a avó, figurante, ao lado. Helena entra pela esquerda.', 'Helena `apresentar`, expressão `satisfeita`; Dedé segura o livro, expressão `satisfeita`', 'casa', 'situar', 'cena', 'aparecer', pose='apresentar'),
            L('Eu quero estudar os dinossauros!', 'conjunto', 'Dedé fala e levanta o livro dos dinossauros.', 'Dedé fala, `comemorar` curto', 'casa', 'o plano dele', 'dede-crianca', 'troca de estado', voz='dede-crianca'),
            L('num programa chamado Tesouro Direto', 'próximo', 'A tela do computador mostra uma loja desenhada com prateleiras de cartões, sem marca nem botão; a avó usa o computador.', 'Helena `apontar-d`, expressão `atencao`', 'mesa', 'onde se compra', 'computador', 'aparecer', pose='apontar-d', plano_alvo='tela'),
            L('Ele se chama Educa Mais', 'próximo', 'Um cartão da prateleira vem para a frente, com um chapéu de formatura e o nome Educa+.', 'Helena sai do quadro', 'outros cartões', 'nomear', 'chapeu-formatura', 'aparecer', plano_alvo='tela'),
            L('A família guarda um pouco por vez', 'comparação', 'Uma linha do tempo comprida: na primeira parte, fichas entram aos poucos, e Dedé cresce.', 'Dedé `curiosa`', 'cartão', 'guardar', 'linhas-do-tempo', 'mover'),
            L('o dinheiro volta mês a mês', 'comparação', 'Na segunda parte da linha, uma ficha volta a cada mês; cinco faixas marcam os cinco anos.', 'Helena `apontar-d`, expressão `atencao`', 'primeira parte da linha', 'receber', 'ficha', 'contar', pose='apontar-d'),
            L('Essa mesada dura para sempre?', 'comparação', 'A linha do tempo parada, com a ponta escondida atrás de uma nuvem. **Pausa de 3 s.**', 'Helena `escuta`, expressão `curiosa`; Dedé `pensar`', 'tudo', 'participação: pensar no fim', 'linhas-do-tempo', 'lugar vazio pulsando', pose='escuta', pausa=3),
            L('Dura cinco anos e acaba', 'comparação', 'A nuvem sai: depois da quinta faixa, nenhuma ficha volta.', 'Helena `contar-dedos`, expressão `satisfeita`', 'faixas', 'conferir', 'linhas-do-tempo', 'troca de estado', pose='contar-dedos'),
            L('não garante a vaga na faculdade', 'comparação', 'De um lado, as fichas; do outro, Dedé estudando, com um caderno aberto.', 'Helena `apresentar`, expressão `atencao`; Dedé `pensar`', 'tudo', 'distinguir', 'chapeu-formatura', 'comparar lado a lado', pose='apresentar'),
        ],
        termina='De um lado, as fichas que voltam por cinco anos; do outro, Dedé estudando.'),
    K + 'a15-p02': dict(
        elenco=['helena', 'debinha-crianca'], cenario='vitrine-banco',
        objetos=['predio-banco', 'cofre-tesouro', 'seta-emprestimo', 'seta-volta', 'calendario-data', 'ficha', 'figurante-avo'],
        linhas=[
            L('No Tesouro Direto, quem pega emprestado é o governo', 'médio', 'A seta até o cofre do governo, pequena, ao lado de Helena.', 'Helena `apresentar`, expressão `satisfeita`', 'fundo', 'retomar a parte 1', 'cofre-tesouro', 'aparecer', pose='apresentar'),
            L('A avó de Debinha entregou dez fichas a um banco da Vila', 'conjunto', 'Balcão de um banco, sem nome nem logotipo: a avó, figurante, entrega dez fichas; Debinha ao lado.', 'Helena sai do quadro; Debinha `curiosa`', 'banco', 'situar', 'ficha', 'mover'),
            L('Esse empréstimo para o banco se chama CDB', 'próximo', 'Um cartão com a sigla CDB, a data marcada e uma ficha a mais.', 'Helena `apontar-d`, expressão `atencao`', 'balcão', 'nomear', 'calendario-data', 'aparecer', pose='apontar-d', plano_alvo='cartão'),
            L('Olha a seta', 'conjunto', 'As fichas percorrem a seta da avó até o banco.', 'Debinha `apontar-d`', 'avó e banco', 'seguir o dinheiro', 'seta-emprestimo', 'trajeto'),
            L('Quem precisa devolver no dia combinado, a avó ou o banco?', 'conjunto', 'A avó de um lado e o banco do outro, com o mesmo destaque. **Pausa de 3 s.**', 'Helena `escuta`, expressão `curiosa`; Debinha `pensar`', 'tudo', 'participação: escolher', 'seta-volta', 'lugar vazio pulsando', pose='escuta', pausa=3),
            L('O banco! Foi ele', 'conjunto', 'Uma seta de volta tracejada sai do banco em direção à avó.', 'Helena `apontar-d`, expressão `satisfeita`; Debinha `comemorar`', 'seta de ida', 'conferir', 'seta-volta', 'contorno progressivo', pose='apontar-d'),
            L('No título público, a seta chega ao Tesouro Nacional', 'comparação', 'As duas setas lado a lado: uma chega ao banco, com CDB, e a outra chega ao cofre do governo, com título público.', 'Helena `apontar-e`, expressão `atencao`', 'tudo', 'comparar', 'cofre-tesouro', 'comparar lado a lado', pose='apontar-e'),
            L('Os dois são renda fixa', 'comparação', 'Um laço junta os dois cartões, com as palavras renda fixa.', 'Helena `apresentar`, expressão `satisfeita`', 'setas', 'sintetizar', 'calendario-data', 'contorno progressivo', pose='apresentar'),
        ],
        termina='Os dois cartões, o do CDB e o do título público, juntos por um laço com as palavras renda fixa.'),
    K + 'a15-p03': dict(
        elenco=['helena', 'debinha-crianca'], cenario='cartoes-setas',
        objetos=['cartao-titulo', 'cadeado', 'ponteiro', 'cesta-ipca', 'bilhetes-debinha', 'figurante-avo'],
        linhas=[
            L('Vamos voltar ao Tesouro Direto', 'médio', 'A loja desenhada do Tesouro Direto, com uma prateleira de três cartões virados, ao lado de Helena.', 'Helena `apresentar`, expressão `satisfeita`', 'fundo', 'retomar a parte 1', 'cartao-titulo', 'aparecer', pose='apresentar'),
            L('as mesmas regras dos três bilhetes de Debinha', 'comparação', 'Debinha mostra os três bilhetes da aula dos combinados: o do cadeado, o do ponteiro e o dos dois juntos.', 'Debinha `apontar-d`, expressão `satisfeita`', 'prateleira', 'lembrar o que já sabe', 'bilhetes-debinha', 'aparecer'),
            L('O primeiro é o Tesouro Prefixado', 'próximo', 'O primeiro cartão vira: um cadeado fechado e o nome Tesouro Prefixado.', 'Helena `apontar-d`, expressão `atencao`', 'outros dois cartões', 'primeira regra', 'cadeado', 'troca de estado', pose='apontar-d', plano_alvo='primeiro cartão'),
            L('O segundo é o Tesouro Selic', 'próximo', 'O segundo cartão vira: um ponteiro que se mexe e o nome Tesouro Selic.', 'sem personagem no quadro', 'primeiro cartão', 'segunda regra', 'ponteiro', 'troca de estado', plano_alvo='segundo cartão'),
            L('O terceiro mistura os dois', 'próximo', 'O terceiro cartão vira: a cesta de preços, o sinal de mais e um cadeado pequeno, com o nome Tesouro IPCA+.', 'Helena `apontar-d`, expressão `atencao`', 'dois primeiros cartões', 'terceira regra', 'cesta-ipca', 'troca de estado', pose='apontar-d', plano_alvo='terceiro cartão'),
            L('Qual dos três serve?', 'comparação', 'Os três cartões lado a lado, com o mesmo destaque; a avó, figurante, olha para eles. **Pausa de 4 s.**', 'Helena `escuta`, expressão `curiosa`; Debinha `pensar`', 'tudo', 'participação: escolher', 'cartao-titulo', 'lugar vazio pulsando', pose='escuta', pausa=4),
            L('O Prefixado!', 'comparação', 'O cartão do cadeado vai para a mão da avó.', 'Helena `apresentar`, expressão `satisfeita`; Debinha `comemorar`', 'outros cartões', 'conferir', 'cadeado', 'mover', pose='apresentar'),
            L('Agora é a sua vez!', 'comparação', 'Os três cartões voltam para a prateleira sem os nomes, só com o cadeado, o ponteiro e a cesta.', 'Helena `apresentar`, expressão `satisfeita`, olhando para a câmera', 'tudo', 'passar a vez', 'cartao-titulo', 'troca de estado', pose='apresentar'),
        ],
        termina='A prateleira com os três cartões sem nome: o cadeado, o ponteiro e a cesta.'),
    }),
16: dict(
    objetivo='Reconhecer a debênture como empréstimo para uma empresa e conferir na regra o que o FGC protege.',
    bncc='EF02MA20 · EF03MA27 · EF15LP03',
    faca='Como no vídeo: separar o empréstimo do pedacinho da empresa. A novidade é incluir o CDB e dizer quem devolve a debênture. Agora outro caso: separar os cartões com e sem o escudo do FGC e decidir se estar na mesma vitrine basta. No desafio: dizer qual escudo cuida de cada lugar, FGC, FGCoop ou nenhum.',
    clipes={
    K + 'a16-p01': dict(
        elenco=['helena', 'debinha-crianca'], cenario='cartoes-setas',
        objetos=['cartao-emprestimo', 'cartao-pedacinho', 'maquina-fabrica', 'fabrica-bicicletas', 'seta-emprestimo', 'seta-volta', 'seta-valor', 'meme-pizza', 'ficha', 'figurante-avo'],
        linhas=[
            L('A avó de Debinha usou fichas de dois jeitos', 'conjunto', 'Mesa da casa: a avó, figurante, mostra dois cartões virados; Debinha se debruça na mesa. Helena entra pela esquerda.', 'Helena `apresentar`, expressão `satisfeita`; Debinha olha os cartões, expressão `curiosa`', 'mesa', 'situar', 'cena', 'aparecer', pose='apresentar'),
            L('ela emprestou dez fichas para a fábrica de bicicletas comprar uma máquina', 'próximo', 'O primeiro cartão vira e mostra a fábrica de bicicletas com uma máquina nova.', 'Helena sai do quadro', 'outro cartão', 'o empréstimo', 'cartao-emprestimo', 'troca de estado', plano_alvo='cartão'),
            L('Olha a seta', 'conjunto', 'Uma seta sai da mão da avó carregando fichas e chega à fábrica.', 'Debinha acompanha com os olhos', 'cartão', 'seguir o dinheiro', 'seta-emprestimo', 'trajeto'),
            L('Quem combinou devolver?', 'conjunto', 'A avó de um lado e a fábrica do outro, com o mesmo destaque. **Pausa de 3 s.**', 'Helena `escuta`, expressão `curiosa`; Debinha `pensar`', 'tudo', 'participação: escolher', 'seta-volta', 'lugar vazio pulsando', pose='escuta', pausa=3),
            L('A fábrica! Foi ela que pegou emprestado', 'conjunto', 'Uma seta de volta tracejada sai da fábrica em direção à avó.', 'Helena `apontar-d`, expressão `satisfeita`', 'seta de ida', 'conferir', 'seta-volta', 'contorno progressivo', pose='apontar-d'),
            L('se chama debênture', 'próximo', 'A palavra debênture aparece no primeiro cartão, embaixo da seta de volta.', 'Helena `apresentar`, expressão `atencao`', 'outro cartão', 'nomear', 'cartao-emprestimo', 'contorno progressivo', pose='apresentar', plano_alvo='cartão'),
            L('O segundo jeito é diferente', 'próximo', 'O segundo cartão vira e mostra a mesma fábrica, dividida em pedacinhos.', 'Helena `apresentar`, expressão `curiosa`', 'primeiro cartão', 'o pedacinho', 'cartao-pedacinho', 'troca de estado', pose='apresentar', plano_alvo='cartão'),
            L('como uma pizza em fatias', 'médio', 'Meme vetorial de 2 s: a fábrica dividida em fatias, como uma pizza, e uma fatia saindo.', 'Helena `surpresa`, expressão `descoberta`', 'cartão', 'analogia', 'meme-pizza', 'troca de estado', pose='surpresa'),
            L('Aqui ninguém combinou devolver', 'conjunto', 'A avó segura a fatia; nenhuma seta de volta aparece.', 'Helena balança a cabeça, `pensar`, expressão `atencao`', 'fábrica', 'distinguir', 'fabrica-bicicletas', 'comparar lado a lado', pose='pensar'),
            L('esse pedacinho pode valer mais', 'comparação', 'A fatia com uma seta para cima e, depois, com uma seta para baixo.', 'sem gesto novo', 'cartões', 'consequência', 'seta-valor', 'troca de estado'),
            L('a diferença é esta', 'comparação', 'Os dois cartões lado a lado: um com a seta de volta, o outro com a fatia.', 'Helena `apresentar`, expressão `atencao`', 'tudo', 'sintetizar', 'cartao-emprestimo', 'comparar lado a lado', pose='apresentar'),
        ],
        termina='Os dois cartões da fábrica lado a lado: a debênture com a seta de volta e o pedacinho com a fatia.'),
    K + 'a16-p02': dict(
        elenco=['helena', 'debinha-crianca'], cenario='vitrine-banco',
        objetos=['cartao-emprestimo', 'predio-banco', 'seta-volta', 'ficha', 'escudo', 'capacete', 'joelheira', 'bicicleta', 'cartao-vitrine'],
        linhas=[
            L('Na debênture, quem devolve é a empresa', 'médio', 'O cartão da debênture com a seta de volta, pequeno, ao lado de Helena.', 'Helena `apresentar`, expressão `satisfeita`', 'fundo', 'retomar a parte 1', 'cartao-emprestimo', 'aparecer', pose='apresentar'),
            L('Mas o que acontece se um banco fechar e não conseguir devolver?', 'médio', 'Um banco desenhado, sem nome nem logotipo, com a porta fechada; a seta de volta se apaga. **Pausa de 3 s.**', 'Helena `escuta`, expressão `duvida`', 'tudo', 'participação: prever', 'seta-volta', 'troca de estado', pose='escuta', pausa=3),
            L('existe uma proteção chamada FGC', 'médio', 'A sigla FGC aparece no meio de um escudo ainda pequeno.', 'Helena `apresentar`, expressão `atencao`', 'banco fechado', 'nomear', 'escudo', 'aparecer', pose='apresentar'),
            L('Ela funciona como um escudo', 'próximo', 'Um escudo grande desce e cobre as fichas guardadas; a seta de volta reaparece, saindo dele.', 'Helena `apontar-d`, expressão `satisfeita`', 'fundo', 'a proteção', 'escudo', 'aparecer', pose='apontar-d', plano_alvo='fichas'),
            L('esse escudo não protege tudo', 'próximo', 'O escudo encolhe até o tamanho das fichas guardadas.', 'Helena `pensar`, expressão `atencao`', 'fichas', 'limite', 'escudo', 'troca de estado', pose='pensar', plano_alvo='fichas'),
            L('É como o capacete da bicicleta', 'conjunto', 'Debinha de bicicleta, com capacete.', 'Debinha `apontar-e` para o capacete, expressão `satisfeita`', 'calçada', 'analogia', 'capacete', 'aparecer'),
            L('põe também a joelheira', 'conjunto', 'Debinha põe a joelheira e sai pedalando.', 'Debinha `comemorar`', 'capacete', 'consequência', 'joelheira', 'aparecer'),
            L('isto está na regra do FGC?', 'comparação', 'O escudo do FGC em cima, com a regra desenhada, e quatro cartões embaixo: poupança, CDB, debênture e ação.', 'Helena `apresentar`, expressão `atencao`', 'escudo', 'a pergunta certa', 'cartao-vitrine', 'aparecer', pose='apresentar'),
            L('A poupança e o CDB estão', 'comparação', 'Os cartões da poupança e do CDB entram embaixo do escudo; o da debênture e o da ação ficam ao lado, fora dele.', 'Helena `apontar-d`, expressão `satisfeita`', 'escudo', 'dentro e fora', 'escudo', 'separar e juntar', pose='apontar-d'),
        ],
        termina='O escudo do FGC sobre a poupança e o CDB, com a debênture e a ação do lado de fora.'),
    K + 'a16-p03': dict(
        elenco=['helena', 'dede-crianca'], cenario='vitrine-banco',
        objetos=['casa-cooperativa', 'predio-banco', 'escudo', 'escudo-cooperativa', 'ficha', 'figurante-avo', 'cartao-vitrine'],
        linhas=[
            L('A avó de Dedé guarda o dinheiro num lugar que parece um banco', 'conjunto', 'Uma casa da Vila com o nome cooperativa de crédito; a avó, figurante, entra com fichas, e Dedé vai junto. Helena entra pela esquerda.', 'Helena `apresentar`, expressão `satisfeita`; Dedé `curiosa`', 'rua', 'situar', 'casa-cooperativa', 'aparecer', pose='apresentar'),
            L('É como um clube', 'conjunto', 'As pessoas que guardam dinheiro lá, figurantes, dão as mãos em volta da casa.', 'Helena `apontar-d`, expressão `descoberta`', 'casa', 'analogia', 'casa-cooperativa', 'contorno progressivo', pose='apontar-d'),
            L('E se a cooperativa fechar e não conseguir devolver?', 'médio', 'A casa com a porta fechada; a seta de volta se apaga.', 'Helena `pensar`, expressão `duvida`', 'casa', 'o problema', 'casa-cooperativa', 'troca de estado', pose='pensar'),
            L('que se chama FGCoop', 'próximo', 'Um escudo de outra forma e outra cor desce sobre a casa, com o nome FGCoop.', 'Helena `apontar-d`, expressão `atencao`', 'casa', 'nomear', 'escudo-cooperativa', 'aparecer', pose='apontar-d', plano_alvo='escudo'),
            L('O FGC cuida dos bancos', 'comparação', 'Os dois escudos lado a lado: o do FGC sobre o banco e o do FGCoop sobre a cooperativa.', 'Helena `apontar-e`, expressão `atencao`', 'prédios', 'comparar', 'escudo', 'comparar lado a lado', pose='apontar-e'),
            L('Ele lembra o começo de qual palavra?', 'próximo', 'O nome FGCoop grande, com as quatro últimas letras acesas. **Pausa de 3 s.**', 'Helena `escuta`, expressão `curiosa`; Dedé `pensar`', 'tudo', 'participação: achar a pista do nome', 'escudo-cooperativa', 'lugar vazio pulsando', pose='escuta', pausa=3, plano_alvo='escudo'),
            L('Cooperativa!', 'próximo', 'As quatro letras acesas viram o começo da palavra cooperativa.', 'Helena `apresentar`, expressão `satisfeita`; Dedé `comemorar`', 'escudo', 'conferir', 'escudo-cooperativa', 'troca de estado', pose='apresentar', plano_alvo='escudo'),
            L('Agora é a sua vez!', 'comparação', 'Os dois escudos em cima, sem prédio embaixo, e três cartões virados.', 'Helena `apresentar`, expressão `satisfeita`, olhando para a câmera', 'tudo', 'passar a vez', 'cartao-vitrine', 'troca de estado', pose='apresentar'),
        ],
        termina='Os dois escudos sem prédio embaixo e três cartões virados.'),
    }),
17: dict(
    objetivo='Ver que o preço de uma ação pode subir ou cair, por isso ela é renda variável, e que o dividendo sai do lucro e não é garantido.',
    bncc='EF02MA21 · EF03MA25 · EF03MA27',
    faca='Como no vídeo: revelar os dois caminhos do preço e achar a queda. A novidade é dizer o que pode acontecer amanhã. Agora outro caso: comparar o verão com o inverno da sorveteria e decidir se o próximo dividendo é certo.',
    clipes={
    K + 'a17-p01': dict(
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
            L('o frio não decide o preço', 'comparação', 'Um ponto de interrogação no céu; os dois caminhos piscam juntos, com o mesmo destaque.', 'Helena `pensar`, expressão `duvida`; Debinha `pensar`', 'caminhos', 'incerteza', 'interrogacao', 'aparecer', pose='pensar'),
            L('Por isso a ação é renda variável', 'comparação', 'As palavras renda variável aparecem entre os dois caminhos.', 'Helena `apontar-d`, expressão `atencao`', 'caminhos', 'nomear', 'bifurcacao', 'contorno progressivo', pose='apontar-d'),
            L('ninguém pode prometer que vai dar certo', 'conjunto', 'Debinha guarda o pedacinho no bolso e olha a sorveteria.', 'Debinha `pensar`, expressão `atencao`; Helena `apresentar`, expressão `atencao`', 'bifurcação', 'guardar a ideia', 'bifurcacao', 'troca de estado', pose='apresentar'),
        ],
        termina='A bifurcação com o caminho do verão e o do frio com o mesmo destaque e um ponto de interrogação no céu.'),
    K + 'a17-p02': dict(
        elenco=['helena', 'debinha-crianca'], cenario='sorveteria',
        objetos=['bifurcacao', 'ficha', 'contas-da-loja', 'maquina-sorvete', 'pedacinhos-lojas', 'casacos', 'sol'],
        linhas=[
            L('O preço da ação pode subir ou cair', 'médio', 'Os dois caminhos da sorveteria, pequenos, ao lado de Helena.', 'Helena `apresentar`, expressão `satisfeita`', 'fundo', 'retomar a parte 1', 'bifurcacao', 'aparecer', pose='apresentar'),
            L('No verão, a sorveteria vendeu muito', 'conjunto', 'Verão na sorveteria: sol, fila e o balcão com muitas fichas.', 'Helena sai do quadro', 'rua', 'situar', 'sol', 'aparecer'),
            L('Ela pagou as frutas, a luz e quem trabalha lá', 'superior', 'As fichas do balcão vão para três contas, uma por palavra falada, e um grupo fica na mesa.', 'sem personagem no quadro', 'grupo que ficou', 'pagar as contas', 'contas-da-loja', 'separar e juntar', plano_alvo='balcão'),
            L('O que sobra depois de pagar tudo se chama lucro', 'superior', 'O grupo que ficou ganha contorno e a palavra lucro.', 'Helena `apontar-d`, expressão `atencao`', 'contas pagas', 'nomear o lucro', 'ficha', 'contorno progressivo', pose='apontar-d', plano_alvo='balcão'),
            L('guardou uma parte do lucro para comprar uma máquina nova', 'superior', 'O lucro se separa em dois grupos: um vai para o desenho da máquina e o outro, para os donos dos pedacinhos.', 'sem gesto novo', 'contas pagas', 'repartir', 'maquina-sorvete', 'separar e juntar', plano_alvo='balcão'),
            L('Essa parte dividida se chama dividendo', 'conjunto', 'Uma ficha vai para cada dono de pedacinho; Debinha recebe uma, com a palavra dividendo em cima.', 'Debinha `comemorar` curto; Helena `apresentar`', 'sorveteria', 'nomear o dividendo', 'pedacinhos-lojas', 'mover', pose='apresentar'),
            L('Vou ganhar uma ficha todo mês!', 'conjunto', 'Debinha fala, com a ficha na mão.', 'Debinha fala, expressão `satisfeita`', 'sorveteria', 'engano comum', 'debinha-crianca', 'troca de estado', voz='debinha-crianca'),
            L('Será que dá para ter certeza?', 'conjunto', 'Um calendário com os próximos meses vazios. **Pausa de 3 s.**', 'Helena `escuta`, expressão `curiosa`; Debinha `pensar`', 'tudo', 'participação: duvidar', 'ficha', 'lugar vazio pulsando', pose='escuta', pausa=3),
            L('Não dá!', 'conjunto', 'Um ponto de interrogação aparece em cada mês do calendário.', 'Helena `apresentar`, expressão `atencao`; Debinha `surpresa`', 'sorveteria', 'conferir', 'ficha', 'troca de estado', pose='apresentar'),
            L('No inverno, a sorveteria pode vender pouco', 'conjunto', 'Inverno: casacos, balcão vazio e o lugar do dividendo sem ficha.', 'Debinha de casaco, expressão `atencao`', 'fachada', 'quando não vem', 'casacos', 'troca de estado'),
            L('Agora é a sua vez!', 'comparação', 'O quadro do preço com o botão Depois. Revele os dois números e compare com 10. Depois mostre o botão Inverno no segundo quadro e acompanhe a linha do dividendo.', 'Helena `apresentar`, expressão `satisfeita`, olhando para a câmera', 'tudo', 'passar a vez', 'bifurcacao', 'troca de estado', pose='apresentar'),
        ],
        termina='O quadro do preço com o botão Depois. Revele os dois números e compare com 10. Depois mostre o botão Inverno no segundo quadro e acompanhe a linha do dividendo.'),
    }),
18: dict(
    objetivo='Reconhecer a B3 como a bolsa do Brasil e o Ibovespa como o número que resume um grupo de ações, e separar renda fixa de renda variável.',
    bncc='EF02MA21 · EF03MA25 · EF03MA27',
    faca='Como no vídeo: separar o CDB e o título público da ação. A novidade é dizer onde quem vende uma ação encontra quem compra. Agora outro caso: separar lugar de número e decidir se o Ibovespa conta o que houve com cada empresa.',
    clipes={
    K + 'a18-p01': dict(
        elenco=['helena', 'debinha-crianca'], cenario='feira-bolsa',
        objetos=['pedacinhos-lojas', 'feira-pedacinhos', 'painel-ficticio', 'etiqueta', 'cartao-emprestimo', 'figurantes-feira'],
        linhas=[
            L('Debinha pensou em vender a ação da sorveteria', 'conjunto', 'Porta da casa: Debinha segura o pedacinho da sorveteria. Helena entra pela esquerda.', 'Helena `apresentar`, expressão `satisfeita`; Debinha olha o pedacinho, expressão `curiosa`', 'casa', 'situar', 'pedacinhos-lojas', 'aparecer', pose='apresentar'),
            L('Vou vender na porta da minha casa!', 'conjunto', 'Debinha fala e levanta o pedacinho; a rua está vazia.', 'Debinha fala, expressão `satisfeita`', 'rua', 'a ideia dela', 'debinha-crianca', 'troca de estado', voz='debinha-crianca'),
            L('ajuda ter um lugar de encontro, como a feira', 'conjunto', 'A rua vazia dá lugar a uma feira em que figurantes trocam cartões de pedacinhos.', 'Helena `apontar-d`, expressão `atencao`', 'feira', 'analogia', 'feira-pedacinhos', 'troca de estado', pose='apontar-d'),
            L('esse lugar é a bolsa de valores', 'conjunto', 'Um contorno tracejado envolve a feira inteira.', 'sem gesto novo', 'barracas', 'nomear o lugar', 'feira-pedacinhos', 'contorno progressivo'),
            L('No Brasil, ela se chama B3', 'conjunto', 'A feira vira um painel de computadores fictício, sem botão de compra nem logotipo, com o nome B3 escrito em cima.', 'Helena `apresentar`, expressão `atencao`', 'contorno', 'nomear a bolsa do Brasil', 'painel-ficticio', 'troca de estado', pose='apresentar'),
            L('o preço costuma subir ou cair?', 'comparação', 'Muitas mãos querem o mesmo pedacinho, e a etiqueta está virada. **Pausa de 3 s.**', 'Helena `escuta`, expressão `curiosa`; Debinha `pensar`', 'tudo', 'participação: prever', 'etiqueta', 'lugar vazio pulsando', pose='escuta', pausa=3),
            L('Subir! E se quase ninguém quer', 'comparação', 'A etiqueta vira e sobe; ao lado, outro pedacinho com uma mão só e a etiqueta descendo.', 'Helena `apontar-d`, expressão `satisfeita`', 'mãos', 'conferir', 'etiqueta', 'comparar lado a lado', pose='apontar-d'),
            L('Por isso a ação é renda variável', 'comparação', 'O pedacinho com duas setas, para cima e para baixo, e as palavras renda variável.', 'Helena `apontar-e`, expressão `atencao`', 'painel', 'retomar o nome', 'pedacinhos-lojas', 'troca de estado', pose='apontar-e'),
            L('No CDB e no título público é diferente', 'comparação', 'Do outro lado, os cartões do CDB e do título público, com a regra escrita e as palavras renda fixa.', 'Helena `apresentar`, expressão `atencao`; Debinha `curiosa`', 'pedacinho', 'comparar os dois tipos', 'cartao-emprestimo', 'comparar lado a lado', pose='apresentar'),
        ],
        termina='De um lado, a ação com renda variável; do outro, o CDB e o título público com renda fixa.'),
    K + 'a18-p02': dict(
        elenco=['helena'], cenario='feira-bolsa',
        objetos=['pedacinhos-lojas', 'feira-pedacinhos', 'painel-ficticio', 'meme-placar', 'jogadores', 'interrogacao', 'cartoes-virados'],
        linhas=[
            L('A B3 é o lugar em que as pessoas compram e vendem ações', 'médio', 'O painel da parte anterior, pequeno, com o nome B3, ao lado de Helena.', 'Helena `apresentar`, expressão `satisfeita`', 'fundo', 'retomar a parte 1', 'painel-ficticio', 'aparecer', pose='apresentar'),
            L('cada preço vai para um lado', 'conjunto', 'Muitos pedacinhos de lojas diferentes, uns com a seta para cima e outros com a seta para baixo.', 'Helena sai do quadro', 'painel', 'muitos preços', 'pedacinhos-lojas', 'mover'),
            L('Olha este placar de futebol: o time fez três gols', 'médio', 'Um placar de futebol com o número 3 sobre a imagem do gol.', 'Helena `apresentar`, expressão `curiosa`', 'fundo', 'analogia', 'meme-placar', 'aparecer', pose='apresentar'),
            L('Dá para saber quem fez cada gol?', 'médio', 'O placar com o 3 e o gol, sem mostrar quem marcou. **Pausa de 3 s.**', 'Helena `escuta`, expressão `curiosa`', 'tudo', 'participação: duvidar', 'jogadores', 'lugar vazio pulsando', pose='escuta', pausa=3),
            L('Não dá!', 'médio', 'Um uniforme com três bolas. Depois aparecem outros dois uniformes, cada um com uma bola. O placar continua igual.', 'Helena balança a cabeça, `apresentar`, expressão `satisfeita`', 'placar', 'conferir', 'jogadores', 'troca de estado', pose='apresentar'),
            L('O placar mais famoso da bolsa se chama Ibovespa', 'comparação', 'O placar muda de lugar e fica sobre um grupo de lojas; o nome Ibovespa aparece embaixo dele.', 'Helena `apontar-d`, expressão `atencao`', 'grupo de lojas', 'nomear', 'meme-placar', 'mover', pose='apontar-d'),
            L('a ação de uma das empresas pode ter caído', 'comparação', 'O placar do grupo com a seta para cima e, dentro do grupo, uma loja com a seta para baixo.', 'Helena `pensar`, expressão `atencao`', 'placar', 'o que ele não conta', 'pedacinhos-lojas', 'contorno progressivo', pose='pensar'),
            L('a B3 é um lugar, e o Ibovespa é um número', 'comparação', 'A feira com o nome B3 de um lado e o placar com o nome Ibovespa do outro, na mesma escala.', 'Helena `apontar-e` e depois `apontar-d`, expressão `atencao`', 'tudo', 'sintetizar', 'feira-pedacinhos', 'comparar lado a lado', pose='apontar-d'),
            L('Agora é a sua vez!', 'comparação', 'Os cartões do CDB, da ação e do título público, os dois grupos e Conferir. Depois aparecem os cartões Ibovespa e B3 com os grupos Lugar e Número.', 'Helena `apresentar`, expressão `satisfeita`, olhando para a câmera', 'tudo', 'passar a vez', 'cartoes-virados', 'troca de estado', pose='apresentar'),
        ],
        termina='Dois espaços vazios, um com um lugar no mapa e outro com um número, e dois cartões virados.'),
    }),
19: dict(
    objetivo='Comparar ofertas pelo total mesmo com pressa, parar diante de um pedido de senha e achar a palavra que decide a pergunta.',
    bncc='EF03MA24 · EF15LP03 · EF02MA06',
    faca='Como no vídeo: abrir o frete e comparar os totais das duas lojas. A novidade é decidir o que fazer com a mensagem que pede senha. Agora outro caso: mostrar quantas fichas saíram e, com a mesma mesa, dizer quantas ficaram.',
    clipes={
    K + 'a19-p01': dict(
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
    K + 'a19-p02': dict(
        elenco=['helena', 'dede-crianca'], cenario='mesa-fichas',
        objetos=['ficha', 'lanche', 'balao-pergunta', 'icone-ouvido', 'icone-olho', 'icone-lupa', 'icone-visto'],
        linhas=[
            L('Parar e olhar com calma também ajuda', 'médio', 'O sinal de parar da parte anterior, pequeno, ao lado de Helena.', 'Helena `apresentar`, expressão `satisfeita`', 'fundo', 'retomar a parte 1', 'icone-olho', 'aparecer', pose='apresentar'),
            L('Na mesa de Dedé chegaram oito fichas', 'superior', 'Vista de cima: oito fichas em duas fileiras de quatro; as mãos de Dedé na borda da mesa. Helena em plano médio no canto.', 'Helena `apresentar`', 'mesa', 'situar', 'ficha', 'aparecer', pose='apresentar', plano_alvo='mesa'),
            L('três fichas saíram para pagar um lanche', 'superior', 'Três fichas deslizam para o lado direito, com o lanche ao lado; as outras ficam.', 'Helena sai do quadro', 'cinco fichas', 'separar', 'ficha', 'mover', plano_alvo='mesa'),
            L('A pergunta quer saber quantas fichas saíram', 'superior', 'A pergunta aparece num balão grande, sem destacar o lado correto antes da pausa.', 'sem personagem no quadro', 'fichas', 'ler a pergunta', 'balao-pergunta', 'aparecer', plano_alvo='mesa'),
            L('De que lado estão essas fichas?', 'superior', 'Tudo parado. **Pausa de 3 s.**', 'Helena volta, `escuta`', 'tudo', 'participação: localizar o grupo', 'balao-pergunta', 'lugar vazio pulsando', pose='escuta', pausa=3, plano_alvo='mesa'),
            L('Do lado direito!', 'superior', 'Contorno no grupo da direita; as três acendem uma por número.', 'Helena `contar-dedos`', 'grupo da esquerda', 'conferir', 'ficha', 'contar', pose='contar-dedos', plano_alvo='mesa'),
            L('A pergunta pode mudar e o desenho continuar igual', 'médio', 'Três ícones em fila: um ouvido escutando, uma lupa no desenho e um visto de conferir, sem relógio nem nota.', 'Helena `apresentar`', 'mesa', 'estratégia', 'icone-lupa', 'aparecer', pose='apresentar'),
            L('dá para perguntar quantas ficaram', 'superior', 'O balão troca a pergunta e a palavra ficaram aparece sublinhada; as fichas continuam nos mesmos lugares.', 'Dedé olha o balão, expressão `curiosa`', 'fichas', 'nova pergunta', 'balao-pergunta', 'troca de estado', plano_alvo='mesa'),
            L('Agora é a sua vez!', 'superior', 'O quadro da mochila destaca Frete e Total. Depois da mensagem, as oito fichas começam em Ficaram. Mostre um toque, a ficha indo para Saíram e o botão Conferir.', 'Helena `apresentar`, expressão `satisfeita`, olhando para a câmera', 'tudo', 'passar a vez', 'ficha', 'troca de estado', pose='apresentar', plano_alvo='mesa'),
        ],
        termina='O grupo Ficaram destacado e a última pergunta, sem antecipar a resposta.'),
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
