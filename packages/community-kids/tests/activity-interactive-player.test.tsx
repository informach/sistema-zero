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
import { naTela } from './fixtures/atividade-na-tela'

const originalFetch = globalThis.fetch
afterEach(() => {
  cleanup()
  globalThis.fetch = originalFetch
})
const unused = () => <p>O projeto não deve abrir</p>
const mount = (initial: ActivityPlayerView) =>
  render(
    <ActivityPlayer
      atividade={naTela}
      initial={initial}
      api={createActivityPlayerApi('/api/bibliotecas')}
      workspace={unused}
      playStage={unused}
    />,
  )
const concluir = () => screen.queryByRole('button', { name: 'Concluir atividade' }) !== null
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
  test('peças só vão ao servidor depois de uma mudança real na montagem', () => {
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
    const falta = () => screen.queryByText('Mexa nas peças para conferir.') !== null
    fireEvent.click(screen.getByRole('button', { name: 'Conferir' }))
    expect(falta()).toBe(true)
    fireEvent.click(
      screen.getByRole('button', { name: definition.config.challenge.pecas[0]!.nome }),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Direita' }))
    expect(falta()).toBe(false)
    // De volta ao começo, ainda não há o que conferir.
    fireEvent.click(screen.getByRole('button', { name: 'Esquerda' }))
    fireEvent.click(screen.getByRole('button', { name: 'Conferir' }))
    expect(falta()).toBe(true)
    expect(commandBodies).toHaveLength(0)
  })

  test('salvar retém a resposta; conferir usa o servidor; edição posterior impede concluir com resultado antigo', async () => {
    const initial = interactionPlayerView()
    fakeServer(initial)
    mount(initial)
    expect(screen.queryByText('O projeto não deve abrir') === null).toBe(true)
    expect(screen.queryByText('Ver as instruções') === null).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: 'Subir: Planejar' }))
    fireEvent.click(screen.getByRole('button', { name: 'Salvar resposta' }))
    await screen.findByText('Resposta guardada. Você pode continuar depois.')
    expect(commandBodies[0]?.state).toEqual({
      kind: 'ordering',
      order: ['planejar', 'testar', 'criar'],
    })
    expect(commandBodies[0]?.action).toBe('save')
    // Guardada não é conferida: quem segue é o Conferir.
    expect(concluir()).toBe(false)
    fireEvent.click(screen.getByRole('button', { name: 'Conferir' }))
    await screen.findByText('A sequência funciona.')
    expect(concluir()).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: 'Descer: Planejar' }))
    expect(screen.queryByText('A sequência funciona.') === null).toBe(true)
    expect(screen.queryByText('Você mudou a resposta. Confira de novo.') !== null).toBe(true)
    expect(concluir()).toBe(false)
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
    await waitFor(() =>
      expect(document.querySelector('[data-resposta="quase"]') !== null).toBe(true),
    )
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
    fireEvent.click(screen.getByRole('button', { name: 'Dica' }))
    const checkbox = screen.getByRole('checkbox', { name: /^Recebi uma dica sobre a resposta/ })
    expect(checkbox).toHaveProperty('checked', true)
    expect(checkbox).toHaveProperty('disabled', true)
    fireEvent.click(screen.getByRole('button', { name: 'Conferir' }))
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
    fireEvent.click(screen.getByRole('button', { name: 'Conferir' }))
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
    const dica = screen.getByRole('region', { name: 'Dica' }).querySelector('li')?.textContent
    expect(dica?.length).toBeGreaterThan(8)
    fireEvent.click(screen.getByRole('button', { name: 'Conferir' }))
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
    fireEvent.click(screen.getByRole('button', { name: 'Dica' }))
    fireEvent.click(screen.getByRole('button', { name: 'Conferir' }))
    await screen.findByRole('button', { name: 'Seguir de lá' })
    expect(screen.getByRole('button', { name: 'Conferir' })).toHaveProperty('disabled', true)
    expect(screen.getByRole('button', { name: 'Descer: Planejar' })).toHaveProperty(
      'disabled',
      true,
    )
    expect(commandBodies).toHaveLength(1)
    fireEvent.click(screen.getByRole('button', { name: 'Seguir de lá' }))
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Conferir' })).toHaveProperty('disabled', false),
    )
    expect(
      screen.getByRole('checkbox', { name: /^Recebi uma dica sobre a resposta/ }),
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
    await screen.findByRole('button', { name: 'Seguir de lá' })
    fireEvent.click(screen.getByRole('button', { name: 'Seguir de lá' }))
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: 'Seguir de lá' }) === null).toBe(true),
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
    fireEvent.click(screen.getByRole('button', { name: 'Dica' }))
    fireEvent.click(screen.getByRole('button', { name: 'Conferir' }))
    await screen.findByRole('button', { name: 'Seguir de lá' })
    fireEvent.click(screen.getByRole('button', { name: 'Seguir de lá' }))
    const resume = await screen.findByRole('button', { name: 'Continuar' })
    expect(resume).toHaveProperty('disabled', false)
    fireEvent.click(resume)
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Conferir' })).toHaveProperty('disabled', false),
    )
    expect(
      screen.getByRole('checkbox', { name: /^Recebi uma dica sobre a resposta/ }),
    ).toHaveProperty('checked', true)
    expect(concluir()).toBe(false)
    expect(JSON.parse(commands[0]!)).toMatchObject({ expectedVersion: initial.attempt.version + 1 })
  })
})
