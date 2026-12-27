/**
 * A aventura do Jogo 2D Avançado compilada para o kernel (MP-35, lote C do passo 3, e as peças de
 * 27/12/2026): o que entra, o que é recusado (com a fase, o lugar e o que fazer) e, no kernel
 * qualificado, as fases durante a partida, a moeda, os espinhos, a queda, o ponto de retorno, a
 * plataforma, o tempo da fase, o bloco de prêmio, o poder (forte e estrela) e o tijolo.
 */
import { afterEach, describe, expect, test } from 'bun:test'
import type { PlayerSlot } from '@sistemazero/core/multiplayer'
import type { GameKitCampaignStage } from '../../game-2d-advanced/runtimeContract'
import { qualifiedKernel } from '../simulator/__tests__/kernel'
import { roomConfig } from '../simulator/__tests__/scenarios'
import { createLocalRoom } from '../simulator/controller'
import type { LocalRoomController } from '../simulator/types'
import {
  CAMPAIGN_BRICK_DEFINITION,
  CAMPAIGN_COINS_GLOBAL,
  CAMPAIGN_FORM_FIELD,
  CAMPAIGN_HERO_DEFINITION,
  CAMPAIGN_MOVE_ACTION,
  CAMPAIGN_POWER_DEFINITION,
  CAMPAIGN_PRIZE_DEFINITION,
  CAMPAIGN_SHIELD_FIELD,
  CAMPAIGN_TAKEN_FIELD,
  CAMPAIGN_TRIGGER_FIRED,
  CAMPAIGN_TRIGGERS_GLOBAL,
  type CampaignDeclaration,
  type CampaignKernelLayout,
  campaignPhaseId,
  campaignSolidBoxes,
  withCampaignStages,
} from './game2dAdvancedCampaign'
import { campaignKernelPhysics, GAME_2D_ADVANCED_PIXELS_PER_UNIT } from './game2dAdvancedPhysics'

const PX = GAME_2D_ADVANCED_PIXELS_PER_UNIT

/** As regras da criança sem heróis: modo, uma fase e mais nada (a aventura traz o resto). */
export function authorRules(
  mode: 'cooperative' | 'turn-based' | 'competitive-action' = 'cooperative',
) {
  return {
    version: 1,
    abiVersion: 1,
    protocolVersion: 1,
    limitsVersion: 1,
    compilerVersion: '1.0.0',
    dimension: '2d',
    mode,
    enabledModes: [mode],
    phases: [
      {
        id: 'play',
        mode,
        turnDurationTicks: mode === 'turn-based' ? 90 : null,
        joinPolicy: 'safe-checkpoint',
        nextPhaseId: null,
        transition: { kind: 'literal', value: false },
      },
    ],
    initialPhaseId: 'play',
    entities: [] as unknown[],
    globals: [] as unknown[],
    teams: [] as unknown[],
    objectives: [] as unknown[],
    actions: [] as unknown[],
    initialState: { entities: [], globals: [] },
    assets: [],
  }
}

const row = (width: number, fill = '.') => fill.repeat(width)
function stage(id: string, patch: Partial<GameKitCampaignStage> = {}): GameKitCampaignStage {
  const width = patch.width ?? 40
  const tiles = patch.tiles ?? [
    ...Array.from({ length: 6 }, () => row(width)),
    // Espinhos no canto esquerdo, à altura dos pés.
    `^^${row(width - 2)}`,
    // O chão com um buraco nas colunas 20 e 21.
    `${row(20, '#')}..${row(width - 22, '#')}`,
  ]
  return {
    schemaVersion: 1,
    id,
    world: 1,
    order: 1,
    theme: 'campo',
    width,
    height: tiles.length,
    tiles,
    entities: [
      { kind: 'hero', id: 'inicio', x: 6, y: 6 },
      { kind: 'coin', id: 'moeda-1', x: 9, y: 6 },
      { kind: 'checkpoint', id: 'bandeira', x: 26, y: 6 },
      { kind: 'exit', id: 'saida', x: 32, y: 6 },
      { kind: 'sign', id: 'placa', x: 12, y: 6 },
    ],
    triggers: [],
    timeLimit: 0,
    ...patch,
  }
}

