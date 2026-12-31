import * as T from 'three'

const V = T.Vector3,
  { sin, cos, PI, hypot, max, min, abs, atan2 } = Math,
  TAU = PI * 2,
  clamp = (v: number, l: number, h: number) => max(l, min(h, v)),
  mix = (a: number, b: number, t: number) => a + (b - a) * t,
  smooth = (t: number) => {
    const n = clamp(t, 0, 1)
    return n * n * (3 - 2 * n)
  }

export { abs, atan2, clamp, cos, hypot, max, min, mix, PI, sin, smooth, TAU, V }
