import { describe, expect, test } from 'bun:test'
import { TEAM_ADMIN_ROLES, TEAM_ROLES } from '@sistemazero/core/identity'
import realConfig from '../../gateway.config'
import { routeConfigSchema } from '../../src/infrastructure/config/gateway-config.schema'
import { institutionsGatewayFromEnv } from '../../src/infrastructure/config/institutions-routes'
import { RouteRegistry } from '../../src/infrastructure/routing/route-registry'

test('dashboard parental tem rota exata JWT somente leitura', () => {
  const registry = new RouteRegistry(
    realConfig.routes.map((route) => routeConfigSchema.parse(route)),
  )
  const path = '/members/parents/children/4fa0e474-1f0d-4a52-9a6a-3f2b8c85e010/dashboard'
  expect(registry.resolve('GET', path, 'v1')?.route).toMatchObject({
    id: 'members-guardian-dashboard',
    auth: { required: true, strategies: ['jwt'] },
    authorize: { statuses: ['active'] },
  })
  expect(registry.resolve('POST', path, 'v1')).toBeUndefined()
})

const r = (o: { id: string; methods: string[]; pathPattern: string }) =>
  routeConfigSchema.parse({ ...o, service: 'p' })

const registry = new RouteRegistry([
  r({ id: 'get', methods: ['GET'], pathPattern: '/payments/:id' }),
  r({ id: 'health', methods: ['GET'], pathPattern: '/payments/health' }),
  r({ id: 'list', methods: ['GET', 'POST'], pathPattern: '/payments' }),
  r({ id: 'my-list', methods: ['GET'], pathPattern: '/payments/my' }),
  r({ id: 'my-get', methods: ['GET'], pathPattern: '/payments/my/:id' }),
  r({ id: 'my-subscriptions', methods: ['GET'], pathPattern: '/payments/my/subscriptions' }),
  r({
    id: 'my-subscription-cancel',
    methods: ['DELETE'],
    pathPattern: '/payments/my/subscriptions/:id',
  }),
  // Assinaturas do funil (checkout recorrente): literal próprio, fora de /payments.
  r({ id: 'subscriptions-create', methods: ['POST'], pathPattern: '/subscriptions' }),
  r({ id: 'wild', methods: ['GET'], pathPattern: '/files/*' }),
  r({ id: 'members-courses', methods: ['GET'], pathPattern: '/members/courses' }),
  r({ id: 'members-course-detail', methods: ['GET'], pathPattern: '/members/courses/:slug' }),
  r({ id: 'gamification-me', methods: ['GET'], pathPattern: '/members/gamification/me' }),
  r({ id: 'avatar-get', methods: ['GET'], pathPattern: '/members/avatar' }),
  r({ id: 'avatar-equip', methods: ['PUT'], pathPattern: '/members/avatar' }),
  r({ id: 'avatar-buy', methods: ['POST'], pathPattern: '/members/avatar/parts/:partId/buy' }),
  r({ id: 'avatars-batch', methods: ['GET'], pathPattern: '/members/avatars' }),
  // Quota de IA por conta: consume do aluno (3 seg) + leitura admin (3 seg).
  r({ id: 'ai-usage-consume', methods: ['POST'], pathPattern: '/members/ai-usage/consume' }),
  r({ id: 'ai-usage-admin', methods: ['GET'], pathPattern: '/members/admin/ai-usage' }),
  r({ id: 'members-access', methods: ['GET'], pathPattern: '/members/access' }),
  // "Como fazer": wildcard do aluno e os dois do admin (leitura e escrita).
  r({ id: 'members-help-read', methods: ['GET'], pathPattern: '/members/help/*' }),
  r({ id: 'members-admin-help-read', methods: ['GET'], pathPattern: '/members/admin/help/*' }),
  r({
    id: 'members-admin-help-write',
    methods: ['POST', 'PATCH', 'PUT'],
    pathPattern: '/members/admin/help/*',
  }),
  r({ id: 'hub-thread-get', methods: ['GET'], pathPattern: '/hub/threads/:id' }),
  r({ id: 'hub-my-threads', methods: ['GET'], pathPattern: '/hub/my-threads' }),
  r({ id: 'room-get', methods: ['GET'], pathPattern: '/members/room' }),
  r({ id: 'room-save', methods: ['PUT'], pathPattern: '/members/room' }),
  r({ id: 'room-buy', methods: ['POST'], pathPattern: '/members/room/items/:itemId/buy' }),
  r({ id: 'missions-me', methods: ['GET'], pathPattern: '/members/gamification/missions/me' }),
  r({
    id: 'mission-claim',
    methods: ['POST'],
    pathPattern: '/members/gamification/missions/:slug/claim',
  }),
  r({
    id: 'freeze-buy',
    methods: ['POST'],
    pathPattern: '/members/gamification/streak-freeze/buy',
  }),
  r({ id: 'vacation', methods: ['PUT'], pathPattern: '/members/gamification/vacation' }),
  r({ id: 'league-me', methods: ['GET'], pathPattern: '/members/gamification/league/me' }),
  r({ id: 'ranking', methods: ['GET'], pathPattern: '/members/gamification/ranking' }),
  r({
    id: 'members-profile-public',
    methods: ['GET'],
    pathPattern: '/members/profiles/:profileId/public',
  }),
  r({ id: 'profile-select', methods: ['POST'], pathPattern: '/auth/profiles/:id/select' }),
  r({
    id: 'auth-internal-profile-public',
    methods: ['GET'],
    pathPattern: '/auth/internal/profiles/:id/public',
  }),
  r({ id: 'user-get', methods: ['GET'], pathPattern: '/auth/admin/users/:id' }),
  r({ id: 'user-delete', methods: ['DELETE'], pathPattern: '/auth/admin/users/:id' }),
  r({
    id: 'user-impersonate',
    methods: ['POST'],
    pathPattern: '/auth/admin/users/:id/impersonate',
  }),
  // Purga de usuário (exclusão em cascata): members explícito + hub explícito ganha
  // do wildcard `/hub/admin/*` por especificidade.
  r({
    id: 'members-member-detail',
    methods: ['GET'],
    pathPattern: '/members/admin/members/:userId',
  }),
  r({ id: 'members-purge', methods: ['DELETE'], pathPattern: '/members/admin/users/:id/data' }),
  r({
    id: 'ranking-admin',
    methods: ['GET'],
    pathPattern: '/members/admin/gamification/ranking',
  }),
  r({ id: 'hub-admin-write', methods: ['POST', 'PATCH', 'DELETE'], pathPattern: '/hub/admin/*' }),
  r({ id: 'hub-purge', methods: ['DELETE'], pathPattern: '/hub/admin/users/:id/data' }),
  // Recados (professor↔aluno): rotas do aluno (literais + :id) e wildcards do admin.
  r({ id: 'tt-list', methods: ['GET'], pathPattern: '/members/teacher-threads' }),
  r({ id: 'tt-unread', methods: ['GET'], pathPattern: '/members/teacher-threads/unread-count' }),
  r({ id: 'tt-get', methods: ['GET'], pathPattern: '/members/teacher-threads/:id' }),
  r({ id: 'tt-reply', methods: ['POST'], pathPattern: '/members/teacher-threads/:id/messages' }),
  r({ id: 'tt-read', methods: ['POST'], pathPattern: '/members/teacher-threads/:id/read' }),
  r({ id: 'tt-admin-read', methods: ['GET'], pathPattern: '/members/admin/teacher-threads/*' }),
  r({ id: 'tt-admin-write', methods: ['POST'], pathPattern: '/members/admin/teacher-threads/*' }),
  // Desafio do mês (Sala do Professor): wildcards read/write no literal `challenge`.
  r({ id: 'challenge-admin-read', methods: ['GET'], pathPattern: '/members/admin/challenge/*' }),
  r({
    id: 'challenge-admin-write',
    methods: ['PUT', 'POST', 'PATCH', 'DELETE'],
    pathPattern: '/members/admin/challenge/*',
  }),
  // Fila global de entregas (literal 3 seg) + wildcard da autoria p/ provar a não-colisão.
  r({
    id: 'studio-subs-global',
    methods: ['GET'],
    pathPattern: '/members/admin/studio-submissions',
  }),
  r({
    id: 'members-admin-courses-read',
    methods: ['GET'],
    pathPattern: '/members/admin/courses/*',
  }),
  ...realConfig.routes
    .filter(
      (route) =>
        route.pathPattern.startsWith('/members/pensa/') ||
        route.pathPattern.startsWith('/members/internal/pensa/'),
    )
    .map((route) => routeConfigSchema.parse(route)),
  // Indicações e bolsas: admin em wildcards (read/write por método) + internas
  // do funil (literais sob /referrals/internal) + o grant-manual do members.
  r({ id: 'referrals-admin-read', methods: ['GET'], pathPattern: '/referrals/admin/*' }),
  r({ id: 'referrals-admin-write', methods: ['POST', 'PATCH'], pathPattern: '/referrals/admin/*' }),
  ...realConfig.routes
    .filter(
      (route) =>
        route.id.startsWith('referrals-admin-') &&
        route.id !== 'referrals-admin-read' &&
        route.id !== 'referrals-admin-write',
    )
    .map((route) => routeConfigSchema.parse(route)),
  ...realConfig.routes
    .filter(
      (route) =>
        route.id.startsWith('referrals-internal-link') ||
        route.id === 'referrals-internal-redirects',
    )
    .map((route) => routeConfigSchema.parse(route)),
  ...realConfig.routes
    .filter((route) => route.id === 'catalog-product-get' || route.id === 'catalog-product-by-sku')
    .map((route) => routeConfigSchema.parse(route)),
  r({
    id: 'referrals-internal-code',
    methods: ['GET'],
    pathPattern: '/referrals/internal/codes/:code',
  }),
  r({
    id: 'referrals-internal-invite',
    methods: ['POST'],
    pathPattern: '/referrals/internal/ambassadors/by-token/:token/invites',
  }),
  r({
    id: 'members-webhook-grant-manual',
    methods: ['POST'],
    pathPattern: '/members/webhooks/grant-manual',
  }),
  r({ id: 'members-webhook-grant', methods: ['POST'], pathPattern: '/members/webhooks/grant' }),
])

