/**
 * As fases da aventura durante a partida, nas quatro telas (MP-35, lote C do passo 3): o kernel
 * troca a fase quando um herói chega à saída, e cada tela mostra a fase nova, com as réplicas da
 * fase nova no lugar e as da fase anterior escondidas, a câmera seguindo o próprio herói. A porta
 * da aventura do motor (cenário da fase) tem o seu teste em `multiplayerHost.test.ts`; aqui a tela
 * de cada vaga a representa com o que ela registra.
 */
import { afterAll, describe, expect, test } from 'bun:test'
import type { PlayerSlot } from '@sistemazero/core/multiplayer'
import type { GameKitCampaignStage } from '../../game-2d-advanced/runtimeContract'
import { labAppearance } from '../editorHost/labInputs'
import { qualifiedKernel } from '../simulator/__tests__/kernel'
import { restoreGameKitCanvas } from './__fixtures__/game2dAdvanced/gameKitWindow'
import { type AdvancedMatch, openAdvancedMatch, SLOTS } from './__fixtures__/game2dAdvanced/match'
import {
  CAMPAIGN_HERO_DEFINITION,
  CAMPAIGN_STAGE_STRIDE,
  campaignPhaseId,
  withCampaignStages,
} from './game2dAdvancedCampaign'
import type { Game2dAdvancedCampaignView } from './game2dAdvancedRuntimeBridge'

afterAll(restoreGameKitCanvas)

// Uma fase mais larga que qualquer palco de teste (80 tiles = 1280 px): a câmera precisa andar.
const tiles = [...Array.from({ length: 5 }, () => '.'.repeat(120)), '#'.repeat(120)]
function stage(id: string, nextStage = ''): GameKitCampaignStage {
  return {
    schemaVersion: 1,
    id,
    world: 1,
    order: 1,
    theme: 'campo',
    width: tiles[0]!.length,
    height: tiles.length,
    tiles,
    entities: [
      { kind: 'hero', id: 'inicio', x: 5, y: 4 },
      { kind: 'coin', id: 'moeda', x: 9, y: 4 },
      { kind: 'exit', id: 'saida', x: 14, y: 4 },
    ],
    triggers: [],
    timeLimit: 0,
    ...(nextStage ? { nextStage } : {}),
  }
}
const STAGES = [stage('campo-1', 'campo-2'), stage('campo-2')]

const authorRules = {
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
  actions: [],
  initialState: { entities: [], globals: [] },
  assets: [],
}

/** A tela de cada vaga: as fases do projeto e a fase que ela mostra (o que o motor faria). */
function screens() {
  const shown = new Map<PlayerSlot, number[]>()
  const view = (slot: PlayerSlot): Game2dAdvancedCampaignView => ({
    stages: () => STAGES.map(({ id, width, height }) => ({ id, width, height })),
    show(index) {
      const list = shown.get(slot) ?? []
      list.push(index)
      shown.set(slot, list)
      return index >= 0 && index < STAGES.length
    },
  })
  return { shown, view }
}

async function open(stages: readonly GameKitCampaignStage[] = STAGES) {
  const kernel = await qualifiedKernel()
  const compiled = await withCampaignStages(authorRules, {
    campaign: { id: 'festa', firstStage: 'campo-1' },
    stages,
    start: 'campo-1',
  })
  if (!compiled.ok) throw new Error(JSON.stringify(compiled.issues))
  const { shown, view } = screens()
  const match = await openAdvancedMatch({
    rules: compiled.rules,
    kernel,
    appearance: () => labAppearance(compiled.rules, 'game-2d-advanced'),
    campaign: view,
  })
  return { match, shown, rules: compiled.rules }
}

/** A réplica de uma entidade na tela de uma vaga. */
const replica = (match: AdvancedMatch, slot: PlayerSlot, entityId: number) =>
  match.seat(slot).record.bound.get(entityId)!.character
const heroes = (match: AdvancedMatch) =>
  match
    .seat(1)
    .state!.publicState.entities.filter((e) => e.definitionId === CAMPAIGN_HERO_DEFINITION)

