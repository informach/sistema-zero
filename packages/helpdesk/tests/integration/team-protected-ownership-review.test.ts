import { describe, expect, test } from 'bun:test'
import { TeamOwnerResolutionsSchema } from '@sistemazero/core/team-operations/authority'
import { saoPauloDayKey } from '@sistemazero/core/time'
import { FakeTeamAuthority } from '../fakes/team-authority'
import { buildTestApp, makeTicket, request, staffHeaders } from '../helpers'

const admin = { userId: '99999999-9999-4999-8999-999999999999', name: 'Admin atual' }
const substitute = { userId: '88888888-8888-4888-8888-888888888888', name: 'Admin substituto' }
const staff = { userId: '77777777-7777-4777-8777-777777777777', name: 'Equipe comum' }
const excluded = { userId: '66666666-6666-4666-8666-666666666666', name: 'Admin afastado' }
const ticketId = '55555555-5555-4555-8555-555555555555'
const headers = (person = admin, role = 'admin') =>
  staffHeaders({ 'x-auth-user-id': person.userId, 'x-auth-user-role': role })

/** HTTP/serviços reais com os repositórios em memória existentes; não é prova Auth/SQL. */
async function fixture(
  authority: import('../../src/domain/ports/team-authority.port').TeamAuthorityPort = new FakeTeamAuthority(),
) {
  const built = buildTestApp({ teamAuthority: authority })
  for (const person of [admin, substitute, staff, excluded]) {
    const response = await request(built.app, 'PUT', `/helpdesk/team/members/${person.userId}`, {
      headers: headers(),
      body: { name: person.name, active: true, plannedHours: 20, reserveHours: 5 },
    })
    expect(response.status).toBe(200)
  }
  built.repos.tickets.rows.set(
    ticketId,
    makeTicket({ id: ticketId, purpose: 'safety', protection: 'protected' }),
  )
  built.repos.tickets.exclusions.add(`${ticketId}:${excluded.userId}`)
  built.repos.team.hiddenProtected.add(`${ticketId}:${excluded.userId}`)
  return built
}

