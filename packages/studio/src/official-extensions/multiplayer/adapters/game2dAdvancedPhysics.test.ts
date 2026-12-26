import { describe, expect, test } from 'bun:test'
import { CAMPAIGN_PHYSICS } from '../../game-2d-advanced/campaignPhysics'
import { gameKitRuntime } from '../../game-2d-advanced/runtime'
import { qualifiedKernel } from '../simulator/__tests__/kernel'
import { roomConfig } from '../simulator/__tests__/scenarios'
import { createLocalRoom } from '../simulator/controller'
import type { LocalRoomController } from '../simulator/types'
import { ADVANCED_LAYOUT, compileAdvancedRules } from './__fixtures__/game2dAdvanced/rules'
import {
  CAMPAIGN_FIXED_HZ,
  CAMPAIGN_KERNEL_DIFFERENCES,
  CAMPAIGN_TERMINAL_FALL_PX,
  campaignJumpApexPx,
  campaignKernelPhysics,
  GAME_2D_ADVANCED_KERNEL_PHYSICS,
  GAME_2D_ADVANCED_PIXELS_PER_UNIT,
  KERNEL_INTEGRATION_HZ,
} from './game2dAdvancedPhysics'

const physics = GAME_2D_ADVANCED_KERNEL_PHYSICS

