import { documentoSonora } from '@sistemazero/core/activity-games/sonora'
import { parseMidi, writeMidi } from 'midi-file'
import { criarMusica } from './galeria'
import { canais, criar } from './motor'
import { abrirPiano, bar, beat, guardarPiano, note, timeline } from './musica'
import { validarArquivoMidi } from './validar-midi'

const drums = [36, 38, 42, 39, 47, 70],
  programs = [0, 24, 13, 80],
  ch = [0, 9, null, 1]
const kit = [[35, 36], [37, 38, 40], [42, 44, 46], [39], [41, 43, 45, 47, 48, 50], [69, 70, 82]]
const clamp = (x, a, b) => Math.min(b, Math.max(a, x))
export function encode(p, selected, swing = true) {
  const { events, total } = timeline(swing ? p : { ...p, swing: 0 })
  const tracks = []
  function add(es) {
    es.push({ time: total, type: 'endOfTrack' })
    let t = 0
    tracks.push(
      es
        .sort((a, b) => a.time - b.time || +(a.type === 'noteOn') - +(b.type === 'noteOn'))
        .map(({ time, ...e }) => {
          const deltaTime = time - t
          t = time
          return { ...e, deltaTime }
        }),
    )
  }
  add([
    { time: 0, type: 'setTempo', microsecondsPerBeat: Math.round(60000000 / p.bpm) },
    {
      time: 0,
      type: 'timeSignature',
      numerator: 4,
      denominator: 4,
      metronome: 24,
      thirtyseconds: 8,
    },
  ])
  for (const i of selected) {
    const channel = ch[i],
      es = [{ time: 0, type: 'trackName', text: canais[i] }]
    if (i !== 1)
      es.push({
        time: 0,
        type: 'programChange',
        channel,
        programNumber: i === 3 ? 33 : programs[p.som],
      })
    for (const [controllerType, value] of [
      [7, p.vol[i] * 1.27],
      [10, (100 + p.pan[i]) * 0.635],
    ])
      es.push({ time: 0, type: 'controller', channel, controllerType, value: Math.round(value) })
    const prev = new Map()
    for (const n of events.filter((n) => n.track === i)) {
      const a = Math.round(n.from),
        b = Math.min(total, Math.max(a + 1, Math.round(n.to))),
        noteNumber = i === 1 ? drums[n.pitch] : n.pitch
      const old = prev.get(noteNumber)
      if (old) old.time = Math.min(old.time, a)
      const off = { type: 'noteOff', time: b, channel, noteNumber, velocity: 0 }
      prev.set(noteNumber, off)
      es.push({ type: 'noteOn', time: a, channel, noteNumber, velocity: n.velocity }, off)
    }
    add(es)
  }
  return new Uint8Array(writeMidi({ header: { format: 1, ticksPerBeat: beat }, tracks }))
}
export function demo() {
  const p = abrirPiano(criar('realizador', 'Estudo', true))
  return read(encode(p, [0, 1, 3]), 'Pergunta e resposta.mid')
}
function fail(s) {
  throw new Error(s)
}
// O LMMS pode escrever todas as pistas no canal 1 sem indicar o instrumento.
function destino(r, title, varias) {
  if (r.channel === 9) return 1
  if (r.program !== undefined) return r.program >= 32 && r.program <= 39 ? 3 : 0
  const nome = title.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replaceAll('_', ' ')
  if (
    /\b(bass drum|kick|snare|drums?|drumkit|percussao|percussion|bateria|ritmo|rhythm)\b/.test(nome)
  )
    return 1
  if (/\b(baixo|contrabaixo|bass|bassline)\b/.test(nome)) return 3
  // Sem identificação, só sugerir bateria com vários sons típicos
  // simultâneos em uma pista separada. Uma linha grave pode ser melodia.
  if (
    varias &&
    (!nome || /^(track|pista) *[0-9]+$/.test(nome)) &&
    r.notes.length >= 6 &&
    r.notes.every((n) => drums.includes(n.k)) &&
    new Set(r.notes.map((n) => n.k)).size >= 3 &&
    new Set(r.notes.map((n) => n.start)).size < r.notes.length
  )
    return 1
  return 0
}

