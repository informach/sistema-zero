import { describe, expect, test } from 'bun:test'
import type { KidsSessionClaim } from '@sistemazero/core/security'
import { kidsMayAccess } from '../../src/application/auth/kids-access-policy'

const student: KidsSessionClaim = {
  kind: 'student',
  sessionId: crypto.randomUUID(),
  deviceId: crypto.randomUUID(),
  grantId: crypto.randomUUID(),
}
describe('áreas separadas no servidor', () => {
  test('visitas de outras crianças (N08a): convites e aceites só do responsável; a casa, da criança', () => {
    const perfil = '11111111-1111-4111-8111-111111111111'
    const id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
    for (const rota of [
      '/arquipelago/familia/amigos',
      '/arquipelago/familia/amigos/convite',
      '/arquipelago/familia/amigos/aceitar',
      `/arquipelago/familia/amigos/convite/${perfil}`,
      `/arquipelago/familia/amigos/${id}`,
    ]) {
      expect(kidsMayAccess(student, rota, 'GET', 'crianca')).toBe(false)
    }
    for (const rota of ['/arquipelago/amigos', `/arquipelago/amigos/${id}/casa`]) {
      expect(kidsMayAccess(student, rota, 'GET', 'crianca')).toBe(true)
    }
  })
  test('minijogos da família só abrem em leitura pelo responsável', () => {
    const perfil = '11111111-1111-4111-8111-111111111111'
    const id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
    for (const rota of [
      `/arquipelago/familia/minijogos/${perfil}`,
      `/arquipelago/familia/minijogos/${perfil}/${id}`,
    ]) {
      expect(kidsMayAccess(student, rota, 'GET', 'crianca')).toBe(false)
    }
    expect(kidsMayAccess(student, '/arquipelago/minijogos', 'GET', 'crianca')).toBe(true)
  })
  test('cartão de assinatura só é acessível ao responsável, sem exigir produto ativo', () => {
    for (const path of [
      '/payments/my/card-config',
      '/payments/my/subscriptions/sub/card-intents',
      '/payments/my/subscriptions/sub/card-intents/intent',
    ]) {
      for (const method of ['GET', 'POST']) {
        expect(kidsMayAccess(student, path, method, 'aluno-admin')).toBe(false)
      }
    }
  })
  // Mesa da família, lote 6: a cobrança da família é só dos adultos (sessão regular própria).
  test('a criança e o suporte na área dela não alcançam a cobrança da família', () => {
    for (const [path, method] of [
      ['/payments/my/family-subscriptions', 'GET'],
      ['/payments/my/family-subscriptions/sub', 'DELETE'],
      ['/payments/my/family-subscriptions/sub/pause', 'POST'],
      ['/payments/my?scope=family', 'GET'],
      ['/payments/my/family-payments', 'GET'],
    ] as const) {
      expect(kidsMayAccess(student, path, method, 'crianca')).toBe(false)
      expect(kidsMayAccess({ kind: 'support' } as never, path, method, 'crianca')).toBe(false)
    }
  })
  test('lote 7: a criança vê o retorno da moderação e pede revisão; os pais não alcançam', () => {
    const id = crypto.randomUUID()
    for (const [path, method] of [
      ['/hub/my-moderation', 'GET'],
      ['/hub/my-moderation/seen', 'POST'],
      [`/hub/threads/${id}/appeal`, 'POST'],
      [`/hub/comments/${id}/appeal`, 'POST'],
    ] as const) {
      expect(kidsMayAccess(student, path, method, 'crianca')).toBe(true)
    }
    expect(kidsMayAccess(student, '/hub/admin/appeals', 'GET', 'crianca')).toBe(false)
  })
  test('lote 17: a criança lê os murais e troca o jogo de mural; não modera nem sincroniza', () => {
    const instituicao = crypto.randomUUID()
    const alvo = crypto.randomUUID()
    expect(kidsMayAccess(student, '/hub/my-walls', 'GET', 'crianca')).toBe(true)
    expect(kidsMayAccess(student, '/hub/internal/showcase-move', 'POST', 'crianca')).toBe(true)
    expect(kidsMayAccess(student, '/hub/internal/showcase-move', 'GET', 'crianca')).toBe(false)
    expect(kidsMayAccess(student, '/hub/internal/showcase-move/x', 'POST', 'crianca')).toBe(false)
    expect(kidsMayAccess(student, `/hub/spaces/mural-${instituicao}`, 'GET', 'crianca')).toBe(true)
    for (const path of [
      `/hub/institution/${instituicao}/threads/${alvo}/hide`,
      `/hub/institution/${instituicao}/comments/${alvo}/hide`,
      `/HUB/INSTITUTION/${instituicao}/threads/${alvo}/hide`,
      `/hub//institution/${instituicao}/comments/${alvo}/hide`,
      `/hub/institution%2F${instituicao}/threads/${alvo}/hide`,
      '/hub/institution',
      `/hub/internal/institution-walls/${instituicao}`,
    ]) {
      for (const method of ['GET', 'POST', 'PUT']) {
        expect({ path, method, ok: kidsMayAccess(student, path, method, 'crianca') }).toEqual({
          path,
          method,
          ok: false,
        })
      }
    }
    // O responsável segue sem nada de `/hub/*`, inclusive os murais.
  })
  test('Mural "Da minha família": nem a criança nem o token de responsável Kids', () => {
    for (const path of ['/hub/showcase/family', '/HUB/SHOWCASE/FAMILY'])
      for (const method of ['GET', 'POST']) {
        expect(kidsMayAccess(student, path, method, 'crianca')).toBe(false)
      }
    // O Mural dos Criadores da criança continua aberto.
    expect(kidsMayAccess(student, '/hub/my-walls', 'GET', 'crianca')).toBe(true)
  })
  test('preserva perfil público e publicação no Mural, sem abrir outras rotas internas', () => {
    const publicProfile = `/auth/internal/profiles/${crypto.randomUUID()}/public`
    expect(kidsMayAccess(student, publicProfile, 'GET', 'andre')).toBe(true)
    expect(kidsMayAccess(student, publicProfile, 'PATCH', 'andre')).toBe(false)
    for (const path of [
      '/hub/internal/showcase-thread',
      '/hub/internal/showcase-thread-studio',
      '/hub/internal/showcase-thread-studio/prepare',
      '/hub/internal/showcase-thread-studio-standalone',
      '/hub/internal/showcase-thread-studio-standalone/prepare',
      '/hub/internal/showcase-thread-studio/update',
      '/hub/internal/showcase-thread-studio-standalone/update',
      '/hub/internal/showcase-thread-studio/touch',
      '/hub/internal/showcase-source',
      '/hub/internal/showcase-sources',
    ]) {
      expect(kidsMayAccess(student, path, 'POST', 'andre')).toBe(true)
      expect(kidsMayAccess(student, path, 'DELETE', 'andre')).toBe(false)
    }
    expect(kidsMayAccess(student, '/members/internal/device-avatars', 'POST', 'andre')).toBe(false)
    for (const path of [
      '/hub/internal/showcase-thread-studio/prepare/retire',
      '/hub/internal/showcase-thread-studio-standalone/prepare/extra',
      '/hub/internal/showcase-thread-studio-standalone/retire',
      '/hub/internal/showcase-thread-studio/update/extra',
      '/hub/internal/showcase-source/other',
      '/hub/internal/showcase-sources/other',
    ])
      expect(kidsMayAccess(student, path, 'POST', 'andre')).toBe(false)
  })
  test('aluno não usa finanças, gestão, suporte adulto nem seleção antiga', () => {
    for (const path of [
      '/payments/my',
      '/members/parents/children-stats',
      '/members/parents/children-bands',
      '/helpdesk/portal/tickets',
      '/referrals/me/ambassador',
      '/auth/profiles/irmao/select',
      '/auth/profile-session/exit',
      '/members/admin/courses',
    ])
      expect(kidsMayAccess(student, path, 'GET', 'andre')).toBe(false)
    expect(kidsMayAccess(student, '/auth/profiles/debora', 'PATCH', 'andre')).toBe(false)
    expect(kidsMayAccess(student, '/auth/profiles/andre', 'PATCH', 'andre')).toBe(true)
    // Os irmãos (só id e nome) para os recordes e as visitas do Arquipélago (fase3-12): só GET.
    expect(kidsMayAccess(student, '/auth/profile-session/siblings', 'GET', 'andre')).toBe(true)
    expect(kidsMayAccess(student, '/auth/profile-session/siblings', 'POST', 'andre')).toBe(false)
    expect(kidsMayAccess(student, '/members/learning/session', 'POST', 'andre')).toBe(true)
  })
  test('responsável gerencia sem começar a estudar em nome do perfil', () => {
    const progress = '/members/parents/children/andre/courses/curso/progress'
    expect(kidsMayAccess(student, progress, 'GET', 'andre')).toBe(false)
    const dashboard = '/members/parents/children/andre/dashboard'
    expect(kidsMayAccess(student, dashboard, 'GET', 'andre')).toBe(false)
    // Chaves dos pais por criança (Famílias e Escolas, lote 2): só o responsável.
    const controls = '/members/parents/children/andre/controls'
    for (const method of ['GET', 'PUT']) {
      expect(kidsMayAccess(student, controls, method, 'andre')).toBe(false)
    }
    // Tempo de uso (lote 4): o responsável lê o do filho; o batimento é só da criança.
    const usage = '/members/parents/children/andre/usage'
    expect(kidsMayAccess(student, usage, 'GET', 'andre')).toBe(false)
    expect(kidsMayAccess(student, '/members/usage/heartbeat', 'POST', 'andre')).toBe(true)
    expect(kidsMayAccess(student, '/members/usage/today', 'GET', 'andre')).toBe(true)
  })
  // Retorno da Helena de 21/11/2026: o gateway recusava as duas leituras (KIDS_CONTEXT_FORBIDDEN)
  // e o Início da área dos pais mostrava "Não foi possível conferir as ofertas agora".
})

