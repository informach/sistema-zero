/**
 * O cenário do Molda no kernel qualificado (MP-36, 28/12/2026): o chão do kernel é o chão em que o
 * jogo individual anda.
 *
 * TOLERÂNCIA DECIDIDA ANTES DE MEDIR: 1 cm, a mesma do chão do Mundo 3D no lote D
 * (`world3dTerrainParity.test.ts`). Ela não é alargada depois da medida.
 *
 * O lado individual é a cena aberta como o Jogo 3D a abre (`carregarCena3DDoProjeto`, com a carga
 * por regiões dos motores do Estúdio): os triângulos do `MundoDoTeste` dela (`colisoes`), o mesmo
 * objeto do `apoio` e do `resolve` do jogo, e do relevo em campo. O lado do kernel são as regras com
 * o cenário (`withMoldaSceneCollision`), as malhas e as placas que a partida recebe. A sonda é uma
 * esfera de 3 cm solta 1 cm acima do chão individual; do tick 4 ao 8 o centro dela é comparado com a
 * altura em que a mesma esfera encosta, por cima, nos triângulos da cena individual naquele (x, z).
 */
import { describe, expect, test } from 'bun:test'
import { criarTransporteDeEnsaio } from '../../../testing/scene3dTransportFixture'
import { carregarCena3DDoProjeto } from '../../../three/scene3d'
import { readMoldaSceneCollision } from '../moldaSceneReader'
import { measureMoldaSceneParity } from './__fixtures__/moldaSceneProbes'

const TOLERANCE = 0.01

/** Abre a cena como o Jogo 3D a abre e mede a colisão do kernel contra ela. */
async function measureScene(name: string, options: Parameters<typeof criarTransporteDeEnsaio>[0]) {
  const fonte = await criarTransporteDeEnsaio(options)
  const signal = new AbortController().signal
  const solo = await carregarCena3DDoProjeto(fonte.assetId, fonte.assets, signal, { carga: 'tudo' })
  try {
    const read = await readMoldaSceneCollision(fonte.assets, fonte.assetId, signal)
    if (!read.ok) throw new Error(read.issue.message)
    const row = await measureMoldaSceneParity(name, solo.colisoes, read.collision, read.name, {
      ...(options?.origem ? { origem: options.origem } : {}),
      ...(options?.colunas ? { colunas: options.colunas } : {}),
      ...(options?.passo ? { passo: options.passo } : {}),
    })
    expect(row.sondas).toBe(row.sondasPedidas)
    expect(row.sondasPedidas).toBeGreaterThan(30)
    return row
  } finally {
    solo.descartar()
  }
}

describe('o chão do kernel é o chão do cenário do Molda no jogo individual (1 cm)', () => {
  test('cenário com colinas no terreno de sempre (malha) e uma rampa', async () => {
    const row = await measureScene('colinas-malha', { comRelevo: true, comRampa: true })
    expect(row.malhas).toBeGreaterThan(0)
    expect(row.maxDiferencaM).toBeLessThanOrEqual(TOLERANCE)
  }, 120_000)

  test('relevo em campo (mundos grandes): placas de heightfield', async () => {
    const row = await measureScene('colinas-campo', { comRelevo: true, relevoEmCampo: true })
    expect(row.placas).toBeGreaterThan(0)
    expect(row.maxDiferencaM).toBeLessThanOrEqual(TOLERANCE)
  }, 120_000)

  test('relevo em campo com buraco: a placa do buraco vai como malha, sem chão no buraco', async () => {
    const row = await measureScene('campo-com-buraco', {
      comRelevo: true,
      relevoEmCampo: true,
      comBuraco: true,
    })
    expect(row.malhas).toBeGreaterThan(0)
    expect(row.maxDiferencaM).toBeLessThanOrEqual(TOLERANCE)
  }, 120_000)
})
