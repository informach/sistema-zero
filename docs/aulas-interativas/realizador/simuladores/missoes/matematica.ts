/** Matemática do Realizador (18 anos ou mais), na casa e na cooperativa: reforma, clima e decisões em grupo. */
import type { Parada } from '../../../../aulas-interativas-tecnico/computador/missao'
import {
  montar,
  tabela,
  temperaturas,
  votacao,
} from '../../../../aulas-interativas-tecnico/computador/moldes'

const virgula = (n: number) => String(Math.round(n * 100) / 100).replace('.', ',')
const milhar = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, '.')
const emOrdem = (lista: number[]) => [...lista].sort((a, b) => a - b)
const medianaDe = (lista: number[]) => emOrdem(lista)[Math.floor(lista.length / 2)] ?? Number.NaN
const mdc = (a: number, b: number): number => (b ? mdc(b, a % b) : a)
const fracao = (a: number, b: number) => `${a / mdc(a, b)}/${b / mdc(a, b)}`

/* ══ 1. Piso e rodapé ══ */

const pisoERodape = montar({
  nome: 'Piso e rodapé',
  fala: 'A sala tem 6 m por 4 m. Calcule o piso e o rodapé antes de comprar.',
  dica: 'O piso cobre o chão. O rodapé acompanha a parede.',
  oque: 'a sala',
  unidade: 'm',
  formato: [6, 4],
  materiais: [
    { nome: 'Piso', medida: 'dentro', preco: 30 },
    { nome: 'Rodapé', medida: 'volta', preco: 12 },
  ],
  perguntas: [
    {
      texto: 'Quanto comprar de rodapé?',
      opcoes: ['20 metros', '24 metros', '10 metros'],
      certa: 0,
      dica: 'O rodapé passa pelas quatro paredes.',
      enganos: {
        '24 metros': 'Esse é o número da área, que serve para o piso.',
        '10 metros': 'Seis mais 4 são só duas paredes. A sala tem quatro.',
      },
      conta: (x) => `${x.volta} metros`,
    },
    {
      texto: 'Quanto custam os dois juntos?',
      opcoes: ['R$ 720', 'R$ 960', 'R$ 1.008'],
      certa: 1,
      dica: 'Cada material usa a própria medida e o próprio preço. Depois, some.',
      enganos: {
        'R$ 720': 'Esse é só o piso.',
        'R$ 1.008': 'Você usou a área para os dois. O rodapé usa o perímetro.',
      },
      conta: (x) => x.area * 30 + x.volta * 12,
    },
  ],
  fim: 'São 24 m² de piso, R$ 720, e 20 m de rodapé, R$ 240. Trocar uma medida pela outra faria você comprar errado as duas coisas.',
})

const aSobraDoPiso = montar({
  nome: 'A sobra do piso',
  fala: 'A cozinha tem 5 m por 4 m. O pedreiro pede 10% a mais, por causa dos cortes. Cada caixa cobre 2 m².',
  dica: 'Primeiro a área. Depois a sobra. As caixas vêm por último.',
  oque: 'a cozinha',
  unidade: 'm',
  formato: [5, 4],
  perguntas: [
    {
      texto: 'Quantos m² comprar, com a sobra?',
      opcoes: ['20 m²', '22 m²', '30 m²'],
      certa: 1,
      dica: 'Dez por cento de 20 é quanto?',
      enganos: {
        '20 m²': 'Essa é a área exata. Falta a parte que se perde nos cortes.',
        '30 m²': 'Você somou 10 m². O pedido é 10% da área.',
      },
      conta: (x) => `${x.area + x.area / 10} m²`,
    },
    {
      texto: 'E quantas caixas?',
      opcoes: ['10 caixas', '11 caixas', '44 caixas'],
      certa: 1,
      dica: 'Divida os metros com a sobra pelo que uma caixa cobre.',
      enganos: {
        '10 caixas': 'Dez caixas cobrem 20 m², sem a sobra.',
        '44 caixas': 'Você multiplicou. Cada caixa cobre 2 m², então são menos caixas que metros.',
      },
      conta: (x) => `${Math.ceil((x.area * 1.1) / 2 - 1e-9)} caixas`,
    },
  ],
  fim: 'Vinte metros viram 22 com a sobra, em 11 caixas. Comprar a conta exata costuma custar uma segunda viagem, e o lote seguinte pode ter outra cor.',
})

const asBarrasDeRodape = montar({
  nome: 'As barras de rodapé',
  fala: 'O quarto tem 7 m por 4 m e duas portas de 1 m. O rodapé vem em barras de 2,5 m. Descubra quantas pedir.',
  dica: 'Na porta não vai rodapé.',
  oque: 'o quarto',
  unidade: 'm',
  formato: [7, 4],
  perguntas: [
    {
      texto: 'Quantos metros de rodapé vão na parede?',
      opcoes: ['20 m', '22 m', '28 m'],
      certa: 0,
      dica: 'Ache o perímetro e tire a largura das duas portas.',
      enganos: {
        '22 m': 'Esse é o perímetro inteiro, com as portas.',
        '28 m': 'Essa é a área do quarto.',
      },
      conta: (x) => `${x.volta - 2} m`,
    },
    {
      texto: 'Quantas barras de 2,5 m?',
      opcoes: ['8', '9', '50'],
      certa: 0,
      dica: 'Quantas vezes 2,5 cabe no que você achou?',
      enganos: {
        '9': 'Nove barras são 22,5 m. Isso inclui as portas.',
        '50': 'Você multiplicou. A pergunta é quantas barras cabem.',
      },
      conta: (x) => String((x.volta - 2) / 2.5),
    },
  ],
  fim: 'O perímetro é 22 m. Sem as duas portas, 20 m, em 8 barras. Medir o que não leva material também faz parte da conta.',
})

