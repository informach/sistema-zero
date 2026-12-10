import { afterEach, expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import {
  type ActivityManifest,
  type ActivityManifestApplyView,
  ApplyActivityManifestCommandSchema,
  PreviewActivityManifestCommandSchema,
} from '@sistemazero/core/activity-manifests'
import {
  activityManifestFixture,
  libraryManifestFixture,
  MANIFEST_ACTIVITY_ID,
  MANIFEST_DRAFT_ID,
  MANIFEST_LIBRARY_ID,
  manifestPreviewFixture,
} from './activity-manifests'

if (typeof document === 'undefined') GlobalRegistrator.register({ url: 'http://admin.test/' })
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')
const { ActivityManifestImport } = await import(
  '../../src/app/admin/bibliotecas/activity-manifest-import'
)
const { ActivityManifestExport } = await import(
  '../../src/app/admin/bibliotecas/activity-manifest-export'
)

const originalFetch = globalThis.fetch
const originalCreateObjectURL = URL.createObjectURL
const originalRevokeObjectURL = URL.revokeObjectURL
const originalAnchorClick = HTMLAnchorElement.prototype.click
const roots: { root: ReturnType<typeof createRoot>; container: HTMLDivElement }[] = []
type Sent = { path: string; method: string; body: unknown }

afterEach(async () => {
  for (const { root, container } of roots.splice(0)) {
    await act(async () => root.unmount())
    container.remove()
  }
  globalThis.fetch = originalFetch
  URL.createObjectURL = originalCreateObjectURL
  URL.revokeObjectURL = originalRevokeObjectURL
  HTMLAnchorElement.prototype.click = originalAnchorClick
})

function server(
  options: Parameters<typeof manifestPreviewFixture>[2] & {
    failApply?: number
    staleApply?: boolean
    exportError?: boolean
    omitCurrent?: boolean
  } = {},
) {
  const sent: Sent[] = []
  let failures = options.failApply ?? 0
  globalThis.fetch = Object.assign(
    async (input: RequestInfo | URL, init?: RequestInit) => {
      const path = String(input),
        method = init?.method ?? 'GET'
      const body: unknown = typeof init?.body === 'string' ? JSON.parse(init.body) : null
      sent.push({ path, method, body })
      if (path.endsWith('/manifests/preview')) {
        const command = PreviewActivityManifestCommandSchema.parse(body)
        const view = manifestPreviewFixture(command.manifest, command.targetLibraryId, options)
        return Response.json(
          options.omitCurrent
            ? {
                ...view,
                items: view.items.map((item) => ({
                  ...item,
                  currentContent: null,
                  reason:
                    'O conteúdo atual foi omitido desta comparação para manter a prévia dentro do limite. Exporte a atividade para conferir.',
                })),
              }
            : view,
        )
      }
      if (path.endsWith('/manifests/apply')) {
        const command = ApplyActivityManifestCommandSchema.parse(body)
        if (options.staleApply)
          return Response.json(
            {
              error: {
                code: 'ACTIVITY_MANIFEST_PREVIEW_STALE',
                message: 'A biblioteca mudou. Confira a importação novamente.',
              },
            },
            { status: 409 },
          )
        if (failures-- > 0)
          return Response.json({ error: { code: 'SERVICE_UNAVAILABLE' } }, { status: 503 })
        const entries =
          command.manifest.kind === 'library' ? command.manifest.activities : [command.manifest]
        return Response.json({
          operationId: command.operationId,
          libraryId: command.targetLibraryId ?? MANIFEST_LIBRARY_ID,
          libraryStatus: command.targetLibraryId ? 'unchanged' : 'created',
          items: entries.map((entry) => ({
            sourceNamespace: entry.sourceNamespace,
            key: entry.key,
            activityId: MANIFEST_ACTIVITY_ID,
            draftId: MANIFEST_DRAFT_ID,
            status: 'created',
          })),
        } satisfies ActivityManifestApplyView)
      }
      if (path.endsWith('/manifest')) {
        if (options.exportError)
          return Response.json(
            {
              error: {
                code: 'ACTIVITY_MANIFEST_NOT_PORTABLE',
                message:
                  'Esta biblioteca tem projetos ou anexos. Não é possível exportar no formato atual.',
              },
            },
            { status: 422 },
          )
        return Response.json(
          path.includes('/libraries/') ? libraryManifestFixture : activityManifestFixture,
        )
      }
      throw new Error(`Requisição inesperada: ${method} ${path}`)
    },
    { preconnect: originalFetch.preconnect },
  )
  return sent
}

function button(label: string) {
  const found = [...document.querySelectorAll('button')].find(
    (item) => item.textContent?.trim() === label,
  )
  if (!found) throw new Error(`Botão ausente: ${label}`)
  return found
}
async function click(label: string) {
  await act(async () => button(label).click())
}
async function source(value: unknown) {
  const control = document.querySelector('textarea')
  if (!control) throw new Error('Conteúdo JSON ausente')
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')?.set?.call(
      control,
      typeof value === 'string' ? value : JSON.stringify(value),
    )
    control.dispatchEvent(new Event('input', { bubbles: true }))
    control.dispatchEvent(new Event('change', { bubbles: true }))
  })
}
async function mount(element: React.ReactNode) {
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  roots.push({ root, container })
  await act(async () => root.render(element))
  return { root, container }
}
async function renderImport(targetLibraryId: string | null = null, canWrite = true) {
  const imported: { result: ActivityManifestApplyView; kind: ActivityManifest['kind'] }[] = []
  const opened: { draftId: string; activityId: string }[] = []
  const props = {
    targetLibraryId,
    canWrite,
    targetLibraryTitle: 'Minha biblioteca',
    onImported: (result: ActivityManifestApplyView, kind: ActivityManifest['kind']) => {
      imported.push({ result, kind })
    },
    onOpenDraft: (draftId: string, activityId: string) => {
      opened.push({ draftId, activityId })
    },
  }
  const rendered = await mount(<ActivityManifestImport {...props} />)
  await click('Importar manifesto')
  return { ...rendered, imported, opened, props }
}

