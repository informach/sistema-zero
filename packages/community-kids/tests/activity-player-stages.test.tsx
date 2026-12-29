import { afterEach, describe, expect, mock, test } from 'bun:test'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { PLAYER_IDS, playerView } from './fixtures/activity-player-view'
import { naTela } from './fixtures/atividade-na-tela'

/**
 * Jogo de Treino (#37 C) no player: as etapas na barra (Ver, Montar, Jogar e Contar), o Zappy com o
 * que falta, o botão que segue e as frases do Contar.
 */
mock.module('server-only', () => ({}))
const { ActivityPlayer } = await import(
  '@sistemazero/member-shell/components/activity-library/activity-player'
)
const { createActivityPlayerApi } = await import(
  '@sistemazero/member-shell/components/activity-library/activity-player-api'
)

const originalFetch = globalThis.fetch
afterEach(() => {
  cleanup()
  globalThis.fetch = originalFetch
})

type Call = { url: string; method: string; body: unknown }
function fakeFetch(handler: (call: Call) => Response) {
  const calls: Call[] = []
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const call = {
      url: String(input),
      method: init?.method ?? 'GET',
      body: init?.body ? JSON.parse(String(init.body)) : null,
    }
    calls.push(call)
    return handler(call)
  }) as unknown as typeof fetch
  return calls
}

const PROJECT_TEXT = JSON.stringify({ blocksState: { blocks: { blocks: [] } } })
const Workspace = () => <p>estúdio</p>
const PlayStage = ({ title }: { title: string }) => <p>jogo {title}</p>
const EXPLORE = '99999999-aaaa-4999-8999-999999999999'
const STATEMENTS = ['Mudei a regra e o jogo mudou.', 'Tive uma ideia nova.']

/** A atividade do fixture com "Ver o exemplo" antes do Construir e frases no Contar. */
function trainingView() {
  const base = playerView()
  const [build, play, close] = base.content.steps
  if (!build || !play || !close) throw new Error('fixture sem as três etapas')
  return {
    ...base,
    content: {
      ...base.content,
      levels: { from: 2, to: 2 },
      steps: [
        { ...build, id: EXPLORE, title: 'Ver o exemplo', workspace: { kind: 'reflection' } },
        build,
        play,
        { ...close, workspace: { kind: 'reflection', statements: STATEMENTS } },
      ],
    },
    steps: [{ stepId: EXPLORE, stage: 'explore', latestRevision: 0, done: true }, ...base.steps],
  } as typeof base
}

function renderPlayer(faixa = naTela.faixa) {
  return render(
    <ActivityPlayer
      atividade={{ ...naTela, faixa }}
      initial={trainingView()}
      api={createActivityPlayerApi('/api/bibliotecas')}
      workspace={Workspace as never}
      playStage={PlayStage}
    />,
  )
}