const aTintaDaParede = montar({
  nome: 'A tinta da parede',
  fala: 'A parede tem 9 m por 3 m, com uma janela de 3 m². Vão duas demãos, e cada lata rende 40 m². Quantas latas?',
  dica: 'Tire o que não vai ser pintado. Depois, pinte de novo na conta.',
  oque: 'a parede',
  unidade: 'm',
  formato: [9, 3],
  perguntas: [
    {
      texto: 'Quantos m² a tinta precisa cobrir ao todo?',
      opcoes: ['24 m²', '48 m²', '54 m²'],
      certa: 1,
      dica: 'Ache a parede sem a janela e pense nas duas demãos.',
      enganos: {
        '24 m²': 'Essa é uma demão só.',
        '54 m²': 'São duas demãos da parede inteira, com a janela.',
      },
      conta: (x) => `${2 * (x.area - 3)} m²`,
    },
    {
      texto: 'Quantas latas comprar?',
      opcoes: ['1 lata', '2 latas', '3 latas'],
      certa: 1,
      dica: 'Uma lata cobre 40 m². Ela chega até o fim?',
      enganos: {
        '1 lata': 'Uma cobre 40 m². Ainda faltariam 8.',
        '3 latas': 'Duas já cobrem 80 m². A terceira voltaria para a loja.',
      },
      conta: (x) => `${Math.ceil((2 * (x.area - 3)) / 40)} latas`,
    },
  ],
  fim: 'São 24 m² sem a janela e 48 m² em duas demãos. A conta dá 1,2 lata, e ninguém vende 0,2: compre 2 e guarde a sobra para retoques.',
})

const aSalaEmL = montar({
  nome: 'A sala em L',
  fala: 'A sala parece um retângulo de 8 m por 5 m, mas falta um canto de 3 m por 2 m. Monte o retângulo inteiro e calcule a sala.',
  dica: 'Desenhe na cabeça o canto que falta. O que muda na área? E na volta?',
  oque: 'o retângulo',
  unidade: 'm',
  formato: [8, 5],
  perguntas: [
    {
      texto: 'Qual é a área da sala em L?',
      opcoes: ['34 m²', '40 m²', '46 m²'],
      certa: 0,
      dica: 'Tire do retângulo o pedaço que não existe.',
      enganos: {
        '40 m²': 'Esse é o retângulo inteiro, com o canto que falta.',
        '46 m²': 'O canto sai da conta. Você somou.',
      },
      conta: (x) => `${x.area - 3 * 2} m²`,
    },
    {
      texto: 'E o perímetro da sala em L?',
      opcoes: ['16 m', '26 m', '21 m'],
      certa: 1,
      dica: 'O canto tira 3 m e 2 m de parede e põe outras duas do mesmo tamanho.',
      enganos: {
        '16 m': 'Você tirou a volta do canto inteiro. Duas paredes novas entram no lugar.',
        '21 m': 'Saem 5 m de parede, e entram outros 5 m por dentro.',
      },
      conta: (x) => `${x.volta} m`,
    },
  ],
  fim: 'A área cai de 40 para 34 m², e o perímetro continua 26 m. O piso fica mais barato, e o rodapé custa o mesmo.',
})

const osAzulejosDeVinte = montar({
  nome: 'Azulejos de 20 cm',
  fala: 'A parede do tanque tem 4 m por 2 m. O azulejo é um quadrado de 20 cm de lado. Descubra quantos vão.',
  dica: 'As medidas estão em unidades diferentes. Veja quantos azulejos cabem em 1 metro.',
  oque: 'a parede',
  unidade: 'm',
  formato: [4, 2],
  perguntas: [
    {
      texto: 'Quantos azulejos cabem em 1 m²?',
      opcoes: ['5', '20', '25'],
      certa: 2,
      dica: 'Um metro tem 100 cm. Conte uma fileira e depois todas as fileiras.',
      enganos: {
        '5': 'Cinco é uma fileira só. Quantas fileiras cabem em 1 metro de altura?',
        '20': 'Vinte é o lado do azulejo, em centímetros.',
      },
      conta: () => String((100 / 20) ** 2),
    },
    {
      texto: 'E na parede inteira?',
      opcoes: ['40', '160', '200'],
      certa: 2,
      dica: 'Use a área da parede e o que cabe em cada metro quadrado.',
      enganos: {
        '40': 'Você usou uma fileira por metro quadrado. São cinco.',
        '160': 'Oito vezes 20 usa o lado do azulejo, e não a quantidade.',
      },
      conta: (x) => String(x.area * 25),
    },
  ],
  fim: 'Em 1 m² cabem 5 fileiras de 5: 25 azulejos. Na parede de 8 m², 200. Passar tudo para a mesma unidade evita um erro de cem vezes.',
})

const aCaixaDagua = montar({
  nome: 'A caixa-d’água',
  fala: 'A base da caixa tem 3 m por 2 m, e a água chega a 1,5 m de altura. O prédio gasta 450 litros por dia.',
  dica: 'Volume é a base vezes a altura. Um metro cúbico guarda 1.000 litros.',
  oque: 'a base',
  unidade: 'm',
  formato: [3, 2],
  perguntas: [
    {
      texto: 'Quantos litros a caixa guarda?',
      opcoes: ['900 litros', '6.000 litros', '9.000 litros'],
      certa: 2,
      dica: 'Ache os metros cúbicos: 3 × 2 × 1,5. Depois, passe para litros.',
      enganos: {
        '900 litros': 'São 9 metros cúbicos. Cada um tem 1.000 litros, e não 100.',
        '6.000 litros': 'Você usou 1 m de altura. A água chega a 1,5 m.',
      },
      conta: (x) => `${milhar(x.area * 1.5 * 1000)} litros`,
    },
    {
      texto: 'Se a rua ficar sem água, quantos dias ela dura?',
      opcoes: ['2 dias', '20 dias', '45 dias'],
      certa: 1,
      dica: 'Divida o que a caixa guarda pelo gasto de um dia.',
      enganos: {
        '2 dias': 'Dois dias são 900 litros. A caixa guarda dez vezes isso.',
        '45 dias': 'Quarenta e cinco dias pediriam 20.250 litros.',
      },
      conta: (x) => `${(x.area * 1500) / 450} dias`,
    },
  ],
  fim: 'São 9 m³, ou 9.000 litros: 20 dias de água. Se todos gastarem um terço a menos, chega a 30 dias.',
})

const oConcretoDaCalcada = montar({
  nome: 'O concreto da calçada',
  fala: 'A calçada tem 8 m por 2 m, com 10 cm de espessura. O metro cúbico de concreto custa R$ 400. Quanto vai custar?',
  dica: 'Para multiplicar, as três medidas precisam estar em metros.',
  oque: 'a calçada',
  unidade: 'm',
  formato: [8, 2],
  perguntas: [
    {
      texto: 'Quantos metros cúbicos de concreto?',
      opcoes: ['1,6 m³', '16 m³', '160 m³'],
      certa: 0,
      dica: 'Dez centímetros são 0,1 metro.',
      enganos: {
        '16 m³': 'Dezesseis é a área. Seria uma calçada com 1 metro de espessura.',
        '160 m³': 'Você usou 10 metros de espessura. São 10 centímetros.',
      },
      conta: (x) => `${virgula(x.area * 0.1)} m³`,
    },
    {
      texto: 'Quanto custa o concreto?',
      opcoes: ['R$ 640', 'R$ 800', 'R$ 6.400'],
      certa: 0,
      dica: 'Multiplique os metros cúbicos pelo preço de um.',
      enganos: {
        'R$ 800': 'São 2 m³. A calçada pede um pouco menos.',
        'R$ 6.400': 'A vírgula andou uma casa. Confira a espessura em metros.',
      },
      conta: (x) => x.area * 0.1 * 400,
    },
  ],
  fim: 'São 1,6 m³, por R$ 640. Uma vírgula fora do lugar na espessura multiplicaria o preço por dez.',
})