test('biblioteca inteira: conferir só lê a prévia; aplicar envia o manifesto e abre o resultado', async () => {
  const sent = server()
  const { imported, opened } = await renderImport()
  await source(libraryManifestFixture)
  await click('Conferir importação')
  expect(sent.map((item) => item.path)).toEqual(['/api/activity-library/manifests/preview'])
  expect(document.body.textContent?.includes('1 nova')).toBe(true)
  expect(document.body.textContent?.includes('Atividades fora do arquivo são preservadas.')).toBe(
    true,
  )
  await click('Aplicar importação')
  expect(sent).toHaveLength(2)
  const command = ApplyActivityManifestCommandSchema.parse(sent[1]?.body)
  expect(command.targetLibraryId).toBeNull()
  expect(command.manifest).toEqual(libraryManifestFixture)
  expect(command.expectedFingerprint).toBe('a'.repeat(64))
  expect(command.resolutions).toEqual([])
  expect(imported[0]?.kind).toBe('library')
  await click('Abrir rascunho')
  expect(opened).toEqual([{ draftId: MANIFEST_DRAFT_ID, activityId: MANIFEST_ACTIVITY_ID }])
  expect(sent.some((item) => /\/(publish|reviews?)(\/|$)/.test(item.path))).toBe(false)
})

test('atividade avulsa precisa da biblioteca aberta e biblioteca inteira também pode ir para ela', async () => {
  const sent = server()
  const rendered = await renderImport()
  await source(activityManifestFixture)
  await click('Conferir importação')
  expect(sent).toHaveLength(0)
  expect(document.body.textContent?.includes('Abra a biblioteca que vai recebê-la')).toBe(true)
  await act(async () =>
    rendered.root.render(
      <ActivityManifestImport {...rendered.props} targetLibraryId={MANIFEST_LIBRARY_ID} />,
    ),
  )
  await click('Importar manifesto')
  await source(activityManifestFixture)
  await click('Conferir importação')
  await click('Aplicar importação')
  expect(ApplyActivityManifestCommandSchema.parse(sent[1]?.body).targetLibraryId).toBe(
    MANIFEST_LIBRARY_ID,
  )
  expect(rendered.imported[0]?.kind).toBe('activity')
  await click('Importar outro arquivo')
  await source(libraryManifestFixture)
  await click('Conferir importação')
  expect(PreviewActivityManifestCommandSchema.parse(sent[2]?.body).targetLibraryId).toBe(
    MANIFEST_LIBRARY_ID,
  )
})

