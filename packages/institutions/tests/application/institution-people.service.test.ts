import { describe, expect, test } from 'bun:test'
import {
  hashInvitationToken,
  InstitutionPeopleService,
  STAFF_INVITE_TEMPLATE,
} from '../../src/application/institution-people.service'
import { InstitutionNotFoundError, InstitutionValidationError } from '../../src/domain/institution'
import {
  type GatewayResult,
  type InstitutionsGateway,
  InstitutionUnavailableError,
  InvitationEmailMismatchError,
  InvitationExistsError,
  InvitationExpiredError,
  InvitationNotFoundError,
  InvitationUnavailableError,
  PersonAlreadyActiveError,
  UpstreamUnavailableError,
} from '../../src/domain/invitation'
import { TeacherLimitError } from '../../src/domain/school'
import {
  FakeInstitutionsGateway,
  InMemoryInvitationStore,
  InMemoryStaffRepository,
  silentLogger,
} from '../fakes/in-memory'
import { inMemoryIdentity } from '../fakes/in-memory-identity'

const ACTOR = { id: '11111111-1111-4111-8111-111111111111', name: 'Júlia da Equipe' }
const PAULA = {
  userId: '22222222-2222-4222-8222-222222222222',
  email: 'paula@exemplo.com.br',
  name: 'Paula Souza',
}
const COMMUNITY = 'https://comunidade.exemplo.com.br/'
const DAY = 86_400_000
/** E1: tokens de convites antigos gravados direto na loja (43 caracteres base64url). */
const TOKEN_ANTIGO = 'A'.repeat(43)
const TOKEN_ANTIGO_ESCOLA = 'B'.repeat(43)

async function montar(
  opts: {
    communityUrl?: string | null
    escolaUrl?: string | null
    gateway?: FakeInstitutionsGateway
    licenses?: ConstructorParameters<typeof InstitutionPeopleService>[0]['licenses']
  } = {},
) {
  const staff = new InMemoryStaffRepository()
  const store = new InMemoryInvitationStore(staff)
  const gateway = opts.gateway ?? new FakeInstitutionsGateway()
  const clock = { now: new Date('2026-12-01T12:00:00Z') }
  const service = new InstitutionPeopleService({
    identity: inMemoryIdentity(store, gateway, () => clock.now),
    tenant: (id) => store.tenant(id),
    lookup: store,
    gateway,
    communityUrl: opts.communityUrl === undefined ? COMMUNITY : opts.communityUrl,
    escolaUrl: opts.escolaUrl,
    licenses: opts.licenses,
    logger: silentLogger,
    clock: () => clock.now,
  })
  const escola = await staff.createInstitution({
    kind: 'escola',
    name: 'Colégio Araucária',
    slug: 'colegio-araucaria',
    contractModes: ['grade'],
    document: null,
    createdBy: ACTOR.id,
  })
  // E1: a clínica antiga (histórico) e uma segunda escola.
  const clinica = await staff.createInstitution({
    kind: 'clinica',
    name: 'Clínica Girassol',
    slug: 'clinica-girassol',
    contractModes: ['codigo'],
    document: null,
    createdBy: ACTOR.id,
  })
  const outraEscola = await staff.createInstitution({
    kind: 'escola',
    name: 'Escola Ipê',
    slug: 'escola-ipe',
    contractModes: ['grade'],
    document: null,
    createdBy: ACTOR.id,
  })
  if (!escola || !clinica || !outraEscola) throw new Error('seed')
  return {
    service,
    store,
    gateway,
    clock,
    identity: inMemoryIdentity(store, gateway, () => clock.now),
    escola: escola.id,
    clinica: clinica.id,
    outraEscola: outraEscola.id,
  }
}

/** O token que saiu no link do e-mail (o único lugar onde ele existe). */
function tokenDoEmail(gateway: FakeInstitutionsGateway, index = -1): string {
  const email = gateway.emails.at(index)
  const link = new URL(email?.input.variables.link ?? 'http://x/')
  return link.searchParams.get('token') ?? ''
}

/** Failures after the real versioned transport has committed, plus actual delivery counts. */
class ReviewIdentityTransportGateway extends FakeInstitutionsGateway {
  failEnd = false
  loseSaveResponse = false
  failActivation = false
  intercepted = 0

  override async applyIdentitySource(
    command: Parameters<InstitutionsGateway['applyIdentitySource']>[0],
  ): Promise<GatewayResult> {
    if (
      (command.state === 'ended' && this.failEnd) ||
      (command.state === 'active' && this.failActivation)
    ) {
      this.intercepted++
      this.identityCommands.push(structuredClone(command))
      return { status: 503, body: { error: { code: 'AUTH_UNAVAILABLE' } } }
    }
    const committed = await super.applyIdentitySource(command)
    if (this.loseSaveResponse && command.state === 'prepared' && committed.status === 200) {
      this.intercepted++
      return { status: 504, body: { error: { code: 'GATEWAY_TIMEOUT' } } }
    }
    return committed
  }
}

