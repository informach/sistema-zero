/**
 * O compilador junta a aventura do Jogo 2D Avançado às regras (MP-35, lote C do passo 3): lê os
 * blocos de aventura como dados, recusa a troca de fase local e o que não cabe (com a fase, o lugar
 * e o que fazer) e não muda nada para quem não usa aventura.
 */
import { describe, expect, test } from 'bun:test'
import { canonicalRulesBytes, validateRules } from '@sistemazero/core/multiplayer'
import { sha256Hex } from '@sistemazero/core/security/sha256'
import type { GameKitCampaignStage } from '../../game-2d-advanced/runtimeContract'
import { classicDocument, descriptor } from '../__tests__/harness'
import { CAMPAIGN_HERO_DEFINITION, campaignPhaseId } from '../adapters/game2dAdvancedCampaign'
import { compileMultiplayerProject, isCampaignRefusal } from './index'

const kernelHash = 'c'.repeat(64)
const pythonParser = { parse: () => Promise.reject(new Error('JavaScript only')) }

const configuration = {
  version: 1,
  abiVersion: 1,
  protocolVersion: 1,
  limitsVersion: 1,
  compilerVersion: '1.0.0',
  dimension: '2d',
  mode: 'cooperative',
  enabledModes: ['cooperative'],
  phases: [
    {
      id: 'play',
      mode: 'cooperative',
      turnDurationTicks: null,
      joinPolicy: 'safe-checkpoint',
      nextPhaseId: null,
      transition: { kind: 'literal', value: false },
    },
  ],
  initialPhaseId: 'play',
  entities: [],
  globals: [],
  teams: [],
  objectives: [],
  initialState: { entities: [], globals: [] },
  assets: [],
}

function stage(id: string, patch: Partial<GameKitCampaignStage> = {}): GameKitCampaignStage {
  const tiles = [
    '....................',
    '....................',
    '....................',
    '....................',
    '....................',
    '####################',
  ]
  return {
    schemaVersion: 1,
    id,
    world: 1,
    order: 1,
    theme: 'campo',
    width: 20,
    height: tiles.length,
    tiles,
    entities: [
      { kind: 'hero', id: 'inicio', x: 6, y: 4 },
      { kind: 'exit', id: 'saida', x: 17, y: 4 },
    ],
    triggers: [],
    ...patch,
  }
}

/** Como os blocos de aventura escrevem (`generators/js.ts`): literais no nível principal. */
function source(stages: GameKitCampaignStage[], extra = '') {
  return [
    `mp.rules.configure(${JSON.stringify(configuration)});`,
    'SZGameKit.setup({ width: 480, height: 270 });',
    'SZGameKit.enableFixedSimulation({ hz: 60, seed: 42, maxCatchUpSteps: 5 });',
    'SZGameKit.defineCampaign({ id: "festa", version: 1, firstStage: "campo-1", players: 1, seed: 42, requiredGems: 0 });',
    ...stages.map((item) => `SZGameKit.defineCampaignStage(${JSON.stringify(item)});`),
    'SZGameKit.startCampaign("campo-1");',
    extra,
  ].join('\n')
}

async function compile(text: string, engine: 'game-2d-advanced' | 'game-2d' = 'game-2d-advanced') {
  return compileMultiplayerProject(
    {
      project: classicDocument(text, engine, 'bridge'),
      descriptor: descriptor(engine),
      kernelHash,
      minimumPlayers: 2,
    },
    { pythonParser },
  )
}

