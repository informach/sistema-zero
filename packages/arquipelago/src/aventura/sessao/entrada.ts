import type { criarEditor } from '../construcao/editor'
import type { teclado } from '../fisica/comandos'
import type { criarMovimento } from '../fisica/locomocao'
import type { modoAventura } from '../interacoes'
import { interpretar, type receptorDeEntrada } from '../interface/entrada'
import { ligarPonteiros } from '../interface/ponteiros'
import type { montarTela } from '../interface/tela'
import type { PerfilAventura } from '../sessao'
import type { AtracoesDaSessao, CicloDeQuadros, VistaDasIlhas } from './estado-da-cena'
import type { AtividadeAtual, ComandosDaTela } from './estado-do-jogador'
import { clamp } from './matematica'
import type { restaurarProgresso } from './progresso'

export function prepararEntrada({
  atividade,
  ciclo,
  comandos,
  lugaresDaIlha,
  visao,
  $,
  click,
  dlg,
  editor,
  entradas,
  executarEntrada,
  g,
  ico,
  modoAtual,
  mov,
  opts,
  ouvir,
  perfil,
  raiz,
  remember,
  sincronizar,
  tocar,
}: {
  atividade: AtividadeAtual
  ciclo: Pick<CicloDeQuadros, 'loaded'>
  comandos: ComandosDaTela
  lugaresDaIlha: Pick<AtracoesDaSessao, 'projetos'>
  visao: Pick<VistaDasIlhas, 'pitch' | 'zoom' | 'camDirty'>
  $: ReturnType<typeof montarTela>['$']
  click: (chave: string, valor?: string) => void
  dlg: HTMLDialogElement
  editor: ReturnType<typeof criarEditor>
  entradas: ReturnType<typeof teclado>
  executarEntrada: ReturnType<typeof receptorDeEntrada>
  g: ReturnType<typeof restaurarProgresso>
  ico: (id: string) => string
  modoAtual: () => ReturnType<typeof modoAventura>
  mov: ReturnType<typeof criarMovimento>
  opts: { reduce: boolean }
  ouvir: ReturnType<typeof montarTela>['ouvir']
  perfil: Pick<PerfilAventura, 'pausa'>
  raiz: ShadowRoot
  remember: () => void
  sincronizar: () => void
  tocar: (e: PointerEvent) => void
}) {
  let aoPerder: (() => void) | undefined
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
      tocar,
    })
    comandos.cancelarPonteiro = toque.cancelar
    const teclasDeGiro = new Map<string, string>()
    ouvir(window, 'keydown', (e) => {
      if (perfil.pausa()) return
      if (dlg.open || !ciclo.loaded || e.ctrlKey || e.metaKey || e.altKey) return
      const tecla = e.key.toLowerCase()
      if (e.repeat) entradas.renovarGiro(tecla)
      const evento = interpretar(tecla, e.repeat, {
        modo: modoAtual(),
        passeio: atividade.ride,
        sinal: $('#dial').classList.contains('sinal'),
        foco: !!raiz.activeElement?.matches('button'),
        torre: atividade.naTorre,
        saltando: !!mov.salto,
        molhado: mov.molhado,
      })
      if (evento && executarEntrada(evento)) {
        if (evento.tipo === 'andar' && e.code && (tecla === 'q' || tecla === 'r'))
          teclasDeGiro.set(e.code, tecla)
        e.preventDefault()
      }
    })
    // O foco pode ter passado a um botão que consome o keyup ou o
    // modificador pode mudar a letra. Use a tecla física da pressão.
    ouvir(
      window,
      'keyup',
      (e) => {
        entradas.receber(teclasDeGiro.get(e.code) ?? e.key.toLowerCase(), false)
        teclasDeGiro.delete(e.code)
      },
      true,
    )
    function soltar() {
      editor.vista.cancelar()
      teclasDeGiro.clear()
      entradas.limpar()
      comandos.cancelarPonteiro?.()
      mov.goal = null
      mov.tapJump = false
      toque.soltarJoystick()
      visao.camDirty = true
    }
    aoPerder = soltar
    ouvir(window, 'blur', soltar)
    ouvir(document, 'visibilitychange', () => {
      sincronizar()
      if (document.hidden) {
        soltar()
        remember()
      }
    })
    ouvir(window, 'pagehide', () => {
      soltar()
      remember()
    })
  }

  return { input, soltar: () => aoPerder?.() }
}
