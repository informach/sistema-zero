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

/** Uma dívida que recebe o mesmo pagamento todo mês: quantos meses ela dura e quanto se paga ao todo. */
const quitar = (divida: number, pagamento: number, taxa: number) => {
  if (pagamento <= (divida * taxa) / 100 + 1e-9) return { meses: 0, total: 0 }
  let resta = divida,
    meses = 0,
    total = 0
  while (resta > 0.005) {
    resta *= 1 + taxa / 100
    const parte = Math.min(pagamento, resta)
    resta -= parte
    total += parte
    meses++
  }
  return { meses, total }
}
const tempo = (meses: number) => {
  const anos = Math.floor(meses / 12),
    resto = meses % 12
  return (
    anos +
    (anos === 1 ? ' ano' : ' anos') +
    (resto ? ' e ' + resto + (resto === 1 ? ' mês' : ' meses') : '')
  )
}
const meses = (n: number) => n + (n === 1 ? ' mês' : ' meses')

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
  // O décimo terceiro de quem não trabalhou o ano inteiro: um doze avos por mês que conta.
  decimo: {
    ler(_, x, y) {
      const valor = (x * y) / 12
      return [
        'Décimo terceiro · ' + reais(valor),
        reais(x) + ' ÷ 12 × ' + y + ' = ' + reais(valor),
        dinheiro('Salário', x),
        dinheiro('Décimo terceiro', valor),
        [['Por mês que conta', reais(x / 12)]],
      ]
    },
    engano(d, _, y) {
      return y < (d.meses ?? 0)
        ? [
            'Você contou ' + meses(y) + '. Ficou mês de fora.',
            'Conte todos os meses com 15 dias ou mais de trabalho, até dezembro.',
          ]
        : [
            'Você contou ' + meses(y) + '. Entrou mês a mais.',
            'Comece no mês da contratação. Ele só conta com 15 dias ou mais de trabalho.',
          ]
    },
  },
  // A parte da renda que pode virar parcela de consignado.
  margem: {
    ler(d, x, y) {
      const inteira = (x * (d.limite ?? 0)) / 100,
        livre = inteira - (d.outra ?? 0)
      return [
        sobraOuFalta(livre - y),
        porcento(d.limite ?? 0) +
          ' de ' +
          reais(x) +
          ' = ' +
          reais(inteira) +
          (d.outra ? '. Menos ' + reais(d.outra) + ' = ' + reais(livre) : ''),
        dinheiro('Margem livre', livre),
        dinheiro('Nova parcela', y),
        [],
      ]
    },
    engano(d, x, y) {
      const inteira = (x * (d.limite ?? 0)) / 100,
        livre = inteira - (d.outra ?? 0)
      if (y <= livre)
        return [
          'A parcela de ' + reais(y) + ' cabe, e ainda sobra margem.',
          'Aumente a parcela um passo e confira.',
        ]
      return d.outra && y <= inteira
        ? [
            'A parcela de ' + reais(y) + ' não cabe junto com a que já existe.',
            'Tire os ' + reais(d.outra) + ' da parcela antiga antes de escolher a nova.',
          ]
        : [
            'A parcela de ' + reais(y) + ' passa da margem.',
            'Passaram ' + reais(y - livre) + '. Diminua a parcela.',
          ]
    },
  },
  // Os dois modelos da declaração do imposto de renda.
  declaracao: {
    ler(d, x, y) {
      const vinte = x * 0.2,
        simples = Math.min(vinte, d.limite ?? vinte),
        dif = y - simples
      return [
        Math.abs(dif) < 0.005
          ? 'Descontos iguais'
          : (dif > 0 ? 'Completo' : 'Simplificado') + ' · ' + reais(Math.abs(dif)) + ' a mais',
        '20% de ' +
          reais(x) +
          ' = ' +
          reais(vinte) +
          (simples < vinte ? '. O limite é ' + reais(simples) : ''),
        dinheiro('Completo', y),
        dinheiro('Simplificado', simples),
        [],
      ]
    },
    engano(d, x, y) {
      const simples = Math.min(x * 0.2, d.limite ?? x),
        dif = y - simples
      if (dif < -0.005)
        return [
          'Com ' + reais(y) + ' de gastos, o simplificado ainda desconta mais.',
          'Faltam ' + reais(-dif) + ' para empatar. Aumente os gastos.',
        ]
      return dif < 0.005
        ? [
            'Com ' + reais(y) + ', os dois modelos descontam igual.',
            'O completo precisa passar. Aumente os gastos um passo.',
          ]
        : [
            'Com ' + reais(y) + ', o completo já passou do simplificado.',
            'Procure a menor soma que passa. Diminua os gastos um passo.',
          ]
    },
  },
  // Uma dívida com juros todo mês e um pagamento sempre igual.
  quitacao: {
    ler(d, x, y) {
      const juros = (x * (d.taxa ?? 0)) / 100,
        fim = quitar(x, y, d.taxa ?? 0)
      return [
        fim.meses ? 'Acaba em ' + meses(fim.meses) : 'A dívida não acaba',
        'No primeiro mês, são ' + reais(juros) + ' de juros e ' + reais(y) + ' de pagamento.',
        dinheiro('Juros do mês', juros),
        dinheiro('Pagamento', y),
        fim.meses ? [['Total pago', reais(fim.total)]] : [],
      ]
    },
    engano(d, x, y) {
      const juros = (x * (d.taxa ?? 0)) / 100,
        fim = quitar(x, y, d.taxa ?? 0)
      if (!fim.meses)
        return [
          y < juros
            ? 'Com ' + reais(y) + ' por mês, a dívida cresce.'
            : 'Com ' + reais(y) + ' por mês, a dívida fica parada.',
          'Os juros do mês são ' + reais(juros) + '. O pagamento precisa passar disso.',
        ]
      if (d.prazo && fim.meses > d.prazo)
        return [
          'Com ' + reais(y) + ' por mês, a dívida acaba em ' + meses(fim.meses) + '.',
          'O caso pede até ' + meses(d.prazo) + '. Aumente o pagamento.',
        ]
      return [
        'Com ' + reais(y) + ' por mês, dá certo. Um pagamento menor também dá.',
        'Diminua o pagamento um passo e confira.',
      ]
    },
  },
  // Férias e décimo terceiro proporcionais, com contagens de meses diferentes.
  rescisao: {
    ler(d, x, y) {
      const mes = (d.salario ?? 0) / 12,
        ferias = (mes * x * 4) / 3,
        decimo = mes * y
      return [
        'Total · ' + reais(ferias + decimo),
        'Férias com um terço · ' + reais(ferias) + '. Décimo terceiro · ' + reais(decimo),
        dinheiro('Férias com um terço', ferias),
        dinheiro('Décimo terceiro', decimo),
        [['Um doze avos do salário', reais(mes)]],
      ]
    },
    engano(d, x, y) {
      if (x === d.decimo && y === d.ferias)
        return [
          'As duas contagens estão trocadas.',
          'As férias contam desde a contratação. O décimo terceiro conta só este ano.',
        ]
      return x !== d.ferias
        ? [
            'Para as férias, não são ' + meses(x) + '.',
            'Conte os meses completos desde o dia da contratação.',
          ]
        : [
            'Para o décimo terceiro, não são ' + meses(y) + '.',
            'Conte só os meses deste ano com 15 dias ou mais de trabalho.',
          ]
    },
  },
  // A multa por sair do aluguel antes do fim, na proporção do que falta.
  multa: {
    ler(d, x, y) {
      const prazo = d.prazo ?? 1,
        valor = (x * y) / prazo
      return [
        'Multa a pagar · ' + reais(valor),
        reais(x) + ' ÷ ' + prazo + ' × ' + y + ' = ' + reais(valor),
        dinheiro('Multa inteira', x),
        dinheiro('A pagar', valor),
        [['Por mês que falta', reais(x / prazo)]],
      ]
    },
    engano(d, x, y) {
      if (x !== d.multa)
        return [
          'A multa inteira deste contrato não é de ' + reais(x) + '.',
          'Multiplique o aluguel pelo número de aluguéis que o contrato pede.',
        ]
      return y === (d.prazo ?? 0) - (d.faltam ?? 0)
        ? [
            y + ' são os meses que já passaram.',
            'A multa olha os meses que faltam. Tire ' + y + ' de ' + (d.prazo ?? 0) + '.',
          ]
        : ['Não faltam ' + meses(y) + '.', 'Tire os meses que já passaram do prazo do contrato.']
    },
  },
  // Uma reserva que rende todo mês e paga uma retirada todo mês, em dinheiro de hoje.
  retirada: {
    ler(d, x, y) {
      const rende = (x * (d.taxa ?? 0)) / 100,
        fim = quitar(x, y, d.taxa ?? 0)
      return [
        fim.meses ? 'Dura ' + tempo(fim.meses) : 'O dinheiro não acaba',
        'No primeiro mês, rende ' + reais(rende) + ' e saem ' + reais(y) + '.',
        dinheiro('Rende no mês', rende),
        dinheiro('Retirada', y),
        [],
      ]
    },
    engano(d, x, y) {
      const rende = (x * (d.taxa ?? 0)) / 100,
        fim = quitar(x, y, d.taxa ?? 0)
      if (!d.anos)
        return y > rende
          ? [
              'Com ' + reais(y) + ' por mês, sai mais do que rende.',
              'A reserva diminui todo mês. Diminua a retirada.',
            ]
          : [
              'Com ' + reais(y) + ' por mês, a reserva ainda cresce.',
              'Aumente a retirada um passo e confira.',
            ]
      return fim.meses && fim.meses < d.anos * 12
        ? [
            'Com ' + reais(y) + ' por mês, o dinheiro dura ' + tempo(fim.meses) + '.',
            'O caso pede ' + d.anos + ' anos ou mais. Diminua a retirada.',
          ]
        : [
            'Com ' + reais(y) + ' por mês, passa dos ' + d.anos + ' anos.',
            'Uma retirada maior também pode servir. Aumente um passo e confira.',
          ]
    },
  },
  // A aposentadoria do INSS: 60% da média e mais 2 pontos por ano além do tempo mínimo.
  beneficio: {
    ler(d, x, y) {
      const alem = Math.max(0, y - (d.base ?? 0)),
        parte = 60 + 2 * alem
      return [
        'Aposentadoria · ' + reais((x * parte) / 100),
        '60% + ' + alem + ' × 2% = ' + parte + '% da média',
        dinheiro('Média', x),
        dinheiro('Aposentadoria', (x * parte) / 100),
        [['Anos além de ' + (d.base ?? 0), String(alem)]],
      ]
    },
    engano(d, _, y) {
      const parte = 60 + 2 * Math.max(0, y - (d.base ?? 0))
      return parte < (d.alvo ?? 0)
        ? [
            'Com ' + y + ' anos, a aposentadoria é de ' + parte + '% da média.',
            'Cada ano a mais soma 2 pontos. Aumente os anos.',
          ]
        : [
            'Com ' + y + ' anos, a aposentadoria já é de ' + parte + '% da média.',
            'O caso pede menos que isso. Diminua os anos.',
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
