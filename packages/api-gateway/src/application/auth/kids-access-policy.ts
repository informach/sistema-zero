import { type KidsSessionClaim, normalizePolicyPath } from '@sistemazero/core/security'

/**
 * Escopo por público, antes do encaminhamento. Os serviços ainda conferem posse do recurso.
 * ⚠️ A política compara o caminho CANÔNICO (`normalizePolicyPath`): o roteador e os serviços
 * ignoram `//` e decodificam `%xx`, e o caminho cru deixava `/members//parents/…` passar por
 * uma regra escrita para `/members/parents/`. Caminho ambíguo (`..`, barra codificada) NEGA.
 * ⚠️ O papel da conta não entra aqui: um aluno da equipe (admin) segue sem admin, financeiro
 * ou área dos pais.
 */
export function kidsMayAccess(
  claim: KidsSessionClaim,
  rawPath: string,
  method: string,
  subject: string,
): boolean {
  const pathname = normalizePolicyPath(rawPath)
  if (!pathname || /^\/members\/courses\/[^/]+\/tools\/?$/i.test(pathname)) return false
  // E5: a sessão do crachá da escola só alcança as rotas do aluno daquela escola (a escola vem da
  // claim, nunca da URL). Nada de área dos pais, compra, Hub, Arquipélago ou outra escola; do Members,
  // só o player comum da aula pela vaga da escola, caminho por caminho (C2).
  // O tablet (entrar, renovar, sair) usa as rotas públicas do Auth, que conferem a sessão lá.
  if (claim.kind === 'school') return schoolStudentMayAccess(pathname, method)
  // Suporte na área da criança (08/12/2026): só LEITURA das rotas da criança (o suporte em modo
  // leitura também é barrado no `impersonation-write`). Sair é o logout público, que revoga a
  // família. Os serviços conferem de novo a sessão e a autorização.
  if (claim.kind === 'support' && method !== 'GET') return false
  // Marco B (B3): o "Para fazer" de casa lê as atividades da escola da própria criança (só o GET
  // exato; o resto de `/institutions/*` segue fechado à sessão de casa).
  if (pathname === LEARNER_SCHOOL_ACTIVITIES) return method === 'GET'
  if (pathname.toLowerCase().startsWith('/arquipelago/equipe/')) return false
  // Rotas com nome histórico /internal que já são APIs JWT do aluno.
  // Os serviços continuam validando visibilidade, posse e direito de publicar.
  if (claim.kind === 'student') {
    if (method === 'GET' && /^\/auth\/internal\/profiles\/[0-9a-f-]{36}\/public$/i.test(pathname))
      return true
    if (
      method === 'POST' &&
      [
        '/hub/internal/showcase-thread',
        '/hub/internal/showcase-thread-studio',
        '/hub/internal/showcase-thread-studio/prepare',
        '/hub/internal/showcase-thread-studio-standalone',
        '/hub/internal/showcase-thread-studio-standalone/prepare',
        '/hub/internal/showcase-thread-studio/update',
        '/hub/internal/showcase-thread-studio-standalone/update',
        '/hub/internal/showcase-thread-studio/touch',
        '/hub/internal/showcase-source',
        // O Meu acervo do Construtor: quais criações estão no Mural (só leitura, em lote).
        '/hub/internal/showcase-sources',
        // Lote 17: trocar o jogo de mural (o hub confere o destino pelo vínculo do token).
        '/hub/internal/showcase-move',
      ].includes(pathname)
    )
      return true
    // MP-45: a sala de jogo da criança. Só as rotas que ela usa, cada uma com o método: abrir a
    // sala do próprio jogo, convidar, decidir e tirar (quem hospeda), pedir para entrar, ver e
    // cancelar o pedido, os lugares, o jogo da sala e denunciar. As do responsável ficam de fora.
    // Quem pode abrir ou jogar continua sendo só a `HostingPolicy` do serviço (chaves dos pais,
    // limite do dia e o direito do editor).
    if (
      KIDS_MULTIPLAYER_ROUTES.some(
        (route) => route.method === method && route.pattern.test(pathname),
      )
    )
      return true
    // P1-14: "Quero contar algo que me incomodou" vai direto ao canal protegido do Atendimento.
    // Só o POST exato; o resto de `/helpdesk/*` (portal adulto e equipe) segue fechado à criança.
    if (
      method === 'POST' &&
      ['/helpdesk/learner/protected-reports', '/helpdesk/protected-hub-reports'].includes(pathname)
    )
      return true
  }
  if (/(^|\/)(admin|internal)(\/|$)/i.test(pathname)) return false
  if (
    /^\/auth\/profiles\/[^/]+\/select$/i.test(pathname) ||
    pathname.toLowerCase() === '/auth/profile-session/exit'
  )
    return false
  if (pathname === '/auth/kids/access-help')
    return claim.kind === 'student' && (method === 'GET' || method === 'POST')
  if (pathname === '/auth/kids/profile/details')
    return claim.kind === 'student' && (method === 'GET' || method === 'PATCH')
  if (pathname.toLowerCase().startsWith('/members/parents/')) return false
  // Lote K: a tentativa da biblioteca pela vaga da escola é só da sessão do crachá (o Members
  // também recusa).
  if (/^\/members\/school-student(\/|$)/i.test(pathname)) return false
  // A2: as leituras da equipe da escola no Members (o relatório do app Escola) nunca são da criança
  // (o Members também recusa a sessão do Kids).
  if (/^\/members\/school(\/|$)/i.test(pathname)) return false
  if (pathname.startsWith('/auth/')) {
    return (
      (method === 'PATCH' &&
        pathname.toLowerCase() === `/auth/profiles/${subject.toLowerCase()}`) ||
      (method === 'GET' && pathname === '/auth/me') ||
      // Os irmãos (só id e nome) para os recordes e as visitas do Arquipélago (fase3-12).
      (method === 'GET' && pathname === '/auth/profile-session/siblings')
    )
  }
  // Lote 17: a moderação do mural da instituição (`/hub/institution/:id/...`) é de quem trabalha
  // nela, nunca da criança; o prefixo `/hub/` logo abaixo a liberaria.
  if (/^\/hub\/institution(\/|$)/i.test(pathname)) return false
  // Mural "Da minha família" (proposta Família): só os adultos da família, pela sessão regular
  // do app Família. A criança nunca lê os jogos dos irmãos por ele (o Hub também recusa).
  if (pathname.toLowerCase() === '/hub/showcase/family') return false
  return (
    pathname.startsWith('/members/') ||
    pathname.startsWith('/hub/') ||
    // Arquipélago Vagalume: o jogo da criança, menos o limite que só o responsável muda.
    (pathname.startsWith('/arquipelago/') &&
      !pathname.toLowerCase().startsWith('/arquipelago/familia/')) ||
    (method === 'GET' && pathname.startsWith('/catalog/'))
  )
}

