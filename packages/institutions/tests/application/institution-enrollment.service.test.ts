import { describe, expect, test } from 'bun:test'
import {
  ENROLLMENT_AUTHORIZATION_VERSION,
  enrollmentAuthorization,
} from '@sistemazero/core/institutions'
import {
  type CreateEnrollmentRequest,
  childRefForNewChild,
  InstitutionEnrollmentService,
} from '../../src/application/institution-enrollment.service'
import {
  AuthorizationChangedError,
  ChildAlreadyEnrolledError,
  EnrollmentInvalidError,
  EnrollmentNotFoundError,
  EnrollmentRequestError,
  EnrollmentUnavailableError,
  InstitutionCodeNotFoundError,
  InstitutionCodeUnavailableError,
} from '../../src/domain/enrollment'
import { UpstreamUnavailableError } from '../../src/domain/invitation'
import {
  FakeInstitutionsGateway,
  InMemoryEnrollmentStore,
  InMemoryInvitationStore,
  InMemoryStaffRepository,
  silentLogger,
} from '../fakes/in-memory'
import { inMemoryIdentity } from '../fakes/in-memory-identity'

// A inscrição da família pelo código (lote 14). Contrato em
// docs/familias-e-escolas/contratos/lote-14-codigo.md (seções 4.3 a 4.6 e 5).
const ACTOR = '11111111-1111-4111-8111-111111111111'
const FAMILIA = { userId: '22222222-2222-4222-8222-222222222222' }
const OUTRA = { userId: '33333333-3333-4333-8333-333333333333' }
const LEAD = '44444444-4444-4444-8444-444444444444'
const LEAD_2 = '55555555-5555-4555-8555-555555555555'
const CAMILA = '66666666-6666-4666-8666-666666666666'
const BRUNO = '77777777-7777-4777-8777-777777777777'

async function montar() {
  const staff = new InMemoryStaffRepository()
  const invitations = new InMemoryInvitationStore(staff)
  const gateway = new FakeInstitutionsGateway()
  const store = new InMemoryEnrollmentStore(staff, invitations)
  const clock = { now: new Date('2026-12-01T15:00:00Z') }
  const service = new InstitutionEnrollmentService({
    identity: inMemoryIdentity(store, gateway, () => clock.now),
    repo: store,
    tenant: (id) => store.tenant(id),
    gateway,
    logger: silentLogger,
    clock: () => clock.now,
  })
  const criar = async (kind: 'clinica' | 'escola' | 'parceira', name: string, code: string) => {
    const made = await staff.createInstitution({
      kind,
      name,
      slug: code.toLowerCase(),
      contractModes: kind === 'escola' ? ['grade', 'codigo'] : ['codigo'],
      document: null,
      createdBy: ACTOR,
    })
    if (!made) throw new Error('seed')
    await staff.updateInstitution(made.id, { status: 'em_uso' })
    await staff.createCode(made.id, code, ACTOR)
    return made.id
  }
  const clinica = await criar('clinica', 'Clínica Girassol', 'GIRASSOL-CRIAR')
  const escola = await criar('escola', 'Escola Aurora', 'AURORA-2026')
  let tokens = 0
  /** Um convite aceito (o profissional que a família escolhe na lista). */
  const aceito = async (
    institutionId: string,
    role: 'profissional' | 'coordenacao',
    userId: string,
    name: string | null,
    email = `${userId.slice(0, 4)}-${role}@exemplo.com`,
  ) => {
    tokens += 1
    const tokenHash = String(tokens).padStart(64, '0')
    const repo = invitations.tenant(institutionId)
    const convite = await repo.createInvitation({
      email,
      role,
      tokenHash,
      invitedBy: ACTOR,
      expiresAt: new Date('2026-12-15T00:00:00Z'),
    })
    await repo.markAccepted(convite.id, tokenHash, {
      userId,
      name,
      authLinkId: 'bbbbbbbb-0000-4000-8000-000000000001',
      acceptedAt: new Date('2026-11-30T00:00:00Z'),
    })
    return convite.id
  }
  return { staff, invitations, gateway, store, service, clock, clinica, escola, aceito }
}

function novo(over: Partial<CreateEnrollmentRequest> = {}): CreateEnrollmentRequest {
  return {
    code: 'GIRASSOL-CRIAR',
    child: { name: 'Theo Lima', birthDate: '2017-04-10' },
    professionalRef: null,
    authorizationVersion: ENROLLMENT_AUTHORIZATION_VERSION,
    responsible: true,
    ...over,
  }
}

async function falha(promise: Promise<unknown>): Promise<Error | null> {
  try {
    await promise
    return null
  } catch (error) {
    return error as Error
  }
}

function pagamento(enrollmentId: string, accountId = FAMILIA.userId, leadId = LEAD) {
  return {
    enrollmentId,
    accountId,
    planSource: 'pagamento',
    planSku: 'plano-familia-codigo',
    offerSlug: 'plano-familia-codigo-6-meses',
    leadId,
  }
}

function existente(enrollmentId: string, planSku = 'comunidade-dos-criadores') {
  return {
    enrollmentId,
    accountId: FAMILIA.userId,
    planSource: 'plano-existente',
    planSku,
    offerSlug: null,
    leadId: null,
  }
}

