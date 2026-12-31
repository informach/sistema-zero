import { planta } from '../cameraDoLote'
import type { Botao, Consulta, Estado, Ponto } from '../contratos'
import { atualizarTrecho } from '../interface/conteudo'
import { type Casa, catalogue, ehMovel, furniture } from './catalogo'

interface Ferramentas {
  $: Consulta
  g: Estado
  editI: number
  tab: number
  tool: string
  temp: Casa
  b: Botao
  angle: number
  cameraAberta: boolean
  vista: { girando: boolean }
  soLote: boolean
  historico: { podeDesfazer: boolean; podeRefazer: boolean }
  showRoof: boolean
  mark: Ponto | null
  picked: number
}
export function mostrarFerramentas({
  $,
  g,
  editI,
  tab,
  tool,
  temp,
  b,
  angle,
  cameraAberta,
  vista,
  soLote,
  historico,
  showRoof,
  mark,
  picked,
}: Ferramentas) {
  const hints: Record<string, string> = {
    move: 'Toque no objeto que quer mover ou girar.',
    oficinaLote: 'Escolha um lado ou toque no centro da oficina. Inclui porta, janelas e móveis.',
    estufaLote: 'Escolha um lado ou toque no centro da estufa. Mova os vasos e plante no quintal.',
    room: 'Toque em dois cantos opostos de uma área livre para fechar o cômodo.',
    wall: 'Marque as duas pontas da parede.',
    fence: 'Marque as duas pontas da cerca.',
    path: 'Toque no quintal para colocar uma pedra.',
    porta: 'Toque no meio de uma parede livre com 3 quadrados.',
    'janela-grande': 'Toque numa parede livre com 3 quadrados.',
    erase: 'Toque no objeto ou na linha que quer apagar.',
    paint: 'Toque em Cor da casa para mudar o telhado e a fachada.',
  }
  let tools = catalogue[tab]!.filter(
    ([id]) => id !== 'rodaVento' || g.mapa?.paginas.some((p) => p.id === 4 && p.atual),
  )
    .map(([id, t, ic]) => b('pick:' + id, t, ic, id === tool ? 'selected' : ''))
    .join('')
  if (tab === 3 && temp.decor.some(([id]) => planta(id)))
    tools = b('plantas', 'Guardar plantas', 'leaf') + tools
  if (tab !== 1)
    tools =
      b('pick:move', 'Mover', 'move', tool === 'move' || picked >= 0 ? 'selected' : '') + tools
  if (ehMovel(tool))
    tools =
      '<div class="spin">' +
      b('rotate', 'Girar ' + Math.round(angle * 90) + '°', 'rotate-cw') +
      '</div>' +
      tools
  if (tool === 'oficinaLote' || tool === 'estufaLote')
    tools =
      b('anexo:esq', 'À esquerda', 'arrow-left') +
      b('anexo:dir', 'À direita', 'arrow-right') +
      tools
  if (cameraAberta) {
    tools =
      b('vista:mover', 'Mover', 'move', vista.girando ? '' : 'selected') +
      b('vista:girar', 'Girar e inclinar', 'move-3d', vista.girando ? 'selected' : '') +
      b('vista:inicio', 'Enquadrar', 'maximize') +
      b('visitarObra', 'Passear', 'footprints') +
      (g.mapa?.primeiras?.[editI] ? b('obraInicial', 'Primeira versão', 'star') : '') +
      (g.mapa?.anteriores?.[editI] ? b('obraAnterior', 'Versão anterior', 'undo-2') : '') +
      b('vista:cima', 'De cima', 'grid-3x3') +
      b('vista:q', '45°', 'rotate-ccw', '', 'aria-label="Girar à esquerda"') +
      b('vista:e', '45°', 'rotate-cw', '', 'aria-label="Girar à direita"') +
      b('vista:subir', 'Elevar', 'arrow-up') +
      b('vista:baixar', 'Baixar', 'arrow-down') +
      b(
        'soLote',
        soLote ? 'Mostrar casa' : 'Ver só o lote',
        soLote ? 'eye' : 'eye-off',
        soLote ? 'selected' : '',
      )
  }
  const scroll = $('#edit').querySelector<HTMLElement>('.tools>div:nth-child(2)')?.scrollLeft || 0
  atualizarTrecho(
    $('#edit'),
    '<div class="row"><div>' +
      b('cancel', '', 'x', '', 'aria-label="Sair sem salvar"') +
      b(
        'undo',
        '',
        'undo-2',
        '',
        'aria-label="Desfazer" ' + (!historico.podeDesfazer ? 'disabled' : ''),
      ) +
      b(
        'redo',
        '',
        'redo-2',
        '',
        'aria-label="Refazer" ' + (!historico.podeRefazer ? 'disabled' : ''),
      ) +
      '</div><div>' +
      b('minus', '', 'zoom-out', '', 'aria-label="Afastar"') +
      b('plus', '', 'zoom-in', '', 'aria-label="Aproximar"') +
      b(
        'roof',
        '<span>Telhado</span>',
        'house',
        showRoof ? 'selected' : '',
        'aria-label="Telhado"',
      ) +
      b('save', 'Salvar', 'check', 'finish') +
      '</div></div>' +
      '<div class="tools"><div class="tabs">' +
      b(
        'cameraLote',
        '<span>Câmera</span>',
        'camera',
        cameraAberta ? 'selected' : '',
        'aria-label="Câmera"',
      ) +
      ['Construir', 'Cores', 'Móveis', 'Jardim']
        .map((n, j) => b('tab:' + j, n, '', !cameraAberta && tab === j ? 'selected' : ''))
        .join('') +
      '</div><div>' +
      tools +
      (!cameraAberta && tab > 1
        ? b('pick:erase', 'Apagar', 'trash-2', tool === 'erase' ? 'selected' : '')
        : '') +
      '</div><p>' +
      (cameraAberta
        ? 'Arraste para ajustar a vista. Use dois dedos para o zoom. Toque em Câmera para voltar.'
        : showRoof
          ? 'Prévia da casa. Toque no telhado para continuar.'
          : mark
            ? 'Toque no segundo ponto.'
            : picked >= 0 && ehMovel(tool)
              ? furniture[tool][1] + ' · Toque no novo lugar ou em Girar.'
              : hints[tool] ||
                (ehMovel(tool)
                  ? 'Toque para colocar. Arraste para mover a câmera.'
                  : 'Toque dentro de um cômodo para mudar o piso.')) +
      '</p></div>',
  )
  const list = $('#edit .tools>div:nth-child(2)')
  list.scrollLeft = scroll
  const select = picked >= 0 ? null : list.querySelector('.selected')
  if (picked >= 0) list.scrollLeft = 0
  if (select) {
    const r = select.getBoundingClientRect(),
      v = list.getBoundingClientRect()
    const margin = list.querySelector<HTMLElement>('.spin')?.offsetWidth || 0
    if (r.left < v.left + margin || r.right > v.right)
      list.scrollLeft += r.left - v.left - margin - 10
  }
}
