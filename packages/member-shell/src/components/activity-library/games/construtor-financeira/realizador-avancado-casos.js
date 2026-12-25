// A investigação do relatório (3ª estrela) do avançado do Realizador, com os casos próprios de adulto da revisão
// de 22/12/2026 (docs/aulas-interativas/realizador/educacao-financeira/producao-flat2d/jogos_casos_avancado*.ts).
// Antes, o Realizador usava os testes do Arquiteto (arquiteto-avancado-calculos.js), com os números do caso
// do Arquiteto, que não batiam com o relatório (no jogo 4 nem com o caso de antes, de R$ 1.540).
// No Realizador a investigação não é avaliada pelo índice: o gabarito guarda `investigation: 3` (as duas
// condições registradas, uma máscara). A meta só decide, no player, se a mudança registrada responde à
// pergunta (`goalsVA` de visionario-avancado.js); o teste do member-shell confere que ela está nos valores e
// que o resultado na meta é a alternativa certa da justificativa.
// Só o Realizador lê este arquivo: o Arquiteto e o Visionário continuam com os testes deles.
// Formato do teste: [rótulo, valores, índice inicial, formato, rótulo do resultado, resultado(valor), nota].
import { experiments as experimentosDoArquiteto } from './arquiteto-avancado-calculos'
import {
  mil as milNaEscala,
  num,
  pct,
  M as reaisNaEscala,
} from './arquiteto-intermediario-calculos'
import { comEscala } from './escala-do-dinheiro'

// Os valores daqui são os do próprio caso: nunca passam pela escala do laboratório.
const M = (x) => comEscala(1, () => reaisNaEscala(x))
const mil = (x) => comEscala(1, () => milNaEscala(x))

const passos = (count, step = 1, from = 0) =>
  Array.from({ length: count }, (_, i) => from + i * step)