async function chooseAuthorized(
  service: InstitutionEnrollmentService,
  id: string,
  input: { profileId: string },
  account: { userId: string },
) {
  const current = await service.get(id, account)
  if (current.status !== 'aguardando_crianca')
    return service.chooseChild(
      id,
      {
        ...input,
        responsible: true,
        authorizationVersion: ENROLLMENT_AUTHORIZATION_VERSION,
        authorizationContext: '0'.repeat(64),
      },
      account,
    )
  const preview = await service.childAuthorization(id, input.profileId, account)
  return service.chooseChild(
    id,
    {
      ...input,
      responsible: true,
      authorizationVersion: preview.authorization.version,
      authorizationContext: preview.authorization.context,
    },
    account,
  )
}

describe('review-008: autorização da criança escolhida', () => {
  test('Ana para Bia não confirma acompanhamento com a autorização nominal de Ana', async () => {
    const { service, gateway, clock } = await montar()
    const bia = gateway.addProfile(FAMILIA.userId, 'Bia Lima')
    gateway.profileLimit = 1
    const { enrollment } = await service.create(
      novo({ child: { name: 'Ana Lima', birthDate: '2017-04-10' } }),
      FAMILIA,
    )
    expect((await service.confirm(pagamento(enrollment.id))).outcome).toBe('aguardando_crianca')
    const before = await service.get(enrollment.id, FAMILIA)
    expect(before.authorization.text).toContain('o posto de Ana Lima')
    clock.now = new Date('2026-12-02T15:00:00Z')

    const preview = await service.childAuthorization(enrollment.id, bia, FAMILIA)
    expect(preview.authorization.text).toContain('Bia Lima')
    expect(
      await falha(service.chooseChild(enrollment.id, { profileId: bia } as never, FAMILIA)),
    ).toBeInstanceOf(EnrollmentInvalidError)
    const chosen = await service.chooseChild(
      enrollment.id,
      {
        profileId: bia,
        responsible: true,
        authorizationVersion: preview.authorization.version,
        authorizationContext: preview.authorization.context,
      },
      FAMILIA,
    )

    expect(chosen.child).toEqual({ profileId: bia, name: 'Bia Lima' })
    // A prova não pode continuar identificando outra criança e outra decisão familiar.
    expect(chosen.authorization.text).toContain('o posto de Bia Lima')
    expect(chosen.authorization.text).not.toContain('Ana Lima')
    expect(chosen.authorization.at).toBe(clock.now.toISOString())
  })
})

describe('a consulta do código', () => {
  test('código disponível: nome e tipo da instituição, nunca ids nem pessoas', async () => {
    const { service } = await montar()
    expect(await service.lookupCode(' girassol criar ')).toEqual({
      kind: 'instituicao',
      code: 'GIRASSOL-CRIAR',
      institutionName: 'Clínica Girassol',
      institutionKind: 'clinica',
      state: 'disponivel',
    })
  })

  test('a situação da instituição vira o estado; sem o modo do código, sem-plano', async () => {
    const { service, staff, clinica } = await montar()
    for (const status of ['preparando', 'pausada', 'encerrada'] as const) {
      await staff.updateInstitution(clinica, { status })
      expect((await service.lookupCode('GIRASSOL-CRIAR')).state).toBe(status)
    }
    await staff.updateInstitution(clinica, { status: 'em_uso', contractModes: ['vagas'] })
    expect((await service.lookupCode('GIRASSOL-CRIAR')).state).toBe('sem-plano')
  })

  test('desconhecido, desativado ou de formato impossível: não encontramos', async () => {
    const { service, staff } = await montar()
    const code = staff.codes.get('GIRASSOL-CRIAR')
    if (!code) throw new Error('seed')
    staff.codes.set('GIRASSOL-CRIAR', { ...code, status: 'disabled' })
    for (const raw of ['GIRASSOL-CRIAR', 'NAO-EXISTE', 'x', '--'])
      expect(await falha(service.lookupCode(raw))).toBeInstanceOf(InstitutionCodeNotFoundError)
  })
})

describe('as opções da página da inscrição', () => {
  test('profissionais ativos pelo nome curto, sem repetir a conta, em ordem de nome', async () => {
    const { service, aceito, clinica, escola } = await montar()
    const camila = await aceito(clinica, 'profissional', CAMILA, 'Camila Souza Lima')
    await aceito(clinica, 'profissional', CAMILA, 'Camila Souza Lima', 'outro@exemplo.com')
    const bruno = await aceito(clinica, 'profissional', BRUNO, 'Bruno Alves')
    await aceito(clinica, 'profissional', '88888888-8888-4888-8888-888888888888', null)
    await aceito(clinica, 'coordenacao', '99999999-9999-4999-8999-999999999999', 'Dora Coord')
    await aceito(escola, 'profissional', '12121212-1212-4212-8212-121212121212', 'Eva Escola')
    const options = await service.options('GIRASSOL-CRIAR', FAMILIA)
    expect(options.professionals).toEqual([
      { ref: bruno, shortName: 'Bruno A.' },
      { ref: camila, shortName: 'Camila L.' },
    ])
    expect(options.asksGrade).toBe(false)
    expect(options.authorizationVersion).toBe(ENROLLMENT_AUTHORIZATION_VERSION)
    expect(options.code.state).toBe('disponivel')
  })

  test('escola pede o ano escolar e não mostra pessoas; fora de disponível, nenhuma pessoa', async () => {
    const { service, aceito, clinica, staff } = await montar()
    await aceito(clinica, 'profissional', CAMILA, 'Camila Souza')
    const escola = await service.options('AURORA-2026', FAMILIA)
    expect(escola.asksGrade).toBe(true)
    expect(escola.professionals).toEqual([])
    await staff.updateInstitution(clinica, { status: 'pausada' })
    const pausada = await service.options('GIRASSOL-CRIAR', FAMILIA)
    expect(pausada.code.state).toBe('pausada')
    expect(pausada.professionals).toEqual([])
  })

  test('as inscrições abertas DESTA conta nesta instituição', async () => {
    const { service } = await montar()
    const { enrollment } = await service.create(novo(), FAMILIA)
    await service.create(novo({ child: { name: 'Lia Souza', birthDate: '2016-02-01' } }), OUTRA)
    await service.create(novo({ code: 'AURORA-2026', grade: 'ef4' }), FAMILIA)
    const options = await service.options('GIRASSOL-CRIAR', FAMILIA)
    expect(options.enrollments.map((e) => e.id)).toEqual([enrollment.id])
  })
})

