import { describe, expect, test } from 'bun:test'
import type { KidsSessionClaim } from '@sistemazero/core/security'
import { kidsMayAccess } from '../../src/application/auth/kids-access-policy'

test('responsável confere presentes e ofertas por leituras comerciais explícitas', () => {
  const parent: KidsSessionClaim = { kind: 'parent', sessionId: 'qa', authenticatedAt: 123 }
  for (const path of ['/catalog/member-promotions', '/members/commerce/access']) {
    expect(kidsMayAccess(parent, path, 'GET', 'responsavel')).toBe(true)
    expect(kidsMayAccess(parent, path, 'POST', 'responsavel')).toBe(false)
  }
  for (const path of ['/catalog/products', '/catalog/coupons', '/members/commerce/accessx'])
    expect(kidsMayAccess(parent, path, 'GET', 'responsavel')).toBe(false)
})

const parent: KidsSessionClaim = {
  kind: 'parent',
  sessionId: crypto.randomUUID(),
  authenticatedAt: 1,
}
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
      expect(kidsMayAccess(parent, rota, 'POST', 'pai')).toBe(true)
      expect(kidsMayAccess(student, rota, 'GET', 'crianca')).toBe(false)
    }
    expect(kidsMayAccess(parent, '/arquipelago/familia/amigos/qualquer/coisa', 'GET', 'pai')).toBe(
      false,
    )
    for (const rota of ['/arquipelago/amigos', `/arquipelago/amigos/${id}/casa`]) {
      expect(kidsMayAccess(student, rota, 'GET', 'crianca')).toBe(true)
      expect(kidsMayAccess(parent, rota, 'GET', 'pai')).toBe(false)
    }
  })
  test('minijogos da família só abrem em leitura pelo responsável', () => {
    const perfil = '11111111-1111-4111-8111-111111111111'
    const id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
    for (const rota of [
      `/arquipelago/familia/minijogos/${perfil}`,
      `/arquipelago/familia/minijogos/${perfil}/${id}`,
    ]) {
      expect(kidsMayAccess(parent, rota, 'GET', 'pai')).toBe(true)
      expect(kidsMayAccess(parent, rota, 'POST', 'pai')).toBe(false)
      expect(kidsMayAccess(student, rota, 'GET', 'crianca')).toBe(false)
    }
    expect(kidsMayAccess(parent, '/arquipelago/minijogos', 'GET', 'pai')).toBe(false)
    expect(kidsMayAccess(student, '/arquipelago/minijogos', 'GET', 'crianca')).toBe(true)
  })
  test('cartão de assinatura só é acessível ao responsável, sem exigir produto ativo', () => {
    for (const path of [
      '/payments/my/card-config',
      '/payments/my/subscriptions/sub/card-intents',
      '/payments/my/subscriptions/sub/card-intents/intent',
    ]) {
      for (const method of ['GET', 'POST']) {
        expect(kidsMayAccess(parent, path, method, 'responsavel')).toBe(true)
        expect(kidsMayAccess(student, path, method, 'aluno-admin')).toBe(false)
      }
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
      expect(kidsMayAccess(parent, path, method, 'responsavel')).toBe(false)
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
        expect(kidsMayAccess(parent, path, method, 'pai')).toBe(false)
      }
    }
    // O responsável segue sem nada de `/hub/*`, inclusive os murais.
    for (const [path, method] of [
      ['/hub/my-walls', 'GET'],
      ['/hub/internal/showcase-move', 'POST'],
    ] as const)
      expect(kidsMayAccess(parent, path, method, 'pai')).toBe(false)
  })
  test('lote 17: o responsável autoriza o mural da clínica na inscrição; a criança não', () => {
    const inscricao = crypto.randomUUID()
    const caminho = `/institutions/enrollments/${inscricao}/mural`
    expect(kidsMayAccess(parent, caminho, 'POST', 'pai')).toBe(true)
    expect(kidsMayAccess(parent, caminho, 'GET', 'pai')).toBe(false)
    expect(kidsMayAccess(student, caminho, 'POST', 'crianca')).toBe(false)
    expect(kidsMayAccess(parent, '/institutions/enrollments/nao-e-uuid/mural', 'POST', 'pai')).toBe(
      false,
    )
    expect(kidsMayAccess(parent, `${caminho}/x`, 'POST', 'pai')).toBe(false)
    expect(kidsMayAccess(parent, `/institutions/space/${inscricao}/mural`, 'POST', 'pai')).toBe(
      false,
    )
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
    ]) {
      expect(kidsMayAccess(student, path, 'POST', 'andre')).toBe(true)
      expect(kidsMayAccess(student, path, 'DELETE', 'andre')).toBe(false)
      expect(kidsMayAccess(parent, path, 'POST', 'pai')).toBe(false)
    }
    expect(kidsMayAccess(student, '/members/internal/device-avatars', 'POST', 'andre')).toBe(false)
    for (const path of [
      '/hub/internal/showcase-thread-studio/prepare/retire',
      '/hub/internal/showcase-thread-studio-standalone/prepare/extra',
      '/hub/internal/showcase-thread-studio-standalone/retire',
      '/hub/internal/showcase-thread-studio/update/extra',
      '/hub/internal/showcase-source/other',
    ])
      expect(kidsMayAccess(student, path, 'POST', 'andre')).toBe(false)
  })
  test('aluno não usa finanças, gestão, suporte adulto nem seleção antiga', () => {
    for (const path of [
      '/payments/my',
      '/members/parents/children-stats',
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
    expect(kidsMayAccess(parent, '/members/learning/session', 'POST', 'pai')).toBe(false)
    expect(kidsMayAccess(parent, '/hub/topics', 'POST', 'pai')).toBe(false)
    expect(kidsMayAccess(parent, '/auth/profiles/andre/select', 'POST', 'pai')).toBe(false)
    expect(kidsMayAccess(parent, '/auth/profiles', 'POST', 'pai')).toBe(true)
    expect(kidsMayAccess(parent, '/members/parents/children-stats', 'GET', 'pai')).toBe(true)
    const progress = '/members/parents/children/andre/courses/curso/progress'
    expect(kidsMayAccess(parent, progress, 'GET', 'pai')).toBe(true)
    expect(kidsMayAccess(student, progress, 'GET', 'andre')).toBe(false)
    const dashboard = '/members/parents/children/andre/dashboard'
    expect(kidsMayAccess(parent, dashboard, 'GET', 'pai')).toBe(true)
    expect(kidsMayAccess(student, dashboard, 'GET', 'andre')).toBe(false)
    expect(kidsMayAccess(parent, '/payments/my', 'GET', 'pai')).toBe(true)
    // Chaves dos pais por criança (Famílias e Escolas, lote 2): só o responsável.
    const controls = '/members/parents/children/andre/controls'
    for (const method of ['GET', 'PUT']) {
      expect(kidsMayAccess(parent, controls, method, 'pai')).toBe(true)
      expect(kidsMayAccess(student, controls, method, 'andre')).toBe(false)
    }
    // Tempo de uso (lote 4): o responsável lê o do filho; o batimento é só da criança.
    const usage = '/members/parents/children/andre/usage'
    expect(kidsMayAccess(parent, usage, 'GET', 'pai')).toBe(true)
    expect(kidsMayAccess(student, usage, 'GET', 'andre')).toBe(false)
    expect(kidsMayAccess(student, '/members/usage/heartbeat', 'POST', 'andre')).toBe(true)
    expect(kidsMayAccess(student, '/members/usage/today', 'GET', 'andre')).toBe(true)
    expect(kidsMayAccess(parent, '/members/usage/heartbeat', 'POST', 'pai')).toBe(false)
  })
  test('responsável faz os cursos para pais pelos endereços da aula', () => {
    for (const [method, path] of [
      ['GET', '/members/courses'],
      ['GET', '/members/catalog'],
      ['GET', '/members/courses/ajudar-sem-fazer-por-eles'],
      ['GET', '/members/courses/ajudar-sem-fazer-por-eles/lessons/l1'],
      ['POST', '/members/lessons/l1/complete'],
      ['POST', '/members/lessons/l1/section-help'],
      ['PUT', '/members/courses/ajudar-sem-fazer-por-eles/rating'],
      ['GET', '/members/teacher-threads'],
      ['POST', '/members/teacher-threads/t1/messages'],
    ] as const)
      expect(kidsMayAccess(parent, path, method, 'pai')).toBe(true)
    for (const path of ['/members/room', '/members/gamification/me', '/members/coursesx'])
      expect(kidsMayAccess(parent, path, 'GET', 'pai')).toBe(false)
  })
  // Retorno da Helena de 21/11/2026: o gateway recusava as duas leituras (KIDS_CONTEXT_FORBIDDEN)
  // e o Início da área dos pais mostrava "Não foi possível conferir as ofertas agora".
  test('responsável lê as ofertas do Início e o que a conta já comprou, só lendo', () => {
    for (const path of ['/catalog/member-promotions', '/members/commerce/access']) {
      expect(kidsMayAccess(parent, path, 'GET', 'pai')).toBe(true)
      expect(kidsMayAccess(parent, path, 'POST', 'pai')).toBe(false)
    }
    for (const path of ['/catalog/products', '/catalog/coupons', '/members/commerce/accessx'])
      expect(kidsMayAccess(parent, path, 'GET', 'pai')).toBe(false)
  })
})

