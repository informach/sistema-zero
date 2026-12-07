import { describe, expect, test } from 'bun:test'

/**
 * A3, as regras puras das telas do professor (`lib/teaching.ts` e as datas novas): os nomes das
 * atividades, as contas do andamento, as frases da turma, da Jornada e da biblioteca, a planilha e
 * o gancho do "Chamar a professora".
 */
const t = await import('../src/lib/teaching')
const { formatHour, formatWeekdayDay } = await import('../src/lib/escola-format')
const data = await import('./fixtures/professor-data')

describe('A3: a atividade e o andamento', () => {
  test('os nomes da atividade na lista, no detalhe e o prazo', () => {
    expect(t.teacherActivityLabel(data.open5B.content)).toBe('Jornada · A Chave do Farol · aula 3')
    expect(t.teacherActivityTitle(data.open5B.content)).toBe(
      'Jornada · A Chave do Farol · aula 3: A luz do farol',
    )
    expect(t.teacherActivityLabel(data.open5A.content)).toBe(
      'Biblioteca Escolar · Grupos que multiplicam',
    )
    expect(t.teacherActivityTitle(data.open5A.content)).toBe('Grupos que multiplicam')
    expect(t.dueText(data.open5A)).toBe('prazo 12/03')
    expect(t.dueText({ dueOn: null })).toBe('sem prazo')
  })

  test('a atividade aberta mais nova de cada turma (o rascunho e a encerrada não contam)', () => {
    const map = t.openActivityByClass([data.draft5B, data.open5B, data.ended5B, data.open5A])
    expect([...map.entries()].map(([k, v]) => [k, v.id])).toEqual([
      [data.T5B, data.ATIVIDADE_5B],
      [data.T5A, data.ATIVIDADE_5A],
    ])
  })

  test('as contas: começaram, concluíram (com o "Feita antes"), para olhar, sem leitura fora', () => {
    const summary = t.progressSummary(data.results5B)
    // Fazendo = em andamento + parou; o "para olhar" conta à parte (revisão da A3).
    expect(summary).toEqual({ total: 22, started: 5, done: 2, doing: 2, toLook: 1, unknown: 0 })
    expect(t.progressLine(summary)).toBe('5 de 22 começaram · 2 concluíram')
    const semLeitura = {
      ...data.results5B,
      rows: [{ ...data.results5B.rows[0], progress: 'sem_leitura' as const }],
    }
    expect(t.progressSummary(semLeitura as never).unknown).toBe(1)
  })

  test('os selos têm cor e texto; a linha diz os objetivos ou o motivo', () => {
    expect(t.progressTone('concluiu')).toBe('ok')
    expect(t.progressTone('feita_antes')).toBe('ok')
    expect(t.progressTone('para_olhar')).toBe('brand')
    expect(t.progressTone('sem_leitura')).toBe('mute')
    const [ana, , , , , , yasmin] = data.results5B.rows
    expect(t.rowDetail(ana as never)).toBe('3 de 3 objetivos da aula')
    expect(t.rowDetail(yasmin as never)).toBe('O aluno ainda não entrou no Sistema Zero')
  })

  test('os quatro números do resultado, da biblioteca e da Jornada', () => {
    expect(t.resultKpis(data.results5A)).toEqual([
      { value: 1, label: 'concluíram sozinhos' },
      { value: 1, label: 'concluíram com apoio' },
      { value: 2, label: 'em andamento' },
      { value: 1, label: 'não começaram' },
    ])
    expect(t.resultKpis(data.results5B).map((k) => k.value)).toEqual([1, 1, 3, 1])
  })

  test('a planilha do resultado: o título, as colunas e cada aluno (com aspas)', () => {
    const csv = t.resultsCsv('A luz "do" farol', data.results5B.rows.slice(0, 2))
    const lines = csv.replace('﻿', '').trim().split('\r\n')
    expect(csv.startsWith('﻿')).toBe(true)
    expect(lines[0]).toBe('Atividade;"A luz ""do"" farol"')
    expect(lines[1]).toBe('Aluno;Onde está;Objetivos da aula;Concluiu em;Recados sem ler')
    expect(lines[2]).toBe('Ana Clara Ferreira;Concluiu;3 de 3;09/03/2027;0')
    expect(lines).toHaveLength(4)
  })

  test('revisão da A3: a planilha não roda fórmula vinda do nome nem do título', () => {
    const [ana] = data.results5B.rows
    if (!ana) throw new Error('fixture')
    const csv = t.resultsCsv('+SOMA(A1:A9)', [
      { ...ana, name: '=HYPERLINK("http://x";"clique")' },
      { ...ana, name: '@Theo', label: '-1' },
    ])
    const lines = csv.replace('﻿', '').trim().split('\r\n')
    expect(lines[0]).toBe("Atividade;'+SOMA(A1:A9)")
    expect(lines[2]).toBe(`"'=HYPERLINK(""http://x"";""clique"")";Concluiu;3 de 3;09/03/2027;0`)
    expect(lines[3]).toBe("'@Theo;'-1;3 de 3;09/03/2027;0")
  })
})