const aRampaDaEntrada = montar({
  nome: 'A rampa da entrada',
  fala: 'A porta fica 0,5 m acima da rua. Para cada metro que sobe, a rampa precisa de 12 m de comprimento. Ela tem 2 m de largura.',
  dica: 'É uma proporção: 1 metro de subida está para 12 de comprimento.',
  oque: 'a rampa',
  unidade: 'm',
  formato: [6, 2],
  largura: [
    'Descubra o comprimento da rampa e ponha no lado deitado.',
    'Um metro de subida pede 12. E meio metro?',
    'Com esse comprimento, a rampa não segue a regra. Meio metro pede a metade de 12.',
  ],
  altura: [
    'Agora ponha a largura da rampa no lado em pé.',
    'A largura está na fala do começo.',
    'A largura da rampa é a que a fala do começo diz.',
  ],
  perguntas: [
    {
      texto: 'De lado, a rampa é um triângulo. Quantos m³ de concreto ela leva?',
      opcoes: ['3 m³', '6 m³', '12 m³'],
      certa: 0,
      dica: 'Um bloco com essa altura teria 6 × 2 × 0,5. A rampa é que parte dele?',
      enganos: {
        '6 m³': 'Esse é o bloco inteiro. A rampa é a metade, cortada em diagonal.',
        '12 m³': 'Doze é a área do chão. Falta a altura.',
      },
      conta: (x) => `${(x.area * 0.5) / 2} m³`,
    },
    {
      texto: 'E se a porta ficasse 0,75 m acima da rua?',
      opcoes: ['A rampa teria 9 m', 'A rampa teria 6,25 m', 'A rampa teria 6 m'],
      certa: 0,
      dica: 'Mantenha a mesma proporção: 12 vezes a altura.',
      enganos: {
        'A rampa teria 6,25 m': 'Você somou a diferença. A rampa cresce multiplicando.',
        'A rampa teria 6 m': 'Com 6 m, ela ficaria inclinada demais para uma cadeira de rodas.',
      },
      conta: () => `A rampa teria ${virgula(0.75 * 12)} m`,
    },
  ],
  fim: 'Meio metro de altura pede 6 m de rampa e 3 m³ de concreto. A proporção de 1 para 12 é o que deixa a subida segura para todo mundo.',
})

/* ══ 2. O clima da semana ══ */

const oClimaDaSemana = temperaturas({
  nome: 'O clima da semana',
  fala: 'A pintura da fachada pede temperatura estável. Escolha o melhor dia da semana.',
  dica: 'Estável é o dia em que a temperatura muda pouco, e não o dia mais frio.',
  dias: [
    ['Segunda', 17, 29],
    ['Terça', 18, 27],
    ['Quarta', 20, 24],
    ['Quinta', 16, 28],
    ['Sexta', 19, 30],
  ],
  abrir: 'Abrir cada dia',
  certo: 2,
  qual: 'Deixe aberto o melhor dia para pintar.',
  engano: 'Nesse dia a temperatura muda bastante. Há um dia mais estável.',
  media: true,
  perguntas: [
    {
      texto: 'Que medida decide o dia da pintura?',
      opcoes: ['A variação', 'A máxima', 'A média'],
      certa: 0,
      dica: 'O pedido fala em temperatura estável.',
      enganos: {
        'A máxima': 'A máxima diz o quanto esquenta. Não diz se o dia muda muito.',
        'A média': 'Terça e quinta têm quase a mesma média de quarta e mudam bem mais.',
      },
    },
    {
      texto: 'Qual é a média de quarta?',
      opcoes: ['4 graus', '22 graus', '44 graus'],
      certa: 1,
      dica: 'Some a mínima e a máxima e divida por 2.',
      enganos: {
        '4 graus': 'Quatro é a variação de quarta.',
        '44 graus': 'Você somou. Falta dividir por 2.',
      },
      conta: (x) => `${(x.min(2) + x.max(2)) / 2} graus`,
    },
  ],
  fim: 'Quarta varia só 4 graus, com média 22. As médias da semana são parecidas: quem escolhe o dia da pintura é a variação.',
})

const asMudasNaGeada = temperaturas({
  nome: 'As mudas na geada',
  fala: 'As mudas da horta sofrem quando a mínima fica abaixo de 2 graus. Veja a semana e planeje em que noites cobrir.',
  dica: 'Olhe só a mínima. Abaixo de zero também é abaixo de 2.',
  dias: [
    ['Segunda', 4, 15],
    ['Terça', 1, 13],
    ['Quarta', -2, 11],
    ['Quinta', 3, 14],
    ['Sexta', 6, 17],
  ],
  abrir: 'Abrir cada noite',
  certo: 2,
  qual: 'Deixe aberta a noite mais fria.',
  engano: 'Há uma noite com a mínima mais baixa. Repare no sinal.',
  perguntas: [
    {
      texto: 'Em quantas noites cobrir as mudas?',
      opcoes: ['1 noite', '2 noites', '3 noites'],
      certa: 1,
      dica: 'Compare a mínima de cada noite com 2 graus.',
      enganos: {
        '1 noite': 'Quarta é a mais fria. Há outra noite abaixo de 2.',
        '3 noites': 'Quinta chega a 3 graus. As mudas aguentam.',
      },
      conta: (x) => `${[0, 1, 2, 3, 4].filter((i) => x.min(i) < 2).length} noites`,
    },
    {
      texto: 'De quanto é a variação de quarta?',
      opcoes: ['9 graus', '11 graus', '13 graus'],
      certa: 2,
      dica: 'Vá da mínima até o zero e do zero até a máxima.',
      enganos: {
        '9 graus': 'Você tirou 2 de 11. A mínima está do outro lado do zero.',
        '11 graus': 'Onze é do zero até a máxima. Falta a parte abaixo do zero.',
      },
      conta: (x) => `${x.variou(2)} graus`,
    },
  ],
  fim: 'Cubra as mudas na terça e na quarta. Na quarta, a temperatura vai de −2 a 11: 13 graus de diferença, porque ela passa pelo zero.',
})