describe('Arquipélago Vagalume', () => {
  test('a criança joga, mas não muda o tempo da família', () => {
    for (const [method, path] of [
      ['GET', '/arquipelago/acesso'],
      ['PUT', '/arquipelago/salvamento'],
      ['POST', '/arquipelago/tempo/recuperar'],
    ]) {
      expect(kidsMayAccess(student, path as string, method as string, 'aluno')).toBe(true)
      expect(kidsMayAccess(parent, path as string, method as string, 'responsavel')).toBe(false)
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
    expect(kidsMayAccess(parent, versoes, 'GET', 'responsavel')).toBe(false)
    for (const sessao of [student, parent])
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
        expect(kidsMayAccess(parent, path, method, 'responsavel-admin')).toBe(false)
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
      expect(kidsMayAccess(parent, path, method, 'responsavel')).toBe(false)
    }
  })
  test('recordes e visitas são de quem joga: a criança lê, o responsável não', () => {
    const casa = '/arquipelago/irmaos/33333333-3333-4333-8333-333333333333/casa'
    expect(kidsMayAccess(student, '/arquipelago/irmaos', 'GET', 'aluno')).toBe(true)
    expect(kidsMayAccess(student, casa, 'GET', 'aluno')).toBe(true)
    expect(kidsMayAccess(parent, '/arquipelago/irmaos', 'GET', 'responsavel')).toBe(false)
    expect(kidsMayAccess(parent, casa, 'GET', 'responsavel')).toBe(false)
  })
  test('a galeria é de quem joga: a criança lê e compra, o responsável não', () => {
    expect(kidsMayAccess(student, '/arquipelago/galeria', 'GET', 'aluno')).toBe(true)
    expect(kidsMayAccess(student, '/arquipelago/galeria/compras', 'POST', 'aluno')).toBe(true)
    expect(kidsMayAccess(parent, '/arquipelago/galeria', 'GET', 'responsavel')).toBe(false)
    expect(kidsMayAccess(parent, '/arquipelago/galeria/compras', 'POST', 'responsavel')).toBe(false)
  })
  test('o responsável cuida só da família: limite, permissões e a leitura da semana', () => {
    expect(kidsMayAccess(parent, '/arquipelago/familia/limite', 'GET', 'responsavel')).toBe(true)
    expect(kidsMayAccess(parent, '/arquipelago/familia/limite', 'PUT', 'responsavel')).toBe(true)
    expect(kidsMayAccess(parent, '/arquipelago/familia/permissoes', 'GET', 'responsavel')).toBe(
      true,
    )
    expect(kidsMayAccess(parent, '/arquipelago/familia/permissoes', 'PUT', 'responsavel')).toBe(
      true,
    )
    expect(kidsMayAccess(parent, '/arquipelago/familia/semana', 'GET', 'responsavel')).toBe(true)
    expect(kidsMayAccess(parent, '/arquipelago/familia/semana', 'PUT', 'responsavel')).toBe(false)
    expect(kidsMayAccess(parent, '/arquipelago/familia/outra', 'GET', 'responsavel')).toBe(false)
  })
})

