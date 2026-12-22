/**
 * A ponte do Pensa Faísca com a Cena Viva (canvas "Pensa Faísca", 15/12/2026): a história que a
 * criança montou nos cinco lugares do quadro (Quem?, Onde?, Primeiro, Depois, No final) vira o
 * palco de um projeto novo, e os três passos acompanham o editor na faixa "Minha ideia".
 *
 * Módulo puro: sem Blockly, sem React, sem armazenamento. O palco usa ids e imagens do quadro (o balão escrito
 * pela criança fica no quadro), e os blocos NÃO vêm colocados: quem programa é a criança. O "Feito"
 * de cada passo é lido dos programas da cena, procurando o bloco da ação embaixo do personagem.
 */
import {
  FAISCA_DESCRIBED_ACTOR_ART,
  FAISCA_SKETCH_SPRITE_SIZE,
  faiscaAction,
  faiscaSketchSprite,
  type PensaFaiscaStory,
  type PensaFaiscaStoryStep,
} from '@sistemazero/core/pensa/faisca'
import type { ProjectAsset } from '../../core/projectAssets'
import type { JSStatement, SZIRV2 } from '../../ir'
import { SZIRV2Schema } from '../../ir'
import { cenaReadyArtById } from './art'
import { CENA_BLOCKS, CENA_EXTENSION_ID } from './catalog'
import { buildCenaScene } from './codec'
import type { CenaCommand, CenaScene } from './ir'
import type { CenaStageData, CenaStageKind, CenaStoredMember } from './stage'
import {
  CENA_DEFAULT_SCENE,
  CENA_READY_FALLBACK_ACTOR,
  CENA_STARTER_CELL,
  CENA_PENSA_DRAWINGS as DRAWINGS,
} from './stageGrid'

/** As casas dos personagens que aparecem nos passos, à direita do Quem (que fica no começo). */
const STEP_CELLS = [
  { coluna: 4, linha: 2 },
  { coluna: 3, linha: 1 },
  { coluna: 5, linha: 1 },
] as const

/** `pronta:<id>` de uma figura pronta do tipo pedido, ou `null` (id desconhecido ou de outro tipo). */
function readyValue(id: string | null, kind: 'character' | 'scene'): string | null {
  const art = id ? cenaReadyArtById(id) : undefined
  return art && art.kind === kind ? art.value : null
}

export function pensaStoryActorImage(story: PensaFaiscaStory): string | undefined {
  if (story.tracosQuem?.length) return faiscaSketchSprite(story.tracosQuem)
  return story.imagens?.quem ?? (story.quemContado ? FAISCA_DESCRIBED_ACTOR_ART : undefined)
}

/** As imagens ficam nos materiais do projeto. Os blocos só guardam os nomes. */
export function pensaStoryAssets(story: PensaFaiscaStory): ProjectAsset[] {
  const assets: ProjectAsset[] = []
  for (const slot of ['quem', 'onde'] as const) {
    const dataUrl = slot === 'quem' ? pensaStoryActorImage(story) : story.imagens?.onde
    const name = DRAWINGS[slot]
    if (!dataUrl) continue
    assets.push({
      id: name,
      name,
      kind: 'image',
      source: 'upload',
      dataUrl,
      ...(slot === 'onde' ? { background: true as const } : {}),
      ...(slot === 'quem' && story.tracosQuem?.length
        ? {
            width: FAISCA_SKETCH_SPRITE_SIZE,
            height: FAISCA_SKETCH_SPRITE_SIZE,
            sprite: {
              frameW: FAISCA_SKETCH_SPRITE_SIZE,
              frameH: FAISCA_SKETCH_SPRITE_SIZE,
              animations: [{ name: 'parado', from: 0, to: 0, fps: 1, loop: false }],
            },
          }
        : {}),
    })
  }
  return assets
}

/** O personagem principal da ideia na Cena Viva: o Quem, ou o gato do começo de sempre. */
export function pensaStoryActor(story: PensaFaiscaStory): string {
  if (story.tracosQuem?.length || story.imagens?.quem || story.quemContado) return DRAWINGS.quem
  return readyValue(story.quem, 'character') ?? CENA_READY_FALLBACK_ACTOR
}

/**
 * O palco da ideia: a cena do Onde (sem ela, a praia de sempre), o Quem na casa do começo e já
 * escolhido (os "Quando" da paleta nascem com ele) e os outros personagens dos passos à direita.
 */
export function cenaStageFromPensaStory(
  story: PensaFaiscaStory,
  palco: CenaStageKind,
): CenaStageData {
  const actor = pensaStoryActor(story)
  const casas: CenaStoredMember[] = [{ quem: actor, ...CENA_STARTER_CELL }]
  for (const step of story.passos) {
    const other = readyValue(step.figura, 'character')
    if (!other || casas.some((casa) => casa.quem === other)) continue
    const cell = STEP_CELLS[casas.length - 1]
    if (!cell) break
    casas.push({ quem: other, ...cell })
  }
  return {
    palco,
    inicio: story.imagens?.onde
      ? DRAWINGS.onde
      : (readyValue(story.onde, 'scene') ?? CENA_DEFAULT_SCENE),
    casas,
    escolhido: actor,
  }
}