const aSemanaDoVentilador = tabela({
  nome: 'Os dias acima da média',
  fala: 'A mercearia quer saber em que dias o ventilador trabalha mais. Ache a média das máximas e compare cada dia com ela.',
  dica: 'A média divide a semana: alguns dias ficam acima dela, outros, abaixo.',
  titulo: 'A máxima de cada dia',
  colunas: ['Dia', 'Máxima'],
  linhas: [
    ['Segunda', 26],
    ['Terça', 30],
    ['Quarta', 28],
    ['Quinta', 33],
    ['Sexta', 28],
  ],
  comandos: ['media', 'grafico', 'soma'],
  usa: ['grafico', 'media'],
  perguntas: [
    {
      texto: 'Qual é a média das máximas?',
      opcoes: ['28 graus', '29 graus', '145 graus'],
      certa: 1,
      dica: 'O botão Média já fez a conta. Leia embaixo da tabela.',
      enganos: {
        '28 graus': 'Vinte e oito é o valor que mais se repete.',
        '145 graus': 'Essa é a soma dos cinco dias.',
      },
      conta: (x) => `${x.soma() / 5} graus`,
    },
    {
      texto: 'Quantos dias passaram da média?',
      opcoes: ['2 dias', '3 dias', '4 dias'],
      certa: 0,
      dica: 'Compare cada máxima com a média que você achou.',
      enganos: {
        '3 dias': 'Três dias ficaram abaixo dela.',
        '4 dias': 'Os dias de 28 graus ficam abaixo da média.',
      },
      conta: (x) => `${[0, 1, 2, 3, 4].filter((i) => x.celula(i) > x.soma() / 5).length} dias`,
    },
  ],
  fim: 'A média é 29, e só terça e quinta passam dela. A quinta, com 33, puxa a média para cima: por isso três dos cinco dias ficam abaixo.',
})

const oDiaForaDaCurva = tabela({
  nome: 'O dia fora da curva',
  fala: 'Um dia de calor extremo mudou a semana. Descubra que medida ainda descreve um dia comum.',
  dica: 'A média usa todos os valores. A mediana é o do meio, com os valores em ordem.',
  titulo: 'A máxima de cada dia',
  colunas: ['Dia', 'Máxima'],
  linhas: [
    ['Segunda', 24],
    ['Terça', 25],
    ['Quarta', 23],
    ['Quinta', 24],
    ['Sexta', 39],
  ],
  comandos: ['ordem', 'media'],
  usa: ['ordem', 'media'],
  perguntas: [
    {
      texto: 'Qual é a mediana?',
      opcoes: ['23 graus', '24 graus', '27 graus'],
      certa: 1,
      dica: 'Com a tabela em ordem, leia a terceira linha.',
      enganos: {
        '23 graus': 'Vinte e três é o valor do meio da lista fora de ordem.',
        '27 graus': 'Essa é a média.',
      },
      conta: (x) => `${medianaDe([0, 1, 2, 3, 4].map((i) => x.celula(i)))} graus`,
    },
    {
      texto: 'Que medida descreve melhor um dia comum dessa semana?',
      opcoes: ['A mediana', 'A média', 'A máxima'],
      certa: 0,
      dica: 'Em quantos dias a temperatura chegou perto da média?',
      enganos: {
        'A média': 'Nenhum dia chegou perto de 27. A sexta puxou a média.',
        'A máxima': 'Trinta e nove aconteceu em um dia só.',
      },
    },
  ],
  fim: 'A média sobe para 27 por causa de um dia só, e a mediana fica em 24. Quando há um valor muito diferente, olhe as duas.',
})

const oAquecedorDaCreche = temperaturas({
  nome: 'O aquecedor da creche',
  fala: 'O aquecedor da creche liga quando a mínima fica abaixo de 14 graus. Cada grau que falta custa R$ 3 de luz por noite.',
  dica: 'Em cada noite, conte quantos graus faltam para 14.',
  dias: [
    ['Segunda', 10, 18],
    ['Terça', 12, 20],
    ['Quarta', 8, 16],
    ['Quinta', 14, 22],
    ['Sexta', 13, 21],
  ],
  abrir: 'Abrir cada noite',
  certo: 3,
  qual: 'Deixe aberta a noite em que o aquecedor não liga.',
  engano: 'Nessa noite a mínima fica abaixo de 14, e o aquecedor liga.',
  perguntas: [
    {
      texto: 'Quantos graus faltam na semana, somando as noites?',
      opcoes: ['6 graus', '13 graus', '57 graus'],
      certa: 1,
      dica: 'Na segunda faltam 4. Faça o mesmo com as outras e some.',
      enganos: {
        '6 graus': 'Seis é o que falta só na quarta.',
        '57 graus': 'Você somou as mínimas. A conta é do que falta para 14.',
      },
      conta: (x) => `${[0, 1, 2, 3, 4].reduce((t, i) => t + Math.max(0, 14 - x.min(i)), 0)} graus`,
    },
    {
      texto: 'Quanto o aquecedor custa na semana?',
      opcoes: ['R$ 15', 'R$ 39', 'R$ 171'],
      certa: 1,
      dica: 'Cada grau que falta custa R$ 3.',
      enganos: {
        'R$ 15': 'Você cobrou R$ 3 por noite. O preço é por grau.',
        'R$ 171': 'Essa conta usa a soma das mínimas.',
      },
      conta: (x) => 3 * [0, 1, 2, 3, 4].reduce((t, i) => t + Math.max(0, 14 - x.min(i)), 0),
    },
  ],
  fim: 'Faltam 4, 2, 6, 0 e 1 grau: 13 no total, ou R$ 39. A noite mais fria pesa quase a metade. Uma boa cortina ajuda mais nela.',
})

