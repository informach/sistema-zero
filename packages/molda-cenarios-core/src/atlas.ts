type Ponto = { x: number; z: number }
export type Territorio = {
  id: string
  nome: string
  centro: Ponto
  indice: number
  ensaio?: boolean
}
export type Destino = Ponto & { id: string; ilha: number; nome: string }
export type Ligacao = { origem: string; destino: string; meio: 'trilha' | 'ponte' | 'barco' }
export function atlasDeViagens(territorios: Territorio[], areas: Destino[], ligacoes: Ligacao[]) {
  const indices = new Map(territorios.map((t) => [t.indice, t]))
  const destinos = new Map(areas.map((a) => [a.id, a]))
  if (
    !territorios.length ||
    indices.size !== territorios.length ||
    new Set(territorios.map((t) => t.id)).size !== territorios.length ||
    destinos.size !== areas.length
  )
    throw Error('Identificador de ilha ou área repetido.')
  function ilha(i: number) {
    const t = indices.get(i)
    if (!t) throw Error('Ilha inexistente.')
    return t
  }
  function buscar(id: string) {
    const a = destinos.get(id)
    if (!a) throw Error('Destino inexistente.')
    return a
  }
  function transformar(i: number, p: Ponto, sinal: number) {
    const c = ilha(i).centro
    return { x: p.x + c.x * sinal, z: p.z + c.z * sinal }
  }
  const vizinhos = new Map<string, { area: Destino; meio: Ligacao['meio'] }[]>()
  for (const a of areas) {
    ilha(a.ilha)
    if (!Number.isFinite(a.x) || !Number.isFinite(a.z)) throw Error('Chegada inválida.')
    vizinhos.set(a.id, [])
  }
  for (const { origem, destino, meio } of ligacoes) {
    const a = buscar(origem),
      b = buscar(destino)
    if (
      a === b ||
      vizinhos.get(origem)!.some((v) => v.area === b) ||
      (meio === 'trilha') !== (a.ilha === b.ilha)
    )
      throw Error('Ligação inválida.')
    vizinhos.get(origem)!.push({ area: b, meio })
    vizinhos.get(destino)!.push({ area: a, meio })
  }
  function rota(de: string, ate: string) {
    const fila = [[buscar(de)]],
      vistos = new Set([de])
    buscar(ate)
    for (const caminho of fila) {
      const atual = caminho.at(-1)!
      if (atual.id === ate) return caminho
      for (const { area } of vizinhos.get(atual.id)!) {
        if (vistos.has(area.id)) continue
        vistos.add(area.id)
        fila.push([...caminho, area])
      }
    }
    throw Error('Área sem caminho de retorno.')
  }
  return {
    ilha,
    buscar,
    rota,
    saidas: (id: string) => vizinhos.get(buscar(id).id)!,
    local: (i: number, p: Ponto) => transformar(i, p, -1),
    mundo: (i: number, p: Ponto) => transformar(i, p, 1),
  }
}
