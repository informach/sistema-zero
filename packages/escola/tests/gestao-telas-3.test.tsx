import { afterAll, beforeEach, describe, expect, mock, test } from 'bun:test'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'

/**
 * A2, telas G10, G11 e G12 (happy-dom): gerar o PDF dos bilhetes e crachás, preparar e desligar
 * tablets e o relatório da turma (as contas, a planilha e as abas). O fetch é dublê.
 */
const refreshes: number[] = []
// O `mock.module` de um arquivo vale no processo inteiro do `bun test`, e o registro do módulo
// guarda os nomes do primeiro dublê: um dublê sem `notFound` e `redirect` quebrava o arquivo
// seguinte que os importa. Por isso o dublê leva todos os nomes do módulo de verdade e é
// devolvido ao terminar (a receita do community-kids).
const previousNavigation = { ...(await import('next/navigation')) }
mock.module('next/navigation', () => ({
  ...previousNavigation,
  useRouter: () => ({ refresh: () => refreshes.push(1), push() {}, replace() {} }),
  usePathname: () => '/',
}))
afterAll(() => {
  mock.module('next/navigation', () => previousNavigation)
})
const posts: Array<{ url: string; body: unknown }> = []
let replies: Array<() => Response> = []
const realFetch = globalThis.fetch
globalThis.fetch = (async (url: string, init?: RequestInit) => {
  posts.push({ url: String(url), body: init?.body ? JSON.parse(String(init.body)) : null })
  const next = replies.shift()
  return next ? next() : Response.json({}, { status: 200 })
}) as typeof fetch
afterAll(() => {
  globalThis.fetch = realFetch
})

const { ImpressosView } = await import('../src/components/screens/impressos-screen')
const { printSummaryText } = await import('../src/components/screens/impressos-form')
const { TabletsView, deviceSituation } = await import('../src/components/screens/tablets-screen')
const { RelatoriosView } = await import('../src/components/screens/relatorios-screen')
const { aggregateReport, defaultPeriod, inPeriod, reportCsv, reportFileName } = await import(
  '../src/lib/school-report'
)
const data = await import('./fixtures/escola-data')

async function flush() {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0))
  })
}

beforeEach(() => {
  posts.length = 0
  replies = []
  refreshes.length = 0
})

const LESSON = data.activities[0]!.content.id
function report() {
  return aggregateReport({
    schoolName: 'Escola Ipê Amarelo',
    className: '4º A',
    students: 24,
    from: '2027-02-02',
    to: '2027-03-12',
    activities: [
      {
        activity: data.activities[0]!,
        rows: [
          {
            enrollmentId: 'a',
            name: 'Ana',
            active: true,
            progress: 'concluiu',
            label: 'Concluiu',
            objectives: null,
            completedAt: null,
            updatedAt: null,
            unreadMessages: 0,
          },
          {
            enrollmentId: 'b',
            name: 'Bia',
            active: true,
            progress: 'nao_comecou',
            label: 'Não começou',
            objectives: null,
            completedAt: null,
            updatedAt: null,
            unreadMessages: 0,
          },
          {
            enrollmentId: 'c',
            name: 'Caio',
            active: true,
            progress: 'feita_antes',
            label: 'Feita antes',
            objectives: null,
            completedAt: null,
            updatedAt: null,
            unreadMessages: 0,
          },
        ],
      },
      {
        activity: {
          ...data.activities[0]!,
          id: 'outra',
          content: { ...data.activities[0]!.content, id: 'sem-ref', number: 2 },
        },
        rows: null,
      },
    ],
    refs: new Map([
      [LESSON, [{ code: 'EF05CO04', text: 'Criar e simular algoritmos =SOMA(1)', position: 0 }]],
    ]),
  })
}