describe('A3: a turma, a aula em sala, a Jornada e a biblioteca', () => {
  test('a frase da turma e a regra do Zappy na aula em sala', () => {
    const quintoB = data.myClasses[1]
    if (!quintoB) throw new Error('fixture')
    expect(t.classSubtitle(quintoB, 'Escola Ipê Amarelo')).toBe(
      'Escola Ipê Amarelo · tarde · faixa Construtor · Biblioteca Escolar contratada · conversa com o Zappy desligada',
    )
    expect(t.classChip(quintoB)).toBe('Tarde · 22 alunos')
    expect(t.sessionZappyText('em_aula', '15h50')).toContain(
      'desliga sozinha no fim da aula (15h50)',
    )
    expect(t.sessionZappyText('desligado', null)).toContain('fica desligada')
  })

  test('a Jornada: o progresso da conta, os títulos e o que as turmas fazem com a aula', () => {
    const stage = data.journey.stage
    if (!stage) throw new Error('fixture')
    expect(t.stageProgress(stage)).toEqual({ done: 2, total: 4 })
    expect(t.journeyCourseTitle({ role: 'base2d', title: 'A Chave do Farol' })).toBe(
      'A Chave do Farol · 2D',
    )
    expect(t.journeyCourseTitle({ role: 'mission', title: 'O Jardim Secreto' })).toBe(
      'Missão · O Jardim Secreto',
    )
    const use = t.lessonUse([data.open5B, data.ended5B, data.draft5B, data.open5A])
    expect(use.get(data.AULA_3)).toEqual({ assigned: ['5º B'], running: ['5º B'] })
    expect(use.get(data.AULA_2)).toEqual({ assigned: ['5º B'], running: [] })
    expect(use.has(data.AULA_ILHA)).toBe(false)
    expect(t.lessonLine({ completedAt: null }, use.get(data.AULA_3))).toBe(
      'Você ainda não fez · em andamento no 5º B',
    )
    expect(t.lessonLine({ completedAt: 'x' }, use.get(data.AULA_2))).toBe(
      'Você fez · atribuída ao 5º B',
    )
    expect(t.toClasses(['5º A', '5º B'])).toBe('ao 5º A e ao 5º B')
  })

  test('a biblioteca: o tempo e os aparelhos, o filtro do tempo, as turmas cobertas e o selo', () => {
    const [grupos, mercadinho] = data.library.activities
    expect(t.libraryMeta(grupos as never)).toBe('40 min · tablet')
    expect(t.libraryMeta(mercadinho as never)).toBe('50 min · tablet ou computador')
    expect(t.libraryByTime(data.library.activities, '30').map((a) => a.title)).toEqual([
      'Pizzaria das frações',
    ])
    expect(t.libraryByTime(data.library.activities, 'xx')).toHaveLength(3)
    expect(t.coveredClasses(data.myClasses)).toEqual(['5º A', '5º B'])
    expect(t.libraryUse(data.GRUPOS, [data.open5A])).toEqual({
      tone: 'ok',
      text: 'Atribuída ao 5º A',
    })
    expect(t.libraryUse(data.PIZZARIA, [data.open5A])).toBeNull()
  })
})

