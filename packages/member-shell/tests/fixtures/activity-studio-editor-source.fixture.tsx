import { afterEach, beforeEach, expect, mock, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import type { StudioLessonProps, StudioPersistenceAdapter } from '@sistemazero/studio'
import type { ReactNode } from 'react'
import { createBlankProjectSnapshot } from '../../../studio/src/core/blankProject'
import type {
  LoadedProject,
  SavedProject,
} from '../../src/components/activity-library/activity-player-api'
import type { ActivityProjectSource } from '../../src/components/activity-library/activity-studio-workspace'

GlobalRegistrator.register({ settings: { disableIframePageLoading: true } })
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')
const captured: { props?: StudioLessonProps } = {}

// Only the heavy editor runtime is replaced. Its actual host creates and owns persistence.
mock.module('@sistemazero/studio', () => ({
  StudioLesson: (props: StudioLessonProps) => {
    captured.props = props
    return <output data-editor-project>{props.initialProject.name}</output>
  },
}))
mock.module('@sistemazero/studio/player', () => ({ StudioProjectPlayer: () => null }))
mock.module('@sistemazero/studio/project-validation', () => ({
  sanitizeProjectForHost: () => null,
}))
const { ActivityStudioEditor } = await import(
  '../../src/components/activity-library/activity-studio-workspace'
)

const cleanups: Array<() => void> = []
function render(node: ReactNode) {
  const element = document.createElement('div')
  document.body.append(element)
  const root = createRoot(element)
  cleanups.push(() => {
    act(() => root.unmount())
    element.remove()
  })
  act(() => root.render(node))
  return { element, rerender: (next: ReactNode) => act(() => root.render(next)) }
}

function persistence(): StudioPersistenceAdapter {
  const adapter = captured.props?.persistence
  if (!adapter || typeof adapter === 'string') throw new Error('Editor did not receive persistence')
  return adapter
}

async function loaded(name: string) {
  for (let index = 0; index < 100; index++) {
    if (captured.props?.initialProject.name === name) return
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 5))
    })
  }
  throw new Error(`Editor did not load project ${name}`)
}

function source(key: string) {
  const load = Promise.withResolvers<LoadedProject>()
  const save = Promise.withResolvers<SavedProject>()
  const writes: Array<{ revision: number; project: unknown; operationId: string }> = []
  const value: ActivityProjectSource = {
    key,
    load: () => load.promise,
    save: (revision, project, operationId) => {
      writes.push({ revision, project, operationId })
      return save.promise
    },
  }
  return { value, load, save, writes }
}

const noConflict = () => {}
function project(name: string) {
  return createBlankProjectSnapshot(`project-${name}`, name)
}
function loadValue(name: string, revision = 1): LoadedProject {
  const value = project(name)
  return { revision, project: value, text: JSON.stringify(value) }
}
function savedValue(name: string, revision: number): SavedProject {
  return { revision, text: JSON.stringify(project(name)), sha256: 'a'.repeat(64) }
}

beforeEach(() => {
  delete captured.props
})
afterEach(() => {
  for (const close of cleanups.splice(0)) close()
})

test('the current writable source still saves its own project and confirms its revision', async () => {
  const a = source('owner-A:step-A')
  const revisions: number[] = []
  a.load.resolve(loadValue('A', 4))
  const edited = project('A-edited')
  a.save.resolve(savedValue('A-edited', 5))
  const view = render(
    <ActivityStudioEditor
      source={a.value}
      readOnly={false}
      onRevision={(saved) => revisions.push(saved.revision)}
      onConflict={noConflict}
    />,
  )
  await loaded('A')
  await act(async () => {
    await persistence().save(edited)
  })
  expect(a.writes.length).toBe(1)
  expect(a.writes[0]?.revision).toBe(4)
  expect(a.writes[0]?.project).toEqual(edited)
  expect(a.writes[0]?.operationId).toMatch(/^[0-9a-f-]{36}$/)
  expect(revisions).toEqual([4, 5])
  expect(view.element.textContent?.includes('Salvo.')).toBe(true)
})

test('final flush retains its original source and revision while the next source is loading', async () => {
  const a = source('owner-A:step-A')
  const b = source('owner-B:step-B')
  // Settled saves keep this test bounded even when the old adapter wrongly calls B.
  a.save.resolve(savedValue('A-edited', 5))
  b.save.resolve(savedValue('A-edited', 2))
  a.load.resolve(loadValue('A', 4))
  const edited = project('A-final-flush')
  const view = render(
    <ActivityStudioEditor
      source={a.value}
      readOnly={false}
      onRevision={() => {}}
      onConflict={noConflict}
    />,
  )
  await loaded('A')
  const oldPersistence = persistence()
  view.rerender(
    <ActivityStudioEditor
      source={b.value}
      readOnly={false}
      onRevision={() => {}}
      onConflict={noConflict}
    />,
  )
  await act(async () => {
    await oldPersistence.save(edited)
  })
  expect({ writesToA: a.writes.length, writesToB: b.writes.length }).toEqual({
    writesToA: 1,
    writesToB: 0,
  })
  expect(a.writes[0]?.revision).toBe(4)
  expect(a.writes[0]?.project).toEqual(edited)
})

