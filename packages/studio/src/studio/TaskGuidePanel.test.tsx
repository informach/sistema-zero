import { afterEach, expect, mock, test } from 'bun:test'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { act } from 'react'
import { createEmptyProject } from '#core'
import { missionSessionFixture } from '../../../ui/tests/mission-fixture'
import { useProjectStore } from '../state/projectStore'
import { useUIStore } from '../state/uiStore'
import { TaskGuidePanel } from './TaskGuidePanel'
import { withSaveBeforeTaskActions } from './taskSessionSave'

afterEach(() => {
  cleanup()
  useProjectStore.setState({ project: null, isDirty: false })
  useUIStore.setState({ maisOpcoes: false })
})
test('preparação instala a extensão por escolha explícita e repetir não duplica', async () => {
  const session = missionSessionFixture()
  session.mission = {
    ...session.mission,
    kind: 'setup',
    destination: 'studio',
    setup: {
      type: 'extensions',
      authoring: 'blocks',
      runtimeExtensionId: 'game-2d',
      requiredAuxiliaryExtensionIds: [],
      recommendation: 'Recomendo Jogo 2D para este jogo.',
    },
  }
  useProjectStore.setState({ project: createEmptyProject('jogo', 'Jogo'), isDirty: false })
  render(<TaskGuidePanel session={session} />)
  expect(useProjectStore.getState().project?.installedExtensions).toHaveLength(0)
  fireEvent.click(screen.getByRole('button', { name: 'Instalar ferramentas recomendadas' }))
  await screen.findByText('Já está preparada.')
  expect(useProjectStore.getState().project?.installedExtensions.map((item) => item.id)).toEqual([
    'game-2d',
  ])
  expect(screen.getByRole('button', { name: 'Já preparei' })).toBeTruthy()
  expect(screen.queryByRole('button', { name: 'Instalar ferramentas recomendadas' })).toBeNull()
})
test('falha no flush impede a confirmação e conserva a frase da gravação', async () => {
  const session = missionSessionFixture()
  const complete = mock(async () => {})
  session.onComplete = complete
  const wrapped = withSaveBeforeTaskActions(session, async () => {
    throw new Error('storage')
  })
  render(<TaskGuidePanel session={wrapped} />)
  fireEvent.click(screen.getByRole('button', { name: 'Conferi e está pronto' }))
  await waitFor(() =>
    expect(screen.getByRole('alert').textContent).toContain('guardar seu jogo neste aparelho'),
  )
  expect(complete).not.toHaveBeenCalled()
})
test('uma missão concluída permite reabrir sem trocar o resultado esperado', async () => {
  const session = missionSessionFixture()
  session.progress.status = 'completed'
  session.onReopen = mock(async () => {})
  render(<TaskGuidePanel session={session} />)
  fireEvent.click(screen.getByRole('button', { name: 'Quero mexer de novo' }))
  await waitFor(() => expect(session.onReopen).toHaveBeenCalledTimes(1))
  expect(screen.getByText('Você reconhece a nave.')).toBeTruthy()
  expect(screen.queryByText(/Passo 1 de|Próximo passo/)).toBeNull()
})
test('fechar vira a linha do pé, e "Ver a missão" a abre de novo, com o foco junto', () => {
  const onCollapsedChange = mock()
  const session = {
    ...missionSessionFixture(),
    order: { index: 4, total: 9 },
    onCollapsedChange,
  }
  const { rerender } = render(<TaskGuidePanel session={session} />)
  expect(screen.getByText(/Missão 4 de 9 · Bosque/)).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Fechar' }))
  expect(onCollapsedChange).toHaveBeenLastCalledWith(true)

  rerender(<TaskGuidePanel session={{ ...session, collapsed: true }} />)
  const abrir = screen.getByRole('button', { name: 'Ver a missão' })
  expect(document.activeElement === abrir).toBe(true)
  expect(screen.queryByRole('button', { name: 'Conferi e está pronto' }) === null).toBe(true)
  fireEvent.click(abrir)
  expect(onCollapsedChange).toHaveBeenLastCalledWith(false)

  rerender(<TaskGuidePanel session={session} />)
  const painel = screen.getByRole('complementary', { name: 'Missão do plano' })
  expect(painel.contains(document.activeElement)).toBe(true)
})
test('"Mais opções" ocupa o lugar da missão, sem mudar a escolha da criança', () => {
  const onCollapsedChange = mock()
  render(<TaskGuidePanel session={{ ...missionSessionFixture(), onCollapsedChange }} />)
  act(() => useUIStore.setState({ maisOpcoes: true }))
  expect(onCollapsedChange).not.toHaveBeenCalled()
  fireEvent.click(screen.getByRole('button', { name: 'Ver a missão' }))
  expect(useUIStore.getState().maisOpcoes).toBe(false)
  expect(screen.getByRole('button', { name: 'Conferi e está pronto' })).toBeTruthy()
})
test('concluir leva o foco ao recado de missão pronta, mesmo que o host responda depois', async () => {
  let finish: () => void = () => {}
  const session = {
    ...missionSessionFixture(),
    nextMission: { title: 'Faça a nave voar', destination: 'studio' as const },
    onComplete: () =>
      new Promise<void>((resolve) => {
        finish = resolve
      }),
  }
  const { rerender } = render(<TaskGuidePanel session={session} />)
  const conferir = screen.getByRole('button', { name: 'Conferi e está pronto' })
  conferir.focus()
  fireEvent.click(conferir)
  finish()
  await waitFor(() => expect(conferir.getAttribute('aria-busy')).toBe('false'))
  // O host aplica a resposta do servidor só agora: o botão sai e o foco não cai no corpo.
  rerender(
    <TaskGuidePanel
      session={{ ...session, progress: { ...session.progress, status: 'completed' } }}
    />,
  )
  const pronto = screen.getByText(/Missão pronta\. A próxima é Faça a nave voar, no Estúdio\./)
  await waitFor(() => expect(document.activeElement === pronto.closest('p')).toBe(true))
})
