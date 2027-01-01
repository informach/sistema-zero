import { efeitos, SR, sample } from './motor.js'

export const nomes = [...efeitos, 'Impacto']
export const iniciais = nomes.length
export const listaDeSons = (p) => p.laboratorio ?? Array(iniciais).fill(null)
export const ultimoSom = (p) => (listaDeSons(p).length > iniciais ? listaDeSons(p).length - 1 : 2)
export function nomeLivre(bank, base) {
  const usados = new Set(bank.map((som, i) => som?.nome ?? nomes[i]))
  let i = 1
  while (usados.has(`${base} ${i}`)) i++
  return `${base} ${i}`
}
export function emBranco() {
  return {
    ...nova(),
    amplitude: [
      [0, 80],
      [1, 80],
    ],
  }
}

import { modos, ondas } from '@sistemazero/core/activity-games/sonora'

export { modos, ondas }
export const limitar = (x, a, b) => Math.max(a, Math.min(b, x))
export const nova = () => ({
  onda: 'Seno',
  duracao: 500,
  volume: 75,
  muda: false,
  frequencia: [
    [0, 440],
    [1, 440],
  ],
  amplitude: [
    [0, 0],
    [0.08, 90],
    [0.72, 65],
    [1, 0],
  ],
  modo: 'Linear',
  forma: 'Linear',
  filtro: 100,
  eco: 0,
  distorcao: 0,
})
export function modelo(i, antigo) {
  const base = [
    {
      duracao: 380,
      frequencia: [
        [0, 260],
        [0.35, 420],
        [1, 1070],
      ],
      amplitude: [
        [0, 0],
        [0.5, 95],
        [1, 0],
      ],
      forma: 'Suave',
    },
    {
      duracao: 520,
      modo: 'Degraus',
      frequencia: [
        [0, 860],
        [0.24, 1280],
        [1, 1280],
      ],
      amplitude: [
        [0, 85],
        [0.23, 30],
        [0.24, 90],
        [1, 0],
      ],
    },
    {
      onda: 'Serra',
      duracao: 750,
      frequencia: [
        [0, 2400],
        [0.32, 930],
        [0.7, 280],
        [1, 90],
      ],
      amplitude: [
        [0, 0],
        [0.04, 90],
        [0.38, 65],
        [0.77, 20],
        [1, 0],
      ],
      filtro: 85,
      eco: 15,
    },
    {
      duracao: 280,
      frequencia: [
        [0, 230],
        [0.2, 570],
        [1, 1020],
      ],
      amplitude: [
        [0, 0],
        [0.45, 78],
        [1, 0],
      ],
      forma: 'Suave',
    },
    {
      onda: 'Triângulo',
      duracao: 910,
      modo: 'Degraus',
      frequencia: [
        [0, 590],
        [0.17, 885],
        [0.33, 1180],
        [0.5, 1475],
        [1, 1475],
      ],
      eco: 28,
    },
    {
      onda: 'Quadrada',
      duracao: 480,
      modo: 'Degraus',
      frequencia: [
        [0, 330],
        [0.2, 195],
        [0.4, 420],
        [0.6, 285],
        [0.8, 340],
        [1, 340],
      ],
      filtro: 66,
    },
    {
      duracao: 430,
      frequencia: [
        [0, 250],
        [0.15, 75],
        [1, 36],
      ],
      amplitude: [
        [0, 100],
        [0.3, 32],
        [1, 0],
      ],
      distorcao: 32,
    },
    {},
  ][i]
  const l = { ...nova(), ...base }
  if (antigo) {
    l.duracao = Math.round(([380, 520, 410, 280, 910, 480][i] * antigo.dur) / 100)
    l.eco = antigo.eco
    l.frequencia = l.frequencia.map(([x, y]) => [
      x,
      limitar(Math.round(y * 2 ** (antigo.altura / 12)), 20, 8000),
    ])
  }
  const camadas = [l]
  if (i === 6)
    camadas.push({
      ...nova(),
      onda: 'Ruído',
      duracao: 220,
      volume: 55,
      filtro: 72,
      amplitude: [
        [0, 100],
        [0.2, 32],
        [1, 0],
      ],
    })
  return { nome: nomes[i], camadas }
}
export function valor(points, x, mode, index = 1) {
  while (index < points.length - 1 && x > points[index][0]) index++
  const [a, u] = points[index - 1],
    [b, v] = points[index]
  const t = limitar((x - a) / (b - a), 0, 1)
  return (
    u + (v - u) * (mode === 'Suave' ? t * t * (3 - 2 * t) : mode === 'Degraus' ? Math.floor(t) : t)
  )
}
const cache = new WeakMap()
const tau = 2 * Math.PI
// Correção da descontinuidade das ondas serra e quadrada para reduzir aliasing.
function blep(t, d) {
  if (t < d) return -((t / d - 1) ** 2)
  if (t > 1 - d) return ((t - 1) / d + 1) ** 2
  return 0
}
function sintetizar(l) {
  if (cache.has(l)) return cache.get(l)
  const size = Math.round((SR * l.duracao) / 1000),
    delay = Math.round(0.17 * SR)
  const data = new Float32Array(size + (l.eco ? delay * 3 : 0))
  const cutoff = 60 * 330 ** (l.filtro / 100),
    a = 1 - Math.exp((-tau * cutoff) / SR)
  const drive = 1 + l.distorcao * 0.1
  let seed = 379,
    phase = 0,
    filtered = 0,
    noise = 0
  for (let j = 0; j < size; j++) {
    const x = j / (size - 1),
      freq = valor(l.frequencia, x, l.modo),
      dt = freq / SR
    let v
    switch (l.onda) {
      case 'Seno':
        v = Math.sin(tau * phase)
        break
      case 'Quadrada':
        v = ((phase < 0.5 ? 1 : -1) + blep(phase, dt) - blep((phase + 0.5) % 1, dt)) * 0.66
        break
      case 'Serra':
        v = 2 * phase - 1 - blep(phase, dt)
        break
      case 'Triângulo':
        v = 1 - 4 * Math.abs(phase - 0.5)
        break
      default: {
        seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
        const k = 1 - Math.exp(-tau * dt)
        noise += k * (seed / 2147483648 - 1 - noise)
        v = noise / Math.sqrt(k)
      }
    }
    phase = (phase + dt) % 1
    if (l.distorcao) v = Math.tanh(drive * v) / Math.tanh(drive)
    filtered += a * (v - filtered)
    data[j] =
      ((filtered * valor(l.amplitude, x, l.forma)) / 100) *
      (l.volume / 100) *
      0.6 *
      Math.min(1, j / 60, (size - j - 1) / 160)
  }
  if (l.eco)
    for (let j = size - 1; j >= 0; j--)
      for (let k = 1; k <= 3; k++) data[j + delay * k] += data[j] * (l.eco * 0.006) ** k
  cache.set(l, data)
  return data
}
export function renderizar(som) {
  if (cache.has(som)) return cache.get(som)
  // Uma variação criada em uma música antiga começa com a mesma amostra, inclusive após recarregar.
  if (som.legado) {
    const data = sample({ fx: Array(efeitos.length).fill(som.legado) }, 2, som.origem)
    cache.set(som, data)
    return data
  }
  const tracks = som.camadas.filter((l) => !l.muda).map(sintetizar)
  const out = new Float32Array(Math.max(1, ...tracks.map((t) => t.length)))
  for (const track of tracks) for (let i = 0; i < track.length; i++) out[i] += track[i]
  for (let i = 0; i < out.length; i++) out[i] = Math.tanh(out[i])
  cache.set(som, out)
  return out
}
export function efeito(p, i) {
  const som = p.laboratorio?.[i]
  return som ? renderizar(som) : i < efeitos.length ? sample(p, 2, i) : renderizar(modelo(i))
}
