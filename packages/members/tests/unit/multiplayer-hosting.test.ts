import { describe, expect, test } from 'bun:test'
import {
  HOSTING_DECISIONS_PATH,
  HOSTING_DECISIONS_TOKEN_HEADER,
} from '@sistemazero/core/multiplayer/hosting-decision'
import { DEFAULT_PARENT_CONTROLS } from '@sistemazero/core/parent-controls'
import { Elysia } from 'elysia'
import type { FreeStudioActor } from '../../src/application/studio/free-studio-access.service'
import {
  CHILD_PROOF_TTL_MS,
  CHILD_RECHECK_INTERVAL_MS,
  CONFIRM_DENIAL_MS,
  HOSTING_RECHECK_INTERVAL_MS,
  MultiplayerHostingService,
} from '../../src/application/studio/multiplayer-hosting.service'
import { AccessDeniedError } from '../../src/domain/entitlement/entitlement.errors'
import { resolveStudioFreeActor } from '../../src/interfaces/http/auth'
import { buildErrorResponse } from '../../src/interfaces/http/error-handler'
import { multiplayerHostingRoutes } from '../../src/interfaces/http/routes/multiplayer-hosting.routes'
import { silentLogger } from '../fakes/in-memory'

const ACCOUNT = '22222222-2222-4222-a222-222222222222'
const PROFILE = '33333333-3333-4333-a333-333333333333'
const OTHER = '44444444-4444-4444-a444-444444444444'
const TOKEN = 't'.repeat(40)
const SESSION = '55555555-5555-4555-a555-555555555555'
const studySession = { kind: 'study', sessionId: SESSION, accountId: ACCOUNT } as const
const regularSession = { kind: 'regular', sessionId: SESSION, accountId: ACCOUNT } as const
const kidsAuthor = { accountId: ACCOUNT, profileId: PROFILE, audience: 'kids' } as const
const studentEdge = {
  'x-auth-user-id': PROFILE,
  'x-auth-account-id': ACCOUNT,
  'x-auth-user-role': 'customer',
  'x-auth-user-status': 'active',
  'x-auth-kids-context': 'student',
}

const NOW = new Date('2027-01-10T00:00:00.000Z')

/** As chaves dos pais e o limite do dia da criança (por padrão: as duas chaves ligadas). */
const family = {
  controls: { ...DEFAULT_PARENT_CONTROLS, multiplayerHost: true, multiplayerParticipate: true },
  blocked: false,
  remainingSeconds: null as number | null,
  reads: 0,
}

/** O que o Auth responde sobre a sessão guardada pela sala (5.5). */
const auth = {
  /** As respostas do Auth, em ordem; sem mais nenhuma, repete `holds`. */
  answers: [] as boolean[],
  holds: true,
  down: false,
  asked: [] as {
    kind: 'regular' | 'study' | 'guest' | 'standing'
    input: Record<string, string>
  }[],
  slept: [] as number[],
}
const answer = () => auth.answers.shift() ?? auth.holds

/** O direito do editor: o fim da cobertura e os blocos conquistados (`null`: prévia da equipe). */
type EditorOutcome = { coverageEnd: Date | null; blocks?: readonly string[] | null }

function setup(
  outcome: EditorOutcome | Error = { coverageEnd: null },
  activeTeam?: (accountId: string) => Promise<boolean>,
): {
  service: MultiplayerHostingService
  calls: { actor: FreeStudioActor; language: string }[]
} {
  family.controls = {
    ...DEFAULT_PARENT_CONTROLS,
    multiplayerHost: true,
    multiplayerParticipate: true,
  }
  family.blocked = false
  family.remainingSeconds = null
  family.reads = 0
  auth.answers = []
  auth.holds = true
  auth.down = false
  auth.asked = []
  auth.slept = []
  const calls: { actor: FreeStudioActor; language: string }[] = []
  const service = new MultiplayerHostingService({
    ...(activeTeam ? { activeTeam } : {}),
    parentControls: {
      async forChild(profileId) {
        expect(profileId).toBe(PROFILE)
        family.reads++
        return family.controls
      },
    },
    usage: {
      async today(actor) {
        expect(actor).toEqual({ userId: PROFILE, accountId: ACCOUNT, counted: true })
        return { blocked: family.blocked, remainingSeconds: family.remainingSeconds }
      },
    },
    freeStudio: {
      async executeWithWindow(actor, purpose, language) {
        expect(purpose).toBe('creation')
        calls.push({ actor, language: language ?? 'javascript' })
        if (outcome instanceof Error) throw outcome
        return {
          access: {
            pro: false,
            modes: ['blocks'],
            blocks: outcome.blocks === undefined ? [] : outcome.blocks,
          },
          coverageEnd: outcome.coverageEnd,
        }
      },
    },
    clock: () => NOW,
    resolveEdgeActor: resolveStudioFreeActor,
    sessions: {
      async regular(input) {
        auth.asked.push({ kind: 'regular', input })
        if (auth.down) throw new Error('Auth fora do ar')
        return answer()
      },
      async study(input) {
        auth.asked.push({ kind: 'study', input })
        if (auth.down) throw new Error('Auth fora do ar')
        return answer()
      },
      async guest(input) {
        auth.asked.push({ kind: 'guest', input })
        if (auth.down) throw new Error('Auth fora do ar')
        return answer()
      },
    },
    async standing(input) {
      auth.asked.push({ kind: 'standing', input })
      if (auth.down) throw new Error('Auth fora do ar')
      return answer()
    },
    async sleep(ms) {
      auth.slept.push(ms)
    },
  })
  return { service, calls }
}

