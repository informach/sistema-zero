import type { Botao } from '../contratos'
import { avaliarRota, propostas } from '../faixas'
import { sites } from '../ilhas/geografia'
import type { Icone, Linha, Menu } from '../interface/tipos'
import { animais, convites, filaDeConvidados, ponteAberta } from '../jornada'
import { type Dados, nomeLocal, type Objetivo, situacoes } from './catalogo'
export const filtros = ['Todos', 'Disponíveis', 'Em andamento', 'Concluídos']
export function atende(o: Objetivo, filtro: number) {
  if (!filtro) return true
  if (o.bloqueio) return false
  return filtro === 1
    ? o.estado !== 3
    : filtro === 2
      ? o.estado === 1 || o.estado === 2
      : o.estado === 3
}
export function filtrar(b: Botao, atual: number) {
  return (
    '<div class="filtros">' +
    filtros
      .map((nome, i) =>
        b(
          'filtrar:' + i,
          nome,
          '',
          i === atual ? 'selected' : '',
          'aria-pressed="' + (i === atual) + '"',
        ),
      )
      .join('') +
    '</div>'
  )
}
export type PainelGuia = {
  dados: Dados
  todos: Objetivo[]
  foco: Objetivo
  detalhe: Objetivo
  filtro: number
  passo: number
  guiando: boolean
  pausado: boolean
  livre: boolean
}
export const chave = (o: Objetivo) => o.ilha + ':' + o.ponto
function ilha(i: number) {
  return i ? 'Bosque dos Bichos' : 'Ilha Faísca'
}
function proximaAcao({ g, faixa }: Dados) {
  if (faixa === 'faisca') return propostas.faisca.dica
  if (faixa === 'explorador') return g.dirs[0] ? 'Agora, vire à direita.' : 'Comece pela esquerda.'
  if (faixa === 'realizador' && g.etapa === 1)
    return 'Escolha Seta e texto. Assim o aviso funciona sem som e sem cor.'
  if (!g.mode)
    return propostas[faixa].tamanho === 2
      ? 'Escolha Sem cor ou Sem som para testar a rota.'
      : 'Escolha um símbolo para as placas.'
  if (g.weather && !g.signal) return 'Marque a passagem fechada com um X.'
  const placa = avaliarRota(g.dirs, g.weather)
  if (!placa) return 'As duas placas estão prontas. Teste o caminho.'
  const lado = (placa === 1) === g.weather ? 'direita' : 'esquerda'
  return 'Aponte a ' + (placa === 1 ? 'primeira' : 'segunda') + ' placa para a ' + lado + '.'
}
export function explicacao(o: Objetivo, d: Dados, passo: number) {
  if (o.bloqueio) return o.bloqueio
  const { g, faixa, livro } = d
  if (!passo) return o.texto
  if (passo === 1 && o.id === 'capi' && g.phase === 3)
    return g.weather
      ? 'A passagem mudou. Compare a nova trilha com a anterior.'
      : 'Encontre uma passagem até o abrigo.'
  if (passo === 1)
    return o.acao === 'convites'
      ? 'Observe as pistas da fila.'
      : 'Procure ' + nomeLocal(o) + ' em ' + ilha(o.ilha) + '.'
  if (o.acao === 'convites' && passo > 2) {
    const alvo = convites[faixa].ordem[filaDeConvidados(livro, faixa).length]
    if (alvo !== undefined) return 'Agora convide ' + animais[alvo] + '.'
  }
  if (o.id === 'capi' && g.phase === 3 && passo > 2) return proximaAcao(d)
  return o.dica
}
export function menuGuia(
  id: string,
  p: PainelGuia,
  b: Botao,
  ico: Icone,
  row: Linha,
  local: string,
  ilhaAtual: number,
): Menu | undefined {
  const { todos, foco, detalhe: o, dados: d, passo } = p
  const { g, livro, sinais } = d
  const foto =
    '<canvas class="capiGuia" width="192" height="192" ' +
    (id === 'objetivo'
      ? 'role="slider" tabindex="0" aria-label="Girar a Capi" aria-valuemin="0" aria-valuemax="11" aria-valuenow="0" aria-valuetext="0 graus"'
      : 'aria-hidden="true"') +
    '></canvas>'
  const ver = (x: Objetivo) =>
    row(
      'objetivo:' + x.id,
      x.titulo,
      x.bloqueio ?? nomeLocal(x) + ' · ' + situacoes[x.estado],
      x.icone,
      foco.id === x.id,
    )
  if (id === 'missoes') {
    const capi = todos[0]!,
      festa = todos[1]!
    return [
      'Missões',
      '<div class="historiaGuia">' +
        foto +
        '<div><strong>História · ' +
        (foco.etapa ?? foco.grupo) +
        '</strong><p>' +
        foco.texto +
        '</p></div></div>' +
        ver(foco) +
        (foco !== capi && g.phase < 6
          ? row('objetivo:capi', 'Retomar história', capi.titulo, 'flag')
          : '') +
        (foco !== festa ? ver(festa) : '') +
        (ponteAberta(g) && ilhaAtual && !g.pets.length && !livro.colheitas.some(Boolean)
          ? row('irFoto', 'Fotografar aqui primeiro', 'A cesta espera na Faísca.', 'camera')
          : '') +
        row('explorarMissoes', 'Explorar', 'Desafios e coleções das duas ilhas', 'compass') +
        row(
          'sinais',
          'Os sinais da Íris',
          sinais.acesos.length + ' de 4 sinais · ' + sinais.lembrancas.length + ' de 4 lembranças',
          'sparkles',
        ) +
        row('segundoMapa', 'O segundo mapa da Íris', 'Expedições, álbum e segredos', 'map-pinned') +
        row(
          'book',
          'Diário',
          livro.paginas.length + ' de 6 páginas · ' + g.found.length + ' de 20 baús',
          'book-open',
        ),
    ]
  }
  if (id === 'explorarMissoes') {
    let h = filtrar(b, p.filtro)
    if (!p.filtro && p.livre && g.found.length < 20)
      h += row(
        'hunt',
        p.pausado ? 'Parar busca' : 'Procurar baús',
        g.found.length + ' de 20 no Diário',
        'compass',
      )
    for (const i of [ilhaAtual, 1 - ilhaAtual]) {
      const itens = todos.filter((x) => x.ilha === i)
      let secao = ''
      for (const grupo of new Set(itens.map((x) => x.grupo))) {
        const categoria = itens.filter((x) => x.grupo === grupo)
        const visiveis = categoria.filter((x) => atende(x, p.filtro))
        if (!visiveis.length) continue
        secao +=
          '<h4>' +
          grupo +
          ' · ' +
          categoria.filter((x) => x.estado === 3).length +
          ' de ' +
          categoria.length +
          '</h4>' +
          visiveis.map(ver).join('')
      }
      if (!p.filtro && p.livre && (!i || ponteAberta(g))) {
        secao +=
          '<details class="passeios"><summary>Passeios livres</summary><p>Escolha um lugar para ir até lá.</p>' +
          sites[i]!.map(([nome, , , icone], j) =>
            row('passear:' + i + '-' + j, nome, 'Visitar', icone),
          ).join('') +
          '</details>'
      }
      if (secao) h += '<h3>' + ilha(i) + '</h3>' + secao
    }
    return [
      'Explorar',
      h +
        (h.includes('<h3>') ? '' : '<p>Nenhum desafio neste filtro.</p>') +
        row('map', 'Mapa', 'Visite outros lugares para passear.', 'map') +
        b('missoes', 'Voltar às missões', 'arrow-left'),
    ]
  }
  if (id !== 'objetivo') return
  let h =
    '<div class="historiaGuia">' +
    (o.id === 'capi' || o.id === 'festa' ? foto : ico(o.icone)) +
    '<div><strong>' +
    o.grupo +
    ' · ' +
    (o.etapa ?? situacoes[o.estado]) +
    '</strong><p>' +
    ilha(o.ilha) +
    ' · ' +
    nomeLocal(o) +
    '</p></div></div>'
  if (o.id === 'capi') {
    const repetindo = !!livro.ponte && g.phase < 5
    h +=
      '<p>' +
      (repetindo
        ? 'A ponte continua aberta nesta repetição.'
        : 'O Cinza apagou as placas. Ajude o filhote a chegar ao abrigo para levar a luz ao Farol e abrir a ponte.') +
      '</p>'
    h +=
      '<ol class="etapasGuia">' +
      ['Encontre a Capi', 'Guie o filhote', 'Acenda o Farol']
        .map(
          (s, i) =>
            '<li' +
            (g.phase >= [3, 4, 5][i]!
              ? '>✓ '
              : g.phase >= [0, 3, 4][i]!
                ? ' aria-current="step">'
                : '>') +
            s +
            '</li>',
        )
        .join('') +
      '</ol>'
  }
  if (o.id === 'festa')
    h +=
      '<p>' +
      [
        livro.colheitas.some(Boolean) ? '✓ Cesta' : 'Cesta',
        g.pets.length ? '✓ Foto' : 'Foto',
        'Convites ' +
          filaDeConvidados(livro, d.faixa).length +
          '/' +
          convites[d.faixa].ordem.length,
        livro.piquenique ? '✓ Mesa' : 'Mesa',
      ].join(' · ') +
      '</p>'
  h +=
    '<p class="legendaGuia" role="status">' +
    explicacao(o, d, passo) +
    '</p><div class="linhaGuia">' +
    (typeof speechSynthesis !== 'undefined' ? b('ouvirObjetivo', 'Ouvir', 'volume-2') : '') +
    (!o.bloqueio ? b('pistaObjetivo', passo ? 'Outra pista' : 'Pista', 'lightbulb') : '') +
    '</div>'
  if (o.bloqueio) {
    const previo =
      o.ilha && !ponteAberta(g)
        ? 'capi'
        : o.id.startsWith('lembranca')
          ? 'sinal' + o.id.slice(-1)
          : foco.id
    h += row(
      'objetivo:' + previo,
      'Ver próximo passo',
      todos.find((x) => x.id === previo)!.titulo,
      'flag',
    )
  } else if (!p.livre) {
    h += b('close', 'Voltar à atividade', 'arrow-left')
  } else {
    if (o.id === 'patio' && d.patio?.concluidos === 9 && d.patio.descoberto)
      h += row(
        'patio-premio',
        'Voltar ao mirante',
        d.patio.insigniaRecolhida ? 'Desça pelo escorregador.' : 'Pegue sua insígnia no pedestal.',
        'sun',
      )
    if (o.acao && (!o.acao.startsWith('oficinaNico:') || local === chave(o)))
      h += row(
        'executarObjetivo:' + o.id,
        o.acao.startsWith('abrirProjeto')
          ? o.rascunho
            ? 'Continuar meu rascunho'
            : o.estado === 3
              ? 'Jogar de novo'
              : 'Abrir oficina'
          : o.titulo,
        o.texto,
        o.icone,
      )
    if (!o.acao || o.alvo) {
      if (o.estado !== 3 || o.repetir) {
        h += b(
          'acompanhar:' + o.id,
          local === chave(o) && !o.alvo ? 'Acompanhar aqui' : 'Mostrar caminho',
          'route',
          'primary',
        )
        h += row(
          'viajarObjetivo:' + o.id,
          o.alvo ? 'Ir à região' : o.repetir && o.estado === 3 ? 'Jogar de novo' : 'Ir até lá',
          nomeLocal(o) + ' · viagem pelo mapa',
          'map-pin',
        )
      }
      if (o.id === 'capi' && g.phase === 3)
        h += row('mission', 'Retomar a trilha', propostas[d.faixa].objetivo, 'flag')
    }
    if (o.id === 'capi' && g.phase === 6)
      h += row('reset', 'Jogar de novo', 'A ponte permanece aberta.', 'rotate-ccw')
    if (o.id === foco.id && p.guiando) h += b('pararGuia', 'Parar orientação', 'pause')
  }
  return [o.titulo, h + row('missoes', 'Missões', 'Voltar à lista', 'arrow-left')]
}