function declaration(stages: unknown[], start: string | null = null): CampaignDeclaration {
  return { campaign: { id: 'aventura-teste', firstStage: 'campo-1' }, stages, start }
}

async function compileOk(stages: unknown[], start: string | null = null, mode?: 'turn-based') {
  const result = await withCampaignStages(authorRules(mode), declaration(stages, start))
  if (!result.ok) throw new Error(JSON.stringify(result.issues))
  return result
}

describe('a aventura vira regras do kernel', () => {
  test('fases, chão sem atrito, heróis com a física da campanha e ações da aventura', async () => {
    const twoStages = [stage('campo-1', { nextStage: 'campo-2' }), stage('campo-2')]
    const { rules, layout } = await compileOk(twoStages)
    expect(rules.phases.map((phase) => phase.id)).toEqual([campaignPhaseId(0), campaignPhaseId(1)])
    expect(rules.initialPhaseId).toBe(campaignPhaseId(0))
    expect(layout.startStageId).toBe('campo-1')
    // As fases ficam lado a lado, com o vão da queda mais longa entre elas.
    expect(layout.stages[1]!.offsetX).toBeGreaterThan(layout.stages[0]!.offsetX + 40)
    const hero = rules.entities.find((d) => d.id === CAMPAIGN_HERO_DEFINITION)!
    expect(hero.owner).toBe('player')
    // O herói é um corpo de peças: o kernel resolve o contato com o resolvedor da campanha.
    expect(hero.controller).toBe('tile-platformer')
    expect(hero.bodyKind).toBe('kinematic')
    const physics = campaignKernelPhysics()
    expect(hero.physics).toMatchObject({ ...physics.adventureHero, friction: 0 })
    const heroes = rules.initialState.entities.filter(
      (e) => e.definitionId === CAMPAIGN_HERO_DEFINITION,
    )
    expect(heroes.map((e) => e.ownerSlot)).toEqual([1, 2, 3, 4])
    // A vaga 1 nasce onde a criança pôs o herói; as outras, um tile à esquerda cada uma.
    expect(heroes.map((e) => e.position[0])).toEqual([6, 5, 4, 3].map((x) => x + 6 / PX))
    for (const e of heroes) expect(e.position[1]).toBeCloseTo(8 - (96 + 7.5) / PX, 10)
    // O chão: caixas estáticas sem atrito (o herói da campanha anda sem atrito de chão).
    const ground = rules.entities.filter((d) => d.id.startsWith('map-'))
    expect(ground.length).toBeGreaterThan(0)
    for (const d of ground) expect(d.physics.friction).toBe(0)
    // A placa é só de desenho.
    expect(rules.initialState.entities.length).toBe(
      4 +
        2 * 3 /* moeda, bandeira, saída */ +
        ground.length +
        rules.entities.filter((d) => d.id.startsWith('aventura-espinho-')).length,
    )
    expect(rules.actions.map((action) => action.id)).toContain(CAMPAIGN_MOVE_ACTION)
  })

  test('as peças sólidas viram poucas caixas, juntadas por linha e empilhadas', () => {
    const boxes = campaignSolidBoxes(
      { width: 6, height: 4, tiles: ['......', '.##...', '.##...', '######'] },
      10,
    )
    expect(boxes).toHaveLength(2)
    expect(boxes).toContainEqual({ center: [12, 2, 0], halfExtents: [1, 1, 0] })
    expect(boxes).toContainEqual({ center: [13, 0.5, 0], halfExtents: [3, 0.5, 0] })
  })

  test('água, escada, plataforma de passar por baixo, bloco de prêmio e poder entram na partida', async () => {
    const pieces = stage('campo-1', {
      tiles: [
        row(40),
        `${row(10)}?${row(4)}B${row(24)}`,
        row(40),
        `${row(10)}===${row(27)}`,
        `${row(30)}H${row(9)}`,
        `${row(30)}H${row(9)}`,
        `^^${row(24)}~~~~${row(10)}`,
        `${row(20, '#')}..${row(18, '#')}`,
      ],
      entities: [
        { kind: 'hero', id: 'inicio', x: 6, y: 6 },
        { kind: 'powerup', id: 'cogumelo', x: 14, y: 6 },
        { kind: 'powerup', id: 'estrela', x: 16, y: 6, variant: 'invencivel' },
      ],
    })
    const { rules } = await compileOk([pieces])
    const byPrefix = (prefix: string) => rules.entities.filter((d) => d.id.startsWith(prefix))
    // As zonas das peças: sensoras e paradas, com o controle que diz o que a célula é.
    for (const [prefix, controller] of [
      ['aventura-agua-', 'tile-water'],
      ['aventura-escada-', 'tile-ladder'],
      ['aventura-fina-', 'tile-one-way'],
      ['aventura-espinho-', 'tile-zone'],
    ] as const) {
      const zones = byPrefix(prefix)
      expect(zones.length, prefix).toBeGreaterThan(0)
      for (const zone of zones) {
        expect(zone.controller).toBe(controller)
        expect(zone.physics.sensor).toBe(true)
        expect(zone.bodyKind).toBe('static')
      }
    }
    // O bloco de prêmio e, com poder na aventura, o tijolo: um bloco sólido por peça, no centro dela.
    const prize = rules.initialState.entities.filter(
      (e) => e.definitionId === CAMPAIGN_PRIZE_DEFINITION,
    )
    expect(prize.map((e) => e.position.slice(0, 2))).toEqual([[10.5, 8 - 1.5]])
    expect(
      rules.initialState.entities.filter((e) => e.definitionId === CAMPAIGN_BRICK_DEFINITION),
    ).toHaveLength(1)
    // O poder: a estrela é o de variante "invencivel".
    const powers = rules.initialState.entities.filter(
      (e) => e.definitionId === CAMPAIGN_POWER_DEFINITION,
    )
    expect(powers.map((e) => e.fields)).toEqual([[], [{ fieldId: 'estrela', value: true }]])
    const hero = rules.entities.find((d) => d.id === CAMPAIGN_HERO_DEFINITION)!
    expect(hero.fields.map((f) => f.id)).toContain(CAMPAIGN_FORM_FIELD)
    // O andar leva cima/baixo, correr, o pulo segurado e o aperto.
    const move = rules.actions.find((a) => a.id === CAMPAIGN_MOVE_ACTION)!
    expect(move.arguments.map((a) => a.id)).toEqual(['x', 'y', 'correr', 'segurando', 'pulo'])
    // Sem poder, o tijolo é chão como o `#` (não quebra) e o herói não tem forma.
    const plain = await compileOk([
      stage('campo-1', { tiles: [row(40), `${row(10)}B${row(29)}`, ...pieces.tiles.slice(2)] }),
    ])
    expect(
      plain.rules.initialState.entities.some((e) => e.definitionId === CAMPAIGN_BRICK_DEFINITION),
    ).toBe(false)
    expect(
      plain.rules.entities.find((d) => d.id === CAMPAIGN_HERO_DEFINITION)!.fields.map((f) => f.id),
    ).not.toContain(CAMPAIGN_FORM_FIELD)
  })

  test('o que não cabe é recusado com a fase, o lugar e o que fazer', async () => {
    const enemies = await withCampaignStages(
      authorRules(),
      declaration([
        stage('campo-1', {
          entities: [
            { kind: 'hero', id: 'inicio', x: 6, y: 6 },
            { kind: 'walker', id: 'bicho', x: 12, y: 6 },
            { kind: 'boss', id: 'chefe', x: 20, y: 3 },
            { kind: 'exit', id: 'saida', x: 32, y: 6, props: { requiresBoss: true } },
          ],
          triggers: [{ kind: 'aviso', x: 1, y: 1, w: 1, h: 1 }],
        }),
      ]),
    )
    expect(enemies.ok).toBe(false)
    if (!enemies.ok) {
      // A lista inteira, de uma vez: a criança vê tudo o que precisa trocar.
      expect(enemies.issues.map((i) => [i.code, i.place])).toEqual([
        ['CAMPAIGN_ENTITY_UNSUPPORTED', 'bicho'],
        ['CAMPAIGN_ENTITY_UNSUPPORTED', 'chefe'],
        ['CAMPAIGN_ENTITY_UNSUPPORTED', 'saida'],
      ])
      for (const i of enemies.issues) {
        expect(i.stageId).toBe('campo-1')
        expect(i.suggestion.length).toBeGreaterThan(10)
      }
    }
    const many = Array.from({ length: 17 }, (_, index) =>
      stage(index === 0 ? 'campo-1' : `campo-${index + 1}`),
    )
    const tooMany = await withCampaignStages(authorRules(), declaration(many))
    expect(tooMany).toMatchObject({ ok: false, issues: [{ code: 'CAMPAIGN_BUDGET_EXCEEDED' }] })
    const walled = await withCampaignStages(
      authorRules(),
      declaration([
        stage('campo-1', {
          tiles: [
            row(40),
            row(40),
            row(40),
            row(40),
            row(40),
            row(40),
            `${row(5, '#')}.${row(34, '#')}`,
            row(40, '#'),
          ],
        }),
      ]),
    )
    expect(walled).toMatchObject({
      ok: false,
      issues: [{ code: 'CAMPAIGN_SPAWN_BLOCKED', stageId: 'campo-1', place: 'inicio' }],
    })
    const missing = await withCampaignStages(
      authorRules(),
      declaration([stage('campo-1', { nextStage: 'nao-existe' })]),
    )
    expect(missing).toMatchObject({
      ok: false,
      issues: [{ code: 'CAMPAIGN_INVALID', stageId: 'campo-1' }],
    })
  })

  test('as regras da criança não podem trazer heróis nem várias fases nem nomes da aventura', async () => {
    const withHero = authorRules()
    withHero.entities = [
      {
        id: 'hero',
        owner: 'player',
        bodyKind: 'dynamic',
        controller: 'platformer',
        maxInstances: 4,
        fields: [],
        physics: {
          sensor: false,
          gravityScale: 1,
          friction: 0,
          restitution: 0,
          linearDamping: 0,
          angularDamping: 0,
          moveSpeed: 1,
          jumpSpeed: 1,
          maxSpeed: 2,
        },
        colliders: [],
      },
    ]
    expect(await withCampaignStages(withHero, declaration([stage('campo-1')]))).toMatchObject({
      ok: false,
      issues: [{ code: 'CAMPAIGN_RULES_CONFLICT' }],
    })
    const twoPhases = authorRules()
    twoPhases.phases = [twoPhases.phases[0]!, { ...twoPhases.phases[0]!, id: 'outra' }]
    expect(await withCampaignStages(twoPhases, declaration([stage('campo-1')]))).toMatchObject({
      ok: false,
      issues: [{ code: 'CAMPAIGN_RULES_CONFLICT' }],
    })
    const reserved = authorRules()
    reserved.globals = [
      {
        id: 'aventura-pontos',
        scope: 'public',
        valueType: { kind: 'boolean' },
        initialValue: false,
      },
    ]
    expect(await withCampaignStages(reserved, declaration([stage('campo-1')]))).toMatchObject({
      ok: false,
      issues: [{ code: 'CAMPAIGN_RULES_CONFLICT' }],
    })
  })
})