describe('criar a inscrição', () => {
  test('criança nova: grava esperando o pagamento, com o texto montado no servidor', async () => {
    const { service, aceito, clinica, store } = await montar()
    const camila = await aceito(clinica, 'profissional', CAMILA, 'Camila Souza Lima')
    const { enrollment, created } = await service.create(
      novo({ professionalRef: camila, child: { name: '  Theo   Lima ', birthDate: '2017-04-10' } }),
      FAMILIA,
    )
    expect(created).toBe(true)
    expect(enrollment).toMatchObject({
      code: 'GIRASSOL-CRIAR',
      institutionName: 'Clínica Girassol',
      institutionKind: 'clinica',
      status: 'aguardando_pagamento',
      payable: true,
      child: { profileId: null, name: 'Theo Lima' },
      grade: null,
      professionalName: 'Camila L.',
      confirmedAt: null,
      endedAt: null,
    })
    expect(enrollment.authorization).toEqual({
      version: ENROLLMENT_AUTHORIZATION_VERSION,
      text: enrollmentAuthorization({
        institutionKind: 'clinica',
        institutionName: 'Clínica Girassol',
        childName: 'Theo Lima',
        professionalName: 'Camila L.',
      }).text,
      at: '2026-12-01T15:00:00.000Z',
    })
    const [row] = store.rows
    expect(row).toMatchObject({
      accountId: FAMILIA.userId,
      childBirthDate: '2017-04-10',
      childRef: childRefForNewChild('Theo Lima', '2017-04-10'),
      professionalUserId: CAMILA,
    })
  })

  test('"Ainda não sei": a autorização fala da equipe', async () => {
    const { service } = await montar()
    const { enrollment } = await service.create(novo(), FAMILIA)
    expect(enrollment.professionalName).toBeNull()
    expect(enrollment.authorization.text.startsWith('Autorizo a equipe da Clínica Girassol')).toBe(
      true,
    )
  })

  test('a mesma criança outra vez atualiza a pendente (200), sem segunda inscrição', async () => {
    const { service, aceito, clinica, store, clock } = await montar()
    const primeira = await service.create(novo(), FAMILIA)
    const camila = await aceito(clinica, 'profissional', CAMILA, 'Camila Souza')
    clock.now = new Date('2026-12-02T10:00:00Z')
    const segunda = await service.create(
      novo({ professionalRef: camila, child: { name: 'THEO LIMA', birthDate: '2017-04-10' } }),
      FAMILIA,
    )
    expect(segunda.created).toBe(false)
    expect(segunda.enrollment.id).toBe(primeira.enrollment.id)
    expect(segunda.enrollment.professionalName).toBe('Camila S.')
    expect(segunda.enrollment.authorization.at).toBe('2026-12-02T10:00:00.000Z')
    expect(store.rows).toHaveLength(1)
  })

  test('duas abas ao mesmo tempo: o único parcial segura e a segunda atualiza a primeira', async () => {
    const { service, store } = await montar()
    store.beforeCreate = async () => {
      await service.create(novo(), FAMILIA)
    }
    const segunda = await service.create(novo(), FAMILIA)
    expect(segunda.created).toBe(false)
    expect(store.rows).toHaveLength(1)
  })

  test('criança já inscrita (confirmada ou esperando a criança) → CHILD_ALREADY_ENROLLED', async () => {
    const { service } = await montar()
    const { enrollment } = await service.create(novo(), FAMILIA)
    await service.confirm(pagamento(enrollment.id))
    // O perfil criado na confirmação é o da criança: pelo perfil, a mesma criança recusa.
    const confirmada = await service.get(enrollment.id, FAMILIA)
    const profileId = confirmada.child.profileId
    if (!profileId) throw new Error('perfil')
    const repetida = await falha(service.create(novo({ child: { profileId } }), FAMILIA))
    expect(repetida).toBeInstanceOf(ChildAlreadyEnrolledError)
    expect(repetida?.message).toBe('A inscrição de Theo Lima na Clínica Girassol já está feita.')
  })

  test('código fora de disponível → 409 com a frase do estado; desconhecido → 404', async () => {
    const { service, staff, clinica } = await montar()
    await staff.updateInstitution(clinica, { status: 'pausada' })
    const erro = await falha(service.create(novo(), FAMILIA))
    expect(erro).toBeInstanceOf(InstitutionCodeUnavailableError)
    expect(erro?.message).toBe(
      'As inscrições pelo código da Clínica Girassol estão pausadas. Fale com Clínica Girassol para saber quando voltam.',
    )
    expect(await falha(service.create(novo({ code: 'NAO-EXISTE' }), FAMILIA))).toBeInstanceOf(
      InstitutionCodeNotFoundError,
    )
  })

  test('versão da autorização diferente → AUTHORIZATION_CHANGED; sem "sou responsável" → 400', async () => {
    const { service } = await montar()
    expect(
      await falha(service.create(novo({ authorizationVersion: 'inscricao-velha' }), FAMILIA)),
    ).toBeInstanceOf(AuthorizationChangedError)
    const erro = await falha(service.create(novo({ responsible: false }), FAMILIA))
    expect(erro).toBeInstanceOf(EnrollmentInvalidError)
    expect(erro?.message).toBe('Confirme que você é responsável pela criança.')
  })

  test('ano escolar: obrigatório e válido na escola; recusado fora dela', async () => {
    const { service } = await montar()
    for (const grade of [undefined, null, 'ef10']) {
      const erro = await falha(service.create(novo({ code: 'AURORA-2026', grade }), FAMILIA))
      expect(erro?.message).toBe('Escolha o ano escolar.')
    }
    const escola = await service.create(novo({ code: 'AURORA-2026', grade: 'ef4' }), FAMILIA)
    expect(escola.enrollment).toMatchObject({ grade: 'ef4', institutionKind: 'escola' })
    expect(
      escola.enrollment.authorization.text.startsWith('A Escola Aurora vê o posto de Theo Lima'),
    ).toBe(true)
    expect(await falha(service.create(novo({ grade: 'ef4' }), FAMILIA))).toBeInstanceOf(
      EnrollmentInvalidError,
    )
  })

  test('profissional só da lista desta instituição; na escola o campo é recusado', async () => {
    const { service, aceito, clinica, escola, invitations } = await montar()
    const daEscola = await aceito(escola, 'profissional', BRUNO, 'Bruno Alves')
    const coordenacao = await aceito(clinica, 'coordenacao', BRUNO, 'Bruno Alves')
    const camila = await aceito(clinica, 'profissional', CAMILA, 'Camila Souza')
    const repo = invitations.tenant(clinica)
    await repo.markEnded(camila, new Date())
    for (const ref of [daEscola, coordenacao, camila, 'nao-e-uuid', ACTOR]) {
      const erro = await falha(service.create(novo({ professionalRef: ref }), FAMILIA))
      expect(erro?.message).toBe('Escolha quem atende a criança na lista.')
    }
    const naEscola = await falha(
      service.create(
        novo({ code: 'AURORA-2026', grade: 'ef4', professionalRef: daEscola }),
        FAMILIA,
      ),
    )
    expect(naEscola).toBeInstanceOf(EnrollmentInvalidError)
  })

  test('criança da conta: o dono é conferido no auth e o nome vem do auth, nunca do navegador', async () => {
    const { service, gateway, store } = await montar()
    const maya = gateway.addProfile(FAMILIA.userId, 'Maya Lima')
    const daOutra = gateway.addProfile(OUTRA.userId, 'Rui Souza')
    const arquivada = gateway.addProfile(FAMILIA.userId, 'Ana Lima', true)
    const { enrollment } = await service.create(novo({ child: { profileId: maya } }), FAMILIA)
    expect(enrollment.child).toEqual({ profileId: maya, name: 'Maya Lima' })
    expect(enrollment.authorization.text).toContain('o posto de Maya Lima')
    expect(store.rows[0]).toMatchObject({ childRef: `profile:${maya}`, childBirthDate: null })
    expect(gateway.ownershipChecks.at(-1)).toEqual({ accountId: FAMILIA.userId, profileId: maya })
    for (const profileId of [daOutra, arquivada, 'nao-e-uuid']) {
      const erro = await falha(service.create(novo({ child: { profileId } }), FAMILIA))
      expect(erro?.message).toBe('Escolha uma das crianças da sua conta.')
    }
    gateway.down = true
    expect(
      await falha(service.create(novo({ child: { profileId: maya } }), FAMILIA)),
    ).toBeInstanceOf(UpstreamUnavailableError)
  })

  test('criança nova: nome e nascimento pelas réguas do core', async () => {
    const { service } = await montar()
    const nome = await falha(
      service.create(novo({ child: { name: 'Lu', birthDate: '2017-04-10' } }), FAMILIA),
    )
    expect(nome?.message).toBe('Escreva como a criança é chamada, com 3 a 60 caracteres.')
    for (const [birthDate, message] of [
      ['2027-01-01', 'A data de nascimento não pode ser depois de hoje.'],
      ['2000-01-01', 'A inscrição é para crianças e adolescentes com menos de 18 anos.'],
      ['01/04/2017', 'Confira a data de nascimento.'],
    ] as const) {
      const erro = await falha(
        service.create(novo({ child: { name: 'Theo Lima', birthDate } }), FAMILIA),
      )
      expect(erro?.message).toBe(message)
    }
  })
})

