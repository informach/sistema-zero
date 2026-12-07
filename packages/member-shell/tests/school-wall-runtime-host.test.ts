import { describe, expect, jest, test } from 'bun:test'
import { STUDIO_UNRELEASED_EXTENSION_REFUSAL } from '@sistemazero/core/studio/unreleased-extensions'
import { prepareEditableStudioProject } from '@sistemazero/studio/editable-project-validation'
import { documentFixture } from '../../studio/src/state/fixtures/projectDocuments'
import {
  askSchoolWallRuntime,
  type SchoolWallRuntimeReply,
  type SchoolWallRuntimeSend,
  schoolWallRuntimeFailureText,
  schoolWallRuntimeHost,
} from '../src/lib/school-wall-runtime-host'
import {
  SCHOOL_WALL_RUNTIME_DEADLINES,
  SCHOOL_WALL_TIMEOUT_CODE,
  SCHOOL_WALL_TIMEOUT_TEXT,
} from '../src/lib/school-wall-runtime-limits'

/**
 * Revisão do D2 (Sistema Zero Escola): o que a página do mural pede ao BFF para jogar o Python e o
 * Pro. O prazo da página fica acima do prazo da cadeia do BFF; no prazo de qualquer um dos dois a
 * tela diz "demorou demais, tente de novo"; a regra da extensão em construção chega com a frase
 * dela. O resto segue a frase de sempre ("não deu para abrir").
 */
const POST = '77777777-7777-4777-8777-777777777777'
const USER = '33333333-3333-4333-8333-333333333333'
const VERSION = { revision: 3, contentFingerprint: `v2:${'a'.repeat(64)}` }
const ARTIFACT = {
  id: 'a'.repeat(64),
  url: `https://pro.runtime.test/v1/artifacts/${'a'.repeat(64)}/index.html`,
  sha256: 'b'.repeat(64),
  expiresAt: 1_900_000_000_000,
}

async function settle(turns = 50) {
  for (let turn = 0; turn < turns; turn += 1) await Promise.resolve()
}

async function failureOf(work: Promise<unknown>): Promise<unknown> {
  try {
    await work
    return null
  } catch (error) {
    return error
  }
}

const reply =
  (answer: SchoolWallRuntimeReply): SchoolWallRuntimeSend =>
  async () =>
    answer

