import { describe, expect, test } from 'bun:test'
import { SubjectToolUsageSchema } from '@sistemazero/core/learning-identity/tool-usage'
import { renderToStaticMarkup } from 'react-dom/server'
import {
  CourseProgressCard,
  MoldaUsageCard,
  ToolUsageGrid,
} from '../src/components/members/usage-cards'
import { relativeDayLabel } from '../src/lib/format'

/**
 * O cartão do Molda em "Ferramentas e comunidades" (06/09): criações na nuvem + última
 * atividade; a grade distingue indisponibilidade de contagem conhecida.
 */
const learner = SubjectToolUsageSchema.parse({
  subject: { kind: 'learner_profile', profileId: '10000000-0000-4000-8000-000000000001' },
  pensa: { projects: 0, projectsCompleted: 0, lastActivityAt: null },
  pinta: { drawings: 0, deliveries: 0, lastActivityAt: null },
  estudio: { creations: 0, deliveries: 0, lastActivityAt: null },
  molda: null,
  clube: null,
  mural: null,
  states: {
    pensa: 'known',
    pinta: 'known',
    estudio: 'known',
    molda: 'unavailable',
    clube: 'unavailable',
    mural: 'unavailable',
  },
})

test('curso feito pelo responsável recebe o selo Pais', () => {
  const html = renderToStaticMarkup(
    <CourseProgressCard
      course={{
        courseRef: 'pais',
        title: 'Curso para pais',
        status: 'published',
        audience: 'kids',
        learner: 'parents',
        completedLessons: 1,
        totalLessons: 2,
        percent: 50,
      }}
    />,
  )
  expect(html).toContain('Pais')
  expect(html).not.toContain('>Kids<')
  expect(html).toContain('50%')
})

describe('cartão do Molda na ficha do aluno', () => {
  test('mostra as criações na nuvem (singular/plural) e a última atividade', () => {
    const one = renderToStaticMarkup(
      <MoldaUsageCard name="Molda" usage={{ creations: 1, lastActivityAt: null }} />,
    )
    expect(one).toContain('1 criação na nuvem')
    expect(one).toContain('Nunca abriu')
    // Data FIXA e explícita (nunca `new Date()`): o rótulo vem do `relativeDayLabel` e o cartão
    // põe "em" antes de uma data curta, então a asserção compara com a saída do próprio helper
    // em vez de depender do dia em que o teste roda ("hoje" é coberto em `tool-usage.test.ts`).
    const lastActivityAt = '2026-06-10T12:00:00.000Z'
    const label = relativeDayLabel(lastActivityAt)
    expect(label).toMatch(/^\d{2}\/\d{2}\/\d{4}$/)
    const many = renderToStaticMarkup(
      <MoldaUsageCard name="Molda" usage={{ creations: 3, lastActivityAt }} />,
    )
    expect(many).toContain('3 criações na nuvem')
    expect(many).toContain(`última atividade em ${label}`)
  })

  test('Molda indisponível explicitamente não vira zero; Pinta conhecido continua visível', () => {
    const html = renderToStaticMarkup(
      <ToolUsageGrid
        usage={learner}
        owned={[
          { kind: 'molda', name: 'Molda' },
          { kind: 'pinta', name: 'Pinta' },
        ]}
      />,
    )
    expect(html).toContain('Indisponível agora')
    expect(html).toContain('0 desenhos na nuvem')
  })

  test('com o campo, a grade mostra o número', () => {
    const html = renderToStaticMarkup(
      <ToolUsageGrid
        usage={SubjectToolUsageSchema.parse({
          ...learner,
          molda: { creations: 2, deliveries: 0, lastActivityAt: null },
          states: { ...learner.states, molda: 'known' },
        })}
        owned={[{ kind: 'molda', name: 'Molda' }]}
      />,
    )
    expect(html).toContain('2 criações na nuvem')
    expect(html).toContain('0 entregas')
    expect(html).not.toContain('undefined')
    // Compatibilidade do cartão isolado: a grade qualificada não recebe esse DTO antigo.
    const legacy = renderToStaticMarkup(
      <MoldaUsageCard name="Molda" usage={{ creations: 2, lastActivityAt: null }} />,
    )
    expect(legacy).toContain('2 criações na nuvem')
    expect(legacy).not.toContain('entrega')
  })

  test('com as entregas do bloco de aula, o cartão as mostra como o do Pinta', () => {
    const html = renderToStaticMarkup(
      <ToolUsageGrid
        usage={SubjectToolUsageSchema.parse({
          ...learner,
          molda: { creations: 2, deliveries: 1, lastActivityAt: null },
          states: { ...learner.states, molda: 'known' },
        })}
        owned={[{ kind: 'molda', name: 'Molda' }]}
      />,
    )
    expect(html).toContain('2 criações na nuvem')
    expect(html).toContain('· 1 entrega')
    const many = renderToStaticMarkup(
      <MoldaUsageCard name="Molda" usage={{ creations: 0, deliveries: 3, lastActivityAt: null }} />,
    )
    expect(many).toContain('3 entregas')
  })
})
