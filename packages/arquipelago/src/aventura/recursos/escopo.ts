// Os ouvintes e as transferências param antes de devolver a cena ao host.
// Uma falha de descarte não pode impedir a liberação dos demais recursos.
export function abrirEscopo(origem: AbortSignal) {
  const controle = new AbortController()
  const liberar: Array<() => void> = []
  function encerrar(motivo?: unknown) {
    if (controle.signal.aborted) return
    origem.removeEventListener('abort', cancelar)
    controle.abort(motivo)
    while (liberar.length) {
      try {
        liberar.pop()!()
      } catch (erro) {
        console.error('Falha ao liberar recurso das ilhas', erro)
      }
    }
  }
  function cancelar() {
    encerrar(origem.reason)
  }
  function registrar(soltar: () => void) {
    if (controle.signal.aborted) soltar()
    else liberar.push(soltar)
  }
  if (origem.aborted) cancelar()
  else origem.addEventListener('abort', cancelar, { once: true })
  return { signal: controle.signal, registrar, encerrar }
}
export type Escopo = ReturnType<typeof abrirEscopo>
