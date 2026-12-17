// `.tsx` por causa do export `./components/*` do pacote (como o `activity-player-api.tsx`).
import type { ActivityPlayerView } from '@sistemazero/core/activity-attempts'
import {
  ACTIVITY_ACTIVE_SECONDS_MAX,
  ACTIVITY_READ_ALOUD_MAX,
  type ActivityChoiceVisual,
  type ActivityInteractionFigure,
} from '@sistemazero/core/activity-interactions'
import { assessmentSections } from '@sistemazero/core/activity-learning'
import type { LearnerActivityContent } from '@sistemazero/core/activity-library'

/**
 * O Simulado do Explorador lido do conteúdo publicado (sem nada da correção): as questões, os
 * trechos e, só com a prova encerrada, a correção de cada questão. Tudo puro, para o player e
 * para os testes.
 */

export const LETRAS = ['A', 'B', 'C', 'D', 'E', 'F'] as const
/** A sexta alternativa das provas: entregar sem resposta (a criança "pula" no lugar dela). */
export const EM_BRANCO = 'blank'

export type FiguraDoExplorador = Extract<ActivityInteractionFigure, { kind: 'explorador' }>
export type Alternativa = Readonly<{
  id: string
  letra: string
  label: string
  visual?: ActivityChoiceVisual
}>
export type Questao = Readonly<{
  stepId: string
  /** 1, 2, 3… */
  numero: number
  enunciado: string
  figura: FiguraDoExplorador | null
  alternativas: readonly Alternativa[]
  /** O tema da questão, do critério ("Questão 3: O colar que se repete."). */
  tema: string | null
  /** 0, 1 ou 2. */
  trecho: number
}>
export type Trecho = Readonly<{ inicio: number; fim: number }>
export type Simulado = Readonly<{
  titulo: string
  minutos: number
  questoes: readonly Questao[]
  trechos: readonly Trecho[]
}>

/**
 * Os trechos com pausa, na régua única do core (`assessmentSections`, a mesma do relatório e do
 * Admin), em índices do player: três iguais quando divide por 3 (15 → 5, 24 → 8); senão três quase
 * iguais (os primeiros com uma a mais); até 5 questões, um trecho só.
 */
export function trechosDaProva(total: number): readonly Trecho[] {
  return assessmentSections(total).map((section) => ({
    inicio: section.from - 1,
    fim: section.to - 1,
  }))
}

const TEMA = /^Questão\s+\d+\s*:\s*/i
function temaDo(statement: string | undefined): string | null {
  if (!statement) return null
  const tema = statement
    .replace(TEMA, '')
    .replace(/\.\s*$/, '')
    .trim()
  return tema || null
}

/**
 * As questões, quando TODOS os passos são de escolha (a prova inteira numa atividade só). Não
 * confere a faixa nem o modo: quem decide se é o simulado é o detector do app.
 */
export function lerSimulado(content: LearnerActivityContent): Simulado | null {
  if (!content.steps.length) return null
  const trechos = trechosDaProva(content.steps.length)
  const criterios = new Map(content.criteria.map((item) => [item.id, item.statement]))
  const questoes: Questao[] = []
  for (const [index, step] of content.steps.entries()) {
    if (step.workspace.kind !== 'interactive') return null
    const interaction = step.workspace.interaction
    if (interaction.kind !== 'choice') return null
    const alternativas = interaction.config.choices
      .filter((choice) => choice.id !== EM_BRANCO)
      .map((choice, k) => ({
        id: choice.id,
        letra: LETRAS[k] ?? String(k + 1),
        label: choice.label,
        ...(choice.visual ? { visual: choice.visual } : {}),
      }))
    if (alternativas.length < 2) return null
    const figura = interaction.figure?.kind === 'explorador' ? interaction.figure : null
    questoes.push({
      stepId: step.id,
      numero: index + 1,
      enunciado: interaction.prompt,
      figura,
      alternativas,
      tema: temaDo(step.criterionIds.map((id) => criterios.get(id)).find(Boolean)),
      trecho: Math.max(
        0,
        trechos.findIndex((t) => index >= t.inicio && index <= t.fim),
      ),
    })
  }
  return {
    titulo: content.variantTitle || content.title,
    minutos: content.estimatedMinutes,
    questoes,
    trechos,
  }
}