describe('Revisão do D2: o pedido do jogo do mural na página', () => {
  test('o prazo da página fica acima do prazo da cadeia do BFF, no Python e no Pro', () => {
    for (const operation of ['ambiente', 'pro'] as const) {
      const { serverMs, clientMs } = SCHOOL_WALL_RUNTIME_DEADLINES[operation]
      expect(serverMs > 0 && serverMs < clientMs).toBe(true)
    }
  })

  test('sem resposta, a página desiste no prazo dela e diz "demorou demais" (relógio falso)', async () => {
    jest.useFakeTimers()
    try {
      for (const operation of ['ambiente', 'pro'] as const) {
        let seen: AbortSignal | null = null
        // O BFF não responde e nem olha o sinal: o prazo é da página.
        const send: SchoolWallRuntimeSend = (_operation, signal) => {
          seen = signal
          return new Promise<SchoolWallRuntimeReply>(() => {})
        }
        let failure: unknown = null
        void askSchoolWallRuntime(send, operation, new AbortController().signal).catch(
          (error: unknown) => {
            failure = error
          },
        )
        await settle()
        jest.advanceTimersByTime(SCHOOL_WALL_RUNTIME_DEADLINES[operation].clientMs - 1)
        await settle()
        expect(failure === null).toBe(true)
        jest.advanceTimersByTime(1)
        await settle()
        expect(failure instanceof Error ? failure.message : null).toBe(SCHOOL_WALL_TIMEOUT_TEXT)
        expect((failure as { status?: unknown } | null)?.status).toBe(504)
        expect((seen as AbortSignal | null)?.aborted).toBe(true)
        expect(schoolWallRuntimeFailureText(failure)).toBe(SCHOOL_WALL_TIMEOUT_TEXT)
      }
    } finally {
      jest.useRealTimers()
    }
  })

  test('o player que fecha cancela sem a frase do prazo', async () => {
    const player = new AbortController()
    const send: SchoolWallRuntimeSend = (_operation, signal) =>
      new Promise<SchoolWallRuntimeReply>((resolve) => {
        signal.addEventListener('abort', () => resolve({ status: 0, body: null }), { once: true })
      })
    const pending = failureOf(askSchoolWallRuntime(send, 'ambiente', player.signal))
    player.abort()
    const failure = await pending
    expect(schoolWallRuntimeFailureText(failure)).toBeNull()
  })

  test('as recusas do BFF viram as frases da tela', async () => {
    const signal = new AbortController().signal
    const cases: Array<[SchoolWallRuntimeReply, string | null]> = [
      // O 504 tipado do prazo da cadeia: "demorou demais, tente de novo".
      [
        {
          status: 504,
          body: { error: { code: SCHOOL_WALL_TIMEOUT_CODE, message: SCHOOL_WALL_TIMEOUT_TEXT } },
        },
        SCHOOL_WALL_TIMEOUT_TEXT,
      ],
      // A extensão em construção: a frase da regra (a do core, nunca a do corpo).
      [
        {
          status: 409,
          body: { error: { code: 'SCHOOL_WALL_UNRELEASED_EXTENSION', message: 'x' } },
        },
        STUDIO_UNRELEASED_EXTENSION_REFUSAL,
      ],
      // Proteção do menor: a voz gravada da criança, com a frase da regra.
      [
        { status: 409, body: { error: { code: 'SCHOOL_WALL_RECORDED_VOICE', message: 'x' } } },
        'Este projeto tem a sua voz gravada. Para mostrar para todo mundo, tire as falas gravadas antes.',
      ],
      [{ status: 409, body: { error: { code: 'SCHOOL_WALL_SOURCE_CHANGED' } } }, null],
      [{ status: 504, body: { error: { code: 'SCHOOL_WALL_RUNTIME_UNAVAILABLE' } } }, null],
      [{ status: 503, body: null }, null],
      [{ status: 0, body: null }, null],
    ]
    for (const [answer, text] of cases) {
      const failure = await failureOf(askSchoolWallRuntime(reply(answer), 'ambiente', signal))
      expect(failure instanceof Error).toBe(true)
      // A autoridade do ambiente fecha só com 401, 403, 404 e 409: o status segue no erro.
      expect((failure as { status?: unknown }).status).toBe(answer.status)
      expect(schoolWallRuntimeFailureText(failure)).toBe(text)
    }
    expect(
      await askSchoolWallRuntime(reply({ status: 200, body: { ok: 1 } }), 'pro', signal),
    ).toEqual({ ok: 1 })
    expect(schoolWallRuntimeFailureText(new Error('qualquer outra coisa'))).toBeNull()
    expect(schoolWallRuntimeFailureText(undefined)).toBeNull()
  })

  test('o Pro pelo host: só o pedido "pro" com o corpo do BFF; o 504 tipado vira "demorou demais"', async () => {
    // O projeto que o player abriu (o host não o manda: o BFF compila a versão que ele leu).
    const { coverAssetName: _capa, ...document } = documentFixture('javascript', 'pro')
    const project = await prepareEditableStudioProject({
      ...document,
      assets: [],
      proMeta: { templateId: 'vanilla-js', devScript: 'dev' },
    })
    if (!project) throw new Error('O projeto do Pro deveria abrir')
    const asked: string[] = []
    const ok = schoolWallRuntimeHost({
      postId: POST,
      userId: USER,
      version: VERSION,
      send: async (operation) => {
        asked.push(operation)
        return { status: 200, body: { artifact: ARTIFACT } }
      },
    })
    expect(await ok.proBuild(project, new AbortController().signal)).toEqual(ARTIFACT)
    expect(asked).toEqual(['pro'])
    const late = schoolWallRuntimeHost({
      postId: POST,
      userId: USER,
      version: VERSION,
      send: reply({ status: 504, body: { error: { code: SCHOOL_WALL_TIMEOUT_CODE } } }),
    })
    const failure = await failureOf(late.proBuild(project, new AbortController().signal))
    expect(schoolWallRuntimeFailureText(failure)).toBe(SCHOOL_WALL_TIMEOUT_TEXT)
    // A resposta sem artefato não abre nada.
    const empty = schoolWallRuntimeHost({
      postId: POST,
      userId: USER,
      version: VERSION,
      send: reply({ status: 200, body: {} }),
    })
    expect(await failureOf(empty.proBuild(project, new AbortController().signal))).not.toBeNull()
  })
})
