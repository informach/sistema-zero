/** Matemática do Visionário (15 a 17 anos), na equipe de dados do festival: máximos, variação e amostra. */
import type { Parada } from '../../../../aulas-interativas-tecnico/computador/missao'
import {
  montar,
  tabela,
  temperaturas,
  testar,
  votacao,
} from '../../../../aulas-interativas-tecnico/computador/moldes'

const virgula = (n: number) => String(Math.round(n * 100) / 100).replace('.', ',')
const mediaDe = (lista: number[]) => lista.reduce((t, x) => t + x, 0) / lista.length
const mdc = (a: number, b: number): number => (b ? mdc(b, a % b) : a)
const fracao = (a: number, b: number) => `${a / mdc(a, b)}/${b / mdc(a, b)}`
/** De quantos jeitos escolher `k` entre `n`, sem contar a ordem. */
const escolhas = (n: number, k: number): number => (k ? (escolhas(n - 1, k - 1) * n) / k : 1)

/* ══ 1. A maior área ══ */

const aMaiorArea = testar({
  nome: 'A maior área',
  fala: 'Com 28 metros de grade, teste quatro formatos e descreva o que acontece com a área.',
  dica: 'A volta não muda. Compare a área de cada linha com a da linha de cima.',
  oque: 'uma área',
  unidade: 'm',
  formatos: [
    [10, 4],
    [9, 5],
    [8, 6],
    [7, 7],
  ],
  perguntas: [
    {
      texto: 'Quando a área fica maior?',
      opcoes: [
        'Quando os lados são iguais',
        'Quando um lado é bem comprido',
        'Tanto faz o formato',
      ],
      certa: 0,
      dica: 'Na lista, compare o formato mais comprido com o último que você guardou.',
      enganos: {
        'Quando um lado é bem comprido':
          'O de 10 por 4 é o mais comprido. Veja a área dele na lista.',
        'Tanto faz o formato': 'A volta é a mesma nos quatro. As áreas são?',
      },
    },
    {
      texto: 'As áreas são 49, 48, 45 e 40. Seguindo o padrão, qual é a de 11 m por 3 m?',
      opcoes: ['33 m²', '35 m²', '39 m²'],
      certa: 0,
      dica: 'De 49 para 48 cai 1. De 48 para 45 cai 3. De 45 para 40 cai 5.',
      enganos: {
        '35 m²': 'Você tirou 5 de novo. A queda também cresce: 1, 3, 5…',
        '39 m²': 'Você tirou 1. Essa foi só a primeira queda.',
      },
      conta: ({ testados }) => {
        const d = testados.map((t) => t.area).sort((a, b) => a - b)
        const quedas = [1, 2, 3].map((i) => (d[i] ?? 0) - (d[i - 1] ?? 0))
        return `${(d[0] ?? 0) - ((quedas[0] ?? 0) + 2)} m²`
      },
    },
  ],
  fim: 'A área é 49 menos o quadrado do quanto você se afasta do 7: tira 1, 4, 9, 16. Por isso o quadrado dá o máximo.',
})

const comUmaDivisoria = montar({
  nome: 'Com uma divisória',
  fala: 'São 36 m de grade para a volta e para uma divisória de cima a baixo, no meio. Monte a planta de 9 m por 6 m.',
  dica: 'A altura aparece três vezes na grade: dois lados e a divisória.',
  oque: 'a planta',
  unidade: 'm',
  formato: [9, 6],
  perguntas: [
    {
      texto: 'Quantos metros de grade essa planta usa, com a divisória?',
      opcoes: ['30 m', '36 m', '54 m'],
      certa: 1,
      dica: 'O perímetro da tela conta só a volta. O que falta somar?',
      enganos: {
        '30 m': 'Trinta é só a volta. A divisória mede o mesmo que a altura.',
        '54 m': 'Cinquenta e quatro é a área, em metros quadrados.',
      },
      conta: (x) => `${x.volta + x.altura} m`,
    },
    {
      texto: 'A planta de 6 m por 8 m usa os mesmos 36 m. Qual tem mais espaço, e quanto a mais?',
      opcoes: ['9 por 6, com 6 m² a mais', '6 por 8, com 6 m² a mais', 'As duas são iguais'],
      certa: 0,
      dica: 'Calcule a área de 6 por 8 e compare com a que está na tela.',
      enganos: {
        '6 por 8, com 6 m² a mais': 'Confira as duas áreas. A de 6 por 8 dá 48.',
        'As duas são iguais': 'A grade é igual. A área, não: compare 9 × 6 com 6 × 8.',
      },
      conta: (x) =>
        x.area > 48
          ? `9 por 6, com ${x.area - 48} m² a mais`
          : `6 por 8, com ${48 - x.area} m² a mais`,
    },
  ],
  fim: 'Com a divisória, o melhor não é o quadrado: 9 por 6 dá 54 m². No máximo, a grade se divide ao meio: 18 na largura, 18 na altura.',
})

const maisDeUmMenosDoOutro = testar({
  nome: 'Mais de um, menos do outro',
  fala: 'O estande de 5 m por 5 m vai mudar: um lado cresce 20% e o outro diminui 20%. Teste 5 por 5 e 6 por 4.',
  dica: 'Os 20% que entram e os 20% que saem não contam sobre a mesma coisa.',
  oque: 'o estande',
  unidade: 'm',
  formatos: [
    [5, 5],
    [6, 4],
  ],
  perguntas: [
    {
      texto: 'O que acontece com a área?',
      opcoes: ['Fica igual', 'Diminui 4%', 'Diminui 20%'],
      certa: 1,
      dica: 'Quantos metros quadrados a área perdeu? Compare com a área de antes.',
      enganos: {
        'Fica igual': 'A volta fica igual. Olhe a coluna da área.',
        'Diminui 20%': 'Vinte por cento de 25 seriam 5 m². A área perdeu menos.',
      },
      conta: ({ testados: [a, b] }) =>
        `Diminui ${(100 * ((a?.area ?? 0) - (b?.area ?? 0))) / (a?.area ?? 1)}%`,
    },
  ],
  fim: 'De 25 para 24 m²: 1 em 25, ou 4%. Na conta, 1,2 × 0,8 = 0,96. Subir e descer 20% não volta ao mesmo lugar.',
})