describe('A2: G12, as contas do relatório', () => {
  test('com registro conta quem fez algo (também "Feita antes"); a BNCC junta as atividades', () => {
    const r = report()
    expect(r.withRecord).toBe(2)
    expect(r.refs).toEqual([
      {
        code: 'EF05CO04',
        text: 'Criar e simular algoritmos =SOMA(1)',
        where: ['Jornada · A Chave do Farol · aula 1'],
        withRecord: 2,
      },
    ])
    expect(r.activities[1]).toMatchObject({ unread: true, withRecord: 0 })
    expect(reportFileName(r)).toBe('relatorio-4-a-2027-02-02-a-2027-03-12')
  })

  test('a planilha leva o BOM, o ponto e vírgula e neutraliza a fórmula', () => {
    const csv = reportCsv(report())
    expect(csv.startsWith('\uFEFF')).toBe(true)
    expect(csv).toContain('EF05CO04;')
    expect(csv).not.toContain(';=SOMA')
    expect(csv).toContain('Sem leitura agora')
  })

  test('o período: do começo do ano letivo até hoje, pelo dia de São Paulo', () => {
    expect(defaultPeriod(new Date(data.NOW), '2027-02-01')).toEqual({
      from: '2027-02-01',
      to: '2027-03-10',
    })
    expect(defaultPeriod(new Date(data.NOW), null)).toEqual({
      from: '2027-02-08',
      to: '2027-03-10',
    })
    expect(inPeriod({ openedAt: '2027-03-08T12:00:00.000Z' }, '2027-03-08', '2027-03-08')).toBe(
      true,
    )
    expect(inPeriod({ openedAt: null }, '2027-01-01', '2027-12-31')).toBe(false)
  })
})