async function falha(fn: () => Promise<unknown>): Promise<unknown> {
  try {
    await fn()
  } catch (error) {
    return error
  }
  throw new Error('deveria ter falhado')
}

describe('review-001: integridade da autoridade institucional', () => {
  test('cancelamento vencedor rejeita preparação atrasada e não emite autoridade', async () => {
    const transport = new ReviewIdentityTransportGateway()
    const { service, gateway, escola } = await montar({ gateway: transport })
    const { person } = await service.invite(
      escola,
      { email: PAULA.email, role: 'coordenacao' },
      ACTOR,
    )
    const token = tokenDoEmail(gateway)
    gateway.beforeSave = async () => {
      gateway.beforeSave = null
      await service.revoke(escola, person.invitationId, ACTOR)
    }

    expect(await falha(() => service.accept(token, PAULA))).toBeInstanceOf(
      InvitationUnavailableError,
    )
    expect((await service.people(escola))[0]?.status).toBe('revoked')
    expect(gateway.identityCommands.some((command) => command.state === 'ended')).toBe(true)
    // Não basta a UI recusar o aceite: Auth não pode conservar autoridade emitível no JWT.
    expect([...gateway.links.values()].some((link) => link.active)).toBe(false)
  })

  test('save com recibo perdido e cancelamento posterior não deixa autoridade sem origem', async () => {
    const transport = new ReviewIdentityTransportGateway()
    transport.loseSaveResponse = true
    const { service, gateway, escola } = await montar({ gateway: transport })
    const { person } = await service.invite(
      escola,
      { email: PAULA.email, role: 'coordenacao' },
      ACTOR,
    )

    expect(await falha(() => service.accept(tokenDoEmail(gateway), PAULA))).toBeInstanceOf(
      UpstreamUnavailableError,
    )
    expect(transport.intercepted).toBe(1)
    await service.revoke(escola, person.invitationId, ACTOR)

    expect((await service.people(escola))[0]?.status).toBe('revoked')
    // O commit remoto aconteceu, mas seu ID nunca chegou ao serviço. A origem ainda deve
    // controlar a autoridade; depender apenas do authLinkId recebido não resolve a falha.
    expect([...gateway.links.values()].some((link) => link.active)).toBe(false)
  })
})

describe('review-001: pendência observável e convergência', () => {
  test('aceite local com ativação 503 não retorna sucesso; retry de accepted conclui', async () => {
    const transport = new ReviewIdentityTransportGateway()
    const { service, gateway, escola, store } = await montar({ gateway: transport })
    const { person } = await service.invite(
      escola,
      { email: PAULA.email, role: 'coordenacao' },
      ACTOR,
    )
    const token = tokenDoEmail(gateway)
    transport.failActivation = true
    expect(await falha(() => service.accept(token, PAULA))).toBeInstanceOf(UpstreamUnavailableError)
    expect(transport.intercepted).toBe(1)
    expect(store.rows.find((row) => row.id === person.invitationId)?.status).toBe('accepted')
    expect([...gateway.links.values()].some((row) => row.active)).toBe(false)
    expect(await falha(() => service.people(escola))).toBeInstanceOf(UpstreamUnavailableError)
    transport.failActivation = false
    await service.accept(token, PAULA)
    expect([...gateway.links.values()].some((row) => row.active)).toBe(true)
  })

  test('retirada falha permanece na fila; retomada encerra sem perder outras fontes', async () => {
    const transport = new ReviewIdentityTransportGateway()
    const { service, gateway, escola, identity, store } = await montar({ gateway: transport })
    const { person } = await service.invite(
      escola,
      { email: PAULA.email, role: 'coordenacao' },
      ACTOR,
    )
    await service.accept(tokenDoEmail(gateway), PAULA)
    transport.failEnd = true
    expect(await falha(() => service.revoke(escola, person.invitationId, ACTOR))).toBeInstanceOf(
      UpstreamUnavailableError,
    )
    expect(transport.intercepted).toBe(1)
    expect(store.rows.find((row) => row.id === person.invitationId)?.status).toBe('ended')
    expect(store.identity?.failures.at(-1)?.status).toBe(503)
    transport.failEnd = false
    await identity.runCycle()
    expect([...gateway.links.values()].some((row) => row.active)).toBe(false)
    await service.revoke(escola, person.invitationId, ACTOR)
  })

  test('revisão da E6: a retirada gravada fecha a Jornada do professor mesmo com o Auth falhando, e a repetição fecha de novo', async () => {
    const transport = new ReviewIdentityTransportGateway()
    const staffCalls: { institutionId: string; userId: string; active: boolean }[] = []
    const licenses = {
      staffChanged: async (institutionId: string, userId: string, active: boolean) => {
        staffCalls.push({ institutionId, userId, active })
      },
    }
    const { service, gateway, escola, store } = await montar({ gateway: transport, licenses })
    const { person } = await service.invite(
      escola,
      { email: PAULA.email, role: 'coordenacao' },
      ACTOR,
    )
    await service.accept(tokenDoEmail(gateway), PAULA)
    expect(staffCalls).toEqual([{ institutionId: escola, userId: PAULA.userId, active: true }])
    // A sincronização com o Auth falha depois de a retirada ficar gravada.
    transport.failEnd = true
    expect(await falha(() => service.revoke(escola, person.invitationId, ACTOR))).toBeInstanceOf(
      UpstreamUnavailableError,
    )
    expect(store.rows.find((row) => row.id === person.invitationId)?.status).toBe('ended')
    transport.failEnd = false
    // A repetição cai no convite já encerrado e fecha a licença de novo (repetir não muda nada).
    await service.revoke(escola, person.invitationId, ACTOR)
    const closes = staffCalls.filter((call) => !call.active)
    expect(closes.length).toBeGreaterThan(0)
    expect(
      closes.every((call) => call.userId === PAULA.userId && call.institutionId === escola),
    ).toBe(true)
    expect(staffCalls.at(-1)?.active).toBe(false)
  })
})