describe('A3: o início, a formação, os recados e as datas', () => {
  test('o que pede atenção: a conta do serviço, por atividade (também a encerrada)', () => {
    const attention = t.teacherAttention(data.attention)
    expect(attention.toLook).toEqual([
      { count: 1, activityId: data.ATIVIDADE_5A, label: 'Grupos que multiplicam, 5º A.' },
    ])
    expect(attention.unread).toEqual([
      { count: 1, activityId: data.ATIVIDADE_5B, label: 'A luz do farol, 5º B.' },
      { count: 2, activityId: data.ENCERRADA_5B, label: 'A chave muda o curso, 5º B, encerrada.' },
    ])
    expect(attention.help).toEqual([])
    // Sem a leitura do Members (`toLook: null`), nenhum trabalho inventado.
    expect(
      t.teacherAttention({
        items: [{ activity: data.open5A, unreadMessages: 0, helpCalls: 0, toLook: null }],
      }),
    ).toEqual({ toLook: [], unread: [], help: [] })
  })

  test('lote K: o chamado do tablet sai à parte e não conta de novo como recado', () => {
    const attention = t.teacherAttention({
      items: [
        { activity: data.open5B, unreadMessages: 3, helpCalls: 1, toLook: 0 },
        // Só o chamado: nenhuma linha de recado.
        { activity: data.ended5B, unreadMessages: 1, helpCalls: 1, toLook: 0 },
      ],
    })
    expect(attention.help).toEqual([
      { count: 1, activityId: data.ATIVIDADE_5B, label: 'A luz do farol, 5º B.' },
      { count: 1, activityId: data.ENCERRADA_5B, label: 'A chave muda o curso, 5º B, encerrada.' },
    ])
    expect(attention.unread).toEqual([
      { count: 2, activityId: data.ATIVIDADE_5B, label: 'A luz do farol, 5º B.' },
    ])
    // O serviço anterior ao lote K (sem o campo): nenhum chamado, os recados de sempre.
    const antigo = t.teacherAttention({
      items: [{ activity: data.open5B, unreadMessages: 2, toLook: 0 } as never],
    })
    expect([antigo.help, antigo.unread.map((i) => i.count)]).toEqual([[], [2]])
  })

  test('revisão da A3: os certificados da formação pelo curso; sem o id, pelo slug da emissão', () => {
    const courses = [{ courseId: 'curso-mediador', slug: 'mediador-de-criacao' }]
    const lista = [
      // O slug do curso mudou depois da emissão: o id do curso acha a trilha.
      { id: '1', courseId: 'curso-mediador', courseRef: 'mediador-antigo' },
      // Outro curso com o slug de hoje da trilha não entra.
      { id: '2', courseId: 'outro-curso', courseRef: 'mediador-de-criacao' },
      // O Members anterior ao campo: vale o slug.
      { id: '3', courseRef: 'mediador-de-criacao' },
      { id: '4', courseRef: 'curso-dos-pais' },
    ]
    expect(t.formationCertificates(lista, courses).map((c) => c.id)).toEqual(['1', '3'])
  })

  test('a trilha em andamento vem primeiro; sem nenhuma começada, a primeira com aulas', () => {
    // A4: com o slug e a próxima aula, para o "Continuar" abrir a aula no Escola.
    expect(t.formationFocus(data.formation)).toEqual({
      title: 'Mediador de criação',
      slug: 'mediador-de-criacao',
      done: 1,
      total: 4,
      next: 'Perguntar em vez de resolver',
      nextLessonId: data.formation[0]?.lessons[1]?.lessonId ?? 'fixture',
    })
    expect(t.formationFocus([])).toBeNull()
    const nada = data.formation.map((c) => ({
      ...c,
      lessons: c.lessons.map((l) => ({ ...l, completedAt: null })),
    }))
    expect(t.formationFocus(nada)?.done).toBe(0)
  })

  test('os recados na ordem da conversa e o gancho do "Chamar a professora" (lote K)', () => {
    expect(t.conversationOrder(data.thread.messages).map((m) => m.author)).toEqual([
      'aluno',
      'professor',
    ])
    const [message] = data.thread.messages
    if (!message) throw new Error('fixture')
    expect(t.isHelpCall(message)).toBe(false)
    expect(t.isHelpCall({ ...message, author: 'aluno', kind: 'ajuda' })).toBe(true)
    // A professora nunca "chama"; o recado sem o campo (serviço anterior) não é marcado.
    expect(t.isHelpCall({ ...message, author: 'professor', kind: 'ajuda' })).toBe(false)
    expect(t.isHelpCall({ ...message, kind: undefined } as never)).toBe(false)
  })

  test('o dia da semana e a hora de São Paulo', () => {
    expect(formatWeekdayDay(new Date('2027-03-09T15:00:00.000Z'))).toBe('Terça, 9 de março')
    expect(formatHour('2027-03-10T18:00:00.000Z')).toBe('15h')
    expect(formatHour('2027-03-10T18:50:00.000Z')).toBe('15h50')
  })
})
