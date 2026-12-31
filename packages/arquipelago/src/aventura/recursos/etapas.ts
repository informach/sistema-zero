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
  const perfil: PerfilDaMontagem = { unidades: {}, pausas: 0, maiorFatiaMs: 0, acima50: 0 }
  let inicio = agora(),
    fatia = inicio
  function concluir(etapa: Etapa, parte?: string) {
    signal.throwIfAborted()
    const fim = agora(),
      ms = fim - inicio
    tempos[etapa] = (tempos[etapa] ?? 0) + ms
    if (parte) {
      const chave = etapa + '/' + parte
      perfil.unidades[chave] ??= { vezes: 0, totalMs: 0, maximoMs: 0 }
      const dados = perfil.unidades[chave]
      dados.vezes++
      dados.totalMs += ms
      dados.maximoMs = Math.max(dados.maximoMs, ms)
    }
    inicio = fim
  }
  function encerrarFatia() {
    const ms = inicio - fatia
    perfil.maiorFatiaMs = Math.max(perfil.maiorFatiaMs, ms)
    if (ms > 50) perfil.acima50++
  }
  async function pausa() {
    encerrarFatia()
    perfil.pausas++
    await ceder()
    signal.throwIfAborted()
    inicio = fatia = agora()
  }
  return {
    perfil,
    parte(etapa: Etapa, nome: string) {
      concluir(etapa, nome)
      if (inicio - fatia >= 8) return pausa()
    },
    async avancar(etapa: Exclude<Etapa, 'finalizacao'>) {
      concluir(etapa)
      if (inicio - fatia >= 8) await pausa()
    },
    retomar() {
      inicio = fatia = agora()
    },
    finalizar() {
      concluir('finalizacao')
      encerrarFatia()
      return tempos
    },
  }
}
export interface PerfilDaMontagem {
  unidades: Record<string, { vezes: number; totalMs: number; maximoMs: number }>
  pausas: number
  maiorFatiaMs: number
  acima50: number
}
