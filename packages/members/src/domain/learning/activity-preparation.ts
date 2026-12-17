import { createHash } from 'node:crypto'
import { ValidationError } from '@sistemazero/core/errors'
import {
  type InteractiveBlock,
  isLearningAnswers,
  isLegacyMaterialLesson,
  type LearningAnswers,
  type LearningAttemptView,
  type LearningBlockProgress,
  learningHints,
  readVideoCoverage,
} from '@sistemazero/core/learning'
import {
  applyExperimentSegment,
  type ExperimentSession,
  isExperimentCommand,
  packExperiment,
  readExperimentSession,
  readSceneSegment,
  type SceneCheckpoint,
  SceneConflictError,
  type SceneSegment,
  type SceneStart,
  sceneStart,
} from '@sistemazero/core/learning/scene'
import { evaluateLearningNoServidor } from '@sistemazero/core/learning/servidor'
import type { LessonBlock, LessonWithContent } from '../course/course'
import { LessonNotFoundError } from '../course/course.errors'
import { LearningConflictError } from './learning.errors'
import type { SectionProgressStructure } from './section-progress-calculation'

export interface LearningProgressInput {
  revision: string
  answers: LearningAnswers
  hintsUsed: number
  positionSeconds: number | null
}

/**
 * A cena interativa é sempre uma experiência conduzida pela criança.
 */
interface Cena {
  start: SceneStart
}
type CenaGuardada = { checkpoint: SceneCheckpoint<ExperimentSession> }

/**
 * O bloco é uma cena? Devolve por onde ela começa, ou `null`.
 *
 * ⚠️⚠️ O começo sai de `sceneStart`, a MESMA régua do player, e não de um objeto montado aqui. A
 * versão à mão levava a cena e o impulso e esquecia o CASO do professor (`setup`): o servidor
 * rejogava a experimentação no mundo de fábrica enquanto a criança via o caso. No Dia 1 do Desafio
 * (obrigatório, a nave começa em 300, 40) um toque no "+" do y concluía na tela e gravava
 * `passed:false` — e todo caso novo dos próximos lotes herdaria a divergência.
 */
export function sceneStartOf(content: Partial<InteractiveBlock> & { kind?: string }): Cena | null {
  if (content.kind !== 'interactive') return null
  const a = content.activity
  if (a?.type === 'experimentation') return { start: sceneStart(a) }
  return null
}

/** Lê o que está guardado na forma da cena certa. Formato errado devolve `null`, e quem chama
 *  trata isso como sessão INEXISTENTE: a cena recomeça limpa e a gravação nova substitui a linha. */
export function readSceneCheckpointOf(cena: Cena, answers: LearningAnswers): CenaGuardada | null {
  const { sceneSequence, sceneSessionId, sceneSegmentId, sceneCheckpoint } = answers
  if (!Number.isSafeInteger(sceneSequence) || Number(sceneSequence) < 0) return null
  if (typeof sceneSessionId !== 'string' || typeof sceneSegmentId !== 'string') return null
  const comum = {
    sequence: Number(sceneSequence),
    sessionId: sceneSessionId,
    segmentId: sceneSegmentId,
  }
  const session = readExperimentSession(cena.start.scene, sceneCheckpoint, cena.start.setup)
  return session ? { checkpoint: { ...comum, session } } : null
}

/** Aplica o segmento sobre o que estava guardado e devolve as respostas prontas para gravar. */
export function applySceneSegment(
  cena: Cena,
  guardado: CenaGuardada | null,
  segment: SceneSegment,
): LearningAnswers {
  const c = applyExperimentSegment(cena.start, guardado?.checkpoint ?? null, segment)
  const answers: LearningAnswers = {
    sceneSequence: c.sequence,
    sceneSessionId: c.sessionId,
    sceneSegmentId: c.segmentId,
    sceneCheckpoint: packExperiment(cena.start.scene, c.session),
  }
  // ⚠️ O que o SERVIDOR monta também tem de caber. Numa cena cheia de cactos o checkpoint
  // passa do limite, a gravação iria ao banco em silêncio e a tentativa seguinte — que ecoa
  // estas mesmas respostas — voltaria 400 sem caminho de volta para a criança.
  if (!isLearningAnswers(answers))
    throw new ValidationError('O estado desta experiência passou do tamanho que cabe.')
  return answers
}

