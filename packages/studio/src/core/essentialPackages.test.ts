import { expect, test } from 'bun:test'
import { AGE_BANDS } from '@sistemazero/core/age-bands'
import { SERVER_BLOCK_CATALOG } from '../blockly/blockCatalog'
import { STUDIO_ESSENTIAL_PACKAGES, studioEssentialPackage } from './essentialPackages'

for (const band of AGE_BANDS)
  test(`${band}: pacote explícito publicado, real e de um único ambiente`, () => {
    const pack = STUDIO_ESSENTIAL_PACKAGES[band]
    const catalog = new Map(SERVER_BLOCK_CATALOG.map((entry) => [entry.type, entry]))
    expect(pack.band).toBe(band)
    expect(pack.version).toBeGreaterThan(0)
    expect(pack.status).toBe('published')
    expect(new Set(pack.blocks).size).toBe(pack.blocks.length)
    expect(Object.isFrozen(pack.blocks)).toBe(true)
    for (const id of pack.blocks) {
      expect(catalog.has(id)).toBe(true)
      const extension = catalog.get(id)?.extension
      if (extension) expect(extension).toBe(pack.extensionId)
    }
    expect(pack.blocks).not.toContain('sz_g2d_create_ship')
    expect(pack.blocks).not.toContain('sz_mp_connect')
    expect(pack.blocks).toContain(
      pack.extensionId === 'cena-viva' ? 'sz_frame_cv_comecar' : 'sz_g2d_create_sprite',
    )
  })
test('faixa desconhecida não inventa um pacote', () =>
  expect(studioEssentialPackage(null)).toBeNull())