describe('RouteRegistry', () => {
  test('rota estática vence param (longest-prefix/specificity)', () => {
    expect(registry.resolve('GET', '/payments/health', 'v1')?.route.id).toBe('health')
  })

  test('/payments/my (JWT) NÃO cai na rota HMAC /payments/:id', () => {
    // Crítico p/ o app community: literal `my` vence o param `:id`; sem isso a
    // lista de compras exigiria assinatura HMAC (quebra o self-service).
    expect(registry.resolve('GET', '/payments/my', 'v1')?.route.id).toBe('my-list')
    const detail = registry.resolve('GET', '/payments/my/abc-123', 'v1')
    expect(detail?.route.id).toBe('my-get')
    expect(detail?.params.id).toBe('abc-123')
    // Ids comuns continuam caindo na rota consumer.
    expect(registry.resolve('GET', '/payments/uuid-qualquer', 'v1')?.route.id).toBe('get')
  })

  test('/payments/my/subscriptions (literal) VENCE /payments/my/:id (param)', () => {
    // "Minhas assinaturas": sem a precedência, a lista cairia no detalhe de
    // compra com id "subscriptions" (400 de uuid no serviço).
    expect(registry.resolve('GET', '/payments/my/subscriptions', 'v1')?.route.id).toBe(
      'my-subscriptions',
    )
    const cancel = registry.resolve('DELETE', '/payments/my/subscriptions/sub-1', 'v1')
    expect(cancel?.route.id).toBe('my-subscription-cancel')
    expect(cancel?.params.id).toBe('sub-1')
    // O GET de detalhe de compra segue funcionando.
    expect(registry.resolve('GET', '/payments/my/abc-999', 'v1')?.route.id).toBe('my-get')
  })

  test('captura params', () => {
    const m = registry.resolve('GET', '/payments/123', 'v1')
    expect(m?.route.id).toBe('get')
    expect(m?.params.id).toBe('123')
  })

  test('rota exata e filtro por método', () => {
    expect(registry.resolve('GET', '/payments', 'v1')?.route.id).toBe('list')
    expect(registry.resolve('POST', '/payments', 'v1')?.route.id).toBe('list')
    expect(registry.resolve('DELETE', '/payments', 'v1')).toBeUndefined()
  })

  test('POST /subscriptions (checkout recorrente) resolve na própria rota', () => {
    expect(registry.resolve('POST', '/subscriptions', 'v1')?.route.id).toBe('subscriptions-create')
    // Só o POST é exposto; GET/DELETE de assinatura do consumer não existem na borda.
    expect(registry.resolve('GET', '/subscriptions', 'v1')).toBeUndefined()
    expect(registry.resolve('DELETE', '/subscriptions/abc', 'v1')).toBeUndefined()
  })

  test('wildcard casa o resto', () => {
    const m = registry.resolve('GET', '/files/a/b/c.png', 'v1')
    expect(m?.route.id).toBe('wild')
    expect(m?.params['*']).toBe('a/b/c.png')
  })

  test('rota inexistente → undefined', () => {
    expect(registry.resolve('GET', '/unknown', 'v1')).toBeUndefined()
  })

  test('/auth/admin/users/:id/impersonate NÃO colide com /auth/admin/users/:id', () => {
    // O matcher exige nº igual de segmentos: 4 segmentos (impersonate) nunca caem
    // na rota de 3 (detalhe do usuário) — e vice-versa.
    const m = registry.resolve('POST', '/auth/admin/users/u-123/impersonate', 'v1')
    expect(m?.route.id).toBe('user-impersonate')
    expect(m?.params.id).toBe('u-123')
    expect(registry.resolve('GET', '/auth/admin/users/u-123', 'v1')?.route.id).toBe('user-get')
    // POST no detalhe (sem /impersonate) não existe → undefined.
    expect(registry.resolve('POST', '/auth/admin/users/u-123', 'v1')).toBeUndefined()
  })

  test('exclusão de usuário: DELETE distingue do GET pelo método; purgas resolvem certo', () => {
    // DELETE /auth/admin/users/:id (mesmo path do GET) cai no delete, não no get.
    expect(registry.resolve('DELETE', '/auth/admin/users/u-1', 'v1')?.route.id).toBe('user-delete')
    expect(registry.resolve('GET', '/auth/admin/users/u-1', 'v1')?.route.id).toBe('user-get')
    // Purga em members: 5 segmentos, não colide com /members/admin/members/:userId.
    expect(registry.resolve('DELETE', '/members/admin/users/u-1/data', 'v1')?.route.id).toBe(
      'members-purge',
    )
    // Purga em hub: rota EXPLÍCITA vence o wildcard /hub/admin/* por especificidade.
    const hubPurge = registry.resolve('DELETE', '/hub/admin/users/u-1/data', 'v1')
    expect(hubPurge?.route.id).toBe('hub-purge')
    expect(hubPurge?.params.id).toBe('u-1')
    // Outro DELETE admin do hub (não-users) segue caindo no wildcard.
    expect(registry.resolve('DELETE', '/hub/admin/channels/c-1', 'v1')?.route.id).toBe(
      'hub-admin-write',
    )
  })

  test('/members/gamification/me resolve na rota própria (não colide com /members/courses/:slug)', () => {
    expect(registry.resolve('GET', '/members/gamification/me', 'v1')?.route.id).toBe(
      'gamification-me',
    )
    expect(registry.resolve('GET', '/members/courses/meu-curso', 'v1')?.route.id).toBe(
      'members-course-detail',
    )
    // Sem POST/PUT declarados → método não exposto.
    expect(registry.resolve('POST', '/members/gamification/me', 'v1')).toBeUndefined()
  })

  test('/members/avatar resolve por método; /parts/:id/buy (4 seg) não colide', () => {
    expect(registry.resolve('GET', '/members/avatar', 'v1')?.route.id).toBe('avatar-get')
    expect(registry.resolve('PUT', '/members/avatar', 'v1')?.route.id).toBe('avatar-equip')
    const buy = registry.resolve('POST', '/members/avatar/parts/cabelo-cacheado/buy', 'v1')
    expect(buy?.route.id).toBe('avatar-buy')
    expect(buy?.params.partId).toBe('cabelo-cacheado')
    // 2 segmentos (avatar) nunca caem no buy de 4 segmentos.
    expect(registry.resolve('POST', '/members/avatar', 'v1')).toBeUndefined()
  })

  test('/members/avatars (lote, com "s") é literal distinto de /members/avatar', () => {
    expect(registry.resolve('GET', '/members/avatars', 'v1')?.route.id).toBe('avatars-batch')
    // "avatars" ≠ "avatar": o lote nunca é confundido com o get do próprio avatar.
    expect(registry.resolve('GET', '/members/avatar', 'v1')?.route.id).toBe('avatar-get')
  })

  test('"Como fazer": o wildcard cobre lista, slug, id e ação, sem invadir os vizinhos', () => {
    expect(registry.resolve('GET', '/members/help/tutorials', 'v1')?.route.id).toBe(
      'members-help-read',
    )
    expect(registry.resolve('GET', '/members/help/tutorials/pinta-camada', 'v1')?.route.id).toBe(
      'members-help-read',
    )
    expect(registry.resolve('GET', '/members/help/collections', 'v1')?.route.id).toBe(
      'members-help-read',
    )
    // A criança não escreve.
    expect(registry.resolve('POST', '/members/help/tutorials', 'v1')).toBeUndefined()
    const id = '3d1c2f5e-7b8a-4c9d-8e0f-1a2b3c4d5e6f'
    expect(registry.resolve('GET', `/members/admin/help/tutorials/${id}`, 'v1')?.route.id).toBe(
      'members-admin-help-read',
    )
    expect(
      registry.resolve('POST', `/members/admin/help/tutorials/${id}/publish`, 'v1')?.route.id,
    ).toBe('members-admin-help-write')
    expect(registry.resolve('PUT', '/members/admin/help/collections/order', 'v1')?.route.id).toBe(
      'members-admin-help-write',
    )
    expect(registry.resolve('DELETE', `/members/admin/help/tutorials/${id}`, 'v1')).toBeUndefined()
    // `/members/access` e `/members/admin/ai-usage` continuam nos donos.
    expect(registry.resolve('GET', '/members/access', 'v1')?.route.id).toBe('members-access')
    expect(registry.resolve('GET', '/members/admin/ai-usage', 'v1')?.route.id).toBe(
      'ai-usage-admin',
    )
  })

  test('quota de IA: /members/ai-usage/consume e /members/admin/ai-usage resolvem certo', () => {
    expect(registry.resolve('POST', '/members/ai-usage/consume', 'v1')?.route.id).toBe(
      'ai-usage-consume',
    )
    // Literal `ai-usage` não colide com `/members/access` nem `/members/avatar*`.
    expect(registry.resolve('GET', '/members/access', 'v1')?.route.id).toBe('members-access')
    // A leitura admin (3 seg) não cai em /members/admin/members/:userId.
    expect(registry.resolve('GET', '/members/admin/ai-usage', 'v1')?.route.id).toBe(
      'ai-usage-admin',
    )
    expect(registry.resolve('GET', '/members/admin/members/u-1', 'v1')?.route.id).toBe(
      'members-member-detail',
    )
    // Métodos não declarados não são expostos.
    expect(registry.resolve('GET', '/members/ai-usage/consume', 'v1')).toBeUndefined()
    expect(registry.resolve('POST', '/members/admin/ai-usage', 'v1')).toBeUndefined()
  })

  test('/hub/my-threads (literal) não colide com /hub/threads/:id', () => {
    expect(registry.resolve('GET', '/hub/my-threads', 'v1')?.route.id).toBe('hub-my-threads')
    const t = registry.resolve('GET', '/hub/threads/abc-123', 'v1')
    expect(t?.route.id).toBe('hub-thread-get')
    expect(t?.params.id).toBe('abc-123')
  })

  test('/members/room resolve por método; /items/:id/buy (4 seg) não colide', () => {
    expect(registry.resolve('GET', '/members/room', 'v1')?.route.id).toBe('room-get')
    expect(registry.resolve('PUT', '/members/room', 'v1')?.route.id).toBe('room-save')
    const buy = registry.resolve('POST', '/members/room/items/sofa/buy', 'v1')
    expect(buy?.route.id).toBe('room-buy')
    expect(buy?.params.itemId).toBe('sofa')
  })

  test('missões: /missions/me (estático) vence /missions/:slug/claim; rotas distintas', () => {
    expect(registry.resolve('GET', '/members/gamification/missions/me', 'v1')?.route.id).toBe(
      'missions-me',
    )
    const claim = registry.resolve('POST', '/members/gamification/missions/daily-quiz/claim', 'v1')
    expect(claim?.route.id).toBe('mission-claim')
    expect(claim?.params.slug).toBe('daily-quiz')
    expect(
      registry.resolve('POST', '/members/gamification/streak-freeze/buy', 'v1')?.route.id,
    ).toBe('freeze-buy')
    expect(registry.resolve('PUT', '/members/gamification/vacation', 'v1')?.route.id).toBe(
      'vacation',
    )
    expect(registry.resolve('GET', '/members/gamification/league/me', 'v1')?.route.id).toBe(
      'league-me',
    )
    expect(registry.resolve('GET', '/members/gamification/ranking', 'v1')?.route.id).toBe('ranking')
    expect(registry.resolve('GET', '/members/admin/gamification/ranking', 'v1')?.route.id).toBe(
      'ranking-admin',
    )
    expect(registry.resolve('POST', '/members/gamification/ranking', 'v1')).toBeUndefined()
  })

  test('recados do aluno: literal unread-count vence :id; reply/read por sufixo', () => {
    expect(registry.resolve('GET', '/members/teacher-threads', 'v1')?.route.id).toBe('tt-list')
    expect(registry.resolve('GET', '/members/teacher-threads/unread-count', 'v1')?.route.id).toBe(
      'tt-unread',
    )
    const get = registry.resolve('GET', '/members/teacher-threads/th-1', 'v1')
    expect(get?.route.id).toBe('tt-get')
    expect(get?.params.id).toBe('th-1')
    expect(registry.resolve('POST', '/members/teacher-threads/th-1/messages', 'v1')?.route.id).toBe(
      'tt-reply',
    )
    expect(registry.resolve('POST', '/members/teacher-threads/th-1/read', 'v1')?.route.id).toBe(
      'tt-read',
    )
  })

  test('recados do professor: wildcard cobre lista/by-context/:id sem colidir com members-admin', () => {
    // Cauda vazia: o wildcard casa o próprio /teacher-threads (lista + criação).
    expect(registry.resolve('GET', '/members/admin/teacher-threads', 'v1')?.route.id).toBe(
      'tt-admin-read',
    )
    expect(registry.resolve('POST', '/members/admin/teacher-threads', 'v1')?.route.id).toBe(
      'tt-admin-write',
    )
    expect(
      registry.resolve('GET', '/members/admin/teacher-threads/by-context', 'v1')?.route.id,
    ).toBe('tt-admin-read')
    expect(
      registry.resolve('POST', '/members/admin/teacher-threads/th-1/messages', 'v1')?.route.id,
    ).toBe('tt-admin-write')
    // Não rouba a ficha do aluno (/members/admin/members/:userId).
    expect(registry.resolve('GET', '/members/admin/members/u-1', 'v1')?.route.id).toBe(
      'members-member-detail',
    )
  })

  test('desafio do mês: wildcard cobre months/themes sem colidir com a ficha do aluno', () => {
    expect(registry.resolve('GET', '/members/admin/challenge/months', 'v1')?.route.id).toBe(
      'challenge-admin-read',
    )
    expect(registry.resolve('PUT', '/members/admin/challenge/months/2026-08', 'v1')?.route.id).toBe(
      'challenge-admin-write',
    )
    expect(
      registry.resolve('DELETE', '/members/admin/challenge/months/2026-08', 'v1')?.route.id,
    ).toBe('challenge-admin-write')
    expect(registry.resolve('POST', '/members/admin/challenge/themes', 'v1')?.route.id).toBe(
      'challenge-admin-write',
    )
    expect(registry.resolve('PATCH', '/members/admin/challenge/themes/t-1', 'v1')?.route.id).toBe(
      'challenge-admin-write',
    )
    // A ficha do aluno segue no param dela.
    expect(registry.resolve('GET', '/members/admin/members/u-1', 'v1')?.route.id).toBe(
      'members-member-detail',
    )
  })

  test('fila global de entregas: literal vence e não colide com autoria/ficha', () => {
    expect(registry.resolve('GET', '/members/admin/studio-submissions', 'v1')?.route.id).toBe(
      'studio-subs-global',
    )
    // A autoria segue no wildcard e a ficha do aluno no param.
    expect(registry.resolve('GET', '/members/admin/courses/c-1', 'v1')?.route.id).toBe(
      'members-admin-courses-read',
    )
    expect(registry.resolve('GET', '/members/admin/members/u-1', 'v1')?.route.id).toBe(
      'members-member-detail',
    )
  })

  test('perfil público: /members/profiles/:id/public e /auth/internal/profiles/:id/public', () => {
    const m = registry.resolve('GET', '/members/profiles/abc-123/public', 'v1')
    expect(m?.route.id).toBe('members-profile-public')
    expect(m?.params.profileId).toBe('abc-123')
    // O auth-internal (5 seg) não colide com /auth/profiles/:id/select (4 seg).
    const a = registry.resolve('GET', '/auth/internal/profiles/abc-123/public', 'v1')
    expect(a?.route.id).toBe('auth-internal-profile-public')
    expect(a?.params.id).toBe('abc-123')
    expect(registry.resolve('POST', '/auth/profiles/abc-123/select', 'v1')?.route.id).toBe(
      'profile-select',
    )
  })

  test('Pensa canonical routes isolate public commands and HMAC capabilities', () => {
    for (const method of ['GET', 'POST']) {
      expect(registry.resolve(method, '/members/pensa/projects/p-1/messages', 'v1')?.route.id).toBe(
        'members-pensa-messages',
      )
    }
    expect(registry.resolve('POST', '/members/pensa/projects/join', 'v1')?.route.id).toBe(
      'members-pensa-join',
    )
    expect(registry.resolve('PATCH', '/members/pensa/projects/p-1', 'v1')?.route.id).toBe(
      'members-pensa-project',
    )
    expect(registry.resolve('PATCH', '/members/pensa/projects/p-1/draft', 'v1')).toBeUndefined()
    expect(
      registry.resolve('POST', '/members/internal/pensa/projects/p-1/draft/edit', 'v1')?.route.auth,
    ).toMatchObject({ strategies: ['hmac'] })
    expect(
      registry.resolve('GET', '/members/pensa/projects/p-1/team-art/m-1/s-1/download', 'v1')
        ?.params,
    ).toMatchObject({ projectId: 'p-1', missionId: 'm-1', slotId: 's-1' })
    expect(
      registry.resolve('POST', '/members/internal/pensa/projects/p-1/view', 'v1')?.route.auth,
    ).toMatchObject({ strategies: ['hmac'], allowedConsumers: ['member-shell'] })
    expect(
      registry.resolve('POST', '/members/internal/pensa/rewards/work', 'v1')?.route,
    ).toMatchObject({ id: 'members-pensa-rewards-work', rateLimit: { by: 'principal' } })
    for (const path of [
      '/members/pensa/v2/projects',
      '/members/pensa/projects/p-1/cycles',
      '/members/pensa/cycles/c-1/advance',
      '/members/pensa/tasks/t-1/progress',
    ]) {
      expect(registry.resolve('POST', path, 'v1')).toBeUndefined()
      expect(registry.resolve('GET', path, 'v1')).toBeUndefined()
    }
    expect(registry.resolve('GET', '/members/courses/pensa', 'v1')?.route.id).toBe(
      'members-course-detail',
    )
  })

  test('showcase-thread-studio (kid-driven) NÃO colide com showcase-thread', () => {
    // Dois literais distintos de 3 segmentos — o matcher resolve cada um no seu id.
    const reg = new RouteRegistry([
      r({ id: 'sc', methods: ['POST'], pathPattern: '/hub/internal/showcase-thread' }),
      r({
        id: 'sc-studio',
        methods: ['POST'],
        pathPattern: '/hub/internal/showcase-thread-studio',
      }),
    ])
    expect(reg.resolve('POST', '/hub/internal/showcase-thread', 'v1')?.route.id).toBe('sc')
    expect(reg.resolve('POST', '/hub/internal/showcase-thread-studio', 'v1')?.route.id).toBe(
      'sc-studio',
    )
  })

  test('referrals: admin wildcard por método; internas não caem no wildcard; grant-manual ≠ grant', () => {
    expect(registry.resolve('GET', '/referrals/admin/campaigns', 'v1')?.route.id).toBe(
      'referrals-admin-read',
    )
    expect(registry.resolve('GET', '/referrals/admin/campaigns/abc', 'v1')?.route.id).toBe(
      'referrals-admin-read',
    )
    expect(registry.resolve('POST', '/referrals/admin/campaigns', 'v1')?.route.id).toBe(
      'referrals-admin-write',
    )
    expect(registry.resolve('PATCH', '/referrals/admin/campaigns/abc', 'v1')?.route.id).toBe(
      'referrals-admin-write',
    )
    expect(
      registry.resolve('POST', '/referrals/admin/campaigns/abc/duplicate', 'v1')?.route.id,
    ).toBe('referrals-admin-write')
    // Admin: o MESMO wildcard separado por método (leitura staff+ × escrita admin+).
    expect(registry.resolve('GET', '/referrals/admin/ambassadors', 'v1')?.route.id).toBe(
      'referrals-admin-read',
    )
    expect(registry.resolve('POST', '/referrals/admin/ambassadors', 'v1')?.route.id).toBe(
      'referrals-admin-write',
    )
    expect(registry.resolve('PATCH', '/referrals/admin/ambassadors/abc', 'v1')?.route.id).toBe(
      'referrals-admin-write',
    )
    // Internas do funil: prefixo /referrals/internal é literal distinto do /admin.
    const code = registry.resolve('GET', '/referrals/internal/codes/vo-x7k2', 'v1')
    expect(code?.route.id).toBe('referrals-internal-code')
    expect(code?.params.code).toBe('vo-x7k2')
    expect(
      registry.resolve('POST', '/referrals/internal/ambassadors/by-token/tok123/invites', 'v1')
        ?.route.id,
    ).toBe('referrals-internal-invite')
    // Origem das vendas (e-mails + faturamento): literais admin+ vencem o wildcard staff+.
    for (const [path, id] of [
      ['/referrals/admin/origins', 'referrals-admin-origins-read'],
      ['/referrals/admin/acquisitions', 'referrals-admin-acquisitions-read'],
      ['/referrals/admin/campaigns/c1/results', 'referrals-admin-campaign-results-read'],
      ['/referrals/admin/ambassadors/a1/results', 'referrals-admin-ambassador-results-read'],
      ['/referrals/admin/conversions', 'referrals-admin-conversions-read'],
    ] as const)
      expect(registry.resolve('GET', path, 'v1')?.route.id).toBe(id)
    expect(registry.resolve('GET', '/referrals/admin/ambassador-offers', 'v1')?.route.id).toBe(
      'referrals-admin-read',
    )
    expect(registry.resolve('PUT', '/referrals/admin/ambassador-offers', 'v1')?.route.id).toBe(
      'referrals-admin-ambassador-offers-write',
    )
    // Links `/i/` do funil: um, dois ou três segmentos depois de /links.
    expect(registry.resolve('GET', '/referrals/internal/links/mari-x7k2', 'v1')?.route.id).toBe(
      'referrals-internal-link',
    )
    expect(
      registry.resolve('GET', '/referrals/internal/links/mari-x7k2/desafio', 'v1')?.route.id,
    ).toBe('referrals-internal-link-offer')
    expect(
      registry.resolve('GET', '/referrals/internal/links/mari-x7k2/desafio/pagamento', 'v1')?.route
        .id,
    ).toBe('referrals-internal-link-target')
    expect(registry.resolve('GET', '/referrals/internal/redirects', 'v1')?.route.id).toBe(
      'referrals-internal-redirects',
    )
    // Produto pelo SKU (página de venda do funil) e pelo slug, sem um engolir o outro.
    expect(
      registry.resolve('GET', '/catalog/products/by-sku/cade-todo-mundo', 'v1')?.route.id,
    ).toBe('catalog-product-by-sku')
    expect(registry.resolve('GET', '/catalog/products/cade-todo-mundo', 'v1')?.route.id).toBe(
      'catalog-product-get',
    )
    // O literal `grant-manual` NUNCA cai no `grant` (segmento distinto).
    expect(registry.resolve('POST', '/members/webhooks/grant-manual', 'v1')?.route.id).toBe(
      'members-webhook-grant-manual',
    )
    expect(registry.resolve('POST', '/members/webhooks/grant', 'v1')?.route.id).toBe(
      'members-webhook-grant',
    )
  })

  test('%-encoding malformado num param NÃO lança (vira o valor bruto, não 500)', () => {
    // decodeURIComponent('%zz') lançaria URIError → o pipeline viraria 500 +
    // log de erro alertável a cada request de scanner. O valor fica como veio.
    const m = registry.resolve('GET', '/payments/%zz', 'v1')
    expect(m?.route.id).toBe('get')
    expect(m?.params.id).toBe('%zz')
    // Encoding válido segue decodificado normalmente.
    expect(registry.resolve('GET', '/payments/a%20b', 'v1')?.params.id).toBe('a b')
  })
})

