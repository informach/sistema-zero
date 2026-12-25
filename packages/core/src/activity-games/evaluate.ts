import { arquitetoCollection, arquitetoScene } from './arquiteto-financas'
import { enganoDaResposta, orientarArquiteto } from './arquiteto-retorno'
import { evaluateFaiscaAvancado } from './avancado-evaluate'
import { cenaDecisao } from './cenas-decisoes'
import {
  advancedGames,
  constructorMatch,
  constructorScene,
  intermediateGames,
} from './construtor-financas'
import {
  orientarAvancado,
  orientarIntermediario,
  orientarNovaTentativa,
} from './construtor-retorno'
import { enganoDaDecisao } from './decisoes-enganos'
import { evaluateFaiscaFinancas } from './financas-evaluate'
import {
  type FaiscaCell,
  faiscaFittingTurns,
  faiscaMirrorCells,
  faiscaNearestItem,
  faiscaPointInStroke,
  faiscaSameShape,
} from './geometry'
import { inventorCollection, inventorScene } from './inventor-financas'
import { orientarInventor } from './inventor-retorno'
import { PARTE_CERTA, prontoNoPlano, respostaDoPlano } from './planejamento'
import {
  type ActivityFaiscaGameState,
  exploradorLogica,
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
  isExploradorGame,
  parseFaiscaGameState,
} from './schemas'
import {
  FAISCA_PICTURE_NAMES,
  faiscaBusTripSpeech,
  faiscaCapitalize,
  faiscaHouseClueSpeech,
  faiscaNumberWord,
  faiscaPictureIsFeminine,
  faiscaPicturePlural,
  faiscaWeekDayName,
} from './speech'
import { VILA_AVANCADO, vilaBoard, vilaMatch, vilaScene } from './vila'
import { vilaEngano } from './vila-enganos'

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

