import { novoArranjo, SONORA } from '@sistemazero/core/activity-games/sonora'
// Motor de síntese do Sonora. A prévia e o arquivo usam exatamente as mesmas amostras.
export const SR = 44100
export const notas = ['Dó', 'Ré', 'Mi', 'Fá', 'Sol', 'Lá', 'Si', 'Dó']
export const timbres = ['Piano', 'Violão', 'Xilofone', 'Sintetizador']
export const tambores = ['Bumbo', 'Caixa', 'Chimbal', 'Palma', 'Tom', 'Chocalho']
export const efeitos = ['Pulo', 'Moeda', 'Laser', 'Bolha', 'Estrela', 'Robô']
export const canais = ['Melodia', 'Ritmo', 'Efeitos', 'Baixo']
export const tipos = ['mel', 'bat', 'fx', 'bass']
export const paleta = [
  '#f04858',
  '#ff8733',
  '#ffc32d',
  '#46c65d',
  '#19bdb1',
  '#2586f5',
  '#8452ec',
  '#ed52a3',
]
export const tempos = [72, 100, 132]
export const novoCompasso = () => ({ mel: [], bat: [], fx: [], bass: [] })
export const criar = (band, nome, exemplo = false) => {
  const v = SONORA[band].baixo,
    f = SONORA[band].sequencia
  const a = novoCompasso()
  if (exemplo && !f) {
    // Exercício inicial de pergunta e resposta. Cada valor é uma casa que pode ser alterada.
    a.mel = [0, 2, 4, 2, 3, 4, 5, 7, 6, 4, 2, 1, 2, 4, 1, 0].map((n, t) => t * 8 + n)
    a.bat = [0, 4, 7, 8, 12]
      .map((t) => t * 8)
      .concat([4 * 8 + 1, 12 * 8 + 1], ...[2, 6, 10, 14].map((t) => t * 8 + 2))
    if (v) a.bass = [0, 35, 69, 100]
  }
  return {
    id: Math.random().toString(36).slice(2) + Date.now(),
    band,
    nome,
    ...novoArranjo(band),
    partes: [a],
  }
}
// Sem gravar ao abrir, ouvir, baixar ou restaurar uma música antiga.
export function emPistas(p) {
  if (!p.seq.length) return p.partes[0]
  const b = novoCompasso()
  p.seq.forEach(([c, n], t) => {
    b[tipos[c]].push(8 * t + n)
  })
  return b
}
export function preparar(p) {
  const b = emPistas(p)
  b.camadas = true
  p.partes[0] = b
  p.seq = []
  return b
}
export function copiarPista(origem, destino, c) {
  const k = tipos[c]
  destino[k] = [...origem[k]]
  const lista = [
    ...(destino.duracoes ?? []).filter(([i]) => i !== c),
    ...(origem.duracoes ?? []).filter(([i]) => i === c),
  ]
  if (lista.length) destino.duracoes = lista
  else delete destino.duracoes
}
export const duracao = (b, c, x) => b.duracoes?.find(([i, y]) => i === c && y === x)?.[2]
export function duracaoMaxima(b, c, x) {
  let max = 16 - (x >> 3)
  for (const y of b[tipos[c]]) if (y > x && y % 8 === x % 8) max = Math.min(max, (y - x) / 8)
  return max
}
export function mudarDuracao(b, c, x, d) {
  const lista = (b.duracoes ?? []).filter(([i, y]) => i !== c || y !== x)
  if (d) lista.push([c, x, d])
  if (lista.length) b.duracoes = lista
  else delete b.duracoes
}
export function segundos(p, b, c, x) {
  if (c !== 0 && c !== 3) return
  const d = duracao(b, c, x)
  if (!d) return
  const t = x >> 3
  if (SONORA[p.band].sequencia) return stepSec(p) * (d === 1 ? 0.38 : d === 2 ? 0.68 : 1)
  return hora(p, t + d) - hora(p, t)
}
const t2 = Math.PI * 2,
  sin = (x) => Math.sin(t2 * x)
