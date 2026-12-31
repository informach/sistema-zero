import {
  applyMoradaPlacement,
  type MoradaHouse,
  type MoradaInstance,
  type MoradaPlacement,
  type MoradaTarget,
  type MoradaVector,
  moradaInstanceWorld,
} from '@sistemazero/avatar-quarto/morada/catalog'
import { colocarPecaAtual } from '../sistemas/morada-editor'

/** A peça em andamento: nova (sem `base`) ou movida (com a peça de antes); `drag` = arrastando. */
export interface PecaNaMao {
  base: MoradaInstance
  drag: boolean
}
type Colocacao = MoradaPlacement & {
  origin: [number, number, number]
  world: { position: MoradaVector; rotation: number } | null
}

/**
 * O modo construção compartilhado com o quarto da plataforma (26/11/2026; alvos de 01/12/2026,
 * `moradaPlaceTarget` do core): num cômodo, a peça cai pelas mesmas regras do Meu quarto (janela e
 * porta grudam na parede e abrem o vão, quadro na face de dentro na altura do ponteiro, enfeite em
 * cima de mesa e estante, móvel de chão sempre no chão). No quintal segue a grade de antes.
 */

export function preverColocacao(
  current: MoradaHouse | null | undefined,
  roomId: string,
  pieceId: string,
  rotation: number,
  moving: PecaNaMao | null,
  at: MoradaTarget,
): Colocacao | null {
  const room = current?.rooms.find((r) => r.id === roomId)
  if (!current || !room || !pieceId) return null
  const result = colocarPecaAtual(current, pieceId, at, {
    rotation,
    roomId: room.id,
    ...(moving ? { movingId: moving.base.id } : {}),
  })
  if (!result) return null
  const world = result.instance.parentId
    ? moradaInstanceWorld(applyMoradaPlacement(current, result), result.instance.id)
    : null
  return { ...result, origin: [room.origin[0], room.origin[1], room.origin[2]], world }
}

export function confirmarColocacao(
  house: MoradaHouse,
  placement: Colocacao,
  pendingBehavior: string | undefined,
  moving: PecaNaMao | null,
  editar: (casa: MoradaHouse) => boolean,
) {
  if (!placement.valid) return null
  const { origin: _o, world: _w, ...result } = placement
  const instance =
    pendingBehavior && !moving ? { ...result.instance, behavior: pendingBehavior } : result.instance
  const currentInstance = moving ? house.instances.find((i) => i.id === moving.base.id) : undefined
  const same =
    currentInstance &&
    JSON.stringify(currentInstance) === JSON.stringify(instance) &&
    !result.replace

  if (same || editar(applyMoradaPlacement(house, { ...result, instance }))) return instance.id
  return null
}
