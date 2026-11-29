import { describe, expect, test } from 'bun:test'
import type { CallOpts, GatewayResponse } from '../src/server/gateway'
import {
  createInstitutionSpaceReads,
  INSTITUTION_SPACES_MENU_TIMEOUT_MS,
} from '../src/server/institution-space'
import {
  ASSIGNMENT_ID,
  assignmentView,
  childFileView,
  coordinationChildren,
  INSTITUTION_ID,
  overviewView,
  PROFILE_ID,
  professionalsView,
  summaryView,
} from './fixtures/institution-area-views'

/**
 * As leituras do servidor da área das instituições (lote 19, seção 15.6): no Kids nada vai à
 * borda; 403 vira `forbidden` com a frase; 404 só é "não encontrado" com o código do serviço;
 * resposta torta, 5xx e rede viram `unavailable`; o menu tem prazo.
 */

const reply = <T>(body: unknown, status = 200): GatewayResponse<T> => ({ body: body as T, status })

function setup(
  routes: Record<string, GatewayResponse<unknown> | (() => Promise<GatewayResponse<unknown>>)>,
  audience: 'adult' | 'kids' = 'adult',
) {
  const calls: { path: string; opts?: CallOpts }[] = []
  const reads = createInstitutionSpaceReads({
    audience,
    gateway: {
      async gatewayFetchReadonly<T>(path: string, opts?: CallOpts) {
        calls.push({ path, opts })
        const answer = routes[path]
        if (typeof answer === 'function') return (await answer()) as GatewayResponse<T>
        return (answer ?? reply({ error: { code: 'NOT_FOUND' } }, 404)) as GatewayResponse<T>
      },
    },
  })
  return { reads, calls }
}

const SPACE = `/institutions/space/${INSTITUTION_ID}`

