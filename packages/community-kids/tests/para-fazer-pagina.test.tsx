import { describe, expect, test } from 'bun:test'
import type { SchoolLearnerHomeActivityView } from '@sistemazero/core/institutions'
import { composeParaFazer } from '@sistemazero/member-shell/lib/para-fazer'
import { renderToStaticMarkup } from 'react-dom/server'
import {
  diaDoPrazo,
  ParaFazerDestaque,
  ParaFazerPagina,
  schoolHomeHref,
} from '../src/components/kids/para-fazer/para-fazer'

/** Marco B (B3, prancha XX-2): a página "Para fazer" e o destaque do Aprender. */
const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`
const escola: SchoolLearnerHomeActivityView = {
  activityId: id(1),
  institutionName: 'Escola Aurora',
  className: '5º ano B',
  kind: 'biblioteca_atividade',
  contentId: id(2),
  contentRevisionId: id(3),
  title: 'Placar com pontos e vidas',
  parentId: id(4),
  parentTitle: 'Biblioteca Escolar',
  number: null,
  dueAt: '2027-03-16T23:59:00.000Z',
  dueOn: '2027-03-16',
  mayContinueAtHome: true,
  teacherName: 'Prof. Rafael',
  unreadMessages: 1,
  receivedAt: '2027-03-10T12:00:00.000Z',
}
const sala = {
  ...escola,
  activityId: id(5),
  title: 'Jogo da memória em dupla',
  mayContinueAtHome: false,
  dueOn: null,
  unreadMessages: 0,
}
const sugestao = {
  suggestionId: id(10),
  libraryId: id(11),
  activityId: id(12),
  revisionId: id(13),
  variantId: null,
  activityTitle: 'Contador de moedas',
  suggestedAt: '2027-03-01T12:00:00.000Z',
  attempt: null,
}
const tentativa = (state: 'in_progress' | 'completed') => ({
  attemptId: id(20),
  activityId: id(21),
  libraryId: id(11),
  activityTitle: 'Fuga do labirinto',
  state,
  sharedSessionId: null,
  updatedAt: '2027-03-05T12:00:00.000Z',
})
const look = { kind: 'faixa', visual: 'construtor' } as const

describe('o Para fazer de casa', () => {
  test('Da escola (prazo, professora, recado, "Fazer na escola"), Da família e Continuar', () => {
    const view = composeParaFazer({
      school: [escola, sala],
      suggestions: [sugestao],
      attempts: [tentativa('in_progress')],
      withFamily: true,
    })
    const html = renderToStaticMarkup(
      <ParaFazerPagina view={view} look={look} adulto={false} courseSlugs={new Map()} />,
    )
    for (const texto of [
      'Da escola',
      '5º ano B · Prof. Rafael',
      'até terça, 16 de março',
      '1 recado novo da professora',
      'Fazer na escola',
      'Da família',
      'Sugestão da família',
      'Ainda não começou',
      'Continuar',
      'Em construção',
    ])
      expect([texto, html.includes(texto)]).toEqual([texto, true])
    // A só de sala não abre: o cartão dela não tem link de começar.
    expect(html.includes('Começar: Jogo da memória em dupla')).toBe(false)
    expect(html.includes('Começar: Placar com pontos e vidas')).toBe(true)
    expect(html.includes('Você já fez')).toBe(false)
  })

  test('Realizador: "Da turma", "Fazer em sala" e nunca "Da família"', () => {
    const view = composeParaFazer({
      school: [sala],
      suggestions: [sugestao],
      attempts: [],
      withFamily: false,
    })
    const html = renderToStaticMarkup(
      <ParaFazerPagina view={view} look={{ kind: 'kids' }} adulto courseSlugs={new Map()} />,
    )
    expect(html).toContain('Da turma')
    expect(html).toContain('Fazer em sala')
    expect(html.includes('Da família')).toBe(false)
  })

  test('sem nada, o vazio leva às trilhas; o destaque some', () => {
    const view = composeParaFazer({
      school: [],
      suggestions: [],
      attempts: [tentativa('completed')],
      withFamily: true,
    })
    const html = renderToStaticMarkup(
      <ParaFazerPagina
        view={view}
        look={{ kind: 'arquiteto' }}
        adulto={false}
        courseSlugs={new Map()}
      />,
    )
    expect(html).toContain('Nada para fazer agora')
    expect(html).toContain('href="/trilhas"')
    expect(
      renderToStaticMarkup(
        <ParaFazerDestaque view={view} look={look} adulto={false} courseSlugs={new Map()} />,
      ),
    ).toBe('')
  })

  test('o destaque mostra até 3 e "Ver tudo"', () => {
    const view = composeParaFazer({
      school: [escola, sala],
      suggestions: [sugestao],
      attempts: [tentativa('in_progress')],
      withFamily: true,
    })
    const html = renderToStaticMarkup(
      <ParaFazerDestaque view={view} look={look} adulto={false} courseSlugs={new Map()} />,
    )
    expect(html.match(/<li/g)?.length).toBe(3)
    expect(html).toContain('href="/atividades"')
    expect(html).toContain('Ver tudo')
  })

  test('a aula da Jornada abre pelo curso da criança; sem o curso, não abre', () => {
    const aula = { ...escola, kind: 'jornada_aula' as const }
    expect(schoolHomeHref(aula, new Map([[escola.parentId, 'a-chave-do-farol']]))).toBe(
      `/cursos/a-chave-do-farol/aulas/${escola.contentId}`,
    )
    expect(schoolHomeHref(aula, new Map())).toBeNull()
    expect(schoolHomeHref(sala, new Map())).toBeNull()
    expect(schoolHomeHref(escola, new Map())).toBe(
      `/bibliotecas/atividade/${escola.contentId}?revisao=${escola.contentRevisionId}&biblioteca=${escola.parentId}`,
    )
  })

  test('Faísca: "Pedidos para você" com o cartão inteiro como link e selos no lugar das frases', () => {
    const view = composeParaFazer({
      school: [escola, sala],
      suggestions: [sugestao],
      attempts: [tentativa('in_progress')],
      withFamily: true,
    })
    const html = renderToStaticMarkup(
      <ParaFazerDestaque
        view={view}
        look={{ kind: 'faixa', visual: 'faisca' }}
        adulto={false}
        courseSlugs={new Map()}
      />,
    )
    expect(html).toContain('Pedidos para você')
    expect(html).not.toContain('>Para fazer<')
    // A escola: o dia do prazo num selo e o recado como envelope com o número.
    expect(diaDoPrazo('2027-03-16')).toBe('terça')
    expect(html).toContain('até terça')
    expect(html).toContain('aria-label="1 recado novo da professora"')
    expect(html).not.toContain('Prof. Rafael')
    // A atividade da sala não é link e diz onde se faz.
    expect(html).toContain('Na escola')
    // Sem botões "Começar"/"Continuar": o cartão inteiro é o link.
    expect(html).not.toMatch(/>Começar</)
    expect(html).toContain(`href="/bibliotecas/atividade/${id(2)}`)
    // O Ouvir da seção fica fora dos links (sem voz no teste ele não desenha);
    // o "Ver todos" com o número no celular.
    expect(/<a [^>]*>(?:(?!<\/a>).)*<button/s.test(html)).toBe(false)
    expect(html).toContain('Ver todos os pedidos (4)')
  })
})