describe('Arquipélago Vagalume', () => {
  test('a criança joga, mas não muda o tempo da família', () => {
    for (const [method, path] of [
      ['GET', '/arquipelago/acesso'],
      ['PUT', '/arquipelago/salvamento'],
      ['POST', '/arquipelago/tempo/recuperar'],
    ]) {
      expect(kidsMayAccess(student, path as string, method as string, 'aluno')).toBe(true)
    }
    for (const path of [
      '/arquipelago/familia/limite',
      '/arquipelago//familia/limite',
      '/arquipelago/familia/permissoes',
      '/arquipelago/familia/semana',
    ]) {
      expect(kidsMayAccess(student, path, 'PUT', 'aluno')).toBe(false)
      expect(kidsMayAccess(student, path, 'GET', 'aluno')).toBe(false)
    }
  })
  test('versões publicadas das ilhas: a lista vai ao members (que só responde à equipe na própria conta); voltar uma versão é rota interna', () => {
    const versoes = '/members/cenarios/publicacoes/perfis/sua-ilha/versoes'
    // A borda deixa a criança chegar como em toda a oficina; o members recusa a sessão de perfil.
    expect(kidsMayAccess(student, versoes, 'GET', 'aluno')).toBe(true)
    for (const sessao of [student])
      for (const method of ['POST', 'GET'])
        expect(
          kidsMayAccess(sessao, '/members/internal/cenarios/publicacoes/voltar', method, 'x'),
        ).toBe(false)
  })
  test('a seção Jogo do Admin nunca abre para aluno nem responsável', () => {
    for (const path of [
      '/arquipelago/admin/desafios',
      '/arquipelago//admin/desafios',
      '/arquipelago/ADMIN/desafios/x/publicar',
      '/arquipelago/admin/cobertura',
      '/arquipelago/admin/cenarios/projetos',
      '/arquipelago/admin/cenarios/catalogos',
    ]) {
      for (const method of ['GET', 'POST', 'PUT']) {
        expect(kidsMayAccess(student, path, method, 'aluno-admin')).toBe(false)
      }
    }
    expect(kidsMayAccess(student, '/arquipelago/cartas', 'GET', 'aluno')).toBe(true)
    // Desafios: a criança lista, abre, confere e marca o prêmio visto; o responsável não joga.
    const d = '/arquipelago/desafios/22222222-2222-4222-8222-222222222222'
    for (const [method, path] of [
      ['GET', '/arquipelago/desafios'],
      ['GET', d],
      ['POST', `${d}/verificar`],
      ['POST', `${d}/recompensa-vista`],
    ] as const) {
      expect(kidsMayAccess(student, path, method, 'aluno')).toBe(true)
    }
  })
  test('recordes e visitas são de quem joga: a criança lê, o responsável não', () => {
    const casa = '/arquipelago/irmaos/33333333-3333-4333-8333-333333333333/casa'
    expect(kidsMayAccess(student, '/arquipelago/irmaos', 'GET', 'aluno')).toBe(true)
    expect(kidsMayAccess(student, casa, 'GET', 'aluno')).toBe(true)
  })
  test('a galeria é de quem joga: a criança lê e compra, o responsável não', () => {
    expect(kidsMayAccess(student, '/arquipelago/galeria', 'GET', 'aluno')).toBe(true)
    expect(kidsMayAccess(student, '/arquipelago/galeria/compras', 'POST', 'aluno')).toBe(true)
  })
})

