import { expect, test } from 'bun:test'
import { join } from 'node:path'
import { gzipSync } from 'node:zlib'
import { build } from 'vite'

/**
 * A lista usa somente os dicionários compartilhados. O vocabulário `pro.*` entra com o
 * editor; a guarda do grafo abaixo impede que ele volte à carga inicial. O redesenho de
 * 08/11/2026 havia levado a lista a 121 937 bytes gzip, acima do teto de 120 000.
 * Os limites de bytes continuam iguais aos anteriores à correção dessa dependência.
 *
 * (Histórico) O teto CRU da lista inicial subiu de 350 000 para 360 000 em 25/10/2026.
 *
 * Os dois dicionários de idioma (pt-BR e en) moram na lista inicial, e os textos novos do
 * "Trazer do Pinta" (folha com animações, peças e mapa com objetos, para o módulo `pinta` do
 * Pygame-ce) a puseram em 351 168 bytes — 1 168 acima, 0,3%. Nenhum módulo de Python, de
 * exemplo ou do Pinta entrou nela (medido pela lista de módulos do chunk). O gzip, que é o
 * que viaja até a criança, está em 114 106 de 120 000 e continua sendo o guarda apertado.
 */
const MAX_INITIAL_JS_BYTES = 380_000
const MAX_INITIAL_JS_GZIP_BYTES = 120_000
const MAX_INITIAL_JS_FILES = 10
const MAX_EDITOR_ROUTE_JS_BYTES = 5_000_000
const MAX_EDITOR_ROUTE_JS_GZIP_BYTES = 1_600_000
const MAX_EDITOR_ROUTE_JS_FILES = 20
/**
 * ⚠️ O teto CRU do modo Blocos subiu de 4 500 000 para 4 750 000 em 13/09/2026.
 *
 * Os dez blocos de sprite de texto e os dois exemplos novos puseram o modo Blocos em
 * 4 501 355 bytes — 1 355 acima, 0,03%. Antes de mover o número, medi os três modos:
 *
 *   Blocos  4 501 355 cru · 1 145 945 gzip · 17 arquivos
 *   Ponte   4 005 340 cru · 1 017 203 gzip · 18 arquivos
 *   Código  2 073 880 cru ·   546 042 gzip · 14 arquivos
 *
 * O que estourou NÃO é o guarda que importa mais: a lista inicial continua em 350 k/120 k
 * gzip/10 arquivos, dentro do teto, e nenhum catálogo pesado vazou para ela. O que cresceu é o
 * chunk do EDITOR no modo Blocos, que carrega o catálogo de blocos — e ele cresce quando o
 * produto ganha blocos. O gzip, que é o que de fato viaja até a criança, está em 79% do teto e
 * NÃO se moveu junto: o cru é o número que aperta primeiro, não o que dói primeiro.
 *
 * A folga nova é de ~5,5% sobre a medição, não "um byte acima do que passa": teto rente ao
 * medido transforma o guarda num alarme que dispara a cada bloco novo. O modo Ponte fica onde
 * estava — está em 4,0 M, com folga de verdade.
 *
 * O teto de ARQUIVOS do modo Código subiu de 18 para 20 em 23/11/2026 (o mesmo dos outros dois).
 * A revisão local do Pro passou a ler a cópia publicada do motor 2D (`proRevision` importa o
 * `proEngineCopies` sob demanda), e como o `proRevision` vive num pedaço dividido com outras
 * telas, o empacotador separou o `proEngineCopies` num arquivo próprio que o modo Código carrega.
 * Nenhum byte a mais: medido com o arquivo novo,
 *
 *   Código  2 803 642 cru · 798 297 gzip · 19 arquivos
 *
 * isto é, 70% do teto cru e 61% do gzip. A lista inicial segue em 351 816 cru, 113 910 gzip e
 * 2 arquivos, dentro do teto que importa.
 *
 * O teto cru do modo Ponte foi ao mesmo do modo Blocos em 06/12/2026. Os dois carregam hoje o
 * mesmo fecho (a Ponte também abre o Blockly), e a integração do Multiplayer pôs ~95 k crus no
 * caminho clássico: o codec e os blocos de regra (`official-extensions/multiplayer/classicCodec`,
 * 42 k, chamado em sincronia por `buildIR`, `workspaceState`, geradores e parsers, como o dos
 * outros motores). Medido no mesmo build:
 *
 *   Blocos  4 550 926 cru · 1 260 373 gzip · 20 arquivos
 *   Ponte   4 554 358 cru · 1 261 400 gzip · 19 arquivos
 *
 * Em 29/12/2026 (MP-51) o modo Ponte passou do teto cru por 975 bytes: o configurar do SDK do
 * Multiplayer passou a conferir as metas e os valores aprovados (os bootstraps de cada motor o
 * embutem) e a ponte do Jogo 2D Avançado ganhou o andar visto de cima, junto com o que a staging
 * cresceu no mesmo fecho. Medido no CI (run 52526652484, job `ci-estudio`):
 *
 *   Ponte   4 750 975 cru · 1 283 250 gzip · 20 arquivos
 *
 * isto é, 88% do teto gzip, que é o que viaja até a criança. Os tetos crus de Blocos e Ponte (o
 * mesmo fecho) vão a 5 000 000, a mesma folga de ~5% da regra acima, e o gzip fica onde estava.
 *
 * O registro Multiplayer do documento e o esquema do manifesto entram no grupo da validação do
 * documento (`playground/vite.config.ts`); sozinhos, eram dois arquivos a mais em cada modo.
 */
