'use client'

import {
  isMoradaTrophyTier,
  MORADA_CATALOG,
  type MoradaHouse,
  type MoradaPiece,
  moradaFileUrl,
  moradaInstanceWorld,
  moradaPrice,
  moradaRemove,
} from '@sistemazero/core/morada'
import { CenaDoQuarto } from './cena-do-quarto'
import {
  moradaHeightAdjustable,
  moradaTrophyInstance,
  trophyTileState,
} from './morada-editor-model'
import type {
  MoradaRoomControls,
  ParteDaPeca,
  PecaDoQuarto,
  PecaEscolhida,
} from './morada-room-controls'
import { comLuz, comSuperficie, comTema } from './morada-room-looks'
import { moradaTrophyHint } from './morada-trophy-hint'
import { coresQueMudam, nomeDaParte, nomeDaPeca } from './quarto-textos'
import { ROOM_ZOOM_MAX } from './room-zoom'
import { FILTER_TABS, type MoradaRoomEditor } from './use-morada-room'

const pecaDe = (id: string): MoradaPiece | undefined => MORADA_CATALOG.pieces[id]
const nomeDe = (id: string) => nomeDaPeca(pecaDe(id)?.label ?? 'Peça')
const figuraDe = (id: string) => moradaFileUrl(pecaDe(id)?.thumb ?? '')

/** As duas versões do quarto, paradas, para a pessoa comparar. */
const retrato = (house: MoradaHouse) => (
  <CenaDoQuarto house={house} staticView showGrid={false} className="size-full" />
)

/** As partes que mudam sozinhas: cada cor do modelo e cada material com cor ou textura próprias. */
function partesDaPeca({ selected, selectedPiece }: MoradaRoomEditor): ParteDaPeca[] {
  if (!selected || !selectedPiece) return []
  return [
    ...selectedPiece.colors.map((id) => ({
      id: `cor:${id}`,
      nome: nomeDaParte(id),
      cor: selected.colors?.[id] ?? MORADA_CATALOG.palette[id]?.hex ?? null,
    })),
    ...selectedPiece.materials
      .filter(({ name }) => name !== 'atlas')
      .map(({ name }) => ({
        id: `material:${name}`,
        nome: nomeDaParte(name),
        cor: selected.materials?.[name]?.color ?? null,
        textura: selected.materials?.[name]?.texture ?? null,
      })),
  ]
}

/** Os móveis que aceitam a peça em cima, um botão para cada, com o de agora na frente. */
function apoiosDaPeca({ selected, surfaces, draft }: MoradaRoomEditor): PecaEscolhida['apoios'] {
  const agora = draft?.instances.find((i) => i.id === selected?.parentId)
  const outros = surfaces.map(({ parent }) => parent).filter(({ id }) => id !== agora?.id)
  return [...(agora ? [agora] : []), ...outros].map(({ id, pieceId }) => ({
    id,
    nome: nomeDe(pieceId),
    figura: figuraDe(pieceId),
    aqui: id === agora?.id,
  }))
}

