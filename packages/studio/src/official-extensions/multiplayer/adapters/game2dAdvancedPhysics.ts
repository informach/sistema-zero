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
 * O passo fixo da campanha: `startCampaign` liga `enableFixedSimulation` a 60 Hz, o mesmo passo da
 * física do kernel (`MULTIPLAYER_LIMITS_V1.physicsHz`, dois passos por tick de 30 Hz).
 */
export const CAMPAIGN_FIXED_HZ = 60

/**
 * O passo de integração de verdade do kernel: cada passo de 1/60 s do Rapier 0.36.1 (o
 * `IntegrationParameters` padrão, que o kernel não muda) roda 4 subpassos de solver, e a gravidade
 * entra em cada um. Medido no kernel qualificado: o ápice do pulo com o impulso v é
 * v²/2g − v·h/2 com h = 1/240 s (`game2dAdvancedPhysics.test.ts`).
 */
export const KERNEL_INTEGRATION_HZ = 240

/**
 * Teto de queda do motor (`TERMINAL_FALL` de `game-2d-advanced/runtime.ts`), em px/s: a campanha
 * limita só a velocidade vertical. `game2dAdvancedPhysics.test.ts` confere o número no texto do motor.
 */
export const CAMPAIGN_TERMINAL_FALL_PX = 900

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
  /** O terrestre, o com espinhos, o casco e o voador (`proEntityFromSpec`). */
  enemy: { w: 14, h: 14 },
  boss: { w: 24, h: 22 },
})

export interface KernelBodyPhysics {
  readonly gravityScale: number
  readonly moveSpeed: number
  readonly jumpSpeed: number
  readonly maxSpeed: number
}

export interface Game2dAdvancedKernelPhysics {
  /** O herói de plataforma das regras da MP-35 (corpo dinâmico do Rapier). */
  readonly hero: KernelBodyPhysics
  /**
   * O herói da aventura (`tile-platformer`, o resolvedor de peças da campanha no kernel, lote C2
   * do passo 3, e as peças da MP-35): integra como a campanha, a 60 Hz, gravidade antes de andar,
   * o pulo no passo (com buffer, coiote e corte) e o teto só da queda. Ver `campaignKernelPhysics`.
   * Correr, água, nado, escada, buffer e corte do pulo são constantes do resolvedor
   * (`tiles2d.rs`), as mesmas de `CAMPAIGN_PHYSICS` divididas por 16 (o teste confere o texto).
   */
  readonly adventureHero: KernelBodyPhysics
  /** Plataforma móvel: velocidade de pico e meio curso, em unidades. */
  readonly movingPlatform: { readonly speed: number; readonly range: number }
  /**
   * Altura do pulo da campanha, em unidades: o ápice do integrador DISCRETO da campanha a 60 Hz
   * (`campaignJumpApexPx`), que é o que a criança vê, e não a conta contínua v²/2g.
   */
  readonly jumpHeight: number
}

/**
 * O ápice do pulo parado da campanha, em px, pelo mesmo integrador de `stepCampaign`: no passo do
 * pulo a gravidade entra antes e o pulo troca a velocidade (o passo anda o pulo inteiro); nos
 * seguintes, gravidade e depois posição. O botão fica segurado (sem o corte do pulo).
 */
