import R from '@dimforge/rapier3d-compat'
import * as T from 'three'
import { atoresDaMissao } from '../apresentacao/capi'
import { prepararNuvens } from '../apresentacao/nuvens'
import { criarRenderizador } from '../apresentacao/renderizador'
import { retrato } from '../apresentacao/retrato'
import { bracoCamera } from '../contato'
import type * as C from '../contratos'
import { MundoDasIlhas } from '../fisica/mundo'
import type { objetosDaIlha } from '../ilhas/objetos'
import { sorteio } from '../ilhas/sementes'
import type { montarTela } from '../interface/tela'
import type { carregarAcervo } from '../recursos/acervo'
import { pincel2D, texturaDeCor } from '../recursos/canvas'
import type { ColisaoDasIlhas, TrilhaDaMissao, VistaDasIlhas } from './estado-da-cena'
import { cos, PI, sin, TAU } from './matematica'

interface Dependencias {
  registrarRecurso: import('../recursos/escopo').Escopo['registrar']
  colisao: ColisaoDasIlhas
  trilha: TrilhaDaMissao
  visao: VistaDasIlhas
  $: ReturnType<typeof montarTela>['$']
  actor: ReturnType<typeof objetosDaIlha>['actor']
  ambiente: T.HemisphereLight
  files: Parameters<typeof carregarAcervo>[0]
  fundoDaCena: T.Color
  land: C.Terreno
  limite: () => number
  mesh: ReturnType<typeof objetosDaIlha>['mesh']
  nevoa: T.FogExp2
  scene: T.Scene<T.Object3DEventMap>
  stepAnim: (o: T.Object3D, moving: boolean) => void
}
export function prepararCena({
  registrarRecurso,
  colisao,
  trilha,
  visao,
  $,
  actor,
  ambiente,
  files,
  fundoDaCena,
  land,
  limite,
  mesh,
  nevoa,
  scene,
  stepAnim,
}: Dependencias) {
  function setup() {
    visao.renderer = criarRenderizador($('#view'), limite())
    scene.background = fundoDaCena
    scene.fog = nevoa
    scene.add(ambiente)
    visao.sun = new T.DirectionalLight(0xfff4d5, 2.28)
    registrarRecurso(() => visao.sun.shadow.dispose())
    visao.sun.castShadow = true
    visao.sun.shadow.mapSize.set(1024, 1024)
    Object.assign(visao.sun.shadow.camera, {
      left: -26,
      right: 26,
      top: 26,
      bottom: -26,
      near: 0.5,
      far: 122,
    })
    visao.sun.shadow.camera.updateProjectionMatrix()
    visao.sun.shadow.normalBias = 0.034
    visao.sun.shadow.bias = -0.00026
    visao.sun.shadow.radius = 2
    scene.add(visao.sun, visao.sun.target)
    visao.sky = mesh(
      new T.SphereGeometry(362, 36, 24),
      new T.ShaderMaterial({
        side: T.BackSide,
        depthWrite: false,
        vertexShader:
          'varying vec3 w;void main(){w=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader:
          'varying vec3 w;void main(){float h=normalize(w).y;gl_FragColor=vec4(mix(vec3(.83,.958,1.),vec3(.19,.704,.994),smoothstep(-.08,.42,h)),1.);}',
      }),
      0,
      0,
      0,
    )
    visao.sky.castShadow = false
    // O teste de profundidade descarta o céu coberto pelos opacos.
    visao.sky.renderOrder = 2
    const clouds = new T.InstancedMesh(
      new T.SphereGeometry(1, 9, 7),
      new T.MeshBasicMaterial({ color: 0xfffcf4, fog: false }),
      120,
    )
    visao.sky.add(clouds)
    const mtx = new T.Object3D()
    const { between } = sorteio('ceu')
    for (let k = 0; k < 24; k++) {
      const a = (k * TAU) / 24,
        y = between(24, 84)
      for (let j = 0; j < 5; j++) {
        const s = between(5, 12)
        mtx.position.set(
          cos(a) * 235 + between(-16, 16),
          y + s * 0.34,
          sin(a) * 235 + between(-13, 13),
        )
        mtx.rotation.set(0, 0, 0)
        mtx.scale.set(s * 1.8, s * 0.85, s * 1.5)
        mtx.updateMatrix()
        clouds.setMatrixAt(k * 5 + j, mtx.matrix)
      }
    }
    const filtrarNuvens = prepararNuvens(clouds)
    // Matrizes atualizadas pelo Three antes de projetar os objetos.
    scene.onBeforeRender = (_r, _c, camera) => {
      if (visao.sky.visible) filtrarNuvens(camera)
    }
    colisao.world = new MundoDasIlhas()
    registrarRecurso(() => colisao.world.free())
    ;({ controller: colisao.controller, body: colisao.body } = colisao.world.criarAvatar())
    colisao.braco = bracoCamera(R, colisao.world, colisao.body)
    const texture = document.createElement('canvas')
    texture.width = texture.height = 128
    const pen = pincel2D(texture),
      gradient = pen.createRadialGradient(64, 64, 0, 64, 64, 64)
    gradient.addColorStop(0, '#562d12a6')
    gradient.addColorStop(0.54, '#47281866')
    gradient.addColorStop(1, '#48200200')
    pen.fillStyle = gradient
    pen.fillRect(0, 0, 128, 128)
    visao.shadow = mesh(
      new T.PlaneGeometry(1.58, 1.18),
      new T.MeshBasicMaterial({
        map: texturaDeCor(texture),
        transparent: true,
        depthWrite: false,
      }),
      0,
      0,
      0,
    )
    visao.shadow.castShadow = false
    visao.shadow.rotation.x = -PI / 2
    if (!visao.personalizado) throw Error('Avatar indisponível')
    visao.hero = visao.personalizado.grupo
    retrato(visao.renderer, visao.hero, $('#retrato'))
    scene.add(visao.hero)
    visao.capi = actor('capi', 1.67)
    const miniatura = visao.capi.clone(false)
    miniatura.rotation.y = -0.28
    const telaCapi = $('#cartaoGuia canvas')
    if (telaCapi instanceof HTMLCanvasElement) retrato(visao.renderer, miniatura, telaCapi, true)
    visao.pup = actor('dog', 0.8)
    trilha.apresentarMissao = atoresDaMissao(
      visao.capi,
      visao.pup,
      files.capi!.d[1]!,
      files.dog!.d[1]!,
      land,
      stepAnim,
    )
  }

  return { setup }
}
