import { afterEach, expect, test } from 'bun:test'
import { createHash } from 'node:crypto'
import { assetToJson, createLessonAsset } from '@sistemazero/pinta/assets'
import { writePintaLessonDocument } from '@sistemazero/pinta/assets/lesson'
import { createBlankProjectSnapshot } from '@sistemazero/studio/blank-project'
import { prepareEditableStudioProject } from '@sistemazero/studio/editable-project-validation'
import { readGalleryPintaCopy, readGallerySnapshot } from '../src/lib/gallery-snapshot'

const original = globalThis.fetch
afterEach(() => {
  globalThis.fetch = original
})

test('teacher keeps inline Python Pro and Pinta documents readable through the shared materializer', async () => {
  for (const value of [
    {
      formatVersion: 3,
      programmingLanguage: 'python',
      kind: 'pro',
      tree: { 'main.py': { kind: 'file', content: 'print("ação")' } },
      assets: [{ id: 'drawing', name: 'herói' }],
    },
    { kind: 'pixel-sprite', name: 'Meu desenho', layers: [{ pixels: [0, 1, 2] }] },
  ]) {
    globalThis.fetch = Object.assign(
      async () => new Response(Bun.gzipSync(JSON.stringify(value))),
      { preconnect: original.preconnect },
    )
    expect(await readGallerySnapshot({ url: 'inline', parts: [] })).toEqual(value)
  }
})
test('teacher restores the saved program and exact asset parts, rejecting missing or altered images', async () => {
  const part = JSON.stringify({ id: 'dino', dataUrl: 'data:image/png;base64,AA==' }),
    hash = createHash('sha256').update(part).digest('hex')
  let corrupt = false
  globalThis.fetch = Object.assign(
    async (url: string | URL | Request) =>
      new Response(
        Bun.gzipSync(
          String(url) === 'manifest'
            ? JSON.stringify({
                format: 'sz-studio-parts',
                version: 1,
                program: { id: 'game', files: { 'script.js': 'jump()' } },
                assets: [hash],
              })
            : corrupt
              ? '{}'
              : part,
        ),
      ),
    { preconnect: original.preconnect },
  )
  const ticket = { url: 'manifest', parts: [{ hash, url: 'part' }] }
  expect(await readGallerySnapshot(ticket)).toEqual({
    id: 'game',
    files: { 'script.js': 'jump()' },
    assets: [JSON.parse(part)],
  })
  await expect(readGallerySnapshot({ ...ticket, parts: [] })).rejects.toThrow('sem uma imagem')
  corrupt = true
  await expect(readGallerySnapshot(ticket)).rejects.toThrow('corrompida')
})

/**
 * D3 (revisão): a professora abre a cópia de um trabalho da aula escolhido na galeria da escola com
 * os mesmos leitores da galeria de sempre: o manifesto selado do Estúdio (versão 2, com as partes)
 * pelo materializador e pelo `prepareEditableStudioProject` do visualizador, e o documento completo
 * da aula do Pinta (formato 8) pelo codec nativo. As cópias de sempre continuam abrindo.
 */
const PROJETO = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
const sha = (value: string) => createHash('sha256').update(value).digest('hex')
function serve(files: Record<string, string>) {
  globalThis.fetch = Object.assign(
    async (url: string | URL | Request) => {
      const body = files[String(url)]
      return body === undefined
        ? new Response(null, { status: 404 })
        : new Response(Bun.gzipSync(body))
    },
    { preconnect: original.preconnect },
  )
}

test('D3: a cópia do Estúdio de um trabalho da aula (manifesto selado v2 com a parte) abre no visualizador', async () => {
  const asset = {
    id: 'nave',
    name: 'nave',
    kind: 'image',
    dataUrl:
      'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
    width: 1,
    height: 1,
  }
  const part = JSON.stringify(asset)
  const program = {
    ...createBlankProjectSnapshot(PROJETO, 'Meu jogo'),
    kind: 'classic',
    assets: [],
  }
  serve({
    manifest: JSON.stringify({
      format: 'sz-studio-parts',
      version: 2,
      requirements: {
        envelopeVersion: 2,
        projectFormat: program.formatVersion,
        materials: 'legacy',
      },
      program,
      assets: [sha(part)],
    }),
    part,
  })
  const raw = await readGallerySnapshot({
    url: 'manifest',
    parts: [{ hash: sha(part), url: 'part' }],
  })
  const project = await prepareEditableStudioProject(raw)
  expect(project?.id).toBe(PROJETO)
  expect(project?.name).toBe('Meu jogo')
  expect(project?.assets?.map((item) => item.id)).toEqual(['nave'])
  // A parte que falta ou que não confere não abre.
  await expect(readGallerySnapshot({ url: 'manifest', parts: [] })).rejects.toThrow(
    'sem uma imagem',
  )
})

test('D3: a cópia do Pinta de um trabalho da aula (documento completo da aula) abre; o desenho de sempre também', async () => {
  const drawing = createLessonAsset('vector-background', 32, 'Meu farol')
  const lesson = await writePintaLessonDocument(drawing, [drawing])
  if (!lesson.ok) throw new Error(lesson.reason)
  serve({ lesson: lesson.json, legacy: assetToJson(drawing) })
  const opened = await readGalleryPintaCopy(await readGallerySnapshot({ url: 'lesson', parts: [] }))
  if (opened.format !== 'lesson') throw new Error('Documento da aula esperado.')
  expect([opened.root.id, opened.root.name, opened.assets.length]).toEqual([
    drawing.id,
    lesson.document.root.name,
    1,
  ])
  const legacy = await readGalleryPintaCopy(await readGallerySnapshot({ url: 'legacy', parts: [] }))
  if (legacy.format !== 'asset') throw new Error('Desenho de sempre esperado.')
  expect([legacy.asset.id, legacy.asset.kind]).toEqual([drawing.id, drawing.kind])
  // O documento da aula torto não abre (nunca vira um desenho vazio).
  serve({
    broken: JSON.stringify({ format: 'pinta-lesson', version: 1, rootId: 'x', gallery: {} }),
  })
  await expect(
    readGalleryPintaCopy(await readGallerySnapshot({ url: 'broken', parts: [] })),
  ).rejects.toThrow('não pôde ser aberto')
})
