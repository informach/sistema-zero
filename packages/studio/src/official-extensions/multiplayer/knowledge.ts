import type { EngineId, MultiplayerMode } from '@sistemazero/core/multiplayer'
import { MULTIPLAYER_REFERENCE_INDEX } from '../../examples/__gen_multiplayerReferenceIndex'
import {
  PYTHON_MULTIPLAYER_CODECS,
  PYTHON_MULTIPLAYER_PALETTE,
} from '../../python/extensions/multiplayer/catalog'
import {
  MULTIPLAYER_ENGINE_NAMES,
  MULTIPLAYER_GENERAL_FACTS,
  MULTIPLAYER_SCREEN_PHRASES,
  renderMultiplayerFacts,
} from './ai'
import { multiplayerBlocks } from './blocks'
import { multiplayerEngineDimension } from './engineDimension'
import { MULTIPLAYER_PALETTE } from './toolbox'

/**
 * O conhecimento do Multiplayer que o Zappy recebe (MP-52), por motor, linguagem, jeito de jogar e
 * o que a pessoa realmente pode usar. Só no servidor (`serverKnowledge.ts` e o member-shell): este
 * módulo lê a paleta, os blocos Python e o índice dos exemplos, que o editor não precisa carregar.
 *
 * - Os fatos gerais são os de `ai.ts`, os mesmos do manual da extensão.
 * - Os nomes dos blocos saem da paleta real (JavaScript: o rótulo do bloco, igual ao do catálogo do
 *   servidor; Python: o título do bloco). Bloco fora da paleta oficial ou fora do que a pessoa pode
 *   usar não aparece: o Zappy não sugere o que não existe.
 * - Onde cada motor roda (`MULTIPLAYER_ENGINE_SUPPORT`) é a regra das telas de hoje; o teste
 *   confere com a decisão real de cada uma (laboratório, sala, cópia web e Pro).
 * - Os jeitos de jogar de cada motor vêm dos projetos de referência da MP-51, como conhecimento do
 *   Zappy, sem nome de exemplo (a galeria é só da equipe).
 */

export type MultiplayerKnowledgeLanguage = 'javascript' | 'python'
export type MultiplayerKnowledgeMode = MultiplayerMode | 'hybrid'

export interface MultiplayerKnowledgeCapabilities {
  /** Clássico (Blocos e Ponte) ou Pro (código). */
  readonly kind?: 'classic' | 'pro'
  /** Os blocos que a paleta da pessoa oferece. Ausente: todos os blocos oficiais (a equipe). */
  readonly allowedBlockIds?: Iterable<string>
  /** Os blocos que o projeto já usa: decidem o próximo passo da ordem de aprender. */
  readonly usedBlockIds?: Iterable<string>
}

export interface MultiplayerKnowledgeInput {
  readonly engineId: EngineId
  readonly language: MultiplayerKnowledgeLanguage
  /** O jeito de jogar do projeto, quando se sabe; sem ele, sai de `usedBlockIds`. */
  readonly mode?: MultiplayerKnowledgeMode | null
  readonly capabilities?: MultiplayerKnowledgeCapabilities
}

export interface MultiplayerEngineSupport {
  readonly engineId: EngineId
  readonly name: string
  readonly language: MultiplayerKnowledgeLanguage
  readonly dimension: '2d' | '3d'
  /** A sala online abre jogos do Clássico deste motor (aba "Jogar junto" e "Jogar com a turma"). */
  readonly classicRoom: true
  /**
   * O Pro deste motor (MP-50): no JavaScript, o `mp` no código e as quatro telas e a sala com as
   * cópias que o Estúdio escreveu; o Mundo 3D ainda sem sala (a foto do mundo); Python sem sala.
   */
  readonly pro: 'code-with-room' | 'code-without-room' | 'no-room'
  /** A cópia web baixada: abre o jogo publicado no Sistema Zero (JS) ou é recusada (Python). */
  readonly webCopy: 'opens-published-game' | 'refused'
}

