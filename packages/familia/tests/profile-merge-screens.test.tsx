import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import type { ProfileMergeView } from '@sistemazero/core/profile-merge'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { BilheteFlow } from '../src/components/familia/school/bilhete-flow'
import { ProfileMergeCard } from '../src/components/familia/school/profile-merge-card'
import { ProfileMergeFlow } from '../src/components/familia/school/profile-merge-flow'
import {
  mergeKeptLines,
  mergeMoveLines,
  mergeNextAction,
  mergeReasonText,
} from '../src/lib/profile-merge'
import { ticketErrorText } from '../src/lib/school-ticket'

/**
 * Lote M do Sistema Zero Escola no happy-dom: a tela da junção do perfil da escola no da família (a
 * prévia, a escolha item por item, o "entendi", a confirmação com o "entre de novo" ali mesmo, o
 * andamento e o resultado) e o cartão da página do filho. A borda é de mentira; o Auth e os pares de
 * verdade ficam com as provas deles.
 */
const originalFetch = globalThis.fetch
const RUN = '77777777-aaaa-4777-8777-777777777777'
const S = '44444444-aaaa-4444-8444-444444444444'
const F = '55555555-aaaa-4555-8555-555555555555'
type Reply = (body: Record<string, unknown>) => Response | Promise<Response>
let routes: Record<string, Reply[]> = {}
let sent: { key: string; body: Record<string, unknown> }[] = []

function on(method: string, path: string, ...replies: Reply[]) {
  routes[`${method} ${path}`] = [...(routes[`${method} ${path}`] ?? []), ...replies]
}

beforeEach(() => {
  routes = {}
  sent = []
  globalThis.fetch = Object.assign(
    mock(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = new URL(String(input), 'http://localhost')
      const key = `${init?.method ?? 'GET'} ${url.pathname}`
      const body = typeof init?.body === 'string' ? JSON.parse(init.body) : {}
      sent.push({ key, body })
      const queue = routes[key]
      const reply = queue && queue.length > 1 ? queue.shift() : queue?.[0]
      return reply ? reply(body) : Response.json({ error: { code: 'NOT_FOUND' } }, { status: 404 })
    }),
    { preconnect: originalFetch.preconnect },
  )
})
afterEach(() => {
  globalThis.fetch = originalFetch
  window.history.replaceState(null, '', '/')
})

function preview(over: Partial<ProfileMergeView> = {}): ProfileMergeView {
  return {
    runId: RUN,
    origin: 'taken_provisional',
    state: 'preview',
    source: { profileId: S, name: 'Bruno Costa' },
    target: { profileId: F, name: 'Bruno' },
    institutionName: 'Escola Ipê Amarelo',
    preview: {
      peers: [
        {
          peer: 'members',
          runId: RUN,
          pair: { sourceProfileId: S, targetProfileId: F },
          moves: { lesson_completions: 3, xp_events: 2, lesson_navigation: 4 },
          kept: { xp_events: 1 },
          items: [
            {
              key: 'members:lesson:aula-1',
              kind: 'lesson',
              label: 'A luz do farol',
              school: { at: '2026-12-01T13:00:00.000Z', summary: 'Concluída' },
              family: { at: null, summary: 'Começada' },
            },
          ],
          inventoryHash: 'a'.repeat(64),
          previewedAt: '2026-12-08T12:00:00.000Z',
        },
      ],
      previewHash: 'b'.repeat(64),
      expiresAt: '2026-12-08T12:30:00.000Z',
    },
    steps: [
      { step: 'auth_fence', state: 'pending' },
      { step: 'members', state: 'pending' },
      { step: 'hub', state: 'pending' },
      { step: 'auth_link', state: 'pending' },
      { step: 'institutions', state: 'pending' },
    ],
    reason: null,
    createdAt: '2026-12-08T12:00:00.000Z',
    consentedAt: null,
    finishedAt: null,
    ...over,
  }
}
const now = async () => {}