/** As rotas da sala de jogo que a criança (sessão de aluno) usa (MP-45), caminho a caminho. */
const MP_UUID = '[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}'
const KIDS_MULTIPLAYER_ROUTES: readonly { method: string; pattern: RegExp }[] = [
  { method: 'POST', pattern: /^\/multiplayer\/v1\/rooms$/ },
  {
    method: 'POST',
    pattern: new RegExp(
      `^/multiplayer/v1/rooms/${MP_UUID}/(seats|connect|close|invitations|reports)$`,
    ),
  },
  {
    method: 'GET',
    pattern: new RegExp(
      // MP-63: `outcome` é como a sala acabou (a tela de fim), para quem teve lugar nela.
      `^/multiplayer/v1/rooms/${MP_UUID}/(artifact|admissions|participants|roster|outcome)$`,
    ),
  },
  {
    method: 'POST',
    pattern: new RegExp(`^/multiplayer/v1/rooms/${MP_UUID}/admissions/${MP_UUID}/(approve|deny)$`),
  },
  {
    method: 'POST',
    pattern: new RegExp(`^/multiplayer/v1/rooms/${MP_UUID}/participants/${MP_UUID}/kick$`),
  },
  { method: 'POST', pattern: /^\/multiplayer\/v1\/invitations\/(resolve|request)$/ },
  { method: 'GET', pattern: new RegExp(`^/multiplayer/v1/admissions/${MP_UUID}$`) },
  { method: 'POST', pattern: new RegExp(`^/multiplayer/v1/admissions/${MP_UUID}/cancel$`) },
]

/**
 * Multiplayer na escola (23/12/2026): a sala da turma no tablet, caminho a caminho. O aluno do
 * crachá vê as salas da turma, pede para entrar (sem convite: a sala da turma não tem link), vê e
 * cancela o pedido, entra, joga, denuncia e sai; quem abriu a sala decide os pedidos, vê quem está e
 * tira da sala. Abrir a sala da turma (`POST /multiplayer/v1/rooms`) também, só com o rascunho da
 * aula (origem `school-lesson-draft`): a rota exige ainda a prova HMAC do member-shell (o BFF do
 * tablet lê o rascunho e assina os endereços), e o serviço recusa qualquer outra origem ao crachá.
 * Fora, de propósito: os convites por código (`invitations`). Quem é da turma decide o serviço (pelo
 * serviço das escolas), nunca a borda.
 */
