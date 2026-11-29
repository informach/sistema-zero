import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'

if (typeof document === 'undefined') GlobalRegistrator.register()
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true

/**
 * As telas da área das instituições (Famílias e Escolas, lote 19, seção 15.6), com respostas
 * falsas no formato das vistas do core: a E2, Crianças, Profissionais, Vagas, o Início do
 * profissional, a E4 com a ficha, a E3, a escolha da instituição e as faixas. Nada vai ao serviço:
 * o `fetch` do navegador é falso e confere o que o BFF recebe.
 *
 * ⚠️ `mock.module` não é isolado por arquivo no bun: o `next/navigation` é o de verdade espalhado.
 * ⚠️ Nos testes de DOM, nada de elemento num `expect` que pode falhar (a armadilha do happy-dom):
 * compara-se texto e booleano.
 */

const navigation = await import('next/navigation')
const push = mock((_href: string) => {})
const refresh = mock(() => {})
let pathname = '/instituicao/x'
mock.module('next/navigation', () => ({
  ...navigation,
  usePathname: () => pathname,
  useRouter: () => ({ push, refresh, replace() {}, prefetch() {}, back() {} }),
}))

const f = await import('./fixtures/institution-area')
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')
const { CoordinationHome } = await import('../src/components/institution/coordination-home')
const { CoordinationChildren } = await import('../src/components/institution/coordination-children')
const { CoordinationProfessionals } = await import(
  '../src/components/institution/coordination-professionals'
)
const { CoordinationVagas } = await import('../src/components/institution/coordination-vagas')
const { ProfessionalHome } = await import('../src/components/institution/professional-home')
const { AttendedChildren, ChildFile } = await import(
  '../src/components/institution/attended-children'
)
const { PlanEditor } = await import('../src/components/institution/plan-editor')
const { PlansList } = await import('../src/components/institution/plans-list')
const { InstitutionChoice, NoAreaScreen } = await import(
  '../src/components/institution/institution-choice'
)
const { InstitutionFrame } = await import('../src/components/institution/institution-frame')

type Call = { url: string; method: string; body: unknown }
let calls: Call[] = []
let reply: (call: Call) => Response = () => Response.json({})
const originalFetch = globalThis.fetch

beforeEach(() => {
  calls = []
  push.mockClear()
  refresh.mockClear()
  reply = () => Response.json({})
  globalThis.fetch = (async (url: string | URL | Request, init?: RequestInit) => {
    const call = {
      url: String(url),
      method: init?.method ?? 'GET',
      body: init?.body ? JSON.parse(String(init.body)) : null,
    }
    calls.push(call)
    return reply(call)
  }) as typeof fetch
})
afterEach(() => {
  globalThis.fetch = originalFetch
  document.body.innerHTML = ''
})

const flush = () => act(async () => new Promise((r) => setTimeout(r, 0)))
async function mount(node: React.ReactNode) {
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  await act(async () => root.render(node))
  await flush()
  return root
}
const text = () => document.body.textContent ?? ''
const buttons = (label: string) =>
  [...document.querySelectorAll('button')].filter((b) => b.textContent?.trim() === label)
const dialogButton = (label: string) =>
  [...document.querySelectorAll('[role="dialog"] button')].find(
    (b) => b.textContent?.trim() === label,
  )
async function click(el: Element | undefined) {
  if (!el) throw new Error('botão não encontrado')
  await act(async () => (el as HTMLElement).click())
  await flush()
  await flush()
}
async function type(el: Element | null, value: string) {
  if (!el) throw new Error('campo não encontrado')
  const proto =
    el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype
  await act(async () => {
    Object.getOwnPropertyDescriptor(proto, 'value')?.set?.call(el, value)
    el.dispatchEvent(new Event('input', { bubbles: true }))
  })
}
async function choose(el: Element | null, value: string) {
  if (!el) throw new Error('escolha não encontrada')
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value')?.set?.call(el, value)
    el.dispatchEvent(new Event('change', { bubbles: true }))
  })
}
async function submit(form: Element | null) {
  if (!form) throw new Error('formulário não encontrado')
  await act(async () => {
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
  })
  await flush()
  await flush()
}

