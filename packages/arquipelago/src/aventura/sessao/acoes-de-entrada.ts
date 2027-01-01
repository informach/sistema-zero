import type { criarEditor } from '../construcao/editor'
import type { teclado } from '../fisica/comandos'
import type { criarMovimento } from '../fisica/locomocao'
import { locaisDaAventura } from '../ilhas/geografia'
import { type ModoAventura, modos } from '../interacoes'
import { acaoLocal, encaminhar } from '../interface/acoes'
import { acionarBotao, receptorDeEntrada } from '../interface/entrada'
import type { montarTela } from '../interface/tela'
import { animais as animal } from '../jornada'
import { lugares } from '../sinais'
import type { AtividadeAtual, ComandosDaTela } from './estado-do-jogador'

type Tela = ReturnType<typeof montarTela>
interface Acoes {
  raiz: ShadowRoot
  ouvir: Tela['ouvir']
  perfil: { pausa(): boolean; patio?: import('../sessao').PerfilAventura['patio'] }
  comandos: Pick<ComandosDaTela, 'activeMap'>
  atividade: Pick<AtividadeAtual, 'ride' | 'naTorre'>
  visao: { camDirty: boolean }
  mov: Pick<ReturnType<typeof criarMovimento>, 'goal' | 'tapJump' | 'salto' | 'molhado'>
  entradas: Pick<ReturnType<typeof teclado>, 'receber'>
  editor: Pick<ReturnType<typeof criarEditor>, 'vista' | 'ghost'>
  modoAtual: () => ModoAventura
  despachar: () => Parameters<typeof encaminhar>[1]
}
export function conectarAcoes({
  raiz,
  ouvir,
  perfil,
  comandos,
  atividade,
  visao,
  mov,
  entradas,
  editor,
  modoAtual,
  despachar,
}: Acoes) {
  function click(chave: string, valor?: string) {
    if (perfil.patio?.acao(chave)) return
    const acao = acaoLocal(chave, valor, {
      ilha: comandos.activeMap,
      distritos: perfil.patio?.atlas?.locais ?? locaisDaAventura,
      animais: animal.length,
      pistas: lugares.length,
    })
    if (acao) return encaminhar(acao, despachar())
  }
  ouvir(raiz, 'click', (e) => {
    if (perfil.pausa()) return
    acionarBotao(e.target, click)
  })

  const executarEntrada = receptorDeEntrada({
    botao: click,
    interagir: () => {
      const painel = raiz.querySelector('#patio:not([hidden])')
      if (painel) painel.querySelector<HTMLElement>('button.primary:not(:disabled)')?.click()
      else raiz.querySelector<HTMLElement>('#dial button:not(:disabled)')?.click()
    },
    camera(tecla) {
      if (!editor.vista.acao(tecla)) return false
      visao.camDirty = true
      editor.ghost.visible = false
      return true
    },
    andar(tecla) {
      mov.goal = null
      entradas.receber(tecla, true)
    },
    pular() {
      if (
        atividade.naTorre ||
        mov.salto ||
        mov.molhado ||
        atividade.ride ||
        !modos[modoAtual()].andar
      )
        return false
      mov.tapJump = true
      return true
    },
  })

  return { click, executarEntrada }
}
