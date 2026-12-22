"""Módulo 6 do Visionário: aulas 24 a 29 (fala e folha do storyboard; ver `__init__.py`).

Equações funcionais (f(x + y) = f(x) + f(y) e f(n) = n · f(1)), a reta que fura o plano no espaço, o volume da
pirâmide como um terço do prisma, a equação na balança e o sistema de símbolos, média contra mediana e soma e
diferença em barras e em equações. Estas aulas têm dois clipes (`ideia` e `aplicar`); o Faça você vem depois do
clipe 2 e fecha a aula.

Quem tem o método que generaliza no clipe 2 alterna: Debinha (24, 26 e 28), Dedé (25, 27 e 29). O Zappy entra
em duas aulas, no clipe 1, para propor o caso de fronteira: na 26 (a pirâmide deitada de lado) e na 28 (um
número par de medidas). Nas outras, a cena já tem quem teste o caso sem ele.
O Dedé ou a Debinha dizem uma frase com a própria voz (`V`), a aposta que a cena confere, no clipe 1 das aulas
25, 27 e 29.
"""
from . import B, C, D, F, H, V, X, Z, Zp  # noqa: F401

FIGURINOS = {}

CENARIOS = {
    'laboratorio-de-robotica-visionario': 'Laboratório de robótica do Ensino Médio: bancada com um drone de quatro hélices, controle e notebook, uma gaiola de rede para voos de teste com a altura marcada nas colunas, o quadro de fronteira na parede e caixas de peças; a vista de cima da bancada',
    'feira-de-ciencias-visionario': 'Feira de ciências do Ensino Médio no ginásio: bancadas com cartazes, um recipiente de acrílico em forma de prisma e outro em forma de pirâmide com a mesma base, um saco de areia colorida e uma balança de cozinha; a vista de frente da bancada',
    'sala-do-gremio-visionario': 'Sala do grêmio estudantil do Ensino Médio: mesa com blocos de rifas e uma caixa de troco, o cartaz da viagem de formatura com a meta, o quadro de fronteira e um quadro branco; a vista de cima da mesa',
}

FIG_CASA = {D: 'dede-visionario', B: 'debinha-visionario'}
FIG_ESCOLA = {D: 'dede-visionario-escola', B: 'debinha-visionario-escola'}

