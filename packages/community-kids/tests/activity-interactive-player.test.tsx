import { afterEach, describe, expect, test } from 'bun:test'
import type {
  ActivityPlayerView,
  RecordActivityInteractionCommand,
} from '@sistemazero/core/activity-attempts'
import { toLearnerActivityInteraction } from '@sistemazero/core/activity-interactions'
import { createActivityPiecesInteraction } from '@sistemazero/core/activity-pieces/editorial'
import { ActivityPlayer } from '@sistemazero/member-shell/components/activity-library/activity-player'
import { createActivityPlayerApi } from '@sistemazero/member-shell/components/activity-library/activity-player-api'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { interactionPlayerView } from './fixtures/activity-interactive-view'

const originalFetch = globalThis.fetch
afterEach(() => {
  cleanup()
  globalThis.fetch = originalFetch
})
const unused = () => <p>O projeto não deve abrir</p>
const mount = (initial: ActivityPlayerView) =>
  render(
    <ActivityPlayer
      initial={initial}
      api={createActivityPlayerApi('/api/bibliotecas')}
      workspace={unused}
      playStage={unused}
    />,
  )
const commandBodies: RecordActivityInteractionCommand[] = []
function fakeServer(
  initial: ActivityPlayerView,
  options: { loseFirst?: boolean; conflict?: boolean } = {},
) {
  commandBodies.length = 0
  let view = initial
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    if (!String(input).endsWith('/interactions')) return Response.json(view)
    const body = JSON.parse(String(init?.body)) as RecordActivityInteractionCommand
    commandBodies.push(body)
    if (options.loseFirst && commandBodies.length === 1) throw new TypeError('offline')
    if (options.conflict)
      return Response.json(
        { error: { code: 'VERSION_CONFLICT', message: 'Versão mudou.' } },
        { status: 409 },
      )
    const passed = body.action === 'submit'
    view = {
      ...view,
      attempt: { ...view.attempt, version: view.attempt.version + 1 },
      interactions: [
        {
          stepId: body.stepId,
          state: body.state,
          withSupport: body.withSupport,
          ...(body.support ? { support: body.support } : {}),
          result: passed ? 'passed' : 'saved',
          feedback: passed ? 'A sequência funciona.' : '',
          summary: passed ? 'Sequência registrada' : '',
          recordedAt: '2026-12-08T12:00:00.000Z',
        },
      ],
      steps: view.steps.map((step) => ({ ...step, done: passed })),
      missing: passed ? [] : initial.missing,
    }
    return Response.json(view)
  }) as typeof fetch
}