const oDobroDoLado = testar({
  nome: 'O dobro do lado',
  fala: 'A faixa de 4 m por 2 m vai ser refeita com o dobro de cada lado. Teste a de antes e a nova, de 8 m por 4 m.',
  dica: 'Compare a volta com a volta e a área com a área.',
  oque: 'a faixa',
  unidade: 'm',
  formatos: [
    [4, 2],
    [8, 4],
  ],
  perguntas: [
    {
      texto: 'A tinta cobre a área. A faixa pequena gastou 3 latas. E a nova?',
      opcoes: ['6 latas', '9 latas', '12 latas'],
      certa: 2,
      dica: 'Por quanto a área foi multiplicada? Use esse número nas latas.',
      enganos: {
        '6 latas': 'O dobro vale para a volta. Veja quanto a área cresceu.',
        '9 latas': 'Nove triplica. Divida a área nova pela de antes.',
      },
      conta: ({ testados: [a, b] }) => `${(3 * (b?.area ?? 0)) / (a?.area ?? 1)} latas`,
    },
    {
      texto: 'E se cada lado fosse 3 vezes o de antes, a área seria quantas vezes maior?',
      opcoes: ['3 vezes', '6 vezes', '9 vezes'],
      certa: 2,
      dica: 'Com 2 vezes o lado, a área ficou 2 × 2 vezes maior.',
      enganos: {
        '3 vezes': 'Três vezes é quanto cada lado cresce. A área cresce nos dois sentidos.',
        '6 vezes': 'Você somou os dois lados. Aqui eles se multiplicam.',
      },
      conta: () => `${3 * 3} vezes`,
    },
  ],
  fim: 'Dobrar o lado dobra a volta e multiplica a área por 4: de 8 para 32 m², 12 latas. Com 3 vezes o lado, 9 vezes a área.',
})

const oCaboNaDiagonal = montar({
  nome: 'O cabo na diagonal',
  fala: 'O cabo de luz vai de um canto ao canto oposto da área de 8 m por 6 m. Monte a área e calcule o caminho mais curto.',
  dica: 'A diagonal e os dois lados formam um triângulo com um ângulo reto.',
  oque: 'a área',
  unidade: 'm',
  formato: [8, 6],
  perguntas: [
    {
      texto: 'Quantos metros mede o cabo, em linha reta?',
      opcoes: ['10 m', '14 m', '48 m'],
      certa: 0,
      dica: 'Some os quadrados dos dois lados e ache a raiz.',
      enganos: {
        '14 m': 'Catorze vai pelas bordas: 8 mais 6. A diagonal corta caminho.',
        '48 m': 'Quarenta e oito é a área. O cabo é um comprimento.',
      },
      conta: (x) => `${Math.hypot(x.largura, x.altura)} m`,
    },
    {
      texto: 'Quanto de cabo se economiza em vez de ir pelas bordas?',
      opcoes: ['2 m', '4 m', '18 m'],
      certa: 1,
      dica: 'Pelas bordas, o cabo passa por um lado de cada.',
      enganos: {
        '2 m': 'Dois é a diferença entre os lados. Compare os dois caminhos.',
        '18 m': 'Dezoito compara com a volta inteira. O cabo passaria só por dois lados.',
      },
      conta: (x) => `${x.largura + x.altura - Math.hypot(x.largura, x.altura)} m`,
    },
  ],
  fim: 'Pelo teorema de Pitágoras, 8² + 6² = 64 + 36 = 100, e a raiz é 10 m. Pelas bordas seriam 14: são 4 m a menos.',
})

const pessoasPorMetro = montar({
  nome: 'Pessoas por metro quadrado',
  fala: 'A área do show tem 10 m por 7 m e já recebeu 280 pessoas. O limite é 3 pessoas por metro quadrado. Monte e confira.',
  dica: 'Densidade é o número de pessoas dividido pela área.',
  oque: 'a área do show',
  unidade: 'm',
  formato: [10, 7],
  perguntas: [
    {
      texto: 'Quantas pessoas há em cada metro quadrado agora?',
      opcoes: ['3', '4', '28'],
      certa: 1,
      dica: 'Divida as 280 pessoas pela área da tela.',
      enganos: {
        '3': 'Três é o limite. Calcule quantas há de verdade.',
        '28': 'Vinte e oito divide só pela largura. Use a área.',
      },
      conta: (x) => 280 / x.area,
    },
    {
      texto: 'Quantas pessoas precisam ir para outra área?',
      opcoes: ['70', '210', '277'],
      certa: 0,
      dica: 'Descubra primeiro quantas cabem com 3 por metro quadrado.',
      enganos: {
        '210': 'Duzentas e dez é quantas podem ficar. A pergunta quer as que passam.',
        '277': 'O limite é 3 em cada metro quadrado, e não 3 ao todo.',
      },
      conta: (x) => 280 - 3 * x.area,
    },
  ],
  fim: 'São 280 ÷ 70 = 4 pessoas por m², uma a mais que o limite em cada metro. Cabem 210: 70 vão para outra área.',
})

const oQuadradoInclinado = montar({
  nome: 'O quadrado inclinado',
  fala: 'Num tablado de 7 m por 7 m, um tapete quadrado encosta um canto em cada lado, a 3 m de uma ponta e 4 m da outra.',
  dica: 'O tapete deixa quatro triângulos iguais, um em cada canto do tablado.',
  oque: 'o tablado',
  unidade: 'm',
  formato: [7, 7],
  perguntas: [
    {
      texto: 'Qual é a área do tapete?',
      opcoes: ['24 m²', '25 m²', '37 m²'],
      certa: 1,
      dica: 'Cada triângulo tem lados de 3 e 4 m. Tire os quatro do tablado.',
      enganos: {
        '24 m²': 'Vinte e quatro é a área dos quatro triângulos juntos.',
        '37 m²': 'Você tirou só 12. Cada triângulo tem 6 m², e são quatro.',
      },
      conta: (x) => `${x.area - (4 * (3 * 4)) / 2} m²`,
    },
    {
      texto: 'Então, quanto mede o lado do tapete?',
      opcoes: ['4 m', '5 m', '6 m'],
      certa: 1,
      dica: 'O tapete é um quadrado. Que número vezes ele mesmo dá a área?',
      enganos: {
        '4 m': 'Quatro vezes 4 dá 16. Falta área.',
        '6 m': 'Seis vezes 6 dá 36. Passa da área.',
      },
      conta: (x) => `${Math.sqrt(x.area - (4 * (3 * 4)) / 2)} m`,
    },
  ],
  fim: 'O tablado tem 49 m² e os triângulos, 24. Sobram 25: lado 5. Você acabou de mostrar que 3² + 4² = 5², sem fórmula pronta.',
})

