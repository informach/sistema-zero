import {
  FAISCA_THREE_ORDERS,
  type FaiscaGridCell,
  faiscaBorderSides,
  faiscaDominoTileable,
  faiscaFreeDominoCells,
  faiscaNetFoldsCube,
  faiscaShapeKey,
  faiscaTopView,
} from './avancado-geometria'
import {
  faiscaAllCount,
  faiscaFoundCount,
  faiscaMissingFrames,
  faiscaNeighborDays,
  faiscaWayCheck,
} from './avancado-modos'
import type { FaiscaGameEvaluation } from './evaluate'
import {
  type ActivityFaiscaGameState,
  FAISCA_PATH_COMMANDS,
  FAISCA_WEIGHTS,
  type FaiscaGameConfig,
  type FaiscaGameSolution,
  faiscaFewestPieces,
  faiscaGameClaim,
  faiscaGameGoal,
  faiscaGameUsesFound,
  faiscaGameWays,
  faiscaMinimumSeats,
  faiscaMonstersLeft,
  faiscaPathsOfLength,
  faiscaTracePath,
  faiscaWeightOf,
} from './schemas'
import {
  faiscaCapitalize,
  faiscaMonsterOutReason,
  faiscaNumberWord,
  faiscaWeekDayName,
} from './speech'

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

/** O porquê da carta errada, escrito na solução; senão o texto padrão. */
function whyOf(solution: FaiscaGameSolution, answer: number, fallback: string): string {
  const whys = 'whys' in solution ? solution.whys : undefined
  return whys?.find((item) => 'value' in item && item.value === answer)?.text ?? fallback
}

/** Quanto falta para o “Achei todos”: a primeira vez é uma dica geral; depois, quantos faltam. */
function missingFeedback(state: ActivityFaiscaGameState, first: string, later: string): string {
  return (state.done ?? 0) >= 2 ? later : first
}

/**
 * Conferência do Avançado: os modos comuns (`criar`, `todos`, a placa do Zappy) e os brinquedos
 * novos. `null` quando a rodada não é do Avançado (o avaliador segue com os outros jogos).
 */
export function evaluateFaiscaAvancado(
  config: FaiscaGameConfig,
  solution: FaiscaGameSolution,
  state: ActivityFaiscaGameState,
): FaiscaGameEvaluation | null {
  const result = evaluate(config, solution, state)
  if (!result) return null
  // A placa do Zappy: o veredito da criança só vai para o resumo do adulto.
  const claim = faiscaGameClaim(config)
  if (!claim || state.verdict == null) return result
  const said = state.verdict === 'certo' ? 'Disse que o Zappy acertou.' : 'Disse que o Zappy errou.'
  return { ...result, summary: `${result.summary} ${said}` }
}