/** As regras de texto de todas as telas (12): sem travessão, sem IA, sem promessa. */
function expectCleanCopy(screen: string) {
  expect(screen.includes('—')).toBe(false)
  expect(/\bIA\b/.test(screen)).toBe(false)
  expect(/em breve|em prepara/i.test(screen)).toBe(false)
}

describe('E2, o Início da coordenação', () => {
  test('a saudação, os números, as tabelas, os avisos, o código e as vagas com o preço', async () => {
    const root = await mount(
      <CoordinationHome
        space={f.space()}
        overview={f.overview()}
        monthlyPriceCents={6990}
        familyUrl="https://sistemazero.com.br/codigo/GIRASSOL-CRIAR"
        now={f.NOW}
      />,
    )
    try {
      const screen = text()
      expect(screen).toContain('Boa tarde, Sílvia')
      expect(screen).toContain('Clínica Girassol · instituição parceira desde março de 2029')
      expect(screen).toContain('crianças acompanhadas pela clínica')
      expect(screen).toContain('com o plano combinado em andamento')
      expect(screen).toContain('esperando o plano combinado')
      expect(screen).toContain('profissional na equipe')
      expect(screen).toContain('Camila Lima')
      expect(screen).toContain('1 em andamento')
      expect(screen).toContain('tania@girassol.com.br')
      expect(screen).toContain('Convite enviado em 25 de novembro')
      expect(screen).toContain('Davi P., 13 anos')
      expect(screen).toContain('Ativa, entrou hoje')
      expect(screen).toContain('Ainda sem profissional')
      expect(screen).toContain('Ver as 4')
      expect(screen).toContain('2 crianças ainda não têm quem atenda.')
      expect(screen).toContain('1 convite de profissional venceu sem resposta.')
      expect(screen).toContain('GIRASSOL-CRIAR')
      expect(screen).toContain('A clínica não recebe valor pelas inscrições.')
      expect(screen).toContain('pelo código, com o plano da família a R$')
      expect(screen).toContain('69,90 por mês, para até 2 filhos.')
      expect(screen).toContain('A cada 20 famílias pagantes, a clínica recebe 1 plano de cortesia')
      expect(screen).toContain('Hoje são 7.')
      expect(screen).toContain(
        'Os pagamentos de cada família ficam só com ela e com o Sistema Zero.',
      )
      expect(buttons('Copiar o link das famílias').length).toBe(2)
      const invite = [...document.querySelectorAll('a')].find(
        (a) => a.textContent === 'Convidar profissional',
      )
      expect(invite?.getAttribute('href')).toBe(`/instituicao/${f.INST}/profissionais#convidar`)
      expectCleanCopy(screen)
    } finally {
      await act(async () => root.unmount())
    }
  })

  test('sem preço, sem contagem, sem código e na visita: as frases de reserva e nenhum botão', async () => {
    const root = await mount(
      <CoordinationHome
        space={f.space({
          role: null,
          visit: { at: '2026-11-30T17:05:00.000Z', until: '2026-11-30T19:05:00.000Z' },
        })}
        overview={f.overview({
          code: null,
          payingFamilies: { count: 0, countedOn: null },
          attention: [],
        })}
        monthlyPriceCents={null}
        familyUrl={null}
        now={f.NOW}
      />,
    )
    try {
      const screen = text()
      expect(screen).toContain('pelo código, com o plano da família, para até 2 filhos.')
      expect(screen).toContain('A primeira contagem sai amanhã de manhã.')
      expect(screen).toContain('Sem código ativo agora.')
      expect(screen.includes('Precisa de você')).toBe(false)
      expect(screen.includes('Convidar profissional')).toBe(false)
      expect(buttons('Copiar o link das famílias').length).toBe(0)
    } finally {
      await act(async () => root.unmount())
    }
  })
})