const quantosRetangulos = montar({
  nome: 'Quantos retângulos há aqui?',
  fala: 'A tela do evento é uma malha de 4 por 3. Monte a malha e conte todos os retângulos que as linhas dela formam.',
  dica: 'Um retângulo fica pronto quando você escolhe duas linhas em pé e duas deitadas.',
  oque: 'a malha',
  formato: [4, 3],
  perguntas: [
    {
      texto: 'Quantos retângulos, de todos os tamanhos, existem na malha?',
      opcoes: ['12', '20', '60'],
      certa: 2,
      dica: 'A malha tem 5 linhas em pé e 4 deitadas. Quantos pares dá para fazer com cada grupo?',
      enganos: {
        '12': 'Doze são só as casas. Um retângulo pode juntar várias.',
        '20': 'Vinte multiplica as linhas. Aqui se escolhem pares de linhas.',
      },
      conta: (x) => escolhas(x.largura + 1, 2) * escolhas(x.altura + 1, 2),
    },
  ],
  fim: 'Com 5 linhas em pé dá para fazer 10 pares; com 4 deitadas, 6. São 10 × 6 = 60 retângulos, sem contar um por um.',
})

const osCaminhosAteOPalco = montar({
  nome: 'Os caminhos até o palco',
  fala: 'As ruas do festival formam uma malha de 5 por 2 quarteirões. Do portão ao palco, só se anda para a direita ou para cima.',
  dica: 'Todo caminho tem o mesmo tamanho. O que muda é a hora de subir.',
  oque: 'a malha de ruas',
  formato: [5, 2],
  perguntas: [
    {
      texto: 'Quantos caminhos diferentes levam ao canto oposto?',
      opcoes: ['7', '10', '21'],
      certa: 2,
      dica: 'São 7 passos, e 2 deles são para cima. Em que lugares eles podem ficar?',
      enganos: {
        '7': 'Sete é o número de passos de um caminho só.',
        '10': 'Dez multiplica os lados. Escolha quais 2 dos 7 passos sobem.',
      },
      conta: (x) => escolhas(x.largura + x.altura, x.altura),
    },
  ],
  fim: 'Escolher 2 passos entre 7 dá 7 × 6 ÷ 2 = 21 caminhos. É uma combinação: a ordem entre as duas subidas não conta.',
})

/* ══ 2. Temperatura em série ══ */

const mesmaMediaOutraVariacao = temperaturas({
  nome: 'Temperatura em série',
  fala: 'Compare a variação e a média dos cinco dias. As duas medidas contam a mesma história?',
  dica: 'A média fica no meio da mínima e da máxima. A variação é a distância entre elas.',
  dias: [
    ['Segunda', 16, 26],
    ['Terça', 19, 23],
    ['Quarta', 14, 28],
    ['Quinta', 18, 24],
    ['Sexta', 20, 22],
  ],
  abrir: 'Abrir cada dia',
  certo: 2,
  qual: 'Deixe aberto o dia que mais variou.',
  engano: 'Há um dia com uma distância maior entre a mínima e a máxima.',
  media: true,
  perguntas: [
    {
      texto: 'O que os dados mostram?',
      opcoes: [
        'A média é igual, a variação não',
        'Os dias foram iguais',
        'A variação é igual, a média não',
      ],
      certa: 0,
      dica: 'Abra a quarta e a sexta. Compare as duas medidas de cada uma.',
      enganos: {
        'Os dias foram iguais': 'A média foi. Olhe a mínima e a máxima de quarta e de sexta.',
        'A variação é igual, a média não': 'Está trocado. Veja qual das duas medidas se repete.',
      },
    },
    {
      texto: 'Que dia pede só uma roupa, da manhã à noite?',
      opcoes: ['Segunda', 'Quarta', 'Sexta'],
      certa: 2,
      dica: 'Procure o dia em que a temperatura quase não sai do lugar.',
      enganos: {
        Segunda: 'Segunda foi de 16 a 26. Há um dia bem mais parado.',
        Quarta: 'Quarta foi o dia que mais mudou.',
      },
      conta: (x) => {
        const v = [0, 1, 2, 3, 4].map((i) => x.variou(i))
        return ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta'][v.indexOf(Math.min(...v))] ?? ''
      },
    },
  ],
  fim: 'Os cinco dias têm média 21, mas a variação vai de 2 a 14 graus. Uma média sozinha esconde o quanto os dados se espalham.',
})

const quantoEsfriaPorHora = temperaturas({
  nome: 'Quanto esfria por hora?',
  fala: 'A máxima foi às 14 h e a mínima, às 20 h. Descubra em que dia o calor caiu mais rápido e use essa queda para prever.',
  dica: 'Taxa de variação é o quanto mudou dividido pelo tempo que levou.',
  dias: [
    ['Sexta', 13, 25],
    ['Sábado', 17, 26],
    ['Domingo', 9, 24],
  ],
  abrir: 'Abrir cada dia',
  certo: 2,
  qual: 'Deixe aberto o dia que esfriou mais.',
  engano: 'Compare a variação dos três. A maior queda ainda não está aberta.',
  perguntas: [
    {
      texto: 'Em média, quantos graus o domingo perdeu por hora?',
      opcoes: ['1,5 grau', '2,5 graus', '15 graus'],
      certa: 1,
      dica: 'Das 14 às 20 h são 6 horas. Divida a queda por elas.',
      enganos: {
        '1,5 grau': 'Essa é a taxa do sábado, que caiu 9 graus.',
        '15 graus': 'Quinze é a queda inteira, em 6 horas.',
      },
      conta: (x) => `${virgula(x.variou(2) / 6)} graus`,
    },
    {
      texto: 'Se continuar no mesmo ritmo, quanto fará às 22 h de domingo?',
      opcoes: ['4 graus', '6,5 graus', '11,5 graus'],
      certa: 0,
      dica: 'São mais 2 horas depois das 20 h. Quanto cai em 2 horas?',
      enganos: {
        '6,5 graus': 'Você tirou só uma hora. Das 20 às 22 são duas.',
        '11,5 graus': 'Você somou. A temperatura está caindo.',
      },
      conta: (x) => `${virgula(x.min(2) - (2 * x.variou(2)) / 6)} graus`,
    },
  ],
  fim: 'Domingo perdeu 15 graus em 6 horas: 2,5 por hora. Às 22 h seriam 4. A previsão vale por perto: a queda não segue reta a noite toda.',
})