test('Lote 7: "começaram o curso do presente" é POST staff+ do members, com corpo pequeno', () => {
  const registry = new RouteRegistry(
    realConfig.routes.map((route) => routeConfigSchema.parse(route)),
  )
  const route = registry.resolve('POST', '/members/admin/course-starts', 'v1')?.route
  expect(route).toMatchObject({
    id: 'members-admin-course-starts',
    service: 'members',
    authorize: { roles: ['superadmin', 'admin', 'staff'] },
  })
  expect(registry.resolve('GET', '/members/admin/course-starts', 'v1')?.route.id).not.toBe(
    'members-admin-course-starts',
  )
})

test('Famílias e Escolas, lote 2: chaves dos pais por criança, conta ativa e sem papel', () => {
  const registry = new RouteRegistry(
    realConfig.routes.map((route) => routeConfigSchema.parse(route)),
  )
  const path = '/members/parents/children/4fa0e474-1f0d-4a52-9a6a-3f2b8c85e010/controls'
  const get = registry.resolve('GET', path, 'v1')
  expect(get?.route).toMatchObject({
    id: 'members-parent-child-controls-get',
    service: 'members',
    authorize: { statuses: ['active'] },
  })
  expect(get?.route.authorize?.roles).toBeUndefined()
  expect(get?.params.profileId).toBe('4fa0e474-1f0d-4a52-9a6a-3f2b8c85e010')
  const put = registry.resolve('PUT', path, 'v1')?.route
  expect(put).toMatchObject({ id: 'members-parent-child-controls-put', service: 'members' })
  expect(put?.maxBodyBytes).toBeGreaterThan(0)
  expect(registry.resolve('POST', path, 'v1')?.route.id).toBeUndefined()
})

