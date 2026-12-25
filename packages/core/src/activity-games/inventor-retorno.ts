import { reverFicha } from './construtor-retorno'
import {
  type InventorConfig,
  type InventorPlay,
  type InventorSolution,
  inventorScene,
} from './inventor-financas'

// Diz o que é o valor marcado como base do segundo ganho, sem dizer qual é a base certa.
function enganoNaBase(visual: object, escolha: number) {
  const { opts, gain, prev } = visual as Partial<Record<'gain' | 'prev', number>> & {
    opts?: readonly number[]
  }
  const base = opts?.[escolha]
  if (base === undefined) return 'Escolha uma base.'
  if (base === gain) return 'Esse é só o ganho do primeiro mês. O resto do dinheiro também rende.'
  return base === prev
    ? 'Essa base já conta o ganho do primeiro mês. É assim nesse regime?'
    : 'Essa base deixa de fora o ganho do primeiro mês. É assim nesse regime?'
}

// Somente o avaliador recebe a solução da revisão da tentativa. O retorno orienta o raciocínio
// (o dado, a ordem, a direção do erro) e nunca diz a combinação aceita nem a base certa (revisão de
// 22/12/2026, docs/aulas-interativas/inventor/educacao-financeira/producao-flat2d/REVIEW.md).
export function orientarInventor(c: InventorConfig, p: InventorPlay, s: InventorSolution) {
  const scene = inventorScene(c)
  const { kind, h } = scene,
    v = p.values,
    [x = 0, y = 0] = v,
    target = s.accepted[0] ?? [],
    [a = 0, b = 0] = target
  const i = v.findIndex((k, j) => k !== target[j])
  const total = (values: readonly number[]) => values.reduce((acc, t) => acc + t, 0)
  if (c.tier === 'avancado') {
    if (kind === 'review')
      return total(v) === 2
        ? 'Reveja a frase destacada. ' + h
        : 'Marque duas frases. Para remover uma, toque nela de novo.'
    if (kind === 'link' && !v.includes(-1))
      return reverFicha(i + 1, 'rows' in scene ? scene.rows?.[v[i] ?? -1] : undefined, h)
    if (kind === 'lab') {
      const second = c.round === 2
      switch (c.game) {
        case 1: {
          // Na 1ª rodada, x anda de três em três dólares e y, de dois em dois euros.
          if (!second)
            return x !== a
              ? 'Primeiro monte os 12 dólares.'
              : y < b
                ? 'Em reais, os euros ainda valem menos que os dólares.'
                : 'Em reais, os euros já valem mais que os dólares.'
          const amount = 5 * x + 10 * y,
            goal = 55
          return amount === goal
            ? 'O valor bateu. Agora confira a quantidade de notas.'
            : amount > goal
              ? 'Passou do valor. Retire uma nota e confira.'
              : 'Ainda falta dinheiro. Compare o que cada nota acrescenta.'
        }
        case 3:
          return !x
            ? 'Ainda falta o kit.'
            : second && !y && x === 1
              ? 'Releia o pedido: do que Debinha precisa agora?'
              : second && x === 1
                ? 'O pedido tem as peças, mas passou do dinheiro de Debinha. Compare o preço de cada oferta.'
                : second
                  ? 'Conte os estojos do pedido. De quantos Debinha precisa?'
                  : 'Releia o caso: Debinha já tem alguma peça? Confira se o pedido paga por algo que ela não precisa.'
        case 5: {
          const need = c.round
          return x + 2 * y < need
            ? 'Ainda faltam canecas.'
            : x + 2 * y > need
              ? 'Há caneca sem uso. Teste outra combinação.'
              : 'O pedido está completo. Outra oferta reduz o custo?'
        }
        case 9:
        case 10:
          return !second && y !== b
            ? 'O prazo precisa ser de três meses.'
            : second && x !== a
              ? 'Compare o ganho do primeiro mês com R$ 20.'
              : 'Compare o montante ao alvo. Mude só um controle por vez.'
        case 11:
          return x === 1
            ? second
              ? 'A entrada chega tarde demais para cobrir amanhã.'
              : 'Depois de pagar R$ 85, faltam R$ 15 para a despesa de amanhã.'
            : x === 2
              ? 'A segunda parcela também precisa de dinheiro.'
              : second
                ? 'Experimente uma forma de comprar que proteja amanhã.'
                : 'Compare as datas antes de confirmar.'
        case 22:
        case 35:
          return x + y !== a + b
            ? 'A soma precisa incluir todo o valor, uma única vez.'
            : 'Confira quantos grupos independentes há e aplique o limite em cada um.'
        case 23:
        case 38:
          return y !== b
            ? 'Confira quanto foi distribuído neste período.'
            : 'O valor da venda ainda precisa de ajuste.'
        case 39: {
          if (!second) return h
          const controls = scene.visual.controls as { labels: string[] }[] | undefined
          const rate = controls?.[0]?.labels[x] ?? 'essa taxa'
          return x < a
            ? 'Com ' + rate + ' ao mês, o ano ainda não chega a 5,6%. Suba mais um passo.'
            : 'Com ' + rate + ' ao mês, o ano passa de 5,6%. Há uma taxa menor que também passa?'
        }
        case 41:
          return y < b
            ? 'O plano precisa manter o lazer combinado.'
            : s.accepted.every((t) => x > (t[0] ?? 0))
              ? 'O saldo mensal ficou negativo. Reduza o depósito.'
              : 'Falta dinheiro para a meta. Aumente o depósito sem estourar o mês.'
        case 42:
          return x < a
            ? 'A diferença ainda é menor que o pedido. Avance um mês.'
            : 'O pedido já tinha sido atingido antes. Volte um mês e confira.'
        case 44:
          return x !== a
            ? 'A tela conta ' +
                x +
                (x === 1 ? ' mês' : ' meses') +
                '. Quantos meses o pedido conta?'
            : 'Os meses estão certos. Confira o valor da tarifa.'
        case 45:
          return x < a
            ? 'A ainda não rende o pedido completo.'
            : y < b
              ? 'B ainda não rende o pedido completo.'
              : 'Retire pacotes extras. Cada oferta deve ter só o necessário.'
        default:
          return h
      }
    }
  }
  if (c.tier) {
    switch (kind) {
      case 'trade':
        return x === 2
          ? 'Faltou R$ 1. Desfaça a venda e compare as propostas.'
          : x
            ? 'O dinheiro entrou. Falta comprar a bola.'
            : 'Quem quer a pipa? Experimente vender à banca.'
      case 'basket':
        return v[3]
          ? 'O cupom já venceu. Retire o desconto.'
          : v[2] !== target[2]
            ? target[2]
              ? 'Inclua o compromisso com a assinatura.'
              : 'B já tem sua própria coluna. Retire B da soma de A.'
            : !x || !y
              ? 'Junte etiqueta e entrega em A.'
              : 'Compare os totais dos dois pedidos e marque o menor.'
      case 'weeks':
        return x < a
          ? 'Compare o saldo com a meta. Ainda falta dinheiro.'
          : scene.visual.unit === 'meses'
            ? 'Volte um mês. A meta já era possível?'
            : 'Volte uma semana. A meta já era possível?'
      case 'fraction':
        return total(v) > total(target)
          ? 'Você passou do pedido. Retire uma parte.'
          : 'Ainda falta. Cada parte vale 25% da coleção.'
      case 'bill':
        return x > a
          ? 'Retire as parcelas que passaram do contrato.'
          : 'Ainda falta uma parte do compromisso.'
      case 'test':
        return !x
          ? 'Arraste o controle ou toque no sinal de mais.'
          : (x < a ? 'Ainda falta. ' : 'Você passou do ponto. ') + h
      case 'time':
        return v.some((k, i) => k && !target[i])
          ? 'Confira, em cada plano marcado, se a faixa verde começa antes da data de uso.'
          : 'Confira também os planos que ficaram sem marca.'
      case 'growth':
        return c.round === 2 && (y & (y - 1)) === 0
          ? 'Teste outra base antes de decidir.'
          : enganoNaBase(scene.visual, x)
      case 'discount':
        return !x
          ? 'Faça a primeira mudança.'
          : y < 0
            ? 'Escolha uma base.'
            : 'Siga a ordem das mudanças. Na hora da segunda, qual preço estava na etiqueta?'
      case 'result':
        return x !== 3
          ? 'Falta abrir um preço.'
          : 'div' in scene.visual && y === b - (scene.visual.div ?? 0)
            ? 'Você considerou só a venda. Inclua o dividendo.'
            : 'Compare o total recebido em A com o valor de compra.'
      case 'review':
        if (total(v) === 2) return 'Reveja a frase destacada. ' + h
    }
  }
  switch (kind) {
    case 'kit':
      if (x + y !== 1) return 'A cesta precisa de um motor. Confira quantos você colocou.'
      if (total(v) === 1) return 'O motor já está na cesta. Acrescente uma luz e confira a reserva.'
      return total(v) !== 2
        ? 'Use apenas uma das duas luzes no robô.'
        : 'As peças cabem nos R$ 35, mas sobra menos que R$ 5. Troque uma delas.'
    case 'measure':
      return x + 2 * y === 9
        ? 'O total está certo. Troque duas de cinco por uma de dez.'
        : x + 2 * y < 9
          ? 'Ainda falta dinheiro. Experimente outra nota.'
          : 'Você passou do valor da troca. Retire uma nota e compare.'
    case 'compare':
      return v.includes(-1)
        ? 'Complete os dois quadros.'
        : (x === a ? 'Revise o segundo cálculo. ' : 'Revise o primeiro cálculo. ') + h
    case 'payPix':
      return x < a
        ? 'A loja ainda recebeu menos de R$ 18.'
        : 'O pedido custa menos. Devolva parte do valor.'
    case 'link': {
      const empty = v.indexOf(-1)
      if (empty >= 0)
        return 'Falta o bilhete ' + (empty + 1) + '. Toque na ficha e depois no bilhete.'
      return reverFicha(i + 1, 'rows' in scene ? scene.rows?.[v[i] ?? -1] : undefined, h)
    }
    case 'review':
      return total(v) === 2
        ? 'Você marcou uma suposição. Compare as frases com o caso.'
        : c.round === 3
          ? 'Escolha exatamente duas afirmações. Toque de novo para retirar.'
          : 'Marque duas frases. Para retirar, toque de novo.'
    case 'inspect':
      return x < 7
        ? 'Ainda há pista fechada. Abra as três antes de responder.'
        : y < 0
          ? 'As três pistas estão abertas. Marque uma das respostas.'
          : h
    case 'ledger': {
      const k = v.findIndex((on, j) => on && !target[j])
      const row = 'arr' in scene.visual ? scene.visual.arr?.[k] : undefined
      return row ? 'Confira se “' + row[1] + '” deve entrar na conta.' : h
    }
    case 'shop':
      return i < 2
        ? 'Na loja ' +
            (i ? 'B' : 'A') +
            ((v[i] ?? 0) < (target[i] ?? 0) ? ' falta produto.' : ' dá para tirar um pacote.')
        : 'Compare os totais com a entrega e marque uma loja.'
    case 'weeks': {
      const {
        a: meta = 0,
        b: inicio = 0,
        d: aporte = 0,
        unit,
      } = scene.visual as Partial<Record<'a' | 'b' | 'd', number>> & { unit?: string }
      const passo = unit === 'meses' ? 'um mês.' : 'uma semana.'
      return x < a
        ? 'Ainda falta ' +
            Intl.NumberFormat('pt-BR', {
              style: 'currency',
              currency: 'BRL',
              maximumFractionDigits: 0,
            })
              .format(meta - inicio - x * aporte)
              .replace('\u00a0', ' ') +
            '. Avance ' +
            passo
        : 'Dava para parar antes. Volte ' + passo
    }
    case 'fraction':
      return total(v) < total(target)
        ? 'Ainda falta uma parte ou mais.'
        : 'Você marcou além do pedido. Retire uma parte.'
    case 'discount':
      return !x
        ? 'Faça a primeira mudança.'
        : y < 0
          ? 'Escolha uma base.'
          : 'Siga a ordem das mudanças. Na hora da segunda, qual preço estava na etiqueta?'
    case 'test':
      return x === 0 ? 'Use o sinal de mais ou deslize o controle para testar.' : h
    case 'growth':
      return c.round === 2 && (y & (y - 1)) === 0
        ? 'Teste outra base antes de decidir.'
        : enganoNaBase(scene.visual, x)
    case 'bill':
      return x < a ? 'Ainda faltam parcelas no calendário.' : 'Há parcelas além do contrato.'
    case 'power':
      return x > a ? 'O custo passou do limite. Retire um livro.' : 'Ainda cabe outro livro.'
    case 'pair':
      return v.includes(-1)
        ? 'Falta uma escolha.'
        : (x === a ? 'Reveja a segunda linha. ' : 'Reveja a primeira linha. ') + h
    case 'result': {
      if (x !== 3) return 'Abra os dois finais.'
      const div = scene.visual.div ?? 0,
        fee = Number(scene.visual.fee ?? 0)
      if (div && (y === b - div || y === b - div + fee))
        return 'Você somou o dividendo? Ele também entrou no bolso.'
      if (fee && (y === b + fee || y === b - fee)) return 'Tire os custos uma vez só.'
      if (y === -b) return 'Confira o sinal. Com mais, a ação deu ganho. Com menos, deu perda.'
      return (
        (y < b ? 'O resultado é maior que esse. ' : 'O resultado é menor que esse. ') +
        'Junte a venda e o dividendo. Depois tire a compra' +
        (fee ? ' e os custos.' : '.')
      )
    }
    case 'rent':
      return total(v.slice(0, 3)) !== 2
        ? 'Mantenha duas salas ocupadas e uma vazia.'
        : (v[3] ?? -1) < 0
          ? 'As salas estão certas. Falta marcar o que aconteceu com o aluguel.'
          : 'Compare a renda atual com os R$ 30 iniciais.'
    case 'race':
      return x < a
        ? 'Avance até o terceiro mês.'
        : y < 0
          ? 'O mês está certo. Falta marcar a base dos juros compostos.'
          : 'Volte ao mês 2 e confira o saldo composto.'
    case 'time':
      return c.round === 2 && x
        ? 'Confira o dia em que cada plano marcado libera e compare com a data de uso.'
        : 'Veja se algum plano que chega a tempo ficou de fora.'
    default:
      return h
  }
}
