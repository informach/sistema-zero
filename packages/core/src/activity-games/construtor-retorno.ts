import type { ConstructorPlay, ConstructorSolution } from './construtor-financas'
import { advancedGames, type ConstructorConfig } from './construtor-financas'

/** O engano, com a ficha que a criança pôs. A dica da rodada fica para o botão Dica e para o erro seguinte. */
export function reverFicha(
  lugar: number,
  ficha: readonly string[] | undefined,
  dica: string,
  ordem = false,
) {
  const onde = `Reveja ${ordem ? 'a etapa' : 'o bilhete'} ${lugar}. `
  if (!ficha) return onde + dica
  const [, nome = '', texto = ''] = ficha
  return (
    onde +
    `Você pôs a ficha ${nome}: “${texto.replace(/\.$/, '')}”. ` +
    (ordem ? 'Isso vem agora?' : 'Combina com esse bilhete?')
  )
}
type Fichas = readonly (readonly string[])[]

// Chamado somente no avaliador, depois de conferir todas as combinações aceitas.
export function orientarNovaTentativa(
  kind: string,
  hint: string,
  play: ConstructorPlay,
  solution: ConstructorSolution,
  fichas?: Fichas,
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
        : `Passou R$ ${-delta}. Toque nas peças que você pôs para tirar.`
    }
    case 'pix':
      return x > a
        ? 'Dedé recebeu mais do que precisava. Devolva um pouco.'
        : 'Veja quanto já chegou à conta de Dedé. Envie mais um pouco.'
    case 'chart':
      return `O ponto do dia ${x + 1} não é o mais alto. Veja se a linha sobe mais em outro dia.`
    case 'link': {
      const i = v.findIndex((value, index) => value !== target[index])
      return reverFicha(i + 1, fichas?.[v[i] ?? -1], hint)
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
      return (v[2] ?? -1) < 0
        ? 'As cestas estão prontas. Agora escolha uma loja.'
        : 'As duas lojas têm produto suficiente. Compare os totais com o frete.'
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
          ? `Ainda ${b - y === 1 ? 'falta' : 'faltam'} ${b - y} no cofrinho.`
          : 'Devolva o que passou da meta.'
    case 'prices':
      return !v.slice(0, 3).every(Boolean)
        ? 'Ainda há preços antigos. Toque em cada etiqueta que falta.'
        : (v[3] ?? -1) < 0
          ? 'As etiquetas estão certas. Falta marcar o que aconteceu com o total.'
          : 'Compare o total da cesta com os R$ 12 de antes.'
    case 'ledger':
      return v.some((value, i) => value && !target[i])
        ? 'Confira o dia e o sinal de cada recibo marcado. Um deles não entra nesta conta.'
        : 'Ainda falta um recibo. Confira o que entrou e o que saiu.'
    case 'plans':
      return x !== 3
        ? 'Abra os dois planos para comparar as datas antes de escolher.'
        : y < 0
          ? 'Você abriu os dois planos. Falta escolher um deles.'
          : hint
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
  fichas?: Fichas,
) {
  const v = play.values
  const [x = 0, y = 0] = v
  const [a = 0, b = 0] = solution.accepted[0] ?? []
  switch (kind) {
    case 'trade':
      return !x
        ? 'Dedé não quer a pipa. A banca quer comprá-la.'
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
        : y < 0
          ? 'A divisão está certa. Falta marcar se o total mudou.'
          : 'Compare a soma com a renda do começo.'
    case 'tenths':
      return x !== a
        ? 'Observe quantos blocos representam 80% da faixa.'
        : y < 0
          ? 'Os blocos estão certos. Falta escolher a taxa.'
          : 'A faixa inteira vale 10%. Qual é o valor de oito blocos?'
    case 'payout':
      return x !== a
        ? 'Complete o calendário de cinco anos. Cada linha tem 12 meses.'
        : y < 0
          ? 'O calendário está certo. Falta escolher o título.'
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
          : (v[3] ?? -1) < 0
            ? 'Os valores do grupo Sol estão certos. Falta marcar quanto passou do limite.'
            : 'Calcule só a diferença entre o total do grupo e R$ 250 mil.'
    case 'rent':
      return v.slice(0, 3).filter(Boolean).length !== 2
        ? 'Deixe apenas uma sala vazia. As outras devem estar alugadas.'
        : (v[3] ?? -1) < 0
          ? 'As salas estão certas. Falta marcar o que aconteceu com a renda.'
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
      return x !== a
        ? 'Compare a data da missão com a linha do tempo.'
        : y < 0
          ? 'O dia está certo. Falta marcar se o rendimento já entrou.'
          : hint
    case 'ledger':
      return v.some((value, i) => value && !solution.accepted[0]?.[i])
        ? 'Um dos valores marcados não entra na conta. ' + hint
        : 'Ainda falta um valor. ' + hint
    default:
      return orientarNovaTentativa(kind, hint, play, solution, fichas)
  }
}