const tresMedidas = tabela({
  nome: 'Três medidas, uma semana',
  fala: 'Média, mediana e moda resumem a mesma lista de jeitos diferentes. Ache as três nas máximas da semana.',
  dica: 'Moda é o valor que mais aparece. Mediana é o do meio. São seis dias: o meio cai entre dois.',
  titulo: 'A máxima de cada dia',
  colunas: ['Dia', 'Máxima'],
  linhas: [
    ['Segunda', 19],
    ['Terça', 21],
    ['Quarta', 19],
    ['Quinta', 26],
    ['Sexta', 19],
    ['Sábado', 22],
  ],
  comandos: ['ordem', 'media', 'grafico'],
  usa: ['ordem', 'media'],
  perguntas: [
    {
      texto: 'Qual é a mediana?',
      opcoes: ['19 graus', '20 graus', '21 graus'],
      certa: 1,
      dica: 'Em ordem, os dois do meio são a terceira e a quarta linha. Ache a média deles.',
      enganos: {
        '19 graus': 'Dezenove é a moda, o que mais aparece.',
        '21 graus': 'Vinte e um é a média da semana.',
      },
      conta: (x) => {
        const v = emOrdem([0, 1, 2, 3, 4, 5].map((i) => x.celula(i)))
        return `${((v[2] ?? 0) + (v[3] ?? 0)) / 2} graus`
      },
    },
    {
      texto: 'Quantos dias ficaram abaixo da média?',
      opcoes: ['2 dias', '3 dias', '5 dias'],
      certa: 1,
      dica: 'A média aparece embaixo da tabela. Conte os valores menores que ela.',
      enganos: {
        '2 dias': 'Dois dias passaram da média.',
        '5 dias': 'A terça ficou igual à média, e quinta e sábado, acima.',
      },
      conta: (x) => `${[0, 1, 2, 3, 4, 5].filter((i) => x.celula(i) < x.soma() / 6).length} dias`,
    },
  ],
  fim: 'Moda 19, mediana 20, média 21. As três estão certas. Quando elas se afastam, a lista tem valores altos puxando a média.',
})

const oMeioDosDados = tabela({
  nome: 'O meio dos dados',
  fala: 'Sete anos de temperatura no dia da festa. Ordene, ache a mediana e os quartis e diga onde fica a metade do meio.',
  dica: 'A mediana corta a lista em duas. O quartil é o meio de cada metade.',
  titulo: 'A máxima no dia da festa',
  colunas: ['Ano', 'Máxima'],
  linhas: [
    ['Ano 1', 21],
    ['Ano 2', 16],
    ['Ano 3', 25],
    ['Ano 4', 19],
    ['Ano 5', 30],
    ['Ano 6', 18],
    ['Ano 7', 22],
  ],
  comandos: ['ordem', 'grafico'],
  usa: ['ordem', 'grafico'],
  perguntas: [
    {
      texto: 'Entre que valores fica a metade do meio?',
      opcoes: ['Entre 16 e 30', 'Entre 18 e 25', 'Entre 19 e 22'],
      certa: 1,
      dica: 'A mediana é 21. Ache o meio dos três de baixo e o meio dos três de cima.',
      enganos: {
        'Entre 16 e 30': 'Essa é a lista inteira, do menor ao maior.',
        'Entre 19 e 22': 'Esses são os vizinhos da mediana. O quartil é o meio de cada metade.',
      },
      conta: (x) => {
        const v = emOrdem([0, 1, 2, 3, 4, 5, 6].map((i) => x.celula(i)))
        return `Entre ${v[1]} e ${v[5]}`
      },
    },
    {
      texto: 'Que roupa sugerir no convite?',
      opcoes: ['Leve, com um casaco à mão', 'Casaco pesado', 'Não dá para dizer nada'],
      certa: 0,
      dica: 'Pense no que costuma acontecer, e não no ano mais frio.',
      enganos: {
        'Casaco pesado': 'O ano de 16 graus foi o mais frio dos sete.',
        'Não dá para dizer nada': 'A metade do meio já mostra o que é mais comum.',
      },
    },
  ],
  fim: 'Os quartis são 18 e 25, com 7 graus entre eles. Essa faixa mostra o comum e não se assusta com o ano de 16 nem com o de 30.',
})

const aChuvaDoFimDeSemana = tabela({
  nome: 'A chuva do fim de semana',
  fala: 'A feira precisa de pelo menos um dia seco. A chance de chuva é de 70% no sábado e 50% no domingo. Um dia não depende do outro.',
  dica: 'Para os dois dias acontecerem juntos, multiplique as chances.',
  titulo: 'A chance de chuva',
  colunas: ['Dia', 'Chance em %'],
  linhas: [
    ['Sábado', 70],
    ['Domingo', 50],
  ],
  comandos: ['grafico', 'soma', 'media'],
  usa: ['grafico'],
  perguntas: [
    {
      texto: 'Qual é a chance de chover nos dois dias?',
      opcoes: ['35%', '60%', '120%'],
      certa: 0,
      dica: 'É a metade dos 70%: o domingo chove em metade das vezes.',
      enganos: {
        '60%': 'Essa é a média das duas chances.',
        '120%': 'Nenhuma chance passa de 100%. Os dois juntos pedem multiplicação.',
      },
      conta: (x) => `${Math.round((x.celula(0) * x.celula(1)) / 100)}%`,
    },
    {
      texto: 'E a de ter pelo menos um dia seco?',
      opcoes: ['15%', '50%', '65%'],
      certa: 2,
      dica: 'Só não há dia seco quando chove nos dois.',
      enganos: {
        '15%': 'Essa é a chance de os dois dias serem secos.',
        '50%': 'Essa é a chance só do domingo. O sábado também pode ser seco.',
      },
      conta: (x) => `${Math.round(100 - (x.celula(0) * x.celula(1)) / 100)}%`,
    },
  ],
  fim: 'Chove nos dois com 35% de chance. Sobram 65% para ter ao menos um dia seco. Contar o que falta para 100% é mais curto que somar os casos.',
})

const aAguaDoTelhado = tabela({
  nome: 'A água do telhado',
  fala: 'O telhado da cooperativa tem 60 m². Cada milímetro de chuva deixa 1 litro em cada metro quadrado. Quanto dá para guardar?',
  dica: 'Some a chuva da semana antes de pensar no telhado.',
  titulo: 'A chuva da semana',
  colunas: ['Dia', 'Milímetros'],
  linhas: [
    ['Segunda', 12],
    ['Terça', 0],
    ['Quarta', 25],
    ['Quinta', 3],
  ],
  comandos: ['soma', 'grafico', 'media'],
  usa: ['soma'],
  perguntas: [
    {
      texto: 'Quantos litros caem no telhado na semana?',
      opcoes: ['40 litros', '600 litros', '2.400 litros'],
      certa: 2,
      dica: 'Cada metro quadrado recebe 1 litro por milímetro. São 60 metros quadrados.',
      enganos: {
        '40 litros': 'Quarenta litros caem em 1 metro quadrado.',
        '600 litros': 'Você usou a média por dia. A pergunta é da semana.',
      },
      conta: (x) => `${milhar(x.soma() * 60)} litros`,
    },
    {
      texto: 'Perde-se 1/5 no caminho. Quanto chega à caixa?',
      opcoes: ['480 litros', '1.920 litros', '2.395 litros'],
      certa: 1,
      dica: 'Se um quinto se perde, quantos quintos chegam?',
      enganos: {
        '480 litros': 'Esse é o quinto que se perde.',
        '2.395 litros': 'Você tirou 5 litros. A perda é uma parte do total.',
      },
      conta: (x) => `${milhar((x.soma() * 60 * 4) / 5)} litros`,
    },
  ],
  fim: 'Quarenta milímetros em 60 m² são 2.400 litros. Descontada a perda, chegam 1.920 à caixa. Milímetro de chuva é outro nome para litro por metro quadrado.',
})