describe('convidar', () => {
  test('cria o convite pendente de 14 dias e manda o e-mail com o link e o papel', async () => {
    const { service, store, gateway, escola } = await montar()
    const { person, emailSent } = await service.invite(
      escola,
      { email: '  Paula@Exemplo.com.BR ', role: 'professor' },
      ACTOR,
    )
    expect(emailSent).toBe(true)
    expect(person).toMatchObject({
      email: 'paula@exemplo.com.br',
      role: 'professor',
      status: 'pending',
      userId: null,
      name: null,
      acceptedAt: null,
      endedAt: null,
      expiresAt: new Date(Date.parse('2026-12-01T12:00:00Z') + 14 * DAY).toISOString(),
    })
    const [email] = gateway.emails
    expect(email?.input).toMatchObject({
      templateKey: STAFF_INVITE_TEMPLATE,
      recipient: { email: 'paula@exemplo.com.br' },
      variables: { instituicao: 'Colégio Araucária', papel: 'Professor' },
    })
    const token = tokenDoEmail(gateway)
    expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/)
    expect(email?.input.variables.link).toBe(
      `https://comunidade.exemplo.com.br/convite/instituicao?token=${token}`,
    )
    // O banco guarda só o hash do token.
    expect(store.rows[0]?.tokenHash).toBe(hashInvitationToken(token))
    expect(JSON.stringify(store.rows)).not.toContain(token)
    expect(email?.idempotencyKey).toBe(
      `${STAFF_INVITE_TEMPLATE}:${person.invitationId}:${hashInvitationToken(token).slice(0, 16)}`,
    )
  })

  test('o papel precisa existir no tipo da instituição; e-mail e instituição são conferidos', async () => {
    const { service, escola, clinica } = await montar()
    // E1: a clínica antiga não recebe convite novo (nem de profissional).
    for (const role of ['professor', 'profissional', 'coordenacao']) {
      const refused = await falha(() => service.invite(clinica, { email: 'a@b.com', role }, ACTOR))
      expect(refused).toBeInstanceOf(InstitutionValidationError)
      expect((refused as Error).message).toBe('O Sistema Zero atende só escolas.')
    }
    expect(
      await falha(() => service.invite(escola, { email: 'a@b.com', role: 'profissional' }, ACTOR)),
    ).toBeInstanceOf(InstitutionValidationError)
    expect(
      await falha(() => service.invite(escola, { email: 'a@b.com', role: 'diretor' }, ACTOR)),
    ).toBeInstanceOf(InstitutionValidationError)
    expect(
      await falha(() => service.invite(escola, { email: 'sem-arroba', role: 'gestao' }, ACTOR)),
    ).toBeInstanceOf(InstitutionValidationError)
    expect(
      await falha(() =>
        service.invite(
          '00000000-0000-4000-8000-999999999999',
          { email: 'a@b.com', role: 'gestao' },
          ACTOR,
        ),
      ),
    ).toBeInstanceOf(InstitutionNotFoundError)
    const ok = await service.invite(escola, { email: 'a@b.com', role: 'professor' }, ACTOR)
    expect(ok.person.role).toBe('professor')
  })

  test('E1: o convite antigo de profissional não é reenviado nem aceito; a página diz que não vale mais', async () => {
    const { service, store, gateway, clinica, escola } = await montar()
    const antigo = await store.tenant(clinica).createInvitation({
      email: PAULA.email,
      role: 'profissional',
      tokenHash: hashInvitationToken(TOKEN_ANTIGO),
      invitedBy: ACTOR.id,
      expiresAt: new Date('2026-12-10T12:00:00Z'),
    })
    expect((await service.publicView(TOKEN_ANTIGO)).state).toBe('ended')
    const reenvio = await falha(() => service.resend(clinica, antigo.id, ACTOR))
    expect(reenvio).toBeInstanceOf(InvitationUnavailableError)
    expect(await falha(() => service.accept(TOKEN_ANTIGO, PAULA))).toBeInstanceOf(
      InvitationUnavailableError,
    )
    expect(gateway.identityCommands).toEqual([])
    expect(gateway.emails).toEqual([])
    // O convite de profissional antigo numa escola também não vale mais.
    const naEscola = await store.tenant(escola).createInvitation({
      email: 'outra@exemplo.com.br',
      role: 'profissional',
      tokenHash: hashInvitationToken(TOKEN_ANTIGO_ESCOLA),
      invitedBy: ACTOR.id,
      expiresAt: new Date('2026-12-10T12:00:00Z'),
    })
    expect((await service.publicView(TOKEN_ANTIGO_ESCOLA)).state).toBe('ended')
    expect(await falha(() => service.resend(escola, naEscola.id, ACTOR))).toBeInstanceOf(
      InvitationUnavailableError,
    )
  })

  test('convite pendente (no prazo ou vencido) repetido dá 409; pessoa ativa também', async () => {
    const { service, gateway, clock, escola, outraEscola } = await montar()
    await service.invite(escola, { email: 'paula@exemplo.com.br', role: 'professor' }, ACTOR)
    const repetido = await falha(() =>
      service.invite(escola, { email: 'PAULA@exemplo.com.br', role: 'gestao' }, ACTOR),
    )
    expect(repetido).toBeInstanceOf(InvitationExistsError)
    // Na outra instituição o mesmo e-mail pode ser convidado.
    await service.invite(outraEscola, { email: 'paula@exemplo.com.br', role: 'coordenacao' }, ACTOR)

    clock.now = new Date(clock.now.getTime() + 15 * DAY)
    const vencido = await falha(() =>
      service.invite(escola, { email: 'paula@exemplo.com.br', role: 'professor' }, ACTOR),
    )
    expect(vencido).toBeInstanceOf(InvitationExistsError)
    expect((vencido as Error).message).toContain('vencido')

    // Reenviado e aceito, a pessoa fica ativa: convidar de novo dá PERSON_ALREADY_ACTIVE.
    const [pessoa] = await service.people(escola)
    await service.resend(escola, pessoa?.invitationId ?? '', ACTOR)
    await service.accept(tokenDoEmail(gateway), PAULA)
    expect(
      await falha(() =>
        service.invite(escola, { email: 'paula@exemplo.com.br', role: 'professor' }, ACTOR),
      ),
    ).toBeInstanceOf(PersonAlreadyActiveError)
  })

  test('A2: com a ESCOLA_URL, o convite da equipe da escola leva ao aceite do app Escola', async () => {
    const { service, gateway, escola } = await montar({
      escolaUrl: 'https://escola.exemplo.com.br/',
    })
    await service.invite(escola, { email: PAULA.email, role: 'coordenacao' }, ACTOR)
    const token = tokenDoEmail(gateway)
    expect(gateway.emails[0]?.input.variables.link).toBe(
      `https://escola.exemplo.com.br/convite/instituicao?token=${token}`,
    )
    // Sem a COMMUNITY_URL, a ESCOLA_URL basta para o convite da escola.
    const soEscola = await montar({
      communityUrl: null,
      escolaUrl: 'https://escola.exemplo.com.br',
    })
    const enviado = await soEscola.service.invite(
      soEscola.escola,
      { email: PAULA.email, role: 'professor' },
      ACTOR,
    )
    expect(enviado.emailSent).toBe(true)
    expect(soEscola.gateway.emails[0]?.input.variables.link).toStartWith(
      'https://escola.exemplo.com.br/convite/instituicao?token=',
    )
  })

  test('falha no e-mail não desfaz o convite; sem COMMUNITY_URL não manda', async () => {
    const { service, gateway, escola } = await montar()
    gateway.emailDown = true
    const semEmail = await service.invite(escola, { email: 'a@b.com', role: 'gestao' }, ACTOR)
    expect(semEmail.emailSent).toBe(false)
    expect((await service.people(escola)).map((p) => p.status)).toEqual(['pending'])

    const outro = await montar({ communityUrl: null })
    const r = await outro.service.invite(outro.escola, { email: 'a@b.com', role: 'gestao' }, ACTOR)
    expect(r.emailSent).toBe(false)
    expect(outro.gateway.emails).toHaveLength(0)
  })
})

