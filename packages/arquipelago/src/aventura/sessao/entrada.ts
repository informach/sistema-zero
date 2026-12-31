import R from '@dimforge/rapier3d-compat'
import type * as T from 'three'
import { criarRenderizador, observarContexto } from '../apresentacao/renderizador'
import type { Construcao } from '../construcao/casa'
import type { criarEditor } from '../construcao/editor'
import { acessoMovel } from '../contato'
import type * as C from '../contratos'
import { moveis } from '../cuidados'
import type { teclado } from '../fisica/comandos'
import type { criarMovimento } from '../fisica/locomocao'
import type { modoAventura } from '../interacoes'
import { interpretar, type receptorDeEntrada } from '../interface/entrada'
import { ligarPonteiros } from '../interface/ponteiros'
import type { montarTela } from '../interface/tela'
import type { carregarAcervo } from '../recursos/acervo'
import { liberarCena } from '../recursosDaCena'
import type { PerfilAventura } from '../sessao'
import type {
  AtracoesDaSessao,
  CicloDeQuadros,
  ColisaoDasIlhas,
  VistaDasIlhas,
} from './estado-da-cena'
import type { AtividadeAtual, ComandosDaTela, RotinaDoJogador } from './estado-do-jogador'
import { clamp } from './matematica'
import type { restaurarProgresso } from './progresso'