describe('as frases da junção', () => {
  test('o que vem e o que fica, sem travessão nem jargão', () => {
    const peers = preview().preview?.peers ?? []
    const lines = [...mergeMoveLines(peers), ...mergeKeptLines(peers)]
    expect(lines).toContain('3 aulas concluídas')
    expect(lines).toContain('4 outros registros de progresso')
    for (const line of lines) {
      expect(line.includes('—')).toBe(false)
      expect(/\bIA\b/.test(line)).toBe(false)
    }
    // O Pinta livre e o Estúdio selado vão para F: só a paleta de cores fica, quando F já tem a dele.
    expect(mergeKeptLines([{ kept: { learning_creations_palette: 1 } }])).toEqual([
      'a paleta de cores do Pinta da escola (fica a de casa)',
    ])
    expect(mergeMoveLines([{ moves: { learning_creations: 2 } }])).toEqual([
      '2 criações (jogos, desenhos, cenários e modelos)',
    ])
    expect(mergeReasonText('creation_source_not_canonical', preview())).toContain(
      'ainda não está disponível',
    )
  })
})

describe('a tela da junção', () => {
  test('só confirma com a escolha de cada item e o "entendi"; leva a prévia e as escolhas', async () => {
    on('POST', `/api/familia/juncoes/${RUN}/confirmar`, () =>
      Response.json({ merge: preview({ state: 'consented' }) }),
    )
    on('GET', `/api/familia/juncoes/${RUN}`, () =>
      Response.json({
        merge: preview({
          state: 'done',
          steps: preview().steps.map((step) => ({ ...step, state: 'done' })),
        }),
      }),
    )
    render(<ProfileMergeFlow initial={preview()} confirmNext="/minha-familia" pause={now} />)
    expect(screen.getByText('3 aulas concluídas')).toBeTruthy()
    const button = screen.getByRole('button', { name: 'Juntar os perfis' }) as HTMLButtonElement
    expect(button.disabled).toBe(true)
    fireEvent.click(screen.getByLabelText(/A da escola/))
    expect(button.disabled).toBe(true)
    fireEvent.click(screen.getByLabelText(/Entendi: os dois perfis viram um só/))
    expect(button.disabled).toBe(false)
    fireEvent.click(button)
    await waitFor(() =>
      expect(screen.queryByText(/Pronto\. Bruno continua tudo/) !== null).toBe(true),
    )
    const consent = sent.find((entry) => entry.key === `POST /api/familia/juncoes/${RUN}/confirmar`)
    expect(consent?.body).toEqual({
      previewHash: 'b'.repeat(64),
      choices: { 'members:lesson:aula-1': 'school' },
      acknowledged: true,
    })
  })

  test('o "entre de novo" abre a confirmação ali mesmo, sem perder a escolha', async () => {
    on('POST', `/api/familia/juncoes/${RUN}/confirmar`, () =>
      Response.json({ error: { code: 'PARENT_REAUTH_REQUIRED' } }, { status: 403 }),
    )
    render(<ProfileMergeFlow initial={preview()} confirmNext="/minha-familia" pause={now} />)
    fireEvent.click(screen.getByLabelText(/A de casa/))
    fireEvent.click(screen.getByLabelText(/Entendi/))
    fireEvent.click(screen.getByRole('button', { name: 'Juntar os perfis' }))
    await waitFor(() => expect(screen.queryByText('Confirme que é você') !== null).toBe(true))
  })

  test('indisponível pela fonte das criações: diz que ainda não dá, sem botão de juntar', () => {
    render(
      <ProfileMergeFlow
        initial={preview({
          state: 'unavailable',
          preview: null,
          reason: 'creation_source_not_canonical',
        })}
        confirmNext="/minha-familia"
        pause={now}
      />,
    )
    expect(screen.queryByText(/ainda não está disponível/) !== null).toBe(true)
    expect(screen.queryByRole('button', { name: 'Juntar os perfis' }) === null).toBe(true)
  })

  test('o que mudou desde a prévia oferece ver de novo', () => {
    let restarted = 0
    render(
      <ProfileMergeFlow
        initial={preview({ state: 'reverted', reason: 'changed' })}
        confirmNext="/minha-familia"
        onRestart={() => {
          restarted++
        }}
        pause={now}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Ver de novo' }))
    expect(restarted).toBe(1)
  })
})

describe('o cartão da página do filho', () => {
  test('sem par para juntar, não aparece nada', async () => {
    on('GET', `/api/familia/children/${F}/juncao`, () => Response.json({ candidates: [] }))
    const { container } = render(<ProfileMergeCard profileId={F} confirmNext="/minha-familia" />)
    await waitFor(() => expect(sent.length).toBe(1))
    expect(container.textContent).toBe('')
  })

  test('com o par, pede a prévia e mostra a tela', async () => {
    on('GET', `/api/familia/children/${F}/juncao`, () =>
      Response.json({
        candidates: [
          {
            origin: 'taken_provisional',
            source: { profileId: S, name: 'Bruno Costa' },
            target: { profileId: F, name: 'Bruno' },
            institutionName: 'Escola Ipê Amarelo',
            runId: null,
            state: null,
          },
        ],
      }),
    )
    on('POST', '/api/familia/juncoes', () => Response.json({ merge: preview() }))
    render(<ProfileMergeCard profileId={F} confirmNext="/minha-familia" />)
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: 'Ver o que vem da escola' }) !== null).toBe(true),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Ver o que vem da escola' }))
    await waitFor(() =>
      expect(screen.queryByText('O que vem do perfil da escola') !== null).toBe(true),
    )
    expect(sent.find((entry) => entry.key === 'POST /api/familia/juncoes')?.body).toEqual({
      sourceProfileId: S,
      targetProfileId: F,
    })
  })
})

