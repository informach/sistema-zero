import { describe, expect, test } from 'bun:test'
import { CAMPAIGN_PHYSICS } from '../../game-2d-advanced/campaignPhysics'
import { qualifiedKernel } from '../simulator/__tests__/kernel'
import { roomConfig } from '../simulator/__tests__/scenarios'
import { createLocalRoom } from '../simulator/controller'
import type { LocalRoomController } from '../simulator/types'
import { ADVANCED_LAYOUT, compileAdvancedRules } from './__fixtures__/game2dAdvanced/rules'
import {
  CAMPAIGN_KERNEL_DIFFERENCES,
  campaignKernelPhysics,
  GAME_2D_ADVANCED_KERNEL_PHYSICS,
  GAME_2D_ADVANCED_PIXELS_PER_UNIT,
} from './game2dAdvancedPhysics'

const physics = GAME_2D_ADVANCED_KERNEL_PHYSICS

describe('física da campanha mapeada para o kernel', () => {
  test('as fórmulas partem da fonte canônica do motor', () => {
    const px = GAME_2D_ADVANCED_PIXELS_PER_UNIT
    expect(px).toBe(16)
    expect(physics.hero.jumpSpeed).toBe(CAMPAIGN_PHYSICS.pulo / px)
    expect(physics.hero.moveSpeed).toBe(CAMPAIGN_PHYSICS.andar / px)
    expect(physics.hero.gravityScale * 9.81).toBeCloseTo(CAMPAIGN_PHYSICS.gravidade / px, 10)
    // A altura que a campanha promete: v²/2g = 205²/(2·520) px ≈ 2,53 tiles.
    expect(physics.jumpHeight * px).toBeCloseTo(
      (CAMPAIGN_PHYSICS.pulo * CAMPAIGN_PHYSICS.pulo) / (2 * CAMPAIGN_PHYSICS.gravidade),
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
      // O passo fixo do kernel (2 × 1/60 s por tick) fica até 0,1 tile abaixo da conta contínua.
      expect(Math.abs(measured - physics.jumpHeight)).toBeLessThan(0.1)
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
