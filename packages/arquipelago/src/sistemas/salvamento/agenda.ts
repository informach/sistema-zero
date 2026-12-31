export function agendaDeEnvio(
  enviar: () => void,
  intervalo = 20_000,
  agendar: (fn: () => void, ms: number) => unknown = (fn, ms) => setTimeout(fn, ms),
  cancelar: (id: unknown) => void = (id) => clearTimeout(id as ReturnType<typeof setTimeout>),
) {
  let atual: { id?: unknown } | undefined
  return {
    armar() {
      if (atual) return
      const tarefa: { id?: unknown } = {}
      atual = tarefa
      tarefa.id = agendar(() => {
        if (atual !== tarefa) return
        atual = undefined
        enviar()
      }, intervalo)
    },
    cancelar() {
      const tarefa = atual
      atual = undefined
      if (tarefa) cancelar(tarefa.id)
    },
  }
}