describe('player do Jogo de Treino', () => {
  test('as etapas na barra, com o que já foi feito; o Zappy diz o que falta em cada uma', () => {
    fakeFetch(({ url }) =>
      url.includes('/projetos/')
        ? Response.json({ revision: 1, project: {}, text: PROJECT_TEXT })
        : Response.json(playerView()),
    )
    const { container } = renderPlayer()
    const nomes = () =>
      [
        ...screen
          .getByRole('navigation', { name: 'Etapas da atividade' })
          .querySelectorAll('button'),
      ].map((button) => button.getAttribute('aria-label'))
    const fala = () => container.querySelector('[data-activity-guidance]')?.textContent
    expect(nomes()).toEqual([
      '1. Ver: Ver o exemplo, feita',
      '2. Montar: Construir a regra, feita',
      '3. Jogar: Jogar o que criou',
      '4. Contar: Contar o que mudou',
    ])
    // Começa na primeira etapa por fazer.
    expect(screen.queryByText('Etapa 3 de 4') !== null).toBe(true)
    expect(fala()).toBe('Jogue a versão mais recente do projeto.')
    fireEvent.click(screen.getByRole('button', { name: /^2\. Montar/ }))
    expect(fala()).toBe('Construir a regra')
    // Feita, o botão que segue leva à próxima por fazer.
    fireEvent.click(screen.getByRole('button', { name: 'Próxima etapa' }))
    expect(fala()).toBe('Jogue a versão mais recente do projeto.')
  })

  test('do Arquiteto em diante, montar e jogar são construir e testar', () => {
    fakeFetch(() => Response.json({ revision: 1, project: {}, text: PROJECT_TEXT }))
    const { container } = renderPlayer('arquiteto')
    expect(screen.queryByRole('button', { name: /^2\. Construir/ }) !== null).toBe(true)
    expect(screen.queryByRole('button', { name: /^3\. Testar/ }) !== null).toBe(true)
    expect(container.querySelector('[data-activity-guidance]')?.textContent).toBe(
      'Teste a versão mais recente do projeto.',
    )
  })

  test('Contar: as frases escolhidas e as palavras da criança vão num relato só', async () => {
    const calls = fakeFetch(({ url }) =>
      url.includes('/projetos/')
        ? Response.json({ revision: 1, project: {}, text: PROJECT_TEXT })
        : Response.json(
            playerView({
              missing: [{ kind: 'playtest', stepId: PLAYER_IDS.play, criterionId: null }],
            }),
          ),
    )
    renderPlayer()
    fireEvent.click(screen.getByRole('button', { name: /^4\. Contar/ }))
    const second = screen.getByRole('button', { name: STATEMENTS[1] })
    const first = screen.getByRole('button', { name: STATEMENTS[0] })
    fireEvent.click(second)
    fireEvent.click(first)
    fireEvent.click(second)
    fireEvent.click(second)
    expect(first.getAttribute('aria-pressed')).toBe('true')
    expect(second.getAttribute('aria-pressed')).toBe('true')
    fireEvent.change(screen.getByLabelText(/Ou conte com as suas palavras/), {
      target: { value: '  Fiz o personagem pular.  ' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Terminei de contar' }))
    await waitFor(() =>
      expect(calls.some((call) => call.url.endsWith('/participation-records'))).toBe(true),
    )
    expect(calls.find((call) => call.url.endsWith('/participation-records'))?.body).toMatchObject({
      stepId: PLAYER_IDS.close,
      criterionId: null,
      projectRevision: null,
      // A ordem é a da autoria, não a dos toques.
      statement: `${STATEMENTS[0]}\n${STATEMENTS[1]}\nFiz o personagem pular.`,
    })
    // Ainda falta jogar: a janela diz o que é e leva até lá.
    await screen.findByText('Falta só jogar uma vez')
    fireEvent.click(screen.getByRole('button', { name: 'Jogar' }))
    expect(screen.queryByText('Falta só jogar uma vez') === null).toBe(true)
    expect(screen.queryByText('Etapa 2 de 3') !== null).toBe(true)
  })
  test('concluir abre a festa; recomeçar pergunta antes; sair volta para onde a pessoa estava', async () => {
    const treino = trainingView()
    const pronta = {
      ...treino,
      missing: [],
      steps: treino.steps.map((step) => ({ ...step, done: true })),
    }
    const calls = fakeFetch(({ url }) =>
      url.includes('/projetos/')
        ? Response.json({ revision: 1, project: {}, text: PROJECT_TEXT })
        : url.endsWith('/complete')
          ? Response.json({
              ...pronta,
              attempt: {
                ...pronta.attempt,
                state: 'completed',
                completedAt: '2027-02-01T13:01:00Z',
                completionMode: 'independent',
              },
            })
          : Response.json(pronta),
    )
    const saiu = mock()
    render(
      <ActivityPlayer
        atividade={{ ...naTela, sair: saiu }}
        initial={pronta}
        api={createActivityPlayerApi('/api/bibliotecas')}
        workspace={Workspace as never}
        playStage={PlayStage}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: /^2\. Montar/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Recomeçar' }))
    expect(screen.queryByText('Quer começar tudo de novo?') !== null).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: 'Continuar o meu' }))
    expect(calls.some((call) => call.url.endsWith('/restart'))).toBe(false)
    fireEvent.click(screen.getByRole('button', { name: 'Concluir atividade' }))
    await screen.findByText('Você conseguiu!')
    // O texto já existe na montagem, mas só showModal() torna a ação acessível.
    fireEvent.click(await screen.findByRole('button', { name: 'Ver meu jogo' }))
    expect(screen.queryByText('Você conseguiu!') === null).toBe(true)
    expect(screen.queryByText('Etapa 3 de 4') !== null).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: 'Voltar para a trilha' }))
    await waitFor(() => expect(saiu.mock.calls.length).toBe(1))
  })
})
