import type { ServicoDoJogo } from '@sistemazero/arquipelago-contracts'

// Um adaptador antigo pode ignorar o sinal. Neste caso o diário mantém
// a identidade do pedido e a próxima abertura confere o que chegou.
export function transporteDaFila(servico: ServicoDoJogo) {
  let ativa: AbortController | undefined
  let encerrado = false
  async function buscar(caminho: string, metodo: 'GET' | 'PUT' | 'POST' = 'GET', corpo?: unknown) {
    if (encerrado) throw Error('Esta sessão já foi encerrada.')
    if (ativa) throw Error('Há uma chamada pendente na fila de salvamento.')
    const controle = new AbortController()
    ativa = controle
    const sinal = controle.signal
    const prazo = setTimeout(() => controle.abort(), 15000)
    let recusar!: (motivo: unknown) => void
    const cancelamento = new Promise<never>((_, reject) => {
      recusar = reject
    })
    const cancelar = () => recusar(sinal.reason)
    sinal.addEventListener('abort', cancelar, { once: true })
    try {
      const resposta = await Promise.race([
        servico.buscar(caminho, { metodo, corpo, sinal }),
        cancelamento,
      ])
      sinal.throwIfAborted()
      return resposta
    } finally {
      sinal.removeEventListener('abort', cancelar)
      clearTimeout(prazo)
      ativa = undefined
    }
  }
  return {
    buscar,
    encerrar() {
      encerrado = true
      ativa?.abort()
    },
  }
}