describe('A2: G10, G11 e G12 na tela', () => {
  test('G10: gerar o PDF baixa o arquivo e diz o que saiu', async () => {
    const clicks: string[] = []
    const realClick = HTMLAnchorElement.prototype.click
    HTMLAnchorElement.prototype.click = function (this: HTMLAnchorElement) {
      clicks.push(this.download)
    }
    URL.createObjectURL = () => 'blob:pdf'
    URL.revokeObjectURL = () => {}
    render(
      <ImpressosView
        data={{
          schoolName: 'Escola Ipê Amarelo',
          classes: data.classes,
          classId: data.T5B,
          enrollmentIds: [],
        }}
      />,
    )
    expect(screen.getByText('Prévia do bilhete · folha A4, 4 por página')).toBeTruthy()
    // A prévia segue o PDF: sem a FAMILIA_URL (antes da ativação), o caminho da Conta no app, sem
    // endereço e sem o lugar do QR. Com ela (declarada no lote F), o endereço do /bilhete e o QR.
    const bilhete = screen.getByRole('region', { name: 'Prévia do bilhete' }).textContent ?? ''
    expect(bilhete).toContain(
      '1. Abra o app Sistema Zero Família, entre em Conta e toque em "Tenho um código".',
    )
    expect(bilhete).toContain('2. Digite o código e a data de nascimento do aluno.')
    expect(screen.queryByRole('img', { name: 'Lugar do código QR do bilhete' }) === null).toBe(true)
    // Revisão final: o bilhete vai para casa antes da primeira aula no tablet (a tela e o papel).
    expect(bilhete).toContain('Use uma vez só, de preferência antes da primeira aula no tablet.')
    expect(
      screen.getByText(
        'Entregue os bilhetes às famílias antes da primeira aula no tablet. Assim, a família que já tem um perfil do aluno em casa pode ligar esse perfil sem perder nada.',
      ),
    ).toBeTruthy()
    cleanup()
    render(
      <ImpressosView
        data={{
          schoolName: 'Escola Ipê Amarelo',
          classes: data.classes,
          classId: data.T5B,
          enrollmentIds: [],
          ticketAddress: 'familia.exemplo.com.br/bilhete',
        }}
      />,
    )
    expect(screen.getByRole('region', { name: 'Prévia do bilhete' }).textContent ?? '').toContain(
      '1. Entre em familia.exemplo.com.br/bilhete ou aponte a câmera para o código ao lado.',
    )
    expect(screen.getByRole('img', { name: 'Lugar do código QR do bilhete' })).toBeTruthy()
    cleanup()
    render(
      <ImpressosView
        data={{
          schoolName: 'Escola Ipê Amarelo',
          classes: data.classes,
          classId: data.T5B,
          enrollmentIds: [],
        }}
      />,
    )
    replies = [
      () =>
        new Response(new Uint8Array([37, 80, 68, 70]), {
          headers: {
            'content-type': 'application/pdf',
            'content-disposition': 'attachment; filename="bilhetes-e-crachas-5-b.pdf"',
            'x-escola-impressos': JSON.stringify({
              tickets: { issued: 7, redeemed: 15, noProfile: 0, failed: false },
              badges: { issued: 22, noProfile: 0, failed: false },
            }),
          },
        }),
    ]
    fireEvent.click(screen.getByRole('button', { name: 'Gerar PDF para imprimir' }))
    await flush()
    await flush()
    HTMLAnchorElement.prototype.click = realClick
    expect(posts[0]).toEqual({
      url: '/api/escola/impressos',
      body: { classId: data.T5B, tickets: true, badges: true },
    })
    expect(clicks).toEqual(['bilhetes-e-crachas-5-b.pdf'])
    expect(screen.getByRole('status').textContent).toBe(
      '7 bilhetes no PDF. 15 famílias já fizeram o primeiro acesso e não precisam de bilhete. 22 crachás no PDF.',
    )
  })

  test('G10: reimprimir o crachá de um aluno escolhido; a recusa aparece em texto', async () => {
    render(
      <ImpressosView
        data={{
          schoolName: 'Escola Ipê Amarelo',
          classes: data.classes,
          classId: data.T5B,
          enrollmentIds: ['e1'],
        }}
      />,
    )
    expect(screen.getByText('Só para 1 aluno escolhido em Alunos e famílias.')).toBeTruthy()
    replies = [
      () =>
        Response.json(
          { error: { code: 'NOTHING_TO_PRINT', message: 'Não há crachá para imprimir.' } },
          { status: 409 },
        ),
    ]
    fireEvent.click(screen.getByRole('button', { name: 'Gerar PDF para imprimir' }))
    await flush()
    await flush()
    expect(posts[0]?.body).toEqual({
      classId: data.T5B,
      tickets: false,
      badges: true,
      enrollmentIds: ['e1'],
    })
    expect(screen.getByRole('alert').textContent).toBe('Não há crachá para imprimir.')
    expect(
      printSummaryText({ tickets: null, badges: { issued: 0, noProfile: 0, failed: true } }),
    ).toBe('Os crachás não saíram agora: tente de novo.')
  })

  test('G11: a situação de cada tablet, gerar o código e desligar com confirmação', async () => {
    const now = new Date(data.NOW)
    expect(deviceSituation(data.devices[2]!, now).text).toBe('Sem uso há 12 dias')
    expect(deviceSituation(data.devices[4]!, now).text).toBe('Desligado em 01/03')
    render(<TabletsView data={{ now: data.NOW, devices: data.devices }} />)
    expect(screen.getByText('Hoje, 10:42 · 5º B')).toBeTruthy()
    fireEvent.change(screen.getByLabelText('Nome do tablet'), { target: { value: 'Tablet 13' } })
    fireEvent.change(screen.getByLabelText('Onde fica'), {
      target: { value: 'Sala de informática' },
    })
    replies = [
      () =>
        Response.json({ code: 'ES48213', expiresAt: '2027-03-10T13:10:00.000Z' }, { status: 201 }),
    ]
    fireEvent.click(screen.getByRole('button', { name: 'Gerar o código' }))
    await flush()
    expect(posts[0]).toEqual({
      url: '/api/escola/tablets/codigo',
      body: { label: 'Tablet 13', location: 'Sala de informática' },
    })
    expect(screen.getByText('ES4-8213')).toBeTruthy()
    expect(screen.getByText('Vale 10 minutos e uma vez só, até 10:10.')).toBeTruthy()
    fireEvent.click(screen.getAllByRole('button', { name: 'Desligar' })[0] as HTMLElement)
    fireEvent.click(screen.getByRole('button', { name: 'Sim, desligar' }))
    await flush()
    expect(posts[1]?.url).toBe(`/api/escola/tablets/${data.devices[0]?.id}/desligar`)
    expect(refreshes.length).toBe(1)
  })

  test('revisão da A2, G12: baixar com fetch; a recusa aparece na página e o arquivo baixa', async () => {
    const clicks: string[] = []
    const realClick = HTMLAnchorElement.prototype.click
    HTMLAnchorElement.prototype.click = function (this: HTMLAnchorElement) {
      clicks.push(this.download)
    }
    URL.createObjectURL = () => 'blob:relatorio'
    URL.revokeObjectURL = () => {}
    render(
      <RelatoriosView
        data={{
          classes: [{ id: data.T4A, name: '4º A' }],
          classId: data.T4A,
          from: '2027-02-02',
          to: '2027-03-12',
          tab: 'bncc',
          report: report(),
          error: null,
        }}
      />,
    )
    // A recusa do serviço (aqui, 403) vira a frase na página, nunca o JSON cru numa aba.
    replies = [
      () =>
        Response.json(
          {
            error: {
              code: 'FORBIDDEN',
              message: 'Os relatórios são da gestão e da coordenação desta escola.',
            },
          },
          { status: 403 },
        ),
    ]
    fireEvent.click(screen.getByRole('button', { name: 'Baixar a planilha' }))
    await flush()
    await flush()
    expect(posts[0]?.url).toBe(
      `/api/escola/relatorios?turma=${data.T4A}&de=2027-02-02&ate=2027-03-12&formato=csv`,
    )
    expect(screen.getByRole('alert').textContent).toBe(
      'Os relatórios são da gestão e da coordenação desta escola.',
    )
    expect(clicks).toEqual([])
    replies = [
      () =>
        new Response(new Uint8Array([37, 80, 68, 70]), {
          headers: {
            'content-type': 'application/pdf',
            'content-disposition':
              'attachment; filename="relatorio-4-a-2027-02-02-a-2027-03-12.pdf"',
          },
        }),
    ]
    fireEvent.click(screen.getByRole('button', { name: 'Baixar em PDF' }))
    await flush()
    await flush()
    HTMLAnchorElement.prototype.click = realClick
    expect(posts[1]?.url).toContain('formato=pdf')
    expect(clicks).toEqual(['relatorio-4-a-2027-02-02-a-2027-03-12.pdf'])
    expect(screen.queryByRole('alert') === null).toBe(true)
  })

  test('revisão da A2, G12: o período com mais atividades avisa que mostra as mais recentes', () => {
    const cheio = aggregateReport({
      schoolName: 'Escola Ipê Amarelo',
      className: '4º A',
      students: 24,
      from: '2027-02-02',
      to: '2027-03-12',
      activities: [{ activity: data.activities[0]!, rows: [] }],
      refs: new Map(),
      truncated: true,
    })
    render(
      <RelatoriosView
        data={{
          classes: [{ id: data.T4A, name: '4º A' }],
          classId: data.T4A,
          from: '2027-02-02',
          to: '2027-03-12',
          tab: 'uso',
          report: cheio,
          error: null,
        }}
      />,
    )
    expect(screen.getByText('Mostrando só a atividade mais recente do período.')).toBeTruthy()
  })

  test('G12: as abas, as contas e os links de baixar com a turma e o período', () => {
    const base = {
      classes: [{ id: data.T4A, name: '4º A' }],
      classId: data.T4A,
      from: '2027-02-02',
      to: '2027-03-12',
      report: report(),
      error: null,
    }
    const { unmount } = render(<RelatoriosView data={{ ...base, tab: 'bncc' }} />)
    expect(screen.getByText('EF05CO04')).toBeTruthy()
    expect(screen.getByText('2 de 24')).toBeTruthy()
    // Revisão da A2: baixar é botão (fetch), não link para o JSON cru.
    expect(screen.queryByRole('link', { name: 'Baixar a planilha' }) === null).toBe(true)
    expect(screen.getByRole('button', { name: 'Baixar a planilha' })).toBeTruthy()
    unmount()
    const uso = render(<RelatoriosView data={{ ...base, tab: 'uso' }} />)
    expect(screen.getByText('Sem leitura agora')).toBeTruthy()
    uso.unmount()
    render(<RelatoriosView data={{ ...base, tab: 'habilidades' }} />)
    expect(screen.getByText('As habilidades do Mapa ainda não aparecem aqui')).toBeTruthy()
  })

  test('G12 sem turmas e com o relatório fora do ar', () => {
    const base = {
      classId: null,
      from: '2027-02-02',
      to: '2027-03-12',
      tab: 'bncc' as const,
      report: null,
    }
    const { unmount } = render(<RelatoriosView data={{ ...base, classes: [], error: null }} />)
    expect(screen.getByText('Nenhuma turma ainda')).toBeTruthy()
    unmount()
    render(
      <RelatoriosView
        data={{
          ...base,
          classes: [{ id: data.T4A, name: '4º A' }],
          error: 'O relatório não carregou agora.',
        }}
      />,
    )
    expect(screen.getByText('O relatório não carregou agora.')).toBeTruthy()
  })
})