const aDistanciaDaMedia = temperaturas({
  nome: 'A distância da média',
  fala: 'As máximas de cinco dias têm média 24. Descubra a que distância dessa média os dias ficam, em geral.',
  dica: 'Para cada dia, veja quantos graus faltam ou passam da média. Distância nunca é negativa.',
  dias: [
    ['Segunda', 12, 20],
    ['Terça', 13, 22],
    ['Quarta', 15, 24],
    ['Quinta', 16, 26],
    ['Sexta', 17, 28],
  ],
  abrir: 'Abrir cada dia',
  certo: 2,
  qual: 'Deixe aberto o dia de máxima igual à média.',
  engano: 'A média é 24. Procure o dia com essa máxima.',
  perguntas: [
    {
      texto: 'Em média, a quantos graus de 24 ficam as máximas?',
      opcoes: ['0 grau', '2,4 graus', '8 graus'],
      certa: 1,
      dica: 'As distâncias são 4, 2, 0, 2 e 4. Some e divida pelos 5 dias.',
      enganos: {
        '0 grau': 'Você deixou os dias frios cancelarem os quentes. Use a distância, sem sinal.',
        '8 graus': 'Oito é da mais baixa até a mais alta. A pergunta olha todos os dias.',
      },
      conta: (x) => {
        const m = [0, 1, 2, 3, 4].map((i) => x.max(i))
        return `${virgula(mediaDe(m.map((v) => Math.abs(v - mediaDe(m)))))} graus`
      },
    },
  ],
  fim: 'As distâncias somam 12 em 5 dias: 2,4 graus. É o desvio médio: diz o quanto um dia comum se afasta da média.',
})

const aMediaMovel = temperaturas({
  nome: 'A média que anda',
  fala: 'As máximas sobem e descem. Para ver a tendência, a equipe usa a média de três dias: o de hoje e os dois anteriores.',
  dica: 'A cada dia novo, o mais antigo sai da conta.',
  dias: [
    ['Segunda', 14, 21],
    ['Terça', 16, 27],
    ['Quarta', 15, 24],
    ['Quinta', 18, 33],
    ['Sexta', 17, 27],
  ],
  abrir: 'Abrir cada dia',
  certo: 3,
  qual: 'Deixe aberto o dia do pico de calor.',
  engano: 'Há um dia com a máxima mais alta que essa.',
  perguntas: [
    {
      texto: 'Qual é a média móvel de sexta?',
      opcoes: ['26,4 graus', '27 graus', '28 graus'],
      certa: 2,
      dica: 'Junte quarta, quinta e sexta. Segunda e terça já saíram.',
      enganos: {
        '26,4 graus': 'Essa é a média dos cinco dias. A móvel usa só os três últimos.',
        '27 graus': 'Vinte e sete é só a sexta. Junte os dois dias de antes.',
      },
      conta: (x) => `${virgula(mediaDe([2, 3, 4].map((i) => x.max(i))))} graus`,
    },
    {
      texto: 'As médias móveis são 24, 28 e 28. O que elas mostram?',
      opcoes: [
        'A semana esquentou e parou',
        'Cada dia foi mais quente',
        'Fez a mesma temperatura todo dia',
      ],
      certa: 0,
      dica: 'Leia os três números em ordem. Onde muda e onde não muda?',
      enganos: {
        'Cada dia foi mais quente': 'De quinta para sexta a máxima caiu. A média alisa os saltos.',
        'Fez a mesma temperatura todo dia': 'As máximas foram de 21 a 33. A média alisa os saltos.',
      },
    },
  ],
  fim: 'De quarta a sexta: 24 + 33 + 27 = 84, e a média é 28. A média móvel tira os saltos e deixa a tendência à vista.',
})

const aEnergiaDoCalor = temperaturas({
  nome: 'A energia do calor',
  fala: 'Acima de 23 graus, cada grau da máxima gasta 4 kWh a mais no camarim. Abaixo disso, nada muda. Calcule os três dias.',
  dica: 'Num dia fresco, o gasto extra é zero. Ele não vira desconto.',
  dias: [
    ['Sexta', 15, 26],
    ['Sábado', 13, 21],
    ['Domingo', 18, 30],
  ],
  abrir: 'Abrir cada dia',
  certo: 2,
  qual: 'Deixe aberto o dia que gasta mais energia extra.',
  engano: 'O gasto cresce com a máxima. Procure a mais alta.',
  perguntas: [
    {
      texto: 'Quantos kWh a mais nos três dias juntos?',
      opcoes: ['28 kWh', '32 kWh', '40 kWh'],
      certa: 2,
      dica: 'Quantos graus cada dia passa de 23? Some e multiplique por 4.',
      enganos: {
        '28 kWh': 'Vinte e oito é só o domingo. Falta outro dia que passou de 23.',
        '32 kWh': 'Você descontou o sábado. Abaixo de 23 o extra é zero, e não negativo.',
      },
      conta: (x) => `${4 * [0, 1, 2].reduce((t, i) => t + Math.max(0, x.max(i) - 23), 0)} kWh`,
    },
  ],
  fim: 'Sexta passou 3 graus, sábado zero e domingo 7: 10 graus × 4 = 40 kWh. A regra tem dois pedaços, um para cada lado de 23.',
})

