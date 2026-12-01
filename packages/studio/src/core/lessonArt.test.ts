import { expect, test } from 'bun:test'
import { PGZERO_EXTENSION } from '../runtime/python/pgzero/contract'
import { RAYLIB_3D_EXTENSION } from '../runtime/python/raylib/contract'
import { preparePythonExecutionSnapshot } from '../runtime/python/snapshot'
import { prepareEditableStudioProject } from '../state/editableProjectValidation'
import { documentFixture } from '../state/fixtures/projectDocuments'
import { installLocalRevision, readLocalRevision } from '../state/projectStorageRevision'
import { isPythonProject } from './editableProject'
import { type LessonArtSlot, lessonArtImageTargetLimits, prepareLessonArt } from './lessonArt'

const PNG =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jH1QAAAAASUVORK5CYII='
// A prova aqui cobre a admissão/transporte dos bytes; o GLB real e seu carregamento
// no jogo são conferidos pelo ensaio de navegador do bloco Molda.
const MODEL = (() => {
  const json = Buffer.from(
    JSON.stringify({ asset: { version: '2.0' }, scene: 0, scenes: [{ nodes: [] }], nodes: [] }),
  )
  const padded = Math.ceil(json.length / 4) * 4
  const bytes = Buffer.alloc(20 + padded, 0x20)
  bytes.writeUInt32LE(0x46546c67, 0)
  bytes.writeUInt32LE(2, 4)
  bytes.writeUInt32LE(bytes.length, 8)
  bytes.writeUInt32LE(padded, 12)
  bytes.writeUInt32LE(0x4e4f534a, 16)
  json.copy(bytes, 20)
  return 'data:model/gltf-binary;base64,' + bytes.toString('base64')
})()
const slot = (over: Partial<LessonArtSlot> = {}): LessonArtSlot => ({
  name: 'minha-chave',
  mode: 'add',
  replaces: null,
  image: { dataUrl: PNG, width: 1, height: 1 },
  ...over,
})
async function project(language: 'javascript' | 'python', kind: 'classic' | 'pro') {
  const raw = documentFixture(language, kind)
  raw.assets = []
  if (raw.programmingLanguage === 'javascript' && raw.kind === 'pro')
    raw.proMeta.templateId = 'vanilla-vite'
  delete raw.coverAssetName
  if (language === 'python') raw.installedExtensions = [{ ...PGZERO_EXTENSION, installedAt: 1 }]
  const ready = await prepareEditableStudioProject(raw)
  if (!ready) throw Error('Missing project fixture')
  return ready
}

test.each([
  ['javascript', 'classic'],
  ['javascript', 'pro'],
  ['python', 'classic'],
  ['python', 'pro'],
] as const)('%s %s conserva o modelo da aula e os arquivos do programa ao reabrir', async (language, kind) => {
  const original = await project(language, kind)
  if (isPythonProject(original))
    original.installedExtensions = [{ ...RAYLIB_3D_EXTENSION, installedAt: 1 }]
  const before = structuredClone(original)
  const model = slot({
    name: 'minha-peca',
    image: { kind: 'model3d', dataUrl: MODEL, originalFileName: 'minha-peca.glb' },
  })
  const out = await prepareLessonArt(original, [model])
  expect(out.failed).toBe(false)
  expect(out.project.id).toBe(original.id)
  expect(out.project.files).toEqual(original.files)
  expect(out.project.tree).toEqual(original.tree)
  const asset = out.project.assets?.find((item) => item.id === 'lesson-art-minha-peca')
  expect(asset).toMatchObject({ kind: 'model3d', dataUrl: MODEL, source: 'lesson-art' })
  if (isPythonProject(out.project)) {
    expect(asset?.proPath?.endsWith('models/minha_peca.glb')).toBe(true)
    const snapshot = await preparePythonExecutionSnapshot(out.project)
    expect(snapshot.files.find((file) => file.path === asset?.proPath)?.bytes).toEqual(
      Uint8Array.from(Buffer.from(MODEL.split(',')[1]!, 'base64')),
    )
  }
  expect((await prepareLessonArt(out.project, [model])).project).toBe(out.project)
  expect(out.project.assets).toHaveLength(1)
  expect(original).toEqual(before)
})
test.each([
  'classic',
  'pro',
] as const)('JavaScript %s admite imagem e conserva programa e identidade ao reabrir', async (kind) => {
  const original = await project('javascript', kind),
    before = structuredClone(original)
  const out = await prepareLessonArt(original, [slot()])
  expect(out.failed).toBe(false)
  expect(out.project.id).toBe(original.id)
  expect(out.project.files).toEqual(original.files)
  expect(out.project.tree).toEqual(original.tree)
  expect(out.project.assets?.[0]).toMatchObject({
    id: 'lesson-art-minha-chave',
    source: 'lesson-art',
    dataUrl: PNG,
  })
  expect((await prepareLessonArt(out.project, [slot()])).project).toBe(out.project)
  expect(original).toEqual(before)
})
test.each([
  'classic',
  'pro',
] as const)('Python %s posiciona mídia junto do entrypoint e o snapshot leva os mesmos bytes', async (kind) => {
  const original = await project('python', kind)
  if (!isPythonProject(original)) throw Error('Missing Python fixture')
  const before = structuredClone(original),
    out = await prepareLessonArt(original, [slot()])
  expect(out.failed).toBe(false)
  if (!isPythonProject(out.project)) throw Error('Python changed language')
  const prefix = kind === 'pro' ? 'src/' : ''
  expect(out.project.assets?.[0]).toMatchObject({
    id: 'lesson-art-minha-chave',
    name: 'minha-chave',
    proPath: prefix + 'images/minha_chave.png',
    source: 'lesson-art',
  })
  expect(out.project.files).toEqual(original.files)
  expect(out.project.tree).toEqual(original.tree)
  const snapshot = await preparePythonExecutionSnapshot(out.project),
    file = snapshot.files.find((file) => file.path === prefix + 'images/minha_chave.png')
  expect(file?.bytes).toEqual(Uint8Array.from(Buffer.from(PNG.split(',')[1]!, 'base64')))
  const repeated = await prepareLessonArt(out.project, [slot()])
  expect(repeated.project).toBe(out.project)
  expect(repeated.project.assets).toHaveLength(1)
  expect(original).toEqual(before)
})
test('substituição conserva o caminho, a identidade e o nome do material sem duplicar a vaga', async () => {
  const original = await project('python', 'classic')
  const first = await prepareLessonArt(original, [slot()])
  const changed = slot({
    image: {
      dataUrl: PNG,
      width: 1,
      height: 1,
      sprite: {
        frameW: 1,
        frameH: 1,
        animations: [{ name: 'brilho', from: 0, to: 0, fps: 4, loop: true }],
      },
    },
  })
  const next = await prepareLessonArt(first.project, [changed])
  expect(next.failed).toBe(false)
  expect(next.project.assets).toHaveLength(1)
  expect(next.project.assets?.[0]?.id).toBe(first.project.assets?.[0]?.id)
  expect(next.project.assets?.[0]?.proPath).toBe(first.project.assets?.[0]?.proPath)
  expect(next.project.assets?.[0]?.sprite?.animations[0]?.name).toBe('brilho')
})
test('imagem própria e metadados futuros não são sobrescritos nem normalizados em silêncio', async () => {
  const original = await project('javascript', 'classic')
  original.assets = [
    {
      id: 'da-crianca',
      name: 'minha-chave',
      kind: 'image',
      source: 'upload',
      dataUrl: PNG,
      width: 1,
      height: 1,
    },
  ]
  expect((await prepareLessonArt(original, [slot()])).project).toBe(original)
  const plain = await project('javascript', 'classic')
  for (const image of [
    { dataUrl: PNG, width: 1, height: 1, scene: { version: 99 } },
    { dataUrl: PNG, width: 1, height: 1, maps: [{ id: 'outro' }] },
  ]) {
    const result = await prepareLessonArt(plain, [slot({ image })])
    expect(result).toEqual({ project: plain, failed: true })
    expect(plain.assets).toEqual([])
  }
})
test('conflito de pasta Python e cancelamento mantêm o jogo anterior inteiro', async () => {
  const original = await project('python', 'classic')
  if (!isPythonProject(original) || original.kind !== 'classic')
    throw Error('Missing Classic Python')
  original.files.images = 'arquivo que não pode virar pasta'
  const before = structuredClone(original),
    result = await prepareLessonArt(original, [slot()])
  expect(result).toEqual({ project: original, failed: true })
  expect(original).toEqual(before)
  const controller = new AbortController()
  controller.abort()
  await expect(
    prepareLessonArt(original, [slot()], { signal: controller.signal }),
  ).rejects.toThrow()
})