test('conflitos não escolhem substituir; compara os títulos e mantém decisão explícita por item', async () => {
  const sent = server({
    status: 'conflict',
    libraryStatus: 'conflict',
    libraryReason: 'Os dados desta biblioteca já publicada mudarão no catálogo.',
  })
  await renderImport(MANIFEST_LIBRARY_ID)
  await source(libraryManifestFixture)
  await click('Conferir importação')
  expect(button('Aplicar importação').disabled).toBe(true)
  expect(
    [...document.querySelectorAll<HTMLInputElement>('input[type=radio]')].some(
      (item) => item.checked,
    ),
  ).toBe(false)
  expect(document.body.textContent?.includes('já publicada mudarão no catálogo')).toBe(true)
  const titleDetails = [...document.querySelectorAll('details')].filter(
    (item) => item.querySelector('summary')?.textContent === 'Título',
  )
  await act(async () => {
    for (const details of titleDetails) {
      details.open = true
      details.dispatchEvent(new Event('toggle'))
    }
  })
  expect(document.body.textContent?.includes('Título editado manualmente')).toBe(true)
  expect(document.body.textContent?.includes('No arquivo')).toBe(true)
  const choices = [...document.querySelectorAll<HTMLInputElement>('input[type=radio]')]
  await act(async () => {
    choices.find((item) => item.name.endsWith('-library') && item.value === 'keep')?.click()
  })
  expect(button('Aplicar importação').disabled).toBe(true)
  await act(async () => {
    choices.find((item) => item.name.includes('-activity-') && item.value === 'replace')?.click()
  })
  expect(button('Aplicar importação').disabled).toBe(false)
  await click('Aplicar importação')
  expect(ApplyActivityManifestCommandSchema.parse(sent[1]?.body).resolutions).toEqual([
    {
      kind: 'library',
      sourceNamespace: libraryManifestFixture.sourceNamespace,
      key: libraryManifestFixture.key,
      action: 'keep',
    },
    {
      kind: 'activity',
      sourceNamespace: activityManifestFixture.sourceNamespace,
      key: activityManifestFixture.key,
      action: 'replace',
    },
  ])
})

test('resposta perdida repete corpo, escolhas e operationId sem outra prévia', async () => {
  const sent = server({ failApply: 1 })
  const { imported } = await renderImport(MANIFEST_LIBRARY_ID)
  await source(activityManifestFixture)
  await click('Conferir importação')
  await click('Aplicar importação')
  expect(imported).toHaveLength(0)
  expect(document.querySelector('textarea')?.closest('fieldset')?.disabled).toBe(true)
  await click('Repetir a mesma importação')
  expect(sent.map((item) => item.path.split('/').at(-1))).toEqual(['preview', 'apply', 'apply'])
  expect(sent[2]?.body).toEqual(sent[1]?.body)
  expect(imported).toHaveLength(1)
})

test('conteúdo atual omitido pelo servidor não aparece como vazio ou ausente no rascunho', async () => {
  server({ status: 'conflict', omitCurrent: true })
  await renderImport(MANIFEST_LIBRARY_ID)
  await source(activityManifestFixture)
  await click('Conferir importação')
  expect(document.body.textContent?.includes('O conteúdo atual foi omitido desta comparação')).toBe(
    true,
  )
  expect(
    document.body.textContent?.includes('não está disponível nesta comparação lado a lado'),
  ).toBe(true)
  expect(
    [...document.querySelectorAll('summary')].some((item) => item.textContent === 'Título'),
  ).toBe(false)
  expect(button('Aplicar importação').disabled).toBe(true)
})

test('prévia vencida exige nova conferência; editar JSON também remove a prévia anterior', async () => {
  const sent = server({ staleApply: true })
  await renderImport(MANIFEST_LIBRARY_ID)
  await source(activityManifestFixture)
  await click('Conferir importação')
  await click('Aplicar importação')
  expect(document.querySelector('[aria-label="Prévia da importação"]') === null).toBe(true)
  expect(document.querySelector('textarea')?.closest('fieldset')?.disabled).toBe(false)
  await click('Conferir importação')
  expect(sent).toHaveLength(3)
  await source({ ...activityManifestFixture, contentVersion: 2 })
  expect(document.querySelector('[aria-label="Prévia da importação"]') === null).toBe(true)
})

