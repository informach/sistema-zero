import { nivel } from '../aguas'
import type * as C from '../contratos'
import { camada, grupo as grupos } from '../fisica/camadas'
import { navegacao } from '../fisica/navegacao'
import { centroDoLote, geografiaAtiva, origemZ, setorEm } from '../ilhas/catalogo'
import type { Patamar } from '../ilhas/montagem'
import { relevoDasIlhas } from '../ilhas/relevo'
import * as A from '../motor'
import type { ColisaoDasIlhas, VistaDasIlhas } from './estado-da-cena'
import { abs, cos, mix, sin } from './matematica'
export function definirEspaco(
  user: C.Jogador,
  visao: Pick<VistaDasIlhas, 'aguas'>,
  colisao: Pick<ColisaoDasIlhas, 'world' | 'solids' | 'homeSolids'>,
  aberta: () => boolean,
  ajustar?: (x: number, z: number, h: number) => number,
) {
  const flats: Patamar[] = []
  const bridge = A.conexaoDaIlha('bosque'),
    bz = bridge.origem.z,
    ez = bridge.destino.z,
    geo = geografiaAtiva
  const island = (z = user.z) => setorEm(z),
    offset = origemZ,
    lotX = -11,
    lotZ = centroDoLote
  function terrain(x: number, z: number) {
    if (z < bz && z > ez && abs(x) < 2.61 && aberta())
      return mix(bridge.origem.y, bridge.destino.y, (bz - z) / bridge.comprimento) + 0.09
    return land(x, z)
  }
  const original = relevoDasIlhas(flats, geo, island, offset)
  const land = ajustar ? (x: number, z: number) => ajustar(x, z, original(x, z)) : original
  function onDeck(x: number, z: number) {
    return aberta() && z < bz && z > ez && abs(x) <= 2.17
  }
  function dry(x: number, z: number) {
    if (z < bz && z > ez && abs(x) < 2.61 && aberta()) return onDeck(x, z)
    return land(x, z) > nivel(x, z) + 0.16
  }

  const navegante = navegacao({
    agua: () => visao.aguas,
    land,
    dry,
    mix,
  })
  function solid(
    x: number,
    z: number,
    w: number,
    d: number,
    ang = 0,
    home = false,
    base = land(x, z),
    height = 6,
    circular = false,
  ) {
    const hit: C.Colisor = colisao.world.criarObstaculo(
      x,
      z,
      w,
      d,
      ang,
      home,
      base,
      height,
      circular,
    )
    const dados = { x, z, w, d, ang, c: cos(ang), s: sin(ang), hit, base, height, circular }
    hit.funcao = home ? 'morada' : 'sólido'
    hit.moverPara = (pos) => {
      navegante.mover(dados, pos.x, pos.z)
      dados.base = pos.y - height / 2 + A.RECUO_OBSTACULO
      hit.funcao = 'apoio'
      hit.setTranslation(pos)
      hit.setCollisionGroups(grupos(camada.apoio))
    }
    ;(home ? colisao.homeSolids : colisao.solids).push(dados)
    if (!home) navegante.inserir(dados)
    return hit
  }

  return {
    flats,
    bridge,
    bz,
    ez,
    geo,
    island,
    offset,
    lotX,
    lotZ,
    terrain,
    land,
    onDeck,
    dry,
    navegante,
    solid,
  }
}