describe('Crianças da coordenação', () => {
  const institution = { id: f.INST, name: 'Clínica Girassol' }

  test('as colunas, sem objetivo nem conjunto; escolher quem atende repassa o convite aceito', async () => {
    reply = () => Response.json({ child: f.childRow() })
    const root = await mount(
      <CoordinationChildren
        institution={institution}
        rows={[
          f.childRow({ professional: { ref: f.CAMILA, shortName: 'Camila L.', active: false } }),
        ]}
        professionals={[
          { ref: f.CAMILA, shortName: 'Camila L.' },
          { ref: f.TANIA, shortName: 'Tânia Souza' },
        ]}
        canEdit
        nowIso={f.NOW.toISOString()}
      />,
    )
    try {
      expect(text()).toContain('Camila L., que saiu da equipe')
      expect(text()).toContain('Em andamento')
      expect(text().includes('Terminar o que começa')).toBe(false)
      await click(buttons('Escolher quem atende')[0])
      expect(text()).toContain('Quem atende Davi P.')
      await choose(document.querySelector('select'), f.TANIA)
      await click(buttons('Salvar')[0])
      expect(calls).toEqual([
        {
          url: `/api/instituicao/${f.INST}/inscricoes/${f.ENROLLMENT}/profissional`,
          method: 'POST',
          body: { professionalRef: f.TANIA },
        },
      ])
      expect(text()).toContain('Pronto. Tânia S. passa a atender Davi P.')
      expect(refresh).toHaveBeenCalled()
    } finally {
      await act(async () => root.unmount())
    }
  })

  test('"Ainda não sei" e "Tirar do espaço" com a janela; o erro do serviço passa com a frase', async () => {
    const root = await mount(
      <CoordinationChildren
        institution={institution}
        rows={[f.childRow()]}
        professionals={[{ ref: f.CAMILA, shortName: 'Camila L.' }]}
        canEdit
        nowIso={f.NOW.toISOString()}
      />,
    )
    try {
      await click(buttons('Escolher quem atende')[0])
      await choose(document.querySelector('select'), '')
      await click(buttons('Salvar')[0])
      expect(calls.at(-1)?.body).toEqual({ professionalRef: null })
      expect(text()).toContain('Davi P. fica sem profissional por enquanto.')

      await click(buttons('Tirar do espaço')[0])
      expect(text()).toContain('Tirar Davi P. do espaço da Clínica Girassol?')
      expect(text()).toContain('O plano da família não muda: quem decide sobre ele é a família.')
      reply = () =>
        Response.json(
          {
            error: { code: 'ENROLLMENT_UNAVAILABLE', message: 'Esta inscrição já foi encerrada.' },
          },
          { status: 409 },
        )
      await click(dialogButton('Tirar do espaço'))
      expect(calls.at(-1)).toEqual({
        url: `/api/instituicao/${f.INST}/inscricoes/${f.ENROLLMENT}/encerrar`,
        method: 'POST',
        body: {},
      })
      expect(text()).toContain('Esta inscrição já foi encerrada.')
      expectCleanCopy(text())
    } finally {
      await act(async () => root.unmount())
    }
  })

  test('na visita (ou sem poder escrever), nenhuma ação', async () => {
    const root = await mount(
      <CoordinationChildren
        institution={institution}
        rows={[f.childRow()]}
        professionals={[]}
        canEdit={false}
        nowIso={f.NOW.toISOString()}
      />,
    )
    try {
      expect(buttons('Escolher quem atende').length).toBe(0)
      expect(buttons('Tirar do espaço').length).toBe(0)
    } finally {
      await act(async () => root.unmount())
    }
  })
})