export function read(bytes, name) {
  let data
  try {
    validarArquivoMidi(bytes)
    data = parseMidi(bytes)
  } catch {
    fail('Não foi possível ler o arquivo. Escolha um MIDI válido (.mid ou .midi).')
  }
  const { header: h, tracks } = data
  if (![0, 1].includes(h.format) || !h.ticksPerBeat)
    fail('Use um MIDI tipo 0 ou 1 com pulsos por tempo.')
  if (
    h.numTracks !== tracks.length ||
    tracks.length > 64 ||
    tracks.some((t) => t.at(-1)?.type !== 'endOfTrack')
  )
    fail('Arquivo incompleto ou com mais de 64 pistas.')
  const rows = [],
    tempos = [],
    alerts = new Set()
  let end = 0,
    count = 0
  for (const [i, t] of tracks.entries()) {
    let time = 0,
      title = ''
    const map = new Map()
    for (const e of t) {
      if (++count > 50000 || e.deltaTime < 0)
        fail('O arquivo ultrapassa o limite de eventos do Sonora.')
      time += e.deltaTime
      const at = Math.round((time * beat) / h.ticksPerBeat)
      end = Math.max(end, at)
      if (e.type === 'trackName') title = e.text.replace(/\p{Cc}/gu, '').slice(0, 54)
      if (e.type === 'timeSignature' && (e.numerator !== 4 || e.denominator !== 4))
        fail('O Sonora trabalha em 4/4. Escolha uma música com esse compasso.')
      if (e.type === 'setTempo' && e.microsecondsPerBeat)
        tempos.push([time, Math.round(6e7 / e.microsecondsPerBeat)])
      if (e.channel == null) continue
      if (!map.has(e.channel))
        map.set(e.channel, { channel: e.channel, program: undefined, notes: [], open: new Map() })
      const r = map.get(e.channel),
        k = e.noteNumber
      if (e.type === 'programChange') {
        if (!r.notes.length) r.program = e.programNumber
        else alerts.add('Só o timbre inicial será usado.')
      }
      if (e.type === 'controller' && [7, 10].includes(e.controllerType) && time === 0)
        r[e.controllerType] = e.value
      else if (e.type === 'controller' || e.type === 'pitchBend')
        alerts.add('Pedal, automações e variações contínuas de altura não serão aplicados.')
      if (e.type === 'noteOn' && e.velocity) {
        if (!r.open.has(k)) r.open.set(k, [])
        r.open.get(k).push([at, e.velocity])
      } else if (e.type === 'noteOff' || e.type === 'noteOn') {
        const on = r.open.get(k)?.shift()
        if (on) r.notes.push({ k, start: on[0], end: Math.max(at, on[0] + 1), velocity: on[1] })
      }
    }
    for (const r of map.values()) {
      if ([...r.open.values()].some((q) => q.length))
        fail('Há notas sem término. Exporte novamente o arquivo de origem.')
      if (!r.notes.length) continue
      r.key = `${i}:${r.channel}`
      r.name = title || `Pista ${i + 1}`
      r.dest = destino(r, title, tracks.length > 1)
      r.program ??= 0
      rows.push(r)
    }
  }
  if (!rows.length) fail('O arquivo não contém notas para importar.')
  if (rows.length > 64) fail('Escolha um arquivo com até 64 combinações de pista e canal.')
  const bpm = tempos.sort((a, b) => a[0] - b[0])[0]?.[1] ?? 120
  if (tempos.some((t) => t[1] !== bpm))
    alerts.add('Há mudanças de andamento. A música terá um único BPM.')
  if (bpm < 48 || bpm > 200) alerts.add('Ajuste o andamento entre 48 e 200 BPM.')
  const pr = rows.find((r) => r.dest === 0)?.program || 0
  return {
    name,
    rows,
    bars: Math.max(1, Math.ceil(end / bar)),
    bpm,
    alerts: [...alerts],
    som: pr >= 24 && pr <= 31 ? 1 : pr === 13 ? 2 : pr >= 80 ? 3 : 0,
  }
}
export function convert(f, o, prepare = (x) => x) {
  const alerts = [...f.alerts],
    p = abrirPiano(criarMusica('realizador', o.name.trim().slice(0, 120)))
  const start = (o.first - 1) * bar,
    span = o.length * bar
  if (
    !Number.isInteger(o.first) ||
    !Number.isInteger(o.length) ||
    o.first < 1 ||
    o.length < 1 ||
    o.length > 64 ||
    o.first + o.length - 1 > f.bars
  )
    return { error: 'Confira o trecho. Escolha de 1 a 64 compassos dentro do arquivo.' }
  if (!Number.isInteger(o.bpm) || o.bpm < 48 || o.bpm > 200 || !p.nome)
    return { error: 'Dê um nome à música e escolha de 48 a 200 BPM.' }
  p.som = o.som
  p.bpm = o.bpm
  p.partes = Array.from({ length: Math.ceil(o.length / 8) }, (_, i) => ({
    bars: Math.min(8, o.length - 8 * i),
    notes: [],
  }))
  const seen = new Set(),
    used = new Set()
  let moved = 0,
    ignored = 0,
    merged = 0,
    split = 0,
    joined = false
  const snap = (x) => (o.grid ? Math.round(x / 240) * 240 : x)
  f.rows.forEach((r, i) => {
    const c = o.dest[i]
    if (c < 0) return
    if (used.has(c)) joined = true
    else {
      if (r[7] != null) p.vol[c] = Math.round(r[7] / 1.27)
      if (r[10] != null) p.pan[c] = Math.round(r[10] / 0.635 - 100)
    }
    used.add(c)
    for (const n of r.notes) {
      if (n.end <= start || n.start >= start + span) continue
      let k = n.k
      if (c === 1) {
        k = kit.findIndex((a) => a.includes(k))
        if (k < 0) {
          ignored++
          continue
        }
      } else {
        const lo = c === 3 ? 24 : 48,
          hi = lo + 36
        if (k < lo || k > hi) {
          if (!o.octave) {
            ignored++
            continue
          }
          moved++
          while (k < lo) k += 12
          while (k > hi) k -= 12
        }
      }
      let a = clamp(snap(n.start - start), 0, span - (o.grid ? 240 : 1)),
        b = clamp(snap(n.end - start), a + (o.grid ? 240 : 1), span)
      while (a < b) {
        const j = Math.floor(a / (8 * bar)),
          stop = Math.min(b, (j + 1) * 8 * bar)
        const key = [a, k, c].join('-')
        if (seen.has(key)) merged++
        else {
          seen.add(key)
          p.partes[j].notes.push({
            ...note(c, k, a - j * 8 * bar, stop - a),
            velocity: o.velocity ? n.velocity : 96,
          })
        }
        a = stop
        if (a < b) split++
      }
    }
  })
  if (joined) alerts.push('Pistas com o mesmo destino serão unidas e usarão a primeira mixagem.')
  if (moved) alerts.push(`${moved} nota(s) mudam de oitava para caber na grade.`)
  if (ignored)
    alerts.push(`${ignored} nota(s) fora do alcance ou sem percussão equivalente ficam de fora.`)
  if (merged) alerts.push(`${merged} ataque(s) coincidentes serão unidos.`)
  if (split) alerts.push(`${split} nota(s) serão rearticuladas na mudança de parte.`)
  if (!seen.size)
    return { error: 'Nenhuma nota aproveitável. Confira o trecho e os destinos.', alerts }
  const music = prepare(guardarPiano(p)),
    doc = { v: 1, musica: music, versoes: [] }
  if (
    new TextEncoder().encode(
      JSON.stringify({ ...doc, musica: { ...music, bibliotecaEm: Date.now() } }),
    ).length >
      1024 * 1024 ||
    !documentoSonora.safeParse(doc).success
  )
    return { error: 'O projeto excede os limites do Sonora. Selecione menos compassos ou pistas.' }
  return { p, music, alerts, count: seen.size }
}
