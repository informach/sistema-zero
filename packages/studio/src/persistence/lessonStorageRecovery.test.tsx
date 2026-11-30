import { afterAll, beforeAll, expect, test } from 'bun:test'
import { lessonStudioProjectId } from '@sistemazero/core/studio/lesson-project-id'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb'
import { StrictMode } from 'react'
import { LessonStorageRecovery } from '../../../member-shell/src/components/studio/lesson-storage-recovery'
import { createEmptyProject } from '../core/project'
import { listLocalProjectBackups } from '../project-migrations/localBackups'
import { readValue, writeInOneTransaction } from '../state/idbTransaction'
import { persistProject } from '../state/persistence'
import { gameStorageKey, getProjectStorageScope } from '../state/projectStorageRuntime'
import { prepareLessonStudioStorage, readLessonStudioStorageRecovery } from './lessonStorage'

const priorDb = Object.getOwnPropertyDescriptor(globalThis, 'indexedDB')
const priorRange = Object.getOwnPropertyDescriptor(globalThis, 'IDBKeyRange')
beforeAll(() => {
  Object.defineProperty(globalThis, 'indexedDB', { configurable: true, value: new IDBFactory() })
  Object.defineProperty(globalThis, 'IDBKeyRange', { configurable: true, value: IDBKeyRange })
})
afterAll(() => {
  if (priorDb) Object.defineProperty(globalThis, 'indexedDB', priorDb)
  else Reflect.deleteProperty(globalThis, 'indexedDB')
  if (priorRange) Object.defineProperty(globalThis, 'IDBKeyRange', priorRange)
  else Reflect.deleteProperty(globalThis, 'IDBKeyRange')
})
async function owner(name: string) {
  const identity = { ownerId: crypto.randomUUID(), blockId: crypto.randomUUID() }
  const id = lessonStudioProjectId(identity.blockId, identity.ownerId)
  await persistProject(createEmptyProject(id, name), {}, getProjectStorageScope(''))
  return { identity, id }
}
function captureDownloads() {
  const files: Promise<string>[] = []
  const blobs = new Map<string, Blob>()
  const originalCreateObjectURL = URL.createObjectURL
  // Happy DOM cannot fetch blob: URLs. Observe the real download's Blob while
  // delegating URL creation and revocation to the platform unchanged.
  URL.createObjectURL = (value) => {
    const href = originalCreateObjectURL.call(URL, value)
    if (value instanceof Blob) blobs.set(href, value)
    return href
  }
  const capture = (event: MouseEvent) => {
    const anchor = event.target
    if (
      !(anchor instanceof HTMLAnchorElement) ||
      !anchor.download.endsWith('.sz-preserved-project.json')
    )
      return
    event.preventDefault()
    const blob = blobs.get(anchor.href)
    if (!blob) throw Error('O link não corresponde ao arquivo preparado')
    files.push(blob.text())
  }
  document.addEventListener('click', capture, true)
  return {
    files,
    close: () => {
      document.removeEventListener('click', capture, true)
      URL.createObjectURL = originalCreateObjectURL
      blobs.clear()
    },
  }
}
const copies = [{ version: 'previous' as const, label: 'Baixar cópia preservada' }]

test('botão real prepara um único arquivo preservado e bloqueia o clique repetido em StrictMode', async () => {
  const f = await owner('Meu trabalho'),
    downloads = captureDownloads()
  try {
    render(
      <StrictMode>
        <LessonStorageRecovery identity={f.identity} copies={copies} />
      </StrictMode>,
    )
    const button = screen.getByRole('button', { name: 'Baixar cópia preservada' })
    fireEvent.click(button)
    fireEvent.click(button)
    expect(button.hasAttribute('disabled')).toBe(true)
    await waitFor(() => expect(downloads.files).toHaveLength(1))
    const download = downloads.files[0]
    if (!download) throw Error('O arquivo não foi preparado')
    expect(JSON.parse(await download)).toMatchObject({
      format: 'sz-preserved-project',
      version: 1,
      projectId: f.id,
      namespace: '',
    })
    await waitFor(() => expect(button.hasAttribute('disabled')).toBe(false))
    expect(screen.queryByRole('alert')).toBeNull()
  } finally {
    downloads.close()
  }
})

test('troca de perfil durante a leitura cancela o arquivo anterior e o próximo clique usa o novo perfil', async () => {
  const a = await owner('Primeira criança'),
    b = await owner('Segunda criança'),
    downloads = captureDownloads()
  try {
    const view = render(
      <StrictMode>
        <LessonStorageRecovery identity={a.identity} copies={copies} />
      </StrictMode>,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Baixar cópia preservada' }))
    view.rerender(
      <StrictMode>
        <LessonStorageRecovery identity={b.identity} copies={copies} />
      </StrictMode>,
    )
    await readLessonStudioStorageRecovery(a.identity, { version: 'previous' })
    expect(downloads.files).toHaveLength(0)
    fireEvent.click(screen.getByRole('button', { name: 'Baixar cópia preservada' }))
    await waitFor(() => expect(downloads.files).toHaveLength(1))
    const download = downloads.files[0]
    if (!download) throw Error('O arquivo não foi preparado')
    expect(JSON.parse(await download).projectId).toBe(b.id)
    expect(screen.queryByRole('alert')).toBeNull()
  } finally {
    downloads.close()
  }
})

test('continuar exige clique e confirma só depois de arquivar a edição tardia sem alterar o projeto atual', async () => {
  const f = await owner('Projeto inicial'),
    downloads = captureDownloads()
  const storage = await prepareLessonStudioStorage(f.identity)
  const source = getProjectStorageScope(''),
    target = getProjectStorageScope(storage.namespace)
  await writeInOneTransaction(source.store, { puts: [[gameStorageKey(f.id), { moedas: '18' }]] })
  await writeInOneTransaction(target.store, { puts: [[gameStorageKey(f.id), { moedas: '42' }]] })
  let completed = 0
  try {
    render(
      <StrictMode>
        <LessonStorageRecovery
          identity={f.identity}
          copies={copies}
          allowContinueCurrent
          onPrepared={() => {
            completed++
          }}
        />
      </StrictMode>,
    )
    expect(completed).toBe(0)
    expect(await readValue(source.store, gameStorageKey(f.id))).toEqual({ moedas: '18' })
    const button = screen.getByRole('button', { name: 'Continuar com o projeto atualizado' })
    fireEvent.click(button)
    fireEvent.click(button)
    expect(button.hasAttribute('disabled')).toBe(true)
    await waitFor(() => expect(completed).toBe(1))
    expect(downloads.files).toHaveLength(0)
    expect(await readValue(source.store, gameStorageKey(f.id))).toBeUndefined()
    expect(await readValue(target.store, gameStorageKey(f.id))).toEqual({ moedas: '42' })
    const archives = await listLocalProjectBackups(f.id, source)
    const records = await Promise.all(
      archives.map((archive) => readValue(source.store, archive.key)),
    )
    expect(
      records.some((value) => {
        if (
          !value ||
          typeof value !== 'object' ||
          !('records' in value) ||
          !value.records ||
          typeof value.records !== 'object'
        )
          return false
        return (
          JSON.stringify(
            Object.getOwnPropertyDescriptor(value.records, gameStorageKey(f.id))?.value,
          ) === JSON.stringify({ moedas: '18' })
        )
      }),
    ).toBe(true)
    expect(screen.queryByRole('alert')).toBeNull()
  } finally {
    downloads.close()
  }
})
