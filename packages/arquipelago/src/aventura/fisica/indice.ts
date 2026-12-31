// Índice auxiliar da navegação. Rapier continua responsável pela resposta de
// contato. As chaves incluem o sinal das coordenadas nas duas margens.
interface Forma {
  x: number
  z: number
  w: number
  d: number
}
const celula = (p: number) => Math.floor(p / 16)
export function indiceDeFormas<T extends Forma>() {
  const grade = new Map<number, Set<T>>()
  // Os observadores dos habitats só refazem sua consulta quando uma
  // célula vizinha ganha, perde ou desloca um obstáculo.
  let sequencia = 0
  const versoes = new Map<number, number>()
  const limites = new Map<T, readonly number[]>()
  const chave = (x: number, z: number) => x * 65536 + z
  function remover(o: T) {
    const anterior = limites.get(o)
    if (!anterior) return
    for (const k of anterior) {
      const setor = grade.get(k)
      setor?.delete(o)
      if (!setor?.size) {
        grade.delete(k)
        versoes.delete(k)
      } else versoes.set(k, ++sequencia)
    }
    limites.delete(o)
  }
  function inserir(o: T) {
    // Envoltória conservadora para as rotações e para a mesma folga de busca
    // que existia antes da divisão espacial.
    const r = o.w + o.d
    if (![o.x, o.z, r].every(Number.isFinite) || r < 0) throw Error('Volume de navegação inválido')
    remover(o)
    const setores: number[] = []
    for (let i = celula(o.x - r); i <= celula(o.x + r); i++) {
      for (let j = celula(o.z - r); j <= celula(o.z + r); j++) {
        const k = chave(i, j)
        let conjunto = grade.get(k)
        if (!conjunto) {
          conjunto = new Set()
          grade.set(k, conjunto)
        }
        conjunto.add(o)
        versoes.set(k, ++sequencia)
        setores.push(k)
      }
    }
    limites.set(o, setores)
  }
  function buscar(x: number, z: number, r: number) {
    if (![x, z, r].every(Number.isFinite) || r < 0) return []
    const formas = new Set<T>()
    for (let i = celula(x - r); i <= celula(x + r); i++) {
      for (let j = celula(z - r); j <= celula(z + r); j++) {
        const setor = grade.get(chave(i, j))
        if (setor) for (const item of setor) formas.add(item)
      }
    }
    return [...formas].filter(
      (o) => Math.abs(x - o.x) < r + o.w + o.d && Math.abs(z - o.z) < r + o.d + o.w,
    )
  }
  function observar(x: number, z: number, r: number) {
    if (![x, z, r].every(Number.isFinite) || r < 0) throw Error('Região inválida')
    const chaves: number[] = []
    for (let i = celula(x - r); i <= celula(x + r); i++)
      for (let j = celula(z - r); j <= celula(z + r); j++) chaves.push(chave(i, j))
    const anteriores: number[] = []
    let conjunto: T[] = []
    return () => {
      let mudou = false
      for (let i = 0; i < chaves.length; i++) {
        const atual = versoes.get(chaves[i]!) ?? 0
        if (anteriores[i] !== atual) {
          anteriores[i] = atual
          mudou = true
        }
      }
      if (mudou) conjunto = buscar(x, z, r)
      return conjunto
    }
  }
  return { inserir, remover, buscar, observar }
}
