/**
 * O editor da casa do jogo com as mesmas regras do Meu quarto Kids (01/12/2026, proposta "Montar o
 * quarto"): nomes de encaixe que a criança entende, a altura em passos de 10 cm só para peça de
 * parede e de teto, apoiar e tirar do apoio procurando o lugar livre, e as abas da bandeja do core.
 * Puro: a tela (`interface/morada.tsx`) só chama.
 */
import {
  MORADA_CATALOG,
  type MoradaCatalog,
  type MoradaHouse,
  type MoradaInstance,
  type MoradaPiece,
  type MoradaPlacement,
  type MoradaTarget,
  type MoradaTrayTab,
  moradaFloorSpotNear,
  moradaFreeSpot,
  moradaInstanceWorld,
  moradaMoveTarget,
  moradaPlaceTarget,
  moradaSetHeight,
  moradaSurfaces,
  moradaTrayTab,
} from '@sistemazero/avatar-quarto/morada/catalog'

/** Quantas peças a bandeja mostra de cada vez ("Mostrar mais" traz as seguintes). */
export const BANDEJA_POR_VEZ = 60

/** As abas do core dentro da ferramenta Móveis (a mesma divisão do Meu quarto). */
export const ABAS_DOS_MOVEIS: readonly { id: MoradaTrayTab | ''; rotulo: string }[] = [
  { id: '', rotulo: 'Todos' },
  { id: 'moveis', rotulo: 'Móveis' },
  { id: 'enfeites', rotulo: 'Enfeites' },
  { id: 'plantas', rotulo: 'Plantas' },
  { id: 'luzes', rotulo: 'Luzes' },
  { id: 'trofeus', rotulo: 'Troféus' },
]

/** A ferramenta Móveis não mostra parede nem piso (eles têm ferramenta própria). */
export function entraNosMoveis(piece: MoradaPiece, aba: MoradaTrayTab | ''): boolean {
  const tab = moradaTrayTab(piece)
  if (tab === 'parede' || tab === 'piso' || tab === 'bichinho') return false
  return !aba || tab === aba
}

/** "tampo", "prateleira 2": o nome do encaixe sem o `slot_` e sem sublinhado. */
export function nomeDoEncaixe(slotId: string): string {
  return slotId
    .replace(/^slot_/, '')
    .replaceAll('_', ' ')
    .trim()
}

/** O rótulo de um lugar para apoiar: o móvel e, quando ele tem mais de um, qual encaixe. */
export function rotuloDoApoio(
  parent: MoradaInstance,
  slotId: string,
  catalog: MoradaCatalog = MORADA_CATALOG,
): string {
  const piece = catalog.pieces[parent.pieceId]
  const label = piece?.label ?? 'Móvel'
  const usable = (piece?.slots ?? []).filter((s) => !s.part)
  return usable.length > 1 ? `${label} · ${nomeDoEncaixe(slotId)}` : label
}

/** Os lugares onde a peça escolhida pode ser apoiada (sem gaveta), um por encaixe. */
export function apoiosDaPeca(
  house: MoradaHouse,
  instance: MoradaInstance,
  catalog: MoradaCatalog = MORADA_CATALOG,
): { value: string; label: string; parentId: string; slotId: string }[] {
  const roomId = instance.roomId ?? house.roomId
  const byId = new Map(house.instances.map((i) => [i.id, i]))
  return moradaSurfaces(house, catalog, roomId, instance.id).flatMap((s) => {
    const parent = byId.get(s.parentId)
    return parent
      ? [
          {
            value: `${s.parentId}|${s.slotId}`,
            label: rotuloDoApoio(parent, s.slotId, catalog),
            parentId: s.parentId,
            slotId: s.slotId,
          },
        ]
      : []
  })
}