test('progresso parental por guarda tem rota própria JWT somente leitura e permanece fechado à criança', () => {
  const registry = new RouteRegistry(
    realConfig.routes.map((route) => routeConfigSchema.parse(route)),
  )
  const path =
    '/members/parents/children/4fa0e474-1f0d-4a52-9a6a-3f2b8c85e010/courses/5fa0e474-1f0d-4a52-9a6a-3f2b8c85e010/progress'
  const match = registry.resolve('GET', path, 'v1')
  expect(match?.route).toMatchObject({
    id: 'members-guardian-course-progress',
    service: 'members',
    auth: { required: true, strategies: ['jwt'] },
    authorize: { statuses: ['active'] },
  })
  expect(match?.params).toEqual({
    profileId: '4fa0e474-1f0d-4a52-9a6a-3f2b8c85e010',
    courseId: '5fa0e474-1f0d-4a52-9a6a-3f2b8c85e010',
  })
  expect(registry.resolve('POST', path, 'v1')).toBeUndefined()
})

test('Famílias e Escolas, lote 4: tempo de uso (batimento, leitura do dia e a dos pais)', () => {
  const registry = new RouteRegistry(
    realConfig.routes.map((route) => routeConfigSchema.parse(route)),
  )
  const heartbeat = registry.resolve('POST', '/members/usage/heartbeat', 'v1')?.route
  expect(heartbeat).toMatchObject({ id: 'members-usage-heartbeat', service: 'members' })
  expect(heartbeat?.authorize?.roles).toBeUndefined()
  expect(heartbeat?.maxBodyBytes).toBeGreaterThan(0)
  expect(registry.resolve('GET', '/members/usage/today', 'v1')?.route.id).toBe(
    'members-usage-today',
  )
  const usage = '/members/parents/children/4fa0e474-1f0d-4a52-9a6a-3f2b8c85e010/usage'
  const parent = registry.resolve('GET', usage, 'v1')
  expect(parent?.route.id).toBe('members-parent-child-usage')
  expect(parent?.params.profileId).toBe('4fa0e474-1f0d-4a52-9a6a-3f2b8c85e010')
  expect(registry.resolve('PUT', usage, 'v1')?.route.id).toBeUndefined()
})