describe('reenviar e cancelar', () => {
  test('reenviar troca o token (o antigo para de valer) e renova o prazo', async () => {
    const { service, gateway, clock, escola } = await montar()
    const { person } = await service.invite(escola, { email: 'a@b.com', role: 'gestao' }, ACTOR)
    const antigo = tokenDoEmail(gateway)
    clock.now = new Date(clock.now.getTime() + 20 * DAY)
    expect((await service.people(escola))[0]?.status).toBe('expired')
    expect((await service.publicView(antigo)).state).toBe('expired')

    const reenviado = await service.resend(escola, person.invitationId, ACTOR)
    const novo = tokenDoEmail(gateway)
    expect(reenviado.emailSent).toBe(true)
    expect(novo).not.toBe(antigo)
    expect(reenviado.person.status).toBe('pending')
    expect(reenviado.person.expiresAt).toBe(new Date(clock.now.getTime() + 14 * DAY).toISOString())
    expect(reenviado.person.invitedAt).toBe(person.invitedAt)
    expect(gateway.emails[1]?.idempotencyKey).not.toBe(gateway.emails[0]?.idempotencyKey)

    expect(await falha(() => service.publicView(antigo))).toBeInstanceOf(InvitationNotFoundError)
    expect(
      await falha(() => service.accept(antigo, { ...PAULA, email: 'a@b.com' })),
    ).toBeInstanceOf(InvitationNotFoundError)
    expect((await service.publicView(novo)).state).toBe('valid')
  })

  test('só reenvia o pendente; convite de outra instituição não existe para esta', async () => {
    const { service, escola, clinica } = await montar()
    const { person } = await service.invite(escola, { email: 'a@b.com', role: 'gestao' }, ACTOR)
    expect(await falha(() => service.resend(clinica, person.invitationId, ACTOR))).toBeInstanceOf(
      InvitationNotFoundError,
    )
    expect(await falha(() => service.revoke(clinica, person.invitationId, ACTOR))).toBeInstanceOf(
      InvitationNotFoundError,
    )
    await service.revoke(escola, person.invitationId, ACTOR)
    expect(await falha(() => service.resend(escola, person.invitationId, ACTOR))).toBeInstanceOf(
      InvitationUnavailableError,
    )
  })

  test('cancelar o pendente vira revoked, repetir é idempotente e libera um convite novo', async () => {
    const { service, gateway, escola } = await montar()
    const { person } = await service.invite(escola, { email: 'a@b.com', role: 'gestao' }, ACTOR)
    const token = tokenDoEmail(gateway)
    expect((await service.revoke(escola, person.invitationId, ACTOR)).person.status).toBe('revoked')
    expect((await service.revoke(escola, person.invitationId, ACTOR)).person.status).toBe('revoked')
    expect(gateway.ends).toHaveLength(0)
    expect((await service.publicView(token)).state).toBe('revoked')
    expect(await falha(() => service.accept(token, { ...PAULA, email: 'a@b.com' }))).toBeInstanceOf(
      InvitationUnavailableError,
    )
    const novo = await service.invite(escola, { email: 'a@b.com', role: 'gestao' }, ACTOR)
    expect(novo.person.status).toBe('pending')
    expect((await service.people(escola)).map((p) => p.status)).toEqual(['pending', 'revoked'])
  })

  test('retirada persiste antes da entrega; falha fica pendente e repetir retoma', async () => {
    const { service, gateway, escola } = await montar()
    const { person } = await service.invite(
      escola,
      { email: PAULA.email, role: 'coordenacao' },
      ACTOR,
    )
    await service.accept(tokenDoEmail(gateway), PAULA)
    const [linkId] = [...gateway.links.keys()]
    if (linkId === undefined) throw new Error('O aceite não gravou o vínculo esperado')

    gateway.down = true
    expect(await falha(() => service.revoke(escola, person.invitationId, ACTOR))).toBeInstanceOf(
      UpstreamUnavailableError,
    )
    expect(await falha(() => service.people(escola))).toBeInstanceOf(UpstreamUnavailableError)

    gateway.down = false
    const { person: retirada } = await service.revoke(escola, person.invitationId, ACTOR)
    expect(retirada).toMatchObject({ status: 'ended', userId: PAULA.userId, name: PAULA.name })
    expect(retirada.endedAt).not.toBeNull()
    expect(gateway.ends).toEqual([linkId])
    expect(gateway.links.get(linkId)?.ended).toBe(true)

    await service.revoke(escola, person.invitationId, ACTOR)
    expect(gateway.ends).toHaveLength(1)
    // Retirada, pode ser convidada de novo; o aceite novo grava um vínculo novo.
    await service.invite(escola, { email: PAULA.email, role: 'gestao' }, ACTOR)
    await service.accept(tokenDoEmail(gateway), PAULA)
    expect(gateway.links.size).toBe(2)
  })

  test('vínculo que já não existe no auth (404) não impede retirar', async () => {
    const { service, gateway, escola } = await montar()
    const { person } = await service.invite(escola, { email: PAULA.email, role: 'gestao' }, ACTOR)
    await service.accept(tokenDoEmail(gateway), PAULA)
    gateway.links.clear()
    expect((await service.revoke(escola, person.invitationId, ACTOR)).person.status).toBe('ended')
  })
})

