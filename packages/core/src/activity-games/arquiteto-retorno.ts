import enganosDoArquiteto from './arquiteto-enganos.json'
import {
  arquitetoScene,
  type FinanceAnswer,
  type FinanceConfig,
  type FinanceMove,
} from './arquiteto-financas'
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
  return reaisNaEscala(retornoDoLaboratorio(c, p, s).join('\n'), escala).replace(
    /\{(\d)\}/g,
    (_, i: string) => mostrados[Number(i)] ?? '',
  )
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
const R = (x: number) =>
  'R$ ' +
  Math.abs(x).toLocaleString('pt-BR', {
    minimumFractionDigits: Number.isInteger(Math.round(x * 100) / 100) ? 0 : 2,
    maximumFractionDigits: 2,
  })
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
      case 5: {
        const lojaA = dois(35, 40) + x,
          lojaB = dois(46, 52) - y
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
        return x !== a
          ? copia(0)
          : [
              '{1} de ' + x + ' são ' + num((x * y) / 100) + '. O pedido é metade.',
              'Metade é uma de duas partes iguais. Quanto é isso em porcentagem?',
            ]
      case 11:
        return x !== a
          ? copia(0)
          : [
              'Quatro parcelas de {1} somam ' + R(x * y) + '. A parcela do caso é outra.',
              (y < b ? 'Aumente' : 'Diminua') + ' o valor de cada parcela.',
            ]
      case 26: {
        const alvo = dois(121, 242)
        return y !== 2
          ? copia(1)
          : [
              '{0} viram ' + R(x * 1.21) + ' em dois meses. O pedido é ' + R(alvo) + '.',
              'Volte dois meses: divida ' + R(alvo) + ' por 1,10 duas vezes.',
            ]
      }
      case 28:
        return x !== a
          ? copia(0)
          : [
              'Capital e juros somam ' + R(x + y) + '. O montante é ' + R(dois(224, 336)) + '.',
              'Tire o capital de ' + R(a) + ' do montante. O que sobra são os juros.',
            ]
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
      case 46:
        return x !== a
          ? [
              'Você marcou a liberação no mês {0}. No caso, o dinheiro sai em outro mês.',
              'Procure no caso o fim do mês em que o dinheiro fica disponível.',
            ]
          : [
              'Você marcou o vencimento no mês {1}. No caso, a conta vence em outro mês.',
              'Marque a data da conta, mesmo que o dinheiro ainda não tenha chegado.',
            ]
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
      case 8:
        return x !== a ? copia(0) : copia(1, ' O desconto conta sobre o preço que já subiu.')
      case 42:
        return copia(x !== a ? 0 : 1, ' O teto só entra depois da soma.')
    }
    return copia(x !== a ? 0 : 1)
  }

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
    case 30:
      if (c.mechanic === 'fin_realizador' && segunda)
        return x !== 110
          ? ['Você pôs {0} no contrato. Ele é de 110% do CDI.', 'Acerte o contrato primeiro.']
          : [
              'Com CDI de {1}, o ganho é ' + R(11 * y) + '. O caso fala em R$ 88.',
              falta(11 * y - 88) + ' Cada 1% de CDI vale R$ 11 de ganho.',
            ]
      break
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
    case 46:
      return x !== a
        ? [
            'Você marcou a liberação no mês {0}. No caso, o bloqueio termina em outro mês.',
            'O dinheiro sai no fim do bloqueio. Procure esse mês no caso.',
          ]
        : [
            'Você marcou o uso no mês {1}. No caso, o dinheiro é usado em outro mês.',
            'Marque o mês do uso, mesmo que o dinheiro chegue depois.',
          ]
    case 47:
      return pacotes([675, 800], dois(1600, 2200), ' g úteis')
    case 22:
    case 37:
      return copia(x !== a ? 0 : 1, ' O teto só entra depois.')
    case 8:
    case 48:
      return x !== a ? copia(0) : copia(1, ' A queda conta sobre o valor que já subiu.')
  }
  return copia(x !== a ? 0 : 1)
}