test('Famílias e Escolas, lote 6: a cobertura do Mapa de habilidades é da equipe e só leitura', () => {
  const registry = new RouteRegistry(
    realConfig.routes.map((route) => routeConfigSchema.parse(route)),
  )
  const route = registry.resolve('GET', '/members/admin/skills/coverage', 'v1')?.route
  expect(route).toMatchObject({
    id: 'members-admin-skills-coverage',
    service: 'members',
    authorize: { roles: ['superadmin', 'admin', 'staff'], statuses: ['active'] },
  })
  expect(registry.resolve('POST', '/members/admin/skills/coverage', 'v1')?.route.id).not.toBe(
    'members-admin-skills-coverage',
  )
})

test('Famílias e Escolas, lote 7: retorno da moderação e pedido de revisão, conta ativa e sem papel', () => {
  const registry = new RouteRegistry(
    realConfig.routes.map((route) => routeConfigSchema.parse(route)),
  )
  const id = '4fa0e474-1f0d-4a52-9a6a-3f2b8c85e010'
  for (const [method, path, routeId] of [
    ['GET', '/hub/my-moderation', 'hub-my-moderation'],
    ['POST', '/hub/my-moderation/seen', 'hub-my-moderation-seen'],
    ['POST', `/hub/threads/${id}/appeal`, 'hub-thread-appeal'],
    ['POST', `/hub/comments/${id}/appeal`, 'hub-comment-appeal'],
  ] as const) {
    const route = registry.resolve(method, path, 'v1')?.route
    expect(route).toMatchObject({
      id: routeId,
      service: 'hub',
      authorize: { statuses: ['active'] },
    })
    expect(route?.authorize?.roles).toBeUndefined()
  }
  // A fila dos pedidos cai nos curingas da equipe (ler staff+, decidir admin+).
  expect(registry.resolve('GET', '/hub/admin/appeals', 'v1')?.route.id).toBe('hub-admin-read')
  expect(registry.resolve('POST', `/hub/admin/appeals/${id}/resolve`, 'v1')?.route.id).toBe(
    'hub-admin-write',
  )
})

test('Famílias e Escolas, lote 15: cancelar da troca de plano não colide com a leitura da assinatura', () => {
  const registry = new RouteRegistry(
    realConfig.routes.map((route) => routeConfigSchema.parse(route)),
  )
  const id = '4fa0e474-1f0d-4a52-9a6a-3f2b8c85e010'
  const cancel = registry.resolve('POST', `/subscriptions/${id}/cancel`, 'v1')
  expect(cancel?.route).toMatchObject({
    id: 'member-checkout-subscription-cancel',
    service: 'payments',
    auth: { required: true, mode: 'any', strategies: ['hmac'], allowedConsumers: ['funnel'] },
    upstreamAuth: 'resign',
    timeoutMs: 35_000,
    rateLimit: { max: 120, by: 'principal' },
  })
  expect(cancel?.route.maxBodyBytes).toBeLessThanOrEqual(1024)
  // S2S: a trilha fica na auditoria de cancelamento do payments, não no `audit` da borda.
  expect(cancel?.route.audit).toBeUndefined()
  expect(cancel?.params.id).toBe(id)
  // A leitura continua no GET de sempre; o POST `/:id` e o GET `/:id/cancel` não existem.
  expect(registry.resolve('GET', `/subscriptions/${id}`, 'v1')?.route.id).toBe(
    'member-checkout-subscription-state',
  )
  expect(registry.resolve('GET', `/subscriptions/${id}/cancel`, 'v1')).toBeUndefined()
  expect(registry.resolve('POST', `/subscriptions/${id}`, 'v1')).toBeUndefined()
  expect(registry.resolve('DELETE', `/subscriptions/${id}`, 'v1')).toBeUndefined()
  // O checkout recorrente segue no POST exato.
  expect(registry.resolve('POST', '/subscriptions', 'v1')?.route.id).toBe(
    'payments-subscriptions-create',
  )
})