describe('consulta pública e aceite', () => {
  test('a consulta mostra instituição, papel, a dica do e-mail e o estado; nunca ids', async () => {
    const { service, gateway, escola } = await montar()
    await service.invite(escola, { email: PAULA.email, role: 'gestao' }, ACTOR)
    const view = await service.publicView(tokenDoEmail(gateway))
    expect(view).toEqual({
      institutionName: 'Colégio Araucária',
      institutionKind: 'escola',
      role: 'gestao',
      emailHint: 'pa***@exemplo.com.br',
      state: 'valid',
      // E2: o nome da unidade (G1), ainda sem nome.
      unitName: null,
      // A2: até quando vale (G1), 14 dias depois do convite.
      expiresAt: new Date(Date.parse('2026-12-01T12:00:00Z') + 14 * DAY).toISOString(),
    })
    expect(await falha(() => service.publicView('x'.repeat(43)))).toBeInstanceOf(
      InvitationNotFoundError,
    )
    expect(await falha(() => service.publicView('curto'))).toBeInstanceOf(InvitationNotFoundError)
  })

  test('com o mesmo e-mail (sem diferença de maiúsculas) grava o vínculo e marca aceito', async () => {
    const { service, gateway, escola } = await montar()
    await service.invite(escola, { email: PAULA.email, role: 'professor' }, ACTOR)
    const token = tokenDoEmail(gateway)
    const aceito = await service.accept(token, { ...PAULA, email: 'Paula@EXEMPLO.com.br' })
    expect(aceito).toEqual({
      institutionId: escola,
      institutionName: 'Colégio Araucária',
      institutionKind: 'escola',
      role: 'professor',
    })
    expect(gateway.saves).toEqual([
      { userId: PAULA.userId, institutionId: escola, institutionKind: 'escola', role: 'professor' },
    ])
    const [pessoa] = await service.people(escola)
    expect(pessoa).toMatchObject({ status: 'active', userId: PAULA.userId, name: 'Paula Souza' })
    expect(pessoa?.acceptedAt).toBe('2026-12-01T12:00:00.000Z')
    expect((await service.publicView(token)).state).toBe('used')

    // A mesma conta de novo: responde igual, sem gravar outra vez.
    expect(await service.accept(token, PAULA)).toEqual(aceito)
    expect(gateway.saves).toHaveLength(1)
    // Outra conta com o mesmo link: já usado.
    expect(
      await falha(() =>
        service.accept(token, { ...PAULA, userId: '33333333-3333-4333-8333-333333333333' }),
      ),
    ).toBeInstanceOf(InvitationUnavailableError)
  })

  test('outro e-mail recusa com a dica do e-mail certo, sem gravar nada', async () => {
    const { service, gateway, escola } = await montar()
    await service.invite(escola, { email: PAULA.email, role: 'professor' }, ACTOR)
    const erro = await falha(() =>
      service.accept(tokenDoEmail(gateway), { ...PAULA, email: 'outra@exemplo.com.br' }),
    )
    expect(erro).toBeInstanceOf(InvitationEmailMismatchError)
    expect((erro as Error).message).toContain('pa***@exemplo.com.br')
    expect((erro as Error).message).not.toContain(PAULA.email)
    expect(gateway.saves).toHaveLength(0)
  })

  test('vencido dá 410 e nada é gravado', async () => {
    const { service, gateway, clock, escola } = await montar()
    await service.invite(escola, { email: PAULA.email, role: 'professor' }, ACTOR)
    clock.now = new Date(clock.now.getTime() + 14 * DAY)
    expect(await falha(() => service.accept(tokenDoEmail(gateway), PAULA))).toBeInstanceOf(
      InvitationExpiredError,
    )
    expect(gateway.saves).toHaveLength(0)
  })

  test('auth fora do ar: 502 e o convite continua pendente; a nova tentativa aceita', async () => {
    const { service, gateway, escola } = await montar()
    await service.invite(escola, { email: PAULA.email, role: 'professor' }, ACTOR)
    const token = tokenDoEmail(gateway)
    gateway.down = true
    expect(await falha(() => service.accept(token, PAULA))).toBeInstanceOf(UpstreamUnavailableError)
    expect(await falha(() => service.people(escola))).toBeInstanceOf(UpstreamUnavailableError)
    gateway.down = false
    await service.accept(token, PAULA)
    expect((await service.people(escola))[0]?.status).toBe('active')
  })

  test('sem a borda configurada (cliente nulo), o aceite responde 502', async () => {
    const { service, gateway, escola } = await montar()
    await service.invite(escola, { email: PAULA.email, role: 'professor' }, ACTOR)
    const token = tokenDoEmail(gateway)
    // A resposta 2xx sem id de vínculo também não vale como gravado.
    gateway.applyIdentitySource = async () => ({ status: 200, body: { active: true } })
    expect(await falha(() => service.accept(token, PAULA))).toBeInstanceOf(UpstreamUnavailableError)
  })

  test('corrida de dois aceites da mesma conta: os dois respondem, só um grava', async () => {
    const { service, store, gateway, escola } = await montar()
    await service.invite(escola, { email: PAULA.email, role: 'professor' }, ACTOR)
    const token = tokenDoEmail(gateway)
    // Os dois passam da leitura antes de qualquer um marcar o convite.
    let soltar: () => void = () => {}
    const portao = new Promise<void>((resolve) => {
      soltar = resolve
    })
    gateway.beforeSave = async () => {
      if (gateway.saves.length === 2) soltar()
      await portao
    }
    const [a, b] = await Promise.all([service.accept(token, PAULA), service.accept(token, PAULA)])
    expect(a).toEqual(b)
    expect(gateway.saves).toHaveLength(2)
    expect(gateway.links.size).toBe(1)
    expect(gateway.ends).toHaveLength(0)
    expect(store.rows[0]?.status).toBe('accepted')
  })

  test('cancelado no meio do aceite: o vínculo recém-gravado é encerrado e o aceite recusado', async () => {
    const { service, gateway, escola } = await montar()
    const { person } = await service.invite(
      escola,
      { email: PAULA.email, role: 'professor' },
      ACTOR,
    )
    const token = tokenDoEmail(gateway)
    gateway.beforeSave = async () => {
      gateway.beforeSave = null
      await service.revoke(escola, person.invitationId, ACTOR)
    }
    expect(await falha(() => service.accept(token, PAULA))).toBeInstanceOf(
      InvitationUnavailableError,
    )
    expect([...gateway.links.values()].some((row) => row.active)).toBe(false)
    expect(gateway.identityCommands.some((command) => command.state === 'ended')).toBe(true)
    expect((await service.people(escola))[0]?.status).toBe('revoked')
  })

  test('cancelar enquanto o aceite grava: o cancelamento vira retirada', async () => {
    const { service, store, gateway, escola } = await montar()
    const { person } = await service.invite(
      escola,
      { email: PAULA.email, role: 'professor' },
      ACTOR,
    )
    await service.accept(tokenDoEmail(gateway), PAULA)
    // O convite já está aceito quando o cancelar chega: retira (encerra o vínculo).
    const { person: depois } = await service.revoke(escola, person.invitationId, ACTOR)
    expect(depois.status).toBe('ended')
    expect(store.rows[0]?.endedAt).not.toBeNull()
    expect(gateway.ends).toHaveLength(1)
  })
})