/** A IR do projeto novo: como o começo da Cena Viva (`cenaVivaStarterIR`), com o palco da ideia. */
export function cenaVivaIRFromPensaStory(story: PensaFaiscaStory, palco: CenaStageKind): SZIRV2 {
  return SZIRV2Schema.parse({
    version: 2,
    html: [],
    css: [],
    behavior: {
      start: [buildCenaScene([], cenaStageFromPensaStory(story, palco))],
      events: [],
      loops: [],
    },
    extensions: [{ extensionId: CENA_EXTENSION_ID }],
  })
}

/**
 * O método da Cena Viva que faz a ação do passo (`pular` → `pular`, `encontrar` → `irAte`), ou
 * `null` quando o passo não tem ação (figura, desenho, balão ou vazio).
 */
export function pensaStepMethod(step: Pick<PensaFaiscaStoryStep, 'acao'>): string | null {
  const action = faiscaAction(step.acao)
  if (!action) return null
  return CENA_BLOCKS.find((entry) => !entry.hat && entry.block === action.block)?.method ?? null
}

/** Os blocos de "jeito" que guardam a escolha no primeiro campo (`cara feliz`, `tamanho crescer`). */
const CHOICE_BLOCKS = new Set(['cara', 'tamanho', 'mostrar'])

function commandMatches(command: CenaCommand, method: string, actionId: string): boolean {
  // A paleta inicial oferece Mais estrelas, enquanto projetos anteriores usam
  // Ganhar estrela. O passo do Pensa pede uma só, sem reiniciar o placar.
  if (method === 'estrela' && command.method === 'acrescentarEstrelas')
    return String(command.args[0]) === '1'
  if (command.method !== method) return false
  const action = faiscaAction(actionId)
  if (!action || !CHOICE_BLOCKS.has(action.block)) return true
  return command.args[0] === action.id
}

// Um bloco só representa duas ocorrências do mesmo passo dentro de Repetir.
// Contamos até o número de passos, sem executar a história ou expandir laços aninhados.
function countCommands(
  statements: readonly JSStatement[],
  test: (c: CenaCommand) => boolean,
  limit: number,
): number {
  let total = 0
  for (const statement of statements) {
    if (statement.type !== 'cv:command') continue
    const command = statement as CenaCommand
    if (test(command)) total++
    if (command.body) {
      const times =
        command.method === 'repetir'
          ? command.args[0] === 'sempre'
            ? limit
            : Number(command.args[0]) || 1
          : 1
      total += times * countCommands(command.body, test, limit)
    }
    if (total >= limit) return limit
  }
  return total
}

function cenaScenes(ir: unknown): CenaScene[] {
  if (!ir || typeof ir !== 'object') return []
  const start = (ir as { behavior?: { start?: unknown } }).behavior?.start
  if (!Array.isArray(start)) return []
  return (start as JSStatement[]).filter(
    (statement): statement is CenaScene => statement?.type === 'cv:scene',
  )
}

/**
 * O passo está feito no projeto? Só passo com ação conta: o bloco da ação (com a escolha certa,
 * em "feliz" ou "crescer") embaixo de um "Quando" do personagem da ideia, também dentro de
 * Repetir e Se. A leitura é local e não vale como entrega: é só o "Feito" da faixa.
 */
export function pensaStepDone(
  ir: unknown,
  step: Pick<PensaFaiscaStoryStep, 'acao'>,
  actor: string,
  occurrence = 1,
): boolean {
  const method = pensaStepMethod(step)
  if (!method || !step.acao) return false
  const actionId = step.acao
  let missing = occurrence
  for (const scene of cenaScenes(ir)) {
    for (const script of scene.scripts) {
      if (script.quem !== actor) continue
      missing -= countCommands(
        script.body,
        (command) => commandMatches(command, method, actionId),
        missing,
      )
      if (missing <= 0) return true
    }
  }
  return false
}

export function pensaStoryProgress(ir: unknown, story: PensaFaiscaStory) {
  const actor = pensaStoryActor(story)
  const occurrences = new Map<string | null, number>()
  return story.passos.map((step) => {
    const occurrence = (occurrences.get(step.acao) ?? 0) + 1
    occurrences.set(step.acao, occurrence)
    return {
      step,
      action: faiscaAction(step.acao),
      done: pensaStepDone(ir, step, actor, occurrence),
    }
  })
}

export { pensaIdeaProjectId } from '@sistemazero/core/pensa/faisca'