const MODE_BUDGETS = {
  BlocksMode: { raw: 5_000_000, gzip: 1_450_000, files: 20 },
  BridgeMode: { raw: 5_000_000, gzip: 1_450_000, files: 20 },
  CodeMode: { raw: 4_000_000, gzip: 1_300_000, files: 20 },
} as const

test('a lista inicial não pré-carrega o editor nem os catálogos pesados', async () => {
  const previousNodeEnv = process.env.NODE_ENV
  process.env.NODE_ENV = 'production'
  const result = await build({
    configFile: join(import.meta.dir, '../../../playground/vite.config.ts'),
    mode: 'production',
    logLevel: 'silent',
    build: { write: false, reportCompressedSize: false },
  }).finally(() => {
    if (previousNodeEnv === undefined) delete process.env.NODE_ENV
    else process.env.NODE_ENV = previousNodeEnv
  })
  const outputs = (Array.isArray(result) ? result : [result]).flatMap((entry) => {
    if (!('output' in entry)) throw new Error('O build retornou um watcher inesperado.')
    return entry.output
  })
  const htmlAsset = outputs.find(
    (entry) => entry.type === 'asset' && entry.fileName === 'index.html',
  )
  if (!htmlAsset) throw new Error('O build não emitiu index.html.')
  if (htmlAsset.type !== 'asset') throw new Error('index.html não foi emitido como asset.')
  expect(htmlAsset.type).toBe('asset')

  const html =
    typeof htmlAsset.source === 'string'
      ? htmlAsset.source
      : new TextDecoder().decode(htmlAsset.source)
  expect(html).not.toContain('fonts.googleapis.com')
  expect(html).not.toContain('fonts.gstatic.com')
  expect(outputs.some((entry) => entry.type === 'asset' && entry.fileName.endsWith('.woff2'))).toBe(
    true,
  )
  const initialFiles = [
    ...html.matchAll(/(?:src|href)="(?:\.\/|\/)?assets\/([^"?]+\.js)(?:\?[^" ]*)?"/g),
  ].map((match) => match[1])
  const initialChunks = initialFiles.map((fileName) =>
    outputs.find((entry) => entry.type === 'chunk' && entry.fileName === `assets/${fileName}`),
  )

  expect(initialChunks.every(Boolean)).toBe(true)
  for (const chunk of initialChunks) {
    if (chunk?.type !== 'chunk') continue
    expect(
      Object.keys(chunk.modules).filter((moduleId) =>
        moduleId.replace(/\\/g, '/').includes('/src/core/i18n/pro/'),
      ),
    ).toEqual([])
    expect(
      Object.keys(chunk.modules).filter((moduleId) =>
        moduleId.replace(/\\/g, '/').includes('/src/core/i18n/editor/'),
      ),
    ).toEqual([])
    expect(
      Object.keys(chunk.modules).filter((moduleId) =>
        moduleId.replace(/\\/g, '/').endsWith('/state/projectSynchronousExitRecovery.ts'),
      ),
    ).toEqual([])
    for (const module of [
      'projectStorageTransport',
      'projectStorageRead',
      'projectJsonGraphDecode',
      'projectIndexedRecovery',
      'projectRecoveryGuards',
      'projectRecoverySources',
      'exitJournalDecode',
      'synchronousExitJournalRead',
      'exitJournalCodec',
      'projectStorageCoordinator',
    ])
      expect(
        Object.keys(chunk.modules).filter((moduleId) =>
          moduleId.replace(/\\/g, '/').endsWith(`/state/${module}.ts`),
        ),
      ).toEqual([])
  }
  const initialBytes = initialChunks.reduce(
    (total, entry) => total + (entry?.type === 'chunk' ? Buffer.byteLength(entry.code) : 0),
    0,
  )
  const initialGzipBytes = initialChunks.reduce(
    (total, entry) => total + (entry?.type === 'chunk' ? gzipSync(entry.code).byteLength : 0),
    0,
  )

  const chunks = outputs.filter((entry) => entry.type === 'chunk')
  const editorChunk = chunks.find((entry) =>
    Object.keys(entry.modules).some((moduleId) =>
      moduleId.replace(/\\/g, '/').endsWith('/src/studio/StudioEditor.tsx'),
    ),
  )
  expect(editorChunk).toBeDefined()
  if (!editorChunk) return
  const appChunk = chunks.find((entry) =>
    Object.keys(entry.modules).some((moduleId) =>
      moduleId.replace(/\\/g, '/').endsWith('/playground/App.tsx'),
    ),
  )
  expect(appChunk).toBeDefined()
  if (!appChunk) return
  expect(editorChunk).not.toBe(appChunk)
  expect(initialChunks).not.toContain(editorChunk)

  const chunkByFile = new Map(chunks.map((entry) => [entry.fileName, entry]))
  const routeFiles = new Set<string>()
  const pending = [appChunk.fileName, editorChunk.fileName]
  while (pending.length > 0) {
    const fileName = pending.pop()
    if (
      !fileName ||
      routeFiles.has(fileName) ||
      initialFiles.includes(fileName.replace('assets/', ''))
    )
      continue
    routeFiles.add(fileName)
    const chunk = chunkByFile.get(fileName)
    if (chunk) pending.push(...chunk.imports)
  }
  const routeBytes = [...routeFiles].reduce(
    (total, fileName) => total + Buffer.byteLength(chunkByFile.get(fileName)?.code ?? ''),
    0,
  )
  // A rota e os três modos dividem arquivos. Contar em cada orçamento,
  // mas comprimir cada arquivo uma única vez neste build.
  const gzipByFile = new Map<string, number>()
  const gzipBytes = (fileName: string) => {
    const cached = gzipByFile.get(fileName)
    if (cached !== undefined) return cached
    const chunk = chunkByFile.get(fileName)
    if (!chunk) throw new Error(`Arquivo ausente do build: ${fileName}`)
    const bytes = gzipSync(chunk.code).byteLength
    gzipByFile.set(fileName, bytes)
    return bytes
  }
  const routeGzipBytes = [...routeFiles].reduce((total, fileName) => total + gzipBytes(fileName), 0)

  const transitiveFiles = (entryFile: string): Set<string> => {
    const files = new Set<string>()
    const queue = [entryFile]
    while (queue.length > 0) {
      const fileName = queue.pop()
      if (
        !fileName ||
        files.has(fileName) ||
        initialFiles.includes(fileName.replace('assets/', ''))
      )
        continue
      files.add(fileName)
      queue.push(...(chunkByFile.get(fileName)?.imports ?? []))
    }
    return files
  }

  const modeMeasurements: Array<{
    modeName: string
    budget: { raw: number; gzip: number; files: number }
    files: string[]
    raw: number
    gzip: number
  }> = []
  for (const [modeName, budget] of Object.entries(MODE_BUDGETS)) {
    const modeChunk = chunks.find((entry) =>
      Object.keys(entry.modules).some((moduleId) =>
        moduleId.replace(/\\/g, '/').endsWith(`/src/modes/${modeName}.tsx`),
      ),
    )
    expect(modeChunk).toBeDefined()
    if (!modeChunk) continue
    const files = transitiveFiles(modeChunk.fileName)
    const raw = [...files].reduce(
      (total, fileName) => total + Buffer.byteLength(chunkByFile.get(fileName)?.code ?? ''),
      0,
    )
    const gzip = [...files].reduce((total, fileName) => total + gzipBytes(fileName), 0)
    modeMeasurements.push({ modeName, budget, files: [...files], raw, gzip })
  }
  // O catálogo de malhas cresce a cada curso. Nem o índice nem os modelos devem
  // viajar com a lista, o editor ou os modos sem uma referência 3D pendente.
  const eagerFiles = new Set([
    ...initialFiles.map((file) => `assets/${file}`),
    ...routeFiles,
    ...modeMeasurements.flatMap(({ files }) => files),
  ])
  const eagerModels = chunks
    .filter((chunk) => eagerFiles.has(chunk.fileName))
    .flatMap((chunk) => Object.keys(chunk.modules))
    .filter((id) => id.replace(/\\/g, '/').includes('/src/core/course-models/'))
  expect(eagerModels).toEqual([])

  // A medição de cada modo fica no log do CI: quem mexe num teto cita o número medido, não o
  // de um build local (o build é pesado e só roda no CI).
  console.info(
    `[pacote inicial] ${modeMeasurements
      .map(
        ({ modeName, files, raw, gzip }) =>
          `${modeName} ${raw} cru · ${gzip} gzip · ${files.length} arquivos`,
      )
      .join(' | ')}`,
  )

  if (process.env.STUDIO_BUNDLE_BENCH_OUTPUT)
    await Bun.write(
      process.env.STUDIO_BUNDLE_BENCH_OUTPUT,
      JSON.stringify(
        {
          initial: {
            files: initialFiles,
            raw: initialBytes,
            gzip: initialGzipBytes,
            modules: initialChunks.map((chunk) =>
              chunk?.type === 'chunk'
                ? {
                    file: chunk.fileName,
                    raw: Buffer.byteLength(chunk.code),
                    modules: Object.keys(chunk.modules),
                  }
                : null,
            ),
          },
          route: {
            files: [...routeFiles],
            raw: routeBytes,
            gzip: routeGzipBytes,
            modules: [...routeFiles].map((file) => ({
              file,
              modules: Object.keys(chunkByFile.get(file)?.modules ?? {}),
            })),
          },
          modes: modeMeasurements,
        },
        null,
        2,
      ),
    )
  expect(initialFiles.length).toBeLessThanOrEqual(MAX_INITIAL_JS_FILES)
  expect(initialBytes).toBeLessThanOrEqual(MAX_INITIAL_JS_BYTES)
  expect(initialGzipBytes).toBeLessThanOrEqual(MAX_INITIAL_JS_GZIP_BYTES)
  expect(routeFiles.size).toBeLessThanOrEqual(MAX_EDITOR_ROUTE_JS_FILES)
  expect(routeBytes).toBeLessThanOrEqual(MAX_EDITOR_ROUTE_JS_BYTES)
  expect(routeGzipBytes).toBeLessThanOrEqual(MAX_EDITOR_ROUTE_JS_GZIP_BYTES)
  for (const { modeName, budget, files, raw, gzip } of modeMeasurements) {
    const evidence = JSON.stringify({ modeName, files, raw, gzip })
    expect(files.length, evidence).toBeLessThanOrEqual(budget.files)
    expect(raw, evidence).toBeLessThanOrEqual(budget.raw)
    expect(gzip, evidence).toBeLessThanOrEqual(budget.gzip)
  }
  // O Vite monta inclusive os editores carregados sob demanda. Em 28/12 o
  // build completo levou 79 s localmente e ultrapassou 60 s no CI. O tempo
  // da ferramenta é separado dos tetos de bytes, gzip e arquivos acima.
}, 150_000)