describe('lote 19: as leituras da área', () => {
  test('no Kids nenhuma leitura vai à borda', async () => {
    const { reads, calls } = setup(
      { '/institutions/space': reply({ spaces: [summaryView()] }) },
      'kids',
    )
    expect(await reads.listSpaces()).toBeNull()
    expect((await reads.readSpace(INSTITUTION_ID)).kind).toBe('unavailable')
    expect((await reads.readOverview(INSTITUTION_ID)).kind).toBe('unavailable')
    expect((await reads.readChildren(INSTITUTION_ID)).kind).toBe('unavailable')
    expect((await reads.readChildFile(INSTITUTION_ID, PROFILE_ID)).kind).toBe('unavailable')
    expect((await reads.readProfessionals(INSTITUTION_ID)).kind).toBe('unavailable')
    expect((await reads.readPlans(INSTITUTION_ID, 'abertas')).kind).toBe('unavailable')
    expect(calls).toEqual([])
  })

  test('id que não é uuid nem vai à borda', async () => {
    const { reads, calls } = setup({})
    expect(await reads.readSpace('nao-e-uuid')).toEqual({ kind: 'not-found' })
    expect(await reads.readChildFile(INSTITUTION_ID, '../x')).toEqual({ kind: 'not-found' })
    expect(await reads.readPlan(INSTITUTION_ID, 'x')).toEqual({ kind: 'not-found' })
    expect(calls).toEqual([])
  })

  test('as vistas certas passam, cada uma no caminho do contrato', async () => {
    const { reads, calls } = setup({
      [SPACE]: reply(summaryView()),
      [`${SPACE}/overview`]: reply(overviewView()),
      [`${SPACE}/children`]: reply(coordinationChildren()),
      [`${SPACE}/children/${PROFILE_ID}`]: reply(childFileView()),
      [`${SPACE}/professionals`]: reply(professionalsView()),
      [`${SPACE}/assignments`]: reply({
        items: [
          {
            ...assignmentView(),
            restricted: false,
            recipients: [{ profileId: PROFILE_ID, childName: 'Theo M.', active: true }],
            done: 0,
          },
        ],
      }),
      [`${SPACE}/assignments/${ASSIGNMENT_ID}`]: reply({
        ...assignmentView(),
        recipients: [
          {
            profileId: PROFILE_ID,
            childName: 'Theo M.',
            grade: null,
            active: true,
            facts: null,
            result: null,
          },
        ],
        progressUnavailable: true,
        lessonsOffline: [],
      }),
    })
    expect(await reads.readSpace(INSTITUTION_ID)).toEqual({ kind: 'ok', value: summaryView() })
    expect((await reads.readOverview(INSTITUTION_ID)).kind).toBe('ok')
    expect((await reads.readChildren(INSTITUTION_ID)).kind).toBe('ok')
    expect((await reads.readChildFile(INSTITUTION_ID, PROFILE_ID)).kind).toBe('ok')
    expect((await reads.readProfessionals(INSTITUTION_ID)).kind).toBe('ok')
    expect((await reads.readPlans(INSTITUTION_ID, 'encerradas')).kind).toBe('ok')
    expect((await reads.readPlan(INSTITUTION_ID, ASSIGNMENT_ID)).kind).toBe('ok')
    expect(calls.find((c) => c.path === `${SPACE}/assignments`)?.opts?.query).toEqual({
      state: 'encerradas',
    })
  })

  test('403 vira `forbidden` com a frase do serviço', async () => {
    const message = 'O plano e os fatos de cada criança ficam com o profissional e com a família.'
    const { reads } = setup({
      [`${SPACE}/children/${PROFILE_ID}`]: reply({ error: { code: 'FORBIDDEN', message } }, 403),
      [SPACE]: reply({ error: { code: 'FORBIDDEN' } }, 403),
    })
    expect(await reads.readChildFile(INSTITUTION_ID, PROFILE_ID)).toEqual({
      kind: 'forbidden',
      message,
    })
    const bare = await reads.readSpace(INSTITUTION_ID)
    expect(bare.kind).toBe('forbidden')
  })

  test('404 com código do serviço é "não encontrado"; sem código (rota ausente), indisponível', async () => {
    const { reads } = setup({
      [`${SPACE}/children/${PROFILE_ID}`]: reply({ error: { code: 'CHILD_NOT_FOUND' } }, 404),
      [`${SPACE}/overview`]: reply({ error: { code: 'NOT_FOUND' } }, 404),
    })
    expect((await reads.readChildFile(INSTITUTION_ID, PROFILE_ID)).kind).toBe('not-found')
    expect((await reads.readOverview(INSTITUTION_ID)).kind).toBe('unavailable')
  })

  test('5xx, 401, rede e resposta torta viram indisponível', async () => {
    const { reads } = setup({
      [SPACE]: reply({}, 502),
      [`${SPACE}/overview`]: reply({ institution: { id: 'x' } }),
      [`${SPACE}/children`]: async () => {
        throw new Error('rede')
      },
      [`${SPACE}/professionals`]: reply({}, 401),
      // A forma do profissional sem o `progressUnavailable`.
      [`${SPACE}/children/${PROFILE_ID}`]: reply({ ...childFileView(), plan: { assignment: {} } }),
    })
    expect((await reads.readSpace(INSTITUTION_ID)).kind).toBe('unavailable')
    expect((await reads.readOverview(INSTITUTION_ID)).kind).toBe('unavailable')
    expect((await reads.readChildren(INSTITUTION_ID)).kind).toBe('unavailable')
    expect((await reads.readProfessionals(INSTITUTION_ID)).kind).toBe('unavailable')
    expect((await reads.readChildFile(INSTITUTION_ID, PROFILE_ID)).kind).toBe('unavailable')
  })

  test('o menu: a lista com o prazo de 1,5 s; falha, torta ou fora do prazo = null', async () => {
    const ok = setup({ '/institutions/space': reply({ spaces: [summaryView()] }) })
    expect(await ok.reads.listSpaces()).toEqual([summaryView()])
    expect(ok.calls[0]?.opts?.signal).toBeInstanceOf(AbortSignal)
    expect(INSTITUTION_SPACES_MENU_TIMEOUT_MS).toBe(1500)

    const torta = setup({ '/institutions/space': reply({ spaces: [{ id: 'x' }] }) })
    expect(await torta.reads.listSpaces()).toBeNull()
    const fora = setup({ '/institutions/space': reply({}, 503) })
    expect(await fora.reads.listSpaces()).toBeNull()
    const atrasada = setup({
      '/institutions/space': async () => {
        throw new DOMException('prazo', 'TimeoutError')
      },
    })
    expect(await atrasada.reads.listSpaces()).toBeNull()
    const vazia = setup({ '/institutions/space': reply({ spaces: [] }) })
    expect(await vazia.reads.listSpaces()).toEqual([])
  })

  test('a visita da equipe (papel nulo, com a janela) e a forma do profissional passam', async () => {
    const { reads } = setup({
      [SPACE]: reply(
        summaryView({
          role: null,
          visit: { at: '2026-11-29T17:05:00.000Z', until: '2026-11-29T19:05:00.000Z' },
        }),
      ),
      [`${SPACE}/children`]: reply({
        role: 'profissional',
        children: [
          {
            profileId: PROFILE_ID,
            name: 'Theo Martins',
            age: null,
            confirmedAt: '2026-08-20T12:00:00.000Z',
            plan: null,
          },
        ],
        truncated: false,
        progressUnavailable: false,
      }),
    })
    expect((await reads.readSpace(INSTITUTION_ID)).kind).toBe('ok')
    expect((await reads.readChildren(INSTITUTION_ID)).kind).toBe('ok')
  })
})