/** Apoiar num encaixe: o primeiro lugar livre dele (não mais o centro, que afundava ou encostava). */
export function apoiarNoEncaixe(
  house: MoradaHouse,
  instance: MoradaInstance,
  surface: { parentId: string; slotId: string },
  catalog: MoradaCatalog = MORADA_CATALOG,
): MoradaPlacement | { valid: false; reason: string } {
  const roomId = instance.roomId ?? house.roomId
  const surfaces = moradaSurfaces(house, catalog, roomId, instance.id).filter(
    (s) => s.parentId === surface.parentId && s.slotId === surface.slotId,
  )
  const spot = moradaFreeSpot(house, instance.pieceId, surfaces, { base: instance, catalog })
  return spot ?? { valid: false, reason: 'Não cabe aqui em cima.' }
}

/** Tirar do apoio: o primeiro lugar de chão livre em volta do móvel. */
export function descerParaOChao(
  house: MoradaHouse,
  instance: MoradaInstance,
  catalog: MoradaCatalog = MORADA_CATALOG,
): MoradaPlacement | { valid: false; reason: string } {
  const world = moradaInstanceWorld(house, instance.id, catalog)
  const near: [number, number] = world ? [world.position[0], world.position[2]] : [0, 0]
  const { parentId: _p, slotId: _s, ...base } = instance
  const spot = moradaFloorSpotNear(house, instance.pieceId, near, {
    base,
    catalog,
    roomId: instance.roomId ?? house.roomId,
  })
  return spot ?? { valid: false, reason: 'Não achei lugar livre no chão perto daqui.' }
}

/** Só peça de parede e de teto muda de altura (móvel de chão fica no chão). */
export function alturaAjustavel(piece: MoradaPiece | undefined): boolean {
  return piece?.mount === 'wall' || piece?.mount === 'ceiling'
}

/**
 * A peça com o CENTRO na altura `y + passo`, arredondado a 10 cm e preso entre o chão e o alto da
 * parede do cômodo. A mesma régua do Meu quarto Kids.
 */
export function comAltura(
  house: MoradaHouse,
  instance: MoradaInstance,
  delta: number,
  catalog: MoradaCatalog = MORADA_CATALOG,
): MoradaInstance {
  const piece = catalog.pieces[instance.pieceId]
  if (!piece || !alturaAjustavel(piece) || instance.parentId) return instance
  const middle = (piece.min[1] + piece.max[1]) / 2
  return moradaSetHeight(house, instance, instance.position[1] + middle + delta, catalog)
}

/** Mover usa a peça da casa atual, incluindo edições feitas enquanto ela estava na mão. */
export function colocarPecaAtual(
  house: MoradaHouse,
  pieceId: string,
  target: MoradaTarget,
  options: { roomId: string; rotation: number; movingId?: string },
): MoradaPlacement | null {
  const base = options.movingId
    ? house.instances.find((i) => i.id === options.movingId && i.pieceId === pieceId)
    : undefined
  if (options.movingId && !base) return null
  if (base) return moradaMoveTarget(house, base.id, target, { roomId: options.roomId })
  return moradaPlaceTarget(house, pieceId, target, {
    roomId: options.roomId,
    rotation: options.rotation,
  })
}

/** A altura do centro da peça, em metros, para mostrar ("1,60 m"). */
export function alturaDoCentro(
  instance: MoradaInstance,
  catalog: MoradaCatalog = MORADA_CATALOG,
): string {
  const piece = catalog.pieces[instance.pieceId]
  const middle = piece ? (piece.min[1] + piece.max[1]) / 2 : 0
  return `${(instance.position[1] + middle).toFixed(2).replace('.', ',')} m`
}

/**
 * O projeto conquistado que uma peça de função representa (a geladeira da ferramenta Objetos já
 * entra com a função, como pelos Projetos conquistados), ou `undefined`.
 */
export function funcaoDaPeca(
  pieceId: string,
  funcoes: Readonly<Record<string, string>>,
  conquistados: Readonly<Record<string, unknown>>,
  house: MoradaHouse,
): string | undefined {
  for (const [id, piece] of Object.entries(funcoes))
    if (
      piece === pieceId &&
      conquistados[id] &&
      !house.instances.some((i) => i.behavior === `objeto:${id}`)
    )
      return `objeto:${id}`
  return undefined
}
