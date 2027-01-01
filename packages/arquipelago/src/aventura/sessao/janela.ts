import type * as T from 'three'
import type { montarTela } from '../interface/tela'

import type { VistaDasIlhas } from './estado-da-cena'
import { max } from './matematica'

interface Dependencias {
  visao: VistaDasIlhas
  $: ReturnType<typeof montarTela>['$']
  cam: T.PerspectiveCamera
  container: HTMLElement
}
export function prepararJanela({ visao, $, cam, container }: Dependencias) {
  function resize() {
    const w = max(1, container.clientWidth),
      h = max(1, container.clientHeight)
    visao.alturaDaCena = h
    visao.renderer.setSize(w, h, false)
    cam.aspect = w / h
    cam.updateProjectionMatrix()
    visao.camDirty = true
    container.style.setProperty('--dh', $('#dial').offsetHeight + 'px')
  }

  return { resize }
}