describe('Profissionais', () => {
  const institution = { id: f.INST, name: 'Clínica Girassol' }

  test('convidar manda só o e-mail; e-mail que não saiu mostra a frase', async () => {
    reply = () =>
      Response.json(
        { person: { email: 'nova@girassol.com.br' }, emailSent: false },
        { status: 201 },
      )
    const root = await mount(
      <CoordinationProfessionals
        institution={institution}
        rows={f.professionalRows()}
        canInvite
        visit={false}
        nowIso={f.NOW.toISOString()}
      />,
    )
    try {
      expect(text()).toContain('Camila L.')
      expect(text()).toContain('Na equipe desde 3 de outubro')
      expect(text()).toContain('2 crianças · 1 plano em andamento')
      expect(text()).toContain('Convite enviado em 25 de novembro, vale até 9 de dezembro')
      expect(text()).toContain('O convite vale por 14 dias.')
      await type(document.querySelector('#convidar input'), 'nova@girassol.com.br')
      await submit(document.querySelector('#convidar'))
      expect(calls).toEqual([
        {
          url: `/api/instituicao/${f.INST}/convites`,
          method: 'POST',
          body: { email: 'nova@girassol.com.br' },
        },
      ])
      expect(text()).toContain('Convite criado, mas o e-mail não saiu.')
    } finally {
      await act(async () => root.unmount())
    }
  })

  test('reenviar, cancelar e tirar da equipe (com a janela)', async () => {
    reply = () => Response.json({ person: { email: 'tania@girassol.com.br' }, emailSent: true })
    const root = await mount(
      <CoordinationProfessionals
        institution={institution}
        rows={f.professionalRows()}
        canInvite
        visit={false}
        nowIso={f.NOW.toISOString()}
      />,
    )
    try {
      await click(buttons('Reenviar o convite')[0])
      expect(calls.at(-1)?.url).toBe(`/api/instituicao/${f.INST}/convites/${f.INVITE}/reenviar`)
      expect(text()).toContain('Convite enviado para tania@girassol.com.br.')
      await click(buttons('Cancelar o convite')[0])
      expect(calls.at(-1)?.url).toBe(`/api/instituicao/${f.INST}/convites/${f.INVITE}/cancelar`)
      await click(buttons('Tirar da equipe')[0])
      expect(text()).toContain('Tirar Camila L. da equipe da Clínica Girassol?')
      expect(text()).toContain('Camila L. deixa de ver as crianças na hora.')
      await click(dialogButton('Tirar da equipe'))
      expect(calls.at(-1)?.url).toBe(`/api/instituicao/${f.INST}/convites/${f.CAMILA}/cancelar`)
      expect(text()).toContain('Camila L. saiu da equipe.')
      expectCleanCopy(text())
    } finally {
      await act(async () => root.unmount())
    }
  })

  test('na visita, nada escreve; instituição que não recebe pessoas diz isso', async () => {
    const visit = await mount(
      <CoordinationProfessionals
        institution={institution}
        rows={f.professionalRows()}
        canInvite={false}
        visit
        nowIso={f.NOW.toISOString()}
      />,
    )
    try {
      expect(document.querySelector('#convidar') === null).toBe(true)
      expect(buttons('Reenviar o convite').length + buttons('Tirar da equipe').length).toBe(0)
      expect(text().includes('não está recebendo pessoas')).toBe(false)
    } finally {
      await act(async () => visit.unmount())
    }
    const paused = await mount(
      <CoordinationProfessionals
        institution={institution}
        rows={[]}
        canInvite={false}
        visit={false}
        nowIso={f.NOW.toISOString()}
      />,
    )
    try {
      expect(text()).toContain('Esta instituição não está recebendo pessoas agora.')
      expect(text()).toContain('Nenhum profissional na equipe ainda. Convide o primeiro.')
    } finally {
      await act(async () => paused.unmount())
    }
  })
})