test('Famílias e Escolas, lote 16: o grant-manual aceita o institutions e as rotas da cortesia não colidem', () => {
  const grantManual = realConfig.routes.find((route) => route.id === 'members-webhook-grant-manual')
  expect((grantManual?.auth as { allowedConsumers?: string[] }).allowedConsumers).toEqual([
    'referrals',
    'institutions',
  ])
  const institutions = institutionsGatewayFromEnv(
    {
      INSTITUTIONS_URL: 'http://institutions.local:3016',
      INSTITUTIONS_INTERNAL_TOKEN: 'institutions-internal-qa-token',
    },
    { timeoutMs: 15_000 },
    () => {},
  )
  if (!institutions) throw new Error('com a URL o módulo deveria existir')
  const registry = new RouteRegistry(
    [...realConfig.routes, ...institutions.routes].map((route) => routeConfigSchema.parse(route)),
  )
  const id = '4fa0e474-1f0d-4a52-9a6a-3f2b8c85e010'
  const outro = '5fb1f585-2a1e-4b63-8b7b-4a3c9d96f121'
  const base = '/institutions/admin/institutions'
  for (const [method, path, routeId] of [
    // `/:id/courtesy` (GET) não colide com `/:id/courtesies` (POST) nem com o recount.
    ['GET', `${base}/${id}/courtesy`, 'institutions-admin-courtesy-get'],
    ['POST', `${base}/${id}/courtesies`, 'institutions-admin-courtesy-indicate'],
    ['POST', `${base}/${id}/courtesy/recount`, 'institutions-admin-courtesy-recount'],
    ['POST', `${base}/${id}/courtesies/${outro}/cancel`, 'institutions-admin-courtesy-cancel'],
    ['POST', `${base}/${id}/courtesies/${outro}/stop`, 'institutions-admin-courtesy-stop'],
    // As de antes da equipe continuam onde estavam.
    ['GET', `${base}/${id}`, 'institutions-admin-get'],
    ['GET', `${base}/${id}/people`, 'institutions-admin-people-list'],
    // O espaço da instituição (o literal `space` no segundo segmento) e a família.
    ['GET', `/institutions/space/${id}/courtesy`, 'institutions-space-courtesy-get'],
    ['POST', `/institutions/space/${id}/courtesies`, 'institutions-space-courtesy-indicate'],
    [
      'POST',
      `/institutions/space/${id}/courtesies/${outro}/cancel`,
      'institutions-space-courtesy-cancel',
    ],
    [
      'POST',
      `/institutions/space/${id}/courtesies/${outro}/stop`,
      'institutions-space-courtesy-stop',
    ],
    ['POST', `/institutions/enrollments/${id}/courtesy`, 'institutions-enrollment-courtesy'],
    ['POST', `/institutions/enrollments/${id}/end`, 'institutions-enrollment-end'],
    ['GET', `/institutions/enrollments/${id}`, 'institutions-enrollment-get'],
    // A interna dos pagantes não colide com as outras internas do members.
    ['POST', '/members/internal/families/code-plan-payers', 'members-internal-code-plan-payers'],
    ['GET', '/members/internal/commerce/access', 'member-commerce-internal-access'],
    ['POST', '/members/webhooks/grant-manual', 'members-webhook-grant-manual'],
  ] as const)
    expect(registry.resolve(method, path, 'v1')?.route.id).toBe(routeId)
  for (const [method, path] of [
    ['GET', `${base}/${id}/courtesies`],
    ['POST', `${base}/${id}/courtesy`],
    ['GET', `/institutions/space/${id}/courtesies`],
    ['POST', `/institutions/space/${id}/courtesy`],
    ['GET', `/institutions/enrollments/${id}/courtesy`],
    ['GET', '/members/internal/families/code-plan-payers'],
  ] as const)
    expect(registry.resolve(method, path, 'v1')).toBeUndefined()
})

test('Famílias e Escolas, lote 14: as rotas da inscrição pelo código não colidem com as reais', () => {
  const institutions = institutionsGatewayFromEnv(
    {
      INSTITUTIONS_URL: 'http://institutions.local:3016',
      INSTITUTIONS_INTERNAL_TOKEN: 'institutions-internal-qa-token',
    },
    { timeoutMs: 15_000 },
    () => {},
  )
  if (!institutions) throw new Error('com a URL o módulo deveria existir')
  const registry = new RouteRegistry(
    [...realConfig.routes, ...institutions.routes].map((route) => routeConfigSchema.parse(route)),
  )
  const id = '4fa0e474-1f0d-4a52-9a6a-3f2b8c85e010'
  for (const [method, path, routeId] of [
    // O literal `options` vence o `:id` no GET.
    ['GET', '/institutions/enrollments/options', 'institutions-enrollment-options'],
    ['GET', `/institutions/enrollments/${id}`, 'institutions-enrollment-get'],
    ['GET', '/institutions/enrollments', 'institutions-enrollment-list'],
    // O POST exato e os POST de `/:id/child|end`.
    ['POST', '/institutions/enrollments', 'institutions-enrollment-create'],
    ['POST', `/institutions/enrollments/${id}/child`, 'institutions-enrollment-child'],
    ['POST', `/institutions/enrollments/${id}/end`, 'institutions-enrollment-end'],
    ['POST', '/institutions/codes/lookup', 'institutions-code-lookup'],
    ['POST', '/institutions/internal/codes/lookup', 'institutions-internal-code-lookup'],
    ['POST', '/institutions/internal/enrollments/check', 'institutions-internal-enrollment-check'],
    [
      'POST',
      '/institutions/internal/enrollments/confirm',
      'institutions-internal-enrollment-confirm',
    ],
    // `/auth/internal/profiles` (POST exato) não colide com o perfil público (GET) nem com o dono.
    ['POST', '/auth/internal/profiles', 'auth-internal-profiles-create'],
    ['POST', '/auth/internal/profiles/ownership', 'auth-internal-profiles-ownership'],
    ['GET', `/auth/internal/profiles/${id}/public`, 'auth-internal-profile-public'],
  ] as const)
    expect(registry.resolve(method, path, 'v1')?.route.id).toBe(routeId)
  // O que não foi declarado continua sem rota.
  for (const [method, path] of [
    ['POST', '/institutions/enrollments/options'],
    ['GET', `/institutions/enrollments/${id}/end`],
    ['DELETE', `/institutions/enrollments/${id}`],
    ['GET', '/auth/internal/profiles'],
  ] as const)
    expect(registry.resolve(method, path, 'v1')).toBeUndefined()
})

