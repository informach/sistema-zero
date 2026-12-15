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
  FAISCA_CARD_LETTERS,
  FAISCA_DRAW_REACH,
  FAISCA_TRAIN_PICTURES,
  FAISCA_WEEK_DAYS,
  type FaiscaGameConfig,
  type FaiscaGameSolution,
  faiscaAssemblyCells,
  faiscaBeadBlanks,
  faiscaBusDelta,
  faiscaChanceAnswer,
  faiscaCubesMissing,
  faiscaEncaixePieces,
  faiscaHouseClueHolds,
  faiscaMirrorExpected,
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
  const state = parseFaiscaGameState(config, rawState)
  const { play } = state
  const done = solution.explanation

  // Cartão de desafio: só a alternativa conta; o brinquedo é apoio e não é conferido.
  if (config.card && solution.card) {
    const choice = state.choice ?? null
    const tested = state.tested ? ' Testou no brinquedo.' : ''
    if (choice === null)
      return notYet('Escolha uma das cartas, de A até E.', `Sem escolha.${tested}`)
    const letter = FAISCA_CARD_LETTERS[choice]
    if (choice === solution.card.answer) return ok(done, `Cartão ${letter}.${tested}`)
    return notYet(
      solution.card.reasons[choice] || 'Olhe a figura de novo, com calma.',
      `Cartão ${letter}.${tested}`,
      [`opcao-${choice}`],
    )
  }

  if (
    config.mechanic === 'ninhos' &&
    play.mechanic === 'ninhos' &&
    solution.mechanic === 'ninhos'
  ) {
    const placed = play.nestOf.filter((nest) => nest !== null).length
    const per = config.perNest ?? 1
    const room = config.nests * per
    if (placed < Math.min(config.birds, room)) {
      if (per === 1)
        return notYet(
          'Coloque um passarinho em cada ninho que der.',
          `${placed} passarinhos nos ninhos.`,
        )
      const hungry = Array.from({ length: config.nests }, (_, nest) => nest).filter(
        (nest) => play.nestOf.filter((value) => value === nest).length < per,
      )
      return notYet(
        `Cada filhote come ${per === 2 ? 'duas' : 'três'}. Dê comida até não dar mais.`,
        `${placed} minhocas dadas.`,
        hungry.map((nest) => `ninho-${nest}`),
      )
    }
    if (config.question === 'alimentar') return ok(done, 'Todos comeram.')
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
    if (play.answer === solution.answer) return ok(done, `Previu ${play.answer}.`)
    const bus = config.theme === 'onibus'
    const startAndEnd = config.start + faiscaBusDelta(config)
    const allIn = (config.stops ?? []).reduce((sum, stop) => sum + stop.in, config.start)
    const feedback =
      bus &&
      config.stops?.some((stop) => stop.in > 0 && stop.in === stop.out) &&
      play.answer === allIn
        ? 'Quem entra e sai na mesma parada não muda nada. Veja a viagem!'
        : bus
          ? 'Vamos ver a viagem parada por parada e contar juntos.'
          : 'Vamos ver os sapinhos pularem e contar juntos.'
    return notYet(
      startAndEnd === play.answer && config.ask === 'inicio'
        ? 'Esse é o número depois das paradas. E antes?'
        : feedback,
      `Previu ${play.answer}.`,
      [`carta-${play.answer}`],
    )
  }
  if (config.mechanic === 'balanca' && play.mechanic === 'balanca' && config.melons) {
    const heavy = config.melons.count * config.melons.weight + config.left
    if (play.right < heavy)
      return notYet(
        `Ainda está leve deste lado. Lembre: uma melancia pesa como ${config.melons.weight} maçãs.`,
        `${play.right} maçãs para ${heavy}.`,
      )
    if (play.right > heavy)
      return notYet(
        'Passou! Tire maçãs até a balança ficar reta.',
        `${play.right} maçãs para ${heavy}.`,
      )
    return ok(done, `${play.right} maçãs.`)
  }
  if (config.mechanic === 'balanca' && play.mechanic === 'balanca') {
    if (play.left !== play.right)
      return notYet(
        'A balança ainda pende. Qual lado está mais pesado?',
        `${play.left} e ${play.right}.`,
      )
    if (config.maxMoves !== undefined && play.moves > config.maxMoves)
      return notYet(
        'Ficou reta! Mas dá para passar MENOS maçãs. Recomece e tente.',
        `${play.moves} passadas.`,
      )
    return ok(done, `${play.left} e ${play.right}, ${play.moves} passadas.`)
  }
  if (
    config.mechanic === 'colar' &&
    play.mechanic === 'colar' &&
    solution.mechanic === 'colar' &&
    config.train?.flag !== undefined
  ) {
    const flag = config.train.flag
    const expected = solution.block[(flag - 1) % solution.block.length]
    if (play.flag == null) return notYet('Toque na figura do vagão da bandeira.', 'Sem figura.')
    if (play.flag === expected) return ok(done, `Vagão ${flag}.`)
    const name = (color: string) =>
      FAISCA_TRAIN_PICTURES[color as keyof typeof FAISCA_TRAIN_PICTURES] ?? color
    return notYet(
      `Não é ${name(play.flag)}. Ache o pedaço que se repete e continue o trem até a bandeira.`,
      `Escolheu ${name(play.flag)}.`,
      [`figura-${play.flag}`],
    )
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
    const pieces = faiscaEncaixePieces(config)
    if (play.hole === null)
      return notYet(
        pieces.length > 1 ? 'Leve uma das peças até o buraco.' : 'Leve a peça até um buraco.',
        'Sem buraco.',
      )
    const hole = config.holes.find((item) => item.id === play.hole)
    const holeCells = (hole?.cells ?? []) as FaiscaCell[]
    const chosen = pieces.find((item) => item.id === (play.piece ?? pieces[0]?.id))
    const piece = (chosen?.cells ?? []) as FaiscaCell[]
    const rightPiece = (solution.piece ?? pieces[0]?.id) === chosen?.id
    if (pieces.length > 1 && !rightPiece) {
      const mirrored =
        faiscaFittingTurns(faiscaMirrorCells(piece), holeCells).length > 0 &&
        !faiscaSameShape(piece, holeCells)
      return notYet(
        mirrored
          ? 'Essa peça é espelhada! Girar não adianta. Tente a outra.'
          : 'Essa peça não cabe no buraco. Tente a outra.',
        mirrored ? 'Peça espelhada.' : 'Outra peça.',
        [chosen?.id ?? play.hole],
      )
    }
    if (play.hole === solution.hole && faiscaFittingTurns(piece, holeCells).includes(play.turns))
      return ok(done, `Encaixou no buraco ${play.hole}.`)
    if (play.hole === solution.hole)
      return notYet(
        'Quase! Gire a peça para ela ficar igual ao buraco.',
        'Buraco certo, giro diferente.',
        [play.hole],
      )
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
    const stops = config.waypoints ?? []
    const missed = stops.flatMap((stop, index) => (trace.visited.includes(index) ? [] : [stop]))
    if (missed.length)
      return notYet(
        `Chegou, mas não passou pela ${missed[0]?.picture === 'flor' ? 'flor' : 'maçã'}. Tente outro caminho.`,
        'Pulou uma parada.',
        missed.map((stop) => `parada-${stop.x},${stop.y}`),
      )
    const shortest = faiscaShortestPath(config)
    if (solution.goal === 'shortest' && shortest !== null && play.commands.length > shortest)
      return notYet(
        `Chegou! Mas usou ${play.commands.length} setas. Dá para usar menos?`,
        `${play.commands.length} setas.`,
      )
    return ok(done, `${play.commands.length} setas.`)
  }
  if (config.mechanic === 'montagem' && play.mechanic === 'montagem') {
    const tray = config.pieces.filter((piece) => !play.placed.some((pose) => pose.id === piece.id))
    if (tray.length && !config.spare)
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
    const blocked = new Set((config.blocked ?? []).map(([x, y]) => `${x},${y}`))
    const onBlocked = result.outside.filter((key) => blocked.has(key))
    if (onBlocked.length)
      return notYet(
        'Esse cantinho cinza já está ocupado.',
        'Em cima da casa ocupada.',
        onBlocked.map((key) => `celula-${key}`),
      )
    if (result.outside.length)
      return notYet(
        'Tem pedaço fora do contorno.',
        'Fora do alvo.',
        result.outside.map((key) => `celula-${key}`),
      )
    if (result.holes.length && config.spare)
      return notYet(
        play.placed.length
          ? 'Ainda tem buraco. Talvez outra peça sirva melhor.'
          : 'Escolha as peças que servem e cubra o lugar tracejado.',
        'Buraco.',
        result.holes.map((key) => `celula-${key}`),
      )
    if (result.holes.length)
      return notYet(
        'Ficou um buraco. Gire uma peça.',
        'Buraco.',
        result.holes.map((key) => `celula-${key}`),
      )
    return ok(done, 'Alvo coberto.')
  }
  if (
    config.mechanic === 'medir' &&
    play.mechanic === 'medir' &&
    solution.mechanic === 'medir' &&
    config.units &&
    config.snakes
  ) {
    const { units, snakes } = config
    if (config.fill) {
      const filled = play.filled ?? [0, 0]
      for (const index of [0, 1] as const) {
        const need = snakes[index].length / units[index]
        const word = units[index] === 1 ? 'pequenos' : 'grandes'
        if (filled[index] < need)
          return notYet(
            `Cubra a fita ${index === 0 ? 'de cima' : 'de baixo'} toda, com blocos ${word}.`,
            'Fita incompleta.',
            [`fita-${index}`],
          )
        if (filled[index] > need)
          return notYet('Passou do fim da fita. Tire um bloco.', 'Bloco a mais.', [`fita-${index}`])
      }
    }
    if (config.asks.includes('quantos')) {
      if (play.count == null)
        return notYet('Quantos blocos grandes? Escolha uma carta.', 'Sem carta.')
      if (play.count !== solution.count)
        return notYet(
          'Conte os blocos grandes na fita. Cada grande vale dois pequenos.',
          `Carta ${play.count}.`,
          [`carta-${play.count}`],
        )
    }
    if (config.asks.includes('maior')) {
      if (play.bigger === null) return notYet('Qual é mais comprida? Toque nela.', 'Sem escolha.')
      if (play.bigger !== solution.bigger)
        return notYet(
          'Cuidado: os blocos não são do mesmo tamanho. Meça as duas com o mesmo bloco.',
          'Comparou só os números.',
          [play.bigger],
        )
    }
    return ok(done, 'Mediu com blocos.')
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
    solution.mechanic === 'sorteio' &&
    config.compareWith
  ) {
    if (play.pick == null) return notYet('Toque no saquinho escolhido.', 'Sem escolha.')
    if (play.pick === solution.pick) return ok(done, `Saquinho ${play.pick === 0 ? 'A' : 'B'}.`)
    return notYet(
      'Conte as estrelas e as luas de cada saquinho. Onde as estrelas ganham?',
      `Saquinho ${play.pick === 0 ? 'A' : 'B'}.`,
      [`saquinho-${play.pick}`],
    )
  }
  if (config.mechanic === 'sorteio' && play.mechanic === 'sorteio' && config.equalize) {
    const table = config.equalize
    const bag = [
      ...config.bag.filter((_, index) => play.kept[index]),
      ...table.filter((_, index) => play.added?.[index]),
    ]
    const stars = bag.filter((item) => item === 'estrela').length
    const moons = bag.length - stars
    if (!stars || !moons)
      return notYet('Precisa ter estrela e lua no saquinho.', `${stars} e ${moons}.`)
    if (stars !== moons)
      return notYet(
        stars > moons
          ? 'A estrela ainda ganha. Ponha lua ou tire estrela.'
          : 'A lua ainda ganha. Ponha estrela ou tire lua.',
        `${stars} estrelas e ${moons} luas.`,
      )
    return ok(done, `${stars} estrelas e ${moons} luas.`)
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
    if (config.target) {
      const missing = faiscaCubesMissing(config)
      return notYet(
        play.answer === config.cubes.length
          ? 'Esses são os que já estão lá. Quantos faltam?'
          : play.answer < missing
            ? 'Tem buraco escondido! Gire e olhe atrás e em cima.'
            : 'Contou demais. Ponha um cubinho em cada buraco e conte.',
        `Carta ${play.answer}.`,
        [`carta-${play.answer}`],
      )
    }
    return notYet(
      play.answer < solution.answer
        ? 'Tem mais! Alguns estão escondidos. Gire ou separe.'
        : 'Contou demais. Separe e conte um por um.',
      `Carta ${play.answer}.`,
      [`carta-${play.answer}`],
    )
  }
  if (config.mechanic === 'espelho' && play.mechanic === 'espelho' && config.mode === 'pintar') {
    const expected = faiscaMirrorExpected(config)
    const key = (item: { x: number; y: number }) => `${item.x},${item.y}`
    const want = new Map(expected.map((item) => [key(item), item.color]))
    const copy = new Set(config.cells.map((item) => key({ x: item.x + config.columns, y: item.y })))
    const painted = play.painted
    if (
      painted.length === config.cells.length &&
      painted.every((item) => copy.has(key(item))) &&
      painted.some((item) => !want.has(key(item)))
    )
      return notYet(
        'Você copiou igual. No espelho fica virado!',
        'Copiou.',
        painted.map((item) => `quadro-${key(item)}`),
      )
    const wrong = painted.filter((item) => want.get(key(item)) !== item.color)
    if (wrong.length)
      return notYet(
        wrong.some((item) => want.has(key(item)))
          ? 'Olhe a cor desse quadradinho no espelho.'
          : 'Esses não aparecem no espelho. Olhe a mesma distância da linha.',
        `${wrong.length} fora do espelho.`,
        wrong.map((item) => `quadro-${key(item)}`),
      )
    const missing = expected.filter((item) => !painted.some((other) => key(other) === key(item)))
    if (missing.length)
      return notYet(
        'Ainda falta pintar. Conte a distância de cada quadradinho até a linha.',
        `${missing.length} faltando.`,
      )
    return ok(done, 'Asa espelhada.')
  }
  if (config.mechanic === 'roda' && play.mechanic === 'roda' && solution.mechanic === 'roda') {
    if (play.answer === null) return notYet('Toque no dia certo da roda.', 'Sem dia.')
    if (play.answer === solution.answer) return ok(done, FAISCA_WEEK_DAYS[play.answer] ?? '')
    const wraps = config.start + config.steps > 6
    const back = config.steps < 0 || config.label === 'ontem'
    return notYet(
      wraps && play.answer > config.start
        ? 'Depois de sábado a roda volta para domingo. Ande com o Zappy e conte.'
        : back && play.answer === (((config.start + config.steps - 1) % 7) + 7) % 7
          ? 'Quase! Lembre de que dia é hoje antes de contar.'
          : 'Ande com o Zappy um dia por vez e conte os passos.',
      `Escolheu ${FAISCA_WEEK_DAYS[play.answer]}.`,
      [`dia-${play.answer}`],
    )
  }
  if (config.mechanic === 'casas' && play.mechanic === 'casas' && solution.mechanic === 'casas') {
    const fila = config.mode === 'fila'
    if (play.slotOf.some((slot) => slot === null))
      return notYet(
        fila ? 'Ponha as três crianças na fila.' : 'Leve cada bicho para uma casa.',
        'Falta gente.',
      )
    const broken = config.clues.flatMap((clueItem, index) =>
      faiscaHouseClueHolds(config, clueItem, play.slotOf) === false ? [`pista-${index}`] : [],
    )
    if (broken.length)
      return notYet(
        'A pista vermelha não está sendo cumprida. Ouça de novo.',
        `${broken.length} pistas fora.`,
        broken,
      )
    if (play.slotOf.some((slot, index) => slot !== solution.slots[index]))
      return notYet(
        'Tem outro jeito que cumpre as pistas melhor. Olhe de novo.',
        'Outra arrumação.',
      )
    return ok(done, fila ? 'Fila certa.' : 'Cada um na sua casa.')
  }
  if (config.mechanic === 'combinacoes' && play.mechanic === 'combinacoes') {
    const missing: string[] = []
    config.rows.forEach((_, row) => {
      config.columns.forEach((__, column) => {
        if (!play.photos.some(([r, c]) => r === row && c === column))
          missing.push(`foto-${row}-${column}`)
      })
    })
    if (play.photos.some(([r, c]) => r >= config.rows.length || c >= config.columns.length))
      return notYet('Essa foto não existe.', 'Foto inválida.')
    if (missing.length)
      return notYet(
        play.photos.length
          ? 'Ainda falta foto. Olhe a tabela: onde tem buraco?'
          : 'Vista e tire uma foto de cada jeito.',
        `${play.photos.length} fotos de ${config.rows.length * config.columns.length}.`,
        missing,
      )
    return ok(done, `${play.photos.length} fotos.`)
  }
  throw new Error('A resposta não corresponde ao jogo fixado.')
}