describe('a aventura no compilador do Multiplayer', () => {
  test('os blocos de aventura viram fases, heróis e chão das regras', async () => {
    const result = await compile(
      source([stage('campo-1', { nextStage: 'campo-2' }), stage('campo-2')]),
    )
    if (!result.ok) throw new Error(JSON.stringify(result.diagnostics))
    expect(result.rules.phases.map((phase) => phase.id)).toEqual([
      campaignPhaseId(0),
      campaignPhaseId(1),
    ])
    expect(result.rules.entities.some((d) => d.id === CAMPAIGN_HERO_DEFINITION)).toBe(true)
    expect(result.campaignLayout?.stages.map((s) => s.stageId)).toEqual(['campo-1', 'campo-2'])
    // As regras que a criança declarou continuam a parte declarada; o manifesto é das compiladas.
    expect(result.declarationRules.phases.map((phase) => phase.id)).toEqual(['play'])
    expect(result.manifest.rulesHash).toBe(await sha256Hex(canonicalRulesBytes(result.rules)))
    expect(validateRules(result.rules).ok).toBe(true)
  })

  test('mudar a fase muda o hash das regras: um manifesto antigo não serve', async () => {
    const a = await compile(source([stage('campo-1')]))
    const b = await compile(
      source([
        stage('campo-1', {
          tiles: [
            '....................',
            '....................',
            '....................',
            '..........##........',
            '....................',
            '####################',
          ],
        }),
      ]),
    )
    if (!a.ok || !b.ok) throw new Error('compilação recusada')
    expect(b.manifest.rulesHash).not.toBe(a.manifest.rulesHash)
  })

  test('trocar de fase por bloco recusa com o lugar: na partida, a saída troca a fase', async () => {
    const text = source(
      [stage('campo-1', { nextStage: 'campo-2' }), stage('campo-2')],
      'SZGameKit.onFixedUpdate(function () { if (SZGameKit.keyPressed("n")) { SZGameKit.goToStage("campo-2"); } });',
    )
    const result = await compile(text)
    expect(result.ok).toBe(false)
    if (result.ok) return
    const diagnostic = result.diagnostics[0]!
    expect(diagnostic.message).toContain('saída da aventura')
    expect(isCampaignRefusal(result.diagnostics)).toBe(true)
    expect(diagnostic.location?.start).toBe(text.indexOf('SZGameKit.goToStage'))
  })

  test('fase definida dentro de outro bloco ou com valores calculados recusa com o lugar', async () => {
    const nested = source(
      [],
      `SZGameKit.onGameStart(function () { SZGameKit.defineCampaignStage(${JSON.stringify(stage('campo-1'))}); });`,
    )
    const inside = await compile(nested)
    expect(inside.ok).toBe(false)
    if (!inside.ok) expect(inside.diagnostics[0]!.message).toContain('fora de outros blocos')
    const computed = await compile(
      source(
        [],
        'const largura = 20;\nSZGameKit.defineCampaignStage({ id: "campo-1", width: largura });',
      ),
    )
    expect(computed.ok).toBe(false)
    if (!computed.ok) expect(computed.diagnostics[0]!.message).toContain('valores fixos')
  })

  test('o que não cabe na partida recusa com a fase, o lugar e o que fazer', async () => {
    // O herói da fase entre duas paredes: as outras três vagas não cabem no começo. (Os inimigos,
    // o guardião e a saída que pede o guardião entram na partida desde a MP-35, parte 2.)
    const result = await compile(
      source([
        stage('campo-1', {
          tiles: [
            '....................',
            '....................',
            '....................',
            '....................',
            '#####.##############',
            '####################',
          ],
          entities: [
            { kind: 'hero', id: 'inicio', x: 5, y: 4 },
            { kind: 'walker', id: 'bicho', x: 10, y: 3 },
            { kind: 'exit', id: 'saida', x: 17, y: 3 },
          ],
        }),
      ]),
    )
    expect(result.ok).toBe(false)
    if (result.ok) return
    expect(isCampaignRefusal(result.diagnostics)).toBe(true)
    expect(result.diagnostics[0]).toMatchObject({
      code: 'RULES_INVALID',
      path: '$.campaign.campo-1',
    })
    expect(result.diagnostics[0]!.message).toContain('quatro heróis')
    expect(result.diagnostics[0]!.message).toContain('inicio')
    expect(result.diagnostics[0]!.message).toContain('Deixe')
  })

  test('sem aventura nada muda, e o Jogo 2D não lê blocos do Avançado', async () => {
    const plain = await compile(`mp.rules.configure(${JSON.stringify(configuration)});`)
    if (!plain.ok) throw new Error(JSON.stringify(plain.diagnostics))
    expect(plain.campaignLayout).toBeUndefined()
    expect(canonicalRulesBytes(plain.rules)).toEqual(canonicalRulesBytes(plain.declarationRules))
    const classic = await compile(source([stage('campo-1')]), 'game-2d')
    if (!classic.ok) throw new Error(JSON.stringify(classic.diagnostics))
    expect(classic.campaignLayout).toBeUndefined()
    expect(classic.rules.phases.map((phase) => phase.id)).toEqual(['play'])
  })
})
