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
import {
  type CompileResult,
  compileMultiplayerProject,
} from '../../src/official-extensions/multiplayer/compiler'
import { FAMILY_GAME_SCRIPT } from './game2dWindow'
import type { RulesVariant } from './harness-core'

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
export function familyRules(variant: RulesVariant): Json {
  const base = structuredClone(race2d) as Json
  const actions = [...(base.actions as Json[])]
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
  return base
}

/** O `script.js` do projeto: regras declaradas e a parte de jogo individual. */
export function familyProjectScript(variant: RulesVariant): string {
  const checked = validateRules(familyRules(variant))
  if (!checked.ok) throw new Error(JSON.stringify(checked.diagnostics))
  const { actions, ...configuration } = checked.value
  return [
    `mp.rules.configure(${JSON.stringify(configuration)});`,
    ...actions.map(
      ({ condition, ...action }) =>
        `mp.rules.action(${JSON.stringify({ ...action, when: condition })});`,
    ),
    FAMILY_GAME_SCRIPT,
  ].join('\n')
}

function familyProject(variant: RulesVariant) {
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
      { id: 'game-2d', version: '1.0.0', installedAt: 1 },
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
      'script.js': familyProjectScript(variant),
    },
  }
}

const JS_ONLY_PARSER = {
  parse: () => Promise.reject(new Error('Projeto JavaScript não usa o analisador Python.')),
}

/** Compila a variante pelo compilador real da MP-08. */
export async function compileFamilyRules(
  variant: RulesVariant,
  kernelHash: string,
): Promise<Extract<CompileResult, { ok: true }>> {
  const result = await compileMultiplayerProject(
    {
      project: familyProject(variant),
      // Descritor de teste: o inventário aprovado é do host confiável (MP-21/22), não daqui.
      descriptor: {
        engineId: 'game-2d',
        language: 'javascript',
        engineVersion: '1.0.0',
        adapterVersion: '1.0.0',
        engineHash: 'b'.repeat(64),
        protocolVersion: 1,
      },
      kernelHash,
      minimumPlayers: 2,
    },
    { pythonParser: JS_ONLY_PARSER },
  )
  if (!result.ok) throw new Error(`Compilação falhou: ${JSON.stringify(result.diagnostics)}`)
  return result
}
