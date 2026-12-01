import {
  applyMoradaPlacement,
  isMoradaMiudeza,
  isMoradaTrophyTier,
  MORADA_CATALOG,
  MORADA_TROPHY_SHELF,
  type MoradaCatalog,
  type MoradaHouse,
  type MoradaInstance,
  type MoradaPiece,
  type MoradaPlacement,
  type MoradaSlot,
  type MoradaTarget,
  moradaBoundaryMargin,
  moradaFreeSpot,
  moradaMoveTarget,
  moradaPlaceTarget,
  moradaSetHeight,
  moradaSurfaces,
} from '@sistemazero/core/morada'

export interface MoradaPlacementSession {
  pieceId: string
  rotation: number
  base: MoradaInstance
  moving: boolean
  session: number
  drag?: boolean
  trophyAfterShelf?: string
}

/** A prévia e o pouso leem as edições atuais; só um giro explícito da peça na mão as substitui. */
export function currentMoradaPlacement(
  house: MoradaHouse,
  session: MoradaPlacementSession,
  target: MoradaTarget,
): MoradaPlacement | null {
  if (session.moving)
    return moradaMoveTarget(house, session.base.id, target, {
      ...(session.rotation !== session.base.rotation ? { rotation: session.rotation } : {}),
    })
  return moradaPlaceTarget(house, session.pieceId, target, {
    base: session.base,
    rotation: session.rotation,
  })
}

/** Preserva tudo fora do quarto, inclusive quando o jogo gravou durante a edição. */
export function replaceMoradaRoom(current: MoradaHouse, draft: MoradaHouse): MoradaHouse {
  const roomId = current.roomId
  return {
    ...current,
    pet: draft.pet,
    rooms: current.rooms.map((room) =>
      room.id === roomId ? (draft.rooms.find((r) => r.id === roomId) ?? room) : room,
    ),
    instances: [
      ...current.instances.filter((i) => i.roomId !== roomId),
      ...draft.instances.filter((i) => i.roomId === roomId),
    ],
  }
}

/** Remove também os objetos dentro dos nichos; a posse continua no inventário. */
export function removeMoradaInstance(house: MoradaHouse, id: string): MoradaHouse {
  const removed = new Set([id])
  let count = 0
  while (count !== removed.size) {
    count = removed.size
    for (const instance of house.instances)
      if (instance.parentId && removed.has(instance.parentId)) removed.add(instance.id)
  }
  return { ...house, instances: house.instances.filter((instance) => !removed.has(instance.id)) }
}

export function moradaFitsRoom(
  house: MoradaHouse,
  instance: MoradaInstance,
  catalog: MoradaCatalog = MORADA_CATALOG,
): boolean {
  const piece = catalog.pieces[instance.pieceId]
  const room = house.rooms.find((r) => r.id === house.roomId)
  if (!piece || !room) return false
  if (instance.parentId) return true
  // A mesma folga do servidor (`validateMoradaHouse`): a janela de Natal na borda troca de cor.
  const margin = moradaBoundaryMargin(piece)
  const cos = Math.cos(instance.rotation),
    sin = Math.sin(instance.rotation)
  return [piece.min[0], piece.max[0]].every((x) =>
    [piece.min[2], piece.max[2]].every(
      (z) =>
        Math.abs(instance.position[0] + x * cos + z * sin) <= room.size[0] / 2 + margin &&
        Math.abs(instance.position[2] - x * sin + z * cos) <= room.size[1] / 2 + margin,
    ),
  )
}

/**
 * "Em cima…" (01/12/2026): os móveis do quarto com lugar livre para a peça, com a colocação já
 * feita no primeiro lugar livre (vários por encaixe; não mais o centro). Nunca a própria peça nem o
 * que está em cima dela.
 */
export function moradaSurfaceOptions(
  house: MoradaHouse,
  child: MoradaInstance,
  catalog: MoradaCatalog = MORADA_CATALOG,
): { parent: MoradaInstance; slot: MoradaSlot; placement: MoradaPlacement }[] {
  // Um botão por móvel (a estante de 8 nichos não vira 8 botões iguais), no primeiro lugar livre.
  const byParent = new Map<string, ReturnType<typeof moradaSurfaces>>()
  for (const surface of moradaSurfaces(house, catalog, house.roomId, child.id)) {
    const list = byParent.get(surface.parentId) ?? []
    list.push(surface)
    byParent.set(surface.parentId, list)
  }
  const byId = new Map(house.instances.map((i) => [i.id, i]))
  return [...byParent].flatMap(([parentId, surfaces]) => {
    const parent = byId.get(parentId)
    if (!parent) return []
    const placement = moradaFreeSpot(house, child.pieceId, surfaces, {
      base: child,
      rotation: child.rotation,
      catalog,
    })
    const slot = catalog.pieces[parent.pieceId]?.slots.find(
      (s) => s.id === placement?.instance.slotId,
    )
    return placement && slot ? [{ parent, slot, placement }] : []
  })
}

