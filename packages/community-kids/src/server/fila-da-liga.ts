/**
 * A janela de validação da liga começa no Members. Evita disputar a janela
 * com muitas leituras simultâneas na mesma instância do Kids. A fila só
 * guarda sinais, nunca credenciais, placares ou resultados de outro perfil.
 */
export function filaDaLiga(limite = 3, esperaMs = 3500) {
  let emCurso = 0
  const fila = new Set<() => void>()

  async function entrar() {
    if (emCurso < limite) {
      emCurso++
      return
    }
    if (fila.size >= limite * 2) throw new Error('Fila da liga cheia')
    await new Promise<void>((resolve, reject) => {
      const liberar = () => {
        clearTimeout(prazo)
        resolve()
      }
      const prazo = setTimeout(() => {
        fila.delete(liberar)
        reject(new Error('A liga demorou para responder'))
      }, esperaMs)
      fila.add(liberar)
    })
  }

  return async function executar<T>(ler: () => Promise<T>): Promise<T> {
    await entrar()
    try {
      return await ler()
    } finally {
      const proximo = fila.values().next().value
      if (proximo) {
        fila.delete(proximo)
        proximo()
      } else emCurso--
    }
  }
}
