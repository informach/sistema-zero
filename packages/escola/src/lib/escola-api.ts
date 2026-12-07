/**
 * O cliente das mutações das telas do Escola (A2): chama o BFF `/api/escola/*` e diz, em português,
 * o que deu errado. A frase do serviço das escolas (já escrita para a tela) vence; sem ela, a frase
 * do código. Roda no navegador.
 */

export interface EscolaResult<T = unknown> {
  ok: boolean
  status: number
  body: T | null
}

const CODE_MESSAGES: Record<string, string> = {
  UNAUTHORIZED: 'A sua sessão terminou. Entre de novo no Escola.',
  AUTH_UNAVAILABLE:
    'Não foi possível confirmar o seu acesso agora. Tente de novo em alguns instantes.',
  SERVICE_UNAVAILABLE: 'O Escola está fora do ar agora. Tente de novo em alguns instantes.',
  UPSTREAM_ERROR: 'O Escola está fora do ar agora. Tente de novo em alguns instantes.',
  TEACHER_LIMIT: 'O plano já tem os professores que cabem. Fale com a equipe do Sistema Zero.',
  SEATS_FULL: 'As vagas do contrato acabaram. Peça mais vagas em Contrato e vagas.',
  CLASS_FULL: 'A turma está cheia. Escolha outra turma.',
  SCHOOL_CLASS_AGE_BAND_TOO_HIGH:
    'A faixa da turma vai no máximo até uma acima da sugerida pelo ano escolar.',
  INVITATION_EXISTS: 'Este e-mail já tem um convite aberto. Reenvie o convite na lista.',
  PERSON_ALREADY_ACTIVE: 'Esta pessoa já faz parte da equipe.',
  INSTITUTION_UNAVAILABLE: 'A escola está pausada. Fale com a equipe do Sistema Zero.',
  TOO_MANY_REQUESTS: 'Muitos pedidos seguidos. Espere um minuto e tente de novo.',
  RATE_LIMITED: 'Muitos pedidos seguidos. Espere um minuto e tente de novo.',
  PAYLOAD_TOO_LARGE: 'O arquivo é grande demais. Divida a planilha em partes menores.',
}

export const CONNECTION_MESSAGE =
  'Não foi possível falar com o Escola agora. Confira a internet e tente de novo.'

/** A frase do erro, pela ordem: a do serviço, a do código, a do status, a de reserva. */
export function escolaErrorMessage(body: unknown, status: number, fallback: string): string {
  const error = (body as { error?: { code?: unknown; message?: unknown } } | null)?.error
  const code = typeof error?.code === 'string' ? error.code : ''
  const message = typeof error?.message === 'string' ? error.message.trim() : ''
  // Os envelopes fixos da borda e do serviço não dizem nada à pessoa.
  const generic =
    !message ||
    message.length > 300 ||
    /^(Requisição inválida|Erro interno|Página não encontrada)\.?$/.test(message) ||
    code === 'SERVICE_UNAVAILABLE' ||
    code === 'UPSTREAM_ERROR'
  if (!generic) return message
  if (code && CODE_MESSAGES[code]) return CODE_MESSAGES[code] as string
  if (status === 401) return CODE_MESSAGES.UNAUTHORIZED as string
  if (status === 429) return CODE_MESSAGES.TOO_MANY_REQUESTS as string
  if (status >= 500) return CODE_MESSAGES.SERVICE_UNAVAILABLE as string
  return fallback
}

/** Uma chamada ao BFF do Escola, com JSON (ou sem corpo). Nunca lança: rede caída vira status 0. */
export async function escolaFetch<T = unknown>(
  path: string,
  init: {
    method?: 'POST' | 'PUT' | 'PATCH' | 'DELETE'
    body?: unknown
    /** D2: o player do mural cancela o pedido do ambiente e do Pro quando o jogo fecha. */
    signal?: AbortSignal
  } = {},
): Promise<EscolaResult<T>> {
  try {
    const res = await fetch(path, {
      method: init.method ?? 'POST',
      headers: init.body === undefined ? undefined : { 'content-type': 'application/json' },
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
      ...(init.signal ? { signal: init.signal } : {}),
    })
    const body = (await res.json().catch(() => null)) as T | null
    return { ok: res.ok, status: res.status, body }
  } catch {
    return { ok: false, status: 0, body: null }
  }
}

/** A frase de um resultado que não deu certo (rede caída tem a sua). */
export function resultMessage(result: EscolaResult, fallback: string): string {
  return result.status === 0
    ? CONNECTION_MESSAGE
    : escolaErrorMessage(result.body, result.status, fallback)
}