const PROPRIOS = {
  1: [
    'Notas de R$ 20',
    [8, 9, 10, 11, 12, 13],
    2,
    num,
    'Diferença ao receber R$ 200',
    (x) => M(200 - x * 20),
    'R$ 200 recebidos menos o valor das notas entregues.',
  ],
  3: [
    'Apoios necessários',
    [0, 1],
    0,
    num,
    'Economia do kit',
    (x) => M(640 + x * 85 - 700),
    'Compare o kit de R$ 700 com a cadeira de R$ 640 e só os apoios necessários. Valor negativo indica gasto extra.',
  ],
  4: [
    'Entrada extra',
    [0, 15, 30, 45, 60],
    0,
    M,
    'Saldo final',
    (x) => M(3260 + x - 1840 - 1450),
    'Saldo da conta mais o extra, menos os compromissos e a geladeira.',
  ],
  5: [
    'Galões necessários',
    [1, 2],
    0,
    num,
    'Economia com a promoção',
    (x) => M(120 * x - 228),
    'Preço dos galões avulsos menos R$ 228. Valor negativo indica gasto extra.',
  ],
  6: [
    'Aporte por rodada',
    [300, 330, 345, 360, 375, 400],
    0,
    M,
    'Após quatro aportes',
    (x) => M(500 + 4 * x),
    'Some R$ 500 a quatro aportes iguais. Busque o mínimo para R$ 1.940.',
  ],
  7: [
    'Porcentagem de B',
    [5, 10, 15, 20, 30, 40],
    5,
    pct,
    'Adesões em B',
    (x) => num((320 * x) / 100),
    'A loja A teve 32 adesões. A loja B tem 320 funcionários.',
  ],
  8: [
    'Promoção',
    [0, 10, 15, 20, 25, 30],
    5,
    pct,
    'Preço após a promoção',
    (x) => M(1950 * (1 - x / 100)),
    'A alta leva a passagem a R$ 1.950. A promoção atua sobre essa nova base.',
  ],
  9: [
    'Meses',
    [3, 4, 5, 6, 7, 8],
    2,
    num,
    'Juros simples, dívida',
    (x) => M(1500 + 30 * x),
    'A dívida de R$ 1.500 soma R$ 30 por mês.',
  ],
  10: [
    'Meses',
    [0, 1, 2, 3, 4, 5],
    3,
    num,
    'Juros compostos, dívida',
    (x) => M(2500 * 1.08 ** x),
    'A cada mês, a dívida anterior é multiplicada por 1,08.',
  ],
  11: [
    'Entrada hoje',
    [0, 50, 100, 150, 200, 250, 300],
    0,
    M,
    'Após pagamento e reserva',
    (x) => M(2100 + x - 1000 - 1200),
    'Dos R$ 2.100 mais a entrada, retire a compra à vista e o aluguel.',
  ],
  12: [
    'Inflação',
    [0, 3, 5, 7, 9, 12],
    1,
    pct,
    'Ganho real',
    (x) => pct(100 * (107 / (100 + x) - 1)),
    'Divida R$ 107 pelo novo preço de uma cesta de R$ 100. Compare a razão com 1.',
  ],
  14: [
    'Mudança das viagens',
    [-30, -20, -10, 0, 10, 20],
    3,
    pct,
    'Faturamento',
    (x) => M(4600 * (1 + x / 100)),
    'O faturamento de R$ 4.000 já subiu 15% pelo preço. Aplique a variação das viagens.',
  ],
  18: [
    'CDI',
    [0, 6, 9, 10.5, 12, 14],
    4,
    pct,
    'Taxa neste cenário',
    (x) => pct(x * 0.92),
    'Neste modelo de um período, 92% do CDI equivale a 0,92 vez a taxa.',
  ],
  22: [
    'Segundo crédito',
    [0, 30, 50, 80, 110, 150],
    4,
    mil,
    'Dentro do limite',
    (x) => mil(Math.min(250, 170 + x)),
    'Mesmo titular e grupo. Some ao crédito de R$ 170 mil e limite a R$ 250 mil.',
  ],
  23: [
    'Venda',
    [1000, 1050, 1090, 1116, 1150, 1200],
    5,
    M,
    'Resultado total',
    (x) => M(x + 84 - 1200),
    'Some os R$ 84 de dividendos ao preço de venda e retire o custo de R$ 1.200.',
  ],
  25: [
    'Tarifa adicional',
    [0, 50, 100, 150, 200, 250],
    0,
    M,
    'Ganho real',
    (x) => pct(((4400 - x) / 4200 - 1) * 100),
    'A tarifa reduz o saldo de R$ 4.400. A cesta custa R$ 4.200.',
  ],
  26: [
    'Pagamento em dois meses',
    [1200, 1224, 1248, 1248.48, 1272],
    0,
    M,
    'Diferença na data futura',
    (x) => M(x - 1248.48),
    'Hoje são R$ 1.200. Leve esse valor dois meses adiante, a 2% ao mês, e compare na mesma data.',
  ],
  30: [
    'CDI suposto',
    [0, 6, 8, 10, 12, 14],
    4,
    pct,
    'Ganho bruto simulado',
    (x) => M((3000 * x * 0.95) / 100),
    'Capital de R$ 3.000 vezes 95% da taxa do cenário.',
  ],
  31: [
    'Depósito',
    [0, 300, 400, 420, 440, 460],
    2,
    M,
    'Rendimento',
    (x) => M(2940 - 2500 - x),
    'Diferença entre os saldos de R$ 2.940 e R$ 2.500 menos o dinheiro novo.',
  ],
  37: [
    'Agrupamento',
    [1, 2],
    0,
    (x) => (x === 1 ? 'Um grupo' : 'Dois grupos'),
    'Dentro dos limites',
    (x) => mil(x === 1 ? 250 : 280),
    'Dois saldos de R$ 140 mil. Cada grupo independente admite até R$ 250 mil nas condições informadas.',
  ],
  41: [
    'Meses',
    passos(13),
    1,
    num,
    'Taxa acumulada',
    (x) => pct(100 * (1.015 ** x - 1)),
    'O fator mensal 1,015 se repete. Arredonde só no fim.',
  ],
  42: [
    'Já pago em quatro anos',
    [500, 600, 650, 700, 790, 820, 900, 1000],
    5,
    mil,
    'Pagamento possível',
    (x) => mil(Math.min(250, 1000 - x)),
    'Use o menor valor entre R$ 250 mil e a margem global restante.',
  ],
  43: [
    'Meses',
    [6, 8, 9, 10, 12, 15],
    4,
    num,
    'Aporte mínimo',
    (x) => M(Math.ceil(288000 / x) / 100),
    'Divida os R$ 2.880 que faltam pelos meses. Se preciso, arredonde para cima no centavo.',
  ],
  44: [
    'Meses',
    passos(11),
    10,
    num,
    'Compostos menos simples',
    (x) => M(4000 * (1.008 ** x - 1 - 0.008 * x)),
    'Compare R$ 4.000 nos dois regimes à taxa de 0,8% ao mês.',
  ],
  45: [
    'Peso do aluguel',
    passos(21, 5),
    7,
    pct,
    'Variação da cesta',
    (x) => pct(x * 0.12 - (100 - x) * 0.04),
    'O aluguel sobe 12% e o mercado cai 4%. O peso do mercado é o que falta para 100%.',
  ],
  46: [
    'Mês de liberação',
    [6, 7, 8, 9, 10, 11, 12],
    1,
    num,
    'Disponibilidade',
    (x) => (x <= 10 ? 'A tempo' : 'Depois do prazo'),
    'O dinheiro precisa estar liberado até o mês 10.',
  ],
  47: [
    'Frete de B',
    [12, 16, 20, 22, 24, 28, 32],
    2,
    M,
    'Pedido B',
    (x) => M(180 + x),
    'B precisa de quatro pacotes a R$ 45 e um frete. A custa R$ 202.',
  ],
  48: [
    'Segunda queda',
    [0, 5, 10, 15, 20, 25],
    2,
    pct,
    'Retorno acumulado',
    (x) => pct(100 * (1.25 * (1 - x / 100) - 1)),
    'Aplique a queda depois da alta de 25%. Subtraia 1 do fator acumulado.',
  ],
}

