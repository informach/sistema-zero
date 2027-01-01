/** Fetch do navegador vinculado à sessão que ABRIU este documento.
 * Um cookie pode mudar em outra aba; esta prova continua sendo a original.
 * Não é credencial: o servidor compara com a sessão autenticada antes de salvar. */
let documentSessionId: string | null | undefined
export function pageSessionId(): string | null {
  if (typeof document === 'undefined') return null
  if (!documentSessionId) {
    documentSessionId =
      document.querySelector<HTMLMetaElement>('meta[name="sz-session"]')?.content ?? null
  }
  return documentSessionId
}

/**
 * Só para testes: o bun roda todos os arquivos no mesmo processo, com o MESMO documento. A prova
 * guardada no teste que declarou a meta (e já a tirou) seguia valendo nos seguintes: o cabeçalho
 * saía com a sessão de outro teste e, de volta a `about:blank`, o `new URL` do caminho relativo
 * quebrava todo `sessionFetch` (run 47655861472). Volta ao estado de um documento recém-aberto.
 */
export function resetPageSessionIdForTests(): void {
  documentSessionId = undefined
}

/** C2: o BFF do player comum no tablet da escola (a sessão do crachá). */
export const SCHOOL_LESSON_API_BASE = '/api/escola/membros'
/** Os BFFs do player que um documento pode declarar. */
const LESSON_API_BASES: ReadonlySet<string> = new Set([SCHOOL_LESSON_API_BASE])
const LESSON_API_PATH = /^\/api\/members\/(lessons|courses)\//
/**
 * C2b: a análise da linguagem Python do editor (`/api/studio/python-language*`). No tablet ela vai
 * ao BFF do crachá (`/api/escola/python-language*`), que só atende o contexto da aula.
 */
const PYTHON_LANGUAGE_PATH = /^\/api\/studio\/python-language(\/|$)/
const SCHOOL_PYTHON_LANGUAGE_BASE = '/api/escola/python-language'
/**
 * C2 (Sistema Zero Escola): o documento do tablet declara onde moram as rotas da aula
 * (`<meta name="sz-lesson-api">`). O player comum chama os caminhos de sempre
 * (`/api/members/lessons/...` e `/api/members/courses/...`), e só eles vão para o BFF da sessão do
 * crachá. O resto de `/api/members` continua no BFF do Kids, que recusa a página do tablet. Sem a
 * meta (todo documento da família), nada muda.
 */
export function pageLessonApiBase(): string | null {
  if (typeof document === 'undefined') return null
  const value = document.querySelector<HTMLMetaElement>('meta[name="sz-lesson-api"]')?.content
  return value && LESSON_API_BASES.has(value) ? value : null
}
function lessonApiTarget(url: URL): URL | null {
  const base = pageLessonApiBase()
  if (!base) return null
  if (base === SCHOOL_LESSON_API_BASE && PYTHON_LANGUAGE_PATH.test(url.pathname)) {
    const target = new URL(url.href)
    target.pathname =
      SCHOOL_PYTHON_LANGUAGE_BASE + url.pathname.slice('/api/studio/python-language'.length)
    return target
  }
  if (!LESSON_API_PATH.test(url.pathname)) return null
  const target = new URL(url.href)
  target.pathname = base + url.pathname.slice('/api/members'.length)
  return target
}

/** `entrar`: passou do tempo, é preciso entrar de novo. `mudou`: outra pessoa entrou no navegador. */
export type MotivoDaSessao = 'entrar' | 'mudou'

export async function sessionFetch(
  input: RequestInfo | URL,
  init?: RequestInit,
): Promise<Response> {
  const sessionId = pageSessionId()
  if (!sessionId || typeof location === 'undefined') return fetch(input, init)
  const url = new URL(input instanceof Request ? input.url : input.toString(), location.href)
  if (url.origin !== location.origin || !url.pathname.startsWith('/api/')) return fetch(input, init)
  const headers = new Headers(
    init?.headers ?? (input instanceof Request ? input.headers : undefined),
  )
  headers.set('x-sz-session', sessionId)
  // Só o endereço em texto é desviado (o player não passa `Request` pronto, com corpo próprio).
  const target = input instanceof Request ? null : lessonApiTarget(url)
  const response = await fetch(target ?? input, { ...init, headers })
  return checkSessionResponse(response)
}

export async function checkSessionResponse(response: Response) {
  if (response.status === 401 || response.status === 409) {
    const body = await response
      .clone()
      .json()
      .catch(() => null)
    if (response.status === 401 || body?.error?.code === 'SESSION_CHANGED') {
      // A sessão venceu, ou outra pessoa entrou: a janela que cobre a tela conta qual dos dois foi.
      const motivo: MotivoDaSessao = response.status === 401 ? 'entrar' : 'mudou'
      window.dispatchEvent(new CustomEvent('sz:session-changed', { detail: { motivo } }))
    }
  }
  return response
}

export function notifySessionChange() {
  // Só um sinal, sem nomes, tokens ou permissões persistidas no cliente.
  try {
    localStorage.setItem('sz:kids:session-change', crypto.randomUUID())
  } catch {
    /* Navegador sem storage; o servidor continua conferindo cada chamada. */
  }
}
