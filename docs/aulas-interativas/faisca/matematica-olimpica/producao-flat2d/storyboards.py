"""Fonte dos storyboards da Matemática da Faísca em flat 2D (contrato: docs/propostas/aulas-animadas-2026-12-21/STORYBOARD-EDISVG.md).

A fala NÃO mora aqui: ela vem de `curso-editorial.json` (gerado de `matematica-olimpica/producao/pedagogia.py`,
FAISCA_VIDEO). Aqui ficam só a cena de cada clipe e as linhas da folha, cada uma ancorada num trecho literal da fala.

    python docs/aulas-interativas/faisca/matematica-olimpica/producao-flat2d/storyboards.py          (escreve)
    python docs/aulas-interativas/faisca/matematica-olimpica/producao-flat2d/storyboards.py --check  (confere)

Escreve `cenas.json` e `aula-NN.storyboard.md`. O `conferir.py` confere âncoras, pausas e falas.
"""
import json
import re
import sys
from pathlib import Path

PASTA = Path(__file__).resolve().parent
sys.path.insert(0, str(PASTA.parents[4] / 'docs/propostas/aulas-animadas-2026-12-21'))
from zappy_no_video import linha_da_voz, lotes  # noqa: E402

CURSO = PASTA.parent
PALAVRAS_POR_SEGUNDO = 2.4

ELENCO = {'helena': 'Helena', 'dede-crianca': 'Dedé criança', 'debinha-crianca': 'Debinha criança', 'zappy': 'Zappy'}
QUEM = {'h': 'Helena', 'd': 'Dedé', 'b': 'Debinha', 'z': 'Zappy'}
QUEM_ID = {'h': 'helena', 'd': 'dede-crianca', 'b': 'debinha-crianca', 'z': 'zappy'}


def L(ancora, plano, imagem, atuacao, parado, funcao, mecanismo, alvo, pausa=None, transicao=None):
    """Uma linha da folha. `atuacao` = 'h:pose/expressao d:pose' (h Helena, d Dedé, b Debinha, z Zappy)."""
    return dict(ancora=ancora, plano=plano, imagem=imagem, atuacao=atuacao, parado=parado, funcao=funcao,
                mecanismo=mecanismo, alvo=alvo, pausaS=pausa, transicao=transicao)