export function orientarAvancado(
  config: ConstructorConfig,
  play: ConstructorPlay,
  solution: ConstructorSolution,
) {
  const { game, round } = config
  const scene = advancedGames[game - 1]?.rounds[round - 1]
  if (!scene) throw Error('Rodada desconhecida.')
  const { kind, h, visual } = scene
  const v = play.values
  const [x = 0, y = 0] = v
  const target = solution.accepted[0] ?? []
  const [a = 0, b = 0] = target
  const i = v.findIndex((value, index) => value !== target[index])
  switch (kind) {
    case 'measure':
      if (game === 1) {
        const total = 5 * x + 10 * y,
          goal = round === 1 ? 20 : 35
        return total === goal
          ? 'O valor está certo. Troque duas notas de R$ 5 por uma de R$ 10.'
          : total > goal
            ? 'O total passou do valor inicial. Retire uma nota.'
            : `A carteira ainda vale menos que R$ ${goal}. Acrescente uma nota.`
      }
      if (game === 7 && visual && 'labels' in visual)
        return 'Confira a fração na ' + visual.labels?.[i]?.toLowerCase() + '.'
      return game === 14 && round === 2 && x >= 10 ? 'Use menos de dez pães.' : h
    case 'compare':
      if (x < 0 && y < 0) return 'Escolha um valor em cada quadro.'
      if (v.includes(-1))
        return x < 0 ? 'Complete o primeiro quadro.' : 'Complete o segundo quadro.'
      return (x === a ? 'Confira o segundo quadro. ' : 'Confira o primeiro quadro. ') + h
    case 'pair':
      return v.includes(-1)
        ? 'Ainda falta escolher em uma linha.'
        : (x === a ? 'Reveja a segunda linha. ' : 'Reveja a primeira linha. ') + h
    case 'review':
      return v.filter(Boolean).length === 2
        ? h
        : 'O relatório precisa de duas frases. Toque para incluir ou retirar.'
    case 'link': {
      const card = v[i] ?? -1
      if (card < 0) return `Falta preencher o bilhete ${i + 1}.`
      return reverFicha(i + 1, 'rows' in scene ? scene.rows?.[card] : undefined, h, round === 3)
    }
    case 'ledger': {
      const item = v.findIndex((value, index) => value && !target[index])
      return item >= 0 && visual && 'arr' in visual
        ? `Revise o item “${visual.arr?.[item]?.[1]}”. Ele entra nesta conta?`
        : h
    }
    case 'rent':
      return v.slice(0, 3).filter(Boolean).length !== 1
        ? 'Deixe apenas uma sala alugada e as outras vazias.'
        : (v[3] ?? -1) < 0
          ? 'As salas estão certas. Falta marcar o que aconteceu com a renda.'
          : 'Compare os aluguéis de agora com R$ 30.'
    case 'discount':
      if (round === 2)
        return !x
          ? 'Comece pelo desconto.'
          : y < 0
            ? 'Qual preço aparece depois do desconto?'
            : 'Agora o produto custa menos. Use o preço atualizado.'
      break
    case 'split':
      if (round === 2)
        return x < 4
          ? 'O lanche precisa de ao menos quatro.'
          : y < 5
            ? 'Falta completar a reserva da viagem.'
            : x + y < 11
              ? 'Separe mais uma sem gastar a última moeda.'
              : 'Devolva uma moeda.'
      if (round === 3)
        return x !== a ? 'Reveja a quantidade do lanche.' : 'Reveja a reserva da viagem.'
      return x !== a
        ? x > a
          ? 'Devolva uma moeda do lanche.'
          : 'Falta dinheiro para o lanche.'
        : y > b
          ? 'Você guardou além da meta.'
          : 'Ainda falta dinheiro na meta.'
    case 'result':
      if (x === 3)
        return (
          (y < b ? 'Aumente' : 'Diminua') +
          ' o resultado. Confira o preço do final ' +
          (round === 2 ? 'B' : 'A') +
          ' e o dividendo.'
        )
      return 'Abra os dois finais antes de concluir.'
    case 'time':
      if (round === 3)
        return y
          ? 'O plano B tem ganho maior, mas compare a data com o limite.'
          : 'Observe a data de liberação do plano A.'
      break
    case 'shop':
      if (i === 0 || i === 1)
        return (
          'Na loja ' +
          (i ? 'B' : 'A') +
          ((v[i] ?? 0) > (target[i] ?? 0) ? ' dá para tirar um pacote.' : ' ainda falta produto.')
        )
      if (round === 3)
        return v[2] === -1
          ? 'Escolha a loja com o menor total.'
          : 'Compare os gastos no caixa, incluindo os itens que sobraram.'
      return v[2] === -1
        ? 'As cestas estão prontas. Agora escolha uma loja.'
        : 'Compare os totais com a entrega. A outra loja custa menos.'
    case 'power':
      return x < a
        ? 'Ainda cabe mais um livro. Veja o preço atual.'
        : 'O preço passa do saldo. Retire um livro.'
    case 'inspect':
      return x < 3
        ? 'Abra as duas pistas para poder comparar.'
        : y < 0
          ? 'Escolha uma das duas pistas.'
          : h
    case 'weeks':
      if (x < a && visual && 'd' in visual)
        return `Faltam R$ ${visual.a - visual.b - x * visual.d}. Avance uma semana.`
      return 'A meta já foi atingida antes. Volte uma semana.'
    case 'growth':
      if (round === 2 && [1, 2, 4].filter((bit) => y & bit).length < 2)
        return 'Experimente outra base antes de decidir.'
      if (visual && 'gain' in visual && visual.opts?.[x] === visual.gain)
        return 'Você escolheu apenas o primeiro ganho. Procure o valor que rende.'
      return game === 10
        ? 'O dinheiro que rendeu também entra no saldo.'
        : 'Confira a regra simples. O valor de referência fica igual.'
  }
  return orientarIntermediario(kind, h, play, solution)
}