function evaluate(
  config: FaiscaGameConfig,
  solution: FaiscaGameSolution,
  state: ActivityFaiscaGameState,
): FaiscaGameEvaluation | null {
  const { play } = state
  const done = solution.explanation

  // Criar (e achar todos os caminhos): os jeitos guardados em `found`, mais a jogada da tela.
  if (faiscaGameUsesFound(config)) {
    const goal = faiscaGameGoal(config)
    const need = goal === 'criar' ? faiscaGameWays(config) : (faiscaAllCount(config) ?? 1)
    const found = state.found ?? []
    const check = faiscaWayCheck(config, play, found)
    const count = faiscaFoundCount(config, state) + (check.ok ? 1 : 0)
    const summary = `${count} de ${need} ${goal === 'criar' ? 'jeitos' : 'achados'}.`
    if (count >= need) return ok(done, summary)
    if (goal === 'todos' && (state.done ?? 0) > 0)
      return notYet(pathsMissing(config, state, need - count), summary)
    if (!check.ok) return notYet(check.feedback, summary, check.marks ? [...check.marks] : [])
    return notYet(nextWayFeedback(config), summary)
  }

  if (config.mechanic === 'ninhos' && play.mechanic === 'ninhos' && config.question === 'minimo') {
    const out = play.nestOf.filter((nest) => nest === null).length
    const cars = new Set(play.nestOf.filter((nest) => nest !== null)).size
    const least = faiscaMinimumSeats(config)
    const summary = `${cars} carrinhos, ${out} de fora.`
    if (out)
      return notYet(
        out === 1 ? 'Uma criança ficou de fora!' : 'Ainda tem criança de fora!',
        summary,
      )
    if (cars > least) {
      const per = config.perNest ?? 1
      const empty = Array.from({ length: config.nests }, (_, nest) => nest).filter((nest) => {
        const n = play.nestOf.filter((value) => value === nest).length
        return n > 0 && n < per
      })
      return notYet(
        'Todos sentados! Mas dá com menos carrinhos. Junte quem ficou com lugar vazio.',
        summary,
        empty.map((nest) => `ninho-${nest}`),
      )
    }
    return ok(done, summary)
  }

  if (
    config.mechanic === 'barquinho' &&
    play.mechanic === 'barquinho' &&
    solution.mechanic === 'barquinho'
  ) {
    if (!solution.whys?.length) return null
    if (play.answer === null) return notYet('Escolha uma carta antes.', 'Sem carta.')
    if (play.answer === solution.answer) return ok(done, `Previu ${play.answer}.`)
    return notYet(
      whyOf(solution, play.answer, 'Volte o filme: quem entrou sai, quem saiu volta.'),
      `Previu ${play.answer}.`,
      [`carta-${play.answer}`],
    )
  }

  if (config.mechanic === 'balanca' && play.mechanic === 'balanca' && config.fruits) {
    const { theme, left, basket } = config.fruits
    const pan = play.pan ?? [0, 0, 0]
    const heavy = faiscaWeightOf(theme, left)
    const weight = faiscaWeightOf(theme, pan)
    const pieces = pan[0] + pan[1] + pan[2]
    const frutas = theme === 'frutas'
    const summary = `Peso ${weight} para ${heavy}, ${pieces} peças.`
    if (!pieces)
      return notYet(
        frutas ? 'O prato está vazio. Ponha frutas.' : 'O prato está vazio. Ponha caixas.',
        summary,
      )
    if (weight > heavy)
      return notYet(
        frutas
          ? 'Agora o seu lado pesa mais. Tire uma fruta.'
          : 'Agora as pequenas pesam mais. Tire uma.',
        summary,
      )
    if (weight < heavy) {
      const [, middle, light] = FAISCA_WEIGHTS[theme]
      const lightOnly = pan[0] === 0 && pan[1] === 0
      // Contou em peças do meio: “dois” abacaxis viraram duas maçãs.
      if (lightOnly && pan[2] * middle === heavy) {
        const n = faiscaCapitalize(faiscaNumberWord(pan[2]))
        return notYet(
          frutas
            ? `${n} é em abacaxis! Cada abacaxi vale ${faiscaNumberWord(middle, true)} maçãs.`
            : `${n} é em caixas médias! Cada média vale ${faiscaNumberWord(middle, true)} pequenas.`,
          summary,
          ['dica-1'],
        )
      }
      if (!frutas && lightOnly && pan[2] === middle)
        return notYet(
          `${faiscaCapitalize(faiscaNumberWord(middle, true))} pequenas pesam uma média só. A grande vale ${faiscaNumberWord(FAISCA_WEIGHTS.caixas[0] / middle, true)} médias.`,
          summary,
          ['dica-1'],
        )
      // Equilibrou só a peça pesada e esqueceu as leves que estão com ela.
      if (left[2] > 0 && weight === heavy - left[2] * light)
        return notYet(
          left[2] === 1
            ? 'Isso equilibra só a melancia. E a maçã que está com ela?'
            : `Isso equilibra só a melancia. E as ${faiscaNumberWord(left[2], true)} maçãs que estão com ela?`,
          summary,
        )
      return notYet(
        frutas
          ? 'O outro lado ainda pesa mais. Ponha mais frutas.'
          : 'A caixa grande ainda pesa mais. Ponha mais pequenas.',
        summary,
      )
    }
    const fewest = faiscaFewestPieces(theme, basket, heavy)
    if (config.fewest && fewest !== null && pieces > fewest)
      return notYet(
        frutas
          ? 'Equilibrou! Mas dá com menos frutas. Troque duas maçãs por um abacaxi.'
          : 'Equilibrou! Mas dá com menos caixas. Troque três pequenas por uma média.',
        summary,
      )
    return ok(done, summary)
  }

  if (config.mechanic === 'caminho' && play.mechanic === 'caminho' && config.fix) {
    const given = config.given ?? []
    const changed = play.commands.flatMap((command, index) =>
      command === given[index] ? [] : [index],
    )
    const trace = faiscaTracePath(config, play.commands)
    const summary = `${changed.length} setas trocadas.`
    if (!changed.length)
      return notYet('O programa tem defeito. Toque numa seta para trocar.', summary)
    if (trace.blockedAt !== null)
      return notYet(
        `Ops! Bateu no passo ${trace.blockedAt + 1}. Siga as setas com o dedo.`,
        summary,
        [`passo-${trace.blockedAt}`],
      )
    if (!trace.reached)
      return notYet('Parou longe da casa. Siga as setas com o dedo.', summary, [
        ...changed.map((index) => `seta-${index}`),
      ])
    if (changed.length > 1)
      return notYet(
        `Chegou, mas você trocou ${faiscaNumberWord(changed.length, true)}. Só uma estava errada! Aperte Desfazer.`,
        summary,
        changed.map((index) => `seta-${index}`),
      )
    return ok(done, summary)
  }

  if (config.mechanic === 'pistas' && play.mechanic === 'pistas' && config.choose) {
    const asked = play.asked ?? []
    const limit = faiscaNumberWord(config.choose, true)
    const summary = `${asked.length} perguntas.`
    for (const [index, id] of asked.entries()) {
      const before = faiscaMonstersLeft(config, asked.slice(0, index)).length
      const after = faiscaMonstersLeft(config, asked.slice(0, index + 1)).length
      if (before === after)
        return notYet('Essa pergunta não tirou ninguém!', summary, [`pista-${id}`])
    }
    const left = faiscaMonstersLeft(config, asked)
    if (asked.length > config.choose)
      return notYet(`Só ${limit} perguntas! Toque em Recomeçar.`, summary)
    const pick = play.pick ?? null
    if (pick !== null && !left.some((item) => item.id === pick)) {
      const item = config.monsters.find((monster) => monster.id === pick)
      const clue = config.clues.find(
        (entry) =>
          asked.includes(entry.id) &&
          item &&
          !faiscaMonstersLeft(config, [entry.id]).some((other) => other.id === item.id),
      )
      return notYet(
        item && clue ? `Esse saiu! ${faiscaMonsterOutReason(item, clue)}` : 'Esse saiu!',
        summary,
        [pick],
      )
    }
    if (left.length > 1)
      return notYet(
        asked.length >= config.choose
          ? `Só ${limit} perguntas! Toque em Recomeçar.`
          : 'Ainda sobra mais de um. Faça outra pergunta.',
        summary,
      )
    if (pick === null) return notYet('Sobrou um! Toque no monstrinho do Zappy.', summary)
    return ok(done, summary)
  }

  if (
    config.mechanic === 'sorteio' &&
    play.mechanic === 'sorteio' &&
    solution.mechanic === 'sorteio' &&
    config.worst
  ) {
    const answer = play.answer ?? null
    if (answer === null) return notYet('Escolha uma carta.', 'Sem carta.')
    if (answer === solution.count) return ok(done, `Carta ${answer}.`)
    return notYet(
      whyOf(solution, answer, 'Toque em: E se der azar? Veja o que sai primeiro.'),
      `Carta ${answer}.`,
      [`carta-${answer}`],
    )
  }

  if (config.mechanic === 'cubos3d' && play.mechanic === 'cubos3d' && config.view) {
    const want = new Set(faiscaTopView(config.cubes))
    const painted = (play.painted ?? []).map(([x, z]) => `${x},${z}`)
    const extra = painted.filter((item) => !want.has(item))
    const missing = [...want].filter((item) => !painted.includes(item))
    const summary = `${painted.length} casas pintadas de ${want.size}.`
    if (!painted.length) return notYet('Pinte as casas que têm cubinho, vistas de cima.', summary)
    const marks = extra.map((item) => `casa-${item}`)
    if (extra.length && missing.length)
      return notYet('Tem casa a mais e casa faltando. Gire para ver de cima!', summary, marks)
    if (missing.length)
      return notYet(
        missing.length === 1
          ? 'Falta uma casa, até lá atrás. Gire para ver de cima!'
          : 'Faltam casas, até lá atrás. Gire para ver de cima!',
        summary,
      )
    if (extra.length)
      return notYet(
        extra.length === 1
          ? 'Essa casa vermelha está vazia lá. Gire para ver de cima!'
          : 'As casas vermelhas estão vazias lá. Gire para ver de cima!',
        summary,
        marks,
      )
    return ok(done, summary)
  }

  if (
    config.mechanic === 'combinacoes' &&
    play.mechanic === 'combinacoes' &&
    config.theme === 'bandeiras'
  ) {
    const same = play.photos.filter(([top, bottom]) => top === bottom)
    const total = faiscaAllCount(config) ?? 0
    const count = play.photos.length - same.length
    const summary = `${count} bandeiras de ${total}.`
    if (same.length)
      return notYet(
        'As listras têm que ser diferentes.',
        summary,
        same.map(([r, c]) => `foto-${r}-${c}`),
      )
    if (count >= total) return ok(done, summary)
    const holes = config.rows.flatMap((_, r) =>
      config.columns.flatMap((__, c) =>
        r !== c && !play.photos.some(([a, b]) => a === r && b === c) ? [`foto-${r}-${c}`] : [],
      ),
    )
    const later = total - count === 1 ? 'Falta uma bandeira.' : `Faltam ${total - count} bandeiras.`
    return notYet(
      missingFeedback(state, 'Ainda falta bandeira! Olhe os buracos na tabela.', later),
      summary,
      (state.done ?? 0) >= 2 ? holes : [],
    )
  }

  switch (config.mechanic) {
    case 'filas': {
      if (play.mechanic !== 'filas') return null
      const need = Math.min(config.top, config.bottom)
      const summary = `${play.pairs.length} pares.`
      if (play.pairs.length < need) {
        const fewer = config.top <= config.bottom ? 'top' : 'bottom'
        const linked = new Set(play.pairs.map(([a, b]) => (fewer === 'top' ? a : b)))
        const size = fewer === 'top' ? config.top : config.bottom
        const loose = Array.from({ length: size }, (_, i) => i).filter((i) => !linked.has(i))
        return notYet(
          `Ainda tem criança de ${fewer === 'top' ? 'cima' : 'baixo'} sem par. Continue ligando!`,
          summary,
          loose.map((i) => `crianca-${fewer === 'top' ? 'cima' : 'baixo'}-${i}`),
        )
      }
      return ok(done, summary)
    }
    case 'malha': {
      if (play.mechanic !== 'malha') return null
      const summary = `${play.painted.length} casas pintadas.`
      if (!play.painted.length) return notYet('Toque nas casas para pintar.', summary)
      const shape = faiscaShapeKey(play.painted).join(';')
      if (shape === faiscaShapeKey(config.target).join(';')) return ok(done, summary)
      const copy = config.shown.findIndex((figure) => faiscaShapeKey(figure).join(';') === shape)
      if (copy >= 0) return notYet(`Essa é igual à figura ${copy + 1}. ${config.rule}`, summary)
      const start =
        play.painted.length < config.target.length
          ? 'Faltam casas.'
          : play.painted.length > config.target.length
            ? 'Passou! Tem casa a mais.'
            : 'A figura ficou diferente.'
      return notYet(`${start} ${config.rule}`, summary, malhaMarks(config, play.painted))
    }
    case 'molduras': {
      if (play.mechanic !== 'molduras') return null
      const missing = faiscaMissingFrames(config, play.found)
      const total = faiscaAllCount(config) ?? 0
      const summary = `${total - missing.length} de ${total}.`
      if (!missing.length) return ok(done, summary)
      const first =
        config.noun === 'fileira'
          ? 'Ainda falta fileira! Primeiro todas de um. Depois de dois.'
          : 'Ainda falta quadrado! Olhe a figura inteira.'
      const next = missing[0]
      const frame = next ? frameName(config, next.w, next.h) : 'outra moldura'
      return notYet(
        missingFeedback(
          state,
          first,
          `${missing.length === 1 ? 'Falta um' : `Faltam ${missing.length}`}. Experimente ${frame}!`,
        ),
        summary,
        (state.done ?? 0) >= 2 && next ? [`moldura-${next.w}-${next.h}`] : [],
      )
    }
    case 'dominos': {
      if (play.mechanic !== 'dominos') return null
      const cells = config.cells as FaiscaGridCell[]
      const tileable = faiscaDominoTileable(cells)
      const summary = play.none ? 'Disse que não dá.' : `${play.pieces.length} dominós.`
      if (play.none)
        return tileable
          ? notYet('Dá sim! Comece pelos cantos e tente de novo.', summary)
          : ok(done, summary)
      const covered = play.pieces.length * 2
      if (covered === cells.length) return ok(done, summary)
      const free = cells.length - covered
      const pieces = play.pieces as unknown as (readonly [FaiscaGridCell, FaiscaGridCell])[]
      if (faiscaFreeDominoCells(cells, pieces).length)
        return notYet('Ainda cabe dominó. Cubra mais!', summary)
      if (free === 1 && !tileable)
        return notYet(
          `Sobrou uma casa! Dominó cobre de dois em dois. Com ${faiscaNumberWord(cells.length, true)} casas, sempre sobra uma. Então: dá?`,
          summary,
        )
      return notYet('Ficaram casas soltas. Tire um dominó e arrume de novo.', summary)
    }
    case 'regua': {
      if (play.mechanic !== 'regua') return null
      if (play.answer === null)
        return notYet('Conte os pulinhos e escolha uma carta.', 'Sem carta.')
      if (play.answer === config.to - config.from) return ok(done, `Carta ${play.answer}.`)
      return notYet(
        whyOf(solution, play.answer, 'Não conte as marcas. Conte os pulinhos!'),
        `Carta ${play.answer}.`,
        [`carta-${play.answer}`],
      )
    }
    case 'contorno': {
      if (play.mechanic !== 'contorno') return null
      const sides = config.figures.map(
        (figure) => faiscaBorderSides(figure.cells as FaiscaGridCell[]).length,
      )
      const counted = [0, 1].map((f) => play.sides.filter(([g]) => g === f).length)
      const bigger = (sides[0] ?? 0) >= (sides[1] ?? 0) ? 0 : 1
      const summary = `Contou ${counted[0]} e ${counted[1]} lados.`
      if (play.pick === bigger) return ok(done, summary)
      const all = counted[0] === sides[0] && counted[1] === sides[1]
      if (play.pick === null || !all)
        return notYet('Conte a volta toda primeiro. Toque nos lados que piscam.', summary)
      const [a, b] = config.figures
      return notYet(
        `${faiscaCapitalize(a?.name ?? '')} tem ${sides[0]} pedacinhos. ${faiscaCapitalize(b?.name ?? '')} tem ${sides[1]}. Qual volta é maior?`,
        summary,
        [`figura-${play.pick}`],
      )
    }
    case 'noites': {
      if (play.mechanic !== 'noites') return null
      if (config.ask === 'vizinhos') {
        const right = faiscaNeighborDays(config)
        const day = config.days[config.today] ?? 0
        const name = faiscaWeekDayName(day)
        const of = day === 0 || day === 6 ? `do ${name}` : `da ${name}`
        const wrong = play.marked.filter((index) => !right.includes(index))
        const found = play.marked.filter((index) => right.includes(index))
        const summary = `${found.length} de ${right.length} dias.`
        const bad = wrong[0]
        if (bad !== undefined)
          return notYet(
            `${faiscaCapitalize(faiscaWeekDayName(config.days[bad] ?? 0))} não fica do lado ${of}.`,
            summary,
            [`dia-${bad}`],
          )
        if (found.length >= right.length) return ok(done, summary)
        if (!found.length) return notYet(`Toque no dia antes ${of} e no dia depois ${of}.`, summary)
        return notYet(
          missingFeedback(
            state,
            'Esse serve! Tem outro dia que também serve.',
            `Falta um dia. Olhe do outro lado ${of}.`,
          ),
          summary,
        )
      }
      if (play.answer === null) return notYet('Conte as luas e escolha uma carta.', 'Sem carta.')
      if (solution.mechanic === 'noites' && play.answer === solution.answer)
        return ok(done, `Carta ${play.answer}.`)
      return notYet(
        whyOf(solution, play.answer, 'Conte as luas, não os dias!'),
        `Carta ${play.answer}.`,
        [`carta-${play.answer}`],
      )
    }
    case 'tocaaqui': {
      if (play.mechanic !== 'tocaaqui') return null
      const total = faiscaAllCount(config) ?? 0
      const summary = `${play.pairs.length} de ${total}.`
      if (play.pairs.length >= total) return ok(done, summary)
      const left = total - play.pairs.length
      return notYet(
        missingFeedback(
          state,
          'Ainda falta toca-aqui! Comece por um amigo: ele bate com todos os outros.',
          left === 1 ? 'Falta um toca-aqui.' : `Faltam ${left} toca-aqui.`,
        ),
        summary,
      )
    }
    case 'fotos': {
      if (play.mechanic !== 'fotos') return null
      const total = FAISCA_THREE_ORDERS.length - config.album.length
      const summary = `${play.orders.length} fotos novas de ${total}.`
      if (play.orders.length >= total) return ok(done, summary)
      const left = total - play.orders.length
      return notYet(
        missingFeedback(
          state,
          'Ainda falta foto! Olhe quem está na frente em cada foto.',
          left === 1 ? 'Falta uma foto.' : `Faltam ${faiscaNumberWord(left, true)} fotos.`,
        ),
        summary,
      )
    }
    case 'moldes': {
      if (play.mechanic !== 'moldes') return null
      const folds = config.nets.map((net) => faiscaNetFoldsCube(net as FaiscaGridCell[]))
      const right = folds.filter(Boolean).length
      const found = play.marked.filter((index) => folds[index]).length
      const summary = `${found} de ${right} moldes.`
      const wrong = play.marked.find((index) => !folds[index])
      if (wrong !== undefined)
        return notYet('Esse não fecha: duas partes caem no mesmo lugar! Veja.', summary, [
          `molde-${wrong}`,
        ])
      if (found >= right) return ok(done, summary)
      const others = config.nets.length - play.marked.length
      return notYet(
        missingFeedback(
          state,
          'Ainda falta um molde! Dobre os outros.',
          `${right - found === 1 ? 'Falta um' : `Faltam ${right - found}`}. Dobre ${others === 1 ? 'o outro' : `os outros ${faiscaNumberWord(others)}`} para ver.`,
        ),
        summary,
      )
    }
    default:
      return null
  }
}