test('sem telas de instituição (03/12/2026): nada de /institutions fica ao alcance da sessão Kids', () => {
  const id = '4fa0e474-1f0d-4a52-9a6a-3f2b8c85e010'
  const inscricao = '5fb1f585-2a1e-4b63-8b7b-4a3c9d96f121'
  // O que a inscrição pelo código (lote 14), a cortesia (16), o mural da clínica (17), o
  // acompanhamento e o cartão do plano da criança (19) abriam: agora recusado para os dois.
  for (const [method, path] of [
    ['GET', '/institutions/enrollments/options'],
    ['GET', '/institutions/enrollments'],
    ['POST', '/institutions/enrollments'],
    ['GET', `/institutions/enrollments/${id}`],
    ['POST', `/institutions/enrollments/${id}/child`],
    ['POST', `/institutions/enrollments/${id}/end`],
    ['POST', `/institutions/enrollments/${id}/courtesy`],
    ['POST', `/institutions/enrollments/${inscricao}/mural`],
    ['GET', `/institutions/enrollments/${inscricao}/follow-up`],
    ['GET', '/institutions/me/plans'],
  ] as const) {
    expect({ path, method, crianca: kidsMayAccess(student, path, method, 'crianca') }).toEqual({
      path,
      method,
      crianca: false,
    })
  }
  // O resto de /institutions já era fechado e continua: equipe, convite, consulta do código,
  // internas, o espaço da instituição, outro método e caminho torto.
  for (const [method, path] of [
    ['GET', '/institutions/admin/institutions'],
    ['POST', '/institutions/invitations/accept'],
    ['POST', '/institutions/codes/lookup'],
    ['POST', '/institutions/internal/enrollments/confirm'],
    ['POST', '/auth/internal/profiles'],
    ['PATCH', `/institutions/enrollments/${id}`],
    ['GET', `/institutions/enrollments/${id}/child`],
    ['POST', '/institutions/enrollments/options'],
    ['POST', `/institutions/enrollments/${id}/end/x`],
    ['GET', `/institutions/enrollments/${id}/../options`],
    ['GET', `/institutions/enrollments/${id}/courtesy`],
    ['POST', `/institutions/enrollments/${id}/courtesy/x`],
    ['POST', '/institutions/enrollments/nao-e-uuid/courtesy'],
    ['POST', '/institutions/enrollments/nao-e-uuid/mural'],
    ['GET', '/institutions/enrollments/nao-e-uuid/follow-up'],
    ['GET', `/institutions/space/${id}/courtesy`],
    ['POST', `/institutions/space/${id}/courtesies`],
    ['POST', `/institutions/space/${id}/courtesies/${id}/cancel`],
    ['POST', `/institutions/space/${id}/mural`],
    ['GET', '/institutions/space'],
    ['GET', `/institutions/space/${id}`],
    ['GET', `/institutions/space/${id}/children`],
    ['GET', `/institutions/space/${id}/overview`],
    ['GET', `/institutions//space/${id}`],
    ['POST', `/institutions/space/${id}/enrollments/${inscricao}/end`],
    ['GET', `/institutions/admin/institutions/${id}/courtesy`],
    ['POST', '/institutions/me/plans'],
    ['GET', '/institutions/me/plans/x'],
    ['GET', '/institutions/me'],
    ['GET', '/INSTITUTIONS/enrollments'],
    ['GET', '/institutions//enrollments'],
    ['POST', '/members/internal/families/code-plan-payers'],
    ['POST', '/auth/internal/profiles/ages'],
    ['POST', '/members/internal/journey-levels'],
    ['POST', '/members//internal/journey-levels'],
  ] as const) {
    expect({ path, method, crianca: kidsMayAccess(student, path, method, 'crianca') }).toEqual({
      path,
      method,
      crianca: false,
    })
  }
})

