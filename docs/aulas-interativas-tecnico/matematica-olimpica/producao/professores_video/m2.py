"""Módulos 2 e 3 do curso para professores e educadores: aulas 6 a 10 (fala e folha do storyboard; ver `__init__.py`).

Ensinar argumentação antes da segunda fase (Visionário, 1º ano do Ensino Médio), organizar retomada, variação e
avaliação reservada (Inventor, 7º ano), acessibilidade sem baixar o desafio (Construtor, 5º ano), revisar o problema e o
gabarito antes da aula (Arquiteto, 9º ano) e conduzir uma unidade completa, do diagnóstico ao recado para a família
(Visionário, 2º ano do Ensino Médio).

Problemas de verdade da idade da turma (autorais ou clássicos, no estilo das provas, todos conferidos): o tabuleiro de
xadrez sem dois cantos opostos (não dá para cobrir com dominós: cada dominó cobre uma casa de cada cor, e os cantos
tirados são da mesma cor), os apertos de mão e o campeonato de seis times (quinze jogos; trinta é a contagem dobrada), os
triângulos da figura com dois segmentos saindo do mesmo vértice (seis), as duas moedas (uma cara e uma coroa tem
probabilidade de metade; o gabarito baixado dizia um terço) e os números pares de três algarismos diferentes com um a
cinco (vinte e quatro; trinta é a "metade" que não vale).

Vozes: o Zappy não aparece neste módulo. O Dedé fala na aula 6, clipe 2, e na aula 8, clipe 1; a Debinha, na aula 7,
clipe 1, na aula 9, clipe 1, e na aula 10, clipe 3.
"""
from . import BA, BC, BI, BV, DA, DC, DI, DV, C, F, J, V, X  # noqa: F401

