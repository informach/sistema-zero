import * as T from 'three'
import type { criarEditor } from '../construcao/editor'
import type { montarTela } from '../interface/tela'
import type { VistaDasIlhas } from './estado-da-cena'
import type { ComandosDaTela } from './estado-do-jogador'

type Cena = Parameters<typeof criarEditor>[0]['cena']
export function conectarEditor(
  scene: Cena['scene'],
  cube: Cena['cube'],
  cam: T.Camera,
  $: ReturnType<typeof montarTela>['$'],
  visao: Pick<VistaDasIlhas, 'hero' | 'shadow' | 'camDirty' | 'renderer'>,
  comandos: Pick<ComandosDaTela, 'cancelarPonteiro'>,
) {
  const caster = new T.Raycaster()
  const cursor = new T.Vector2()
  function ray(e: PointerEvent, c: T.Camera = cam) {
    const r = $('#view').getBoundingClientRect()
    caster.setFromCamera(
      cursor.set(
        (2 * (e.clientX - r.left)) / r.width - 1,
        1 - (2 * (e.clientY - r.top)) / r.height,
      ),
      c,
    )
  }

  const cena: Cena = {
    scene,
    cube,
    ray,
    caster,
    visivel: (ativo) => {
      visao.hero.visible = visao.shadow.visible = ativo
    },
    invalidar: () => {
      visao.camDirty = true
    },
    soltar: () => {
      comandos.cancelarPonteiro?.()
    },
    tamanho: () => visao.renderer.domElement,
  }
  return { ray, caster, cena }
}