test('Famílias e Escolas, lote 15: as rotas S2S da troca de plano ficam fora do Kids; as leituras do responsável seguem', () => {
  const id = '4fa0e474-1f0d-4a52-9a6a-3f2b8c85e010'
  // As duas rotas novas são HMAC entre serviços: nem o responsável nem a criança alcançam.
  for (const [method, path] of [
    ['POST', `/subscriptions/${id}/cancel`],
    ['POST', '/institutions/internal/families/code-plan-eligibility'],
  ] as const) {
    expect(kidsMayAccess(student, path, method, 'crianca')).toBe(false)
  }
  // O responsável continua lendo o que a conta comprou.
})

test('responsável só pode pedir a execução Python de um minijogo pelo caminho familiar exato', () => {
  const path =
    '/arquipelago/familia/minijogos/11111111-1111-4111-8111-111111111111/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa/ambiente'
  expect(kidsMayAccess(student, path, 'POST', 'perfil')).toBe(false)
})

test('bloco de Molda da aula: a política trata a entrega do modelo como a do desenho do Pinta', () => {
  const molda = '/members/lessons/lesson-1/blocks/block-1/molda-submission'
  const pinta = '/members/lessons/lesson-1/blocks/block-1/pinta-submission'
  for (const method of ['GET', 'POST']) {
    expect(kidsMayAccess(student, molda, method, 'crianca')).toBe(true)
    expect(kidsMayAccess(student, molda, method, 'crianca')).toBe(
      kidsMayAccess(student, pinta, method, 'crianca'),
    )
  }
})

