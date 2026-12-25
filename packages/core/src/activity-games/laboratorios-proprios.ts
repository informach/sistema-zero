// As contas próprias dos laboratórios do Visionário e do Realizador (Educação financeira, 25/12/2026).
// Os outros laboratórios usam as calculadoras do Arquiteto, presas aos casos dele. Quando a cena traz
// `visual.conta`, a leitura da mesa e o recado do erro saem daqui, com os números de `visual.dados`.
// `visual.dado` é o controle que o enunciado já informa. O outro é o que a pessoa procura.
// Quem lê: o player (member-shell, `arquiteto-intermediario-calculos.js`) e `arquiteto-retorno.ts`.

type Dados = Readonly<Record<string, number | undefined>>
type Linha = readonly [rotulo: string, valor: number, texto: string]
/** A leitura da mesa: resultado, conta por extenso, as duas barras e as linhas a mais da tabela. */
export type LeituraPropria = readonly [
  resultado: string,
  conta: string,
  a: Linha,
  b: Linha,
  extra: readonly (readonly [string, string])[],
]
type Recado = readonly [engano: string, passo: string]
interface Conta {
  ler(d: Dados, x: number, y: number): LeituraPropria
  engano(d: Dados, x: number, y: number, dado: number): Recado
}

const reais = (x: number) => {
  const centavos = Math.round((x + Math.sign(x) * 1e-9) * 100)
  return (
    'R$ ' +
    (centavos / 100).toLocaleString('pt-BR', {
      minimumFractionDigits: centavos % 100 ? 2 : 0,
      maximumFractionDigits: 2,
    })
  )
}
const numero = (x: number) => x.toLocaleString('pt-BR', { maximumFractionDigits: 2 })
const porcento = (x: number) => numero(Math.round((x + 1e-9) * 100) / 100) + '%'
const dinheiro = (rotulo: string, x: number): Linha => [rotulo, x, reais(x)]
const sobraOuFalta = (x: number) =>
  Math.abs(x) < 0.005 ? 'Valor exato' : (x < 0 ? 'Faltam ' : 'Sobram ') + reais(Math.abs(x))
/** Depósitos iguais no fim de cada mês. */
const depositos = (aporte: number, meses: number, taxa: number) =>
  (aporte * ((1 + taxa / 100) ** meses - 1)) / (taxa / 100)

