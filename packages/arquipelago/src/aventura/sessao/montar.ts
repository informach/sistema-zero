import type * as T from 'three'
import type { instancias } from '../apresentacao/instancias'
import { construirParque } from '../brinquedos'
import type * as C from '../contratos'
import type { teclado } from '../fisica/comandos'
import type { criarMovimento } from '../fisica/locomocao'
import type { navegacao } from '../fisica/navegacao'
import type { Patamar } from '../ilhas/montagem'
import { montarIlha } from '../ilhas/montagem'
import type { objetosDaIlha } from '../ilhas/objetos'
import type { montarTela } from '../interface/tela'
import type { abrirLivro } from '../jornada'
import type { carregarLumis } from '../lumisDaPraca'
import * as A from '../motor'
import { salas } from '../parque/paineis'
import { abrirVisita } from '../parque/visita'
import type { carregarAcervo } from '../recursos/acervo'
import { pincel2D } from '../recursos/canvas'
import { etapasDeMontagem } from '../recursos/etapas'
import { abrirSegundoMapa } from '../segundoMapa'
import type { PerfilAventura } from '../sessao'
import type { relogio } from '../simulacao'
import type { abrirSinais } from '../sinais'
import type {
  AtracoesDaSessao,
  CicloDeQuadros,
  ColisaoDasIlhas,
  TrilhaDaMissao,
  VistaDasIlhas,
} from './estado-da-cena'
import type {
  AtividadeAtual,
  ComandosDaTela,
  IndicadoresLocais,
  RotinaDoJogador,
} from './estado-do-jogador'
import { hypot, max, min, PI } from './matematica'
import type { restaurarProgresso } from './progresso'

