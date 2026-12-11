import { expect, test } from 'bun:test'
import { AGE_BANDS } from '@sistemazero/core/age-bands'
import { findExtension } from '../official-extensions'
import { studioEssentialPackage } from './essentialPackages'
import { createPedagogicalPreviewProject } from './pedagogicalPreview'

test('prévia usa o motor e a versão oficiais sem alterar os essenciais', () => {
  expect(
    createPedagogicalPreviewProject('construtor', 'preview-core', null).installedExtensions,
  ).toEqual([])
  for (const band of AGE_BANDS) {
    const pack = studioEssentialPackage(band)!
    const project = createPedagogicalPreviewProject(band, `preview-${band}`)
    expect(project.installedExtensions).toEqual([
      {
        id: pack.extensionId,
        version: findExtension(pack.extensionId)!.manifest.version,
        installedAt: project.createdAt,
      },
    ])
    expect(project.blocksState).toBeDefined()
  }
})
