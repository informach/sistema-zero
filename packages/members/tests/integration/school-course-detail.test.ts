import { describe, expect, test } from 'bun:test'
import type { SchoolLearningExecutionRequest } from '../../src/application/learning/learning-execution-request'
import { buildApp } from '../helpers'

// C2 (Sistema Zero Escola): a página do curso do tablet. A sessão do crachá projeta o curso só pela
// fonte da escola (`schoolDetail`, a vaga do contrato), nunca pela licença da conta.

const PERFIL = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'
const ESCOLA = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
const SESSAO = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc'

const school = {
  'x-auth-user-id': PERFIL,
  'x-auth-user-status': 'active',
  'x-auth-kids-context': 'school',
  'x-auth-kids-session-id': SESSAO,
  'x-auth-kids-institution-id': ESCOLA,
}

function montar(withFactory = true) {
  const built: Record<string, string | undefined>[] = []
  const asked: { slug: string; profileId: string }[] = []
  const env = buildApp({
    ...(withFactory
      ? {
          schoolLearningRequest: (headers) => {
            built.push(headers)
            return {
              actor: { kind: 'school_student', userId: headers['x-auth-user-id'] },
            } as unknown as SchoolLearningExecutionRequest
          },
        }
      : {}),
    schoolCourseDetail: async (request, slug) => {
      asked.push({ slug, profileId: request.actor.userId })
      return { viewMode: 'study', slug } as never
    },
  })
  const get = (path: string, headers: Record<string, string>) =>
    env.app.handle(new Request(`http://localhost${path}`, { headers }))
  return { get, built, asked }
}

describe('C2: o curso no tablet da escola', () => {
  test('a sessão do crachá lê o curso pela fonte da escola', async () => {
    const { get, built, asked } = montar()
    const res = await get('/members/courses/a-chave-do-farol', school)
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ viewMode: 'study', slug: 'a-chave-do-farol' })
    expect(asked).toEqual([{ slug: 'a-chave-do-farol', profileId: PERFIL }])
    expect(built.length).toBe(1)
  })

  test('o público adulto e a falta do despachante escolar fecham, sem cair na licença da conta', async () => {
    const adult = montar()
    const refused = await adult.get('/members/courses/a-chave-do-farol?audience=adult', school)
    expect(refused.status).toBe(403)
    expect(adult.asked).toEqual([])
    const missing = montar(false)
    expect((await missing.get('/members/courses/a-chave-do-farol', school)).status).toBe(503)
    expect(missing.asked).toEqual([])
  })
})
