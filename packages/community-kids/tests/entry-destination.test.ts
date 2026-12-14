import { describe, expect, test } from 'bun:test'
import { entryLinks, entryRedirect } from '../src/lib/entry-destination'

const SESSION = '44444444-4444-4444-8444-444444444444'
const DEVICE = '55555555-5555-4555-8555-555555555555'
const student = {
  kids: { kind: 'student' as const, sessionId: SESSION, deviceId: DEVICE, grantId: DEVICE },
}
// A claim adulta antiga do Kids (`kids.parent`) saiu no corte da área dos pais (camada 3).
const parent = {
  kids: { kind: 'parent', sessionId: SESSION, authenticatedAt: 1 },
} as unknown as Parameters<typeof entryRedirect>[0]

describe('/login com sessão válida não pede a escolha de novo', () => {
  test('a criança vai para a área dela, ou para a aula interna do link', () => {
    expect(entryRedirect(student, null)).toBe('/')
    expect(entryRedirect(student, '/cursos/cade/aulas/1')).toBe('/cursos/cade/aulas/1')
    // Destino externo, da API ou da área adulta não serve para a criança.
    expect(entryRedirect(student, 'https://evil.example')).toBe('/')
    expect(entryRedirect(student, '//evil.example')).toBe('/')
    expect(entryRedirect(student, '/pais')).toBe('/')
  })

  test('a sessão parental antiga não tem mais destino no Kids: a escolha aparece', () => {
    // A área dos pais saiu do Kids (proposta Família #32, fase 1); o cartão leva ao Família.
    expect(entryRedirect(parent, null)).toBeNull()
    expect(entryRedirect(parent, '/pais/conta')).toBeNull()
  })

  test('sem sessão (ou sessão antiga sem contexto) mostra a escolha', () => {
    expect(entryRedirect(null, '/cursos/x')).toBeNull()
    expect(entryRedirect({}, null)).toBeNull()
  })

  test('o cartão da criança leva adiante só o destino que a área dela aceita', () => {
    expect(entryLinks(null)).toEqual({ student: '/login/aluno' })
    expect(entryLinks('/cursos/cade/aulas/1')).toEqual({
      student: `/login/aluno?next=${encodeURIComponent('/cursos/cade/aulas/1')}`,
    })
    expect(entryLinks('/pais?child=x')).toEqual({ student: '/login/aluno' })
  })
})

test('volta à trilha ou atividade pedida e ignora next duplicado', () => {
  for (const path of ['/trilhas/abc', '/atividades', '/bibliotecas/atividade/a?parte=1']) {
    expect(entryRedirect(student, path)).toBe(path)
    expect(entryLinks(path).student).toBe(`/login/aluno?next=${encodeURIComponent(path)}`)
  }
  expect(entryLinks(['/trilhas', '/atividades'])).toEqual({ student: '/login/aluno' })
})