describe('revisão do lote M: a tela da junção', () => {
  const running = (over: Partial<ProfileMergeView> = {}) =>
    preview({
      state: 'running',
      steps: [
        { step: 'auth_fence', state: 'done' },
        { step: 'members', state: 'pending' },
        { step: 'hub', state: 'pending' },
        { step: 'auth_link', state: 'pending' },
        { step: 'institutions', state: 'pending' },
      ],
      ...over,
    })

  test('a prévia ainda sendo preparada é lida de novo até chegar (sem "Juntando")', async () => {
    on('GET', `/api/familia/juncoes/${RUN}`, () => Response.json({ merge: preview() }))
    render(
      <ProfileMergeFlow
        initial={preview({ state: 'previewing', preview: null })}
        confirmNext="/minha-familia"
        pause={now}
      />,
    )
    expect(screen.queryByText(/Preparando a prévia/) !== null).toBe(true)
    expect(screen.queryByText(/Juntando os perfis/) === null).toBe(true)
    await waitFor(() =>
      expect(screen.queryByText('O que vem do perfil da escola') !== null).toBe(true),
    )
    expect(mergeNextAction(preview({ state: 'previewing', preview: null }))).toBe('prepare')
  })

  test('a sessão que acabou para a leitura do andamento e leva ao login', async () => {
    on('GET', `/api/familia/juncoes/${RUN}`, () =>
      Response.json({ error: { code: 'UNAUTHENTICATED' } }, { status: 401 }),
    )
    render(<ProfileMergeFlow initial={running()} confirmNext="/minha-familia" pause={now} />)
    await waitFor(() => expect(screen.queryByText(/A sua sessão acabou/) !== null).toBe(true))
    const login = screen.getByRole('link', { name: 'Entrar de novo' }) as HTMLAnchorElement
    expect(login.getAttribute('href')).toBe('/login?next=%2Fminha-familia')
    // A leitura parou: nenhuma outra depois da recusa.
    await new Promise((resolve) => setTimeout(resolve, 20))
    expect(sent.filter((entry) => entry.key === `GET /api/familia/juncoes/${RUN}`)).toHaveLength(1)
  })

  test('outra conta em outra aba (409) e a junção que não é desta conta (404) param com a frase', async () => {
    on('GET', `/api/familia/juncoes/${RUN}`, () =>
      Response.json({ error: { code: 'SESSION_CHANGED' } }, { status: 409 }),
    )
    const first = render(
      <ProfileMergeFlow initial={running()} confirmNext="/minha-familia" pause={now} />,
    )
    await waitFor(() =>
      expect(screen.queryByText(/Você entrou com outra conta em outra aba/) !== null).toBe(true),
    )
    first.unmount()
    routes = {}
    on('GET', `/api/familia/juncoes/${RUN}`, () =>
      Response.json({ error: { code: 'PROFILE_MERGE_NOT_FOUND' } }, { status: 404 }),
    )
    render(<ProfileMergeFlow initial={running()} confirmNext="/minha-familia" pause={now} />)
    await waitFor(() =>
      expect(screen.queryByText(/Não encontramos esta junção na sua conta/) !== null).toBe(true),
    )
  })

  test('cada passo diz em texto se foi feito ou se falta', () => {
    render(
      <ProfileMergeFlow
        initial={running()}
        confirmNext="/minha-familia"
        pause={() => new Promise<void>(() => {})}
      />,
    )
    expect(screen.queryByText('Pausar o perfil da escola (feito)') !== null).toBe(true)
    expect(screen.queryByText('Jogos no mural da escola (falta)') !== null).toBe(true)
  })

  test('o consentimento recusado porque a prévia mudou oferece ver de novo', async () => {
    on('POST', `/api/familia/juncoes/${RUN}/confirmar`, () =>
      Response.json(
        {
          error: {
            code: 'PROFILE_MERGE_CONSENT_MISMATCH',
            message: 'A prévia mudou ou venceu. Veja de novo antes de confirmar.',
          },
        },
        { status: 409 },
      ),
    )
    let restarted = 0
    render(
      <ProfileMergeFlow
        initial={preview()}
        confirmNext="/minha-familia"
        onRestart={() => {
          restarted++
        }}
        pause={now}
      />,
    )
    fireEvent.click(screen.getByLabelText(/A da escola/))
    fireEvent.click(screen.getByLabelText(/Entendi/))
    fireEvent.click(screen.getByRole('button', { name: 'Juntar os perfis' }))
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: 'Ver de novo' }) !== null).toBe(true),
    )
    expect(screen.queryByText(/A prévia mudou ou venceu/) !== null).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: 'Ver de novo' }))
    expect(restarted).toBe(1)
  })

  test('no rascunho da aula, a versão de casa que perde fica no histórico do perfil da família', () => {
    const base = preview()
    const peer = base.preview?.peers[0]
    if (!base.preview || !peer) throw new Error('prévia sem par')
    render(
      <ProfileMergeFlow
        initial={{
          ...base,
          preview: {
            ...base.preview,
            peers: [
              {
                ...peer,
                items: [
                  {
                    key: 'members:creation:studio.bloco-1',
                    kind: 'creation',
                    label: 'O jogo do farol',
                    school: { at: null, summary: 'Revisão 4' },
                    family: { at: null, summary: 'Revisão 2' },
                  },
                ],
              },
            ],
          },
        }}
        confirmNext="/minha-familia"
        pause={now}
      />,
    )
    expect(
      screen.queryByText(/o de casa fica guardado no histórico do perfil Bruno/) !== null,
    ).toBe(true)
    // Sem aula, jogo ou atividade, a frase de que a versão vai para o perfil da escola não aparece.
    expect(screen.queryByText(/versão que não ficar continua guardada/) === null).toBe(true)
  })

  test('a prévia que não pôde ser preparada oferece tentar de novo e, no bilhete, o perfil da escola', () => {
    let restarted = 0
    let school = 0
    render(
      <ProfileMergeFlow
        initial={preview({ state: 'unavailable', preview: null, reason: 'peer_unavailable' })}
        confirmNext="/minha-familia"
        onRestart={() => {
          restarted++
        }}
        onUseSchoolProfile={() => {
          school++
        }}
        pause={now}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }))
    fireEvent.click(screen.getByRole('button', { name: 'Usar o perfil da escola' }))
    expect([restarted, school]).toEqual([1, 1])
  })
})