describe('as fases da aventura durante a partida, nas quatro telas', () => {
  test('a saída leva todos à fase 2 e cada tela mostra a fase nova', async () => {
    const { match, shown } = await open()
    try {
      await match.advance(5)
      for (const slot of SLOTS) {
        expect(shown.get(slot)).toEqual([0])
        expect(match.seat(slot).record.errors).toEqual([])
        for (const hero of heroes(match)) {
          // Cada herói na fase 1, no px da fase (x a partir do começo, y para baixo).
          const character = replica(match, slot, hero.entityId)
          expect(Math.abs(character.x - (hero.position[0] * 16 - 6))).toBeLessThan(1e-6)
          expect(Math.abs(character.y - ((6 - hero.position[1]) * 16 - 7.5))).toBeLessThan(1e-6)
          expect(character.opacity).toBe(1)
        }
      }
      // As moedas e a saída da fase 2 existem no kernel, mas nenhuma tela as mostra agora.
      const stage2 = match
        .seat(1)
        .state!.publicState.entities.filter(
          (e) =>
            e.position[0] > CAMPAIGN_STAGE_STRIDE - 50 &&
            e.definitionId !== CAMPAIGN_HERO_DEFINITION &&
            !e.definitionId.startsWith('map-'),
        )
      expect(stage2.length).toBe(2)
      for (const slot of SLOTS)
        for (const entity of stage2) expect(replica(match, slot, entity.entityId).opacity).toBe(0)
      // O chão é o cenário que o motor desenha: nenhuma tela desenha a réplica dele.
      const ground = match
        .seat(1)
        .state!.publicState.entities.find((e) => e.definitionId.startsWith('map-'))!
      expect(match.seat(1).window.drawnCharacters()).not.toContain(
        replica(match, 1, ground.entityId),
      )

      // O jogador 1 anda até a saída pelo teclado da tela dele.
      match.seat(1).window.key('ArrowRight', 'keydown')
      let ticks = 0
      while (match.seat(1).state!.publicState.phaseId !== campaignPhaseId(1) && ticks++ < 150)
        await match.advance()
      match.seat(1).window.key('ArrowRight', 'keyup')
      expect(match.seat(1).state!.publicState.phaseId).toBe(campaignPhaseId(1))
      await match.advance(2)
      for (const slot of SLOTS) {
        expect(shown.get(slot)).toEqual([0, 1])
        expect(match.seat(slot).record.errors).toEqual([])
        for (const hero of heroes(match)) {
          const character = replica(match, slot, hero.entityId)
          expect(hero.position[0]).toBeGreaterThan(CAMPAIGN_STAGE_STRIDE)
          expect(
            Math.abs(character.x - ((hero.position[0] - CAMPAIGN_STAGE_STRIDE) * 16 - 6)),
          ).toBeLessThan(1e-6)
          expect(character.opacity).toBe(1)
        }
        // A moeda da fase 2 aparece; a da fase 1 sumiu da tela.
        for (const entity of stage2) expect(replica(match, slot, entity.entityId).opacity).toBe(1)
      }
    } finally {
      await match.close()
    }
  }, 120_000)

  test('a câmera de cada tela segue o próprio herói pela fase', async () => {
    // Sem saída: o herói anda mais que meia tela (o palco de teste tem 1280 px).
    const long = {
      ...stage('campo-1'),
      entities: [{ kind: 'hero' as const, id: 'inicio', x: 5, y: 4 }],
    }
    const { match } = await open([long])
    try {
      await match.advance(3)
      const api = match.seat(2).window.api as unknown as { cameraX(): number }
      const before = api.cameraX()
      match.seat(2).window.key('ArrowRight', 'keydown')
      await match.advance(300)
      match.seat(2).window.key('ArrowRight', 'keyup')
      // A tela tem a largura do palco da janela de teste; a fase é mais larga, e a câmera andou.
      expect(api.cameraX()).toBeGreaterThan(before)
    } finally {
      await match.close()
    }
  }, 120_000)
})