/** O trecho que termina nesta questão (e que tem pausa depois); `null` no meio ou no fim. */
export function trechoQueTerminaEm(simulado: Simulado, index: number): number | null {
  const t = simulado.trechos.findIndex((trecho) => trecho.fim === index)
  return t >= 0 && t < simulado.trechos.length - 1 ? t : null
}

/** A escolha guardada de cada questão (o branco conta como sem resposta enquanto está aberta). */
export function escolhasGuardadas(
  simulado: Simulado,
  view: ActivityPlayerView,
  comBranco = false,
): (string | null)[] {
  return simulado.questoes.map((questao) => {
    const state = view.interactions?.find((item) => item.stepId === questao.stepId)?.state
    if (state?.kind !== 'choice' || !state.choiceId) return null
    if (state.choiceId === EM_BRANCO) return comBranco ? EM_BRANCO : null
    return questao.alternativas.some((a) => a.id === state.choiceId) ? state.choiceId : null
  })
}

export const provaEncerrada = (view: ActivityPlayerView) => view.attempt.state === 'completed'

export type Correcao = Readonly<{
  /** A escolha entregue (`null` = em branco). */
  escolha: string | null
  certa: string | null
  acertou: boolean
  /** O porquê da escolha errada, como o servidor devolveu depois de encerrar. */
  porque: string
  comoPensar: string
  /** A aula do curso (o jogo da mesma parada no Explorador Básico). */
  aula: number | null
}>

const AULA = /^explorador-aula-(\d{1,2})$/
export function aulaDaHabilidade(skillKey: string | null | undefined): number | null {
  const match = skillKey ? AULA.exec(skillKey) : null
  const aula = match ? Number(match[1]) : Number.NaN
  return Number.isInteger(aula) && aula > 0 ? aula : null
}

/**
 * A correção de cada questão, só com a prova encerrada: a certa e o caminho vêm do
 * `assessmentReview`; o porquê da escolhida, do retorno de cada resposta. Sem o review (servidor
 * anterior), o acerto sai do resultado da resposta e a certa fica desconhecida.
 */
export function corrigir(simulado: Simulado, view: ActivityPlayerView): Correcao[] | null {
  if (!provaEncerrada(view)) return null
  const escolhas = escolhasGuardadas(simulado, view, true)
  return simulado.questoes.map((questao, index) => {
    const review = view.assessmentReview?.find((item) => item.stepId === questao.stepId)
    const resposta = view.interactions?.find((item) => item.stepId === questao.stepId)
    const escolhida = escolhas[index] ?? null
    const escolha = escolhida === EM_BRANCO ? null : escolhida
    const certa = review?.answerId ?? null
    const acertou = certa ? escolha === certa : resposta?.result === 'passed'
    return {
      escolha,
      certa,
      acertou,
      porque: resposta?.feedback ?? '',
      comoPensar: review?.explanation ?? '',
      aula: aulaDaHabilidade(review?.skillKey),
    }
  })
}

/** O que o Zappy lê numa questão: o enunciado e as alternativas ("A, 542. B, 524."). */
export function leituraDaQuestao(questao: Questao): string[] {
  return [
    questao.enunciado,
    `${questao.alternativas.map((a) => `${a.letra}, ${a.label}`).join('. ')}.`,
  ]
}

/** "Falta 1 questão." / "Faltam 3 questões." */
export function faltamTexto(faltam: number) {
  return faltam === 1 ? 'Falta 1 questão.' : `Faltam ${faltam} questões.`
}

