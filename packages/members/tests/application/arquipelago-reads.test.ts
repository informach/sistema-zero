import { describe, expect, mock, test } from 'bun:test'
import { JOURNEY_LEVEL_SLUGS } from '@sistemazero/core/journey'
import { SERVER_BLOCK_CATALOG } from '@sistemazero/studio/server-catalog'
import { ArquipelagoReadsService } from '../../src/application/arquipelago/arquipelago-reads.service'

/**
 * Trilhas por faixa (T9): o Arquipélago não depende mais da Jornada do Criador. É só da equipe e vê
 * tudo aberto; o currículo de blocos sai só dos cursos publicados.
 */
const A = '00000000-0000-4000-8000-00000000000a'
const B = '00000000-0000-4000-8000-00000000000b'
const C = '00000000-0000-4000-8000-00000000000c'
const D = '00000000-0000-4000-8000-00000000000d'

const curso = (id: string, over: Record<string, unknown> = {}) => ({
  id,
  title: `Curso ${id.slice(-1)}`,
  slug: `curso-${id.slice(-1)}`,
  modality: 'recorded',
  metadata: { studioUnlockBlocks: ['move_right', 'move_right', 'jump'] },
  ...over,
})

function servico() {
  const courses = {
    listPublishedCourses: mock(async () => [
      curso(A),
      curso(B),
      curso(C, { modality: 'live' }),
      curso(D, { metadata: {} }),
    ]),
  }
  return { s: new ArquipelagoReadsService({ courses } as never), courses }
}

describe('jogador', () => {
  test('tudo aberto nos dois públicos: posição máxima, todos os cursos-base e todos os blocos', async () => {
    const { s } = servico()
    const todos = [...new Set(SERVER_BLOCK_CATALOG.map((b) => b.type))]
    for (const audience of ['kids', 'adult'] as const) {
      expect(await s.jogador({ userId: A, accountId: B, audience })).toEqual({
        posicao: JOURNEY_LEVEL_SLUGS.length,
        total: JOURNEY_LEVEL_SLUGS.length,
        blocos: todos,
        cursosBase: [...JOURNEY_LEVEL_SLUGS],
      })
    }
  })
})

describe('currículo de blocos', () => {
  test('os cursos gravados publicados com blocos, sem lugar na Jornada e sem cursos-base', async () => {
    const { s, courses } = servico()
    const curriculo = await s.curriculoDeBlocos('kids')
    expect(courses.listPublishedCourses).toHaveBeenCalledWith('kids')
    // A oficina ao vivo não se divulga; o curso sem blocos não entra.
    expect(curriculo.cursos.map((c) => c.courseId)).toEqual([A, B])
    expect(curriculo.cursos[0]).toEqual({
      courseId: A,
      titulo: 'Curso a',
      slug: 'curso-a',
      posto: null,
      papel: null,
      blocos: ['move_right', 'jump'],
    })
    expect(curriculo.cursosBase).toEqual([])
    expect(curriculo.versao).toBe(1)
    expect(curriculo.catalogo.length).toBeGreaterThan(0)
  })
})