const oSorveteEOCalor = temperaturas({
  nome: 'O sorvete e o calor',
  fala: 'Nos dias de 22, 26 e 30 graus, a barraca vendeu 120, 180 e 240 sorvetes. Ache a regra e faça uma previsão.',
  dica: 'Quando a máxima sobe sempre igual e a venda também, a regra é uma reta.',
  dias: [
    ['Sexta', 16, 22],
    ['Sábado', 17, 26],
    ['Domingo', 19, 30],
  ],
  abrir: 'Abrir cada dia',
  certo: 1,
  qual: 'Deixe aberto o dia em que se venderam 180 sorvetes.',
  engano: 'Cento e oitenta sorvetes foram no dia de máxima 26.',
  perguntas: [
    {
      texto: 'Cada grau a mais trouxe quantos sorvetes?',
      opcoes: ['4', '15', '60'],
      certa: 1,
      dica: 'De sexta para sábado são 4 graus e 60 sorvetes a mais.',
      enganos: {
        '4': 'Quatro é o quanto a máxima subiu.',
        '60': 'Sessenta vieram com 4 graus. A pergunta quer um grau.',
      },
      conta: (x) => (180 - 120) / (x.max(1) - x.max(0)),
    },
    {
      texto: 'Quantos sorvetes a regra prevê para um dia de 28 graus?',
      opcoes: ['195', '210', '420'],
      certa: 1,
      dica: 'Parta do sábado e ande 2 graus.',
      enganos: {
        '195': 'Você andou um grau só. De 26 a 28 são dois.',
        '420': 'Multiplicar 28 por 15 começa do zero. Parta de um dia que você conhece.',
      },
      conta: (x) => 180 + 2 * ((180 - 120) / (x.max(1) - x.max(0))),
    },
  ],
  fim: 'São 15 sorvetes por grau: 180 + 2 × 15 = 210. A reta ajuda a prever perto dos dados. Num dia de 5 graus, ela já não vale.',
})

const oDesvioPadrao = temperaturas({
  nome: 'O desvio padrão',
  fala: 'As máximas de quatro dias foram 20, 26, 20 e 26. Meça o quanto elas se espalham em volta da média.',
  dica: 'Ache a distância de cada dia até a média, eleve ao quadrado e tire a média desses quadrados.',
  dias: [
    ['Quinta', 11, 20],
    ['Sexta', 14, 26],
    ['Sábado', 12, 20],
    ['Domingo', 13, 26],
  ],
  abrir: 'Abrir cada dia',
  certo: 1,
  qual: 'Entre os dois dias quentes, deixe aberto o de mínima mais alta.',
  engano: 'Procure entre os dias de 26 graus o que tem a mínima maior.',
  perguntas: [
    {
      texto: 'Qual é a variância das máximas?',
      opcoes: ['3', '9', '36'],
      certa: 1,
      dica: 'A média é 23. Todos os dias ficam à mesma distância dela.',
      enganos: {
        '3': 'Três é a distância. Falta elevar ao quadrado.',
        '36': 'Trinta e seis é a soma dos quatro quadrados. Divida pelos 4 dias.',
      },
      conta: (x) => {
        const m = [0, 1, 2, 3].map((i) => x.max(i))
        return mediaDe(m.map((v) => (v - mediaDe(m)) ** 2))
      },
    },
    {
      texto: 'E o desvio padrão?',
      opcoes: ['3 graus', '4,5 graus', '81 graus'],
      certa: 0,
      dica: 'O desvio padrão é a raiz quadrada da variância.',
      enganos: {
        '4,5 graus': 'Você dividiu por 2. A conta aqui é a raiz.',
        '81 graus': 'Você elevou de novo. A raiz desfaz o quadrado.',
      },
      conta: (x) => {
        const m = [0, 1, 2, 3].map((i) => x.max(i))
        return `${virgula(Math.sqrt(mediaDe(m.map((v) => (v - mediaDe(m)) ** 2))))} graus`
      },
    },
  ],
  fim: 'Cada dia fica a 3 graus da média 23. A variância é 9 e a raiz dela, o desvio padrão, volta para graus: 3.',
})

const doisDiasSeguidos = temperaturas({
  nome: 'Dois dias seguidos',
  fala: 'O plano de calor liga quando a máxima passa de 30 graus. Use os cinco dias do registro para estimar a chance.',
  dica: 'A chance de um dia sai do registro: dias que passaram de 30, em todos os dias.',
  dias: [
    ['Segunda', 18, 31],
    ['Terça', 16, 28],
    ['Quarta', 21, 33],
    ['Quinta', 17, 27],
    ['Sexta', 18, 30],
  ],
  abrir: 'Abrir cada dia',
  certo: 2,
  qual: 'Deixe aberto o dia mais quente.',
  engano: 'Há um dia com a máxima mais alta que essa.',
  perguntas: [
    {
      texto: 'Pelo registro, qual é a chance de um dia passar de 30?',
      opcoes: ['2/5', '3/5', '2/3'],
      certa: 0,
      dica: 'Passar de 30 é mais que 30. Conte de novo os cinco dias.',
      enganos: {
        '3/5': 'Sexta fez exatamente 30. Ela não passou.',
        '2/3': 'Dois terços compara com os dias mais frescos. O total é 5.',
      },
      conta: (x) => fracao([0, 1, 2, 3, 4].filter((i) => x.max(i) > 30).length, 5),
    },
    {
      texto: 'Se um dia não interfere no outro, qual é a chance de dois seguidos passarem de 30?',
      opcoes: ['4/25', '2/5', '4/5'],
      certa: 0,
      dica: 'Precisa acontecer no primeiro e também no segundo.',
      enganos: {
        '2/5': 'Essa é a chance de um dia só. Dois juntos é mais difícil.',
        '4/5': 'Você somou. Para os dois acontecerem, multiplique.',
      },
      conta: (x) => {
        const n = [0, 1, 2, 3, 4].filter((i) => x.max(i) > 30).length
        return fracao(n * n, 25)
      },
    },
  ],
  fim: 'Um dia: 2/5. Dois seguidos: 2/5 × 2/5 = 4/25, ou 16%. Só vale se os dias forem independentes, e o calor costuma vir em ondas.',
})

