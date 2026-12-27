/** Foley procedural mono em 48 kHz. O relógio é o mesmo da animação. */
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
export const lengths = {
  palma: 0.26,
  // O bloco Som do jogo: o mesmo som, sem ninguém batendo palma na tela.
  'palma-do-jogo': 0.26,
  // O bloco Tocar do jogo: a nota Dó num sino.
  'sino-do-jogo': 0.44,
  'sino-sol-do-jogo': 0.44,
  // O bloco Som do jogo com o bichinho: sobe de uma vez e segura uma nota.
  'bichinho-do-jogo': 0.36,
  abelha: 0.78,
  jardim: 1.48,
  noite: 1.6,
  madeira: 0.2,
  'toque-mesa': 0.22,
  'motivo-tres-notas': 1.32,
  passarinho: 0.62,
  passo: 0.22,
  tecido: 0.39,
  gole: 0.31,
  vidro: 0.32,
  trilha: 0.56,
  sinal: 0.33,
  pedra: 0.34,
  chuva: 1.82,
  clique: 0.15,
  caixinha: 2.48,
  vento: 2.25,
}
export type Sound = { efeito: keyof typeof lengths; quadro: number; volume: number }
const hz = 48000
const tau = 2 * Math.PI
const notas = [523.25, 659.25, 783.99, 1046.5, 880, 783.99]
const motivo = [523.25, 523.25, 783.99]
export function samples(event: Sound) {
  const { efeito, quadro, volume } = event
  let seed = quadro + 711
  const noise = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 2147483648 - 1
  }
  const size = Math.round(hz * lengths[efeito])
  const out = new Float32Array(size)
  let phase = 0,
    low = 0,
    mid = 0,
    peak = 0
  const tone = 1 + noise() * 0.042
  for (let i = 0; i < size; i++) {
    const t = i / hz,
      u = i / size,
      n = noise()
    let a = 0
    if (efeito === 'palma' || efeito === 'palma-do-jogo') {
      // Dois impacts próximos da palma e dos dedos, mais duas reflexões curtas.
      low += 0.12 * (n - low)
      mid += 0.66 * (n - mid)
      const burst = (s: number) => (s < 0 ? 0 : Math.min(1, s * 4000) * Math.exp(-s * 100))
      a =
        (mid - low) *
        (0.94 * burst(t) +
          0.72 * burst(t - 0.009) +
          0.3 * burst(t - 0.018) +
          0.13 * Math.exp(-31 * t))
      a += 0.13 * Math.sin(tau * t * 890 * tone) * Math.exp(-115 * t)
      if (i > 1250) a += 0.17 * out[i - 1251]!
      if (i > 2030) a += 0.08 * out[i - 2031]!
    } else if (efeito === 'toque-mesa') {
      // Ataque curto dos dedos e ressonância grave do tampo.
      low += 0.31 * (n - low)
      const w = tau * t * 196 * tone
      a =
        (Math.sin(w) + 0.51 * Math.sin(2.62 * w)) * Math.exp(-43 * t) +
        (low + 0.35 * n) * Math.exp(-98 * t)
    } else if (efeito === 'vento') {
      low += 0.055 * (n - low)
      mid += 0.22 * (n - mid)
      phase += (tau * (78 + 42 * Math.min(1, t * 2))) / hz
      a =
        (low + 0.3 * mid + 0.14 * Math.sin(phase)) *
        (0.84 + 0.16 * Math.sin(phase / 10)) *
        Math.sin(Math.PI * u)
    } else if (efeito === 'clique') {
      const s = t < 0.038 ? t : t - 0.038
      low += 0.32 * (n - low)
      a = (1.4 * low + Math.sin(tau * (t < 0.038 ? 1280 : 760) * s)) * Math.exp(-s * 81)
    } else if (efeito === 'sino-do-jogo' || efeito === 'sino-sol-do-jogo') {
      const w = tau * (efeito === 'sino-do-jogo' ? 523.25 : 783.99) * t
      a =
        (Math.sin(w) + 0.42 * Math.sin(2 * w) + 0.24 * Math.sin(3.01 * w)) *
        Math.min(1, t * 400) *
        Math.exp(-6.5 * t) *
        Math.min(1, (1 - u) * 10)
    } else if (efeito === 'bichinho-do-jogo') {
      const f = t < 0.16 ? 950 + (910 * t) / 0.16 : 1300
      phase += (tau * f) / hz
      const s = t < 0.16 ? t / 0.16 : (t - 0.16) / 0.2
      a = Math.asin(Math.sin(phase)) * Math.min(1, s * 12) * Math.min(1, (1 - s) * 3)
    } else if (efeito === 'caixinha' || efeito === 'motivo-tres-notas') {
      // A mesma frase nas duas intensidades. Cada lâmina ressoa até a nota seguinte.
      for (const [j, f] of (efeito === 'caixinha' ? notas : motivo).entries()) {
        const s = t - j * 0.32
        if (s < 0) break
        const w = tau * f * s
        a +=
          (Math.sin(w) + 0.18 * Math.sin(2.01 * w) + 0.09 * Math.sin(4.1 * w)) *
          Math.min(1, s * 270) *
          Math.exp(-6 * s) *
          Math.min(1, (1 - u) * 18)
      }
    } else if (efeito === 'chuva') {
      low += 0.092 * (n - low)
      mid += 0.51 * (n - mid)
      const drop = t % 0.217
      phase += (tau * (1260 + 420 * Math.sin(29 * t) + 470 * Math.exp(-50 * drop))) / hz
      a =
        ((mid - low) * 0.6 + 0.31 * Math.sin(phase) * Math.exp(-52 * drop)) * Math.sin(Math.PI * u)
    } else if (efeito === 'pedra') {
      low += 0.18 * (n - low)
      phase += (tau * (92 + 145 * Math.exp(-43 * t))) / hz
      a =
        (Math.sin(phase) + 0.28 * Math.sin(2.35 * phase)) * Math.exp(-20 * t) +
        1.75 * low * Math.exp(-40 * t)
    } else if (efeito === 'trilha' || efeito === 'sinal') {
      const k = efeito === 'trilha' ? Math.min(2, Math.floor(t / 0.15)) : 0
      const local = t - k * 0.15
      const freq = efeito === 'trilha' ? [392, 493.88, 587.33][k]! : 659.25
      a =
        (Math.sin(tau * freq * local) + 0.15 * Math.sin(tau * 2 * freq * local)) *
        Math.min(1, local * 170) *
        Math.exp(-local * 23)
    } else if (efeito === 'tecido') {
      low += 0.08 * (n - low)
      mid += 0.27 * (n - mid)
      a = (mid - low) * Math.sin(Math.PI * u) ** 2 * (0.72 + 0.28 * Math.sin(t * 44))
    } else if (efeito === 'gole') {
      phase += (tau * (260 + 146 * Math.sin(u * Math.PI * 2.4) + u * 175)) / hz
      a = (Math.sin(phase) + 0.22 * Math.sin(phase * 2)) * Math.sin(Math.PI * u) ** 2
    } else if (efeito === 'vidro') {
      a =
        (Math.sin(tau * t * 1180) + 0.32 * Math.sin(tau * t * 2368)) *
        Math.exp(-18 * t) *
        Math.min(1, t * 300)
    } else if (efeito === 'madeira' || efeito === 'passo') {
      const f = (efeito === 'passo' ? 116 : 470) * tone
      low += 0.13 * (n - low)
      a =
        Math.min(1, t * 700) *
        (Math.sin(tau * t * f) + 0.38 * Math.sin(tau * t * f * 2.68) + low) *
        Math.exp(-34 * t)
    } else if (efeito === 'passarinho') {
      const local = t < 0.29 ? t : t - 0.29
      phase += (tau * (1590 + (t < 0.29 ? 0 : 320) + 720 * Math.sin(16 * local))) / hz
      a = Math.sin(phase) * Math.sin(Math.PI * Math.min(local / 0.22, 1)) ** 2
    } else if (efeito === 'abelha') {
      phase +=
        (tau * (219 + 26 * Math.sin(tau * 0.77 * u) + 4 * Math.sin(tau * 35 * t) + 2 * n) * tone) /
        hz
      const wings =
        Math.sin(phase) +
        0.52 * Math.sin(phase * 2) +
        0.31 * Math.sin(phase * 3) +
        0.13 * Math.sin(phase * 5)
      a = wings * Math.sin(Math.PI * u) ** 1.6 * (0.84 + 0.16 * Math.sin(tau * 18 * t))
    } else {
      const day = efeito === 'jardim',
        p = t % (day ? 0.49 : 0.67)
      const local = day ? p : p % 0.071
      const f = day ? 2140 + 710 * Math.sin(17 * p) : 3470 + 90 * Math.sin(39 * p)
      phase += (tau * f * tone) / hz
      a =
        Math.sin(phase) *
        Math.sin(Math.PI * u) *
        Math.sin(Math.PI * Math.min(1, local / (day ? 0.2 : 0.06))) ** 2 *
        Math.max(0, 1 - p / 0.32)
    }
    out[i] = a
    peak = Math.max(peak, Math.abs(a))
  }
  const gain =
    ((
      {
        palma: 0.24,
        'palma-do-jogo': 0.24,
        'sino-do-jogo': 0.12,
        'sino-sol-do-jogo': 0.12,
        'bichinho-do-jogo': 0.074,
        abelha: 0.039,
        jardim: 0.013,
        noite: 0.009,
        madeira: 0.058,
        'toque-mesa': 0.22,
        'motivo-tres-notas': 0.085,
        passarinho: 0.022,
        passo: 0.085,
        tecido: 0.036,
        gole: 0.037,
        vidro: 0.03,
        trilha: 0.033,
        sinal: 0.036,
        pedra: 0.105,
        chuva: 0.042,
        clique: 0.12,
        caixinha: 0.073,
        vento: 0.081,
      } satisfies Record<Sound['efeito'], number>
    )[efeito] *
      volume) /
    Math.max(0.001, peak)
  // Uma amostra NaN vira zero ao escrever PCM e apaga também a fala.
  if (!Number.isFinite(gain) || (volume > 0 && (peak === 0 || gain <= 0)))
    throw Error('Efeito sem sinal ou ganho inválido: ' + efeito)
  return out.map((a) => a * gain)
}
export function mix(pcm: Buffer, cues: Sound[], out: string) {
  const data = Buffer.from(pcm)
  for (const cue of cues) {
    const offset = cue.quadro * (hz / 30)
    const fx = samples(cue)
    if (offset < 0 || offset + fx.length > data.length / 2) throw Error('Efeito fora da aula')
    for (let i = 0; i < fx.length; i++) {
      const pos = 2 * (offset + i)
      const v = data.readInt16LE(pos) / 32768
      const room = Math.min(1, Math.max(0, 0.97 - Math.abs(v)) / 0.24)
      data.writeInt16LE(Math.round((v + fx[i]! * room) * 32768), pos)
    }
  }
  const file = join(out, 'mix.mp3')
  execFileSync(
    'ffmpeg',
    [
      '-v',
      'error',
      '-f',
      's16le',
      '-ar',
      '48000',
      '-ac',
      '1',
      '-i',
      '-',
      '-c:a',
      'libmp3lame',
      '-b:a',
      '160k',
      '-y',
      file,
    ],
    { input: data },
  )
  return readFileSync(file).toString('base64')
}