// ---------------------------------------------------------------------------------------------
// No kernel qualificado.

const rooms: LocalRoomController[] = []
afterEach(async () => {
  for (const room of rooms.splice(0)) await room.dispose()
})

async function openRoom(stages: unknown[], start: string | null = null) {
  const { rules, layout } = await compileOk(stages, start)
  const room = await createLocalRoom(await roomConfig(rules))
  rooms.push(room)
  for (const slot of [1, 2, 3, 4] as const) await room.join(slot)
  await room.start()
  return { room, rules, layout }
}
const state = (room: LocalRoomController) => room.view(2).current().confirmed!.publicState
const heroOf = (room: LocalRoomController, slot: PlayerSlot) =>
  state(room).entities.find(
    (e) => e.definitionId === CAMPAIGN_HERO_DEFINITION && e.ownerSlot === slot,
  )!
/** O x do herói em tiles da fase em que está. */
const tileX = (room: LocalRoomController, layout: CampaignKernelLayout, slot: PlayerSlot) => {
  const phase = layout.stages.find((s) => s.phaseId === state(room).phaseId)!
  return heroOf(room, slot).position[0] - phase.offsetX
}
/** A entrada da aventura: `[x, y, correr, segurando, pulo]`. */
const move = (x: number, held = false, press = false, y = 0) => ({
  action: CAMPAIGN_MOVE_ACTION,
  values: [x, y, 0, held || press ? 1 : 0, press ? 1 : 0],
})
async function walk(
  room: LocalRoomController,
  slot: PlayerSlot,
  x: number,
  until: () => boolean,
  limit = 600,
  jumpWhen?: () => boolean,
) {
  // O pulo fica segurado 18 ticks depois do aperto (solto antes, a subida é cortada).
  let held = 0
  for (let tick = 0; tick < limit; tick++) {
    if (until()) return tick
    const press = held === 0 && jumpWhen?.() === true
    if (press) held = 18
    room.view(slot).sendInput(move(x, held > 0, press))
    if (held > 0) held--
    await room.step()
  }
  throw new Error('o herói não chegou')
}