const ask = (overrides: Record<string, unknown> = {}) => ({
  purpose: 'host',
  author: kidsAuthor,
  language: 'javascript',
  edge: studentEdge,
  ...overrides,
})

describe('quem pode hospedar, pela regra do editor', () => {
  test('sem direito no editor, a sala não abre (e o motivo exato fica com o editor)', async () => {
    const { service } = setup(new AccessDeniedError('Sua faixa ainda não libera o Estúdio.'))
    expect(await service.decide(ask())).toEqual({ allowed: false, reason: 'editor_rights' })
  })

  test('sessão de suporte, computador e Escola nunca chegam à regra', async () => {
    const { service, calls } = setup()
    for (const extra of [
      { 'x-auth-impersonator-id': OTHER },
      { 'x-auth-impersonation-mode': 'read' },
      { 'x-auth-desktop-device-id': OTHER },
    ])
      expect(await service.decide(ask({ edge: { ...studentEdge, ...extra } }))).toEqual({
        allowed: false,
        reason: 'session',
      })
    expect(
      await service.decide(ask({ edge: { ...studentEdge, 'x-auth-kids-institution-id': OTHER } })),
    ).toEqual({ allowed: false, reason: 'school' })
    expect(await service.decide(ask({ edge: { ...studentEdge, 'x-auth-app': 'escola' } }))).toEqual(
      { allowed: false, reason: 'school' },
    )
    expect(calls).toEqual([])
  })

  test('só o próprio autor abre a sala do projeto dele', async () => {
    const { service, calls } = setup()
    // Outro perfil da mesma conta, a conta do responsável e uma conta inativa: recusados.
    expect(
      await service.decide(ask({ edge: { ...studentEdge, 'x-auth-user-id': OTHER } })),
    ).toEqual({ allowed: false, reason: 'session' })
    expect(
      await service.decide(
        ask({
          edge: {
            'x-auth-user-id': ACCOUNT,
            'x-auth-user-role': 'customer',
            'x-auth-user-status': 'active',
          },
        }),
      ),
    ).toEqual({ allowed: false, reason: 'session' })
    expect(
      await service.decide(ask({ edge: { ...studentEdge, 'x-auth-user-status': 'disabled' } })),
    ).toEqual({ allowed: false, reason: 'session' })
    // Adulto cujo perfil autor não é a própria conta: origem inconsistente.
    expect(
      await service.decide(
        ask({ author: { accountId: ACCOUNT, profileId: PROFILE, audience: 'adult' }, edge: null }),
      ),
    ).toEqual({ allowed: false, reason: 'session' })
    expect(calls).toEqual([])
  })

  test('com direito, a criança recebe o fim da prova (o menor) e a reconferência em 5 min', async () => {
    const end = new Date('2027-03-01T00:00:00.000Z')
    const { service, calls } = setup({ coverageEnd: end })
    expect(await service.decide(ask({ language: 'python' }))).toEqual({
      allowed: true,
      accessEnd: new Date(NOW.getTime() + CHILD_PROOF_TTL_MS).toISOString(),
      recheckAt: new Date(NOW.getTime() + CHILD_RECHECK_INTERVAL_MS).toISOString(),
      policyVersion: 2,
      rightsEpoch: 0,
    })
    expect(calls).toEqual([
      {
        actor: {
          userId: PROFILE,
          accountId: ACCOUNT,
          audience: 'kids',
          privileged: false,
          readOnly: false,
        },
        language: 'python',
      },
    ])
  })

  test('a reconferência da sala comum pergunta pela condição do autor e nunca vale como prévia', async () => {
    const { service, calls } = setup({ coverageEnd: null })
    // Licença sem fim: na criança o direito ainda acaba na prova (o Members fora fecha a sala).
    expect(await service.decide(ask({ edge: null }))).toEqual({
      allowed: true,
      accessEnd: new Date(NOW.getTime() + CHILD_PROOF_TTL_MS).toISOString(),
      recheckAt: new Date(NOW.getTime() + CHILD_RECHECK_INTERVAL_MS).toISOString(),
      policyVersion: 2,
      rightsEpoch: 0,
    })
    expect(calls[0]?.actor).toEqual({
      audience: 'kids',
      userId: PROFILE,
      accountId: ACCOUNT,
      privileged: false,
      readOnly: false,
    })
    // A conta e o perfil da criança autora, sem sessão (sair da conta não fecha a sala dos outros).
    expect(auth.asked).toEqual([{ kind: 'standing', input: kidsAuthor }])
  })

  test('5.5: conta suspensa ou excluída, perfil arquivado ou guarda retirada fecham a sala', async () => {
    const { service, calls } = setup({ coverageEnd: null })
    auth.holds = false
    // A sessão que vier junto não muda nada: a sala não depende dela.
    expect(await service.decide(ask({ edge: null, session: studySession }))).toEqual({
      allowed: false,
      reason: 'session',
    })
    // Uma negação só é perguntada de novo antes de valer.
    expect(auth.asked.map((item) => item.kind)).toEqual(['standing', 'standing'])
    expect(auth.slept).toEqual([CONFIRM_DENIAL_MS])
    expect(calls).toEqual([])
    expect(family.reads).toBe(0)
  })

  test('5.5: uma negação isolada (a renovação da sessão) não fecha nada', async () => {
    const { service } = setup({ coverageEnd: null })
    auth.answers = [false, true]
    expect(await service.decide(ask({ edge: null }))).toMatchObject({ allowed: true })
    auth.answers = [false, true]
    expect(
      await service.decide({
        purpose: 'participate',
        participant: kidsAuthor,
        edge: null,
        session: studySession,
      }),
    ).toMatchObject({ allowed: true })
    expect(auth.slept).toEqual([CONFIRM_DENIAL_MS, CONFIRM_DENIAL_MS])
  })

  test('5.5: o lugar vale pela sessão de quem o ocupa, pela conta dona dela', async () => {
    const { service } = setup({ coverageEnd: null })
    const participate = (participant: typeof kidsAuthor | typeof adult, session: unknown) =>
      service.decide({ purpose: 'participate', participant, edge: null, session })
    const adult = { accountId: ACCOUNT, profileId: ACCOUNT, audience: 'adult' } as const
    // Criança com dois responsáveis: entrou pelo aparelho do outro; a prova vai pela conta dele.
    const coGuardian = { ...studySession, accountId: OTHER }
    expect(await participate(kidsAuthor, coGuardian)).toMatchObject({ allowed: true })
    expect(auth.asked).toEqual([
      { kind: 'study', input: { accountId: OTHER, profileId: PROFILE, sessionId: SESSION } },
    ])
    expect(await participate(adult, regularSession)).toMatchObject({
      allowed: true,
      // O adulto participante agora também reconfere: a conta e a sessão podem cair.
      recheckAt: new Date(NOW.getTime() + HOSTING_RECHECK_INTERVAL_MS).toISOString(),
    })
    expect(auth.asked.at(-1)).toEqual({
      kind: 'regular',
      input: { accountId: ACCOUNT, sessionId: SESSION },
    })
    auth.asked = []
    // Lugar sem sessão, sessão de outro tipo ou, no adulto, de outra conta: nega sem perguntar.
    for (const [who, session] of [
      [kidsAuthor, null],
      [kidsAuthor, regularSession],
      [adult, studySession],
      [adult, { ...regularSession, accountId: OTHER }],
    ] as const)
      expect(await participate(who, session)).toEqual({ allowed: false, reason: 'session' })
    expect(auth.asked).toEqual([])
    // Saiu da conta, conta suspensa ou guarda retirada: o Auth não reconhece mais a sessão.
    auth.holds = false
    expect(await participate(kidsAuthor, studySession)).toEqual({
      allowed: false,
      reason: 'session',
    })
    // Multiplayer anterior à 5.5, durante a mesma onda: sem o campo, segue como antes.
    auth.asked = []
    expect(
      await service.decide({ purpose: 'participate', participant: kidsAuthor, edge: null }),
    ).toMatchObject({ allowed: true })
    expect(auth.asked).toEqual([])
    // Auth fora do ar não vira liberado nem negado: sobe, e a sala segue só até o prazo que tem.
    auth.down = true
    await expect(participate(kidsAuthor, studySession)).rejects.toThrow()
    await expect(service.decide(ask({ edge: null }))).rejects.toThrow()
  })

  test('na abertura, a sessão viva é a da borda: o campo da reconferência é ignorado', async () => {
    const { service } = setup({ coverageEnd: null })
    auth.holds = false
    expect(await service.decide(ask({ session: studySession }))).toMatchObject({ allowed: true })
    expect(auth.asked).toEqual([])
  })

  test('5.5e: o adulto só abre ou entra com a conta em condição no Auth (o token segue válido)', async () => {
    const adult = { accountId: ACCOUNT, profileId: ACCOUNT, audience: 'adult' } as const
    const adultEdge = {
      'x-auth-user-id': ACCOUNT,
      'x-auth-user-role': 'customer',
      'x-auth-user-status': 'active',
    }
    const host = () => ask({ author: adult, edge: adultEdge })
    const enter = () => ({ purpose: 'participate', participant: adult, edge: adultEdge })
    const { service, calls } = setup({ coverageEnd: null })
    expect(await service.decide(host())).toMatchObject({ allowed: true })
    expect(await service.decide(enter())).toMatchObject({ allowed: true })
    expect(auth.asked).toEqual([
      { kind: 'standing', input: adult },
      { kind: 'standing', input: adult },
    ])
    // As duas perguntas da abertura correm juntas (cabem no prazo de 3 s do Multiplayer).
    expect(calls).toHaveLength(1)
    // Conta suspensa ou em remoção: nem abre nem entra, mesmo com o direito do editor.
    auth.holds = false
    expect(await service.decide(host())).toEqual({ allowed: false, reason: 'session' })
    expect(await service.decide(enter())).toEqual({ allowed: false, reason: 'session' })
    // A prévia da equipe num projeto infantil da própria conta não passa pela conferência da
    // sessão de estudo na borda: pergunta pela conta adulta de quem a abre.
    auth.asked = []
    const staff = {
      'x-auth-user-id': ACCOUNT,
      'x-auth-user-role': 'admin',
      'x-auth-user-status': 'active',
    }
    expect(
      await service.decide(
        ask({ author: { accountId: ACCOUNT, profileId: ACCOUNT, audience: 'kids' }, edge: staff }),
      ),
    ).toEqual({ allowed: false, reason: 'session' })
    expect(auth.asked).toEqual([{ kind: 'standing', input: adult }])
    // Auth fora do ar: sobe (indisponível no Multiplayer), nunca vira liberado.
    auth.down = true
    await expect(service.decide(enter())).rejects.toThrow('Auth fora do ar')
    // A criança não pergunta: a borda confere a sessão de estudo no Auth a cada pedido.
    auth.down = false
    auth.holds = true
    auth.asked = []
    expect(await service.decide(ask())).toMatchObject({ allowed: true })
    expect(auth.asked).toEqual([])
  })

  test('prévia da equipe de staging reconfirma papel e vínculo sem alterar a regra da criança', async () => {
    let role = true
    const checked: string[] = []
    const { service, calls } = setup(undefined, async (id) => {
      checked.push(id)
      return role
    })
    family.controls.multiplayerHost = false
    const start = ask({ edge: { ...studentEdge, 'x-auth-user-role': 'admin' } })
    const resume = ask({ edge: null, teamPreview: true })
    for (const input of [start, resume]) {
      expect(await service.decide(input)).toMatchObject({
        allowed: true,
        policyVersion: 3,
        accessEnd: new Date(NOW.getTime() + CHILD_PROOF_TTL_MS).toISOString(),
        recheckAt: new Date(NOW.getTime() + CHILD_RECHECK_INTERVAL_MS).toISOString(),
      })
    }
    expect(checked).toEqual([ACCOUNT, ACCOUNT])
    expect(calls.map((c) => c.actor.privileged)).toEqual([true, true])
    expect(auth.asked.map((c) => c.input)).toEqual([kidsAuthor, kidsAuthor])
    expect(family.reads).toBe(0)
    expect(await service.decide(ask({ edge: null }))).toEqual({
      allowed: false,
      reason: 'guardian',
    })
    expect(checked).toHaveLength(2)
    expect(calls.at(-1)?.actor.privileged).toBe(false)
    role = false
    for (const input of [start, resume])
      expect(await service.decide(input)).toEqual({ allowed: false, reason: 'session' })
    role = true
    auth.holds = false
    expect(await service.decide(resume)).toEqual({ allowed: false, reason: 'session' })
    auth.down = true
    await expect(service.decide(resume)).rejects.toThrow('Auth fora do ar')
    expect(calls).toHaveLength(3)
  })

  test('uma marca de prévia não vale na abertura, no lugar, com sessão ou sem prova configurada', async () => {
    const { service, calls } = setup(undefined, async () => true)
    const resume = ask({ edge: null, teamPreview: true })
    for (const input of [ask({ teamPreview: true }), { ...resume, session: studySession }]) {
      expect(await service.decide(input)).toEqual({ allowed: false, reason: 'session' })
    }
    await expect(
      service.decide({
        purpose: 'participate',
        participant: kidsAuthor,
        edge: null,
        teamPreview: true,
      }),
    ).rejects.toThrow()
    expect(calls).toHaveLength(0)
    expect(await setup().service.decide(resume)).toEqual({ allowed: false, reason: 'session' })
  })

  test('sem a regra de staging a prévia continua sem prazo nem reconferência periódica', async () => {
    const { service } = setup({ coverageEnd: null })
    const staff = {
      'x-auth-user-id': ACCOUNT,
      'x-auth-user-role': 'admin',
      'x-auth-user-status': 'active',
    }
    expect(
      await service.decide(
        ask({ author: { accountId: ACCOUNT, profileId: ACCOUNT, audience: 'kids' }, edge: staff }),
      ),
    ).toEqual({ allowed: true, accessEnd: null, recheckAt: null, policyVersion: 2, rightsEpoch: 0 })
  })

  test('falha que não é recusa (leitura indisponível) sobe: nunca vira liberado', async () => {
    const { service } = setup(new Error('banco fora'))
    await expect(service.decide(ask())).rejects.toThrow('banco fora')
  })
})

