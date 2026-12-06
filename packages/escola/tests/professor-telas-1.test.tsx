import { afterAll, describe, expect, mock, test } from 'bun:test'
import { cleanup, render, screen } from '@testing-library/react'

/**
 * A3, telas P1 a P4 (happy-dom): Minhas turmas, A turma, Atividades e Jornada, com os estados
 * vazios e de erro em texto. Compara textos e booleanos (nunca o elemento num `expect` que falha).
 */
// O `mock.module` de um arquivo vale no processo inteiro do `bun test`, e o registro do módulo
// guarda os nomes do primeiro dublê: um dublê sem `notFound` e `redirect` quebrava o arquivo
// seguinte que os importa. Por isso o dublê leva todos os nomes do módulo de verdade e é
// devolvido ao terminar (a receita do community-kids).
const previousNavigation = { ...(await import('next/navigation')) }
mock.module('next/navigation', () => ({
  ...previousNavigation,
  useRouter: () => ({ refresh() {}, push() {}, replace() {} }),
  usePathname: () => '/turmas',
}))
afterAll(() => {
  mock.module('next/navigation', () => previousNavigation)
})
const realFetch = globalThis.fetch
afterAll(() => {
  globalThis.fetch = realFetch
})

const { MinhasTurmasView } = await import('../src/components/screens/minhas-turmas-screen')
const { TurmaView } = await import('../src/components/screens/turma-screen')
const { AtividadesView } = await import('../src/components/screens/atividades-screen')
const { JornadaView } = await import('../src/components/screens/jornada-screen')
const { progressSummary, teacherAttention } = await import('../src/lib/teaching')
const data = await import('./fixtures/professor-data')

const has = (text: string | RegExp) => screen.queryAllByText(text).length > 0
const link = (name: string) => screen.getByRole('link', { name }).getAttribute('href')
/** Revisão da A4: as aulas do posto que abrem para a conta (as feitas e as próximas de cada curso). */
const OPEN = [data.AULA_1, data.AULA_2, data.AULA_3, data.AULA_ILHA]