const CONTAS = {
  // Um depósito igual no fim de cada mês, com juros compostos.
  depositos: {
    ler(d, x, y) {
      const saldo = depositos(x, y, d.taxa ?? 0),
        posto = x * y
      return [
        'Saldo · ' + reais(saldo),
        y + ' depósitos de ' + reais(x) + ' somam ' + reais(posto) + '.',
        dinheiro('Depósitos', posto),
        dinheiro('Saldo', saldo),
        [['Juros', reais(saldo - posto)]],
      ]
    },
    engano(d, x, y) {
      const saldo = depositos(x, y, d.taxa ?? 0),
        juros = saldo - x * y
      if (d.meta)
        return saldo < d.meta
          ? [
              'Com ' + reais(x) + ' por mês, o saldo é ' + reais(saldo) + '.',
              'Faltam ' + reais(d.meta - saldo) + ' para a meta. Aumente o depósito.',
            ]
          : [
              'Com ' + reais(x) + ' por mês, você passa da meta. Um depósito menor também chega.',
              'Diminua o depósito um passo e confira o saldo.',
            ]
      return juros <= (d.juros ?? 0)
        ? [
            'Em ' + y + ' meses, os juros somam ' + reais(juros) + '.',
            'Ainda não passaram de ' + reais(d.juros ?? 0) + '. Aumente os meses.',
          ]
        : [
            'Em ' + y + ' meses, os juros já passaram de ' + reais(d.juros ?? 0) + '.',
            'Procure o primeiro prazo em que isso acontece. Diminua os meses.',
          ]
    },
  },
  // O preço de uma compra medido em horas de trabalho.
  horas: {
    ler(d, x, y) {
      const total = x * y,
        preco = d.preco ?? 0
      return [
        sobraOuFalta(total - preco),
        y + ' horas × ' + reais(x) + ' = ' + reais(total),
        dinheiro('Juntou', total),
        dinheiro('Preço', preco),
        [],
      ]
    },
    engano(d, x, y) {
      const livre = (d.ganho ?? 0) - (d.gasto ?? 0),
        preco = d.preco ?? 0,
        total = x * y
      if (x === d.ganho)
        return [
          'Você usou os ' + reais(x) + ' inteiros. O gasto do trabalho sai desse dinheiro.',
          'Tire ' + reais(d.gasto ?? 0) + ' de cada hora.',
        ]
      if (x !== livre)
        return [
          'Não sobram ' + reais(x) + ' por hora neste caso.',
          'Cada hora paga ' + reais(d.ganho ?? 0) + ' e gasta ' + reais(d.gasto ?? 0) + '.',
        ]
      return total < preco
        ? [
            'Em ' + y + ' horas, sobram ' + reais(total) + '. O preço é ' + reais(preco) + '.',
            'Faltam ' + reais(preco - total) + '. Aumente as horas.',
          ]
        : [
            'Em ' + y + ' horas, sobram ' + reais(total) + '. Isso passa do preço.',
            'Dá para trabalhar menos horas. Diminua um passo e confira.',
          ]
    },
  },
  // Custo fixo mais um valor por quilômetro contra um preço só por quilômetro.
  quilometro: {
    ler(d, x, y) {
      const moto = x + (d.moto ?? 0) * y,
        app = (d.app ?? 0) * y,
        dif = app - moto
      return [
        Math.abs(dif) < 0.005
          ? 'Custos iguais'
          : (dif > 0 ? 'Moto' : 'Aplicativo') + ' · ' + reais(Math.abs(dif)) + ' a menos',
        'Moto · ' + reais(x) + ' + ' + y + ' × ' + reais(d.moto ?? 0) + ' = ' + reais(moto),
        dinheiro('Moto', moto),
        dinheiro('Aplicativo', app),
        [['Por km no aplicativo', reais(d.app ?? 0)]],
      ]
    },
    engano(d, x, y) {
      const moto = x + (d.moto ?? 0) * y,
        app = (d.app ?? 0) * y,
        contas =
          'Com ' +
          y +
          ' quilômetros, a moto custa ' +
          reais(moto) +
          ' e o aplicativo, ' +
          reais(app) +
          '.'
      if (moto > app + 0.005) return [contas, 'A moto ainda custa mais. Aumente os quilômetros.']
      if (!d.menor) return [contas, 'A moto já custa menos. Diminua os quilômetros.']
      return Math.abs(moto - app) < 0.005
        ? [contas, 'Os dois empataram. Aumente os quilômetros um passo.']
        : [contas, 'Pode haver uma distância menor em que a moto já custa menos. Diminua.']
    },
  },
  // Compra em dólar com o imposto sobre o valor em reais.
  dolar: {
    ler(d, x, y) {
      const base = x * y,
        imposto = (base * (d.imposto ?? 0)) / 100,
        verba = d.verba ?? 0
      return [
        sobraOuFalta(verba - base - imposto),
        'US$ ' + y + ' × ' + reais(x) + ' = ' + reais(base),
        dinheiro('Com imposto', base + imposto),
        dinheiro('Dinheiro', verba),
        [['Imposto', reais(imposto)]],
      ]
    },
    engano(d, x, y) {
      const total = x * y * (1 + (d.imposto ?? 0) / 100),
        verba = d.verba ?? 0
      return total > verba
        ? [
            'US$ ' + y + ' custam ' + reais(total) + ' com o imposto. Só há ' + reais(verba) + '.',
            'Passaram ' + reais(total - verba) + '. Diminua o preço em dólares.',
          ]
        : [
            'US$ ' + y + ' cabem no dinheiro. Um preço maior também pode caber.',
            'Ainda sobram ' + reais(verba - total) + '. Aumente o preço um passo e confira.',
          ]
    },
  },
  // Depósitos mensais até uma idade, em dinheiro de hoje (rendimento acima da inflação).
  aposentadoria: {
    ler(d, x, y) {
      const meses = ((d.ate ?? 60) - y) * 12,
        saldo = Math.round(depositos(x, meses, d.taxa ?? 0))
      return [
        'Aos ' + d.ate + ' anos · ' + reais(saldo),
        meses + ' depósitos de ' + reais(x) + ' somam ' + reais(x * meses) + '.',
        dinheiro('Depósitos', x * meses),
        dinheiro('Saldo', saldo),
        [['Meta', reais(d.meta ?? 0)]],
      ]
    },
    engano(d, x, y, dado) {
      const saldo = Math.round(depositos(x, ((d.ate ?? 60) - y) * 12, d.taxa ?? 0)),
        meta = d.meta ?? 0
      if (saldo < meta)
        return [
          'Com ' + reais(x) + ' por mês desde os ' + y + ' anos, o saldo é ' + reais(saldo) + '.',
          'Faltam ' +
            reais(meta - saldo) +
            '. ' +
            (dado === 0 ? 'Comece mais cedo.' : 'Aumente o depósito.'),
        ]
      return dado === 0
        ? [
            'Começando aos ' + y + ' anos, o saldo passa da meta.',
            'Procure a idade mais tarde que ainda chega. Aumente a idade um passo.',
          ]
        : [
            'Com ' + reais(x) + ' por mês, o saldo passa da meta. Um depósito menor também chega.',
            'Diminua o depósito um passo e confira.',
          ]
    },
  },
  // O que um fundo imobiliário paga por cota, comparado com o preço da cota.
  cota: {
    ler(d, x, y) {
      const taxa = (100 * y) / x,
        meta = d.meta ?? 0
      return [
        'Rende ' + porcento(taxa) + ' ao mês',
        reais(y) + ' ÷ ' + reais(x) + ' = ' + porcento(taxa),
        ['Rendimento', taxa, porcento(taxa)],
        ['Procurado', meta, porcento(meta)],
        [],
      ]
    },
    engano(d, x, y, dado) {
      const taxa = (100 * y) / x,
        meta = d.meta ?? 0
      if (taxa < meta - 1e-9)
        return [
          reais(y) + ' sobre ' + reais(x) + ' é ' + porcento(taxa) + ' ao mês.',
          'O caso pede ' +
            porcento(meta) +
            ' ou mais. ' +
            (dado === 0 ? 'Aumente o pagamento por cota.' : 'Diminua o preço da cota.'),
        ]
      return dado === 0
        ? [
            'Com ' + reais(y) + ' por cota, o fundo passa do que o caso pede.',
            'Um pagamento menor pode bastar. Diminua um passo e confira.',
          ]
        : [
            'Com a cota a ' + reais(x) + ', o fundo rende ' + porcento(taxa) + ' ao mês.',
            'Um preço maior ainda pode servir. Aumente um passo e confira.',
          ]
    },
  },
  // Um BDR representa uma parte de uma ação negociada em dólar.
  bdr: {
    ler(d, x, y) {
      const partes = d.partes ?? 1,
        valor = (x * y) / partes
      return [
        'Um BDR · ' + reais(valor),
        'US$ ' + y + ' × ' + reais(x) + ' = ' + reais(x * y) + '. Dividido por ' + partes + '.',
        dinheiro('Um BDR', valor),
        dinheiro('No caso', d.alvo ?? 0),
        [],
      ]
    },
    engano(d, x, y, dado) {
      const valor = (x * y) / (d.partes ?? 1),
        alvo = d.alvo ?? 0
      return [
        'Nesta montagem, um BDR vale ' + reais(valor) + '. No caso, vale ' + reais(alvo) + '.',
        (valor < alvo ? 'Aumente ' : 'Diminua ') +
          (dado === 0 ? 'o preço da ação.' : 'o dólar.') +
          ' O BDR segue os dois.',
      ]
    },
  },
} satisfies Record<string, Conta>

const conta = (nome: string): Conta => {
  const achada = (CONTAS as Record<string, Conta | undefined>)[nome]
  if (!achada) throw Error('Conta de laboratório desconhecida.')
  return achada
}

/** A leitura da mesa do laboratório com conta própria. */
export const lerLaboratorioProprio = (nome: string, dados: Dados, x: number, y: number) =>
  conta(nome).ler(dados, x, y)

/** O engano da montagem, com os números dela, e o próximo passo. */
export const enganoDoLaboratorioProprio = (
  nome: string,
  dados: Dados,
  x: number,
  y: number,
  dado: number,
) => conta(nome).engano(dados, x, y, dado)