# Planos: conjunto, medio, proximo, detalhe, comparacao, superior.
# Mecanismos: aparecer, contorno, contar, mover, copiar, separar-juntar, comparar, barra, trajeto,
# troca-estado, lugar-vazio, analogia (desenho vetorial de 2 a 3 s), nenhum (pausa).
CLIPES = {
 # ───────────── Aula 1 · Um lugar para cada peça (Dedé)
 'video-1-ideia': dict(
  elenco=['helena', 'dede-crianca', 'zappy'], cenario='sala-tapete', figurino={'dede-crianca': 'dede-casa'},
  objetos=['balao-continha', 'quadrinho-brinquedos', 'quadrinho-figura', 'quadrinho-lupa', 'mao-crianca', 'cadeirinha', 'ursinho', 'laco-azul'],
  linhas=[
   L('Oi! Eu sou a Helena,', 'medio', 'Helena acena; o tapete da sala ao fundo, ainda vazio.', 'h:apresentar/satisfeita', 'sala', 'vínculo', 'aparecer', 'helena'),
   L('Comigo está o Zappy, o vaga-lume.', 'conjunto', 'O Zappy entra voando, aceso, e pousa ao lado de Helena.', 'h:apontar-d/satisfeita z:saudacao/satisfeita', 'sala', 'apresentar o companheiro', 'mover', 'zappy'),
   L('Matemática é só fazer conta?', 'conjunto', 'O Zappy fala; um balão com uma continha de bolinhas aparece em cima dele.', 'h:escuta/satisfeita z:falando/duvida', 'sala', 'abrir a curiosidade', 'aparecer', 'balao-continha'),
   L('você vai contar, montar figuras e seguir pistas', 'conjunto', 'O balão sai. Três quadrinhos do curso entram um por um, cada um na sua palavra: brinquedos em fila, duas peças formando um quadrado e uma lupa com uma pista.', 'h:apontar-d/satisfeita', 'os quadrinhos que já entraram', 'mostrar o que ela vai fazer', 'aparecer', 'quadrinhos-do-curso'),
   L('depois é você quem brinca.', 'proximo', 'Uma mão de criança encaixa a peça que falta no quadrinho do quadrado.', 'h:apresentar/satisfeita', 'os outros quadrinhos', 'explicar como é a aula', 'mover', 'quadrinho-figura'),
   L('Vamos começar?', 'medio', 'Os quadrinhos saem e o Zappy acena e voa para fora; fica o tapete da sala.', 'h:comemorar/satisfeita z:saudacao/satisfeita', 'sala', 'abrir a primeira brincadeira', 'mover', 'quadrinhos-do-curso'),
   L('O Dedé está arrumando um lanche de faz de conta.', 'conjunto', 'Tapete da sala; Dedé ao lado de três cadeirinhas em fila e quatro ursinhos à frente. Helena em pé à esquerda.', 'h:apresentar/curiosa d:repouso', 'cadeiras e ursinhos', 'situar', 'aparecer', 'cena'),
   L('Será que tem uma cadeira para cada ursinho?', 'conjunto', 'Nada se mexe. **pausa de 3 s**', 'h:escuta/curiosa d:pensar', 'tudo', 'prever', 'nenhum', 'cena', 3),
   L('Um ursinho aqui. Outro aqui. E mais um aqui.', 'detalhe', 'Os três primeiros sobem um por vez, cada qual até sua cadeira.', 'h:apontar-d/atencao', 'cadeiras', 'formar pares', 'mover', 'ursinhos'),
   L('Aponte para o ursinho que ficou sem cadeira.', 'conjunto', 'Sem pistas. **pausa de 4 s**', 'h:escuta/curiosa', 'tudo', 'localizar', 'nenhum', 'cena', 4),
   L('É esse de lacinho azul!', 'detalhe', 'Só agora destacar o laço azul.', 'h:apresentar/satisfeita d:apontar-e', 'pares', 'conferir', 'contorno', 'ursinho-sem-cadeira'),
   L('Cada cadeira já tem um ursinho', 'conjunto', 'Preservar as três cadeiras e o quarto ursinho.', 'h:apresentar/satisfeita', 'pares', 'comparar', 'nenhum', 'cena'),
   L('E se a gente espalhar os ursinhos pelo tapete?', 'conjunto', 'Preservar os quatro para uma previsão. **pausa de 3 s**', 'h:escuta/curiosa', 'pares', 'retomar depois', 'nenhum', 'cena', 3),
  ],
  terminaEm='os três pares e o ursinho de laço azul sem cadeira'),
 'video-1-exemplo': dict(
  elenco=['helena', 'dede-crianca', 'zappy'], cenario='sala-tapete', figurino={'dede-crianca': 'dede-casa'},
  objetos=['ursinho', 'cadeirinha', 'numeral-grande', 'peca-colorida', 'lugar-tracejado'],
  linhas=[
   L('Olha o lanche de faz de conta do Dedé!', 'conjunto', 'Como no final da primeira parte, três nas cadeiras e um fora.', 'h:apresentar/curiosa d:repouso', 'cadeiras', 'situar', 'aparecer', 'cena'),
   L('Agora o Dedé espalhou', 'detalhe', 'Os mesmos quatro passam ao tapete, sem cortes.', 'h:repouso/curiosa', 'tapete', 'acompanhar', 'mover', 'ursinhos'),
   L('Ih, será que ficaram mais ursinhos?', 'conjunto', 'O Zappy pergunta. **pausa de 3 s**', 'h:escuta/curiosa d:pensar z:falando/duvida', 'tudo', 'prever', 'aparecer', 'zappy', 3),
   L('Cada vez que eu tocar', 'detalhe', 'Preparar a mão e manter todos os ursinhos à vista.', 'h:apontar-d/atencao', 'ursinhos', 'mostrar a estratégia', 'aparecer', 'mao'),
   L('Um. Dois. Três. Quatro.', 'detalhe', 'Cada toque leva um urso à fila com seu número.', 'h:repouso/atencao', 'fila já contada', 'contar junto', 'contar', 'ursinhos'),
   L('Mostre com os dedos.', 'detalhe', 'Esperar com a fila visível. **pausa de 4 s**', 'h:escuta/atencao', 'tudo', 'expressar o total', 'nenhum', 'cena', 4),
   L('O último número', 'detalhe', 'Realçar o último numeral.', 'h:apontar-d/descoberta', 'fila', 'conferir', 'contorno', 'numeral-4'),
   L('quando o Dedé espalha', 'conjunto', 'Os mesmos quatro voltam a se afastar.', 'h:apresentar/satisfeita', 'tapete', 'conservar a quantidade', 'mover', 'ursinhos'),
   L('Agora é a sua vez, com as peças coloridas.', 'medio', 'Helena apresenta as peças.', 'h:apresentar/curiosa', 'palco', 'ponte', 'troca-estado', 'palco-do-jogo'),
   L('Tem quatro lugares e três peças.', 'detalhe', 'Quatro lugares em cima e três peças embaixo.', 'h:apontar-d/atencao', 'lugares', 'apresentar o caso', 'aparecer', 'lugares-e-pecas'),
   L('Será que dá uma peça para cada lugar?', 'detalhe', 'Nenhuma peça entra. **pausa de 4 s**', 'h:escuta/curiosa', 'tudo', 'passar a vez', 'nenhum', 'lugares-e-pecas', 4),
  ],
  terminaEm='quatro lugares vazios e três peças fora deles, sem resolver o jogo'),

 # ───────────── Aula 2 · O que chegou e o que saiu (Debinha)
 'video-2-ideia': dict(
  elenco=['helena', 'debinha-crianca'], cenario='lagoa-da-praca', figurino={'debinha-crianca': 'debinha-praca'},
  objetos=['patinho', 'numeral-grande'],
  linhas=[
   L('Oi! Hoje a gente vai passear', 'medio', 'Helena cumprimenta de perto e apresenta a lagoa da praça', 'h:apresentar/curiosa', 'lagoa', 'acolher', 'nenhum', 'cena'),
   L('Olhe para a água. Quantos patinhos você vê?', 'conjunto', 'Debinha observa os três patinhos na água. **pausa de 3 s**', 'h:escuta/curiosa b:repouso', 'tudo', 'observar', 'nenhum', 'cena', 3),
   L('Olha, estão chegando mais dois!', 'conjunto', 'Debinha fala enquanto dois patinhos nadam pela direita e param afastados dos três', 'h:escuta/satisfeita b:falando/descoberta', 'os três patinhos', 'mostrar a chegada', 'mover', 'patinhos-novos'),
   L('Aponte só para os patinhos que acabaram de chegar.', 'conjunto', 'Aguardar sem realce nos dois grupos. **pausa de 3 s**', 'h:escuta/atencao b:repouso', 'tudo', 'identificar a mudança', 'nenhum', 'cena', 3),
   L('São esses dois aqui.', 'detalhe', 'Destacar a dupla e aproximá-la dos outros três sem sobreposição', 'h:apresentar/atencao', 'os três primeiros', 'conferir', 'mover', 'patinhos-novos'),
   L('Quantos patinhos tem na lagoa agora?', 'conjunto', 'Mostrar o grupo inteiro sem numerais. **pausa de 4 s**', 'h:escuta/curiosa', 'tudo', 'prever', 'nenhum', 'cena', 4),
   L('Aponte comigo!', 'detalhe', 'Um numeral por patinho na ordem da contagem da Helena', 'h:repouso', 'patinhos', 'conferir o total', 'contar', 'patinhos'),
   L('Quando chega alguém, a turma fica maior.', 'conjunto', 'Voltar ao conjunto com os cinco patinhos', 'h:apresentar/satisfeita b:comemorar', 'lagoa', 'nomear a ideia', 'nenhum', 'cena'),
   L('E se dois patinhos saírem da água?', 'conjunto', 'Manter os cinco na água enquanto a criança prevê a saída. **pausa de 3 s**', 'h:escuta/curiosa b:repouso', 'tudo', 'prever', 'nenhum', 'cena', 3),
  ],
  terminaEm='cinco patinhos na água, sem mostrar ainda quais vão sair'),
 'video-2-exemplo': dict(
  elenco=['helena', 'debinha-crianca'], cenario='lagoa-da-praca', figurino={'debinha-crianca': 'debinha-praca'},
  objetos=['patinho', 'ninho', 'pedra-do-lago', 'carrinho-de-pedras'],
  linhas=[
   L('Na lagoa da praça, a Debinha viu três patinhos.', 'conjunto', 'Retomar a lagoa e os três patinhos com a Debinha na margem', 'h:apresentar/curiosa b:repouso', 'lagoa', 'retomar', 'nenhum', 'cena'),
   L('Chegaram mais dois', 'conjunto', 'Mostrar novamente a chegada da dupla e o grupo de cinco', 'h:repouso', 'os três primeiros', 'retomar a mudança', 'mover', 'patinhos-novos'),
   L('Dois patinhos saíram da água', 'conjunto', 'Acompanhar dois patinhos da água até o ninho na margem direita', 'h:repouso', 'os três primeiros', 'mostrar a saída', 'mover', 'patinhos-que-saem'),
   L('Aponte para os dois que saíram.', 'conjunto', 'Aguardar com os dois no ninho e os outros três na água. **pausa de 3 s**', 'h:escuta/atencao', 'tudo', 'localizar a dupla', 'nenhum', 'cena', 3),
   L('Estão aqui no ninho!', 'detalhe', 'Aproximar o ninho depois da resposta', 'h:apresentar/satisfeita', 'ninho', 'conferir', 'nenhum', 'cena'),
   L('quantos patinhos ficaram na lagoa?', 'conjunto', 'Voltar ao conjunto sem números. **pausa de 4 s**', 'h:escuta/curiosa', 'tudo', 'prever', 'nenhum', 'cena', 4),
   L('Vamos contar só os que ficaram na água.', 'detalhe', 'Mostrar um numeral por patinho na água e deixar os do ninho fora da contagem', 'h:repouso', 'patinhos', 'conferir', 'contar', 'patinhos'),
   L('Quando alguém sai, a turma fica menor.', 'conjunto', 'Reunir no quadro os três na água e os dois no ninho', 'h:apresentar/satisfeita', 'lagoa', 'nomear a ideia', 'nenhum', 'cena'),
   L('Agora é a sua vez!', 'medio', 'Helena apresenta o jogo das pedras', 'h:apresentar/curiosa', 'lago', 'transferir', 'nenhum', 'cena'),
   L('Já tem quatro pedras no lago.', 'conjunto', 'Mostrar quatro pedras na água e revelar as duas no carrinho quando a Helena as nomear', 'h:repouso', 'lago', 'apresentar o caso', 'nenhum', 'cena'),
   L('quantas pedras vão ficar no lago?', 'conjunto', 'Manter duas pedras no carrinho e quatro no lago sem resolver a atividade. **pausa de 4 s**', 'h:escuta/curiosa', 'tudo', 'passar a vez', 'nenhum', 'lago-e-carrinho', 4),
  ],
  terminaEm='o lago com quatro pedras e o carrinho parado com duas: a criança decide quantas ficam'),

 # ───────────── Aula 3 · Como deixar os grupos iguais (Dedé)
 'video-3-ideia': dict(
  elenco=['helena', 'dede-crianca', 'debinha-crianca', 'zappy'], cenario='sala-tapete', figurino={'dede-crianca': 'dede-casa', 'debinha-crianca': 'debinha-casa'},
  objetos=['garagem-azul', 'garagem-amarela', 'carrinho-de-brinquedo', 'linha-de-par', 'analogia-danca-em-pares'],
  linhas=[
   L('Oi! Hoje o Dedé trouxe uma brincadeira com carrinhos.', 'medio', 'Helena cumprimenta de perto e apresenta o desafio', 'h:apresentar/curiosa', 'fundo', 'acolher', 'nenhum', 'cena'),
   L('Ele guardou os carrinhos em duas garagens.', 'conjunto', 'mostrar Dedé e duas garagens com quatro carrinhos à esquerda e dois à direita', 'h:apresentar/curiosa d:repouso', 'garagens', 'situar', 'nenhum', 'cena'),
   L('Qual garagem tem mais carrinhos?', 'conjunto', 'manter as garagens sem linhas nem pistas. **pausa de 3 s**', 'h:escuta/curiosa d:pensar', 'tudo', 'prever', 'nenhum', 'cena', 3),
   L('Um daqui, outro de lá.', 'detalhe', 'indicar um carro de cada garagem e ligar a primeira dupla', 'h:repouso', 'outros carros', 'formar um par', 'separar-juntar', 'pares'),
   L('Agora eu ligo mais um da azul', 'detalhe', 'ligar a segunda dupla mantendo visível o primeiro par', 'h:repouso', 'primeiro par', 'repetir', 'separar-juntar', 'pares'),
   L('Aponte para os carrinhos que ficaram sem par.', 'conjunto', 'aguardar o apontamento antes de destacar os dois carros. **pausa de 4 s**', 'h:escuta/atencao d:repouso', 'tudo', 'localizar', 'nenhum', 'cena', 4),
   L('São esses dois aqui!', 'detalhe', 'destacar só os dois carros sem par da azul e conservar as linhas das duplas', 'h:apresentar/satisfeita', 'pares', 'conferir', 'contorno', 'sem-par'),
   L('Até dá para formar pares com a nossa turma.', 'proximo', 'mostrar o Dedé e a Debinha unidos pela mesma linha dos pares de carrinhos', 'h:repouso d:comemorar b:comemorar', 'fundo', 'analogia', 'analogia', 'quadro-analogia'),
   L('E eu fiquei sem par!', 'proximo', 'o Zappy fala ao lado da dupla sem nenhuma linha ligada a ele', 'h:repouso z:falando/satisfeita', 'dupla', 'comparar', 'troca-estado', 'zappy'),
   L('como esses dois carrinhos da garagem azul.', 'conjunto', 'retomar a cena dos dois carros sem par na garagem azul', 'h:apresentar/curiosa d:repouso', 'garagens', 'retomar', 'nenhum', 'cena'),
   L('Será que dá pra deixar as duas garagens com o mesmo tanto de carrinhos?', 'conjunto', 'preservar os dois grupos originais durante a previsão. **pausa de 3 s**', 'h:escuta/curiosa d:repouso', 'tudo', 'prever', 'nenhum', 'cena', 3),
  ],
  terminaEm='os seis carrinhos nas garagens originais, com dois pares ligados'),
 'video-3-exemplo': dict(
  elenco=['helena', 'dede-crianca'], cenario='sala-tapete', figurino={'dede-crianca': 'dede-casa'},
  objetos=['garagem-azul', 'garagem-amarela', 'carrinho-de-brinquedo', 'seta-sai', 'seta-chega', 'linha-de-par', 'prato', 'morango'],
  linhas=[
   L('Olhe as garagens do Dedé.', 'conjunto', 'retomar as garagens com quatro e dois e reconstituir os dois pares', 'h:apresentar/curiosa d:repouso', 'garagens', 'retomar', 'nenhum', 'cena'),
   L('Eu quero o mesmo tanto nas duas garagens!', 'medio', 'aproximar o Dedé durante a fala dele', 'h:escuta/satisfeita d:falando/satisfeita', 'garagens', 'ouvir o desafio', 'nenhum', 'cena'),
   L('Será que vai dar certo?', 'conjunto', 'aguardar a previsão mantendo todos os carrinhos no lugar. **pausa de 4 s**', 'h:escuta/curiosa d:pensar', 'tudo', 'prever', 'nenhum', 'cena', 4),
   L('Acompanhe o carrinho vermelho.', 'detalhe', 'destacar o vermelho e seguir o trajeto da última vaga azul até a terceira amarela', 'h:repouso', 'cinco carros', 'transferir', 'mover', 'carrinho-vermelho'),
   L('Uma garagem perde um e a outra ganha um.', 'conjunto', 'indicar primeiro a vaga de saída e depois o carro na chegada', 'h:apresentar/atencao', 'garagens', 'relacionar', 'nenhum', 'cena'),
   L('Quantos carrinhos ficaram em cada garagem?', 'conjunto', 'aguardar com três carros de cada lado sem numerais. **pausa de 4 s**', 'h:escuta/atencao', 'tudo', 'contar', 'nenhum', 'cena', 4),
   L('Três na azul.', 'detalhe', 'mostrar o total de cada garagem conforme a fala', 'h:repouso', 'carros', 'conferir', 'contar', 'totais'),
   L('Um par. Dois pares. Três pares!', 'detalhe', 'ligar um carro de cada lado por vez até os três pares', 'h:repouso', 'garagens', 'validar', 'contar', 'pares'),
   L('Todos têm par.', 'conjunto', 'manter as três linhas e os seis carros no quadro', 'h:apresentar/satisfeita d:comemorar', 'pares', 'concluir', 'nenhum', 'cena'),
   L('Agora é a sua vez.', 'medio', 'voltar à Helena e apresentar o jogo dos pratos', 'h:apresentar/curiosa', 'fundo', 'transferir', 'nenhum', 'cena'),
   L('Um prato tem cinco morangos.', 'conjunto', 'mostrar cinco morangos no prato da esquerda e três no da direita como no jogo', 'h:repouso', 'pratos', 'apresentar o caso', 'nenhum', 'cena'),
   L('De qual prato você vai tirar um morango para passar para o outro?', 'conjunto', 'aguardar sem destacar o prato nem deslocar morangos. **pausa de 4 s**', 'h:escuta/curiosa', 'tudo', 'passar a vez', 'nenhum', 'pratos', 4),
  ],
  terminaEm='os dois pratos, cinco e três, sem nenhum morango mudar de lugar'),

 # ───────────── Aula 4 · A parte que recomeça (Debinha)
 'video-4-ideia': dict(
  elenco=['helena', 'debinha-crianca'], cenario='mesa-da-cozinha', figurino={'debinha-crianca': 'debinha-casa'},
  objetos=['fio-do-colar', 'conta-redonda', 'conta-quadrada', 'arco-de-grupo', 'notas-musicais'],
  linhas=[
   L('Oi! Vem ver o colar que a Debinha está fazendo!', 'medio', 'aproximar Helena no centro e abrir para a mesa da Debinha', 'h:apresentar/curiosa', 'fundo', 'acolher', 'nenhum', 'cena'),
   L('Ela escolheu pecinhas redondas e pecinhas quadradas.', 'conjunto', 'mostrar a Debinha e a bandeja de peças ao lado do fio', 'h:apresentar b:repouso', 'mesa', 'situar', 'nenhum', 'cena'),
   L('Olhe a ordem em que elas entram no fio.', 'superior', 'enquadrar o fio na bancada, da esquerda para a direita', 'h:repouso', 'fio', 'preparar', 'nenhum', 'cena'),
   L('Uma redonda, mais uma redonda e uma quadrada.', 'detalhe', 'encaixar as três primeiras contas em sincronia com a fala', 'h:repouso', 'fio', 'mostrar a ordem', 'aparecer', 'fio'),
   L('De novo. Redonda, redonda, quadrada.', 'detalhe', 'montar outro trio na mesma ordem', 'h:repouso', 'primeiro trio', 'repetir', 'aparecer', 'fio'),
   L('Que pedacinho do colar apareceu duas vezes?', 'detalhe', 'deixar as seis contas sem marcação. **pausa de 4 s**', 'h:escuta/curiosa', 'tudo', 'investigar', 'nenhum', 'fio', 4),
   L('Veja aqui. Duas redondas e uma quadrada.', 'detalhe', 'marcar o primeiro trio e em seguida o segundo com a mesma moldura', 'h:repouso', 'contas', 'comparar', 'contorno', 'trios'),
   L('A parte que recomeça é o pedacinho que volta sempre igual, na mesma ordem.', 'medio', 'mostrar Helena ao lado dos dois grupos iguais', 'h:apresentar/descoberta', 'trios', 'nomear a ideia', 'nenhum', 'cena'),
   L('É como o refrão de uma música.', 'proximo', 'mostrar Debinha com o mesmo conjunto de notas aparecendo duas vezes', 'h:repouso b:comemorar', 'fundo', 'analogia', 'analogia', 'quadro-analogia', None, 'corte'),
   L('A Debinha quer continuar o colar.', 'conjunto', 'voltar às seis contas com uma vaga neutra no final do fio', 'h:repouso b:pensar', 'fio', 'retomar', 'nenhum', 'cena'),
   L('Depois dessa última quadrada, qual pecinha vem agora?', 'detalhe', 'esperar sem sugerir a forma da próxima peça. **pausa de 4 s**', 'h:escuta/curiosa', 'tudo', 'prever', 'lugar-vazio', 'fio', 4),
   L('Uma redonda!', 'detalhe', 'encaixar a sétima conta e comparar com o começo do primeiro trio', 'h:repouso', 'fio', 'explicar', 'aparecer', 'fio'),
   L('Agora passe o dedo no ar, da primeira redonda até a primeira quadrada.', 'detalhe', 'manter o colar sem molduras até o fim da espera e depois destacar o primeiro trio. **pausa de 4 s**', 'h:escuta', 'tudo', 'delimitar o grupo', 'nenhum', 'fio', 4),
  ],
  terminaEm='o colar com a primeira sequência destacada e a sétima conta no fio'),
 'video-4-exemplo': dict(
  elenco=['helena', 'debinha-crianca'], cenario='mesa-da-cozinha', figurino={'debinha-crianca': 'debinha-casa'},
  objetos=['figura-palma', 'figura-toque', 'lugar-tracejado'],
  linhas=[
   L('Olhe o colar da Debinha.', 'conjunto', 'retomar o colar com dois trios inteiros, sem depender da parte anterior', 'h:apresentar/curiosa b:repouso', 'mesa', 'retomar', 'nenhum', 'cena'),
   L('Duas redondas e uma quadrada.', 'detalhe', 'envolver o primeiro trio e depois o outro', 'h:repouso', 'contas', 'recuperar a regra', 'contorno', 'trios'),
   L('Será que dá para repetir um pedacinho assim, só com as mãos?', 'medio', 'aproximar Helena, depois cortar para a Debinha', 'h:apresentar/curiosa', 'fundo', 'transferir', 'nenhum', 'cena'),
   L('Eu inventei um ritmo com o corpo!', 'proximo', 'dar a palavra à Debinha com a própria voz e a boca sincronizada', 'h:escuta b:falando/satisfeita', 'mesa', 'convidar', 'nenhum', 'cena'),
   L('Primeiro, ela bate uma palma.', 'medio', 'mostrar o encontro das mãos da Debinha e ouvir a palma no contato', 'b:palma h:repouso', 'mesa', 'demonstrar', 'nenhum', 'cena'),
   L('Depois, dá um toque leve na mesa.', 'detalhe', 'aproximar a mão descendo até o tampo e ouvir o toque', 'h:repouso', 'mesa', 'demonstrar', 'mover', 'mao'),
   L('Se você estiver longe de uma mesa, pode tocar de leve na perna.', 'medio', 'voltar à Helena para oferecer a alternativa', 'h:apresentar', 'fundo', 'incluir', 'nenhum', 'cena'),
   L('Bata uma palma.', 'medio', 'mostrar a palma e aguardar a criança imitar. **pausa de 3 s**', 'h:escuta', 'tudo', 'experimentar', 'nenhum', 'palma', 3),
   L('Agora dê um toque bem leve.', 'detalhe', 'mostrar o toque e dar tempo para repetir. **pausa de 3 s**', 'h:escuta', 'tudo', 'experimentar', 'nenhum', 'mesa', 3),
   L('Falar e fazer junto ajuda a sentir o pedacinho que volta.', 'medio', 'voltar à professora e preparar a fila', 'h:apresentar', 'fundo', 'orientar', 'nenhum', 'cena'),
   L('Palma. Toque na mesa. Palma. Toque na mesa.', 'detalhe', 'montar a fila com uma carta e um som por gesto', 'h:repouso', 'cartas anteriores', 'marcar o ritmo', 'aparecer', 'fila-de-gestos'),
   L('E agora, qual é o próximo gesto?', 'detalhe', 'mostrar os quatro gestos e a quinta carta com interrogação até o fim. **pausa de 4 s**', 'h:escuta/curiosa', 'tudo', 'passar a vez', 'lugar-vazio', 'fila-de-gestos', 4),
   L('Agora é a sua vez!', 'medio', 'Helena em plano médio ao lado das cinco cartas com a última em aberto', 'h:apresentar/satisfeita', 'desafio', 'convidar', 'nenhum', 'cena'),
  ],
  terminaEm='a fila palma, toque, palma, toque e a interrogação no quinto lugar, com a Helena em plano médio ao lado do desafio'),

 # ───────────── Aula 5 · A forma continua quando gira (Dedé)
 'video-5-ideia': dict(
  elenco=['helena', 'dede-crianca'], cenario='mesa-da-cozinha', figurino={'dede-crianca': 'dede-casa'},
  objetos=['quadrado-com-estrela', 'numeral-grande', 'ponto-de-canto', 'dedo-guia', 'caderno', 'carretel'],
  linhas=[
   L('Oi! Vem ver o que o Dedé está fazendo!', 'medio', 'Helena acena de perto e convida para a oficina', 'h:apresentar/curiosa', 'fundo', 'acompanhar a ideia', 'nenhum', 'cena'),
   L('Eu vou fazer uma pipa!', 'proximo', 'Dedé fala com a própria voz, com o papel e o carretel na mesa', 'd:falando/satisfeita h:escuta', 'fundo', 'acompanhar a ideia', 'nenhum', 'cena'),
   L('Ele recortou um quadrado de papel', 'conjunto', 'abrir a cena para a mesa de trabalho e mostrar a estrela no papel', 'h:apresentar d:repouso', 'fundo', 'acompanhar a ideia', 'nenhum', 'cena'),
   L('Consegue achar a estrela? Aponte para ela.', 'detalhe', 'esperar com o quadrado inteiro à vista. **pausa de 3 s**', 'h:escuta/curiosa', 'tudo', 'participar', 'nenhum', 'cena', 3),
   L('Aqui, pertinho deste cantinho!', 'detalhe', 'destacar a estrela junto ao canto inferior direito', 'h:repouso', 'fundo', 'acompanhar a ideia', 'nenhum', 'cena'),
   L('Este pedacinho reto', 'detalhe', 'acompanhar o dedo de uma ponta à outra no lado de cima', 'h:repouso', 'fundo', 'acompanhar a ideia', 'nenhum', 'cena'),
   L('Quantos lados tem o quadrado?', 'superior', 'deixar o contorno sem números enquanto a criança conta. **pausa de 4 s**', 'h:escuta/curiosa', 'tudo', 'participar', 'nenhum', 'cena', 4),
   L('Comece lá em cima e siga o meu dedo.', 'detalhe', 'percorrer o contorno e numerar os lados em sentido horário na voz da Helena', 'h:repouso', 'fundo', 'acompanhar a ideia', 'nenhum', 'cena'),
   L('Onde dois lados se encontram, tem um canto.', 'detalhe', 'marcar um encontro e depois os quatro cantos', 'h:repouso', 'fundo', 'acompanhar a ideia', 'nenhum', 'cena'),
   L('Cada um é igualzinho ao canto de uma folha de caderno.', 'comparacao', 'comparar o canto do papel com o do caderno', 'h:repouso', 'fundo', 'acompanhar a ideia', 'nenhum', 'cena'),
   L('a gente conta os lados e os cantos, passando o dedo.', 'medio', 'Helena apresenta o papel com os lados e os cantos marcados', 'h:apresentar/satisfeita', 'fundo', 'acompanhar a ideia', 'nenhum', 'cena'),
   L('Agora desenhe esse quadrado no ar. Comece lá em cima.', 'detalhe', 'esperar o gesto com o quadrado inteiro e a estrela visíveis. **pausa de 4 s**', 'h:escuta/curiosa', 'tudo', 'participar', 'nenhum', 'cena', 4),
  ],
  terminaEm='o quadrado com a estrela no canto, antes de girar'),
 'video-5-exemplo': dict(
  elenco=['helena', 'dede-crianca', 'zappy'], cenario='mesa-da-cozinha', figurino={'dede-crianca': 'dede-casa'},
  objetos=['quadrado-com-estrela', 'numeral-grande', 'ponto-de-canto', 'dedo-guia', 'pipa', 'triangulo-do-jogo'],
  linhas=[
   L('Para fazer uma pipa, o Dedé recortou um quadrado de papel.', 'conjunto', 'reapresentar Dedé e o quadrado na mesa da oficina', 'h:apresentar d:repouso', 'fundo', 'acompanhar a ideia', 'nenhum', 'cena'),
   L('Veja a estrela perto do canto.', 'detalhe', 'realçar a estrela no papel antes de girar', 'h:repouso', 'fundo', 'acompanhar a ideia', 'nenhum', 'cena'),
   L('enquanto o Dedé gira o papel.', 'detalhe', 'girar o papel e a estrela juntos até o canto ficar embaixo', 'h:repouso', 'fundo', 'acompanhar a ideia', 'nenhum', 'cena'),
   L('Olha, virou outra forma!', 'conjunto', 'Zappy fala ao lado da figura já girada', 'h:escuta/curiosa z:falando/descoberta', 'fundo', 'acompanhar a ideia', 'nenhum', 'cena'),
   L('Será, Zappy? O que você acha?', 'medio', 'Helena olha para a criança e espera o palpite ao lado do papel. **pausa de 4 s**', 'h:escuta/duvida', 'tudo', 'participar', 'nenhum', 'cena', 4),
   L('Siga a beirada comigo.', 'detalhe', 'acompanhar cada número com o dedo no lado correspondente do quadrado girado', 'h:repouso', 'fundo', 'acompanhar a ideia', 'nenhum', 'cena'),
   L('E os quatro cantos continuam iguais.', 'detalhe', 'mostrar os mesmos quatro cantos', 'h:repouso', 'fundo', 'acompanhar a ideia', 'nenhum', 'cena'),
   L('Olhe como era antes e como ficou depois.', 'comparacao', 'comparar o mesmo quadrado em duas posições com a estrela no mesmo canto do papel', 'h:repouso', 'fundo', 'acompanhar a ideia', 'nenhum', 'cena'),
   L('A ponta mudou de lugar, mas a forma continua a mesma.', 'comparacao', 'manter as duas figuras do mesmo tamanho até a conclusão', 'h:repouso', 'fundo', 'acompanhar a ideia', 'nenhum', 'cena'),
   L('Olha a pipa do Dedé voando!', 'conjunto', 'mostrar a pipa pronta no céu, com a estrela e a rabiola', 'd:comemorar h:repouso', 'fundo', 'acompanhar a ideia', 'nenhum', 'cena'),
   L('Você encontra a estrela na pipa?', 'detalhe', 'segurar a pipa inteira para localizar a estrela. **pausa de 3 s**', 'h:escuta/curiosa', 'tudo', 'participar', 'nenhum', 'cena', 3),
   L('Lá está ela, perto da ponta de baixo!', 'detalhe', 'realçar a estrela depois da espera', 'h:repouso', 'fundo', 'acompanhar a ideia', 'nenhum', 'cena'),
   L('Vamos experimentar com outra figura?', 'medio', 'voltar à Helena para mudar de figura', 'h:apresentar', 'fundo', 'acompanhar a ideia', 'nenhum', 'cena'),
   L('Olhe este triângulo.', 'detalhe', 'mostrar o triângulo do jogo na posição original', 'h:repouso', 'fundo', 'acompanhar a ideia', 'nenhum', 'cena'),
   L('Quantos lados ele tem?', 'detalhe', 'esperar sem marcar os lados nem mostrar a resposta. **pausa de 4 s**', 'h:escuta/curiosa', 'tudo', 'participar', 'nenhum', 'cena', 4),
   L('Agora é a sua vez!', 'medio', 'Helena ao lado do triângulo convida a contar e reconhecer as figuras giradas', 'h:apresentar/satisfeita', 'fundo', 'acompanhar a ideia', 'nenhum', 'cena'),
  ],
  terminaEm='Helena em plano médio ao lado do triângulo sem marcações'),

 # ───────────── Aula 6 · Do começo até o destino (Debinha)
 'video-6-ideia': dict(
  elenco=['helena', 'debinha-crianca', 'zappy'], cenario='tabuleiro-de-trilha', figurino={'debinha-crianca': 'debinha-casa'},
  objetos=['tabuleiro-de-trilha', 'bandeira-do-comeco', 'pino', 'dado', 'numeral-grande', 'arco-de-pulo'],
  linhas=[
   L('Oi! Hoje a Debinha escolheu um jogo de trilha!', 'proximo', 'Helena acena de perto; na palavra trilha a cena abre com a Debinha à mesa do jogo.', 'h:apresentar/satisfeita b:repouso', 'fundo', 'situar', 'nenhum', 'cena'),
   L('Este é o pino dela.', 'superior', 'Vista de cima: oito casas grandes, cada uma com um desenho. O pino rosa está na casa da bandeira laranja.', 'h:repouso', 'trilha', 'apresentar o caso', 'aparecer', 'pino', None, 'corte'),
   L('Ele está na casa do começo, do lado da bandeira.', 'detalhe', 'Aproximar da casa do começo e da bandeira.', 'h:repouso', 'trilha', 'reconhecer o começo', 'contorno', 'casa-do-comeco'),
   L('A Debinha jogou o dado, e saiu três!', 'conjunto', 'A Debinha joga o dado, que quica na mesa e para com três pintas. Ela comemora.', 'b:comemorar/descoberta h:repouso', 'mesa', 'apresentar o caso', 'mover', 'dado'),
   L('Em que casa ele vai parar? Aponte para ela.', 'superior', 'O pino parado na bandeira, com o dado à vista e nenhuma casa em destaque. **pausa de 4 s**', 'h:escuta/curiosa', 'tudo', 'prever', 'nenhum', 'trilha', 4),
   L('Posso contar a casa do começo?', 'medio', 'O Zappy fala ao lado do tabuleiro.', 'h:escuta/curiosa z:falando/curiosa', 'trilha e pino', 'pergunta curta do Zappy', 'aparecer', 'zappy'),
   L('Boa pergunta, Zappy!', 'medio', 'Helena responde ao Zappy ao lado do tabuleiro.', 'h:apresentar/satisfeita', 'trilha e pino', 'acolher a pergunta', 'nenhum', 'cena'),
   L('a casa onde o pino está não conta', 'detalhe', 'A casa da bandeira ganha contorno tracejado e continua sem número.', 'h:repouso', 'trilha', 'nomear a ideia', 'contorno', 'casa-do-comeco'),
   L('Cada pulo para a casa vizinha é um passo.', 'detalhe', 'Um arco tracejado liga a bandeira à casa vizinha, sem o pino sair.', 'h:repouso', 'pino', 'nomear a ideia', 'trajeto', 'primeiro-pulo'),
   L('Vamos contar: um, dois, três.', 'superior', 'O pino dá um pulo em arco a cada número; a casa de chegada ganha o numeral quando ele pousa.', 'h:repouso', 'casas já pisadas', 'contar os passos', 'trajeto', 'pino'),
   L('O pino parou na casa do cogumelo.', 'detalhe', 'O pino no cogumelo, com os três arcos e números visíveis.', 'h:repouso', 'trajeto', 'mostrar o resultado', 'contorno', 'casa-de-chegada'),
   L('o pino é o seu dedo!', 'medio', 'Helena faz os dedos andarem no ar, atrás da trilha limpa, com o pino de volta na bandeira.', 'h:apontar-e/satisfeita', 'trilha', 'passar a vez', 'nenhum', 'trilha'),
   L('Pule três casas e conte cada pulo.', 'superior', 'A trilha inteira, sem arcos nem números. A mão espera na casa da bandeira, no lugar do pino, e só pula depois da pausa. **pausa de 5 s**', 'h:escuta/curiosa', 'tudo', 'participar', 'nenhum', 'trilha', 5),
  ],
  terminaEm='Debinha e Helena com o jogo de trilha, e a ideia de trocar as casas por pedras'),
 'video-6-exemplo': dict(
  elenco=['helena', 'debinha-crianca'], cenario='rio-de-pedras', figurino={'debinha-crianca': 'debinha-jardim'},
  objetos=['tabuleiro-de-trilha', 'pedra-do-rio', 'bandeira-do-comeco', 'placa-de-pezinhos', 'arco-de-pulo', 'numeral-grande'],
  linhas=[
   L('No jogo de trilha, o pino andou de casa em casa.', 'medio', 'Helena retoma o tabuleiro para quem volta em outro dia.', 'h:apresentar/satisfeita', 'fundo', 'retomar', 'nenhum', 'cena'),
   L('Agora quem vai pular é a Debinha!', 'conjunto', 'O rio raso do jogo: seis pedras em fila, a Debinha dá um pulinho na primeira e a bandeira laranja está ao lado.', 'h:repouso b:comemorar', 'pedras', 'situar', 'aparecer', 'fila-de-pedras', None, 'corte'),
   L('na pedra do começo, do lado da bandeira', 'detalhe', 'Aproximar da pedra do começo e da bandeira, a mesma do tabuleiro.', 'h:repouso', 'pedras', 'reconhecer o começo', 'contorno', 'pedra-do-comeco'),
   L('cada pezinho é um pulo', 'detalhe', 'A placa do jogo, com a seta e três pezinhos que se acendem um de cada vez.', 'h:repouso', 'pedras', 'ler a placa pela imagem', 'contar', 'placa'),
   L('Três pezinhos! Vou dar três pulos!', 'proximo', 'A Debinha fala de perto, com a própria voz.', 'h:escuta/curiosa b:falando/descoberta', 'fundo', 'ligar a placa aos pulos', 'nenhum', 'debinha-crianca'),
   L('Em que pedra ela vai contar o um? Aponte para ela.', 'conjunto', 'A Debinha parada na pedra do começo, sem destaque em nenhuma pedra. **pausa de 4 s**', 'h:escuta/curiosa', 'tudo', 'prever', 'nenhum', 'fila-de-pedras', 4),
   L('É nesta aqui, depois do primeiro pulo!', 'detalhe', 'A pedra vizinha ganha contorno; a Debinha continua na do começo.', 'h:repouso', 'pedras', 'desfazer o engano', 'contorno', 'primeira-pedra'),
   L('Conte com a Debinha: um, dois, três.', 'conjunto', 'Um pulo a cada número. Cada pulo deixa um arco com o seu numeral.', 'h:repouso', 'pedras', 'contar os pulos', 'trajeto', 'debinha-crianca'),
   L('Três pulos, e ela chegou!', 'conjunto', 'A Debinha na quarta pedra, que fica dourada, com os três arcos visíveis.', 'h:repouso b:comemorar', 'trajeto', 'mostrar o resultado', 'nenhum', 'fila-de-pedras'),
   L('dar um pulo para a pedra vizinha', 'detalhe', 'Aproximar de um arco entre duas pedras vizinhas.', 'h:repouso', 'pedras', 'ligar espaço e pulo', 'trajeto', 'um-espaco'),
   L('a placa mudou', 'conjunto', 'A Debinha de volta no começo, sem arcos, e a placa com dois pezinhos.', 'h:repouso', 'pedras', 'apresentar o desafio', 'troca-estado', 'placa'),
   L('Até onde ela chega? Mostre com o dedo.', 'conjunto', 'O começo do Faça você inteiro, sem marcar a chegada. **pausa de 4 s**', 'h:escuta/curiosa', 'tudo', 'passar a vez', 'nenhum', 'fila-de-pedras', 4),
   L('Agora é a sua vez!', 'medio', 'Helena em plano médio ao lado da placa e das pedras, com a Debinha no começo', 'h:apresentar/satisfeita', 'desafio', 'convidar', 'nenhum', 'cena'),
  ],
  terminaEm='Helena em plano médio ao lado do desafio: a Debinha na pedra do começo, a placa com dois pezinhos e nenhuma pedra marcada'),

 # ───────────── Aula 7 · Peças que formam outra figura (Dedé)
 'video-7-ideia': dict(
  elenco=['helena', 'dede-crianca', 'zappy'], cenario='quarto-do-dede', figurino={'dede-crianca': 'dede-casa'},
  objetos=['lua', 'foguete', 'estrelas', 'contorno-tracejado'],
  linhas=[
   L('Oi! Vem espiar o quarto do Dedé!', 'medio', 'Helena acena de perto no quarto', 'h:apresentar/curiosa', 'fundo', 'acompanhar a ideia', 'nenhum', 'cena'),
   L('Ele está montando um tapete espacial!', 'conjunto', 'mostrar o Dedé e o tema espacial do quarto', 'h:apresentar d:repouso', 'fundo', 'acompanhar a ideia', 'nenhum', 'cena'),
   L('Tá vendo essa linha tracejada no chão?', 'superior', 'mostrar o chão entre as duas peças e o espaço tracejado vazio', 'h:repouso', 'fundo', 'acompanhar a ideia', 'nenhum', 'cena'),
   L('Primeiro vem a peça da lua.', 'superior', 'deslizar a lua e depois o foguete deixando um vão', 'h:repouso', 'fundo', 'acompanhar a ideia', 'nenhum', 'cena'),
   L('Onde é que ainda dá pra ver o chão? Aponte com o dedo.', 'superior', 'esperar com o vão aberto e sem pistas. **pausa de 4 s**', 'h:escuta/curiosa', 'tudo', 'participar', 'nenhum', 'cena', 4),
   L('Bem aqui, entre as duas peças!', 'detalhe', 'destacar o chão no vão e deslizar a peça do foguete até fechar', 'h:repouso', 'fundo', 'acompanhar a ideia', 'nenhum', 'cena'),
   L('E se uma peça ficar em cima da outra?', 'conjunto', 'Zappy pergunta com a própria voz ao lado do tapete', 'h:escuta/curiosa z:falando/curiosa', 'fundo', 'acompanhar a ideia', 'nenhum', 'cena'),
   L('Vamos testar, Zappy?', 'superior', 'passar o foguete por cima da peça da lua deixando o chão à direita à vista', 'h:repouso', 'fundo', 'acompanhar a ideia', 'nenhum', 'cena'),
   L('E agora, onde apareceu o chão?', 'superior', 'esperar com as peças sobrepostas. **pausa de 3 s**', 'h:escuta/curiosa', 'tudo', 'participar', 'nenhum', 'cena', 3),
   L('Ali, na beiradinha!', 'detalhe', 'realçar a borda descoberta e devolver o foguete até encostar', 'h:repouso', 'fundo', 'acompanhar a ideia', 'nenhum', 'cena'),
   L('Nenhum buraco e nenhuma peça em cima da outra.', 'medio', 'Helena apresenta o tapete coberto', 'h:apresentar/satisfeita', 'fundo', 'acompanhar a ideia', 'nenhum', 'cena'),
   L('Olhe a peça das estrelas. Ela está em pé ou deitada?', 'medio', 'mostrar a peça de estrelas separada do tapete. **pausa de 3 s**', 'h:escuta/curiosa', 'tudo', 'participar', 'nenhum', 'cena', 3),
  ],
  terminaEm='o tapete montado e a faixa de estrelas à parte'),
 'video-7-exemplo': dict(
  elenco=['helena', 'dede-crianca'], cenario='quarto-do-dede', figurino={'dede-crianca': 'dede-casa'},
  objetos=['lua', 'foguete', 'estrelas', 'contorno-tracejado', 'grade-do-jogo', 'peca-dupla'],
  linhas=[
   L('O Dedé fez um tapete espacial com a lua e o foguete.', 'conjunto', 'retomar o quarto do Dedé e o tapete já montado', 'h:apresentar d:repouso', 'fundo', 'acompanhar a ideia', 'nenhum', 'cena'),
   L('Olhe o espaço novo, aqui do lado.', 'superior', 'destacar a faixa estreita tracejada ao lado do tapete', 'h:repouso', 'fundo', 'acompanhar a ideia', 'nenhum', 'cena'),
   L('A peça das estrelas está deitada.', 'superior', 'levar a peça horizontal até o topo do espaço novo', 'h:repouso', 'fundo', 'acompanhar a ideia', 'nenhum', 'cena'),
   L('Será que ela cabe assim?', 'superior', 'esperar com a peça deitada e a sobra visível. **pausa de 3 s**', 'h:escuta/curiosa', 'tudo', 'participar', 'nenhum', 'cena', 3),
   L('Ih, não coube!', 'proximo', 'Dedé fala com a voz dele ao lado do tapete', 'h:escuta d:falando/duvida', 'fundo', 'acompanhar a ideia', 'nenhum', 'cena'),
   L('Sobrou um pedaço pra fora', 'detalhe', 'destacar primeiro a sobra e depois o vão embaixo', 'h:repouso', 'fundo', 'acompanhar a ideia', 'nenhum', 'cena'),
   L('Como você viraria essa peça? Mostre com as mãos.', 'superior', 'esperar o gesto antes do giro. **pausa de 4 s**', 'h:escuta/curiosa', 'tudo', 'participar', 'nenhum', 'cena', 4),
   L('Vamos girar a peça das estrelas e tentar de novo.', 'superior', 'afastar a peça, girar um quarto de volta e encaixar na faixa', 'h:repouso', 'fundo', 'acompanhar a ideia', 'nenhum', 'cena'),
   L('Encaixou!', 'detalhe', 'conferir a faixa coberta de alto a baixo', 'h:repouso', 'fundo', 'acompanhar a ideia', 'nenhum', 'cena'),
   L('Vamos brincar de encaixar também?', 'medio', 'voltar à Helena para o convite', 'h:apresentar/curiosa', 'fundo', 'acompanhar a ideia', 'nenhum', 'cena'),
   L('Aqui tem um quadrado tracejado e duas peças.', 'superior', 'mostrar a grade de cinco por quatro e as duas peças em pé na bandeja', 'h:repouso', 'fundo', 'acompanhar a ideia', 'nenhum', 'cena'),
   L('Como você cobriria o quadrado sem deixar buraco?', 'superior', 'deixar o quadrado vazio e as peças na bandeja. **pausa de 4 s**', 'h:escuta/curiosa', 'tudo', 'participar', 'nenhum', 'cena', 4),
   L('Agora é a sua vez!', 'medio', 'Helena convida ao lado do desafio aberto e apresenta depois o retângulo com as três peças deitadas', 'h:apresentar/satisfeita', 'fundo', 'acompanhar a ideia', 'nenhum', 'cena'),
  ],
  terminaEm='Helena ao lado do retângulo vazio e das três peças na bandeja'),

 # ───────────── Aula 8 · Comparar com o mesmo começo (Debinha, com o Dedé)
 'video-8-ideia': dict(
  elenco=['helena', 'debinha-crianca', 'dede-crianca'], cenario='mesa-da-cozinha', figurino={'debinha-crianca': 'debinha-casa', 'dede-crianca': 'dede-casa'},
  objetos=['cobrinha-rosa', 'cobrinha-azul', 'linha-de-partida', 'analogia-largada'],
  linhas=[
   L('Oi! Vamos brincar com massinha?', 'medio', 'Helena acena perto da câmera e apresenta a brincadeira', 'h:apresentar/curiosa', 'fundo', 'acompanhar a ideia', 'nenhum', 'cena'),
   L('A Debinha fez uma cobrinha rosa.', 'conjunto', 'mostrar cada criança com a massinha da sua cor', 'h:apresentar b:repouso d:repouso', 'fundo', 'acompanhar a ideia', 'nenhum', 'cena'),
   L('A minha é a mais comprida!', 'proximo', 'Debinha dá o palpite com a própria voz ao lado da rosa', 'h:escuta b:falando/satisfeita', 'fundo', 'acompanhar a ideia', 'nenhum', 'cena'),
   L('Olhe as duas cobrinhas.', 'superior', 'vista de cima com a rosa adiantada e a azul abaixo', 'h:repouso', 'fundo', 'acompanhar a ideia', 'nenhum', 'cena'),
   L('Qual parece mais comprida?', 'superior', 'manter os dois começos visíveis sem marcas. **pausa de 3 s**', 'h:escuta/curiosa', 'tudo', 'participar', 'nenhum', 'cena', 3),
   L('A cabeça da rosa está lá na frente!', 'detalhe', 'mostrar a cabeça rosa e voltar aos dois rabinhos', 'h:repouso', 'fundo', 'acompanhar a ideia', 'nenhum', 'cena'),
   L('Os dois começam no mesmo lugar?', 'comparacao', 'esperar com os começos separados. **pausa de 3 s**', 'h:escuta/curiosa', 'tudo', 'participar', 'nenhum', 'cena', 3),
   L('O rabinho da rosa já começa bem mais à frente.', 'comparacao', 'marcar os dois começos com guias diferentes', 'h:repouso', 'fundo', 'acompanhar a ideia', 'nenhum', 'cena'),
   L('Já pensou se, numa corrida,', 'conjunto', 'mostrar a Debinha na frente e o Dedé na linha de partida', 'h:repouso b:repouso d:repouso', 'fundo', 'acompanhar a ideia', 'nenhum', 'cena'),
   L('Pra ser justo, os dois saem da mesma linha.', 'conjunto', 'Debinha volta até a linha comum, junto ao Dedé', 'h:repouso', 'fundo', 'acompanhar a ideia', 'nenhum', 'cena'),
   L('Vamos fazer assim com as cobrinhas?', 'superior', 'mostrar de novo as duas cobrinhas e a linha com a bandeirinha', 'h:repouso', 'fundo', 'acompanhar a ideia', 'nenhum', 'cena'),
   L('Deslize a azul até a linha.', 'superior', 'mover primeiro a azul, depois a rosa, sem mudar o comprimento', 'h:repouso', 'fundo', 'acompanhar a ideia', 'nenhum', 'cena'),
   L('E agora, qual cabeça vai mais longe? Aponte pra ela.', 'superior', 'esperar com os rabinhos na partida. Só após a pausa, destacar a cabeça azul e voltar à Helena com as duas alinhadas. **pausa de 4 s**', 'h:escuta/curiosa', 'tudo', 'participar', 'nenhum', 'cena', 4),
  ],
  terminaEm='as cobrinhas alinhadas junto da Helena'),
 'video-8-exemplo': dict(
  elenco=['helena', 'debinha-crianca', 'dede-crianca'], cenario='mesa-da-cozinha', figurino={'debinha-crianca': 'debinha-casa', 'dede-crianca': 'dede-casa'},
  objetos=['cobrinha-rosa', 'cobrinha-azul', 'linha-de-partida', 'fita-do-jogo', 'bloco-de-montar', 'numeral-grande'],
  linhas=[
   L('Olhe as cobrinhas de massinha da Debinha e do Dedé!', 'conjunto', 'retomar as duas cores e a brincadeira na mesa', 'h:apresentar b:repouso d:repouso', 'fundo', 'acompanhar a ideia', 'nenhum', 'cena'),
   L('As duas começam na mesma linha.', 'superior', 'mostrar as cobrinhas alinhadas, sem blocos', 'h:repouso', 'fundo', 'acompanhar a ideia', 'nenhum', 'cena'),
   L('Eu trouxe blocos pra medir!', 'proximo', 'Dedé fala junto dos blocos amarelos', 'd:falando/descoberta h:escuta', 'fundo', 'acompanhar a ideia', 'nenhum', 'cena'),
   L('Os blocos são todos do mesmo tamanho.', 'superior', 'mostrar blocos iguais lado a lado', 'h:repouso', 'fundo', 'acompanhar a ideia', 'nenhum', 'cena'),
   L('Comece no rabinho da rosa.', 'superior', 'marcar o começo e encostar os três blocos sem vão', 'h:repouso', 'fundo', 'acompanhar a ideia', 'nenhum', 'cena'),
   L('Um. Dois. Três!', 'detalhe', 'numerar os três blocos no ritmo da voz', 'h:repouso', 'fundo', 'acompanhar a ideia', 'nenhum', 'cena'),
   L('Agora vamos medir a azul do mesmo jeito.', 'superior', 'entrar com quatro blocos sem números sob a azul', 'h:repouso', 'fundo', 'acompanhar a ideia', 'nenhum', 'cena'),
   L('Quantos blocos você contou?', 'superior', 'esperar a contagem da criança. **pausa de 4 s**', 'h:escuta/curiosa', 'tudo', 'participar', 'nenhum', 'cena', 4),
   L('Um. Dois. Três. Quatro!', 'detalhe', 'marcar os quatro blocos um por vez com a voz', 'h:repouso', 'fundo', 'acompanhar a ideia', 'nenhum', 'cena'),
   L('Olhe onde a rosa termina.', 'comparacao', 'traçar a guia no fim do terceiro bloco das duas fileiras', 'h:repouso', 'fundo', 'acompanhar a ideia', 'nenhum', 'cena'),
   L('Quantos blocos da azul passam dessa linha?', 'comparacao', 'deixar a criança observar a diferença sem realce. **pausa de 4 s**', 'h:escuta/curiosa', 'tudo', 'participar', 'nenhum', 'cena', 4),
   L('Só um!', 'detalhe', 'destacar o único bloco que passou da linha', 'h:repouso', 'fundo', 'acompanhar a ideia', 'nenhum', 'cena'),
   L('Blocos iguais, um do lado do outro, sem espaço.', 'comparacao', 'mostrar as duas medidas inteiras com a mesma escala', 'h:repouso', 'fundo', 'acompanhar a ideia', 'nenhum', 'cena'),
   L('Vamos experimentar com fitas?', 'medio', 'Helena convida a transferir a comparação para as fitas', 'h:apresentar/curiosa', 'fundo', 'acompanhar a ideia', 'nenhum', 'cena'),
   L('A verde e a rosa começam em lugares diferentes.', 'superior', 'mostrar o primeiro par na posição inicial do jogo', 'h:repouso', 'fundo', 'acompanhar a ideia', 'nenhum', 'cena'),
   L('O que você faria primeiro pra comparar as duas?', 'superior', 'esperar antes de alinhar sem mover nenhuma fita. **pausa de 4 s**', 'h:escuta/curiosa', 'tudo', 'participar', 'nenhum', 'cena', 4),
   L('Agora é a sua vez!', 'medio', 'Helena convida ao lado das fitas desalinhadas e depois apresenta o outro par com os trilhos vazios e os blocos', 'h:apresentar/satisfeita', 'fundo', 'acompanhar a ideia', 'nenhum', 'cena'),
  ],
  terminaEm='Helena ao lado do segundo par de fitas e dos blocos na bandeja'),

 # ───────────── Aula 9 · Antes, depois e o que se repete no dia (Dedé)
 'video-9-ideia': dict(
  elenco=['helena', 'dede-crianca', 'zappy'], cenario='pia-do-banheiro', figurino={'dede-crianca': 'dede-casa'},
  objetos=['sabao', 'torneira', 'toalha', 'quadro-de-sequencia', 'lanche'],
  linhas=[
   L('Oi! Chegou a hora do lanche!', 'medio', 'Helena acena de perto ao lado do lanche', 'h:apresentar/curiosa', 'fundo', 'acompanhar a ideia', 'nenhum', 'cena'),
   L('Antes de comer, o Dedé vai lavar as mãos.', 'conjunto', 'mostrar Dedé diante da pia com o sabão e a toalha', 'h:apresentar d:repouso', 'fundo', 'acompanhar a ideia', 'nenhum', 'cena'),
   L('E se a gente usar a toalha primeiro e a água depois?', 'proximo', 'Zappy fala ao lado das figuras da toalha e da água, nessa ordem', 'z:falando/curiosa h:escuta', 'fundo', 'acompanhar a ideia', 'nenhum', 'cena'),
   L('Como é que as mãos vão ficar no fim? Secas ou molhadas?', 'comparacao', 'esperar com a toalha antes da água e o resultado escondido. **pausa de 3 s**', 'h:escuta/curiosa', 'tudo', 'participar', 'nenhum', 'cena', 3),
   L('Molhadas, Zappy!', 'detalhe', 'mostrar as gotas caindo das mãos', 'h:repouso', 'fundo', 'acompanhar a ideia', 'nenhum', 'cena'),
   L('Algumas coisas têm uma ordem certa', 'medio', 'Helena apresenta três lugares em fila', 'h:apresentar', 'fundo', 'acompanhar a ideia', 'nenhum', 'cena'),
   L('Vamos acompanhar o Dedé?', 'conjunto', 'retomar a pia do Dedé', 'h:repouso d:repouso', 'fundo', 'acompanhar a ideia', 'nenhum', 'cena'),
   L('Ele molha as mãos.', 'detalhe', 'animar a água e depois as mãos com sabão e bolhas', 'h:repouso', 'fundo', 'acompanhar a ideia', 'nenhum', 'cena'),
   L('Pra tirar a espuma, ele usa a água ou a toalha?', 'comparacao', 'esperar com as duas opções ao lado da espuma. **pausa de 4 s**', 'h:escuta/curiosa', 'tudo', 'participar', 'nenhum', 'cena', 4),
   L('A água! Ele enxágua as mãos', 'detalhe', 'a água cai e a espuma desaparece', 'h:repouso', 'fundo', 'acompanhar a ideia', 'nenhum', 'cena'),
   L('Agora, sim, ele seca as mãos na toalha.', 'detalhe', 'a toalha envolve as mãos e as gotas desaparecem', 'h:repouso', 'fundo', 'acompanhar a ideia', 'nenhum', 'cena'),
   L('Vamos lembrar a ordem?', 'superior', 'preencher os dois primeiros lugares no ritmo da fala', 'h:repouso', 'fundo', 'acompanhar a ideia', 'nenhum', 'cena'),
   L('E por último? Faça o gesto com as mãos.', 'superior', 'esperar o gesto com o terceiro lugar vazio e só então mostrar a toalha e voltar ao lanche. **pausa de 4 s**', 'h:escuta/curiosa', 'tudo', 'participar', 'nenhum', 'cena', 4),
  ],
  terminaEm='Helena e Dedé com o lanche'),
 'video-9-exemplo': dict(
  elenco=['helena', 'dede-crianca'], cenario='jardim', figurino={'dede-crianca': 'dede-casa'},
  objetos=['casulo', 'borboleta', 'fileira-de-dias', 'xis', 'figura-plantar', 'figura-regar', 'figura-broto'],
  linhas=[
   L('O Dedé lavou as mãos e depois secou.', 'medio', 'retomar as imagens de lavar e secar ao lado da Helena', 'h:apresentar', 'fundo', 'acompanhar a ideia', 'nenhum', 'cena'),
   L('Uma manhã, lá no jardim,', 'conjunto', 'situar o Dedé no jardim com o casulo na folha', 'h:repouso d:repouso', 'fundo', 'acompanhar a ideia', 'nenhum', 'cena'),
   L('Olha, eu achei um casulo!', 'proximo', 'aproximar o Dedé durante a fala com a voz dele', 'd:falando/descoberta h:escuta', 'fundo', 'acompanhar a ideia', 'nenhum', 'cena'),
   L('Lá dentro, uma borboleta já estava quase pronta.', 'detalhe', 'aproximar o casulo no galho', 'h:repouso', 'fundo', 'acompanhar a ideia', 'nenhum', 'cena'),
   L('O Dedé marcou no calendário', 'superior', 'mostrar o primeiro dia com a figura do casulo', 'h:repouso', 'fundo', 'acompanhar a ideia', 'nenhum', 'cena'),
   L('Na manhã do dia três, a borboleta saiu!', 'detalhe', 'mostrar a borboleta deixando a casca e o registro no dia três', 'h:repouso', 'fundo', 'acompanhar a ideia', 'nenhum', 'cena'),
   L('Desde a manhã em que o Dedé achou o casulo, quantos dias passaram?', 'comparacao', 'esperar com os dois acontecimentos visíveis e sem marcas. **pausa de 4 s**', 'h:escuta/curiosa', 'tudo', 'participar', 'nenhum', 'cena', 4),
   L('Vamos contar juntos?', 'detalhe', 'mostrar o dia um como início e mantê-lo sem xis', 'h:repouso', 'fundo', 'acompanhar a ideia', 'nenhum', 'cena'),
   L('Do dia um até o dia dois, passou um dia.', 'superior', 'percorrer o primeiro intervalo e marcar o dia dois', 'h:repouso', 'fundo', 'acompanhar a ideia', 'nenhum', 'cena'),
   L('E do dia dois até o dia três?', 'superior', 'esperar sem adiantar a segunda marca. **pausa de 3 s**', 'h:escuta/curiosa', 'tudo', 'participar', 'nenhum', 'cena', 3),
   L('Passou mais um dia!', 'superior', 'percorrer o segundo intervalo e marcar o dia três', 'h:repouso', 'fundo', 'acompanhar a ideia', 'nenhum', 'cena'),
   L('Conte os dois xis comigo.', 'detalhe', 'destacar cada xis no ritmo da contagem', 'h:repouso', 'fundo', 'acompanhar a ideia', 'nenhum', 'cena'),
   L('Agora tem outra história no jardim.', 'medio', 'Helena convida a pensar em outra sequência', 'h:apresentar/curiosa', 'fundo', 'acompanhar a ideia', 'nenhum', 'cena'),
   L('As figuras estão misturadas.', 'superior', 'mostrar as três vagas e as figuras de broto, plantio e rega na ordem da bandeja', 'h:repouso', 'fundo', 'acompanhar a ideia', 'nenhum', 'cena'),
   L('Qual delas vem primeiro? Aponte pra ela.', 'superior', 'esperar sem apontar uma figura. **pausa de 4 s**', 'h:escuta/curiosa', 'tudo', 'participar', 'nenhum', 'cena', 4),
   L('Agora é a sua vez!', 'medio', 'Helena apresenta as figuras, localiza o plantio, indica onde começar e onde parar e mostra como associar xis a bolinhas em um exemplo separado', 'h:apresentar/satisfeita', 'fundo', 'acompanhar a ideia', 'nenhum', 'cena'),
  ],
  terminaEm='Helena ao lado do calendário da semente sem nenhum xis'),

 # ───────────── Aula 10 · O que as pistas deixam escolher (Debinha, com o Dedé)
 'video-10-ideia': dict(
  elenco=['helena', 'debinha-crianca', 'dede-crianca'], cenario='mesa-da-cozinha', figurino={'debinha-crianca': 'debinha-casa', 'dede-crianca': 'dede-casa'},
  objetos=['dado', 'bola-lisa', 'livro', 'cartao-pista-redondo'],
  linhas=[
   L('Oi! Vamos brincar', 'medio', 'Helena acena e convida a brincar', 'h:apresentar/curiosa', 'fundo', 'acompanhar a ideia', 'nenhum', 'cena'),
   L('A Debinha escolheu', 'conjunto', 'mostrar Debinha e Dedé junto da mesa', 'h:apresentar b:pensar d:repouso', 'fundo', 'acompanhar a ideia', 'nenhum', 'cena'),
   L('Tem um dado, uma bola e um livro.', 'superior', 'apresentar os três objetos na ordem da fala', 'h:repouso', 'fundo', 'acompanhar a ideia', 'nenhum', 'cena'),
   L('É uma coisa redonda!', 'proximo', 'Debinha fala com o cartão da pista ao lado', 'b:falando/satisfeita', 'fundo', 'acompanhar a ideia', 'nenhum', 'cena'),
   L('Qual dessas três coisas é redonda? Aponte pra ela.', 'comparacao', 'esperar com todas as opções iguais. **pausa de 4 s**', 'h:escuta/curiosa', 'tudo', 'participar', 'nenhum', 'cena', 4),
   L('Vamos conferir?', 'detalhe', 'mostrar os cantos do dado e depois acompanhar a borda do livro', 'h:repouso', 'fundo', 'acompanhar a ideia', 'nenhum', 'cena'),
   L('Tem cantos também?', 'detalhe', 'esperar antes de marcar os cantos do livro. **pausa de 3 s**', 'h:escuta/curiosa', 'tudo', 'participar', 'nenhum', 'cena', 3),
   L('Agora dê uma volta', 'detalhe', 'percorrer a volta inteira da bola', 'h:repouso', 'fundo', 'acompanhar a ideia', 'nenhum', 'cena'),
   L('Agora eu vou escolher', 'medio', 'Helena propõe outra adivinha com as mesmas opções', 'h:apresentar', 'fundo', 'acompanhar a ideia', 'nenhum', 'cena'),
   L('Minha pista é que ele tem páginas pra virar. Qual é?', 'comparacao', 'manter os três objetos sem destaque e só depois abrir o livro, virar a página e voltar à Helena. **pausa de 4 s**', 'h:escuta/curiosa', 'tudo', 'participar', 'nenhum', 'cena', 4),
  ],
  terminaEm='Helena retoma a brincadeira'),
 'video-10-exemplo': dict(
  elenco=['helena', 'debinha-crianca', 'zappy'], cenario='mesa-da-cozinha', figurino={'debinha-crianca': 'debinha-casa'},
  objetos=['bola-lisa', 'bola-listrada', 'dado-listrado', 'livro', 'caixa', 'pecas', 'cartoes'],
  linhas=[
   L('Na brincadeira de adivinhar', 'medio', 'retomar a pista da Debinha e a bola', 'h:apresentar', 'fundo', 'acompanhar a ideia', 'nenhum', 'cena'),
   L('Uma bola sem listras', 'superior', 'mostrar as duas bolas e o dado listrado', 'h:repouso', 'fundo', 'acompanhar a ideia', 'nenhum', 'cena'),
   L('A primeira pista', 'superior', 'apresentar o cartão de redondo', 'h:repouso', 'fundo', 'acompanhar a ideia', 'nenhum', 'cena'),
   L('Aponte para cada brinquedo redondo.', 'comparacao', 'mostrar o cartão redondo e esperar que a criança aponte as duas bolas. **pausa de 4 s**', 'h:escuta/curiosa', 'tudo', 'participar', 'nenhum', 'cena', 4),
   L('Achou as duas bolas?', 'superior', 'destacar as duas bolas e apresentar a pista de listras', 'h:repouso', 'fundo', 'acompanhar a ideia', 'nenhum', 'cena'),
   L('Das duas bolas, qual tem listras?', 'comparacao', 'esperar sem eliminar nenhuma bola. **pausa de 3 s**', 'h:escuta/curiosa', 'tudo', 'participar', 'nenhum', 'cena', 3),
   L('Essa aqui!', 'detalhe', 'realçar a bola listrada', 'h:repouso', 'fundo', 'acompanhar a ideia', 'nenhum', 'cena'),
   L('E o dado, não serve?', 'proximo', 'Zappy fala ao lado do dado listrado', 'z:falando/duvida', 'fundo', 'acompanhar a ideia', 'nenhum', 'cena'),
   L('Boa pergunta, Zappy!', 'comparacao', 'comparar o dado com os cartões e mostrar os cantos', 'h:repouso', 'fundo', 'acompanhar a ideia', 'nenhum', 'cena'),
   L('A bola listrada combina', 'comparacao', 'ligar a bola aos dois cartões', 'h:repouso', 'fundo', 'acompanhar a ideia', 'nenhum', 'cena'),
   L('Vamos brincar com peças?', 'medio', 'Helena apresenta o livro para relembrar o que é um lado', 'h:apresentar', 'fundo', 'acompanhar a ideia', 'nenhum', 'cena'),
   L('Olhe a capa desse livro.', 'detalhe', 'partir de um canto e iluminar os lados da capa um por vez, voltando ao início', 'h:repouso', 'fundo', 'acompanhar a ideia', 'nenhum', 'cena'),
   L('E se a pista pedir três lados? Aponte para a peça que combina.', 'superior', 'mostrar a primeira rodada do jogo sem selecionar uma peça. **pausa de 4 s**', 'h:escuta/curiosa', 'tudo', 'participar', 'nenhum', 'cena', 4),
   L('Agora é a sua vez!', 'medio', 'Helena convida ao toque e apresenta a caixa quando pede duas pistas', 'h:apresentar/satisfeita', 'fundo', 'acompanhar a ideia', 'nenhum', 'cena'),
  ],
  terminaEm='Helena ao lado das quatro peças com os dois cartões'),

 # ───────────── Aula 11 · Pode, não pode, vai acontecer (Dedé)
 'video-11-ideia': dict(
  elenco=['helena', 'dede-crianca', 'zappy'], cenario='quarto-de-brinquedos', figurino={'dede-crianca': 'dede-casa'},
  objetos=['caixa-em-corte', 'carrinho-de-brinquedo', 'bola-lisa', 'cartao-carrinho', 'cartao-boneca', 'cartao-bola'],
  linhas=[
   L('O Dedé guardou carrinhos e bolas nesta caixa.', 'conjunto', 'O Dedé atrás da mesa. Dois carrinhos e duas bolas entram na caixa de frente transparente.', 'h:apresentar/curiosa d:apresentar', 'mesa', 'situar', 'aparecer', 'caixa'),
   L('Agora ele vai fechar os olhos e pegar um brinquedo sem olhar.', 'medio', 'Dedé fecha os olhos atrás da caixa.', 'h:repouso/curiosa d:olhos-fechados', 'caixa', 'situar', 'troca-estado', 'dede'),
   L('Pode sair um carrinho?', 'detalhe', 'Um cartão de carrinho ao lado da caixa. **pausa de 4 s**', 'h:escuta/curiosa', 'tudo', 'prever', 'nenhum', 'cartao-carrinho', 4),
   L('A mão dele pode pegar este carrinho, ou este aqui.', 'detalhe', 'O cartão ganha o sinal de certo do cesto do jogo. A mão entra na caixa e para em cima de cada carrinho.', 'h:repouso/descoberta', 'bolas', 'conferir dentro', 'mover', 'mao'),
   L('E uma boneca, pode sair?', 'conjunto', 'O Zappy aparece junto do cartão de boneca, ao lado da caixa, e fala. **pausa de 4 s**', 'h:escuta/curiosa z:falando/curiosa', 'tudo', 'prever', 'aparecer', 'cartao-boneca', 4),
   L('não tem nenhuma boneca', 'detalhe', 'Um realce percorre os quatro brinquedos da caixa.', 'h:repouso/atencao', 'caixa', 'conferir dentro', 'contorno', 'caixa'),
   L('O que não está lá dentro não pode sair.', 'detalhe', 'O cartão da boneca ganha o xis do cesto do jogo e fica do lado de fora.', 'h:repouso/satisfeita', 'caixa', 'nomear a ideia', 'troca-estado', 'cartao-boneca'),
   L('Ele tirou um carrinho!', 'medio', 'Dedé, de olhos fechados, ergue um carrinho.', 'h:repouso/satisfeita d:comemorar', 'caixa', 'mostrar o resultado', 'mover', 'carrinho'),
   L('Depois, guardou de volta na caixa.', 'medio', 'Dedé abre os olhos e põe o carrinho de volta na caixa.', 'h:repouso/satisfeita d:repouso/satisfeita', 'bolas', 'voltar ao começo', 'mover', 'carrinho'),
   L('Responda com a cabeça, sim ou não', 'medio', 'Helena convida a responder com a cabeça.', 'h:apresentar/atencao', 'tudo', 'convidar', 'nenhum', 'cena'),
   L('agora pode sair uma bola?', 'detalhe', 'A caixa e um cartão de bola, sem sinal. **pausa de 4 s**', 'h:escuta/atencao', 'tudo', 'passar a vez', 'nenhum', 'cartao-bola', 4),
  ],
  terminaEm='o Dedé pensando ao lado da caixa, com um balão que mostra só bolas'),
 'video-11-exemplo': dict(
  elenco=['helena', 'dede-crianca'], cenario='quarto-de-brinquedos', figurino={'dede-crianca': 'dede-casa'},
  objetos=['saco-em-corte', 'bola-lisa', 'caixa-em-corte', 'carrinho-de-brinquedo', 'sacola-do-jogo', 'estrela', 'cesto-pode', 'cesto-nao-pode'],
  linhas=[
   L('Na caixa do Dedé tinha carrinho e bola.', 'medio', 'Helena ao lado da caixa da primeira parte. O carrinho e a bola se destacam, um de cada vez.', 'h:apresentar/curiosa', 'caixa', 'situar', 'contorno', 'caixa'),
   L('Agora ele guardou só bolas num saco.', 'conjunto', 'Três bolas entram no saco de frente transparente.', 'h:repouso/curiosa d:apresentar', 'mesa', 'situar', 'mover', 'bolas'),
   L('Eu vou pegar uma coisa sem olhar!', 'proximo', 'Dedé fala e fecha os olhos.', 'h:escuta/satisfeita d:falando/satisfeita', 'saco', 'preparar a pergunta', 'nenhum', 'cena'),
   L('O que vai sair do saco?', 'detalhe', 'O saco com as três bolas. A mão do Dedé entra e fica lá dentro. **pausa de 4 s**', 'h:escuta/curiosa d:olhos-fechados', 'tudo', 'prever', 'nenhum', 'saco', 4),
   L('Uma bola, com certeza!', 'medio', 'Sai uma bola na mão do Dedé.', 'h:repouso/descoberta d:comemorar', 'saco', 'mostrar o resultado', 'mover', 'bola'),
   L('Se só tem bola, vai sair bola.', 'detalhe', 'A bola fora do saco ganha o sinal de dois certos do segundo desafio.', 'h:repouso/satisfeita', 'saco', 'nomear a ideia', 'aparecer', 'saco'),
   L('E na caixa misturada, vai sair bola?', 'comparacao', 'Lado a lado, o saco só com bolas e a caixa misturada. **pausa de 4 s**', 'h:escuta/atencao', 'os dois recipientes', 'comparar', 'comparar', 'saco-e-caixa', 4),
   L('Talvez!', 'comparacao', 'A caixa ganha o ponto de interrogação do segundo desafio.', 'h:repouso/duvida', 'saco', 'nomear a ideia', 'aparecer', 'caixa'),
   L('Agora olhe dentro desta sacola.', 'detalhe', 'A sacola do jogo, de perto, ainda sem cestos nem cartões.', 'h:repouso/curiosa', 'palco', 'ponte', 'troca-estado', 'palco-do-jogo'),
   L('Ela tem três estrelas.', 'detalhe', 'Cada estrela se destaca, uma por vez.', 'h:repouso/atencao', 'sacola', 'apresentar o caso', 'contorno', 'sacola'),
   L('Este cesto é para o que pode sair da sacola.', 'conjunto', 'O cesto do sinal de certo aparece. O do xis só aparece quando a Helena fala dele.', 'h:repouso/atencao', 'sacola', 'explicar os cestos', 'contorno', 'cestos'),
   L('Qual destas figuras pode sair?', 'conjunto', 'Os cartões da estrela e da lua aparecem na prateleira. **pausa de 4 s**', 'h:escuta/curiosa', 'tudo', 'passar a vez', 'nenhum', 'sacola-e-cestos', 4),
   L('Agora é a sua vez!', 'medio', 'Helena em plano médio ao lado da sacola, dos cartões e dos cestos vazios', 'h:apresentar/satisfeita', 'desafio', 'convidar', 'nenhum', 'cena'),
  ],
  terminaEm='a sacola com três estrelas, os dois cartões e os dois cestos vazios, com a Helena em plano médio ao lado do desafio'),

 # ───────────── Aula 12 · Mostre como você descobriu (Debinha e Dedé)
 'video-12-ideia': dict(
  elenco=['helena', 'dede-crianca', 'debinha-crianca'], cenario='sala-tapete', figurino={'dede-crianca': 'dede-casa', 'debinha-crianca': 'debinha-casa'},
  objetos=['carrinho-de-brinquedo', 'boneca', 'linha-de-par', 'seta-de-espaco'],
  linhas=[
   L('O Dedé pôs os carrinhos bem separados, numa fila comprida.', 'conjunto', 'Dedé e Debinha atrás da mesa. Os quatro carrinhos chegam andando ao tapetinho e param longe um do outro.', 'h:repouso/curiosa d:apresentar b:repouso', 'tapetinho', 'situar', 'mover', 'carrinhos'),
   L('A Debinha pôs as bonecas bem juntinhas.', 'superior', 'O tapetinho visto de cima. As quatro bonecas pulam para o tapetinho, lado a lado, embaixo dos carrinhos.', 'h:repouso/curiosa b:apresentar', 'carrinhos', 'situar', 'mover', 'bonecas'),
   L('Olha, tem mais carrinhos!', 'proximo', 'Dedé fala, contente.', 'h:escuta/curiosa d:falando/satisfeita', 'filas', 'apresentar o conflito', 'nenhum', 'cena'),
   L('Tem mais carrinhos do que bonecas?', 'detalhe', 'O tapetinho de perto, com as duas filas. **pausa de 4 s**', 'h:escuta/duvida', 'tudo', 'prever', 'nenhum', 'cena', 4),
   L('Cada boneca ganha um carrinho!', 'conjunto', 'Helena, Dedé e Debinha atrás da mesa, com as duas filas.', 'h:apresentar/curiosa', 'filas', 'propor a ação', 'nenhum', 'cena'),
   L('Um par, dois pares, três pares, quatro pares.', 'detalhe', 'Uma linha liga cada carrinho a uma boneca quando o número é falado.', 'h:repouso/atencao', 'pares já ligados', 'fazer pares', 'contar', 'pares'),
   L('Sobrou alguém sem par?', 'detalhe', 'As duas filas com as quatro linhas. **pausa de 4 s**', 'h:escuta/curiosa', 'tudo', 'conferir', 'nenhum', 'pares', 4),
   L('Tem uma boneca para cada carrinho.', 'conjunto', 'Dedé e Debinha comemoram atrás da mesa com os quatro pares.', 'h:repouso/descoberta d:comemorar b:comemorar', 'pares', 'mostrar o resultado', 'nenhum', 'cena'),
   L('eles estão longe um do outro', 'detalhe', 'Uma seta de duas pontas aparece em cada espaço entre os carrinhos.', 'h:repouso/atencao', 'pares', 'explicar o engano', 'aparecer', 'setas'),
   L('Fila comprida não quer dizer mais.', 'detalhe', 'As duas filas ligadas, com as setas no lugar.', 'h:repouso/satisfeita', 'tudo', 'nomear a ideia', 'comparar', 'filas'),
   L('Agora mostre você:', 'medio', 'Helena fala com quem assiste; os pares estão na mesa.', 'h:repouso/satisfeita', 'pares', 'convidar', 'nenhum', 'cena'),
   L('aponte um carrinho e a boneca que faz par com ele', 'detalhe', 'As duas filas ligadas, sem destaque. **pausa de 4 s** Só depois da pausa os quatro pares se destacam, um por um, e a Helena volta em plano médio.', 'h:escuta/atencao', 'tudo', 'passar a vez', 'nenhum', 'pares', 4),
  ],
  terminaEm='as duas filas ligadas por quatro pares, com a Helena em plano médio'),
 'video-12-exemplo': dict(
  elenco=['helena', 'debinha-crianca'], cenario='sala-tapete', figurino={'debinha-crianca': 'debinha-casa'},
  objetos=['boneca', 'carrinho-de-brinquedo', 'cartao-roda', 'cartao-espalhadas', 'cartao-montinho', 'quadro-mao-apontando', 'quadro-dedos', 'quadro-fala', 'linha-de-par', 'flor', 'borboleta'],
  linhas=[
   L('O Dedé tem quatro carrinhos.', 'medio', 'Helena atrás da mesa com o tapetinho da primeira parte. Os carrinhos e, depois, as bonecas se destacam.', 'h:apresentar/curiosa', 'tapetinho', 'situar', 'contorno', 'filas'),
   L('Olhe o que a Debinha fez com as bonecas:', 'medio', 'Debinha atrás da mesa, com as bonecas ainda em fila.', 'h:repouso/curiosa b:apresentar', 'filas', 'criar expectativa', 'nenhum', 'cena'),
   L('uma roda!', 'superior', 'O tapetinho visto de cima. As quatro bonecas pulam para uma roda.', 'h:repouso/descoberta', 'carrinhos', 'mostrar arranjos', 'mover', 'bonecas'),
   L('Depois, ela espalhou.', 'superior', 'O tapetinho visto de cima. As mesmas bonecas pulam para longe uma da outra.', 'h:repouso/curiosa', 'carrinhos', 'mostrar arranjos', 'mover', 'bonecas'),
   L('E depois, fez um montinho.', 'superior', 'As quatro bonecas se juntam num montinho.', 'h:repouso/curiosa', 'carrinhos', 'mostrar arranjos', 'mover', 'bonecas'),
   L('Agora tem menos bonecas?', 'superior', 'O montinho e os quatro carrinhos parados. **pausa de 4 s**', 'h:escuta/curiosa', 'tudo', 'prever', 'nenhum', 'cena', 4),
   L('Ninguém tirou e ninguém pôs boneca.', 'detalhe', 'As quatro bonecas do montinho se destacam, uma por vez.', 'h:repouso/satisfeita', 'carrinhos', 'explicar', 'contorno', 'bonecas'),
   L('O mesmo tanto pode ficar de muitos jeitos.', 'comparacao', 'Três cartões lado a lado: as quatro bonecas na roda, espalhadas e no montinho.', 'h:repouso/satisfeita', 'cartões já postos', 'nomear a ideia', 'comparar', 'tres-arranjos'),
   L('E como você mostra para alguém que é o mesmo tanto?', 'medio', 'Helena em plano médio. **pausa de 4 s**', 'h:escuta/curiosa', 'tudo', 'convidar a explicar', 'nenhum', 'cena', 4),
   L('Dá para apontar os pares.', 'comparacao', 'Três cartões entram um por um, cada um na sua frase: a mão que aponta um par, os quatro dedos e o balão de fala.', 'h:repouso/atencao', 'cartões já postos', 'mostrar jeitos de explicar', 'aparecer', 'tres-jeitos'),
   L('Eu fiz os pares, e ninguém sobrou!', 'conjunto', 'Debinha fala atrás da mesa, com os quatro pares ligados.', 'h:escuta/satisfeita b:falando/satisfeita', 'pares', 'dar um exemplo de explicação', 'nenhum', 'cena'),
   L('Muito bem, Debinha!', 'conjunto', 'Helena e Debinha atrás da mesa, com os quatro pares.', 'h:repouso/satisfeita b:comemorar', 'pares', 'reconhecer a explicação', 'nenhum', 'cena'),
   L('Agora olhe esta fila de flores.', 'conjunto', 'O jardim do jogo. Cinco flores aparecem, longe uma da outra.', 'h:repouso/curiosa', 'jardim', 'ponte', 'troca-estado', 'palco-do-jogo'),
   L('Embaixo, as borboletas estão juntinhas.', 'conjunto', 'Cinco borboletas aparecem juntas embaixo.', 'h:repouso/atencao', 'flores', 'apresentar o caso', 'aparecer', 'borboletas'),
   L('Tem mais flores do que borboletas?', 'conjunto', 'Nenhuma linha liga as peças. **pausa de 4 s**', 'h:escuta/curiosa', 'tudo', 'passar a vez', 'nenhum', 'flores-e-borboletas', 4),
   L('Agora é a sua vez!', 'medio', 'Helena em plano médio ao lado das flores e das borboletas, sem pares marcados', 'h:apresentar/satisfeita', 'desafio', 'convidar', 'nenhum', 'cena'),
  ],
  terminaEm='as cinco flores e as cinco borboletas, sem nenhum par ligado, com a Helena em plano médio ao lado do desafio'),
}

