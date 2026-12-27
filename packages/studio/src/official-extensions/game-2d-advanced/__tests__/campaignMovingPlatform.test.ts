/**
 * A plataforma móvel da campanha (`proStepCampaignEntity`, `runtime/campaign.ts`) com o herói em
 * cima, quadro a quadro.
 *
 * O defeito (visto pelos lotes de física do Multiplayer, recibo do lote C2 de 26/12/2026): o herói
 * pousava, o pé afundava um pouco a cada passo e, cerca de 1 s depois do pouso, ele caía através
 * da plataforma. A carona zerava a velocidade e marcava "no chão", mas nunca punha o pé no topo:
 * a gravidade de cada passo (g·dt² = 520/3600 ≈ 0,14 px) se acumulava até o pé sair da faixa em
 * que a plataforma reconhece quem está em cima (4 px), e a partir daí ninguém o segurava.
 *
 * ⚠️ A fase é sintética e a plataforma fica sobre o VAZIO (como a do catálogo no defeito medido):
 * se o herói cair, ele sai da fase, e o teste aponta o MOTOR, não a planta.
 */

import { afterEach, describe, expect, it } from 'bun:test'
import { CAMPAIGN_PHYSICS } from '../campaignPhysics'
import { type CampaignRun, faseDeTeste, playCampaign } from './campaignHarness'

let corrida: CampaignRun | null = null
afterEach(() => {
  corrida?.dispose()
  corrida = null
  document.body.innerHTML = ''
})

/** 40 × 12, chão só nas seis primeiras colunas da última linha; o resto é vazio. */
function faseSobreOVazio(): string[] {
  const linhas: string[] = []
  for (let r = 0; r < 12; r += 1)
    linhas.push(Array.from({ length: 40 }, (_, c) => (r === 11 && c < 6 ? '#' : '.')).join(''))
  return linhas
}

/** Os valores de fábrica do catálogo (`speed` 1, `range` 64): a plataforma que a criança solta. */
async function heroiEmCimaDaPlataforma(): Promise<CampaignRun> {
  return playCampaign({
    build: (api) => {
      api.defineCampaign({ id: 'teste-plataforma', version: 1, firstStage: '1-1' })
      api.defineCampaignStage(
        faseDeTeste(faseSobreOVazio(), [
          // O herói (15 px de altura) nasce com o pé 1 px acima do topo da plataforma (linha 6).
          { kind: 'hero', id: 'inicio', x: 20, y: 5 },
          { kind: 'movingPlatform', id: 'tabua', x: 20, y: 6, props: { speed: 1, range: 64 } },
        ]),
      )
      api.startCampaign('1-1')
    },
  })
}

interface Quadro {
  passo: number
  pe: number
  topo: number
  /** O herói em relação à plataforma: a carona tem de mantê-lo onde ele pousou. */
  relativo: number
  noChao: boolean
}

describe('plataforma móvel da campanha', () => {
  it('⭐⭐ o herói fica em pé em cima da plataforma enquanto ela anda (4 s, quadro a quadro)', async () => {
    corrida = await heroiEmCimaDaPlataforma()
    const r = corrida
    const vidas = r.lives()
    // O primeiro passo é o pouso: o pé estava 1 px acima e a gravidade o leva ao topo.
    r.run(1)
    const pouso = r.snap().hero
    const tabua = r.entity('tabua')
    if (!pouso) throw new Error('a campanha não tem herói')
    const desvio = pouso.x - tabua.x
    const quadros: Quadro[] = []
    let menorX = tabua.x
    let maiorX = tabua.x
    for (let passo = 1; passo <= 240; passo += 1) {
      r.run(1)
      const heroi = r.snap().hero
      const plataforma = r.entity('tabua')
      if (!heroi) throw new Error('a campanha não tem herói')
      menorX = Math.min(menorX, plataforma.x)
      maiorX = Math.max(maiorX, plataforma.x)
      quadros.push({
        passo,
        pe: heroi.y + heroi.h,
        topo: plataforma.y,
        relativo: heroi.x - plataforma.x,
        noChao: heroi.onGround,
      })
    }
    // A plataforma ANDOU de verdade (sem isto o teste passaria com ela parada).
    expect(maiorX - menorX).toBeGreaterThan(100)
    // Em TODO quadro: o pé no topo, o herói no lugar em que pousou e no chão.
    const primeiroErrado =
      quadros.find(
        (q) => Math.abs(q.pe - q.topo) > 1e-9 || Math.abs(q.relativo - desvio) > 1e-9 || !q.noChao,
      ) ?? null
    expect(primeiroErrado).toBeNull()
    expect(r.lives()).toBe(vidas)
  })

  it('⭐ depois de 2 s em cima, o pulo sai da plataforma', async () => {
    corrida = await heroiEmCimaDaPlataforma()
    const r = corrida
    r.run(121)
    const antes = r.snap().hero
    if (!antes) throw new Error('a campanha não tem herói')
    expect(antes.onGround).toBe(true)
    expect(antes.y + antes.h).toBe(r.entity('tabua').y)
    r.hold('pular')
    r.run(1)
    const depois = r.snap().hero
    r.release('pular')
    if (!depois) throw new Error('a campanha não tem herói')
    expect(depois.vy).toBeLessThan(0)
    expect(depois.y).toBeLessThan(antes.y)
    // O pulo é o da campanha: a velocidade do passo do pulo é o impulso inteiro.
    expect(depois.vy).toBe(-CAMPAIGN_PHYSICS.pulo)
  })
})