/** Peça pequena (menos de 30 cm): ganha anel, nome e a lupa (01/12/2026). */
export function isSmallMoradaPiece(piece: MoradaPiece | undefined): boolean {
  return Boolean(piece && Math.max(...piece.size) < 0.3)
}

/**
 * O "tocar perto": a peça pequena mais próxima do toque, até `radius` pixels (16 no mouse, 24 no
 * dedo). Recebe as peças já projetadas na tela.
 */
export function nearestSmallMoradaPiece(
  points: readonly { id: string; x: number; y: number }[],
  click: { x: number; y: number },
  radius: number,
): string | null {
  let best: { id: string; d: number } | null = null
  for (const p of points) {
    const d = Math.hypot(p.x - click.x, p.y - click.y)
    if (d <= radius && (!best || d < best.d)) best = { id: p.id, d }
  }
  return best?.id ?? null
}

/** O ladrilho de troféu na loja (01/12/2026): um de cada na casa toda. */
export type TrophyTileState = 'locked' | 'available' | 'inRoom' | 'otherRoom'

export function moradaTrophyInstance(
  house: MoradaHouse,
  pieceId: string,
): MoradaInstance | undefined {
  return (
    house.instances.find((i) => i.pieceId === pieceId && i.roomId === house.roomId) ??
    house.instances.find((i) => i.pieceId === pieceId)
  )
}

export function trophyTileState(
  house: MoradaHouse,
  pieceId: string,
  allowed: boolean,
  catalog: MoradaCatalog = MORADA_CATALOG,
): TrophyTileState | null {
  if (!isMoradaTrophyTier(pieceId, catalog)) return null
  const placed = moradaTrophyInstance(house, pieceId)
  if (placed) return placed.roomId === house.roomId ? 'inRoom' : 'otherRoom'
  return allowed ? 'available' : 'locked'
}

/**
 * Para onde vai o troféu tocado na loja (01/12/2026): direto para a próxima vaga livre da vitrine
 * do quarto (de baixo para cima, da esquerda para a direita); sem vitrine, ela vem primeiro.
 */
export function nextTrophyPlacement(
  house: MoradaHouse,
  trophyId: string,
  catalog: MoradaCatalog = MORADA_CATALOG,
): { kind: 'shelf'; placement: MoradaPlacement } | { kind: 'no-shelf' } | { kind: 'full' } {
  const shelves = house.instances.filter(
    (i) => i.pieceId === MORADA_TROPHY_SHELF && i.roomId === house.roomId,
  )
  if (!shelves.length) return { kind: 'no-shelf' }
  const ids = new Set(shelves.map((s) => s.id))
  const surfaces = moradaSurfaces(house, catalog).filter((s) => ids.has(s.parentId))
  const placement = moradaFreeSpot(house, trophyId, surfaces, { catalog })
  return placement ? { kind: 'shelf', placement } : { kind: 'full' }
}

/** Só peça de parede e de teto muda de altura à mão; móvel de chão fica no chão (01/12/2026). */
export function moradaHeightAdjustable(
  piece: MoradaPiece | undefined,
  instance?: MoradaInstance,
): boolean {
  return !instance?.parentId && (piece?.mount === 'wall' || piece?.mount === 'ceiling')
}

/** A peça de parede ou de teto com a altura mudada (centro em passos de 10 cm), entre o chão e o alto. */
export function withMoradaHeight(
  house: MoradaHouse,
  instance: MoradaInstance,
  y: number,
  catalog: MoradaCatalog = MORADA_CATALOG,
): MoradaInstance {
  const piece = catalog.pieces[instance.pieceId]
  if (!piece || instance.parentId) return instance
  // O passo de 10 cm é do CENTRO da peça (o mesmo da colocação pela parede, `height` do core).
  const middle = (piece.min[1] + piece.max[1]) / 2
  return moradaSetHeight(house, instance, y + middle, catalog)
}