describe('A3: P1 Minhas turmas', () => {
  test('as turmas com a atividade e o andamento, o que pede atenção, a aula de antes e a formação', () => {
    render(
      <MinhasTurmasView
        data={{
          today: 'Terça, 9 de março',
          personName: 'Paula',
          schoolName: 'Escola Ipê Amarelo',
          cards: [
            {
              klass: data.myClasses[0] as never,
              activity: data.open5A,
              summary: progressSummary(data.results5A),
            },
            { klass: data.myClasses[1] as never, activity: data.open5B, summary: null },
          ],
          attention: teacherAttention(data.attention),
          attentionPartial: false,
          before: {
            lessonId: data.AULA_3,
            courseSlug: 'a-chave-do-farol',
            number: 3,
            courseTitle: 'A Chave do Farol',
            minutes: 40,
            open: true,
          },
          formation: {
            title: 'Mediador de criação',
            slug: 'mediador-de-criacao',
            done: 1,
            total: 4,
            next: 'Testar com a turma',
            nextLessonId: data.AULA_3,
          },
        }}
      />,
    )
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Olá, Paula')
    expect(has('Terça, 9 de março · suas turmas na Escola Ipê Amarelo')).toBe(true)
    expect(has('Biblioteca Escolar · Grupos que multiplicam')).toBe(true)
    expect(has('4 de 21 começaram · 2 concluíram · prazo 12/03')).toBe(true)
    // O andamento que não carregou aparece em texto, não como zero.
    expect(has('O andamento não carregou agora.')).toBe(true)
    // Revisão da A3: a conta do serviço, com a encerrada que tem recado sem ler.
    expect(has('1 trabalho pronto para você olhar')).toBe(true)
    expect(has('1 recado de aluno para ler')).toBe(true)
    expect(has('2 recados de alunos para ler')).toBe(true)
    expect(has('A chave muda o curso, 5º B, encerrada.')).toBe(true)
    expect(link('Ver trabalhos')).toBe(`/atividades/${data.ATIVIDADE_5A}?filtro=olhar`)
    expect(
      screen.getAllByRole('link', { name: 'Ler recados' }).map((a) => a.getAttribute('href')),
    ).toEqual([`/atividades/${data.ATIVIDADE_5B}`, `/atividades/${data.ENCERRADA_5B}`])
    // A4: a aula de antes e a formação abrem a aula no Escola, com a conta da professora.
    expect(link('Fazer a aula 3 (40 min)')).toBe(
      `/jornada/cursos/a-chave-do-farol/aulas/${data.AULA_3}`,
    )
    expect(has('1 de 4 aulas · próxima: "Testar com a turma"')).toBe(true)
    expect(link('Continuar')).toBe(`/formacao/cursos/mediador-de-criacao/aulas/${data.AULA_3}`)
    expect(link('Ver a formação')).toBe('/formacao')
    expect(
      screen.getAllByRole('link', { name: 'Começar a aula' }).map((a) => a.getAttribute('href')),
    ).toEqual([`/turmas/${data.T5A}/aula`, `/turmas/${data.T5B}/aula`])
  })

  test('lote K: o chamado do tablet aparece à parte em "Pede sua atenção"', () => {
    render(
      <MinhasTurmasView
        data={{
          today: 'Terça, 9 de março',
          personName: 'Paula',
          schoolName: null,
          cards: [{ klass: data.myClasses[1] as never, activity: data.open5B, summary: null }],
          attention: teacherAttention({
            items: [{ activity: data.open5B, unreadMessages: 2, helpCalls: 1, toLook: 0 }],
          }),
          attentionPartial: false,
          before: null,
          formation: null,
        }}
      />,
    )
    expect(has('1 aluno chamou você pelo tablet')).toBe(true)
    expect(link('Ver quem chamou')).toBe(`/atividades/${data.ATIVIDADE_5B}`)
    // O outro recado sem ler continua na linha dos recados (o chamado não conta duas vezes).
    expect(has('1 recado de aluno para ler')).toBe(true)
  })

  // Revisão da A4: a aula travada pela anterior (o 423 do Members) não abre direto; o botão leva ao
  // curso, que mostra a ordem e a aula que abre agora.
  test('revisão da A4: a aula de antes que ainda não abre leva ao curso, não à aula', () => {
    render(
      <MinhasTurmasView
        data={{
          today: 'Terça, 9 de março',
          personName: 'Paula',
          schoolName: null,
          cards: [],
          attention: { toLook: [], unread: [] },
          attentionPartial: false,
          before: {
            lessonId: data.AULA_3,
            courseSlug: 'a-chave-do-farol',
            number: 3,
            courseTitle: 'A Chave do Farol',
            minutes: 40,
            open: false,
          },
          formation: null,
        }}
      />,
    )
    expect(has(/Você ainda não fez a aula 3 de A Chave do Farol/)).toBe(true)
    expect(screen.queryAllByRole('link', { name: /Fazer a aula/ }).length).toBe(0)
    expect(link('Ver o curso')).toBe('/jornada/cursos/a-chave-do-farol')
  })

  test('sem turma: o próximo passo; turmas que não carregaram: o cartão de erro', () => {
    const base = {
      today: 'Terça, 9 de março',
      personName: 'Paula',
      schoolName: null,
      attention: { toLook: [], unread: [] },
      attentionPartial: false,
      before: null,
      formation: null,
    }
    const { unmount } = render(<MinhasTurmasView data={{ ...base, cards: [] }} />)
    expect(has('Você ainda não tem turma')).toBe(true)
    expect(has('Pede sua atenção')).toBe(false)
    unmount()
    render(<MinhasTurmasView data={{ ...base, cards: null }} />)
    expect(has('As suas turmas não carregaram agora.')).toBe(true)
  })

  test('revisão da A3: a conta que não carregou não vira "nada pede atenção"', () => {
    const cards = [{ klass: data.myClasses[0] as never, activity: null, summary: null }]
    const base = {
      today: 'Terça, 9 de março',
      personName: 'Paula',
      schoolName: null,
      cards,
      before: null,
      formation: null,
    }
    const { unmount } = render(
      <MinhasTurmasView data={{ ...base, attention: null, attentionPartial: false }} />,
    )
    expect(has('O que pede a sua atenção não carregou agora.')).toBe(true)
    expect(has('Nada pede a sua atenção agora.')).toBe(false)
    unmount()
    render(
      <MinhasTurmasView
        data={{ ...base, attention: { toLook: [], unread: [] }, attentionPartial: true }}
      />,
    )
    expect(has('Nada pede a sua atenção agora.')).toBe(false)
    expect(has('Os trabalhos para olhar da biblioteca não carregaram agora.')).toBe(true)
  })
})