describe('ler e listar', () => {
  test('a inscrição de outra conta não existe', async () => {
    const { service } = await montar()
    const { enrollment } = await service.create(novo(), FAMILIA)
    expect((await service.get(enrollment.id, FAMILIA)).id).toBe(enrollment.id)
    expect(await falha(service.get(enrollment.id, OUTRA))).toBeInstanceOf(EnrollmentNotFoundError)
    expect(await falha(service.get('nao-e-uuid', FAMILIA))).toBeInstanceOf(EnrollmentNotFoundError)
    expect(await service.list(OUTRA)).toEqual([])
  })

  test('a lista da conta vem das mais novas para as mais antigas', async () => {
    const { service } = await montar()
    const a = await service.create(novo(), FAMILIA)
    const b = await service.create(novo({ code: 'AURORA-2026', grade: 'ef5' }), FAMILIA)
    expect((await service.list(FAMILIA)).map((e) => e.id)).toEqual([
      b.enrollment.id,
      a.enrollment.id,
    ])
  })
})

describe('conferir antes de cobrar (o funil)', () => {
  test('pagável, e cada motivo quando não é', async () => {
    const { service, staff, clinica } = await montar()
    const { enrollment } = await service.create(novo(), FAMILIA)
    expect(await service.check({ enrollmentId: enrollment.id, accountId: FAMILIA.userId })).toEqual(
      {
        enrollment: {
          id: enrollment.id,
          status: 'aguardando_pagamento',
          institutionKind: 'clinica',
        },
        payable: true,
        reason: null,
      },
    )
    await staff.updateInstitution(clinica, { status: 'pausada' })
    expect(
      (await service.check({ enrollmentId: enrollment.id, accountId: FAMILIA.userId })).reason,
    ).toBe('instituicao-indisponivel')
    await staff.updateInstitution(clinica, { status: 'em_uso', contractModes: ['vagas'] })
    expect(
      (await service.check({ enrollmentId: enrollment.id, accountId: FAMILIA.userId })).reason,
    ).toBe('sem-plano-pelo-codigo')
    await staff.updateInstitution(clinica, { contractModes: ['codigo'] })
    const code = staff.codes.get('GIRASSOL-CRIAR')
    if (!code) throw new Error('seed')
    staff.codes.set('GIRASSOL-CRIAR', { ...code, status: 'disabled' })
    const desativado = await service.check({
      enrollmentId: enrollment.id,
      accountId: FAMILIA.userId,
    })
    expect(desativado).toMatchObject({ payable: false, reason: 'codigo-desativado' })
    expect(
      await falha(service.check({ enrollmentId: enrollment.id, accountId: OUTRA.userId })),
    ).toBeInstanceOf(EnrollmentNotFoundError)
  })
})