interface Dependencias {
  atividade: AtividadeAtual
  ciclo: CicloDeQuadros
  colisao: ColisaoDasIlhas
  comandos: ComandosDaTela
  lugaresDaIlha: AtracoesDaSessao
  rotina: RotinaDoJogador
  visao: VistaDasIlhas
  $: ReturnType<typeof montarTela>['$']
  band: 0 | 2 | 1
  buildings: Construcao[]
  caster: T.Raycaster
  click: (chave: string, valor?: string) => void
  dlg: HTMLDialogElement
  editor: ReturnType<typeof criarEditor>
  entradas: ReturnType<typeof teclado>
  executarEntrada: ReturnType<typeof receptorDeEntrada>
  files: Parameters<typeof carregarAcervo>[0]
  g: ReturnType<typeof restaurarProgresso>
  ico: (id: string) => string
  island: (z?: number) => 0 | 1
  limite: () => number
  livre: () => boolean
  modoAtual: () => ReturnType<typeof modoAventura>
  mov: ReturnType<typeof criarMovimento>
  opts: { reduce: boolean }
  ouvir: ReturnType<typeof montarTela>['ouvir']
  perfil: PerfilAventura
  pertoDaCasa: () => boolean
  raiz: ShadowRoot
  ray: (e: PointerEvent, c?: T.Camera) => void
  scene: T.Scene<T.Object3DEventMap>
  sidePuzzle: () => boolean
  signal: AbortSignal
  toast: (t: string) => void
  user: C.Jogador
  missionAction: (id: string, v?: string) => void
  pointWalk: () => void
  remember: () => void
  resize: () => void
  sincronizar: () => void
  usarMovel: (indice: number) => void
}
export function prepararEntrada({
  atividade,
  ciclo,
  colisao,
  comandos,
  lugaresDaIlha,
  rotina,
  visao,
  $,
  band,
  buildings,
  caster,
  click,
  dlg,
  editor,
  entradas,
  executarEntrada,
  files,
  g,
  ico,
  island,
  limite,
  livre,
  modoAtual,
  mov,
  opts,
  ouvir,
  perfil,
  pertoDaCasa,
  raiz,
  ray,
  scene,
  sidePuzzle,
  signal,
  toast,
  user,
  missionAction,
  pointWalk,
  remember,
  resize,
  sincronizar,
  usarMovel,
}: Dependencias) {
  function input() {
    $('[data-id=pause]').innerHTML = ico('arrow-left')
    $('.mark').innerHTML = ico('compass')
    $('#help').innerHTML = ico('sliders-horizontal') + '<span>Apoios</span>'
    $('#full').innerHTML = ico('maximize')
    $('#full').hidden = !document.fullscreenEnabled
    $('#knob').innerHTML = ico('move')
    $('#pin').onclick = () => {
      if (g.phase < 2) click('quest')
    }
    const toque = ligarPonteiros({
      $,
      editor,
      mov,
      projetos: lugaresDaIlha.projetos,
      pausa: () => perfil.pausa(),
      emMissao: () => atividade.mission,
      emViagem: () => !!atividade.ride,
      olharPasseio(dx, dy) {
        const p = atividade.ride
        if (!p?.tipoParque || (!p.atracao && p.type !== 'mirante') || opts.reduce) return
        const luneta = p.type === 'mirante'
        const limite = luneta ? 0.42 : Math.PI
        p.giroDaVista = clamp((p.giroDaVista ?? 0) - dx * (luneta ? 0.002 : 0.008), -limite, limite)
        p.alturaDaVista = clamp((p.alturaDaVista ?? 0) + dy * 0.012, -1.5, 3)
        visao.camDirty = true
      },
      girar: (p) => {
        visao.pitch = p
      },
      inclinacao: () => visao.pitch,
      aproximar: (delta) => {
        visao.zoom = clamp(visao.zoom + delta, 4.7, 30)
      },
      invalidar: () => {
        visao.camDirty = true
      },
      mover: (x, z) => {
        comandos.joy = [x, z]
      },
      tocar(e) {
        if (atividade.mission) {
          if (!band && !atividade.running)
            missionAction(
              'go',
              e.clientX < (sidePuzzle() ? $('#dial').offsetLeft : innerWidth) / 2 ? 'l' : 'r',
            )
          return
        }
        if (rotina.uso) return
        ray(e)
        if (livre() && pertoDaCasa()) {
          const casa = buildings[island()]!
          casa.group.updateMatrixWorld(true)
          const toque = caster
            .intersectObject(casa.group, true)
            .find((h) => h.object.visible && (casa.upper.visible || h.object.parent !== casa.upper))
          const j: unknown = toque?.object.userData.decorIndex
          const movel = typeof j === 'number' ? g.houses[island()].decor[j] : undefined
          if (toque && typeof j === 'number' && movel && moveis[movel[0]]) {
            if (!acessoMovel(R, colisao.world, colisao.body, user, toque.point))
              return toast('Chegue mais perto do móvel pelo lado livre.')
            return usarMovel(j)
          }
        }
        pointWalk()
      },
    })
    comandos.cancelarPonteiro = toque.cancelar
    ouvir(window, 'keydown', (e) => {
      if (perfil.pausa()) return
      if (dlg.open || !ciclo.loaded || e.ctrlKey || e.metaKey || e.altKey) return
      const evento = interpretar(e.key.toLowerCase(), e.repeat, {
        modo: modoAtual(),
        passeio: atividade.ride,
        sinal: $('#dial').classList.contains('sinal'),
        foco: !!raiz.activeElement?.matches('button'),
        torre: atividade.naTorre,
        saltando: !!mov.salto,
        molhado: mov.molhado,
      })
      if (evento && executarEntrada(evento)) e.preventDefault()
    })
    ouvir(window, 'keyup', (e) => {
      entradas.receber(e.key.toLowerCase(), false)
    })
    function soltar() {
      editor.vista.cancelar()
      entradas.limpar()
      comandos.cancelarPonteiro?.()
      mov.goal = null
      mov.tapJump = false
      toque.soltarJoystick()
      visao.camDirty = true
    }
    observarContexto(visao.renderer.domElement, signal, {
      perder() {
        ciclo.perdido = true
        // Retire os vínculos da geração anterior enquanto o contexto ainda
        // está perdido. Geometrias e imagens na CPU permanecem para reenvio.
        liberarCena(scene, files, 'contexto-perdido')
        // Os mapas da água são uniforms de shader, fora dos materiais padrão.
        visao.aguas?.soltar()
        visao.sun.shadow.dispose()
        visao.sun.shadow.map = null
        // A tabela de iluminação do Three pertence ao renderizador. Liberar
        // também essa geração antes de o navegador restaurar o mesmo canvas.
        visao.renderer.dispose()
        soltar()
        sincronizar()
        toast('A imagem foi pausada. Recuperando a cena…')
      },
      restaurar() {
        visao.renderer = criarRenderizador($('#view'), limite())
        ciclo.perdido = false
        ciclo.painel?.restaurar(visao.renderer)
        sincronizar()
        visao.renderer.shadowMap.needsUpdate = true
        resize()
        toast('Cena recuperada.')
      },
      falhar: perfil.falhar,
    })
    ouvir(window, 'blur', soltar)
    ouvir(document, 'visibilitychange', () => {
      sincronizar()
      if (document.hidden) {
        soltar()
        remember()
      }
    })
    ouvir(window, 'pagehide', remember)
  }

  return { input }
}
