import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { inspectBaseline, verifyFixtureSource } from '../../scripts/proposta/inspect-baseline.mjs'

const root = resolve(import.meta.dir, '../..')
const reference = process.env.BASELINE_REFERENCE_ROOT ?? root
const manifest = JSON.parse(
  readFileSync(resolve(root, 'docs/implantacao/fase-1/baseline-revisao.json'), 'utf8'),
)
describe('P1-01: baseline e evidências reais, conforme adendo da staging', () => {
  test('recusa componente que existe só na staging em vez da main congelada', () => {
    expect(() =>
      verifyFixtureSource(
        reference,
        manifest.sourceCommit,
        'community-kids',
        "import { ChildLimits } from '../../src/app/pais/_components/child-limits'",
      ),
    ).toThrow('Componente ausente na main congelada')
    expect(
      verifyFixtureSource(
        reference,
        manifest.sourceCommit,
        'community-kids',
        "import { ChildCard } from '../../src/app/pais/_components/child-card'",
      ),
    ).toBe(1)
  })
  test('confere os blobs da main, a classificação inteira, documentos e inventário readonly', () => {
    const result = inspectBaseline({ root, reference })
    expect(result.ref).toBe('origin/main')
    expect(result.stagingInspected).toBe(true)
    expect(result.productionRightsInventoried).toBe(true)
    expect(result.classifiedMainFiles).toBeGreaterThan(0)
    expect(result.visualSourceFiles).toBeGreaterThan(0)
    expect(result.classifiedHistoricalFiles).toBeGreaterThan(0)
    expect(result.inspectedCaptures).toBe(15)
    expect(result.evidenceScope).toBe('baseline_integrity_only')
  })
  test('não aceita hash documental alterado ou fonte visual diferente da main congelada', () => {
    const document = structuredClone(manifest)
    document.documentSources[0].sha256 = '0'.repeat(64)
    expect(() => inspectBaseline({ root, reference, manifest: document })).toThrow()
    const visual = structuredClone(manifest)
    visual.visualSources[0].sourceSha256 = '0'.repeat(64)
    expect(() => inspectBaseline({ root, reference, manifest: visual })).toThrow()
  })
  test('mudança de main sem classificação e o probe histórico falso são recusados', () => {
    const incomplete = structuredClone(manifest)
    incomplete.mainChanges.pop()
    expect(() => inspectBaseline({ root, reference, manifest: incomplete })).toThrow()
    expect(() =>
      inspectBaseline({ root, reference, manifest: { ...manifest, stagingInspected: false } }),
    ).toThrow()
  })
})