describe('Vagas e famílias', () => {
  const institution = { id: f.INST, name: 'Clínica Girassol', kind: 'clinica' as const }

  test('quem entrou, a cortesia (lote 16) com a indicação e o mural (lote 17)', async () => {
    const root = await mount(
      <CoordinationVagas
        institution={institution}
        code="GIRASSOL-CRIAR"
        visit={false}
        joined={[f.childRow()]}
        joinedTotal={4}
        courtesy={f.courtesyView({
          slots: 1,
          payingFamilies: 21,
          canIndicate: true,
          indicateBlocked: null,
        })}
        mural={f.muralView()}
      />,
    )
    try {
      expect(text()).toContain('Quem entrou pelo código')
      expect(text()).toContain('30 de novembro')
      expect(text()).toContain('Ver as 4')
      expect(text()).toContain('Tirar do espaço encerra o acompanhamento em até 15 minutos.')
      expect(text()).toContain(
        '21 famílias pagantes pelo código. A Clínica Girassol tem 1 plano de cortesia.',
      )
      expect(text()).toContain(
        'A instituição vê só quantas famílias pagam pelo código, nunca quem paga.',
      )
      expect(text()).toContain('Ligar o mural da Clínica Girassol')
      reply = () => Response.json({ courtesy: {}, emailSent: true }, { status: 201 })
      const form = document.querySelector('#cortesia form')
      const inputs = form?.querySelectorAll('input') ?? []
      await type(inputs[0] ?? null, 'familia@exemplo.com')
      await type(inputs[1] ?? null, 'Ana')
      await submit(form ?? null)
      expect(calls.at(-1)).toEqual({
        url: `/api/instituicao/${f.INST}/cortesias`,
        method: 'POST',
        body: { email: 'familia@exemplo.com', childName: 'Ana' },
      })
      expect(text()).toContain('Indicação feita. Mandamos o e-mail para familia@exemplo.com.')
      reply = () => Response.json(f.muralView({ on: true }))
      await click(buttons('Ligar o mural da Clínica Girassol')[0])
      expect(calls.at(-1)).toEqual({
        url: `/api/instituicao/${f.INST}/mural`,
        method: 'POST',
        body: { on: true },
      })
      expectCleanCopy(text())
    } finally {
      await act(async () => root.unmount())
    }
  })

  test('abaixo de 20, a continuação da 10.1; na visita, a frase do Admin no lugar; no projeto, só a frase do mural', async () => {
    const below = await mount(
      <CoordinationVagas
        institution={institution}
        code="GIRASSOL-CRIAR"
        visit={false}
        joined={[]}
        joinedTotal={0}
        courtesy={f.courtesyView()}
        mural={f.muralView()}
      />,
    )
    try {
      expect(text()).toContain('7 famílias pagantes. Faltam 13 para o primeiro plano de cortesia.')
      expect(text()).toContain(
        'Quando chegar a 20, você indica aqui a família da criança que vai receber.',
      )
      expect(text()).toContain('Nenhuma criança entrou pelo código ainda.')
    } finally {
      await act(async () => below.unmount())
    }
    const visit = await mount(
      <CoordinationVagas
        institution={institution}
        code="GIRASSOL-CRIAR"
        visit
        joined={[f.childRow()]}
        joinedTotal={1}
        courtesy={null}
        mural={null}
      />,
    )
    try {
      expect(text()).toContain(
        'A equipe do Sistema Zero vê o plano de cortesia e o mural na página da instituição, no Admin.',
      )
      expect(text().includes('Plano de cortesia')).toBe(false)
      expect(buttons('Tirar do espaço').length).toBe(0)
    } finally {
      await act(async () => visit.unmount())
    }
    const project = await mount(
      <CoordinationVagas
        institution={{ id: f.INST, name: 'Projeto Sol', kind: 'parceira' }}
        code={null}
        visit={false}
        joined={[]}
        joinedTotal={0}
        courtesy={f.courtesyView({ indicateBlocked: 'sem-codigo' })}
        mural={null}
      />,
    )
    try {
      expect(text()).toContain('O mural do projeto está ligado para as crianças com vínculo.')
      expect(text()).toContain('Sem código ativo agora.')
    } finally {
      await act(async () => project.unmount())
    }
  })
})

