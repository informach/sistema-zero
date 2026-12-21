import { afterEach, describe, expect, mock, test } from 'bun:test'
import { render, screen } from '@testing-library/react'
import {
  CHILD_TABS,
  childTabOf,
  PARENT_COURSES_HREF,
  parentCourseHref,
} from '../src/app/(app)/minha-familia/parent-routes'
import { ParentsClient } from '../src/app/(app)/minha-familia/parents-client'

/**
 * Os cursos para pais vistos do Família (veio do `parent-courses.test.tsx` do Kids). Os cursos
 * ainda moram no Kids até a Etapa 3: o Família só aponta para eles pela ponte `/kids/...`, sem ler
 * nem vender nada. O Início que lia o curso comprado, o guia do curso e o destaque da Comunidade
 * (a régua `resolveParentArea`) ficaram para trás com a mudança.
 */
const originalFetch = globalThis.fetch
afterEach(() => {
  globalThis.fetch = originalFetch
})

describe('endereços dos cursos para pais e das abas do filho', () => {
  test('o curso e a aula abrem no Kids pela ponte', () => {
    expect(PARENT_COURSES_HREF).toBe('/aprender')
    expect(parentCourseHref('ajudar')).toBe('/cursos/ajudar')
    expect(parentCourseHref('ajudar', 'l1')).toBe('/cursos/ajudar/aulas/l1')
  })

  test('a aba do filho: as quatro da Mesa, os nomes antigos e o padrão', () => {
    expect(CHILD_TABS).toEqual(['semana', 'criacoes', 'limites', 'autorizacoes', 'perfil'])
    expect(childTabOf('limites')).toBe('limites')
    // Os nomes de antes do lote 3 continuam abrindo no lugar certo.
    expect(childTabOf('jogo')).toBe('limites')
    expect(childTabOf('aparelhos')).toBe('limites')
    expect(childTabOf('acesso')).toBe('limites')
    expect(childTabOf('progresso')).toBe('semana')
    expect(childTabOf('escola')).toBe('semana')
    expect(childTabOf('qualquer')).toBe('semana')
    expect(childTabOf(undefined)).toBe('semana')
  })
})

describe('o Resumo de quem ainda não tem criança na família', () => {
  test('aponta os cursos para pais no Kids e não oferece a área da criança', () => {
    globalThis.fetch = Object.assign(
      mock(async () => Response.json({}, { status: 503 })),
      { preconnect: originalFetch.preconnect },
    )
    render(
      <ParentsClient
        accountId="conta-curso"
        parentName="Helena"
        initialProfiles={[]}
        avatarPhotoByProfile={{}}
        profileAllowance={{ kind: 'none' }}
      />,
    )
    expect(
      screen.getByRole('link', { name: 'Abrir os cursos para você' }).getAttribute('href'),
    ).toBe('/aprender')
    expect(screen.getByText('Ainda não há nenhuma criança na sua família.')).toBeTruthy()
    expect(screen.queryByRole('link', { name: 'Ir para a área da criança' }) === null).toBe(true)
    expect(screen.queryByText('R$', { exact: false }) === null).toBe(true)
  })
})