const doisGrausAMais = temperaturas({
  nome: 'Dois graus a mais',
  fala: 'Um modelo do clima prevê cada mínima e cada máxima 2 graus acima das de hoje. Veja o que muda nas medidas.',
  dica: 'Some 2 à mínima e à máxima de um dia. Depois, refaça a média e a variação.',
  dias: [
    ['Sexta', 12, 22],
    ['Sábado', 16, 20],
    ['Domingo', 15, 27],
  ],
  abrir: 'Abrir cada dia',
  certo: 2,
  qual: 'Deixe aberto o dia que mais varia.',
  engano: 'Compare a variação dos três dias.',
  media: true,
  perguntas: [
    {
      texto: 'Com 2 graus a mais, o que acontece no domingo?',
      opcoes: ['Média 23 e variação 12', 'Média 23 e variação 14', 'Média 21 e variação 14'],
      certa: 0,
      dica: 'A mínima vira 17 e a máxima, 29.',
      enganos: {
        'Média 23 e variação 14': 'As duas pontas sobem juntas. A distância entre elas cresce?',
        'Média 21 e variação 14':
          'Está trocado: veja qual medida depende do lugar e qual, da distância.',
      },
      conta: (x) => {
        const [a, b] = [x.min(2) + 2, x.max(2) + 2]
        return `Média ${(a + b) / 2} e variação ${b - a}`
      },
    },
    {
      texto: 'Quantas máximas passariam de 23 graus, em vez de uma só?',
      opcoes: ['1', '2', '3'],
      certa: 1,
      dica: 'Some 2 a cada máxima e compare com 23.',
      enganos: {
        '1': 'Hoje é uma. Some 2 graus à máxima de sexta.',
        '3': 'O sábado iria a 22. Ele não passa de 23.',
      },
      conta: (x) => [0, 1, 2].filter((i) => x.max(i) + 2 > 23).length,
    },
  ],
  fim: 'Somar 2 a tudo sobe a média em 2 e não mexe na variação. Mas os dias acima do limite dobraram: de 1 para 2.',
})

/* ══ 3. A amostra do público ══ */

const aAmostraDoPublico = votacao({
  nome: 'A amostra do público',
  fala: 'Só 40 das 400 pessoas responderam. Estime o resultado e diga o que essa amostra permite afirmar.',
  dica: 'Uma amostra sorteada mostra uma ideia do total. Ela não conta o voto de quem não respondeu.',
  opcoes: ['Principal', 'Lago', 'Jardim'],
  ja: [15, 11, 6],
  votos: [0, 1, 0, 2, 1, 0, 2, 1],
  porcento: true,
  perguntas: [
    {
      texto: 'O que dá para afirmar?',
      opcoes: [
        'Cerca de 180 preferem o Principal',
        '180 pessoas votaram no Principal',
        '18 pessoas preferem o Principal',
      ],
      certa: 0,
      dica: 'Leve a porcentagem do Principal para as 400 pessoas. Depois, veja se é conta ou estimativa.',
      enganos: {
        '180 pessoas votaram no Principal':
          'Só 40 responderam. O número para as 400 é uma estimativa.',
        '18 pessoas preferem o Principal': 'Dezoito é na amostra. O público tem 400 pessoas.',
      },
      conta: (x) => `Cerca de ${(400 * x.votos(0)) / x.todos} preferem o Principal`,
    },
  ],
  fim: 'Foram 18 de 40, ou 45%. Em 400 pessoas, cerca de 180. “Cerca de” faz diferença: outra amostra daria um número um pouco diferente.',
})

const quantosDeCadaGrupo = tabela({
  nome: 'Quantos de cada grupo?',
  fala: 'A equipe vai ouvir 60 pessoas e quer que a amostra tenha a mesma mistura do público. Some o público e divida a amostra.',
  dica: 'Cada grupo entra na amostra com a mesma parte que tem no público.',
  titulo: 'O público do festival',
  colunas: ['Grupo', 'Pessoas'],
  linhas: [
    ['Até 17 anos', 300],
    ['18 a 59 anos', 200],
    ['60 ou mais', 100],
  ],
  comandos: ['soma', 'grafico'],
  usa: ['soma', 'grafico'],
  perguntas: [
    {
      texto: 'Quantas pessoas de 18 a 59 anos ouvir, entre as 60?',
      opcoes: ['10', '20', '30'],
      certa: 1,
      dica: 'Que parte do total é esse grupo? Ache a mesma parte de 60.',
      enganos: {
        '10': 'Dez é a parte de quem tem 60 ou mais.',
        '30': 'Trinta é a parte de quem tem até 17 anos.',
      },
      conta: (x) => (60 * x.celula(1)) / x.soma(),
    },
    {
      texto: 'Por que não ouvir 20 de cada grupo?',
      opcoes: ['O menor grupo pesaria demais', 'Sairia mais caro', 'Faltaria gente nos grupos'],
      certa: 0,
      dica: 'Com 20 de cada, os três valem igual. No público, eles são iguais?',
      enganos: {
        'Sairia mais caro': 'Nos dois jeitos são 60 entrevistas. Compare a mistura.',
        'Faltaria gente nos grupos': 'O menor grupo tem 100 pessoas. Compare a mistura.',
      },
    },
  ],
  fim: 'São 600 pessoas e 60 entrevistas, 1 em cada 10: 30, 20 e 10. É a amostra estratificada: cada grupo pesa o que pesa no público.',
})

const aPesquisaNaSaida = votacao({
  nome: 'A pesquisa na saída do Lago',
  fala: 'As 30 entrevistas foram feitas na saída do Palco Lago. Registre as últimas e decida se o resultado vale para o festival.',
  dica: 'Antes de olhar o número, pergunte quem teve chance de responder.',
  opcoes: ['Principal', 'Lago', 'Jardim'],
  ja: [5, 18, 2],
  votos: [1, 0, 1, 2, 1],
  porcento: true,
  perguntas: [
    {
      texto: 'Quantos por cento escolheram o Lago?',
      opcoes: ['21%', '60%', '70%'],
      certa: 2,
      dica: 'Foram 30 respostas. Que parte delas é do Lago?',
      enganos: {
        '21%': 'Vinte e um é o número de votos. O total é 30.',
        '60%': 'Isso conta só os 18 votos do começo. Você registrou mais.',
      },
      conta: (x) => `${(100 * x.votos(1)) / x.todos}%`,
    },
    {
      texto: 'Por que esse número não vale para o festival inteiro?',
      opcoes: ['Só ouviu quem já estava no Lago', 'São poucas opções', 'A porcentagem está errada'],
      certa: 0,
      dica: 'Onde os entrevistadores estavam? Quem não passou por ali?',
      enganos: {
        'São poucas opções': 'Os três palcos estão lá. O problema é quem respondeu.',
        'A porcentagem está errada': 'A conta está certa. O problema vem antes dela.',
      },
    },
  ],
  fim: 'Foram 21 de 30, 70%, mas todos saíam do Lago. É uma amostra com viés: aumentar o número de respostas ali não resolve.',
})

