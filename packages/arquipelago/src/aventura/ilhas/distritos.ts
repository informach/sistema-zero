// O índice de cada lugar é público para as missões. A âncora é local à
// ilha. Deslocar a ilha muda a origem, sem mudar as poses de chegada.
type Ponto = readonly [nome: string, x: number, z: number, icone: string]
interface Vista {
  x?: number
  z?: number
  rumo?: number
  olhar?: number
  zoom?: number
  curto?: readonly [aspecto: number, zoom: number]
  inclinacao?: number
}
interface Distrito {
  id: string
  nome: string
  icone: string
  x: number
  z: number
  vista: Vista
}
const casa = { rumo: -0.38 }
const pista = { inclinacao: 0.5, zoom: 8 }
const mirante: Vista = { zoom: 9, curto: [0.75, 16], inclinacao: 0.29 }
const rumoPorto = Math.PI - 0.19
const chegadas: Record<string, Vista> = {
  '0:0': casa,
  '0:1': { x: 11, z: 30, rumo: 0.18 },
  '0:2': { z: 28, zoom: 15, inclinacao: 0.33 },
  '0:3': { zoom: 9, inclinacao: 0.5 },
  '0:4': { rumo: -0.48, zoom: 13.2, curto: [0.75, 16], inclinacao: 0.31 },
  '0:5': { rumo: rumoPorto, olhar: rumoPorto + 0.23, zoom: 13, inclinacao: 0.32 },
  '0:8': { z: -13, zoom: 14 },
  '0:9': { zoom: 25, inclinacao: 0.21 },
  '0:12': pista,
  '0:13': mirante,
  '0:14': mirante,
  '0:15': { ...mirante, rumo: 1.25, olhar: -1.6 },
  '1:0': casa,
  '1:2': { z: -35, rumo: 0.15, olhar: 0.4, inclinacao: 0.41 },
  '1:5': { z: 81, zoom: 17, inclinacao: 0.17 },
  '1:7': { x: 11, z: 31 },
  '1:8': { z: -6 },
  '1:10': { x: 70, z: 138, zoom: 10, curto: [0.8, 15], inclinacao: 0.52 },
  '1:12': pista,
  '1:13': mirante,
  '1:14': mirante,
}
export function catalogar(ilhas: readonly (readonly Ponto[])[], vistas = chegadas) {
  const registros = new Map<string, Distrito>()
  ilhas.forEach((locais, i) => {
    const nomes = new Set<string>()
    locais.forEach(([nome, x, z, icone], j) => {
      const id = i + ':' + j
      const vista = vistas[id] ?? {}
      if (
        !nome ||
        !icone ||
        nomes.has(nome) ||
        ![x, z, vista.x ?? x, vista.z ?? z].every(Number.isFinite)
      )
        throw Error('Distrito inválido ou repetido • ' + id)
      nomes.add(nome)
      registros.set(id, { id, nome, x, z, icone, vista })
    })
  })
  for (const id of Object.keys(vistas))
    if (!registros.has(id)) throw Error('Âncora sem distrito • ' + id)
  return (ilha: number, indice: number, origem: number, aspecto: number, bandeira: boolean) => {
    const local = registros.get(ilha + ':' + indice)
    if (!local) return
    const v = local.vista
    const farol = local.id === '0:8' && bandeira
    const rumo = v.rumo ?? 0
    return {
      id: local.id,
      x: v.x ?? local.x,
      z: (v.z ?? local.z) + origem,
      rumo,
      olhar: v.olhar ?? rumo + 0.22,
      zoom: farol ? 19 : v.curto && aspecto < v.curto[0] ? v.curto[1] : (v.zoom ?? 10.2),
      inclinacao: farol ? 0.13 : (v.inclinacao ?? 0.23),
    }
  }
}

export function catalogarAventura(ilhas: readonly (readonly Ponto[])[]) {
  return catalogar(ilhas, {
    ...chegadas,
    '0:17': { rumo: -Math.PI / 2, zoom: 12.6, curto: [0.75, 15], inclinacao: 0.36 },
  })
}