describe('física da campanha mapeada para o kernel', () => {
  test('as fórmulas partem da fonte canônica do motor', () => {
    const px = GAME_2D_ADVANCED_PIXELS_PER_UNIT
    expect(px).toBe(16)
    // O impulso compensa os dois integradores (a campanha a 60 Hz, o kernel a 240 Hz): as duas
    // parábolas do pulo ficam iguais (ver `campaignKernelPhysics`).
    expect(physics.hero.jumpSpeed).toBe(
      (CAMPAIGN_PHYSICS.pulo +
        (CAMPAIGN_PHYSICS.gravidade * (1 / CAMPAIGN_FIXED_HZ + 1 / KERNEL_INTEGRATION_HZ)) / 2) /
        px,
    )
    expect(physics.hero.moveSpeed).toBe(CAMPAIGN_PHYSICS.andar / px)
    expect(physics.hero.gravityScale * 9.81).toBeCloseTo(CAMPAIGN_PHYSICS.gravidade / px, 10)
    // A altura que a campanha mostra é a do integrador discreto a 60 Hz: um pouco acima de
    // v²/2g = 205²/(2·520) px ≈ 40,4 px, porque o passo do pulo anda o impulso inteiro.
    const continuous =
      (CAMPAIGN_PHYSICS.pulo * CAMPAIGN_PHYSICS.pulo) / (2 * CAMPAIGN_PHYSICS.gravidade)
    expect(physics.jumpHeight * px).toBe(campaignJumpApexPx())
    expect(campaignJumpApexPx()).toBeGreaterThan(continuous)
    expect(campaignJumpApexPx() - continuous).toBeLessThan(
      CAMPAIGN_PHYSICS.pulo / CAMPAIGN_FIXED_HZ,
    )
    // O teto de queda é o do motor: o número aqui é o mesmo do texto do runtime.
    expect(gameKitRuntime).toContain(`var TERMINAL_FALL = ${CAMPAIGN_TERMINAL_FALL_PX};`)
    expect(physics.hero.maxSpeed * px).toBeCloseTo(
      Math.hypot(CAMPAIGN_TERMINAL_FALL_PX, CAMPAIGN_PHYSICS.andar),
      10,
    )
    // Plataforma do catálogo: alcance de 64 px; velocidade média do seno, que mantém o período
    // da campanha (2π/velocidade s): 4·range/speed = 2π.
    expect(physics.movingPlatform.range).toBe(4)
    expect((4 * physics.movingPlatform.range) / physics.movingPlatform.speed).toBeCloseTo(
      2 * Math.PI,
      10,
    )
    expect(physics.hero.maxSpeed).toBeGreaterThanOrEqual(physics.hero.jumpSpeed)
    // O herói da aventura (corpo de peças, lote C2): integra como a campanha, a 60 Hz; o controle
    // troca a velocidade antes do passo, que ainda soma a gravidade, então J = v + g·dt. O teto é
    // só da queda, o `TERMINAL_FALL` do motor.
    expect(physics.adventureHero.jumpSpeed).toBe(
      (CAMPAIGN_PHYSICS.pulo + CAMPAIGN_PHYSICS.gravidade / CAMPAIGN_FIXED_HZ) / px,
    )
    expect(physics.adventureHero.moveSpeed).toBe(physics.hero.moveSpeed)
    expect(physics.adventureHero.gravityScale).toBe(physics.hero.gravityScale)
    expect(physics.adventureHero.maxSpeed).toBe(CAMPAIGN_TERMINAL_FALL_PX / px)
    expect(CAMPAIGN_KERNEL_DIFFERENCES.length).toBeGreaterThan(0)
  })

  test('no kernel qualificado, o pulo e o andar têm as medidas da campanha', async () => {
    const kernel = await qualifiedKernel()
    const compiled = await compileAdvancedRules('competitive-action', kernel.hash)
    const room = await createLocalRoom(await roomConfig(compiled.rules))
    const hero = (room: LocalRoomController) =>
      room
        .view(2)
        .current()
        .confirmed!.publicState.entities.find((entity) => entity.entityId === 1)!
    try {
      for (const slot of [1, 2, 3, 4]) await room.join(slot)
      await room.start()
      await room.step(20)
      const ground = hero(room).position[1]
      expect(ground).toBeCloseTo(0.47, 1) // meio herói acima do chão

      // Um pulo parado: a altura máxima medida no kernel contra v²/2g da campanha.
      room.view(1).sendInput({ action: 'move', values: [0, 1] })
      let apex = ground
      for (let index = 0; index < 40; index++) {
        await room.step()
        apex = Math.max(apex, hero(room).position[1])
      }
      const measured = apex - ground
      console.log(JSON.stringify({ alturaMedida: measured, alturaDaCampanha: physics.jumpHeight }))
      // Os dois integradores andam a 60 Hz e o impulso compensa a ordem: o ápice do kernel é o da
      // campanha a menos de um pixel (o kernel é lido a 30 Hz, perto do ápice a subida é ~0).
      expect(Math.abs(measured - physics.jumpHeight)).toBeLessThan(
        1 / GAME_2D_ADVANCED_PIXELS_PER_UNIT,
      )
      expect(hero(room).position[1]).toBeCloseTo(ground, 2) // voltou ao chão

      // Andar: com a tecla segurada (entrada a cada tick), a velocidade é a da campanha.
      for (let index = 0; index < 6; index++) {
        room.view(1).sendInput({ action: 'move', values: [1, 0] })
        await room.step()
      }
      expect(hero(room).velocity[0]).toBeCloseTo(physics.hero.moveSpeed, 1)
      expect(ADVANCED_LAYOUT.heroes[1][0]).toBe(-9)
    } finally {
      await room.dispose()
    }
  }, 60_000)

  test('mudar a física muda o hash das regras no manifesto: um hash antigo não serve', async () => {
    const kernel = await qualifiedKernel()
    const original = await compileAdvancedRules('competitive-action', kernel.hash)
    const heavier = await compileAdvancedRules(
      'competitive-action',
      kernel.hash,
      campaignKernelPhysics({ ...CAMPAIGN_PHYSICS, gravidade: 600 }),
    )
    expect(heavier.manifest.rulesHash).not.toBe(original.manifest.rulesHash)
    const same = await compileAdvancedRules('competitive-action', kernel.hash)
    expect(same.manifest.rulesHash).toBe(original.manifest.rulesHash)
  }, 60_000)
})
