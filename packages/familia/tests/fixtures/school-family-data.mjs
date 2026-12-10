// Lote F (Família com escola): os dados de mentira das provas de navegador das telas F1 a F7. Os
// nomes são os do canvas. Transporte controlado: não qualifica o Auth, o Members nem o serviço das
// escolas (as provas deles moram nos pacotes).
export const SESSION = '66666666-aaaa-4666-8666-666666666666'
export const THEO = '44444444-aaaa-4444-8444-444444444444'
export const SOFIA = '55555555-aaaa-4555-8555-555555555555'
// D1, revisão: a filha acompanhada (o perfil de outra conta que a família acompanha pela guarda).
export const LIA = '77777777-aaaa-4777-8777-777777777777'

export const school = {
  enrollments: [
    {
      institutionName: 'Escola Ipê Amarelo',
      unitName: 'Unidade Centro',
      className: '5º ano B',
      grade: 'ef5',
      teacherNames: ['Paula Ribeiro'],
      activeSince: '2027-02-02T13:00:00.000Z',
      activities: [
        {
          activityId: 'a1a1a1a1-0000-4000-8000-000000000001',
          title: 'A luz do farol',
          parentTitle: 'A Chave do Farol',
          kind: 'jornada_aula',
          number: 3,
          status: 'ativa',
          dueAt: '2027-03-17T03:00:00.000Z',
          dueOn: '2027-03-16',
          mayContinueAtHome: true,
          receivedAt: '2027-03-02T13:00:00.000Z',
          endedAt: null,
        },
        {
          activityId: 'a1a1a1a1-0000-4000-8000-000000000002',
          title: 'Aulas 1 e 2',
          parentTitle: 'A Chave do Farol',
          kind: 'jornada_aula',
          number: null,
          status: 'encerrada',
          dueAt: null,
          dueOn: null,
          mayContinueAtHome: false,
          receivedAt: '2027-02-16T13:00:00.000Z',
          endedAt: '2027-02-27T18:00:00.000Z',
        },
        {
          activityId: 'a1a1a1a1-0000-4000-8000-000000000003',
          title: 'Pizzaria das frações',
          parentTitle: 'Biblioteca Escolar',
          kind: 'biblioteca_atividade',
          number: null,
          status: 'encerrada',
          dueAt: null,
          dueOn: null,
          mayContinueAtHome: false,
          receivedAt: '2027-02-10T13:00:00.000Z',
          endedAt: '2027-02-20T18:00:00.000Z',
        },
      ],
    },
  ],
}

export const threads = [
  {
    institutionName: 'Escola Ipê Amarelo',
    className: '5º ano B',
    activityId: 'a1a1a1a1-0000-4000-8000-000000000001',
    activityTitle: 'A luz do farol',
    messages: [
      {
        id: 'b2b2b2b2-0000-4000-8000-000000000002',
        author: 'professor',
        kind: 'recado',
        authorName: 'Paula Ribeiro',
        body: 'Boa pergunta! O que o jogo precisa esquecer quando recomeça? Testa sem a chave e me conta.',
        createdAt: '2027-03-09T14:02:00.000Z',
        readAt: null,
      },
      {
        id: 'b2b2b2b2-0000-4000-8000-000000000001',
        author: 'aluno',
        kind: 'recado',
        authorName: 'Theo A.',
        body: 'Professora, o farol acende, mas não apaga quando eu começo de novo.',
        createdAt: '2027-03-09T13:38:00.000Z',
        readAt: null,
      },
    ],
  },
]

export const controls = {
  dailyLimitMinutes: 60,
  limitWarning: true,
  aiChat: true,
  streak: true,
  ranking: true,
  clube: true,
  shareJourneyCompletionsWithSchool: false,
}

/** A regra da escola no 5º ano: a conversa com o Zappy desligada, também em casa. */
export const schoolSeat = { aiChat: false, reason: 'faixa' }

export async function bodyOf(request) {
  let raw = ''
  for await (const chunk of request) raw += chunk
  return raw ? JSON.parse(raw) : null
}

/**
 * Página sem rolagem para o lado (o canvas pede 390 px sem empurrar a tela). Se rolar, a mensagem
 * diz QUEM passou da tela: os primeiros elementos, em ordem do documento, cuja borda direita vai
 * além da janela (os de fora vêm antes dos de dentro).
 */
export async function assertNoSideScroll(page, assert, what) {
  const { fits, scrollWidth, innerWidth, wider } = await page.evaluate(() => {
    const viewport = window.innerWidth
    const wider = []
    for (const element of document.body.querySelectorAll('*')) {
      const box = element.getBoundingClientRect()
      if (box.width === 0 || box.right <= viewport + 0.5) continue
      const classes = [...element.classList].slice(0, 4).join('.')
      const text = (element.textContent ?? '').replace(/\s+/g, ' ').trim().slice(0, 40)
      wider.push(
        `${element.tagName.toLowerCase()}${classes ? `.${classes}` : ''} (largura ${Math.round(box.width)}, até ${Math.round(box.right)} px${text ? `, "${text}"` : ''})`,
      )
      if (wider.length === 6) break
    }
    return {
      fits: document.documentElement.scrollWidth <= viewport,
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: viewport,
      wider,
    }
  })
  assert.equal(
    fits,
    true,
    `${what}: a página não pode rolar para o lado a 390 px (largura ${scrollWidth} numa janela de ${innerWidth} px). Passam da tela: ${wider.join('; ') || 'nenhum elemento visível (confira margens e transformações)'}`,
  )
}
