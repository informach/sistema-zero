import { describe, expect, test } from 'bun:test'
import { classifyJournal, readJournal } from '../../scripts/journal-preflight'

const entry = (idx: number, when: number) => ({ idx, tag: `00${idx}_x`, when, hash: `h${idx}` })

describe('preflight do journal Members', () => {
  test('banco vazio: tudo pendente, nada pulado', () => {
    const result = classifyJournal([entry(1, 10), entry(2, 20)], [])
    expect(result).toMatchObject({ watermark: null, appliedKnown: 0, ok: true })
    expect(result.pending.map((e) => e.idx)).toEqual([1, 2])
  })

  test('migration com marca abaixo da maior aplicada e sem hash gravado seria pulada', () => {
    // Produção recebeu a "177" da main com marca 50; a staging tem 178–184 com marcas 30–40.
    const journal = [entry(176, 10), entry(178, 30), entry(184, 40), entry(185, 60)]
    const applied = [
      { hash: 'h176', createdAt: 10 },
      { hash: 'main-177', createdAt: 50 },
    ]
    const result = classifyJournal(journal, applied)
    expect(result.watermark).toBe(50)
    expect(result.wouldSkip.map((e) => e.idx)).toEqual([178, 184])
    expect(result.pending.map((e) => e.idx)).toEqual([185])
    expect(result.unknownApplied).toEqual([{ hash: 'main-177', createdAt: 50 }])
    expect(result.ok).toBe(false)
  })

  test('marca igual à maior aplicada também é pulada (o migrador exige estritamente maior)', () => {
    const result = classifyJournal([entry(1, 10), entry(2, 10)], [{ hash: 'h1', createdAt: 10 }])
    expect(result.wouldSkip.map((e) => e.idx)).toEqual([2])
  })

  test('histórico alinhado: aplicadas reconhecidas e as novas acima da marca', () => {
    const result = classifyJournal(
      [entry(1, 10), entry(2, 20), entry(3, 30)],
      [
        { hash: 'h1', createdAt: 10 },
        { hash: 'h2', createdAt: 20 },
      ],
    )
    expect(result).toMatchObject({ appliedKnown: 2, ok: true })
    expect(result.pending.map((e) => e.idx)).toEqual([3])
  })

  test('o journal do repositório é lido com o hash de cada arquivo', () => {
    const entries = readJournal()
    expect(entries.length).toBeGreaterThan(184)
    expect(entries[184]?.tag).toBe('0184_certificate_workload')
    expect(entries.every((e) => /^[0-9a-f]{64}$/.test(e.hash))).toBe(true)
    expect(new Set(entries.map((e) => e.hash)).size).toBe(entries.length)
  })
})
