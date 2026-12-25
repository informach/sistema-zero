import enganosDoArquiteto from './arquiteto-enganos.json'
import {
  arquitetoScene,
  type FinanceAnswer,
  type FinanceConfig,
  type FinanceMove,
} from './arquiteto-financas'
import { enganoDoLaboratorioProprio } from './laboratorios-proprios'
import enganosDoRealizador from './realizador-enganos.json'
import { escalaDoLaboratorioDoRealizador, nivelDoRealizador } from './realizador-laboratorios'
import enganosDoVisionario from './visionario-enganos.json'
import { escalaDoLaboratorio, nivelDoVisionario, reaisNaEscala } from './visionario-laboratorios'

// O retorno do erro, em duas linhas (25/12/2026). A primeira é só o engano, com os números da mesa. A
// segunda é o próximo passo da conta. A tela mostra a primeira no primeiro erro e as duas do segundo em
// diante, para a mesma frase não voltar.
type Retorno = readonly [engano: string, passo: string]

export function orientarArquiteto(c: FinanceConfig, p: FinanceMove, s: FinanceAnswer) {
  const scene = arquitetoScene(c)
  if (scene.kind !== 'lab') return retornoDasFichas(c, p, s).join('\n')
  const mostrados = p.values.map((j, i) => scene.visual.controls?.[i]?.labels[j] ?? '')
  // As contas saem com o dinheiro do Arquiteto e passam para a escala do Visionário e do Realizador
  // (visionario-laboratorios.ts e realizador-laboratorios.ts). O que está escrito no controle ({0} e
  // {1}) já vem na escala certa.
  const escala =
    c.mechanic === 'fin_visionario'
      ? escalaDoLaboratorio(nivelDoVisionario(c.tier), c.game)
      : c.mechanic === 'fin_realizador'
        ? escalaDoLaboratorioDoRealizador(nivelDoRealizador(c.tier), c.game)
        : 1
  return reaisNaEscala(retornoDoLaboratorio(c, p, s).join('\n'), escala)
    .replace(/R¤([^¤]+)¤/g, (_, x: string) => emReais(Number(x) * escala))
    .replace(/\{(\d)\}/g, (_, i: string) => mostrados[Number(i)] ?? '')
}

// O recado de cada resposta errada da segunda pergunta. Vazio quando a resposta não tem recado próprio.
type Enganos = Record<string, Record<string, readonly string[]>>
export function enganoDaResposta(c: FinanceConfig, reason: number) {
  const livro: Enganos =
    c.mechanic === 'fin_realizador'
      ? enganosDoRealizador
      : c.mechanic === 'fin_visionario'
        ? enganosDoVisionario
        : enganosDoArquiteto
  return livro[c.tier ?? 'basico']?.[c.game + '.' + c.round]?.[reason] ?? ''
}

function retornoDasFichas(c: FinanceConfig, p: FinanceMove, s: FinanceAnswer): Retorno {
  const scene = arquitetoScene(c),
    v = p.values,
    certa = s.accepted[0] ?? []
  if (scene.kind === 'review') {
    const marcadas = v.filter(Boolean).length
    if (marcadas !== 2)
      return [
        marcadas > 2
          ? 'Você marcou as três. Retire a frase que não combina com o caso.'
          : 'Marque duas frases que combinem com o caso.',
        scene.h,
      ]
    return [
      'Uma das duas frases marcadas não combina com o caso.',
      'Olhe de novo a frase ' + String.fromCharCode(65 + certa.indexOf(0)) + '. ' + scene.h,
    ]
  }
  if (scene.kind === 'link') {
    // Aponta o bilhete, sem dizer a descrição da ficha certa (revisão de 22/12/2026).
    const i = v.findIndex((x, j) => x !== certa[j])
    const ficha = scene.rows?.[v[i] ?? -1]?.[1]
    return [
      'O bilhete ' + (i + 1) + ' não combina com ' + (ficha ? '“' + ficha + '”.' : 'essa ficha.'),
      ficha
        ? 'Nessa ficha está escrito “' + scene.rows?.[v[i] ?? -1]?.[2] + '”. Compare com o bilhete.'
        : 'Compare com o que está escrito em cada ficha.',
    ]
  }
  const i = v.findIndex((x, j) => x !== certa[j]),
    cards = scene.visual.cards as string[][] | undefined,
    rows = scene.visual.rows as string[] | undefined
  if (v[i] === -1) return ['Falta escolher a ficha de uma situação.', scene.h]
  return [
    '“' +
      (cards?.[v[i] ?? 0]?.[1] ?? '') +
      '” não combina com esta situação: “' +
      // A situação que já é uma fala traz as próprias aspas.
      (rows?.[i] ?? '').replace(/^“([^“”]*)”$/, '$1') +
      '”',
    'Nessa ficha está escrito “' + (cards?.[v[i] ?? 0]?.[2] ?? '') + '”. Compare com a situação.',
  ]
}

const num = (x: number) =>
  (Math.abs(x) < 0.005 ? 0 : x).toLocaleString('pt-BR', { maximumFractionDigits: 2 })
// O valor sai marcado e só vira texto no fim, já na escala do jogo. Assim o centavo é o mesmo da mesa.
const R = (x: number) => 'R¤' + Math.abs(x) + '¤'
const emReais = (x: number) => {
  const centavos = Math.round(x * 100)
  return (
    'R$ ' +
    (centavos / 100).toLocaleString('pt-BR', {
      minimumFractionDigits: centavos % 100 ? 2 : 0,
      maximumFractionDigits: 2,
    })
  )
}
const saldo = (x: number) =>
  Math.abs(x) < 0.005 ? 'zero' : (x < 0 ? 'uma perda de ' : 'um ganho de ') + R(x)
