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

for (const band of AGE_BANDS)
  test(`${band}: essenciais incluem fundamentos de programação utilizáveis no ambiente`, () => {
    const pack = STUDIO_ESSENTIAL_PACKAGES[band]
    if (pack.extensionId === 'cena-viva') {
      // The younger presentation uses the visual programming vocabulary of Cena Viva.
      // Its drawers are not the generic JavaScript Programming category.
      for (const id of ['sz_frame_cv_comecar', 'sz_cv_repetir', 'sz_cv_se', 'sz_cv_esperar'])
        expect(pack.blocks).toContain(id)
      return
    }
    const programming = SERVER_BLOCK_CATALOG.filter(
      (entry) => entry.palettePath[0] === 'Programação' && pack.blocks.includes(entry.type),
    )
    expect(programming.length).toBeGreaterThan(0)
    for (const id of [
      'sz_val_number',
      'sz_val_compare',
      'sz_js_var_create',
      'sz_js_var_assign',
      'sz_js_var_increment',
      'sz_js_if_else',
      'sz_js_repeat',
    ])
      expect(programming.some((entry) => entry.type === id)).toBe(true)
  })
test('faixa desconhecida não inventa um pacote', () =>
  expect(studioEssentialPackage(null)).toBeNull())