describe('confirmar depois do plano', () => {
  test('pagamento: cria o perfil (requestId = inscrição), grava o vínculo aluno e marca confirmada', async () => {
    const { service, gateway, store } = await montar()
    const { enrollment } = await service.create(novo(), FAMILIA)
    const out = await service.confirm(pagamento(enrollment.id))
    expect(out.outcome).toBe('confirmada')
    expect(gateway.profileRequests).toEqual([
      {
        requestId: enrollment.id,
        accountId: FAMILIA.userId,
        name: 'Theo Lima',
        birthDate: '2017-04-10',
      },
    ])
    const profileId = out.enrollment?.child.profileId
    expect(gateway.studentSaves).toEqual([
      {
        profileId: profileId ?? '',
        institutionId: store.rows[0]?.institutionId ?? '',
        institutionKind: 'clinica',
        grade: null,
      },
    ])
    expect(store.rows[0]).toMatchObject({
      status: 'confirmada',
      childBirthDate: null,
      childRef: `profile:${profileId}`,
    })
    expect(store.plans).toEqual([
      {
        enrollmentId: enrollment.id,
        institutionId: store.rows[0]?.institutionId ?? '',
        accountId: FAMILIA.userId,
        source: 'pagamento',
        sku: 'plano-familia-codigo',
        offerSlug: 'plano-familia-codigo-6-meses',
        leadId: LEAD,
      },
    ])
    // A view da família não traz nada do plano.
    expect(JSON.stringify(out.enrollment)).not.toContain(LEAD)
    // Repetir: ja_confirmada, sem perfil nem plano novo.
    const repetido = await service.confirm(pagamento(enrollment.id))
    expect(repetido.outcome).toBe('ja_confirmada')
    expect(new Set(gateway.profileRequests.map((r) => r.requestId)).size).toBe(1)
    expect(store.plans).toHaveLength(1)
  })

  test('escola: o ano escolar vai ao vínculo', async () => {
    const { service, gateway } = await montar()
    const { enrollment } = await service.create(
      novo({ code: 'AURORA-2026', grade: 'ef6' }),
      FAMILIA,
    )
    await service.confirm(pagamento(enrollment.id))
    expect(gateway.studentSaves.at(-1)).toMatchObject({ institutionKind: 'escola', grade: 'ef6' })
  })

  test('criança da conta: sem perfil novo; o vínculo é do perfil escolhido', async () => {
    const { service, gateway } = await montar()
    const maya = gateway.addProfile(FAMILIA.userId, 'Maya Lima')
    const { enrollment } = await service.create(novo({ child: { profileId: maya } }), FAMILIA)
    const out = await service.confirm(existente(enrollment.id))
    expect(out).toMatchObject({ outcome: 'confirmada', enrollment: { child: { profileId: maya } } })
    expect(gateway.profileRequests).toEqual([])
  })

  test('teto do plano: aguardando_crianca, nascimento apagado, plano gravado; a família escolhe', async () => {
    const { service, gateway, store } = await montar()
    const maya = gateway.addProfile(FAMILIA.userId, 'Maya Lima')
    gateway.addProfile(FAMILIA.userId, 'Bia Lima')
    gateway.profileLimit = 2
    const { enrollment } = await service.create(novo(), FAMILIA)
    const out = await service.confirm(pagamento(enrollment.id))
    expect(out.outcome).toBe('aguardando_crianca')
    expect(store.rows[0]).toMatchObject({ childBirthDate: null, profileId: null })
    expect(store.rows[0]?.confirmedAt).not.toBeNull()
    expect(store.plans.map((p) => p.source)).toEqual(['pagamento'])
    // Repetir devolve como está.
    expect((await service.confirm(pagamento(enrollment.id))).outcome).toBe('aguardando_crianca')
    const escolhida = await chooseAuthorized(service, enrollment.id, { profileId: maya }, FAMILIA)
    expect(escolhida).toMatchObject({
      status: 'confirmada',
      child: { profileId: maya, name: 'Maya Lima' },
    })
    // Repetir a escolha responde igual.
    expect(
      (await chooseAuthorized(service, enrollment.id, { profileId: maya }, FAMILIA)).status,
    ).toBe('confirmada')
  })

  test('recusa definitiva do auth (código conhecido) espera a criança; 5xx não muda nada', async () => {
    for (const [status, code] of [
      [400, 'VALIDATION_ERROR'],
      [400, 'PROFILE_AGE_RESTRICTED'],
      [403, 'USER_NOT_ACTIVE'],
      [404, 'USER_NOT_FOUND'],
      [409, 'PROFILE_CREATION_CONFLICT'],
    ] as const) {
      const { service, gateway } = await montar()
      const { enrollment } = await service.create(novo(), FAMILIA)
      gateway.createProfileStatus = status
      gateway.createProfileCode = code
      expect((await service.confirm(pagamento(enrollment.id))).outcome).toBe('aguardando_crianca')
    }
    const { service, gateway, store } = await montar()
    const { enrollment } = await service.create(novo(), FAMILIA)
    gateway.createProfileStatus = 503
    expect(await falha(service.confirm(pagamento(enrollment.id)))).toBeInstanceOf(
      UpstreamUnavailableError,
    )
    expect(store.rows[0]?.status).toBe('aguardando_pagamento')
    expect(store.plans).toEqual([])
  })

  test('404 ou 403 SEM código do auth (a borda num deploy fora de ordem) → 502, nada muda', async () => {
    for (const [status, code] of [
      [404, null],
      [404, 'NOT_FOUND'],
      [403, 'CONSUMER_NOT_ALLOWED'],
      [403, 'HMAC_ROUTE_FORBIDDEN'],
      [400, 'PARSE_ERROR'],
    ] as const) {
      const perfil = await montar()
      const a = await perfil.service.create(novo(), FAMILIA)
      perfil.gateway.createProfileStatus = status
      perfil.gateway.createProfileCode = code
      expect(await falha(perfil.service.confirm(pagamento(a.enrollment.id)))).toBeInstanceOf(
        UpstreamUnavailableError,
      )
      expect(perfil.store.rows[0]?.status).toBe('aguardando_pagamento')
      expect(perfil.store.plans).toEqual([])
      // O mesmo no vínculo do aluno.
      const vinculo = await montar()
      const b = await vinculo.service.create(novo(), FAMILIA)
      vinculo.gateway.studentLinkStatus = status
      vinculo.gateway.studentLinkCode = code
      expect(await falha(vinculo.service.confirm(pagamento(b.enrollment.id)))).toBeInstanceOf(
        UpstreamUnavailableError,
      )
      expect(vinculo.store.rows[0]?.status).toBe('aguardando_pagamento')
    }
    // Com o código do auth, o vínculo recusado é definitivo (perfil arquivado no meio).
    const { service, gateway } = await montar()
    const { enrollment } = await service.create(novo(), FAMILIA)
    gateway.studentLinkStatus = 404
    gateway.studentLinkCode = 'PROFILE_NOT_FOUND'
    expect((await service.confirm(pagamento(enrollment.id))).outcome).toBe('aguardando_crianca')
  })

  test('auth fora no vínculo: 502 e nada muda; a próxima tentativa reaproveita o mesmo perfil', async () => {
    const { service, gateway, store } = await montar()
    const { enrollment } = await service.create(novo(), FAMILIA)
    gateway.studentLinkStatus = 502
    expect(await falha(service.confirm(pagamento(enrollment.id)))).toBeInstanceOf(
      UpstreamUnavailableError,
    )
    expect(store.rows[0]?.status).toBe('aguardando_pagamento')
    gateway.studentLinkStatus = null
    expect((await service.confirm(pagamento(enrollment.id))).outcome).toBe('confirmada')
    const criados = [...gateway.profiles.values()].filter((p) => p.accountId === FAMILIA.userId)
    expect(criados).toHaveLength(1)
  })

  test('duas confirmações ao mesmo tempo: um perfil, um vínculo, uma marca e a outra relê', async () => {
    const { service, gateway, store } = await montar()
    const { enrollment } = await service.create(novo(), FAMILIA)
    let segunda: Awaited<ReturnType<typeof service.confirm>> | null = null
    gateway.beforeStudentSave = async () => {
      gateway.beforeStudentSave = null
      segunda = await service.confirm(pagamento(enrollment.id))
    }
    const primeira = await service.confirm(pagamento(enrollment.id))
    expect(segunda).toMatchObject({ outcome: 'confirmada' })
    expect(['confirmada', 'ja_confirmada']).toContain(primeira.outcome)
    expect([...gateway.profiles.values()]).toHaveLength(1)
    expect([...gateway.links.values()].filter((l) => !l.ended)).toHaveLength(1)
    expect(store.plans).toHaveLength(1)
  })

  test('cancelada no meio: encerra o vínculo criado por este pedido e ignora', async () => {
    const { service, gateway, store } = await montar()
    const { enrollment } = await service.create(novo(), FAMILIA)
    gateway.beforeStudentSave = async () => {
      gateway.beforeStudentSave = null
      await service.end(enrollment.id, FAMILIA)
    }
    const out = await service.confirm(pagamento(enrollment.id))
    expect(out.outcome).toBe('ignorada')
    expect(store.rows[0]?.status).toBe('cancelada')
    expect(gateway.identityCommands.some((command) => command.state === 'ended')).toBe(true)
    expect([...gateway.links.values()].some((row) => row.active)).toBe(false)
    expect([...gateway.links.values()].every((l) => l.ended)).toBe(true)
    expect(store.plans).toEqual([])
  })

  test('inexistente, de outra conta, cancelada ou encerrada: ignorada', async () => {
    const { service } = await montar()
    const { enrollment } = await service.create(novo(), FAMILIA)
    expect(await service.confirm(pagamento('eeeeeeee-0000-4000-8000-999999999999'))).toEqual({
      outcome: 'ignorada',
      enrollment: null,
    })
    expect(await service.confirm(pagamento(enrollment.id, OUTRA.userId))).toEqual({
      outcome: 'ignorada',
      enrollment: null,
    })
    await service.end(enrollment.id, FAMILIA)
    expect((await service.confirm(pagamento(enrollment.id))).outcome).toBe('ignorada')
  })

  test('plano existente exige a instituição vendendo; o pagamento confirma com ela pausada', async () => {
    const { service, staff, clinica } = await montar()
    const a = await service.create(novo(), FAMILIA)
    const b = await service.create(
      novo({ child: { name: 'Lia Lima', birthDate: '2015-03-03' } }),
      FAMILIA,
    )
    await staff.updateInstitution(clinica, { status: 'pausada' })
    expect(await falha(service.confirm(existente(a.enrollment.id)))).toBeInstanceOf(
      InstitutionCodeUnavailableError,
    )
    expect((await service.confirm(pagamento(b.enrollment.id))).outcome).toBe('confirmada')
  })

  test('um pagamento conta para uma inscrição só; as outras do mesmo checkout ficam plano-existente', async () => {
    const { service, store } = await montar()
    const a = await service.create(novo(), FAMILIA)
    const b = await service.create(novo({ code: 'AURORA-2026', grade: 'ef4' }), FAMILIA)
    await service.confirm(pagamento(a.enrollment.id))
    await service.confirm(pagamento(b.enrollment.id))
    expect(store.plans.map((p) => [p.enrollmentId, p.source])).toEqual([
      [a.enrollment.id, 'pagamento'],
      [b.enrollment.id, 'plano-existente'],
    ])
  })

  test('o pagamento vence o "inscrever sem pagar" na mesma inscrição', async () => {
    const { service, store } = await montar()
    const { enrollment } = await service.create(novo(), FAMILIA)
    await service.confirm(existente(enrollment.id, 'plano-familia-codigo'))
    expect(store.plans[0]?.source).toBe('plano-existente')
    expect((await service.confirm(pagamento(enrollment.id, FAMILIA.userId, LEAD_2))).outcome).toBe(
      'ja_confirmada',
    )
    expect(store.plans).toEqual([
      expect.objectContaining({ source: 'pagamento', leadId: LEAD_2, sku: 'plano-familia-codigo' }),
    ])
  })

  test('corpo fora do contrato → VALIDATION_ERROR', async () => {
    const { service } = await montar()
    const { enrollment } = await service.create(novo(), FAMILIA)
    for (const bad of [
      { ...pagamento(enrollment.id), planSource: 'presente' },
      { ...pagamento(enrollment.id), planSku: 'perfil-extra' },
      { ...pagamento(enrollment.id), leadId: null },
      { ...pagamento(enrollment.id), leadId: 'lead' },
      { ...pagamento(enrollment.id), enrollmentId: 'x' },
    ])
      expect(await falha(service.confirm(bad))).toBeInstanceOf(EnrollmentRequestError)
  })
})