/** “Deu! Agora faça de OUTRO jeito.”: o jeito vale, mas o `criar` pede mais um. */
function nextWayFeedback(config: FaiscaGameConfig): string {
  switch (config.mechanic) {
    case 'colar':
      return 'Isso! Guardei. Agora faça OUTRO colar.'
    case 'sorteio':
      return 'Essa caixa serve! Agora monte outra caixa, diferente dessa.'
    case 'dominos':
      return 'Cobriu! Guardei. Agora cubra de OUTRO jeito.'
    case 'casas':
      return 'Esse serve! Guardei. Agora ache OUTRO jeito.'
    case 'caminho':
      return 'Chegou! Guardei. Agora faça OUTRO caminho.'
    default:
      return 'Deu! Agora faça de OUTRO jeito.'
  }
}

const COMMAND_NAMES = {
  up: 'seta para cima',
  right: 'seta para a direita',
  down: 'seta para baixo',
  left: 'seta para a esquerda',
} as const

/** Os caminhos que faltam: a seta que aparece menos nos que faltam é a dica (“onde ela não foi?”). */
function pathsMissing(
  config: FaiscaGameConfig,
  state: ActivityFaiscaGameState,
  left: number,
): string {
  if (config.mechanic !== 'caminho') return left === 1 ? 'Falta um.' : `Faltam ${left}.`
  const have = new Set(
    (state.found ?? []).flatMap((item) =>
      item.mechanic === 'caminho' ? [item.commands.join(',')] : [],
    ),
  )
  const missing = faiscaPathsOfLength(config).filter((path) => !have.has(path.join(',')))
  const uses = FAISCA_PATH_COMMANDS.map((command) => ({
    command,
    n: missing[0]?.filter((item) => item === command).length ?? 0,
  })).filter((item) => item.n > 0)
  const rare = uses.sort((a, b) => a.n - b.n)[0]?.command
  const arrow = rare ? COMMAND_NAMES[rare] : 'seta'
  if ((state.done ?? 0) < 2)
    return `${left === 1 ? 'Ainda falta um jeito!' : 'Ainda faltam jeitos!'} Mude o lugar da ${arrow}.`
  const count = left === 1 ? 'Falta um caminho.' : `Faltam ${faiscaNumberWord(left)} caminhos.`
  return `${count} Olhe os achados: onde a ${arrow} ainda não foi?`
}

