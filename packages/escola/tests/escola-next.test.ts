import { describe, expect, test } from 'bun:test'
import { escolaLoginHref, safeEscolaNext } from '../src/lib/escola-next'
import { type EscolaAccess, sectionGate } from '../src/lib/escola-session'

describe('o destino depois de entrar (next)', () => {
  test('aceita a raiz e as áreas do Escola, com a busca', () => {
    expect(safeEscolaNext('/')).toBe('/')
    expect(safeEscolaNext('/turmas')).toBe('/turmas')
    expect(safeEscolaNext('/turmas?aba=alunos&ano=2026')).toBe('/turmas?aba=alunos&ano=2026')
    expect(safeEscolaNext('/equipe/convites')).toBe('/equipe/convites')
  })

  test('recusa endereço de fora, barra dupla, barra invertida e caractere de controle', () => {
    for (const raw of [
      'https://exemplo.com/turmas',
      '//exemplo.com/turmas',
      '/\\exemplo.com',
      '/turmas\\..\\x',
      'javascript:alert(1)',
      'turmas',
      ' /turmas',
      '/turmas\n',
      '/turmas\t',
      `/${'a'.repeat(600)}`,
      null,
      undefined,
      '',
    ])
      expect(safeEscolaNext(raw)).toBeNull()
  })

  test('recusa caminho fora das áreas do menu, inclusive depois de normalizado', () => {
    for (const raw of ['/login', '/api/auth/login', '/senha', '/turmasx', '/turmas/../../login'])
      expect(safeEscolaNext(raw)).toBeNull()
    // O ponto-ponto que volta para outra área do Escola vale como a área normalizada.
    expect(safeEscolaNext('/turmas/../equipe')).toBe('/equipe')
  })

  test('o login leva o destino codificado; a raiz e o destino recusado não viram next', () => {
    expect(escolaLoginHref('/turmas?aba=alunos')).toBe('/login?next=%2Fturmas%3Faba%3Dalunos')
    expect(escolaLoginHref('/')).toBe('/login')
    expect(escolaLoginHref('//exemplo.com')).toBe('/login')
    expect(escolaLoginHref(null)).toBe('/login')
  })

  test('a página sem sessão manda ao login com a própria área em next', () => {
    const anonymous: EscolaAccess = { state: 'anonymous' }
    expect(sectionGate(anonymous, 'turmas')).toEqual({
      kind: 'redirect',
      to: '/login?next=%2Fturmas',
    })
    expect(sectionGate(anonymous, 'relatorios')).toEqual({
      kind: 'redirect',
      to: '/login?next=%2Frelatorios',
    })
    // Recusada ou não confirmada fica na tela do layout, sem ir ao login.
    expect(sectionGate({ state: 'unavailable' }, 'turmas')).toEqual({ kind: 'blocked' })
    expect(sectionGate({ state: 'denied', reason: 'sem-vinculo' }, 'turmas')).toEqual({
      kind: 'blocked',
    })
  })

  test('A4: o curso e a aula mandam o próprio endereço; o que não é do Escola cai na raiz', () => {
    const anonymous: EscolaAccess = { state: 'anonymous' }
    const aula = '/formacao/cursos/mediador-de-criacao/aulas/aaaaaaaa-aaaa-4aaa-8aaa-000000000001'
    expect(sectionGate(anonymous, 'formacao', aula)).toEqual({
      kind: 'redirect',
      to: `/login?next=${encodeURIComponent(aula)}`,
    })
    expect(safeEscolaNext('/trilhas/cursos/a-chave-do-farol')).toBe(
      '/trilhas/cursos/a-chave-do-farol',
    )
    // Trilhas por faixa (U3): a Jornada não é mais área do Escola (o endereço antigo é levado às
    // Trilhas pelo next.config antes da página); como destino do login, não vale.
    expect(safeEscolaNext('/jornada/cursos/a-chave-do-farol')).toBeNull()
    expect(sectionGate(anonymous, 'trilhas', '//exemplo.com/trilhas')).toEqual({
      kind: 'redirect',
      to: '/login',
    })
  })
})
