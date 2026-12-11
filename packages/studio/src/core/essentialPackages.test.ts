import { expect, test } from 'bun:test'
import { AGE_BANDS } from '@sistemazero/core/age-bands'
import { SERVER_BLOCK_CATALOG } from '../blockly/blockCatalog'
import { buildCoreToolbox } from '../blockly/toolbox'
import { findExtensionConflict } from '../extensions/compatibility'
import { gameTwoDToolboxCategory } from '../official-extensions/game-2d/blocks'
import { gameKitToolboxCategory } from '../official-extensions/game-2d-advanced/blocks'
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

test('essenciais e conquistas de extensões incompatíveis só oferecem os blocos da instalada', () => {
  const pack = STUDIO_ESSENTIAL_PACKAGES.construtor
  const granted = [...pack.blocks, 'sz_gk_setup']
  const profile = { level: 'iniciante-2d' as const, allowBlocks: granted, grantedBlockIds: granted }
  function types(contents: readonly unknown[]): string[] {
    return contents.flatMap((entry) => {
      const node = entry as { type?: string; contents?: readonly unknown[] }
      return node.type ? [node.type] : types(node.contents ?? [])
    })
  }
  const empty = types(buildCoreToolbox([], profile, []).contents)
  expect(empty).toContain('sz_js_if_else')
  expect(empty).not.toContain('sz_g2d_create_sprite')
  expect(empty).not.toContain('sz_gk_setup')

  const basic = types(buildCoreToolbox([gameTwoDToolboxCategory], profile, ['game-2d']).contents)
  expect(basic).toContain('sz_g2d_create_sprite')
  expect(basic).not.toContain('sz_gk_setup')
  const advanced = types(
    buildCoreToolbox([gameKitToolboxCategory], profile, ['game-2d-advanced']).contents,
  )
  expect(advanced).toContain('sz_gk_setup')
  expect(advanced).toContain('sz_js_if_else')
  expect(advanced).not.toContain('sz_g2d_create_sprite')

  for (const [candidate, installed] of [
    ['game-2d', 'game-2d-advanced'],
    ['game-2d-advanced', 'game-2d'],
  ])
    expect(
      findExtensionConflict({ id: candidate!, conflictsWith: [] }, [
        { id: installed!, conflictsWith: [] },
      ]),
    ).toBe(installed)
})