test('captura o programa antes da primeira espera e conserva a linhagem local do mesmo projeto', async () => {
  const original = installLocalRevision(await project('python', 'classic'), 'lesson-art-test')
  if (!isPythonProject(original) || original.kind !== 'classic') throw Error('Missing Python')
  const before = original.files['main.py'],
    pending = prepareLessonArt(original, [slot()])
  original.files['main.py'] = 'print("edição posterior")'
  const result = await pending
  expect(result.failed).toBe(false)
  if (!isPythonProject(result.project) || result.project.kind !== 'classic')
    throw Error('Missing prepared Python')
  expect(result.project.files['main.py']).toBe(before)
  expect(readLocalRevision(result.project)).toBe(readLocalRevision(original))
  expect(original.files['main.py']).toBe('print("edição posterior")')
})

test('cancelamento durante a admissão não entrega um candidato para a abertura seguinte', async () => {
  const original = await project('python', 'classic')
  const before = structuredClone(original),
    controller = new AbortController()
  const pending = prepareLessonArt(original, [slot()], { signal: controller.signal })
  controller.abort(new DOMException('A abertura mudou.', 'AbortError'))
  await expect(pending).rejects.toThrow('A abertura mudou.')
  expect(original).toEqual(before)
})

test('o orçamento mede os pixels reais do jogo escolhido, as vagas anteriores e a substituição', async () => {
  const original = await project('python', 'classic')
  const empty = lessonArtImageTargetLimits(original, slot(), [])
  const saved = {
    ...original,
    assets: [
      {
        id: 'pessoal',
        name: 'meu-fundo',
        kind: 'image' as const,
        source: 'upload' as const,
        dataUrl: PNG,
        width: 300,
        height: 300,
      },
    ],
  }
  const addition = lessonArtImageTargetLimits(saved, slot(), [])
  expect(addition.totalImagePixels).toBe(empty.totalImagePixels - 1)
  const replacement = lessonArtImageTargetLimits(
    saved,
    slot({ mode: 'replace', replaces: 'meu-fundo' }),
    [],
  )
  expect(replacement.totalImagePixels).toBe(empty.totalImagePixels)
  const prior = lessonArtImageTargetLimits(saved, slot(), [slot({ name: 'outra-vaga' })])
  expect(prior.totalImagePixels).toBe(empty.totalImagePixels - 2)
  const own = lessonArtImageTargetLimits(
    { ...saved, assets: saved.assets.map((asset) => ({ ...asset, name: 'minha-chave' })) },
    slot(),
    [],
  )
  expect(own.totalImagePixels).toBe(empty.totalImagePixels - 1)
})
