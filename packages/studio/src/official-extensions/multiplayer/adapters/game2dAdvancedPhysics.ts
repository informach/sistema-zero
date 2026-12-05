/**
 * Física do Jogo 2D Avançado no Multiplayer (MP-35): a fonte canônica é a MESMA do motor,
 * `game-2d-advanced/campaignPhysics.ts`, mapeada explicitamente para os parâmetros do kernel.
 *
 * No modo online quem decide a física compartilhada é o kernel; o motor só apresenta. Por isso as
 * constantes da campanha (px, px/s, px/s², y para baixo) viram parâmetros do kernel (unidades,
 * unidades/s, y para cima) por fórmulas declaradas aqui, e um teste mede no kernel real que o pulo
 * resultante tem a altura que a campanha promete.
 *
 * O que o kernel NÃO reproduz fica listado em `CAMPAIGN_KERNEL_DIFFERENCES`: as regras online não
 * podem prometer o "pulo bom" da campanha local.
 */
import { CAMPAIGN_ENTITY_CATALOG } from '../../game-2d-advanced/campaignEntityCatalog'
import { CAMPAIGN_PHYSICS, type CampaignPhysics } from '../../game-2d-advanced/campaignPhysics'

/** Os valores da campanha como números (o `as const` da fonte fixa os literais). */
export type CampaignPhysicsValues = { readonly [Key in keyof CampaignPhysics]: number }

import type { AdapterPresentationDescriptor } from '../adapter-runtime-contract'

/** Um tile da campanha (16 px) é uma unidade do kernel. */
export const GAME_2D_ADVANCED_PIXELS_PER_UNIT = 16

/**
 * Gravidade do mundo 2D do kernel, em unidades/s² (o padrão do Rapier, que o kernel não muda).
 * `game2dAdvancedPhysics.test.ts` mede no kernel qualificado que ela é esta.
 */
export const KERNEL_GRAVITY = 9.81

/** Tamanhos fixos da campanha (`runtime/campaign.ts`), em px. */
export const CAMPAIGN_SIZES_PX = Object.freeze({
  hero: { w: 12, h: 15 },
  coin: { w: 10, h: 10 },
  movingPlatform: { w: 28, h: 6 },
  hazard: { w: 16, h: 16 },
})

export interface KernelBodyPhysics {
  readonly gravityScale: number
  readonly moveSpeed: number
  readonly jumpSpeed: number
  readonly maxSpeed: number
}

export interface Game2dAdvancedKernelPhysics {
  readonly hero: KernelBodyPhysics
  /** Plataforma móvel: velocidade de pico e meio curso, em unidades. */
  readonly movingPlatform: { readonly speed: number; readonly range: number }
  /** Altura do pulo que a campanha promete (v²/2g), em unidades. */
  readonly jumpHeight: number
}

const catalogDefault = (kind: 'movingPlatform', property: 'speed' | 'range'): number => {
  const found = CAMPAIGN_ENTITY_CATALOG[kind].properties.find((item) => item.key === property)
  if (found?.type !== 'number')
    throw new Error(`O catálogo da campanha não declara ${kind}.${property}.`)
  return found.defaultValue
}

/** O mapeamento declarado: campanha (px) → kernel (unidades). */
export function campaignKernelPhysics(
  physics: CampaignPhysicsValues = CAMPAIGN_PHYSICS,
  platform: { speed: number; range: number } = {
    speed: catalogDefault('movingPlatform', 'speed'),
    range: catalogDefault('movingPlatform', 'range'),
  },
): Game2dAdvancedKernelPhysics {
  const px = GAME_2D_ADVANCED_PIXELS_PER_UNIT
  const gravity = physics.gravidade / px
  const jumpSpeed = physics.pulo / px
  const moveSpeed = physics.andar / px
  return {
    hero: {
      gravityScale: gravity / KERNEL_GRAVITY,
      moveSpeed,
      jumpSpeed,
      // O teto do kernel vale para o vetor inteiro: cabe o pulo e uma queda de dois pulos.
      maxSpeed: 2 * jumpSpeed,
    },
    movingPlatform: {
      // Na campanha x = início + sen(t·velocidade)·alcance (período 2π/velocidade). O kernel vai e
      // volta em velocidade constante: a velocidade MÉDIA do seno (2·alcance·velocidade/π)
      // mantém o mesmo período e o mesmo curso.
      speed: (2 * platform.range * platform.speed) / Math.PI / px,
      range: platform.range / px,
    },
    jumpHeight: (jumpSpeed * jumpSpeed) / (2 * gravity),
  }
}

export const GAME_2D_ADVANCED_KERNEL_PHYSICS = campaignKernelPhysics()

/** O que a campanha local faz e o kernel online não reproduz (entra no relatório e nas regras). */
export const CAMPAIGN_KERNEL_DIFFERENCES: readonly string[] = [
  'Tempo de coiote, buffer de pulo e corte do pulo ao soltar o botão (o kernel pula só no chão).',
  'Correr, água, nado e escada: as regras online usam só o andar.',
  'A plataforma móvel do kernel vai e volta em velocidade constante (mesmo período e curso); a da campanha segue um seno, mais rápida no meio e mais lenta nas pontas.',
  'A plataforma do kernel não carrega o herói: ele fica por contato e atrito.',
  'Pisada em inimigo, casco e estrela não existem nas regras online desta etapa.',
  'O teto de velocidade do kernel só vale nos ticks com entrada; por isso o andar é reenviado a cada tick.',
]

/** Unidades e eixos do Jogo 2D Avançado: 16 px por unidade, y para baixo, origem no centro. */
export const GAME_2D_ADVANCED_PRESENTATION: AdapterPresentationDescriptor = Object.freeze({
  engineId: 'game-2d-advanced',
  dimension: '2d',
  unitsPerKernelUnit: GAME_2D_ADVANCED_PIXELS_PER_UNIT,
  verticalAxis: 'y-down',
  origin: 'stage-center',
})