test('Famílias e Escolas, lote 14: o responsável faz a inscrição pelo código; o aluno não alcança', () => {
  const id = '4fa0e474-1f0d-4a52-9a6a-3f2b8c85e010'
  for (const [method, path] of [
    ['GET', '/institutions/enrollments/options'],
    ['GET', '/institutions/enrollments'],
    ['POST', '/institutions/enrollments'],
    ['GET', `/institutions/enrollments/${id}`],
    ['POST', `/institutions/enrollments/${id}/child`],
    ['POST', `/institutions/enrollments/${id}/end`],
  ] as const) {
    expect(kidsMayAccess(parent, path, method, 'pai')).toBe(true)
    expect(kidsMayAccess(student, path, method, 'crianca')).toBe(false)
  }
  // O resto de /institutions continua fechado ao responsável: equipe, convite, internas, outro
  // método e caminho torto.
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
  ] as const) {
    expect(kidsMayAccess(parent, path, method, 'pai')).toBe(false)
    expect(kidsMayAccess(student, path, method, 'crianca')).toBe(false)
  }
})

test('Famílias e Escolas, lote 16: o responsável aceita a cortesia; o espaço da instituição fica fechado', () => {
  const id = '4fa0e474-1f0d-4a52-9a6a-3f2b8c85e010'
  const aceite = `/institutions/enrollments/${id}/courtesy`
  expect(kidsMayAccess(parent, aceite, 'POST', 'pai')).toBe(true)
  expect(kidsMayAccess(student, aceite, 'POST', 'crianca')).toBe(false)
  // O espaço da instituição (a E6), o bloco da equipe, outro método, caminho torto e a interna dos
  // pagantes: fechados para os dois.
  for (const [method, path] of [
    ['GET', aceite],
    ['POST', `/institutions/enrollments/${id}/courtesy/x`],
    ['POST', '/institutions/enrollments/nao-e-uuid/courtesy'],
    ['GET', `/institutions/space/${id}/courtesy`],
    ['POST', `/institutions/space/${id}/courtesies`],
    ['POST', `/institutions/space/${id}/courtesies/${id}/cancel`],
    ['GET', `/institutions/admin/institutions/${id}/courtesy`],
    ['POST', '/members/internal/families/code-plan-payers'],
  ] as const) {
    expect(kidsMayAccess(parent, path, method, 'pai')).toBe(false)
    expect(kidsMayAccess(student, path, method, 'crianca')).toBe(false)
  }
})

