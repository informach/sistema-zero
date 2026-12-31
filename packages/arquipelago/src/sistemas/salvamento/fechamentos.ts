// A trava do navegador protege abas diferentes. Esta barreira só coordena
// a desmontagem síncrona e a reentrada no mesmo cliente.
export function fechamentosPorPerfil() {
  const pendentes = new Map<string, Promise<void>>()
  return {
    registrar(perfil: string, fim: Promise<void>, relatar: (e: unknown) => void) {
      const anterior = pendentes.get(perfil)
      const atual = Promise.allSettled([anterior, fim.catch(relatar)]).then(() => {
        if (pendentes.get(perfil) === atual) pendentes.delete(perfil)
      })
      pendentes.set(perfil, atual)
    },
    async aguardar(perfil: string) {
      while (pendentes.has(perfil)) await pendentes.get(perfil)
    },
  }
}
