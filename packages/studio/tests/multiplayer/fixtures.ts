/**
 * Fixtures do harness de adaptadores (MP-33). Só para teste: nada daqui é registrado no produto,
 * no catálogo ou no runner de release.
 *
 * O projeto Jogo 2D da família: a parte de jogo individual (`FAMILY_GAME_SCRIPT`) mais as regras
 * declaradas com `mp.rules.*`, compiladas pelo compilador real da MP-08
 * (`compileMultiplayerProject`). As regras partem do `2d-race` do kernel e mudam só modo, fases,
 * entrada em ponto seguro e a ação de passar a vez: quem interpreta tudo é o kernel.
 *
 * Os adaptadores defeituosos ficam à parte, em `defective-adapters.ts`, fora do grafo do runner.
 */
import { validateRules } from '@sistemazero/core/multiplayer'
import race2d from '../../../multiplayer-sim/tests/fixtures/2d-race.json'
import { createBlankProjectSnapshot } from '../../src/core/blankProject'
import { photographHeadless } from '../../src/official-extensions/multiplayer/adapters/__fixtures__/world3d/headless'
import {
  type CompileResult,
  compileMultiplayerProject,
} from '../../src/official-extensions/multiplayer/compiler'
import { FAMILY_GAME_SCRIPT } from './game2dWindow'
import type { RulesVariant } from './harness-core'
import { WORLD_FAMILY_SOURCE } from './world3dProject'

type Json = Record<string, unknown>

const PASS_ACTION = {
  id: 'pass',
  trigger: 'input',
  allowedRoles: ['player'],
  arguments: [],
  condition: { kind: 'literal', value: true },
  // Passar a vez entrega o turno ao jogador 2 (as regras não têm "próximo jogador").
  effects: [{ kind: 'turn', player: { kind: 'literal', value: { kind: 'player-ref', slot: 2 } } }],
}

/**
 * Valores `choice` pelo canal de ações (MP-33): a pessoa escolhe uma das quatro cores do herói dela.
 * O campo é público, então todas as telas veem a escolha confirmada.
 */
const CHOICE_OPTIONS = [0, 1, 2, 3].map((id) => ({ id, label: `Cor ${id + 1}` }))
const CHOOSE_ACTION = {
  id: 'escolher',
  trigger: 'input',
  allowedRoles: ['player'],
  phaseIds: [],
  arguments: [{ id: 'cor', valueType: { kind: 'choice', options: CHOICE_OPTIONS } }],
  condition: { kind: 'literal', value: true },
  effects: [
    {
      kind: 'set-entity',
      target: { kind: 'actor', definitionId: 'hero' },
      fieldId: 'escolha',
      value: { kind: 'argument', argumentId: 'cor' },
    },
  ],
}
const CHOICE_FIELD = {
  id: 'escolha',
  scope: 'public',
  valueType: { kind: 'choice', options: CHOICE_OPTIONS },
  initialValue: { kind: 'choice', id: 0 },
}

const phase = (id: string, mode: string, next: string | null, untilTick: number | null) => ({
  id,
  mode,
  turnDurationTicks: mode === 'turn-based' ? 90 : null,
  // Entrada em ponto seguro: quem sai pode voltar dentro da janela de admissão.
  joinPolicy: 'safe-checkpoint',
  nextPhaseId: next,
  transition:
    untilTick === null
      ? { kind: 'literal', value: false }
      : {
          kind: 'binary',
          op: 'lte',
          left: { kind: 'literal', value: untilTick },
          right: { kind: 'phase-elapsed-ticks' },
        },
})

/** As regras de cada variante, ainda como dados do projeto (antes de compilar). */
export type FamilyEngine =
  | 'game-2d'
  | 'game-2d-advanced'
  | 'game-3d'
  | 'game-3d-advanced'
  | 'world-3d'