interface Dependencias {
  atividade: AtividadeAtual
  ciclo: CicloDeQuadros
  colisao: ColisaoDasIlhas
  comandos: ComandosDaTela
  indicadores: IndicadoresLocais
  lugaresDaIlha: AtracoesDaSessao
  rotina: RotinaDoJogador
  trilha: TrilhaDaMissao
  visao: VistaDasIlhas
  $: ReturnType<typeof montarTela>['$']
  b: C.Botao
  band: 0 | 2 | 1
  batch: ReturnType<typeof objetosDaIlha>['batch']
  container: HTMLElement
  cube: ReturnType<typeof objetosDaIlha>['cube']
  dlg: HTMLDialogElement
  entradas: ReturnType<typeof teclado>
  faixa: C.Faixa
  files: Parameters<typeof carregarAcervo>[0]
  flats: Patamar[]
  fotos: string[]
  g: ReturnType<typeof restaurarProgresso>
  geo: (typeof A.ARQUIPELAGO)[number][]
  go: (id: string, t: string, ic?: string) => string
  ico: (id: string) => string
  land: C.Terreno
  livro: ReturnType<typeof abrirLivro>
  lotX: number
  mapImages: HTMLCanvasElement[]
  mesh: ReturnType<typeof objetosDaIlha>['mesh']
  meta: 30 | 60
  mov: ReturnType<typeof criarMovimento>
  navegante: ReturnType<typeof navegacao>
  offset: (i: number) => number
  opts: { reduce: boolean; fast: boolean }
  origemCarga: number
  perfil: PerfilAventura
  put: ReturnType<typeof objetosDaIlha>['put']
  save: () => boolean
  scene: T.Scene<T.Object3DEventMap>
  shadows: ReturnType<typeof objetosDaIlha>['shadows']
  shape: ReturnType<typeof objetosDaIlha>['shape']
  signal: AbortSignal
  sim: ReturnType<typeof relogio>
  sinais: ReturnType<typeof abrirSinais>
  solid: C.Solido
  toast: (t: string) => void
  user: C.Jogador
  visibilidade: ReturnType<typeof instancias>
  initExtra: () => void
  input: () => void
  levar: (x: number, z: number) => void
  loadProfile: () => void
  modal: (id: string, foco?: string | null, indice?: number) => void
  place: (x: number, z: number, view?: number) => void
  proximity: (force?: boolean) => void
  remember: () => void
  renderHUD: () => void
  resize: () => void
  safeLanding: () => void
  setup: () => void
  sincronizar: () => void
  tick: (t: number) => void
  visit: (i: number, j: number) => true | void
}
export function prepararMontagem({
  atividade,
  ciclo,
  colisao,
  comandos,
  indicadores,
  lugaresDaIlha,
  rotina,
  trilha,
  visao,
  $,
  b,
  band,
  batch,
  container,
  cube,
  dlg,
  entradas,
  faixa,
  files,
  flats,
  fotos,
  g,
  geo,
  go,
  ico,
  land,
  livro,
  lotX,
  mapImages,
  mesh,
  meta,
  mov,
  navegante,
  offset,
  opts,
  origemCarga,
  perfil,
  put,
  save,
  scene,
  shadows,
  shape,
  signal,
  sim,
  sinais,
  solid,
  toast,
  user,
  visibilidade,
  initExtra,
  input,
  levar,
  loadProfile,
  modal,
  place,
  proximity,
  remember,
  renderHUD,
  resize,
  safeLanding,
  setup,
  sincronizar,
  tick,
  visit,
}: Dependencias) {
  async function iniciar(
    carga: Awaited<ReturnType<typeof carregarAcervo>>,
    lumi: Awaited<ReturnType<typeof carregarLumis>>,
    diagnostico?: typeof import('../inspecao'),
  ) {
    if (signal.aborted) return
    const montagem = performance.now()
    const etapas = etapasDeMontagem(signal)
    setup()
    await etapas.avancar('cena')
    const recursosIlha = {
      offset,
      put,
      flats,
      land,
      geo,
      lotX,
      shape,
      pals: visao.pals,
      solid,
      solids: colisao.solids,
      shadows,
      mapImages,
      mesh,
      ground: visao.ground,
      world: colisao.world,
    }
    montarIlha(0, recursosIlha)
    await etapas.avancar('faisca')
    ;({ trunk: trilha.trunk, alternate: trilha.alternate } = montarIlha(1, recursosIlha))
    await etapas.avancar('bosque')
    lugaresDaIlha.parque = construirParque({ scene, land, solid, baloes: files.baloes!.frames[0]! })
    lugaresDaIlha.parque.abrir(!!g.castelo, g.castelo === 2)
    lugaresDaIlha.visitaParque = abrirVisita({
      mundo: {
        user,
        mov,
        entradas,
        parque: lugaresDaIlha.parque,
        world: colisao.world,
        levar,
        proximity,
        visit,
        remember,
      },
      tela: {
        renderHUD,
        modal,
        dlg,
        toast,
        b,
        band,
        go,
        ico,
        enquadrar: (z, p) => {
          visao.zoom = z
          visao.pitch = p
        },
      },
      perfil,
      g,
      faixa,
      opts,
      ler: () => ({
        cuidados: rotina.cuidados,
        time: ciclo.time,
        ride: atividade.ride,
        mission: atividade.mission,
        running: atividade.running,
        localAtual: indicadores.localAtual,
        naTorre: atividade.naTorre,
        acaoParque: indicadores.acaoParque,
      }),
      trocarPasseio: (r) => {
        atividade.ride = r
        comandos.joy = [0, 0]
        sincronizar()
      },
      encerrarDesafio: () => {
        indicadores.challenge = 0
      },
      save,
    })
    initExtra()
    await etapas.avancar('parque')
    lugaresDaIlha.projetos = abrirSegundoMapa({
      navegante,
      lumi,
      perfil,
      parque: lugaresDaIlha.parque,
      scene,
      land,
      shape,
      cube,
      solid,
      world: colisao.world,
      g,
      livro,
      sinais,
      faixa,
      b,
      go,
      $,
      container,
      modal,
      save,
      toast,
      place,
      safeLanding,
      opts,
      leitura: perfil.somenteLeitura,
      chegarNaSala(qual) {
        if (qual === 'escada' && atividade.naTorre) {
          place(102, -108, PI)
          atividade.naTorre = true
          user.y = lugaresDaIlha.parque.piso + 9.06
          visao.pitch = 0.33
          proximity(true)
          return
        }
        const sala = salas[qual]
        if (!sala) return
        const [, x, z] = sala
        levar(x, z)
      },
      invalidar() {
        visao.camDirty = true
      },
      foto(n) {
        ciclo.snapshot = () => {
          if (!lugaresDaIlha.projetos.ocupado) return
          const c = document.createElement('canvas'),
            v = visao.renderer.domElement
          c.width = 440
          c.height = 248
          const w = min(v.width, (v.height * 440) / 248),
            h = (w * 248) / 440
          pincel2D(c).drawImage(
            v,
            (v.width - w) / 2,
            max(0, (v.height - h) / 2 - v.height * 0.14),
            w,
            h,
            0,
            0,
            440,
            248,
          )
          fotos[n] = c.toDataURL('image/jpeg', 0.85)
          toast('Foto no Diário durante esta sessão.')
        }
      },
      parar() {
        entradas.limpar()
        comandos.joy = [0, 0]
        comandos.cancelarPonteiro?.()
        mov.goal = mov.salto = null
        mov.tapJump = false
        mov.velocity = { x: 0, z: 0 }
        visao.camDirty = true
      },
      retomar() {
        safeLanding()
        proximity(true)
        remember()
      },
      atualizarHorta() {
        lugaresDaIlha.recantos.atualizar()
      },
      guiar(p, como, vento = 0) {
        if (como === 'inicio') {
          user.y = p.y + 0.04
          visao.pitch = 0.52
          visao.zoom = 8
          return
        }
        if (como === 'andar') {
          mov.goal = { path: [p], best: Infinity, stall: 0 }
          return
        }
        if (!mov.onGround || mov.salto) return
        const v = A.MUNDO.pulo * (como === 'cipo' ? 1.18 : como === 'impulso' ? 1.06 : 1),
          grav = A.MUNDO.gravidade
        const d = v * v - 2 * grav * (p.y - user.y)
        if (d < 0 || hypot(user.x - p.x, user.z - p.z) > 6) {
          toast('Use Retomar para voltar à última plataforma.')
          return
        }
        const duracao = (v + Math.sqrt(d)) / grav
        const aceleracao = como === 'impulso' ? vento * 6 : 0
        mov.salto = {
          impulso: v,
          aceleracao,
          vx: (p.x - user.x) / duracao - aceleracao * duracao * 0.5,
          vz: (p.z - user.z) / duracao,
          tempo: 0,
        }
        mov.tapJump = true
        mov.goal = null
      },
    })
    await etapas.avancar('projetos')
    visibilidade.montar()
    input()
    loadProfile()
    resize()
    const etapasMs = etapas.finalizar()
    ciclo.painel = diagnostico?.inspecao({
      meta,
      origemCarga,
      batch,
      solids: colisao.solids,
      visibilidade,
      scene,
      world: colisao.world,
      renderer: visao.renderer,
      container,
      signal,
      controller: colisao.controller,
      body: colisao.body,
      sim,
      faixa,
      carga: { ...carga, etapasMs, montagem: performance.now() - montagem },
    })
    ciclo.loaded = true
    $('#load').remove()
    ciclo.frame = requestAnimationFrame(tick)
  }

  return { iniciar }
}