/* ══ 3. A votação da assembleia ══ */

const aVotacaoDaAssembleia = votacao({
  nome: 'A votação da assembleia',
  fala: 'A obra só começa com mais da metade dos 60 votos. Registre os que faltam e leia o resultado.',
  dica: 'Ter mais votos que os outros é diferente de ter mais da metade.',
  opcoes: ['Telhado', 'Pintura', 'Horta'],
  ja: [29, 14, 9],
  votos: [0, 1, 0, 2, 0, 1, 1, 0],
  porcento: true,
  linha: { valor: 30, nome: 'Metade: 30' },
  perguntas: [
    {
      texto: 'O telhado foi aprovado?',
      opcoes: ['Sim, passou de 30', 'Não, faltaram votos'],
      certa: 0,
      dica: 'Compare a barra do telhado com a linha da metade.',
      enganos: {
        'Não, faltaram votos': 'O telhado tem 33 votos. A metade de 60 é 30.',
      },
      conta: (x) => (x.votos(0) > x.todos / 2 ? `Sim, passou de ${x.todos / 2}` : ''),
    },
    {
      texto: 'Que parte dos votos ele teve?',
      opcoes: ['33%', '50%', '55%'],
      certa: 2,
      dica: 'Toque em Ver em porcentagem e leia a barra do telhado.',
      enganos: {
        '33%': 'Trinta e três é o número de votos, de um total de 60.',
        '50%': 'Cinquenta por cento é a linha da metade. O telhado passou dela.',
      },
      conta: (x) => `${(100 * x.votos(0)) / x.todos}%`,
    },
  ],
  fim: 'O telhado teve 33 dos 60 votos: 55%, mais da metade. Se tivesse 29, ainda venceria a pintura e a horta, mas a obra não começaria.',
})

const doisTercos = votacao({
  nome: 'Dois terços',
  fala: 'Mudar o estatuto exige dois terços dos 45 votos, contando os brancos. Registre o fim da votação e veja se passa.',
  dica: 'Divida os 45 em três partes iguais. Quantas partes o “sim” precisa ter?',
  opcoes: ['Sim', 'Não', 'Branco'],
  ja: [24, 10, 3],
  votos: [0, 2, 0, 1, 0, 1, 2, 0],
  perguntas: [
    {
      texto: 'Quantos votos “sim” a mudança precisava ter?',
      opcoes: ['15', '23', '30'],
      certa: 2,
      dica: 'Um terço de 45 é 15.',
      enganos: {
        '15': 'Quinze é um terço só.',
        '23': 'Vinte e três é mais da metade. O estatuto pede dois terços.',
      },
      conta: (x) => String((x.todos * 2) / 3),
    },
    {
      texto: 'A mudança passou?',
      opcoes: ['Não, faltaram 2 votos', 'Sim, o “sim” venceu', 'Sim, sem os brancos'],
      certa: 0,
      dica: 'Conte os votos “sim” e compare com o que era preciso.',
      enganos: {
        'Sim, o “sim” venceu':
          'Ele teve mais votos que o “não”. A regra pede dois terços do total.',
        'Sim, sem os brancos': 'A regra conta os brancos. São 45 votos.',
      },
      conta: (x) => `Não, faltaram ${(x.todos * 2) / 3 - x.votos(0)} votos`,
    },
  ],
  fim: 'O “sim” teve 28 votos, e a regra pedia 30. Ele venceu e não bastou. Mudanças grandes pedem mais gente de acordo.',
})

const quantosVieram = votacao({
  nome: 'Quantos vieram?',
  fala: 'A cooperativa tem 80 pessoas. A votação só vale se vier pelo menos a metade. Registre os votos e confira antes de anunciar.',
  dica: 'Antes de ver quem venceu, conte quantas pessoas votaram.',
  opcoes: ['A favor', 'Contra'],
  ja: [20, 10],
  votos: [0, 1, 0, 0, 1, 0],
  porcento: true,
  perguntas: [
    {
      texto: 'O que anunciar?',
      opcoes: ['A votação não vale, faltaram 4 pessoas', 'Aprovado, com dois terços', 'Rejeitado'],
      certa: 0,
      dica: 'Some as duas barras e compare com a metade de 80.',
      enganos: {
        'Aprovado, com dois terços': 'Dois terços de quem veio. Mas veio menos da metade.',
        Rejeitado: 'O “a favor” venceu entre quem veio. O problema é outro.',
      },
      conta: (x) => `A votação não vale, faltaram ${80 / 2 - x.todos} pessoas`,
    },
    {
      texto: 'Quem votou a favor é que parte das 80 pessoas?',
      opcoes: ['30%', '67%', '24%'],
      certa: 0,
      dica: 'Divida os votos a favor pelo total da cooperativa, e não por quem veio.',
      enganos: {
        '67%': 'Essa é a parte entre as 36 que vieram.',
        '24%': 'Vinte e quatro é o número de votos.',
      },
      conta: (x) => `${(100 * x.votos(0)) / 80}%`,
    },
  ],
  fim: 'Vieram 36, e era preciso ter 40. Os 24 a favor são 67% de quem veio e só 30% de todos. A porcentagem muda conforme o total que você usa.',
})