const escala = [0, 2, 4, 5, 7, 9, 11, 12]
const samples = new Map()
export function sample(p, canal, n, dur) {
  const e = p.fx[n]
  const key = [
    canal,
    n,
    dur && Math.ceil(dur * SR),
    canal === 0 ? p.som : '',
    canal === 2 ? JSON.stringify(e) : '',
  ].join('/')
  if (samples.has(key)) return samples.get(key)
  let len = dur ?? [1.45, 0.54, 0.57, 1.1][canal]
  if (canal === 2) len = ([0.38, 0.52, 0.41, 0.28, 0.91, 0.48][n] * e.dur) / 100
  const result = new Float32Array(Math.ceil((len + (canal === 2 && e.eco ? 0.52 : 0)) * SR))
  const hz = 261.625565 * 2 ** (escala[n] / 12) * (canal === 3 ? 0.25 : 1)
  let phase = 0,
    prev = 0,
    seed = 379
  const pitch = canal === 2 ? 2 ** (e.altura / 12) : 1
  for (let i = 0; i < len * SR; i++) {
    const t = i / SR,
      x = t / len,
      f = hz * t
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    const noise = seed / 2147483648 - 1,
      hi = (noise - prev) * 0.58
    prev = noise
    let s = 0,
      attack = 0.004
    if (canal === 0) {
      const dec = Math.exp(-(dur ? x * 1.6 : t * 4))
      if (p.som === 0)
        s =
          dec *
          (0.62 * sin(f) +
            0.23 * sin(f * 1.002) +
            0.27 * sin(2.003 * f) * Math.exp(-3 * t) +
            0.15 * sin(f * 3.009) * Math.exp(-5 * t) +
            0.07 * sin(f * 5.024) * Math.exp(-10 * t))
      if (p.som === 1)
        s =
          Math.exp(dur ? -2 * x : -3.5 * t) *
            (0.65 * sin(f) +
              0.32 * sin(2 * f + 0.08) +
              (0.27 * sin(3 * f) + 0.14 * sin(f * 5) + 0.16 * sin(4 * f)) * Math.exp(-4 * t)) +
          0.15 * hi * Math.exp(-90 * t)
      if (p.som === 2) {
        attack = 0.001
        s =
          0.94 * sin(f) * Math.exp(dur ? -3 * x : -6 * t) +
          0.32 * sin(f * 3.98) * Math.exp(-20 * t) +
          0.14 * sin(f * 9) * Math.exp(-30 * t)
      }
      if (p.som === 3) {
        attack = 0.017
        s =
          (0.5 * sin(f + 0.006 * sin(5 * t)) +
            0.37 * sin(f * 1.006) +
            0.2 * sin(2 * f) +
            0.11 * sin(f * 3)) *
          Math.exp(dur ? -1.6 * x : -3.6 * t)
      }
    } else if (canal === 3) {
      s = (sin(f) + 0.43 * sin(2 * f) + 0.15 * sin(3 * f)) * Math.exp(dur ? -1.8 * x : -5 * t)
    } else if (canal === 1) {
      attack = 0.001
      if (n === 0)
        s =
          1.4 * Math.sin(t2 * (49 * t + 2.2 * (1 - Math.exp(-45 * t)))) * Math.exp(-10 * t) +
          hi * 0.21 * Math.exp(-120 * t)
      if (n === 1) s = 0.55 * sin(178 * t) * Math.exp(-30 * t) + noise * 0.72 * Math.exp(-16 * t)
      if (n === 2) s = hi * 0.39 * Math.exp(-41 * t)
      if (n === 3)
        s =
          noise *
          0.64 *
          Math.exp(-Math.max(t - 0.045, 0) * 17) *
          (t < 0.045 ? Math.max(0, sin(67 * t)) : 1)
      if (n === 4) s = sin(120 * t + 1.1 * (1 - Math.exp(-27 * t))) * Math.exp(-9 * t)
      if (n === 5) s = hi * 0.46 * Math.exp(-19 * t) * Math.min(t / 0.028, 1)
    } else {
      let q,
        env = Math.exp(-x * 3)
      if (n === 0) {
        q = 260 + 810 * x ** 1.5
        env = Math.sin(Math.PI * x) ** 0.65
      }
      if (n === 1) {
        q = x < 0.24 ? 860 : 1280
        env = Math.exp(-5 * (x < 0.24 ? x : x - 0.24)) * 0.75
      }
      if (n === 2) {
        q = 95 + 1800 * Math.exp(-x * 5)
      }
      if (n === 3) {
        q = 230 + 790 * x ** 0.5
        env = Math.sin(Math.PI * x) * Math.exp(-x)
      }
      if (n === 4) {
        q = [590, 885, 1180, 1475][Math.min(3, Math.floor(x * 6))]
        env = Math.exp(-6 * (x < 0.5 ? x % (1 / 6) : x - 0.5)) * 0.7
      }
      if (n === 5) {
        q = [330, 195, 420, 285, 340][Math.min(4, Math.floor(x * 5))]
        env = Math.sin(Math.PI * x) ** 0.4 * (0.7 + 0.25 * sin(t * 28))
      }
      phase += (q * pitch) / SR
      s = (sin(phase) + 0.22 * sin(phase * 2) + 0.09 * sin(phase * 3)) * env
      if (n === 2 || n === 5) s = Math.tanh(s * 2) * 0.72
    }
    result[i] = s * 0.44 * Math.min(1, t / attack, (len - t) * 50)
  }
  if (canal === 2 && e.eco) {
    const d = Math.round(0.17 * SR)
    for (let j = result.length - 1; j >= d; j--)
      for (let k = 1; k <= 3 && k * d <= j; k++)
        result[j] += result[j - k * d] * (e.eco * 0.005) ** k
  }
  if (samples.size >= 64) samples.delete(samples.keys().next().value)
  samples.set(key, result)
  return result
}
export function eventos(p, step, part = 0) {
  if (SONORA[p.band].sequencia && !p.partes[0].camadas) return p.seq[step] ? [p.seq[step]] : []
  return tipos.flatMap((tipo, c) =>
    p.partes[part][tipo].filter((n) => Math.floor(n / 8) === step).map((n) => [c, n % 8]),
  )
}
export const tamanho = (p) =>
  SONORA[p.band].sequencia
    ? p.partes[0].camadas
      ? SONORA[p.band].sequencia
      : p.seq.length
    : p.partes.length * 16