const juntarDuasPesquisas = tabela({
  nome: 'Juntar duas pesquisas',
  fala: 'Na pesquisa A, 60% disseram sim. Na B, 40%. Some as colunas e descubra quanto dá juntando as duas.',
  dica: 'As pesquisas não ouviram o mesmo número de pessoas.',
  titulo: 'Volta no ano que vem?',
  colunas: ['Pesquisa', 'Ouvidas', 'Sim'],
  linhas: [
    ['A', 100, 60],
    ['B', 300, 120],
  ],
  comandos: ['soma', 'grafico'],
  usa: ['soma'],
  perguntas: [
    {
      texto: 'Juntando as duas, quantos por cento disseram sim?',
      opcoes: ['45%', '50%', '100%'],
      certa: 0,
      dica: 'Quantas pessoas disseram sim ao todo? E quantas foram ouvidas?',
      enganos: {
        '50%': 'Você fez a média de 60 e 40. A pesquisa B ouviu o triplo de pessoas.',
        '100%': 'Porcentagens de grupos diferentes não se somam.',
      },
      conta: (x) => `${(100 * x.soma(1)) / x.soma()}%`,
    },
  ],
  fim: 'São 180 “sim” em 400 pessoas: 45%. A média das porcentagens daria 50, porque esquece que B pesa três vezes mais.',
})

const aMargemDeErro = votacao({
  nome: 'A margem de erro',
  fala: 'A pesquisa tem margem de erro de 3 pontos, para mais ou para menos. Registre os votos e decida se dá para anunciar.',
  dica: 'Cada porcentagem vira uma faixa: 3 pontos abaixo e 3 pontos acima.',
  opcoes: ['Rock', 'Samba'],
  ja: [22, 20],
  votos: [0, 1, 0, 1, 1, 0, 1, 0],
  porcento: true,
  perguntas: [
    {
      texto: 'Com a margem, entre quanto e quanto está o Rock?',
      opcoes: ['Entre 49% e 55%', 'Entre 52% e 55%', 'Entre 23% e 29%'],
      certa: 0,
      dica: 'Tire 3 pontos e some 3 pontos à porcentagem do Rock.',
      enganos: {
        'Entre 52% e 55%': 'A margem vale para os dois lados: para mais e para menos.',
        'Entre 23% e 29%': 'A margem se aplica à porcentagem, e não ao número de votos.',
      },
      conta: (x) => {
        const p = (100 * x.votos(0)) / x.todos
        return `Entre ${p - 3}% e ${p + 3}%`
      },
    },
    {
      texto: 'Dá para anunciar que o Rock venceu?',
      opcoes: ['Não, as faixas se cruzam', 'Sim, tem mais votos', 'Sim, passou de 50%'],
      certa: 0,
      dica: 'Faça também a faixa do Samba e compare as duas.',
      enganos: {
        'Sim, tem mais votos': 'Tem na amostra. O Samba pode chegar a 51% no público.',
        'Sim, passou de 50%': 'Com a margem, o Rock pode estar em 49%.',
      },
    },
  ],
  fim: 'Rock: de 49 a 55%. Samba: de 45 a 51%. As faixas se cruzam, e isso é o empate técnico: a amostra não separa os dois.',
})

const quemVoltaMais = tabela({
  nome: 'Quem volta mais?',
  fala: 'O mesmo número de jovens e de adultos voltou ao festival no segundo dia. Isso quer dizer que os grupos voltam igual?',
  dica: 'Compare quem voltou com o tamanho do próprio grupo.',
  titulo: 'Quem voltou no segundo dia',
  colunas: ['Grupo', 'Vieram', 'Voltaram'],
  linhas: [
    ['Jovens', 80, 60],
    ['Adultos', 120, 60],
  ],
  comandos: ['soma', 'grafico'],
  usa: ['grafico', 'soma'],
  perguntas: [
    {
      texto: 'Que parte dos jovens voltou?',
      opcoes: ['50%', '60%', '75%'],
      certa: 2,
      dica: 'Use só a linha dos jovens: quantos voltaram, de quantos vieram?',
      enganos: {
        '50%': 'Metade é a parte dos adultos.',
        '60%': 'Sessenta é o número de jovens que voltaram, de 80.',
      },
      conta: (x) => `${(100 * x.celula(0, 1)) / x.celula(0)}%`,
    },
    {
      texto: 'Uma pessoa que voltou foi sorteada. Qual é a chance de ser jovem?',
      opcoes: ['2/5', '1/2', '3/4'],
      certa: 1,
      dica: 'Agora o total mudou: são só as pessoas que voltaram.',
      enganos: {
        '2/5': 'Essa é a parte de jovens entre todos os que vieram.',
        '3/4': 'Essa é a parte dos jovens que voltou. O sorteio é entre os que voltaram.',
      },
      conta: (x) => fracao(x.celula(0, 1), x.soma(1)),
    },
  ],
  fim: 'Voltaram 75% dos jovens e 50% dos adultos. Mas, entre quem voltou, metade é jovem. Trocar o total muda a pergunta.',
})

const oSorteioDeDois = votacao({
  nome: 'O sorteio de dois ingressos',
  fala: 'Dez pessoas disseram o palco preferido, e duas delas vão ganhar ingresso. Registre e calcule a chance no sorteio.',
  dica: 'Quem já foi sorteado não volta. Na segunda vez, há uma pessoa a menos.',
  opcoes: ['Principal', 'Lago'],
  ja: [4, 2],
  votos: [0, 1, 0, 1],
  perguntas: [
    {
      texto: 'Qual é a chance de as duas pessoas preferirem o Principal?',
      opcoes: ['1/3', '9/25', '3/5'],
      certa: 0,
      dica: 'Na primeira, 6 em 10. Se saiu uma do Principal, quantas sobram, e em quantas pessoas?',
      enganos: {
        '9/25': 'Você devolveu a primeira pessoa ao sorteio. Sobram 9, e não 10.',
        '3/5': 'Essa é a chance da primeira pessoa. Falta a segunda.',
      },
      conta: (x) => fracao(x.votos(0) * (x.votos(0) - 1), x.todos * (x.todos - 1)),
    },
  ],
  fim: 'A chance é 6/10 × 5/9 = 30/90 = 1/3. O segundo sorteio depende do primeiro, porque a pessoa não volta.',
})

