/** Transporte pelo BFF real do Admin, com a sessão privada já autenticada da equipe. */
import { readFileSync } from 'node:fs'

const origin = 'https://admin-staging-f8fe.up.railway.app'
const mappings = [
  ['/activity-manifests', '/api/activity-library/manifests'],
  ['/activity-drafts', '/api/activity-library/drafts'],
  ['/activity-previews', '/api/activity-library/previews'],
  ['/activity-libraries', '/api/activity-library/libraries'],
  ['/band-tracks', '/api/members/faixas/trilhas'],
  ['/learning-areas', '/api/members/faixas/areas'],
  ['/age-bands', '/api/members/faixas'],
  ['/courses', '/api/members/courses'],
  ['/modules', '/api/members/modules'],
  ['/lessons', '/api/members/lessons'],
] as const

export function createAdminTransport(sessionPath: string) {
  const state = JSON.parse(readFileSync(sessionPath, 'utf8'))
  const host = new URL(origin).hostname
  const cookies = state.cookies.filter(
    (c: any) =>
      (c.domain === host || (c.domain.startsWith('.') && host.endsWith(c.domain))) &&
      (c.expires === -1 || c.expires * 1000 > Date.now()),
  )
  if (!cookies.length) throw Error('Sessão privada de staging ausente ou expirada')
  const cookie = cookies.map((c: any) => c.name + '=' + c.value).join('; ')
  return async (path: string, method = 'GET', body?: unknown) => {
    const mapping = mappings.find(
      ([prefix]) =>
        path === prefix || path.startsWith(prefix + '/') || path.startsWith(prefix + '?'),
    )
    if (!mapping) throw Error('Rota fora do cadastro de Matemática')
    const response = await fetch(origin + mapping[1] + path.slice(mapping[0].length), {
      method,
      redirect: 'error',
      headers: {
        cookie,
        origin,
        referer: origin + '/admin/faixas/matriz',
        'content-type': 'application/json',
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(90000),
    })
    const value = await response.json().catch(() => null)
    if (!response.ok)
      throw Error(
        `${method} ${path}: ${response.status} ${value?.error?.code ?? ''} ${String(value?.error?.message ?? '').slice(0, 400)}`,
      )
    return value
  }
}
