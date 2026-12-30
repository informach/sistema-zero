// Histograma de 0,1 ms. Mantém percentis cumulativos mesmo com a trilha
// de replay circular. O último balde cobre intervalos de 1 segundo ou mais.
export function distribuicao() {
  const baldes = new Uint32Array(10001)
  let n = 0,
    soma = 0
  const piores: number[] = []
  function percentil(q: number) {
    if (!n) return null
    let faltam = Math.ceil(n * q)
    for (let i = 0; i < baldes.length; i++) {
      faltam -= baldes[i]!
      if (faltam <= 0) return i / 10
    }
    return null
  }
  return {
    adicionar(ms: number) {
      if (!Number.isFinite(ms) || ms <= 0) return
      n++
      soma += ms
      const i = Math.min(10000, Math.round(ms * 10))
      baldes[i] = baldes[i]! + 1
      if (piores.length < 10 || ms > piores[9]!) {
        piores.push(ms)
        piores.sort((a, b) => b - a)
        if (piores.length > 10) piores.pop()
      }
    },
    resumo() {
      return {
        n,
        media: n ? soma / n : null,
        p50: percentil(0.5),
        p95: percentil(0.95),
        p99: percentil(0.99),
        piores: [...piores],
      }
    },
  }
}

export function amostras<T>(capacidade: number) {
  if (!Number.isSafeInteger(capacidade) || capacidade < 1) throw RangeError('Capacidade inválida')
  const dados: T[] = []
  let inicio = 0
  return {
    adicionar(v: T) {
      if (dados.length < capacidade) dados.push(v)
      else {
        dados[inicio] = v
        inicio = (inicio + 1) % capacidade
      }
    },
    ultimo: () => (dados.length ? dados[(inicio + dados.length - 1) % dados.length] : undefined),
    valores: () => dados.slice(inicio).concat(dados.slice(0, inicio)),
  }
}
