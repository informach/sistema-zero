import type { ProvaDoArquiteto } from './tipos'

/**
 * Canguru C do Arquiteto (versão 2, 9º ano): 30 questões autorais em 3 blocos de 10 (3, 4 e 5
 * pontos), do mais fácil ao mais difícil dentro de cada bloco. Cada errada é um engano real, com o
 * porquê e o tipo; a correção traz dois caminhos (o primeiro pelo caso) e um "E se…?". A única
 * questão de mínimo de x² das provas do Arquiteto fica aqui (a 23ª, com a parábola sem o vértice
 * marcado). A certa aparece 6 vezes em cada letra.
 */
export const CANGURU_C: ProvaDoArquiteto = {
  arquivo: 'canguru-c',
  titulo: 'Canguru C',
  pausas: [10, 20],
  questoes: [
    // 1–10 · 3 pontos
    {
      tema: 'Notação científica',
      aula: 23,
      treino: { nivel: 'basico', jogo: 1, caso: 'mo.arquiteto.extremos.basic.4' },
      pontos: 3,
      enunciado:
        'Uma bactéria mede 2 × 10⁻⁶ m de comprimento. Quantas bactérias, enfileiradas uma depois da outra, cobrem 1 mm?',
      figura: {
        desenho: 'arc-bacterias',
        titulo: 'Bactérias em fila',
        descricao:
          'Uma fila de bactérias vistas no microscópio, fora de escala, ao longo de um segmento de 1 mm. Cada bactéria mede 2 × 10⁻⁶ m.',
        valores: { total: '1 mm', cada: 'cada uma: 2 × 10⁻⁶ m', pergunta: 'quantas cobrem 1 mm?' },
      },
      alternativas: ['5 000', '2 000', '500', '500 000', '0,002'],
      certa: 2,
      porques: {
        0: 'Usou 1 mm = 10⁻² m, que é 1 cm. 1 mm é 10⁻³ m.',
        1: 'Multiplicou pelo 2 em vez de dividir por ele.',
        3: 'Esse é o número que cobre 1 m, não 1 mm.',
        4: 'Dividiu ao contrário: 0,002 mm é o tamanho de uma bactéria.',
      },
      tipos: { 0: 'relacao', 1: 'relacao', 3: 'pergunta', 4: 'pergunta' },
      comoPensar:
        'Pense em milionésimos de metro: 1 mm = 10⁻³ m são 1 000 milionésimos (10⁻³ = 1 000 × 10⁻⁶). Cada bactéria ocupa 2 deles. 1 000 ÷ 2 = 500 bactérias.',
      outroCaminho: {
        rotulo: 'em símbolos',
        texto: '10⁻³ ÷ (2 × 10⁻⁶) = (1 ÷ 2) × 10⁻³⁺⁶ = 0,5 × 10³ = 500',
      },
      eSe: {
        pergunta: 'E se a bactéria medisse 5 × 10⁻⁷ m?',
        resposta: '2 000: 1 mm tem 10 000 pedaços de 10⁻⁷ m, e cada bactéria ocupa 5.',
      },
    },
    {
      tema: 'Raízes quadradas',
      aula: 23,
      treino: { nivel: 'basico', jogo: 22, caso: 'mo.arquiteto.pitagoras.basic.4' },
      pontos: 3,
      enunciado:
        'Dois quadrados, de áreas 50 cm² e 18 cm², estão lado a lado, com as bases na mesma reta. Quanto mede a base da figura toda?',
      figura: {
        desenho: 'arc-quadrados',
        titulo: 'Dois quadrados lado a lado',
        descricao:
          'Um quadrado de área 50 cm² e, encostado à direita, um menor de área 18 cm², com as bases na mesma reta. A base toda está marcada com um ponto de interrogação.',
        valores: { areas: [50, 18], unidade: 'cm²' },
      },
      alternativas: ['8√2 cm', '√68 cm', '34√2 cm', '8√4 cm', '2√2 cm'],
      certa: 0,
      porques: {
        1: 'Juntou as áreas num quadrado só. Os lados se somam; as áreas, não.',
        2: 'Tirou o 25 e o 9 da raiz sem tirar a raiz deles: √25 = 5 e √9 = 3.',
        3: 'Somou o que está dentro da raiz. 5√2 + 3√2 = 8√2: a raiz continua √2.',
        4: '2√2 é quanto um lado passa do outro, não a base toda.',
      },
      tipos: { 1: 'relacao', 2: 'relacao', 3: 'relacao', 4: 'pergunta' },
      comoPensar:
        'Ache o lado de cada quadrado. 50 = 25 × 2, então o lado é √50 = 5√2. 18 = 9 × 2, lado 3√2. Lado a lado, as bases se somam: 5√2 + 3√2 = 8√2 cm.',
      outroCaminho: {
        rotulo: 'pela estimativa',
        texto:
          '7 × 7 = 49, então √50 é pouco mais que 7, cerca de 7,1; √18 fica perto de 4,2. A base tem cerca de 11,3 cm, e 8√2 ≈ 11,3. Já √68 ≈ 8,2 e 8√4 = 16 não servem.',
      },
      eSe: {
        pergunta: 'E se as áreas fossem 12 cm² e 27 cm²?',
        resposta: '5√3 cm: os lados são 2√3 e 3√3.',
      },
    },
    {
      tema: 'Aumento e queda seguidos',
      aula: 11,
      treino: { nivel: 'intermediario', jogo: 12, caso: 'mo.arquiteto.porcentagem.intermediate.1' },
      pontos: 3,
      enunciado:
        'O preço de um jogo aumentou 50% e, um mês depois, caiu 40%. O preço de agora é quantos por cento do preço do começo?',
      figura: {
        desenho: 'arc-etapas',
        titulo: 'Um aumento e uma queda',
        descricao:
          'O preço do começo, depois um aumento de 50% e uma queda de 40% do novo preço. Embaixo, o preço de agora com um ponto de interrogação.',
        valores: {
          inicio: 'preço do começo',
          passos: ['+ 50%', '− 40% do novo preço'],
          fim: 'agora: ?% do começo',
        },
      },
      alternativas: ['110%', '10%', '190%', '60%', '90%'],
      certa: 4,
      porques: {
        0: 'Juntou os dois: + 50% e − 40%. Os 40% são tirados do preço já aumentado, não do preço do começo.',
        1: '10% é quanto o preço caiu no fim. A pergunta é quanto ele é do preço do começo.',
        2: 'Somou os dois ao 100%. O segundo é queda: ele tira.',
        3: 'Usou só a queda. Antes dela, o preço subiu para 150% do começo.',
      },
      tipos: { 0: 'relacao', 1: 'pergunta', 2: 'relacao', 3: 'pergunta' },
      comoPensar:
        'Teste com um preço fácil: R$ 100. Com 50% a mais, vai a R$ 150. 40% de 150 são R$ 60: fica R$ 90. De R$ 100 para R$ 90: o preço de agora é 90% do preço do começo.',
      outroCaminho: {
        rotulo: 'em símbolos',
        texto: '1,5 × 0,6 = 0,90 → 90% do preço do começo',
      },
      eSe: {
        pergunta: 'E se a queda de 40% viesse antes do aumento de 50%?',
        resposta: 'Também 90%: 0,6 × 1,5 dá o mesmo que 1,5 × 0,6.',
      },
    },
    {
      tema: 'Escala e área',
      aula: 15,
      treino: { nivel: 'intermediario', jogo: 14, caso: 'mo.arquiteto.proporcao.intermediate.4' },
      pontos: 3,
      enunciado:
        'Num mapa na escala 1 : 50 000, um parque ocupa 6 cm². Qual é a área real do parque?',
      figura: {
        desenho: 'arc-mapa',
        titulo: 'O parque no mapa',
        descricao:
          'Um mapa com ruas e um parque pintado de verde, que ocupa 6 cm² no mapa. No canto, a escala: 1 : 50 000.',
        valores: { area: '6 cm² no mapa', escala: 'escala 1 : 50 000' },
      },
      alternativas: ['3 km²', '1,5 km²', '0,25 km²', '150 km²', '15 km²'],
      certa: 1,
      porques: {
        0: 'Usou a escala do comprimento na área: 6 × 0,5 km. Cada cm² vale 0,5 km × 0,5 km.',
        2: '0,25 km² é a área de 1 cm² do mapa. Faltou vezes 6.',
        3: 'Leu 1 cm como 5 km. 50 000 cm são 500 m.',
        4: 'Errou a troca de unidade: 1 km² tem 1 000 000 m², não 100 000.',
      },
      tipos: { 0: 'relacao', 2: 'pergunta', 3: 'relacao', 4: 'relacao' },
      comoPensar:
        'Desenhe 1 cm² no mapa: um quadradinho de 1 cm por 1 cm. Cada 1 cm vale 50 000 cm = 500 m = 0,5 km. O quadradinho vale 0,5 km × 0,5 km = 0,25 km². O parque tem 6 deles: 1,5 km².',
      outroCaminho: {
        rotulo: 'pela razão das áreas',
        texto:
          'Os comprimentos ficam 50 000 vezes maiores, e as áreas, 50 000 × 50 000 = 2 500 000 000 vezes. 6 cm² viram 15 000 000 000 cm², e 1 km² tem 10 000 000 000 cm²: 1,5 km².',
      },
      eSe: {
        pergunta: 'E se a escala fosse 1 : 100 000?',
        resposta: '6 km²: 1 cm vale 1 km, e cada cm² vale 1 km².',
      },
    },
    {
      tema: 'Ângulo inscrito na circunferência',
      aula: 31,
      treino: { nivel: 'intermediario', jogo: 24, caso: 'mo.arquiteto.poligonos.intermediate.2' },
      pontos: 3,
      enunciado:
        'A, B e C estão numa circunferência de centro O. O ângulo AOB mede 110°, e C está no arco maior. Quanto mede o ângulo ACB?',
      figura: {
        desenho: 'arc-circulo-angulo',
        titulo: 'Ângulo no centro e na circunferência',
        descricao:
          'Uma circunferência de centro O, com A e B embaixo e C em cima, no arco maior. O ângulo AOB, no centro, mede 110°; o ângulo ACB está com um ponto de interrogação.',
        valores: { central: 110 },
      },
      alternativas: ['110°', '125°', '35°', '55°', '70°'],
      certa: 3,
      porques: {
        0: 'O ângulo em C, na circunferência, é a metade do ângulo no centro.',
        1: '125° seria com C no arco menor, do outro lado de AB.',
        2: '35° é o ângulo OAB, do triângulo AOB.',
        4: 'Fez 180° − 110°. Isso não é o ângulo em C.',
      },
      tipos: { 0: 'relacao', 1: 'casos', 2: 'pergunta', 4: 'relacao' },
      comoPensar:
        'Teste um caso conhecido: se AB fosse um diâmetro, o ângulo AOB seria 180° e o ângulo em C, 90°, a metade. Vale sempre: o ângulo na circunferência é a metade do ângulo no centro que olha o mesmo arco. 110 ÷ 2 = 55°.',
      outroCaminho: {
        rotulo: 'em símbolos',
        texto:
          'Ligue O a C. OA = OC = OB: os triângulos OAC e OBC são isósceles. Com os ângulos a em OCA e b em OCB, os ângulos de fora em O somam 2a + 2b = 110°. Então ACB = a + b = 55°.',
      },
      eSe: {
        pergunta: 'E se o ângulo AOB medisse 160°?',
        resposta: '80°: o ângulo em C é sempre a metade do ângulo no centro.',
      },
    },
    {
      tema: 'Ponto médio',
      aula: 14,
      treino: { nivel: 'intermediario', jogo: 18, caso: 'coordenadas-recuperacao-2#2' },
      pontos: 3,
      enunciado:
        'No plano cartesiano, M = (2, −1) é o ponto médio do segmento AB, e A = (−3, 4). Quais são as coordenadas de B?',
      figura: {
        desenho: 'arc-plano',
        titulo: 'O ponto A e o ponto médio M',
        descricao:
          'Um plano cartesiano quadriculado com o ponto A em (−3, 4) e o ponto M em (2, −1), o ponto médio de AB. O ponto B não aparece.',
        valores: {
          de: [-4, -7],
          ate: [8, 5],
          pontos: [
            [-3, 4],
            [2, -1],
          ],
          nomes: ['A', 'M'],
          linhas: ['A = (−3, 4)', 'M = (2, −1)', 'M: meio de AB'],
          pergunta: 'B = ?',
        },
      },
      alternativas: ['(7, −6)', '(5, −5)', '(−1, 3)', '(−8, 9)', '(7, 6)'],
      certa: 0,
      porques: {
        1: '(5, −5) é o passo de A até M, não o ponto B.',
        2: 'Somou A e M. Para chegar a B, repete-se o passo de A até M.',
        3: 'Andou de A para o lado contrário de M.',
        4: 'Errou um sinal. O meio de A e (7, 6) seria (2, 5), não M.',
      },
      tipos: { 1: 'pergunta', 2: 'relacao', 3: 'relacao', 4: 'testar' },
      comoPensar:
        'Ande de A até M: de −3 a 2 são 5 para a direita; de 4 a −1 são 5 para baixo. B fica o mesmo tanto depois de M: 2 + 5 = 7 e −1 − 5 = −6. B = (7, −6).',
      outroCaminho: {
        rotulo: 'em símbolos',
        texto: '(−3 + x) ÷ 2 = 2 → x = 7; (4 + y) ÷ 2 = −1 → y = −6',
      },
      eSe: {
        pergunta: 'E se A fosse (0, 0), com o mesmo M?',
        resposta: 'B = (4, −2): o dobro das coordenadas de M.',
      },
    },
    {
      tema: 'Mediana',
      aula: 25,
      treino: { nivel: 'intermediario', jogo: 3, caso: 'mo.arquiteto.conjuntos.intermediate.2' },
      pontos: 3,
      enunciado:
        'O gráfico mostra quantos gols um time fez em cada um dos seus 10 jogos do campeonato. Qual é a mediana dos gols por jogo?',
      figura: {
        desenho: 'arc-colunas',
        titulo: 'Gols por jogo',
        descricao:
          'Um gráfico de colunas com o número de jogos: 1 jogo com 0 gol, 4 jogos com 1 gol, 2 jogos com 2 gols, 2 jogos com 3 gols e 1 jogo com 5 gols.',
        valores: {
          numeros: [1, 4, 2, 2, 1],
          rotulos: ['0 gol', '1 gol', '2 gols', '3 gols', '5 gols'],
          inicio: 0,
          fim: 5,
          passo: 1,
          eixo: 'número de jogos',
        },
      },
      alternativas: ['1,9', '1', '1,5', '2', '2,5'],
      certa: 2,
      porques: {
        0: '1,9 é a média: 19 gols em 10 jogos.',
        1: '1 é o valor que mais aparece, a moda.',
        3: 'Pôs cada valor uma vez só: 0, 1, 2, 3, 5. Os jogos com 1 gol contam quatro vezes.',
        4: '2,5 é o meio entre o menor valor, 0, e o maior, 5.',
      },
      tipos: { 0: 'pergunta', 1: 'pergunta', 3: 'casos', 4: 'relacao' },
      comoPensar:
        'Escreva os 10 jogos em ordem: 0, 1, 1, 1, 1, 2, 2, 3, 3, 5. Com 10 valores, o meio fica entre o 5º e o 6º, que são 1 e 2. A mediana é 1,5.',
      outroCaminho: {
        rotulo: 'riscando as pontas',
        texto:
          'Risque um valor de cada ponta de cada vez: saem 0 e 5, depois 1 e 3, 1 e 3, 1 e 2. Sobram 1 e 2 no meio, e a mediana é o meio deles: 1,5.',
      },
      eSe: {
        pergunta: 'E se houvesse mais um jogo, com 4 gols?',
        resposta: '2: com 11 jogos, a mediana é o 6º valor em ordem, que é 2.',
      },
    },
    {
      tema: 'Máximo divisor comum',
      aula: 7,
      treino: { nivel: 'avancado', jogo: 12, caso: 'mo.arquiteto.mdc.advanced.3' },
      pontos: 3,
      enunciado:
        'Uma marceneira quer cortar uma tábua de 84 cm e outra de 126 cm em pedaços iguais, o maior possível, sem sobra. Quanto mede cada pedaço?',
      figura: {
        desenho: 'arc-tabuas',
        titulo: 'As duas tábuas',
        descricao:
          'Duas tábuas desenhadas em escala: uma de 84 cm e outra de 126 cm. Embaixo: pedaços iguais, o maior possível, com um ponto de interrogação.',
        valores: {
          medidas: [84, 126],
          unidade: 'cm',
          pergunta: 'cada pedaço, o maior possível: ?',
        },
      },
      alternativas: ['252 cm', '21 cm', '6 cm', '5 cm', '42 cm'],
      certa: 4,
      porques: {
        0: '252 é o mmc: um múltiplo dos dois, maior que as tábuas.',
        1: '21 divide os dois, mas não é o maior: 42 também divide.',
        2: 'Achou os fatores comuns 2 e 3 e esqueceu o 7.',
        3: '5 é o número de pedaços, 2 + 3, não o tamanho.',
      },
      tipos: { 0: 'relacao', 1: 'testar', 2: 'casos', 3: 'pergunta' },
      comoPensar:
        'Teste tamanhos que dividem 84, começando pelos grandes. 84 não divide 126. 42 divide os dois: 84 = 2 × 42 e 126 = 3 × 42. O maior pedaço mede 42 cm.',
      outroCaminho: {
        rotulo: 'em símbolos',
        texto: '84 = 2² × 3 × 7 e 126 = 2 × 3² × 7 → mdc = 2 × 3 × 7 = 42',
      },
      eSe: {
        pergunta: 'E se a segunda tábua tivesse 98 cm?',
        resposta: '14 cm: 84 = 6 × 14 e 98 = 7 × 14, e nenhum maior divide os dois.',
      },
    },
    {
      tema: 'Equação com frações',
      aula: 9,
      treino: { nivel: 'intermediario', jogo: 16, caso: 'equacoes-recuperacao-2#3' },
      pontos: 3,
      enunciado:
        'Debinha gastou 1/3 da mesada num livro e 1/4 do que sobrou num lanche. Ficou com 30 reais. Qual era a mesada?',
      figura: {
        desenho: 'arc-etapas',
        titulo: 'A mesada de Debinha',
        descricao:
          'A mesada de Debinha, com um ponto de interrogação. Primeiro, menos 1/3 da mesada no livro; depois, menos 1/4 do que sobrou no lanche. No fim, sobram 30 reais.',
        valores: {
          inicio: 'mesada: ?',
          passos: ['− 1/3 da mesada: livro', '− 1/4 do resto: lanche'],
          fim: 'sobram R$ 30',
        },
      },
      alternativas: ['R$ 72', 'R$ 60', 'R$ 40', 'R$ 45', 'R$ 10'],
      certa: 1,
      porques: {
        0: 'Tirou 1/4 da mesada inteira. O lanche é 1/4 do que sobrou.',
        2: '40 é o que sobrou depois do livro.',
        3: 'Esqueceu o lanche: com 45, depois do livro sobram 30, e o lanche ainda tira 7,50.',
        4: '10 é o preço do lanche.',
      },
      tipos: { 0: 'relacao', 2: 'pergunta', 3: 'testar', 4: 'pergunta' },
      comoPensar:
        'Desfaça de trás para a frente. Os 30 reais do fim são 3/4 do que havia antes do lanche: antes, 40. Esses 40 são 2/3 da mesada: a mesada era 60. Confira: 60 − 20 = 40 e 40 − 10 = 30.',
      outroCaminho: {
        rotulo: 'em símbolos',
        texto: 'm − m/3 = 2m/3; 2m/3 × 3/4 = m/2 = 30 → m = 60',
      },
      eSe: {
        pergunta: 'E se ela gastasse metade do que sobrou no lanche?',
        resposta: 'R$ 90: sobra metade de 2/3, que é 1/3 da mesada, e 3 × 30 = 90.',
      },
    },
    {
      tema: 'Densidade',
      aula: 33,
      treino: { nivel: 'intermediario', jogo: 14, caso: 'proporcao-3#4' },
      pontos: 3,
      enunciado:
        'Um bloco de madeira de 20 cm × 10 cm × 5 cm tem massa de 0,6 kg. Qual é a densidade da madeira, em g/cm³?',
      figura: {
        desenho: 'arc-caixa',
        titulo: 'O bloco de madeira',
        descricao:
          'Um bloco em forma de caixa, com 20 cm de comprimento, 10 cm de largura e 5 cm de altura. Ao lado: massa de 0,6 kg e a densidade com um ponto de interrogação.',
        valores: {
          medidas: [20, 10, 5],
          unidade: 'cm',
          cor: 'madeira',
          linhas: ['massa: 0,6 kg', 'densidade: ?'],
        },
      },
      alternativas: ['cerca de 1,67 g/cm³', '3 g/cm³', '0,0006 g/cm³', '0,6 g/cm³', '1 000 g/cm³'],
      certa: 3,
      porques: {
        0: 'Dividiu o volume pela massa. Densidade é massa ÷ volume.',
        1: 'Dividiu 600 g por 200 cm², a área de uma face. É pelo volume.',
        2: 'Usou a massa em kg. Em gramas, são 600 g.',
        4: '1 000 cm³ é o volume do bloco. Falta dividir a massa por ele.',
      },
      tipos: { 0: 'relacao', 1: 'relacao', 2: 'relacao', 4: 'pergunta' },
      comoPensar:
        'Densidade é quanto pesa cada 1 cm³. O bloco tem 20 × 10 × 5 = 1 000 cubinhos de 1 cm³ e pesa 0,6 kg = 600 g. Cada cubinho pesa 600 ÷ 1 000 = 0,6 g.',
      outroCaminho: {
        rotulo: 'comparando com a água',
        texto:
          '1 cm³ de água tem 1 g, então 1 000 cm³ de água teriam 1 kg. O bloco, do mesmo tamanho, tem 0,6 kg: pesa 0,6 da água, 0,6 g/cm³. Por isso a madeira boia.',
      },
      eSe: {
        pergunta: 'E se o bloco tivesse 10 cm de altura, da mesma madeira?',
        resposta:
          'A densidade continua 0,6 g/cm³: o volume e a massa dobram juntos, 2 000 cm³ e 1,2 kg.',
      },
    },
    // 11–20 · 4 pontos
    {
      tema: 'Produtos notáveis pela figura',
      aula: 37,
      treino: {
        nivel: 'intermediario',
        jogo: 8,
        caso: 'mo.arquiteto.multiplicar-decompor.intermediate.3',
      },
      pontos: 4,
      enunciado:
        'Um quadrado de lado x + 4 foi dividido em quatro partes, como na figura. Qual expressão dá a área do quadrado inteiro?',
      figura: {
        desenho: 'arc-quadrado-partes',
        titulo: 'O quadrado em quatro partes',
        descricao:
          'Um quadrado de lado x + 4, cortado por uma linha vertical e uma horizontal: um quadrado de lado x, dois retângulos de lados x e 4 e um quadradinho de lado 4.',
        valores: { a: 'x', b: '4' },
      },
      alternativas: ['x² + 16', 'x² + 8x + 16', 'x² + 4x + 16', 'x² + 8x + 8', '4x + 16'],
      certa: 1,
      porques: {
        0: 'Esqueceu os dois retângulos de x por 4.',
        2: 'Contou um retângulo só. São dois, um em cada canto.',
        3: 'O quadradinho tem lado 4: área 4 × 4 = 16, não 4 + 4.',
        4: '4x + 16 é o perímetro, a volta do quadrado.',
      },
      tipos: { 0: 'relacao', 2: 'casos', 3: 'relacao', 4: 'pergunta' },
      comoPensar:
        'Some as partes da figura: o quadrado x por x dá x²; os dois retângulos x por 4 dão 4x cada, 8x juntos; o quadradinho 4 por 4 dá 16. Teste com x = 1: o lado é 5 e a área, 25; e 1 + 8 + 16 = 25.',
      outroCaminho: {
        rotulo: 'em símbolos',
        texto: '(x + 4)² = (x + 4)(x + 4) = x² + 4x + 4x + 16 = x² + 8x + 16',
      },
      eSe: {
        pergunta: 'E se o lado fosse x + 5?',
        resposta: 'x² + 10x + 25: dois retângulos de 5x e um quadradinho de 25.',
      },
    },
    {
      tema: 'Equação do 2º grau',
      aula: 9,
      treino: { nivel: 'avancado', jogo: 16, caso: 'mo.arquiteto.polinomio.advanced.1' },
      pontos: 4,
      enunciado:
        'Um terreno retangular tem 105 m² de área, e o comprimento tem 8 m a mais que a largura. Quanto mede a largura?',
      figura: {
        desenho: 'arc-terreno',
        titulo: 'O terreno',
        descricao:
          'Um terreno retangular de 105 m². A largura está com um ponto de interrogação, e o comprimento tem 8 m a mais que a largura.',
        valores: { area: '105 m²', lado: 'largura: ?', base: 'comprimento: a largura + 8 m' },
      },
      alternativas: ['15 m', '48,5 m', 'cerca de 9,8 m', '7 m', '5 m'],
      certa: 3,
      porques: {
        0: '15 m é o comprimento.',
        1: 'Tratou 105 como a soma dos lados. 105 é a área: largura vezes comprimento.',
        2: 'Fez x² + 8 = 105. O 8 também multiplica o x: x(x + 8) = x² + 8x.',
        4: '5 × 21 dá 105, mas 21 tem 16 a mais que 5, não 8.',
      },
      tipos: { 0: 'pergunta', 1: 'relacao', 2: 'relacao', 4: 'testar' },
      comoPensar:
        'Liste os pares de números que dão 105: 1 × 105, 3 × 35, 5 × 21 e 7 × 15. Só 7 e 15 têm 8 de diferença. A largura é 7 m e o comprimento, 15 m.',
      outroCaminho: {
        rotulo: 'em símbolos',
        texto:
          'x(x + 8) = 105 → x² + 8x − 105 = 0 → (x − 7)(x + 15) = 0 → x = 7, porque a largura não é negativa',
      },
      eSe: {
        pergunta: 'E se a área fosse 128 m²?',
        resposta: '8 m: 8 × 16 = 128, e 16 tem 8 a mais que 8.',
      },
    },
    {
      tema: 'Semelhança de triângulos',
      aula: 15,
      treino: { nivel: 'avancado', jogo: 21, caso: 'semelhanca-3#4' },
      pontos: 4,
      enunciado:
        'No triângulo ABC, DE é paralelo a BC (D em AB, E em AC). AD = 4 cm, DB = 6 cm e DE = 6 cm. Quanto mede BC?',
      figura: {
        desenho: 'arc-tri-paralela',
        titulo: 'Um corte paralelo à base',
        descricao:
          'O triângulo ABC, com A em cima, e o segmento DE paralelo à base BC. AD mede 4 cm, DB mede 6 cm, DE mede 6 cm e BC está com um ponto de interrogação.',
        valores: { ad: '4 cm', db: '6 cm', de: '6 cm' },
      },
      alternativas: ['15 cm', '9 cm', '10 cm', '12 cm', '2,4 cm'],
      certa: 0,
      porques: {
        1: 'Usou AD ÷ DB. A razão certa é AD ÷ AB, e AB = 10 cm.',
        2: '10 cm é AB, não BC.',
        3: 'Somou DB a DE. Na semelhança, as medidas se multiplicam pela mesma razão.',
        4: 'Inverteu a razão: BC ficaria menor que DE, e na figura ele é maior.',
      },
      tipos: { 1: 'relacao', 2: 'pergunta', 3: 'relacao', 4: 'testar' },
      comoPensar:
        'O triângulo ADE é uma cópia reduzida do ABC. De A até D são 4 cm; de A até B, 4 + 6 = 10 cm. O grande é 10 ÷ 4 = 2,5 vezes o pequeno. Então BC = 2,5 × 6 = 15 cm.',
      outroCaminho: { rotulo: 'em símbolos', texto: 'AD/AB = DE/BC → 4/10 = 6/BC → BC = 15' },
      eSe: {
        pergunta: 'E se D fosse o ponto médio de AB, com DE = 6 cm?',
        resposta: 'BC = 12 cm: o triângulo grande seria o dobro do pequeno.',
      },
    },
    {
      tema: 'Diagonal da caixa',
      aula: 16,
      treino: { nivel: 'intermediario', jogo: 22, caso: 'pitagoras-5#3' },
      pontos: 4,
      enunciado:
        'Uma caixa tem fundo de 2 cm por 3 cm e altura de 6 cm. Qual é o comprimento do maior palito reto que cabe dentro dela, fechada?',
      figura: {
        desenho: 'arc-caixa',
        titulo: 'O palito na caixa',
        descricao:
          'Uma caixa fechada com fundo de 2 cm por 3 cm e altura de 6 cm. Um palito tracejado vai de um canto de baixo ao canto oposto de cima, com um ponto de interrogação.',
        valores: {
          medidas: [3, 2, 6],
          unidade: 'cm',
          diagonal: true,
          linhas: ['palito: ?', 'fora de escala'],
        },
      },
      alternativas: ['6 cm', '11 cm', '49 cm', 'cerca de 6,7 cm', '7 cm'],
      certa: 4,
      porques: {
        0: 'O palito em pé mede 6 cm. Inclinado, de canto a canto, cabe um maior.',
        1: 'Somou as três medidas. Na diagonal, quem se soma são os quadrados.',
        2: '49 é o quadrado do comprimento. Falta a raiz.',
        3: 'Usou só 3 e 6 e esqueceu o 2: essa é a diagonal de uma lateral.',
      },
      tipos: { 0: 'testar', 1: 'relacao', 2: 'pergunta', 3: 'casos' },
      comoPensar:
        'Faça em duas etapas. No fundo, a diagonal fecha um triângulo retângulo de lados 2 e 3: o quadrado dela é 4 + 9 = 13. Agora suba: essa diagonal e a altura, 6, formam outro triângulo retângulo. O quadrado do palito é 13 + 36 = 49. Como 7 × 7 = 49, o palito mede 7 cm.',
      outroCaminho: {
        rotulo: 'em símbolos',
        texto: 'd² = 2² + 3² + 6² = 4 + 9 + 36 = 49 → d = 7',
      },
      eSe: {
        pergunta: 'E se a caixa ficasse deitada, com fundo de 2 cm por 6 cm e altura de 3 cm?',
        resposta: '7 cm também: as três medidas são as mesmas, só mudaram de lugar.',
      },
    },
    {
      tema: 'Probabilidade sem reposição',
      aula: 20,
      treino: { nivel: 'avancado', jogo: 3, caso: 'contagem-casos-5#6' },
      pontos: 4,
      enunciado:
        'Cinco cartões, numerados de 1 a 5, estão virados para baixo. Sorteiam-se dois, sem devolver. Qual é a chance de a soma dos dois ser par?',
      figura: {
        desenho: 'arc-cartoes',
        titulo: 'Os cinco cartões',
        descricao:
          'Cinco cartões numerados de 1 a 5. Embaixo, dois cartões virados, sorteados sem devolver, e a pergunta: a soma é par?',
        valores: { numeros: [1, 2, 3, 4, 5], pergunta: 'soma par: qual a chance?' },
      },
      alternativas: ['1/2', '13/25', '2/5', '3/10', '1/10'],
      certa: 2,
      porques: {
        0: 'Supôs meio a meio. Há mais ímpares (3) que pares (2).',
        1: 'Fez como se devolvesse o cartão: aí poderia sair o mesmo número duas vezes.',
        3: 'Contou só os pares de dois ímpares. Dois pares também somam par: 2 + 4.',
        4: 'Contou só 2 + 4. Dois ímpares também somam par.',
      },
      tipos: { 0: 'relacao', 1: 'relacao', 3: 'casos', 4: 'casos' },
      comoPensar:
        'Liste os 10 pares possíveis: 1-2, 1-3, 1-4, 1-5, 2-3, 2-4, 2-5, 3-4, 3-5 e 4-5. A soma é par quando os dois são ímpares ou os dois são pares: 1-3, 1-5, 3-5 e 2-4. São 4 de 10: 2/5.',
      outroCaminho: {
        rotulo: 'pelo primeiro cartão',
        texto:
          'Se o 1º é ímpar (3/5), sobram 2 ímpares em 4: 3/5 × 2/4 = 3/10. Se o 1º é par (2/5), sobra 1 par em 4: 2/5 × 1/4 = 1/10. Juntos: 3/10 + 1/10 = 2/5.',
      },
      eSe: {
        pergunta: 'E a chance de a soma ser ímpar?',
        resposta: '3/5: é o que falta para 1, os outros 6 pares.',
      },
    },
    {
      tema: 'Contagem por casos',
      aula: 4,
      treino: { nivel: 'avancado', jogo: 4, caso: 'mo.arquiteto.caminhos.advanced.3' },
      pontos: 4,
      enunciado:
        'Na malha, anda-se só para a direita ou para cima, pelas linhas, de A até B, sem passar pelo ponto fechado X. Quantos caminhos há?',
      figura: {
        desenho: 'arc-malha',
        titulo: 'Caminhos na malha',
        descricao:
          'Uma malha de 3 por 3 quadradinhos. A fica no canto de baixo à esquerda e B no de cima à direita. O ponto X, fechado, fica 2 casas à direita e 1 acima de A.',
        valores: {
          largura: 3,
          altura: 3,
          fechado: [2, 1],
          linhas: ['só para a direita', 'ou para cima', 'X: fechado'],
          pergunta: 'caminhos: ?',
        },
      },
      alternativas: ['20', '9', '19', '11', '14'],
      certa: 3,
      porques: {
        0: '20 são todos os caminhos, contando os que passam por X.',
        1: '9 são os caminhos que passam por X, os que ficam fechados.',
        2: 'Tirou um caminho só. Passam por X 3 × 3 caminhos.',
        4: 'Somou 3 + 3 para os que passam por X. Cada chegada a X combina com cada saída: 3 × 3.',
      },
      tipos: { 0: 'casos', 1: 'pergunta', 2: 'relacao', 4: 'relacao' },
      comoPensar:
        'Escreva em cada ponto de quantos jeitos se chega nele: cada ponto recebe a soma do ponto de baixo e do da esquerda, e X recebe 0. A linha de baixo e a coluna da esquerda têm 1. Seguindo até B, chega-se a 11.',
      outroCaminho: {
        rotulo: 'tirando os que passam por X',
        texto:
          'Sem fechar nada, há 20 caminhos. Até X há 3 jeitos, e de X até B, outros 3: 3 × 3 = 9 caminhos passam por X. Sobram 20 − 9 = 11.',
      },
      eSe: {
        pergunta: 'E se o ponto fechado ficasse 1 à direita e 1 acima de A?',
        resposta: '8: passam por ele 2 × 6 = 12 caminhos, e 20 − 12 = 8.',
      },
    },
    {
      tema: 'Função afim',
      aula: 13,
      treino: { nivel: 'intermediario', jogo: 10, caso: 'mo.arquiteto.igualdade.intermediate.2' },
      pontos: 4,
      enunciado:
        'Uma corrida de 4 km custa R$ 22, e uma de 10 km, R$ 40. O preço é uma taxa fixa mais um tanto por km. Quanto custam 15 km?',
      figura: {
        desenho: 'arc-tabela',
        titulo: 'Preço da corrida',
        descricao:
          'Uma tabela: 4 km custam R$ 22; 10 km custam R$ 40; 15 km, ponto de interrogação. Embaixo: taxa fixa mais um tanto por km.',
        valores: {
          linha1: ['km', '4', '10', '15'],
          linha2: ['preço', 'R$ 22', 'R$ 40', '?'],
          legenda: 'taxa fixa + um tanto por km',
        },
      },
      alternativas: ['R$ 60', 'R$ 55', 'R$ 82,50', 'R$ 45', 'R$ 49'],
      certa: 1,
      porques: {
        0: 'Fez proporcional a 10 km: 40 ÷ 10 × 15. A taxa fixa não cresce com os km.',
        2: 'Fez proporcional a 4 km: 22 ÷ 4 × 15.',
        3: 'R$ 45 é só a parte dos km, 15 × 3. Falta a taxa fixa de R$ 10.',
        4: 'Dividiu 18 por 10. Os R$ 18 a mais são de 6 km a mais.',
      },
      tipos: { 0: 'relacao', 2: 'relacao', 3: 'pergunta', 4: 'relacao' },
      comoPensar:
        'Compare as duas corridas: 6 km a mais custaram 40 − 22 = R$ 18, então cada km custa R$ 3. Em 4 km vão R$ 12, e a taxa fixa é 22 − 12 = R$ 10. Para 15 km: 10 + 15 × 3 = R$ 55.',
      outroCaminho: {
        rotulo: 'em símbolos',
        texto:
          'p = a + b·k; b = (40 − 22) ÷ (10 − 4) = 3; a = 22 − 4 × 3 = 10; p(15) = 10 + 45 = 55',
      },
      eSe: { pergunta: 'E quanto custam 30 km?', resposta: 'R$ 100: 10 + 30 × 3.' },
    },
    {
      tema: 'Sequência recursiva',
      aula: 3,
      treino: { nivel: 'basico', jogo: 13, caso: 'mo.arquiteto.ciclo.basic.3' },
      pontos: 4,
      enunciado:
        'Uma sequência começa com 5 e 8. Cada termo seguinte é o anterior menos o que vem antes dele: 5, 8, 3, … Qual é o 100º termo?',
      figura: {
        desenho: 'arc-sequencia',
        titulo: 'A sequência',
        descricao:
          'Os termos 5, 8 e 3, numerados 1º, 2º e 3º, seguidos de reticências. A regra: cada termo é o anterior menos o de antes. Embaixo, o 100º termo com um ponto de interrogação.',
        valores: {
          termos: ['5', '8', '3'],
          regra: 'cada termo = o anterior − o de antes',
          pergunta: '100º termo: ?',
        },
      },
      alternativas: ['−5', '3', '−8', '5', '0'],
      certa: 0,
      porques: {
        1: '3 é o 3º termo do ciclo. 100 = 6 × 16 + 4: é o 4º.',
        2: '−8 é o 5º termo do ciclo. 100 deixa resto 4 na divisão por 6.',
        3: 'Achou que repete de 3 em 3. Depois de 5, 8, 3 vêm −5, −8, −3: o ciclo tem 6.',
        4: '0 é a soma de cada ciclo de 6 termos, não um termo.',
      },
      tipos: { 1: 'casos', 2: 'casos', 3: 'relacao', 4: 'pergunta' },
      comoPensar:
        'Calcule alguns termos: 5, 8, 3, −5, −8, −3, 5, 8, … O 7º e o 8º repetem o 1º e o 2º: o ciclo tem 6 termos. 100 = 6 × 16 + 4, então o 100º é o 4º do ciclo: −5.',
      outroCaminho: {
        rotulo: 'em símbolos',
        texto:
          'Com a e b: a, b, b − a, −a, −b, a − b, a, b, … Em 6 passos volta ao começo, quaisquer que sejam a e b. O 4º termo é −a = −5.',
      },
      eSe: {
        pergunta: 'E se começasse com 2 e 7?',
        resposta: '−2: o 4º termo do ciclo é sempre o 1º com o sinal trocado.',
      },
    },
    {
      tema: 'Área de coroa circular',
      aula: 17,
      treino: { nivel: 'avancado', jogo: 23, caso: 'mo.arquiteto.area.advanced.1' },
      pontos: 4,
      enunciado:
        'Um disco de 10 cm de diâmetro tem um furo redondo de 6 cm de diâmetro bem no meio. Qual é a área da parte que sobrou?',
      figura: {
        desenho: 'arc-disco',
        titulo: 'O disco com furo',
        descricao:
          'Um disco de 10 cm de diâmetro com um furo redondo de 6 cm de diâmetro no centro, em escala. A área da parte que sobrou está com um ponto de interrogação.',
        valores: { externo: 10, interno: 6, unidade: 'cm', pergunta: 'área que sobra: ?' },
      },
      alternativas: ['64π cm²', '4π cm²', '16π cm²', '9π cm²', '25π cm²'],
      certa: 2,
      porques: {
        0: 'Usou os diâmetros como raios. Os raios são 5 cm e 3 cm.',
        1: 'Fez um círculo com a largura da borda, 2 cm. A borda não é um círculo.',
        3: '9π cm² é a área do furo.',
        4: '25π cm² é o disco inteiro. Falta tirar o furo.',
      },
      tipos: { 0: 'relacao', 1: 'relacao', 3: 'pergunta', 4: 'pergunta' },
      comoPensar:
        'A parte que sobra é o disco inteiro menos o furo. O disco tem raio 5 cm e área 25π cm². O furo tem raio 3 cm e área 9π cm². Sobram 25π − 9π = 16π cm², cerca de 50 cm².',
      outroCaminho: {
        rotulo: 'em símbolos',
        texto: 'π(R² − r²) = π(R − r)(R + r) = π × 2 × 8 = 16π',
      },
      eSe: { pergunta: 'E se o furo tivesse 8 cm de diâmetro?', resposta: '9π cm²: 25π − 16π.' },
    },
    {
      tema: 'Sistema de equações',
      aula: 28,
      treino: { nivel: 'intermediario', jogo: 17, caso: 'mo.arquiteto.sistemas.intermediate.1' },
      pontos: 4,
      enunciado:
        'Na cantina, 2 sucos e 3 pastéis custam R$ 35. Já 3 sucos e 2 pastéis custam R$ 30. Quanto custa um pastel?',
      figura: {
        desenho: 'arc-cantina',
        titulo: 'As duas compras na cantina',
        descricao:
          'Duas compras: 2 sucos e 3 pastéis por R$ 35; 3 sucos e 2 pastéis por R$ 30. Embaixo, o preço de um pastel com um ponto de interrogação.',
        valores: {
          compras: [
            [2, 3, 35],
            [3, 2, 30],
          ],
          pergunta: '1 pastel: ?',
        },
      },
      alternativas: ['R$ 4', 'R$ 13', 'R$ 5', 'R$ 7', 'R$ 9'],
      certa: 4,
      porques: {
        0: 'R$ 4 é o preço do suco.',
        1: 'R$ 13 é um suco mais um pastel.',
        2: 'R$ 5 é quanto o pastel custa a mais que o suco, não o preço dele.',
        3: 'Dividiu 35 por 5 itens, como se suco e pastel tivessem o mesmo preço.',
      },
      tipos: { 0: 'pergunta', 1: 'pergunta', 2: 'relacao', 3: 'relacao' },
      comoPensar:
        'Junte as duas compras: 5 sucos e 5 pastéis custam 65, então 1 suco + 1 pastel = 13. A primeira compra é 2 sucos + 2 pastéis + 1 pastel = 26 + 1 pastel = 35: o pastel custa R$ 9.',
      outroCaminho: {
        rotulo: 'em símbolos',
        texto:
          '2s + 3p = 35 e 3s + 2p = 30. Somando: 5s + 5p = 65 → s + p = 13. Subtraindo: p − s = 5. Logo p = 9 e s = 4.',
      },
      eSe: {
        pergunta: 'E se a segunda compra custasse R$ 25?',
        resposta: 'Pastel R$ 11 e suco R$ 1: s + p = 12 e p − s = 10.',
      },
    },
    // 21–30 · 5 pontos
    {
      tema: 'Pior caso com duas condições',
      aula: 5,
      treino: { nivel: 'intermediario', jogo: 5, caso: 'mo.arquiteto.gavetas.intermediate.3' },
      pontos: 5,
      enunciado:
        'Um saco tem 9 balas de morango, 6 de uva e 4 de limão. Sem olhar, quantas é preciso tirar para garantir 2 de uva e 2 de limão?',
      figura: {
        desenho: 'arc-balas',
        titulo: 'O saco de balas',
        descricao:
          'Um saco com 19 balas misturadas: 9 de morango, 6 de uva e 4 de limão. Embaixo, a pergunta: quantas tirar para garantir 2 de uva e 2 de limão.',
        valores: {
          quantidades: [9, 6, 4],
          nomes: ['morango', 'uva', 'limão'],
          cores: ['vermelha', 'roxa', 'amarela'],
          pergunta: 'garantir 2 de uva e 2 de limão: ?',
        },
      },
      alternativas: ['4', '15', '13', '19', '17'],
      certa: 4,
      porques: {
        0: '4 só dá certo com sorte. Garantir é pensar no azar.',
        1: 'Pensou só na uva: 9 + 4 + 2. O azar pode deixar o limão para o fim.',
        2: 'Pensou que só o morango atrapalha: 9 + 2 + 2. As uvas também podem vir antes.',
        3: '19 são todas. Com 17 já não há como faltar.',
      },
      tipos: { 0: 'casos', 1: 'casos', 2: 'relacao', 3: 'testar' },
      comoPensar:
        'Pense no maior azar. Para faltar limão: saem as 9 de morango, as 6 de uva e só 1 de limão, 16 balas sem o par de limão. Para faltar uva: 9 + 4 + 1 = 14. O pior azar é 16; a 17ª bala garante as duas coisas.',
      outroCaminho: {
        rotulo: 'pelo que fica no saco',
        texto:
          'Com 17 tiradas, sobram 2 no saco. Para faltar limão, 3 das 4 de limão teriam de estar lá; para faltar uva, 5 das 6. Não cabem. Com 16 tiradas, sobram 3, e podem ser 3 de limão.',
      },
      eSe: {
        pergunta: 'E para garantir 2 de uva e só 1 de limão?',
        resposta: '16: o azar é tirar todas as de morango e de uva, 15 balas, sem nenhum limão.',
      },
    },
    {
      tema: 'Dedução em cadeia',
      aula: 21,
      treino: { nivel: 'intermediario', jogo: 4, caso: 'logica-n2-2#3' },
      pontos: 5,
      enunciado:
        'Cinco amigos correram. Júlio chegou logo depois de Helena; Debinha, logo antes de Dedé; Zappy chegou antes de Debinha, em 3º ou 4º. Quem chegou em 2º?',
      figura: {
        desenho: 'arc-corrida',
        titulo: 'A chegada da corrida',
        descricao:
          'Os lugares de 1º a 5º, vazios, com o 2º marcado com um ponto de interrogação. Ao lado, as pistas: Júlio logo depois de Helena; Debinha logo antes de Dedé; Zappy antes de Debinha; Zappy em 3º ou 4º.',
        valores: {
          pistas: [
            'Júlio: logo depois de Helena',
            'Debinha: logo antes de Dedé',
            'Zappy: antes de Debinha',
            'Zappy: 3º ou 4º',
          ],
          lugares: 5,
          marcado: 2,
        },
      },
      alternativas: ['Helena', 'Zappy', 'Júlio', 'Debinha', 'Dedé'],
      certa: 2,
      porques: {
        0: 'Helena chegou em 1º, logo antes de Júlio.',
        1: 'Zappy só pode ser o 3º ou o 4º.',
        3: 'Com Debinha em 2º, Zappy teria de ser o 1º. Ele é 3º ou 4º.',
        4: 'Dedé vem logo depois de Debinha, que vem depois de Zappy: não cabe em 2º.',
      },
      tipos: { 0: 'pergunta', 1: 'testar', 3: 'testar', 4: 'testar' },
      comoPensar:
        'Comece por Zappy: 3º ou 4º. Depois dele vêm Debinha e, logo depois dela, Dedé. Se Zappy fosse 4º, não caberiam os dois. Então Zappy é 3º, Debinha é 4ª e Dedé, 5º. Sobram o 1º e o 2º para Helena e Júlio, nessa ordem: Júlio é o 2º.',
      outroCaminho: {
        rotulo: 'testando cada um em 2º',
        texto:
          'Zappy não pode (é 3º ou 4º). Debinha ou Dedé em 2º deixam Zappy sem lugar antes de Debinha. Helena em 2º põe Júlio em 3º, e Zappy, Debinha e Dedé não cabem depois. Só sobra Júlio.',
      },
      eSe: {
        pergunta: 'E se não se soubesse que Zappy foi 3º ou 4º?',
        resposta:
          'Não daria para saber: Helena, Júlio ou Debinha poderiam ser o 2º. Por exemplo, Zappy, Helena, Júlio, Debinha e Dedé.',
      },
    },
    {
      tema: 'Mínimo pelo quadrado completo',
      aula: 35,
      treino: { nivel: 'avancado', jogo: 16, caso: 'mo.arquiteto.funcao.advanced.2' },
      pontos: 5,
      enunciado: 'Qual é o menor valor que a expressão x² − 30x + 227 pode ter, para x real?',
      figura: {
        desenho: 'arc-parabola',
        titulo: 'O gráfico da expressão',
        descricao:
          'O gráfico de y = x² − 30x + 227, uma parábola em forma de U, fora de escala. O ponto mais baixo não está marcado.',
        valores: { expressao: 'y = x² − 30x + 227' },
      },
      alternativas: ['15', '2', '227', '−2', '−223'],
      certa: 1,
      porques: {
        0: '15 é o valor de x que dá o menor resultado, não o menor resultado.',
        2: '227 é o valor com x = 0. Com x = 15 dá bem menos.',
        3: 'Errou o sinal ao completar o quadrado: 227 − 225 = 2.',
        4: 'Usou x = 15 e esqueceu o x²: −450 + 227.',
      },
      tipos: { 0: 'pergunta', 2: 'testar', 3: 'relacao', 4: 'relacao' },
      comoPensar:
        'Faça uma tabela perto do meio. Com x = 14: 196 − 420 + 227 = 3. Com x = 15: 225 − 450 + 227 = 2. Com x = 16: 256 − 480 + 227 = 3. Os valores sobem dos dois lados do 15, e o menor é 2.',
      outroCaminho: {
        rotulo: 'em símbolos',
        texto:
          'x² − 30x + 227 = (x² − 30x + 225) + 2 = (x − 15)² + 2. Um quadrado nunca é negativo: o menor valor é 2, com x = 15.',
      },
      eSe: {
        pergunta: 'E o menor valor de x² − 30x + 200?',
        resposta: '−25: a expressão é (x − 15)² − 25.',
      },
    },
    {
      tema: 'Planificação do cubo',
      aula: 18,
      treino: { nivel: 'basico', jogo: 25, caso: 'mo.arquiteto.cubos.basic.1' },
      pontos: 5,
      enunciado:
        'A planificação da figura é dobrada para formar um cubo. Qual destes pares de números fica em faces opostas?',
      figura: {
        desenho: 'arc-planificacao',
        titulo: 'Uma planificação em escada',
        descricao:
          'Seis quadrados em escada: na linha de cima, 1 e 2; na do meio, 3 embaixo do 2 e 4 à direita do 3; na de baixo, 5 embaixo do 4 e 6 à direita do 5.',
        valores: {
          celulas: [
            [0, 0, 1],
            [0, 1, 2],
            [1, 1, 3],
            [1, 2, 4],
            [2, 2, 5],
            [2, 3, 6],
          ],
        },
      },
      alternativas: ['1 e 3', '1 e 6', '2 e 4', '3 e 6', '2 e 6'],
      certa: 3,
      porques: {
        0: 'Pulou uma, como numa tira reta. Na escada, o 1 encosta no 3 pela dobra do 2.',
        1: 'As pontas da planificação não ficam opostas por estarem longe. Montado, o 1 encosta no 6.',
        2: 'Com o 3 no chão, o 2 fica atrás e o 4 à direita: eles se encostam num canto.',
        4: 'Com o 3 no chão, o 6 vira a tampa, e o 2, a parede de trás, encosta nela.',
      },
      tipos: { 0: 'relacao', 1: 'relacao', 2: 'testar', 4: 'testar' },
      comoPensar:
        'Deixe o 3 no chão. O 2 sobe e vira a parede de trás; o 1, preso ao 2, cai para a esquerda. O 4 sobe à direita; o 5, preso ao 4, vira a parede da frente; e o 6, preso ao 5, fecha em cima. O 6 é a tampa, oposta ao 3.',
      outroCaminho: {
        rotulo: 'por exclusão',
        texto:
          'Cada face encosta em 4 e fica oposta a 1. O 3 encosta no 2 e no 4 já na planificação; ao dobrar, o 1 (preso ao 2) e o 5 (preso ao 4) também encostam nele. Só o 6 não encosta no 3: é a oposta.',
      },
      eSe: {
        pergunta: 'E qual face fica oposta à do 1?',
        resposta: 'A do 4: com o 3 no chão, o 1 cai à esquerda e o 4 sobe à direita.',
      },
    },
    {
      tema: 'Dízimas periódicas e frações',
      aula: 26,
      treino: { nivel: 'intermediario', jogo: 8, caso: 'mo.arquiteto.decimal.intermediate.3' },
      pontos: 5,
      enunciado:
        'Qual é o menor número inteiro positivo que, multiplicado pela dízima 0,2777…, dá um número inteiro?',
      figura: {
        desenho: 'arc-dizima',
        titulo: 'A dízima 0,2777…',
        descricao:
          'Os algarismos de 0,2777…: depois do 2, o 7 se repete para sempre. Embaixo: um número inteiro vezes a dízima dá um inteiro; qual é o menor?',
        valores: { algarismos: ['0', '2', '7', '7', '7'], repete: 2, pergunta: 'menor inteiro: ?' },
      },
      alternativas: ['18', '90', '99', '10', '9'],
      certa: 0,
      porques: {
        1: '90 serve, mas 25/90 se simplifica para 5/18: 18 já basta.',
        2: 'Tratou 27 como o período. Só o 7 se repete.',
        3: 'Tratou 0,2777… como um decimal que acaba. 10 × 0,2777… = 2,777…',
        4: 'Olhou só o 7 que se repete, 0,777… = 7/9, e esqueceu o 2.',
      },
      tipos: { 1: 'testar', 2: 'relacao', 3: 'relacao', 4: 'relacao' },
      comoPensar:
        'Separe a dízima: 0,2777… = 0,2 + 0,0777…. Como 0,777… = 7/9, então 0,0777… = 7/90. Juntando: 18/90 + 7/90 = 25/90 = 5/18. Para 5/18 vezes n dar inteiro, n é múltiplo de 18. O menor é 18, e 18 × 0,2777… = 5.',
      outroCaminho: {
        rotulo: 'em símbolos',
        texto: 'd = 0,2777… → 100d − 10d = 27,777… − 2,777… = 25 → 90d = 25 → d = 5/18',
      },
      eSe: {
        pergunta: 'E com a dízima 0,4555…?',
        resposta: '90: 0,4555… = 41/90, e essa fração não se simplifica.',
      },
    },
    {
      tema: 'Contagem com simetria',
      aula: 19,
      treino: { nivel: 'avancado', jogo: 1, caso: 'contagem-casos-5#4' },
      pontos: 5,
      enunciado:
        'Cada casa de um quadrado 2 × 2 é pintada de preto ou de branco. Desenhos que ficam iguais girando o quadrado contam como um só. Quantos desenhos diferentes há?',
      figura: {
        desenho: 'arc-azulejos',
        titulo: 'Girar não muda o desenho',
        descricao:
          'Dois quadrados 2 × 2: um com a casa de cima à esquerda preta, outro com a casa de cima à direita preta. Uma seta de um quarto de volta mostra que são o mesmo desenho.',
        valores: { exemplo: [1, 0, 0, 0], legenda: 'girando, é o mesmo desenho' },
      },
      alternativas: ['16', '4', '6', '7', '2'],
      certa: 2,
      porques: {
        0: '16 conta os desenhos girados como diferentes.',
        1: 'Dividiu 16 por 4. O todo preto e o todo branco não mudam ao girar: não formam grupos de 4.',
        3: 'Contou “duas pretas lado a lado” em pé e deitado. Girando, é o mesmo desenho.',
        4: '2 são só os desenhos com duas pretas. Faltam os outros.',
      },
      tipos: { 0: 'casos', 1: 'relacao', 3: 'casos', 4: 'pergunta' },
      comoPensar:
        'Separe pelo número de casas pretas. Nenhuma: 1 desenho. Uma: 1, porque girando a preta vai para qualquer canto. Duas: lado a lado ou na diagonal, 2. Três: 1. Quatro: 1. Total: 6.',
      outroCaminho: {
        rotulo: 'pelos grupos de giros',
        texto:
          'Os 16 desenhos se juntam em grupos que viram um no outro: todo branco e todo preto ficam sozinhos; as duas diagonais formam um grupo de 2; uma preta, três pretas e lado a lado formam grupos de 4. 1 + 1 + 2 + 4 + 4 + 4 = 16, em 6 grupos.',
      },
      eSe: {
        pergunta: 'E se também valesse virar o quadrado do avesso?',
        resposta: 'Continuam 6: virar do avesso não junta nenhum grupo novo.',
      },
    },
    {
      tema: 'Quadrado mágico',
      aula: 30,
      treino: { nivel: 'basico', jogo: 12, caso: 'mo.arquiteto.quadrados-magicos.basic.1' },
      pontos: 5,
      enunciado:
        'Num quadrado mágico 3 × 3, linhas, colunas e diagonais têm a mesma soma. Três cantos têm 13, 7 e 9, como na figura. Qual número vai no quarto canto?',
      figura: {
        desenho: 'arc-magico',
        titulo: 'O quadrado mágico',
        descricao:
          'Um quadrado 3 × 3 com 13 no canto de cima à esquerda, 7 no de cima à direita, 9 no de baixo à esquerda e um ponto de interrogação no de baixo à direita. As outras casas estão vazias.',
        valores: {
          casas: ['13', '-', '7', '-', '-', '-', '9', '-', '?'],
          linhas: ['linhas, colunas e', 'diagonais: a mesma', 'soma'],
        },
      },
      alternativas: ['13', '8', '24', '11', '3'],
      certa: 4,
      porques: {
        0: 'Supôs cantos opostos iguais. Cantos opostos somam o dobro do centro.',
        1: '8 é o número do centro.',
        2: '24 é a soma de cada linha.',
        3: 'Fez 24 − 13 e esqueceu que a diagonal também passa pelo 8 do centro.',
      },
      tipos: { 0: 'relacao', 1: 'pergunta', 2: 'pergunta', 3: 'relacao' },
      comoPensar:
        'Olhe o quadrado mágico de 1 a 9 (8 1 6, 3 5 7, 4 9 2): a soma é 15, o centro é 5, e cantos opostos somam 10, o dobro do centro. Aqui, 7 + 9 = 16: o centro é 8. O canto que falta faz 13 + ? = 16: é 3.',
      outroCaminho: {
        rotulo: 'em símbolos',
        texto:
          'Soma S e centro c. As 4 linhas que passam pelo centro somam 4S = (todas as casas) + 3c = 3S + 3c, então S = 3c. Diagonal: 7 + c + 9 = 3c → c = 8 e S = 24. Outra diagonal: 13 + 8 + x = 24 → x = 3.',
      },
      eSe: {
        pergunta: 'E se o canto de cima à direita fosse 11, em vez de 7?',
        resposta: '7: o centro passa a ser 10 (11 + 9 = 20), e 13 + 7 = 20.',
      },
    },
    {
      tema: 'Paridade',
      aula: 8,
      treino: { nivel: 'basico', jogo: 16, caso: 'mo.arquiteto.paridade.basic.2' },
      pontos: 5,
      enunciado:
        'Os números de 1 a 9 são escritos em volta de um círculo, em alguma ordem. Somam-se cada dois vizinhos, dando 9 somas. Quantas delas podem ser ímpares, no máximo?',
      figura: {
        desenho: 'arc-roda',
        titulo: 'Nove números em roda',
        descricao:
          'Nove casas vazias em volta de um círculo, para os números de 1 a 9 em alguma ordem. Ao lado: somar cada dois vizinhos e contar as somas ímpares.',
        valores: {
          casas: 9,
          linhas: ['1, 2, 3, …, 9', 'em alguma ordem', 'some cada dois vizinhos'],
          pergunta: 'ímpares, no máximo: ?',
        },
      },
      alternativas: ['9', '2', '4', '8', '5'],
      certa: 3,
      porques: {
        0: 'Para as 9 serem ímpares, par e ímpar teriam de alternar; com 5 ímpares e 4 pares, dois ímpares ficam vizinhos.',
        1: '2 é o mínimo, com os ímpares todos juntos.',
        2: 'Contou uma soma ímpar por número par. Cada par fica entre dois vizinhos: entra em duas somas.',
        4: 'Contou uma soma ímpar por número ímpar. Cada soma ímpar junta um par e um ímpar.',
      },
      tipos: { 0: 'testar', 1: 'pergunta', 2: 'casos', 4: 'casos' },
      comoPensar:
        'Uma soma é ímpar quando junta um par e um ímpar. Tente alternar: ímpar, par, ímpar, par… Com 5 ímpares e 4 pares, sobra um ímpar ao lado de outro. Na ordem 1, 2, 3, …, 9, só 9 + 1 é par: 8 somas ímpares.',
      outroCaminho: {
        rotulo: 'contando as trocas',
        texto:
          'Dê a volta no círculo e conte as trocas entre ímpar e par: cada troca é uma soma ímpar. Saindo de um número e voltando a ele, as trocas vêm aos pares, então o total é par. Como 9 é ímpar, o máximo é 8.',
      },
      eSe: {
        pergunta: 'E com os números de 1 a 10?',
        resposta: '10: alternando ímpar e par, todas as 10 somas são ímpares.',
      },
    },
    {
      tema: 'Gráficos enganosos',
      aula: 25,
      treino: { nivel: 'intermediario', jogo: 3, caso: 'mo.arquiteto.conjuntos.intermediate.3' },
      pontos: 5,
      enunciado:
        'No gráfico, a barra de março parece o triplo da de janeiro. As vendas foram 200 em janeiro e 220 em março. Em quantos por cento março superou janeiro?',
      figura: {
        desenho: 'arc-colunas',
        titulo: 'Vendas por mês',
        descricao:
          'Um gráfico de colunas de vendas em janeiro, fevereiro e março, com o eixo começando em 190 e marcas de 5 em 5 até 225. Janeiro vendeu 200, fevereiro 205 e março 220.',
        valores: {
          numeros: [200, 205, 220],
          rotulos: ['janeiro', 'fevereiro', 'março'],
          inicio: 190,
          fim: 225,
          passo: 5,
          eixo: 'vendas',
        },
      },
      alternativas: ['10%', '200%', '300%', '20%', 'cerca de 9%'],
      certa: 0,
      porques: {
        1: 'Leu pela altura das barras. O eixo começa em 190, não em 0.',
        2: 'Leu pelas barras, e o triplo não é 300% a mais. O eixo começa em 190.',
        3: '20 é a diferença em unidades, não em porcentagem.',
        4: 'Dividiu 20 por 220. A base é janeiro, 200.',
      },
      tipos: { 1: 'relacao', 2: 'relacao', 3: 'pergunta', 4: 'relacao' },
      comoPensar:
        'Leia os números, não as alturas. Março vendeu 220 − 200 = 20 a mais. 20 de 200 é 1/10, ou 10%. As barras parecem o triplo porque o eixo começa em 190: a de janeiro mostra só 10, e a de março, 30.',
      outroCaminho: { rotulo: 'em símbolos', texto: '220 ÷ 200 = 1,10 → 10% a mais' },
      eSe: {
        pergunta: 'E se o eixo começasse em 0?',
        resposta:
          'A barra de março seria só um pouco mais alta: 220 contra 200, 10% a mais, como os números.',
      },
    },
    {
      tema: 'Contraexemplo',
      aula: 21,
      treino: { nivel: 'intermediario', jogo: 6, caso: 'restos-2#5' },
      pontos: 5,
      enunciado:
        'Júlio diz: “Se a soma dos algarismos de um número é múltipla de 6, o número é múltiplo de 6.” Qual destes números mostra que Júlio está errado?',
      figura: {
        desenho: 'arc-frase',
        titulo: 'A frase de Júlio',
        descricao:
          'Um balão com a frase de Júlio: se a soma dos algarismos de um número é múltipla de 6, o número é múltiplo de 6. Embaixo: qual número mostra que ele está errado?',
        valores: {
          nome: 'Júlio',
          linhas: [
            'Se a soma dos algarismos',
            'de um número é múltipla de 6,',
            'o número é múltiplo de 6.',
          ],
          pergunta: 'contraexemplo: ?',
        },
      },
      alternativas: ['24', '15', '12', '16', 'Nenhum: a frase é verdadeira'],
      certa: 1,
      porques: {
        0: '24 concorda com Júlio: soma 6 e é múltiplo de 6. Um exemplo não derruba a frase.',
        2: '12 é múltiplo de 6 com soma 3: derruba a frase ao contrário, não a de Júlio.',
        3: '16 tem soma 7: a frase nem fala dele.',
        4: 'Testou só números pares. 15 tem soma 6 e é ímpar.',
      },
      tipos: { 0: 'pergunta', 2: 'relacao', 3: 'testar', 4: 'testar' },
      comoPensar:
        'Um contraexemplo cumpre o “se” e falha no “então”: a soma dos algarismos é múltipla de 6, mas o número não é múltiplo de 6. Teste: 15 tem soma 1 + 5 = 6 e é ímpar, então não é múltiplo de 6.',
      outroCaminho: {
        rotulo: 'pelo que a soma garante',
        texto:
          'Soma dos algarismos múltipla de 6 garante que o número é múltiplo de 3, mas não diz se ele é par. Basta um ímpar com soma 6, 12, 18…: 15, 33, 51, 105.',
      },
      eSe: {
        pergunta: 'E se Júlio dissesse “múltiplo de 9” nas duas partes?',
        resposta:
          'Aí ele estaria certo: soma dos algarismos múltipla de 9 garante que o número é múltiplo de 9.',
      },
    },
  ],
}
