import { expect, test } from 'bun:test'
import { documentoSonora } from '@sistemazero/core/activity-games/sonora'
import { parseMidi, writeMidi } from 'midi-file'
import { convert, demo, encode, read } from '../src/components/sonora/midi'

const options = {
  name: 'Teste',
  bpm: 120,
  first: 1,
  length: 1,
  dest: [0],
  velocity: true,
  grid: false,
  octave: true,
  som: 0,
}
function arquivo({
  pitch = 60,
  channel = 0,
  start = 120,
  duration = 240,
  numerator = 4,
  format = 0,
} = {}) {
  return Uint8Array.from(
    writeMidi({
      header: { format, ticksPerBeat: 480 },
      tracks: [
        [
          {
            deltaTime: 0,
            type: 'timeSignature',
            numerator,
            denominator: 4,
            metronome: 24,
            thirtyseconds: 8,
          },
          { deltaTime: start, type: 'noteOn', channel, noteNumber: pitch, velocity: 79 },
          { deltaTime: duration, type: 'noteOff', channel, noteNumber: pitch, velocity: 0 },
          { deltaTime: 0, type: 'endOfTrack' },
        ],
      ],
    }),
  )
}
test('MIDI 0 escala pulsos, duração e intensidade sem quantização automática', () => {
  const f = read(arquivo({ start: 125 }), 'a.mid')
  const { music } = convert(f, options)
  expect(music.partes[0].piano.notes[0]).toMatchObject({
    pitch: 60,
    start: 250,
    duration: 480,
    velocity: 79,
  })
  expect(documentoSonora.safeParse({ v: 1, musica: music, versoes: [] }).success).toBe(true)
  expect(
    convert(f, { ...options, grid: true, velocity: false }).p.partes[0].notes[0],
  ).toMatchObject({ start: 240, velocity: 96 })
})
test('MIDI 1 preserva canais, BPM, instrumentos e permite selecionar pistas', () => {
  const f = demo()
  const { p } = convert(f, { ...options, dest: [0, 1, 3], bpm: f.bpm, som: 1 })
  const bytes = encode(p, [0, 1, 3])
  const raw = parseMidi(bytes)
  expect(raw.header).toMatchObject({ format: 1, ticksPerBeat: 960, numTracks: 4 })
  const q = read(bytes, 'b.mid')
  expect(q.rows.map((r) => r.channel)).toEqual([0, 9, 1])
  expect(q.bpm).toBe(f.bpm)
  expect(q.som).toBe(1)
  expect(q.rows.map((r) => r.notes)).toEqual(f.rows.map((r) => r.notes))
  expect(read(encode(p, [3]), 'baixo.mid').rows.map((r) => r.dest)).toEqual([3])
})
test('Limites de altura, bateria desconhecida e seleção vazia', () => {
  const f = read(arquivo({ pitch: 96 }), 'a.mid')
  expect(convert(f, options).p.partes[0].notes[0].pitch).toBe(84)
  for (const ajustes of [
    { octave: false },
    { dest: [1] },
    { dest: [-1] },
    { bpm: 201 },
    { length: 65 },
  ]) {
    expect(convert(f, { ...options, ...ajustes }).error).toBeTruthy()
  }
})
test('Recorte e divisão de nota na passagem de uma parte a outra', () => {
  const f = read(arquivo({ start: 8 * 1920 - 120 }), 'a.mid')
  const r = convert(f, { ...options, length: 9 })
  expect(r.p.partes.map((b) => b.bars)).toEqual([8, 1])
  expect(r.p.partes.map((b) => b.notes[0].duration)).toEqual([240, 240])
  expect(convert(f, { ...options, first: 9 }).p.partes[0].notes[0].start).toBe(0)
})
test('Rejeita MIDI truncado, tamanho excessivo, comprimento inválido, tipo 2 e 3/4', () => {
  const mal = arquivo()
  mal.fill(255, 22, 26)
  for (const a of [
    arquivo().slice(0, -1),
    new Uint8Array(1048577),
    mal,
    arquivo({ format: 2 }),
    arquivo({ numerator: 3 }),
  ])
    expect(() => read(a, 'teste.mid')).toThrow()
})

test('LMMS com canal único e sem programas preserva as três pistas e o BPM do arquivo', () => {
  const data = parseMidi(encode(convert(demo(), { ...options, dest: [0, 1, 3] }).p, [0, 1, 3]))
  data.tracks = data.tracks.map((track) =>
    track
      .filter((e) => e.type !== 'programChange')
      .map((e) => (e.channel == null ? e : { ...e, channel: 0 })),
  )
  const f = read(Uint8Array.from(writeMidi(data)), 'lmms.mid')
  expect(f.rows.map((r) => r.dest)).toEqual([0, 1, 3])
  expect(f.bpm).toBe(120)
  expect(convert(f, { ...options, dest: f.rows.map((r) => r.dest) }).count).toBe(31)
  for (const t of data.tracks)
    for (const e of t) if (e.type === 'trackName' && e.text === 'Ritmo') e.text = 'Track 2'
  expect(read(Uint8Array.from(writeMidi(data)), 'sem-nome.mid').rows.map((r) => r.dest)).toEqual([
    0, 1, 3,
  ])
})
