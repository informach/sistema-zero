import type { Botao, Ponto } from '../contratos'
import { sites } from '../ilhas/geografia'
import { atualizarTrecho } from '../interface/conteudo'
import { continuar, type Receptores } from '../interface/despacho'
import type { Icone, Modal } from '../interface/tipos'
import { ponteAberta } from '../jornada'
import type { ComandosDaTela, IndicadoresLocais } from '../sessao/estado-do-jogador'
import { catalogo, type Dados, nomeLocal, selecionar } from './catalogo'
import { chave, explicacao, filtros, type PainelGuia } from './paineis'

interface Contexto {
  ler(): Dados
  destino(i: number, j: number): Ponto | undefined
  orientar(p?: Ponto): void
  disponivel(): boolean
  b: Botao
  ico: Icone
  indicadores: IndicadoresLocais
  comandos: ComandosDaTela
  dlg: HTMLDialogElement
  cartao: HTMLElement
  modal: Modal
  click(id: string, valor?: string): void
  signal: AbortSignal
}
export function criarGuia({
  ler,
  destino,
  orientar,
  disponivel,
  b,
  ico,
  indicadores,
  comandos,
  dlg,
  cartao,
  modal,
  click,
  signal,
}: Contexto) {
  let fixada: string | undefined, detalhe: string | undefined
  let passo = 0,
    filtro = 0,
    guiando = false
  let fala: SpeechSynthesisUtterance | undefined
  const seta = cartao.closest('main')?.querySelector('#setaGuia')
  seta?.insertAdjacentHTML('afterbegin', ico('flag'))
  const retrato = cartao.querySelector('canvas')!
  const conteudo = cartao.querySelector<HTMLElement>('.resumoGuia')!
  function modelo(): PainelGuia {
    const dados = ler(),
      todos = catalogo(dados),
      foco = selecionar(todos, fixada)
    return {
      dados,
      todos,
      foco,
      detalhe: todos.find((x) => x.id === detalhe) ?? foco,
      filtro,
      passo,
      guiando,
      pausado: indicadores.hunting,
      livre: disponivel(),
    }
  }
  function atualizar() {
    if (!disponivel()) {
      cartao.hidden = true
      orientar()
      return
    }
    const { dados, foco: o } = modelo()
    if (fixada !== o.id) fixada = undefined
    const { g } = dados
    const capi = o.id === 'capi',
      foto = capi || o.id === 'festa'
    const retomada = !!g.free || (!!g.pos && capi && g.phase === 0)
    const aqui = indicadores.atSite === chave(o) && !o.alvo
    const busca = indicadores.hunting
    const guiar = guiando && !busca && !aqui && (!o.acao || o.alvo)
    const alvo = guiar ? (o.alvo ?? destino(o.ilha, o.ponto)) : undefined
    orientar(alvo)
    cartao.hidden = false
    cartao.classList.toggle('buscando', busca)
    retrato.hidden = !foto
    const titulo = busca ? 'Busca de baús' : o.titulo
    const prioridade = busca
      ? 'Missão em pausa'
      : capi && dados.livro.ponte && g.phase < 5
        ? 'Repetição'
        : fixada
          ? 'Acompanhando'
          : retomada
            ? 'Retomar história'
            : capi
              ? 'Missão principal'
              : o.grupo
    const descricao = busca
      ? 'Depois, retome a missão.'
      : aqui && !o.acao
        ? 'Você chegou · ' + nomeLocal(o)
        : guiando && !o.acao
          ? nomeLocal(o)
          : o.texto
    const acao = busca
      ? 'voltarGuia'
      : o.acao && !o.alvo
        ? 'executarObjetivo:' + o.id
        : aqui || guiando
          ? 'detalhar:' + o.id
          : 'acompanhar:' + o.id
    const rotulo = busca
      ? 'Retomar'
      : o.acao && !o.alvo
        ? o.acao === 'convites'
          ? 'Convidar'
          : 'Abrir'
        : aqui
          ? 'Ver pista'
          : guiando
            ? 'Ver rota'
            : 'Mostrar caminho'
    atualizarTrecho(
      conteudo,
      b(
        'objetivo:' + o.id,
        '<span>' +
          prioridade +
          '</span><small>' +
          (o.etapa ?? situacao(o.estado)) +
          '</small>' +
          ico('chevron-right'),
        'flag',
        'cabecalhoGuia',
        'aria-label="Missão · ' +
          prioridade +
          ' · ' +
          o.titulo +
          ' · ' +
          (o.etapa ?? situacao(o.estado)) +
          '"',
      ) +
        '<div class="corpoGuia">' +
        (foto ? '' : ico(o.icone)) +
        '<div><strong>' +
        titulo +
        '</strong><span>' +
        (prioridade === 'Repetição'
          ? '<em>Repetição · </em>'
          : o.etapa?.includes(' de ')
            ? '<em>' + o.etapa.replace(' de ', '/') + ' · </em>'
            : '') +
        descricao +
        '</span></div>' +
        b(acao, rotulo, guiando || aqui ? 'compass' : 'route', 'seguirGuia') +
        '</div>',
    )
  }
  function situacao(n: number) {
    return n === 3 ? 'Concluída' : n === 2 ? 'Quase lá' : n === 1 ? 'Em curso' : 'A fazer'
  }
  function cancelarFala() {
    if (fala && typeof speechSynthesis !== 'undefined') speechSynthesis.cancel()
    fala = undefined
  }
  signal.addEventListener('abort', cancelarFala, { once: true })
  dlg.addEventListener(
    'close',
    () => {
      if (!dlg.open) {
        cancelarFala()
        atualizar()
      }
    },
    { signal },
  )
  function ouvir() {
    const { detalhe: o, dados } = modelo()
    if (typeof speechSynthesis === 'undefined' || typeof SpeechSynthesisUtterance === 'undefined')
      return
    cancelarFala()
    const voz = new SpeechSynthesisUtterance(explicacao(o, dados, passo))
    voz.lang = 'pt-BR'
    voz.rate = dados.faixa === 'faisca' ? 0.85 : 1
    fala = voz
    voz.onend = voz.onerror = () => {
      if (fala === voz) fala = undefined
    }
    speechSynthesis.speak(voz)
  }
  const comando: Receptores['apoios'] = (id, v) => {
    if (id === 'missoes' || id === 'explorarMissoes' || id === 'map') {
      filtro = 0
      passo = 0
    }
    if (id === 'explorarMissoes') return modal(id)
    if (id === 'filtrar') {
      const n = Number(v)
      if (!Number.isInteger(n) || !filtros[n]) return
      filtro = n
      return modal(dlg.dataset.painel === 'map' ? 'map' : 'explorarMissoes', 'filtrar:' + v)
    }
    if (id === 'voltarGuia' || id === 'pararGuia') {
      indicadores.hunting = false
      guiando = id === 'voltarGuia'
      return atualizar()
    }
    if (id === 'pistaObjetivo' || id === 'ouvirObjetivo') {
      if (!dlg.open || dlg.dataset.painel !== 'objetivo') return
      if (id === 'ouvirObjetivo') return ouvir()
      cancelarFala()
      const m = modelo()
      passo =
        (passo + 1) %
        (m.detalhe.acao === 'convites' || (m.detalhe.id === 'capi' && m.dados.g.phase === 3)
          ? 4
          : 3)
      return modal('objetivo', 'pistaObjetivo')
    }
    if (id === 'passear' && v && /^[01]-[0-9]{1,2}$/.test(v)) {
      const [ilha, ponto] = v.split('-').map(Number)
      if (!disponivel() || !sites[ilha!]?.[ponto!] || (ilha && !ponteAberta(ler().g))) return
      comandos.activeMap = ilha!
      return click('place', String(ponto))
    }
    if (id === 'again') {
      fixada = undefined
      guiando = false
    }
    if (id === 'mission') {
      fixada = 'capi'
      guiando = false
    }
    if (id === 'explore') guiando = false
    if (
      id !== 'objetivo' &&
      id !== 'detalhar' &&
      id !== 'acompanhar' &&
      id !== 'viajarObjetivo' &&
      id !== 'executarObjetivo'
    )
      return continuar
    const m = modelo(),
      o = m.todos.find((x) => x.id === v)
    if (!o) return
    if (id === 'objetivo' || id === 'detalhar') {
      detalhe = o.id
      passo = id === 'detalhar' && indicadores.atSite === chave(o) && !o.alvo ? 2 : 0
      return modal('objetivo')
    }
    if (o.bloqueio || !disponivel()) return
    indicadores.hunting = false
    if (id === 'executarObjetivo') {
      if (!o.acao) return
      const [acao, arg] = o.acao.split(':')
      return click(acao!, arg)
    }
    fixada = o.id
    guiando = true
    if (id === 'viajarObjetivo') {
      comandos.activeMap = o.ilha
      click('place', String(o.ponto))
    }
    atualizar()
  }
  return { modelo, atualizar, comando, retrato }
}