# BNCC (Educação Infantil e 1º ano) e o que cada aula prepara para as olimpíadas. O texto das habilidades,
# o alcance de cada uma e o que fica para o Explorador estão em docs/aulas-interativas/faisca/ALINHAMENTO.md.
ALINHAMENTO = {
 1: (['EI03ET07', 'EF01MA02', 'EF01MA03'], 'contar sem repetir e parear'),
 2: (['EI03ET07', 'EF01MA08'], 'acompanhar uma transformação: o que chegou e o que saiu'),
 3: (['EF01MA03', 'EF01MA08'], 'comparar grupos e deixar iguais'),
 4: (['EF01MA10'], 'achar a regra de uma sequência'),
 5: (['EI03ET05', 'EF01MA14'], 'reconhecer uma figura em outra posição'),
 6: (['EI03ET07', 'EF01MA01'], 'contar passos num caminho'),
 7: (['EI03ET01', 'EF01MA14'], 'compor uma figura com peças'),
 8: (['EI03ET01', 'EF01MA15'], 'comparar e medir comprimentos'),
 9: (['EI03ET07', 'EF01MA16', 'EF01MA17'], 'ordenar acontecimentos e contar intervalos'),
 10: (['EI03ET05', 'EF01MA09'], 'usar pistas e eliminar opções'),
 11: (['EF01MA20'], 'separar o possível, o impossível e o certo'),
 12: (['EI03EO04', 'EF01MA03'], 'conferir e mostrar como descobriu'),
}

