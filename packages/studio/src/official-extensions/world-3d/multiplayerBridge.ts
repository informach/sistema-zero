/**
 * A PONTE do Mundo 3D no kernel (MP-38, 28/12/2026): o tabuleiro em arco em que a pessoa anda no
 * jogo individual vira uma malha parada (`packed-trimesh`).
 *
 * No motor (`world-3d/runtime.ts`), `buildBridge(x1, z1, x2, z2, w)` guarda a largura entre 2 e
 * 12 m e as alturas das pontas no chão de então mais 20 cm; o `heightAtDrive` põe, em todo ponto a
 * menos de `w / 2` do segmento, o tabuleiro na altura
 *
 *     y(t) = y1 + (y2 − y1)·t + 1,2·sen(π·t),
 *
 * com `t` a projeção do ponto no segmento, presa entre 0 e 1 (`segDist`). Por isso o tabuleiro é a
 * faixa do segmento (a curva em `t`, reta na largura) e duas meias-luas nas pontas, na altura da
 * ponta (`t` preso em 0 e em 1). Aqui:
 *
 * - a faixa vai em `BRIDGE_SEGMENTS` trechos: a curva entre dois trechos se afasta da reta no máximo
 *   1,2·π²/(8·64²) = 0,36 mm (a parte linear é exata);
 * - cada meia-lua vai num leque de `BRIDGE_CAP_SEGMENTS` fatias, inscrito: na borda, o leque fica
 *   no máximo w/2·(1 − cos(π/64)) ≤ 7,3 mm para dentro do círculo do motor (12 m de largura);
 * - as alturas das pontas saem do chão da foto (a grade em que o motor anda, `world3dFieldHeight`),
 *   como o `heightAt` do motor quando a ponte é montada (depois do terreno, pelo `buildDecor`).
 *
 * O que fica diferente do jogo individual, medido em `world3dBridgeParity.test.ts`: no motor o
 * tabuleiro só conta para quem está a menos de 80 cm abaixo dele (o barco passa por baixo e quem
 * vem do lado sobe até 80 cm); no kernel a malha é sólida dos dois lados.
 */
import type { World3dBridgeExport } from './multiplayerField'

/** Trechos da faixa do tabuleiro. */
export const BRIDGE_SEGMENTS = 64
/** Fatias de cada meia-lua das pontas. */
export const BRIDGE_CAP_SEGMENTS = 32
/** A curva do arco (o `Math.sin(t * Math.PI) * 1.2` do motor). */
export const BRIDGE_ARCH = 1.2
/** Quanto o tabuleiro fica acima do chão nas pontas (o `+ 0.2` do motor). */
export const BRIDGE_LIFT = 0.2

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))
const num = (value: unknown, fallback: number) =>
  typeof value === 'number' && Number.isFinite(value) ? value : fallback

/** A ponte como o motor a guarda (largura presa e alturas das pontas). */
export interface World3dBridgeDeck {
  readonly x1: number
  readonly z1: number
  readonly x2: number
  readonly z2: number
  readonly w: number
  readonly y1: number
  readonly y2: number
}

export function world3dBridgeDeck(
  bridge: World3dBridgeExport,
  groundAt: (x: number, z: number) => number,
): World3dBridgeDeck {
  const x1 = num(bridge.x1, 0),
    z1 = num(bridge.z1, 0),
    x2 = num(bridge.x2, 20),
    z2 = num(bridge.z2, 20)
  return {
    x1,
    z1,
    x2,
    z2,
    w: clamp(num(bridge.w, 4), 2, 12),
    y1: groundAt(x1, z1) + BRIDGE_LIFT,
    y2: groundAt(x2, z2) + BRIDGE_LIFT,
  }
}

/** A altura do tabuleiro em (x, z), ou `null` fora dele: a conta do `heightAtDrive` do motor. */
export function world3dBridgeDeckHeight(
  deck: World3dBridgeDeck,
  x: number,
  z: number,
): number | null {
  const dx = deck.x2 - deck.x1,
    dz = deck.z2 - deck.z1,
    len2 = dx * dx + dz * dz
  const t = clamp(len2 > 0 ? ((x - deck.x1) * dx + (z - deck.z1) * dz) / len2 : 0, 0, 1)
  const ex = x - (deck.x1 + dx * t),
    ez = z - (deck.z1 + dz * t)
  if (Math.sqrt(ex * ex + ez * ez) > deck.w / 2) return null
  return deck.y1 + (deck.y2 - deck.y1) * t + Math.sin(t * Math.PI) * BRIDGE_ARCH
}

/** Os triângulos do tabuleiro (nove números por triângulo, em metros). */
export function world3dBridgeTriangles(deck: World3dBridgeDeck): number[] {
  const dx = deck.x2 - deck.x1,
    dz = deck.z2 - deck.z1,
    length = Math.hypot(dx, dz)
  const out: number[] = []
  const half = deck.w / 2
  const y = (t: number) => deck.y1 + (deck.y2 - deck.y1) * t + Math.sin(t * Math.PI) * BRIDGE_ARCH
  // Ponte de comprimento zero: só o círculo da ponta (t = 0 em todo lugar).
  const ux = length > 0 ? dx / length : 1,
    uz = length > 0 ? dz / length : 0
  const px = -uz * half,
    pz = ux * half
  if (length > 0)
    for (let i = 0; i < BRIDGE_SEGMENTS; i++) {
      const t0 = i / BRIDGE_SEGMENTS,
        t1 = (i + 1) / BRIDGE_SEGMENTS
      const ax = deck.x1 + dx * t0,
        az = deck.z1 + dz * t0,
        bx = deck.x1 + dx * t1,
        bz = deck.z1 + dz * t1
      const ya = y(t0),
        yb = y(t1)
      out.push(ax - px, ya, az - pz, ax + px, ya, az + pz, bx - px, yb, bz - pz)
      out.push(bx - px, yb, bz - pz, ax + px, ya, az + pz, bx + px, yb, bz + pz)
    }
  // As meias-luas: na ponta 1, o lado de trás (−u); na ponta 2, o da frente (+u).
  const cap = (cx: number, cz: number, cy: number, sign: number) => {
    for (let k = 0; k < BRIDGE_CAP_SEGMENTS; k++) {
      const a0 = (Math.PI * k) / BRIDGE_CAP_SEGMENTS,
        a1 = (Math.PI * (k + 1)) / BRIDGE_CAP_SEGMENTS
      // De +p a −p passando por sign·u.
      const point = (a: number) => [
        cx + (px / half) * half * Math.cos(a) + sign * ux * half * Math.sin(a),
        cy,
        cz + (pz / half) * half * Math.cos(a) + sign * uz * half * Math.sin(a),
      ]
      out.push(cx, cy, cz, ...point(a0), ...point(a1))
    }
  }
  cap(deck.x1, deck.z1, deck.y1, -1)
  cap(deck.x2, deck.z2, deck.y2, 1)
  if (length === 0) cap(deck.x1, deck.z1, deck.y1, 1)
  return out
}