export const stepSec = (p) => (SONORA[p.band].sequencia ? 60 : 15) / p.bpm
export const hora = (p, s) => stepSec(p) * (s + (s % 2 ? p.swing / 100 : 0))
export const audivel = (p, c) => !p.mudo[c] && (p.solo < 0 || p.solo === c)
export const tocarNota = (p, c, n, dur) => ({
  data: sample(p, c, n, dur),
  vol: p.vol[c] / 100,
  pan: p.pan[c] / 100,
})
export function gains(v, pan) {
  return [v * Math.cos(((pan + 1) * Math.PI) / 4), v * Math.sin(((pan + 1) * Math.PI) / 4)]
}
export function onda(p, unico = null) {
  return renderizar(p, unico, -1).mix
}
// Uma única fila, mesmo quando o arquivo pedido é só uma pista.
// Mudo e Solo pertencem à mixagem. Uma pista isolada continua disponível.
function renderizar(p, unico, pista) {
  const count = unico ? 1 : tamanho(p)
  let total = unico ? 0 : Math.ceil(hora(p, count) * SR)
  const queue = []
  for (let i = 0; i < count; i++) {
    const at = Math.round(hora(p, i) * SR)
    for (const [c, n] of unico ? [unico] : eventos(p, i % 16, Math.floor(i / 16))) {
      if (!unico && pista < 0 && (!audivel(p, c) || !p.vol[c])) continue
      const sound = tocarNota(
        p,
        c,
        n,
        unico ? undefined : segundos(p, p.partes[i >> 4], c, (i % 16) * 8 + n),
      )
      total = Math.max(total, at + sound.data.length)
      queue.push({ ...sound, at, c })
    }
  }
  if (!queue.length || (pista >= 0 && !queue.some((s) => s.c === pista)))
    throw Error('Adicione um som ou ative uma pista para baixar.')
  const out = [new Float32Array(total), new Float32Array(total)]
  const isolada = pista < 0 ? out : [new Float32Array(total), new Float32Array(total)]
  for (const { data, at, vol, pan, c } of queue) {
    const [l, r] = gains(unico ? 0.95 : vol || 0.79, unico ? 0 : pan)
    for (let i = 0; i < data.length; i++) {
      out[0][at + i] += data[i] * l
      out[1][at + i] += data[i] * r
    }
    if (c === pista)
      for (let i = 0; i < data.length; i++) {
        isolada[0][at + i] += data[i] * l
        isolada[1][at + i] += data[i] * r
      }
  }
  return { mix: out, tracks: isolada }
}
/** @param {number[] | null} solo */
export function wav(p, solo = null, paraJogo = false, pista = -1) {
  // Mesmo relógio e ganho da soma para todas as pistas exportadas.
  const { mix, tracks } = renderizar(p, solo, pista)
  return codificarWav(tracks, mix, paraJogo)
}
export function codificarWav(tracks, mix = tracks, paraJogo = false, normalizar = true) {
  const // Reduzir a taxa apenas em músicas longas destinadas ao Estúdio.
    salto =
      paraJogo && tracks[0].length > 1250000
        ? Math.min(6, Math.ceil(tracks[0].length / 1250000))
        : 1,
    n = Math.ceil(tracks[0].length / salto)
  const v = new DataView(new ArrayBuffer(44 + n * 4))
  function text(i, s) {
    for (let j = 0; j < s.length; j++) v.setUint8(i + j, s.charCodeAt(j))
  }
  const u32 = (i, x) => v.setUint32(i, x, true),
    u16 = (i, x) => v.setUint16(i, x, true)
  text(0, 'RIFF')
  u32(4, n * 4 + 36)
  text(8, 'WAVEfmt ')
  u32(16, 16)
  u16(20, 1)
  u16(22, 2)
  u32(24, Math.round(SR / salto))
  u32(28, Math.round(SR / salto) * 4)
  u16(32, 4)
  u16(34, 16)
  text(36, 'data')
  u32(40, n * 4)
  let peak = 0.001
  for (const ch of mix) for (let i = 0; i < ch.length; i++) peak = Math.max(peak, Math.abs(ch[i]))
  const scale = Math.min(normalizar ? 2 : 1, 0.86 / peak)
  for (let i = 0; i < n; i++)
    for (let c = 0; c < 2; c++)
      v.setInt16(
        44 + i * 4 + c * 2,
        Math.max(
          -32768,
          Math.min(
            32767,
            Math.round(
              (tracks[c][i * salto] + (tracks[c][i * salto + salto - 1] ?? 0)) *
                0.5 *
                32767 *
                scale,
            ),
          ),
        ),
        true,
      )
  return v.buffer
}