test('Famílias e Escolas, lote 17: as rotas do mural na config real e no módulo não colidem', () => {
  const hubToken = [
    {
      type: 'header-inject' as const,
      options: { headers: { 'x-internal-token': 'h'.repeat(20) } },
    },
  ]
  const institutions = institutionsGatewayFromEnv(
    {
      INSTITUTIONS_URL: 'http://institutions.local:3016',
      INSTITUTIONS_INTERNAL_TOKEN: 'institutions-internal-qa-token',
    },
    { timeoutMs: 15_000 },
    () => {},
    { hubTransforms: hubToken },
  )
  if (!institutions) throw new Error('com a URL o módulo deveria existir')
  const ids = new Set(realConfig.routes.map((route) => route.id))
  expect(institutions.routes.filter((route) => ids.has(route.id))).toEqual([])
  const registry = new RouteRegistry(
    [...realConfig.routes, ...institutions.routes].map((route) => routeConfigSchema.parse(route)),
  )
  // Config real: `my-walls` (aluno, conta ativa, 300/min) e `showcase-move` (a régua das rotas de
  // publicação, molde do `showcase-source`).
  const walls = registry.resolve('GET', '/hub/my-walls', 'v1')?.route
  expect(walls).toMatchObject({
    id: 'hub-my-walls',
    service: 'hub',
    auth: { required: true, mode: 'any', strategies: ['jwt'] },
    authorize: { statuses: ['active'] },
    rateLimit: { max: 300, by: 'principal' },
  })
  expect(walls?.authorize?.roles).toBeUndefined()
  const source = registry.resolve('POST', '/hub/internal/showcase-source', 'v1')?.route
  const move = registry.resolve('POST', '/hub/internal/showcase-move', 'v1')?.route
  expect(source?.id).toBe('hub-showcase-source')
  expect(move?.id).toBe('hub-showcase-move')
  expect(move?.service).toBe('hub')
  expect(move?.auth).toEqual({
    required: true,
    mode: 'all',
    strategies: ['jwt', 'hmac'],
    allowedConsumers: ['member-shell'],
  })
  expect(move?.authorize).toEqual({ statuses: ['active'] })
  expect(move?.rateLimit).toMatchObject({ max: 30, by: 'principal' })
  // A mesma régua do `showcase-source`: corpo e token interno do hub.
  expect(move?.maxBodyBytes).toBe(source?.maxBodyBytes)
  expect(move?.transforms).toEqual(source?.transforms)
  // O módulo: a sincronização (4 segmentos) e a moderação da instituição (6 segmentos).
  const id = '4fa0e474-1f0d-4a52-9a6a-3f2b8c85e010'
  const outro = '5fb1f585-2a1e-4b63-8b7b-4a3c9d96f121'
  for (const [method, path, routeId] of [
    ['PUT', `/hub/internal/institution-walls/${id}`, 'hub-internal-institution-wall-sync'],
    ['POST', `/hub/institution/${id}/threads/${outro}/hide`, 'hub-institution-thread-hide'],
    ['POST', `/hub/institution/${id}/comments/${outro}/hide`, 'hub-institution-comment-hide'],
    ['POST', `/institutions/enrollments/${id}/mural`, 'institutions-enrollment-mural'],
    ['GET', `/institutions/admin/institutions/${id}/mural`, 'institutions-admin-mural-get'],
    ['POST', `/institutions/admin/institutions/${id}/mural`, 'institutions-admin-mural-set'],
    ['GET', `/institutions/space/${id}/mural`, 'institutions-space-mural-get'],
    ['POST', `/institutions/space/${id}/mural`, 'institutions-space-mural-set'],
    // As vizinhas continuam onde estavam.
    ['GET', '/hub/my-threads', 'hub-my-threads'],
    ['GET', `/hub/threads/${id}`, 'hub-thread-get'],
    ['POST', `/hub/admin/threads/${id}/hide`, 'hub-admin-write'],
    ['POST', `/institutions/enrollments/${id}/courtesy`, 'institutions-enrollment-courtesy'],
    ['GET', `/institutions/space/${id}/courtesy`, 'institutions-space-courtesy-get'],
  ] as const)
    expect(registry.resolve(method, path, 'v1')?.route.id).toBe(routeId)
  for (const route of institutions.routes)
    if (route.service === 'hub') expect(route.transforms).toEqual(hubToken)
  for (const [method, path] of [
    ['POST', '/hub/my-walls'],
    ['GET', '/hub/internal/showcase-move'],
    ['GET', `/hub/internal/institution-walls/${id}`],
    ['PUT', '/hub/internal/institution-walls'],
    ['POST', `/hub/institution/${id}/threads/${outro}`],
    ['DELETE', `/hub/institution/${id}/threads/${outro}/hide`],
  ] as const)
    expect(registry.resolve(method, path, 'v1')).toBeUndefined()
})

test('Famílias e Escolas, lote 18: os conjuntos, a tarefa e as evidências não colidem com as reais', () => {
  const membersToken = [
    {
      type: 'header-inject' as const,
      options: { headers: { 'x-internal-token': 'm'.repeat(20) } },
    },
  ]
  const institutions = institutionsGatewayFromEnv(
    {
      INSTITUTIONS_URL: 'http://institutions.local:3016',
      INSTITUTIONS_INTERNAL_TOKEN: 'institutions-internal-qa-token',
    },
    { timeoutMs: 15_000 },
    () => {},
    { membersTransforms: membersToken },
  )
  if (!institutions) throw new Error('com a URL o módulo deveria existir')
  const ids = new Set(realConfig.routes.map((route) => route.id))
  expect(institutions.routes.filter((route) => ids.has(route.id))).toEqual([])
  const registry = new RouteRegistry(
    [...realConfig.routes, ...institutions.routes].map((route) => routeConfigSchema.parse(route)),
  )
  const id = '4fa0e474-1f0d-4a52-9a6a-3f2b8c85e010'
  const outro = '5fb1f585-2a1e-4b63-8b7b-4a3c9d96f121'
  const espaco = `/institutions/space/${id}/assignments`
  const base = '/institutions/admin/institutions'
  for (const [method, path, routeId] of [
    // A autoria dos conjuntos (config real): o curinga cobre a lista e a criação (cauda vazia), o
    // literal `courses` e o `:id`, e não invade `lessons/*`, `courses/*` nem `blocks/*`.
    ['GET', '/members/admin/lesson-sets', 'members-admin-lesson-sets-read'],
    ['GET', '/members/admin/lesson-sets/courses', 'members-admin-lesson-sets-read'],
    ['GET', `/members/admin/lesson-sets/${id}`, 'members-admin-lesson-sets-read'],
    ['POST', '/members/admin/lesson-sets', 'members-admin-lesson-sets-write'],
    ['PATCH', `/members/admin/lesson-sets/${id}`, 'members-admin-lesson-sets-write'],
    ['DELETE', `/members/admin/lesson-sets/${id}`, 'members-admin-lesson-sets-write'],
    ['GET', `/members/admin/lessons/${id}`, 'members-admin-lessons-read'],
    ['POST', `/members/admin/lessons/${id}/blocks`, 'members-admin-lessons-write'],
    ['GET', '/members/admin/courses', 'members-admin-courses-read'],
    ['PATCH', `/members/admin/courses/${id}`, 'members-admin-courses-write'],
    ['GET', `/members/admin/blocks/${id}/studio-submissions`, 'members-admin-blocks-read'],
    ['GET', '/members/admin/skills/coverage', 'members-admin-skills-coverage'],
    // As internas do members (módulo): a lista, o `:id` e as evidências são rotas distintas, e
    // não colidem com as outras internas.
    ['GET', '/members/internal/lesson-sets', 'members-internal-lesson-sets-list'],
    ['GET', `/members/internal/lesson-sets/${id}`, 'members-internal-lesson-set-get'],
    ['POST', '/members/internal/lesson-evidence', 'members-internal-lesson-evidence'],
    ['POST', '/members/internal/families/code-plan-payers', 'members-internal-code-plan-payers'],
    ['GET', '/members/internal/commerce/access', 'member-commerce-internal-access'],
    // O espaço: o literal `options` vence o `:assignmentId` no GET.
    ['GET', `${espaco}/options`, 'institutions-space-assignments-options'],
    ['GET', espaco, 'institutions-space-assignments-list'],
    ['POST', espaco, 'institutions-space-assignment-create'],
    ['GET', `${espaco}/${outro}`, 'institutions-space-assignment-get'],
    ['PATCH', `${espaco}/${outro}`, 'institutions-space-assignment-update'],
    ['POST', `${espaco}/${outro}/pass`, 'institutions-space-assignment-pass'],
    ['POST', `${espaco}/${outro}/end`, 'institutions-space-assignment-end'],
    ['GET', `/institutions/space/${id}/courtesy`, 'institutions-space-courtesy-get'],
    ['GET', `/institutions/space/${id}/mural`, 'institutions-space-mural-get'],
    // A lista da equipe não colide com as irmãs (`courtesy`, `mural`, `people`).
    ['GET', `${base}/${id}/assignments`, 'institutions-admin-assignments-get'],
    ['GET', `${base}/${id}/courtesy`, 'institutions-admin-courtesy-get'],
    ['GET', `${base}/${id}/mural`, 'institutions-admin-mural-get'],
    ['GET', `${base}/${id}/people`, 'institutions-admin-people-list'],
    ['GET', `${base}/${id}`, 'institutions-admin-get'],
  ] as const)
    expect({ method, path, id: registry.resolve(method, path, 'v1')?.route.id }).toEqual({
      method,
      path,
      id: routeId,
    })
  expect(registry.resolve('GET', `${espaco}/${outro}`, 'v1')?.params.assignmentId).toBe(outro)
  expect(registry.resolve('GET', `/members/internal/lesson-sets/${id}`, 'v1')?.params.id).toBe(id)
  // O que não foi declarado continua sem rota.
  for (const [method, path] of [
    ['PUT', `/members/admin/lesson-sets/${id}`],
    ['DELETE', `${espaco}/${outro}`],
    ['POST', `${espaco}/options`],
    ['GET', `${espaco}/${outro}/pass`],
    ['POST', `${base}/${id}/assignments`],
    ['POST', '/members/internal/lesson-sets'],
    ['GET', '/members/internal/lesson-evidence'],
  ] as const)
    expect({ method, path, route: registry.resolve(method, path, 'v1') }).toEqual({
      method,
      path,
      route: undefined,
    })
  // A config real: a leitura é da equipe; a escrita, só admin, com trilha e corpo de 64 KB.
  const read = realConfig.routes.find((route) => route.id === 'members-admin-lesson-sets-read')
  const write = realConfig.routes.find((route) => route.id === 'members-admin-lesson-sets-write')
  expect(read).toMatchObject({
    methods: ['GET'],
    pathPattern: '/members/admin/lesson-sets/*',
    service: 'members',
    auth: { required: true, mode: 'any', strategies: ['jwt'] },
    authorize: { roles: [...TEAM_ROLES], statuses: ['active'] },
    rateLimit: { max: 300, windowMs: 60_000, by: 'principal' },
  })
  expect(read?.audit).toBeUndefined()
  expect(write).toMatchObject({
    methods: ['POST', 'PATCH', 'DELETE'],
    pathPattern: '/members/admin/lesson-sets/*',
    service: 'members',
    auth: { required: true, mode: 'any', strategies: ['jwt'] },
    authorize: { roles: [...TEAM_ADMIN_ROLES], statuses: ['active'] },
    rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    maxBodyBytes: 64 * 1024,
    audit: {},
  })
  // O token interno do members, como as outras rotas de autoria.
  const courses = realConfig.routes.find((route) => route.id === 'members-admin-courses-write')
  expect(read?.transforms).toEqual(courses?.transforms)
  expect(write?.transforms).toEqual(courses?.transforms)
  for (const route of institutions.routes)
    if (route.service === 'members') expect(route.transforms).toEqual(membersToken)
})