test('Famílias e Escolas, lote 15: as rotas S2S da troca de plano ficam fora do Kids; as leituras do responsável seguem', () => {
  const id = '4fa0e474-1f0d-4a52-9a6a-3f2b8c85e010'
  // As duas rotas novas são HMAC entre serviços: nem o responsável nem a criança alcançam.
  for (const [method, path] of [
    ['POST', `/subscriptions/${id}/cancel`],
    ['POST', '/institutions/internal/families/code-plan-eligibility'],
  ] as const) {
    expect(kidsMayAccess(parent, path, method, 'pai')).toBe(false)
    expect(kidsMayAccess(student, path, method, 'crianca')).toBe(false)
  }
  // A política não mudou: o responsável continua lendo o que a conta comprou e as inscrições.
  expect(kidsMayAccess(parent, '/members/commerce/access', 'GET', 'pai')).toBe(true)
  expect(kidsMayAccess(parent, '/institutions/enrollments', 'GET', 'pai')).toBe(true)
})

test('responsável só pode pedir a execução Python de um minijogo pelo caminho familiar exato', () => {
  const path =
    '/arquipelago/familia/minijogos/11111111-1111-4111-8111-111111111111/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa/ambiente'
  expect(kidsMayAccess(parent, path, 'POST', 'conta')).toBe(true)
  expect(kidsMayAccess(student, path, 'POST', 'perfil')).toBe(false)
  for (const method of ['GET', 'PUT', 'DELETE'])
    expect(kidsMayAccess(parent, path, method, 'conta')).toBe(false)
  for (const altered of [
    `${path}/extra`,
    path.replace('/ambiente', '/verificar'),
    path.replace('/familia', ''),
    path.replace('/ambiente', '/../ambiente'),
  ])
    expect(kidsMayAccess(parent, altered, 'POST', 'conta')).toBe(false)
})