describe('escolher a criança e encerrar', () => {
  test('escolher só em aguardando_crianca; criança de outra conta ou já inscrita é recusada', async () => {
    const { service, gateway } = await montar()
    const maya = gateway.addProfile(FAMILIA.userId, 'Maya Lima')
    const daOutra = gateway.addProfile(OUTRA.userId, 'Rui')
    const pendente = await service.create(novo(), FAMILIA)
    expect(
      await falha(chooseAuthorized(service, pendente.enrollment.id, { profileId: maya }, FAMILIA)),
    ).toBeInstanceOf(EnrollmentUnavailableError)
    // Maya já tem inscrição aberta aqui pelo perfil.
    await service.create(novo({ child: { profileId: maya } }), FAMILIA)
    gateway.createProfileStatus = 409
    gateway.createProfileCode = 'PROFILE_LIMIT_REACHED'
    await service.confirm(pagamento(pendente.enrollment.id))
    const ja = await falha(
      chooseAuthorized(service, pendente.enrollment.id, { profileId: maya }, FAMILIA),
    )
    expect(ja).toBeInstanceOf(ChildAlreadyEnrolledError)
    const outra = await falha(
      chooseAuthorized(service, pendente.enrollment.id, { profileId: daOutra }, FAMILIA),
    )
    expect(outra?.message).toBe('Escolha uma das crianças da sua conta.')
    expect(
      await falha(chooseAuthorized(service, pendente.enrollment.id, { profileId: maya }, OUTRA)),
    ).toBeInstanceOf(EnrollmentNotFoundError)
  })

  test('pendente → cancelada (o nascimento sai); repetir é idempotente', async () => {
    const { service, store, gateway } = await montar()
    const { enrollment } = await service.create(novo(), FAMILIA)
    const cancelada = await service.end(enrollment.id, FAMILIA)
    expect(cancelada).toMatchObject({ status: 'cancelada', endedAt: '2026-12-01T15:00:00.000Z' })
    expect(store.rows[0]).toMatchObject({ childBirthDate: null, endedBy: 'familia' })
    expect((await service.end(enrollment.id, FAMILIA)).status).toBe('cancelada')
    expect(gateway.ends).toEqual([])
    // Depois de cancelar, dá para se inscrever de novo.
    expect((await service.create(novo(), FAMILIA)).created).toBe(true)
  })

  test('confirmada → retirada persistida e entrega retomável; o plano não muda', async () => {
    const { service, gateway, store } = await montar()
    const { enrollment } = await service.create(novo(), FAMILIA)
    await service.confirm(pagamento(enrollment.id))
    const linkId = store.rows[0]?.authLinkId
    gateway.down = true
    expect(await falha(service.end(enrollment.id, FAMILIA))).toBeInstanceOf(
      UpstreamUnavailableError,
    )
    expect(store.rows[0]?.status).toBe('encerrada')
    gateway.down = false
    const encerrada = await service.end(enrollment.id, FAMILIA)
    expect(encerrada.status).toBe('encerrada')
    expect(gateway.ends.at(-1)).toBe(linkId ?? '')
    expect(store.plans).toHaveLength(1)
    expect((await service.end(enrollment.id, FAMILIA)).status).toBe('encerrada')
    expect(await falha(service.end(enrollment.id, OUTRA))).toBeInstanceOf(EnrollmentNotFoundError)
  })
})

