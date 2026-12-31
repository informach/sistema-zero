import { desenho, type Plano, percurso, valor } from '../autoria'
import type { Colisor, Posicao, Solido, Terreno } from '../contratos'
import type { Pagina } from '../expedicoes'
import type { MundoDasIlhas } from './mundo'

interface Edicao {
  id: number
  d: Plano
  travessia?: string | null
  tempo: number
  rodar: boolean
}
interface Origem extends Posicao {
  id: number
  land: Terreno
  solid: Solido
  world: Pick<MundoDasIlhas, 'sincronizar'>
}
function mover(hit: Colisor, posicao: Posicao) {
  if (hit.moverPara) hit.moverPara(posicao)
  else hit.setTranslation(posicao)
}
const pecas = ['p0', 'p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'obstaculo', 'vento']
const ajustes = ['nivelA', 'nivelB', 'passoA', 'passoB']
// A maior combinação cabe num inteiro exato. Reposicionar somente ao editar.
export function codigoDaPista(d: Plano) {
  let codigo = 0
  for (const k of pecas) codigo = codigo * 5 + valor(d, k)
  for (const k of ajustes) codigo = codigo * 81 + valor(d, k)
  return codigo
}
function criarPista({ id, land, x, y, z, solid, world }: Origem) {
  const apoios = Array.from({ length: 7 }, () => solid(x, z, 3.5, 2.7, 0, false, y, 0.26))
  let anterior: number | undefined
  return (d: Plano) => {
    const codigo = codigoDaPista(d)
    if (codigo === anterior) return
    percurso(id, d).forEach(({ x, z, h }, i) => {
      mover(apoios[i]!, { x, y: land(x, z) + h - 0.13, z })
    })
    world.sincronizar()
    anterior = codigo
  }
}
export function alturaDoElevador(topo: number, f: number, duracao: number) {
  return Math.min(topo, 0.2 + ((topo + 0.2) * f) / duracao)
}
function criarPassarela({ x, y, z, solid, world }: Origem) {
  const apoios = Array.from({ length: 5 }, (_, i) =>
    solid(x, z, i < 2 ? 3.4 : 1.5, i < 2 ? 3.4 : 2, 0, false, y, 0.26),
  )
  let inicioAnterior: number | undefined,
    fimAnterior: number | undefined,
    topoAnterior: number | undefined,
    tabuasAnteriores: number | undefined
  return (d: Plano, a: Edicao | null, reduzir: boolean) => {
    const topo = 1.1 + valor(d, 'altura') * 1.82
    const f =
      a?.travessia === 'copa' ? (!a.rodar ? 0 : reduzir ? 1 : Math.min(1, a.tempo / 7)) : null
    const inicio = f === null ? topo : alturaDoElevador(topo, f, 0.28)
    const fim = f === null ? topo : alturaDoElevador(topo, 1 - f, 0.24)
    const tabuas = valor(d, 'tabuas')
    if (
      inicio === inicioAnterior &&
      fim === fimAnterior &&
      topo === topoAnterior &&
      tabuas === tabuasAnteriores
    )
      return
    for (const [i, hit] of apoios.entries()) {
      const ativo = i < 2 || !!(tabuas & (1 << (i - 2)))
      if (hit.isEnabled() !== ativo) hit.setEnabled(ativo)
      mover(hit, {
        x: x + (i === 0 ? -4 : i === 1 ? 4 : (i - 3) * 1.55),
        y: y + (i === 0 ? inicio : i === 1 ? fim : topo) + 0.07,
        z,
      })
    }
    world.sincronizar()
    inicioAnterior = inicio
    fimAnterior = fim
    topoAnterior = topo
    tabuasAnteriores = tabuas
  }
}
// Uma configuração publicada e uma edição transitória por instalação.
// A saída restaura o piso publicado mesmo sem um próximo quadro visível.
export function criarPiso(origem: Origem) {
  const { id } = origem
  if (id !== 4 && id !== 21 && id !== 5 && id !== 13) throw RangeError('Projeto sem piso móvel')
  const aplicar = id === 4 || id === 21 ? criarPista(origem) : criarPassarela(origem)
  let ultima: Pagina | undefined,
    editando = false,
    pronto = false
  return (pagina: Pagina | undefined, edicao: Edicao | null, reduzir: boolean) => {
    const ativa = edicao?.id === id ? edicao : null
    if (!ativa && !editando && pronto && ultima === pagina) return
    const d = ativa?.d ?? desenho(id, 'construtor', pagina?.atual, pagina?.desenhos?.atual)
    aplicar(d, ativa, reduzir)
    editando = !!ativa
    ultima = pagina
    pronto = true
  }
}