describe('o profissional', () => {
  test('o Início: o que pede ação, e o vazio', async () => {
    const root = await mount(
      <ProfessionalHome
        space={f.space({ role: 'profissional' })}
        attended={f.attended()}
        now={f.NOW}
      />,
    )
    try {
      expect(text()).toContain('Clínica Girassol · 3 crianças que você atende')
      expect(text()).toContain(
        'Chegou o dia de rever o plano de Theo M., marcado para 30 de novembro.',
      )
      expect(text()).toContain('O plano de Davi P. está salvo como rascunho.')
      expect(text()).toContain('Bia L. espera o plano combinado.')
      const links = [...document.querySelectorAll('a')].map((a) => a.getAttribute('href'))
      expect(links).toContain(`/instituicao/${f.INST}/criancas/${f.BIA}/plano`)
    } finally {
      await act(async () => root.unmount())
    }
    const empty = await mount(
      <ProfessionalHome space={f.space({ role: 'profissional' })} attended={[]} now={f.NOW} />,
    )
    try {
      expect(text()).toContain('Nada esperando você agora.')
      expect(text()).toContain('Clínica Girassol · 0 crianças que você atende')
    } finally {
      await act(async () => empty.unmount())
    }
  })

  test('a E4: a lista com as duas linhas, o quadro do que não vê e a ficha com os fatos', async () => {
    const root = await mount(
      <AttendedChildren
        institutionId={f.INST}
        attended={f.attended()}
        selectedId={f.THEO}
        file={<ChildFile view={f.childFile()} now={f.NOW} />}
        notice="Mudanças salvas."
        now={f.NOW}
      />,
    )
    try {
      const screen = text()
      expect(screen).toContain('Theo M., 11 anos')
      expect(screen).toContain('Plano: Terminar o que começa')
      expect(screen).toContain('1 de 2 aulas nesta semana')
      expect(screen).toContain('Plano em rascunho')
      expect(screen).toContain('Ainda sem plano combinado')
      expect(screen).toContain('O que você não vê')
      expect(screen).toContain(
        'Posto Construtor(a). A família autorizou o acompanhamento em 20 de agosto',
      )
      expect(screen).toContain('pelo código da Clínica Girassol.')
      expect(screen).toContain('Objetivo, nas palavras da família')
      expect(screen).toContain('2 aulas por semana')
      expect(screen).toContain('1 de 2 aulas feitas nesta semana.')
      expect(screen).toContain('Fatos desta semana')
      expect(screen).toContain('Concluiu a aula 1, A nave se move, na primeira verificação.')
      expect(screen).toContain('São registros do que Theo fez na plataforma. A leitura é sua.')
      expect(screen).toContain('Pensar em passos')
      expect(screen).toContain('6 vezes')
      expect(screen).toContain('A plataforma não guarda anotação clínica.')
      const exportLink = [...document.querySelectorAll('a')].find(
        (a) => a.textContent?.trim() === 'Exportar o resumo da semana',
      )
      expect(exportLink?.getAttribute('href')).toBe(
        `/api/instituicao/${f.INST}/criancas/${f.THEO}/resumo`,
      )
      expect(screen).toContain('Mudanças salvas.')
      expectCleanCopy(screen)
    } finally {
      await act(async () => root.unmount())
    }
  })

  test('a ficha sem os fatos, sem registro, no rascunho e sem plano', async () => {
    const cases = [
      [f.childFile({ week: null, skills: null }), 'Não foi possível ler os fatos da semana agora.'],
      [
        f.childFile({ week: { since: '2026-11-30T03:00:00.000Z', events: [], truncated: false } }),
        'Nenhum registro nas aulas do plano nesta semana.',
      ],
      [
        f.childFile({
          plan: {
            assignment: f.assignment({ status: 'rascunho', phase: 'rascunho', passedAt: null }),
            facts: null,
            lessons: [],
          },
        }),
        'Plano em rascunho, salvo em 20 de novembro.',
      ],
      [
        f.childFile({ plan: null, week: null, skills: null }),
        'Theo M. ainda não tem plano combinado.',
      ],
    ] as const
    for (const [view, expected] of cases) {
      const root = await mount(<ChildFile view={view} now={f.NOW} />)
      try {
        expect(text()).toContain(expected)
        if (view.plan?.assignment.status !== 'ativa')
          expect(text().includes('Exportar o resumo da semana')).toBe(false)
        if (view.skills === null)
          expect(text().includes('Habilidades em foco neste mês')).toBe(false)
      } finally {
        await act(async () => root.unmount())
      }
    }
  })

  test('os planos combinados: as abas e a linha de cada plano', async () => {
    const root = await mount(
      <PlansList institutionId={f.INST} tab="andamento" items={[f.planSummary()]} />,
    )
    try {
      expect(text()).toContain('Theo M. · Terminar o que começa')
      expect(text()).toContain(
        'Nave Contra Asteroides, aulas 1 a 6 · Em andamento · Combinado em 20 de novembro',
      )
      const current = document.querySelector('[aria-current="page"]')?.textContent
      expect(current).toBe('Em andamento')
    } finally {
      await act(async () => root.unmount())
    }
    const closed = await mount(<PlansList institutionId={f.INST} tab="encerrados" items={[]} />)
    try {
      expect(text()).toContain('Nenhum plano encerrado.')
    } finally {
      await act(async () => closed.unmount())
    }
  })
})