POSES = ['repouso', 'apontar-e', 'apontar-d', 'apresentar', 'palma', 'maos-ao-alto', 'escuta', 'pensar', 'contar-dedos', 'surpresa', 'comemorar', 'sentado', 'agachado', 'olhos-fechados', 'falando']  # falando: só de Dedé e Debinha, com a frase inteira como âncora
POSES_ZAPPY = ['saudacao', 'pensando', 'celebrando', 'dormindo', 'alivio', 'falando']  # arte oficial, sem redesenho
EXPRESSOES = ['neutra', 'curiosa', 'duvida', 'descoberta', 'atencao', 'satisfeita']
PLANOS = ['conjunto', 'medio', 'proximo', 'detalhe', 'comparacao', 'superior']
MECANISMOS = ['aparecer', 'contorno', 'contar', 'mover', 'copiar', 'separar-juntar', 'comparar', 'barra', 'trajeto', 'troca-estado', 'lugar-vazio', 'analogia', 'nenhum']
TRANSICOES = [None, 'corte', 'fusao', 'deslocamento', 'iris']


def sem_tags(fala):
    return re.sub(r'\s+', ' ', re.sub(r'\[[^\]]*\]', ' ', fala)).strip()


def duracao(fala, linhas):
    return round(len(sem_tags(fala).split()) / PALAVRAS_POR_SEGUNDO + sum(l['pausaS'] or 0 for l in linhas))


