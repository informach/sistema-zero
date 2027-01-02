import { pulsosPorTempo as ppq } from '@sistemazero/core/activity-games/sonora'
import { efeito } from './efeitos'
import {
  audivel,
  conectarSaida,
  duracao,
  gains,
  novoCompasso,
  SR,
  sample,
  tipos,
  codificarWav as wav,
} from './motor'

export { wav }
export const beat = ppq,
  bar = beat * 4,
  step = beat / 4
export const id = () => crypto.randomUUID?.() ?? Math.random().toString(36).slice(2)
export const note = (track, pitch, start, duration) => ({
  id: id(),
  pitch,
  start,
  duration,
  track,
  velocity: 96,
})
export const scale = [0, 2, 4, 5, 7, 9, 11, 12]
// Só gravamos a representação nova após a primeira edição.
export function abrirPiano(p) {
  if (p.partes[0].piano) return { ...p, version: 2, partes: p.partes.map((b) => b.piano) }
  return {
    ...p,
    version: 2,
    partes: p.partes.map((b) => ({
      bars: 1,
      notes: tipos.flatMap((k, c) =>
        b[k].map((x) => {
          const d = duracao(b, c, x),
            n = x % 8
          return {
            ...note(
              c,
              c === 0 ? 60 + scale[n] : c === 3 ? 36 + scale[n] : n,
              (x >> 3) * step,
              (d || 1) * step,
            ),
            original: !d,
          }
        }),
      ),
    })),
  }
}
export function guardarPiano({ version: _version, ...p }) {
  return { ...p, partes: p.partes.map((piano) => ({ ...novoCompasso(), piano })) }
}
export function silence(audio) {
  for (const voz of audio.vozes ?? []) voz.stop()
  audio.vozes?.clear()
  audio.sessao()
}
function amostra(p, n, duration) {
  const c = n.track,
    pitched = c === 0 || c === 3
  const semis = n.pitch - (c === 3 ? 36 : 60)
  const key = pitched
    ? scale.reduce((a, b, i) => (Math.abs(b - semis) < Math.abs(scale[a] - semis) ? i : a), 0)
    : n.pitch
  const rate = pitched ? 2 ** ((semis - scale[key]) / 12) : 1
  const data =
    c === 2
      ? efeito(p, key)
      : sample(p, c, key, pitched && duration && !n.original ? duration * rate : undefined)
  return { data, rate }
}
export function sound(engine, p, n, at, duration, offset = 0) {
  const ctx = engine.iniciar(),
    c = n.track
  const { data, rate } = amostra(p, n, duration)
  let buf = engine.cache.get(data)
  if (!buf) {
    buf = ctx.createBuffer(1, data.length, SR)
    buf.copyToChannel(data, 0)
    engine.cache.set(data, buf)
  }
  const src = ctx.createBufferSource(),
    gain = ctx.createGain()
  src.buffer = buf
  src.playbackRate.value = rate
  gain.gain.value = (n.velocity / 96) * (at == null ? 0.7 : 1)
  src.connect(gain).connect(at == null ? engine.master : engine.bus[c])
  if (offset < buf.duration / rate) {
    src.start(at ?? ctx.currentTime, offset * rate)
    if (at == null) {
      engine.vozes ??= new Set()
      const voices = engine.vozes
      voices.add(src)
      src.onended = () => voices.delete(src)
    }
  }
  return () => {
    gain.gain.setTargetAtTime(0, ctx.currentTime, 0.009)
    src.stop(ctx.currentTime + 0.05)
  }
}
export function timeline(p) {
  let total = 0,
    events = [],
    starts = []
  const seconds = 60 / p.bpm / ppq
  const swing = (t) => t + (p.swing / 100) * (step - Math.abs((t % (2 * step)) - step))
  p.partes.forEach((b, i) => {
    starts.push(total)
    b.notes.forEach((n) => {
      const start = total + swing(n.start),
        end = total + swing(n.start + n.duration)
      events.push({ ...n, part: i, from: start, to: end })
    })
    total += b.bars * bar
  })
  events.sort((a, b) => a.from - b.from)
  return { events, starts, total, seconds }
}
export function transport(audio, p, start, loop, draw, finish) {
  const { events, seconds, total, starts } = timeline(p)
  const ctx = audio.iniciar()
  silence(audio)
  audio.mix(p)
  const origin = ctx.currentTime + 0.08 - start * seconds
  let index = 0,
    round = 0,
    raf
  function schedule() {
    const until = (ctx.currentTime + 0.25 - origin) / seconds
    while (true) {
      if (index === events.length) {
        if (!loop || !events.length || until < (round + 1) * total) break
        round++
        index = 0
      }
      const n = events[index],
        t = n.from + round * total
      if (t > until) break
      index++
      const pos = Math.max(start, t, (ctx.currentTime - origin) / seconds)
      if (pos < n.to + round * total)
        sound(audio, p, n, origin + pos * seconds, (n.to - n.from) * seconds, (pos - t) * seconds)
    }
  }
  schedule()
  const timer = setInterval(schedule, 40)
  function frame() {
    const t = Math.max(start, ((ctx.currentTime - origin) * 1) / seconds)
    if (t >= total && !loop) {
      finish()
      return
    }
    const pos = t % total,
      i = starts.findLastIndex((s) => s <= pos)
    draw(i, pos - starts[i], pos)
    raf = requestAnimationFrame(frame)
  }
  raf = requestAnimationFrame(frame)
  return () => {
    clearInterval(timer)
    cancelAnimationFrame(raf)
    silence(audio)
  }
}

