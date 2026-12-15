import {
  type FaiscaCell,
  faiscaFittingTurns,
  faiscaMirrorCells,
  faiscaNearestItem,
  faiscaPointInStroke,
  faiscaSameShape,
} from './geometry'
import {
  type ActivityFaiscaGameState,
  FAISCA_DRAW_REACH,
  type FaiscaGameConfig,
  type FaiscaGameSolution,
  faiscaAssemblyCells,
  faiscaBeadBlanks,
  faiscaChanceAnswer,
  faiscaMonsterMatches,
  faiscaShortestPath,
  faiscaTracePath,
  parseFaiscaGameState,
} from './schemas'

/**
 * Conferência dos jogos da Faísca, só no servidor e sobre a revisão fixada. A devolutiva é curta,
 * para o Zappy falar. `marks` aponta o que a tela destaca (ids de figuras, posições, células).
 */
export type FaiscaGameEvaluation = Readonly<{
  result: 'passed' | 'not_yet'
  feedback: string
  summary: string
  marks?: readonly string[]
}>

const ok = (feedback: string, summary: string): FaiscaGameEvaluation => ({
  result: 'passed',
  feedback,
  summary,
})
const notYet = (feedback: string, summary: string, marks?: string[]): FaiscaGameEvaluation => ({
  result: 'not_yet',
  feedback,
  summary,
  ...(marks?.length ? { marks: marks.slice(0, 60) } : {}),
})

