/**
 * O cenário do Molda no Jogo 3D Avançado com o kernel qualificado (MP-37, 28/12/2026): o chão do
 * kernel é o chão em que o Avançado individual anda.
 *
 * TOLERÂNCIA DECIDIDA ANTES DE MEDIR: 1 cm, a mesma do Jogo 3D na MP-36 (`moldaSceneParity.test.ts`)
 * e do chão do Mundo 3D no lote D. Ela não é alargada depois da medida.
 *
 * O lado individual é o runtime REAL do Avançado (o completo, o da criança que usa `loadScene`), com
 * o módulo das cenas instalado como no documento do jogo: a criança pede o cenário na receita, o
 * motor o instala na cena dele, e a medida usa a colisão desse cenário instalado (`colisoes`, o mesmo
 * `MundoDoTeste` do `fisica.apoio` e do `fisica.resolve` com que o Avançado põe os pés no chão e
 * resolve as paredes). O lado do kernel são as regras com o cenário lido pelo leitor da partida. As
 * sondas são as da MP-36 (`__fixtures__/moldaSceneProbes.ts`).
 */
import { describe, expect, test } from 'bun:test'
import { resolverInicioDaCena } from '@sistemazero/molda-cenarios-motor/runtime'
import { criarTransporteDeEnsaio } from '../../../testing/scene3dTransportFixture'
import { carregarCena3DDoProjeto } from '../../../three/scene3d'
import { criarInstaladorDeCenas3D } from '../../../three/scene3dCanvas'
import { makeFakeThree, runtimeBody } from '../../game-3d-advanced/__tests__/kitHarness'
import { readMoldaSceneCollision } from '../moldaSceneReader'
import { measureMoldaSceneParity } from './__fixtures__/moldaSceneProbes'

const TOLERANCE = 0.01

interface AdvancedApi {
  setup(config: Record<string, unknown>): void
  setEffects(config: Record<string, unknown>): void
  defineMold(name: string, stats: Record<string, unknown>, build: () => void): void
  part(spec: Record<string, unknown>): void
  runProject(factory: () => void): void
  loadScene(id: string): Promise<boolean>
  start(): void
  setState(state: string): void
  disposeAll(): void
}

/** Abre o cenário no Avançado individual, como a criança o pede, e mede o kernel contra ele. */
async function measureScene(name: string, options: Parameters<typeof criarTransporteDeEnsaio>[0]) {
  const fonte = await criarTransporteDeEnsaio(options)
  const carregar = (
      id: string,
      sinal: AbortSignal,
      ajustes?: Parameters<typeof carregarCena3DDoProjeto>[3],
    ) => carregarCena3DDoProjeto(id, fonte.assets, sinal, ajustes),
    instalador = criarInstaladorDeCenas3D(carregar),
    anterior = Object.getOwnPropertyDescriptor(window, 'SZScene3D')
  Object.defineProperty(window, 'SZScene3D', {
    value: {
      carregar,
      instalar: instalador.instalar,
      instalado: instalador.instalado,
      inicio: resolverInicioDaCena,
    },
    configurable: true,
  })
  const { THREE, renderers } = makeFakeThree()
  new Function('THREE', 'window', runtimeBody)(THREE, window)
  const api = (window as unknown as { SZGameKit3D: AdvancedApi }).SZGameKit3D
  try {
    const pedido: { carga?: Promise<boolean> } = {}
    api.setup({ width: 640, height: 360, world: 80 })
    api.setEffects({ bloom: false, vignette: false })
    api.runProject(() => {
      api.defineMold('heroi', { health: 3, speed: 4 }, () => {
        api.part({ shape: 'box', color: '#3355cc', w: 0.5, h: 1, d: 0.5, x: 0, y: 0.5, z: 0 })
      })
      pedido.carga = api.loadScene(fonte.assetId)
    })
    api.start()
    expect(await pedido.carga).toBe(true)
    // Um quadro do jogo: o renderer desenha a cena em que o cenário foi instalado.
    for (let i = 0; i < 60 && !renderers[0]?.loop; i++)
      await new Promise((resolve) => setTimeout(resolve, 5))
    renderers[0]?.loop?.(1000 / 60)
    const scene = renderers[0]?.scene
    const solo = scene ? instalador.instalado(scene) : null
    if (!solo) throw new Error('O Avançado não instalou o cenário na cena dele.')
    expect(solo.fisica.active()).toBe(true)
    const signal = new AbortController().signal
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
    api.disposeAll()
    instalador.descartar()
    if (anterior) Object.defineProperty(window, 'SZScene3D', anterior)
    else Reflect.deleteProperty(window, 'SZScene3D')
  }
}

describe('o chão do kernel é o chão do cenário do Molda no Jogo 3D Avançado individual (1 cm)', () => {
  test('cenário com colinas no terreno de sempre (malha) e uma rampa', async () => {
    const row = await measureScene('avancado-colinas-malha', { comRelevo: true, comRampa: true })
    expect(row.malhas).toBeGreaterThan(0)
    expect(row.maxDiferencaM).toBeLessThanOrEqual(TOLERANCE)
  }, 120_000)

  test('relevo em campo (mundos grandes): placas de heightfield', async () => {
    const row = await measureScene('avancado-colinas-campo', {
      comRelevo: true,
      relevoEmCampo: true,
    })
    expect(row.placas).toBeGreaterThan(0)
    expect(row.maxDiferencaM).toBeLessThanOrEqual(TOLERANCE)
  }, 120_000)

  test('relevo em campo com buraco: a placa do buraco vai como malha, sem chão no buraco', async () => {
    const row = await measureScene('avancado-campo-com-buraco', {
      comRelevo: true,
      relevoEmCampo: true,
      comBuraco: true,
    })
    expect(row.malhas).toBeGreaterThan(0)
    expect(row.maxDiferencaM).toBeLessThanOrEqual(TOLERANCE)
  }, 120_000)
})
