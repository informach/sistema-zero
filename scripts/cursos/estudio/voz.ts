import { execFileSync, spawnSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { EDISVG_APP } from '../lib/edisvg'
import { read, sha, work } from './kit'

const { alignment, anchor, spoken } = await import(
  pathToFileURL(join(EDISVG_APP, '../../packages/edi-speech/src/phones.ts')).href
)
type Interval = { start: number; end: number; text: string }
// Mede cada tomada mono antes de juntar os personagens e inserir as pausas.
// Ganho constante preserva a interpretação. O limitador compensa o próprio atraso.
export function nivelarVoz(raw: Buffer) {
  const input = ['-nostats', '-hide_banner', '-f', 's16le', '-ar', '48000', '-ac', '1', '-i', '-']
  const meter = spawnSync(
    'ffmpeg',
    [...input, '-af', 'ebur128=framelog=verbose', '-f', 'null', '-'],
    {
      input: raw,
      windowsHide: true,
    },
  )
  if (meter.error) throw meter.error
  const level = Number(meter.stderr.toString().match(/\bI:\s*(-?[\d.]+) LUFS/)?.[1])
  if (meter.status !== 0 || !Number.isFinite(level) || level < -55)
    throw Error('Não foi possível medir a voz. Confira a gravação antes de montar a aula.')
  // A margem de 1 LU cobre a redução do limitador e das codificações MP3/AAC.
  const gain = Math.min(12, -17 - level)
  const result = execFileSync(
    'ffmpeg',
    [
      '-v',
      'error',
      ...input,
      '-af',
      `volume=${gain.toFixed(2)}dB,alimiter=limit=0.77:attack=5:release=80:level=0:latency=1`,
      '-f',
      's16le',
      '-',
    ],
    { input: raw, maxBuffer: 64e6, windowsHide: true },
  )
  if (result.length !== raw.length) throw Error('O ajuste de volume alterou a duração da tomada')
  return result
}
type Tratamento = {
  sha256: string
  tempos?: [number, number][]
  intervalosDeAcao?: [number, number][]
  silenciar?: [number, number][]
}

// Tempos em segundos da tomada original, antes das substituições e das pausas.
// Os pontos corrigem o alinhamento de boca e texto, sem esticar a gravação.
export function tratarTomada(
  take: { raw: Buffer; phones: Interval[]; words: Interval[] },
  digest: string,
  ajuste: Tratamento,
) {
  if (digest !== ajuste.sha256) throw Error('Reconfira os cortes para a nova gravação')
  const { raw, phones, words } = take
  const pontos = ajuste.tempos ?? []
  for (const [i, [a, b]] of pontos.entries()) {
    const anterior = pontos[i - 1]
    if (
      Math.min(a, b) < 0 ||
      Math.max(a, b) > raw.length / hz ||
      (anterior && (a <= anterior[0] || b <= anterior[1])) ||
      ((!i || i === pontos.length - 1) && a !== b)
    )
      throw Error('Marcas de tempo inválidas')
  }
  function tempo(t: number) {
    const i = pontos.findIndex(([x]) => x >= t)
    if (i < 1) return t
    const [a, b] = pontos[i - 1]!,
      [c, d] = pontos[i]!
    return b + ((t - a) / (c - a)) * (d - b)
  }
  for (const w of [...phones, ...words]) {
    w.start = tempo(w.start)
    w.end = tempo(w.end)
  }
  for (const [a, b] of ajuste.silenciar ?? []) {
    const lo = Math.round(a * 48000),
      hi = Math.round(b * 48000)
    if (
      lo < 0 ||
      hi * 2 > raw.length ||
      hi - lo < 480 ||
      words.some((w) => w.start < b && w.end > a)
    )
      throw Error('Silêncio fora da pausa entre palavras')
    for (let i = lo; i < hi; i++) {
      const gain = Math.max(0, 1 - Math.min(i - lo, hi - i - 1) / 240)
      raw.writeInt16LE(Math.round(raw.readInt16LE(i * 2) * gain), i * 2)
    }
  }
  // Espaço para a ação no palco, sem congelar a tela como na pausa de resposta.
  // Cortes em segundos da tomada original, só entre palavras, do último para o primeiro.
  let audio: Buffer = raw
  let limite = raw.length / 96000
  for (const [em, segundos] of [...(ajuste.intervalosDeAcao ?? [])].reverse()) {
    const i = 2 * Math.round(em * 48000)
    const n = Math.round(segundos * 48000)
    if (
      !(em > 0 && em < limite && n > 0 && n <= 240000) ||
      words.some((w) => w.start < em && w.end > em)
    )
      throw Error('Intervalo de ação fora da pausa entre palavras')
    for (let j = Math.max(0, i - 192); j < Math.min(i + 192, raw.length); j += 2)
      if (Math.abs(raw.readInt16LE(j)) > 328) throw Error('Há voz no corte de ação')
    audio = Buffer.concat([audio.subarray(0, i), Buffer.alloc(n * 2), audio.subarray(i)])
    for (const v of [...phones, ...words]) {
      if (v.start >= em) v.start += n / 48000
      if (v.end > em) v.end += n / 48000
    }
    limite = em
  }
  return audio
}
function part(name: string, nivelar: boolean, ajuste?: Tratamento) {
  const base = join(work, name),
    source = JSON.parse(read(base + '.json')),
    text = read(base + '.txt').trim()
  const audio = readFileSync(base + '.mp3')
  if (sha(audio) !== source.voice || sha(text) !== source.script)
    throw Error('Alinhamento desatualizado: ' + name)
  const { phones, words } = alignment(source) as { phones: Interval[]; words: Interval[] }
  if (words.map((t) => t.text).join(' ') !== spoken(text).join(' '))
    throw Error('Texto e voz divergentes: ' + name)
  const raw = execFileSync(
    'ffmpeg',
    ['-v', 'error', '-i', base + '.mp3', '-ar', '48000', '-ac', '1', '-f', 's16le', '-'],
    { maxBuffer: 64e6 },
  )
  const tratado = ajuste ? tratarTomada({ raw, phones, words }, source.voice, ajuste) : raw
  return { text, raw: nivelar ? nivelarVoz(tratado) : tratado, phones, words }
}
const hz = 96000
function saveTiming(out: string, pauses: { start: number; end: number }[]) {
  writeFileSync(join(out, 'pausas.json'), JSON.stringify(pauses, null, 2))
}
function captionTime(t: number) {
  return new Date(Math.round(1000 * t)).toISOString().slice(11, 23)
}
type Stop = { ancora: string; ocorrencia?: number; pausaS: number }
type Line = {
  ator: string
  fala: string
  tomada: string
  vez?: number
  retiming?: [number, number][]
}
// O alinhador pode atribuir o ataque ou a cauda da citação à pausa vizinha.
// Da emenda em direção à palavra preservada, pare no primeiro silêncio seguro.
// Nunca atravesse a palavra vizinha nem desloque o áudio, as âncoras ou a boca.
export function limparEmenda(pcm: Buffer, lado: 'antes' | 'depois', intervalo: number) {
  const passo = 240 // 5 ms em PCM mono de 48 kHz
  const limite = Math.min(pcm.length / 2, Math.floor(intervalo * 48000), 14400)
  const pos = (i: number) => (lado === 'antes' ? pcm.length - 2 - i * 2 : i * 2)
  let quietos = 0
  for (let i = 0; i + passo <= limite; i += passo) {
    let energia = 0
    for (let k = i; k < i + passo; k++) energia += pcm.readInt16LE(pos(k)) ** 2
    quietos = energia <= 128 ** 2 * passo ? quietos + 1 : 0
    if (quietos < 12) continue
    const n = i + passo - 6 * passo
    for (let k = 0; k < n; k++) pcm.writeInt16LE(0, pos(k))
    for (let k = 0; k < passo; k++) {
      const j = pos(n + k)
      pcm.writeInt16LE(Math.round((pcm.readInt16LE(j) * k) / passo), j)
    }
    return n
  }
  return 0
}
function replaceLines(take: ReturnType<typeof part>, lines: Line[], nivelar: boolean) {
  const cuts = lines
    .map((line) => ({ ...line, ...anchor(take.words, line.fala, line.vez) }))
    .sort((a, b) => b.start - a.start)
  let limit = take.raw.length / hz
  for (const cut of cuts) {
    const guest = part(cut.tomada, nivelar)
    if (cut.retiming) {
      const map = cut.retiming
      if (
        map.some(
          ([a, b], i) =>
            b > guest.raw.length / hz || (i > 0 && (map[i - 1]![0] >= a || map[i - 1]![1] >= b)),
        )
      )
        throw Error('Tempos de fala inválidos')
      const convert = (s: number) => {
        const i = map.findIndex((row) => row[0] >= s)
        if (i < 1) return s
        const [x, y] = map[i - 1]!,
          [z, w] = map[i]!
        return y + ((s - x) * (w - y)) / (z - x)
      }
      for (const v of [...guest.words, ...guest.phones]) {
        v.start = convert(v.start)
        v.end = convert(v.end)
      }
    }
    if (spoken(guest.text).join(' ') !== spoken(cut.fala).join(' '))
      throw Error('A fala gravada diverge da citação de ' + cut.ator)
    const previous = take.words.filter((w) => w.end <= cut.start).at(-1)?.end ?? 0
    const following = take.words.find((w) => w.start >= cut.end)?.start ?? take.raw.length / hz
    const start = Math.round(48000 * Math.max(cut.start - 0.09, (previous + cut.start) / 2)) / 48000
    const end = Math.round(48000 * Math.min(cut.end + 0.09, (cut.end + following) / 2)) / 48000
    if (end > limit + 0.001) throw Error('Falas sobrepostas')
    const i = Math.round(start * 48000) * 2,
      j = Math.round(end * 48000) * 2
    const shift = (guest.raw.length - j + i) / hz
    const tail = take.raw.subarray(j)
    const head = take.raw.subarray(0, i)
    limparEmenda(head, 'antes', start - previous)
    limparEmenda(tail, 'depois', following - end)
    for (let k = 0; k < 240; k++) {
      if (head.length >= 2 * (k + 1)) {
        const pos = head.length - 2 * (k + 1)
        head.writeInt16LE(Math.round((head.readInt16LE(pos) * k) / 240), pos)
      }
      if (tail.length >= 2 * (k + 1))
        tail.writeInt16LE(Math.round((tail.readInt16LE(2 * k) * k) / 240), 2 * k)
    }
    take.raw = Buffer.concat([head, guest.raw, tail])
    for (const name of ['phones', 'words'] as const) {
      const earlier = take[name]
        .filter((w) => w.start < start - 0.001)
        .map((w) => ({ ...w, end: Math.min(w.end, start) }))
      const later = take[name]
        .filter((w) => w.end > end + 0.001)
        .map((w) => ({ ...w, start: Math.max(end, w.start) + shift, end: w.end + shift }))
      const inside = guest[name].map((w) => ({
        ...w,
        start: start + w.start,
        end: start + Math.min(guest.raw.length / hz, w.end),
      }))
      take[name] = [...earlier, ...inside, ...later]
    }
    limit = start
  }
  if (spoken(take.text).join(' ') !== take.words.map((w) => w.text).join(' '))
    throw Error('Diálogo divergente do roteiro')
}
export function narrar(
  name: string,
  out: string,
  text: string,
  stops: Stop[],
  estimate?: number,
  lines: Line[] = [],
  estimateIncludesPauses = false,
  margin = 0,
  nivelar = false,
  ajuste?: Tratamento,
) {
  if (estimate === undefined) {
    const take = part(name, nivelar, ajuste)
    if (take.text !== text.trim()) throw Error('Voz e roteiro divergentes')
    replaceLines(take, lines, nivelar)
    return finalize(take, text, stops, out, lines, margin)
  }
  const tokens = spoken(text)
  if (!tokens.length || estimate <= 0 || estimate > 480) throw Error('Tempo estimado inválido')
  // Os três geradores do Faísca já somam as pausas ao tempo estimado. finalize
  // completa a pausa descontando o intervalo natural entre palavras (7% de dt).
  if (estimateIncludesPauses) {
    const spokenSeconds = estimate - stops.reduce((n, s) => n + s.pausaS, 0)
    if (spokenSeconds <= 0) throw Error('Estimativa menor que as pausas da cena')
    estimate = spokenSeconds / (1 - (0.07 * stops.length) / tokens.length)
  }
  const dt = estimate / tokens.length
  const words = tokens.map((text: string, i: number) => ({
    start: i * dt,
    end: (i + 0.93) * dt,
    text,
  }))
  const v = {
    text,
    raw: Buffer.alloc(2 * Math.round(estimate * 48000)),
    words,
    phones: [{ start: 0, end: estimate, text: 'sil' }],
  }
  return finalize(v, text, stops, out, lines, margin)
}
function finalize(
  v: ReturnType<typeof part>,
  text: string,
  stops: Stop[],
  out: string,
  turns: Line[],
  margin: number,
) {
  const pauses: { start: number; end: number }[] = []
  const ordered = stops
    .map((s) => ({ s, at: anchor(v.words, s.ancora, s.ocorrencia).end }))
    .sort((a, b) => a.at - b.at)
  for (const { s: stop } of ordered) {
    const { end } = anchor(v.words, stop.ancora, stop.ocorrencia)
    const next = v.words.find((t) => t.start >= end - 0.0001)
    const gap = (next?.start ?? v.raw.length / hz) - end
    const add = Math.max(0, Math.round((stop.pausaS - gap) * 48000)) / 48000
    pauses.push({ start: end, end: end + stop.pausaS })
    if (!add) continue
    const pos = end + gap / 2,
      i = 2 * Math.round(pos * 48000)
    v.raw = Buffer.concat([
      v.raw.subarray(0, i),
      Buffer.alloc(Math.round(add * hz)),
      v.raw.subarray(i),
    ])
    for (const t of [...v.words, ...v.phones])
      if (t.start > pos - 0.0001) {
        t.start += add
        t.end += add
      }
  }
  // O espaço de corte pertence ao próprio clipe. Áudio, visemas, legendas
  // e âncoras avançam juntos, mesmo quando o clipe é aberto sozinho.
  if (margin) {
    const pad = Buffer.alloc(Math.round(margin * 48000) * 2)
    v.raw = Buffer.concat([pad, v.raw, pad])
    for (const t of [...v.words, ...v.phones, ...pauses]) {
      t.start += margin
      t.end += margin
    }
    if (v.phones.length === 1 && v.phones[0]?.text === 'sil') v.phones[0].start = 0
    else {
      v.phones.unshift({ start: 0, end: margin, text: 'sil' })
      v.phones.push({ start: v.raw.length / hz - margin, end: v.raw.length / hz, text: 'sil' })
    }
  }
  const duration = v.raw.length / hz
  if (v.phones[0]?.text === 'sil' && v.phones.length === 1) v.phones[0].end = duration
  if (duration > 440) throw Error('Divida a narração em trechos menores para o projeto portável.')
  saveTiming(out, pauses)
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
      join(out, 'voz.mp3'),
    ],
    { input: v.raw },
  )
  const lines = ['WEBVTT', '']
  const clean = text
    .replace(/\[[^\]]*\]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  const quotes = turns.map((t) => ({ ...anchor(v.words, t.fala, t.vez), ator: t.ator }))
  const speaker = (index: number) =>
    quotes.find((q) => v.words[index]!.start >= q.start && v.words[index]!.end <= q.end)?.ator
  const tokens = [...clean.matchAll(/[\p{L}\p{N}]+/gu)]
  // Uma ou duas palavras não ficam sozinhas na tela: a frase se divide perto do meio,
  // de preferência na pontuação e nunca depois de um artigo ou de uma preposição.
  const semPalavraSolta = (from: number, cut: number) => {
    const between = (k: number) => clean.slice(tokens[k]!.index, tokens[k + 1]!.index)
    let last = cut
    while (
      last + 1 < v.words.length &&
      last - cut < 3 &&
      speaker(last + 1) === speaker(from) &&
      v.words[last + 1]!.start - v.words[last]!.end < 0.65 &&
      !/[.?!]/.test(between(last))
    )
      last++
    const left = last - cut
    if (left < 1 || left > 2 || cut - from < 3) return cut
    const middle = (from + last - 1) / 2
    const cost = (k: number) =>
      Math.abs(k - middle) -
      (/[,;:…]/.test(between(k)) ? 1.5 : 0) +
      (/^(e|o|a|os|as|um|uma|de|do|da|no|na|em|com|para|que)$/iu.test(tokens[k]![0]) ? 9 : 0)
    let best = cut
    for (let k = from + 1; k < cut; k++) if (cost(k) < cost(best)) best = k
    return best
  }
  let i = 0
  while (i < v.words.length) {
    let j = i
    while (
      j + 1 < v.words.length &&
      speaker(j + 1) === speaker(i) &&
      v.words[j + 1]!.end - v.words[i]!.start < 4.2 &&
      v.words[j + 1]!.start - v.words[j]!.end < 0.65 &&
      tokens[j + 1]!.index! - tokens[i]!.index! < 44 &&
      !/[.?!]/.test(clean.slice(tokens[j]!.index, tokens[j + 1]!.index))
    )
      j++
    j = semPalavraSolta(i, j)
    const who = speaker(i)
    const label = who?.startsWith('dede-')
      ? 'Dedé'
      : who?.startsWith('debinha-')
        ? 'Debinha'
        : who === 'zappy'
          ? 'Zappy'
          : who
    let line = clean.slice(tokens[i]!.index, tokens[j + 1]?.index ?? clean.length).trim()
    if (quotes.length) line = line.replace(/\s*“$/, '').replace(/”/g, '')
    if (label) line = '[' + label + '] ' + line
    lines.push(captionTime(v.words[i]!.start) + ' --> ' + captionTime(v.words[j]!.end), line, '')
    i = j + 1
  }
  writeFileSync(join(out, 'legendas.vtt'), lines.join('\n'))
  return {
    duration,
    words: v.words,
    phones: v.phones,
    pcm: v.raw,
    source: sha(v.raw),
    format: 'mp3',
    audio: readFileSync(join(out, 'voz.mp3')).toString('base64'),

    at: (quote: string, k?: number, end = false) =>
      anchor(v.words, quote, k)[end ? 'end' : 'start'] as number,
  }
}