describe('revisão do lote M: o cartão da página do filho', () => {
  const candidate = (over: Record<string, unknown> = {}) => ({
    origin: 'taken_provisional',
    source: { profileId: S, name: 'Bruno Costa' },
    target: { profileId: F, name: 'Bruno' },
    institutionName: 'Escola Ipê Amarelo',
    runId: null,
    state: null,
    ...over,
  })

  test('a junção começada por outro adulto só avisa, sem botão', async () => {
    on('GET', `/api/familia/children/${F}/juncao`, () =>
      Response.json({ candidates: [candidate({ state: 'running' })] }),
    )
    render(<ProfileMergeCard profileId={F} confirmNext="/minha-familia" />)
    await waitFor(() =>
      expect(screen.queryByText(/Outro adulto da família já começou/) !== null).toBe(true),
    )
    expect(screen.queryAllByRole('button')).toHaveLength(0)
  })

  test('a própria junção que precisa de recuperação (failed) abre a tela sem inventar atendimento', async () => {
    on('GET', `/api/familia/children/${F}/juncao`, () =>
      Response.json({ candidates: [candidate({ state: 'failed', runId: RUN })] }),
    )
    on('GET', `/api/familia/juncoes/${RUN}`, () =>
      Response.json({
        merge: preview({ state: 'failed', finishedAt: '2026-12-08T13:00:00.000Z' }),
      }),
    )
    render(<ProfileMergeCard profileId={F} confirmNext="/minha-familia" />)
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: 'Ver a junção' }) !== null).toBe(true),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Ver a junção' }))
    await waitFor(() =>
      expect(screen.queryByText(/A junção precisa de recuperação/) !== null).toBe(true),
    )
  })

  test('o nascimento diferente aparece com a frase do Auth', async () => {
    on('GET', `/api/familia/children/${F}/juncao`, () =>
      Response.json({ candidates: [candidate()] }),
    )
    on('POST', '/api/familia/juncoes', () =>
      Response.json(
        {
          error: {
            code: 'PROFILE_MERGE_NOT_ALLOWED',
            message:
              'As datas de nascimento dos dois perfis são diferentes. Corrija a data no perfil da família antes de juntar.',
          },
        },
        { status: 409 },
      ),
    )
    render(<ProfileMergeCard profileId={F} confirmNext="/minha-familia" />)
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: 'Ver o que vem da escola' }) !== null).toBe(true),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Ver o que vem da escola' }))
    await waitFor(() =>
      expect(
        screen.queryByText(/datas de nascimento dos dois perfis são diferentes/) !== null,
      ).toBe(true),
    )
  })
})

