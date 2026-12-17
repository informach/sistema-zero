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

// A dica para a justificativa fica no caderno. Aqui só tratamos montagens ainda incompletas.
export function orientarIntermediario(
  kind: string,
  hint: string,
  play: ConstructorPlay,
  solution: ConstructorSolution,
) {
  const v = play.values
  const [x = 0, y = 0] = v
  const [a = 0, b = 0] = solution.accepted[0] ?? []
  switch (kind) {
    case 'trade':
      return !x
        ? 'Leo não quer a pipa. A banca quer comprá-la.'
        : !y
          ? 'Confira o saldo. Se faltar, desfaça a venda.'
          : 'Sobrou menos que a meta. Devolva a bola e reveja a venda.'
    case 'payPix':
      return x < a
        ? 'A loja ainda recebeu menos de R$ 12. Complete o pagamento.'
        : 'Passou de R$ 12. Use a seta de volta para ajustar o Pix de treino.'
    case 'bikePlan':
      return !x
        ? 'O pneu continua furado. Qual serviço resolve isso?'
        : 'A bicicleta está pronta. Retire um extra para manter a reserva.'
    case 'fraction':
      return v.filter(Boolean).length < (solution.accepted[0] ?? []).filter(Boolean).length
        ? 'Ainda falta. Observe quanto vale cada parte.'
        : 'Você separou demais. Retire uma parte.'
    case 'discount':
      return !x
        ? 'Aplique o aumento primeiro.'
        : y < 0
          ? 'Escolha sobre qual preço calcular o desconto.'
          : 'O preço de antes já mudou. Veja a nova etiqueta.'
    case 'village':
      return x !== 4 && x !== 8
        ? 'Confira se o valor menor, somado a ele mesmo, dá o maior.'
        : 'Compare a soma com a renda do começo.'
    case 'tenths':
      return x !== a
        ? 'Observe quantos blocos representam 80% da faixa.'
        : 'A faixa inteira vale 10%. Qual é o valor de oito blocos?'
    case 'payout':
      return x !== a
        ? 'Complete o calendário de cinco anos. Cada linha tem 12 meses.'
        : 'Qual título paga por esse período?'
    case 'fund':
    case 'inspect':
    case 'maturity':
      return x !== 3
        ? 'Abra os dois cartões para comparar.'
        : y < 0
          ? 'Agora escolha uma das opções.'
          : hint
    case 'indexMix':
      return y !== 3
        ? 'Experimente também a outra mudança e observe o contrato.'
        : 'Desligue a mudança que não mexe no contrato.'
    case 'window':
      return x === 0
        ? 'Há mais um horário aberto antes da pausa.'
        : x >= 4
          ? 'O serviço voltou depois das 15h. Antecipe o resgate.'
          : x >= 2
            ? 'Esse horário está dentro da pausa. Volte até um horário aberto.'
            : 'Marque o horário escolhido para agendar o resgate.'
    case 'limit':
      return y
        ? 'O banco Lua está em outro grupo. Retire o valor dele.'
        : !x || !v[2]
          ? 'Procure o grupo Sol nos dois aplicativos.'
          : 'Calcule só a diferença entre o total do grupo e R$ 250 mil.'
    case 'rent':
      return v.slice(0, 3).filter(Boolean).length !== 2
        ? 'Deixe apenas uma sala vazia. As outras devem estar alugadas.'
        : 'Compare os aluguéis de agora com R$ 30.'
    case 'race':
      return x !== a
        ? 'Avance até a rodada pedida e compare os saldos.'
        : y < 0
          ? 'Marque uma base de cálculo.'
          : 'Volte uma rodada. Anote o saldo dos juros compostos e avance de novo.'
    case 'growth':
      return x === a ? 'Experimente outra base antes de decidir.' : hint
    case 'time':
      return (x && !a) || (y && !b)
        ? 'Um plano marcado só libera depois do prazo. Confira as datas.'
        : 'Veja se há mais algum plano disponível a tempo.'
    case 'date':
      return x !== a ? 'Compare a data da missão com a linha do tempo.' : hint
    case 'ledger':
      return v.some((value, i) => value && !solution.accepted[0]?.[i])
        ? 'Um dos valores marcados não entra na conta. ' + hint
        : 'Ainda falta um movimento. ' + hint
    default:
      return orientarNovaTentativa(kind, hint, play, solution)
  }
}