describe('E3, combinar e rever o plano', () => {
  const institution = { id: f.INST, name: 'Clínica Girassol', kind: 'clinica' as const }
  const child = { ...f.childFile().child, levelLabel: 'Construtor(a)' }

  test('combinar: os quatro passos, o resumo ao vivo e o pedido com o requestId', async () => {
    reply = () => Response.json({ assignment: f.assignment() }, { status: 201 })
    const root = await mount(
      <PlanEditor
        institution={institution}
        child={child}
        assignment={null}
        lessonSets={f.lessonSets()}
        requestId="req-abertura"
        nowIso={f.NOW.toISOString()}
      />,
    )
    try {
      expect(text()).toContain('Combinar o plano de Theo M.')
      expect(text()).toContain(
        '11 anos · posto Construtor(a) · entrou em 20 de agosto, pelo código da Clínica Girassol.',
      )
      expect(text()).toContain('2. O que Theo vai fazer')
      expect(text()).toContain('2 aulas gravadas. Pratica')
      await type(document.querySelector('textarea'), 'Terminar o que começa')
      expect(text()).toContain('21 de 120')
      await act(async () => (document.querySelector('input[type="radio"]') as HTMLElement).click())
      const boxes = [...document.querySelectorAll('input[type="checkbox"]')]
      for (const box of boxes.slice(0, 4)) await act(async () => (box as HTMLElement).click())
      expect(text()).toContain('Escolha até três.')
      expect(text()).toContain('Nave Contra Asteroides, aulas 1 a 6')
      await click(buttons('Combinar o plano')[0])
      expect(calls).toEqual([
        {
          url: `/api/instituicao/${f.INST}/planos`,
          method: 'POST',
          body: {
            requestId: 'req-abertura',
            pass: true,
            lessonSetId: f.SET,
            profileIds: [f.THEO],
            objective: 'Terminar o que começa',
            weeklyLessons: 2,
            reviewOn: null,
            focusSkills: ['planejar', 'dividir', 'passos'],
          },
        },
      ])
      expect(push).toHaveBeenCalledWith(
        `/instituicao/${f.INST}/criancas/${f.THEO}?recado=combinado`,
      )
      expectCleanCopy(text())
    } finally {
      await act(async () => root.unmount())
    }
  })

  test('salvar para depois; o erro do serviço aparece com a frase e não sai da página', async () => {
    reply = () =>
      Response.json(
        { error: { code: 'PLAN_ALREADY_OPEN', message: 'Esta criança já tem um plano aberto.' } },
        { status: 409 },
      )
    const root = await mount(
      <PlanEditor
        institution={institution}
        child={child}
        assignment={null}
        lessonSets={f.lessonSets()}
        requestId="req-2"
        nowIso={f.NOW.toISOString()}
      />,
    )
    try {
      await click(buttons('Salvar para depois')[0])
      expect((calls[0]?.body as { pass: boolean }).pass).toBe(false)
      expect(text()).toContain('Esta criança já tem um plano aberto.')
      expect(push).not.toHaveBeenCalled()
    } finally {
      await act(async () => root.unmount())
    }
  })

  test('o rascunho: PATCH e depois combinar; descartar com a janela', async () => {
    reply = () => Response.json({ assignment: f.assignment() })
    const draft = f.assignment({ status: 'rascunho', phase: 'rascunho', passedAt: null })
    const root = await mount(
      <PlanEditor
        institution={institution}
        child={child}
        assignment={draft}
        lessonSets={f.lessonSets()}
        requestId="req-3"
        nowIso={f.NOW.toISOString()}
      />,
    )
    try {
      await click(buttons('Combinar o plano')[0])
      expect(calls.map((c) => `${c.method} ${c.url}`)).toEqual([
        `PATCH /api/instituicao/${f.INST}/planos/${f.PLAN}`,
        `POST /api/instituicao/${f.INST}/planos/${f.PLAN}/combinar`,
      ])
      expect((calls[0]?.body as { lessonSetId: string }).lessonSetId).toBe(f.SET)
      calls = []
      await click(buttons('Descartar o rascunho')[0])
      expect(text()).toContain('O rascunho some. Nada muda para a família.')
      await click(dialogButton('Descartar'))
      expect(calls.at(-1)?.url).toBe(`/api/instituicao/${f.INST}/planos/${f.PLAN}/encerrar`)
      expect(push).toHaveBeenLastCalledWith(
        `/instituicao/${f.INST}/criancas/${f.THEO}?recado=descartado`,
      )
    } finally {
      await act(async () => root.unmount())
    }
  })

  test('rever: o conjunto fica fixo, o PATCH não leva o conjunto, e encerrar com a janela', async () => {
    reply = () => Response.json({ assignment: f.assignment() })
    const root = await mount(
      <PlanEditor
        institution={institution}
        child={child}
        assignment={f.assignment()}
        lessonSets={f.lessonSets()}
        requestId="req-4"
        nowIso={f.NOW.toISOString()}
      />,
    )
    try {
      expect(text()).toContain('Rever o plano de Theo M.')
      expect(text()).toContain('O conjunto de aulas não muda depois de combinado.')
      expect(document.querySelector('input[type="radio"]') === null).toBe(true)
      await click(buttons('Salvar as mudanças')[0])
      expect(calls[0]?.method).toBe('PATCH')
      expect('lessonSetId' in (calls[0]?.body as object)).toBe(false)
      expect(push).toHaveBeenLastCalledWith(
        `/instituicao/${f.INST}/criancas/${f.THEO}?recado=mudancas`,
      )
      await click(buttons('Encerrar o plano')[0])
      expect(text()).toContain('Encerrar o plano combinado de Theo M.?')
      expect(text()).toContain('O que Theo fez continua guardado.')
      await click(dialogButton('Encerrar o plano'))
      expect(calls.at(-1)?.url).toBe(`/api/instituicao/${f.INST}/planos/${f.PLAN}/encerrar`)
    } finally {
      await act(async () => root.unmount())
    }
  })
})

