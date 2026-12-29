import { expect, test } from 'bun:test'
import { cpSync, existsSync, mkdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { VOZ_NO_CORTE, volumeNoCorte } from './emenda'
import { sha } from './kit'
import { register, summary } from './medidas'
import { paths, report } from './producao'
import { catalog } from './receita'
import { adjust, changePose, previewFrame, timeline } from './revisao'
import { assemble, captions, group } from './unidade'

const all = catalog()
test('A legenda usa os nomes de André e Débora sem alterar o texto nem o relógio', () => {
  const vtt =
    'WEBVTT\n\n00:00:00.000 --> 00:00:01.000\n[andre] Oi!\n\n00:00:01.000 --> 00:00:02.000\n[debora] Oi, André!'
  expect(captions([{ frames: 60, vtt }])).toBe(
    vtt.replace('[andre]', '[André]').replace('[debora]', '[Débora]') + '\n',
  )
})
test('Diário separa correção e autoria e impede aprovação de mídia alheia', () => {
  const e = { ...all[0]!, curso: 'teste-' + crypto.randomUUID() }
  register(e, { tipo: 'autoria', segundos: 70 })
  register(e, { tipo: 'revisao', segundos: 20 })
  expect(summary(e)).toEqual({ acervo: 0, autoria: 70, revisao: 20, aprovado: false })
  expect(() => register(e, { tipo: 'aprovado', video: '0'.repeat(64) })).toThrow()
})
const family = all.find((e) => e.c.clipe === 'video-a1-abertura')!
test.skipIf(!paths(family, false).folder)(
  'Revisão da boca delimita todos os turnos dos filhos',
  async () => {
    const t = timeline(family)
    const project = JSON.parse(
      readFileSync(join(paths(family, false).folder!, family.c.clipe + '.edisvg'), 'utf8'),
    )
    expect(t.guests.length).toBe(1)
    for (const g of t.guests)
      for (const line of g.lines) {
        expect(t.marks.some((m: any) => m.frame === line.from)).toBe(true)
        expect(t.marks.some((m: any) => m.frame === line.to)).toBe(true)
        expect(() =>
          changePose(project, {
            type: 'lesson-mouth',
            pose: 'O',
            from: line.from - 1,
            to: line.from + 1,
          }),
        ).toThrow(/troca de personagem/)
      }
  },
)
const entry = all.find((e) => e.id === 'computacao-faisca/computacao-faisca-a01-p01')!
test('Uma aula reúne as partes do catálogo uma vez em ordem editorial', () => {
  expect(group(all, entry).map((i) => i.c.clipe)).toEqual([
    'computacao-faisca-a01-p01',
    'computacao-faisca-a01-p02',
  ])
})
test('Uma aula incompleta é bloqueada antes de abrir uma pasta de entrega', async () => {
  const e = all.find((e) => !existsSync(e.file))
  if (e) await expect(assemble(all, e)).rejects.toThrow(/direção/)
})
test('Legenda deslocada pelo quadro inicial acumulado, sem prolongar o último som', () => {
  const clip = { frames: 1, vtt: 'WEBVTT\n\n00:00:00.000 --> 00:00:00.034\nteste' }
  expect(captions([clip, clip, clip, clip])).toContain('00:00:00.100 --> 00:00:00.133')
  expect(() => captions([{ ...clip, vtt: clip.vtt.replace('.034', '.120') }])).toThrow()
})
// Uma revisão de roteiro pode invalidar a voz do piloto. Use uma montagem
// válida do acervo local e teste sempre em uma cópia.
const narrada = all.find((e) => {
  if (!paths(e, false).folder) return false
  const state = report(e)
  return state.voz && !state.erro
})
test.skipIf(!narrada)(
  'Corrigir uma sílaba e desfazer sem tocar nos originais',
  async () => {
    if (!narrada) throw Error('Sem projeto com voz atual')
    const source = paths(narrada, false)
    const e = { ...narrada, curso: 'teste-' + crypto.randomUUID() }
    const target = paths(e, false)
    mkdirSync(target.dir, { recursive: true })
    cpSync(source.record, target.record)
    cpSync(source.folder!, join(target.dir, source.state.revisao), { recursive: true })
    const before = timeline(e)
    const t = performance.now()
    const command = { type: 'lesson-mouth', pose: 'MBP', from: 6, to: 7 }
    await adjust(e, { version: before.version, command })
    const updated = timeline(e)
    console.log('Revisão com seis prévias em ms', Math.round(performance.now() - t))
    expect(updated.undo).toBe(true)
    expect(updated.marks.findLast((m: any) => m.frame <= 6).pose).toBe('MBP')
    expect(updated.tracks).toEqual(before.tracks)
    const hash = (path: string) => sha(readFileSync(path))
    const file = (s: string) => hash(join(paths(e, false).folder!, s))
    for (const f of ['voz.mp3', 'gestos.json', 'legendas.vtt', 'sons.json'])
      expect(file(f)).toBe(hash(join(source.folder!, f)))
    await expect(adjust(e, { version: before.version, command })).rejects.toThrow(/Outra edição/)
    const corrected = hash(await previewFrame(e, 6, updated.version))
    const unchanged = hash(await previewFrame(e, 7, updated.version))
    await adjust(e, { version: updated.version, undo: true })
    expect(timeline(e).version).toBe(before.version)
    expect(hash(await previewFrame(e, 6, before.version))).not.toBe(corrected)
    expect(hash(await previewFrame(e, 7, before.version))).toBe(unchanged)
    expect(timeline(narrada).version).toBe(before.version)
  },
  45000,
)
test('acusa a troca de voz no meio de uma palavra e aceita a troca na pausa', () => {
  // Um segundo de voz e um segundo de pausa.
  const pcm = Buffer.alloc(4 * 48000)
  for (let i = 0; i < 48000; i++) pcm.writeInt16LE(Math.round(9000 * Math.sin(i / 20)), i * 2)
  expect(volumeNoCorte(pcm, 0.7)).toBeGreaterThan(VOZ_NO_CORTE)
  expect(volumeNoCorte(pcm, 1.4)).toBeLessThan(VOZ_NO_CORTE)
  expect(volumeNoCorte(pcm, 2)).toBeLessThan(VOZ_NO_CORTE)
})