// A mesma síntese e o mesmo relógio para o arquivo e a biblioteca síncrona do Estúdio.
export function renderWav(p, track = -1, paraJogo = false) {
  const tracks = renderTracks(p, track)
  return wav(tracks, tracks, paraJogo)
}
function renderTracks(p, track) {
  const { events, total, seconds } = timeline(p)
  const count = Math.ceil(total * seconds * SR)
  const tracks = [new Float32Array(count), new Float32Array(count)]
  for (const n of events) {
    const c = n.track
    if (track === -1 ? !audivel(p, c) : track !== c) continue
    const { data, rate } = amostra(p, n, (n.to - n.from) * seconds)
    const inicio = Math.round(n.from * seconds * SR)
    const [l, r] = gains(((p.vol[c] / 100) * n.velocity) / 96, p.pan[c] / 100)
    const tamanho = Math.min(count - inicio, Math.ceil(data.length / rate))
    for (let i = 0; i < tamanho; i++) {
      const x = i * rate,
        j = Math.floor(x)
      const valor = data[j] + ((data[j + 1] ?? 0) - data[j]) * (x - j)
      tracks[0][inicio + i] += valor * l
      tracks[1][inicio + i] += valor * r
    }
  }
  return tracks
}

// O compressor Web Audio introduz 6 ms de atraso. Remover apenas esse
// atraso mantém o início e a duração da música, inclusive nas pistas soltas.
export async function wavDaPrevia(p, track, volume) {
  const tracks = renderTracks(p, track)
  const length = tracks[0].length
  const delay = Math.floor(0.006 * SR)
  const ctx = new OfflineAudioContext(2, length + delay, SR)
  const src = ctx.createBufferSource()
  src.buffer = ctx.createBuffer(2, length, SR)
  for (let i = 0; i < 2; i++) src.buffer.copyToChannel(tracks[i], i)
  const master = ctx.createGain()
  master.gain.value = volume
  src.connect(master)
  conectarSaida(ctx, master)
  src.start()
  const out = await ctx.startRendering()
  const mix = [out.getChannelData(0).subarray(delay), out.getChannelData(1).subarray(delay)]
  return wav(mix, mix, false, false)
}

export function somDoPiano(p, fx) {
  if (fx === undefined) return renderWav(abrirPiano(p), -1, true)
  const data = efeito(p, fx)
  return wav([data, data])
}