// Finanças do Construtor e do Inventor: a rodada de duas perguntas. A tela guarda a primeira com ✓ e
// põe a segunda no alto, então o recado não ocupa o lugar dela.
const FALTA_A_SEGUNDA = 'Isso! Falta responder à segunda pergunta.'
const AINDA_NAO = 'Ainda não. '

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
    const reason = solution.card.reasons[choice] || 'Olhe a figura de novo, com calma.'
    return notYet(
      // Errou sem ter mexido no brinquedo: o Zappy convida a testar antes de tocar outra carta.
      state.tested ? reason : `${reason} Quer testar no brinquedo?`,
      `Cartão ${letter}.${tested}`,
      [`opcao-${choice}`],
    )
  }

  if (
    (config.mechanic === 'fin_arquiteto' &&
      solution.mechanic === 'fin_arquiteto' &&
      play.mechanic === 'fin_arquiteto') ||
    (config.mechanic === 'fin_realizador' &&
      solution.mechanic === 'fin_realizador' &&
      play.mechanic === 'fin_realizador') ||
    (config.mechanic === 'fin_visionario' &&
      solution.mechanic === 'fin_visionario' &&
      play.mechanic === 'fin_visionario')
  ) {
    const scene = arquitetoScene(config)
    const summary =
      'Rodada ' +
      config.round +
      ' · Mesa ' +
      play.values.join(', ') +
      (play.reason >= 0 ? ' · Explicação ' + (play.reason + 1) : '')
    if (!solution.accepted.some((row) => row.join() === play.values.join())) {
      const differs = (v: number, i: number) => v !== solution.accepted[0]?.[i]
      const marks =
        scene.kind === 'review'
          ? play.values.flatMap((v, i) => (v === 1 && differs(v, i) ? ['frase-' + i] : []))
          : scene.kind === 'pair'
            ? play.values.flatMap((v, i) => (differs(v, i) ? ['linha-' + i] : []))
            : scene.kind === 'link'
              ? ['bilhete-' + play.values.findIndex(differs)]
              : config.tier
                ? play.values.flatMap((v, i) =>
                    solution.accepted.some((row) => row[i] === v) ? [] : ['controle-' + i],
                  )
                : []
      return notYet(orientarArquiteto(config, play, solution), summary, marks)
    }
    if (scene.proof) {
      if (!play.proving || play.reason < 0)
        return notYet(FALTA_A_SEGUNDA, summary, ['justificar', PARTE_CERTA])
      if (
        config.mechanic === 'fin_visionario' &&
        config.tier === 'avancado' &&
        config.round === 3 &&
        (play.mechanic !== 'fin_visionario' ||
          solution.mechanic !== 'fin_visionario' ||
          play.investigation === undefined ||
          play.investigation !== solution.investigation)
      )
        return notYet('Investigue a mudança e registre um teste antes de concluir.', summary, [
          'justificativa',
          PARTE_CERTA,
        ])
      if (
        config.mechanic === 'fin_realizador' &&
        config.round === 3 &&
        (play.mechanic !== 'fin_realizador' ||
          solution.mechanic !== 'fin_realizador' ||
          play.investigation === undefined ||
          play.investigation !== solution.investigation)
      )
        return notYet('Confira o teste ou a fonte e registre a evidência no caderno.', summary, [
          'justificativa',
          PARTE_CERTA,
        ])
      // Só o engano da resposta escolhida. A dica e a explicação vêm depois (25/12/2026).
      if (play.reason !== solution.reason)
        return notYet(
          enganoDaResposta(config, play.reason) ||
            AINDA_NAO +
              (scene.cue || (arquitetoCollection(config)[config.game - 1]?.words[3] ?? scene.h)),
          summary,
          ['justificativa'],
        )
    }
    const response = scene.evidence ? 'Você usou o resultado para decidir.' : solution.explanation
    const detail =
      play.guess && solution.prediction ? '\n' + solution.prediction + '\n' + solution.detail : ''
    return ok(response + '\n' + solution.lesson + detail, summary)
  }
  if (
    config.mechanic === 'fin_inventor' &&
    solution.mechanic === 'fin_inventor' &&
    play.mechanic === 'fin_inventor'
  ) {
    const summary =
      'Rodada ' +
      config.round +
      ' · Mesa ' +
      play.values.join(', ') +
      (play.reason >= 0 ? ' · Explicação ' + (play.reason + 1) : '')
    if (
      !solution.accepted.some(
        (row) => row.length === play.values.length && row.every((x, i) => x === play.values[i]),
      )
    ) {
      const kind = inventorScene(config).kind
      const differs = (v: number, i: number) => v !== solution.accepted[0]?.[i]
      const marks =
        config.tier && kind === 'review'
          ? play.values.flatMap((v, i) => (v === 1 && differs(v, i) ? ['frase-' + i] : []))
          : config.tier && kind === 'pair'
            ? play.values.flatMap((v, i) => (differs(v, i) ? ['linha-' + i] : []))
            : kind === 'compare'
              ? play.values.flatMap((v, i) => (differs(v, i) ? ['quadro-' + i] : []))
              : kind === 'link'
                ? ['bilhete-' + play.values.findIndex(differs)]
                : kind === 'inspect'
                  ? [0, 1, 2]
                      .filter((i) => !((play.values[0] ?? 0) & (1 << i)))
                      .map((i) => 'pista-' + i)
                  : []
      return notYet(orientarInventor(config, play, solution), summary, marks)
    }
    const scene = inventorScene(config)
    const turn = 'evidence' in scene && scene.evidence
    if (scene.proof) {
      if (!play.proving || play.reason < 0)
        return notYet(FALTA_A_SEGUNDA, summary, ['justificar', PARTE_CERTA])
      if (play.reason !== solution.reason)
        return notYet(
          AINDA_NAO +
            (('cue' in scene && scene.cue) ||
              (inventorCollection(config.tier)[config.game - 1]?.words[3] ?? scene.h)),
          summary,
          ['justificativa'],
        )
    }
    const response =
      config.tier === 'avancado' && turn
        ? 'Você usou o resultado para decidir.'
        : turn
          ? 'Você conferiu o que mudou.'
          : config.round === 3
            ? 'Você usou evidências para justificar sua decisão.'
            : done
    const prediction = play.guess && solution.prediction ? '\n' + solution.prediction : ''
    return ok(response + '\n' + solution.lesson + prediction, summary)
  }
  if (
    config.mechanic === 'fin_construtor' &&
    solution.mechanic === 'fin_construtor' &&
    play.mechanic === 'fin_construtor'
  ) {
    const scene = constructorScene(config)
    const summary = [
      'Rodada ' + config.round,
      play.first ? 'Primeiro pagamento ' + play.first.join(', ') : '',
      'Mesa ' + play.values.join(', '),
      play.reason >= 0 ? 'Explicação ' + (play.reason + 1) : '',
    ]
      .filter(Boolean)
      .join(' · ')
    if (!constructorMatch(solution, play.values)) {
      const fichas = 'rows' in scene ? scene.rows : undefined
      return notYet(
        config.tier === 'avancado'
          ? orientarAvancado(config, play, solution)
          : config.tier
            ? orientarIntermediario(scene.kind, scene.h, play, solution, fichas)
            : orientarNovaTentativa(scene.kind, scene.h, play, solution, fichas),
        summary,
      )
    }
    if (!config.tier && config.game === 1 && config.round === 3) {
      if (!play.first)
        return notYet('Primeiro troco certo. Agora monte com outras peças.', summary, [
          'primeiro',
          PARTE_CERTA,
        ])
      if (
        !constructorMatch(solution, play.first) ||
        play.first.every((x, i) => play.values[i] === x)
      )
        return notYet(
          'As peças são as mesmas. Troque uma nota por moedas ou junte moedas em uma nota.',
          summary,
        )
    }
    if (config.round === 3) {
      if (play.reason < 0) return notYet(FALTA_A_SEGUNDA, summary, ['justificar', PARTE_CERTA])
      // Só a pista da segunda pergunta: a explicação inteira vem depois do acerto.
      if (play.reason !== solution.reason)
        return notYet(
          AINDA_NAO +
            (('cue' in scene && scene.cue) ||
              (config.tier &&
                (config.tier === 'avancado' ? advancedGames : intermediateGames)[config.game - 1]
                  ?.words[3]) ||
              scene.h),
          summary,
          ['justificativa'],
        )
    }
    return ok(done + '\n' + solution.lesson, summary)
  }
  if (config.mechanic === 'vila' && solution.mechanic === 'vila' && play.mechanic === 'vila') {
    const scene = vilaScene(config)
    const board = vilaBoard(config, play)
    if (!board.decided) return notYet(scene.ask, 'Rodada incompleta')
    const summary = [
      play.idea >= 0 ? 'Palpite ' + scene.opts[play.idea] : '',
      play.answer >= 0
        ? 'Escolha ' + scene.opts[play.answer]
        : 'Associações ' + play.links.join(', '),
      'proof' in scene && play.why !== undefined ? 'Justificativa ' + scene.proof[play.why] : '',
      'Mesa ' + [play.a, play.b, play.c].join(', '),
    ]
      .filter(Boolean)
      .join(' · ')
    // Cada resposta errada recebe o recado dela. Sem recado próprio, vale a dica da rodada.
    const certa = solution.accepted.find((p) => p.a === play.a && p.b === play.b && p.c === play.c)
    const engano =
      play.answer < 0
        ? ''
        : vilaEngano(
            scene,
            { tier: config.tier ?? 'basico', game: config.game, round: config.round },
            scene.opts[play.answer] ?? '',
            scene.opts[(certa ?? solution.accepted[0])?.answer ?? -1] ?? '',
          )
    const errada = () => notYet(engano || solution.hint, summary)
    // Primeiro a resposta. A pista que explica só é pedida depois da resposta certa.
    const outraPergunta = 'proofAsk' in scene
    if (!board.ready)
      return solution.accepted.some((p) => vilaMatch({ ...p, why: undefined }, play))
        ? notYet(
            outraPergunta
              ? 'Isso! Agora responda à outra pergunta.'
              : 'Isso! Agora escolha a pista que explica.',
            summary,
            ['justificativa', PARTE_CERTA],
          )
        : errada()
    if (!solution.accepted.some((p) => vilaMatch(p, play))) {
      if (
        play.why !== undefined &&
        solution.accepted.some((p) => vilaMatch(p, { ...play, why: p.why }))
      )
        return notYet(
          config.tier === 'avancado'
            ? 'Resposta certa. ' + VILA_AVANCADO[config.game - 1]?.whyHint
            : outraPergunta
              ? 'A conta está certa. Agora pense na senha: ela é segredo.'
              : 'A resposta está certa. Compare as duas explicações.',
          summary,
          ['justificativa'],
        )
      return errada()
    }
    if (scene.mode === 'bag' && config.round === 3)
      return ok(
        play.c
          ? 'O suco e o bolo custaram seis. Sobraram duas moedas para a volta.'
          : 'A maçã e o suco custaram cinco. Sobraram três moedas para a volta.',
        summary,
      )
    if (scene.mode === 'split' && config.round === 3 && config.tier !== undefined)
      return ok(`Você usou ${play.a} no almoço e ${play.b} na meta. Sobraram duas moedas.`, summary)
    if (scene.mode === 'split' && config.round === 3)
      return ok(`Você usou ${play.a} no almoço e ${play.b} na meta. Sobraram cinco.`, summary)
    if (scene.mode === 'change' && !play.b)
      return ok('Troco conferido! Seis notas de 2 valem 12 reais.', summary)
    return ok(done, summary)
  }
  // Explorador: cada mecânica confere a sua jogada.
  if (isExploradorGame(config))
    return exploradorLogica(config).evaluate(config, solution, play, state)
  if (
    config.mechanic === 'decisoes' &&
    solution.mechanic === 'decisoes' &&
    play.mechanic === 'decisoes'
  ) {
    const scene = cenaDecisao(config)
    if (play.answer === null) return notYet(scene.ask, 'Decisão incompleta')
    const answer = scene.options[play.answer]
    const summary =
      play.prediction === null
        ? String(answer)
        : `Previu ${scene.options[play.prediction]} · Escolheu ${answer}`
    return solution.accepted.includes(play.answer)
      ? ok(done, summary)
      : notYet(enganoDaDecisao(config, play.answer) ?? solution.hint, summary, [
          `opcao-${play.answer}`,
        ])
  }
  if (
    config.mechanic === 'planejamento' &&
    solution.mechanic === 'planejamento' &&
    play.mechanic === 'planejamento'
  ) {
    const summary: string[] = []
    // Cada parte é conferida no “Continuar”. A primeira que falta volta marcada em `etapa-<i>`: se
    // for a seguinte, as anteriores estão certas (`parte-certa`) e a tela passa para ela.
    for (const [i, step] of config.steps.entries()) {
      const move = play.moves[i],
        rule = solution.rules[i]
      if (!move || !rule || !prontoNoPlano(step, move))
        return i === 0
          ? notYet(step.ask, 'Plano incompleto', ['etapa-0'])
          : notYet(
              `${config.steps[i - 1]?.mode === 'prever' ? 'Palpite guardado!' : 'Isso!'} Agora vem a parte ${['dois', 'três', 'quatro'][i - 1]}.`,
              summary.join(' · '),
              [`etapa-${i}`, PARTE_CERTA],
            )
      const answer = respostaDoPlano(step, move)
      const label =
        step.mode === 'dividir'
          ? answer.join(' + ')
          : answer.map((j) => step.options[j]?.label).join(' + ')
      summary.push(label)
      if (
        !rule.accepted.some(
          (row) => row.length === answer.length && row.every((v, j) => v === answer[j]),
        )
      )
        return notYet(
          (answer.length === 1 && rule.enganos?.[answer[0] ?? -1]) || rule.hint,
          summary.join(' · '),
          [`etapa-${i}`],
        )
    }
    return ok(done, summary.join(' · '))
  }
  // Educação financeira: os jogos de dinheiro.
  const financas = evaluateFaiscaFinancas(config, solution, state)
  if (financas) return financas

  // Avançado: criar, achar todos, a placa do Zappy e os brinquedos novos.
  const avancado = evaluateFaiscaAvancado(config, solution, state)
  if (avancado) return avancado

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
        return notYet('Ainda tem ninho vazio. Leve mais um!', `${placed} passarinhos nos ninhos.`)
      const hungry = Array.from({ length: config.nests }, (_, nest) => nest).filter(
        (nest) => play.nestOf.filter((value) => value === nest).length < per,
      )
      return notYet(
        'Ainda tem filhote com fome e minhoca no chão!',
        `${placed} minhocas dadas.`,
        hungry.map((nest) => `ninho-${nest}`),
      )
    }
    if (config.question === 'alimentar') return ok(done, 'Todos comeram.')
    if (play.answer === null) return notYet('Agora escolha uma carta.', 'Sem carta.')
    return play.answer === solution.answer
      ? ok(done, `Carta ${play.answer}.`)
      : config.theme === 'filhotes'
        ? notYet('Conte os buraquinhos vazios nos ninhos.', `Carta ${play.answer}.`, [
            `carta-${play.answer}`,
          ])
        : // A tela conta junto, em voz alta, os passarinhos da pergunta.
          notYet('Vamos contar juntos?', `Carta ${play.answer}.`, [
            `carta-${play.answer}`,
            'contar-juntos',
          ])
  }
  if (
    config.mechanic === 'barquinho' &&
    play.mechanic === 'barquinho' &&
    solution.mechanic === 'barquinho'
  ) {
    if (play.answer === null) return notYet('Escolha uma carta antes.', 'Sem carta.')
    if (play.answer === solution.answer) return ok(done, `Previu ${play.answer}.`)
    // A tela já mostrou a viagem e contou junto: o Zappy conta como foi.
    const startAndEnd = config.start + faiscaBusDelta(config)
    const feedback =
      config.theme === 'onibus'
        ? faiscaBusTripSpeech(config)
        : `Ficaram ${startAndEnd}. Vamos tentar prever de novo?`
    return notYet(
      startAndEnd === play.answer && config.ask === 'inicio'
        ? 'Esse é o número depois das paradas. E antes?'
        : feedback,
      `Previu ${play.answer}.`,
      [`carta-${play.answer}`],
    )
  }
  if (config.mechanic === 'balanca' && play.mechanic === 'balanca' && config.melons) {
    const { count, weight } = config.melons
    const heavy = count * weight + config.left
    const summary = `${play.right} maçãs para ${heavy}.`
    if (play.right > heavy) return notYet('Agora as maçãs pesam mais. Tire uma maçã.', summary)
    if (play.right < heavy) {
      const one = faiscaCapitalize(faiscaNumberWord(weight, true))
      if (play.right === weight && config.left > 0)
        return notYet(
          config.left === 1
            ? `${one} maçãs equilibram a melancia. E a maçã que está com ela?`
            : `${one} maçãs equilibram a melancia. E as ${faiscaNumberWord(config.left, true)} maçãs que estão com ela?`,
          summary,
        )
      if (play.right === weight && count > 1)
        return notYet(`${one} maçãs pesam uma melancia só. E a outra melancia?`, summary)
      return notYet('O lado da melancia ainda pesa mais. Ponha mais maçãs.', summary)
    }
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
    // A tela diz o trem junto, vagão por vagão, até antes da bandeira.
    return notYet('Vamos dizer o trem juntos até a bandeira?', `Escolheu ${name(play.flag)}.`, [
      `figura-${play.flag}`,
      'dizer-juntos',
    ])
  }
  if (config.mechanic === 'colar' && play.mechanic === 'colar' && solution.mechanic === 'colar') {
    const blanks = faiscaBeadBlanks(config)
    if (play.filled.some((value) => value === null))
      return notYet('Ainda falta conta no colar.', 'Colar incompleto.')
    const wrong = blanks.filter(
      (position, index) => play.filled[index] !== solution.block[position % solution.block.length],
    )
    if (wrong.length)
      return notYet(
        'Uma conta não combina. Diga o colar em voz alta!',
        `${wrong.length} contas fora do padrão.`,
        wrong.map((position) => `conta-${position}`),
      )
    if (config.cut) {
      if (play.cutAfter === null)
        return notYet('Agora toque na tesoura onde o colar recomeça.', 'Sem corte.')
      if (play.cutAfter !== solution.cutAfter)
        return notYet(
          play.cutAfter < (solution.cutAfter ?? 0)
            ? 'Ainda não recomeçou. Olhe mais para a frente.'
            : 'Passou! O colar já tinha recomeçado antes.',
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
    if (trace.blockedAt !== null) {
      const from = trace.points[trace.points.length - 1] ?? config.start
      const step = { up: [0, -1], right: [1, 0], down: [0, 1], left: [-1, 0] }[
        play.commands[trace.blockedAt] ?? 'up'
      ]
      const [x, y] = [from.x + (step?.[0] ?? 0), from.y + (step?.[1] ?? 0)]
      const rock = config.rocks.some((item) => item.x === x && item.y === y)
      return notYet(
        `Ops! ${rock ? 'Bateu na pedra' : 'Saiu da malha'} no passo ${trace.blockedAt + 1}. Troque essa seta.`,
        'Bateu.',
        [`passo-${trace.blockedAt}`],
      )
    }
    if (!trace.reached) return notYet('Parou antes da casa. Falta caminho!', 'Não chegou.')
    const stops = config.waypoints ?? []
    const missed = stops.flatMap((stop, index) => (trace.visited.includes(index) ? [] : [stop]))
    if (missed.length)
      return notYet(
        `Chegou em casa, mas esqueceu a ${missed[0]?.picture === 'flor' ? 'flor' : 'maçã'}!`,
        'Pulou uma parada.',
        missed.map((stop) => `parada-${stop.x},${stop.y}`),
      )
    const shortest = faiscaShortestPath(config)
    if (solution.goal === 'shortest' && shortest !== null && play.commands.length > shortest)
      return notYet(
        stops.length
          ? `Pegou tudo! Mas usou ${play.commands.length} setas. Dá com ${shortest}.`
          : `Chegou! Mas usou ${play.commands.length} setas. Dá para usar menos?`,
        `${play.commands.length} setas.`,
      )
    return ok(done, `${play.commands.length} setas.`)
  }
  if (config.mechanic === 'montagem' && play.mechanic === 'montagem') {
    const tray = config.pieces.filter((piece) => !play.placed.some((pose) => pose.id === piece.id))
    const spare = Boolean(config.spare)
    if (tray.length && !spare)
      return notYet(
        'Ainda tem peça esperando aqui do lado.',
        'Peças na bandeja.',
        tray.map((p) => p.id),
      )
    if (spare && play.placed.length === 0)
      return notYet('Arraste uma peça para o lugar tracejado.', 'Nenhuma peça.')
    const result = faiscaAssemblyCells(config, play.placed)
    if (result.overlap.length)
      return notYet(
        spare ? 'Ficou peça em cima de outra.' : 'Duas peças ficaram uma em cima da outra.',
        'Sobreposição.',
        result.overlap.map((key) => `celula-${key}`),
      )
    const blocked = new Set((config.blocked ?? []).map(([x, y]) => `${x},${y}`))
    const onBlocked = result.outside.filter((key) => blocked.has(key))
    if (onBlocked.length)
      return notYet(
        'Ficou peça em cima de outra.',
        'Em cima da casa ocupada.',
        onBlocked.map((key) => `celula-${key}`),
      )
    if (result.outside.length)
      return notYet(
        spare
          ? 'Um pedaço saiu do lugar tracejado.'
          : 'Um pedaço saiu da borda. Tente girar ou mover.',
        'Fora do alvo.',
        result.outside.map((key) => `celula-${key}`),
      )
    if (result.holes.length)
      return notYet(
        'Olha o buraco piscando! Falta cobrir ali.',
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
    // Primeiro a fita dos pequenos; a dos grandes é para conferir a carta, se quiser.
    const small = units[0] === 1 ? 0 : 1
    const smallNeed = snakes[small].length
    if (config.fill) {
      const filled = play.filled ?? [0, 0]
      if (filled[small] < smallNeed)
        return notYet('Ainda tem fita sem bloco. Ponha mais um.', 'Fita incompleta.', [
          `fita-${small}`,
        ])
      for (const index of [0, 1] as const)
        if (filled[index] * units[index] > snakes[index].length)
          return notYet('Esse não cabe: passa do fim da fita.', 'Bloco a mais.', [`fita-${index}`])
    }
    if (config.asks.includes('quantos')) {
      if (play.count == null)
        return notYet(
          `${faiscaCapitalize(faiscaNumberWord(smallNeed))} pequenos! E blocos grandes: quantos cobrem a mesma fita?`,
          'Sem carta.',
        )
      if (play.count !== solution.count)
        return notYet('Cubra a fita de baixo com blocos grandes e conte.', `Carta ${play.count}.`, [
          `carta-${play.count}`,
        ])
    }
    if (config.asks.includes('maior')) {
      if (play.bigger === null) return notYet('Toque na cobra mais comprida.', 'Sem escolha.')
      if (play.bigger !== solution.bigger) {
        const [a, b] = snakes
        const big = units[0] === 2 ? 0 : 1
        const bigBlocks = snakes[big].length / 2
        const smallBlocks = snakes[small].length
        return notYet(
          play.measured
            ? `Conte de novo: a ${a.color} tem ${a.length} pequenos, a ${b.color} tem ${b.length}.`
            : smallBlocks > bigBlocks
              ? `${faiscaCapitalize(faiscaNumberWord(smallBlocks))} é mais que ${faiscaNumberWord(bigBlocks)}, mas o bloco grande vale dois pequenos! Meça as duas com o pequeno.`
              : 'O bloco grande vale dois pequenos! Meça as duas com o pequeno.',
          play.measured ? 'Mediu e escolheu a menor.' : 'Comparou só os números.',
          [play.bigger],
        )
      }
    }
    return ok(done, 'Mediu com blocos.')
  }
  if (config.mechanic === 'medir' && play.mechanic === 'medir' && solution.mechanic === 'medir') {
    if (play.offsets[0] !== 0 || play.offsets[1] !== 0) {
      // Escolheu antes de medir: o Zappy pede a prova, certa ou não.
      if (config.asks.includes('maior') && play.bigger !== null)
        return play.bigger === solution.bigger
          ? notYet('Isso! Agora prove: encoste as duas na parede.', 'Escolheu antes de medir.')
          : notYet('Será? Encoste as duas na parede para comparar!', 'Escolheu antes de medir.', [
              play.bigger,
            ])
      return notYet('Para comparar, encoste as duas cobrinhas na parede.', 'Fora da parede.')
    }
    if (config.asks.includes('maior')) {
      if (play.bigger === null) return notYet('Qual é a maior? Toque nela.', 'Sem escolha.')
      if (play.bigger !== solution.bigger)
        return notYet('Conte os blocos de novo.', 'Escolheu a menor.', [play.bigger])
    }
    if (config.asks.includes('diferenca')) {
      const [a, b] = config.snakes ?? []
      const longer = a && b && a.length >= b.length ? a : b
      const shorter = longer === a ? b : a
      if (play.difference === null)
        return notYet(`Quantos blocos a ${longer?.color ?? 'maior'} tem a mais?`, 'Sem carta.')
      if (play.difference !== solution.difference)
        return notYet(
          `Olhe os blocos da ${longer?.color ?? 'maior'} que passam da ${shorter?.color ?? 'menor'}.`,
          `Carta ${play.difference}.`,
          [`carta-${play.difference}`],
        )
    }
    return ok(done, 'Mediu do mesmo começo.')
  }
  if (
    config.mechanic === 'sequencia' &&
    play.mechanic === 'sequencia' &&
    solution.mechanic === 'sequencia'
  ) {
    if (play.slots.some((value) => value === null))
      return notYet('Ainda tem casinha vazia. Coloque uma figura em cada uma.', 'Casinhas vazias.')
    const intruders = play.slots.filter(
      (value): value is string => value !== null && !solution.order.includes(value),
    )
    if (intruders.length) {
      const picture = config.cards.find((item) => item.id === intruders[0])?.picture
      const feminine = picture ? faiscaPictureIsFeminine(picture) : true
      const name = picture ? FAISCA_PICTURE_NAMES[picture] : 'figura'
      return notYet(
        `${feminine ? 'Essa' : 'Esse'} ${name} é de outra história! Tire ${feminine ? 'ela' : 'ele'} daí.`,
        'Intruso na sequência.',
        intruders,
      )
    }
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
      return notYet(
        'Opa! Esse combina com todas as pistas. Ele pode ser o escondido!',
        'Riscou o escondido.',
        [solution.hidden],
      )
    const left = config.monsters.filter((item) => !play.crossed.includes(item.id))
    if (left.length > 1)
      return notYet('Ainda dá para riscar mais monstrinhos.', `${left.length} sobrando.`)
    if (config.askUseless) {
      if (play.useless === null)
        return notYet('Achou! Agora: qual pista não ajudou em nada? Toque nela.', 'Sem pista.')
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
    if (play.pick == null)
      return notYet('Primeiro toque no saquinho onde é mais fácil tirar estrela.', 'Sem escolha.')
    if (play.pick === solution.pick) return ok(done, `Saquinho ${play.pick === 0 ? 'A' : 'B'}.`)
    const chosen = play.pick === 0 ? config.bag : config.compareWith
    const stars = chosen.filter((item) => item === 'estrela').length
    const moons = chosen.length - stars
    return notYet(
      `No ${play.pick === 0 ? 'A' : 'B'} tem ${moons > stars ? 'mais lua que estrela' : moons === stars ? 'tanta lua quanto estrela' : 'menos estrela que no outro'}.${config.draws > 0 ? ` Quer tirar ${config.draws} vezes de cada para ver?` : ''}`,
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
      return notYet(
        stars ? 'Sem lua, ela nunca sai!' : 'Sem estrela, ela nunca sai!',
        `${stars} e ${moons}.`,
      )
    if (stars !== moons)
      return notYet(
        stars > moons
          ? 'Tem mais estrela que lua. A estrela ainda tem mais chance.'
          : 'Agora tem mais lua que estrela.',
        `${stars} estrelas e ${moons} luas.`,
      )
    return ok(done, `${stars} estrelas e ${moons} luas.`)
  }
  if (
    config.mechanic === 'sorteio' &&
    play.mechanic === 'sorteio' &&
    solution.mechanic === 'sorteio'
  ) {
    const bag = config.bag.filter((_, index) => play.kept[index])
    // Uma pergunta por vez, como no canvas: a primeira sem resposta ou com resposta trocada.
    for (const [index, question] of config.questions.entries()) {
      const answer = play.answers[index] ?? null
      const target = question.target
      if (answer === null)
        return index === 0
          ? notYet('Responda olhando o saquinho.', 'Sem resposta.')
          : notYet(`Isso! E vai sair uma ${target}?`, `Falta a pergunta ${index + 1}.`, [
              `pergunta-${index - 1}-certa`,
            ])
      if (answer !== solution.answers[index]) {
        const other = target === 'estrela' ? 'lua' : 'estrela'
        const feedback = !bag.includes(target)
          ? answer === 'certeza'
            ? `Não tem nenhuma ${target} lá dentro!`
            : `Olhe bem: tem alguma ${target} lá dentro?`
          : bag.every((item) => item === target)
            ? answer === 'impossivel'
              ? `Mas tem ${target} lá dentro! Pode sair sim.`
              : `Olhe bem: só tem ${target} lá dentro!`
            : answer === 'certeza'
              ? `Tem ${other} lá dentro também. Pode sair ${other}!`
              : `Mas tem ${target} lá dentro! Pode sair sim.`
        return notYet(feedback, 'Resposta diferente.', [`pergunta-${index}`])
      }
    }
    if (config.arrange) {
      const other = config.arrange === 'estrela' ? 'lua' : 'estrela'
      if (bag.length === 0)
        return notYet(`Saquinho vazio não dá nada! Ponha uma ${config.arrange} de volta.`, 'Vazio.')
      if (faiscaChanceAnswer(bag, config.arrange) !== 'certeza')
        return notYet(`Ainda tem ${other} lá dentro. Pode sair ${other}!`, 'Saquinho misturado.')
    }
    if (play.draws.length < config.draws)
      return notYet(
        `${config.arrange ? 'Agora vamos testar!' : 'Vamos testar!'} Toque em Sortear ${faiscaNumberWord(config.draws, true)} vezes.`,
        `${play.draws.length} sorteios.`,
        config.questions.map((_, index) => `pergunta-${index}-certa`),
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
          'Essa está em duas rodinhas! Cada uma fica numa rodinha só.',
          'Repetida.',
          twice,
        )
      const bad = groups.find((group) => group.length !== size)
      if (bad)
        return notYet(
          `Essa rodinha tem ${bad.length}. As rodinhas são de ${size}!`,
          'Grupo de outro tamanho.',
          bad,
        )
      const loose = config.items.filter((item) => !count.has(item.id)).map((item) => item.id)
      if (loose.length >= size)
        return notYet(
          groups.length
            ? 'Ainda dá para fazer mais uma rodinha com essas!'
            : 'Faça rodinhas em volta das figuras.',
          `${loose.length} soltas.`,
          loose,
        )
      if (config.rule.askRemainder) {
        const picture = config.items[0]?.picture
        const plural = picture ? faiscaPicturePlural(picture) : 'figuras'
        const feminine = picture ? faiscaPictureIsFeminine(picture) : true
        if (play.remainder === null)
          return notYet(
            `Muito bem! E quant${feminine ? 'as' : 'os'} ${plural} sobraram fora das rodinhas?`,
            'Sem carta.',
            ['pergunta-sobra'],
          )
        if (play.remainder !== solution.remainder)
          return notYet(
            `Conte ${feminine ? 'as' : 'os'} ${plural} que ficaram fora das rodinhas.`,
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
    const countOf = (picture: string) =>
      config.items.filter((item) => item.picture === picture).length
    const fewer = countOf(from) <= countOf(to) ? from : to
    const more = fewer === from ? to : from
    const a = (picture: string) => (faiscaPictureIsFeminine(picture) ? 'uma' : 'um')
    const os = (picture: string) => (faiscaPictureIsFeminine(picture) ? 'as' : 'os')
    if (pairs.length < expected)
      return notYet(
        `Ligue cada ${FAISCA_PICTURE_NAMES[fewer]} a ${a(more)} ${FAISCA_PICTURE_NAMES[more]} com uma linha.`,
        `${pairs.length} pares.`,
        [...used],
      )
    if (play.more === null)
      return notYet(
        `Tod${os(fewer)} ${os(fewer)} ${faiscaPicturePlural(fewer)} têm par. Sobrou alguém? Então, quem tem mais?`,
        'Sem escolha.',
      )
    if (play.more !== solution.more)
      return notYet(
        `${faiscaCapitalize(os(play.more))} ${faiscaPicturePlural(play.more)} estão mais espalhad${os(play.more)}, mas olhe: sobrou ${a(more)} ${FAISCA_PICTURE_NAMES[more]} sem par!`,
        'Escolheu o grupo menor.',
        [`mais-${play.more}`],
      )
    return ok(done, `${pairs.length} pares.`)
  }
  if (
    config.mechanic === 'cubos3d' &&
    play.mechanic === 'cubos3d' &&
    solution.mechanic === 'cubos3d'
  ) {
    if (play.answer === null) return notYet('Escolha uma carta.', 'Sem carta.')
    if (play.answer === solution.answer) return ok(done, `${play.answer} cubinhos.`)
    // Errou para menos: a tela ajuda sozinha (gira para ver atrás ou separa os cubinhos).
    const card = `carta-${play.answer}`
    if (config.target) {
      const missing = faiscaCubesMissing(config)
      // Uma parede de um cubinho só não tem “atrás”: girar esconderia os buracos.
      if (play.answer < missing && config.target[2] === 1)
        return notYet('Tem mais buraco! Conte os tracejados outra vez.', `Carta ${play.answer}.`, [
          card,
        ])
      return play.answer < missing
        ? notYet('Tem mais buraco! Vou girar para você ver atrás.', `Carta ${play.answer}.`, [
            card,
            'ajuda-girar',
          ])
        : notYet('Passou! Ponha um cubinho em cada buraco e conte.', `Carta ${play.answer}.`, [
            card,
          ])
    }
    const span = (axis: 0 | 1 | 2) => {
      const values = config.cubes.map((cube) => cube[axis])
      return Math.max(...values) - Math.min(...values) + 1
    }
    const box = span(0) * span(1) * span(2)
    if (play.answer === box && box > solution.answer)
      return notYet(
        `Parece ${box}, mas olhe por trás! Vou girar para você.`,
        `Carta ${play.answer}.`,
        [card, 'ajuda-girar'],
      )
    return play.answer < solution.answer
      ? notYet(
          'Tem mais! Alguns estão escondidos. Vou separar para você contar.',
          `Carta ${play.answer}.`,
          [card, 'ajuda-separar'],
        )
      : notYet('Contou demais! Separe e conte de novo, um por um.', `Carta ${play.answer}.`, [card])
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
          ? 'Esse quadradinho está com a cor trocada.'
          : 'Esse quadradinho não tem par na outra asa.',
        `${wrong.length} fora do espelho.`,
        wrong.map((item) => `quadro-${key(item)}`),
      )
    const missing = expected.filter((item) => !painted.some((other) => key(other) === key(item)))
    if (missing.length)
      return notYet('Quase! Ainda falta pintar. Olhe a outra asa.', `${missing.length} faltando.`)
    return ok(done, 'Asa espelhada.')
  }
  if (config.mechanic === 'roda' && play.mechanic === 'roda' && solution.mechanic === 'roda') {
    if (play.answer === null) return notYet('Toque no dia certo da roda.', 'Sem dia.')
    if (play.answer === solution.answer) return ok(done, FAISCA_WEEK_DAYS[play.answer] ?? '')
    const day = (value: number) => faiscaCapitalize(faiscaWeekDayName(value))
    let feedback = 'Ande com o Zappy um dia por vez e conte os passos.'
    if (config.label === 'ontem') {
      const today = config.start + 1
      feedback =
        play.answer === config.start
          ? `${day(config.start)} foi ontem! Amanhã é depois de hoje.`
          : play.answer === ((today % 7) + 7) % 7
            ? `${day(today)} é hoje! E amanhã?`
            : `Esse dia não é amanhã. Ontem ${faiscaWeekDayName(config.start)}, hoje...?`
    } else if (play.answer === config.start) feedback = 'Esse é hoje! Ande com o Zappy.'
    else if (config.steps > 0) {
      const ahead = (((play.answer - config.start) % 7) + 7) % 7
      feedback = `${day(play.answer)} é daqui a ${ahead === 1 ? 'um dia' : `${ahead} dias`}. Precisa de ${config.steps}.`
    }
    return notYet(feedback, `Escolheu ${FAISCA_WEEK_DAYS[play.answer]}.`, [`dia-${play.answer}`])
  }
  if (config.mechanic === 'casas' && play.mechanic === 'casas' && solution.mechanic === 'casas') {
    const fila = config.mode === 'fila'
    if (play.slotOf.some((slot) => slot === null))
      return notYet(
        fila ? 'Ainda tem criança fora da fila.' : 'Ainda tem bicho sem casa.',
        'Falta gente.',
      )
    const broken = config.clues.flatMap((clueItem, index) =>
      faiscaHouseClueHolds(config, clueItem, play.slotOf) === false ? [`pista-${index}`] : [],
    )
    const firstBroken = config.clues.find(
      (clueItem) => faiscaHouseClueHolds(config, clueItem, play.slotOf) === false,
    )
    if (broken.length && firstBroken)
      return notYet(
        `Olhe a pista vermelha: ${faiscaHouseClueSpeech(firstBroken, config.mode)}`,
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
    const summary = `${play.photos.length} fotos de ${config.rows.length * config.columns.length}.`
    const unused =
      config.rows.some((_, row) => !play.photos.some(([r]) => r === row)) ||
      config.columns.some((_, column) => !play.photos.some(([, c]) => c === column))
    // Item sem uso: o álbum ainda não mostra a linha dele (marcar entregaria o que falta).
    if (unused)
      return notYet(
        config.theme === 'sorvete'
          ? 'Tem sabor ou cobertura que você ainda não usou.'
          : 'Tem roupa que você ainda não usou.',
        summary,
      )
    if (missing.length) return notYet('Falta foto! Olhe o buraco no álbum.', summary, missing)
    return ok(done, `${play.photos.length} fotos.`)
  }
  throw new Error('A resposta não corresponde ao jogo fixado.')
}