export function familyRules(variant: RulesVariant, engine: FamilyEngine = 'game-2d'): Json {
  const base = structuredClone(race2d) as Json
  const actions = [...(base.actions as Json[]), CHOOSE_ACTION]
  base.entities = (base.entities as Json[]).map((entity) =>
    entity.id === 'hero'
      ? { ...entity, fields: [...(entity.fields as Json[]), CHOICE_FIELD] }
      : entity,
  )
  if (variant === 'hybrid') {
    base.mode = 'competitive-action'
    base.enabledModes = ['cooperative', 'turn-based', 'competitive-action']
    base.phases = [
      phase('coop', 'cooperative', 'turns', 30),
      phase('turns', 'turn-based', 'action', 90),
      phase('action', 'competitive-action', null, null),
    ]
    base.initialPhaseId = 'coop'
    actions.push({ ...PASS_ACTION, phaseIds: ['turns'] })
  } else {
    base.mode = variant
    base.enabledModes = [variant]
    base.phases = [phase('play', variant, null, null)]
    base.initialPhaseId = 'play'
    if (variant === 'turn-based') actions.push({ ...PASS_ACTION, phaseIds: ['play'] })
  }
  base.actions = actions
  if (engine === 'game-3d' || engine === 'game-3d-advanced' || engine === 'world-3d') {
    // The shared contract uses a neutral scene, now in true 3D. The park's ramps, capsules,
    // gravity and delayed GLBs have their separate real-kernel suite (MP-36).
    const checked = validateRules(base)
    if (!checked.ok) throw new Error(JSON.stringify(checked.diagnostics))
    return {
      ...checked.value,
      dimension: '3d',
      assets: checked.value.assets.map((asset) =>
        asset.kind === 'box'
          ? { ...asset, halfExtents: [asset.halfExtents[0], asset.halfExtents[1], 0.2] }
          : asset,
      ),
    }
  }
  if (engine === 'game-2d-advanced') {
    const checked = validateRules(base)
    if (!checked.ok) throw new Error(JSON.stringify(checked.diagnostics))
    // The common scenarios exercise the same neutral scene in both real engines.
    // The campaign's platform physics has its separate real-kernel suite (MP-35).
    return {
      ...checked.value,
      actions: checked.value.actions.map((action) =>
        action.id !== 'move'
          ? action
          : {
              ...action,
              arguments: [action.arguments[0], { id: 'jump', valueType: { kind: 'boolean' } }],
              effects: action.effects.map((effect) =>
                effect.kind !== 'control'
                  ? effect
                  : {
                      ...effect,
                      axes: [effect.axes[0], { kind: 'literal', value: 0 }, effect.axes[2]],
                      jump: { kind: 'argument', argumentId: 'jump' },
                    },
              ),
            },
      ),
    }
  }
  return base
}

/** O `script.js` do projeto: regras declaradas e a parte de jogo individual. */
export function familyProjectScript(
  variant: RulesVariant,
  engine: FamilyEngine = 'game-2d',
): string {
  return projectScriptFor(familyRules(variant, engine), engine)
}

/** O script da coleta da família com outras regras (o mesmo jogo, as regras trocadas). */
export function projectScriptFor(rules: Json, engine: FamilyEngine = 'game-2d'): string {
  const checked = validateRules(rules)
  if (!checked.ok) throw new Error(JSON.stringify(checked.diagnostics))
  const { actions, ...configuration } = checked.value
  return [
    `mp.rules.configure(${JSON.stringify(configuration)});`,
    ...actions.map(
      ({ condition, ...action }) =>
        `mp.rules.action(${JSON.stringify({ ...action, when: condition })});`,
    ),
    engine === 'game-2d' ? FAMILY_GAME_SCRIPT : engine === 'world-3d' ? WORLD_FAMILY_SOURCE : '',
  ].join('\n')
}

/**
 * MP-58: a coleta da família que abre a sala ONLINE. A sala recusa na publicação o jogo que projeta
 * mandar às telas mais que 256 KiB/s com deltas (`ROOM_OUTPUT_EXCEEDED`). Em 3D, as 8 faíscas com
 * corpo que se mexe passam do teto (cerca de 297 KiB/s; `room-output.test.ts`); a coleta que abre a
 * sala online nos testes do servidor, do Pro e dos ensaios usa 4 (cerca de 232 KiB/s). Em 2D (244
 * KiB/s) ela é a mesma de sempre. Os adaptadores e o laboratório seguem com a coleta de 8.
 */
export const ONLINE_3D_SPARKS = 4
const THREE_D_ENGINES = new Set<FamilyEngine>(['game-3d', 'game-3d-advanced', 'world-3d'])

function withSparks(effects: unknown, count: number): unknown {
  if (Array.isArray(effects)) return effects.map((effect) => withSparks(effect, count))
  if (!effects || typeof effects !== 'object') return effects
  const record = effects as Json
  const next: Json = {}
  for (const [key, value] of Object.entries(record)) next[key] = withSparks(value, count)
  if (record.kind === 'for-entities' && record.definitionId === 'spark') next.maxIterations = count
  return next
}

/** Os efeitos e as ações que falam das faíscas (`spark`), para tirá-las da coleta. */
function mentionsSpark(value: unknown): boolean {
  return JSON.stringify(value).includes('"spark"')
}

