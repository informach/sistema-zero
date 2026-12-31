import type { Scene } from 'three'
import { criarRenderizador, observarContexto } from '../apresentacao/renderizador'
import type { carregarAcervo } from '../recursos/acervo'
import { liberarCena } from '../recursosDaCena'
import type { CicloDeQuadros, VistaDasIlhas } from './estado-da-cena'

export function protegerCanvas({
  visao,
  ciclo,
  signal,
  scene,
  files,
  limite,
  soltar,
  sincronizar,
  toast,
  resize,
  falhar,
}: {
  visao: Pick<VistaDasIlhas, 'renderer' | 'aguas' | 'sun' | 'mapasDoTerreno'>
  ciclo: Pick<CicloDeQuadros, 'perdido' | 'painel' | 'loaded'>
  signal: AbortSignal
  scene: Scene
  files: Parameters<typeof carregarAcervo>[0]
  limite: () => number
  soltar: () => void
  sincronizar: () => void
  toast: (s: string) => void
  resize: () => void
  falhar: (e: unknown) => void
}) {
  const canvas = visao.renderer.domElement
  let continuar: (() => void) | undefined
  let espera: Promise<void> | undefined
  function retomar() {
    continuar?.()
    continuar = undefined
    espera = undefined
  }
  signal.addEventListener('abort', retomar, { once: true })
  observarContexto(canvas, signal, {
    perder() {
      ciclo.perdido = true
      espera = new Promise<void>((resolver) => {
        continuar = resolver
      })
      liberarCena(scene, files, 'contexto-perdido')
      visao.aguas?.soltar()
      visao.sun.shadow.dispose()
      visao.sun.shadow.map = null
      visao.renderer.dispose()
      soltar()
      sincronizar()
      toast('A imagem foi pausada. Recuperando a cena…')
    },
    restaurar() {
      visao.renderer = criarRenderizador(canvas, limite())
      // A perda pode interromper a montagem depois de apenas uma ilha.
      for (const mapa of visao.mapasDoTerreno) visao.renderer.initTexture(mapa)
      ciclo.perdido = false
      ciclo.painel?.restaurar(visao.renderer)
      sincronizar()
      visao.renderer.shadowMap.needsUpdate = true
      if (ciclo.loaded) resize()
      toast('Cena recuperada.')
      retomar()
    },
    falhar,
  })
  return () => espera
}