describe('revisão do lote M: o bilhete', () => {
  const theo = { id: F, name: 'Theo', nickname: 'Raio Azul', age: 10, birthDate: '2016-03-14' }
  const okCheck =
    (extra: Record<string, unknown> = {}) =>
    () =>
      Response.json({
        status: 'ok',
        student: {
          name: 'Theo Almeida Costa',
          className: '5º ano B',
          institutionName: 'Escola Ipê',
        },
        expiresAt: '2027-04-02T15:00:00.000Z',
        ...extra,
      })

  async function conferir() {
    fireEvent.change(screen.getByLabelText('Código do bilhete'), { target: { value: 'T4HX-9RZ2' } })
    fireEvent.change(screen.getByLabelText('Data de nascimento do aluno'), {
      target: { value: '14/03/2016' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Continuar' }))
    await screen.findByRole('heading', { name: 'Bilhete de Theo Almeida Costa' })
  }

  test('com a junção desligada, a frase do "O que acontece" é a de antes', async () => {
    on('POST', '/api/familia/bilhete/conferir', okCheck())
    render(<BilheteFlow parentName="Mariana" profiles={[theo]} />)
    await conferir()
    expect(
      screen.queryByText(
        'O perfil que a escola criou é arquivado. Se Theo já fez atividades nele na escola, avisamos antes e você usa o perfil da escola, para não perder nada',
      ) !== null,
    ).toBe(true)
    expect(screen.queryByText(/mostramos antes o que vem dele/) === null).toBe(true)
  })

  test('com a junção ligada, a frase diz que a prévia vem antes', async () => {
    on('POST', '/api/familia/bilhete/conferir', okCheck({ profileMergeAvailable: true }))
    render(<BilheteFlow parentName="Mariana" profiles={[theo]} />)
    await conferir()
    expect(screen.queryByText(/mostramos antes o que vem dele e você decide/) !== null).toBe(true)
  })

  test('a junção que não pôde ser preparada deixa usar o perfil da escola', async () => {
    on('POST', '/api/familia/bilhete/conferir', okCheck({ profileMergeAvailable: true }))
    on(
      'POST',
      '/api/familia/bilhete/resgatar',
      () =>
        Response.json({
          mode: 'link_existing',
          merge: preview({
            origin: 'school_ticket',
            state: 'unavailable',
            preview: null,
            reason: 'creation_source_not_canonical',
          }),
        }),
      () => Response.json({ mode: 'take_provisional', profileId: S, schoolSynced: true }),
    )
    on('GET', `/api/familia/children/${S}/controls`, () => Response.json({ controls: {} }))
    render(<BilheteFlow parentName="Mariana" profiles={[theo]} />)
    await conferir()
    fireEvent.click(screen.getByRole('button', { name: 'Continuar com Raio Azul' }))
    await waitFor(() => expect(screen.queryByText(/ainda não está disponível/) !== null).toBe(true))
    // Com a junção na tela, o "Continuar" do bilhete sai.
    expect(screen.queryByRole('button', { name: /Continuar com/ }) === null).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: 'Usar o perfil da escola' }))
    await screen.findByRole('heading', { name: 'Pronto: Theo está na escola' })
    expect(
      sent.filter((entry) => entry.key === 'POST /api/familia/bilhete/resgatar').map((e) => e.body),
    ).toEqual([
      { code: 'T4HX-9RZ2', birthDate: '2016-03-14', mode: 'link_existing', profileId: F },
      { code: 'T4HX-9RZ2', birthDate: '2016-03-14', mode: 'take_provisional' },
    ])
  })

  test('"Voltar" tira a junção da tela; conferir de novo mostra a escolha dos perfis', async () => {
    on('POST', '/api/familia/bilhete/conferir', okCheck({ profileMergeAvailable: true }))
    on('POST', '/api/familia/bilhete/resgatar', () =>
      Response.json({ mode: 'link_existing', merge: preview({ origin: 'school_ticket' }) }),
    )
    render(<BilheteFlow parentName="Mariana" profiles={[theo]} />)
    await conferir()
    fireEvent.click(screen.getByRole('button', { name: 'Continuar com Raio Azul' }))
    await waitFor(() =>
      expect(screen.queryByRole('heading', { name: 'Juntar os perfis de Bruno' }) !== null).toBe(
        true,
      ),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Voltar' }))
    fireEvent.click(screen.getByRole('button', { name: 'Continuar' }))
    await screen.findByRole('heading', { name: 'Bilhete de Theo Almeida Costa' })
    expect(screen.queryByRole('heading', { name: 'Juntar os perfis de Bruno' }) === null).toBe(true)
    expect(screen.queryAllByRole('radio').length > 0).toBe(true)
  })

  test('o nascimento diferente e a junção em andamento chegam com a frase de verdade', async () => {
    const birth =
      'As datas de nascimento dos dois perfis são diferentes. Corrija a data no perfil da família antes de juntar.'
    on('POST', '/api/familia/bilhete/conferir', okCheck({ profileMergeAvailable: true }))
    on('POST', '/api/familia/bilhete/resgatar', () =>
      Response.json(
        { error: { code: 'PROFILE_MERGE_NOT_ALLOWED', message: birth } },
        { status: 409 },
      ),
    )
    render(<BilheteFlow parentName="Mariana" profiles={[theo]} />)
    await conferir()
    fireEvent.click(screen.getByRole('button', { name: 'Continuar com Raio Azul' }))
    await waitFor(() => expect(screen.queryByText(birth) !== null).toBe(true))
    expect(ticketErrorText('PROFILE_MERGE_CONFLICT')).toContain('junção em andamento')
    expect(ticketErrorText('SCHOOL_TICKET_USED', 'outra frase')).toBe(
      'Este bilhete já foi usado. Fale com a secretaria da escola.',
    )
  })
})

function waitingForGuardians(canConfirm: boolean) {
  return preview({
    consent: {
      required: 2,
      confirmed: 1,
      canConfirm,
      choices: { 'members:lesson:aula-1': 'family' },
    },
  })
}

function consentCandidate() {
  const view = waitingForGuardians(true)
  return {
    origin: 'school_ticket',
    source: view.source,
    target: view.target,
    institutionName: view.institutionName,
    runId: view.runId,
    state: view.state,
  }
}

describe('descoberta e escopo das concordâncias', () => {
  test('o responsável afetado no perfil de origem também pode encontrar a mesma concordância', async () => {
    on('GET', `/api/familia/children/${S}/juncao`, () =>
      Response.json({ candidates: [consentCandidate()] }),
    )
    on('GET', `/api/familia/juncoes/${RUN}`, () =>
      Response.json({ merge: waitingForGuardians(true) }),
    )
    render(<ProfileMergeCard profileId={S} confirmNext="/minha-familia" />)
    await act(async () => {})
    fireEvent.click(screen.getByRole('button', { name: 'Ver a junção' }))
    await act(async () => {})
    expect(screen.queryByRole('button', { name: 'Confirmar minha concordância' }) !== null).toBe(
      true,
    )
    expect(sent.some((row) => row.key.startsWith('POST '))).toBe(false)
  })

  test('uma falha de leitura fica visível e permite repetir apenas a consulta', async () => {
    on(
      'GET',
      `/api/familia/children/${F}/juncao`,
      () =>
        Response.json(
          { error: { code: 'UNAVAILABLE', message: 'Consulta indisponível.' } },
          { status: 503 },
        ),
      () => Response.json({ candidates: [] }),
    )
    render(<ProfileMergeCard profileId={F} confirmNext="/minha-familia" />)
    await act(async () => {})
    expect(screen.queryByText('Consulta indisponível.') !== null).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: 'Tentar consultar de novo' }))
    await act(async () => {})
    expect(sent.map((row) => row.key)).toEqual([
      `GET /api/familia/children/${F}/juncao`,
      `GET /api/familia/children/${F}/juncao`,
    ])
    expect(screen.queryByText('Consulta indisponível.') === null).toBe(true)
  })

  test('troca de sessão recusa candidatos que chegam depois e oculta os dados privados', async () => {
    const pending = Promise.withResolvers<Response>()
    on('GET', `/api/familia/children/${F}/juncao`, () => pending.promise)
    render(<ProfileMergeCard profileId={F} confirmNext="/minha-familia" />)
    await act(async () => {
      window.dispatchEvent(new Event('sz:session-changed'))
      pending.resolve(Response.json({ candidates: [consentCandidate()] }))
    })
    expect(screen.queryByText(/A sessão mudou/) !== null).toBe(true)
    expect(screen.queryByText(/Escola Ipê Amarelo/) === null).toBe(true)
    expect(screen.queryByRole('button', { name: 'Ver a junção' }) === null).toBe(true)
  })

  test('candidato de outro perfil é recusado antes de oferecer a ação', async () => {
    on('GET', `/api/familia/children/${F}/juncao`, () =>
      Response.json({
        candidates: [
          {
            ...consentCandidate(),
            target: { profileId: RUN, name: 'Outro perfil' },
          },
        ],
      }),
    )
    render(<ProfileMergeCard profileId={F} confirmNext="/minha-familia" />)
    await act(async () => {})
    expect(screen.queryByText(/A resposta da junção não confere/) !== null).toBe(true)
    expect(screen.queryByRole('button', { name: 'Ver a junção' }) === null).toBe(true)
  })

  test('o afetado retoma o pedido do bilhete, sem tentar iniciar uma nova junção', async () => {
    on('GET', `/api/familia/children/${F}/juncao`, () =>
      Response.json({ candidates: [consentCandidate()] }),
    )
    on('GET', `/api/familia/juncoes/${RUN}`, () =>
      Response.json({ merge: waitingForGuardians(true) }),
    )
    render(<ProfileMergeCard profileId={F} confirmNext="/minha-familia" />)
    await act(async () => {})
    fireEvent.click(screen.getByRole('button', { name: 'Ver a junção' }))
    await act(async () => {})
    expect(screen.queryByRole('button', { name: 'Confirmar minha concordância' }) !== null).toBe(
      true,
    )
    expect(sent.some((row) => row.key.startsWith('POST '))).toBe(false)
  })
})