describe('A3: P2 A turma', () => {
  const klass = data.myClasses[1] as never
  test('a atividade atribuída com os alunos, os rascunhos, as anteriores e o andamento', () => {
    render(
      <TurmaView
        data={{
          klass,
          schoolName: 'Escola Ipê Amarelo',
          tab: 'atividades',
          open: { activity: data.open5B, results: data.results5B },
          drafts: [data.draft5B],
          ended: [data.ended5B],
          students: null,
        }}
      />,
    )
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('5º B · 22 alunos')
    expect(
      has(
        'Escola Ipê Amarelo · tarde · Biblioteca Escolar contratada · conversa com o Zappy desligada',
      ),
    ).toBe(true)
    expect(has('Jornada · A Chave do Farol · aula 3: A luz do farol')).toBe(true)
    expect(has('Atividade atribuída · prazo 16/03')).toBe(true)
    expect(has('Feita antes')).toBe(true)
    expect(has('Para você olhar')).toBe(true)
    // Os primeiros seis da lista; o resto no resultado completo.
    expect(has('Yasmin Rocha')).toBe(false)
    expect(has('Mostrando 6 de 22.')).toBe(true)
    expect(link('Ver o resultado completo')).toBe(`/atividades/${data.ATIVIDADE_5B}`)
    // Revisão da A3: atribuir a partir da turma não perde a turma.
    expect(link('Atribuir nova')).toBe(`/jornada?turma=${data.T5B}`)
    expect(has('Rascunhos')).toBe(true)
    expect(has('Encerrada em 27/02 · 22 alunos receberam')).toBe(true)
    expect(has('5 de 22')).toBe(true)
    expect(has(/"Feita antes"/)).toBe(true)
  })

  test('sem atividade aberta: escolher na Jornada ou na biblioteca; a aba Alunos com a situação', () => {
    const { unmount } = render(
      <TurmaView
        data={{
          klass,
          schoolName: null,
          tab: 'atividades',
          open: null,
          drafts: [],
          ended: [],
          students: null,
        }}
      />,
    )
    expect(has('Nenhuma atividade aberta nesta turma')).toBe(true)
    expect(link('Escolher na biblioteca')).toBe(`/atividades?turma=${data.T5B}`)
    expect(link('Escolher na Jornada')).toBe(`/jornada?turma=${data.T5B}`)
    unmount()
    render(
      <TurmaView
        data={{
          klass,
          schoolName: null,
          tab: 'alunos',
          open: null,
          drafts: null,
          ended: null,
          students: data.roster,
        }}
      />,
    )
    expect(screen.getByRole('link', { name: 'Alunos' }).getAttribute('aria-current')).toBe('page')
    expect(screen.getAllByText('Estuda na turma').length).toBe(3)
    expect(has('Esperando o acesso')).toBe(true)
  })
})