describe('acertos da revisão (28/11/2026)', () => {
  test('instituição pausada ou encerrada não convida, não reenvia nem aceita; quem é ativo continua', async () => {
    const { service, store, gateway, escola } = await montar()
    const ativa = await service.invite(escola, { email: PAULA.email, role: 'professor' }, ACTOR)
    await service.accept(tokenDoEmail(gateway), PAULA)
    const pendente = await service.invite(escola, { email: 'b@x.com', role: 'gestao' }, ACTOR)
    const token = tokenDoEmail(gateway)

    for (const status of ['pausada', 'encerrada'] as const) {
      await store.staff.updateInstitution(escola, { status })
      expect(
        await falha(() => service.invite(escola, { email: 'c@x.com', role: 'gestao' }, ACTOR)),
      ).toBeInstanceOf(InstitutionUnavailableError)
      expect(
        await falha(() => service.resend(escola, pendente.person.invitationId, ACTOR)),
      ).toBeInstanceOf(InstitutionUnavailableError)
      const erro = await falha(() => service.accept(token, { ...PAULA, email: 'b@x.com' }))
      expect(erro).toBeInstanceOf(InstitutionUnavailableError)
      expect((erro as Error).message).toBe('Esta instituição não está recebendo pessoas agora.')
      expect((await service.publicView(token)).state).toBe('unavailable')
      // A pessoa ativa continua ativa.
      expect(
        (await service.people(escola)).find((p) => p.invitationId === ativa.person.invitationId)
          ?.status,
      ).toBe('active')
    }
    expect(gateway.saves).toHaveLength(1)
    // Tirar alguém nunca é bloqueado.
    expect((await service.revoke(escola, pendente.person.invitationId, ACTOR)).person.status).toBe(
      'revoked',
    )
    expect((await service.revoke(escola, ativa.person.invitationId, ACTOR)).person.status).toBe(
      'ended',
    )
    // De volta em uso, convida de novo.
    await store.staff.updateInstitution(escola, { status: 'em_uso' })
    expect(
      (await service.invite(escola, { email: 'c@x.com', role: 'gestao' }, ACTOR)).person.status,
    ).toBe('pending')
  })

  test('a página pública diz ended para quem foi retirado', async () => {
    const { service, gateway, escola } = await montar()
    const { person } = await service.invite(escola, { email: PAULA.email, role: 'gestao' }, ACTOR)
    const token = tokenDoEmail(gateway)
    await service.accept(token, PAULA)
    expect((await service.publicView(token)).state).toBe('used')
    await service.revoke(escola, person.invitationId, ACTOR)
    expect((await service.publicView(token)).state).toBe('ended')
  })

  test('dois convites da mesma conta dividem o vínculo: retirar um não encerra o do outro', async () => {
    const { service, gateway, escola } = await montar()
    const a = await service.invite(escola, { email: 'a@x.com', role: 'professor' }, ACTOR)
    await service.accept(tokenDoEmail(gateway), { ...PAULA, email: 'a@x.com' })
    // A mesma conta trocou de e-mail e aceita o segundo convite, com o mesmo papel.
    const b = await service.invite(escola, { email: 'b@x.com', role: 'professor' }, ACTOR)
    await service.accept(tokenDoEmail(gateway), { ...PAULA, email: 'b@x.com' })
    expect(gateway.links.size).toBe(1)
    const [linkId] = [...gateway.links.keys()]
    if (linkId === undefined) throw new Error('O aceite não gravou o vínculo esperado')
    const pessoas = await service.people(escola)
    expect(pessoas.map((p) => p.status)).toEqual(['active', 'active'])

    const retiradaA = await service.revoke(escola, a.person.invitationId, ACTOR)
    expect(retiradaA.person.status).toBe('ended')
    expect(gateway.ends).toEqual([])
    expect(gateway.links.get(linkId)?.ended).toBe(false)
    expect(
      (await service.people(escola)).find((p) => p.invitationId === b.person.invitationId)?.status,
    ).toBe('active')

    // O último convite que usa o vínculo encerra.
    await service.revoke(escola, b.person.invitationId, ACTOR)
    expect(gateway.ends).toEqual([linkId])
    expect(gateway.links.get(linkId)?.ended).toBe(true)
  })

  test('na corrida do aceite, o vínculo que já existia (de outro convite) não é encerrado', async () => {
    const { service, gateway, escola } = await montar()
    await service.invite(escola, { email: 'a@x.com', role: 'professor' }, ACTOR)
    await service.accept(tokenDoEmail(gateway), { ...PAULA, email: 'a@x.com' })
    const [linkId] = [...gateway.links.keys()]
    if (linkId === undefined) throw new Error('O aceite não gravou o vínculo esperado')
    const b = await service.invite(escola, { email: 'b@x.com', role: 'professor' }, ACTOR)
    const tokenB = tokenDoEmail(gateway)
    // B é cancelado enquanto o aceite grava: o auth só ATUALIZOU o vínculo de A (200).
    gateway.beforeSave = async () => {
      gateway.beforeSave = null
      await service.revoke(escola, b.person.invitationId, ACTOR)
    }
    expect(
      await falha(() => service.accept(tokenB, { ...PAULA, email: 'b@x.com' })),
    ).toBeInstanceOf(InvitationUnavailableError)
    expect(gateway.ends).toEqual([])
    expect(gateway.links.get(linkId)?.ended).toBe(false)
    expect((await service.people(escola)).map((p) => p.status)).toEqual(['revoked', 'active'])
  })

  test('o e-mail com acento confere com o do convite (NFC, minúsculas)', async () => {
    const { service, gateway, escola } = await montar()
    await service.invite(escola, { email: 'João@Escola.com.br', role: 'professor' }, ACTOR)
    expect(gateway.emails[0]?.input.recipient.email).toBe('joão@escola.com.br')
    // Acento composto (como alguns teclados mandam) e maiúsculas.
    const aceito = await service.accept(tokenDoEmail(gateway), {
      ...PAULA,
      email: 'JOÃO@escola.com.br',
    })
    expect(aceito.role).toBe('professor')
  })
})

