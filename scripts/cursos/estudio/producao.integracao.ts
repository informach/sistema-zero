import { expect, test } from 'bun:test'
import { execFileSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { EDISVG_APP } from '../lib/edisvg'
import { read, sha, work } from './kit'
import { paths, published } from './producao'
import { available, catalog, inspect, recipe } from './receita'
import { reconcile } from './reconciliar'
import { limparEmenda, tratarTomada } from './voz'

const load = (s: string) => import(pathToFileURL(join(EDISVG_APP, s + '.ts')).href)
const { parseProject } = await load('src/shared/project')
const { executeDocumentTransaction } = await load('src/shared/documentCommands')
const { spoken, anchor } = await load('../../packages/edi-speech/src/phones')
const { evaluateAnimation } = await load('../../packages/edi-motion/src/index')
const all = catalog()
const key = 'computacao-faisca/computacao-faisca-a01-p01'
const clip = all.find((e) => e.id === key)!
test('Âncoras e referências da fila inteira, inclusive as frases repetidas', () => {
  expect(all.length).toBeGreaterThanOrEqual(182)
  expect(new Set(all.map((e) => e.id)).size).toBe(all.length)
  for (const e of all) {
    const words = spoken(e.texto).map((text: string, i: number) => ({ text, start: i, end: i + 1 }))
    for (const cue of [...e.c.planos, ...e.c.eventos]) anchor(words, cue.ancora, cue.ocorrencia)
    if (existsSync(e.file)) inspect(e, recipe.parse(JSON.parse(read(e.file))))
  }
})
test('O vídeo contém apenas a cena e os apoios didáticos', () => {
  const source = JSON.parse(read(clip.file))
  delete source.marca
  expect(recipe.parse(source).marca).toBe(false)
  expect(recipe.safeParse({ ...source, marca: true }).success).toBe(false)
  for (const arte of ['situar', 'logo', 'numero-aula', 'numero-parte']) {
    const r = recipe.parse(source)
    r.pecas[0]!.arte = arte
    expect(() => inspect(clip, r)).toThrow(/fora do vídeo/)
  }
  for (const e of all.filter((e) => existsSync(e.file))) {
    expect(recipe.parse(JSON.parse(read(e.file))).marca).toBe(false)
    const dir = published(e)
    if (!dir) continue
    const board = JSON.parse(read(join(dir, e.c.clipe + '.edisvg'))).artboards[0]
    expect(board.scene.nodes.map((n: any) => n.name)).toEqual(['Câmera'])
    const names = board.scene.nodes[0].children.map((n: any) => n.name)
    expect(names).not.toContain('Marca')
    expect(names).not.toContain('aula')
  }
})
test('Rejeita arte ausente, ator fora da faixa e nome de peça repetido', () => {
  const r = recipe.parse(JSON.parse(read(clip.file)))
  r.pecas[0]!.arte = 'arte-que-nao-existe'
  expect(() => inspect(clip, r)).toThrow()
  r.pecas[1]!.id = r.pecas[0]!.id
  expect(() => inspect(clip, r)).toThrow(/repetido/)
  r.atores[1]!.id = 'debinha-arquiteto'
  expect(() => inspect(clip, r)).toThrow(/Idade/)
})
const base = paths(clip, false).folder
test.skipIf(!base)('Preserva a boca e os braços ao remontar com outra posição de objeto', () => {
  const p = parseProject(JSON.parse(read(join(base!, 'base.json'))))
  const sessionId = crypto.randomUUID()
  const commands = [
    { type: 'lesson-mouth', pose: 'MBP', from: 12, to: 17 },
    { type: 'lesson-gesture', pose: 'apontar-d', actor: 'helena', from: 20, to: 40 },
    {
      type: 'lesson-shot',
      from: 90,
      to: 115,
      zoom: 1.4,
      box: { x: 410, y: 180, width: 1000, height: 400 },
    },
  ]
  const edit = executeDocumentTransaction(
    { project: p, revision: 0, sessionId },
    { projectId: p.id, sessionId, revision: 0, artboardId: p.artboards[0].id, commands },
  ).project
  const next = structuredClone(p)
  const layers = next.artboards[0].scene.nodes.find((n: any) => n.name === 'Câmera').children
  const target = layers
    .flatMap((n: any) => [n, ...(n.children ?? [])])
    .find((n: any) => n.name === 'casa-0')
  target.transform.x += 18
  const result = parseProject(reconcile(p, edit, next))
  expect(result.artboards[0].production.overrides[0].pose).toBe('MBP')
  expect(result.artboards[0].scene).toEqual(next.artboards[0].scene)
  expect(result.motion.animations[0].tracks).toEqual(edit.motion.animations[0].tracks)
  for (const f of [0, 19, 40, 89, 115, 570]) {
    const before = evaluateAnimation(p.motion.animations[0], f)
    const after = evaluateAnimation(result.motion.animations[0], f)
    for (const [k, t] of before) expect(after.get(k)).toEqual(t)
  }
})
// O filme só existe com a narração do texto atual: roteiro novo ainda sem voz pula a entrega.
test.skipIf(!base || !available(clip))('Entrega portável, uma voz e um arquivo por clipe', () => {
  const dir = published(clip)
  if (!dir) throw Error('Execute lote computacao-faisca 1')
  const proj = JSON.parse(read(join(dir, clip.c.clipe + '.ediaula')))
  expect(proj.assets.length).toBe(1)
  expect(proj.assets[0].path).toBe('./aula.mp4')
  expect(sha(readFileSync(join(dir, 'aula.mp4')))).toBe(
    JSON.parse(read(join(dir, 'verificado.json'))).video,
  )
  const streams = JSON.parse(
    execFileSync(
      'ffprobe',
      ['-v', 'error', '-show_streams', '-of', 'json', join(dir, 'aula.mp4')],
      { encoding: 'utf8' },
    ),
  ).streams
  expect(streams.map((s: any) => s.codec_type)).toEqual(['video', 'audio'])
  expect(Math.abs(Number(streams[0].duration) - Number(streams[1].duration))).toBeLessThan(1 / 30)
})
test('Mídia de apoio aceita WebM silencioso e WAV separado e recusa voz dupla', async () => {
  const importer = await load('../ediaula/scripts/aula-automatica/importar-vetorial')
  const folder = mkdtempSync(join(work, 'overlay-'))
  const ff = (args: string[]) => execFileSync('ffmpeg', ['-v', 'error', ...args], { cwd: folder })
  const spec = {
    version: 1,
    source: 'edisvg',
    width: 160,
    height: 90,
    duration: 1,
    course: 'teste',
    clip: 'apoio',
    fps: 30,
    media: { kind: 'overlay', video: 'ator.webm', voice: 'voz.wav' },
  }
  writeFileSync(join(folder, 'origem.json'), JSON.stringify(spec))
  const input = ['-f', 'lavfi', '-i', 'color=red:size=160x90:rate=30:duration=1']
  ff(['-f', 'lavfi', '-i', 'sine=frequency=250:duration=1', 'voz.wav'])
  ff([...input, '-i', 'voz.wav', '-c:v', 'libvpx', '-c:a', 'libopus', 'ator.webm'])
  expect(() => importer.importar(folder, true)).toThrow(/duplicada/)
  ff([...input, '-an', '-c:v', 'libvpx', '-y', 'ator.webm'])
  importer.importar(folder, true)
  const proj = JSON.parse(read(join(folder, 'apoio.ediaula')))
  expect(proj.assets.map((s: any) => s.hasAudio)).toEqual([false, true])
  expect(() => importer.importar(folder, true)).toThrow(/EEXIST/)
})
test('Toda receita pronta associa as ações às peças desenhadas', () => {
  for (const e of all.filter((e) => existsSync(e.file))) {
    const r = recipe.parse(JSON.parse(read(e.file)))
    expect(r.situacoes.length).toBeGreaterThan(0)
    for (const s of r.situacoes) expect(r.pecas.some((p) => p.id === s.ilustracao)).toBe(true)
    for (const g of r.gestos.filter((g) => g.pose.startsWith('apontar-')))
      expect(g.alvo).toBeTruthy()
  }
  const r = recipe.parse(JSON.parse(read(clip.file)))
  const g = r.gestos.find((g) => g.pose.startsWith('apontar-'))!
  delete g.alvo
  expect(() => inspect(clip, r)).toThrow(/Alvo/)
})
test.skipIf(!base)('Palmas em contato, sem duplicar batidas e sem tocar na pausa', async () => {
  const { lengths } = await import('./som')
  for (const e of all.filter((e) => e.curso === 'computacao-faisca' && e.c.aula === 1)) {
    const dir = paths(e, false).folder!
    const p = JSON.parse(read(join(dir, e.c.clipe + '.edisvg')))
    const animation = p.motion.animations[0]
    const gestures = JSON.parse(read(join(dir, 'gestos.json')))
    const sounds = JSON.parse(read(join(dir, 'sons.json')))
    const pauses = JSON.parse(read(join(dir, 'pausas.json')))
    const nodes = new Map<string, any>()
    function walk(n: any) {
      nodes.set(n.name, n)
      n.children?.forEach(walk)
    }
    p.artboards[0].scene.nodes.forEach(walk)
    for (const fx of sounds) {
      const start = fx.quadro / 30,
        end = start + lengths[fx.efeito as keyof typeof lengths]
      expect(pauses.some((p: any) => p.start < end && p.end > start)).toBe(false)
    }
    expect(sounds.filter((fx: any) => fx.efeito === 'palma').length).toBe(3)
    for (const g of gestures.filter((g: any) => g.pose === 'palma')) {
      expect(sounds.filter((s: any) => s.efeito === 'palma' && s.quadro === g.quadro).length).toBe(
        1,
      )
      for (const side of ['e', 'd']) {
        const sign = side === 'd' ? 1 : -1
        const find = (name: string) => nodes.get(g.actor + '-' + name + '-' + side)
        for (const off of [-4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6, 7]) {
          const state = evaluateAnimation(animation, g.quadro + off)
          const arm = find('braco'),
            fore = find('antebraco')
          const upper = state.get(arm.id).rotation - 10 * sign
          const lower = upper + state.get(fore.id).rotation + 5 * sign
          const wrist =
            arm.transform.px -
            89 * Math.sin((upper * Math.PI) / 180) -
            84 * Math.sin((lower * Math.PI) / 180)
          expect(lower + sign * state.get(find('palma').id).rotation).toBeCloseTo(0, 3)
          expect(state.get(find('palma').id).opacity).toBe(100)
          const contact = off >= 0 && off <= Math.round((g.at + 0.13) * 30) - g.quadro
          if (contact) {
            expect(
              89 * Math.cos((upper * Math.PI) / 180) + 84 * Math.cos((lower * Math.PI) / 180),
            ).toBeCloseTo(33, 3)
            expect(sign * (wrist - 240)).toBeCloseTo(10, 3)
          } else if (off === -4 || off === 7) expect(sign * (wrist - 240)).toBeGreaterThan(24)
          else if (off < 0 || off >= 4) expect(sign * (wrist - 240)).toBeGreaterThan(10)
        }
      }
    }
  }
})
const abertura = all.find((e) => e.c.clipe === 'video-a1-abertura')!
test.skipIf(!paths(abertura, false).folder)(
  'Diálogos de casa usam o elenco correto e uma boca por vez',
  async () => {
    const e = abertura
    const dir = paths(e, false).folder!
    const p = JSON.parse(read(join(dir, e.c.clipe + '.edisvg')))
    const prod = p.artboards[0].production,
      clip = p.motion.animations[0]
    expect(prod.guests.map((g: any) => g.actor)).toEqual(['zappy'])
    const subtitles = read(join(dir, 'legendas.vtt'))
    expect(subtitles).toContain('doze')
    expect(subtitles).not.toContain('treze')
    expect(subtitles).toContain('[Zappy]')
    expect(subtitles).not.toMatch(/\[(Dedé|Debinha)\]/)
    for (const guest of prod.guests) {
      const { from, to } = guest.lines[0]
      let action = 0
      for (let t = from; t < to; t++) {
        const frame = evaluateAnimation(clip, t)
        expect(frame.get(prod.targets.rest).opacity).toBe(100)
        for (const other of prod.guests)
          if (guest.actor !== other.actor) expect(frame.get(other.targets.rest).opacity).toBe(100)
        if (frame.get(guest.targets.rest).opacity === 0) action++
      }
      expect(action).toBeGreaterThan(5)
    }
  },
)

for (const lado of ['antes', 'depois'] as const) {
  test(`Diálogo · limpa o resto de voz ${lado} da participação sem cortar a fala vizinha`, () => {
    const ms = 48
    const pcm = Buffer.alloc(2 * 500 * ms)
    const borda = (inicio: number, fim: number) =>
      lado === 'antes'
        ? pcm.subarray(pcm.length - 2 * fim * ms, pcm.length - 2 * inicio * ms)
        : pcm.subarray(2 * inicio * ms, 2 * fim * ms)
    borda(0, 75).fill(31)
    borda(100, 170).fill(18)
    borda(260, 500).fill(22)
    const protegido = Buffer.from(borda(260, 500))
    const tamanho = pcm.length
    expect(limparEmenda(pcm, lado, 0.28)).toBe(200 * ms)
    expect(borda(0, 170).every((b) => b === 0)).toBe(true)
    expect(borda(260, 500).equals(protegido)).toBe(true)
    expect(pcm.length).toBe(tamanho)
  })
  test(`Diálogo · se não há silêncio seguro ${lado}, preserva as palavras`, () => {
    const pcm = Buffer.alloc(48000, 64)
    const original = Buffer.from(pcm)
    expect(limparEmenda(pcm, lado, 0.4)).toBe(0)
    expect(pcm.equals(original)).toBe(true)
    expect(limparEmenda(Buffer.alloc(48000), lado, 0.05)).toBe(0)
    expect(limparEmenda(Buffer.alloc(0), lado, 0.3)).toBe(0)
  })
}

test('Diálogo · remove o bip na pausa e mantém a palavra inteira para depois da espera', () => {
  const raw = Buffer.alloc(96000, 17)
  const words = [
    { start: 0.15, end: 0.25, text: 'tocar' },
    { start: 0.8, end: 0.9, text: 'olha' },
  ]
  const phones = [
    { start: 0.25, end: 0.8, text: 'sil' },
    { start: 0.8, end: 0.85, text: 'ɔ' },
  ]
  const take = { raw, phones, words }
  tratarTomada(take, 'atual', {
    sha256: 'atual',
    tempos: [
      [0.25, 0.25],
      [0.8, 0.5],
      [0.9, 0.9],
    ],
    silenciar: [[0.3, 0.4]],
  })
  expect(words[1]?.start).toBeCloseTo(0.5)
  expect(phones[0]?.end).toBeCloseTo(0.5)
  expect(phones[1]?.start).toBeCloseTo(0.5)
  expect(phones[1]?.end).toBeCloseTo(0.7)
  expect(raw.readInt16LE(33600)).toBe(0)
  expect(raw.readInt16LE(48000)).toBe(4369)
  expect(raw.length).toBe(96000)
  expect(() => tratarTomada(take, 'outra', { sha256: 'atual' })).toThrow('nova gravação')
  expect(() => tratarTomada(take, 'atual', { sha256: 'atual', silenciar: [[0.45, 0.6]] })).toThrow(
    'entre palavras',
  )
  expect(() =>
    tratarTomada(take, 'atual', {
      sha256: 'atual',
      tempos: [
        [0, 0],
        [0.4, 0.55],
        [0.5, 0.5],
      ],
    }),
  ).toThrow('inválidas')
})