def atores(atuacao):
    """'h:apresentar/curiosa d:sentado' -> [('h','apresentar','curiosa'), ('d','sentado',None)]."""
    out = []
    for parte in atuacao.split():
        quem, resto = parte.split(':')
        pose, _, expr = resto.partition('/')
        out.append((quem, pose, expr or None))
    return out


def atuacao_md(atuacao):
    textos = []
    for quem, pose, expr in atores(atuacao):
        t = f'{QUEM[quem]} `{pose}`'
        if expr:
            t += f' ({expr})'
        textos.append(t)
    return '; '.join(textos)


def carregar():
    curso = json.loads((CURSO / 'curso-editorial.json').read_text(encoding='utf-8'))
    aulas = []
    for a in curso['aulas']:
        n = a['numero']
        manifesto = json.loads((CURSO / 'aulas' / f'{n:02d}-{a["id"]}.manifesto.json').read_text(encoding='utf-8'))
        jogo = next(b['content']['activity'] for b in manifesto['blocks'] if b['key'] == 'faca-voce')
        aulas.append(dict(numero=n, id=a['id'], titulo=a['titulo'], objetivo=a['objetivo'], partes=a['partes'], jogo=jogo))
    return aulas


def montar():
    aulas = carregar()
    clipes = []
    arquivos = {}
    for a in aulas:
        md = [f'# Aula {a["numero"]} · {a["titulo"]}\n',
              f'{a["objetivo"]} · Faça você: {a["jogo"]["momentos"][0]["interaction"]["prompt"]} Depois, outro caso: {a["jogo"]["momentos"][1]["interaction"]["prompt"]}\n',
              f'BNCC: {", ".join(ALINHAMENTO[a["numero"]][0])} · Base para as olimpíadas (OBMEP Mirim e Canguru): {ALINHAMENTO[a["numero"]][1]} · [Alinhamento da faixa](../../ALINHAMENTO.md)\n',
              f'Fala completa e Na tela: [roteiro da aula](../aulas/{a["numero"]:02d}-{a["id"]}.roteiro.md). As âncoras abaixo são trechos literais dessa fala; o tempo de cada uma vem do áudio gerado. Nas pausas, a imagem fica parada, a Helena fica em `escuta` com a boca em repouso e nada se revela.\n']
        for parte in a['partes']:
            chave = f'video-{a["numero"]}-{parte["key"]}'
            c = CLIPES[chave]
            seg = duracao(parte['fala'], c['linhas'])
            elenco = ', '.join(ELENCO[e] for e in c['elenco'])
            figurino = ', '.join(f'{ELENCO[k]} `{v}`' for k, v in c['figurino'].items())
            md += [f'## Clipe {chave} · {parte["titulo"]}\n',
                   f'Duração estimada: {seg} s (pela fala, com as pausas) · Elenco: {elenco} · Cenário: `{c["cenario"]}` · Figurino: {figurino}\n',
                   '| # | Âncora (fala exata) | Plano | Imagem e movimento | Atuação | Fica parado | Função |',
                   '| --- | --- | --- | --- | --- | --- | --- |']
            planos, eventos = [], []
            ultimo_plano = None
            for i, l in enumerate(c['linhas'], 1):
                plano = l['plano'] + (f' ({l["transicao"]})' if l['transicao'] else '')
                md.append(f'| {i} | “{l["ancora"]}” | {plano} | {l["imagem"]} | {atuacao_md(l["atuacao"])} | {l["parado"]} | {l["funcao"]} |')
                if l['plano'] != ultimo_plano or l['transicao']:
                    p = dict(ancora=l['ancora'], plano=l['plano'], alvo=l['alvo'])
                    if l['transicao']:
                        p['transicao'] = l['transicao']
                    planos.append(p)
                    ultimo_plano = l['plano']
                if l['mecanismo'] != 'nenhum':
                    eventos.append(dict(ancora=l['ancora'], alvo=l['alvo'], mecanismo=l['mecanismo'], detalhe=l['imagem'].replace('**', '')))
                for quem, pose, expr in atores(l['atuacao']):
                    ev = dict(ancora=l['ancora'], alvo=QUEM_ID[quem], pose=pose)
                    if expr:
                        ev['expressao'] = expr
                    if quem == 'h' and l['pausaS']:
                        ev['pausaS'] = l['pausaS']
                    eventos.append(ev)
                if l['pausaS'] and not any(e.get('pausaS') and e['ancora'] == l['ancora'] for e in eventos):
                    eventos.append(dict(ancora=l['ancora'], alvo='helena', pose='escuta', pausaS=l['pausaS']))
            md += linha_da_voz(eventos)
            md += ['', f'**Último quadro:** {c["terminaEm"]}.\n',
                   f'**Acervo usado:** {", ".join(f"`{e}`" for e in c["elenco"])}, cenário `{c["cenario"]}`, objetos {", ".join(f"`{o}`" for o in c["objetos"])}. O que falta desenhar está no [README](README.md).\n']
            clipes.append(dict(clipe=chave, aula=a['numero'], titulo=parte['titulo'], duracaoEstimadaS=seg, elenco=c['elenco'],
                               figurino=c['figurino'], cenario=c['cenario'], objetos=c['objetos'], planos=planos, eventos=eventos,
                               terminaEm=c['terminaEm']))
        arquivos[f'aula-{a["numero"]:02d}.storyboard.md'] = '\n'.join(md).rstrip() + '\n'
    cenas = dict(curso='matematica-olimpica-faisca', versao=1, linguagem='descobrir-fazendo', fonteDaFala='curso-editorial.json', clipes=clipes)
    arquivos['cenas.json'] = json.dumps(cenas, ensure_ascii=False, indent=2) + '\n'
    for arquivo, texto in lotes(clipes).items():
        arquivos['../vozes/' + arquivo] = texto
    return arquivos


def main():
    arquivos = montar()
    if '--check' in sys.argv:
        def igual(nome, texto):
            alvo = PASTA / nome
            if not alvo.exists():
                return False
            atual = alvo.read_text(encoding='utf-8')
            # O cenas.json passa pelo Biome depois de escrito: vale o conteúdo, não a quebra de linha.
            return json.loads(atual) == json.loads(texto) if nome.endswith('.json') else atual == texto
        diferentes = [n for n, t in arquivos.items() if not igual(n, t)]
        if diferentes:
            print('Fora da fonte (rode sem --check):', ', '.join(diferentes))
            sys.exit(1)
        print(f'{len(arquivos)} arquivos conferem com a fonte.')
        return
    for nome, texto in arquivos.items():
        (PASTA / nome).write_text(texto, encoding='utf-8', newline='\n')
    print(f'{len(arquivos)} arquivos escritos.')


if __name__ == '__main__':
    main()