AULAS = {
 # ───────────── Aula 24 · equações funcionais (jogo: aula_vis_funcional, f(1) = 13 até f(5); f(1) = 17 até f(4))
 24: dict(
  objetivo='Escolher entradas x e y que revelam valores novos de uma função com f(x + y) = f(x) + f(y), registrar cada valor como soma de saídas que a tabela já tem até chegar ao alvo, justificar que f(n) = n · f(1) para n inteiro positivo e testar uma função que não cumpre a regra.',
  rever=('No vídeo: Cada passo soma f de um ao valor anterior.',
         'No vídeo: Dobrar é somar um valor conhecido com ele mesmo.'),
  clipes=[
   C('A regra dos pontos do jogo', [H, D, B], 'quarto-do-dede-visionario', FIG_CASA,
     ['notebook', 'tabela-de-valores', 'notacao-algebrica', 'quadro-de-fronteira', 'prova-curta'],
     'o quadro de fronteira com a reta que não passa pela origem e a condição escrita, parado, enquanto quem assiste explica a prova em voz alta', [
    F('w', 'No jogo de corrida que o Dedé faz no Estúdio, os pontos de um trecho são a soma dos pontos dos pedaços dele.', 'conjunto', 'Quarto do Dedé; ele à escrivaninha com o editor do Estúdio aberto, uma pista dividida em trechos na tela. Debinha em pé ao lado. Helena à esquerda.', 'h:apresentar/curiosa d:sentado b:repouso', 'notebook', 'situar', 'aparecer', 'cena'),
    F('n', 'Em símbolos, f de xis mais ípsilon é igual a f de xis mais f de ípsilon: xis e ípsilon são comprimentos inteiros positivos, e f de xis são os pontos do trecho.', 'detalhe', 'Embaixo da pista: f(x + y) = f(x) + f(y), com “x, y: comprimentos inteiros positivos” e “f(x): os pontos do trecho x” escritos embaixo de cada símbolo.', '', 'pista', 'notação com significado', 'aparecer', 'notacao'),
    F('e', 'O trecho de um vale nove pontos. Na tabela da Debinha, f de dois é nove mais nove, dezoito, e f de três é vinte e sete.', 'detalhe', 'Uma tabela de valores com n = 1, 2, 3, 4, 5; as saídas 9, 18 e 27 entram uma de cada vez, cada uma com a soma escrita embaixo.', 'b:apontar-d', 'notação', 'mostrar casos', 'contar', 'tabela-de-valores'),
    F('c', 'Que conjectura a tabela sugere para f de ene?', 'detalhe', 'Nada se mexe; a coluna de n = 4 e n = 5, vazia, pulsa.', 'h:escuta/curiosa d:pensar b:pensar', 'tudo', 'formular a conjectura', 'lugar-vazio', 'tabela-de-valores', pausa=3),
    F('t', 'A conjectura: f de ene é ene vezes f de um, para ene inteiro positivo.', 'detalhe', 'Embaixo da tabela: f(n) = n · f(1), com “n: inteiro positivo”.', '', 'tabela', 'enunciar a conjectura', 'aparecer', 'notacao'),
    F('n', 'A prova é curta. Com ípsilon igual a um, f de ene mais um é f de ene mais f de um. Cada passo soma f de um ao valor anterior. Começando em f de um, depois de ene menos um passos, chega a ene vezes f de um.', 'detalhe', 'Prova curta em três linhas: “f(n + 1) = f(n) + f(1)”, “cada passo soma f(1)”, “f(n) = f(1) + (n − 1) · f(1) = n · f(1)”.', '', 'tabela', 'provar', 'aparecer', 'prova-curta', ancora='A prova é curta.'),
    F('t', 'No quadro de fronteira, a Debinha pôs uma afirmação: toda função cujo gráfico é uma reta cumpre a regra da soma.', 'medio', 'O quadro de fronteira com as três áreas fixas; na área Afirmação: “Todo f com gráfico reto cumpre f(x + y) = f(x) + f(y).”', 'b:apontar-e', 'prova', 'pôr a afirmação à prova', 'aparecer', 'quadro-de-fronteira'),
    F('n', 'Nove xis confirma. Mas nove xis mais um também é reta, e nela f de dois dá dezenove, enquanto f de um mais f de um dá vinte.', 'detalhe', 'Na área Casos: f(x) = 9x com um visto verde; ao lado, f(x) = 9x + 1, com f(2) = 19 e f(1) + f(1) = 20 e um x vermelho.', '', 'afirmação', 'testar o contraexemplo', 'comparar', 'quadro-de-fronteira'),
    F('c', 'Que condição a reta precisa cumprir para a afirmação valer?', 'medio', 'Nada se mexe; a área Condição, vazia, pulsa.', 'h:escuta/curiosa d:pensar b:pensar', 'tudo', 'achar a condição', 'lugar-vazio', 'quadro-de-fronteira', pausa=3),
    F('r', 'Passar pela origem: com xis e ípsilon iguais a zero, a regra obriga f de zero a ser zero.', 'medio', 'Na área Condição: “a reta passa por (0, 0)”; ao lado, f(0) = f(0) + f(0), logo f(0) = 0.', 'h:apontar-d/satisfeita', 'casos', 'nomear a condição', 'contorno', 'quadro-de-fronteira'),
    F('u', 'Explique em voz alta por que a regra da soma leva a ene vezes f de um, e para que ene a prova vale.', 'conjunto', 'Volta ao quadro de fronteira completo e à prova curta, parados.', 'h:escuta/atencao d:repouso b:repouso', 'tudo', 'passar a vez', 'contorno', 'quadro-de-fronteira', pausa=3),
    X('u', 'Agora clique em Próxima parte.'),
   ]),
   C('Um passo de cada vez ou dobrando', [H, D, B], 'sala-do-ensino-medio', FIG_ESCOLA,
     ['quadro-branco', 'tabela-de-valores', 'cartao-do-plano', 'tabela-do-jogo'],
     'a tabela do jogo com f de um igual a treze e o alvo f de cinco marcado, e o cartão do plano ao lado: a aposta fica com quem assiste', [
    F('w', 'No treino da olimpíada, a professora deu f de um igual a onze, com a mesma regra da soma, e pediu f de oito com o menor número de escolhas.', 'conjunto', 'Sala do Ensino Médio; no quadro branco, f(x + y) = f(x) + f(y), f(1) = 11 e “f(8) = ?”. Dedé e Debinha de uniforme diante do quadro. Helena à esquerda.', 'h:apresentar/curiosa d:repouso b:repouso', 'quadro', 'situar', 'aparecer', 'cena'),
    F('e', 'O Dedé foi um passo de cada vez: um mais um, dois mais um, três mais um, até sete mais um. São sete escolhas, e a tabela inteira aparece.', 'comparacao', 'Na metade esquerda, as escolhas do Dedé em fila: 1 + 1, 2 + 1, 3 + 1 … 7 + 1, e a tabela de f(1) a f(8) completa: 11, 22, 33 … 88.', '', 'quadro', 'mostrar o método 1', 'contar', 'escolhas-do-dede'),
    F('e', 'A Debinha dobrou. Dobrar é somar um valor conhecido com ele mesmo. Um mais um dá f de dois, dois mais dois dá f de quatro, quatro mais quatro dá f de oito.', 'comparacao', 'Na metade direita, na mesma altura: 1 + 1 → f(2) = 22; 2 + 2 → f(4) = 44; 4 + 4 → f(8) = 88, com três setas que dobram.', '', 'escolhas do Dedé', 'mostrar o método 2', 'copiar', 'escolhas-da-debinha'),
    F('c', 'Quantas escolhas a Debinha precisaria para chegar a f de sessenta e quatro?', 'comparacao', 'As duas metades paradas; ao lado da da Debinha, “f(64) = ?”.', 'h:escuta/curiosa d:pensar b:pensar', 'tudo', 'testar o alcance', 'lugar-vazio', 'escolhas-da-debinha', pausa=3),
    F('n', 'Seis: cada escolha dobra a entrada, e dois elevado a seis é sessenta e quatro. Pelo caminho do Dedé seriam sessenta e três.', 'comparacao', 'Embaixo da da Debinha: 2⁶ = 64, “6 escolhas”; embaixo da do Dedé, “63 escolhas”.', '', 'as duas metades', 'comparar o alcance', 'comparar', 'duas-estrategias'),
    F('p', 'O caminho do Dedé mostra todos os valores, e isso ajuda a ver o padrão. O da Debinha chega longe com poucas escolhas, mas pula valores, e vai direto só quando o alvo é uma potência de dois; para os outros, ela junta dobras.', 'comparacao', 'As duas metades lado a lado; embaixo da do Dedé, “mostra a tabela toda”; embaixo da da Debinha, “potência de 2: direto; os outros: juntar dobras”.', '', 'as duas estratégias', 'comparar estratégias', 'comparar', 'duas-estrategias'),
    F('u', 'Agora é a sua vez. O plano tem três passos: escolher xis e ípsilon, registrar o novo e chegar a f de cinco.', 'medio', 'Fusão para o palco do jogo da aula 24; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Escolher x e y”, “Registrar o novo”, “Chegar a f(5)”.', 'h:apresentar/curiosa', 'palco', 'ponte', 'troca-estado', 'palco-do-jogo', transicao='fusao'),
    F('e', 'Aqui f de um é treze, e o alvo é f de cinco.', 'conjunto', 'Visual do jogo: a tabela de n = 0 a 5 só com f(1) = 13 e f(5) = ? marcado como alvo; os cartões de entrada 0 a 4 embaixo.', 'h:apontar-d/atencao', 'tabela', 'apresentar o caso', 'aparecer', 'tabela-do-jogo'),
    F('c', 'Antes de escolher, aposte: f de cinco vai ser f de um mais quatro, cinco vezes f de um, ou não dá para saber?', 'conjunto', 'Nenhum cartão sai do lugar.', 'h:escuta/curiosa', 'tudo', 'passar a vez', 'lugar-vazio', 'tabela-do-jogo', pausa=3),
    X('u', 'Para descobrir, clique em Próxima parte.'),
   ]),
  ]),

 # ───────────── Aula 25 · a reta que fura o plano (jogo: aula_vis_reta3d, planos 42 e 30)
 25: dict(
  objetivo='Achar o parâmetro t em que a reta t · (1, 2, 3) encontra o plano x + y + z = d substituindo as coordenadas da reta na equação do plano, conferir o ponto no desenho e explicar quando a reta encontra o plano e como o t muda com o número do plano.',
  rever=('No vídeo: Substituir as coordenadas da reta na equação do plano dá uma equação só em t.',
         'No vídeo: Se o número do plano muda, o t muda na mesma proporção.'),
  clipes=[
   C('O drone e o teto de segurança', [H, D, B], 'laboratorio-de-robotica-visionario', FIG_ESCOLA,
     ['drone', 'eixos-tridimensionais', 'notacao-algebrica', 'quadro-de-fronteira'],
     'o quadro de fronteira com o plano quarenta e dois e o ponto de coordenadas com vírgula, parado, enquanto quem assiste diz a condição em voz alta', [
    F('w', 'No laboratório de robótica, o drone da Debinha sai do chão e sobe em linha reta: a cada segundo, anda dois para leste, um para norte e dois para cima.', 'conjunto', 'Laboratório de robótica; o drone parado na bancada, os eixos x, y e z desenhados por cima, com a seta (2, 1, 2). Dedé e Debinha diante da gaiola. Helena à esquerda.', 'h:apresentar/curiosa d:repouso b:apontar-d', 'bancada', 'situar', 'aparecer', 'cena'),
    F('n', 'Em símbolos, P igual a t vezes dois, um, dois. O t é o tempo em segundos, e P é o ponto onde o drone está.', 'detalhe', 'Embaixo da cena: P = t · (2, 1, 2), com “t: tempo em segundos” e “P: a posição do drone” escritos embaixo de cada símbolo.', '', 'drone', 'notação com significado', 'aparecer', 'notacao'),
    F('e', 'A gaiola tem um plano de segurança: xis mais ípsilon mais zê igual a quarenta. Quando o drone chega nele?', 'detalhe', 'Um triângulo transparente corta os três eixos em 40; o drone parado na origem.', '', 'drone', 'apresentar o problema', 'aparecer', 'eixos-tridimensionais'),
    V('d', 'É só pegar o número do plano: t igual a quarenta.', 'detalhe', 'Dedé fala, escrevendo ao lado: “t = 40?”; nada mais se mexe.', 'h:escuta/curiosa b:repouso', 'eixos', 'a aposta do Dedé', 'aparecer', tom='[confident, clear, unhurried voice]'),
    F('c', 'Como conferir essa hipótese sem voar o drone?', 'detalhe', 'Nada se mexe; o ponto de interrogação pulsa.', 'h:escuta/curiosa d:pensar b:pensar', 'tudo', 'pôr a hipótese à prova', 'lugar-vazio', 'notacao', pausa=3),
    F('n', 'Substituir as coordenadas da reta na equação do plano dá uma equação só em t. Dois t mais t mais dois t é cinco t, e cinco t igual a quarenta dá t igual a oito. Com quarenta, o drone teria passado muito do plano.', 'detalhe', 'Embaixo: x = 2t, y = t, z = 2t; depois 2t + t + 2t = 5t = 40 e t = 8; o “t = 40?” fica riscado.', '', 'eixos', 'resolver por substituição', 'aparecer', 'notacao'),
    F('t', 'Isso vale para qualquer direção a, b, c que sai da origem: a soma dá t vezes a mais b mais c, e o t é o número do plano dividido por essa soma, desde que ela não seja zero.', 'detalhe', 'A generalização: P = t · (a, b, c) ⇒ x + y + z = t(a + b + c), t = d ÷ (a + b + c), com “a + b + c ≠ 0” embaixo.', '', 'conta', 'generalizar', 'aparecer', 'notacao'),
    F('t', 'A Debinha levou ao quadro de fronteira uma afirmação: o ponto em que o drone fura o plano sempre tem coordenadas inteiras.', 'medio', 'O quadro de fronteira com as três áreas fixas; na área Afirmação: “O ponto de encontro tem coordenadas inteiras.”', 'b:apontar-e', 'conta', 'pôr a afirmação à prova', 'aparecer', 'quadro-de-fronteira'),
    F('n', 'Com o plano quarenta, o ponto é dezesseis, oito, dezesseis: confirma. Com o plano quarenta e dois, cinco t igual a quarenta e dois dá t igual a oito vírgula quatro, e o ponto tem vírgula.', 'detalhe', 'Na área Casos: plano 40 → (16, 8, 16) com um visto verde; plano 42 → t = 8,4 e (16,8; 8,4; 16,8) com um x vermelho.', '', 'afirmação', 'testar o contraexemplo', 'comparar', 'quadro-de-fronteira'),
    F('c', 'Que condição deixa a afirmação verdadeira?', 'medio', 'Nada se mexe; a área Condição, vazia, pulsa.', 'h:escuta/curiosa d:pensar b:pensar', 'tudo', 'achar a condição', 'lugar-vazio', 'quadro-de-fronteira', pausa=3),
    X('u', 'Agora clique em Próxima parte.'),
   ]),
   C('Mudar o número do plano', [H, D, B], 'laboratorio-de-robotica-visionario', FIG_ESCOLA,
     ['eixos-tridimensionais', 'notacao-algebrica', 'cartao-do-plano', 'desenho-do-jogo'],
     'o desenho do jogo com a reta t vezes um, dois, três, o plano quarenta e dois e o ponto P na origem, e o cartão do plano ao lado: a aposta fica com quem assiste', [
    F('w', 'Na condição do quadro, o número do plano precisa ser múltiplo da soma das coordenadas da direção. Agora o drone vai na direção dois, dois, um, e o plano muda de vinte para quarenta e cinco.', 'conjunto', 'Laboratório; no notebook, P = t · (2, 2, 1) e dois planos: x + y + z = 20 e x + y + z = 45. Dedé e Debinha à bancada. Helena à esquerda.', 'h:apresentar/curiosa d:sentado b:repouso', 'notebook', 'situar e fechar a condição', 'aparecer', 'cena'),
    F('e', 'A Debinha foi andando com o ponto no desenho, um segundo de cada vez, e somando: cinco, dez, quinze, vinte. No vinte, t igual a quatro. Para quarenta e cinco, seguiu até t igual a nove.', 'comparacao', 'Na metade esquerda, o desenho com o ponto subindo pela reta e o mostrador: 5, 10, 15, 20 → t = 4; depois até 45 → t = 9.', '', 'notebook', 'mostrar o método 1', 'trajeto', 'desenho-da-debinha'),
    F('e', 'O Dedé escreveu cinco t igual ao número do plano. Se o número do plano muda, o t muda na mesma proporção. Vinte dividido por cinco, quatro; quarenta e cinco dividido por cinco, nove.', 'comparacao', 'Na metade direita, na mesma altura: 5t = d, t = d ÷ 5; 20 ÷ 5 = 4 e 45 ÷ 5 = 9.', '', 'desenho da Debinha', 'mostrar o método 2', 'aparecer', 'conta-do-dede'),
    F('c', 'E se a reta não saísse da origem, as duas contas ainda dariam o mesmo t?', 'comparacao', 'As duas metades paradas; a reta ganha um ponto de partida fora da origem, piscando.', 'h:escuta/curiosa d:pensar b:pensar', 'tudo', 'testar o limite', 'lugar-vazio', 'conta-do-dede', pausa=3),
    F('t', 'O desenho da Debinha continua funcionando, porque ela soma o ponto de verdade. A divisão do Dedé precisa de um ajuste: a soma ganha o número do ponto de partida, e a proporção só vale quando a reta sai da origem.', 'comparacao', 'Na metade esquerda, um visto; na direita, 5t vira 3 + 5t, e “sai da origem” aparece embaixo da proporção.', '', 'as duas metades', 'mostrar o limite', 'comparar', 'duas-estrategias'),
    F('p', 'O método do Dedé chega a qualquer plano sem andar ponto a ponto; o desenho da Debinha mostra o ponto atravessando e serve de conferência.', 'comparacao', 'As duas metades lado a lado; embaixo da do Dedé, “qualquer plano, sem andar”; embaixo da da Debinha, “conferir no desenho”.', '', 'as duas estratégias', 'comparar estratégias', 'comparar', 'duas-estrategias'),
    F('u', 'Agora é a sua vez. O plano tem três passos: substituir, achar t e conferir no desenho.', 'medio', 'Fusão para o palco do jogo da aula 25; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Substituir”, “Achar t”, “Conferir no desenho”.', 'h:apresentar/curiosa', 'palco', 'ponte', 'troca-estado', 'palco-do-jogo', transicao='fusao'),
    F('e', 'O ponto P anda na reta t vezes um, dois, três, e o plano é xis mais ípsilon mais zê igual a quarenta e dois.', 'conjunto', 'Visual do jogo: os eixos, a reta t · (1, 2, 3) com marcas nos t inteiros, o triângulo do plano x + y + z = 42 e o ponto P na origem.', 'h:apontar-d/atencao', 'desenho', 'apresentar o caso', 'aparecer', 'desenho-do-jogo'),
    F('c', 'Antes de substituir, aposte: o t fica perto de quarenta e dois, perto de vinte e um ou abaixo de dez?', 'conjunto', 'O ponto P não sai da origem.', 'h:escuta/curiosa', 'tudo', 'passar a vez', 'lugar-vazio', 'desenho-do-jogo', pausa=3),
    X('u', 'Para descobrir, clique em Próxima parte.'),
   ]),
  ]),

 # ───────────── Aula 26 · o volume da pirâmide (jogo: aula_inv_piramide, base 9 × 6 e altura 2; base 4 × 9 e altura 2)
 26: dict(
  objetivo='Montar o prisma camada por camada, encher com a pirâmide de mesma base e mesma altura e escrever o volume da pirâmide como um terço do prisma, V = Ab · h ÷ 3, com a altura perpendicular à base; e prever como o volume muda quando só a base muda.',
  rever=('No vídeo: Três pirâmides de areia enchem o prisma. A altura é medida em pé, perpendicular à base.',
         'No vídeo: Com a mesma altura, o volume acompanha a área da base.'),
  clipes=[
   C('Quantas pirâmides enchem o prisma', [H, D, B, Zp], 'feira-de-ciencias-visionario', FIG_ESCOLA,
     ['prisma-de-acrilico', 'piramide-de-acrilico', 'areia-colorida', 'notacao-algebrica', 'prova-curta', 'quadro-de-fronteira'],
     'o quadro de fronteira com a pirâmide de aresta em pé e a de vértice no centro, e a condição escrita, parado, enquanto quem assiste explica a altura em voz alta', [
    F('w', 'Na feira de ciências, o grupo da Debinha tem dois recipientes de acrílico com a mesma base, cinco por quatro, e a mesma altura, três: um prisma e uma pirâmide.', 'conjunto', 'Bancada da feira; o prisma e a pirâmide de acrílico lado a lado, com “base 5 × 4” e “altura 3” nas etiquetas; Dedé com o saco de areia. Helena à esquerda.', 'h:apresentar/curiosa d:repouso b:apontar-d', 'bancada', 'situar', 'aparecer', 'cena'),
    F('t', 'O Dedé apostou que a pirâmide é a metade do prisma: o prisma tem sessenta, então a pirâmide teria trinta.', 'detalhe', 'Ao lado: prisma = 5 × 4 × 3 = 60 e “pirâmide = 30?”, escrito pelo Dedé.', 'd:pensar', 'recipientes', 'registrar a hipótese', 'aparecer', 'notacao'),
    F('c', 'Quantas pirâmides cheias você acha que enchem o prisma?', 'detalhe', 'Nada se mexe; o prisma vazio pulsa.', 'h:escuta/curiosa d:pensar b:pensar', 'tudo', 'prever', 'lugar-vazio', 'prisma-de-acrilico', pausa=3),
    F('n', 'A Debinha despejou. Três pirâmides de areia enchem o prisma. A pirâmide tem vinte, um terço de sessenta.', 'detalhe', 'A pirâmide cheia de areia vira três vezes dentro do prisma, cada despejo enchendo um terço; embaixo, 60 ÷ 3 = 20 e o “30?” riscado.', '', 'hipótese', 'testar', 'separar-juntar', 'prisma-de-acrilico'),
    F('n', 'Em símbolos, V igual a A índice b vezes h dividido por três. O V é o volume, A índice b é a área da base, e h é a altura. A altura é medida em pé, perpendicular à base.', 'detalhe', 'Embaixo: V = Ab · h ÷ 3, com “V: volume”, “Ab: área da base” e “h: altura, perpendicular à base” escritos embaixo de cada símbolo.', '', 'prisma cheio', 'notação com significado', 'aparecer', 'notacao'),
    F('n', 'Por que um terço vale sempre? Um cubo se divide em três pirâmides iguais, com o vértice num canto e a base numa face. Cada uma tem a base e a altura do cubo, então cada uma é um terço dele; nos outros prismas, compara-se fatia a fatia na mesma altura.', 'detalhe', 'Prova curta: um cubo se abre em três pirâmides iguais, uma de cada cor, com o mesmo vértice; embaixo, “cada uma = a³ ÷ 3”.', '', 'notação', 'provar', 'separar-juntar', 'prova-curta'),
    Z('E se a pirâmide tombar de lado, o volume muda?', 'medio', 'A pirâmide de acrílico deitada na bancada; o Zappy pousado na ponta dela.', 'h:escuta/curiosa', 'prova', 'propor o caso de fronteira'),
    F('t', 'Boa pergunta, Zappy! O volume não muda, mas a altura passa a contar a partir da face apoiada. A Debinha levou isso ao quadro de fronteira: para o volume, a altura é o comprimento de uma aresta inclinada.', 'medio', 'O quadro de fronteira com as três áreas fixas; na área Afirmação: “Para o volume, a altura é uma aresta lateral.”', 'b:apontar-e', 'pirâmide deitada', 'pôr a afirmação à prova', 'aparecer', 'quadro-de-fronteira', ancora='Boa pergunta, Zappy!'),
    F('n', 'Numa pirâmide com o vértice bem em cima de um canto da base, aquela aresta está em pé e confirma. Com o vértice em cima do centro, toda aresta é inclinada e mais comprida que a altura.', 'detalhe', 'Na área Casos: a pirâmide de vértice sobre o canto, com a aresta em pé marcada como altura, e um visto; ao lado, a de vértice sobre o centro, com a aresta inclinada maior que a altura tracejada, e um x vermelho.', '', 'afirmação', 'testar o contraexemplo', 'comparar', 'quadro-de-fronteira'),
    F('c', 'Que condição a aresta precisa cumprir para ser a altura?', 'medio', 'Nada se mexe; a área Condição, vazia, pulsa.', 'h:escuta/curiosa d:pensar b:pensar', 'tudo', 'achar a condição', 'lugar-vazio', 'quadro-de-fronteira', pausa=3),
    X('u', 'Agora clique em Próxima parte.'),
   ]),
   C('Mudar só a base', [H, D, B], 'feira-de-ciencias-visionario', FIG_ESCOLA,
     ['embalagem', 'notacao-algebrica', 'cartao-do-plano', 'prisma-do-jogo'],
     'o prisma do jogo vazio, com a base de cinquenta e quatro cubinhos e a altura dois, e o cartão do plano ao lado: a aposta fica com quem assiste', [
    F('w', 'A condição do quadro é a aresta ficar em pé, perpendicular à base. Agora o grêmio vai vender chocolate em embalagens em forma de pirâmide, todas com altura cinco: uma de base seis por cinco e outra de base seis por três.', 'conjunto', 'Bancada da feira; duas embalagens em forma de pirâmide, com “base 6 × 5” e “base 6 × 3” e “altura 5” nas etiquetas; Dedé e Debinha com um caderno. Helena à esquerda.', 'h:apresentar/curiosa d:repouso b:repouso', 'embalagens', 'situar e fechar a condição', 'aparecer', 'cena'),
    F('e', 'O Dedé calculou as duas do começo: trinta vezes cinco dividido por três, cinquenta; dezoito vezes cinco dividido por três, trinta.', 'comparacao', 'Na metade esquerda, as contas do Dedé: 30 · 5 ÷ 3 = 50 e 18 · 5 ÷ 3 = 30.', '', 'embalagens', 'mostrar o método 1', 'aparecer', 'contas-do-dede'),
    F('e', 'A Debinha olhou a razão. Com a mesma altura, o volume acompanha a área da base. A base foi de trinta para dezoito, três quintos dela, então o volume também fica com três quintos: de cinquenta para trinta.', 'comparacao', 'Na metade direita, na mesma altura: 18 ÷ 30 = 3/5, uma seta “× 3/5” da base para o volume, e 50 × 3/5 = 30.', '', 'contas do Dedé', 'mostrar o método 2', 'barra', 'razao-da-debinha'),
    F('c', 'E se a embalagem nova também fosse mais baixa, a razão das bases ainda bastaria?', 'comparacao', 'As duas metades paradas; a segunda embalagem encolhe na altura, piscando.', 'h:escuta/curiosa d:pensar b:pensar', 'tudo', 'testar o limite', 'lugar-vazio', 'razao-da-debinha', pausa=3),
    F('t', 'Não. Aí entram as duas razões, a das bases e a das alturas, multiplicadas. A conta do Dedé funciona sempre; a razão da Debinha mostra de uma vez como o volume responde, e com uma medida só mudando ela vai direto.', 'comparacao', 'Embaixo da da Debinha: “altura igual: só a razão das bases”; ao lado, “altura diferente: razão das bases × razão das alturas”.', '', 'as duas metades', 'comparar estratégias', 'comparar', 'duas-estrategias'),
    F('u', 'Agora é a sua vez. O plano tem três passos: o prisma, encher com a pirâmide e o volume.', 'medio', 'Fusão para o palco do jogo da aula 26; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “O prisma”, “Encher com a pirâmide”, “O volume”.', 'h:apresentar/curiosa', 'palco', 'ponte', 'troca-estado', 'palco-do-jogo', transicao='fusao'),
    F('e', 'O prisma tem base cinquenta e quatro e altura dois, e a pirâmide tem a mesma base e a mesma altura.', 'conjunto', 'Visual do jogo: a base de 9 × 6 cubinhos em perspectiva, sem nenhuma camada, e a pirâmide de areia ao lado.', 'h:apontar-d/atencao', 'prisma', 'apresentar o caso', 'aparecer', 'prisma-do-jogo'),
    F('c', 'Antes de montar, aposte: o volume da pirâmide fica abaixo de cinquenta e quatro, dá cinquenta e quatro ou passa?', 'conjunto', 'Nenhuma camada aparece.', 'h:escuta/curiosa', 'tudo', 'passar a vez', 'lugar-vazio', 'prisma-do-jogo', pausa=3),
    X('u', 'Para descobrir, clique em Próxima parte.'),
   ]),
  ]),

 # ───────────── Aula 27 · a balança e o código de símbolos (jogo: aula_con_codigo, 2 peças e 8 = 14; 34 e 26)
 27: dict(
  objetivo='Achar o valor escondido tirando o mesmo dos dois lados da balança e repartindo o resto, escrever a equação com o significado de cada letra, dizer em que operações a solução não muda e descobrir dois símbolos a partir da pista com um símbolo só, conferindo os valores em todas as pistas.',
  rever=('No vídeo: Tirar o mesmo dos dois lados mantém a balança reta. Dividir só vale por um número que não é zero.',
         'No vídeo: Comece pela pista que tem um símbolo só, e confira os valores em todas as pistas.'),
  clipes=[
   C('Duas baterias e um controle', [H, D, B], 'laboratorio-de-robotica-visionario', FIG_ESCOLA,
     ['balanca-de-pratos', 'bateria', 'notacao-algebrica', 'quadro-de-fronteira'],
     'o quadro de fronteira com a equação multiplicada por dois e por zero, parado, enquanto quem assiste diz a condição em voz alta', [
    F('w', 'Na robótica, o Dedé pesou duas baterias iguais junto com o controle do drone, de sessenta gramas: a balança marcou duzentos gramas.', 'conjunto', 'Laboratório; uma balança de pratos: num prato, duas baterias iguais e o controle com “60 g”; no outro, pesos que somam 200 g. Dedé e Debinha diante da balança. Helena à esquerda.', 'h:apresentar/curiosa d:repouso b:repouso', 'balança', 'situar', 'aparecer', 'cena'),
    V('b', 'Duzentos dividido por dois: aposto em cem gramas por bateria.', 'detalhe', 'Debinha fala, escrevendo ao lado: “200 ÷ 2 = 100?”; nada mais se mexe.', 'h:escuta/curiosa d:repouso', 'balança', 'a aposta da Debinha', 'aparecer', tom='[confident, clear, unhurried voice]'),
    F('c', 'Essa hipótese passa no teste?', 'detalhe', 'Nada se mexe; o ponto de interrogação pulsa.', 'h:escuta/curiosa d:pensar b:pensar', 'tudo', 'pôr a hipótese à prova', 'lugar-vazio', 'notacao', pausa=3),
    F('n', 'Cem mais cem mais sessenta dá duzentos e sessenta, e não duzentos. Dividir por dois repartiu também o controle.', 'detalhe', 'Embaixo: 100 + 100 + 60 = 260 ≠ 200, com o controle tremendo no prato.', '', 'hipótese', 'testar', 'aparecer', 'notacao'),
    F('n', 'Em símbolos, dois b mais sessenta é igual a duzentos. O b é o peso de uma bateria, dois b são as duas, e o sessenta é o controle.', 'detalhe', 'Embaixo da balança: 2b + 60 = 200, com “b: uma bateria”, “2b: as duas” e “60: o controle” escritos embaixo de cada parte.', '', 'balança', 'notação com significado', 'aparecer', 'notacao'),
    F('n', 'Tirar o mesmo dos dois lados mantém a balança reta. Sem os sessenta gramas, dois b é igual a cento e quarenta, e dividindo os dois lados por dois, cada bateria pesa setenta. Dividir só vale por um número que não é zero.', 'detalhe', 'O controle sai de um prato e 60 g saem do outro; a balança continua reta; embaixo, 2b = 140 e b = 70, com “÷ 2, e 2 ≠ 0”.', '', 'equação', 'justificar a operação', 'separar-juntar', 'balanca-de-pratos'),
    F('t', 'O Dedé levou ao quadro de fronteira uma afirmação parecida: multiplicar os dois lados pelo mesmo número nunca muda a solução.', 'medio', 'O quadro de fronteira com as três áreas fixas; na área Afirmação: “Multiplicar os dois lados pelo mesmo número não muda a solução.”', 'd:apontar-e', 'balança', 'pôr a afirmação à prova', 'aparecer', 'quadro-de-fronteira'),
    F('n', 'Vezes dois: quatro b mais cento e vinte igual a quatrocentos ainda dá setenta. Vezes zero: zero igual a zero, e aí qualquer peso serve.', 'detalhe', 'Na área Casos: × 2 → 4b + 120 = 400, b = 70, com um visto; × 0 → 0 = 0, “qualquer b”, com um x vermelho.', '', 'afirmação', 'testar o contraexemplo', 'comparar', 'quadro-de-fronteira'),
    F('c', 'Que condição o número precisa cumprir?', 'medio', 'Nada se mexe; a área Condição, vazia, pulsa.', 'h:escuta/curiosa d:pensar b:pensar', 'tudo', 'achar a condição', 'lugar-vazio', 'quadro-de-fronteira', pausa=3),
    X('u', 'Agora clique em Próxima parte.'),
   ]),
   C('A pista que tem um símbolo só', [H, D, B], 'quarto-da-debinha-visionario', FIG_CASA,
     ['notebook', 'cadeado-de-simbolos', 'notacao-algebrica', 'cartao-do-plano', 'balanca-do-jogo'],
     'a balança do jogo com as duas peças e os oito cubinhos de um lado e catorze do outro, sem nenhum cubinho tirado, e o cartão do plano ao lado: a aposta fica com quem assiste', [
    F('w', 'A condição do quadro é o número não ser zero. Agora a Debinha testa o jogo do Dedé, e a porta da fase tem um cadeado com duas pistas: triângulo mais triângulo dá quarenta e quatro, e triângulo mais círculo dá trinta.', 'conjunto', 'Quarto da Debinha; ela com o notebook; na tela, a porta com “▲ + ▲ = 44” e “▲ + ● = 30”; Dedé sentado ao lado. Helena à esquerda.', 'h:apresentar/curiosa b:sentado d:sentado', 'notebook', 'situar e fechar a condição', 'aparecer', 'cena'),
    F('e', 'A Debinha foi tentando pares que dão trinta: quinze e quinze servem na segunda pista. Mas na primeira, quinze mais quinze dá trinta, e não quarenta e quatro.', 'comparacao', 'Na metade esquerda, a tentativa: ▲ = 15, ● = 15; a pista 2 com um visto, a pista 1 com 15 + 15 = 30 ≠ 44 e um x.', '', 'notebook', 'mostrar o método 1', 'aparecer', 'tentativa-da-debinha'),
    F('e', 'O Dedé começou pela pista que tem um símbolo só: dois triângulos dão quarenta e quatro, então cada um vale vinte e dois. Daí, o círculo vale trinta menos vinte e dois, oito.', 'comparacao', 'Na metade direita, na mesma altura: 2▲ = 44, ▲ = 22; depois ● = 30 − 22 = 8.', '', 'tentativa da Debinha', 'mostrar o método 2', 'aparecer', 'pistas-do-dede'),
    F('p', 'Comece pela pista que tem um símbolo só, e confira os valores em todas as pistas. A tentativa pode acertar uma pista por sorte; a ordem do Dedé serve para qualquer código assim, porque cada pista resolvida vira um número conhecido na próxima.', 'comparacao', 'As duas metades lado a lado; embaixo da do Dedé, “uma incógnita por vez” e um visto em cada pista.', '', 'as duas estratégias', 'comparar estratégias', 'comparar', 'duas-estrategias'),
    F('c', 'E se nenhuma pista tivesse um símbolo só?', 'comparacao', 'As pistas trocam para “▲ + ● = 30” e “▲ − ● = 14”, piscando.', 'h:escuta/curiosa d:pensar b:pensar', 'tudo', 'testar o limite', 'lugar-vazio', 'pistas-do-dede', pausa=3),
    F('t', 'Aí se somam ou se subtraem as pistas para sobrar um símbolo só, e o método continua.', 'comparacao', 'As duas pistas se somam: 2▲ = 44, e o método segue igual.', '', 'pistas', 'mostrar o alcance', 'separar-juntar', 'pistas-do-dede'),
    F('u', 'Agora é a sua vez, primeiro com a balança. O plano tem três passos: tirar o oito, repartir e conferir.', 'medio', 'Fusão para o palco do jogo da aula 27; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Tirar o 8”, “Repartir”, “Conferir”.', 'h:apresentar/curiosa', 'palco', 'ponte', 'troca-estado', 'palco-do-jogo', transicao='fusao'),
    F('e', 'São duas peças iguais e mais oito cubinhos, equilibrando catorze.', 'conjunto', 'Visual do jogo: a balança com as duas peças e oito cubinhos num prato e catorze cubinhos no outro, reta.', 'h:apontar-d/atencao', 'balança', 'apresentar o caso', 'aparecer', 'balanca-do-jogo'),
    F('c', 'Antes de tirar, aposte: cada peça vale mais ou menos que a metade de catorze?', 'conjunto', 'Nenhum cubinho sai.', 'h:escuta/curiosa', 'tudo', 'passar a vez', 'lugar-vazio', 'balanca-do-jogo', pausa=3),
    X('u', 'Para descobrir, clique em Próxima parte.'),
   ]),
  ]),

 # ───────────── Aula 28 · média contra mediana (jogo: aula_con_mediana, 15, 4 e 11; a fila 2, 12, 13 com o 13 virando 34)
 28: dict(
  objetivo='Pôr três medidas em ordem e achar a mediana, o valor do meio, distinguindo-a da média, a soma repartida; dizer quando a mediana é o termo do meio da lista ordenada; e prever o que muda em cada uma quando uma ponta cresce muito.',
  rever=('No vídeo: A mediana é o valor do meio, com a lista em ordem.',
         'No vídeo: Enquanto a ordem não muda, o meio não muda.'),
  clipes=[
   C('O tempo típico do aplicativo', [H, D, B, Zp], 'sala-do-ensino-medio', FIG_ESCOLA,
     ['celular', 'barra-de-medida', 'notacao-algebrica', 'quadro-de-fronteira'],
     'o quadro de fronteira com os quatro tempos em ordem e o meio entre o nove e o vinte, parado, enquanto quem assiste diz a condição em voz alta', [
    F('w', 'Para o trabalho de estatística, o Dedé anotou quanto o carro do aplicativo levou para chegar em três dias: oito, vinte e cinco e nove minutos.', 'conjunto', 'Sala do Ensino Médio; no celular do Dedé, três corridas: 8 min, 25 min e 9 min. Debinha ao lado. Helena à esquerda.', 'h:apresentar/curiosa d:repouso b:repouso', 'celular', 'situar', 'aparecer', 'cena'),
    F('t', 'Ele resumiu com o do meio da lista escrita: vinte e cinco minutos.', 'detalhe', 'Três barras na ordem anotada, 8, 25 e 9, com o 25 circulado.', 'd:apontar-d', 'celular', 'registrar a hipótese', 'aparecer', 'barra-de-medida'),
    F('c', 'Vinte e cinco minutos é um tempo típico dessa espera?', 'detalhe', 'Nada se mexe.', 'h:escuta/curiosa d:pensar b:pensar', 'tudo', 'pôr a hipótese à prova', 'lugar-vazio', 'barra-de-medida', pausa=3),
    F('n', 'A Debinha pôs em ordem: oito, nove, vinte e cinco. A mediana é o valor do meio, com a lista em ordem: nove.', 'detalhe', 'As barras trocam de lugar até ficar 8, 9, 25; a do meio, 9, ganha contorno.', '', 'hipótese', 'testar', 'mover', 'barra-de-medida'),
    F('n', 'Em símbolos, com xis índice um menor ou igual a xis índice dois menor ou igual a xis índice três, a mediana é xis índice dois. A média, xis barra, é a soma dividida por três: oito mais vinte e cinco mais nove dá quarenta e dois, e a média é catorze.', 'detalhe', 'Embaixo: x₁ ≤ x₂ ≤ x₃, “mediana = x₂”; x̄ = (x₁ + x₂ + x₃) ÷ 3 = 42 ÷ 3 = 14, com “x̄: a média” embaixo; uma linha tracejada na altura 14 cruza as barras.', '', 'barras', 'notação com significado', 'aparecer', 'notacao'),
    F('t', 'Um dia ruim puxou a média para cima, e a mediana nem sentiu. Para ene medidas, com ene ímpar, a mediana é o termo de posição ene mais um sobre dois, depois de ordenar.', 'detalhe', 'A barra de 25 pulsa e a linha da média sobe; ao lado, “n ímpar: posição (n + 1) ÷ 2”.', '', 'barras', 'generalizar', 'comparar', 'notacao'),
    Z('E se fossem quatro corridas, qual seria o tempo do meio?', 'medio', 'O Zappy pousado na ponta da barra de 25.', 'h:escuta/curiosa', 'barras', 'propor o caso de fronteira'),
    F('t', 'Boa pergunta, Zappy! O Dedé levou ao quadro de fronteira esta afirmação: com as medidas em ordem, a mediana é a medida do meio da lista.', 'medio', 'O quadro de fronteira com as três áreas fixas; na área Afirmação: “A mediana é a medida do meio da lista ordenada.”', 'd:apontar-e', 'barras', 'pôr a afirmação à prova', 'aparecer', 'quadro-de-fronteira', ancora='Boa pergunta, Zappy!'),
    F('n', 'Com oito, nove e vinte e cinco, confirma. Com uma quarta corrida de vinte minutos, a lista oito, nove, vinte, vinte e cinco não tem uma medida no meio: a mediana é a média das duas centrais, catorze e meio.', 'detalhe', 'Na área Casos: 8, 9, 25 com um visto; 8, 9, 20, 25 com o meio entre o 9 e o 20 e (9 + 20) ÷ 2 = 14,5, com um x vermelho.', '', 'afirmação', 'testar o contraexemplo', 'comparar', 'quadro-de-fronteira'),
    F('c', 'Que condição deixa a afirmação verdadeira?', 'medio', 'Nada se mexe; a área Condição, vazia, pulsa.', 'h:escuta/curiosa d:pensar b:pensar', 'tudo', 'achar a condição', 'lugar-vazio', 'quadro-de-fronteira', pausa=3),
    X('u', 'Agora clique em Próxima parte.'),
   ]),
   C('O vídeo que viralizou', [H, D, B], 'quarto-do-dede-visionario', FIG_CASA,
     ['notebook', 'barra-de-medida', 'notacao-algebrica', 'cartao-do-plano', 'barras-do-jogo'],
     'as três barras do jogo fora de ordem, quinze, quatro e onze, com o cartão do plano ao lado: a aposta fica com quem assiste', [
    F('w', 'A condição do quadro é o número de medidas ser ímpar. Agora, no canal do Dedé, três vídeos tiveram duzentas, trezentas e quatrocentas visualizações. Um viralizou, e as quatrocentas viraram mil e trezentas.', 'conjunto', 'Quarto do Dedé; no notebook, três barras de 200, 300 e 400 visualizações, e a de 400 cresce até 1300; Debinha ao lado. Helena à esquerda.', 'h:apresentar/curiosa d:sentado b:repouso', 'notebook', 'situar e fechar a condição', 'aparecer', 'cena'),
    F('e', 'O Dedé refez tudo: pôs em ordem, somou e dividiu. A mediana ficou trezentas, e a média foi de trezentas para seiscentas.', 'comparacao', 'Na metade esquerda, as contas do Dedé: 200, 300, 1300 em ordem; (200 + 300 + 1300) ÷ 3 = 600.', '', 'notebook', 'mostrar o método 1', 'aparecer', 'contas-do-dede'),
    F('e', 'A Debinha pensou antes de contar. Só a maior mudou, e ela continua sendo a maior. Enquanto a ordem não muda, o meio não muda. A soma cresceu novecentas, e, repartida em três, a média sobe trezentas.', 'comparacao', 'Na metade direita, na mesma altura: a barra do meio parada com um cadeado; a ponta cresce + 900, e + 900 ÷ 3 = + 300 aparece ao lado da média.', '', 'contas do Dedé', 'mostrar o método 2', 'barra', 'barras-da-debinha'),
    F('c', 'E se o vídeo de trezentas tivesse perdido quase tudo e ficado com cem?', 'comparacao', 'As duas metades paradas; a barra do meio pisca, encolhendo até 100.', 'h:escuta/curiosa d:pensar b:pensar', 'tudo', 'testar o limite', 'lugar-vazio', 'barras-da-debinha', pausa=3),
    F('t', 'Aí a ordem muda: o cem vai para a ponta, e a mediana passa a ser outra medida. A conta do Dedé funciona sempre; o jeito da Debinha mostra por que uma ponta mexe tanto na média e nada no meio.', 'comparacao', 'A barra de 100 desliza para a esquerda; o cadeado do meio abre; embaixo, “a ordem mudou”.', '', 'as duas metades', 'comparar estratégias', 'comparar', 'duas-estrategias'),
    F('u', 'Agora é a sua vez. O plano tem dois passos: pôr em ordem e achar a do meio.', 'medio', 'Fusão para o palco do jogo da aula 28; o cartão do plano aparece à direita com duas linhas, acesas uma de cada vez: “Pôr em ordem”, “Achar a do meio”.', 'h:apresentar/curiosa', 'palco', 'ponte', 'troca-estado', 'palco-do-jogo', transicao='fusao'),
    F('e', 'As medidas são quinze, quatro e onze.', 'conjunto', 'Visual do jogo: três barras fora de ordem, 15, 4 e 11, aparecendo quando nomeadas.', 'h:apontar-d/atencao', 'barras', 'apresentar o caso', 'aparecer', 'barras-do-jogo'),
    F('c', 'Antes de ordenar, aposte: a média fica acima ou abaixo da mediana?', 'conjunto', 'Nenhuma barra se mexe.', 'h:escuta/curiosa', 'tudo', 'passar a vez', 'lugar-vazio', 'barras-do-jogo', pausa=3),
    X('u', 'Para descobrir, clique em Próxima parte.'),
   ]),
  ]),

 # ───────────── Aula 29 · soma e diferença (jogo: aula_inv_barras, soma 33 e diferença 15; soma 40 e diferença 18)
 29: dict(
  objetivo='Achar dois números pela soma e pela diferença tirando a diferença, repartindo e devolvendo o pedaço ao maior, ligar as barras ao sistema m + t = S, m − t = D, justificar que o maior é a metade da soma mais a metade da diferença e conferir o par nas duas condições.',
  rever=('No vídeo: Sem o pedaço da diferença, sobram duas barras iguais.',
         'No vídeo: O maior é a metade da soma mais a metade da diferença.'),
  clipes=[
   C('As rifas da formatura', [H, D, B], 'sala-do-gremio-visionario', FIG_ESCOLA,
     ['bloco-de-rifas', 'modelo-de-barras', 'notacao-algebrica', 'quadro-de-fronteira'],
     'o quadro de fronteira com a soma dobrada e a diferença que ficou, parado, enquanto quem assiste diz a condição em voz alta', [
    F('w', 'Para a viagem de formatura, os dois turnos venderam juntos cento e dez rifas, e a manhã vendeu vinte a mais que a tarde.', 'conjunto', 'Sala do grêmio; o cartaz da viagem com “110 rifas” e “manhã: 20 a mais”; Dedé e Debinha com os blocos de rifa. Helena à esquerda.', 'h:apresentar/curiosa d:repouso b:repouso', 'cartaz', 'situar', 'aparecer', 'cena'),
    V('b', 'Divido ao meio: cinquenta e cinco rifas para cada turno.', 'detalhe', 'Debinha fala, escrevendo ao lado: “110 ÷ 2 = 55 e 55?”; nada mais se mexe.', 'h:escuta/curiosa d:repouso', 'cartaz', 'o plano da Debinha', 'aparecer', tom='[confident, clear, unhurried voice]'),
    F('c', 'Cinquenta e cinco e cinquenta e cinco passam nas duas condições?', 'detalhe', 'Nada se mexe; o ponto de interrogação pulsa.', 'h:escuta/curiosa d:pensar b:pensar', 'tudo', 'pôr a hipótese à prova', 'lugar-vazio', 'notacao', pausa=3),
    F('n', 'A soma passa, mas a diferença dá zero, e não vinte. Nas barras, a da manhã é a da tarde mais um pedaço de vinte. Sem o pedaço da diferença, sobram duas barras iguais: cento e dez menos vinte, noventa, e cada uma tem quarenta e cinco.', 'detalhe', 'Duas barras: a da tarde e a da manhã com um pedaço de 20 a mais; o pedaço sai, sobram duas barras iguais; embaixo, 110 − 20 = 90 e 90 ÷ 2 = 45.', '', 'hipótese', 'testar e modelar', 'separar-juntar', 'modelo-de-barras'),
    F('n', 'Em símbolos, eme mais tê igual a cento e dez e eme menos tê igual a vinte; eme é a manhã, e tê, a tarde. Somando as duas equações, dois eme é cento e trinta, e eme é sessenta e cinco. A tarde fica com quarenta e cinco.', 'detalhe', 'Embaixo das barras: m + t = 110 e m − t = 20, com “m: manhã” e “t: tarde” embaixo; a soma das equações: 2m = 130, m = 65, t = 45.', '', 'barras', 'notação e prova', 'aparecer', 'notacao'),
    F('t', 'Isso vale para qualquer soma S e diferença D: eme é S mais D sobre dois, e tê, S menos D sobre dois.', 'detalhe', 'A generalização: m = (S + D) ÷ 2 e t = (S − D) ÷ 2.', '', 'conta', 'generalizar', 'aparecer', 'notacao'),
    F('t', 'O Dedé levou ao quadro de fronteira uma afirmação: se a soma dobra, o maior dobra.', 'medio', 'O quadro de fronteira com as três áreas fixas; na área Afirmação: “Se a soma dobra, o maior dobra.”', 'd:apontar-e', 'conta', 'pôr a afirmação à prova', 'aparecer', 'quadro-de-fronteira'),
    F('n', 'Com soma duzentos e vinte e diferença quarenta, o maior é cento e trinta, o dobro: confirma. Com soma duzentos e vinte e a diferença ainda vinte, o maior é cento e vinte, e não cento e trinta.', 'detalhe', 'Na área Casos: S = 220, D = 40 → maior 130, com um visto; S = 220, D = 20 → maior 120, com um x vermelho.', '', 'afirmação', 'testar o contraexemplo', 'comparar', 'quadro-de-fronteira'),
    F('c', 'Que condição deixa a afirmação verdadeira?', 'medio', 'Nada se mexe; a área Condição, vazia, pulsa.', 'h:escuta/curiosa d:pensar b:pensar', 'tudo', 'achar a condição', 'lugar-vazio', 'quadro-de-fronteira', pausa=3),
    X('u', 'Agora clique em Próxima parte.'),
   ]),
   C('Direto ao maior', [H, D, B], 'sala-do-gremio-visionario', FIG_ESCOLA,
     ['modelo-de-barras', 'notacao-algebrica', 'cartao-do-plano', 'barras-do-jogo'],
     'as barras do jogo com a chave juntos trinta e três e o pedaço quinze ainda na barra do maior, e o cartão do plano ao lado: a aposta fica com quem assiste', [
    F('w', 'A condição do quadro é a diferença dobrar junto. Agora o grêmio fechou o caixa: dois sabores de bolo somaram sessenta fatias vendidas, e o de chocolate vendeu dezesseis a mais.', 'conjunto', 'Sala do grêmio; no quadro branco, “60 fatias” e “chocolate: 16 a mais”; Dedé e Debinha à mesa. Helena à esquerda.', 'h:apresentar/curiosa d:repouso b:repouso', 'quadro', 'situar e fechar a condição', 'aparecer', 'cena'),
    F('e', 'A Debinha foi pelas barras: tirou o pedaço, sessenta menos dezesseis, quarenta e quatro; repartiu, vinte e dois cada; e devolveu o pedaço: o chocolate vendeu trinta e oito.', 'comparacao', 'Na metade esquerda, as barras da Debinha: o pedaço de 16 sai, 60 − 16 = 44, 44 ÷ 2 = 22, e o pedaço volta: 22 + 16 = 38.', '', 'quadro', 'mostrar o método 1', 'separar-juntar', 'barras-da-debinha'),
    F('e', 'O Dedé foi direto. O maior é a metade da soma mais a metade da diferença: trinta mais oito, trinta e oito.', 'comparacao', 'Na metade direita, na mesma altura: maior = S ÷ 2 + D ÷ 2 = 30 + 8 = 38.', '', 'barras da Debinha', 'mostrar o método 2', 'aparecer', 'conta-do-dede'),
    F('c', 'Por que é a metade da diferença, e não a diferença inteira?', 'comparacao', 'As duas metades paradas; o pedaço de 16 pisca nas barras.', 'h:escuta/curiosa d:pensar b:pensar', 'tudo', 'justificar', 'lugar-vazio', 'barras-da-debinha', pausa=3),
    F('r', 'Porque a metade da soma divide o pedaço também: metade dele ficou em cada barra. Para o maior, falta a outra metade. As barras da Debinha mostram isso; a conta do Dedé é a mesma ideia escrita uma vez, para qualquer soma e qualquer diferença.', 'comparacao', 'O pedaço de 16 se parte em dois de 8, um em cada barra; a barra do maior recebe o outro 8; embaixo, “S ÷ 2 + D ÷ 2 = (S + D) ÷ 2”.', '', 'as duas metades', 'comparar estratégias', 'comparar', 'duas-estrategias'),
    F('u', 'Agora é a sua vez. O plano tem três passos: tirar a diferença, repartir e achar o maior.', 'medio', 'Fusão para o palco do jogo da aula 29; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Tirar a diferença”, “Repartir”, “Achar o maior”.', 'h:apresentar/curiosa', 'palco', 'ponte', 'troca-estado', 'palco-do-jogo', transicao='fusao'),
    F('e', 'Juntos são trinta e três, e o maior tem o pedaço quinze a mais.', 'conjunto', 'Visual do jogo: as duas barras com a chave “juntos: 33” e o pedaço 15 na barra do maior.', 'h:apontar-d/atencao', 'barras', 'apresentar o caso', 'aparecer', 'barras-do-jogo'),
    F('c', 'Antes de tirar o pedaço, aposte: o menor é maior ou menor que a diferença?', 'conjunto', 'O pedaço não sai da barra.', 'h:escuta/curiosa', 'tudo', 'passar a vez', 'lugar-vazio', 'barras-do-jogo', pausa=3),
    X('u', 'Para descobrir, clique em Próxima parte.'),
   ]),
  ]),
}
