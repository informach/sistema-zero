import * as T from 'three'
import type * as C from './contratos'
import { montarBalanco } from './parque/balanco'
import { montarBaloes } from './parque/baloes'
import { montarBarco } from './parque/barco'
import { enquadrarPasseio } from './parque/camera'
import { montarCarrossel } from './parque/carrossel'
import { montarCastelo } from './parque/castelo'
import { prepararParque } from './parque/montagem'
import { montarRoda } from './parque/roda'
import { montarToboga } from './parque/toboga'
import { montarTrampolim } from './parque/trampolim'
import { montarTrilhos } from './parque/trilhos'
import type { Brinquedo } from './passeios'
import { atracoes } from './passeios'

const V = T.Vector3
// Cada parte rígida vira uma malha. Cabines, carrinhos e rodas preservam seus próprios pivôs.
// Os ensaios de geometria consomem a mesma sequência de forma síncrona.
export function construirParque(cena: Parameters<typeof construirAtracoes>[0]) {
  const partes = construirAtracoes(cena)
  let passo = partes.next()
  while (!passo.done) passo = partes.next()
  return passo.value
}
export function* construirAtracoes({
  scene,
  solid,
  land,
  baloes,
  origem = { x: 0, z: 0, angulo: 0 },
}: {
  scene: T.Scene
  solid: C.Solido
  land: C.Terreno
  baloes: T.BufferGeometry
  origem?: C.Ponto & { angulo: number }
}) {
  const montagem = prepararParque(scene, solid, land, origem)
  const { parque, pontos, centro, aplicarOrigem } = montagem
  montarRoda(montagem)
  yield 'roda'
  montarBaloes(montagem, baloes)
  yield 'baloes'
  const cobertura = montarCarrossel(montagem)
  yield 'cavalos'
  yield* montarTrilhos(montagem)
  montarBalanco(montagem)
  yield 'trem-balanco'
  montarToboga(montagem)
  montarTrampolim(montagem)
  const lago = montarBarco(montagem)
  yield 'escada-lago'
  const { piso, castelo, tampa, joias, estante, segredo } = yield* montarCastelo(
    montagem,
    scene,
    land,
    solid,
  )
  yield* montagem.formas.unir()
  function obterApoio(id: Brinquedo) {
    const apoio = pontos[id]
    if (!apoio) throw Error('Atração sem apoio: ' + id)
    return apoio
  }
  for (const { id } of atracoes) obterApoio(id)
  function zerar() {
    cobertura.visible = true
    for (const acao of Object.values(pontos)) acao(0)
  }
  zerar()
  return {
    zerar,
    mapas: lago.mapas,
    ondular: lago.ondular,
    apontar(raio: T.Raycaster) {
      return raio.intersectObject(parque, true).find((hit) => hit.face && hit.face.normal.y > 0.52)
        ?.point
    },
    repouso(t: number, reduzir: boolean) {
      lago.navegar(0, t, reduzir, 0)
    },
    ensaiar(id: Brinquedo, f: number) {
      const [x, y, z] = obterApoio(id)(f, 0)
      return new V(x, y, z).applyQuaternion(parque.quaternion).add(parque.position).toArray()
    },
    piso,
    abrir(aberto: boolean, descoberto = false) {
      tampa.rotation.x = descoberto ? -1.9 : 0
      joias.visible = descoberto
      estante.position.x = aberto ? 99 : 102
      segredo.setEnabled(!aberto)
    },
    mostrar(user: C.Ponto, _torre: boolean, ilhaAerea = -1) {
      // A vista geral pode estar a uma ilha de distância do avatar.
      centro.set(70, 0, 18).applyQuaternion(parque.quaternion).add(parque.position)
      parque.visible =
        ilhaAerea >= 0 ? ilhaAerea === 0 : Math.hypot(user.x - centro.x, user.z - centro.z) < 184
      castelo.visible =
        ilhaAerea >= 0 ? ilhaAerea === 0 : Math.hypot(user.x - 112, user.z + 102) < 187
    },
    animar(
      id: Brinquedo,
      f: number,
      indice: number,
      hero: C.Objeto,
      cam: T.PerspectiveCamera,
      fixa: boolean,
      t: number,
      lento = false,
      giro = 0,
      altura = 0,
    ) {
      const [x, y, z, a, inclinacao = 0, orientacao] =
        id === 'barco' && t !== undefined
          ? lago.navegar(f, t, fixa, lento ? 0.68 : 1)
          : obterApoio(id)(f, indice)
      hero.position.set(x, y, z)
      if (orientacao) hero.quaternion.copy(orientacao)
      else hero.rotation.set(inclinacao, a, 0, 'YXZ')
      aplicarOrigem(hero)
      cobertura.visible = !(fixa && id === 'carrossel')
      enquadrarPasseio(id, cam, fixa, x, y, z, a, giro, altura)
      aplicarOrigem(cam)
    },
  }
}