/** O que a tela do Kids vê do quarto: os dados com nome de gente e os gestos. */
export function controlesDoQuarto(
  quarto: MoradaRoomEditor,
  trophyHints?: Readonly<Record<string, string>>,
): MoradaRoomControls {
  const { editor, draft, room, locked, owned, placed, selected, selectedPiece, placing } = quarto
  const { commit, updateSelected, askZoom, zoomFactor, copiedLook, placingPiece, placement } =
    quarto
  const cores = selectedPiece ? coresQueMudam(selectedPiece.colors) : []
  const [corAgora] = cores
  const aqui = new Set(placed.map((i) => i.pieceId))
  // Aproximar e afastar miram a peça escolhida.
  const alvo = selected && draft ? moradaInstanceWorld(draft, selected.id)?.position : undefined
  const longe = zoomFactor <= 1.01

  const naLoja = (piece: MoradaPiece): PecaDoQuarto => {
    const price = moradaPrice(piece.id)
    const mine = owned.has(piece.id)
    const trophy = draft ? trophyTileState(draft, piece.id, mine) : null
    return {
      id: piece.id,
      nome: nomeDe(piece.id),
      figura: figuraDe(piece.id),
      situacao:
        trophy === 'otherRoom'
          ? 'outro'
          : mine
            ? 'minha'
            : price.tier === 'coins'
              ? 'preco'
              : 'presa',
      preco: price.tier === 'coins' ? price.price : 0,
      dica: mine ? '' : moradaTrophyHint(piece.id, false, trophyHints),
      usando: piece.kind === 'pet' ? draft?.pet === piece.id : aqui.has(piece.id),
    }
  }
  const revestimento = (nomes: string[]) => {
    for (const i of draft?.instances ?? []) {
      if (i.roomId !== draft?.roomId) continue
      for (const nome of nomes) if (i.materials?.[nome]) return i.materials[nome] ?? null
    }
    return null
  }
  const outroVisual =
    copiedLook &&
    selected &&
    copiedLook.from !== selected.id &&
    JSON.stringify([copiedLook.colors, copiedLook.materials]) !==
      JSON.stringify([selected.colors, selected.materials])

  return {
    carga: draft ? 'ready' : editor.status === 'error' ? 'error' : 'loading',
    abrirDeNovo: () => void editor.load(),
    saldo: editor.wallet
      ? { moedas: editor.wallet.balance, semLimite: editor.wallet.unlimited }
      : null,
    guardar: editor.saveState,
    guardarAgora: () => void editor.save(),
    porGravar: editor.dirty,
    recado: editor.message,
    limparRecado: () => editor.setMessage(''),
    naoCoube: quarto.dropNotice?.text ?? null,
    versoes:
      editor.conflict && draft
        ? {
            nova: retrato(editor.conflict.house),
            daqui: retrato(draft),
            escolher: (manterDaqui) => {
              editor.resolveConflict(manterDaqui)
              // A frase do editor manda "salvar novamente"; aqui o quarto se guarda sozinho.
              editor.setMessage('')
            },
          }
        : null,
    desfazer: quarto.undo,
    refazer: quarto.redo,

    naMao:
      placing && placingPiece
        ? {
            id: placingPiece.id,
            nome: nomeDaPeca(placingPiece.label),
            onde: placingPiece.mount,
            problema: placement && !placement.valid ? (placement.reason ?? 'Aqui não dá.') : null,
          }
        : null,
    largar: () => {
      quarto.setPlacing(null)
      quarto.setTarget(null)
      quarto.setSelectedId(null)
    },
    peca:
      selected && selectedPiece && !placing
        ? {
            id: selected.id,
            nome: nomeDaPeca(selectedPiece.label),
            figura: moradaFileUrl(selectedPiece.thumb),
            onde: selected.parentId ? 'support' : selectedPiece.mount,
            emCimaDe:
              draft?.instances
                .filter((i) => i.id === selected.parentId)
                .map((i) => nomeDe(i.pieceId))[0] ?? null,
            cor: corAgora
              ? (selected.colors?.[corAgora] ?? MORADA_CATALOG.palette[corAgora]?.hex ?? null)
              : null,
            trocaCor: cores.length > 0,
            copia: !isMoradaTrophyTier(selected.pieceId),
            altura: moradaHeightAdjustable(selectedPiece, selected),
            partes: partesDaPeca(quarto),
            apoios: apoiosDaPeca(quarto),
          }
        : null,
    escolher: (id) => {
      const instance = draft?.instances.find((i) => i.id === id)
      if (instance) quarto.select(instance)
    },
    soltar: () => {
      quarto.setSelectedId(null)
      // A lupa da peça pequena volta para o quarto inteiro.
      if (!longe) askZoom('reset')
    },
    pegarNaMao: () => selected && quarto.startPlacing(selected.pieceId, selected, true),
    mover: (direcao) => {
      const naParede = !selected?.parentId && selectedPiece?.mount === 'wall'
      if (direcao === 'esquerda') naParede ? quarto.slide(-1) : quarto.move(0, -0.5)
      else if (direcao === 'direita') naParede ? quarto.slide(1) : quarto.move(0, 0.5)
      else quarto.move(2, direcao === 'tras' ? -0.5 : 0.5)
    },
    subir: () => quarto.changeHeight(0.1),
    descer: () => quarto.changeHeight(-0.1),
    virar: quarto.rotate,
    maisUma: quarto.duplicate,
    tirar: quarto.remove,
    paraOChao: quarto.dropToFloor,
    porEmCimaDe: quarto.stackOn,

    pintar: (cor) => {
      if (!selected || !cores.length) return
      const colors = { ...selected.colors }
      for (const nome of cores) {
        if (cor) colors[nome] = cor
        else delete colors[nome]
      }
      updateSelected({ colors: Object.keys(colors).length ? colors : undefined })
    },
    vestir: (parte, valor) => {
      const [tipo, nome = ''] = parte.split(/:(.*)/s)
      if (!selected || !nome) return
      if (tipo === 'cor') {
        if (valor.color) updateSelected({ colors: { ...selected.colors, [nome]: valor.color } })
      } else updateSelected({ materials: { ...selected.materials, [nome]: valor } })
    },
    comoVeio: () => updateSelected({ colors: undefined, materials: undefined }),
    copiarCores: quarto.copyLook,
    colarCores: outroVisual ? quarto.pasteLook : null,

    loja: {
      aba: quarto.tab,
      abrir: (aba) => {
        quarto.setTab(aba)
        quarto.setQuery('')
      },
      pecas: quarto.filtered.map(naLoja),
      temFiltro: FILTER_TABS.has(quarto.tab),
      filtro: quarto.shopFilter,
      filtrar: quarto.setShopFilter,
      busca: quarto.query,
      buscar: quarto.setQuery,
      pegar: (id) => {
        const piece = pecaDe(id)
        if (!piece || locked || editor.buying) return
        const { situacao, usando } = naLoja(piece)
        if (situacao === 'preco') return quarto.setToBuy(piece)
        if (situacao !== 'minha') return
        // Troféu é um de cada: o que já está no quarto é escolhido, não posto de novo.
        const posto = usando && isMoradaTrophyTier(id) && draft && moradaTrophyInstance(draft, id)
        if (posto) quarto.select(posto)
        else quarto.place(piece)
      },
      semBichinho: draft?.pet ? () => commit((h) => ({ ...h, pet: null })) : null,
    },
    compra: quarto.toBuy
      ? {
          nome: nomeDaPeca(quarto.toBuy.label),
          figura: moradaFileUrl(quarto.toBuy.thumb),
          preco: moradaPrice(quarto.toBuy.id).price,
          ocupado: Boolean(editor.buying),
        }
      : null,
    desistir: () => quarto.setToBuy(null),
    comprar: () => void quarto.confirmBuy(),

    clima: room?.lighting ?? 'dia',
    mudarClima: (id) => commit(comLuz(id)),
    mudarTema: (id) => commit(comTema(id)),
    revestir: (onde, valor) => commit(comSuperficie(onde, valor)),
    revestido: { piso: revestimento(['piso']), parede: revestimento(['face_a', 'face_b']) },
    pegarConstrucao: (id) => quarto.startPlacing(id),
    noQuarto: placed.map(({ id, pieceId }) => ({
      id,
      nome: nomeDe(pieceId),
      figura: figuraDe(pieceId),
    })),
    guardarTudo: () => {
      // As paredes, o chão, as portas e as janelas ficam: são o próprio quarto.
      commit((h) =>
        placed.reduce(
          (casa, i) =>
            casa.instances.some((x) => x.id === i.id) ? moradaRemove(casa, i.id) : casa,
          h,
        ),
      )
      quarto.setSelectedId(null)
    },

    passo: quarto.guideStep,
    fecharGuia: quarto.endGuide,
    paredes: { agora: quarto.wallsMode, mudar: quarto.setWallsMode },
    grade: { aVista: quarto.showGrid, mudar: () => quarto.setShowGrid(!quarto.showGrid) },
    girarVista: () => askZoom('turn'),
    aproximar: zoomFactor < ROOM_ZOOM_MAX - 0.01 ? () => askZoom('in', { target: alvo }) : null,
    afastar: longe ? null : () => askZoom('out', { target: alvo }),
    verTudo: () => askZoom('reset'),
    tirarFoto: async () => quarto.photoRef.current?.() ?? null,
  }
}
