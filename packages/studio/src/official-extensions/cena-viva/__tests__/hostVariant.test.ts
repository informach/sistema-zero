import { describe, expect, test } from 'bun:test'
import { createEmptyProject } from '../../../core/project'
import { THREE_CDN } from '../../../preview/coreImports'
import { renderProjectToPreviewDocAsync } from '../../../preview/renderProject'
import { cenaVivaManifest } from '..'

/**
 * O documento de verdade (o mesmo caminho do player, da capa e da conferência): a mesa 3D leva o
 * importmap do three e o motor como módulo; o palco 2D continua script clássico, sem importmap.
 */
const code = (palco: '2d' | '3d') => `SZCenaViva.cena({
  palco: "${palco}",
  inicio: "pronta:floresta",
  elenco: [{ quem: "pronta:gato", coluna: 0, linha: 1 }],
  roteiros: [
    { quando: "comecar", quem: "pronta:gato", com: [], fazer: function (eu) { eu.andar("direita", 2); } },
  ],
});
`

async function documentFor(palco: '2d' | '3d'): Promise<string> {
  const base = createEmptyProject('mesa', 'Mesa')
  return renderProjectToPreviewDocAsync({
    ...base,
    installedExtensions: [{ id: 'cena-viva', version: cenaVivaManifest.version, installedAt: 1 }],
    files: { ...base.files, 'script.js': code(palco) },
  } as never)
}

describe('a variante do palco no documento', () => {
  test('mesa 3D: importmap com o three e o motor como módulo', async () => {
    const html = await documentFor('3d')
    expect(html).toContain('<script type="importmap"')
    expect(html).toContain(THREE_CDN)
    expect(html).toContain('type="module"')
  })

  test('palco 2D: script clássico, sem importmap nem three', async () => {
    const html = await documentFor('2d')
    expect(html).not.toContain('<script type="importmap"')
    expect(html).not.toContain(THREE_CDN)
  })
})
