import {
  type LessonLearningProgress,
  type SectionPendingKind,
  type SectionStep,
  VIDEO_WATCH_THRESHOLD,
  videoWatchedFraction,
} from '@sistemazero/core/learning'
import type { CorDeFuncao, Icone } from '@sistemazero/ui/kids'
import {
  Award,
  Backpack,
  BookOpenText,
  Clapperboard,
  Gamepad2,
  Hand,
  ListChecks,
  Send,
  Sparkles,
  Target,
} from 'lucide-react'
import type { LocalWatched } from './video-gate'

interface Rosto {
  icone: Icone
  cor: CorDeFuncao
  nome: string
}

export interface PassoDaParte extends SectionStep, Rosto {
  /** De 0 a 1: o vídeo enche enquanto a criança assiste; várias atividades, a cada uma feita. */
  quanto?: number
}

interface Bloco {
  id: string
  kind: string
  content: unknown
  blockRevision?: string
}

export const FACA_VOCE = { icone: Hand, cor: 'verde', nome: 'Faça você' } as const

const ENVIAR: Rosto = { icone: Send, cor: 'azul', nome: 'Envie' }

/** O desenho, a cor e a palavra do bloco na tela: a criança acha embaixo o que viu em cima. */
const ROSTOS: Partial<Record<SectionPendingKind, Rosto>> = {
  VIDEO_GATE_NOT_WATCHED: { icone: Clapperboard, cor: 'azul', nome: 'Assista' },
  LEARNING_GATE_INCOMPLETE: { icone: Gamepad2, cor: 'verde', nome: 'Jogue' },
  QUIZ_GATE_NOT_PASSED: { icone: ListChecks, cor: 'laranja', nome: 'Responda' },
  MATERIAL_GATE_NOT_ACCESSED: { icone: Backpack, cor: 'azul', nome: 'Consulte' },
  CERTIFICATE_GATE_NOT_ISSUED: { icone: Award, cor: 'laranja', nome: 'Conquiste' },
  'platform-action': { icone: Sparkles, cor: 'roxo', nome: 'Experimente' },
  'project-check': { icone: Target, cor: 'roxo', nome: 'Objetivos' },
  STUDIO_GATE_NOT_SUBMITTED: ENVIAR,
  PINTA_GATE_NOT_SUBMITTED: ENVIAR,
  MOLDA_GATE_NOT_SUBMITTED: ENVIAR,
  PENSA_GATE_NOT_SUBMITTED: ENVIAR,
  'submission-outdated': ENVIAR,
}

/**
 * "Faça você" ou "Jogue": o mesmo selo no cartão e no pé da aula. Basta um momento no computador para a
 * atividade inteira ser "Faça você"; o selo não troca no meio dela.
 */
export function ehFacaVoce(activity: {
  type?: string
  momentos?: readonly { interaction: { config: { mechanic: string } } }[]
}): boolean {
  if (activity.type !== 'faisca-game') return false
  const mecanicas = (activity.momentos ?? []).map((m) => m.interaction.config.mechanic)
  return (
    mecanicas.includes('sonora') ||
    mecanicas.includes('simulador') ||
    !mecanicas.some((m) => /^aula_(exp|ct|iv|aq|vs|rl)_/.test(m))
  )
}

function rostoDe(passo: SectionStep, bloco: Bloco | undefined): Rosto | undefined {
  const { activity } = (bloco?.content ?? {}) as { activity?: Parameters<typeof ehFacaVoce>[0] }
  if (activity && ehFacaVoce(activity)) return FACA_VOCE
  if (bloco?.kind === 'ebook') return { icone: BookOpenText, cor: 'azul', nome: 'Leia o livro' }
  return ROSTOS[passo.kind]
}

/**
 * O caminho da parte para o pé da aula do Kids. O members manda os passos; aqui o vídeo ganha o
 * quanto foi visto neste aparelho, antes de o servidor confirmar, e os passos iguais viram um só.
 */
export function passosDaParte({
  steps,
  blocks,
  learningProgress,
  localWatched,
}: {
  steps: readonly SectionStep[]
  blocks: readonly Bloco[]
  learningProgress: LessonLearningProgress | undefined
  localWatched: LocalWatched | undefined
}): PassoDaParte[] {
  const grupos = new Map<string, PassoDaParte[]>()
  for (const step of steps) {
    const bloco = blocks.find((b) => b.id === step.blockId)
    const rosto = rostoDe(step, bloco)
    if (!rosto) continue
    let { done } = step
    let quanto: number | undefined
    if (step.kind === 'VIDEO_GATE_NOT_WATCHED') {
      const guardado = learningProgress?.blocks.find(
        (p) => p.blockId === step.blockId && p.revision === bloco?.blockRevision,
      )
      const aqui = localWatched?.[step.blockId ?? '']
      const visto = Math.max(
        guardado ? videoWatchedFraction(guardado.answers) : 0,
        aqui && aqui.revision === bloco?.blockRevision ? aqui.fraction : 0,
      )
      done ||= visto >= VIDEO_WATCH_THRESHOLD
      quanto = done ? 1 : visto / VIDEO_WATCH_THRESHOLD
    }
    const passo = { ...step, ...rosto, done, ...(quanto === undefined ? {} : { quanto }) }
    grupos.set(rosto.nome, [...(grupos.get(rosto.nome) ?? []), passo])
  }
  return [...grupos.values()].map((iguais) => {
    const [primeiro] = iguais as [PassoDaParte, ...PassoDaParte[]]
    if (iguais.length === 1) return primeiro
    const soma = iguais.reduce((total, p) => total + (p.quanto ?? Number(p.done)), 0)
    return { ...(iguais.find((p) => !p.done) ?? primeiro), quanto: soma / iguais.length }
  })
}