function confirmDisplayedMerge() {
  fireEvent.click(screen.getByLabelText(/A de casa/))
  fireEvent.click(screen.getByLabelText(/Entendi/))
  fireEvent.click(
    screen.getByRole('button', { name: /Juntar os perfis|Confirmar minha concordância/ }),
  )
}

describe('concordância nominal na interface da junção', () => {
  test('quem já confirmou aguarda os demais sem anunciar movimentação', () => {
    render(
      <ProfileMergeFlow
        initial={waitingForGuardians(false)}
        confirmNext="/minha-familia"
        pause={now}
      />,
    )
    expect(screen.queryByText(/Aguardando a confirmação dos responsáveis afetados/) !== null).toBe(
      true,
    )
    expect(
      screen.queryByRole('button', { name: /Juntar os perfis|Confirmar minha concordância/ }) ===
        null,
    ).toBe(true)
  })

  test('outro afetado confere escolhas fixadas antes de dar seu aceite', async () => {
    const waiting = waitingForGuardians(true)
    on('POST', `/api/familia/juncoes/${RUN}/confirmar`, () =>
      Response.json({
        merge: preview({
          state: 'consented',
          consent: {
            required: 2,
            confirmed: 2,
            canConfirm: false,
            choices: { 'members:lesson:aula-1': 'family' },
          },
        }),
      }),
    )
    render(<ProfileMergeFlow initial={waiting} confirmNext="/minha-familia" pause={now} />)
    const choice = screen.getByLabelText(/A de casa/)
    expect(choice instanceof HTMLInputElement && choice.checked && choice.disabled).toBe(true)
    fireEvent.click(screen.getByLabelText(/Entendi/))
    fireEvent.click(
      screen.getByRole('button', { name: /Juntar os perfis|Confirmar minha concordância/ }),
    )
    await act(async () => {})
    expect(
      sent.find((row) => row.key === `POST /api/familia/juncoes/${RUN}/confirmar`)?.body.choices,
    ).toEqual({ 'members:lesson:aula-1': 'family' })
  })

  test('resposta parcial não afirma que já está juntando e não cria polling de espera', async () => {
    on('POST', `/api/familia/juncoes/${RUN}/confirmar`, () =>
      Response.json({ merge: waitingForGuardians(false) }),
    )
    render(<ProfileMergeFlow initial={preview()} confirmNext="/minha-familia" pause={now} />)
    confirmDisplayedMerge()
    await act(async () => {})
    expect(screen.queryByText('Juntando os perfis.') === null).toBe(true)
    expect(screen.queryByText(/Aguardando a confirmação dos responsáveis afetados/) !== null).toBe(
      true,
    )
    expect(sent.filter((row) => row.key.startsWith('GET '))).toHaveLength(0)
  })

  test('troca de sessão encerra a tela e recusa a confirmação que chegou atrasada', async () => {
    const pending = Promise.withResolvers<Response>()
    on('POST', `/api/familia/juncoes/${RUN}/confirmar`, () => pending.promise)
    render(<ProfileMergeFlow initial={preview()} confirmNext="/minha-familia" pause={now} />)
    confirmDisplayedMerge()
    await act(async () => {
      window.dispatchEvent(new Event('sz:session-changed'))
      pending.resolve(Response.json({ merge: waitingForGuardians(false) }))
    })
    expect(screen.queryByText(/A sessão mudou/) !== null).toBe(true)
    expect(screen.queryByText(/Escola Ipê Amarelo/) === null).toBe(true)
    expect(
      screen.queryByRole('button', { name: /Juntar os perfis|Confirmar minha concordância/ }) ===
        null,
    ).toBe(true)
  })

  test('resposta de outra junção não substitui a prévia conferida', async () => {
    const otherId = '99999999-aaaa-4999-8999-999999999999',
      other = preview({ runId: otherId })
    if (other.preview)
      other.preview = {
        ...other.preview,
        peers: other.preview.peers.map((peer) => ({ ...peer, runId: otherId })),
      }
    on('POST', `/api/familia/juncoes/${RUN}/confirmar`, () => Response.json({ merge: other }))
    render(<ProfileMergeFlow initial={preview()} confirmNext="/minha-familia" pause={now} />)
    confirmDisplayedMerge()
    await act(async () => {})
    expect(screen.queryByText(/A resposta da junção não confere/) !== null).toBe(true)
  })
})
