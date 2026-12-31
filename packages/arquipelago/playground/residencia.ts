// Laboratório. Os pacotes publicados e seus materiais continuam residentes.
// A reserva de aproximação e a visita direta compartilham a mesma preparação.
export function residencia<T>(
  carregar: (sinal: AbortSignal, instalar: (peca: T) => void) => Promise<void>,
  liberar: (peca: T) => void,
) {
  type Estado = 'ausente' | 'carregando' | 'pronta' | 'ativa' | 'liberando'
  function preparar() {
    const ac = new AbortController()
    const pecas: T[] = []
    let estado: Estado = 'carregando',
      reservas = 0,
      visitas = 0
    function descartar() {
      if (estado === 'ausente' || estado === 'liberando') return
      estado = 'liberando'
      ac.abort()
      for (const peca of pecas.splice(0).reverse()) liberar(peca)
      estado = 'ausente'
    }
    const pronta = Promise.resolve()
      .then(async () => {
        ac.signal.throwIfAborted()
        await carregar(ac.signal, (peca) => {
          if (ac.signal.aborted) liberar(peca)
          else pecas.push(peca)
        })
        ac.signal.throwIfAborted()
        estado = 'pronta'
      })
      .catch((erro) => {
        descartar()
        throw erro
      })
    return {
      estado: () => estado,
      reservar() {
        reservas++
        let saiu = false,
          ativa = false
        return {
          pronta,
          async entrar() {
            await pronta
            if (saiu) throw Error('Visita cancelada')
            if (!ativa) visitas++
            ativa = true
            estado = 'ativa'
            return pecas as readonly T[]
          },
          sair() {
            if (saiu) return
            saiu = true
            if (ativa && --visitas === 0) estado = 'pronta'
            if (--reservas === 0) descartar()
          },
        }
      },
    }
  }
  let atual: ReturnType<typeof preparar> | undefined
  return {
    estado: () => atual?.estado() ?? 'ausente',
    reservar() {
      if (!atual || atual.estado() === 'ausente') atual = preparar()
      return atual.reservar()
    },
  }
}