test('conflito bloqueado e equipe sem escrita podem conferir, mas nunca aplicar', async () => {
  server({ status: 'conflict', blocked: true })
  const rendered = await renderImport(MANIFEST_LIBRARY_ID)
  await source(activityManifestFixture)
  await click('Conferir importação')
  expect(button('Aplicar importação').disabled).toBe(true)
  expect(document.body.textContent?.includes('está bloqueada')).toBe(true)
  await act(async () =>
    rendered.root.render(<ActivityManifestImport {...rendered.props} canWrite={false} />),
  )
  await click('Importar manifesto')
  await source(activityManifestFixture)
  await click('Conferir importação')
  expect(button('Aplicar importação').disabled).toBe(true)
  expect(document.body.textContent?.includes('Só a administração aplica')).toBe(true)
})

test('arquivo JSON preenche a fonte; arquivo grande e JSON inválido não chamam o servidor', async () => {
  const sent = server()
  await renderImport(MANIFEST_LIBRARY_ID)
  const control = document.querySelector<HTMLInputElement>('input[type=file]')!
  const file = new File([JSON.stringify(activityManifestFixture)], 'minha-atividade.json', {
    type: 'application/json',
  })
  Object.defineProperty(control, 'files', { configurable: true, value: [file] })
  await act(async () => {
    control.dispatchEvent(new Event('change', { bubbles: true }))
    await Promise.resolve()
  })
  expect(document.querySelector('textarea')?.value.includes('Organize os passos')).toBe(true)
  await click('Conferir importação')
  expect(sent).toHaveLength(1)
  await source('{ quebrado')
  await click('Conferir importação')
  expect(sent).toHaveLength(1)
  expect(document.body.textContent?.includes('não é um JSON válido')).toBe(true)
  const large = new File(['x'.repeat(2 * 1024 * 1024 + 1)], 'grande.json')
  Object.defineProperty(control, 'files', { configurable: true, value: [large] })
  await act(async () => control.dispatchEvent(new Event('change', { bubbles: true })))
  expect(document.body.textContent?.includes('até 2 MiB')).toBe(true)
  expect(sent).toHaveLength(1)
})

test('trocar destino descarta resposta de prévia que terminou tarde', async () => {
  let resolve: (value: Response) => void = () => {
    throw new Error('Requisição não iniciada')
  }
  globalThis.fetch = Object.assign(
    () =>
      new Promise<Response>((done) => {
        resolve = done
      }),
    { preconnect: originalFetch.preconnect },
  )
  const rendered = await renderImport(MANIFEST_LIBRARY_ID)
  await source(activityManifestFixture)
  await click('Conferir importação')
  await act(async () =>
    rendered.root.render(
      <ActivityManifestImport
        {...rendered.props}
        targetLibraryId="44444444-4444-4444-8444-444444444444"
      />,
    ),
  )
  await act(async () =>
    resolve(Response.json(manifestPreviewFixture(activityManifestFixture, MANIFEST_LIBRARY_ID))),
  )
  await click('Importar manifesto')
  expect(document.querySelector('textarea')?.value).toBe('')
  expect(document.querySelector('[aria-label="Prévia da importação"]') === null).toBe(true)
})

async function selectParts(manifests: readonly ActivityManifest[]) {
  const control = document.querySelector<HTMLInputElement>('input[type=file]')!
  expect(control.multiple).toBe(true)
  const files = manifests.map(
    (manifest, index) =>
      new File([JSON.stringify(manifest)], `parte-${index + 1}.json`, { type: 'application/json' }),
  )
  Object.defineProperty(control, 'files', { configurable: true, value: files })
  await act(async () => {
    control.dispatchEvent(new Event('change', { bubbles: true }))
    await Promise.resolve()
  })
}

test('várias partes mantêm o destino, a ordem e a conferência de cada arquivo sem sair da seleção', async () => {
  const sent = server()
  const { imported } = await renderImport(MANIFEST_LIBRARY_ID)
  const second = { ...activityManifestFixture, key: 'segunda-atividade' }
  await selectParts([activityManifestFixture, second])
  expect(document.body.textContent?.includes('Arquivo 1 de 2: parte-1.json')).toBe(true)
  await click('Conferir importação')
  await click('Aplicar importação')
  expect(imported).toHaveLength(0)
  expect(button('Abrir atividade importada').disabled).toBe(true)
  await click('Carregar próxima parte')
  expect(document.body.textContent?.includes('Arquivo 2 de 2: parte-2.json')).toBe(true)
  expect(document.body.textContent?.includes('1 de 2 arquivos importados')).toBe(true)
  expect(document.querySelector('[aria-label="Prévia da importação"]') === null).toBe(true)
  expect(JSON.parse(document.querySelector('textarea')!.value).key).toBe(second.key)
  await click('Conferir importação')
  await click('Aplicar importação')
  expect(document.body.textContent?.includes('2 de 2 arquivos importados')).toBe(true)
  const applies = sent
    .filter((request) => request.path.endsWith('/apply'))
    .map((request) => ApplyActivityManifestCommandSchema.parse(request.body))
  expect(applies.map((request) => request.targetLibraryId)).toEqual([
    MANIFEST_LIBRARY_ID,
    MANIFEST_LIBRARY_ID,
  ])
  expect(applies.map((request) => request.manifest.key)).toEqual([
    activityManifestFixture.key,
    second.key,
  ])
  expect(applies[0]!.operationId).not.toBe(applies[1]!.operationId)
  await click('Abrir atividade importada')
  expect(imported).toHaveLength(1)
})