describe('extensão que a criança ainda vai ganhar (prova da staging de 25/12/2026)', () => {
  /** Um bloco do Jogo 2D e um do Multiplayer, do catálogo do Estúdio (a régua do editor). */
  const GAME_2D_BLOCK = 'sz_g2d_create_ship'
  const MULTIPLAYER_BLOCK = 'multiplayer_when_started'
  const multiplayerProject = ['game-2d', 'multiplayer']

  test('sem o Multiplayer conquistado, a criança não abre sala do projeto que o usa', async () => {
    const { service } = setup({ coverageEnd: null, blocks: [GAME_2D_BLOCK] })
    expect(await service.decide(ask({ extensions: multiplayerProject }))).toEqual({
      allowed: false,
      reason: 'extension_locked',
    })
    // Nada mais é perguntado: a recusa vem antes das chaves dos pais e do limite do dia.
    expect(family.reads).toBe(0)
  })

  test('com o Multiplayer conquistado nos cursos, abre como sempre', async () => {
    const { service } = setup({ coverageEnd: null, blocks: [GAME_2D_BLOCK, MULTIPLAYER_BLOCK] })
    expect(await service.decide(ask({ extensions: multiplayerProject }))).toMatchObject({
      allowed: true,
    })
  })

  test('projeto sem extensão a ganhar e pedido sem a lista (antes desta regra) seguem iguais', async () => {
    const { service } = setup({ coverageEnd: null, blocks: [GAME_2D_BLOCK] })
    expect(await service.decide(ask({ extensions: ['game-2d'] }))).toMatchObject({ allowed: true })
    expect(await service.decide(ask({ extensions: [] }))).toMatchObject({ allowed: true })
    expect(await service.decide(ask())).toMatchObject({ allowed: true })
  })

  test('a reconferência do prazo não muda (a regra vale na abertura)', async () => {
    const { service } = setup({ coverageEnd: null, blocks: [] })
    expect(await service.decide(ask({ edge: null, extensions: multiplayerProject }))).toMatchObject(
      { allowed: true },
    )
  })

  test('Python: a extensão vem dos cursos Python, como no editor', async () => {
    const { service } = setup({ coverageEnd: null, blocks: [GAME_2D_BLOCK, MULTIPLAYER_BLOCK] })
    // O bloco do Multiplayer dos cursos JavaScript não libera a extensão no projeto Python.
    expect(await service.decide(ask({ language: 'python', extensions: ['multiplayer'] }))).toEqual({
      allowed: false,
      reason: 'extension_locked',
    })
  })

  test('a prévia da equipe abre com o catálogo inteiro que o editor deu (`blocks: null`)', async () => {
    const { service } = setup({ coverageEnd: null, blocks: null })
    const staff = {
      'x-auth-user-id': ACCOUNT,
      'x-auth-user-role': 'admin',
      'x-auth-user-status': 'active',
    }
    expect(
      await service.decide(
        ask({
          author: { accountId: ACCOUNT, profileId: ACCOUNT, audience: 'kids' },
          edge: staff,
          extensions: multiplayerProject,
        }),
      ),
    ).toMatchObject({ allowed: true })
  })

  test('o perfil da equipe a quem o editor deu só a faixa não abre o que o editor recusa (29/12/2026)', async () => {
    // Sem a prévia no editor (fora da staging), o editor responde com as conquistas do perfil: a
    // sala decide igual, em vez de deduzir o catálogo inteiro do papel.
    const { service, calls } = setup({ coverageEnd: null, blocks: [GAME_2D_BLOCK] })
    const staffProfile = { ...studentEdge, 'x-auth-user-role': 'admin' }
    expect(
      await service.decide(ask({ edge: staffProfile, extensions: multiplayerProject })),
    ).toEqual({ allowed: false, reason: 'extension_locked' })
    expect(calls.at(-1)?.actor.privileged).toBe(true)
    expect(
      await service.decide(ask({ edge: staffProfile, extensions: ['game-2d'] })),
    ).toMatchObject({ allowed: true })
  })

  test('a conta adulta da equipe no Família segue como antes: o papel abre o catálogo da sala', async () => {
    const { service } = setup({ coverageEnd: null, blocks: [GAME_2D_BLOCK] })
    const adultStaff = {
      'x-auth-user-id': ACCOUNT,
      'x-auth-user-role': 'admin',
      'x-auth-user-status': 'active',
    }
    expect(
      await service.decide(
        ask({
          author: { accountId: ACCOUNT, profileId: ACCOUNT, audience: 'adult' },
          edge: adultStaff,
          extensions: multiplayerProject,
        }),
      ),
    ).toMatchObject({ allowed: true })
    // O adulto comum segue a regra do editor.
    expect(
      await service.decide(
        ask({
          author: { accountId: ACCOUNT, profileId: ACCOUNT, audience: 'adult' },
          edge: { ...adultStaff, 'x-auth-user-role': 'customer' },
          extensions: multiplayerProject,
        }),
      ),
    ).toEqual({ allowed: false, reason: 'extension_locked' })
  })
})