describe('a escolha da instituição e a moldura', () => {
  test('a escolha com mais de uma; sem área; a equipe sem visita', async () => {
    const root = await mount(
      <InstitutionChoice
        spaces={[
          f.space(),
          f.space({ id: f.DAVI, name: 'Projeto Sol', kind: 'parceira', role: 'profissional' }),
        ]}
      />,
    )
    try {
      expect(text()).toContain('Em qual instituição você quer entrar?')
      expect(text()).toContain('Clínica · Coordenação')
      expect(text()).toContain('Projeto educativo · Profissional')
      expect(text()).toContain('Ir para a Comunidade Sistema Zero')
    } finally {
      await act(async () => root.unmount())
    }
    const none = await mount(<NoAreaScreen team={false} />)
    try {
      expect(text()).toContain('Esta área é de quem trabalha numa instituição parceira')
      expect(text()).toContain('Se aceitou agora há pouco, saia e entre de novo.')
    } finally {
      await act(async () => none.unmount())
    }
    const team = await mount(<NoAreaScreen team />)
    try {
      expect(text()).toContain(
        'registre a entrada no Admin, com o motivo. A entrada vale por 2 horas.',
      )
    } finally {
      await act(async () => team.unmount())
    }
  })

  test('a moldura: o menu do papel, o ativo, a faixa da visita e a da situação', async () => {
    pathname = `/instituicao/${f.INST}/criancas`
    const root = await mount(
      <InstitutionFrame
        space={f.space({
          role: null,
          status: 'pausada',
          visit: { at: '2026-11-30T17:05:00.000Z', until: '2026-11-30T19:05:00.000Z' },
        })}
        canSwitch
      >
        <p>página</p>
      </InstitutionFrame>,
    )
    try {
      expect(text()).toContain(
        'Você está vendo o espaço da Clínica Girassol como equipe do Sistema Zero, só para olhar.',
      )
      expect(text()).toContain('A entrada foi registrada às 14h05 e vale até 16h05.')
      expect(text()).toContain('O espaço está pausado')
      expect(text()).toContain('Equipe do Sistema Zero')
      expect(text()).toContain('Trocar de instituição')
      expect(text()).toContain('Vagas')
      expect(text().includes('Planos combinados')).toBe(false)
      const current = [...document.querySelectorAll('aside [aria-current="page"]')].map(
        (a) => a.textContent,
      )
      expect(current).toEqual(['Crianças'])
    } finally {
      await act(async () => root.unmount())
    }
    pathname = `/instituicao/${f.INST}`
    const professional = await mount(
      <InstitutionFrame space={f.space({ role: 'profissional' })} canSwitch={false}>
        <p>página</p>
      </InstitutionFrame>,
    )
    try {
      expect(text()).toContain('Planos combinados')
      expect(text().includes('Profissionais')).toBe(false)
      expect(text().includes('Trocar de instituição')).toBe(false)
      expect(text().includes('O espaço')).toBe(false)
    } finally {
      await act(async () => professional.unmount())
    }
  })
})