/** A vitrine e o troféu que a pediu entram na mesma casa e no mesmo passo de desfazer. */
export function completeMoradaPlacement(
  house: MoradaHouse,
  placement: MoradaPlacement,
  trophyAfterShelf?: string,
  catalog: MoradaCatalog = MORADA_CATALOG,
): { house: MoradaHouse; selected: MoradaInstance } {
  let next = applyMoradaPlacement(house, placement)
  let selected = placement.instance
  if (placement.instance.pieceId === MORADA_TROPHY_SHELF && trophyAfterShelf) {
    const spot = nextTrophyPlacement(next, trophyAfterShelf, catalog)
    if (spot.kind === 'shelf') {
      next = applyMoradaPlacement(next, spot.placement)
      selected = spot.placement.instance
    }
  }
  return { house: next, selected }
}

/** Os filtros da loja que a criança entende (01/12/2026). */
export type MoradaShopFilter = 'todos' | 'em-cima' | 'parede' | 'grandes'
export const MORADA_SHOP_FILTERS: { id: MoradaShopFilter; label: string }[] = [
  { id: 'todos', label: 'Todos' },
  { id: 'em-cima', label: 'Para pôr em cima' },
  { id: 'parede', label: 'Para a parede' },
  { id: 'grandes', label: 'Grandes' },
]
export function matchesMoradaShopFilter(piece: MoradaPiece, filter: MoradaShopFilter): boolean {
  if (filter === 'em-cima') return piece.mount === 'support'
  if (filter === 'parede') return piece.mount === 'wall'
  if (filter === 'grandes') return Math.max(...piece.size) >= 1
  return true
}

/** Miudeza fica fora da loja Kids, menos a que já é dela ou já está na casa (01/12/2026). */
export function hiddenFromKidsShop(
  piece: MoradaPiece,
  house: MoradaHouse | undefined,
  owned: ReadonlySet<string>,
): boolean {
  return (
    isMoradaMiudeza(piece) &&
    !owned.has(piece.id) &&
    !house?.instances.some((i) => i.pieceId === piece.id)
  )
}

/** A frase curta junto da peça na mão (01/12/2026). */
export function moradaDropHint(
  placement: MoradaPlacement | null,
  target: MoradaTarget | null,
  dragging: boolean,
  catalog: MoradaCatalog = MORADA_CATALOG,
  house?: MoradaHouse,
): { text: string; tone: 'ok' | 'erro' } | null {
  if (!placement || !target) return null
  if (!placement.valid) return { text: placement.reason ?? 'Aqui não dá.', tone: 'erro' }
  if (target.kind === 'surface') {
    const parent = house?.instances.find((i) => i.id === target.parentId)
    const label = parent ? catalog.pieces[parent.pieceId]?.label : undefined
    return {
      text: label ? `Solte em cima de ${label.toLocaleLowerCase('pt-BR')}` : 'Solte aqui em cima',
      tone: 'ok',
    }
  }
  return { text: dragging ? 'Solte para pôr' : 'Clique para pôr', tone: 'ok' }
}

/** O guia da primeira vez (01/12/2026): três cartões do Zappy, lembrados no aparelho. */
export const ROOM_GUIDE_KEY = 'sz:quarto:guia'
export type RoomGuideStep = 1 | 2 | 3
export const ROOM_GUIDE_TEXT: Record<RoomGuideStep, { text: string; detail: string }> = {
  1: { text: 'Escolha uma peça aqui na loja.', detail: 'Toque numa peça em Decorar.' },
  2: { text: 'Clique no chão para pôr.', detail: 'Verde: cabe. Vermelho: escolha outro lugar.' },
  3: {
    text: 'Segure a peça e arraste para mudar de lugar.',
    detail: 'Solte em cima de um móvel para pôr lá em cima.',
  },
}
export function readRoomGuide(storage: Pick<Storage, 'getItem'> | undefined): RoomGuideStep[] {
  try {
    const raw = storage?.getItem(ROOM_GUIDE_KEY)
    const value = raw ? (JSON.parse(raw) as unknown) : []
    return Array.isArray(value)
      ? value.filter((v): v is RoomGuideStep => v === 1 || v === 2 || v === 3)
      : []
  } catch {
    return []
  }
}
export function writeRoomGuide(
  storage: Pick<Storage, 'setItem'> | undefined,
  done: readonly RoomGuideStep[],
) {
  try {
    storage?.setItem(ROOM_GUIDE_KEY, JSON.stringify([...new Set(done)].sort()))
  } catch {
    // Sem armazenamento (aba privada), o guia vale só nesta página.
  }
}
export function nextRoomGuideStep(done: readonly RoomGuideStep[]): RoomGuideStep | null {
  return ([1, 2, 3] as const).find((step) => !done.includes(step)) ?? null
}