describe('atividade interativa no player real', () => {
  test('peças só habilitam conferir depois de uma mudança real na montagem', () => {
    const base = interactionPlayerView()
    const definition = createActivityPiecesInteraction('katamino-5x3')
    const initial: ActivityPlayerView = {
      ...base,
      content: {
        ...base.content,
        steps: base.content.steps.map((step) => ({
          ...step,
          workspace: {
            kind: 'interactive',
            interaction: toLearnerActivityInteraction(definition),
          },
        })),
      },
    }
    fakeServer(initial)
    mount(initial)
    expect(screen.getByRole('button', { name: 'Conferir resposta' })).toHaveProperty(
      'disabled',
      true,
    )
    fireEvent.click(
      screen.getByRole('button', { name: definition.config.challenge.pecas[0]!.nome }),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Direita', exact: true }))
    expect(screen.getByRole('button', { name: 'Conferir resposta' })).toHaveProperty(
      'disabled',
      false,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Esquerda', exact: true }))
    expect(screen.getByRole('button', { name: 'Conferir resposta' })).toHaveProperty(
      'disabled',
      true,
    )
    expect(commandBodies).toHaveLength(0)
  })

  test('salvar retém a resposta; conferir usa o servidor; edição posterior impede concluir com resultado antigo', async () => {
    const initial = interactionPlayerView()
    fakeServer(initial)
    mount(initial)
    expect(screen.queryByText('O projeto não deve abrir')).toBeNull()
    expect(screen.queryByText('Ver as instruções desta etapa')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Subir: Planejar' }))
    fireEvent.click(screen.getByRole('button', { name: 'Salvar resposta' }))
    await screen.findByText('Resposta guardada. Você pode continuar depois.')
    expect(commandBodies[0]?.state).toEqual({
      kind: 'ordering',
      order: ['planejar', 'testar', 'criar'],
    })
    expect(commandBodies[0]?.action).toBe('save')
    expect(screen.getByRole('button', { name: 'Concluir atividade' })).toHaveProperty(
      'disabled',
      true,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Conferir resposta' }))
    await screen.findByText('A sequência funciona.')
    expect(screen.getByRole('button', { name: 'Concluir atividade' })).toHaveProperty(
      'disabled',
      false,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Descer: Planejar' }))
    expect(screen.queryByText('A sequência funciona.')).toBeNull()
    expect(screen.getByRole('button', { name: /1\. Resolver:/ }).textContent).not.toContain(
      '(feito)',
    )
    expect(screen.getByRole('button', { name: 'Concluir atividade' })).toHaveProperty(
      'disabled',
      true,
    )
    expect(Object.keys(commandBodies[1]!)).toEqual([
      'expectedVersion',
      'stepId',
      'action',
      'state',
      'withSupport',
      'support',
      'operationId',
    ])
  })

  test('resposta perdida: preserva controles e repete a mesma operação sem duplicar', async () => {
    const initial = interactionPlayerView()
    fakeServer(initial, { loseFirst: true })
    mount(initial)
    fireEvent.click(screen.getByRole('button', { name: 'Subir: Planejar' }))
    fireEvent.click(screen.getByRole('button', { name: 'Salvar resposta' }))
    await screen.findByRole('alert')
    fireEvent.click(screen.getByRole('button', { name: 'Salvar resposta' }))
    await screen.findByText('Resposta guardada. Você pode continuar depois.')
    expect(commandBodies).toHaveLength(2)
    expect(commandBodies[1]).toEqual(commandBodies[0])
  })

  test('pista pedagógica registra apoio; ler e mover os controles não contam como pista', async () => {
    const initial = interactionPlayerView()
    fakeServer(initial)
    mount(initial)
    fireEvent.click(screen.getByRole('button', { name: 'Salvar resposta' }))
    await screen.findByText('Resposta guardada. Você pode continuar depois.')
    expect(commandBodies[0]?.withSupport).toBe(false)
    fireEvent.click(screen.getByRole('button', { name: 'Ver uma pista' }))
    const checkbox = screen.getByRole('checkbox', { name: 'Recebi uma pista sobre a resposta' })
    expect(checkbox).toHaveProperty('checked', true)
    expect(checkbox).toHaveProperty('disabled', true)
    fireEvent.click(screen.getByRole('button', { name: 'Conferir resposta' }))
    await screen.findByText('A sequência funciona.')
    expect(commandBodies[1]?.withSupport).toBe(true)
    expect(commandBodies[1]?.support).toEqual({ access: false, solutionHint: true, openedHints: 1 })
  })

  test('ajuda para ler e usar botões fica registrada sem virar pista de solução', async () => {
    const initial = interactionPlayerView()
    fakeServer(initial)
    mount(initial)
    fireEvent.click(
      screen.getByRole('checkbox', { name: 'Recebi ajuda para ler ou usar os botões' }),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Conferir resposta' }))
    await screen.findByText('A sequência funciona.')
    expect(commandBodies[0]?.withSupport).toBe(false)
    expect(commandBodies[0]?.support).toEqual({ access: true, solutionHint: false, openedHints: 0 })
  })

  test('ao retomar conserva as pistas já abertas e não as transforma em uma primeira resposta autônoma', async () => {
    let initial = interactionPlayerView()
    initial = {
      ...initial,
      interactions: [
        {
          stepId: initial.content.steps[0]!.id,
          state: { kind: 'ordering', order: ['planejar', 'criar', 'testar'] },
          result: 'saved',
          feedback: '',
          summary: '',
          withSupport: true,
          support: { access: true, solutionHint: true, openedHints: 1 },
          recordedAt: '2026-12-08T12:00:00.000Z',
        },
      ],
    }
    fakeServer(initial)
    mount(initial)
    expect(
      screen.getByRole('checkbox', { name: 'Recebi ajuda para ler ou usar os botões' }),
    ).toHaveProperty('checked', true)
    expect(screen.getByText(/^Pista 1:/).textContent?.length).toBeGreaterThan(8)
    fireEvent.click(screen.getByRole('button', { name: 'Conferir resposta' }))
    await screen.findByText('A sequência funciona.')
    expect(commandBodies[0]?.support).toEqual({ access: true, solutionHint: true, openedHints: 1 })
  })

  test('retoma os passos guardados e bloqueia escrita quando outra tela mudou a tentativa', async () => {
    let initial = interactionPlayerView()
    initial = {
      ...initial,
      interactions: [
        {
          stepId: initial.content.steps[0]!.id,
          state: { kind: 'ordering', order: ['planejar', 'criar', 'testar'] },
          result: 'saved',
          feedback: 'Resposta guardada.',
          summary: 'Planejar, criar, testar',
          withSupport: false,
          recordedAt: '2026-12-08T12:00:00.000Z',
        },
      ],
    }
    fakeServer(initial, { conflict: true })
    mount(initial)
    expect(screen.getByRole('button', { name: 'Subir: Planejar' })).toHaveProperty('disabled', true)
    fireEvent.click(screen.getByRole('button', { name: 'Ver uma pista' }))
    fireEvent.click(screen.getByRole('button', { name: 'Conferir resposta' }))
    await waitFor(() =>
      expect(screen.getByRole('alert').textContent).toContain('mudou em outra tela'),
    )
    expect(screen.getByRole('button', { name: 'Conferir resposta' })).toHaveProperty(
      'disabled',
      true,
    )
    expect(screen.getByRole('button', { name: 'Descer: Planejar' })).toHaveProperty(
      'disabled',
      true,
    )
    expect(commandBodies).toHaveLength(1)
    fireEvent.click(screen.getByRole('button', { name: 'Carregar resposta guardada' }))
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Conferir resposta' })).toHaveProperty(
        'disabled',
        false,
      ),
    )
    expect(
      screen.getByRole('checkbox', { name: 'Recebi uma pista sobre a resposta' }),
    ).toHaveProperty('checked', true)
    expect(screen.getByRole('button', { name: 'Subir: Planejar' })).toHaveProperty('disabled', true)
    expect(screen.getByRole('button', { name: 'Descer: Planejar' })).toHaveProperty(
      'disabled',
      false,
    )
  })

  test('conflito ao concluir oferece recarga e usa a versão atualizada', async () => {
    const initial = interactionPlayerView({ missing: [] })
    const versions: number[] = []
    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      if (String(input).endsWith('/complete')) {
        const body = JSON.parse(String(init?.body)) as { expectedVersion: number }
        versions.push(body.expectedVersion)
        return Response.json(
          { error: { code: 'VERSION_CONFLICT', message: 'O andamento mudou.' } },
          { status: 409 },
        )
      }
      return Response.json({
        ...initial,
        attempt: { ...initial.attempt, version: initial.attempt.version + 1 },
      })
    }) as typeof fetch
    mount(initial)
    fireEvent.click(screen.getByRole('button', { name: 'Concluir atividade' }))
    await screen.findByRole('button', { name: 'Atualizar andamento' })
    fireEvent.click(screen.getByRole('button', { name: 'Atualizar andamento' }))
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: 'Atualizar andamento' }) === null).toBe(true),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Concluir atividade' }))
    await waitFor(() =>
      expect(versions).toEqual([initial.attempt.version, initial.attempt.version + 1]),
    )
  })

  test('recarregar após pista e pausa em outra aba permite retomar e mantém o apoio', async () => {
    const initial = interactionPlayerView()
    const commands: string[] = []
    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input)
      if (url.endsWith('/interactions'))
        return Response.json(
          { error: { code: 'VERSION_CONFLICT', message: 'Outra tela pausou a atividade.' } },
          { status: 409 },
        )
      const resumed = url.endsWith('/resume')
      if (resumed) commands.push(String(init?.body))
      return Response.json({
        ...initial,
        attempt: {
          ...initial.attempt,
          state: resumed ? 'in_progress' : 'paused',
          version: initial.attempt.version + (resumed ? 2 : 1),
        },
      })
    }) as typeof fetch
    mount(initial)
    fireEvent.click(screen.getByRole('button', { name: 'Ver uma pista' }))
    fireEvent.click(screen.getByRole('button', { name: 'Conferir resposta' }))
    await screen.findByRole('button', { name: 'Carregar resposta guardada' })
    fireEvent.click(screen.getByRole('button', { name: 'Carregar resposta guardada' }))
    const resume = await screen.findByRole('button', { name: 'Continuar' })
    expect(resume).toHaveProperty('disabled', false)
    fireEvent.click(resume)
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Conferir resposta' })).toHaveProperty(
        'disabled',
        false,
      ),
    )
    expect(
      screen.getByRole('checkbox', { name: 'Recebi uma pista sobre a resposta' }),
    ).toHaveProperty('checked', true)
    expect(screen.getByRole('button', { name: 'Concluir atividade' })).toHaveProperty(
      'disabled',
      true,
    )
    expect(JSON.parse(commands[0]!)).toMatchObject({ expectedVersion: initial.attempt.version + 1 })
  })
})