describe('E2: o limite de professores do plano', () => {
  test('o quinto convite de professor é recusado; gestão e coordenação não contam; cancelar libera', async () => {
    const { service, store, escola, outraEscola } = await montar()
    for (const n of [1, 2, 3, 4])
      await service.invite(escola, { email: `prof${n}@exemplo.com.br`, role: 'professor' }, ACTOR)
    const recusa = await falha(() =>
      service.invite(escola, { email: 'prof5@exemplo.com.br', role: 'professor' }, ACTOR),
    )
    expect(recusa).toBeInstanceOf(TeacherLimitError)
    expect((recusa as TeacherLimitError).max).toBe(4)
    expect((recusa as Error).message).toContain('até 4 professores')
    // A gestão e a coordenação não ocupam lugar de professor; a outra escola tem os dela.
    await service.invite(escola, { email: 'coord@exemplo.com.br', role: 'coordenacao' }, ACTOR)
    await service.invite(escola, { email: 'gestao@exemplo.com.br', role: 'gestao' }, ACTOR)
    await service.invite(outraEscola, { email: 'prof1@exemplo.com.br', role: 'professor' }, ACTOR)
    // O convite vencido continua ocupando o lugar até ser cancelado; cancelar libera.
    const professores = (await service.people(escola)).filter((p) => p.role === 'professor')
    expect(professores).toHaveLength(4)
    const primeiro = professores.at(-1)
    if (!primeiro) throw new Error('seed')
    await service.revoke(escola, primeiro.invitationId, ACTOR)
    await service.invite(escola, { email: 'prof5@exemplo.com.br', role: 'professor' }, ACTOR)
    // O contrato em vigor com 2 professores: nada de convite novo de professor.
    store.teacherLimit = () => 2
    expect(
      await falha(() =>
        service.invite(escola, { email: 'prof6@exemplo.com.br', role: 'professor' }, ACTOR),
      ),
    ).toBeInstanceOf(TeacherLimitError)
  })
})