test('Famílias e Escolas, lote 18: a tarefa, o plano e os conjuntos ficam fora do Kids', () => {
  const id = '4fa0e474-1f0d-4a52-9a6a-3f2b8c85e010'
  const tarefa = '5fb1f585-2a1e-4b63-8b7b-4a3c9d96f121'
  const espaco = `/institutions/space/${id}/assignments`
  // O espaço (a API de quem passa a tarefa), a autoria dos conjuntos no Admin e as leituras
  // internas do members: fechados para os dois, em qualquer método e em caminho torto.
  for (const path of [
    espaco,
    `${espaco}/options`,
    `${espaco}/${tarefa}`,
    `${espaco}/${tarefa}/pass`,
    `${espaco}/${tarefa}/end`,
    `/institutions/admin/institutions/${id}/assignments`,
    '/members/admin/lesson-sets',
    '/members/admin/lesson-sets/courses',
    `/members/admin/lesson-sets/${id}`,
    '/members/internal/lesson-sets',
    `/members/internal/lesson-sets/${id}`,
    '/members/internal/lesson-evidence',
    '/Members/Admin/lesson-sets',
    '/members//internal/lesson-evidence',
    '/members/%69nternal/lesson-sets',
    `/institutions//space/${id}/assignments`,
  ]) {
    for (const method of ['GET', 'POST', 'PATCH', 'DELETE']) {
      expect({ path, method, crianca: kidsMayAccess(student, path, method, 'crianca') }).toEqual({
        path,
        method,
        crianca: false,
      })
    }
  }
  // A criança segue nas aulas.
  expect(kidsMayAccess(student, '/members/courses', 'GET', 'crianca')).toBe(true)
})

