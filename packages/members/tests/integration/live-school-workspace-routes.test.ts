import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { LiveWorkspaceService } from '../../src/application/live/live-workspace.service'
import type { LiveActor } from '../../src/domain/ports/live-repository.port'
import { liveWorkspaceRoutes } from '../../src/interfaces/http/routes/live-workspaces.routes'

// Oficinas da escola E-7: a educadora do app Escola ajuda no projeto da criança só com a delegação
// `assist` conferida no encontro pedido.
const TOKEN = 'internal-token-18-chars!!'
const ESCOLA = randomUUID()
const PAULA = randomUUID()

function montar(autorizada: boolean) {
  const recebidos: { actor: LiveActor; workspaceId: string; sessionId: string | undefined }[] = []
  const conferidos: { sessionId: string; actions: readonly string[] }[] = []
  const workspace = {
    forSession(sessionId?: string) {
      return {
        async requestAssistance(actor: LiveActor, workspaceId: string) {
          recebidos.push({ actor, workspaceId, sessionId })
          return { id: workspaceId }
        },
      }
    },
  } as unknown as LiveWorkspaceService
  const app = liveWorkspaceRoutes({
    workspace,
    internalToken: TOKEN,
    requireAdminEnabled: true,
    live: {
      async qualifySchoolEducator(actor, sessionId, actions) {
        conferidos.push({ sessionId, actions })
        return autorizada ? { ...actor, educator: true } : actor
      },
    },
  })
  const pedir = (path: string) =>
    app.handle(
      new Request(`http://local${path}`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-internal-token': TOKEN,
          'x-auth-user-id': PAULA,
          'x-auth-user-role': 'customer',
          'x-auth-user-status': 'active',
          'x-auth-app': 'escola',
          'x-auth-institutions': `${ESCOLA}:escola:professor`,
        },
        body: '{}',
      }),
    )
  return { pedir, recebidos, conferidos }
}

describe('E-7: a ajuda da educadora da escola no projeto da criança', () => {
  test('com a delegação de ajudar no encontro, o pedido chega ao serviço com a educadora', async () => {
    const f = montar(true)
    const sessionId = randomUUID()
    const workspaceId = randomUUID()
    const res = await f.pedir(
      `/members/live/school/workspaces/${workspaceId}/assistance?sessionId=${sessionId}`,
    )
    expect(res.status).toBe(200)
    expect(f.conferidos).toEqual([{ sessionId, actions: ['assist'] }])
    expect(f.recebidos[0]).toMatchObject({
      workspaceId,
      sessionId,
      actor: { id: PAULA, educator: true, schoolStaffInstitutionIds: [ESCOLA] },
    })
  })

  test('sem a delegação, ou sem o encontro, nada chega ao serviço', async () => {
    const negada = montar(false)
    const res = await negada.pedir(
      `/members/live/school/workspaces/${randomUUID()}/assistance?sessionId=${randomUUID()}`,
    )
    // Sem o tratador do servidor (que dá 403), a recusa aparece como erro: nada passa.
    expect(res.status).not.toBe(200)
    expect(negada.recebidos).toHaveLength(0)
    const semEncontro = montar(true)
    expect(
      (await semEncontro.pedir(`/members/live/school/workspaces/${randomUUID()}/assistance`))
        .status,
    ).not.toBe(200)
    expect(semEncontro.conferidos).toHaveLength(0)
  })
})