test('a fila não avança sem confirmação e repete o mesmo pedido quando a rede falha', async () => {
  const sent = server({ failApply: 1 })
  await renderImport(MANIFEST_LIBRARY_ID)
  await selectParts([activityManifestFixture, { ...activityManifestFixture, key: 'parte-dois' }])
  await click('Conferir importação')
  await click('Aplicar importação')
  expect(document.body.textContent?.includes('0 de 2 arquivos importados')).toBe(true)
  expect(document.body.textContent?.includes('Carregar próxima parte')).toBe(false)
  await click('Repetir a mesma importação')
  const applies = sent.filter((request) => request.path.endsWith('/apply'))
  expect(applies[0]!.body).toEqual(applies[1]!.body)
  expect(document.body.textContent?.includes('1 de 2 arquivos importados')).toBe(true)
  await click('Carregar próxima parte')
  expect(document.body.textContent?.includes('Arquivo 2 de 2')).toBe(true)
})

test('a equipe de leitura confere todas as partes sem aplicar nem perder a seleção', async () => {
  const sent = server()
  await renderImport(MANIFEST_LIBRARY_ID, false)
  await selectParts([activityManifestFixture, { ...activityManifestFixture, key: 'segunda-parte' }])
  await click('Conferir importação')
  expect(button('Aplicar importação').disabled).toBe(true)
  await click('Próximo arquivo para conferir')
  await click('Conferir importação')
  expect(sent).toHaveLength(2)
  expect(sent.every((request) => request.path.endsWith('/preview'))).toBe(true)
})

function captureDownload() {
  const blobs: Blob[] = [],
    files: string[] = [],
    revoked: string[] = []
  URL.createObjectURL = (blob: Blob | MediaSource) => {
    if (!(blob instanceof Blob)) throw new Error('Blob esperado')
    blobs.push(blob)
    return 'blob:manifest-test'
  }
  URL.revokeObjectURL = (url: string) => {
    revoked.push(url)
  }
  HTMLAnchorElement.prototype.click = function () {
    files.push(this.download)
  }
  return { blobs, files, revoked }
}

test('exportar baixa o JSON validado salvo, com nome nativo, e só faz GET', async () => {
  const sent = server(),
    download = captureDownload()
  await mount(<ActivityManifestExport target={{ kind: 'library', id: MANIFEST_LIBRARY_ID }} />)
  await click('Exportar biblioteca')
  expect(sent.map((item) => [item.method, item.path])).toEqual([
    ['GET', `/api/activity-library/libraries/${MANIFEST_LIBRARY_ID}/manifest`],
  ])
  expect(download.files).toEqual(['biblioteca-missao-saber-explorador.manifesto.json'])
  expect(JSON.parse(await download.blobs[0]!.text())).toEqual(libraryManifestFixture)
  expect(download.revoked).toEqual(['blob:manifest-test'])
})

test('exportação com edição pendente ou conteúdo não portátil não baixa arquivo parcial', async () => {
  const sent = server({ exportError: true }),
    download = captureDownload()
  const view = await mount(
    <ActivityManifestExport
      target={{ kind: 'activity', id: MANIFEST_ACTIVITY_ID }}
      disabled
      disabledReason="Salve o rascunho antes de exportar."
    />,
  )
  expect(button('Exportar atividade').disabled).toBe(true)
  expect(sent).toHaveLength(0)
  await act(async () =>
    view.root.render(
      <ActivityManifestExport target={{ kind: 'activity', id: MANIFEST_ACTIVITY_ID }} />,
    ),
  )
  await click('Exportar atividade')
  expect(download.files).toEqual([])
  expect(document.body.textContent?.includes('projetos ou anexos')).toBe(true)
})