test('Minha lista (Família 1.8): a criança alcança como a classificação', () => {
  for (const claim of [student]) {
    expect(kidsMayAccess(claim, '/members/courses/saved', 'GET', 'perfil')).toBe(true)
    for (const method of ['PUT', 'DELETE'])
      expect(kidsMayAccess(claim, '/members/courses/meu-curso/saved', method, 'perfil')).toBe(true)
  }
})

test('extras da mensalidade e crédito do curso: token Kids (aluno) nunca chega à porta da conta do funil', () => {
  for (const action of [
    'recurring-riders',
    'recurring-rider-leave',
    'course-credits',
    'course-credit-authorize',
    'course-credit-authorization-revoke',
  ])
    for (const claim of [student])
      expect(
        kidsMayAccess(claim, `/funnel/internal/family-account/${action}`, 'POST', 'responsavel'),
      ).toBe(false)
})

describe('suporte na área da criança (kids.support)', () => {
  const support: KidsSessionClaim = { kind: 'support', sessionId: crypto.randomUUID() }
  test('lê as rotas da criança e nunca escreve', () => {
    expect(kidsMayAccess(support, '/members/courses/farol/lessons/x', 'GET', 'crianca')).toBe(true)
    expect(kidsMayAccess(support, '/hub/showcase', 'GET', 'crianca')).toBe(true)
    for (const method of ['POST', 'PUT', 'PATCH', 'DELETE'])
      expect(
        kidsMayAccess(support, '/members/courses/farol/lessons/x/position', method, 'crianca'),
      ).toBe(false)
    expect(kidsMayAccess(support, '/hub/internal/showcase-thread', 'POST', 'crianca')).toBe(false)
    expect(kidsMayAccess(support, '/auth/kids/profile/details', 'GET', 'crianca')).toBe(false)
  })
  test('continua fora da área dos pais, de admin e de internal', () => {
    for (const path of ['/members/parents/x', '/members/admin/x', '/auth/internal/x'])
      expect(kidsMayAccess(support, path, 'GET', 'crianca')).toBe(false)
  })
})

test('Marco B (B3): o "Para fazer" de casa lê só as atividades da escola da própria criança', () => {
  const path = '/institutions/learner/school-activities'
  const support: KidsSessionClaim = { kind: 'support', sessionId: crypto.randomUUID() }
  const school: KidsSessionClaim = {
    kind: 'school',
    sessionId: crypto.randomUUID(),
    deviceId: crypto.randomUUID(),
    institutionId: crypto.randomUUID(),
    badgeId: crypto.randomUUID(),
  }
  expect(kidsMayAccess(student, path, 'GET', 'crianca')).toBe(true)
  expect(kidsMayAccess(support, path, 'GET', 'crianca')).toBe(true)
  // Só o GET exato; o crachá da escola usa as rotas do tablet.
  expect(kidsMayAccess(student, path, 'POST', 'crianca')).toBe(false)
  expect(kidsMayAccess(support, path, 'POST', 'crianca')).toBe(false)
  expect(kidsMayAccess(school, path, 'GET', 'crianca')).toBe(false)
  for (const outro of [
    `${path}/x`,
    '/institutions/learner',
    '/institutions/learner/school-activities/../school',
    '/institutions/family/children/11111111-1111-4111-8111-111111111111/school',
  ])
    expect([outro, kidsMayAccess(student, outro, 'GET', 'crianca')]).toEqual([outro, false])
})

test('fichas do curso são exclusivas da conta adulta', () => {
  for (const method of ['GET', 'PUT'])
    expect(kidsMayAccess(student, '/members/courses/teste/tools', method, 'crianca')).toBe(false)
})