/** Os temas que valem treinar, até `limite`, e "e mais N". */
export function valeTreinar(
  simulado: Simulado,
  correcao: readonly Correcao[],
  limite: number,
): string {
  const erradas = simulado.questoes.flatMap((questao, i) =>
    correcao[i]?.acertou
      ? []
      : [`${questao.numero}. ${questao.tema ?? `Questão ${questao.numero}`}`],
  )
  if (!erradas.length) return 'Nada! Você acertou todas.'
  const mais = erradas.length - limite
  return `${erradas.slice(0, limite).join(' · ')}${mais > 0 ? ` e mais ${mais}` : ''}`
}

// ── O tempo e as leituras de cada questão (medidos no aparelho) ─────────────────────────────

/** Cada trecho contínuo com a questão na tela vale no máximo 10 minutos (página esquecida). */
export const TEMPO_MAXIMO_SEGUIDO_MS = 10 * 60_000

/** O acumulado de cada questão: milissegundos na tela e quantas vezes pediu a leitura. */
export type MedidasDoSimulado = Readonly<{ ms: readonly number[]; leituras: readonly number[] }>

/** O apoio que vai em cada `save`/`submit`: a leitura é apoio de acesso, não pista. */
export type ApoioDaQuestao = Readonly<{
  access: boolean
  solutionHint: false
  openedHints: 0
  readAloud: number
  activeSeconds: number
}>

const inteiro = (valor: unknown) =>
  typeof valor === 'number' && Number.isFinite(valor) && valor > 0 ? Math.round(valor) : 0

/**
 * O relógio das questões. Só conta entre `abrir(q)` e `fechar()` (quem chama abre com a tela da
 * questão aberta e a página visível); cada trecho contínuo para em `TEMPO_MAXIMO_SEGUIDO_MS`.
 * `relogio` em milissegundos (`performance.now` no aparelho, falso nos testes).
 */
export function medidorDoSimulado(
  total: number,
  relogio: () => number,
  inicial?: Partial<MedidasDoSimulado>,
) {
  const ms = Array.from({ length: total }, (_, i) => inteiro(inicial?.ms?.[i]))
  const leituras = Array.from({ length: total }, (_, i) =>
    Math.min(ACTIVITY_READ_ALOUD_MAX, inteiro(inicial?.leituras?.[i])),
  )
  let aberto: { q: number; desde: number; contado: number } | null = null
  /** Passa para a questão o que correu do trecho aberto até agora (sem fechar). */
  const contar = () => {
    if (!aberto) return
    const corrido = Math.min(TEMPO_MAXIMO_SEGUIDO_MS, Math.max(0, relogio() - aberto.desde))
    ms[aberto.q] = (ms[aberto.q] ?? 0) + Math.max(0, corrido - aberto.contado)
    aberto.contado = Math.max(aberto.contado, corrido)
  }
  return {
    abrir(q: number) {
      if (q < 0 || q >= total || aberto?.q === q) return
      contar()
      aberto = { q, desde: relogio(), contado: 0 }
    },
    fechar() {
      contar()
      aberto = null
    },
    ouviu(q: number) {
      if (q < 0 || q >= total) return
      leituras[q] = Math.min(ACTIVITY_READ_ALOUD_MAX, (leituras[q] ?? 0) + 1)
    },
    apoio(q: number): ApoioDaQuestao {
      contar()
      const readAloud = leituras[q] ?? 0
      return {
        access: readAloud > 0,
        solutionHint: false,
        openedHints: 0,
        readAloud,
        activeSeconds: Math.min(ACTIVITY_ACTIVE_SECONDS_MAX, Math.round((ms[q] ?? 0) / 1000)),
      }
    },
    medidas(): MedidasDoSimulado {
      contar()
      return { ms: ms.map((valor) => Math.round(valor)), leituras: [...leituras] }
    },
  }
}
export type MedidorDoSimulado = ReturnType<typeof medidorDoSimulado>
