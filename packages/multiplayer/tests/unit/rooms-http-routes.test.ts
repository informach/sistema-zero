import { expect, test } from 'bun:test'
import { PROFILE_REVOCATION_PATH } from '@sistemazero/core/multiplayer/profile-revocation'
import { PUBLICATION_WITHDRAWAL_PATH } from '@sistemazero/core/multiplayer/publication-withdrawal'
import { SUBJECT_PURGE_PATH } from '@sistemazero/core/multiplayer/subject-purge'
import { ROOMS_HTTP_ROUTES } from '../../src/infrastructure/colyseus/server'

// O roteador do Colyseus só repassa à API o que está em `ROOMS_HTTP_ROUTES`: uma rota da API fora
// da tabela responde 404 no servidor de verdade, mesmo com o teste da API verde (6.4 e 5.3c).

const ID = '2b7748bc-d3e3-4aff-bd94-3f514b53c44f'
const SERVED: readonly (readonly ['GET' | 'POST', string])[] = [
  ['GET', '/healthz'],
  ['GET', '/readyz'],
  ['POST', '/v1/rooms'],
  ['POST', `/v1/rooms/${ID}/seats`],
  ['POST', `/v1/rooms/${ID}/close`],
  ['POST', `/v1/rooms/${ID}/connect`],
  ['GET', `/v1/rooms/${ID}/artifact`],
  ['POST', `/v1/rooms/${ID}/invitations`],
  ['GET', `/v1/rooms/${ID}/admissions`],
  ['POST', `/v1/rooms/${ID}/admissions/${ID}/approve`],
  ['POST', `/v1/rooms/${ID}/admissions/${ID}/deny`],
  ['GET', `/v1/rooms/${ID}/participants`],
  ['POST', `/v1/rooms/${ID}/participants/${ID}/kick`],
  ['POST', `/v1/rooms/${ID}/reports`],
  ['POST', '/v1/invitations/resolve'],
  ['POST', '/v1/invitations/request'],
  ['GET', `/v1/admissions/${ID}`],
  // MP-45: quem pediu cancela; quem tem lugar vê os lugares.
  ['POST', `/v1/admissions/${ID}/cancel`],
  ['GET', `/v1/rooms/${ID}/roster`],
  // MP-63: como a sala acabou (a tela de fim).
  ['GET', `/v1/rooms/${ID}/outcome`],
  // 5.3b: o responsável da criança de outra família.
  ['GET', `/v1/guardian/children/${ID}/admissions`],
  ['GET', `/v1/guardian/children/${ID}/trusted-links`],
  ['POST', `/v1/guardian/admissions/${ID}/approve`],
  ['POST', `/v1/guardian/admissions/${ID}/deny`],
  ['POST', `/v1/guardian/trusted-links/${ID}/revoke`],
  ['POST', '/internal/v1/socket-route'],
  ['GET', '/internal/v1/node'],
  ['GET', '/internal/v1/metrics'],
  ['POST', '/internal/v1/drain'],
  ['POST', `/internal/v1/rooms/${ID}/recover`],
  ['POST', `/internal/v1/rooms/${ID}/shutdown`],
  ['POST', `/internal/v1/rooms/${ID}/remove`],
  // 5.5c: o aviso imediato ficou fora da tabela e respondia 404 no servidor de verdade.
  ['POST', PROFILE_REVOCATION_PATH],
  ['POST', `/internal/v1/rooms/${ID}/recheck`],
  // MP-25: a publicação retirada, do Hub, e o repasse ao nó dono da sala.
  ['POST', PUBLICATION_WITHDRAWAL_PATH],
  ['POST', `/internal/v1/rooms/${ID}/publication-check`],
  // MP-55: a exclusão pedida pelo Members.
  ['POST', SUBJECT_PURGE_PATH],
]

const matches = (pattern: string, path: string) =>
  new RegExp(`^${pattern.replace(/:[A-Za-z]+/g, '[^/]+')}$`).test(path)

test('cada rota que a API atende está na tabela do roteador, com o método certo', () => {
  for (const [method, path] of SERVED)
    expect({
      method,
      path,
      routed: ROOMS_HTTP_ROUTES.some(([pattern, m]) => m === method && matches(pattern, path)),
    }).toEqual({ method, path, routed: true })
})

test('a tabela não tem rota que a API não atende', () => {
  for (const [pattern, method] of ROOMS_HTTP_ROUTES)
    expect({
      pattern,
      method,
      served: SERVED.some(([m, path]) => m === method && matches(pattern, path)),
    }).toEqual({ pattern, method, served: true })
})
