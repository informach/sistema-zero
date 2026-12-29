import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { eq, sql } from 'drizzle-orm'
import {
  customerCommands,
  portalNotificationOutbox,
  ticketMessages,
  tickets,
} from '../../src/infrastructure/persistence/drizzle/schema'
import {
  adultHeaders,
  helpdeskTestDatabaseUrl,
  learnerHeaders,
  openProtectedChannelsApp,
  staffHeaders,
} from '../support/protected-channels-app'

const MARKER = 'RELATO_PROTEGIDO_QA_7d41'
type App = Awaited<ReturnType<typeof openProtectedChannelsApp>>

/**
 * P1-14 no PostgreSQL real, pelas rotas do Atendimento: canais próprios antes do primeiro perfil,
 * caso protegido só para admin não afastado, relato da criança fora do portal do responsável,
 * IA e aviso por e-mail sem o conteúdo.
 */
describe.skipIf(!helpdeskTestDatabaseUrl)('P1-14: canais próprios do Atendimento', () => {
  let app: App
  const family = { id: randomUUID(), email: 'mae@example.com', name: 'Ana' }
  const accused = { id: randomUUID(), email: 'pai@example.com', name: 'Beto' }
  const staff = { id: randomUUID(), role: 'staff' as const }
  const admin = { id: randomUUID(), role: 'admin' as const }
  const otherAdmin = { id: randomUUID(), role: 'superadmin' as const }
  const child = { profileId: randomUUID(), accountId: accused.id }

  const open = (purpose: string, body = `Preciso de ajuda ${MARKER}`, key = randomUUID()) =>
    app.call('POST', '/helpdesk/portal/tickets', adultHeaders(family), {
      idempotencyKey: key,
      subject: `Assunto ${purpose} ${MARKER}`,
      body,
      purpose,
    })
  const row = async (id: string) =>
    (await app.db.select().from(tickets).where(eq(tickets.id, id)))[0]
  const queueIds = async (member: { id: string; role: 'staff' | 'admin' | 'superadmin' }) => {
    const response = await app.call('GET', '/helpdesk/tickets?limit=100', staffHeaders(member))
    expect(response.status).toBe(200)
    return (response.body as { items: { id: string }[] }).items.map((item) => item.id)
  }

  beforeAll(async () => {
    app = await openProtectedChannelsApp()
  }, 120_000)
  afterAll(async () => {
    await app?.close()
  })

  test('cobrança antes do primeiro perfil: conta adulta abre sem perfil e vira pagamento', async () => {
    const response = await open('financial')
    expect(response.status).toBe(201)
    const ticket = (response.body as { ticket: { id: string; purpose: string; category: string } })
      .ticket
    expect(ticket).toMatchObject({ purpose: 'financial', category: 'pagamento_reembolso' })
    expect(await row(ticket.id)).toMatchObject({
      protection: 'standard',
      subjectKind: 'account',
      requesterKind: 'adult_account',
      requesterProfileId: null,
    })
    // Chamado comum continua com a equipe toda.
    expect(await queueIds(staff)).toContain(ticket.id)
  })

  test('privacidade e denúncia: caso protegido, sem IA, só admin e superadmin', async () => {
    for (const purpose of ['privacy', 'safety']) {
      const response = await open(purpose)
      expect(response.status).toBe(201)
      const id = (response.body as { ticket: { id: string } }).ticket.id
      expect(await row(id)).toMatchObject({
        protection: 'protected',
        aiStatus: 'skipped',
        handlingMode: 'human',
      })
      expect(await queueIds(staff)).not.toContain(id)
      expect(await queueIds(admin)).toContain(id)
      expect((await app.call('GET', `/helpdesk/tickets/${id}`, staffHeaders(staff))).status).toBe(
        404,
      )
      expect((await app.call('GET', `/helpdesk/tickets/${id}`, staffHeaders(admin))).status).toBe(
        200,
      )
      // IA manual recusada mesmo para admin.
      expect(
        (await app.call('POST', `/helpdesk/tickets/${id}/summarize`, staffHeaders(admin))).status,
      ).toBe(409)
    }
    expect(app.llm.calls).toHaveLength(0)
  })

  test('nova mensagem no caso protegido não devolve o chamado para a IA', async () => {
    const created = await open('safety')
    const id = (created.body as { ticket: { id: string } }).ticket.id
    const appended = await app.call(
      'POST',
      `/helpdesk/portal/tickets/${id}/messages`,
      adultHeaders(family),
      {
        idempotencyKey: randomUUID(),
        body: `Mais detalhes ${MARKER}`,
      },
    )
    expect(appended.status).toBe(200)
    expect(await row(id)).toMatchObject({ aiStatus: 'skipped', aiNextAttemptAt: null })
    // O banco recusa colocar caso protegido na fila da IA, mesmo por um escritor indevido.
    const outcome = await app.db
      .execute(sql`update helpdesk.tickets set ai_status = 'pending' where id = ${id}`)
      .then(
        () => 'aceitou',
        (error: unknown) => (error as { cause?: { code?: string } }).cause?.code ?? 'erro',
      )
    expect(outcome).toBe('23514')
  })

  test('afastado do caso não vê nada; os demais admins seguem atendendo', async () => {
    const created = await open('safety')
    const id = (created.body as { ticket: { id: string } }).ticket.id
    const excluded = await app.call(
      'POST',
      `/helpdesk/tickets/${id}/exclusions`,
      staffHeaders(admin),
      {
        accountId: otherAdmin.id,
        reason: 'accused',
      },
    )
    expect(excluded.status).toBe(200)
    expect(await queueIds(otherAdmin)).not.toContain(id)
    for (const [method, suffix] of [
      ['GET', ''],
      ['GET', '/messages'],
      ['POST', '/notes'],
      ['POST', '/reply'],
    ] as const)
      expect(
        (
          await app.call(method, `/helpdesk/tickets/${id}${suffix}`, staffHeaders(otherAdmin), {
            body: 'Nota',
            version: 0,
          })
        ).status,
      ).toBe(404)
    expect(await queueIds(admin)).toContain(id)
    // Staff não afasta ninguém (não alcança o caso); chamado comum não tem afastamento.
    expect(
      (
        await app.call('POST', `/helpdesk/tickets/${id}/exclusions`, staffHeaders(staff), {
          accountId: admin.id,
          reason: 'conflict',
        })
      ).status,
    ).toBe(404)
    const common = await open('support')
    const commonId = (common.body as { ticket: { id: string } }).ticket.id
    expect(
      (
        await app.call('POST', `/helpdesk/tickets/${commonId}/exclusions`, staffHeaders(admin), {
          accountId: staff.id,
          reason: 'conflict',
        })
      ).status,
    ).toBe(409)
  })

  test('relato da criança: recibo só, fora do portal do responsável e sem resposta', async () => {
    const key = randomUUID()
    const body = {
      idempotencyKey: key,
      body: `Um adulto me deixou com medo ${MARKER}`,
      about: 'adult',
    }
    const first = await app.call(
      'POST',
      '/helpdesk/learner/protected-reports',
      learnerHeaders(child),
      body,
    )
    expect(first).toEqual({ status: 201, body: { received: true } })
    // Repetir devolve o mesmo recibo, sem novo caso; outro conteúdo com a mesma chave é conflito.
    expect(
      (await app.call('POST', '/helpdesk/learner/protected-reports', learnerHeaders(child), body))
        .status,
    ).toBe(201)
    expect(
      (
        await app.call('POST', '/helpdesk/learner/protected-reports', learnerHeaders(child), {
          ...body,
          body: 'outro',
        })
      ).status,
    ).toBe(409)
    const reports = await app.db
      .select()
      .from(tickets)
      .where(eq(tickets.requesterProfileId, child.profileId))
    expect(reports).toHaveLength(1)
    const report = reports[0]
    if (!report) throw new Error('O relato protegido não foi persistido.')
    // O "sobre quem" fica no caso para a triagem protegida (orienta afastar quem foi citado).
    expect(report?.subject).toBe('Relato protegido da criança: sobre uma pessoa adulta')
    expect(report).toMatchObject({
      protection: 'protected',
      purpose: 'safety',
      requesterKind: 'learner_profile',
      requesterAccountId: null,
      requesterEmail: null,
      subjectKind: 'profile',
      subjectId: child.profileId,
      aiStatus: 'skipped',
    })
    // A conta responsável da sessão (aqui, a pessoa relatada) não vê o relato no portal dela.
    const accusedPortal = await app.call('GET', '/helpdesk/portal/tickets', adultHeaders(accused))
    expect(JSON.stringify(accusedPortal.body)).not.toContain(MARKER)
    expect(
      (await app.call('GET', `/helpdesk/portal/tickets/${report?.id}`, adultHeaders(accused)))
        .status,
    ).toBe(404)
    // Equipe comum não vê; admin vê e só registra nota (sem canal de resposta).
    expect(await queueIds(staff)).not.toContain(report?.id)
    expect(await queueIds(admin)).toContain(report?.id)
    const replied = await app.call(
      'POST',
      `/helpdesk/tickets/${report?.id}/reply`,
      staffHeaders(admin),
      {
        body: 'Resposta',
        version: report?.version ?? 0,
      },
    )
    expect(replied.status).toBe(409)
    const note = await app.call(
      'POST',
      `/helpdesk/tickets/${report?.id}/notes`,
      staffHeaders(admin),
      {
        body: 'Triagem iniciada.',
      },
    )
    expect(note.status).toBe(201)
    // Sessão do responsável e sessão de suporte não abrem relato pela criança.
    expect(
      (
        await app.call('POST', '/helpdesk/learner/protected-reports', adultHeaders(family), {
          idempotencyKey: randomUUID(),
          body: 'x',
        })
      ).status,
    ).toBe(403)
    expect(
      (
        await app.call(
          'POST',
          '/helpdesk/learner/protected-reports',
          { ...learnerHeaders(child), 'x-auth-impersonator-id': randomUUID() },
          { idempotencyKey: randomUUID(), body: 'x' },
        )
      ).status,
    ).toBe(403)
    // Acusado ou destinatário no corpo são descartados pela borda (regra do pacote) e nunca
    // chegam ao caso: o relato não vira canal para ninguém escolhido pela sessão.
    const tampered = await app.call(
      'POST',
      '/helpdesk/learner/protected-reports',
      learnerHeaders(child),
      {
        idempotencyKey: randomUUID(),
        body: `Outro relato ${MARKER}`,
        accusedAccountId: accused.id,
        recipientAccountId: accused.id,
      },
    )
    expect(tampered.status).toBe(201)
    const stored = await app.db
      .select()
      .from(tickets)
      .where(eq(tickets.requesterProfileId, child.profileId))
    expect(stored).toHaveLength(2)
    expect(JSON.stringify(stored)).not.toContain(accused.id)
    const commands = await app.db
      .select()
      .from(customerCommands)
      .where(eq(customerCommands.accountId, child.profileId))
    expect(commands).toHaveLength(2)
  })

  test('resposta ao caso protegido avisa só o solicitante, sem assunto no e-mail', async () => {
    const created = await open('privacy')
    const id = (created.body as { ticket: { id: string } }).ticket.id
    const current = await row(id)
    const replied = await app.call('POST', `/helpdesk/tickets/${id}/reply`, staffHeaders(admin), {
      body: 'Recebemos seu pedido de privacidade.',
      version: current?.version ?? 0,
    })
    expect(replied.status).toBe(200)
    const [queued] = await app.db
      .select()
      .from(portalNotificationOutbox)
      .where(eq(portalNotificationOutbox.ticketId, id))
    expect(queued?.payload).toMatchObject({
      templateKey: 'helpdesk-reply-protegido',
      recipient: { email: family.email },
    })
    expect(JSON.stringify(queued?.payload)).not.toContain(MARKER)
    expect(JSON.stringify(queued?.payload)).not.toContain('Assunto')
    await app.worker.tick()
    const sent = app.messaging.sent.find((item) =>
      item.idempotencyKey.endsWith(String(queued?.messageId)),
    )
    expect(sent?.recipient.email).toBe(family.email)
    expect(sent?.variables).not.toHaveProperty('assunto')
    // Nenhum aviso foi para a conta relatada.
    expect(app.messaging.sent.some((item) => item.recipient.email === accused.email)).toBe(false)
  })

  test('o relato da criança nunca vai para uma conversa comum', async () => {
    const [report] = await app.db
      .select({ id: tickets.id })
      .from(tickets)
      .where(eq(tickets.requesterProfileId, child.profileId))
    const messages = await app.db
      .select({ visibility: ticketMessages.visibility, toEmails: ticketMessages.toEmails })
      .from(ticketMessages)
      .where(eq(ticketMessages.ticketId, report?.id ?? randomUUID()))
    expect(messages.every((message) => message.toEmails.length === 0)).toBe(true)
    const notices = await app.db
      .select()
      .from(portalNotificationOutbox)
      .where(eq(portalNotificationOutbox.ticketId, report?.id ?? randomUUID()))
    expect(notices).toHaveLength(0)
  })

  test('caso protegido sai e volta à fila sem religar a IA', async () => {
    const created = await open('privacy')
    const id = (created.body as { ticket: { id: string } }).ticket.id
    const patch = async (triage: 'system' | 'human') => {
      const current = await row(id)
      return app.call('PATCH', `/helpdesk/tickets/${id}`, staffHeaders(admin), {
        triage,
        version: current?.version ?? 0,
      })
    }
    expect((await patch('system')).status).toBe(200)
    expect((await patch('human')).status).toBe(200)
    expect(await row(id)).toMatchObject({
      triage: 'human',
      aiStatus: 'skipped',
      protection: 'protected',
    })
  })

  test('contagens do painel seguem quem olha: staff não conta caso protegido', async () => {
    const stats = async (member: { id: string; role: 'staff' | 'admin' | 'superadmin' }) =>
      (
        (await app.call('GET', '/helpdesk/tickets/stats', staffHeaders(member))).body as {
          counts: { new: number; open: number; waiting: number }
        }
      ).counts
    const beforeStaff = await stats(staff)
    const beforeAdmin = await stats(admin)
    await open('safety')
    expect(await stats(staff)).toEqual(beforeStaff)
    expect((await stats(admin)).new).toBe(beforeAdmin.new + 1)
  })

  test('ninguém se afasta do próprio caso', async () => {
    const created = await open('safety')
    const id = (created.body as { ticket: { id: string } }).ticket.id
    const self = await app.call('POST', `/helpdesk/tickets/${id}/exclusions`, staffHeaders(admin), {
      accountId: admin.id,
      reason: 'conflict',
    })
    expect(self.status).toBe(409)
    expect(await queueIds(admin)).toContain(id)
  })

  test('CHECKs: relato com e-mail, protegido sem finalidade própria e comum com dono criança', async () => {
    const [report] = await app.db
      .select({ id: tickets.id })
      .from(tickets)
      .where(eq(tickets.requesterProfileId, child.profileId))
    const [common] = await app.db
      .select({ id: tickets.id })
      .from(tickets)
      .where(eq(tickets.purpose, 'financial'))
    for (const statement of [
      sql`update helpdesk.tickets set requester_email = 'x@example.com' where id = ${report?.id}`,
      sql`update helpdesk.tickets set requester_account_id = ${accused.id} where id = ${report?.id}`,
      sql`update helpdesk.tickets set purpose = 'support' where id = ${report?.id}`,
      sql`update helpdesk.tickets set protection = 'protected' where id = ${common?.id}`,
      sql`update helpdesk.tickets set requester_kind = 'learner_profile' where id = ${common?.id}`,
    ]) {
      const outcome = await app.db.execute(statement).then(
        () => 'aceitou',
        (error: unknown) => (error as { cause?: { code?: string } }).cause?.code ?? 'erro',
      )
      expect(outcome).toBe('23514')
    }
  })
})