/** Os testes do avançado do Realizador: os próprios e, nos jogos sem caso de laboratório, os de antes. */
export const EXPERIMENTOS_RA = { ...experimentosDoArquiteto, ...PROPRIOS }

/** O valor que responde à pergunta do relatório de cada jogo (a meta da investigação). */
export const METAS_RA = {
  1: 11,
  3: 1,
  4: 45,
  5: 2,
  6: 360,
  7: 10,
  8: 20,
  9: 6,
  10: 2,
  11: 250,
  12: 7,
  14: -20,
  18: 9,
  22: 50,
  23: 1090,
  25: 200,
  26: 1248.48,
  30: 10,
  31: 300,
  37: 2,
  41: 12,
  42: 790,
  43: 9,
  44: 2,
  45: 65,
  46: 12,
  47: 28,
  48: 25,
}

/** As fontes do "Investigar o caso" que só o Realizador tem: [documento que não responde, documento que
 *  responde, explicação do primeiro]. As outras são as do Visionário (visionario-avancado-pratica.json). */
export const FONTES_RA = {
  // Os mesmos de antes: o Visionário trocou estes quatro jogos em 25/12/2026.
  13: [
    'Anúncio da taxa',
    'Demonstrativo do custo total',
    'A taxa anunciada deixa de fora possíveis tarifas, seguros e impostos.',
  ],
  33: [
    'Valor total do depósito',
    'Composição da parcela',
    'O depósito reúne capital devolvido e rendimento. É preciso separá-los.',
  ],
  38: [
    'Projeção de distribuição',
    'Comprovante de crédito',
    'Uma projeção pode orientar o plano. Ela não comprova a entrada no caixa.',
  ],
  39: [
    'Cotação de outro BDR',
    'Emissor e ativo representado',
    'Empresas diferentes têm exposições diferentes. Qual delas perdeu receita?',
  ],
  28: [
    'Foto de quem já recebeu',
    'Conta de quem entra e de quem sai',
    'Quem entrou cedo pode ter recebido. A foto não mostra quem perdeu nem de onde veio o dinheiro.',
  ],
}