describe('chaves dos pais e limite do dia (5.2)', () => {
  test('a criança só hospeda com a chave "hospedar" ligada e antes do limite do dia', async () => {
    const { service } = setup()
    family.controls = { ...family.controls, multiplayerHost: false }
    expect(await service.decide(ask())).toEqual({ allowed: false, reason: 'guardian' })
    // Sem linha guardada vale o padrão: o Multiplayer começa desligado.
    family.controls = DEFAULT_PARENT_CONTROLS
    expect(await service.decide(ask())).toEqual({ allowed: false, reason: 'guardian' })
    family.controls = { ...DEFAULT_PARENT_CONTROLS, multiplayerHost: true }
    family.blocked = true
    expect(await service.decide(ask())).toEqual({ allowed: false, reason: 'daily_limit' })
    // A chave "participar" não abre sala.
    family.controls = { ...DEFAULT_PARENT_CONTROLS, multiplayerParticipate: true }
    family.blocked = false
    expect(await service.decide(ask())).toEqual({ allowed: false, reason: 'guardian' })
  })

  test('participar não pede licença: só identidade, a chave "participar" e o limite', async () => {
    const { service, calls } = setup(new AccessDeniedError('Sem Estúdio.'))
    const participate = (edge: unknown = studentEdge) => ({
      purpose: 'participate',
      participant: kidsAuthor,
      edge,
      // Na reconferência (`edge: null`), a sessão de estudo que a sala guardou.
      ...(edge === null ? { session: studySession } : {}),
    })
    expect(await service.decide(participate())).toEqual({
      allowed: true,
      accessEnd: new Date(NOW.getTime() + CHILD_PROOF_TTL_MS).toISOString(),
      recheckAt: new Date(NOW.getTime() + CHILD_RECHECK_INTERVAL_MS).toISOString(),
      policyVersion: 2,
      rightsEpoch: 0,
    })
    expect(calls).toEqual([])
    family.controls = { ...family.controls, multiplayerParticipate: false }
    expect(await service.decide(participate())).toEqual({ allowed: false, reason: 'guardian' })
    family.controls = { ...family.controls, multiplayerParticipate: true }
    family.blocked = true
    expect(await service.decide(participate(null))).toEqual({
      allowed: false,
      reason: 'daily_limit',
    })
    // Perfil de outra pessoa não participa por ela.
    expect(await service.decide(participate({ ...studentEdge, 'x-auth-user-id': OTHER }))).toEqual({
      allowed: false,
      reason: 'session',
    })
  })

  test('MP-14: desligar "participar" não tira a hospedagem dos jogos da criança, e vice-versa', async () => {
    const { service } = setup()
    const participate = {
      purpose: 'participate',
      participant: kidsAuthor,
      edge: studentEdge,
    }
    family.controls = {
      ...DEFAULT_PARENT_CONTROLS,
      multiplayerHost: true,
      multiplayerParticipate: false,
    }
    expect((await service.decide(ask())).allowed).toBe(true)
    expect(await service.decide(participate)).toEqual({ allowed: false, reason: 'guardian' })
    family.controls = {
      ...DEFAULT_PARENT_CONTROLS,
      multiplayerHost: false,
      multiplayerParticipate: true,
    }
    expect(await service.decide(ask())).toEqual({ allowed: false, reason: 'guardian' })
    expect((await service.decide(participate)).allowed).toBe(true)
  })

  test('o tempo que resta hoje e a cobertura mais curta encurtam o fim da criança', async () => {
    const soon = new Date(NOW.getTime() + 60_000)
    const { service } = setup({ coverageEnd: soon })
    expect(await service.decide(ask())).toMatchObject({ accessEnd: soon.toISOString() })
    family.remainingSeconds = 30
    expect(await service.decide(ask())).toMatchObject({
      accessEnd: new Date(NOW.getTime() + 30_000).toISOString(),
    })
  })

  test('o adulto participa sem chave dos pais e reconfere no teto de 1 h (5.5)', async () => {
    const { service } = setup()
    const adultEdge = {
      'x-auth-user-id': ACCOUNT,
      'x-auth-user-role': 'customer',
      'x-auth-user-status': 'active',
    }
    expect(
      await service.decide({
        purpose: 'participate',
        participant: { accountId: ACCOUNT, profileId: ACCOUNT, audience: 'adult' },
        edge: adultEdge,
      }),
    ).toEqual({
      allowed: true,
      accessEnd: null,
      recheckAt: new Date(NOW.getTime() + HOSTING_RECHECK_INTERVAL_MS).toISOString(),
      policyVersion: 2,
      rightsEpoch: 0,
    })
    expect(family.reads).toBe(0)
  })

  test('o adulto anfitrião reconfere no teto de 1 h, sem chave dos pais', async () => {
    const { service } = setup({ coverageEnd: null })
    expect(
      await service.decide(
        ask({
          author: { accountId: ACCOUNT, profileId: ACCOUNT, audience: 'adult' },
          edge: null,
          session: regularSession,
        }),
      ),
    ).toMatchObject({
      allowed: true,
      recheckAt: new Date(NOW.getTime() + HOSTING_RECHECK_INTERVAL_MS).toISOString(),
    })
    expect(family.reads).toBe(0)
  })
})