describe('acertos da revisão do lote 14', () => {
  test('reenviar a pendente por OUTRO código da mesma instituição troca o código gravado', async () => {
    const { service, staff, store, clinica } = await montar()
    await staff.createCode(clinica, 'GIRASSOL-DOIS', ACTOR)
    const { enrollment } = await service.create(novo(), FAMILIA)
    // O código A é desativado com a inscrição esperando o pagamento.
    const codigoA = staff.codes.get('GIRASSOL-CRIAR')
    if (!codigoA) throw new Error('seed')
    staff.codes.set('GIRASSOL-CRIAR', { ...codigoA, status: 'disabled' })
    expect(
      (await service.check({ enrollmentId: enrollment.id, accountId: FAMILIA.userId })).reason,
    ).toBe('codigo-desativado')
    // A família refaz pelo código B: a mesma inscrição passa a apontar para B e volta a ser pagável.
    const reenvio = await service.create(novo({ code: 'GIRASSOL-DOIS' }), FAMILIA)
    expect(reenvio.created).toBe(false)
    expect(reenvio.enrollment).toMatchObject({
      id: enrollment.id,
      code: 'GIRASSOL-DOIS',
      payable: true,
    })
    expect(store.rows).toHaveLength(1)
    expect(store.rows[0]?.codeId).toBe(staff.codes.get('GIRASSOL-DOIS')?.id ?? '')
    expect(
      await service.check({ enrollmentId: enrollment.id, accountId: FAMILIA.userId }),
    ).toMatchObject({ payable: true, reason: null })
  })

  test('reenviar com o perfil renomeado no auth grava o nome novo, o mesmo do texto', async () => {
    const { service, gateway, store } = await montar()
    const maya = gateway.addProfile(FAMILIA.userId, 'Maya Lima')
    await service.create(novo({ child: { profileId: maya } }), FAMILIA)
    const perfil = gateway.profiles.get(maya)
    if (!perfil) throw new Error('seed')
    perfil.name = 'Maya Souza'
    const reenvio = await service.create(novo({ child: { profileId: maya } }), FAMILIA)
    expect(reenvio.created).toBe(false)
    expect(reenvio.enrollment.child.name).toBe('Maya Souza')
    expect(reenvio.enrollment.authorization.text).toContain('o posto de Maya Souza')
    expect(store.rows[0]?.childName).toBe('Maya Souza')
  })

  test('escolher a criança: vínculo recusado pela borda (sem código do auth) → 502; com o código → 400', async () => {
    const { service, gateway, store } = await montar()
    const maya = gateway.addProfile(FAMILIA.userId, 'Maya Lima')
    const { enrollment } = await service.create(novo(), FAMILIA)
    gateway.createProfileStatus = 409
    gateway.createProfileCode = 'PROFILE_LIMIT_REACHED'
    expect((await service.confirm(pagamento(enrollment.id))).outcome).toBe('aguardando_crianca')
    for (const [status, code] of [
      [404, null],
      [403, 'CONSUMER_NOT_ALLOWED'],
    ] as const) {
      gateway.studentLinkStatus = status
      gateway.studentLinkCode = code
      expect(
        await falha(chooseAuthorized(service, enrollment.id, { profileId: maya }, FAMILIA)),
      ).toBeInstanceOf(UpstreamUnavailableError)
      expect(store.rows[0]?.status).toBe('aguardando_crianca')
    }
    gateway.studentLinkStatus = 404
    gateway.studentLinkCode = 'PROFILE_NOT_FOUND'
    const recusa = await falha(
      chooseAuthorized(service, enrollment.id, { profileId: maya }, FAMILIA),
    )
    expect(recusa).toBeInstanceOf(EnrollmentInvalidError)
    gateway.studentLinkStatus = null
    expect(
      (await chooseAuthorized(service, enrollment.id, { profileId: maya }, FAMILIA)).status,
    ).toBe('confirmada')
  })
})