describe('A3: P3 Atividades', () => {
  test('o catálogo da biblioteca contratada, o filtro do tempo, o guia e o atribuir com a turma', () => {
    render(
      <AtividadesView
        data={{
          library: data.library,
          classes: data.myClasses,
          activities: [data.open5A],
          selectedId: data.MERCADINHO,
          time: null,
          classId: data.T5B,
        }}
      />,
    )
    expect(has('Biblioteca Escolar · 5º A e 5º B')).toBe(true)
    expect(has('Atribuída ao 5º A')).toBe(true)
    expect(has('50 min · tablet ou computador')).toBe(true)
    expect(screen.getByRole('heading', { name: 'Mercadinho do troco', level: 2 })).toBeTruthy()
    expect(has('Esta atividade não tem apoio extra.')).toBe(true)
    expect(link('Atribuir')).toBe(
      `/atividades/atribuir?atividade=${data.MERCADINHO}&turma=${data.T5B}`,
    )
    expect(link('Até 30 minutos')).toBe(`/atividades?tempo=30&turma=${data.T5B}`)
    expect(
      has(
        'A escola contratou a Biblioteca Escolar para o 5º A e o 5º B. Turma sem biblioteca atribui só as aulas da Jornada.',
      ),
    ).toBe(true)
  })

  test('sem turma coberta: a biblioteca não aparece e a tela leva à Jornada', () => {
    render(
      <AtividadesView
        data={{
          library: null,
          classes: [data.sixth],
          activities: [],
          selectedId: null,
          time: null,
          classId: null,
        }}
      />,
    )
    expect(has('Biblioteca Escolar · não contratada')).toBe(true)
    expect(has('A Biblioteca Escolar não foi contratada para as suas turmas')).toBe(true)
    expect(has('Grupos que multiplicam')).toBe(false)
    expect(link('Ir para a Jornada')).toBe('/jornada')
  })
})