describe('convidado gratuito (5.4)', () => {
  const GUEST = '66666666-6666-4666-a666-666666666666'
  const guest = { accountId: ACCOUNT, profileId: GUEST, audience: 'guest' } as const
  const guestSession = { kind: 'guest', sessionId: SESSION, accountId: ACCOUNT } as const
  const guestEdge = {
    'x-auth-user-id': GUEST,
    'x-auth-account-id': ACCOUNT,
    'x-auth-user-role': 'customer',
    'x-auth-user-status': 'active',
    'x-auth-profile-name': 'Raposa Roxa 14',
    'x-auth-guest-session-id': SESSION,
  }
  const participate = (overrides: Record<string, unknown> = {}) => ({
    purpose: 'participate',
    participant: guest,
    edge: guestEdge,
    ...overrides,
  })

  test('o convidado nunca hospeda: nem pela sessão dele, nem como autor', async () => {
    const { service, calls } = setup()
    expect(await service.decide(ask({ edge: guestEdge }))).toEqual({
      allowed: false,
      reason: 'session',
    })
    await expect(service.decide(ask({ author: guest, edge: null }))).rejects.toThrow()
    expect(calls).toEqual([])
    expect(auth.asked).toEqual([])
  })

  test('participa sem licença nem chave dos pais, enquanto existe; reconfere como a criança', async () => {
    const { service, calls } = setup()
    expect(await service.decide(participate())).toEqual({
      allowed: true,
      accessEnd: new Date(NOW.getTime() + CHILD_PROOF_TTL_MS).toISOString(),
      recheckAt: new Date(NOW.getTime() + CHILD_RECHECK_INTERVAL_MS).toISOString(),
      policyVersion: 2,
      rightsEpoch: 0,
    })
    expect(calls).toEqual([])
    expect(family.reads).toBe(0)
    expect(auth.asked).toEqual([
      { kind: 'standing', input: { accountId: ACCOUNT, profileId: GUEST, audience: 'guest' } },
    ])
  })

  test('convidado apagado (ou de outra conta) não participa nem continua no lugar', async () => {
    const { service } = setup()
    auth.holds = false
    expect(await service.decide(participate())).toEqual({ allowed: false, reason: 'session' })
    // Na reconferência, a sessão revogada pelo apagar nega (confirmada uma segunda vez).
    auth.asked = []
    expect(await service.decide(participate({ edge: null, session: guestSession }))).toEqual({
      allowed: false,
      reason: 'session',
    })
    expect(auth.asked.map((item) => item.kind)).toEqual(['guest', 'guest'])
    expect(auth.slept).toEqual([CONFIRM_DENIAL_MS])
  })

  test('a reconferência exige a sessão de convidado da mesma conta', async () => {
    const { service } = setup()
    for (const session of [
      null,
      undefined,
      studySession,
      regularSession,
      { ...guestSession, accountId: OTHER },
    ])
      expect(await service.decide(participate({ edge: null, session }))).toEqual({
        allowed: false,
        reason: 'session',
      })
    expect(auth.asked).toEqual([])
    expect((await service.decide(participate({ edge: null, session: guestSession }))).allowed).toBe(
      true,
    )
  })

  test('a sessão de convidado não fala por outra pessoa nem se mistura com outro contexto', async () => {
    const { service } = setup()
    for (const edge of [
      { ...guestEdge, 'x-auth-user-id': OTHER },
      { ...guestEdge, 'x-auth-account-id': OTHER },
      { ...guestEdge, 'x-auth-kids-context': 'student' },
      { ...guestEdge, 'x-auth-impersonator-id': OTHER },
      { ...guestEdge, 'x-auth-desktop-device-id': OTHER },
      { ...guestEdge, 'x-auth-user-status': 'disabled' },
    ])
      expect(await service.decide(participate({ edge }))).toEqual({
        allowed: false,
        reason: 'session',
      })
    // A sessão de convidado pedindo como criança ou adulto: recusada.
    expect(await service.decide(participate({ participant: kidsAuthor, edge: guestEdge }))).toEqual(
      { allowed: false, reason: 'session' },
    )
    // O convidado sem a sessão de convidado (outro contexto): recusado.
    expect(await service.decide(participate({ edge: studentEdge }))).toEqual({
      allowed: false,
      reason: 'session',
    })
    expect(auth.asked).toEqual([])
  })
})