describe('a aventura na partida, no kernel qualificado', () => {
  test('moeda, espinhos, queda, ponto de retorno e a saída levam todos à fase seguinte', async () => {
    await qualifiedKernel()
    const { room, layout } = await openRoom([
      stage('campo-1', { nextStage: 'campo-2' }),
      stage('campo-2'),
    ])
    await room.step(15)
    expect(state(room).phaseId).toBe(campaignPhaseId(0))
    // Todos no chão (topo em y = 1), com o pé como o da campanha: o resolvedor de peças só vê a
    // peça de baixo depois de 1 px, então o pé fica no topo ou afundado menos de 1 px.
    for (const slot of [1, 2, 3, 4] as const) {
      const feet = heroOf(room, slot).position[1] - 7.5 / PX
      expect(feet).toBeLessThanOrEqual(1 + 1e-9)
      expect(feet).toBeGreaterThan(1 - 1 / PX)
    }

    // Espinhos: o herói 4 anda para a esquerda, encosta e volta ao começo dele.
    const start4 = heroOf(room, 4).position[0]
    await walk(room, 4, -1, () => heroOf(room, 4).position[0] < start4 - 0.5)
    let respawned = false
    for (let tick = 0; tick < 90 && !respawned; tick++) {
      room.view(4).sendInput(move(-1))
      await room.step()
      respawned = Math.abs(heroOf(room, 4).position[0] - start4) < 0.05
    }
    expect(respawned).toBe(true)
    room.view(4).sendInput(move(0))

    // Moeda: o herói 1 anda e pega, uma vez.
    await walk(room, 1, 1, () => tileX(room, layout, 1) > 10.5)
    const coin = state(room).entities.find((e) =>
      e.fields.some((f) => f.fieldId === CAMPAIGN_TAKEN_FIELD),
    )!
    expect(coin.fields.find((f) => f.fieldId === CAMPAIGN_TAKEN_FIELD)!.value).toBe(true)
    expect(state(room).globals.find((g) => g.fieldId === CAMPAIGN_COINS_GLOBAL)!.value).toBe(1)

    // Queda: sem pular, cai no buraco das colunas 20 e 21 e volta ao começo.
    await walk(room, 1, 1, () => tileX(room, layout, 1) > 20.5)
    await walk(room, 1, 0, () => tileX(room, layout, 1) < 7)
    expect(heroOf(room, 1).position[1]).toBeGreaterThan(0)

    // Pulo sobre o buraco, ponto de retorno e saída.
    await walk(
      room,
      1,
      1,
      () => tileX(room, layout, 1) > 27,
      900,
      () => tileX(room, layout, 1) > 18.6 && tileX(room, layout, 1) < 19.2,
    )
    const checkpoint = heroOf(room, 1).fields.find((f) => f.fieldId === 'retorno-x')!
      .value as number
    expect(checkpoint - layout.stages[0]!.offsetX).toBeCloseTo(26 + 7 / PX, 5)
    await walk(room, 1, 1, () => state(room).phaseId === campaignPhaseId(1))
    // Todos os heróis estão no começo da fase 2, cada um na sua vaga (o herói 1 ainda andou o
    // resto do tick em que chegou à saída).
    const second = layout.stages[1]!
    for (const slot of [1, 2, 3, 4] as const) {
      const hero = heroOf(room, slot)
      expect(Math.abs(hero.position[0] - second.spawns[slot - 1]![0])).toBeLessThan(0.5)
      expect(hero.fields.find((f) => f.fieldId === 'retorno-x')!.value).toBe(
        second.spawns[slot - 1]![0],
      )
    }
    // A última saída encerra a partida.
    await walk(
      room,
      1,
      1,
      () => state(room).finished,
      900,
      () => tileX(room, layout, 1) > 18.6 && tileX(room, layout, 1) < 19.2,
    )
    expect(state(room).finished).toBe(true)
  }, 120_000)

  test('a partida começa na fase de startCampaign', async () => {
    const { room } = await openRoom(
      [stage('campo-1', { nextStage: 'campo-2' }), stage('campo-2')],
      'campo-2',
    )
    await room.step(2)
    expect(state(room).phaseId).toBe(campaignPhaseId(1))
  }, 60_000)

  test('plataforma móvel: vai e volta com o curso da campanha; o tempo da fase devolve todos', async () => {
    const platformStage = stage('campo-1', {
      timeLimit: 3,
      entities: [
        { kind: 'hero', id: 'inicio', x: 6, y: 6 },
        { kind: 'movingPlatform', id: 'tabua', x: 12, y: 4, props: { range: 32, speed: 2 } },
      ],
    })
    const { room } = await openRoom([platformStage])
    const platform = () =>
      state(room).entities.find((e) => e.fields.some((f) => f.fieldId === 'direcao'))!
    const start = platform().position[0]
    const xs: number[] = []
    for (let tick = 0; tick < 150; tick++) {
      await room.step()
      xs.push(platform().position[0])
    }
    const range = 32 / PX
    expect(Math.max(...xs) - start).toBeGreaterThan(range - 0.2)
    expect(start - Math.min(...xs)).toBeGreaterThan(range - 0.2)
    expect(Math.max(...xs)).toBeLessThan(start + range + 0.3)
    // Tempo da fase (3 s): o herói que saiu do lugar volta ao ponto de retorno quando acaba.
    const home = heroOf(room, 3).position[0]
    for (let tick = 0; tick < 20; tick++) {
      room.view(3).sendInput(move(1))
      await room.step()
    }
    expect(heroOf(room, 3).position[0]).toBeGreaterThan(home + 1)
    // Soltar a tecla: o andar zero também vai pela rede (o adaptador reenvia a cada tick).
    room.view(3).sendInput(move(0))
    await room.step()
    // O tempo da fase vence a cada 90 ticks (o 89 de cada volta): anda até logo depois do próximo.
    const elapsed = state(room).tick - state(room).phaseStartedTick
    await room.step(((89 - (elapsed % 90) + 90) % 90) + 1)
    expect(Math.abs(heroOf(room, 3).position[0] - home)).toBeLessThan(0.05)
  }, 120_000)

  test('a cabeçada no bloco de prêmio dá a moeda; o poder deixa forte, quebra o tijolo e protege dos espinhos', async () => {
    const pieces = stage('campo-1', {
      tiles: [
        row(40),
        row(40),
        row(40),
        row(40),
        `${row(7)}B..?${row(29)}`,
        row(40),
        `${row(24)}^^${row(14)}`,
        row(40, '#'),
      ],
      entities: [
        { kind: 'hero', id: 'inicio', x: 10, y: 6 },
        { kind: 'powerup', id: 'cogumelo', x: 14, y: 6 },
        { kind: 'powerup', id: 'estrela', x: 2, y: 6, variant: 'invencivel' },
      ],
      // Um gatilho sem área (nunca dispara) e um no caminho da estrela (colunas 4 e 5).
      triggers: [
        { kind: 'nada', x: 30, y: 6, w: 0, h: 1 },
        { kind: 'aviso', x: 4, y: 5, w: 2, h: 2, value: 'oi' },
      ],
    })
    const { room, layout } = await openRoom([pieces])
    const field = (slot: PlayerSlot, id: string) =>
      heroOf(room, slot).fields.find((f) => f.fieldId === id)!.value
    const exists = (definitionId: string) =>
      state(room).entities.some((e) => e.definitionId === definitionId)
    const jumpInPlace = async (slot: PlayerSlot) => {
      room.view(slot).sendInput(move(0, true, true))
      await room.step()
      for (let tick = 0; tick < 17; tick++) {
        room.view(slot).sendInput(move(0, true))
        await room.step()
      }
      room.view(slot).sendInput(move(0))
      await room.step(30)
    }
    await room.step(10)
    // O herói 1 nasceu debaixo do bloco de prêmio (coluna 10): a cabeçada dá a moeda e tira o bloco.
    expect(exists(CAMPAIGN_PRIZE_DEFINITION)).toBe(true)
    await jumpInPlace(1)
    expect(exists(CAMPAIGN_PRIZE_DEFINITION)).toBe(false)
    expect(state(room).globals.find((g) => g.fieldId === CAMPAIGN_COINS_GLOBAL)!.value).toBe(1)
    // O herói 4 (coluna 7) ainda é pequeno: a cabeçada não quebra o tijolo.
    await jumpInPlace(4)
    expect(exists(CAMPAIGN_BRICK_DEFINITION)).toBe(true)
    expect(field(4, CAMPAIGN_FORM_FIELD)).toBe(0)
    // Pega o cogumelo (coluna 14), volta para debaixo do tijolo e quebra.
    await walk(room, 4, 1, () => field(4, CAMPAIGN_FORM_FIELD) === 1)
    await walk(room, 4, -1, () => tileX(room, layout, 4) < 7.4)
    room.view(4).sendInput(move(0))
    await room.step(5)
    await jumpInPlace(4)
    expect(exists(CAMPAIGN_BRICK_DEFINITION)).toBe(false)
    // Forte nos espinhos (colunas 24 e 25): volta a pequeno e pisca, sem voltar ao começo.
    await walk(room, 4, 1, () => field(4, CAMPAIGN_FORM_FIELD) === 0, 900)
    const hurtAt = state(room).tick
    expect(field(4, CAMPAIGN_SHIELD_FIELD) as number).toBeGreaterThan(hurtAt)
    expect(tileX(room, layout, 4)).toBeGreaterThan(20)
    // Parado nos espinhos, o pisca acaba e o herói pequeno volta ao ponto de retorno.
    room.view(4).sendInput(move(0))
    let back = false
    for (let tick = 0; tick < 90 && !back; tick++) {
      await room.step()
      back = tileX(room, layout, 4) < 10
    }
    expect(back).toBe(true)
    expect(state(room).tick - hurtAt).toBeGreaterThanOrEqual(45)
    // O gatilho ainda não disparou.
    const trigger = () =>
      state(room).entities.find((e) => e.fields.some((f) => f.fieldId === CAMPAIGN_TRIGGER_FIRED))!
    const fired = () => trigger().fields.find((f) => f.fieldId === CAMPAIGN_TRIGGER_FIRED)!.value
    const announced = () =>
      state(room).globals.find((g) => g.fieldId === CAMPAIGN_TRIGGERS_GLOBAL)!.value
    expect(fired()).toBe(false)
    expect(announced()).toBe(0)
    // A estrela (coluna 2): invencível e protegido por 10 s. No caminho, o gatilho (o segundo da
    // fase) dispara uma vez.
    await walk(room, 2, -1, () => field(2, CAMPAIGN_FORM_FIELD) === 2)
    expect(fired()).toBe(true)
    expect(announced()).toBe(2)
    expect((field(2, CAMPAIGN_SHIELD_FIELD) as number) - state(room).tick).toBeGreaterThan(290)
    // Cada poder é pego uma vez só.
    const taken = state(room)
      .entities.filter((e) => e.definitionId === CAMPAIGN_POWER_DEFINITION)
      .map((e) => e.fields.find((f) => f.fieldId === CAMPAIGN_TAKEN_FIELD)!.value)
    expect(taken).toEqual([true, true])
  }, 120_000)
})