const porBlocoOuPorCasa = tabela({
  nome: 'Por bloco ou por casa?',
  fala: 'Três blocos votaram sobre o portão. Contando um voto por bloco ou um por apartamento, o resultado muda. Descubra por quê.',
  dica: 'Veja quantos apartamentos cada bloco tem.',
  titulo: 'O portão novo',
  colunas: ['Bloco', 'Sim', 'Não'],
  linhas: [
    ['Norte', 4, 20],
    ['Sul', 12, 4],
    ['Leste', 8, 2],
  ],
  comandos: ['soma', 'grafico'],
  usa: ['grafico', 'soma'],
  perguntas: [
    {
      texto: 'Por apartamento, quantos por cento disseram sim?',
      opcoes: ['24%', '48%', '67%'],
      certa: 1,
      dica: 'Some os “sim” dos três blocos e divida pelo total de apartamentos.',
      enganos: {
        '24%': 'Vinte e quatro é o número de “sim”. São 50 apartamentos.',
        '67%': 'Dois de três blocos disseram sim. A pergunta é por apartamento.',
      },
      conta: (x) => `${(100 * x.soma()) / (x.soma() + x.soma(1))}%`,
    },
    {
      texto: 'Por que os dois jeitos discordam?',
      opcoes: [
        'Norte tem quase a metade dos apartamentos',
        'Alguém contou errado',
        'Leste votou duas vezes',
      ],
      certa: 0,
      dica: 'Quantos apartamentos há em cada bloco?',
      enganos: {
        'Alguém contou errado': 'As duas contas estão certas. A regra é que é diferente.',
        'Leste votou duas vezes': 'Leste tem 10 apartamentos e 10 votos.',
      },
    },
  ],
  fim: 'Por bloco, o portão passa: 2 a 1. Por apartamento, não: 24 de 50, 48%. A regra da contagem precisa ser combinada antes do voto.',
})

const quantasChapas = tabela({
  nome: 'Quantas chapas?',
  fala: 'Cinco pessoas se ofereceram. A mesma pessoa não pode ter dois cargos. Escreva quantas opções restam para cada um.',
  dica: 'Depois que alguém vira presidente, essa pessoa sai da lista do cargo seguinte.',
  titulo: 'As opções de cada cargo',
  colunas: ['Cargo', 'Quem ainda pode'],
  linhas: [
    ['Presidência', 5],
    ['Tesouraria', 4],
    ['Secretaria', 3],
  ],
  preencher: true,
  comandos: ['soma', 'grafico'],
  usa: ['grafico'],
  perguntas: [
    {
      texto: 'De quantos jeitos dá para montar a chapa?',
      opcoes: ['12', '60', '125'],
      certa: 1,
      dica: 'Para cada presidente, há 4 opções de tesouraria. Continue multiplicando.',
      enganos: {
        '12': 'Você somou as opções. Cada escolha multiplica a seguinte.',
        '125': 'Isso deixaria a mesma pessoa em mais de um cargo.',
      },
      conta: (x) => String(x.celula(0) * x.celula(1) * x.celula(2)),
    },
    {
      texto: 'E uma comissão de 3 pessoas, sem cargos?',
      opcoes: ['10', '20', '60'],
      certa: 0,
      dica: 'Sem cargo, trocar a ordem das mesmas 3 pessoas dá a mesma comissão. São 6 ordens.',
      enganos: {
        '20': 'Você dividiu por 3. Três pessoas podem trocar de lugar de 6 jeitos.',
        '60': 'Sessenta conta a mesma comissão várias vezes.',
      },
      conta: (x) => String((x.celula(0) * x.celula(1) * x.celula(2)) / 6),
    },
  ],
  fim: 'Com cargos, a ordem importa: 5 × 4 × 3 = 60. Sem cargos, cada grupo aparecia 6 vezes: restam 10. Pergunte sempre se trocar a ordem muda algo.',
})

const quemQuerOsDois = tabela({
  nome: 'Quem quer os dois?',
  fala: 'Numa pesquisa com 50 pessoas, 30 querem a horta e 26 querem o parque. Doze querem os dois. Quantas não querem nenhum?',
  dica: 'Quem quer os dois foi contado duas vezes: na horta e no parque.',
  titulo: 'O terreno da esquina',
  colunas: ['Resposta', 'Pessoas'],
  linhas: [
    ['Horta', 30],
    ['Parque', 26],
    ['Os dois', 12],
  ],
  comandos: ['grafico', 'soma'],
  usa: ['grafico'],
  perguntas: [
    {
      texto: 'Quantas pessoas querem pelo menos um dos dois?',
      opcoes: ['44', '56', '68'],
      certa: 0,
      dica: 'Some horta e parque. Depois, tire quem entrou duas vezes.',
      enganos: {
        '56': 'Foram ouvidas 50 pessoas. Alguém entrou duas vezes na conta.',
        '68': 'Você somou as três linhas. Os dois já estão nas outras.',
      },
      conta: (x) => String(x.celula(0) + x.celula(1) - x.celula(2)),
    },
    {
      texto: 'E quantas só querem a horta?',
      opcoes: ['14', '18', '30'],
      certa: 1,
      dica: 'Dos 30 da horta, alguns também querem o parque.',
      enganos: {
        '14': 'Catorze só querem o parque.',
        '30': 'Trinta inclui quem quer os dois.',
      },
      conta: (x) => String(x.celula(0) - x.celula(2)),
    },
  ],
  fim: 'São 18 só da horta, 14 só do parque e 12 dos dois: 44. As outras 6 não querem nenhum. Desenhar dois círculos que se cruzam ajuda.',
})

const oSorteioDaComissao = tabela({
  nome: 'O sorteio da comissão',
  fala: 'Vão sortear 2 pessoas entre 12: 8 do bloco A e 4 do bloco B. Descubra a chance de as duas saírem do bloco B.',
  dica: 'Depois do primeiro sorteio, há uma pessoa a menos na urna.',
  titulo: 'Os nomes na urna',
  colunas: ['Bloco', 'Pessoas'],
  linhas: [
    ['Bloco A', 8],
    ['Bloco B', 4],
  ],
  comandos: ['soma', 'grafico'],
  usa: ['soma'],
  perguntas: [
    {
      texto: 'Qual é a chance de as duas serem do bloco B?',
      opcoes: ['1/3', '1/9', '1/11'],
      certa: 2,
      dica: 'Na primeira, 4 em 12. Na segunda, restam 3 do bloco B em 11 nomes.',
      enganos: {
        '1/3': 'Um terço é a chance da primeira pessoa.',
        '1/9': 'Essa conta devolve o primeiro nome à urna. Aqui ele fica fora.',
      },
      conta: (x) => {
        const b = x.celula(1)
        const n = x.soma()
        return fracao(b * (b - 1), n * (n - 1))
      },
    },
    {
      texto: 'O sorteio foi justo com o bloco B?',
      opcoes: [
        'Sim, cada nome teve a mesma chance',
        'Não, B quase nunca sai',
        'Não, A tem mais nomes',
      ],
      certa: 0,
      dica: 'Pense na chance de cada pessoa, e não na de cada bloco.',
      enganos: {
        'Não, B quase nunca sai': 'As duas de B juntas é raro. Cada pessoa tem a mesma chance.',
        'Não, A tem mais nomes': 'A tem mais nomes porque tem mais gente.',
      },
    },
  ],
  fim: 'A chance é 4/12 × 3/11 = 1/11. Cada pessoa entrou com a mesma chance. Se a regra fosse um nome por bloco, o sorteio teria de ser outro.',
})