const quantos = (n: number, um: string, varios: string) =>
  (n === 0 ? 'nenhum' : String(n)) + ' ' + (n < 2 ? um : varios)
const falta = (gap: number) => (gap < 0 ? 'Faltam ' : 'Passaram ') + R(gap) + '.'

function retornoDoLaboratorio(c: FinanceConfig, p: FinanceMove, s: FinanceAnswer): Retorno {
  const scene = arquitetoScene(c),
    controles = scene.visual.controls ?? [],
    valor = (i: number, j: number | undefined) => controles[i]?.values[j ?? 0] ?? 0,
    x = valor(0, p.values[0]),
    y = valor(1, p.values[1]),
    a = valor(0, s.accepted[0]?.[0]),
    b = valor(1, s.accepted[0]?.[1]),
    segunda = c.round === 2,
    dois = <T>(um: T, outro: T) => (segunda ? outro : um),
    rotulo = (i: number) => '“' + (controles[i]?.label ?? '') + '”'
  // O controle que só repete um dado do caso: diz qual é e o que está nele.
  const copia = (i: number, alem = ''): Retorno => {
    const posto = i ? y : x,
      certo = i ? b : a
    return [
      'Você pôs {' + i + '} em ' + rotulo(i) + '. No caso, esse número é outro.',
      (posto < certo ? 'Aumente ' : 'Diminua ') + rotulo(i) + ' até o número do caso.' + alem,
    ]
  }
  // O laboratório com conta própria (laboratorios-proprios.ts): primeiro o dado do caso, depois a procura.
  const { conta, dados, dado } = scene.visual
  if (conta) {
    if (dado !== undefined && p.values[dado] !== s.accepted[0]?.[dado]) return copia(dado)
    return enganoDoLaboratorioProprio(conta, dados ?? {}, x, y, dado ?? -1)
  }
  const pacotes = (
    unidades: readonly [number, number],
    meta: number,
    unidade: string,
    qual = x !== a ? 0 : 1,
  ): Retorno => {
    const n = qual ? y : x,
      total = n * unidades[qual === 0 ? 0 : 1]
    return [
      'Na oferta ' +
        (qual ? 'B' : 'A') +
        (n
          ? ', ' + n + (n === 1 ? ' pacote dá ' : ' pacotes dão ') + num(total) + unidade
          : ' ainda não há pacotes') +
        '. A meta é ' +
        num(meta) +
        unidade +
        '.',
      total < meta
        ? 'Ainda falta. Acrescente um pacote inteiro.'
        : 'Dá para tirar um pacote e ainda chegar à meta.',
    ]
  }

  if (!c.tier) {
    switch (c.game) {
      case 1: {
        const total = 15 * x + 30 * y,
          teto = dois(90, 100)
        if (!x || !y)
          return [
            !x && !y
              ? 'O pedido está vazio.'
              : 'O pedido só tem ' + (x ? 'cartazes' : 'kits') + '. Ele precisa dos dois.',
            'Inclua pelo menos um cartaz e um kit.',
          ]
        return total > teto
          ? [
              'O pedido custa ' + R(total) + '. O limite é ' + R(teto) + '.',
              'Passaram ' + R(total - teto) + '. Retire um item e compare.',
            ]
          : [
              'O pedido custa ' + R(total) + '. Ainda dá para gastar ' + R(teto - total) + '.',
              'Um cartaz custa R$ 15. Cabe mais um?',
            ]
      }
      case 4: {
        const livre = dois(180, 150)
        if (x + y > livre)
          return [
            'As duas partes somam ' + R(x + y) + '. Só há ' + R(livre) + ' disponíveis.',
            'Diminua as partes em ' + R(x + y - livre) + ' ou mais.',
          ]
        if (x !== 60)
          return [
            'O material está com {0}. O pedido é ' + R(60) + '.',
            'Acerte o material primeiro. Depois cuide do transporte.',
          ]
        return [
          'Sobram ' + R(livre - x - y) + ' livres. O pedido é deixar ' + R(30) + '.',
          livre - x - y > 30
            ? 'Passe mais dinheiro para o transporte.'
            : 'Tire um pouco do transporte.',
        ]
      }
      case 43: {
        const livre = dois(450, 390)
        if (x + y > livre)
          return [
            'Meta e evento somam ' + R(x + y) + '. Só sobram ' + R(livre) + ' no mês.',
            'Diminua as partes em ' + R(x + y - livre) + ' ou mais.',
          ]
        return x < 160
          ? [
              'A meta ficou com {0}. O mínimo é ' + R(160) + '.',
              'Aumente a parte da meta. Depois veja se o mês continua sem déficit.',
            ]
          : [
              'O evento ficou com {1}. O pedido é ' + R(150) + '.',
              'Acerte a parte do evento. Depois veja se o mês continua sem déficit.',
            ]
      }
      case 5:
        return pacotes([6, 10], dois(6, 11), ' canetas')
      case 47:
        return pacotes(
          segunda ? [675, 800] : [750, 1000],
          dois(1500, 1600),
          segunda ? ' g úteis' : ' g',
        )
      case 6: {
        const base = dois(60, 120),
          prazo = dois(4, 3),
          total = base + x * y
        if (y !== prazo)
          return [
            'Você marcou ' + quantos(y, 'mês', 'meses') + '. O plano é de ' + prazo + ' meses.',
            'Acerte o prazo primeiro. Depois ajuste o aporte.',
          ]
        return [
          'Com {0} por mês, o total chega a ' + R(total) + '. A meta é ' + R(420) + '.',
          falta(total - 420) + ' Divida essa diferença pelos ' + prazo + ' meses.',
        ]
      }
      case 7: {
        const total = dois(160, 240)
        return [
          '{0} são ' + num((100 * x) / total) + '% do total. O pedido é um quarto, ou 25%.',
          'Divida ' + R(total) + ' por 4.',
        ]
      }
      case 8: {
        const comDesconto = 200 - 2 * x,
          final = comDesconto * (1 + y / 100)
        if (x !== 20)
          return ['Você pôs {0} de desconto. O pedido é 20%.', 'Acerte o desconto primeiro.']
        return segunda
          ? [
              'Com {1} de aumento, o preço vai a ' + R(final) + '. Ele precisa voltar a R$ 200.',
              falta(final - 200) + ' O aumento conta sobre os R$ 160, não sobre os R$ 200.',
            ]
          : [
              'Você pôs {1} de aumento. O pedido é 20%.',
              'O aumento conta sobre os ' + R(comDesconto) + ' que ficaram depois do desconto.',
            ]
      }
      case 9: {
        const capital = dois(500, 600),
          alvo = dois(30, 72),
          juros = (capital * x * y) / 100
        if (!segunda && x !== 2)
          return ['Você pôs {0} ao mês. O pedido é 2%.', 'Acerte a taxa primeiro.']
        if (segunda && y !== 4)
          return [
            'Você marcou ' + quantos(y, 'mês', 'meses') + '. O pedido é de 4 meses.',
            'Acerte o prazo primeiro. Depois procure a taxa.',
          ]
        return [
          'Assim, os juros somam ' + R(juros) + '. O pedido é ' + R(alvo) + '.',
          'Cada mês soma ' +
            R((capital * x) / 100) +
            (segunda
              ? '. Em quatro meses, quanto cada mês precisa somar?'
              : '. Quantos meses dão ' + R(alvo) + '?'),
        ]
      }
      case 10: {
        const total = 200 * 1.1 ** x,
          juro = x ? 20 * 1.1 ** (x - 1) : 0
        return segunda
          ? [
              'No mês ' + x + ', o juro do mês é ' + R(juro) + '.',
              x < a
                ? 'Ele precisa passar de R$ 24. O próximo mês rende 10% sobre um saldo maior.'
                : 'Ele já tinha passado de R$ 24 antes. Volte um mês e confira.',
            ]
          : [
              'No mês ' + x + ', o saldo é ' + R(total) + '. O pedido é R$ 242.',
              x < a
                ? 'Avance um mês. Ele rende 10% sobre esse saldo.'
                : 'Você passou do pedido. Volte um mês e compare.',
            ]
      }
      case 11: {
        const parcelas = dois(4, 6),
          total = parcelas * x,
          alvo = dois(240, 420)
        return [
          'Com parcelas de {0}, o total é ' + R(total) + '. O pedido é ' + R(alvo) + '.',
          falta(total - alvo) + ' Divida essa diferença pelas ' + parcelas + ' parcelas.',
        ]
      }
      case 12:
      case 25: {
        const custo = c.game === 25 ? dois(2, 4) : 0,
          cesta = dois(105, 110),
          tem = 100 + x - custo,
          nome = custo ? 'Depois do custo, o saldo fica em ' : 'A renda vai a '
        const conta = nome + R(tem) + '. A cesta custa ' + R(cesta) + '.'
        if (segunda && tem === cesta)
          return [conta + ' Isso só empata.', 'O pedido é comprar mais que antes. Suba um ponto.']
        return [
          conta,
          tem < cesta
            ? 'Faltam ' + R(cesta - tem) + ' para comprar a mesma cesta.'
            : segunda
              ? 'Já dá para comprar mais. Será que um aumento menor também dá?'
              : 'Passaram ' + R(tem - cesta) + '. O pedido é só manter a mesma cesta.',
        ]
      }
      case 14: {
        const preco = dois(12, 15),
          total = preco * x
        return [
          'Com ' + quantos(x, 'peça', 'peças') + ', entram ' + R(total) + '. O pedido é R$ 120.',
          falta(total - 120) + ' Cada peça vale ' + R(preco) + '.',
        ]
      }
      case 18: {
        const cdi = dois(10, 8),
          juros = (cdi * x) / 10,
          alvo = dois(100, 88)
        return [
          'Com {0} do CDI, os juros são ' + R(juros) + '. O pedido é ' + R(alvo) + '.',
          '100% do CDI rende ' + R(cdi * 10) + '. Cada 10% do CDI vale ' + R(cdi) + '.',
        ]
      }
      case 23: {
        const custo = dois(0, 2),
          resultado = x - 6 - custo
        return [
          'Com {0} de dividendos, o resultado é ' +
            saldo(resultado) +
            '. O pedido é ' +
            dois('empatar', 'um ganho de R$ 2') +
            '.',
          'O preço caiu R$ 6' +
            dois('', ' e há R$ 2 de custos') +
            '. Os dividendos precisam cobrir isso' +
            dois('.', ' e deixar R$ 2.'),
        ]
      }
      case 26: {
        const alvo = dois(210, 220.5)
        return [
          '{0} ' +
            (x < alvo ? 'fica abaixo' : 'passa') +
            ' do que os R$ 200 viram em ' +
            dois('um mês', 'dois meses') +
            '.',
          dois('Some 5% de R$ 200.', 'No mês 1 são R$ 210. No mês 2, some 5% de R$ 210.'),
        ]
      }
      case 40: {
        const cotas = dois(3, 5),
          queda = dois(12, 10),
          custo = dois(0, 6),
          resultado = cotas * x - queda - custo
        return [
          'Com {0} por cota, as ' +
            cotas +
            ' cotas recebem ' +
            R(cotas * x) +
            '. O resultado é ' +
            saldo(resultado) +
            '.',
          'A queda das cotas tirou ' +
            R(queda) +
            dois('', ' e o pedido custou R$ 6') +
            '. Quanto as ' +
            cotas +
            ' cotas precisam receber juntas?',
        ]
      }
      case 42: {
        const teto = dois(250, 180)
        return [
          'Os dois CDBs somam R$ ' + (160 + x) + ' mil. O limite que vale é R$ ' + teto + ' mil.',
          160 + x < teto
            ? 'Ainda cabem R$ ' + (teto - 160 - x) + ' mil dentro do limite.'
            : 'Passaram R$ ' + (160 + x - teto) + ' mil do limite.',
        ]
      }
      case 44: {
        const simples = 1000 + 10 * x,
          diferenca = 1000 * 1.01 ** x - simples
        return segunda
          ? [
              'No mês ' + x + ', a diferença é ' + R(diferenca) + '.',
              x < a
                ? 'Ela precisa chegar a R$ 1,50. A cada mês, a distância cresce.'
                : 'Ela já tinha chegado a R$ 1,50 antes. Volte um mês e confira.',
            ]
          : [
              'No mês ' + x + ', os juros simples levam a ' + R(simples) + '. O pedido é R$ 1.040.',
              'Nos juros simples, cada mês soma R$ 10. Quantos meses dão R$ 40?',
            ]
      }
      case 45: {
        const alta = dois(x / 10, 0.3 * x - 10)
        return segunda
          ? [
              'Com {0} de alimentos, a cesta ' +
                (Math.abs(alta) < 0.005
                  ? 'não muda de preço'
                  : (alta < 0 ? 'cai ' : 'sobe ') + num(Math.abs(alta)) + '%') +
                '. O pedido é uma alta de 8%.',
              'Os alimentos sobem e o transporte cai. ' +
                (alta < 8 ? 'Dê mais' : 'Dê menos') +
                ' peso aos alimentos.',
            ]
          : [
              'Você pôs {0} de alimentos. O pedido é 60%.',
              'Acerte o peso e veja quanto a cesta sobe.',
            ]
      }
      case 46: {
        const espera = dois(0, 1),
          uso = dois(3, 5)
        return [
          'Com ' +
            quantos(x, 'mês', 'meses') +
            ' de carência, o dinheiro chega no mês ' +
            (x + espera) +
            '. O uso é no mês ' +
            uso +
            '.',
          x > a
            ? 'Ele chega tarde. Encurte a carência.'
            : 'Ele chega antes. Dá para alongar a carência?',
        ]
      }
    }
    return copia(x !== a ? 0 : 1)
  }

  // O caso dá um número e pede o outro (25/12/2026). Com o dado no lugar, o recado mostra o resultado
  // da mesa ao lado do resultado do caso, sem dizer o número procurado.
  const procura = (i: number, engano: string, passo = ''): Retorno => [
    engano,
    ((i ? y < b : x < a) ? 'Aumente ' : 'Diminua ') + rotulo(i) + '.' + passo,
  ]
  const vezes = (n: number) => quantos(n, 'mês', 'meses')

  if (c.tier === 'intermediario') {
    switch (c.game) {
      case 1: {
        const preco = dois(30, 36),
          caixa = dois(0, 6) + 18 * x + 6 * y
        if (segunda && x + y > 3)
          return [
            'Você vendeu ' + (x + y) + ' itens. O limite são 3.',
            'Um jogo vale três gibis. Troque gibis por um jogo.',
          ]
        if (caixa < preco)
          return [
            'O caixa tem ' + R(caixa) + '. O livro custa ' + R(preco) + '.',
            'Faltam ' + R(preco - caixa) + '. Um jogo traz R$ 18 e um gibi traz R$ 6.',
          ]
        return segunda
          ? [
              'Você paga o livro e ficam ' +
                R(caixa - preco) +
                '. O pedido é guardar R$ 6 ou mais.',
              'Venda mais um item, sem passar de três.',
            ]
          : [
              'O caixa passa do preço em ' + R(caixa - preco) + '.',
              'O pedido é não sobrar nada. Um gibi vale R$ 6.',
            ]
      }
      case 4: {
        if (segunda ? y !== b : x !== a) return copia(dois(0, 1))
        // As entradas do mês mudam por faixa, como na conta da tela (`arquiteto-intermediario-calculos.js`).
        const entradas =
          scene.visual.opening ??
          (c.mechanic === 'fin_visionario' ? dois(1020, 1040) : dois(520, 540))
        return procura(
          dois(1, 0),
          'O mês fecharia com ' +
            R(entradas - x + y) +
            '. No caso, ele fecha com ' +
            R(entradas - a + b) +
            '.',
        )
      }
      case 5: {
        const lojaA = dois(35, 40) + x,
          lojaB = dois(46, 52) - y
        if (segunda) {
          if (y !== b) return copia(1)
          return procura(
            0,
            'A loja A custa ' + R(lojaA) + ' e a B custa ' + R(lojaB) + '. Ainda não empatam.',
          )
        }
        if (x !== a) return copia(0)
        return [
          'A loja A custa ' + R(lojaA) + ' e a B custa ' + R(lojaB) + '. Ainda não empatam.',
          'A diferença é ' + R(lojaB - lojaA) + '. Mude o desconto de B.',
        ]
      }
      case 6: {
        const total = 20 + x * y
        if (x !== a) return copia(0)
        return [
          'O total chega a ' + R(total) + '. A meta é ' + R(dois(100, 110)) + '.',
          y < b
            ? 'Ainda falta dinheiro. Avance mais um.'
            : 'A meta já tinha sido alcançada antes. Volte um e confira.',
        ]
      }
      case 7:
        if (segunda)
          return y !== b
            ? [
                '{1} não é metade.',
                'Metade é uma de duas partes iguais. Quanto é isso em porcentagem?',
              ]
            : procura(
                0,
                'Metade de ' + x + ' são ' + num(x / 2) + ' peças. No caso, a metade são 60.',
              )
        return x !== a
          ? copia(0)
          : procura(1, '{1} de ' + x + ' são ' + num((x * y) / 100) + ' peças. No caso, foram 40.')
      case 8:
        return x !== a
          ? copia(0)
          : procura(
              1,
              'O preço ficaria em ' +
                R(dois(100, 200) * (1 + x / 100) * (1 - y / 100)) +
                '. No caso, ele fica em ' +
                R(dois(99, 200)) +
                '.',
              ' O desconto conta sobre o preço que já subiu.',
            )
      case 9:
      case 10: {
        if (segunda ? x !== a : y !== b) return copia(dois(1, 0))
        const capital = dois(100, 200),
          fim = c.game === 9 ? capital * (1 + (x * y) / 100) : capital * (1 + x / 100) ** y,
          alvo = c.game === 9 ? dois(120, 240) : dois(121, 242)
        return procura(
          dois(0, 1),
          'Em ' +
            vezes(y) +
            ', a {0} ao mês, chega a ' +
            R(fim) +
            '. No caso, chega a ' +
            R(alvo) +
            '.',
        )
      }
      case 11:
        if (segunda ? y !== b : x !== a) return copia(dois(0, 1))
        return procura(
          dois(1, 0),
          quantos(x, 'parcela', 'parcelas') +
            ' de {1} dão ' +
            R(x * y) +
            '. No caso, o total é ' +
            R(dois(200, 240)) +
            '.',
        )
      case 12: {
        const sobra = x - y,
          real = ((100 + x) / (100 + y) - 1) * 100
        if (segunda) {
          if (y !== b) return copia(1)
          if (c.mechanic === 'fin_visionario')
            return procura(
              0,
              real < 0
                ? 'Assim, a reserva compra menos cestas que no começo. O pedido é comprar 5% a mais.'
                : 'Assim, a reserva compra ' + num(real) + '% a mais de cestas. O pedido são 5%.',
            )
        } else if (x !== a)
          return procura(0, 'O saldo iria a ' + R(100 + x) + '. No caso, ele vai a ' + R(110) + '.')
        return procura(
          dois(1, 0),
          (sobra < 0 ? 'Faltariam ' : 'Sobrariam ') +
            R(sobra) +
            ' depois da compra. No caso, sobram ' +
            R(a - b) +
            '.',
        )
      }
      case 18:
        if (segunda ? y !== b : x !== a) return copia(dois(0, 1))
        return procura(
          dois(1, 0),
          '{1} de {0} são ' +
            num((x * y) / 100) +
            '%. No caso, o rendimento foi de ' +
            dois(8, 11) +
            '%.',
        )
      case 23:
      case 40: {
        if (segunda ? y !== b : x !== a) return copia(dois(0, 1))
        const compra = c.game === 23 ? dois(50, 60) : dois(40, 80),
          alvo = c.game === 23 ? dois(2, 4) : dois(-2, 3)
        return procura(
          dois(1, 0),
          'O resultado seria ' + saldo(x + y - compra) + '. No caso, foi ' + saldo(alvo) + '.',
        )
      }
      case 25: {
        if (y !== b) return copia(1)
        return procura(
          0,
          (segunda ? 'Depois da tarifa, o saldo fica em ' : 'O saldo fica em ') +
            R(100 + x - dois(0, 6)) +
            ' e a cesta custa ' +
            R(100 + y) +
            '. No caso, os dois são iguais.',
        )
      }
      case 26: {
        const alvo = dois(121, 242)
        return y !== 2
          ? copia(1)
          : [
              '{0} viram ' + R(x * 1.21) + ' em dois meses. O pedido é ' + R(alvo) + '.',
              'Volte dois meses: divida ' + R(alvo) + ' por 1,10 duas vezes.',
            ]
      }
      case 28: {
        const pedeCapital = segunda && c.mechanic !== 'fin_visionario',
          soma = 'Capital e juros somam ' + R(x + y) + '. O montante é ' + R(dois(224, 336)) + '.'
        if (pedeCapital ? y !== b : x !== a) return copia(pedeCapital ? 1 : 0)
        return [
          soma,
          pedeCapital
            ? 'Tire os juros de ' + R(b) + ' do montante. O que sobra é o capital.'
            : 'Tire o capital de ' + R(a) + ' do montante. O que sobra são os juros.',
        ]
      }
      case 41:
        if (segunda ? y !== b : x !== a) return copia(dois(0, 1))
        return procura(
          dois(1, 0),
          '{1} de {0} são ' +
            num((x * y) / 100) +
            '%. No caso, a poupança paga ' +
            num(dois(5.6, 5.25)) +
            '% ao ano.',
        )
      case 42: {
        if (segunda ? y !== b : x !== a) return copia(dois(0, 1))
        const fora = Math.max(0, x + y - dois(250, 200))
        return procura(
          dois(1, 0),
          (fora ? 'Ficariam R$ ' + fora + ' mil sem garantia.' : 'Nada ficaria sem garantia.') +
            ' No caso, ficam R$ ' +
            dois(20, 70) +
            ' mil.',
        )
      }
      case 43: {
        const meta = dois(1200, 1800),
          total = 200 + x * y
        if (x !== a) return copia(0)
        return [
          'Com {1} por mês, o total chega a ' + R(total) + '. A meta é ' + R(meta) + '.',
          y < b
            ? 'Faltam ' + R(meta - total) + '. Aumente um pouco o valor por mês.'
            : 'Já passa da meta. Será que um valor menor por mês também chega?',
        ]
      }
      case 44: {
        if (segunda ? y !== b : x !== a) return copia(dois(0, 1))
        const fim = dois(1000, 1500) * (1 + x / 100) ** y
        return segunda
          ? procura(
              0,
              'A {0} ao mês, o saldo chega a ' + R(fim) + '. No caso, chega a R$ 1.757,49.',
            )
          : procura(
              1,
              'Em ' +
                vezes(y) +
                ', os juros somam ' +
                R(fim - 1000) +
                '. O pedido é passar de R$ 60 pela primeira vez.',
            )
      }
      case 45: {
        if (segunda ? y !== b : x !== a) return copia(dois(0, 1))
        const real = (((1 + dois(1, 1.5) / 100) / (1 + y / 100)) ** x - 1) * 100
        return segunda
          ? procura(
              0,
              'Em ' +
                vezes(x) +
                ', o ganho real é de ' +
                num(real) +
                '%. O pedido é passar de 6,5% pela primeira vez.',
            )
          : procura(
              1,
              'Com inflação de {1} ao mês, o ganho real é de ' +
                num(real) +
                '%. No caso, é de cerca de 3%.',
            )
      }
      case 46: {
        if (segunda ? x !== a : y !== b)
          return [
            segunda
              ? 'Você marcou a liberação no mês {0}. No caso, o dinheiro sai em outro mês.'
              : 'Você marcou o vencimento no mês {1}. No caso, a conta vence em outro mês.',
            'Marque primeiro o mês que o caso já diz.',
          ]
        const depois = x - y
        return procura(
          dois(0, 1),
          (depois === 0
            ? 'O dinheiro sairia no mesmo mês do vencimento.'
            : 'O dinheiro sairia ' +
              vezes(Math.abs(depois)) +
              (depois > 0 ? ' depois' : ' antes') +
              ' do vencimento.') +
            dois(' No caso, sai 2 meses depois.', ' No caso, sai um mês antes.'),
        )
      }
      case 47:
        return x !== a
          ? [
              (x
                ? x + (x === 1 ? ' pacote dá ' : ' pacotes dão ') + num(750 * x) + ' g'
                : 'Ainda não há pacotes') +
                '. O evento precisa de ' +
                num(dois(1600, 2200)) +
                ' g.',
              x < a
                ? 'Ainda falta. Acrescente um pacote inteiro.'
                : 'Dá para tirar um pacote e ainda chegar ao peso.',
            ]
          : copia(1, ' O frete é cobrado uma vez só.')
      case 48:
        if (segunda ? y !== b : x !== a) return copia(dois(0, 1))
        return procura(
          dois(1, 0),
          (y < x
            ? 'De {0} para {1}, o preço caiu.'
            : 'De {0} para {1}, o ganho é de ' + num((y / x - 1) * 100) + '%.') +
            ' No caso, o ganho é de ' +
            dois(10, 20) +
            '%.',
        )
    }
    return copia(x !== a ? 0 : 1)
  }

  // Avançado. No Arquiteto, os jogos 25, 30 e 37 têm assunto próprio; no 12, no 22, no 25 e no 30, o número
  // procurado muda com a faixa.
  const doArquiteto = c.mechanic === 'fin_arquiteto',
    doRealizador = c.mechanic === 'fin_realizador',
    real = (saldoFinal: number, cesta: number) => (saldoFinal / cesta - 1) * 100,
    ganhoReal = (v: number, alvo: string) =>
      (v < 0
        ? 'Assim, o dinheiro compraria menos do que antes.'
        : 'Assim, o dinheiro compraria ' + num(v) + '% a mais.') + alvo

  switch (c.game) {
    case 1: {
      const total = 10 * x + 20 * y,
        alvo = dois(50, 60)
      if (total !== alvo)
        return [
          'As notas somam ' + R(total) + '. O pedido é ' + R(alvo) + '.',
          falta(total - alvo) + ' Confira o valor de cada nota.',
        ]
      return segunda
        ? [
            'O valor confere, mas são ' + (x + y) + ' notas. O limite são quatro.',
            'Duas notas de R$ 10 valem uma de R$ 20. Troque.',
          ]
        : [
            'O valor confere, mas não há nenhuma nota de R$ 20.',
            'Troque duas notas de R$ 10 por uma de R$ 20.',
          ]
    }
    case 6: {
      const total = 20 + x * y
      if (x !== a) return copia(0)
      return [
        'O total chega a ' + R(total) + '. Com o reajuste, a meta é ' + R(dois(120, 135)) + '.',
        y < b
          ? 'Ainda falta dinheiro. Avance mais um.'
          : 'A meta já tinha sido alcançada antes. Volte um e confira.',
      ]
    }
    case 9:
    case 10: {
      const simples = c.game === 9,
        fator = simples ? 1.3 : 1.331,
        alvo = 100 * fator * dois(1, 2)
      if (y !== 3)
        return [
          'Você marcou ' + quantos(y, 'mês', 'meses') + '. O caso fala em 3 meses.',
          'Acerte o prazo primeiro. Depois procure o capital.',
        ]
      return [
        'Um capital de {0} viraria ' + R(x * fator) + '. O saldo do caso é ' + R(alvo) + '.',
        falta(x * fator - alvo) + (x < a ? ' Teste um capital maior.' : ' Teste um capital menor.'),
      ]
    }
    case 11:
      if (x !== 130)
        return [
          'Você reservou {0}. Amanhã vencem R$ 130.',
          'Reserve esse valor antes de escolher como pagar.',
        ]
      if (!y)
        return ['Falta escolher como pagar a compra.', 'Compare o que sai hoje em cada opção.']
      return segunda
        ? [
            'As duas parcelas somam R$ 220. Outra opção também cabe e custa menos.',
            'Depois da reserva, há R$ 210 livres. À vista, a compra custa R$ 200.',
          ]
        : [
            'À vista saem R$ 200 hoje. Depois da reserva, só há R$ 170.',
            'Veja se a primeira parcela, de R$ 110, cabe no que sobrou.',
          ]
    case 43: {
      const livre = dois(400, 570),
        meses = dois(8, 10),
        meta = dois(1200, 1800),
        total = 200 + meses * y
      if (!x) return ['O lazer está com R$ 0.', 'O pedido é reservar uma parte para lazer.']
      if (total < meta)
        return [
          'Com {1} por mês, você chega a ' + R(total) + '. A meta é ' + R(meta) + '.',
          'Faltam ' + R(meta - total) + '. Divida pelos ' + meses + ' meses.',
        ]
      return [
        'Lazer e aporte somam ' + R(x + y) + '. Só sobram ' + R(livre) + ' no mês.',
        'Passaram ' + R(x + y - livre) + '. Diminua uma das partes.',
      ]
    }
    case 47:
      return pacotes([675, 800], dois(1600, 2200), ' g úteis')
    case 4: {
      if (segunda ? x !== a : y !== b) return copia(dois(1, 0))
      const v = (scene.visual.opening ?? (doArquiteto ? dois(520, 540) : dois(1020, 1040))) - x - y
      return procura(
        dois(0, 1),
        (v < 0
          ? 'A conta ficaria devendo ' + R(v) + '.'
          : v
            ? 'Ainda sobrariam ' + R(v) + '.'
            : 'A conta ficaria zerada.') +
          ' No caso, ela fica devendo ' +
          R(dois(5, 10)) +
          '.',
      )
    }
    case 5:
      if (segunda ? y !== b : x !== a) return copia(dois(0, 1))
      return segunda
        ? procura(
            0,
            'Com {0}, a diferença para as duas seria de ' + R(y - x) + '. No caso, é de R$ 39.',
          )
        : procura(
            1,
            'Com {1} pelas duas, cada uma sairia por ' + R(y / 2) + '. No caso, sai por R$ 34,50.',
          )
    case 7: {
      const total = dois(80, 120),
        deA = (total * x) / 100,
        deB = (2 * total * y) / 100
      if (segunda) {
        if (x !== a) return copia(0)
        return procura(
          1,
          '{1} de 240 são ' +
            num(deB) +
            ' peças. De A saíram ' +
            num(deA) +
            '. O pedido é igualar.',
        )
      }
      return x !== a
        ? procura(0, '{0} de 80 são ' + num(deA) + ' peças. No caso, saíram 40 de A.')
        : procura(1, '{1} de 160 são ' + num(deB) + ' peças. No caso, saíram 80 de B.')
    }
    case 8: {
      const base = dois(100, 200),
        alto = base * (1 + x / 100)
      if (x !== a)
        return segunda
          ? procura(0, 'Com {0} de alta, o preço iria a ' + R(alto) + '. No caso, vai a R$ 240.')
          : copia(0)
      return procura(
        1,
        'O preço terminaria em ' +
          R(alto * (1 - y / 100)) +
          '. No caso, termina em ' +
          R(dois(96, 192)) +
          '.',
        ' A queda conta sobre o preço que já subiu.',
      )
    }
    case 12: {
      const v = real(100 + x, 100 + y)
      if (segunda && doArquiteto) {
        if (x !== a) return copia(0)
        return procura(1, ganhoReal(v, ' No caso, compra cerca de 5,66% a mais.'))
      }
      if (y !== b) return copia(1)
      return procura(
        0,
        ganhoReal(
          v,
          segunda
            ? ' O pedido são ' + (doRealizador ? 4 : 5) + '% a mais.'
            : ' No caso, compra cerca de 4,76% a mais.',
        ),
      )
    }
    case 14:
      if (segunda ? x !== a : y !== b) return copia(dois(1, 0))
      return procura(
        dois(0, 1),
        'A receita seria ' + R(x * y) + '. No caso, é ' + R(dois(1200, 1080)) + '.',
      )
    case 18:
      if (segunda ? y !== b : x !== a) return copia(dois(0, 1))
      return procura(
        dois(1, 0),
        'O ganho seria de ' + R((x * y) / 10) + '. No caso, foi de ' + R(dois(100, 88)) + '.',
      )
    case 30: {
      if (doArquiteto) {
        if (segunda ? x !== a : y !== b) return copia(dois(1, 0))
        return procura(
          dois(0, 1),
          'R$ 1.000 virariam ' +
            R(1000 * (1 + x / 100) * (1 + y / 100)) +
            '. No caso, viraram ' +
            R(dois(1092, 1166)) +
            '.',
        )
      }
      if (segunda ? x !== a : y !== b) return copia(dois(1, 0))
      return procura(
        dois(0, 1),
        'O ganho seria de ' +
          R((x * y) / 10) +
          '. No caso, foi de ' +
          R(segunda ? (doRealizador ? 88 : 144) : 110) +
          '.',
      )
    }
    case 22:
    case 37: {
      if (c.game === 37 && doArquiteto) {
        if (segunda ? x !== a : y !== b) return copia(dois(1, 0))
        return procura(
          dois(0, 1),
          'A carteira perderia ' + R((10 * y) / x) + '. No caso, perdeu ' + R(dois(100, 60)) + '.',
        )
      }
      const soma = 'Os dois somam R$ ' + (x + y) + ' mil. '
      if (c.game === 22 && !segunda) {
        if (x !== a) return copia(0)
        return procura(
          1,
          soma +
            (doRealizador
              ? 'O teto cobre R$ 250 mil.'
              : 'No caso, passam R$ 50 mil do teto de R$ 250 mil.'),
        )
      }
      if (c.game === 37 && segunda)
        return x !== a
          ? procura(0, 'Com {0} em A, nada ficaria de fora. No caso, ficam R$ 50 mil.')
          : procura(1, soma + 'No caso, somam R$ 450 mil.')
      if (x !== y)
        return [
          'Você pôs {0} num e {1} no outro. No caso, os dois saldos são iguais.',
          'Ponha o mesmo valor nos dois. Depois compare a soma com o teto de R$ 250 mil.',
        ]
      return [
        soma + 'No caso, passam R$ ' + (c.game === 22 ? 50 : 110) + ' mil do teto de R$ 250 mil.',
        (x < a ? 'Aumente' : 'Diminua') + ' os dois saldos, sempre iguais.',
      ]
    }
    case 23:
      if (segunda ? y !== b : x !== a) return copia(dois(0, 1))
      return procura(
        dois(1, 0),
        'O resultado seria ' +
          saldo(y + dois(6, 8) - x) +
          '. No caso, foi ' +
          saldo(dois(6, -3)) +
          '.',
      )
    case 25: {
      if (doArquiteto) {
        if (segunda ? y !== b : x !== a) return copia(dois(0, 1))
        return procura(
          dois(1, 0),
          'O CDB deixaria ' + R(8 * x) + ' e a LCI, ' + R(10 * y) + '. O pedido é ficarem iguais.',
        )
      }
      const alvo = segunda ? (doRealizador ? 'cerca de 4,55%' : '4%') : 'cerca de 4,76%'
      if (doRealizador ? y !== b : x !== a) return copia(doRealizador ? 1 : 0)
      return procura(
        doRealizador ? 0 : 1,
        ganhoReal(real(x, y), ' No caso, compra ' + alvo + ' a mais.'),
      )
    }
    case 26:
      if (segunda ? x !== a : y !== b) return copia(dois(1, 0))
      return procura(
        dois(0, 1),
        'O valor de A chegaria a ' +
          R(100 * (1 + x / 100) ** y) +
          '. B paga ' +
          R(dois(110, 121)) +
          '.',
      )
    case 31:
      if (segunda ? y !== b : x !== a) return copia(dois(0, 1))
      return procura(
        dois(1, 0),
        'O rendimento seria ' +
          saldo(y - 100 - x) +
          '. No caso, foi um ganho de ' +
          R(dois(5, 10)) +
          '.',
      )
    case 41: {
      if (segunda ? y !== b : x !== a) return copia(dois(0, 1))
      return procura(
        dois(1, 0),
        'Em ' +
          vezes(y) +
          ', {0} ao mês acumula ' +
          num(((1 + x / 100) ** y - 1) * 100) +
          '%. No caso, acumula cerca de ' +
          num(dois(3.04, 6.17)) +
          '%.',
      )
    }
    case 42:
      if (segunda ? x !== a : y !== b) return copia(dois(1, 0))
      return segunda
        ? procura(
            1,
            (y < 300
              ? 'Sobrariam R$ ' + (300 - y) + ' mil do teto.'
              : 'Não sobraria nada do teto.') + ' No caso, sobraram R$ 50 mil.',
            ' O teto é de R$ 1 milhão.',
          )
        : procura(
            0,
            (x < 1000
              ? 'Ainda caberiam R$ ' + (x ? 1000 - x + ' mil' : '1 milhão') + ' no teto.'
              : 'Nada mais caberia no teto.') + ' No caso, cabem R$ 100 mil.',
          )
    case 44: {
      if (segunda ? y !== b : x !== a) return copia(dois(0, 1))
      const v = dois(1000, 1500) * (1 + x / 100) ** y
      return segunda
        ? procura(
            0,
            'Com {0} ao mês, o saldo chega a ' +
              R(v) +
              '. O pedido é a menor taxa que passa de R$ 1.700.',
          )
        : procura(
            1,
            'No mês {1}, o saldo é ' + R(v) + '. O pedido é o primeiro mês que passa de R$ 1.250.',
          )
    }
    case 45: {
      if (segunda ? y !== b : x !== a) return copia(dois(0, 1))
      const v = (x * y - (100 - x) * dois(5, 10)) / 100
      return procura(
        dois(1, 0),
        (Math.abs(v) < 0.005
          ? 'A cesta ficaria no mesmo preço.'
          : 'A cesta ' + (v < 0 ? 'cairia ' : 'subiria ') + num(Math.abs(v)) + '%.') +
          dois(' No caso, ela sobe 4%.', ' No caso, ela fica no mesmo preço.'),
      )
    }
    case 46: {
      if (segunda ? x !== a : y !== b)
        return [
          segunda
            ? 'Você marcou a liberação no mês {0}. No caso, ela é em outro mês.'
            : 'Você marcou o uso no mês {1}. No caso, ele é em outro mês.',
          'Marque primeiro o mês que o caso já diz.',
        ]
      const depois = x - y
      return procura(
        dois(0, 1),
        (depois === 0
          ? 'O dinheiro sairia no mesmo mês do uso.'
          : 'O dinheiro sairia ' +
            vezes(Math.abs(depois)) +
            (depois > 0 ? ' depois' : ' antes') +
            ' do uso.') + dois(' No caso, sai 2 meses depois.', ' No caso, sai um mês antes.'),
      )
    }
    case 48: {
      const base = dois(1000, 1500),
        meio = base * (1 + ((segunda ? -1 : 1) * x) / 100),
        fim = meio * (1 + ((segunda ? 1 : -1) * y) / 100)
      if (x !== a) return copia(0)
      return procura(
        1,
        'O valor terminaria em ' + R(fim) + '. No caso, termina em ' + R(dois(1045, 1500)) + '.',
        segunda
          ? ' A alta conta sobre o valor que já caiu.'
          : ' A queda conta sobre o valor que já subiu.',
      )
    }
  }
  return copia(x !== a ? 0 : 1)
}
