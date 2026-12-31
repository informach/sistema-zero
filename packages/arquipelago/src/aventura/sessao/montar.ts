import type { carregarLumis } from '../lumisDaPraca'
import type { carregarAcervo } from '../recursos/acervo'
import { type Etapa, etapasDeMontagem, type PerfilDaMontagem } from '../recursos/etapas'

type Luzes = Awaited<ReturnType<typeof carregarLumis>>
type Carga = Awaited<ReturnType<typeof carregarAcervo>>
type Diagnostico = typeof import('../inspecao')
type Partes = Iterable<string> | void
interface Montagem {
  signal: AbortSignal
  setup(): () => Promise<void> | undefined
  terreno(i: 0 | 1): Partes
  parque(): Partes
  lotes?(): Partes
  projetos(lumi: Luzes): void
  finalizar(
    carga: Carga,
    tempos: ReturnType<typeof etapasDeMontagem>['finalizar'],
    inicio: number,
    diagnostico: Diagnostico | undefined,
    fatias: PerfilDaMontagem,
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
    // O contexto pode cair em qualquer cessão, inclusive dentro de uma ilha.
    async function confirmar(pausa: Promise<void>) {
      await pausa
      signal.throwIfAborted()
      let bloqueio = esperar()
      while (bloqueio) {
        await bloqueio
        signal.throwIfAborted()
        etapas.retomar()
        bloqueio = esperar()
      }
    }
    async function montar(etapa: Etapa, partes: Partes) {
      if (!partes) return
      for (const parte of partes) {
        const pausa = etapas.parte(etapa, parte)
        if (pausa) await confirmar(pausa)
        signal.throwIfAborted()
      }
    }
    await confirmar(etapas.avancar('cena'))
    await montar('faisca', m.terreno(0))
    await confirmar(etapas.avancar('faisca'))
    await montar('bosque', m.terreno(1))
    await confirmar(etapas.avancar('bosque'))
    await montar('parque', m.parque())
    await confirmar(etapas.avancar('parque'))
    m.projetos(lumi)
    await confirmar(etapas.avancar('projetos'))
    await montar('finalizacao', m.lotes?.())
    signal.throwIfAborted()
    m.finalizar(carga, etapas.finalizar, inicio, diagnostico, etapas.perfil)
  }
  return { iniciar }
}