export function evaluateFaiscaGame(
  config: FaiscaGameConfig,
  solution: FaiscaGameSolution,
  rawState: ActivityFaiscaGameState | unknown,
): FaiscaGameEvaluation {
  const { play } = parseFaiscaGameState(config, rawState)
  const done = solution.explanation

  if (
    config.mechanic === 'ninhos' &&
    play.mechanic === 'ninhos' &&
    solution.mechanic === 'ninhos'
  ) {
    const placed = play.nestOf.filter((nest) => nest !== null).length
    if (placed < Math.min(config.birds, config.nests))
      return notYet(
        'Coloque um passarinho em cada ninho que der.',
        `${placed} passarinhos nos ninhos.`,
      )
    if (play.answer === null) return notYet('Agora escolha uma carta.', 'Sem carta.')
    return play.answer === solution.answer
      ? ok(done, `Carta ${play.answer}.`)
      : notYet('Conte de novo, um de cada vez.', `Carta ${play.answer}.`, [`carta-${play.answer}`])
  }
  if (
    config.mechanic === 'barquinho' &&
    play.mechanic === 'barquinho' &&
    solution.mechanic === 'barquinho'
  ) {
    if (play.answer === null) return notYet('Escolha uma carta antes.', 'Sem carta.')
    return play.answer === solution.answer
      ? ok(done, `Previu ${play.answer}.`)
      : notYet('Vamos ver os sapinhos pularem e contar juntos.', `Previu ${play.answer}.`, [
          `carta-${play.answer}`,
        ])
  }
  if (config.mechanic === 'balanca' && play.mechanic === 'balanca') {
    if (play.left !== play.right)
      return notYet(
        'A balança ainda está torta. Passe maçãs do lado mais pesado.',
        `${play.left} e ${play.right}.`,
      )
    if (config.maxMoves !== undefined && play.moves > config.maxMoves)
      return notYet(
        `Equilibrou! Agora tente com só ${config.maxMoves} ${config.maxMoves === 1 ? 'passada' : 'passadas'}.`,
        `${play.moves} passadas.`,
      )
    return ok(done, `${play.left} e ${play.right}, ${play.moves} passadas.`)
  }
  if (config.mechanic === 'colar' && play.mechanic === 'colar' && solution.mechanic === 'colar') {
    const blanks = faiscaBeadBlanks(config)
    if (play.filled.some((value) => value === null))
      return notYet('Ainda tem conta faltando no colar.', 'Colar incompleto.')
    const wrong = blanks.filter(
      (position, index) => play.filled[index] !== solution.block[position % solution.block.length],
    )
    if (wrong.length)
      return notYet(
        'As contas vermelhas não seguem o padrão. Olhe o pedaço que se repete.',
        `${wrong.length} contas fora do padrão.`,
        wrong.map((position) => `conta-${position}`),
      )
    if (config.cut) {
      if (play.cutAfter === null)
        return notYet('Agora corte o colar onde o pedaço termina.', 'Sem corte.')
      if (play.cutAfter !== solution.cutAfter)
        return notYet(
          'Corte bem onde o pedaço que se repete termina.',
          `Corte depois de ${play.cutAfter}.`,
          [`corte-${play.cutAfter}`],
        )
    }
    return ok(done, 'Padrão completo.')
  }
  if (
    config.mechanic === 'encaixe' &&
    play.mechanic === 'encaixe' &&
    solution.mechanic === 'encaixe'
  ) {
    if (play.hole === null) return notYet('Leve a peça até um buraco.', 'Sem buraco.')
    const hole = config.holes.find((item) => item.id === play.hole)
    const holeCells = (hole?.cells ?? []) as FaiscaCell[]
    const piece = config.piece as FaiscaCell[]
    if (play.hole === solution.hole && faiscaFittingTurns(piece, holeCells).includes(play.turns))
      return ok(done, `Encaixou no buraco ${play.hole}.`)
    if (play.hole === solution.hole)
      return notYet('Quase! Gire a peça e tente de novo.', 'Buraco certo, giro diferente.', [
        play.hole,
      ])
    if (
      faiscaFittingTurns(faiscaMirrorCells(piece), holeCells).length &&
      !faiscaSameShape(piece, holeCells)
    )
      return notYet(
        'Esse buraco é espelhado. Girando, a peça nunca cabe nele.',
        'Buraco espelhado.',
        [play.hole],
      )
    return notYet('Essa peça não cabe nesse buraco.', 'Outro buraco.', [play.hole])
  }
  if (
    config.mechanic === 'caminho' &&
    play.mechanic === 'caminho' &&
    solution.mechanic === 'caminho'
  ) {
    const trace = faiscaTracePath(config, play.commands)
    if (trace.blockedAt !== null)
      return notYet(
        `Opa! No passo ${trace.blockedAt + 1} o Zappy bate. Troque essa seta.`,
        'Bateu.',
        [`passo-${trace.blockedAt}`],
      )
    if (!trace.reached)
      return notYet('O Zappy ainda não chegou em casa. Faltam setas.', 'Não chegou.')
    const shortest = faiscaShortestPath(config)
    if (solution.goal === 'shortest' && shortest !== null && play.commands.length > shortest)
      return notYet(
        `Chegou! Mas dá para chegar com ${shortest} setas. Tente um caminho mais curto.`,
        `${play.commands.length} setas.`,
      )
    return ok(done, `${play.commands.length} setas.`)
  }
  if (config.mechanic === 'montagem' && play.mechanic === 'montagem') {
    const tray = config.pieces.filter((piece) => !play.placed.some((pose) => pose.id === piece.id))
    if (tray.length)
      return notYet(
        'Ainda tem peça fora do quadro.',
        'Peças na bandeja.',
        tray.map((p) => p.id),
      )
    const result = faiscaAssemblyCells(config, play.placed)
    if (result.overlap.length)
      return notYet(
        'Tem peça em cima de peça.',
        'Sobreposição.',
        result.overlap.map((key) => `celula-${key}`),
      )
    if (result.outside.length)
      return notYet(
        'Tem pedaço fora do contorno.',
        'Fora do alvo.',
        result.outside.map((key) => `celula-${key}`),
      )
    if (result.holes.length)
      return notYet(
        'Ficou um buraco. Gire uma peça.',
        'Buraco.',
        result.holes.map((key) => `celula-${key}`),
      )
    return ok(done, 'Alvo coberto.')
  }
  if (config.mechanic === 'medir' && play.mechanic === 'medir' && solution.mechanic === 'medir') {
    if (play.offsets[0] !== 0 || play.offsets[1] !== 0)
      return notYet('Para comparar, encoste as duas cobrinhas na parede.', 'Fora da parede.')
    if (config.asks.includes('maior')) {
      if (play.bigger === null) return notYet('Qual cobrinha é maior? Toque nela.', 'Sem escolha.')
      if (play.bigger !== solution.bigger)
        return notYet('Conte os blocos das duas de novo.', 'Escolheu a menor.', [play.bigger])
    }
    if (config.asks.includes('diferenca')) {
      if (play.difference === null)
        return notYet('Quantos blocos a mais? Escolha uma carta.', 'Sem carta.')
      if (play.difference !== solution.difference)
        return notYet('Conte só os blocos que passam da outra.', `Carta ${play.difference}.`, [
          `carta-${play.difference}`,
        ])
    }
    return ok(done, 'Mediu do mesmo começo.')
  }
  if (
    config.mechanic === 'sequencia' &&
    play.mechanic === 'sequencia' &&
    solution.mechanic === 'sequencia'
  ) {
    if (play.slots.some((value) => value === null))
      return notYet('Ainda tem casinha vazia.', 'Casinhas vazias.')
    const intruders = play.slots.filter(
      (value): value is string => value !== null && !solution.order.includes(value),
    )
    if (intruders.length)
      return notYet(
        'Essa figura é de outra história. Tire ela daí.',
        'Intruso na sequência.',
        intruders,
      )
    const wrong = play.slots.filter(
      (value, index): value is string => value !== null && value !== solution.order[index],
    )
    if (wrong.length)
      return notYet(
        'As vermelhas estão fora do lugar. O que acontece antes?',
        `${wrong.length} fora do lugar.`,
        wrong,
      )
    return ok(done, 'Ordem certa.')
  }
  if (
    config.mechanic === 'pistas' &&
    play.mechanic === 'pistas' &&
    solution.mechanic === 'pistas'
  ) {
    if (play.crossed.includes(solution.hidden))
      return notYet('Opa! Você riscou um que combina com todas as pistas.', 'Riscou o escondido.', [
        solution.hidden,
      ])
    const left = config.monsters.filter((item) => !play.crossed.includes(item.id))
    if (left.length > 1)
      return notYet('Ainda dá para riscar mais monstrinhos.', `${left.length} sobrando.`)
    if (config.askUseless) {
      if (play.useless === null)
        return notYet('Qual pista não ajudou em nada? Toque nela.', 'Sem pista.')
      if (play.useless !== solution.useless) {
        const clueItem = config.clues.find((item) => item.id === play.useless)
        const removes =
          clueItem && config.monsters.some((item) => !faiscaMonsterMatches(item, clueItem))
        return notYet(
          removes
            ? 'Essa pista tirou alguém. Procure a que não tirou ninguém.'
            : 'Olhe de novo as pistas.',
          'Outra pista.',
          [play.useless],
        )
      }
    }
    return ok(done, 'Achou o monstrinho.')
  }
  if (
    config.mechanic === 'sorteio' &&
    play.mechanic === 'sorteio' &&
    solution.mechanic === 'sorteio'
  ) {
    const wrong = config.questions.flatMap((_, index) =>
      play.answers[index] !== solution.answers[index] ? [`pergunta-${index}`] : [],
    )
    if (play.answers.some((value) => value === null))
      return notYet('Responda olhando o saquinho.', 'Sem resposta.')
    if (wrong.length)
      return notYet('Olhe bem o que tem dentro do saquinho.', 'Resposta diferente.', wrong)
    const bag = config.bag.filter((_, index) => play.kept[index])
    if (config.arrange) {
      if (bag.length === 0)
        return notYet('Saquinho vazio não dá nada! Ponha uma de volta.', 'Vazio.')
      if (faiscaChanceAnswer(bag, config.arrange) !== 'certeza')
        return notYet('Ainda pode sair outra coisa. Tire o que não serve.', 'Saquinho misturado.')
    }
    if (play.draws.length < config.draws)
      return notYet(
        `Agora teste: toque em Tirar ${config.draws} vezes.`,
        `${play.draws.length} sorteios.`,
      )
    return ok(done, `${play.draws.length} sorteios.`)
  }
  if (
    config.mechanic === 'desenho' &&
    play.mechanic === 'desenho' &&
    solution.mechanic === 'desenho'
  ) {
    if (config.rule.kind === 'grupos') {
      const size = config.rule.size
      const groups = play.strokes
        .map((stroke) =>
          config.items
            .filter((item) => faiscaPointInStroke([item.x, item.y], stroke))
            .map((item) => item.id),
        )
        .filter((group) => group.length > 0)
      const count = new Map<string, number>()
      for (const group of groups)
        for (const item of group) count.set(item, (count.get(item) ?? 0) + 1)
      const twice = [...count].filter(([, n]) => n > 1).map(([item]) => item)
      if (twice.length)
        return notYet(
          'Essa está em duas rodinhas. Cada uma fica numa rodinha só.',
          'Repetida.',
          twice,
        )
      const bad = groups.find((group) => group.length !== size)
      if (bad)
        return notYet(
          `Essa rodinha tem ${bad.length}. As rodinhas são de ${size}.`,
          'Grupo de outro tamanho.',
          bad,
        )
      const loose = config.items.filter((item) => !count.has(item.id)).map((item) => item.id)
      if (loose.length >= size)
        return notYet(
          groups.length
            ? 'Ainda dá para fazer mais uma rodinha.'
            : 'Faça rodinhas em volta das figuras.',
          `${loose.length} soltas.`,
          loose,
        )
      if (config.rule.askRemainder) {
        if (play.remainder === null)
          return notYet('Quantas ficaram fora das rodinhas?', 'Sem carta.', loose)
        if (play.remainder !== solution.remainder)
          return notYet(
            'Conte as que ficaram fora das rodinhas.',
            `Carta ${play.remainder}.`,
            loose,
          )
      }
      return ok(done, `${groups.length} grupos de ${size}.`)
    }
    const { from, to } = config.rule
    const pairs: [string, string][] = []
    const used = new Set<string>()
    for (const stroke of play.strokes) {
      const first = stroke[0]
      const last = stroke[stroke.length - 1]
      if (!first || !last) continue
      const a = config.items[faiscaNearestItem(first, config.items, FAISCA_DRAW_REACH)]
      const b = config.items[faiscaNearestItem(last, config.items, FAISCA_DRAW_REACH)]
      if (!a || !b || a.picture === b.picture || used.has(a.id) || used.has(b.id)) continue
      if (![from, to].includes(a.picture) || ![from, to].includes(b.picture)) continue
      used.add(a.id)
      used.add(b.id)
      pairs.push([a.id, b.id])
    }
    const expected = Math.min(
      config.items.filter((item) => item.picture === from).length,
      config.items.filter((item) => item.picture === to).length,
    )
    if (pairs.length < expected)
      return notYet('Ligue cada um com um par, uma linha para cada.', `${pairs.length} pares.`, [
        ...used,
      ])
    if (play.more === null) return notYet('Sobrou alguém sem par? Quem tem mais?', 'Sem escolha.')
    if (play.more !== solution.more)
      return notYet('Olhe quem ficou sem par.', 'Escolheu o grupo menor.', [`mais-${play.more}`])
    return ok(done, `${pairs.length} pares.`)
  }
  if (
    config.mechanic === 'cubos3d' &&
    play.mechanic === 'cubos3d' &&
    solution.mechanic === 'cubos3d'
  ) {
    if (play.answer === null) return notYet('Escolha uma carta.', 'Sem carta.')
    if (play.answer === solution.answer) return ok(done, `${play.answer} cubinhos.`)
    return notYet(
      play.answer < solution.answer
        ? 'Tem mais! Alguns estão escondidos. Gire ou separe.'
        : 'Contou demais. Separe e conte um por um.',
      `Carta ${play.answer}.`,
      [`carta-${play.answer}`],
    )
  }
  throw new Error('A resposta não corresponde ao jogo fixado.')
}