export function campaignJumpApexPx(physics: CampaignPhysicsValues = CAMPAIGN_PHYSICS): number {
  const dt = 1 / CAMPAIGN_FIXED_HZ
  let velocity = -physics.pulo
  let height = 0
  let apex = 0
  for (let step = 0; step < 10 * CAMPAIGN_FIXED_HZ; step++) {
    if (step > 0) velocity += physics.gravidade * dt
    height -= velocity * dt
    if (height < apex) break
    apex = height
  }
  return apex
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
  const moveSpeed = physics.andar / px
  return {
    hero: {
      gravityScale: gravity / KERNEL_GRAVITY,
      moveSpeed,
      // Os dois integradores: a campanha anda a 60 Hz e, no passo do pulo, anda o impulso inteiro
      // (altura v·t − g·t²/2 + g·t·dt/2); o kernel integra a 240 Hz com a gravidade antes de andar
      // (J·t − g·t²/2 − g·t·h/2). Com J = v + g·(dt + h)/2 as duas parábolas são a MESMA em todo
      // instante; com J = v o kernel ficaria g·t·(dt + h)/2 abaixo (4,2 px no ápice).
      jumpSpeed:
        (physics.pulo +
          (physics.gravidade * (1 / CAMPAIGN_FIXED_HZ + 1 / KERNEL_INTEGRATION_HZ)) / 2) /
        px,
      // O teto do kernel vale para o vetor inteiro; o da campanha, só para a queda. A hipotenusa
      // da queda máxima com o andar deixa os dois iguais enquanto a criança anda caindo.
      maxSpeed: Math.hypot(CAMPAIGN_TERMINAL_FALL_PX, physics.andar) / px,
    },
    adventureHero: {
      gravityScale: gravity / KERNEL_GRAVITY,
      moveSpeed,
      // O resolvedor de peças do kernel integra como a campanha (60 Hz, a gravidade antes de
      // andar) e, como ela, troca a velocidade pelo pulo DENTRO do passo, depois da gravidade
      // (buffer e coiote no passo, MP-35): o impulso é o da campanha, sem compensação.
      jumpSpeed: physics.pulo / px,
      // O teto do corpo de peças é só da queda, como o `TERMINAL_FALL` do motor.
      maxSpeed: CAMPAIGN_TERMINAL_FALL_PX / px,
    },
    movingPlatform: {
      // Na campanha x = início + sen(t·velocidade)·alcance (período 2π/velocidade). O kernel vai e
      // volta em velocidade constante: a velocidade MÉDIA do seno (2·alcance·velocidade/π)
      // mantém o mesmo período e o mesmo curso.
      speed: (2 * platform.range * platform.speed) / Math.PI / px,
      range: platform.range / px,
    },
    jumpHeight: campaignJumpApexPx(physics) / px,
  }
}

export const GAME_2D_ADVANCED_KERNEL_PHYSICS = campaignKernelPhysics()

/** O que a campanha local faz e o kernel online não reproduz (entra no relatório e nas regras). */
export const CAMPAIGN_KERNEL_DIFFERENCES: readonly string[] = [
  'A plataforma móvel do kernel vai e volta em velocidade constante (mesmo período e curso); a da campanha segue um seno, mais rápida no meio e mais lenta nas pontas.',
  'A plataforma móvel do kernel é uma caixa sólida por todos os lados e leva quem pousou nela; a da campanha só leva quem está em cima, sem barrar por baixo nem pelos lados.',
  'A entrada do kernel vale no tick em que chega (30 Hz) e a campanha lê as teclas a cada passo (60 Hz): o aperto que chega num tick vale no primeiro passo dele.',
  'Na aventura da partida não há vidas: o herói pequeno que encosta nos espinhos, cai da fase ou fica sem tempo volta ao ponto de retorno dele, com a velocidade que tinha; machucado por um inimigo, volta parado, como na campanha.',
  'Os inimigos andam nas fases da partida desde que a fase começa; na campanha, a troca de fase tem a passagem de 0,36 s em que nada anda.',
  'Com vários heróis, cada inimigo encosta neles na ordem das vagas: o primeiro que o derrota o tira da fase para os outros no mesmo passo.',
  'Espinhos, queda, tempo da fase, moedas, blocos e poder são lidos pelas regras a cada tick (30 Hz); a campanha lê a cada passo (60 Hz), então o efeito pode sair um passo depois.',
  'Os heróis da partida passam uns pelos outros (na campanha há um herói só).',
  'Cima e baixo apertados juntos: na campanha o herói para na escada e na água; na partida o eixo vertical vale zero e a gravidade age.',
]

/** Unidades e eixos do Jogo 2D Avançado: 16 px por unidade, y para baixo, origem no centro. */
export const GAME_2D_ADVANCED_PRESENTATION: AdapterPresentationDescriptor = Object.freeze({
  engineId: 'game-2d-advanced',
  dimension: '2d',
  unitsPerKernelUnit: GAME_2D_ADVANCED_PIXELS_PER_UNIT,
  verticalAxis: 'y-down',
  origin: 'stage-center',
})
