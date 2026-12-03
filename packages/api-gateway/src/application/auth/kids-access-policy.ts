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
    // Lote 19: o cartão do plano combinado no Início da criança (o serviço confere a sessão de
    // perfil e os vínculos `aluno` do token). Só o GET exato: o resto de `/institutions/*` fica
    // fechado ao aluno.
    if (method === 'GET' && pathname === '/institutions/me/plans') return true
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
        ['/catalog/member-promotions', '/members/commerce/access'].includes(pathname)) ||
      // A inscrição pelo código de uma instituição (29/11/2026, Famílias e Escolas, lote 14): o
      // responsável lê as opções, cria, lê, escolhe a criança e encerra; desde o lote 16, também
      // aceita o plano de cortesia (`/:id/courtesy`) e, desde o lote 17, autoriza o mural da
      // clínica (`/:id/mural`). O resto de `/institutions/*` (equipe, convite, internas e o espaço
      // da instituição) continua fechado; o aluno não alcança nada. Lote 19: o acompanhamento
      // que a família vê (`GET /:id/follow-up`, a B10 e a aba Progresso).
      (method === 'GET' &&
        /^\/institutions\/enrollments(?:\/options|\/[0-9a-f-]{36}(?:\/follow-up)?)?$/i.test(
          pathname,
        )) ||
      (method === 'POST' &&
        /^\/institutions\/enrollments(?:\/[0-9a-f-]{36}\/(?:child|end|courtesy|mural))?$/i.test(
          pathname,
        ))
    )
  }
  if (pathname.toLowerCase().startsWith('/members/parents/')) return false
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
  return (
    pathname.startsWith('/members/') ||
    pathname.startsWith('/hub/') ||
    // Arquipélago Vagalume: o jogo da criança, menos o limite que só o responsável muda.
    (pathname.startsWith('/arquipelago/') &&
      !pathname.toLowerCase().startsWith('/arquipelago/familia/')) ||
    (method === 'GET' && pathname.startsWith('/catalog/'))
  )
}