test('bloco de Molda da aula: a política trata a entrega do modelo como a do desenho do Pinta', () => {
  const molda = '/members/lessons/lesson-1/blocks/block-1/molda-submission'
  const pinta = '/members/lessons/lesson-1/blocks/block-1/pinta-submission'
  for (const method of ['GET', 'POST']) {
    expect(kidsMayAccess(student, molda, method, 'crianca')).toBe(true)
    expect(kidsMayAccess(parent, molda, method, 'pai')).toBe(
      kidsMayAccess(parent, pinta, method, 'pai'),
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
      expect({ path, method, pai: kidsMayAccess(parent, path, method, 'pai') }).toEqual({
        path,
        method,
        pai: false,
      })
      expect({ path, method, crianca: kidsMayAccess(student, path, method, 'crianca') }).toEqual({
        path,
        method,
        crianca: false,
      })
    }
  }
  // A política não mudou: a criança segue nas aulas e o responsável nas inscrições.
  expect(kidsMayAccess(student, '/members/courses', 'GET', 'crianca')).toBe(true)
  expect(kidsMayAccess(parent, '/institutions/enrollments', 'GET', 'pai')).toBe(true)
})

test('Famílias e Escolas, lote 19: o cartão do plano é do aluno; o acompanhamento, do responsável', () => {
  const id = '4fa0e474-1f0d-4a52-9a6a-3f2b8c85e010'
  const inscricao = '5fb1f585-2a1e-4b63-8b7b-4a3c9d96f121'
  const followUp = `/institutions/enrollments/${inscricao}/follow-up`
  // O responsável lê o acompanhamento (só GET) e continua sem o espaço e sem o cartão da criança.
  expect(kidsMayAccess(parent, followUp, 'GET', 'pai')).toBe(true)
  expect(kidsMayAccess(parent, `/institutions/enrollments/${inscricao}`, 'GET', 'pai')).toBe(true)
  for (const [method, path] of [
    ['POST', followUp],
    ['GET', `${followUp}/x`],
    ['GET', '/institutions/enrollments/nao-e-uuid/follow-up'],
    ['GET', '/institutions/me/plans'],
    ['GET', '/institutions/space'],
    ['GET', `/institutions/space/${id}`],
    ['GET', `/institutions/space/${id}/children`],
    ['POST', `/institutions/space/${id}/enrollments/${inscricao}/end`],
  ] as const)
    expect({ path, method, pai: kidsMayAccess(parent, path, method, 'pai') }).toEqual({
      path,
      method,
      pai: false,
    })
  // O aluno lê só o GET exato do cartão do plano: nada do espaço, do acompanhamento nem das
  // internas novas (também em caminho torto).
  expect(kidsMayAccess(student, '/institutions/me/plans', 'GET', 'crianca')).toBe(true)
  for (const [method, path] of [
    ['POST', '/institutions/me/plans'],
    ['GET', '/institutions/me/plans/x'],
    ['GET', '/institutions/me'],
    ['GET', followUp],
    ['GET', '/institutions/space'],
    ['GET', `/institutions/space/${id}`],
    ['GET', `/institutions/space/${id}/overview`],
    ['GET', `/institutions//space/${id}`],
    ['POST', '/auth/internal/profiles/ages'],
    ['POST', '/members/internal/journey-levels'],
    ['POST', '/members//internal/journey-levels'],
  ] as const)
    expect({ path, method, crianca: kidsMayAccess(student, path, method, 'crianca') }).toEqual({
      path,
      method,
      crianca: false,
    })
})
