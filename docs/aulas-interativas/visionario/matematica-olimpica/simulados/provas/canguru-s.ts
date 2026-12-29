import type { ProvaDoVisionario } from './tipos'

/**
 * Canguru S do Visionário (versão 2, 3º ano do Ensino Médio): 30 questões autorais em 3 blocos de 10
 * (3, 4 e 5 pontos), da mais fácil à mais difícil dentro de cada bloco, nos temas da proposta (canvas
 * do Visionário). Cada errada é um engano real, com o porquê e o tipo; a correção traz dois caminhos
 * (o primeiro pelo caso) e um "E se…?". Entram aqui, uma vez cada, a recorrência (24ª, a Torre de
 * Hanói), as urnas sem reposição (19ª), os restos por 3 e por 5 (18ª) e a lei dos cossenos (15ª).
 * A certa aparece 6 vezes em cada letra; 15 questões têm a faixa da estimativa e uma, o Investigue.
 * Contas, enganos, faixas e "E se…?" conferidos por script (`conf-vis-canguru-s.ts`).
 */
export const CANGURU_S: ProvaDoVisionario = {
  arquivo: 'canguru-s',
  titulo: 'Canguru S · 3º ano',
  pausas: [10, 20],
  questoes: [
    // 1–10 · 3 pontos
    {
      tema: 'Desvio e média',
      aula: 28,
      treino: { nivel: 'intermediario', jogo: 21, caso: 'mo.visionario.conjuntos.intermediate.4' },
      pontos: 3,
      enunciado:
        'As notas 5, 7, 7 e 9 têm média 7 e desvio padrão de cerca de 1,4. Somando 1 ponto a cada nota, como ficam média e desvio?',
      figura: {
        desenho: 'vcs-notas',
        titulo: 'As quatro notas na reta',
        descricao:
          'Uma reta de 4 a 10 com as notas 5, 7, 7 e 9 marcadas por bolinhas, duas delas no 7. Ao lado, a mudança: mais 1 ponto em cada nota.',
        valores: {
          notas: [5, 7, 7, 9],
          mudanca: '+1 ponto em cada nota',
          pergunta: 'média e desvio: ?',
        },
      },
      alternativas: [
        'média 8; desvio cerca de 2,4',
        'média 7; desvio cerca de 1,4',
        'média 8; desvio cerca de 1,4',
        'média 11; desvio cerca de 1,4',
        'média 8; desvio 0',
      ],
      certa: 2,
      porques: {
        0: 'Somou 1 também ao desvio. O desvio mede a distância das notas à média, e essa distância não muda.',
        1: 'Somar 1 a todas as notas sobe a média em 1.',
        3: 'Somou à média os 4 pontos dados, sem dividir pelas 4 notas.',
        4: 'Somar o mesmo a todas não aproxima as notas: só as desloca juntas.',
      },
      tipos: { 0: 'relacao', 1: 'testar', 3: 'casos', 4: 'relacao' },
      comoPensar:
        'Escreva as notas novas: 6, 8, 8 e 10. A soma é 32, e 32 ÷ 4 = 8. As distâncias à média eram −2, 0, 0 e 2; à nova média, 8, continuam −2, 0, 0 e 2. O desvio não muda: cerca de 1,4.',
      outroCaminho: {
        rotulo: 'pelo deslocamento',
        texto:
          'Somar 1 a todas as notas empurra o grupo inteiro 1 casa para a direita. O centro anda junto (a média vai a 8); a largura do grupo, que é o que o desvio mede, fica igual.',
      },
      eSe: {
        pergunta: 'E se o professor dobrasse todas as notas?',
        resposta:
          'A média vai a 14 e o desvio dobra, a cerca de 2,8: as distâncias à média também dobram.',
      },
      estimativa: {
        faixas: ['o desvio diminui', 'o desvio fica igual', 'o desvio aumenta'],
        certa: 1,
      },
    },
    {
      tema: 'Juros de um parcelamento',
      aula: 4,
      treino: { nivel: 'basico', jogo: 2, caso: 'mo.visionario.trocas-posicionais.basic.4' },
      pontos: 3,
      enunciado:
        'Uma bicicleta custa R$ 1.000 à vista. A prazo: R$ 500 de entrada e R$ 550 um mês depois. Qual é a taxa de juros ao mês?',
      figura: {
        desenho: 'vcs-parcelas',
        titulo: 'À vista ou a prazo',
        descricao:
          'À esquerda, a bicicleta por R$ 1.000 à vista. À direita, a prazo: R$ 500 de entrada hoje e R$ 550 daqui a um mês. Embaixo, a taxa ao mês com um ponto de interrogação.',
        valores: {
          vista: 'R$ 1.000',
          entrada: 'R$ 500 hoje',
          parcela: 'R$ 550 em 1 mês',
          pergunta: 'juros ao mês: ?',
        },
      },
      alternativas: ['10%', '5%', 'cerca de 4,8%', '110%', '0%: não há juros'],
      certa: 0,
      porques: {
        1: 'Dividiu os R$ 50 de juros pelos R$ 1.000 do preço. Depois da entrada, a dívida é R$ 500.',
        2: 'Dividiu os R$ 50 pelo total pago, R$ 1.050. A taxa é sobre o que se deve.',
        3: '110% é quanto a parcela vale perto da dívida (550 ÷ 500), não os juros.',
        4: 'Conferiu só por alto: 500 + 550 = 1.050, R$ 50 a mais que à vista.',
      },
      tipos: { 1: 'relacao', 2: 'relacao', 3: 'pergunta', 4: 'testar' },
      comoPensar:
        'Depois da entrada, quem compra a prazo fica devendo 1.000 − 500 = R$ 500. Um mês depois paga R$ 550: R$ 50 a mais. R$ 50 de R$ 500 é 1/10, ou 10% ao mês.',
      outroCaminho: {
        rotulo: 'em símbolos',
        texto: '500 · (1 + i) = 550 → 1 + i = 1,1 → i = 10%.',
      },
      eSe: {
        pergunta: 'E se a entrada fosse R$ 750 e a parcela, R$ 300?',
        resposta: '20% ao mês: a dívida é R$ 250, e R$ 50 são 20% dela.',
      },
      estimativa: { faixas: ['menos de 6%', '6% a 20%', 'mais de 20%'], certa: 1 },
    },
    {
      tema: 'Seno e cosseno',
      aula: 19,
      treino: { nivel: 'intermediario', jogo: 29, caso: 'trigonometria-recuperacao-2#2' },
      pontos: 3,
      enunciado:
        'O ponteiro dos minutos de um relógio mede 10 cm. Às 12h10, quantos centímetros a ponta está acima da altura do centro?',
      figura: {
        desenho: 'vcs-relogio',
        titulo: 'O relógio às 12h10',
        descricao:
          'Um relógio às 12h10, com o ponteiro dos minutos de 10 cm apontando para o 2. Uma linha tracejada passa pelo centro, na horizontal, e a altura da ponta acima dela está marcada com um ponto de interrogação.',
        valores: { hora: '12h10', ponteiro: '10 cm', pergunta: 'altura: ? cm' },
      },
      alternativas: ['cerca de 8,7 cm', 'cerca de 3,3 cm', '10 cm', 'cerca de 9,8 cm', '5 cm'],
      certa: 4,
      porques: {
        0: 'Usou o cosseno de 30°: 8,7 cm é quanto a ponta está à direita do centro, não acima.',
        1: 'Supôs que a altura cai em ritmo constante, de 10 cm no 12 a 0 no 3. Perto do 12, ela cai devagar.',
        2: 'Às 12h10 o ponteiro já saiu do 12: confira no desenho, a ponta está mais baixa que 10 cm.',
        3: 'Contou 10 minutos como 10°. Cada minuto vale 6°: 10 minutos são 60°.',
      },
      tipos: { 0: 'pergunta', 1: 'relacao', 2: 'testar', 3: 'relacao' },
      comoPensar:
        'Às 12h10 o ponteiro aponta para o 2: andou 10 de 60 minutos, 60° a partir do 12, e fica 30° acima da horizontal. No triângulo de hipotenusa 10 cm e ângulo de 30° com a horizontal, a altura é o lado oposto: 10 · sen 30° = 5 cm.',
      outroCaminho: {
        rotulo: 'pelo triângulo equilátero',
        texto:
          'O centro e as pontas no 12 e no 2 formam um triângulo equilátero de lado 10 cm (60° entre dois lados de 10). A ponta no 2 fica bem na altura do meio entre o centro e o 12: metade de 10, 5 cm.',
      },
      eSe: {
        pergunta: 'E às 12h20?',
        resposta:
          '5 cm abaixo da altura do centro: o ponteiro aponta para o 4, 30° abaixo da horizontal.',
      },
      estimativa: { faixas: ['menos de 4 cm', '4 a 7 cm', 'mais de 7 cm'], certa: 1 },
    },
    {
      tema: 'Funções e gráficos',
      aula: 24,
      treino: { nivel: 'intermediario', jogo: 9, caso: 'mo.visionario.funcional.intermediate.1' },
      pontos: 3,
      enunciado:
        'O gráfico de y = f(x) passa pelo ponto (2, 5). Por qual ponto passa, com certeza, o gráfico de y = f(x − 3) + 1?',
      figura: {
        desenho: 'vcs-grafico-ponto',
        titulo: 'O gráfico de f',
        descricao:
          'Os eixos x e y e uma curva que passa pelo ponto (2, 5), marcado. Ao lado: y = f(x − 3) + 1 passa por qual ponto?',
        valores: { ponto: [2, 5], nova: 'y = f(x − 3) + 1', pergunta: 'passa por ?' },
      },
      alternativas: ['(−1, 6)', '(5, 6)', '(5, 4)', 'Nenhum: não se conhece f(−1)', '(2, 6)'],
      certa: 1,
      porques: {
        0: 'Andou 3 para a esquerda. Em f(x − 3), o x precisa ser 3 a mais para dar a mesma entrada: o gráfico vai para a direita.',
        2: 'Desceu 1. O + 1 fora do f soma 1 à altura.',
        3: 'Testou só x = 2, que leva a f(−1). Com x = 5, a entrada do f é 2, que se conhece.',
        4: 'Fez só o + 1 e parou antes do − 3 dentro do f.',
      },
      tipos: { 0: 'relacao', 2: 'relacao', 3: 'testar', 4: 'pergunta' },
      comoPensar:
        'Procure o x que faz a entrada do f ser 2: x − 3 = 2, então x = 5. Aí y = f(2) + 1 = 5 + 1 = 6. O ponto é (5, 6).',
      outroCaminho: {
        rotulo: 'pelo deslocamento',
        texto:
          'O − 3 dentro do f leva o gráfico 3 para a direita; o + 1 fora leva 1 para cima. (2, 5) vai para (2 + 3, 5 + 1) = (5, 6).',
      },
      eSe: {
        pergunta: 'E se fosse y = f(x + 3) − 1?',
        resposta: '(−1, 4): 3 para a esquerda e 1 para baixo.',
      },
    },
    {
      tema: 'Raiz de um polinômio',
      aula: 8,
      treino: { nivel: 'intermediario', jogo: 12, caso: 'polinomios-recuperacao-2#1' },
      pontos: 3,
      enunciado: 'O número 2 é raiz do polinômio x³ − 3x² + kx − 2. Quanto vale k?',
      figura: {
        desenho: 'vcs-polinomio',
        titulo: 'O polinômio e a raiz',
        descricao:
          'Um quadro com o polinômio x³ − 3x² + kx − 2 e a informação: x = 2 é raiz. Embaixo, k com um ponto de interrogação.',
        valores: { polinomio: 'P(x) = x³ − 3x² + kx − 2', dado: 'x = 2 é raiz', pergunta: 'k = ?' },
      },
      alternativas: ['6', '−11', '2', '3', '−3'],
      certa: 3,
      porques: {
        0: 'Chegou a 2k = 6 e parou antes de dividir por 2.',
        1: 'Substituiu x = −2. A raiz é 2.',
        2: 'Esqueceu o − 2 do fim: 8 − 12 + 2k = 0.',
        4: 'Errou o sinal ao passar para o outro lado: 2k = −6.',
      },
      tipos: { 0: 'pergunta', 1: 'relacao', 2: 'casos', 4: 'relacao' },
      comoPensar:
        'Ser raiz quer dizer que P(2) = 0. Troque x por 2: 8 − 12 + 2k − 2 = 0, ou seja, 2k − 6 = 0 e k = 3. Confira: 8 − 12 + 6 − 2 = 0.',
      outroCaminho: {
        rotulo: 'pela fatoração',
        texto:
          'Com k = 3, x³ − 3x² + 3x − 2 = (x − 2)(x² − x + 1). O fator (x − 2) aparece: o resto da divisão por x − 2 é zero.',
      },
      eSe: { pergunta: 'E se a raiz fosse 1?', resposta: 'k = 4: 1 − 3 + k − 2 = 0.' },
    },
    {
      tema: 'Progressão geométrica',
      aula: 9,
      treino: { nivel: 'avancado', jogo: 11, caso: 'recorrencias-5#3' },
      pontos: 3,
      enunciado:
        'Uma folha de papel tem 0,1 mm de espessura. Dobrada ao meio 10 vezes seguidas (se fosse possível), que espessura teria a pilha?',
      figura: {
        desenho: 'vcs-dobras',
        titulo: 'A folha dobrada',
        descricao:
          'Uma folha de 0,1 mm, a mesma dobrada uma vez (2 camadas) e duas vezes (4 camadas), fora de escala. Depois de 10 dobras, a espessura com um ponto de interrogação.',
        valores: { folha: '0,1 mm', dobras: 10, pergunta: '10 dobras: ?' },
      },
      alternativas: [
        'cerca de 2 mm',
        'cerca de 10 cm',
        'cerca de 5 cm',
        'cerca de 1 m',
        'cerca de 1 mm',
      ],
      certa: 1,
      porques: {
        0: 'Multiplicou 2 por 10 (0,1 × 20). A cada dobra a espessura dobra: é 2¹⁰, não 2 × 10.',
        2: 'Contou 9 dobras: 0,1 × 2⁹ = 51,2 mm.',
        3: 'Achou 102,4 e leu em centímetros. A folha está em milímetros: 102,4 mm ≈ 10 cm.',
        4: 'Somou uma folha a cada dobra (1,1 mm). Dobrar junta a pilha toda com ela mesma.',
      },
      tipos: { 0: 'relacao', 2: 'casos', 3: 'testar', 4: 'relacao' },
      comoPensar:
        'Siga as dobras: 1, 2, 4, 8, 16… camadas. Depois de 10 dobras são 2¹⁰ = 1.024 camadas. 1.024 × 0,1 mm = 102,4 mm, cerca de 10 cm.',
      outroCaminho: {
        rotulo: 'pela PG',
        texto:
          'As espessuras formam uma PG de razão 2: aₙ = 0,1 · 2ⁿ mm. a₁₀ = 0,1 · 1.024 = 102,4 mm. Pelo atalho 2¹⁰ ≈ 1.000: cerca de 100 mm.',
      },
      eSe: {
        pergunta: 'E com 20 dobras?',
        resposta: 'Cerca de 105 m: 2²⁰ ≈ 1 milhão de camadas de 0,1 mm.',
      },
      estimativa: { faixas: ['menos de 1 cm', '1 cm a 1 m', 'mais de 1 m'], certa: 1 },
    },
    {
      tema: 'Contagem',
      aula: 12,
      treino: { nivel: 'intermediario', jogo: 18, caso: 'mo.visionario.contagem.intermediate.4' },
      pontos: 3,
      enunciado: 'Quantos números de três algarismos têm todos os algarismos ímpares?',
      figura: {
        desenho: 'vcs-casas',
        titulo: 'Três casas e os ímpares',
        descricao:
          'Três casas vazias para a centena, a dezena e a unidade. Embaixo, os algarismos ímpares: 1, 3, 5, 7 e 9.',
        valores: {
          casas: ['centena', 'dezena', 'unidade'],
          algarismos: [1, 3, 5, 7, 9],
          pergunta: 'quantos números?',
        },
      },
      alternativas: ['60', '15', '450', '243', '125'],
      certa: 4,
      porques: {
        0: 'Proibiu algarismos repetidos (5 × 4 × 3). Em 333 ou 151, repetir pode.',
        1: 'Somou as casas: 5 + 5 + 5. Cada escolha combina com todas as outras: multiplique.',
        2: 'Contou os números ímpares de três algarismos: neles, só o último precisa ser ímpar.',
        3: 'Fez 3⁵. São 3 casas com 5 opções cada: 5³.',
      },
      tipos: { 0: 'casos', 1: 'relacao', 2: 'pergunta', 3: 'relacao' },
      comoPensar:
        'Comece pequeno: com um algarismo há 5 (1, 3, 5, 7, 9). Com dois, cada um dos 5 primeiros combina com 5 segundos: 25. Com três, 25 × 5 = 125.',
      outroCaminho: {
        rotulo: 'pelo princípio multiplicativo',
        texto:
          '5 opções na centena, 5 na dezena e 5 na unidade: 5 · 5 · 5 = 125. O zero é par, então nem aparece.',
      },
      eSe: {
        pergunta: 'E se todos tivessem de ser pares?',
        resposta: '100: 4 opções na centena (2, 4, 6, 8, sem o 0) e 5 nas outras: 4 · 5 · 5.',
      },
    },
    {
      tema: 'Diagonais do cubo',
      aula: 18,
      treino: { nivel: 'intermediario', jogo: 19, caso: 'combinacoes-2#3' },
      pontos: 3,
      enunciado: 'Quantos segmentos que ligam dois vértices de um cubo passam pelo interior dele?',
      figura: {
        desenho: 'vcs-cubo',
        titulo: 'O cubo e os vértices',
        descricao:
          'Um cubo com os 8 vértices marcados por bolinhas, as arestas escondidas tracejadas. Ao lado: quantos segmentos passam por dentro?',
        valores: { pergunta: 'por dentro: quantos?' },
      },
      alternativas: ['4', '12', '8', '16', '28'],
      certa: 0,
      porques: {
        1: 'Contou as diagonais das faces, que ficam na superfície.',
        2: 'Contou uma por vértice. Cada diagonal tem duas pontas: 8 ÷ 2 = 4.',
        3: 'Somou as 12 diagonais das faces às 4 que passam por dentro.',
        4: 'Contou todos os segmentos entre vértices, com as arestas e as diagonais das faces.',
      },
      tipos: { 1: 'pergunta', 2: 'casos', 3: 'casos', 4: 'pergunta' },
      comoPensar:
        'Fique num vértice. Dos outros 7, três estão ligados por aresta e três pela diagonal de uma face. Só o vértice oposto é ligado por dentro: uma diagonal por vértice. São 8 vértices, e cada diagonal tem duas pontas: 4.',
      outroCaminho: {
        rotulo: 'contando tudo',
        texto:
          'São C(8, 2) = 28 segmentos entre vértices: 12 arestas, 12 diagonais de faces (2 em cada uma das 6) e sobram 28 − 24 = 4, que passam por dentro.',
      },
      eSe: {
        pergunta: 'E num prisma de base hexagonal?',
        resposta: '18: dos 66 segmentos, 18 são arestas e 30 são diagonais de faces.',
      },
    },
    {
      tema: 'Probabilidade',
      aula: 20,
      treino: { nivel: 'intermediario', jogo: 22, caso: 'probabilidade-em-1#5' },
      pontos: 3,
      enunciado:
        'Lançam-se dois dados comuns e multiplicam-se os números que saem. Qual é a chance de o produto ser par?',
      figura: {
        desenho: 'vcs-dados',
        titulo: 'Dois dados e o produto',
        descricao:
          'Dois dados comuns, ainda rolando, com o sinal de vezes entre eles. Ao lado: o produto é par?',
        valores: { pergunta: 'produto par?' },
      },
      alternativas: ['1/2', '1/4', '3/4', '5/7', '1: é certeza'],
      certa: 2,
      porques: {
        0: 'Supôs que par e ímpar dividem meio a meio. Basta um dos dados ser par para o produto ser par.',
        1: '1/4 é a chance de o produto ser ímpar: os dois dados ímpares.',
        3: 'Contou os 21 pares sem ordem como se tivessem a mesma chance. (1, 2) e (2, 1) são resultados diferentes.',
        4: 'Somou 1/2 + 1/2. Os dois dados podem ser pares juntos: as chances não se somam assim.',
      },
      tipos: { 0: 'relacao', 1: 'pergunta', 3: 'casos', 4: 'relacao' },
      comoPensar:
        'O produto só é ímpar se os dois forem ímpares: 3 × 3 = 9 dos 36 resultados. Os outros 27 dão produto par. 27/36 = 3/4.',
      outroCaminho: {
        rotulo: 'pelo contrário',
        texto: 'P(ímpar) = 1/2 · 1/2 = 1/4, então P(par) = 1 − 1/4 = 3/4.',
      },
      eSe: {
        pergunta: 'E com três dados?',
        resposta: '7/8: o produto só é ímpar com os três ímpares, 1/8.',
      },
      estimativa: { faixas: ['menos de 1/2', 'cerca de 1/2', 'mais de 1/2'], certa: 2 },
    },
    {
      tema: 'Logaritmo e ordem de grandeza',
      aula: 34,
      treino: { nivel: 'intermediario', jogo: 7, caso: 'equacoes-em-4#4' },
      pontos: 3,
      enunciado:
        'O logaritmo de 2 na base 10 vale cerca de 0,301. Quantos algarismos tem a escrita decimal de 2⁵⁰?',
      figura: {
        desenho: 'vcs-algarismos',
        titulo: 'Os algarismos de 2⁵⁰',
        descricao:
          'O número 2⁵⁰ escrito com casas vazias, sem dizer quantas, e o dado: log 2 ≈ 0,301.',
        valores: { numero: '2⁵⁰', dado: 'log 2 ≈ 0,301', pergunta: 'quantos algarismos?' },
      },
      alternativas: ['15', '50', '3', '16', '17'],
      certa: 3,
      porques: {
        0: 'log 2⁵⁰ ≈ 15,05 diz que 2⁵⁰ ≈ 1,1 × 10¹⁵, e 10¹⁵ já tem 16 algarismos.',
        1: 'Achou que cada dobro ganha um algarismo. Dobrar só às vezes muda o número de algarismos.',
        2: 'Calculou 2 × 50 = 100, que tem 3 algarismos. 2⁵⁰ é o 2 multiplicado por ele mesmo 50 vezes.',
        4: 'Usou 2³ ≈ 10 (50 ÷ 3 ≈ 17). Mas 2³ = 8: a conta passa do valor.',
      },
      tipos: { 0: 'casos', 1: 'relacao', 2: 'relacao', 4: 'testar' },
      comoPensar:
        'Comece por um caso que dá para conferir: 2¹⁰ = 1.024 ≈ 10³. Então 2⁵⁰ = (2¹⁰)⁵ ≈ (10³)⁵ = 10¹⁵, um pouco mais (1,024⁵ ≈ 1,13). 1,13 × 10¹⁵ tem 16 algarismos.',
      outroCaminho: {
        rotulo: 'pelo logaritmo',
        texto:
          'log 2⁵⁰ = 50 · 0,301 = 15,05. Fica entre 15 e 16: 2⁵⁰ está entre 10¹⁵ e 10¹⁶ e tem 15 + 1 = 16 algarismos.',
      },
      eSe: { pergunta: 'E 2¹⁰⁰?', resposta: '31 algarismos: log 2¹⁰⁰ ≈ 30,1.' },
      estimativa: { faixas: ['até 10', '11 a 20', 'mais de 20'], certa: 1 },
    },
    // 11–20 · 4 pontos
    {
      tema: 'Função por partes',
      aula: 7,
      treino: { nivel: 'basico', jogo: 11, caso: 'mo.visionario.funcional.basic.4' },
      pontos: 4,
      enunciado:
        'A conta de água cobra R$ 4 por m³ até 10 m³ e R$ 7 por m³ no que passar de 10 m³. Quanto paga quem gasta 16 m³?',
      figura: {
        desenho: 'vcs-faixas',
        titulo: 'As duas faixas da conta',
        descricao:
          'Uma régua de consumo de 0 a 20 m³: até 10 m³, R$ 4 por m³; acima de 10 m³, R$ 7 por m³. Uma seta marca 16 m³, com o valor a pagar em interrogação.',
        valores: {
          faixas: ['R$ 4 por m³', 'R$ 7 por m³'],
          limite: 10,
          consumo: 16,
          pergunta: '16 m³: R$ ?',
        },
      },
      alternativas: ['R$ 82', 'R$ 112', 'R$ 64', 'R$ 42', 'R$ 89'],
      certa: 0,
      porques: {
        1: 'Cobrou R$ 7 nos 16 m³. O preço maior vale só no que passa de 10.',
        2: 'Cobrou R$ 4 nos 16 m³.',
        3: 'Calculou só a parte acima de 10 m³ (6 × 7) e esqueceu os primeiros 10.',
        4: 'Contou 7 m³ acima de 10, de 10 a 16 com as duas pontas. Passam de 10 só 16 − 10 = 6.',
      },
      tipos: { 1: 'relacao', 2: 'relacao', 3: 'pergunta', 4: 'casos' },
      comoPensar:
        'Separe o consumo: os primeiros 10 m³ custam 10 × 4 = R$ 40; os 6 m³ restantes, 6 × 7 = R$ 42. Total: R$ 82.',
      outroCaminho: {
        rotulo: 'em símbolos',
        texto: 'Para x > 10: c(x) = 40 + 7(x − 10). c(16) = 40 + 42 = 82.',
      },
      eSe: {
        pergunta: 'E quem gasta 8 m³?',
        resposta: 'R$ 32: abaixo de 10 m³ só vale a primeira faixa.',
      },
      estimativa: {
        faixas: ['menos de R$ 64', 'entre R$ 64 e R$ 112', 'mais de R$ 112'],
        certa: 1,
      },
    },
    {
      tema: 'Sistemas',
      aula: 31,
      treino: { nivel: 'intermediario', jogo: 8, caso: 'mo.visionario.equacao.intermediate.4' },
      pontos: 4,
      enunciado:
        'Maçã e pera custam juntas R$ 13; pera e banana, R$ 17; maçã e banana, R$ 16. Quanto custa a banana?',
      figura: {
        desenho: 'vcs-frutas',
        titulo: 'Três etiquetas de frutas',
        descricao:
          'Três etiquetas: maçã e pera, R$ 13; pera e banana, R$ 17; maçã e banana, R$ 16. Embaixo, a banana sozinha com o preço em interrogação.',
        valores: {
          etiquetas: ['maçã + pera', 'pera + banana', 'maçã + banana'],
          precos: ['R$ 13', 'R$ 17', 'R$ 16'],
          pergunta: 'banana: R$ ?',
        },
      },
      alternativas: ['R$ 23', 'R$ 8,50', 'R$ 33', 'R$ 10', 'R$ 3'],
      certa: 3,
      porques: {
        0: 'R$ 23 é o preço das três frutas juntas.',
        1: 'Supôs pera e banana com o mesmo preço (17 ÷ 2). Elas não precisam custar igual.',
        2: 'Somou as três etiquetas (46) e tirou 13 sem dividir por 2: cada fruta aparece duas vezes na soma.',
        4: 'R$ 3 é quanto a banana custa a mais que a pera (16 − 13).',
      },
      tipos: { 0: 'pergunta', 1: 'relacao', 2: 'relacao', 4: 'pergunta' },
      comoPensar:
        'Some as três etiquetas: 13 + 17 + 16 = 46. Cada fruta entra duas vezes, então as três juntas custam 23. Tire maçã e pera (13): a banana custa 23 − 13 = R$ 10. Confira: pera 7, maçã 6.',
      outroCaminho: {
        rotulo: 'por substituição',
        texto:
          'A 3ª etiqueta menos a 1ª: banana − pera = 3. Com pera + banana = 17: 2 · banana = 20, banana = 10.',
      },
      eSe: {
        pergunta: 'E se maçã e banana custassem R$ 18?',
        resposta: 'R$ 11: as três somam 24, e 24 − 13 = 11.',
      },
    },
    {
      tema: 'Decaimento exponencial',
      aula: 6,
      treino: { nivel: 'avancado', jogo: 10, caso: 'recorrencias-5#6' },
      pontos: 4,
      enunciado:
        'Um remédio perde 20% da quantidade no corpo a cada hora. Que porcentagem da dose ainda resta depois de 3 horas?',
      figura: {
        desenho: 'vcs-remedio',
        titulo: 'A dose do remédio',
        descricao:
          'Uma coluna cheia com a dose inteira, 100%, na hora 0. Uma seta diz: perde 20% a cada hora. Na hora 3, uma coluna tracejada com um ponto de interrogação.',
        valores: { inicio: '100%', regra: ['perde 20%', 'a cada hora'], pergunta: '?%' },
      },
      alternativas: ['40%', '51,2%', '48,8%', '64%', '0,8%'],
      certa: 1,
      porques: {
        0: 'Tirou 20% da dose inicial a cada hora (3 × 20% = 60%). Cada hora tira 20% do que restou, que é menos.',
        2: '48,8% é o que saiu do corpo, não o que resta.',
        3: 'Parou em 2 horas: 0,8² = 0,64.',
        4: 'Multiplicou as perdas (0,2³). Quem se multiplica são as partes que ficam, 0,8.',
      },
      tipos: { 0: 'relacao', 2: 'pergunta', 3: 'casos', 4: 'relacao' },
      comoPensar:
        'Comece com 100 mg. Depois de 1 hora restam 80. Depois de 2, 80 − 16 = 64. Depois de 3, 64 − 12,8 = 51,2. Resta 51,2% da dose.',
      outroCaminho: {
        rotulo: 'pelo fator',
        texto: 'Perder 20% é multiplicar por 0,8. Em 3 horas: 0,8³ = 0,512 = 51,2%.',
      },
      eSe: {
        pergunta: 'E depois de 6 horas?',
        resposta: 'Cerca de 26%: 0,8⁶ ≈ 0,262, que é 51,2% de 51,2%.',
      },
      estimativa: { faixas: ['menos de 45%', '45% a 60%', 'mais de 60%'], certa: 1 },
    },
    {
      tema: 'Princípio de Cavalieri',
      aula: 26,
      treino: { nivel: 'intermediario', jogo: 33, caso: 'mo.visionario.espacial.intermediate.2' },
      pontos: 4,
      enunciado:
        'Uma pilha de cartões quadrados de 6 cm de lado foi empurrada e ficou inclinada: tem 4 cm de altura e lateral de 5 cm. Qual é o volume?',
      figura: {
        desenho: 'vcs-pilha',
        titulo: 'A pilha inclinada',
        descricao:
          'Uma pilha de cartões quadrados empurrada para o lado, vista de frente: o lado do cartão é 6 cm, a lateral inclinada mede 5 cm e a altura, na vertical tracejada, 4 cm.',
        valores: { lado: '6 cm', lateral: '5 cm', altura: '4 cm', pergunta: 'volume: ?' },
      },
      alternativas: ['180 cm³', '48 cm³', '216 cm³', '120 cm³', '144 cm³'],
      certa: 4,
      porques: {
        0: 'Usou a lateral inclinada, 5 cm, como altura. A altura é a distância na vertical: 4 cm.',
        1: 'Dividiu por 3, como numa pirâmide. A pilha é um prisma: cada cartão continua inteiro.',
        2: 'Supôs um cubo de 6 cm. A pilha tem só 4 cm de altura.',
        3: 'Multiplicou as três medidas do desenho (6 × 5 × 4). A base é o quadrado, 6 × 6.',
      },
      tipos: { 0: 'relacao', 1: 'relacao', 2: 'testar', 3: 'relacao' },
      comoPensar:
        'Antes de empurrar, a pilha era uma caixa de 6 × 6 × 4 = 144 cm³. Empurrar não muda nenhum cartão: cada camada tem a mesma área, na mesma altura. O volume continua 144 cm³.',
      outroCaminho: {
        rotulo: 'pelo princípio de Cavalieri',
        texto:
          'Sólidos de mesma altura com cortes de mesma área em cada nível têm o mesmo volume. V = área da base × altura = 36 × 4 = 144 cm³.',
      },
      eSe: {
        pergunta: 'E se a pilha fosse empurrada mais, com lateral de 8 cm e a mesma altura?',
        resposta: '144 cm³ de novo: a base e a altura não mudaram.',
      },
    },
    {
      tema: 'Lei dos cossenos',
      aula: 19,
      treino: { nivel: 'intermediario', jogo: 30, caso: 'trigonometria-3#7' },
      pontos: 4,
      enunciado:
        'De um farol, um barco está a 7 km e outro a 15 km, e as duas direções formam 60°. Qual é a distância entre os barcos?',
      figura: {
        desenho: 'vcs-farol',
        titulo: 'O farol e os dois barcos',
        descricao:
          'Um farol e duas linhas até dois barcos, uma de 7 km e outra de 15 km, com 60° entre elas, fora de escala. A distância entre os barcos, tracejada, tem um ponto de interrogação.',
        valores: { lados: ['7 km', '15 km'], angulo: '60°', pergunta: '?' },
      },
      alternativas: ['cerca de 16,6 km', '22 km', '13 km', 'cerca de 19,5 km', '11 km'],
      certa: 2,
      porques: {
        0: 'Usou Pitágoras: 7² + 15² = 274. O ângulo é 60°, não 90°.',
        1: 'Somou as distâncias. Isso só valeria com os barcos em direções opostas: o terceiro lado é menor que 7 + 15.',
        3: 'Trocou o sinal: somou 2 · 7 · 15 · cos 60° em vez de subtrair (√379).',
        4: 'Fez a média de 7 e 15. O terceiro lado depende do ângulo.',
      },
      tipos: { 0: 'relacao', 1: 'testar', 3: 'relacao', 4: 'relacao' },
      comoPensar:
        'Baixe a altura do barco de 7 km sobre a direção do outro. Com 60°, o pé fica a 7 · cos 60° = 3,5 km do farol, e a altura mede 7 · sen 60° ≈ 6,06 km. Sobram 15 − 3,5 = 11,5 km. Distância: √(11,5² + 6,06²) ≈ √(132,25 + 36,75) = √169 = 13 km.',
      outroCaminho: {
        rotulo: 'pela lei dos cossenos',
        texto: 'd² = 7² + 15² − 2 · 7 · 15 · cos 60° = 49 + 225 − 105 = 169, d = 13 km.',
      },
      eSe: {
        pergunta: 'E se o ângulo fosse 120°?',
        resposta: 'Cerca de 19,5 km: d² = 274 + 105 = 379. O ângulo maior afasta os barcos.',
      },
      estimativa: { faixas: ['menos de 8 km', '8 a 15 km', 'mais de 15 km'], certa: 1 },
    },
    {
      tema: 'Escala e volume',
      aula: 15,
      treino: { nivel: 'intermediario', jogo: 25, caso: 'mo.visionario.semelhanca.intermediate.3' },
      pontos: 4,
      enunciado:
        'A maquete maciça de um prédio, na escala 1 : 100, usa 3 kg de gesso. Quantas toneladas teria o prédio, se fosse maciço do mesmo gesso?',
      figura: {
        desenho: 'vcs-maquete',
        titulo: 'A maquete e o prédio',
        descricao:
          'Uma maquete pequena de 3 kg ao lado do contorno de um prédio grande, fora de escala, com a escala 1 : 100 e a massa do prédio em interrogação.',
        valores: { massa: '3 kg', escala: 'escala 1 : 100', pergunta: '? t' },
      },
      alternativas: ['3.000 t', '0,3 t', '30 t', '300 t', '3.000.000 t'],
      certa: 0,
      porques: {
        1: 'Multiplicou por 100, a escala do comprimento. A massa acompanha o volume.',
        2: 'Multiplicou por 100², a escala da área.',
        3: 'Contou um fator 10 a menos: 100³ é 1.000.000.',
        4: 'Achou 3.000.000 e esqueceu que o resultado estava em quilos: são 3.000 t.',
      },
      tipos: { 1: 'relacao', 2: 'relacao', 3: 'casos', 4: 'testar' },
      comoPensar:
        'Pense num cubinho da maquete de 1 cm: no prédio, ele vira um cubo de 100 cm de lado, que tem 100 × 100 × 100 = 1.000.000 cubinhos. A massa também é multiplicada por 1.000.000: 3.000.000 kg = 3.000 t.',
      outroCaminho: {
        rotulo: 'pela razão de semelhança',
        texto:
          'Comprimentos × k, áreas × k², volumes × k³. Com k = 100: 3 kg · 10⁶ = 3 · 10⁶ kg = 3 · 10³ t.',
      },
      eSe: {
        pergunta: 'E na escala 1 : 50?',
        resposta: '375 t: 3 kg × 50³ = 375.000 kg.',
      },
      estimativa: {
        faixas: ['menos de 100 t', '100 a 10.000 t', 'mais de 10.000 t'],
        certa: 1,
      },
    },
    {
      tema: 'Combinações',
      aula: 11,
      treino: { nivel: 'intermediario', jogo: 19, caso: 'combinacoes-recuperacao-1#1' },
      pontos: 4,
      enunciado:
        'Marcam-se 8 pontos numa circunferência. Quantos quadriláteros têm os quatro vértices entre esses pontos?',
      figura: {
        desenho: 'vcs-pontos-circulo',
        titulo: 'Oito pontos na circunferência',
        descricao:
          'Uma circunferência com 8 pontos marcados e um quadrilátero de exemplo com vértices em quatro deles.',
        valores: { pontos: 8, exemplo: [0, 2, 3, 6], pergunta: 'quantos quadriláteros?' },
      },
      alternativas: ['1.680', '56', '32', '70', '35'],
      certa: 3,
      porques: {
        0: 'Contou a ordem dos vértices: 8 · 7 · 6 · 5. Os mesmos 4 pontos formam um só quadrilátero.',
        1: 'Contou triângulos, C(8, 3) = 56.',
        2: 'Multiplicou 8 por 4.',
        4: 'Fixou um dos pontos: C(7, 3) = 35 conta só os quadriláteros que usam esse ponto.',
      },
      tipos: { 0: 'relacao', 1: 'pergunta', 2: 'relacao', 4: 'casos' },
      comoPensar:
        'Cada escolha de 4 pontos dá exatamente um quadrilátero. Com ordem, são 8 · 7 · 6 · 5 = 1.680; cada grupo de 4 aparece 4! = 24 vezes nessa conta: 1.680 ÷ 24 = 70.',
      outroCaminho: {
        rotulo: 'por um ponto',
        texto: 'Separe os que usam o ponto 1 e os que não usam: C(7, 3) + C(7, 4) = 35 + 35 = 70.',
      },
      eSe: { pergunta: 'E com 9 pontos?', resposta: '126: C(9, 4) = 9 · 8 · 7 · 6 ÷ 24.' },
    },
    {
      tema: 'Restos por 3 e por 5',
      aula: 41,
      treino: { nivel: 'avancado', jogo: 2, caso: 'mo.visionario.operacoes.advanced.3' },
      pontos: 4,
      enunciado:
        'Arrumando figurinhas em grupos de 3, sobram 2; em grupos de 5, sobram 4. Quantas sobram em grupos de 15?',
      figura: {
        desenho: 'vcs-grupos',
        titulo: 'Grupos de 3, de 5 e de 15',
        descricao:
          'Duas fileiras de figurinhas, sem o total: em grupos de 3 sobram 2; em grupos de 5 sobram 4. Embaixo, grupos de 15 com as que sobram em interrogação.',
        valores: {
          linhas: ['grupos de 3: sobram 2', 'grupos de 5: sobram 4'],
          pergunta: 'grupos de 15: sobram ?',
        },
      },
      alternativas: ['6', '8', '2', '29', '14'],
      certa: 4,
      porques: {
        0: 'Somou os restos. Com 6 figurinhas, em grupos de 3 não sobra nada.',
        1: 'Multiplicou os restos. Com 8, em grupos de 5 sobram 3, não 4.',
        2: 'Ficou só com o resto por 3. Com 2, em grupos de 5 sobram 2.',
        3: '29 cumpre as duas condições, mas é um total possível, não o resto: 29 = 15 + 14.',
      },
      tipos: { 0: 'relacao', 1: 'testar', 2: 'testar', 3: 'pergunta' },
      comoPensar:
        'Liste os totais que sobram 4 em grupos de 5: 4, 9, 14, 19, 24, 29… Teste grupos de 3: 4 sobra 1, 9 sobra 0, 14 sobra 2. O 14 serve, e o próximo é 14 + 15 = 29. Em grupos de 15, sobram 14.',
      outroCaminho: {
        rotulo: 'pelo que falta',
        texto:
          'Sobrar 2 em grupos de 3 é faltar 1 para fechar um grupo; sobrar 4 em grupos de 5 também. Com mais uma figurinha fecham grupos de 3 e de 5, logo de 15. Então sobram 15 − 1 = 14.',
      },
      eSe: {
        pergunta: 'E se em grupos de 5 sobrassem 3?',
        resposta: '8: 8 sobra 2 em grupos de 3 e 3 em grupos de 5.',
      },
    },
    {
      tema: 'Probabilidade condicional',
      aula: 20,
      treino: {
        nivel: 'intermediario',
        jogo: 23,
        caso: 'laboratorio.l13.condicional-arvore-tabela#1',
      },
      pontos: 4,
      enunciado:
        'Uma urna tem 3 bolas vermelhas e 2 azuis. Tiram-se duas, uma depois da outra, sem repor. A segunda é vermelha. Qual a chance de a primeira ter sido vermelha?',
      figura: {
        desenho: 'vcs-urna',
        titulo: 'A urna e as duas retiradas',
        descricao:
          'Uma urna com 3 bolas vermelhas e 2 azuis. Ao lado, duas casas: a 1ª retirada com um ponto de interrogação e a 2ª, vermelha.',
        valores: { vermelhas: 3, azuis: 2, pergunta: '1ª: vermelha?' },
      },
      alternativas: ['3/5', '1/2', '3/10', '3/4', '9/25'],
      certa: 1,
      porques: {
        0: 'Não usou a informação: 3/5 é a chance da primeira antes de saber da segunda.',
        2: '3/10 é a chance de as duas serem vermelhas, sem saber nada antes.',
        3: 'Tirou a segunda da urna mas deixou 3 vermelhas para a primeira. Se a segunda é vermelha, sobram 2 vermelhas entre 4.',
        4: '9/25 seria com reposição, e é a chance de as duas saírem vermelhas.',
      },
      tipos: { 0: 'relacao', 2: 'pergunta', 3: 'casos', 4: 'relacao' },
      comoPensar:
        'Numere as bolas e liste as 20 retiradas em ordem (5 × 4). A segunda é vermelha em 12 delas (4 × 3). Dessas, a primeira também é vermelha em 3 × 2 = 6. 6 de 12: 1/2.',
      outroCaminho: {
        rotulo: 'pela simetria',
        texto:
          'Saber da segunda é como saber da primeira: tanto faz qual sai antes. Com uma vermelha já reservada, a outra bola vem das 4 restantes, com 2 vermelhas: 2/4 = 1/2.',
      },
      eSe: {
        pergunta: 'E se a segunda fosse azul?',
        resposta: '3/4: sobram 3 vermelhas e 1 azul para a outra bola.',
      },
      estimativa: { faixas: ['menos de 0,45', '0,45 a 0,55', 'mais de 0,55'], certa: 1 },
    },
    {
      tema: 'Período e amplitude',
      aula: 19,
      treino: {
        nivel: 'intermediario',
        jogo: 29,
        caso: 'mo.visionario.trigonometria.intermediate.2',
      },
      pontos: 4,
      enunciado:
        'Um ponto de uma roda-d’água tem altura h(t) = 3 + 2 · sen(πt/6) metros, t em minutos. Por quanto tempo, em cada volta, fica acima de 4 m?',
      figura: {
        desenho: 'vcs-roda-dagua',
        titulo: 'A roda-d’água',
        descricao:
          'Uma roda-d’água com um ponto marcado na borda e a altura h(t) = 3 + 2 · sen(πt/6), em metros. Uma linha tracejada marca a altura de 4 m.',
        valores: {
          formula: 'h(t) = 3 + 2 · sen(πt/6)',
          linha: '4 m',
          pergunta: 'acima de 4 m: ? min',
        },
      },
      alternativas: ['6 minutos', '3 minutos', '4 minutos', '2 minutos', '5 minutos'],
      certa: 2,
      porques: {
        0: '6 minutos é o tempo acima do centro, 3 m. Acima de 4 m é menos.',
        1: 'Supôs que a altura muda em ritmo constante. O ponto anda devagar perto do topo e fica mais tempo lá em cima.',
        3: '2 minutos é só a subida, de t = 1 a t = 3. Ele também fica acima de 4 m na descida, até t = 5.',
        4: 't = 5 é o instante em que ele desce de 4 m, não o tempo acima.',
      },
      tipos: { 0: 'pergunta', 1: 'relacao', 3: 'casos', 4: 'pergunta' },
      comoPensar:
        'Ache quando h = 4: 2 · sen(πt/6) = 1, sen(πt/6) = 1/2. Na primeira volta, πt/6 = π/6 ou 5π/6: t = 1 e t = 5. Entre os dois, o ponto está acima de 4 m: 5 − 1 = 4 minutos.',
      outroCaminho: {
        rotulo: 'pela roda',
        texto:
          'A volta dura 12 minutos (πt/6 anda 2π quando t anda 12). Acima de 4 m, metade do raio acima do centro, fica um arco de 120°, um terço da volta: 12 ÷ 3 = 4 minutos.',
      },
      eSe: {
        pergunta: 'E com h(t) = 3 + 2 · sen(πt/12)?',
        resposta:
          '8 minutos: a volta passa a 24 minutos, e o trecho acima de 4 m continua um terço dela.',
      },
      estimativa: {
        faixas: ['menos de 1/4 da volta', '1/4 a 1/2 da volta', 'metade da volta ou mais'],
        certa: 1,
      },
      investigue: {
        kind: 'sine-period',
        label: 'v em sen(πt/v)',
        min: 2,
        max: 30,
        value: 6,
        params: { center: 3 },
      },
    },
    // 21–30 · 5 pontos
    {
      tema: 'Gráficos e amostras',
      aula: 28,
      treino: { nivel: 'intermediario', jogo: 21, caso: 'mo.visionario.dados.intermediate.2' },
      pontos: 5,
      enunciado:
        'Num site de jogos, 8 mil de 10 mil visitantes jogam mais de 2 h por dia. Entre 200 alunos sorteados numa escola, 30. Quanto estimar para a escola?',
      figura: {
        desenho: 'vcs-pesquisas',
        titulo: 'Duas pesquisas',
        descricao:
          'Dois quadros. No site de jogos, quem quis responder: 8 mil de 10 mil jogam mais de 2 horas por dia. Na escola, 200 alunos sorteados: 30 jogam. Embaixo, a estimativa para a escola em interrogação.',
        valores: {
          site: ['site de jogos', 'quem quis responder', '8 mil de 10 mil'],
          escola: ['escola', '200 alunos sorteados', '30 de 200'],
          pergunta: 'na escola: ?%',
        },
      },
      alternativas: ['80%', 'cerca de 79%', '47,5%', '30%', '15%'],
      certa: 4,
      porques: {
        0: 'Usou a pesquisa do site: quem responde lá gosta de jogos e não é da escola. Amostra maior não corrige quem foi escolhido.',
        1: 'Juntou as duas pesquisas (8.030 de 10.200). Misturar a amostra viciada com a sorteada estraga a sorteada.',
        2: 'Fez a média de 80% e 15%. O site não fala da escola.',
        3: 'Leu 30 alunos como 30%. São 30 de 200.',
      },
      tipos: { 0: 'relacao', 1: 'casos', 2: 'relacao', 3: 'testar' },
      comoPensar:
        'Pergunte primeiro quem foi ouvido. No site, só visitantes que quiseram responder: dizem algo sobre eles, não sobre a escola. Na escola, 200 sorteados: 30 de 200 = 15%.',
      outroCaminho: {
        rotulo: 'pela fração',
        texto:
          '30/200 = 15/100 = 15%. Os 80% do site ficam de fora porque a amostra não foi sorteada entre os alunos.',
      },
      eSe: {
        pergunta: 'E se os 200 fossem os alunos na sala de informática no intervalo?',
        resposta:
          'A estimativa perde a força: quem está ali pode jogar mais que os outros. A amostra precisa ser sorteada entre todos.',
      },
      estimativa: { faixas: ['menos de 25%', '25% a 60%', 'mais de 60%'], certa: 0 },
    },
    {
      tema: 'Distância no espaço',
      aula: 25,
      treino: {
        nivel: 'intermediario',
        jogo: 34,
        caso: 'mo.visionario.analitica3d.intermediate.3',
      },
      pontos: 5,
      enunciado:
        'Um drone vai em linha reta do ponto (1, 2, 3) ao ponto (4, 6, 15), com coordenadas em metros. Quantos metros ele voa?',
      figura: {
        desenho: 'vcs-drone',
        titulo: 'O voo do drone',
        descricao:
          'Eixos x, y e z em perspectiva, o ponto de partida (1, 2, 3) e o de chegada (4, 6, 15), ligados por uma reta tracejada com um ponto de interrogação.',
        valores: { de: '(1, 2, 3)', ate: '(4, 6, 15)', pergunta: '? m' },
      },
      alternativas: ['5 m', '13 m', '19 m', '12 m', 'cerca de 20,3 m'],
      certa: 1,
      porques: {
        0: 'Esqueceu a altura: √(3² + 4²) = 5 é só o deslocamento no chão.',
        2: 'Somou 3 + 4 + 12: é o caminho em escada, pelas três direções. A reta é mais curta.',
        3: '12 m é só a subida.',
        4: 'Usou as somas das coordenadas, (5, 8, 18), em vez das diferenças.',
      },
      tipos: { 0: 'casos', 2: 'relacao', 3: 'pergunta', 4: 'relacao' },
      comoPensar:
        'Ache quanto ele anda em cada direção: 3, 4 e 12. No chão, 3 e 4 dão √(9 + 16) = 5. Com a subida de 12: √(5² + 12²) = √169 = 13 m.',
      outroCaminho: {
        rotulo: 'em símbolos',
        texto: 'd = √(3² + 4² + 12²) = √(9 + 16 + 144) = √169 = 13.',
      },
      eSe: {
        pergunta: 'E se ele fosse até (7, 10, 27)?',
        resposta: '26 m: as diferenças dobram (6, 8, 24), e a distância também.',
      },
    },
    {
      tema: 'Modelo e limite',
      aula: 7,
      treino: { nivel: 'avancado', jogo: 10, caso: 'recorrencias-5#8' },
      pontos: 5,
      enunciado:
        'Um bebê mediu 50 cm ao nascer e 75 cm com 1 ano. Modelo A: +25 cm/ano. Modelo B: ×1,5 por ano. O que cada um prevê aos 20 anos?',
      figura: {
        desenho: 'vcs-bebe',
        titulo: 'Dois modelos com os mesmos dados',
        descricao:
          'Um gráfico de altura por idade com dois pontos: 50 cm ao nascer e 75 cm com 1 ano. Saem deles duas curvas, a do modelo A (+25 cm por ano) e a do B (×1,5 por ano); aos 20 anos, um ponto de interrogação.',
        valores: {
          dados: [50, 75],
          modelos: ['A: +25 cm/ano', 'B: ×1,5 por ano'],
          pergunta: 'aos 20 anos: ?',
        },
      },
      alternativas: [
        'A: 5,5 m; B: cerca de 1,7 km. Nenhum serve',
        'A: 5,5 m; B: 15 m. Nenhum serve',
        'A: 5,5 m; B: cerca de 1,7 km. Só o A serve',
        'A: 5 m; B: cerca de 1,7 km. Nenhum serve',
        'Nenhum: aos 20 anos, cerca de 1,75 m',
      ],
      certa: 0,
      porques: {
        1: 'No B, multiplicou 1,5 por 20. Multiplicar por 1,5 a cada ano é 1,5²⁰ ≈ 3.325.',
        2: '5,5 m também é impossível: o modelo A acerta o 1º ano, mas não vale por 20 anos.',
        3: 'No A, esqueceu os 50 cm do nascimento: 25 × 20 = 500 cm.',
        4: '1,75 m é a altura que se espera de verdade, não o que os modelos preveem.',
      },
      tipos: { 1: 'relacao', 2: 'testar', 3: 'casos', 4: 'pergunta' },
      comoPensar:
        'Calcule alguns anos. A: 50, 75, 100, 125… aos 20, 50 + 25 · 20 = 550 cm = 5,5 m. B: 50, 75, 112,5, 168,75… aos 20, 50 · 1,5²⁰ ≈ 166.000 cm, cerca de 1,7 km. Os dois acertam o 1º ano e erram longe dele.',
      outroCaminho: {
        rotulo: 'pelo limite do modelo',
        texto:
          'Os dois foram feitos com só dois pontos, o nascimento e 1 ano. Fora desse trecho nada os confirma, e o crescimento de uma pessoa desacelera e para perto dos 18 anos.',
      },
      eSe: {
        pergunta: 'E se usássemos os modelos para 2 anos?',
        resposta:
          'A dá 1 m e B, cerca de 1,1 m. Uma criança de 2 anos mede perto de 85 cm: já aos 2 anos os dois passam do real.',
      },
      estimativa: {
        faixas: ['B aos 20: menos de 10 m', 'B aos 20: de 10 m a 1 km', 'B aos 20: mais de 1 km'],
        certa: 2,
      },
    },
    {
      tema: 'Recorrência e padrão',
      aula: 10,
      treino: { nivel: 'avancado', jogo: 14, caso: 'inducao-4#1' },
      pontos: 5,
      enunciado:
        'Na Torre de Hanói, mover n discos exige aₙ movimentos, com a₁ = 1 e aₙ₊₁ = 2aₙ + 1. Quantos movimentos exigem 10 discos?',
      figura: {
        desenho: 'vcs-hanoi',
        titulo: 'A Torre de Hanói',
        descricao:
          'Três pinos e uma torre de discos no primeiro, do maior embaixo ao menor em cima. Ao lado, a regra: a₁ = 1 e aₙ₊₁ = 2aₙ + 1; para 10 discos, um ponto de interrogação.',
        valores: { discos: 5, regra: ['a₁ = 1', 'aₙ₊₁ = 2aₙ + 1'], pergunta: 'a₁₀ = ?' },
      },
      alternativas: ['1.024', '19', '1.023', '511', '2.047'],
      certa: 2,
      porques: {
        0: 'Viu o padrão 2ⁿ e esqueceu o − 1: 1, 3, 7, 15 ficam 1 abaixo de 2, 4, 8, 16.',
        1: 'Supôs que cresce de 2 em 2 (1, 3, 5…). Pela regra, a₃ = 7: faltou testar.',
        3: 'Parou em 9 discos: a₉ = 511.',
        4: 'Contou um disco a mais: a₁₁ = 2.047.',
      },
      tipos: { 0: 'relacao', 1: 'testar', 3: 'casos', 4: 'casos' },
      comoPensar:
        'Calcule os primeiros: 1, 3, 7, 15, 31. Cada um é 1 a menos que uma potência de 2: aₙ = 2ⁿ − 1. Para 10 discos, 2¹⁰ − 1 = 1.023. Confira seguindo a regra até o fim: …, 255, 511, 1.023.',
      outroCaminho: {
        rotulo: 'somando 1',
        texto:
          'Some 1 aos dois lados: aₙ₊₁ + 1 = 2(aₙ + 1). Então aₙ + 1 dobra a cada disco, começando em 2: aₙ + 1 = 2ⁿ.',
      },
      eSe: {
        pergunta: 'E se a regra fosse aₙ₊₁ = 2aₙ + 2, com a₁ = 2?',
        resposta: '2.046: aₙ + 2 dobra a cada passo, começando em 4, e a₁₀ = 2¹¹ − 2.',
      },
    },
    {
      tema: 'Invariantes',
      aula: 22,
      treino: { nivel: 'avancado', jogo: 3, caso: 'laboratorio.l10.invariantes#1' },
      pontos: 5,
      enunciado:
        'Há 2 camaleões vermelhos, 3 verdes e 4 azuis. Quando dois de cores diferentes se encontram, ambos mudam para a terceira cor. Podem ficar todos da mesma cor?',
      figura: {
        desenho: 'vcs-camaleoes',
        titulo: 'Os camaleões e a regra',
        descricao:
          'Três grupos de camaleões: 2 vermelhos, 3 verdes e 4 azuis. Embaixo, a regra: quando dois de cores diferentes se encontram, os dois viram a terceira cor.',
        valores: {
          grupos: [2, 3, 4],
          nomes: ['vermelhos', 'verdes', 'azuis'],
          regra: ['dois de cores diferentes se encontram:', 'os dois viram a terceira cor'],
          pergunta: 'todos da mesma cor?',
        },
      },
      alternativas: [
        'Sim: todos azuis, que já são a maioria',
        'Sim, depois de encontros suficientes',
        'Não: o total, 9, nunca muda',
        'Não: as diferenças entre as cores mudam de 3 em 3 e nenhuma é múltipla de 3',
        'Não: os azuis só podem aumentar',
      ],
      certa: 3,
      porques: {
        0: 'Ser maioria não garante nada: para todos ficarem azuis, vermelhos e verdes teriam de zerar juntos, e a diferença entre eles só muda de 3 em 3, a partir de 1.',
        1: 'Nenhuma sequência de encontros chega lá: as diferenças, divididas por 3, sempre deixam o mesmo resto.',
        2: 'O total não muda, é verdade, mas 9 camaleões de uma cor só também somam 9: o total não decide.',
        4: 'Um azul que encontra um vermelho vira verde: os azuis também diminuem.',
      },
      tipos: { 0: 'relacao', 1: 'testar', 2: 'relacao', 4: 'testar' },
      comoPensar:
        'Teste encontros e olhe as diferenças. (2, 3, 4) → vermelho com verde → (1, 2, 6) → verde com azul → (3, 1, 5). Cada diferença muda 0 ou 3; as de início, 1, 1 e 2, nunca chegam a um múltiplo de 3. Todos de uma cor exigiria duas cores com 0, de diferença 0.',
      outroCaminho: {
        rotulo: 'pelos restos',
        texto:
          'Por 3, (2, 3, 4) deixa os restos (2, 0, 1). Um encontro tira 1 de duas cores e soma 2 na outra: por 3, é tirar 1 de todas. Os três restos seguem sempre diferentes, e todos de uma cor exigiria dois zeros, de restos iguais.',
      },
      eSe: {
        pergunta: 'E com 2 vermelhos, 5 verdes e 2 azuis?',
        resposta: 'Sim: dois encontros de vermelho com azul deixam os 9 verdes.',
      },
    },
    {
      tema: 'Contagem com repetição',
      aula: 33,
      treino: { nivel: 'avancado', jogo: 17, caso: 'combinacoes-4#4' },
      pontos: 5,
      enunciado:
        'De quantos jeitos se podem repartir 6 figurinhas iguais entre 3 irmãos, se alguém pode ficar sem nenhuma?',
      figura: {
        desenho: 'vcs-figurinhas',
        titulo: 'Seis figurinhas, três irmãos',
        descricao:
          'Seis figurinhas iguais numa fileira e três irmãos embaixo, cada um com uma caixa vazia. Ao lado: de quantos jeitos?',
        valores: { figurinhas: 6, irmaos: 3, pergunta: 'quantos jeitos?' },
      },
      alternativas: ['729', '10', '7', '21', '28'],
      certa: 4,
      porques: {
        0: 'Tratou as figurinhas como diferentes: 3⁶ escolhe um irmão para cada uma. Como são iguais, só importa quantas cada um recebe.',
        1: 'Contou só os jeitos em que todos recebem pelo menos uma.',
        2: 'Tratou os irmãos como iguais: 4, 1, 1 e 1, 4, 1 são jeitos diferentes.',
        3: 'Usou um lugar a menos: C(7, 2). São 6 bolinhas e 2 tracinhos, 8 lugares.',
      },
      tipos: { 0: 'relacao', 1: 'pergunta', 2: 'casos', 3: 'casos' },
      comoPensar:
        'Fixe o que o 1º irmão recebe. Com 0, os outros dois repartem 6: 7 jeitos. Com 1: 6 jeitos. … Com 6: 1 jeito. Total: 7 + 6 + 5 + 4 + 3 + 2 + 1 = 28.',
      outroCaminho: {
        rotulo: 'bolinhas e tracinhos',
        texto:
          'Enfileire 6 bolinhas e 2 tracinhos: as bolinhas antes do 1º tracinho são do 1º irmão, e assim por diante. Basta escolher os lugares dos 2 tracinhos entre 8: C(8, 2) = 28.',
      },
      eSe: { pergunta: 'E com 4 irmãos?', resposta: '84: C(9, 3), com 6 bolinhas e 3 tracinhos.' },
    },
    {
      tema: 'Resto de um polinômio',
      aula: 8,
      treino: { nivel: 'intermediario', jogo: 12, caso: 'mo.visionario.polinomio.intermediate.1' },
      pontos: 5,
      enunciado:
        'Um polinômio P tem P(1) = 3 e P(2) = 5. Qual é o resto da divisão de P(x) por (x − 1)(x − 2)?',
      figura: {
        desenho: 'vcs-resto',
        titulo: 'A divisão do polinômio',
        descricao:
          'Um quadro com P(1) = 3 e P(2) = 5 e a divisão de P(x) por (x − 1)(x − 2), com o resto em interrogação.',
        valores: {
          dados: ['P(1) = 3', 'P(2) = 5'],
          divisor: 'P(x) ÷ (x − 1)(x − 2)',
          pergunta: 'resto = ?',
        },
      },
      alternativas: ['15', '2x + 1', 'x + 2', '3', '8'],
      certa: 1,
      porques: {
        0: 'Multiplicou os dois restos. O resto por um polinômio de grau 2 tem a forma ax + b.',
        2: 'x + 2 dá 3 em x = 1, mas 4 em x = 2. Faltou testar a segunda condição.',
        3: '3 é só o resto da divisão por x − 1.',
        4: 'Somou os dois restos.',
      },
      tipos: { 0: 'relacao', 2: 'testar', 3: 'pergunta', 4: 'relacao' },
      comoPensar:
        'Escreva P(x) = (x − 1)(x − 2) · Q(x) + ax + b. Em x = 1 o primeiro termo some: a + b = 3. Em x = 2: 2a + b = 5. Então a = 2 e b = 1: o resto é 2x + 1.',
      outroCaminho: {
        rotulo: 'pela reta',
        texto:
          'O resto r(x) = ax + b é a reta que passa por (1, 3) e (2, 5): sobe 2 quando x sobe 1, então r(x) = 2x + 1.',
      },
      eSe: {
        pergunta: 'E se P(2) fosse 3?',
        resposta: 'O resto seria 3: a reta por (1, 3) e (2, 3) é horizontal.',
      },
    },
    {
      tema: 'Ladrilhamento',
      aula: 14,
      treino: { nivel: 'intermediario', jogo: 27, caso: 'mo.visionario.angulos.intermediate.3' },
      pontos: 5,
      enunciado:
        'Um piso grande usa octógonos regulares e quadrados; em cada vértice há dois octógonos e um quadrado. Se há 100 octógonos, há cerca de quantos quadrados?',
      figura: {
        desenho: 'vcs-vertice',
        titulo: 'Um vértice do piso',
        descricao:
          'Um vértice do piso em que se encontram dois octógonos regulares e um quadrado, sem sobrar espaço. Ao lado: com 100 octógonos, quantos quadrados?',
        valores: { octogonos: '100 octógonos', pergunta: '? quadrados' },
      },
      alternativas: ['100', '200', '400', '25', '800'],
      certa: 0,
      porques: {
        1: 'Contou os 800 cantos dos octógonos como vértices do piso. Cada vértice é canto de dois octógonos: são 400.',
        2: 'Pôs um quadrado para cada vértice. Cada quadrado tem 4 vértices: 400 vértices dão 100 quadrados.',
        3: 'Dividiu 100 por 4. Cada quadrado encosta em 4 octógonos, mas cada octógono também encosta em 4 quadrados.',
        4: '800 é o número de cantos dos octógonos.',
      },
      tipos: { 1: 'casos', 2: 'relacao', 3: 'relacao', 4: 'pergunta' },
      comoPensar:
        'Olhe um octógono do piso: os lados alternam entre encostar num quadrado e noutro octógono, então ele encosta em 4 quadrados. Cada quadrado encosta em 4 octógonos. Contando os encostos: 100 × 4 = quadrados × 4. São cerca de 100 quadrados.',
      outroCaminho: {
        rotulo: 'contando vértices de dois jeitos',
        texto:
          'Os 100 octógonos têm 800 cantos, e cada vértice do piso é canto de 2 octógonos: 400 vértices. Cada vértice tem 1 quadrado, e cada quadrado tem 4 vértices: 400 ÷ 4 = 100.',
      },
      eSe: {
        pergunta: 'E num piso de hexágonos e triângulos, com dois de cada em cada vértice?',
        resposta:
          'Cerca de 200 triângulos para 100 hexágonos: 600 cantos de hexágono dão 300 vértices, e cada vértice tem 2 triângulos.',
      },
    },
    {
      tema: 'Extremos',
      aula: 38,
      treino: {
        nivel: 'intermediario',
        jogo: 24,
        caso: 'mo.visionario.coordenadas.intermediate.3',
      },
      pontos: 5,
      enunciado:
        'A dista 3 m de um rio reto; B, do mesmo lado, a 5 m, 6 m adiante. Qual o menor caminho de A ao rio e daí a B?',
      figura: {
        desenho: 'vcs-rio',
        titulo: 'Do ponto A ao rio e ao ponto B',
        descricao:
          'Uma margem reta de rio embaixo. A está a 3 m dela; B, do mesmo lado, a 5 m, e 6 m adiante de A na direção da margem. O ponto em que se toca o rio não está marcado.',
        valores: { a: '3 m', b: '5 m', adiante: '6 m', pergunta: 'menor caminho: ?' },
      },
      alternativas: ['cerca de 10,8 m', 'cerca de 6,3 m', '10 m', '14 m', 'cerca de 10,1 m'],
      certa: 2,
      porques: {
        0: 'Desceu reto de A até o rio e testou só esse ponto. Outros pontos dão caminhos menores.',
        1: 'Ligou A a B direto, sem passar pelo rio.',
        3: 'Andou em L: 3 m até o rio, 6 m pela margem e 5 m até B.',
        4: 'Escolheu o ponto do meio da margem. É perto do menor, mas o melhor ponto fica mais perto de A.',
      },
      tipos: { 0: 'testar', 1: 'pergunta', 3: 'relacao', 4: 'testar' },
      comoPensar:
        'Teste pontos da margem, medidos a partir do pé de A: em 0 m, o caminho dá 3 + √61 ≈ 10,8; em 3 m, ≈ 10,1; em 2 m, ≈ 10,01; em 2,25 m, 3,75 + 6,25 = 10. O menor vale 10 m.',
      outroCaminho: {
        rotulo: 'pelo espelho',
        texto:
          'Reflita B no rio: B′ fica 5 m do outro lado. Ir de A ao rio e a B tem o mesmo tamanho que ir de A ao rio e a B′. O menor é a linha reta de A a B′: √(6² + 8²) = 10 m.',
      },
      eSe: {
        pergunta: 'E se B estivesse a 3 m do rio, como A?',
        resposta: 'Cerca de 8,5 m: √(6² + 6²) = 6√2, tocando o rio bem no meio.',
      },
      estimativa: { faixas: ['menos de 8 m', '8 a 12 m', 'mais de 12 m'], certa: 1 },
    },
    {
      tema: 'Argumentação',
      aula: 23,
      treino: {
        nivel: 'intermediario',
        jogo: 3,
        caso: 'mo.visionario.quadrados-magicos.intermediate.1',
      },
      pontos: 5,
      enunciado:
        'Numa festa com 9 pessoas, cada uma diz quantas mãos apertou. Pode cada uma ter apertado exatamente 3 mãos?',
      figura: {
        desenho: 'vcs-festa',
        titulo: 'Nove pessoas na festa',
        descricao:
          'Nove pessoas em roda, sem nenhum aperto de mão desenhado, e a pergunta: cada uma pode ter apertado 3 mãos?',
        valores: { pessoas: 9, pergunta: 'cada uma, 3 apertos?' },
      },
      alternativas: [
        'Sim: são 27 apertos de mão',
        'Sim: três grupos de 3 em que todos se cumprimentam',
        'Sim: em roda, cada um aperta as mãos dos dois vizinhos e da pessoa em frente',
        'Não: a soma, 27, teria de ser o dobro do número de apertos',
        'Não: com 9 pessoas, ninguém consegue apertar 3 mãos',
      ],
      certa: 3,
      porques: {
        0: 'Cada aperto envolve duas pessoas e entra duas vezes na soma: 27 apertos dariam 54.',
        1: 'Num grupo de 3, cada pessoa aperta só 2 mãos.',
        2: 'Com 9 pessoas na roda não há pares de frente: ao formar os pares, uma pessoa sobra.',
        4: 'Uma pessoa sozinha pode apertar até 8 mãos. O problema é todas apertarem 3 ao mesmo tempo.',
      },
      tipos: { 0: 'relacao', 1: 'testar', 2: 'casos', 4: 'pergunta' },
      comoPensar:
        'Teste com menos gente: 3 pessoas, cada uma apertando 1 mão. A 1ª aperta a da 2ª, e a 3ª fica sem par. Cada aperto soma 2 nas contagens, uma para cada pessoa, então a soma é sempre par. Com 9 pessoas e 3 cada, a soma seria 27, ímpar: impossível.',
      outroCaminho: {
        rotulo: 'contar de dois jeitos',
        texto:
          'Conte os pares (pessoa, aperto): por pessoa, 9 · 3 = 27; por aperto, 2 vezes o número de apertos, que é par. 27 não é par: não pode ser.',
      },
      eSe: {
        pergunta: 'E com 10 pessoas, 3 mãos cada?',
        resposta:
          'Pode: a soma é 30, e são 15 apertos. Por exemplo, em roda, os dois vizinhos e quem está bem em frente.',
      },
    },
  ],
}