describe('rota privada da pergunta', () => {
  const { service } = setup()
  const mount = (token: string | undefined) =>
    new Elysia()
      .onError(({ code, error, set }) => {
        const response = buildErrorResponse({ code, error, logger: silentLogger })
        set.status = response.status
        return response.body
      })
      .use(multiplayerHostingRoutes({ service, token }))
  const app = mount(TOKEN)
  const post = (headers: Record<string, string>, body: unknown = ask()) =>
    app.handle(
      new Request(`http://members${HOSTING_DECISIONS_PATH}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', ...headers },
        body: JSON.stringify(body),
      }),
    )

  test('sem o token próprio, com outro token ou com identidade em cabeçalho: recusada', async () => {
    expect((await post({})).status).toBe(401)
    expect((await post({ [HOSTING_DECISIONS_TOKEN_HEADER]: 'x'.repeat(40) })).status).toBe(401)
    expect(
      (await post({ [HOSTING_DECISIONS_TOKEN_HEADER]: TOKEN, 'x-auth-user-id': PROFILE })).status,
    ).toBe(401)
    expect(
      (await post({ [HOSTING_DECISIONS_TOKEN_HEADER]: TOKEN, authorization: 'Bearer x' })).status,
    ).toBe(401)
    const unset = mount(undefined)
    const response = await unset.handle(
      new Request(`http://members${HOSTING_DECISIONS_PATH}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', [HOSTING_DECISIONS_TOKEN_HEADER]: TOKEN },
        body: JSON.stringify(ask()),
      }),
    )
    expect(response.status).toBe(401)
  })

  test('com o token, responde sem cache', async () => {
    const response = await post({ [HOSTING_DECISIONS_TOKEN_HEADER]: TOKEN })
    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
    expect(await response.json()).toMatchObject({ allowed: true, policyVersion: 2 })
  })
})
