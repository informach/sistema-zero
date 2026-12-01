/**
 * O zoom do quarto Kids (26/11/2026), fora da cena para a tela não importar o three.js (a cena
 * chega por `next/dynamic`). O quarto inteiro na tela é o zoom 1. Desde 01/12/2026 dá para chegar
 * até 8x mais perto (com 3x, um brinquedo de 10 cm ficava com uns 15 px).
 */
export const ROOM_ZOOM_MAX = 8
export const ROOM_ZOOM_STEP = 1.35
/** O zoom da "lupa" que vai até uma peça pequena posta ou escolhida. */
export const ROOM_FOCUS_ZOOM = 4

/**
 * Um pedido dos botões de zoom; o `id` muda a cada toque (o mesmo botão duas vezes conta duas).
 * `target` (ponto do cômodo) leva o centro da vista até ele antes do zoom: a peça escolhida, nos
 * botões, e a peça pequena, na lupa (`focus`, com o `factor` de zoom).
 */
export interface RoomZoomRequest {
  id: number
  kind: 'in' | 'out' | 'reset' | 'focus'
  target?: [number, number, number]
  factor?: number
}
