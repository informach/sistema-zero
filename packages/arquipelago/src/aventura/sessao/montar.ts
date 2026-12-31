import type { carregarLumis } from '../lumisDaPraca'
import type { carregarAcervo } from '../recursos/acervo'
import { etapasDeMontagem } from '../recursos/etapas'

type Luzes = Awaited<ReturnType<typeof carregarLumis>>
type Carga = Awaited<ReturnType<typeof carregarAcervo>>
type Diagnostico = typeof import('../inspecao')
interface Montagem {
  signal: AbortSignal
  setup(): () => Promise<void> | undefined
  terreno(i: 0 | 1): void
  parque(): void
  projetos(lumi: Luzes): void
  finalizar(
    carga: Carga,
    tempos: ReturnType<typeof etapasDeMontagem>['finalizar'],
    inicio: number,
    diagnostico?: Diagnostico,
  ): void
}
export function iniciarQuadros(
  ciclo: Pick<import('./estado-da-cena').CicloDeQuadros, 'loaded' | 'frame' | 'snapshot'>,
  tick: FrameRequestCallback,
  registrar: import('../recursos/escopo').Escopo['registrar'],
) {
  ciclo.loaded = true
  ciclo.frame = requestAnimationFrame(tick)
  registrar(() => {
    ciclo.loaded = false
    ciclo.snapshot = null
    cancelAnimationFrame(ciclo.frame)
  })
}
export function prepararMontagem(m: Montagem, criarEtapas = etapasDeMontagem) {
  async function iniciar(carga: Carga, lumi: Luzes, diagnostico?: Diagnostico) {
    const { signal } = m
    signal.throwIfAborted()
    const inicio = performance.now()
    const etapas = criarEtapas(signal)
    const esperar = m.setup()
    // Uma perda pode acontecer em qualquer cessão ao navegador, antes do primeiro quadro.
    for (const etapa of ['cena', 'faisca', 'bosque', 'parque', 'projetos'] as const) {
      await etapas.avancar(etapa)
      let bloqueio = esperar()
      while (bloqueio) {
        await bloqueio
        signal.throwIfAborted()
        bloqueio = esperar()
      }
      signal.throwIfAborted()
      switch (etapa) {
        case 'cena':
          m.terreno(0)
          break
        case 'faisca':
          m.terreno(1)
          break
        case 'bosque':
          m.parque()
          break
        case 'parque':
          m.projetos(lumi)
          break
        case 'projetos':
          m.finalizar(carga, etapas.finalizar, inicio, diagnostico)
          break
      }
    }
  }
  return { iniciar }
}
