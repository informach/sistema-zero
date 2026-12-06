import { afterEach, expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import { SCHOOL_WALL_TEXTS } from '@sistemazero/core/institutions'
import { STUDIO_UNRELEASED_EXTENSION_REFUSAL } from '@sistemazero/core/studio/unreleased-extensions'
import type { ReactNode } from 'react'
import type { LessonDraftCoordinator } from '../../src/lib/lesson-draft-cloud'

/**
 * C4 (tablet da escola): "Mandar para o mural da escola" no bloco do Estúdio. O rascunho do bloco
 * sobe e é confirmado antes (`withSavedDrafts` com o bloco em `confirm`); sem a nuvem confirmar,
 * nada vai. A resposta do servidor aparece em texto. D2: Python e Pro mandam como o Clássico; o
 * bloco com a extensão em construção mostra a frase no lugar do botão. O jogo do mural
 * (`SchoolWallPlayer`): o projeto que não passa na régua do host do Estúdio não roda e vira
 * `onError`; o Python e o Pro sem o ambiente do mural (`runtime`) também não. Roda num processo próprio
 * (`school-wall-send.test.ts`) por causa do happy-dom global.
 */
GlobalRegistrator.register()
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')
const { SchoolWallSend } = await import('../../src/components/studio/school-wall-send')
const { SchoolWallPlayer } = await import('../../src/components/studio/school-wall-player')

const LESSON = 'b1b1b1b1-b1b1-4b1b-8b1b-b1b1b1b1b1b1'
const BLOCK = 'e2e2e2e2-e2e2-4e2e-8e2e-e2e2e2e2e2e2'
let root: ReturnType<typeof createRoot> | undefined

afterEach(async () => {
  await act(async () => root?.unmount())
  root = undefined
})

function drafts(fail = false) {
  const saved: Array<{ lessonId: string; confirm: readonly string[] | undefined }> = []
  const coordinator: LessonDraftCoordinator = {
    registerEditor: () => () => {},
    isSaving: () => false,
    subscribeSaving: () => () => {},
    async withSavedDrafts(lessonId, action, options) {
      saved.push({ lessonId, confirm: options?.confirm })
      if (fail) throw new Error('o rascunho não chegou')
      return action()
    },
  }
  return { coordinator, saved }
}

async function mount(node: ReactNode) {
  const host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
  await act(async () => root?.render(node))
  return host
}

function sendButtons(host: HTMLElement, label: string = SCHOOL_WALL_TEXTS.send) {
  return [...host.querySelectorAll('button')].filter((b) => b.textContent === label)
}

async function click(button: HTMLButtonElement | undefined) {
  expect(button === undefined).toBe(false)
  await act(async () => {
    button?.click()
  })
}

test('o rascunho do bloco é confirmado antes; depois, a frase do servidor e o "Mandar de novo"', async () => {
  const { coordinator, saved } = drafts()
  const sent: Array<{ lessonId: string; blockId: string }> = []
  const host = await mount(
    <SchoolWallSend
      lessonId={LESSON}
      blockId={BLOCK}
      drafts={coordinator}
      wall={{
        submit: async (input) => {
          sent.push(input)
          return { ok: true, message: SCHOOL_WALL_TEXTS.sent }
        },
      }}
    />,
  )
  await click(sendButtons(host)[0])
  expect(host.querySelector('[role="status"]')?.textContent).toBe(SCHOOL_WALL_TEXTS.sent)
  expect(saved).toEqual([{ lessonId: LESSON, confirm: [BLOCK] }])
  expect(sent).toEqual([{ lessonId: LESSON, blockId: BLOCK }])
  // Revisão do C4: mandado, o botão fica como "Mandar de novo" (o jogo que mudou volta pela aula).
  expect(sendButtons(host).length).toBe(0)
  await click(sendButtons(host, SCHOOL_WALL_TEXTS.sendAgain)[0])
  expect(sent.length).toBe(2)
  expect(saved.length).toBe(2)
  expect(sendButtons(host, SCHOOL_WALL_TEXTS.sendAgain).length).toBe(1)
})

test('o rascunho que não chegou à nuvem: nada é mandado', async () => {
  const { coordinator } = drafts(true)
  let calls = 0
  const host = await mount(
    <SchoolWallSend
      lessonId={LESSON}
      blockId={BLOCK}
      drafts={coordinator}
      wall={{
        submit: async () => {
          calls += 1
          return { ok: true, message: 'x' }
        },
      }}
    />,
  )
  await click(sendButtons(host)[0])
  expect(host.querySelector('[role="status"]')?.textContent).toBe(SCHOOL_WALL_TEXTS.sendSaveFirst)
  expect(calls).toBe(0)
  // O botão continua para tentar de novo.
  expect(sendButtons(host).length).toBe(1)
})

test('a recusa do servidor em texto, com o botão para tentar de novo', async () => {
  const { coordinator } = drafts()
  const host = await mount(
    <SchoolWallSend
      lessonId={LESSON}
      blockId={BLOCK}
      drafts={coordinator}
      wall={{ submit: async () => ({ ok: false, message: SCHOOL_WALL_TEXTS.sendClosed }) }}
    />,
  )
  await click(sendButtons(host)[0])
  expect(host.querySelector('[role="status"]')?.textContent).toBe(SCHOOL_WALL_TEXTS.sendClosed)
  expect(sendButtons(host).length).toBe(1)
})

test('D2: a extensão em construção (o Multiplayer escondido): a frase no lugar do botão', async () => {
  const { coordinator, saved } = drafts()
  const host = await mount(
    <SchoolWallSend
      lessonId={LESSON}
      blockId={BLOCK}
      drafts={coordinator}
      refusal={STUDIO_UNRELEASED_EXTENSION_REFUSAL}
      wall={{ submit: async () => ({ ok: true, message: 'x' }) }}
    />,
  )
  expect(host.textContent).toBe(STUDIO_UNRELEASED_EXTENSION_REFUSAL)
  expect(host.querySelectorAll('button').length).toBe(0)
  expect(saved.length).toBe(0)
})

test('o jogo do mural: o torto, e o Python ou o Pro sem o ambiente do mural, não rodam', async () => {
  const { pythonEnvironmentFixture } = await import(
    '../../../studio/src/state/fixtures/pythonEnvironment'
  )
  const python = (await pythonEnvironmentFixture('classic')).project
  for (const project of [
    null,
    { id: 'x' },
    { kind: 'pro', id: BLOCK },
    { ...python, id: BLOCK, assets: [], coverAssetName: undefined },
  ]) {
    let errors = 0
    const host = await mount(
      <SchoolWallPlayer
        project={project}
        title="O farol que pisca"
        onError={() => (errors += 1)}
      />,
    )
    // A régua do host é assíncrona (D2: a mesma do Clássico, do Python e do Pro).
    for (let tries = 0; errors === 0 && tries < 60; tries += 1)
      await act(async () => {
        await new Promise((done) => setTimeout(done, 50))
      })
    expect(errors).toBe(1)
    expect(host.querySelectorAll('iframe').length).toBe(0)
    await act(async () => root?.unmount())
    root = undefined
  }
})
