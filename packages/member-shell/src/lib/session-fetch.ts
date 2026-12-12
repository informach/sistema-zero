import { OWNED_LEARNING_PROFILE_HEADER } from '@sistemazero/core/learning-identity'
import { LEARNING_PROFILE_QUERY } from './learning-profile-selection'

/** Fetch do navegador vinculado à sessão que ABRIU este documento.
 * Um cookie pode mudar em outra aba; esta prova continua sendo a original.
 * Não é credencial: o servidor compara com a sessão autenticada antes de salvar. */
let documentScope: { sessionId: string; profileId: string | null } | undefined
export function pageSessionId(): string | null {
  if (typeof document === 'undefined') return null
  if (!documentScope) {
    const meta = document.querySelector<HTMLMetaElement>('meta[name="sz-session"]')
    // One DOM node declares the complete scope, including streamed/late-mounted documents.
    if (meta?.content)
      documentScope = {
        sessionId: meta.content,
        profileId: meta.getAttribute('data-learning-profile'),
      }
  }
  return documentScope?.sessionId ?? null
}

/** Selection is fixed for this document. Switching the selected subject opens another document. */
export function pageLearningProfileId(): string | null {
  if (typeof document === 'undefined') return null
  pageSessionId()
  if (documentScope) return documentScope.profileId
  return (
    document
      .querySelector<HTMLMetaElement>('meta[name="sz-session"]')
      ?.getAttribute('data-learning-profile') ?? null
  )
}

function changedDocument(): Response {
  if (typeof window !== 'undefined') window.dispatchEvent(new Event('sz:session-changed'))
  return Response.json(
    {
      error: {
        code: 'VIEWER_CHANGED',
        message: 'O perfil ou a sessão mudou. Abra esta página novamente.',
      },
    },
    { status: 409 },
  )
}

/**
 * Só para testes: o bun roda todos os arquivos no mesmo processo, com o MESMO documento. A prova
 * guardada no teste que declarou a meta (e já a tirou) seguia valendo nos seguintes: o cabeçalho
 * saía com a sessão de outro teste e, de volta a `about:blank`, o `new URL` do caminho relativo
 * quebrava todo `sessionFetch` (run 47655861472). Volta ao estado de um documento recém-aberto.
 */
export function resetPageSessionIdForTests(): void {
  documentScope = undefined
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

export async function sessionFetch(
  input: RequestInfo | URL,
  init?: RequestInit,
): Promise<Response> {
  const sessionId = pageSessionId()
  const profileId = pageLearningProfileId()
  if (!sessionId) return profileId === null ? fetch(input, init) : changedDocument()
  if (typeof location === 'undefined') return fetch(input, init)
  const url = new URL(input instanceof Request ? input.url : input.toString(), location.href)
  if (url.origin !== location.origin || !url.pathname.startsWith('/api/')) return fetch(input, init)
  const headers = new Headers(
    init?.headers ?? (input instanceof Request ? input.headers : undefined),
  )
  const explicitSession = headers.get('x-sz-session'),
    currentMeta =
      typeof document === 'undefined'
        ? null
        : document.querySelector<HTMLMetaElement>('meta[name="sz-session"]'),
    currentSession = currentMeta?.content ?? null,
    explicitProfile = headers.get(OWNED_LEARNING_PROFILE_HEADER),
    queryProfiles = url.searchParams.getAll(LEARNING_PROFILE_QUERY),
    currentProfile = currentMeta?.getAttribute('data-learning-profile') ?? null
  if (
    currentSession !== sessionId ||
    (explicitSession !== null && explicitSession !== sessionId) ||
    currentProfile !== profileId ||
    (explicitProfile !== null && explicitProfile !== profileId) ||
    queryProfiles.length > 1 ||
    (queryProfiles.length === 1 && queryProfiles[0] !== profileId)
  )
    return changedDocument()
  headers.set('x-sz-session', sessionId)
  if (profileId !== null) headers.set(OWNED_LEARNING_PROFILE_HEADER, profileId)
  // Só o endereço em texto é desviado (o player não passa `Request` pronto, com corpo próprio).
  const target = input instanceof Request ? null : lessonApiTarget(url)
  const response = await fetch(target ?? input, { ...init, headers })
  if (response.status === 401 || response.status === 409) {
    const body = await response
      .clone()
      .json()
      .catch(() => null)
    if (
      response.status === 401 ||
      body?.error?.code === 'SESSION_CHANGED' ||
      body?.error?.code === 'VIEWER_CHANGED'
    ) {
      window.dispatchEvent(new Event('sz:session-changed'))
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