/** O nome da moldura na dica: pequena, média, grande ou “de dois”. */
function frameName(
  config: Extract<FaiscaGameConfig, { mechanic: 'molduras' }>,
  w: number,
  h: number,
): string {
  if (config.noun === 'fileira') return `a moldura de ${faiscaNumberWord(Math.max(w, h), true)}`
  const sizes = [...new Set(config.frames.map(([fw]) => fw))].sort((a, b) => a - b)
  const index = sizes.indexOf(w)
  if (sizes.length === 1) return 'a moldura'
  if (index === 0) return 'a moldura pequena'
  if (index === sizes.length - 1) return 'a moldura grande'
  return 'a moldura média'
}

/**
 * Na malha, a figura certa vale em qualquer lugar: as marcas comparam o que foi pintado com a
 * figura pedida na posição em que ela mais coincide (`falta-x-y` acende a casa que falta,
 * `sobra-x-y` a que passou).
 */
function malhaMarks(
  config: Readonly<{
    columns: number
    rows: number
    target: readonly (readonly [number, number])[]
  }>,
  painted: readonly (readonly [number, number])[],
): string[] {
  if (!config.target.length) return []
  const minX = Math.min(...config.target.map(([x]) => x))
  const minY = Math.min(...config.target.map(([, y]) => y))
  const shape = config.target.map(([x, y]) => [x - minX, y - minY] as const)
  const width = Math.max(...shape.map(([x]) => x)) + 1
  const height = Math.max(...shape.map(([, y]) => y)) + 1
  const has = new Set(painted.map(([x, y]) => `${x},${y}`))
  let best: (readonly [number, number])[] = []
  let bestHits = -1
  for (let dy = 0; dy + height <= config.rows; dy++)
    for (let dx = 0; dx + width <= config.columns; dx++) {
      const placed = shape.map(([x, y]) => [x + dx, y + dy] as const)
      const hits = placed.filter(([x, y]) => has.has(`${x},${y}`)).length
      if (hits > bestHits) {
        best = placed
        bestHits = hits
      }
    }
  const inBest = new Set(best.map(([x, y]) => `${x},${y}`))
  return [
    ...best.filter(([x, y]) => !has.has(`${x},${y}`)).map(([x, y]) => `falta-${x}-${y}`),
    ...painted.filter(([x, y]) => !inBest.has(`${x},${y}`)).map(([x, y]) => `sobra-${x}-${y}`),
  ]
}