export function onlineFamilyRules(
  variant: RulesVariant,
  engine: FamilyEngine = 'game-2d',
  sparks = ONLINE_3D_SPARKS,
): Json {
  const rules = familyRules(variant, engine)
  if (!THREE_D_ENGINES.has(engine)) return rules
  // Sem faíscas: a coleta sem o modelo e sem as ações dele (soltar e apagar a faísca).
  if (sparks === 0)
    return {
      ...rules,
      entities: (rules.entities as Json[]).filter((entity) => entity.id !== 'spark'),
      actions: (rules.actions as Json[]).filter((action) => !mentionsSpark(action)),
    }
  return {
    ...rules,
    entities: (rules.entities as Json[]).map((entity) =>
      entity.id === 'spark' ? { ...entity, maxInstances: sparks } : entity,
    ),
    actions: withSparks(rules.actions, sparks),
  }
}

/** A coleta da família para a sala online (`onlineFamilyRules`), no formato 3. */
export function onlineFamilyProject(
  variant: RulesVariant,
  engine: FamilyEngine,
  sparks = ONLINE_3D_SPARKS,
) {
  const project = familyProject(variant, engine)
  return {
    ...project,
    files: {
      ...project.files,
      'script.js': projectScriptFor(onlineFamilyRules(variant, engine, sparks), engine),
    },
  }
}

/** A coleta da família para a sala online, no formato 2 (o que o Estúdio grava). */
export function onlineFamilyProjectFormat2(variant: RulesVariant, engine: FamilyEngine) {
  const project = familyProjectFormat2(variant, engine)
  return {
    ...project,
    files: {
      ...project.files,
      'script.js': projectScriptFor(onlineFamilyRules(variant, engine), engine),
    },
  }
}

export function familyProject(variant: RulesVariant, engine: FamilyEngine) {
  return {
    formatVersion: 3,
    id: `multiplayer-adapter-${variant}`,
    name: 'Coleta da família',
    createdAt: 1,
    updatedAt: 2,
    assets: [],
    ir: null,
    blocksState: null,
    installedExtensions: [
      { id: engine, version: '1.0.0', installedAt: 1 },
      { id: 'multiplayer', version: '1.0.0', installedAt: 1 },
    ],
    programmingLanguage: 'javascript',
    kind: 'classic',
    mode: 'bridge',
    runtime: {
      profileId: 'javascript-web',
      releaseId: 'adapter-harness-1',
      manifestSha256: 'a'.repeat(64),
    },
    files: {
      'index.html': '<canvas></canvas>',
      'style.css': '',
      'script.js': familyProjectScript(variant, engine),
    },
  }
}

/**
 * O mesmo jogo como o Estúdio grava um jogo JavaScript hoje: o formato 2 do documento
 * (`createBlankProjectSnapshot`, o escritor do JavaScript), sem linguagem, ambiente nem tipo
 * declarados, com o motor e o Multiplayer que a criança põe pela loja.
 */
export function familyProjectFormat2(variant: RulesVariant, engine: FamilyEngine) {
  return {
    ...createBlankProjectSnapshot(`multiplayer-adapter-${variant}`, 'Coleta da família'),
    createdAt: 1,
    updatedAt: 2,
    mode: 'bridge' as const,
    files: {
      'index.html': '<canvas></canvas>',
      'style.css': '',
      'script.js': familyProjectScript(variant, engine),
    },
    installedExtensions: [
      { id: engine, version: '1.0.0', installedAt: 1 },
      { id: 'multiplayer', version: '1.0.0', installedAt: 1 },
    ],
  }
}

const JS_ONLY_PARSER = {
  parse: () => Promise.reject(new Error('Projeto JavaScript não usa o analisador Python.')),
}

/** Compila a variante pelo compilador real da MP-08. */
export async function compileFamilyRules(
  variant: RulesVariant,
  kernelHash: string,
  engine: FamilyEngine = 'game-2d',
  additionalSource = '',
): Promise<Extract<CompileResult, { ok: true }>> {
  const project = familyProject(variant, engine)
  if (additionalSource) project.files['script.js'] += `\n${additionalSource}`
  const result = await compileMultiplayerProject(
    {
      project,
      // Descritor de teste: o inventário aprovado é do host confiável (MP-21/22), não daqui.
      descriptor: {
        engineId: engine,
        language: 'javascript',
        engineVersion: '1.0.0',
        adapterVersion: '1.0.0',
        engineHash: 'b'.repeat(64),
        protocolVersion: 1,
      },
      kernelHash,
      minimumPlayers: 2,
    },
    {
      pythonParser: JS_ONLY_PARSER,
      ...(engine === 'world-3d'
        ? { captureWorld3dCollisionMap: () => photographHeadless(WORLD_FAMILY_SOURCE) }
        : {}),
    },
  )
  if (!result.ok) throw new Error(`Compilação falhou: ${JSON.stringify(result.diagnostics)}`)
  return result
}