test('an in-flight A save cannot notify B or change B save status after B loads', async () => {
  const a = source('owner-A:step-A')
  const b = source('owner-B:step-B')
  const revisionsB: number[] = []
  a.load.resolve(loadValue('A'))
  const view = render(
    <ActivityStudioEditor
      source={a.value}
      readOnly={false}
      onRevision={() => {}}
      onConflict={noConflict}
    />,
  )
  await loaded('A')
  let inFlight: Promise<void> = Promise.resolve()
  act(() => {
    inFlight = persistence().save(project('A-edited'))
  })
  expect(a.writes.length).toBe(1)
  b.load.resolve(loadValue('B', 7))
  view.rerender(
    <ActivityStudioEditor
      source={b.value}
      readOnly={false}
      onRevision={(saved) => revisionsB.push(saved.revision)}
      onConflict={noConflict}
    />,
  )
  await loaded('B')
  expect(revisionsB).toEqual([7])
  await act(async () => {
    a.save.resolve(savedValue('A-edited', 2))
    await inFlight
  })
  expect({ revisionsB, claimedSaved: view.element.textContent?.includes('Salvo.') }).toEqual({
    revisionsB: [7],
    claimedSaved: false,
  })
})

test('becoming read-only closes a previously retained writable adapter', async () => {
  const a = source('owner-A:step-A')
  a.load.resolve(loadValue('A'))
  a.save.resolve(savedValue('A-edited', 2))
  const view = render(
    <ActivityStudioEditor
      source={a.value}
      readOnly={false}
      onRevision={() => {}}
      onConflict={noConflict}
    />,
  )
  await loaded('A')
  const oldPersistence = persistence()
  view.rerender(
    <ActivityStudioEditor
      source={a.value}
      readOnly
      onRevision={() => {}}
      onConflict={noConflict}
    />,
  )
  await act(async () => {
    await oldPersistence.save(project('A-edited'))
  })
  expect(a.writes.length).toBe(0)
  await loaded('A')
  expect(captured.props?.editingAccess).toBe('observer')
  expect(captured.props?.autoRun).toBe(false)
  expect(captured.props?.features?.preview).toBe(false)
})

test('a closed adapter stays closed when the same target becomes editable again', async () => {
  const a = source('owner-A:step-A')
  a.load.resolve(loadValue('A'))
  a.save.resolve(savedValue('A-edited', 2))
  const renderEditor = (readOnly: boolean) => (
    <ActivityStudioEditor
      source={a.value}
      readOnly={readOnly}
      onRevision={() => {}}
      onConflict={noConflict}
    />
  )
  const view = render(renderEditor(false))
  await loaded('A')
  const retired = persistence()
  delete captured.props
  view.rerender(renderEditor(true))
  await loaded('A')
  delete captured.props
  view.rerender(renderEditor(false))
  await loaded('A')
  await act(async () => {
    await retired.save(project('stale-A'))
  })
  expect(a.writes.length).toBe(0)
  const current = persistence()
  await act(async () => {
    await current.save(project('current-A'))
  })
  expect(a.writes.length).toBe(1)
})

test('a variante do Jogo de Treino fixa degrau, blocos, extensões e montador no Estúdio', async () => {
  const a = source('owner-A:step-A')
  a.load.resolve(loadValue('A'))
  render(
    <ActivityStudioEditor
      source={a.value}
      readOnly={false}
      studio={{
        level: 'iniciante-2d',
        allowBlocks: ['treino_rodada'],
        allowExtensions: ['jogo-de-treino'],
        assembler: true,
      }}
      onRevision={() => {}}
      onConflict={noConflict}
    />,
  )
  await loaded('A')
  expect({
    level: captured.props?.level,
    allowBlocks: captured.props?.allowBlocks,
    allowExtensions: captured.props?.allowExtensions,
    assembler: captured.props?.assembler,
    features: captured.props?.features,
  }).toEqual({
    level: 'iniciante-2d',
    allowBlocks: ['treino_rodada'],
    allowExtensions: ['jogo-de-treino'],
    assembler: true,
    features: { preview: true, extensions: true, professional: false, terminal: false },
  })
})

test('sem configuração da variante, o Estúdio de sempre (paleta inteira, sem painel de extensões)', async () => {
  const a = source('owner-A:step-A')
  a.load.resolve(loadValue('A'))
  render(
    <ActivityStudioEditor
      source={a.value}
      readOnly={false}
      onRevision={() => {}}
      onConflict={noConflict}
    />,
  )
  await loaded('A')
  const props = captured.props
  expect({
    hasLevel: props ? 'level' in props : null,
    hasAllowBlocks: props ? 'allowBlocks' in props : null,
    hasAllowExtensions: props ? 'allowExtensions' in props : null,
    assembler: props?.assembler,
    features: props?.features,
  }).toEqual({
    hasLevel: false,
    hasAllowBlocks: false,
    hasAllowExtensions: false,
    assembler: false,
    features: { preview: true, extensions: false, professional: false, terminal: false },
  })
})