describe('revisão: quem responde por um caso protegido precisa poder lê-lo', () => {
  test('passagem direta não aceita staff que recebe404 no mesmo caso', async () => {
    const { app } = await fixture()
    expect(
      (
        await request(app, 'GET', `/helpdesk/tickets/${ticketId}`, {
          headers: headers(staff, 'staff'),
        })
      ).status,
    ).toBe(404)
    const response = await request(app, 'PUT', '/helpdesk/team/assignments', {
      headers: headers(),
      body: { itemKey: `protegidos:chamado:${ticketId}`, queue: 'protegidos', assignee: staff },
    })
    expect(response.status).toBe(403)
  })

  test('configuração da fila protegida não aceita staff como dono ou substituto', async () => {
    const { app } = await fixture()
    for (const [owner, backup] of [
      [staff, substitute],
      [admin, staff],
    ]) {
      const response = await request(app, 'PUT', '/helpdesk/team/queues/protegidos', {
        headers: headers(),
        body: { owner, substitute: backup, deadlineHours: 12 },
      })
      expect(response.status).toBe(403)
    }
  })

  test('dono afastado do caso não é escolhido em vez do substituto elegível', async () => {
    const { app } = await fixture()
    const saved = await request(app, 'PUT', '/helpdesk/team/queues/protegidos', {
      headers: headers(),
      body: { owner: excluded, substitute, deadlineHours: 12 },
    })
    expect(saved.status).toBe(200)
    expect(
      (await request(app, 'GET', `/helpdesk/tickets/${ticketId}`, { headers: headers(excluded) }))
        .status,
    ).toBe(404)
    const response = await request(app, 'POST', '/helpdesk/team/owners/resolve', {
      headers: headers(),
      body: {
        items: [{ itemKey: `protegidos:chamado:${ticketId}`, openedAt: new Date().toISOString() }],
      },
    })
    expect(response.status).toBe(200)
    const result = TeamOwnerResolutionsSchema.parse(await response.json())
    expect(result.owners[0]).toMatchObject({
      state: 'resolved',
      owner: { person: substitute, reason: 'substituto' },
    })
  })

  test('cobertura comum não recebe o caso protegido no lugar do substituto elegível', async () => {
    const { app } = await fixture(),
      day = saoPauloDayKey()
    const saved = await request(app, 'PUT', '/helpdesk/team/queues/protegidos', {
      headers: headers(),
      body: { owner: admin, substitute, deadlineHours: 12 },
    })
    expect(saved.status).toBe(200)
    const absent = await request(app, 'POST', '/helpdesk/team/absences', {
      headers: headers(),
      body: { person: admin, startsOn: day, endsOn: day, coveredBy: staff, note: null },
    })
    expect(absent.status).toBe(200)
    expect(
      (
        await request(app, 'GET', `/helpdesk/tickets/${ticketId}`, {
          headers: headers(staff, 'staff'),
        })
      ).status,
    ).toBe(404)
    const response = await request(app, 'POST', '/helpdesk/team/owners/resolve', {
      headers: headers(),
      body: {
        items: [{ itemKey: `protegidos:chamado:${ticketId}`, openedAt: new Date().toISOString() }],
      },
    })
    expect(response.status).toBe(200)
    const result = TeamOwnerResolutionsSchema.parse(await response.json())
    expect(result.owners[0]).toMatchObject({
      state: 'resolved',
      owner: { person: substitute, reason: 'substituto' },
    })
  })
  test('rebaixamento atual do operador e destinatário vence o papel antigo no header/cadastro', async () => {
    const authority = new FakeTeamAuthority(),
      { app, repos } = await fixture(authority)
    authority.roles.set(substitute.userId, 'staff')
    expect(
      (
        await request(app, 'PUT', '/helpdesk/team/assignments', {
          headers: headers(),
          body: {
            itemKey: `protegidos:chamado:${ticketId}`,
            queue: 'protegidos',
            assignee: substitute,
          },
        })
      ).status,
    ).toBe(403)
    authority.roles.set(admin.userId, 'staff')
    expect(
      (
        await request(app, 'PUT', '/helpdesk/team/queues/protegidos', {
          headers: headers(),
          body: { owner: excluded, substitute: null, deadlineHours: 12 },
        })
      ).status,
    ).toBe(403)
    expect(repos.team.assignments.size).toBe(0)
    expect(repos.team.queues.size).toBe(0)
  })

  test('Auth indisponível não aceita passagem nem devolve dono padrão como conferido', async () => {
    const authority = new FakeTeamAuthority()
    let unavailable = false
    const { app, repos } = await fixture({
      read: async (request, window) => {
        if (unavailable) throw new Error('falha privada sintética')
        return authority.read(request, window)
      },
    })
    unavailable = true
    const assign = await request(app, 'PUT', '/helpdesk/team/assignments', {
      headers: headers(),
      body: {
        itemKey: `protegidos:chamado:${ticketId}`,
        queue: 'protegidos',
        assignee: substitute,
      },
    })
    expect(assign.status).toBe(503)
    expect(JSON.stringify(await assign.json())).not.toContain('falha privada')
    const resolved = await request(app, 'POST', '/helpdesk/team/owners/resolve', {
      headers: headers(),
      body: { items: [{ itemKey: `protegidos:chamado:${ticketId}`, openedAt: null }] },
    })
    expect(resolved.status).toBe(503)
    expect(repos.team.assignments.size).toBe(0)
  })

  test('caso afastado fica oculto na resolução e prefixo de outra fila não burla proteção', async () => {
    const { app } = await fixture()
    for (const itemKey of [`protegidos:chamado:${ticketId}`, `ajuda:chamado:${ticketId}`]) {
      const response = await request(app, 'POST', '/helpdesk/team/owners/resolve', {
        headers: headers(excluded),
        body: { items: [{ itemKey, openedAt: null }] },
      })
      expect(response.status).toBe(200)
      expect(await response.json()).toMatchObject({ owners: [{ state: 'hidden', itemKey }] })
    }
    expect(
      (
        await request(app, 'PUT', '/helpdesk/team/assignments', {
          headers: headers(),
          body: { itemKey: `ajuda:chamado:${ticketId}`, queue: 'ajuda', assignee: staff },
        })
      ).status,
    ).toBe(404)
  })
  test('professor entra no cadastro para horas, mas não como dono, cobertura ou destinatário', async () => {
    const authority = new FakeTeamAuthority(),
      professor = { userId: '33333333-3333-4333-8333-333333333333', name: 'Vivi' }
    authority.roles.set(professor.userId, 'professor')
    const { app } = await fixture(authority)
    expect(
      (
        await request(app, 'PUT', `/helpdesk/team/members/${professor.userId}`, {
          headers: headers(),
          body: { name: professor.name, active: true, plannedHours: 10, reserveHours: 0 },
        })
      ).status,
    ).toBe(200)
    expect(
      (
        await request(app, 'PUT', '/helpdesk/team/queues/ajuda', {
          headers: headers(),
          body: { owner: professor, substitute: null, deadlineHours: 24 },
        })
      ).status,
    ).toBe(403)
    expect(
      (
        await request(app, 'PUT', '/helpdesk/team/assignments', {
          headers: headers(),
          body: { itemKey: 'ajuda:ticket:t-1', queue: 'ajuda', assignee: professor },
        })
      ).status,
    ).toBe(403)
    const day = saoPauloDayKey()
    expect(
      (
        await request(app, 'POST', '/helpdesk/team/absences', {
          headers: headers(),
          body: { person: admin, startsOn: day, endsOn: day, coveredBy: professor, note: null },
        })
      ).status,
    ).toBe(400)
  })
  test('desligar cadastro existente não exige manter papel/conta ativos no Auth; não cria inativo desconhecido', async () => {
    const authority = new FakeTeamAuthority(),
      { app, repos } = await fixture(authority)
    for (const condition of ['rebaixado', 'desativado', 'removido']) {
      authority.roles.set(staff.userId, condition === 'rebaixado' ? 'customer' : 'staff')
      if (condition === 'desativado') authority.inactive.add(staff.userId)
      if (condition === 'removido') authority.roles.delete(staff.userId)
      const response = await request(app, 'PUT', `/helpdesk/team/members/${staff.userId}`, {
        headers: headers(),
        body: { name: staff.name, active: false, plannedHours: 0, reserveHours: 0 },
      })
      expect(response.status).toBe(200)
      expect(repos.team.members.get(staff.userId)?.active).toBe(false)
      expect(
        (
          await request(app, 'PUT', `/helpdesk/team/members/${staff.userId}`, {
            headers: headers(),
            body: { name: staff.name, active: true, plannedHours: 20, reserveHours: 0 },
          })
        ).status,
      ).toBe(400)
    }
    const unknown = '44444444-4444-4444-8444-444444444444'
    expect(
      (
        await request(app, 'PUT', `/helpdesk/team/members/${unknown}`, {
          headers: headers(),
          body: { name: 'Não cadastrado', active: false, plannedHours: 0, reserveHours: 0 },
        })
      ).status,
    ).toBe(400)
    expect(repos.team.members.has(unknown)).toBe(false)
  })
})
