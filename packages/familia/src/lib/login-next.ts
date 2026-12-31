import { sanitizeReferralCode } from '@sistemazero/core/referrals'
import { conviteDoAcervo, idDoAcervo } from './ideia-link'

/**
 * Depois de entrar, volte apenas a destinos conhecidos. Reconstruímos os filtros sem
 * levar buscas, mensagens, dados de pagamento ou códigos privados para a tela de login.
 */
const SUBSCRIBE = '/conta/assinar'
/** O aceite do convite de outro responsável (#32): volta sem parâmetros, o convite fica na aba. */
export const GUARDIAN_INVITATION_ACCEPT = '/minha-familia/responsaveis/convite'
/**
 * Os destinos da área dos pais que saiu do Kids (#32): os e-mails antigos e o login de responsável
 * do Kids chegam com eles. Só caminho, sem parâmetros.
 */
const FAMILY_RETURNS: readonly string[] = [
  '/minha-familia',
  '/minha-familia/criancas',
  '/minha-familia/criancas/nova',
  '/minha-familia/nova-crianca',
  '/minha-familia/duplas',
  '/minha-familia/acompanhamento',
  '/minha-familia/oficinas',
  // Mesa da família, lote 3: as oficinas e as duplas moram em "Fazer junto".
  '/minha-familia/fazer-junto',
  '/aprender/certificados',
  '/aprender/oficinas',
  '/aprender/percurso',
  '/meu-computador',
  '/aprender/bibliotecas',
  '/aprender/bibliotecas/experimentar',
  '/comunidade/tema-do-mes',
  '/ranking',
  '/mais',
  '/conta',
  '/conta/compras',
  // Revisão do lote F: o bilhete da escola, aberto pelo QR antes de entrar. Só o caminho: o código
  // fica depois do `#` e nunca vai no endereço da volta.
  '/bilhete',
  // MP-45/MP-46 (28/12/2026): o convite da sala de jogo de outra pessoa. Só o caminho: o código
  // fica depois do `#`, guardado na aba, e nunca vai no endereço da volta.
  '/sala',
]
/**
 * Mesa da família, lote 6 (16/12/2026): os recados das crianças moram nos Recados. O e-mail antigo
 * volta direto ao lugar novo (o 308 do endereço antigo faria o mesmo, com um salto a mais).
 */
const MOVED_RETURNS: Readonly<Record<string, string>> = { '/minha-familia/recados': '/recados' }
const COURSE_RETURN = /^\/cursos\/[a-z0-9][a-z0-9-]{0,159}$/
// Links antigos de aula, conversa e ficha de criança aceitos por familiaPathFor no Kids.
// A página de destino confere a autorização da conta que acabou de entrar.
const ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
function isDetailReturn(path: string): boolean {
  // A conversa de uma criança, só para ler: `/recados/crianca/<criança>/<conversa>`.
  const child = /^\/recados\/crianca\/([^/]+)\/([^/]+)$/.exec(path)
  if (child) return ID.test(child[1] ?? '') && ID.test(child[2] ?? '')
  const last = path.lastIndexOf('/')
  if (!ID.test(path.slice(last + 1))) return false
  const prefix = path.slice(0, last)
  return (
    prefix === '/recados' ||
    prefix === '/comunidade/conversas' ||
    prefix === '/minha-familia/crianca' ||
    (prefix.endsWith('/aulas') && COURSE_RETURN.test(prefix.slice(0, -'/aulas'.length)))
  )
}
const BASE = 'https://familia.invalid'

// Somente opções dos controles da interface. O destino continua conferindo o acesso.
function voltaComFiltros(url: URL, campos: Record<string, readonly string[]>) {
  const params = new URLSearchParams()
  for (const [chave, opcoes] of Object.entries(campos)) {
    const valores = url.searchParams.getAll(chave)
    const valor = valores[0]
    if (valores.length === 1 && valor && opcoes.includes(valor)) params.set(chave, valor)
  }
  return params.size ? `${url.pathname}?${params}` : url.pathname
}