AULAS = {
 # ───────────── Aula 6 · Ensinar argumentação antes da segunda fase (turma do 1º ano do Ensino Médio, Visionário)
 6: dict(
  id='ensinar-argumentacao-antes-da-segunda-fase',
  turma='visionario',
  objetivo='Ensinar a turma a passar das tentativas para uma razão que vale sempre, com uma rubrica de três evidências (a propriedade geral, o que ela implica no caso e a conclusão ligada às duas), que aceita caminhos diferentes e não premia o tamanho do texto.',
  teoria='Uma justificativa torna as relações verificáveis por outra pessoa. Na segunda fase da OBMEP, as questões são discursivas: o caminho escrito é parte da solução. Comece pela fala e pelo desenho e passe para o registro escrito. Peça que a turma explique por que os casos cobrem todas as possibilidades, por que uma propriedade se conserva ou por que um limite não pode ser ultrapassado. Exemplos mostram um padrão, mas não provam o caso geral; numa impossibilidade, o argumento é uma propriedade que vale sempre. Use rubricas por evidência, não por extensão, e aceite métodos diferentes que acertam a passagem decisiva. Um exemplo resolvido pode modelar a escrita; a avaliação pede outro problema.',
  experiencia='Escolha um problema de provar da sua turma e escreva uma rubrica de três evidências, com um exemplo de resposta que atende a cada uma e outro que atende só em parte.',
  criterio='A rubrica descreve a passagem decisiva do argumento, aceita caminhos diferentes e não conta o tamanho do texto nem a quantidade de exemplos.',
  clipes=[
   C('A resposta certa com nota baixa', 'visionario', [J, DV, BV], 'sala-de-aula',
     ['prova-da-segunda-fase', 'tres-evidencias'],
     'as três evidências da rubrica paradas, nenhuma marcada, enquanto quem assiste pensa na última correção de um problema de provar', [
    F('w', 'No ano passado, uma aluna minha do primeiro ano do médio passou para a segunda fase da OBMEP.', 'conjunto', 'Sala do Ensino Médio; no mural, o cartaz “OBMEP · 2ª fase”; a turma em silhuetas; o Dedé e a Debinha na frente.', 'j:apresentar/curiosa d:sentado b:sentado', 'turma', 'situar', 'aparecer', 'prova-da-segunda-fase'),
    F('t', 'Num problema de mostrar que algo era impossível, ela escreveu: tentei de vários jeitos e não deu. Ganhou poucos pontos.', 'detalhe', 'Uma folha de resposta discursiva com várias tentativas desenhadas e, embaixo, “não dá”; ao lado, uma pontuação baixa.', '', 'mural', 'mostrar o efeito', 'aparecer', 'prova-da-segunda-fase'),
    F('n', 'A segunda fase é discursiva: seis questões em três horas, sem calculadora, e conta o caminho escrito, não só a resposta.', 'medio', 'O Júlio de frente; ao lado, uma ficha “2ª fase: 6 questões · 3 h · sem calculadora”.', 'j:apresentar/atencao', 'folha', 'dizer a regra da prova', 'aparecer', 'prova-da-segunda-fase'),
    F('c', 'Se tentativas não bastam, o que uma justificativa precisa ter?', 'medio', 'A folha das tentativas parada ao lado da ficha.', 'j:escuta/curiosa', 'tudo', 'perguntar a quem assiste', 'lugar-vazio', 'prova-da-segunda-fase', pausa=3),
    F('n', 'Uma razão que vale sempre, e não só nos casos tentados. Numa impossibilidade, essa razão é uma propriedade que nunca muda.', 'medio', 'O Júlio de frente; as tentativas ficam pequenas; um cadeado desenhado aparece ao lado delas.', 'j:apresentar/atencao', 'folha', 'dizer a ideia', 'troca-estado', 'tres-evidencias'),
    F('n', 'E a correção usa uma rubrica de três evidências: a propriedade geral, o que ela diz neste caso e a conclusão ligada às duas.', 'detalhe', 'Três cartões aparecem quando nomeados: “Propriedade”, “Neste caso”, “Conclusão”, ligados por setas.', '', 'cadeado', 'nomear a rubrica', 'aparecer', 'tres-evidencias'),
    F('t', 'Texto comprido não vale ponto, e quantidade de exemplos também não.', 'detalhe', 'Ao lado dos cartões, uma folha cheia de texto e uma pilha de exemplos, as duas com um X discreto.', '', 'cartões', 'o que a rubrica não conta', 'troca-estado', 'tres-evidencias'),
    F('c', 'Na sua última correção de um problema de provar, o que valeu mais: o tamanho, ou a passagem decisiva?', 'detalhe', 'Os três cartões parados, nenhum marcado.', 'j:escuta/curiosa', 'tudo', 'passar a vez', 'lugar-vazio', 'tres-evidencias', pausa=3),
    X('u', 'Clique em Próxima parte.'),
   ]),
   C('O tabuleiro sem dois cantos', 'visionario', [J, DV, BV], 'sala-de-aula',
     ['tabuleiro-sem-cantos', 'domino', 'tres-evidencias'],
     'o tabuleiro colorido sem os dois cantos e a rubrica com as três evidências paradas, enquanto quem assiste pensa no seu problema de provar', [
    F('w', 'Neste ano, antes da segunda fase, eu dei à turma um problema clássico de olimpíada.', 'conjunto', 'Sala de aula; um tabuleiro de xadrez grande desenhado no quadro, ainda inteiro.', 'j:apresentar/curiosa d:sentado b:sentado', 'quadro', 'situar', 'aparecer', 'tabuleiro-sem-cantos'),
    F('e', 'Tiramos dois cantos opostos de um tabuleiro de xadrez. Dá para cobrir as sessenta e duas casas que sobram com dominós, cada um cobrindo duas casas vizinhas?', 'detalhe', 'O tabuleiro em detalhe: o canto de cima à esquerda e o de baixo à direita somem; um dominó de duas casas aparece ao lado.', '', 'quadro', 'apresentar o problema', 'troca-estado', 'tabuleiro-sem-cantos'),
    F('t', 'A turma desenhou, apagou e desenhou de novo. Ninguém conseguiu cobrir.', 'medio', 'Nos cadernos do Dedé e da Debinha, tabuleiros pequenos com dominós e sempre duas casas sobrando.', 'j:escuta/atencao d:sentado b:pensar', 'quadro', 'mostrar as tentativas', 'aparecer', 'tabuleiro-sem-cantos'),
    V(DV, 'Professor, se eu mostrar dez tentativas que não dão, já vale como prova?', 'medio', 'O Dedé fala, levantando o caderno cheio de tentativas; nada mais se mexe.', 'j:escuta/curiosa', 'caderno', 'a objeção dele'),
    F('c', 'Que pergunta faria a turma sair das tentativas e procurar uma razão?', 'medio', 'O tabuleiro sem cantos parado no quadro.', 'j:escuta/curiosa d:pensar b:pensar', 'tudo', 'pedir a decisão', 'lugar-vazio', 'tabuleiro-sem-cantos', pausa=3),
    F('n', 'Eu perguntei: o que não muda, em qualquer lugar onde você ponha um dominó?', 'medio', 'O Júlio aponta o dominó solto ao lado do tabuleiro; o dominó desliza por várias posições.', 'j:apontar-e/atencao', 'tabuleiro', 'a pergunta do professor', 'mover', 'domino'),
    F('e', 'A Debinha pintou o tabuleiro em duas cores e olhou o dominó. Ele cobre sempre uma casa clara e uma escura, em qualquer lugar.', 'detalhe', 'O tabuleiro ganha as cores do xadrez, casa clara com um ponto, casa escura sem ponto; o dominó cobre uma de cada, em três posições diferentes.', '', 'tabuleiro', 'mostrar a propriedade', 'troca-estado', 'domino'),
    F('p', 'E os dois cantos tirados são da mesma cor. Sobram trinta casas de uma cor e trinta e duas da outra. Com dominós que cobrem uma de cada, não fecha.', 'detalhe', 'Os dois cantos tirados ganham contorno e um ponto cada; ao lado, duas pilhas de casas, 30 e 32, de alturas diferentes.', '', 'tabuleiro', 'a conclusão', 'comparar', 'tabuleiro-sem-cantos'),
    F('n', 'Na rubrica, as três evidências estão ali: a propriedade de cada dominó, a contagem das cores depois dos cantos e a conclusão que liga as duas. Quem tinha só tentativas mostrou um padrão, não uma prova.', 'detalhe', 'Os três cartões da rubrica voltam e cada um acende quando nomeado; ao lado, as tentativas do caderno ficam com a etiqueta “padrão”.', '', 'tabuleiro', 'aplicar a rubrica', 'contar', 'tres-evidencias'),
    F('c', 'E no problema de provar que você vai dar: qual é a passagem decisiva que a rubrica precisa enxergar?', 'medio', 'Volta ao tabuleiro colorido e à rubrica, parados.', 'j:escuta/atencao', 'tudo', 'passar a vez', 'lugar-vazio', 'tres-evidencias', pausa=3),
    X('u', 'Clique em Próxima parte.'),
   ]),
   C('Nesta semana: uma rubrica com três evidências', None, [J], 'quadro-do-julio',
     ['tres-evidencias', 'folha-do-plano'],
     'a rubrica de três evidências em branco e os dois exemplos de resposta parados, enquanto quem assiste escolhe o problema de provar', [
    F('w', 'Nesta semana, escolha um problema de provar da sua turma e escreva a rubrica antes de corrigir.', 'medio', 'O Júlio de frente; os três cartões da rubrica, pequenos, em branco.', 'j:apresentar/curiosa', 'cartões', 'retomar', 'aparecer', 'tres-evidencias'),
    F('n', 'Três evidências, cada uma com um exemplo de resposta que atende e outro que atende só em parte.', 'detalhe', 'Embaixo de cada cartão, duas linhas: “atende” e “em parte”.', '', 'cartões', 'o que fazer', 'aparecer', 'tres-evidencias'),
    F('t', 'Aceite caminhos diferentes que acertam a passagem decisiva. E use outro problema para avaliar, e não o exemplo que você resolveu na aula.', 'medio', 'Duas soluções diferentes chegam ao mesmo cartão “Conclusão”; ao lado, o cartão “Caso novo”.', 'j:apresentar/atencao', 'cartões', 'dizer o critério', 'mover', 'folha-do-plano'),
    F('c', 'Qual vai ser a primeira evidência da sua rubrica?', 'medio', 'Os três cartões parados, em branco.', 'j:escuta/curiosa', 'tudo', 'passar a vez', 'lugar-vazio', 'tres-evidencias', pausa=3),
    X('u', 'No Faça você, dois casos para decidir o que a rubrica distingue. Clique em Próxima parte.'),
   ]),
  ]),

 # ───────────── Aula 7 · Organizar retomada, variação e avaliação reservada (turma do 7º ano, Inventor)
 7: dict(
  id='organizar-retomada-variacao-e-avaliacao-reservada',
  turma='inventor',
  objetivo='Organizar o treino com retomadas espaçadas, a mesma ideia em problemas de aparência diferente, uma avaliação reservada desde o começo e um registro que separa primeira exposição, pista, revisão e acerto sem ajuda.',
  teoria='Um problema repetido logo depois de ensinado mede memória e familiaridade, não uma nova resposta independente. Intercale assuntos e faça retomadas espaçadas, com a mesma ideia em situações de aparência diferente. Separe a avaliação reservada antes de começar a prática e não a use para ensinar; o gabarito não aparece durante a tentativa. O registro distingue primeira exposição, pista, revisão e acerto sem ajuda. O aluno pode voltar aos fundamentos sem perder o acesso ao desafio. Uma decisão de avanço pode usar acertos inéditos e explicação, mas o limite de acertos é uma regra combinada, não uma garantia de domínio.',
  experiencia='Monte o calendário de um assunto para a sua turma: o dia em que ensina, duas retomadas espaçadas com problemas de aparência diferente e o item reservado, separado desde já, com a data em que entra.',
  criterio='As retomadas trazem a mesma ideia com outra aparência e em outro dia, o item reservado não é usado para ensinar e o registro separa as ajudas.',
  clipes=[
   C('Todo mundo acertou na sexta', 'inventor', [J, DI, BI], 'sala-de-aula',
     ['quadro-dos-apertos', 'calendario-do-assunto'],
     'o calendário do assunto com a retomada espaçada e o envelope do item reservado parados, enquanto quem assiste pensa no seu último simulado', [
    F('w', 'Numa segunda-feira, no sétimo ano, eu ensinei a contar apertos de mão: cinco amigos, e cada um aperta a mão de todos os outros uma vez.', 'conjunto', 'Sala do sétimo ano; no quadro, cinco bonequinhos e linhas ligando cada par.', 'j:apontar-e/curiosa d:sentado b:sentado', 'quadro', 'situar', 'aparecer', 'quadro-dos-apertos'),
    F('e', 'Na sexta, eu dei o mesmo problema. Todo mundo acertou.', 'medio', 'Folhas com vistos em fila; o Júlio sorri.', 'j:repouso/satisfeita d:sentado b:sentado', 'quadro', 'mostrar o acerto', 'aparecer', 'quadro-dos-apertos'),
    V(BI, 'Esse é igual ao de segunda, eu já sei de cor!', 'medio', 'A Debinha fala, já entregando a folha; nada mais se mexe.', 'j:escuta/curiosa', 'folhas', 'o que ela percebeu'),
    F('t', 'Um mês depois, no simulado, veio a mesma ideia num campeonato de times. Quase ninguém reconheceu.', 'medio', 'Uma folha de simulado com um desenho de times e bolas; nos cadernos, contas soltas e pontos de interrogação.', 'j:pensar/duvida d:pensar b:pensar', 'folhas', 'mostrar o efeito', 'troca-estado', 'quadro-dos-apertos'),
    F('c', 'O que o acerto da sexta mediu, de verdade?', 'medio', 'As folhas com vistos paradas ao lado do simulado.', 'j:escuta/curiosa', 'tudo', 'perguntar a quem assiste', 'lugar-vazio', 'quadro-dos-apertos', pausa=3),
    F('n', 'Mediu memória. Repetir logo depois mostra que a turma lembra; não mostra que ela usa a ideia sozinha.', 'medio', 'O Júlio de frente; os vistos ficam pequenos; um calendário de quatro semanas aparece ao lado dele.', 'j:apresentar/atencao', 'folhas', 'dizer a ideia', 'troca-estado', 'calendario-do-assunto'),
    F('n', 'O treino tem três peças: retomadas espaçadas, a mesma ideia com outra aparência, e uma avaliação reservada desde o começo, que nunca é usada para ensinar.', 'detalhe', 'No calendário, três marcas aparecem quando nomeadas: duas retomadas em semanas diferentes, com desenhos diferentes, e um envelope fechado na última semana.', '', 'calendário', 'nomear as três peças', 'aparecer', 'calendario-do-assunto'),
    F('c', 'No seu último simulado, havia algum problema que a turma já tinha visto resolvido?', 'detalhe', 'O calendário parado, com o envelope fechado.', 'j:escuta/curiosa', 'tudo', 'passar a vez', 'lugar-vazio', 'calendario-do-assunto', pausa=3),
    X('u', 'Clique em Próxima parte.'),
   ]),
   C('O campeonato de seis times', 'inventor', [J, DI, BI], 'sala-de-aula',
     ['folha-do-campeonato', 'tabela-dos-jogos', 'envelope-reservado', 'caderno-de-registro'],
     'o caderno de registro com as quatro colunas e o envelope fechado parados, enquanto quem assiste escolhe o problema da retomada', [
    F('w', 'Neste ano, eu ensinei os apertos de mão e só voltei à ideia duas semanas depois, com outra cara.', 'conjunto', 'Sala de aula; no quadro, só o desenho de seis escudos de times.', 'j:apresentar/curiosa d:sentado b:sentado', 'quadro', 'situar', 'aparecer', 'folha-do-campeonato'),
    F('e', 'Num campeonato de seis times, cada time joga uma vez contra cada um dos outros. Quantos jogos tem o campeonato?', 'detalhe', 'O enunciado em letra grande, com os seis escudos em círculo, sem linhas.', '', 'quadro', 'apresentar o problema', 'aparecer', 'folha-do-campeonato'),
    F('t', 'O Dedé fez seis times vezes cinco adversários e escreveu trinta.', 'detalhe', 'No caderno do Dedé: “6 × 5 = 30”; nada é riscado.', 'j:sentado/atencao d:sentado', 'enunciado', 'mostrar o erro comum', 'aparecer', 'folha-do-campeonato'),
    F('c', 'Que pergunta você faria, sem dizer que ele contou cada jogo duas vezes?', 'detalhe', 'O “6 × 5 = 30” parado.', 'j:escuta/curiosa d:pensar', 'tudo', 'pedir a decisão', 'lugar-vazio', 'folha-do-campeonato', pausa=3),
    F('n', 'Eu apontei um jogo só, o do time A contra o time B, e perguntei: este jogo, você contou quantas vezes?', 'medio', 'O Júlio liga o escudo A ao escudo B com uma linha; a linha ganha contorno.', 'j:apontar-d/atencao d:pensar', 'escudos', 'a pergunta do professor', 'contorno', 'tabela-dos-jogos'),
    F('p', 'Ele achou o jogo na conta do A e de novo na conta do B. Ele mesmo dividiu por dois e fez a tabela para conferir: quinze jogos.', 'detalhe', 'A tabela de seis por seis aparece; a diagonal fica cinza; a metade de cima acende casa a casa até o 15, e a metade de baixo fica igual, com um losango.', '', 'escudos', 'mostrar o que ele fez', 'contar', 'tabela-dos-jogos'),
    F('n', 'Na gaveta da mesa, desde o primeiro dia, há um envelope com o item reservado: sete pontos num círculo, e quantos segmentos ligam dois deles. Esse eu não resolvo em aula. Ele entra no simulado.', 'medio', 'O Júlio abre a gaveta e mostra um envelope fechado; o envelope volta para a gaveta sem ser aberto.', 'j:apontar-e/atencao', 'tabela', 'mostrar a avaliação reservada', 'aparecer', 'envelope-reservado'),
    F('n', 'E o caderno separa o que aconteceu com cada aluno: primeira exposição, com pista, revisão, sem ajuda. Na retomada, o Dedé ficou na coluna com pista.', 'detalhe', 'O caderno de registro com quatro colunas: “1ª vez”, “Com pista”, “Revisão”, “Sem ajuda”; uma marca na coluna “Com pista” na linha do Dedé.', '', 'envelope', 'registrar a evidência', 'aparecer', 'caderno-de-registro'),
    F('c', 'E na sua turma: qual problema, com outra aparência, traria de volta a ideia da semana passada?', 'medio', 'Volta ao caderno de quatro colunas e ao envelope fechado, parados.', 'j:escuta/atencao', 'tudo', 'passar a vez', 'lugar-vazio', 'caderno-de-registro', pausa=3),
    X('u', 'Clique em Próxima parte.'),
   ]),
   C('Nesta semana: o calendário de um assunto', None, [J], 'quadro-do-julio',
     ['calendario-do-assunto', 'envelope-reservado'],
     'o calendário de quatro semanas com as retomadas e o envelope sem data, parado, enquanto quem assiste marca a primeira retomada', [
    F('w', 'Nesta semana, escolha um assunto e monte o calendário dele, de quatro semanas.', 'medio', 'O Júlio de frente; o calendário de quatro semanas, em branco.', 'j:apresentar/curiosa', 'calendário', 'retomar', 'aparecer', 'calendario-do-assunto'),
    F('n', 'O dia em que você ensina, duas retomadas espaçadas, com problemas de aparência diferente, e o item reservado, separado desde já, num envelope ou numa pasta à parte.', 'detalhe', 'No calendário, as marcas aparecem uma de cada vez: “Ensino”, “Retomada”, “Retomada” e o envelope fechado.', '', 'calendário', 'o que fazer', 'aparecer', 'calendario-do-assunto'),
    F('t', 'O gabarito do reservado não circula antes. E quem precisa voltar aos fundamentos volta, sem perder o desafio.', 'medio', 'O envelope fica fechado; ao lado, uma seta de volta para a semana do ensino.', 'j:apresentar/atencao', 'calendário', 'dizer a condição', 'nenhum', 'envelope-reservado'),
    F('c', 'Marque agora: em que dia cai a primeira retomada?', 'medio', 'O calendário parado, sem marca no dia da retomada.', 'j:escuta/curiosa', 'tudo', 'passar a vez', 'lugar-vazio', 'calendario-do-assunto', pausa=3),
    X('u', 'No Faça você, dois casos para escolher a retomada e o item reservado. Clique em Próxima parte.'),
   ]),
  ]),

 # ───────────── Aula 8 · Acessibilidade e acompanhamento por perfil (turma do 5º ano, Construtor)
 8: dict(
  id='acessibilidade-e-acompanhamento-por-perfil',
  turma='construtor',
  objetivo='Separar, para um aluno, o que é acesso (ler, ver, falar, mover, escrever) do que é a decisão matemática, oferecer o apoio de acesso sem baixar o desafio, registrar a decisão dele e a ajuda em separado e conferir as regras de atendimento da prova oficial.',
  teoria='Leitura, comunicação, motricidade, notação e a relação matemática são coisas separadas. Ofereça enunciado oral quando o objetivo não é a leitura, registro por fala, apontar ou desenho quando a escrita impede de mostrar o raciocínio, e operação por botões ou teclado quando arrastar não é o objetivo. Não use a cor como única pista: letras, formas ou posições acompanham. Apoiar o acesso não reduz a demanda matemática; dar um problema mais fácil por causa da mão ou da leitura tira do aluno o desafio que ele consegue. Registre a decisão do aluno e a ajuda de execução em separado. Planeje com o aluno e com os recursos que ele já usa. As condições de estudo em sala não substituem as regras de atendimento da prova oficial: o pedido passa pela escola, no prazo do regulamento.',
  experiencia='Pegue uma atividade da próxima lista e revise para um aluno real da sua turma: o que ela pede de leitura, de visão, de movimento, de escrita e de matemática; qual apoio de acesso você oferece; e como registra a decisão dele e a ajuda.',
  criterio='O apoio é de acesso e mantém a decisão matemática; a cor não é a única pista; o registro separa a decisão do aluno da ajuda de execução.',
  clipes=[
   C('A folha mais fácil', 'construtor', [J, DC, BC], 'sala-de-aula',
     ['duas-folhas', 'cinco-camadas'],
     'as cinco camadas da tarefa paradas, com a camada Matemática em destaque e nenhuma outra marcada, enquanto quem assiste pensa num aluno da sua turma', [
    F('w', 'No quinto ano, o Dedé tinha muita dificuldade para segurar o lápis e traçar figuras.', 'conjunto', 'Sala do quinto ano; o Dedé na carteira com um lápis grosso de apoio; a Debinha ao lado; a turma em silhuetas.', 'j:apresentar/atencao d:sentado b:sentado', 'turma', 'situar', 'aparecer', 'duas-folhas'),
    F('t', 'Num dia de lista, eu dei a ele uma folha mais curta, com problemas mais fáceis, para ele não se cansar.', 'medio', 'O Júlio entrega ao Dedé uma folha menor; a da Debinha é maior, com figuras.', 'j:apontar-d/atencao d:sentado b:sentado', 'carteiras', 'mostrar a decisão do professor', 'aparecer', 'duas-folhas'),
    V(DC, 'Professor, por que a minha folha é diferente?', 'medio', 'O Dedé fala, olhando as duas folhas lado a lado; nada mais se mexe.', 'j:escuta/duvida', 'folhas', 'o que ele sente', tom='[thoughtful]'),
    F('c', 'O que a folha mais fácil tirou dele?', 'medio', 'As duas folhas paradas, lado a lado.', 'j:escuta/curiosa', 'tudo', 'perguntar a quem assiste', 'lugar-vazio', 'duas-folhas', pausa=3),
    F('n', 'Tirou o desafio que ele consegue. A dificuldade era na mão, não no raciocínio.', 'medio', 'O Júlio de frente; a folha curta ganha um X discreto, sem sumir.', 'j:apresentar/atencao', 'folhas', 'dizer a ideia', 'troca-estado', 'duas-folhas'),
    F('n', 'Toda tarefa tem camadas separadas: ler, ver, falar, mover, escrever, e a decisão matemática. O apoio vai na camada que trava, e a matemática fica.', 'detalhe', 'Seis faixas empilhadas aparecem quando nomeadas: “Ler”, “Ver”, “Falar”, “Mover”, “Escrever” e, embaixo, mais grossa, “Matemática”.', '', 'folhas', 'nomear as camadas', 'aparecer', 'cinco-camadas'),
    F('c', 'Pense num aluno da sua turma: em qual camada ele trava?', 'detalhe', 'As camadas paradas, nenhuma marcada.', 'j:escuta/curiosa', 'tudo', 'passar a vez', 'lugar-vazio', 'cinco-camadas', pausa=3),
    X('u', 'Clique em Próxima parte.'),
   ]),
   C('Quantos triângulos?', 'construtor', [J, DC, BC], 'sala-de-aula',
     ['figura-dos-triangulos', 'caderno-de-registro'],
     'a figura com as letras nos vértices e o registro de duas linhas parados, enquanto quem assiste pensa no apoio de acesso que vai oferecer', [
    F('w', 'Na lista seguinte, o Dedé recebeu a mesma folha da turma, com um problema de figura, no estilo da Mirim.', 'conjunto', 'Sala de aula; o Dedé e a Debinha com a mesma folha; o Júlio sentado ao lado do Dedé.', 'j:sentado/curiosa d:sentado b:sentado', 'carteiras', 'situar', 'aparecer', 'figura-dos-triangulos'),
    F('e', 'Um triângulo grande tem dois segmentos que saem do vértice de cima e vão até a base. Quantos triângulos há na figura?', 'detalhe', 'A figura em letra grande: o triângulo ABC com os pontos D e E na base, ligados ao vértice A. As letras estão em cada ponto.', '', 'carteiras', 'apresentar o problema', 'aparecer', 'figura-dos-triangulos'),
    F('t', 'Na folha antiga, cada triângulo era marcado só com uma cor. Para quem confunde cores, isso já era uma barreira.', 'detalhe', 'Uma versão antiga da figura, só com áreas coloridas, ao lado da nova com letras; a antiga ganha um X discreto.', '', 'figura', 'mostrar a barreira da cor', 'comparar', 'figura-dos-triangulos'),
    F('c', 'Como o Dedé pode mostrar o raciocínio dele, sem traçar?', 'detalhe', 'A figura com as letras, parada.', 'j:escuta/curiosa d:pensar', 'tudo', 'pedir a decisão', 'lugar-vazio', 'figura-dos-triangulos', pausa=3),
    F('n', 'Com as letras nos vértices, ele foi dizendo cada triângulo pelas três letras, e eu tracei o que ele dizia.', 'medio', 'O Dedé aponta os pontos; o Júlio traça devagar cada triângulo que o Dedé nomeia.', 'j:apontar-d/atencao d:apontar-d', 'figura', 'o apoio de acesso', 'contorno', 'figura-dos-triangulos'),
    F('e', 'Primeiro os três pequenos. Depois ele parou, olhou de novo e juntou dois vizinhos. Depois o grande. Chegou a seis, e conferiu que não tinha repetido nenhum.', 'detalhe', 'Os triângulos acendem um a um conforme são nomeados: os três pequenos, os dois formados por dois vizinhos e o grande, até o 6; cada um ganha um número pequeno.', '', 'figura', 'mostrar o que ele fez', 'contar', 'figura-dos-triangulos'),
    F('n', 'No caderno, duas linhas separadas. Decisão: dele, contou os seis, por tamanho. Ajuda: o traço foi meu.', 'detalhe', 'O caderno de registro: “Decisão: Dedé, 6 triângulos, por tamanho” e “Ajuda: traço do professor”.', '', 'figura', 'registrar decisão e ajuda', 'aparecer', 'caderno-de-registro'),
    F('p', 'O desafio era o mesmo da turma. O que mudou foi o caminho para ele mostrar.', 'medio', 'O Júlio de frente; as folhas do Dedé e da Debinha lado a lado, iguais.', 'j:apresentar/satisfeita', 'caderno', 'sintetizar', 'comparar', 'figura-dos-triangulos'),
    F('c', 'E na sua turma: o registro separa a decisão do aluno da ajuda que ele recebeu?', 'medio', 'Volta ao caderno de duas linhas, parado.', 'j:escuta/atencao', 'tudo', 'passar a vez', 'lugar-vazio', 'caderno-de-registro', pausa=3),
    X('u', 'Clique em Próxima parte.'),
   ]),
   C('Nesta semana: uma atividade revista para um aluno', None, [J], 'quadro-do-julio',
     ['cinco-camadas', 'ficha-do-regulamento'],
     'as camadas da tarefa e a ficha do regulamento paradas, enquanto quem assiste escolhe o aluno e a atividade', [
    F('w', 'Nesta semana, pegue uma atividade da próxima lista e revise para um aluno real da sua turma.', 'medio', 'O Júlio de frente; as camadas da tarefa, pequenas, ao lado.', 'j:apresentar/curiosa', 'camadas', 'retomar', 'aparecer', 'cinco-camadas'),
    F('n', 'O que ela pede de leitura, de visão, de movimento, de escrita e de matemática. Qual apoio vai na camada que trava, sem mexer na matemática. E como você registra a decisão dele e a ajuda.', 'detalhe', 'As camadas acendem uma de cada vez; a camada “Matemática” fica fixa, com um cadeado pequeno.', '', 'camadas', 'o que fazer', 'contar', 'cinco-camadas'),
    F('t', 'Planeje com o aluno, e com os recursos que ele já usa. E a cor nunca é a única pista.', 'medio', 'Ao lado das camadas, um balão de conversa e uma figura com letras e cores juntas.', 'j:apresentar/atencao', 'camadas', 'dizer a condição', 'aparecer', 'cinco-camadas'),
    F('n', 'Na prova oficial, o atendimento segue o regulamento de cada olimpíada, e o pedido passa pela escola. Na OBMEP, por exemplo, a prova ampliada ou em braile é pedida pela escola, na inscrição.', 'medio', 'Uma ficha “Regulamento do ano” aparece ao lado, com o desenho de uma prova em letra grande e de uma prova em braile.', 'j:apontar-d/atencao', 'camadas', 'separar o treino da prova', 'aparecer', 'ficha-do-regulamento'),
    F('c', 'Qual aluno, e qual atividade, você vai revisar primeiro?', 'medio', 'As camadas e a ficha paradas.', 'j:escuta/curiosa', 'tudo', 'passar a vez', 'lugar-vazio', 'cinco-camadas', pausa=3),
    X('u', 'No Faça você, dois casos para escolher o apoio que mantém o desafio. Clique em Próxima parte.'),
   ]),
  ]),

 # ───────────── Aula 9 · Revisar matemática, tecnologia e aparência (turma do 9º ano, Arquiteto)
 9: dict(
  id='revisar-matematica-tecnologia-e-aparencia',
  turma='arquiteto',
  objetivo='Antes de levar um problema ou um material para a turma, resolver cada item, conferir hipótese, espaço de possibilidades, gabarito e unicidade, testar a figura em mais de uma vista e ver a aparência onde a turma vai ver, separando no parecer matemática, funcionamento, acesso e evidência pedagógica.',
  teoria='Uma revisão confere enunciado, hipótese, unidade, resposta, solução, alternativas e se a resposta é única. Em probabilidade, escreva o espaço de possibilidades; em sequências, diga a regra ou aceite as que servem; em geometria, desconfie da figura que parece valer numa vista e falha em outra. Resolva você mesmo cada item antes de usar o gabarito de outra pessoa. Num recurso digital, confira se ele começa sem estar resolvido, aceita soluções alternativas corretas e guarda o histórico. Veja a aparência onde a turma vai ver: no projetor do fundo da sala, no celular, no tablet. Um teste automático confere o programa; não mostra que a explicação ensina. Um ensaio com quem ainda não sabe o assunto mostra o que precisou ser explicado fora da atividade.',
  experiencia='Revise três itens que você vai usar (um fechado, um aberto e um com figura): resolva cada um, escreva o que conferiu, teste a aparência no lugar onde a turma vai ver e anote o parecer em quatro linhas (matemática, funcionamento, acesso e evidência pedagógica).',
  criterio='O parecer separa correção matemática, funcionamento, acesso e evidência pedagógica, e cada item foi resolvido por quem revisou.',
  clipes=[
   C('O gabarito errado', 'arquiteto', [J, DA, BA], 'sala-de-aula',
     ['lista-projetada', 'quatro-conferencias'],
     'as quatro conferências do parecer paradas, nenhuma marcada, enquanto quem assiste pensa no último material que baixou', [
    F('w', 'Na véspera de um simulado do nono ano, eu baixei uma lista pronta e projetei no quadro, sem resolver antes.', 'conjunto', 'Sala do nono ano; a lista projetada no quadro, com letra pequena; a turma em silhuetas; o Dedé e a Debinha na frente.', 'j:apontar-e/curiosa d:sentado b:sentado', 'quadro', 'situar', 'aparecer', 'lista-projetada'),
    F('t', 'Na questão quatro, a turma do fundo não conseguia ler as frações. E duas alternativas pareciam certas.', 'medio', 'As frações da questão quatro, minúsculas no projetor; duas alternativas com contorno igual.', 'j:pensar/duvida d:pensar b:pensar', 'quadro', 'mostrar o problema', 'contorno', 'lista-projetada'),
    V(BA, 'Professor, a letra B e a letra D estão certas, olha.', 'medio', 'A Debinha fala, apontando o quadro; a lista fica parada.', 'j:escuta/curiosa', 'quadro', 'a objeção dela'),
    F('c', 'O que deveria ter acontecido antes desta aula?', 'medio', 'A lista projetada parada.', 'j:escuta/curiosa', 'tudo', 'perguntar a quem assiste', 'lugar-vazio', 'lista-projetada', pausa=3),
    F('n', 'Uma revisão. Todo problema que entra na sala passa por mim antes, resolvido por mim.', 'medio', 'O Júlio de frente; a lista sai do quadro; uma folha com uma caneta aparece ao lado dele.', 'j:apresentar/atencao', 'quadro', 'dizer a ideia', 'troca-estado', 'quatro-conferencias'),
    F('n', 'E o parecer tem quatro conferências separadas: a matemática, o funcionamento, o acesso e se a atividade mostra a evidência que eu quero.', 'detalhe', 'Quatro cartões aparecem quando nomeados: “Matemática”, “Funcionamento”, “Acesso”, “Evidência”.', '', 'folha', 'nomear as conferências', 'aparecer', 'quatro-conferencias'),
    F('c', 'No último material que você baixou, qual dessas quatro você conferiu?', 'detalhe', 'Os quatro cartões parados, nenhum marcado.', 'j:escuta/curiosa', 'tudo', 'passar a vez', 'lugar-vazio', 'quatro-conferencias', pausa=3),
    X('u', 'Clique em Próxima parte.'),
   ]),
   C('Duas moedas', 'arquiteto', [J], 'sala-dos-professores',
     ['item-das-moedas', 'espaco-das-moedas', 'teste-no-fundo-da-sala'],
     'o espaço das duas moedas com os quatro resultados e o parecer de quatro linhas parados, enquanto quem assiste escolhe o item que vai revisar', [
    F('w', 'Depois daquele dia, eu passei a revisar na sala dos professores. Este item estava na lista seguinte, de probabilidade.', 'conjunto', 'Sala dos professores; o Júlio na mesa com uma lista impressa e uma caneta.', 'j:sentado/curiosa', 'mesa', 'situar', 'aparecer', 'item-das-moedas'),
    F('e', 'Jogamos duas moedas ao mesmo tempo. Qual é a probabilidade de sair uma cara e uma coroa?', 'detalhe', 'O enunciado em letra grande, com duas moedas desenhadas; embaixo, alternativas com frações.', '', 'mesa', 'apresentar o problema', 'aparecer', 'item-das-moedas'),
    F('t', 'O gabarito da lista dizia um terço: duas caras, duas coroas, ou uma de cada, três casos.', 'detalhe', 'Ao lado do item, o gabarito impresso “1/3” e três cartões: “duas caras”, “duas coroas”, “uma de cada”.', '', 'item', 'mostrar o gabarito suspeito', 'aparecer', 'item-das-moedas'),
    F('c', 'Como você conferiria esse gabarito antes de levar para a turma?', 'detalhe', 'O gabarito e os três cartões parados.', 'j:escuta/curiosa', 'tudo', 'pedir a decisão', 'lugar-vazio', 'item-das-moedas', pausa=3),
    F('n', 'Eu escrevi o espaço de possibilidades, moeda por moeda, com uma moeda de cada cor.', 'detalhe', 'Uma moeda com um ponto e uma moeda lisa; uma tabela de dois por dois aparece casa a casa: cara e cara, cara e coroa, coroa e cara, coroa e coroa.', '', 'item', 'conferir a hipótese', 'aparecer', 'espaco-das-moedas'),
    F('p', 'São quatro resultados igualmente prováveis, e dois deles têm uma cara e uma coroa. A resposta é metade. A lista contou como um caso só dois resultados diferentes.', 'detalhe', 'As duas casas “uma de cada” acendem; o cartão “uma de cada” da lista se divide em dois; o gabarito “1/3” ganha um X discreto.', '', 'tabela', 'corrigir o gabarito', 'separar-juntar', 'espaco-das-moedas'),
    F('n', 'Depois, a aparência: eu projetei o item na sala vazia e fui para a última carteira. As frações estavam pequenas. Reescrevi com letra maior.', 'medio', 'O Júlio na última carteira da sala vazia, olhando o projetor; o item volta ao quadro com frações grandes.', 'j:apontar-e/atencao', 'tabela', 'testar onde a turma vê', 'troca-estado', 'teste-no-fundo-da-sala'),
    F('n', 'O parecer ficou em quatro linhas. Matemática: gabarito corrigido. Funcionamento: alternativas sem repetição. Acesso: letra maior. Evidência: pede o espaço de possibilidades, e não só a fração.', 'detalhe', 'Os quatro cartões da cena anterior voltam, cada um com uma linha preenchida.', '', 'item', 'o parecer', 'aparecer', 'quatro-conferencias'),
    F('c', 'E no item que você vai levar nesta semana: você já resolveu antes de olhar o gabarito?', 'medio', 'Volta ao espaço das duas moedas e ao parecer, parados.', 'j:escuta/atencao', 'tudo', 'passar a vez', 'lugar-vazio', 'quatro-conferencias', pausa=3),
    X('u', 'Clique em Próxima parte.'),
   ]),
   C('Nesta semana: três itens revisados antes da aula', None, [J], 'quadro-do-julio',
     ['quatro-conferencias', 'folha-do-plano'],
     'o parecer de quatro linhas em branco para os três itens, parado, enquanto quem assiste escolhe o item com figura', [
    F('w', 'Nesta semana, escolha três itens que você vai usar: um fechado, um aberto e um com figura.', 'medio', 'O Júlio de frente; três fichas pequenas: “Fechado”, “Aberto”, “Com figura”.', 'j:apresentar/curiosa', 'fichas', 'retomar', 'aparecer', 'folha-do-plano'),
    F('n', 'Resolva cada um antes de olhar o gabarito. No fechado, confira se só uma alternativa serve. No aberto, escreva o que conta como resposta completa. Na figura, desenhe de outro jeito e veja se a conclusão continua valendo.', 'detalhe', 'Embaixo de cada ficha, a conferência aparece quando nomeada: “só uma serve”, “resposta completa”, “outra vista”.', '', 'fichas', 'o que fazer', 'aparecer', 'folha-do-plano'),
    F('t', 'E veja onde a turma vai ver: do fundo da sala, no projetor, ou no celular. Um teste automático confere o programa; quem vê se ensina é você, com alguém que ainda não sabe o assunto.', 'medio', 'Um projetor e um celular aparecem pequenos ao lado das fichas; o cartão “Evidência” ganha contorno.', 'j:apresentar/atencao', 'fichas', 'dizer o critério', 'contorno', 'quatro-conferencias'),
    F('c', 'Qual vai ser o seu item com figura, e de que outro jeito você vai desenhá-lo?', 'medio', 'As três fichas paradas, com o parecer em branco.', 'j:escuta/curiosa', 'tudo', 'passar a vez', 'lugar-vazio', 'folha-do-plano', pausa=3),
    X('u', 'No Faça você, dois casos para decidir o que a revisão confere primeiro. Clique em Próxima parte.'),
   ]),
  ]),

 # ───────────── Aula 10 · Planejar e conduzir uma unidade completa (turma do 2º ano do Ensino Médio, Visionário)
 10: dict(
  id='planejar-e-conduzir-uma-unidade-completa',
  turma='visionario',
  objetivo='Planejar e conduzir uma unidade com diagnóstico de entrada, explicação de uma relação, tentativa com pistas em degraus, caso novo sem o mesmo apoio, rubrica, retomada, recado para a família sem promessa de medalha e a revisão do próprio planejamento.',
  teoria='Uma unidade completa escolhe uma habilidade e um grupo real. Começa por um diagnóstico de entrada, explica uma relação com um exemplo, oferece uma tentativa com pistas em degraus e um caso novo sem o mesmo apoio, e registra a evidência. Os erros são reunidos pela ideia, não pelo aluno, e voltam numa retomada, seguida de uma nova avaliação. Uma experiência ou um recurso entra só quando ajuda a ver uma estrutura. À família, o recado diz o que foi observado e o próximo passo, sem previsão de classificação nem de medalha. No fim, o professor revê o próprio planejamento: que explicação precisou de outra representação, que pista entregou demais, que recurso distraiu. Uma boa unidade ensina a turma e informa o ensino.',
  experiencia='Escreva o plano de uma unidade da sua turma com as oito partes (diagnóstico, explicação, tentativa com pistas, caso novo, rubrica, retomada, recado para a família e revisão do plano) e conduza pelo menos a primeira semana.',
  criterio='O plano é executável, respeita a faixa da turma, liga cada parte a uma evidência e inclui a revisão das próprias intervenções.',
  clipes=[
   C('A unidade que era uma lista', 'visionario', [J], 'sala-dos-professores',
     ['lista-de-trinta', 'oito-partes'],
     'as oito partes da unidade em fila, nenhuma marcada, enquanto quem assiste pensa na sua última unidade', [
    F('w', 'No ano passado, a minha unidade de contagem para o segundo ano do médio era uma lista de trinta exercícios e um simulado.', 'conjunto', 'Sala dos professores; uma lista grossa e um simulado grampeado sobre a mesa; o Júlio folheando.', 'j:sentado/curiosa', 'mesa', 'situar', 'aparecer', 'lista-de-trinta'),
    F('t', 'O simulado foi mal. E eu não sabia por quê: não tinha nenhum registro do caminho.', 'medio', 'O simulado com notas baixas; ao lado, uma pasta vazia com a etiqueta “registro”.', 'j:pensar/duvida', 'lista', 'mostrar o efeito', 'troca-estado', 'lista-de-trinta'),
    F('c', 'O que faltou nessa unidade, além de exercício?', 'medio', 'A lista e o simulado parados sobre a mesa.', 'j:escuta/curiosa', 'tudo', 'perguntar a quem assiste', 'lugar-vazio', 'lista-de-trinta', pausa=3),
    F('n', 'Faltaram as partes que juntam tudo o que este curso mostrou. Uma unidade completa tem oito.', 'medio', 'O Júlio de frente; a lista some; oito cartões em branco aparecem em fila.', 'j:apresentar/atencao', 'mesa', 'dizer a ideia', 'troca-estado', 'oito-partes'),
    F('n', 'Diagnóstico de entrada, explicação de uma relação, tentativa com pistas em degraus, caso novo sem o mesmo apoio, rubrica, retomada, recado para a família e, no fim, a revisão do seu próprio plano.', 'detalhe', 'Os oito cartões ganham rótulo um de cada vez: “Diagnóstico”, “Explicação”, “Pistas”, “Caso novo”, “Rubrica”, “Retomada”, “Família”, “Revisão do plano”.', '', 'cartões', 'nomear as partes', 'aparecer', 'oito-partes'),
    F('c', 'Na sua última unidade, quais dessas partes existiram?', 'detalhe', 'Os oito cartões parados, nenhum marcado.', 'j:escuta/curiosa', 'tudo', 'passar a vez', 'lugar-vazio', 'oito-partes', pausa=3),
    X('u', 'Clique em Próxima parte.'),
   ]),
   C('Os números pares', 'visionario', [J, DV, BV], 'sala-de-aula',
     ['folha-do-problema', 'arvore-de-escolhas', 'caderno-de-registro'],
     'a árvore que começa pelo último algarismo e o registro por degrau de pista parados, enquanto quem assiste pensa no diagnóstico da sua unidade', [
    F('w', 'Neste ano, a unidade começou por um diagnóstico. A turma sabia contar os números de três algarismos diferentes com um, dois, três, quatro e cinco: sessenta.', 'conjunto', 'Sala do Ensino Médio; no quadro, cinco cartões com os algarismos de 1 a 5; o Dedé e a Debinha na frente.', 'j:apresentar/curiosa d:sentado b:sentado', 'quadro', 'situar', 'aparecer', 'folha-do-problema'),
    F('e', 'Aí veio a tentativa: com os mesmos algarismos, sem repetir, quantos números de três algarismos são pares?', 'detalhe', 'O enunciado em letra grande, com os cinco cartões e três casas vazias.', '', 'quadro', 'apresentar o problema', 'aparecer', 'folha-do-problema'),
    F('t', 'Metade da turma escreveu trinta: se são sessenta números, metade é par.', 'detalhe', 'Nos cadernos, “60 ÷ 2 = 30”; nada é riscado.', '', 'enunciado', 'mostrar o erro comum', 'aparecer', 'folha-do-problema'),
    F('c', 'Que pergunta você faria, sem dizer onde está o erro?', 'detalhe', 'O “60 ÷ 2 = 30” parado.', 'j:escuta/curiosa d:pensar b:pensar', 'tudo', 'pedir a decisão', 'lugar-vazio', 'folha-do-problema', pausa=3),
    F('n', 'Primeiro degrau, sobre a tarefa: dos cinco algarismos, quantos são pares? A Debinha contou dois, e o Dedé parou: dois de cinco não é metade.', 'medio', 'Os cartões 2 e 4 ganham contorno; os outros três ficam sem; o Dedé franze a testa.', 'j:apontar-e/atencao d:pensar b:sentado', 'cartões', 'o primeiro degrau', 'contorno', 'folha-do-problema'),
    F('n', 'Segundo degrau, a representação: por qual casa você começa a escolher, se a regra está na última?', 'medio', 'A terceira casa vazia ganha contorno.', 'j:escuta/atencao', 'cartões', 'o segundo degrau', 'contorno', 'arvore-de-escolhas'),
    F('p', 'Eles fizeram a árvore de trás para frente: dois jeitos para o último algarismo, quatro para o primeiro, três para o do meio. Vinte e quatro.', 'detalhe', 'A árvore, galho a galho: dois galhos para a última casa, quatro para a primeira, três para a do meio; o total acende no fim, 24.', '', 'casas', 'mostrar o que fizeram', 'contar', 'arvore-de-escolhas'),
    F('n', 'No caderno, quem precisou de qual degrau. E, no dia seguinte, um caso novo sem a árvore pronta: quantos desses números são maiores que trezentos?', 'detalhe', 'O caderno de registro com duas colunas, “Tarefa” e “Representação”, e marcas por aluno; embaixo, o caso novo, sem resposta.', '', 'árvore', 'registrar e propor o caso novo', 'aparecer', 'caderno-de-registro'),
    F('c', 'E na sua unidade: o diagnóstico de entrada já mostra onde a turma vai tropeçar?', 'medio', 'Volta à árvore e ao caderno, parados.', 'j:escuta/atencao', 'tudo', 'passar a vez', 'lugar-vazio', 'caderno-de-registro', pausa=3),
    X('u', 'Clique em Próxima parte.'),
   ]),
   C('Nesta semana: o plano de uma unidade', 'visionario', [J, BV], 'quadro-do-julio',
     ['oito-partes', 'recado-para-a-familia', 'revisao-do-plano'],
     'o plano de oito partes em branco e o recado para a família parados, enquanto quem assiste escolhe a habilidade da unidade', [
    F('w', 'Nesta semana, escolha uma habilidade e uma turma real, e escreva o plano da unidade com as oito partes.', 'medio', 'O Júlio de frente; os oito cartões, pequenos, em branco.', 'j:apresentar/curiosa', 'cartões', 'retomar', 'aparecer', 'oito-partes'),
    F('n', 'Para cada parte, uma evidência: o que você vai ver a turma fazer. Um recurso digital entra só se ajudar a ver a estrutura.', 'detalhe', 'Embaixo de cada cartão, uma lupa pequena; um tablet aparece ao lado e fica de fora da fila.', '', 'cartões', 'o que fazer', 'aparecer', 'oito-partes'),
    V(BV, 'Professor, minha mãe quer saber se eu vou ganhar medalha.', 'medio', 'A Debinha entra pela lateral do quadro, de mochila nas costas; o Júlio se vira para ela.', 'j:escuta/curiosa', 'cartões', 'a pergunta da família'),
    F('n', 'O recado para a família diz o que foi observado e o próximo passo. Sem previsão de classificação, e sem medalha prometida.', 'detalhe', 'Um bilhete aparece com duas linhas: “O que vimos” e “Próximo passo”; uma medalha desenhada ao lado ganha um X discreto.', '', 'Debinha', 'o recado sem promessa', 'troca-estado', 'recado-para-a-familia'),
    F('t', 'E, no fim da unidade, revise o seu plano: qual explicação precisou de outra representação, qual pista entregou demais, qual recurso distraiu.', 'medio', 'O Júlio de frente; o cartão “Revisão do plano” cresce, com três linhas: “outra representação”, “pista demais”, “recurso que distraiu”.', 'j:pensar/atencao', 'bilhete', 'rever o próprio ensino', 'aparecer', 'revisao-do-plano'),
    F('c', 'Qual habilidade vai ser a sua unidade, e com qual diagnóstico ela começa?', 'medio', 'Os oito cartões parados, em branco.', 'j:escuta/curiosa', 'tudo', 'passar a vez', 'lugar-vazio', 'oito-partes', pausa=3),
    X('u', 'No Faça você, dois casos para fechar o plano. Clique em Próxima parte.'),
   ]),
  ]),
}