describe('A3: P4 Jornada', () => {
  test('os postos, o posto com a trilha, o que a conta fez e o cartão da aula', () => {
    render(
      <JornadaView
        data={{
          journey: data.journey,
          lesson: data.lessonCard,
          use: { [data.AULA_3]: { assigned: ['5º B'], running: ['5º B'] } },
          classId: null,
          open: OPEN,
        }}
      />,
    )
    expect(screen.getByRole('link', { name: 'Faísca' }).getAttribute('aria-current')).toBe('page')
    expect(link('Construtor')).toBe('/jornada?posto=coder')
    expect(has('Posto 1 · Blocos · Jogo 2D e 3D')).toBe(true)
    expect(has('Você: 2 de 4 aulas')).toBe(true)
    expect(has('A Chave do Farol · 2D')).toBe(true)
    expect(has('Você ainda não fez · em andamento no 5º B')).toBe(true)
    expect(screen.getAllByRole('link', { name: 'Atribuir' })[0]?.getAttribute('href')).toBe(
      `/atividades/atribuir?aula=${data.AULA_1}`,
    )
    expect(has('EF05CO04')).toBe(true)
    expect(has('Não conclui no tablet')).toBe(true)
    // D3: a galeria da aula abriu no tablet; só fecha sem trabalhos desta aula para escolher.
    expect(
      has(
        /o certificado, um material para baixar, uma ação na plataforma ou uma galeria sem trabalhos desta aula/,
      ),
    ).toBe(true)
    expect(has(/a entrega pela galeria/)).toBe(false)
    expect(has(/desenho do Pinta/)).toBe(false)
    expect(has(/a conclusão fica para casa/)).toBe(true)
    expect(has('2 de 4 aulas de Faísca')).toBe(true)
  })

  test('C3: a aula que conclui no tablet avisa quem entra com o perfil da família', () => {
    render(
      <JornadaView
        data={{
          journey: data.journey,
          lesson: { ...data.lessonCard, tabletCompletion: true },
          use: {},
          classId: null,
          open: OPEN,
        }}
      />,
    )
    expect(has('Conclui no tablet')).toBe(true)
    expect(has(/Quem entra no tablet com o perfil da família ainda não guarda/)).toBe(true)
    cleanup()
    render(
      <JornadaView
        data={{
          journey: data.journey,
          lesson: {
            ...data.lessonCard,
            tabletCompletion: true,
            familyProfileTabletCompletion: true,
          },
          use: {},
          classId: null,
          open: OPEN,
        }}
      />,
    )
    expect(has(/perfil da família ainda não guarda/)).toBe(false)
  })

  test('A4: a aula feita é "Ver aula", a não feita é "Fazer a aula", e as duas abrem no Escola', () => {
    render(
      <JornadaView
        data={{
          journey: data.journey,
          lesson: data.lessonCard,
          use: {},
          classId: null,
          open: OPEN,
        }}
      />,
    )
    // Na linha da aula: as duas feitas (1 e 2) e as duas que faltam (3 e a da Ilha).
    expect(
      screen.getAllByRole('link', { name: 'Ver aula' }).map((a) => a.getAttribute('href')),
    ).toEqual([
      `/jornada/cursos/a-chave-do-farol/aulas/${data.AULA_1}`,
      `/jornada/cursos/a-chave-do-farol/aulas/${data.AULA_2}`,
    ])
    expect(
      screen.getAllByRole('link', { name: 'Fazer a aula' }).map((a) => a.getAttribute('href')),
    ).toEqual([
      `/jornada/cursos/a-chave-do-farol/aulas/${data.AULA_3}`,
      `/jornada/cursos/a-ilha-do-farol/aulas/${data.AULA_ILHA}`,
      // O cartão da aula escolhida (a 3, ainda não feita).
      `/jornada/cursos/a-chave-do-farol/aulas/${data.AULA_3}`,
    ])
    // O título da aula escolhe o cartão ao lado, marcado como o atual.
    const title = screen.getByRole('link', { name: 'A luz do farol' })
    expect(title.getAttribute('href')).toBe(`/jornada?posto=noob&aula=${data.AULA_3}`)
    expect(title.getAttribute('aria-current')).toBe('true')
  })

  // Revisão da A4: só a aula que abre para a conta (a anterior feita ou o curso sem trava) leva à
  // aula. A travada, ou de curso que não carregou, leva ao curso (sem o 423 da aula).
  test('revisão da A4: a aula que ainda não abre leva ao curso, na linha e no cartão', () => {
    render(
      <JornadaView
        data={{
          journey: data.journey,
          lesson: data.lessonCard,
          use: {},
          classId: null,
          open: [data.AULA_1, data.AULA_2],
        }}
      />,
    )
    expect(
      screen.getAllByRole('link', { name: 'Ver aula' }).map((a) => a.getAttribute('href')),
    ).toEqual([
      `/jornada/cursos/a-chave-do-farol/aulas/${data.AULA_1}`,
      `/jornada/cursos/a-chave-do-farol/aulas/${data.AULA_2}`,
    ])
    expect(screen.queryAllByRole('link', { name: 'Fazer a aula' }).length).toBe(0)
    expect(
      screen.getAllByRole('link', { name: 'Ver o curso' }).map((a) => a.getAttribute('href')),
    ).toEqual([
      '/jornada/cursos/a-chave-do-farol',
      '/jornada/cursos/a-ilha-do-farol',
      // O cartão da aula escolhida (a 3, travada).
      '/jornada/cursos/a-chave-do-farol',
    ])
  })

  test('sem currículo publicado e sem leitura: os estados em texto', () => {
    const { unmount } = render(
      <JornadaView
        data={{
          journey: { stages: [], stage: null },
          lesson: null,
          use: {},
          classId: null,
          open: [],
        }}
      />,
    )
    expect(has('A Jornada ainda não foi publicada')).toBe(true)
    unmount()
    render(<JornadaView data={{ journey: null, lesson: null, use: {}, classId: null, open: [] }} />)
    expect(has('A Jornada não carregou agora.')).toBe(true)
  })

  test('revisão da A3: vindo de uma turma, a turma segue nos postos, no cartão da aula e no atribuir', () => {
    render(
      <JornadaView
        data={{
          journey: data.journey,
          lesson: data.lessonCard,
          use: {},
          classId: data.T5B,
          open: OPEN,
        }}
      />,
    )
    expect(link('Construtor')).toBe(`/jornada?posto=coder&turma=${data.T5B}`)
    expect(
      screen.getByRole('link', { name: 'O personagem ganha movimento' }).getAttribute('href'),
    ).toBe(`/jornada?posto=noob&aula=${data.AULA_1}&turma=${data.T5B}`)
    expect(screen.getAllByRole('link', { name: 'Atribuir' })[0]?.getAttribute('href')).toBe(
      `/atividades/atribuir?aula=${data.AULA_1}&turma=${data.T5B}`,
    )
    expect(link('Atribuir esta aula')).toBe(
      `/atividades/atribuir?aula=${data.lessonCard.lessonId}&turma=${data.T5B}`,
    )
  })
})