const asDuplasDaEquipe = tabela({
  nome: 'As duplas da equipe',
  fala: 'Seis pessoas fazem as entrevistas em dupla, e cada dupla trabalha junta uma vez. Some as entrevistas e planeje a escala.',
  dica: 'Ana com Rui e Rui com Ana são a mesma dupla.',
  titulo: 'Entrevistas por pessoa',
  colunas: ['Pessoa', 'Entrevistas'],
  linhas: [
    ['Ana', 12],
    ['Rui', 9],
    ['Lia', 15],
    ['Davi', 8],
    ['Nina', 11],
    ['Téo', 5],
  ],
  comandos: ['soma', 'media'],
  usa: ['soma', 'media'],
  perguntas: [
    {
      texto: 'Quantas duplas diferentes dá para formar com 6 pessoas?',
      opcoes: ['12', '15', '30'],
      certa: 1,
      dica: 'Cada pessoa pode fazer dupla com 5. Assim, cada dupla aparece duas vezes na conta.',
      enganos: {
        '12': 'Conte com quem cada pessoa pode ficar: são 5 colegas.',
        '30': 'Você contou cada dupla duas vezes, uma por pessoa.',
      },
      conta: () => escolhas(6, 2),
    },
    {
      texto: 'Quantas pessoas fizeram mais entrevistas que a média?',
      opcoes: ['2', '3', '4'],
      certa: 1,
      dica: 'Veja a média na planilha e percorra a coluna.',
      enganos: {
        '2': 'Falta uma. Compare também Nina com a média.',
        '4': 'Rui fez 9. Ele ficou abaixo da média.',
      },
      conta: (x) => [0, 1, 2, 3, 4, 5].filter((i) => x.celula(i) > x.soma() / 6).length,
    },
  ],
  fim: 'São 6 × 5 ÷ 2 = 15 duplas: na combinação, a ordem não conta. A média é 10 entrevistas, e três pessoas passaram dela.',
})

const oTotalQueEngana = tabela({
  nome: 'O total que engana',
  fala: 'Há dois jeitos de organizar a fila. “No prazo” é quem foi atendido em 10 minutos. Compare os jeitos no mesmo tipo de dia.',
  dica: 'Separe os dias calmos dos cheios antes de somar tudo.',
  titulo: 'Atendidos em 10 minutos',
  colunas: ['Jeito e dia', 'No prazo', 'Pessoas'],
  linhas: [
    ['A, dia calmo', 18, 20],
    ['B, dia calmo', 64, 80],
    ['A, dia cheio', 24, 80],
    ['B, dia cheio', 4, 20],
  ],
  comandos: ['filtro'],
  usa: ['filtro'],
  filtro: { nome: 'dias calmos', linhas: [0, 1] },
  perguntas: [
    {
      texto: 'Nos dias calmos, quem atende melhor?',
      opcoes: ['A, com 90%', 'B, com 80%', 'B, com 64%'],
      certa: 0,
      dica: 'Divida o “no prazo” pelas pessoas da mesma linha.',
      enganos: {
        'B, com 80%': 'Os 80% de B estão certos. Calcule também os de A.',
        'B, com 64%': 'Sessenta e quatro é o número de pessoas, de 80.',
      },
      conta: (x) => {
        const [a, b] = [0, 1].map((i) => (100 * x.celula(i)) / x.celula(i, 1))
        return (a ?? 0) > (b ?? 0) ? `A, com ${a}%` : `B, com ${b}%`
      },
    },
    {
      texto: 'Nos dias cheios, A também vence. No total, B tem 68% e A, 42%. Por quê?',
      opcoes: ['B pegou mais dias calmos', 'A conta do total está errada', 'B atende melhor'],
      certa: 0,
      dica: 'Olhe a coluna Pessoas. Em que tipo de dia cada jeito trabalhou mais?',
      enganos: {
        'A conta do total está errada': 'São 68 e 42 em 100. As contas estão certas.',
        'B atende melhor': 'No calmo e no cheio, A tem a taxa maior. O que mudou foi a mistura.',
      },
    },
  ],
  fim: 'A vence no calmo (90 × 80%) e no cheio (30 × 20%), e perde no total, porque pegou os dias difíceis. É o paradoxo de Simpson.',
})

export const MATEMATICA: [Parada, Parada, Parada] = [
  {
    nome: 'A maior área',
    sobre: 'Formatos com a mesma grade, escala, densidade e contagem em uma malha.',
    aprende:
      'Usar a área como função dos lados, achar o máximo e contar com método, sem listar tudo.',
    casa: 'Com 20 passos de volta, que retângulo da sala tem mais espaço? Meça dois e compare.',
    bncc: ['EM13MAT503', 'EM13MAT314', 'EM13MAT310'],
    niveis: [
      [aMaiorArea, comUmaDivisoria, maisDeUmMenosDoOutro],
      [oDobroDoLado, oCaboNaDiagonal, pessoasPorMetro],
      [oQuadradoInclinado, quantosRetangulos, osCaminhosAteOPalco],
    ],
  },
  {
    nome: 'Temperatura em série',
    sobre: 'Média, variação, taxa por hora, tendência e desvio padrão nos dados do tempo.',
    aprende: 'Escolher a medida que responde à pergunta e saber até onde uma previsão pode ir.',
    casa: 'Anote a máxima prevista de cinco dias. A que distância da média fica cada um?',
    bncc: ['EM13MAT316', 'EM13MAT302', 'EM13MAT312'],
    niveis: [
      [mesmaMediaOutraVariacao, quantoEsfriaPorHora, aDistanciaDaMedia],
      [aMediaMovel, aEnergiaDoCalor, oSorveteEOCalor],
      [oDesvioPadrao, doisDiasSeguidos, doisGrausAMais],
    ],
  },
  {
    nome: 'A amostra do público',
    sobre: 'Amostra, viés, margem de erro, chance e o que um total pode esconder.',
    aprende: 'Dizer o que uma pesquisa permite afirmar e o que ela não permite.',
    casa: 'Ache uma pesquisa em uma notícia. Quantas pessoas responderam, e quem ficou de fora?',
    bncc: ['EM13MAT202', 'EM13MAT102', 'EM13MAT312'],
    niveis: [
      [aAmostraDoPublico, quantosDeCadaGrupo, aPesquisaNaSaida],
      [juntarDuasPesquisas, aMargemDeErro, quemVoltaMais],
      [oSorteioDeDois, asDuplasDaEquipe, oTotalQueEngana],
    ],
  },
]
