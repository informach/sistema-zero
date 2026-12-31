// A ordem das ilhas determina IDs de colisores e a sequência do replay.
// Dividir a tarefa principal sem liberar o jogador sobre uma região incompleta.
export type Etapa = 'cena' | 'faisca' | 'bosque' | 'parque' | 'projetos' | 'finalizacao'
function devolverControle() {
  const agendador = (globalThis as typeof globalThis & { scheduler?: { yield(): Promise<void> } })
    .scheduler
  return agendador?.yield?.() ?? new Promise<void>((resolve) => setTimeout(resolve, 0))
}

export function etapasDeMontagem(
  signal: AbortSignal,
  agora = () => performance.now(),
  ceder = devolverControle,
) {
  const tempos: Partial<Record<Etapa, number>> = {}
  let inicio = agora(),
    fatia = inicio
  function concluir(etapa: Etapa) {
    signal.throwIfAborted()
    const fim = agora()
    tempos[etapa] = fim - inicio
    inicio = fim
  }
  return {
    async avancar(etapa: Exclude<Etapa, 'finalizacao'>) {
      concluir(etapa)
      if (inicio - fatia >= 8) {
        await ceder()
        signal.throwIfAborted()
        inicio = fatia = agora()
      }
    },
    finalizar() {
      concluir('finalizacao')
      return tempos
    },
  }
}