const SCHOOL_MULTIPLAYER_ROUTES: readonly { method: string; pattern: RegExp }[] = [
  { method: 'POST', pattern: /^\/multiplayer\/v1\/rooms$/ },
  { method: 'GET', pattern: /^\/multiplayer\/v1\/school\/class-rooms$/ },
  { method: 'POST', pattern: new RegExp(`^/multiplayer/v1/school/rooms/${MP_UUID}/requests$`) },
  { method: 'GET', pattern: new RegExp(`^/multiplayer/v1/school/rooms/${MP_UUID}/outcome$`) },
  {
    method: 'POST',
    pattern: new RegExp(`^/multiplayer/v1/rooms/${MP_UUID}/(seats|connect|close|reports)$`),
  },
  {
    method: 'GET',
    pattern: new RegExp(
      `^/multiplayer/v1/rooms/${MP_UUID}/(artifact|admissions|participants|roster)$`,
    ),
  },
  {
    method: 'POST',
    pattern: new RegExp(`^/multiplayer/v1/rooms/${MP_UUID}/admissions/${MP_UUID}/(approve|deny)$`),
  },
  {
    method: 'POST',
    pattern: new RegExp(`^/multiplayer/v1/rooms/${MP_UUID}/participants/${MP_UUID}/kick$`),
  },
  { method: 'GET', pattern: new RegExp(`^/multiplayer/v1/admissions/${MP_UUID}$`) },
  { method: 'POST', pattern: new RegExp(`^/multiplayer/v1/admissions/${MP_UUID}/cancel$`) },
]

/** Marco B (B3): as atividades da escola no "Para fazer" de casa (só `GET`). */
const LEARNER_SCHOOL_ACTIVITIES = '/institutions/learner/school-activities'
const SCHOOL_ACTIVITY = '/institutions/school-student/activities'
/** Trilhas por faixa (G1b): o ranking da turma do aluno (só `GET`; a turma é a da matrícula ativa). */
const SCHOOL_CLASS_RANKING = '/institutions/school-student/class-ranking'
const ACTIVITY_ROUTE =
  /^\/institutions\/school-student\/activities\/[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}\/(open|thread|messages)$/
const UUID = '[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}'
/**
 * O slug do curso como o Members grava (minúsculas, números e hífens). `saved` é a Minha lista e
 * `next-steps` as anotações do adulto (Mesa da família, lote 4): nenhum dos dois é curso.
 */
const SLUG = '[a-z0-9](?:[a-z0-9-]{0,198}[a-z0-9])?'
/**
 * C2: o player comum da aula no tablet, pelos caminhos nativos que o Members despacha para a
 * sessão do crachá (`nativeLearningExecutionRequest`, a vaga da escola e a admissão explícita antes
 * da primeira escrita). Cada caminho com o seu método, provados um a um. Fora: certificado, mural
 * (`showcase-payload`), ajuda da aula, ação na plataforma, a entrega pela galeria, anexos, e-book,
 * opinião, progresso, Minha lista e a posição do curso (o player grava o vídeo pelo progresso do
 * bloco). C2b: o ambiente Python do bloco do Estúdio, o aquecimento dos objetivos e a análise da
 * linguagem Python (só o contexto da aula, conferido no Members). A entrega do desenho do Pinta vai
 * pelo transporte privado do BFF (HMAC), nunca por aqui.
 */