export interface MultiplayerKnowledgeBlock {
  readonly id: string
  readonly label: string
  /** O passo da ordem de aprender (índice em `MULTIPLAYER_PROGRESSION`). */
  readonly step: number
  readonly section: 'screen' | 'rules' | 'all-players'
}

export interface KnowledgeSection {
  readonly id: string
  readonly title: string
  readonly content: string
  readonly engineId: EngineId
  readonly language: MultiplayerKnowledgeLanguage
  readonly kind: 'classic' | 'pro'
  readonly mode: MultiplayerKnowledgeMode | null
  readonly support: MultiplayerEngineSupport
  /** Os blocos oficiais que a seção cita, só os que a pessoa pode usar. */
  readonly blocks: readonly MultiplayerKnowledgeBlock[]
  /** O próximo passo da ordem de aprender, pelo que o projeto já usa. */
  readonly nextStep: number | null
}

// ------------------------------------------------------------------ onde cada motor roda

/**
 * A regra das telas de hoje (24/12/2026). Conferida no teste contra `labSupport` (a sala e o
 * laboratório recusam o Pro e aceitam o Clássico dos dez motores) e contra a recusa da cópia web
 * do Python (`PYTHON_MULTIPLAYER_EXPORT_REFUSAL`).
 */
export const MULTIPLAYER_ENGINE_SUPPORT: Readonly<Record<EngineId, MultiplayerEngineSupport>> =
  Object.freeze(
    Object.fromEntries(
      (Object.keys(MULTIPLAYER_ENGINE_NAMES) as EngineId[]).map((engineId) => {
        const language: MultiplayerKnowledgeLanguage = engineId.startsWith('python-')
          ? 'python'
          : 'javascript'
        const support: MultiplayerEngineSupport = {
          engineId,
          name: MULTIPLAYER_ENGINE_NAMES[engineId],
          language,
          dimension: multiplayerEngineDimension(engineId),
          classicRoom: true,
          pro:
            language === 'python'
              ? 'no-room'
              : engineId === 'world-3d'
                ? 'code-without-room'
                : 'code-with-room',
          webCopy: language === 'javascript' ? 'opens-published-game' : 'refused',
        }
        return [engineId, Object.freeze(support)]
      }),
    ) as Record<EngineId, MultiplayerEngineSupport>,
  )

// ------------------------------------------------------------------ a ordem de aprender

export interface MultiplayerProgressionStep {
  readonly title: string
  readonly idea: string
  /** O jeito de jogar que o passo ensina, com o exemplo curto do motor. */
  readonly mode: MultiplayerKnowledgeMode | null
}

/**
 * A ordem de aprender: as cinco famílias da paleta, na ordem da paleta, e por fim misturar. Cada
 * bloco oficial pertence a um passo só (o teste confere nas duas linguagens), então liberar um
 * passo nunca deixa um bloco sem lugar. Blocos já usados num projeto continuam valendo: a paleta
 * mostra o que o projeto usa, e a ordem só diz o que vem depois.
 */
export const MULTIPLAYER_PROGRESSION: readonly MultiplayerProgressionStep[] = [
  {
    title: 'Sala e jogadores',
    idea: 'quem está na sala: o seu jogador, quantos são e quem entrou ou saiu.',
    mode: null,
  },
  {
    title: 'Mundo compartilhado',
    idea: 'um valor que a sala guarda e a primeira regra: a sua tela pede, a regra decide.',
    mode: null,
  },
  {
    title: 'Cooperação',
    idea: 'um objetivo da turma inteira, com os pontos da equipe.',
    mode: 'cooperative',
  },
  {
    title: 'Turnos',
    idea: 'cada um na sua vez: a regra confere a jogada e passa a vez.',
    mode: 'turn-based',
  },
  {
    title: 'Ação e competição',
    idea: 'todos ao mesmo tempo: a sala confirma o primeiro pedido e declara quem venceu.',
    mode: 'competitive-action',
  },
  {
    title: 'Misturar',
    idea: 'fases e equipes no mesmo jogo, juntando os passos anteriores.',
    mode: 'hybrid',
  },
]

const MODE_NAMES: Readonly<Record<MultiplayerKnowledgeMode, string>> = {
  cooperative: 'Cooperação',
  'turn-based': 'Turnos',
  'competitive-action': 'Ação e competição',
  hybrid: 'Misturar as três',
}