export function isMaterialAccessCriterion(
  lesson: LessonWithContent,
  structure: SectionProgressStructure,
  blockId: string,
) {
  return (
    (structure.legacyLayout && isLegacyMaterialLesson(lesson.blocks)) ||
    (!structure.legacyLayout &&
      structure.sections.some(
        (section) =>
          section.intent === 'material' && section.completion?.blockIds.includes(blockId),
      ))
  )
}

export function prepareLearningProgress(
  block: LessonBlock | undefined,
  input: LearningProgressInput,
  options: { saved?: LearningBlockProgress; materialCriterion: boolean; at: Date },
) {
  const { saved, materialCriterion, at } = options
  if (!block || !['interactive', 'video', 'ebook', 'conheca'].includes(block.content.kind))
    throw new LessonNotFoundError()
  if (block.contentRevision !== input.revision) throw new LearningConflictError()
  if (!isLearningAnswers(input.answers)) throw new ValidationError('Respostas inválidas.')
  // Conheça a aula (11/12/2026): a única marca é o próprio tema, feito; sem posição nem pista.
  // Guardar o TEMA (e não só "feito") é o que deixa ler "já fez este tema" sem cruzar com o bloco.
  if (
    block.content.kind === 'conheca' &&
    (Object.keys(input.answers).length !== 1 ||
      input.answers.conheca !== block.content.tema ||
      input.positionSeconds !== null)
  )
    throw new ValidationError('O Conheça a aula só guarda que foi feito.')
  if (block.kind === 'ebook') {
    if (
      !materialCriterion ||
      Object.keys(input.answers).length !== 1 ||
      !['opened', 'downloaded'].includes(String(input.answers.materialAccess))
    )
      throw new ValidationError('O acesso a este livro não é um critério desta aula.')
  }
  if (
    block.kind === 'video' &&
    Object.keys(input.answers).length &&
    (Object.keys(input.answers).some((key) => key !== 'videoDuration' && key !== 'videoRanges') ||
      !readVideoCoverage(input.answers))
  )
    throw new ValidationError('Trechos assistidos inválidos.')
  if (
    input.positionSeconds !== null &&
    (!Number.isInteger(input.positionSeconds) ||
      input.positionSeconds < 0 ||
      input.positionSeconds > 86_400)
  )
    throw new ValidationError('Posição de vídeo inválida.')
  const hintLimit = block.content.kind === 'interactive' ? learningHints(block.content).length : 0
  if (!Number.isInteger(input.hintsUsed) || input.hintsUsed < 0 || input.hintsUsed > hintLimit)
    throw new ValidationError('Quantidade de pistas inválida.')
  let answers = input.answers
  let expectedExperienceSequence: number | null | undefined
  const cena = block.content.kind === 'interactive' ? sceneStartOf(block.content) : null
  if (cena) {
    const segment = readSceneSegment(input.answers)
    if (!segment) throw new ValidationError('Segmento de experiência inválido.')
    // Validar antes de aplicar: um comando inválido é pedido malformado (400).
    for (const comando of segment.commands)
      if (!isExperimentCommand(comando, cena.start))
        throw new ValidationError('Comando de experiência inválido para esta atividade.')
    const hash = createHash('sha256').update(JSON.stringify(segment)).digest('hex')
    const guardado = saved ? readSceneCheckpointOf(cena, saved.answers) : null
    // ⚠️⚠️ Sessão guardada que NÃO hidrata (retrato truncado, adulterado ou incoerente) vale
    // como INEXISTENTE: a cena recomeça limpa e esta gravação substitui a linha. Tratá-la como
    // conflito trancava o bloco para sempre — 409 em toda gravação, recarregar não adiantava
    // (a linha continuava no banco) e não havia caminho de cura dentro do produto. O conflito
    // de VERDADE (sessão válida de outra aba, pedido fora de ordem, segmento repetido com outro
    // conteúdo) continua abaixo, e a gravação segue presa à linha que ESTE pedido leu.
    const sequenciaNaLinha =
      saved && typeof saved.answers.sceneSequence === 'number' ? saved.answers.sceneSequence : null
    // O mesmo segmento reenviado (a rede piscou) devolve o que já foi gravado, em vez de
    // aplicar duas vezes; um segmento DIFERENTE com o mesmo id é conflito de verdade.
    if (saved && guardado?.checkpoint.segmentId === segment.segmentId) {
      if (saved.answers.segmentHash !== hash) throw new LearningConflictError()
      return { state: 'replayed' as const, progress: saved }
    }
    // A base que o cliente diz conhecer tem de ser a versão atual. Duas abas abertas, ou
    // um pedido fora de ordem, caem aqui — e perder o trabalho da outra ponta seria pior
    // que recusar este. ⚠️ Sem sessão legível a base é ZERO, que é onde o player também
    // recomeça: ele lê o checkpoint com a MESMA régua do servidor.
    if (segment.baseSequence !== (guardado?.checkpoint.sequence ?? 0))
      throw new LearningConflictError()
    // ⚠️ A trava otimista aponta para a linha que este pedido LEU, não para o que foi
    // hidratado: assim a linha ilegível é substituída, mas uma gravação concorrente que
    // entrar no meio ainda derruba esta (a sequência no banco deixa de ser a lida).
    expectedExperienceSequence = guardado?.checkpoint.sequence ?? sequenciaNaLinha
    try {
      answers = {
        ...applySceneSegment(cena, guardado, segment),
        segmentHash: hash,
      }
    } catch (error) {
      if (error instanceof SceneConflictError) throw new LearningConflictError()
      throw error
    }
  }
  return {
    state: 'ready' as const,
    expectedExperienceSequence,
    progress: {
      blockId: block.id,
      revision: input.revision,
      answers,
      hintsUsed: input.hintsUsed,
      positionSeconds: input.positionSeconds,
      attemptsCount: 0,
      result: null,
      updatedAt: at.toISOString(),
    },
  }
}