export function conectarSaida(ctx, master) {
  const lim = ctx.createDynamicsCompressor()
  lim.threshold.value = -8
  lim.ratio.value = 12
  lim.attack.value = 0.003
  lim.release.value = 0.12
  master.connect(lim).connect(ctx.destination)
}

export class AudioSonora {
  volume = 0.54
  cache = new WeakMap()
  iniciar() {
    if (!this.ctx) {
      const ctx = new AudioContext()
      this.ctx = ctx
      this.master = ctx.createGain()
      conectarSaida(ctx, this.master)
      this.master.gain.value = this.volume
      this.pistas = tipos.map(() => {
        const ganho = ctx.createGain(),
          pan = ctx.createStereoPanner()
        ganho.connect(pan).connect(this.master)
        return { ganho, pan }
      })
      this.sessao()
    }
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {})
    return this.ctx
  }
  sessao() {
    if (!this.ctx) return
    const t = this.ctx.currentTime
    this.bus?.forEach((b) => {
      b.gain.setTargetAtTime(0, t, 0.008)
      setTimeout(() => b.disconnect(), 65)
    })
    this.bus = this.pistas.map(({ ganho }) => {
      const b = this.ctx.createGain()
      b.connect(ganho)
      return b
    })
  }
  nivel(x) {
    this.volume = x
    if (this.ctx) this.master.gain.setTargetAtTime(x, this.ctx.currentTime, 0.012)
  }
  mix(p) {
    if (this.ctx)
      this.pistas.forEach(({ ganho, pan }, i) => {
        ganho.gain.setTargetAtTime(audivel(p, i) ? p.vol[i] / 100 : 0, this.ctx.currentTime, 0.01)
        pan.pan.setTargetAtTime(p.pan[i] / 100, this.ctx.currentTime, 0.01)
      })
  }
  nota(p, c, n, at, dur) {
    const ctx = this.iniciar()
    const data = sample(p, c, n, dur)
    let buf = this.cache.get(data)
    if (!buf) {
      buf = ctx.createBuffer(1, data.length, SR)
      buf.copyToChannel(data, 0)
      this.cache.set(data, buf)
    }
    const src = ctx.createBufferSource()
    src.buffer = buf
    if (at === undefined) {
      const g = ctx.createGain()
      g.gain.value = 0.53
      src.connect(g).connect(this.master)
    } else src.connect(this.bus[c])
    src.start(at ?? ctx.currentTime)
  }
}
