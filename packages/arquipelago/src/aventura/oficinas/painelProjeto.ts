import { pista as circuito, desenho, emblemas, resumo } from '../autoria'
import type { Botao, Consulta, Faixa, Pagina } from '../contratos'
import { locais } from '../expedicoes'
import { atualizarTrecho } from '../interface/conteudo'
import { restaurarFoco } from '../interface/despacho'
import type { Avancar } from '../interface/tipos'
import { oficina } from '../oficinas'
import type { Contexto } from './painel'
import type { Ativo, Edicao } from './sessao'
import { animal } from './sessao'
export function criarPainelProjeto({
  $,
  b,
  go,
  faixa,
  trilhas,
  invalidar,
  praca,
  opts,
  pagina,
  contexto,
  previa,
  liberado,
}: {
  $: Consulta
  b: Botao
  go: Avancar
  faixa: Faixa
  trilhas: HTMLElement
  invalidar(): void
  praca: ReturnType<typeof import('../estreia').producao>
  opts: { reduce: boolean }
  pagina(id: number): Pagina
  contexto(ativo: Edicao): Contexto
  previa(p: Pagina, versao: 'primeira' | 'atual'): string
  liberado(id: number): boolean | undefined
}) {
  function botoesCorrida(a: Edicao) {
    return (
      '<div class="linhaProjeto"><b>' +
      (a.chao ? 'Trilha' : 'Saltos') +
      ' · ' +
      a.passo +
      '/6</b>' +
      go(
        'passoMapa',
        a.chao ? 'Seguir' : a.id === 21 && a.passo === 2 ? 'Subir no cipó' : 'Saltar',
        a.chao ? 'footprints' : 'arrow-up',
      ) +
      b('reiniciarMapa', 'Retomar', 'rotate-ccw') +
      b('fimPista', 'Voltar', 'arrow-left') +
      '</div>'
    )
  }
  function desenhar(ativo: Ativo | null, area: number, visao: number) {
    invalidar()
    if (area >= 0) {
      atualizarTrecho(
        trilhas,
        '<div class="linhaProjeto">' +
          b('vooGiro', 'Girar', 'rotate-cw') +
          b('vooTopo', visao === 4 ? 'Perspectiva' : 'De cima', 'map') +
          go('sairProjeto', 'Voltar', 'arrow-left') +
          '</div>',
      )
      return
    }
    if (!ativo) return
    if (ativo.programa) return praca.painel(ativo, trilhas, opts.reduce)
    const a = ativo,
      id = a.id,
      p = pagina(id)
    if (a.passo >= 0) {
      atualizarTrecho(trilhas, botoesCorrida(a))
      return
    }
    a.pecas = emblemas(id, a.d)
    const plano = oficina(a, contexto(a))
    a.acoes = plano.acoes
    $('#view').classList.toggle('grayscale', !!a.mono)
    const recorde = a.recorde ?? p.recorde
    const html = (
      a.mais
        ? plano.linhas.filter((itens) =>
            itens.some(
              (item) =>
                ['galeria', 'bolha', 'limparArte'].includes(item.chave) ||
                item.chave.startsWith('obra'),
            ),
          )
        : plano.linhas
    )
      .map(
        (itens) =>
          '<div class="linhaProjeto atelier">' +
          itens
            .map(({ chave, nome, selecionado, icone, principal }) =>
              b(
                'oficina:' + chave,
                nome,
                icone,
                principal ? 'primary' : selecionado ? 'escolhida' : '',
                selecionado ? 'aria-pressed="true"' : '',
              ),
            )
            .join('') +
          '</div>',
      )
      .join('')
    let extra = ''
    if (a.exposicao != null) {
      const pg = pagina(a.exposicao)
      extra =
        '<div class="comparacao">' +
        (['primeira', 'atual'] as const)
          .map((k) =>
            b(
              'quadro:' + k,
              previa(pg, k) +
                (k === 'primeira' ? 'Estreia' : 'Hoje') +
                '<small>' +
                resumo(pg.id, desenho(pg.id, faixa, pg[k], pg.desenhos?.[k])) +
                '</small>',
            ),
          )
          .join('') +
        '</div>'
    }
    if (a.sair) {
      atualizarTrecho(
        trilhas,
        '<h2>Guardar o que mudou?</h2><div class="linhaProjeto atelier">' +
          go('rascunhoMapa', 'Guardar e sair', 'notebook-pen') +
          b('descartar', 'Sair sem guardar') +
          b('continuar', 'Continuar') +
          '</div>',
      )
      return
    }
    const avancar = id < 11 ? id + 1 : id === 11 ? 0 : id === 17 ? 18 : id === 22 ? 10 : id + 1
    const extras = a.visitante
      ? ''
      : (animal(id) ? b('fotoMapa', 'Fotografar', 'camera') : '') +
        (p.primeira ? b('versaoMapa:primeira', 'Estreia', 'star') : '') +
        (p.anterior ? b('versaoMapa:anterior', 'Anterior', 'undo-2') : '') +
        (p.atual ? b('versaoMapa:atual', 'Atual', 'play') : '') +
        (p.atual && id !== 6 ? b('familia', 'Jogar em dupla', 'users') : '') +
        b('refazerMapa', 'Recomeçar', 'rotate-ccw') +
        (liberado(avancar) ? b('abrirProjeto:' + avancar, 'Próxima aventura', 'chevron-right') : '')
    const raiz = trilhas.getRootNode()
    const atual = raiz instanceof ShadowRoot || raiz instanceof Document ? raiz.activeElement : null
    const antes = atual instanceof HTMLElement ? atual.dataset.id : undefined
    atualizarTrecho(
      trilhas,
      '<div class="topProjeto">' +
        b('voltarMapa', '', 'book-open', '', 'aria-label="Voltar ao diário"') +
        '<h2>' +
        locais[id]!.nome +
        '</h2>' +
        b('sairProjeto', '', 'x', '', 'aria-label="Sair da atividade"') +
        '</div>' +
        '<p role="status">' +
        (a.recado || plano.convite) +
        (id === 8 ? ' · ' + plano.ajuda : '') +
        (circuito(id) && !a.visitante && recorde
          ? ' Melhor tempo pessoal ' + (recorde / 1000).toFixed(1).replace('.', ',') + ' s.'
          : '') +
        '</p>' +
        (a.dica && !a.visitante && id !== 8
          ? '<p class="pistaProjeto">' + plano.ajuda + '</p>'
          : '') +
        extra +
        html +
        '<div class="linhaProjeto atelier util">' +
        (a.concluido && !a.visitante
          ? go('estrearMapa', animal(id) ? 'Registrar' : 'Estrear', 'check')
          : '') +
        (a.visitante
          ? b('familia', 'Meu desenho', 'users')
          : b('dicaMapa', a.dica ? 'Ocultar dica' : 'Dica', 'lightbulb')) +
        b('vistaMapa', 'Outra vista', 'eye') +
        (!a.visitante ? b('rascunhoMapa', 'Guardar e sair', 'notebook-pen') : '') +
        b('maisMapa', a.mais ? 'Menos' : 'Mais', 'more-horizontal') +
        '</div>' +
        (a.mais
          ? '<div class="linhaProjeto atelier">' +
            b('monoMapa', a.mono ? 'Com cores' : 'Sem cores', 'eye') +
            extras +
            '</div>'
          : ''),
    )
    if (antes) restaurarFoco(trilhas, antes)
  }
  return desenhar
}
