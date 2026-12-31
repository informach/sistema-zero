import { leito } from '../aguas'
import * as A from '../motor'
import type { Patamar } from './montagem'

const { max, min, abs, hypot } = Math
const mix = (a: number, b: number, t: number) => a + (b - a) * t
function smooth(t: number) {
  const n = max(0, min(1, t))
  return n * n * (3 - 2 * n)
}

export function relevoDasIlhas(
  flats: readonly Patamar[],
  geo: ReadonlyArray<(typeof A.ARQUIPELAGO)[number]>,
  island: (z: number) => number,
  offset: (i: number) => number,
) {
  return function land(x: number, z: number) {
    let i = island(z),
      v = z - offset(i),
      h = A.alturaDoTerritorio(geo[i]!, x, v)
    if (abs(x) < 56 && abs(v - 36) < 70)
      h = mix(i ? 19 : 6.2, h, smooth(max((abs(x) - 33) / 22, (abs(v - 36) - 40) / 28)))
    if (i && abs(x - 10) < 36 && abs(v + 10) < 38)
      h = mix(19, h, smooth(max((abs(x - 10) - 20) / 16, (abs(v + 10) - 21) / 17)))
    for (const f of flats) {
      if (f.i !== i || abs(x - f.x) > f.r + 8 || abs(v - f.z) > f.r + 8) continue
      const d = hypot(x - f.x, v - f.z)
      h = mix(f.h, h, smooth((d - f.r) / 8))
    }
    if (!i) {
      const borda = max(abs(x - 72) - 38, abs(z - 19) - 39)
      if (borda < 6) h = mix(6.2, h, smooth(borda / 6))
    }
    if (i) {
      const r = hypot((x + 92) * 0.78, v + 62)
      h = mix(14, h, smooth((r - 25) / 15))
    }
    return leito(x, z, h)
  }
}