export function safeLoginNext(raw: unknown): string | null {
  const value = Array.isArray(raw) ? raw[0] : raw
  if (typeof value !== 'string' || value.length > 256 || /[\r\n\t]/.test(value)) return null
  if (!value.startsWith('/') || value.startsWith('//') || value.includes('\\')) return null
  let url: URL
  try {
    url = new URL(value, BASE)
  } catch {
    return null
  }
  if (url.origin !== BASE) return null
  if (url.pathname === '/criar')
    return voltaComFiltros(url, {
      ideia: [
        ...url.searchParams.getAll('ideia').filter((x) => idDoAcervo.test(x)),
        'projeto',
        'casa',
        'rotina',
        'vivi',
        'helena',
        'juntos',
        'musica',
      ],
    })
  if (url.pathname === '/aprender')
    return voltaComFiltros(url, {
      acesso: ['liberados', 'lista'],
      aba: ['minha-lista'],
      ordem: ['az'],
    })
  if (url.pathname === '/comunidade/mural') return voltaComFiltros(url, { aba: ['familia'] })
  if (
    url.pathname === '/comunidade' ||
    (url.pathname.startsWith('/comunidade/conversas/') && isDetailReturn(url.pathname))
  )
    return voltaComFiltros(url, {
      canal: ['dia-a-dia-em-casa', 'telas-e-aparelhos', 'criando-jogos', 'geral'],
      filtro: ['minhas', 'sem-resposta'],
      de: [
        ...url.searchParams.getAll('de').filter((x) => conviteDoAcervo.test(x)),
        'vivi',
        'helena',
        'criar-projeto',
        'criar-casa',
        'criar-rotina',
        'criar-vivi',
        'criar-helena',
        'criar-juntos',
        'criar-musica',
      ],
    })
  if (
    url.pathname === '/recados' ||
    (url.pathname.startsWith('/recados/') && isDetailReturn(url.pathname))
  )
    return voltaComFiltros(url, {
      de: ['voce'],
      assunto: [
        'lesson_section',
        'studio_submission',
        'mural_publication',
        'pinta_recovery',
        'workshop_occurrence',
        'general',
      ],
    })
  if (url.pathname.startsWith('/minha-familia/crianca/') && isDetailReturn(url.pathname))
    return voltaComFiltros(url, {
      aba: ['semana', 'criacoes', 'limites', 'autorizacoes', 'perfil'],
      onde: ['escola'],
    })
  // Só os atalhos de assunto da Ajuda. Nunca repasse texto, busca ou identificação do chamado.
  if (url.pathname === '/ajuda') {
    const filas = url.searchParams.getAll('fila')
    const canais = url.searchParams.getAll('canal')
    if (filas.length + canais.length !== 1) return '/ajuda'
    const [fila] = filas
    if (
      fila === 'acesso_conta_compra' ||
      fila === 'incidente_tecnico' ||
      fila === 'denuncia_comunidade'
    )
      return `/ajuda?fila=${fila}`
    const [canal] = canais
    if (canal === 'privacidade' || canal === 'financeiro') return `/ajuda?canal=${canal}`
    return '/ajuda'
  }
  if (url.pathname === GUARDIAN_INVITATION_ACCEPT) return GUARDIAN_INVITATION_ACCEPT
  const moved = Object.hasOwn(MOVED_RETURNS, url.pathname) ? MOVED_RETURNS[url.pathname] : undefined
  if (moved) return moved
  if (
    FAMILY_RETURNS.includes(url.pathname) ||
    COURSE_RETURN.test(url.pathname) ||
    /^\/cursos\/(transformando-o-vilao-em-aliado|como-ajudar-seu-filho-autista-nas-frustracoes)\/comecar$/.test(
      url.pathname,
    ) ||
    isDetailReturn(url.pathname)
  )
    return url.pathname
  if (url.pathname !== SUBSCRIBE) return null
  const query = new URLSearchParams()
  const plano = url.searchParams.get('plano')
  if (plano === 'mensal' || plano === 'anual') query.set('plano', plano)
  const porta = url.searchParams.get('porta')
  if (porta === 'pais' || porta === 'kids') query.set('porta', porta)
  const codes = url.searchParams.getAll('indicacao')
  const code = codes.length === 1 ? sanitizeReferralCode(codes[0]) : null
  if (code) query.set('indicacao', code)
  const search = query.toString()
  return search ? `${SUBSCRIBE}?${search}` : SUBSCRIBE
}

/**
 * Para onde ir depois de entrar: com retorno, pelas boas-vindas (quem ainda não escolheu o
 * apelido passa por elas; quem já escolheu segue direto ao retorno); sem retorno, o Início.
 */
export function afterLoginHref(next: string | null): string {
  return next ? `/boas-vindas?next=${encodeURIComponent(next)}` : '/'
}

/** O link para criar a conta, levando o mesmo retorno. */
export function signupHref(next: string | null): string {
  return next ? `/criar-conta?next=${encodeURIComponent(next)}` : '/criar-conta'
}

export function loginHref(next: string | null): string {
  return next ? `/login?next=${encodeURIComponent(next)}` : '/login'
}

/** O endereço do login com a volta ao bilhete da escola (`/login?next=%2Fbilhete`, lote F). */
export function loginWithNext(next: '/bilhete'): string {
  return loginHref(next)
}