export function prepareLearningAttempt(
  block: LessonBlock | undefined,
  input: Omit<LearningProgressInput, 'positionSeconds'> & { id: string },
  options: { existing: LearningAttemptView | null; saved?: LearningBlockProgress; at: Date },
): LearningAttemptView {
  const { existing, saved, at } = options
  if (block?.content.kind !== 'interactive') throw new LessonNotFoundError()
  if (block.contentRevision !== input.revision) throw new LearningConflictError()
  if (
    !isLearningAnswers(input.answers) ||
    !Number.isInteger(input.hintsUsed) ||
    input.hintsUsed < 0 ||
    input.hintsUsed > learningHints(block.content).length
  )
    throw new ValidationError('Respostas inválidas.')
  if (existing && (existing.blockId !== block.id || existing.revision !== input.revision))
    throw new LearningConflictError()
  let answers = input.answers
  if (!existing && sceneStartOf(block.content)) {
    // ⚠️ A tentativa de uma cena NÃO usa as respostas que o cliente mandou: ela usa o que
    // o servidor guardou. O cliente só diz QUAL versão está conferindo; se ele mandar
    // outra, é porque está atrás (ou forjando), e o certo é recusar em vez de avaliar.
    if (
      !saved ||
      saved.answers.sceneSequence !== answers.sceneSequence ||
      saved.answers.sceneSessionId !== answers.sceneSessionId ||
      saved.answers.sceneSegmentId !== answers.sceneSegmentId
    )
      throw new LearningConflictError()
    // ⚠️⚠️ A SESSÃO vem do servidor; o que a CRIANÇA respondeu vem do cliente.
    //
    // Trocar o objeto inteiro descartava `checkpoint` e `prediction` — e como a pergunta
    // anexa é justamente o que dá a palavra final sobre a conclusão, a cena com pergunta
    // ficava IMPOSSÍVEL de fechar: a criança respondia, o servidor jogava a resposta fora e
    // devolvia "agora escolha a frase", para sempre. Passou despercebido enquanto só 8 dos
    // 52 blocos tinham pergunta; com a pergunta herdada do modelo, valeria para todos.
    //
    // ⚠️ E não é furo de segurança: a sessão (`sceneSequence`, `sceneSessionId`,
    // `sceneSegmentId`, `sceneCheckpoint`) continua sendo só a do servidor, que é o que o
    // cliente poderia forjar. A resposta de múltipla escolha é o que o servidor CORRIGE — é
    // o mesmo caminho de todos os outros tipos de bloco.
    const respondido: LearningAnswers = {}
    for (const chave of ['checkpoint', 'prediction'] as const)
      if (input.answers[chave] !== undefined) respondido[chave] = input.answers[chave]
    answers = { ...saved.answers, ...respondido }
  }
  const attempt = existing ?? {
    id: input.id,
    blockId: block.id,
    revision: input.revision,
    answers,
    hintsUsed: input.hintsUsed,
    result: evaluateLearningNoServidor(block.content, answers),
    createdAt: at.toISOString(),
  }
  return attempt
}