const perguntaAoContrario = tabela({
  nome: 'A pergunta ao contrário',
  fala: 'Das 50 pessoas, algumas têm carro. Compare duas perguntas parecidas sobre a vaga de garagem.',
  dica: 'O “entre quem” diz qual é o total da conta.',
  titulo: 'Quer pagar pela garagem?',
  colunas: ['Pessoa', 'Sim', 'Não'],
  linhas: [
    ['Com carro', 24, 6],
    ['Sem carro', 8, 12],
  ],
  comandos: ['soma', 'grafico'],
  usa: ['soma'],
  perguntas: [
    {
      texto: 'Entre quem tem carro, quantos por cento disseram sim?',
      opcoes: ['48%', '75%', '80%'],
      certa: 2,
      dica: 'Olhe só a primeira linha. Ela é o total.',
      enganos: {
        '48%': 'Você dividiu pelas 50 pessoas. O total aqui é quem tem carro.',
        '75%': 'Essa é a resposta da outra pergunta, sobre quem disse sim.',
      },
      conta: (x) => `${(100 * x.celula(0)) / (x.celula(0) + x.celula(0, 1))}%`,
    },
    {
      texto: 'Entre quem disse sim, quantos por cento têm carro?',
      opcoes: ['60%', '75%', '80%'],
      certa: 1,
      dica: 'Agora olhe só a coluna do sim.',
      enganos: {
        '60%': 'Sessenta por cento das 50 pessoas têm carro. Olhe só quem disse sim.',
        '80%': 'Você usou a linha. Agora o total é a coluna.',
      },
      conta: (x) => `${(100 * x.celula(0)) / x.soma()}%`,
    },
  ],
  fim: 'São 24 em 30, 80%, e 24 em 32, 75%. O mesmo 24 sobre totais diferentes. Notícias trocam uma pergunta pela outra o tempo todo.',
})

const asDuasChaves = tabela({
  nome: 'As duas chaves',
  fala: 'Duas pessoas têm a chave do salão. Uma vem em 80% das reuniões, a outra, em 90%. Uma não depende da outra.',
  dica: 'O salão só fica fechado quando as duas faltam.',
  titulo: 'A presença de quem tem a chave',
  colunas: ['Pessoa', 'Presença em %'],
  linhas: [
    ['Débora', 80],
    ['André', 90],
  ],
  comandos: ['grafico', 'media'],
  usa: ['grafico'],
  perguntas: [
    {
      texto: 'Qual é a chance de o salão abrir?',
      opcoes: ['72%', '85%', '98%'],
      certa: 2,
      dica: 'Uma falta em 20% e a outra em 10%. Ache a chance de faltarem juntas.',
      enganos: {
        '72%': 'Essa é a chance de as duas virem. Basta uma.',
        '85%': 'Essa é a média das presenças. Com duas chaves, a chance sobe.',
      },
      conta: (x) => `${100 - ((100 - x.celula(0)) * (100 - x.celula(1))) / 100}%`,
    },
    {
      texto: 'Em 50 reuniões, em quantas o salão ficaria fechado?',
      opcoes: ['1', '5', '15'],
      certa: 0,
      dica: 'Ache 2% de 50.',
      enganos: {
        '5': 'Cinco são as faltas de André. A outra pessoa abriria quase sempre.',
        '15': 'Você somou as faltas das duas. O salão só fecha quando elas faltam juntas.',
      },
      conta: (x) => String((50 * (100 - x.celula(0)) * (100 - x.celula(1))) / 10000),
    },
  ],
  fim: 'As duas faltam juntas em 2% das vezes, e o salão abre em 98%. Só com a chave de Débora, ele ficaria fechado em uma reunião a cada cinco.',
})

export const MATEMATICA: [Parada, Parada, Parada] = [
  {
    nome: 'Piso e rodapé',
    sobre: 'Reforma, compra de material, volume e escala da casa e do galpão.',
    aprende: 'Escolher entre perímetro, área e volume e comprar a quantidade certa.',
    casa: 'Meça um cômodo e calcule o piso e o rodapé dele. Lembre das portas.',
    bncc: ['EM13MAT201', 'EM13MAT307', 'EM13MAT309'],
    niveis: [
      [pisoERodape, aSobraDoPiso, asBarrasDeRodape],
      [aTintaDaParede, aSalaEmL, osAzulejosDeVinte],
      [aCaixaDagua, oConcretoDaCalcada, aRampaDaEntrada],
    ],
  },
  {
    nome: 'O clima da semana',
    sobre: 'Variação, média, mediana, moda, quartis e chance de chuva.',
    aprende: 'Escolher a medida que responde à pergunta e decidir com ela.',
    casa: 'Veja a previsão dos próximos dias. Qual varia menos? O que você faria nele?',
    bncc: ['EM13MAT316', 'EM13MAT316', 'EM13MAT407'],
    niveis: [
      [oClimaDaSemana, asMudasNaGeada, aSemanaDoVentilador],
      [oDiaForaDaCurva, oAquecedorDaCreche, tresMedidas],
      [oMeioDosDados, aChuvaDoFimDeSemana, aAguaDoTelhado],
    ],
  },
  {
    nome: 'A votação da assembleia',
    sobre: 'Maioria, quórum, contagem, sorteio e chance em decisões de grupo.',
    aprende: 'Ler um resultado pela regra combinada e dizer sobre que total ele fala.',
    casa: 'Na próxima votação do seu grupo, pergunte antes: metade de quem?',
    bncc: ['EM13MAT406', 'EM13MAT310', 'EM13MAT312'],
    niveis: [
      [aVotacaoDaAssembleia, doisTercos, quantosVieram],
      [porBlocoOuPorCasa, quantasChapas, quemQuerOsDois],
      [oSorteioDaComissao, perguntaAoContrario, asDuasChaves],
    ],
  },
]
