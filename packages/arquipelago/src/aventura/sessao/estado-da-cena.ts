import type R from '@dimforge/rapier3d-compat'
import * as T from 'three'
import type { atoresDaMissao } from '../apresentacao/capi'
import { controleVisual } from '../apresentacao/resolucao'
import type { vestirReserva } from '../avatar'
import type { construirParque } from '../brinquedos'
import type { criarCanoa } from '../canoa'
import type { montarSinais } from '../cenariosSinais'
import type { bracoCamera } from '../contato'
import type * as C from '../contratos'
import type { MundoDasIlhas } from '../fisica/mundo'
import type { Morador } from '../ilhas/montagem'
import { parametrosDasIlhas } from '../parametros'
import type { abrirVisita } from '../parque/visita'
import type { montarRecantos } from '../recantos'
import type { abrirSegundoMapa } from '../segundoMapa'
import type { montarAgua } from '../superficie'
export class VistaDasIlhas {
  questCam = new T.OrthographicCamera(-30, 30, 30, -30, 0.1, 160)
  renderer!: T.WebGLRenderer
  sun!: T.DirectionalLight
  aguas!: ReturnType<typeof montarAgua>
  sky!: T.Mesh<T.BufferGeometry, T.ShaderMaterial>
  hero!: T.Group
  capi!: T.Mesh
  pup!: T.Mesh
  shadow!: T.Mesh
  ground: T.Mesh[] = []
  readonly mapasDoTerreno: T.CanvasTexture[] = []
  pals: Morador[] = []
  camDirty = true
  personalizado: C.Avatar | Awaited<ReturnType<typeof vestirReserva>> | null = null
  ultimoQuadro = 0
  beacon: T.Mesh | undefined
  frutaNaMesa: T.Mesh | undefined
  stars!: T.Points
  pitch = 0.39
  zoom = 9
  lookDir = new T.Vector3()
  alturaDaCena = 1
  lastShadow = 0
  readonly ultimaSombra = new T.Vector3(Infinity, Infinity, Infinity)
}

export class ColisaoDasIlhas {
  world!: MundoDasIlhas
  body!: R.Collider
  controller!: R.KinematicCharacterController
  braco!: ReturnType<typeof bracoCamera>
  solids: C.Volume[] = []
  homeSolids: C.Volume[] = []
  bridgeSolids: R.Collider[] = []
}

export class CicloDeQuadros {
  time = 0
  loaded = false
  deslocando = false
  alpha = 0
  painel: ReturnType<typeof import('../inspecao').inspecao> | undefined
  perdido = false
  qualidade: number = parametrosDasIlhas.qualidade.inicial
  ajustar: ReturnType<typeof controleVisual>
  constructor(meta: 30 | 60) {
    this.ajustar = controleVisual(this.qualidade, meta)
  }
  snapshot: (() => void) | null = null
  frame = 0
  ultimaPosicao = 0
}

export class AtracoesDaSessao {
  parque!: ReturnType<typeof construirParque>
  canoa!: ReturnType<typeof criarCanoa>
  visitaParque!: ReturnType<typeof abrirVisita>
  cenario!: ReturnType<typeof montarSinais>
  projetos!: ReturnType<typeof abrirSegundoMapa>
  recantos!: ReturnType<typeof montarRecantos>
}

export class TrilhaDaMissao {
  trunk: C.Instancia | undefined
  alternate: C.Instancia | undefined
  spans: T.Group[] = []
  started = -50
  beam!: T.Mesh
  trail = new T.Group()
  tokens: (C.Ponto & { o: T.Mesh; j: T.Mesh })[] = []
  apresentarMissao!: ReturnType<typeof atoresDaMissao>
}