const SCHOOL_PLAYER_ROUTES: readonly { method: string; pattern: RegExp }[] = [
  { method: 'GET', pattern: new RegExp(`^/members/courses/(?!(?:saved|next-steps)$)${SLUG}$`) },
  { method: 'GET', pattern: new RegExp(`^/members/courses/${SLUG}/lessons/${UUID}$`) },
  { method: 'POST', pattern: new RegExp(`^/members/lessons/${UUID}/complete$`) },
  { method: 'PUT', pattern: new RegExp(`^/members/lessons/${UUID}/navigation$`) },
  {
    method: 'PUT',
    pattern: new RegExp(`^/members/lessons/${UUID}/blocks/${UUID}/learning-progress$`),
  },
  {
    method: 'POST',
    pattern: new RegExp(`^/members/lessons/${UUID}/blocks/${UUID}/learning-attempts$`),
  },
  {
    method: 'POST',
    pattern: new RegExp(`^/members/lessons/${UUID}/blocks/${UUID}/quiz-attempts$`),
  },
  {
    method: 'POST',
    pattern: new RegExp(`^/members/lessons/${UUID}/sections/${UUID}/project-check$`),
  },
  {
    method: 'POST',
    pattern: new RegExp(`^/members/lessons/${UUID}/blocks/${UUID}/studio-context$`),
  },
  {
    method: 'GET',
    pattern: new RegExp(
      `^/members/lessons/${UUID}/blocks/${UUID}/(studio|molda|pinta|pensa)-submission$`,
    ),
  },
  {
    method: 'POST',
    pattern: new RegExp(
      `^/members/lessons/${UUID}/blocks/${UUID}/(studio|molda|pensa)-submission$`,
    ),
  },
  {
    method: 'GET',
    pattern: new RegExp(`^/members/lessons/${UUID}/blocks/${UUID}/(studio|pinta)-carryover$`),
  },
  // O modelo da professora no bloco do Pinta: a mesma autorização das outras leituras do player
  // no Members (a vaga e a trava da aula), sem admitir o perfil.
  { method: 'GET', pattern: new RegExp(`^/members/lessons/${UUID}/blocks/${UUID}/pinta-model$`) },
  { method: 'GET', pattern: new RegExp(`^/members/lessons/${UUID}/blocks/${UUID}/art-slots$`) },
  // C2b: o Python do bloco do Estúdio. A decisão do ambiente sai presa ao perfil e à sessão do
  // crachá; o aquecimento só liga o executor; a análise atende só o contexto da aula.
  {
    method: 'POST',
    pattern: new RegExp(`^/members/lessons/${UUID}/blocks/${UUID}/studio-runtime$`),
  },
  {
    method: 'POST',
    pattern: new RegExp(`^/members/lessons/${UUID}/sections/${UUID}/project-check/warm$`),
  },
  { method: 'POST', pattern: /^\/members\/studio\/python-analysis$/ },
]
/**
 * C4: o mural da escola no tablet (K5), caminho por caminho: a lista, um jogo, jogar, mandar e tirar
 * o próprio envio. O serviço das escolas decide pela matrícula ativa de agora; o hub e o Members
 * continuam fechados ao crachá (o serviço é quem fala com eles).
 */
const SCHOOL_WALL_ROUTES: readonly { method: string; pattern: RegExp }[] = [
  { method: 'GET', pattern: /^\/institutions\/school-student\/wall$/ },
  { method: 'GET', pattern: new RegExp(`^/institutions/school-student/wall/posts/${UUID}$`) },
  { method: 'POST', pattern: /^\/institutions\/school-student\/wall\/posts$/ },
  {
    method: 'POST',
    pattern: new RegExp(`^/institutions/school-student/wall/posts/${UUID}/(play|withdraw)$`),
  },
]
/** Lote K: a tentativa da escola na atividade da biblioteca (só `POST`). */
const SCHOOL_ATTEMPT_ROUTE =
  /^\/members\/school-student\/activities\/[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}\/attempt$/

/**
 * E5: as rotas do aluno no tablet da escola, exatas: a lista "Da escola", abrir a atividade, ler os
 * recados e mandar um recado. Lote K: a tentativa da escola na atividade da biblioteca. C2: o player
 * comum da aula pelos caminhos nativos da lista acima (as três rotas da aula do E6 saíram). C4: o
 * mural da escola (`SCHOOL_WALL_ROUTES`). G1b: o ranking da turma (`SCHOOL_CLASS_RANKING`). A sala
 * de jogo da turma (`SCHOOL_MULTIPLAYER_ROUTES`, Multiplayer na escola). Nada
 * mais do Members (área dos pais, compras, criações livres, Minha lista) nem do Hub, do Helpdesk ou
 * do Arquipélago.
 */
function schoolStudentMayAccess(pathname: string, method: string): boolean {
  // L0: apenas a apresentação do próprio perfil comprovado pelo Auth. Nenhuma concessão muda.
  if (pathname === '/members/preferences') return method === 'GET' || method === 'PUT'
  if (pathname === SCHOOL_ACTIVITY) return method === 'GET'
  if (pathname === SCHOOL_CLASS_RANKING) return method === 'GET'
  if (SCHOOL_ATTEMPT_ROUTE.test(pathname)) return method === 'POST'
  if (SCHOOL_PLAYER_ROUTES.some((route) => route.method === method && route.pattern.test(pathname)))
    return true
  if (SCHOOL_WALL_ROUTES.some((route) => route.method === method && route.pattern.test(pathname)))
    return true
  if (
    SCHOOL_MULTIPLAYER_ROUTES.some(
      (route) => route.method === method && route.pattern.test(pathname),
    )
  )
    return true
  const match = ACTIVITY_ROUTE.exec(pathname)
  if (!match) return false
  const action = match[1]
  return action === 'thread' ? method === 'GET' : method === 'POST'
}