test('Famílias e Escolas, lote 19: as rotas da área não colidem com as irmãs nem com as reais', () => {
  const institutions = institutionsGatewayFromEnv(
    {
      INSTITUTIONS_URL: 'http://institutions.local:3016',
      INSTITUTIONS_INTERNAL_TOKEN: 'institutions-internal-qa-token',
    },
    { timeoutMs: 15_000 },
    () => {},
  )
  if (!institutions) throw new Error('com a URL o módulo deveria existir')
  const ids = new Set(realConfig.routes.map((route) => route.id))
  expect(institutions.routes.filter((route) => ids.has(route.id))).toEqual([])
  const registry = new RouteRegistry(
    [...realConfig.routes, ...institutions.routes].map((route) => routeConfigSchema.parse(route)),
  )
  const id = '4fa0e474-1f0d-4a52-9a6a-3f2b8c85e010'
  const outro = '5fb1f585-2a1e-4b63-8b7b-4a3c9d96f121'
  const espaco = `/institutions/space/${id}`
  for (const [method, path, routeId] of [
    // O GET exato da lista e o espaço com o id, e as irmãs de 3 e 4 segmentos.
    ['GET', '/institutions/space', 'institutions-space-list'],
    ['GET', espaco, 'institutions-space-get'],
    ['GET', `${espaco}/overview`, 'institutions-space-overview'],
    ['GET', `${espaco}/children`, 'institutions-space-children'],
    ['GET', `${espaco}/professionals`, 'institutions-space-professionals'],
    ['GET', `${espaco}/courtesy`, 'institutions-space-courtesy-get'],
    ['GET', `${espaco}/mural`, 'institutions-space-mural-get'],
    ['GET', `${espaco}/assignments`, 'institutions-space-assignments-list'],
    ['GET', `${espaco}/assignments/options`, 'institutions-space-assignments-options'],
    // As crianças e a ficha de uma.
    ['GET', `${espaco}/children/${outro}`, 'institutions-space-child-get'],
    // Os convites do espaço e os de quem foi convidado (outro segundo segmento).
    ['POST', `${espaco}/invitations`, 'institutions-space-invitations-create'],
    ['POST', `${espaco}/invitations/${outro}/resend`, 'institutions-space-invitations-resend'],
    ['POST', `${espaco}/invitations/${outro}/revoke`, 'institutions-space-invitations-revoke'],
    ['POST', '/institutions/invitations/lookup', 'institutions-invitation-lookup'],
    ['POST', '/institutions/invitations/accept', 'institutions-invitation-accept'],
    // Tirar do espaço (coordenação) e encerrar pela família.
    ['POST', `${espaco}/enrollments/${outro}/end`, 'institutions-space-enrollment-end'],
    [
      'POST',
      `${espaco}/enrollments/${outro}/professional`,
      'institutions-space-enrollment-professional',
    ],
    ['POST', `/institutions/enrollments/${outro}/end`, 'institutions-enrollment-end'],
    // O acompanhamento ao lado do GET da inscrição e das opções.
    ['GET', `/institutions/enrollments/${outro}/follow-up`, 'institutions-enrollment-follow-up'],
    ['GET', `/institutions/enrollments/${outro}`, 'institutions-enrollment-get'],
    ['GET', '/institutions/enrollments/options', 'institutions-enrollment-options'],
    ['GET', '/institutions/me/plans', 'institutions-child-plans'],
    // As idades com o POST exato dos perfis e o dono.
    ['POST', '/auth/internal/profiles/ages', 'auth-internal-profiles-ages'],
    ['POST', '/auth/internal/profiles', 'auth-internal-profiles-create'],
    ['POST', '/auth/internal/profiles/ownership', 'auth-internal-profiles-ownership'],
    // Os postos com as outras internas do members.
    ['POST', '/members/internal/journey-levels', 'members-internal-journey-levels'],
    ['POST', '/members/internal/lesson-evidence', 'members-internal-lesson-evidence'],
    ['GET', '/members/internal/lesson-sets', 'members-internal-lesson-sets-list'],
    ['POST', '/members/internal/families/code-plan-payers', 'members-internal-code-plan-payers'],
  ] as const)
    expect({ method, path, id: registry.resolve(method, path, 'v1')?.route.id }).toEqual({
      method,
      path,
      id: routeId,
    })
  expect(registry.resolve('GET', `${espaco}/children/${outro}`, 'v1')?.params).toMatchObject({
    institutionId: id,
    profileId: outro,
  })
  for (const [method, path] of [
    ['POST', '/institutions/space'],
    ['DELETE', espaco],
    ['GET', `${espaco}/invitations/${outro}/resend`],
    ['GET', `${espaco}/enrollments/${outro}/end`],
    ['POST', `/institutions/enrollments/${outro}/follow-up`],
    ['POST', '/institutions/me/plans'],
    ['GET', '/institutions/me'],
    ['GET', '/auth/internal/profiles/ages'],
    ['GET', '/members/internal/journey-levels'],
  ] as const)
    expect({ method, path, route: registry.resolve(method, path, 'v1') }).toEqual({
      method,
      path,
      route: undefined,
    })
})

test('Minha lista (Família 1.8): leitura e PUT/DELETE do aluno, literal `saved` vence o `:slug`', () => {
  const registry = new RouteRegistry(
    realConfig.routes.map((route) => routeConfigSchema.parse(route)),
  )
  const list = registry.resolve('GET', '/members/courses/saved', 'v1')?.route
  expect(list).toMatchObject({
    id: 'members-courses-saved-list',
    service: 'members',
    auth: { required: true, strategies: ['jwt'] },
    authorize: { statuses: ['active'] },
    rateLimit: { by: 'principal' },
  })
  expect(list?.authorize?.roles).toBeUndefined()
  expect(registry.resolve('GET', '/members/courses/meu-curso', 'v1')?.route.id).toBe(
    'members-course-detail',
  )
  for (const [method, id] of [
    ['PUT', 'members-course-saved-put'],
    ['DELETE', 'members-course-saved-delete'],
  ] as const) {
    const match = registry.resolve(method, '/members/courses/meu-curso/saved', 'v1')
    expect(match?.route).toMatchObject({
      id,
      service: 'members',
      auth: { required: true, strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      rateLimit: { max: 120, by: 'principal' },
    })
    expect(match?.route.authorize?.roles).toBeUndefined()
    expect(match?.route.maxBodyBytes).toBe(1024)
    expect(match?.params.slug).toBe('meu-curso')
  }
  // Leitura por slug e escrita na lista não existem.
  expect(registry.resolve('GET', '/members/courses/meu-curso/saved', 'v1')).toBeUndefined()
  expect(registry.resolve('POST', '/members/courses/saved', 'v1')).toBeUndefined()
  // Mesmo transformador do members (x-internal-token) que a classificação usa.
  const rating = registry.resolve('PUT', '/members/courses/meu-curso/rating', 'v1')?.route
  expect(list?.transforms).toEqual(rating?.transforms)
})
