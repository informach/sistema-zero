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
  if (!pathname) return false
  // E5: a sessão do crachá da escola só alcança as rotas do aluno daquela escola (a escola vem da
  // claim, nunca da URL). Nada de área dos pais, compra, Hub, Arquipélago ou outra escola; do Members,
  // só o player comum da aula pela vaga da escola, caminho por caminho (C2).
  // O tablet (entrar, renovar, sair) usa as rotas públicas do Auth, que conferem a sessão lá.
  if (claim.kind === 'school') return schoolStudentMayAccess(pathname, method)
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
        // Lote 17: trocar o jogo de mural (o hub confere o destino pelo vínculo do token).
        '/hub/internal/showcase-move',
      ].includes(pathname)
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
  if (pathname === '/auth/kids/profile/details')
    return claim.kind === 'student' && (method === 'GET' || method === 'PATCH')
  if (claim.kind === 'parent') {
    return (
      pathname.startsWith('/auth/') ||
      pathname.startsWith('/payments/my') ||
      pathname.startsWith('/members/parents/') ||
      // Cursos para pais (14/11/2026): o responsável lista, abre e faz as aulas e lê as próprias
      // dúvidas. O members garante que na conta só o curso PARA PAIS abre.
      /^\/members\/(courses|catalog|lessons|teacher-threads)(\/|$)/.test(pathname) ||
      pathname.startsWith('/helpdesk/portal/') ||
      pathname === '/referrals/me/ambassador' ||
      // Arquipélago Vagalume: o responsável muda o tempo livre e as permissões de visita da
      // família e lê a semana das crianças (o cartão da área dos pais).
      pathname === '/arquipelago/familia/limite' ||
      pathname === '/arquipelago/familia/permissoes' ||
      (method === 'GET' && pathname === '/arquipelago/familia/semana') ||
      // Visitas de outras crianças (N08a): o responsável gera o convite e aceita casas de amigos.
      pathname === '/arquipelago/familia/amigos' ||
      /^\/arquipelago\/familia\/amigos\/(convite|aceitar|convite\/[0-9a-f-]+|[0-9a-f-]+)$/i.test(
        pathname,
      ) ||
      (method === 'POST' &&
        /^\/arquipelago\/familia\/minijogos\/[0-9a-f-]{36}\/[0-9a-f-]{36}\/ambiente$/i.test(
          pathname,
        )) ||
      (method === 'GET' &&
        /^\/arquipelago\/familia\/minijogos\/[0-9a-f-]+(?:\/[0-9a-f-]+)?$/i.test(pathname)) ||
      (method === 'GET' &&
        ['/members/profile-allowance', '/members/avatars', '/members/ai-usage/me'].includes(
          pathname,
        )) ||
      // As ofertas no Início da área dos pais (21/11/2026): o cartão lê as promoções do catálogo
      // e confere o que a conta já comprou. Sem estas duas leituras o gateway recusava, e o
      // Início dizia "Não foi possível conferir as ofertas agora" mesmo sem nada quebrado.
      (method === 'GET' &&
        ['/catalog/member-promotions', '/members/commerce/access'].includes(pathname))
      // Sem telas de instituição (proposta Família, 03/12/2026): nada de `/institutions/*` fica
      // ao alcance da sessão Kids, nem do responsável nem da criança. As rotas do serviço seguem
      // declaradas na borda (`institutions-routes.ts`), paradas.
    )
  }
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

const SCHOOL_ACTIVITY = '/institutions/school-student/activities'
const ACTIVITY_ROUTE =
  /^\/institutions\/school-student\/activities\/[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}\/(open|thread|messages)$/
const UUID = '[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}'
/** O slug do curso como o Members grava (minúsculas, números e hífens). `saved` é a Minha lista. */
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
  { method: 'GET', pattern: new RegExp(`^/members/courses/(?!saved$)${SLUG}$`) },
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
      `^/members/lessons/${UUID}/blocks/${UUID}/(studio|molda|pinta)-submission$`,
    ),
  },
  {
    method: 'POST',
    pattern: new RegExp(`^/members/lessons/${UUID}/blocks/${UUID}/(studio|molda)-submission$`),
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
 * mural da escola (`SCHOOL_WALL_ROUTES`). Nada mais do Members (área dos pais, compras, criações
 * livres, Minha lista) nem do Hub, do Helpdesk ou do Arquipélago.
 */
function schoolStudentMayAccess(pathname: string, method: string): boolean {
  if (pathname === SCHOOL_ACTIVITY) return method === 'GET'
  if (SCHOOL_ATTEMPT_ROUTE.test(pathname)) return method === 'POST'
  if (SCHOOL_PLAYER_ROUTES.some((route) => route.method === method && route.pattern.test(pathname)))
    return true
  if (SCHOOL_WALL_ROUTES.some((route) => route.method === method && route.pattern.test(pathname)))
    return true
  const match = ACTIVITY_ROUTE.exec(pathname)
  if (!match) return false
  const action = match[1]
  return action === 'thread' ? method === 'GET' : method === 'POST'
}
