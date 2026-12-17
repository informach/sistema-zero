import type { ConstructorPlay, ConstructorSolution } from './construtor-financas'

// Chamado somente no avaliador, depois de conferir todas as combinações aceitas.
export function orientarNovaTentativa(
  kind: string,
  hint: string,
  play: ConstructorPlay,
  solution: ConstructorSolution,
) {
  const target = solution.accepted[0]
  if (!target) return hint
  const v = play.values
  const [x = 0, y = 0] = v
  const [a = 0, b = 0] = target
  const price = ([one = 0, two = 0, five = 0]: readonly number[]) => one + two * 2 + five * 5
  const count = (values: readonly number[]) => values.filter(Boolean).length
  switch (kind) {
    case 'pay': {
      const delta = price(target) - price(v)
      if (delta === 0)
        return 'O total está certo. Troque moedas por notas para usar até três peças.'
      return delta > 0
        ? `Ainda falta R$ ${delta}. Escolha outra peça.`
        : `Devolva R$ ${-delta} ao tocar nas peças do caixa.`
    }
    case 'pix':
      return x > a
        ? 'Leo recebeu mais do que precisava. Devolva um pouco.'
        : 'Veja quanto já chegou à conta de Leo. Envie mais um pouco.'
    case 'link': {
      const i = v.findIndex((value, index) => value !== target[index])
      return `Reveja o bilhete ${i + 1}. ${hint}`
    }
    case 'weeks':
      return x > a
        ? 'Você esperou além do necessário. Volte uma semana.'
        : 'Ainda falta dinheiro para a meta. Avance no calendário.'
    case 'shop': {
      for (const i of [0, 1]) {
        const label = i ? 'B' : 'A'
        const difference = (v[i] ?? 0) - (target[i] ?? 0)
        if (difference < 0) return `Na loja ${label} ainda falta produto. Adicione outro pacote.`
        if (difference > 0) return `Na loja ${label} dá para tirar um pacote. Confira a quantidade.`
      }
      return 'As duas lojas têm produto suficiente. Compare os totais com o frete.'
    }
    case 'fraction':
      return count(v) < count(target)
        ? 'Marque mais uma parte. Veja se o pedido é o desconto ou o que fica.'
        : 'Você marcou demais. Toque em uma parte para retirá-la.'
    case 'bill':
      return x < a ? 'Ainda faltam parcelas no calendário.' : 'Você contou parcelas além do acordo.'
    case 'power':
      return x > a
        ? 'O total passou do saldo. Retire um livro.'
        : 'Ainda cabe mais um livro. Compare com o preço de hoje.'
    case 'result':
      return x !== 3
        ? 'Abra os dois finais para comparar.'
        : `${y < b ? 'Aumente' : 'Diminua'} o resultado. Inclua o preço de compra na conta.`
    case 'split':
      return x !== a
        ? `No lanche, ${x < a ? 'coloque mais' : 'devolva'} ${Math.abs(x - a)}.`
        : y < b
          ? `Ainda faltam ${b - y} no cofrinho.`
          : 'Devolva o que passou da meta.'
    case 'prices':
      return v.slice(0, 3).every(Boolean)
        ? 'Compare o total da cesta com os R$ 12 de antes.'
        : 'Ainda há preços antigos. Toque em cada etiqueta que falta.'
    case 'ledger':
      return v.some((value, i) => value && !target[i])
        ? 'Confira o dia e o sinal de cada recibo marcado. Um deles não entra nesta conta.'
        : 'Ainda falta um recibo. Confira o que entrou e o que saiu.'
    case 'plans':
      return x === 3 ? hint : 'Abra os dois planos para comparar as datas antes de escolher.'
    case 'race':
      return x < a
        ? 'Os saldos ainda empatam. Avance mais uma rodada.'
        : 'Eles já eram diferentes antes. Volte uma rodada e compare.'
    default:
      return hint
  }
}