/** JavaScript: o rótulo do bloco como a paleta e o catálogo do servidor mostram. */
function javascriptLabel(block: { message0?: string; type: string }): string {
  return (block.message0 ?? block.type)
    .replace(/%\{[^}]*\}/g, '')
    .replace(/%%/g, '%')
    .replace(/%\d+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

const SECTION_KIND = (name: string): MultiplayerKnowledgeBlock['section'] =>
  name === 'Na sua tela' ? 'screen' : name === 'Em todos os jogadores' ? 'all-players' : 'rules'

function paletteBlocks(language: MultiplayerKnowledgeLanguage): MultiplayerKnowledgeBlock[] {
  if (language === 'javascript') {
    const labels = new Map(
      multiplayerBlocks.map((block) => [block.type, javascriptLabel(block)] as const),
    )
    return MULTIPLAYER_PALETTE.flatMap((family, step) =>
      family.sections.flatMap((section) =>
        section.types.map((id) => ({
          id,
          label: labels.get(id) ?? id,
          step,
          section: SECTION_KIND(section.name),
        })),
      ),
    )
  }
  const titles = new Map(PYTHON_MULTIPLAYER_CODECS.map((codec) => [codec.id, codec.title] as const))
  return PYTHON_MULTIPLAYER_PALETTE.flatMap((family, step) =>
    family.sections.flatMap((section) =>
      section.ids.map((id) => ({
        id,
        label: titles.get(id) ?? id,
        step,
        section: SECTION_KIND(section.name),
      })),
    ),
  )
}

const OFFICIAL_BLOCKS: Readonly<
  Record<MultiplayerKnowledgeLanguage, readonly MultiplayerKnowledgeBlock[]>
> = {
  javascript: paletteBlocks('javascript'),
  python: paletteBlocks('python'),
}

/** Os blocos oficiais do Multiplayer (as duas paletas). Nada fora daqui vira sugestão. */
export const MULTIPLAYER_OFFICIAL_BLOCK_IDS: ReadonlySet<string> = new Set(
  [...OFFICIAL_BLOCKS.javascript, ...OFFICIAL_BLOCKS.python].map((block) => block.id),
)

export function multiplayerOfficialBlocks(
  language: MultiplayerKnowledgeLanguage,
): readonly MultiplayerKnowledgeBlock[] {
  return OFFICIAL_BLOCKS[language]
}

const STEP_MODE: readonly (MultiplayerMode | null)[] = [
  null,
  null,
  'cooperative',
  'turn-based',
  'competitive-action',
]

/** O jeito de jogar pelos blocos do projeto: dois jeitos ou mais é "misturar". */
export function inferMultiplayerMode(
  usedBlockIds: Iterable<string>,
): MultiplayerKnowledgeMode | null {
  const used = new Set(usedBlockIds)
  const modes = new Set<MultiplayerMode>()
  for (const block of [...OFFICIAL_BLOCKS.javascript, ...OFFICIAL_BLOCKS.python]) {
    const mode = STEP_MODE[block.step]
    if (mode && used.has(block.id)) modes.add(mode)
  }
  if (modes.size > 1) return 'hybrid'
  return [...modes][0] ?? null
}

/** O primeiro passo que o projeto ainda não começou (misturar vem depois dos três jeitos). */
export function nextMultiplayerStep(
  language: MultiplayerKnowledgeLanguage,
  usedBlockIds: Iterable<string>,
): number | null {
  const used = new Set(usedBlockIds)
  const started = new Set(
    OFFICIAL_BLOCKS[language].filter((block) => used.has(block.id)).map((block) => block.step),
  )
  for (let step = 0; step < MULTIPLAYER_PALETTE.length; step++) if (!started.has(step)) return step
  return inferMultiplayerMode(used) === 'hybrid' ? null : MULTIPLAYER_PROGRESSION.length - 1
}

// ------------------------------------------------------------------ a seção

const quote = (labels: readonly string[]) => labels.map((label) => `"${label}"`).join(', ')

function supportLines(support: MultiplayerEngineSupport, kind: 'classic' | 'pro'): string[] {
  const lines: string[] = []
  if (kind === 'pro')
    lines.push(
      support.pro === 'code-with-room'
        ? 'Este projeto está no Pro: o Multiplayer fica no código, pelo "mp" (as regras em "mp.rules"). As quatro telas e a sala abrem o jogo Pro enquanto as cópias do motor e do Multiplayer forem as que o Estúdio escreveu; uma cópia alterada fica guardada, mas não abre a partida.'
        : support.pro === 'code-without-room'
          ? 'Este projeto está no Pro: o Multiplayer fica no código, pelo "mp" (as regras em "mp.rules"). O Mundo 3D do Pro ainda não abre sala; a sala abre o Mundo 3D do Clássico.'
          : 'Este projeto Python está no Pro. Um projeto Pro ainda não abre sala; a sala abre os jogos do Clássico.',
    )
  else
    lines.push(
      `Os blocos ficam em Multiplayer na paleta, com as famílias da ordem abaixo. A sala abre os jogos do Clássico do ${support.name}.`,
    )
  lines.push(
    support.webCopy === 'opens-published-game'
      ? 'A cópia baixada (Baixar para publicar ou Baixar o código) não joga online: o botão dela abre o jogo publicado no Sistema Zero.'
      : `Cópia web: "${MULTIPLAYER_SCREEN_PHRASES.pythonWebCopy}"`,
  )
  // MP-49: o pacote local do "Baixar fonte" (só no Clássico; o Pro sai sem ele).
  if (support.language === 'python')
    lines.push(
      kind === 'pro'
        ? 'No Pro, o Baixar fonte guarda o código sem o pacote de jogar na rede de casa.'
        : 'O Baixar fonte leva o pacote local: até 4 pessoas jogam juntas na mesma rede de casa, cada uma no próprio computador, seguindo o LEIA-ME do pacote junto com quem cuida de você. Explique só o que o LEIA-ME já diz.',
    )
  lines.push(
    support.dimension === '3d'
      ? 'Jogo em 3D: cada jogador anda pelo mundo e a câmera de cada tela segue quem você escolher.'
      : 'Jogo no plano: cada jogador anda pela tela e todos veem o mesmo mundo.',
  )
  return lines
}

/**
 * A seção do Multiplayer para um projeto. Sem texto copiado por motor: os fatos gerais, onde o
 * motor roda, a ordem de aprender com os blocos que a pessoa pode usar e os jeitos de jogar dos
 * projetos de referência do motor.
 */
export function getMultiplayerKnowledge(input: MultiplayerKnowledgeInput): KnowledgeSection {
  const support = MULTIPLAYER_ENGINE_SUPPORT[input.engineId]
  if (!support) throw new Error(`Motor sem Multiplayer: ${input.engineId}`)
  if (support.language !== input.language)
    throw new Error(`O ${support.name} não é um motor ${input.language}`)
  const kind = input.capabilities?.kind ?? 'classic'
  const used = [...(input.capabilities?.usedBlockIds ?? [])]
  const allowedInput = input.capabilities?.allowedBlockIds
  const allowed = allowedInput ? new Set(allowedInput) : null
  const mode = input.mode ?? inferMultiplayerMode(used)
  const blocks =
    kind === 'pro'
      ? []
      : OFFICIAL_BLOCKS[input.language].filter((block) => !allowed || allowed.has(block.id))
  const labels = new Map(blocks.map((block) => [block.id, block.label]))
  const nextStep = kind === 'pro' ? null : nextMultiplayerStep(input.language, used)

  const references = MULTIPLAYER_REFERENCE_INDEX.filter(
    (entry) => entry.engineId === input.engineId,
  )
  const referenceFor = (stepMode: MultiplayerKnowledgeMode) =>
    references.find((entry) =>
      stepMode === 'hybrid' ? entry.hybrid : !entry.hybrid && entry.mode === stepMode,
    )

  const progression = MULTIPLAYER_PROGRESSION.flatMap((step, index) => {
    const reference = step.mode ? referenceFor(step.mode) : undefined
    if (step.mode === 'hybrid' && !reference) return []
    const stepLabels = blocks.filter((block) => block.step === index).map((block) => block.label)
    const parts = [`${index + 1}. ${step.title}: ${step.idea}`]
    if (stepLabels.length > 0) parts.push(`Blocos: ${quote(stepLabels.slice(0, 8))}.`)
    if (reference) parts.push(`Ideia curta: ${reference.summary}`)
    return [parts.join(' ')]
  })

  const ordered = (Object.keys(MODE_NAMES) as MultiplayerKnowledgeMode[]).sort(
    (left, right) => Number(right === mode) - Number(left === mode),
  )
  const recipeOf = (wayMode: MultiplayerKnowledgeMode) => {
    const reference = referenceFor(wayMode)
    if (!reference) return null
    const recipeLabels = reference.requiredBlocks.flatMap((id) => {
      const label = labels.get(id)
      return label ? [label] : []
    })
    return { wayMode, reference, labels: [...new Set(recipeLabels)] }
  }
  const recipes = ordered.flatMap((wayMode) => {
    const recipe = recipeOf(wayMode)
    return recipe ? [recipe] : []
  })
  // Os blocos de todos os jeitos (as regras e, no Python, o personagem de cada jogador) aparecem
  // uma vez só; cada jeito cita só os dele.
  const everyWay =
    recipes.length > 1
      ? (recipes[0]?.labels ?? []).filter((label) =>
          recipes.every((recipe) => recipe.labels.includes(label)),
        )
      : []
  const ways = recipes.map(({ wayMode, reference, labels: recipeLabels }) => {
    const own = recipeLabels.filter((label) => !everyWay.includes(label))
    return [
      `${MODE_NAMES[wayMode]}${wayMode === mode ? ' (o jeito deste projeto)' : ''}: ${reference.summary}`,
      `Passo a passo: ${reference.steps.join(' ')}`,
      ...(own.length > 0 ? [`Blocos: ${quote(own)}.`] : []),
      `Da sala: ${reference.sharedState.join('; ')}. Só da tela: ${reference.localState.join('; ')}.`,
    ].join(' ')
  })
  if (everyWay.length > 0) ways.push(`Em todos os jeitos: Blocos: ${quote(everyWay)}.`)

  const language = input.language === 'python' ? 'Python' : 'JavaScript'
  const title = `Multiplayer no ${support.name} (${language}, ${kind === 'pro' ? 'Pro' : 'Clássico'})`
  const content = [
    `# ${title}`,
    renderMultiplayerFacts(MULTIPLAYER_GENERAL_FACTS.slice(1)),
    ['## Este projeto', ...supportLines(support, kind).map((line) => `- ${line}`)].join('\n'),
    ...(kind === 'pro'
      ? []
      : [
          [
            '## Ordem para aprender (uma família de cada vez)',
            ...progression,
            ...(blocks.length === 0
              ? [
                  'Os blocos do Multiplayer ainda não estão na paleta desta conta: explique a ideia sem citar bloco.',
                ]
              : []),
            ...(nextStep !== null
              ? [
                  `Próximo passo deste projeto: ${nextStep + 1}. ${MULTIPLAYER_PROGRESSION[nextStep]!.title}.`,
                ]
              : []),
          ].join('\n'),
        ]),
    ['## Jeitos de jogar neste motor', ...ways.map((way) => `- ${way}`)].join('\n'),
  ].join('\n\n')

  return {
    id: `multiplayer:${input.engineId}:${kind}`,
    title,
    content,
    engineId: input.engineId,
    language: input.language,
    kind,
    mode,
    support,
    blocks,
    nextStep,
  }
}

/** O motor do Multiplayer de um projeto pelas extensões instaladas (o primeiro motor da lista). */
export function multiplayerEngineOf(installedExtensions: Iterable<string>): EngineId | null {
  const ids = [...installedExtensions]
  if (!ids.includes('multiplayer')) return null
  return (
    (ids.find((id) => Object.hasOwn(MULTIPLAYER_ENGINE_NAMES, id)) as EngineId | undefined) ?? null
  )
}
