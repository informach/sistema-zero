import { afterEach, expect, mock, test } from 'bun:test'
import { LocalGamePlayer } from '@sistemazero/member-shell/components/creator/public-player'
import { LessonGameDialog } from '@sistemazero/member-shell/components/lesson-game-dialog'
import type { LessonGame } from '@sistemazero/member-shell/components/lesson-player-context'
import { useLessonGameOpen } from '@sistemazero/member-shell/lib/lesson-game-open'
import { registerLessonMedia } from '@sistemazero/member-shell/lib/lesson-media-focus'
import { cleanup, render, screen, waitFor } from '@testing-library/react'

afterEach(cleanup)

const jogo = {
  project: { id: 'p', name: 'Oi, Gato!', kind: 'classic', installedExtensions: [], ir: null },
} as unknown as LessonGame

test('o jogo da Cena Viva se joga no toque: na tela estreita não vem o controle por cima', async () => {
  const largura = window.innerWidth
  Object.assign(window, { innerWidth: 700 })
  try {
    const projeto = (extensoes: Array<{ id: string }>) =>
      ({ project: { ...jogo.project, installedExtensions: extensoes } }) as unknown as LessonGame
    const { rerender } = render(
      <LocalGamePlayer game={projeto([{ id: 'cena-viva' }])} onBack={() => {}} />,
    )
    // Só com o jogo pronto: antes disso a ausência dos botões não provaria nada.
    await waitFor(() =>
      expect(document.querySelector('iframe') !== null, 'o jogo abriu').toBe(true),
    )
    expect(screen.queryByRole('button', { name: /Para cima/ }) === null).toBe(true)
    // O jogo de teclado continua ganhando os botões.
    rerender(<LocalGamePlayer key="teclado" game={projeto([])} onBack={() => {}} />)
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: /Para cima/ }) !== null).toBe(true),
    )
  } finally {
    Object.assign(window, { innerWidth: largura })
  }
})

test('com o jogo da festa aberto só ele tem som: cala o editor de baixo e o vídeo', () => {
  const pausar = mock(() => {})
  const soltar = registerLessonMedia(Symbol('video'), pausar)
  const Editor = () => <p>{useLessonGameOpen() ? 'sem som' : 'com som'}</p>
  const tela = (aberto: boolean) => (
    <>
      <Editor />
      {aberto ? <LessonGameDialog game={jogo} onClose={() => {}} /> : null}
    </>
  )
  const { rerender } = render(tela(false))
  expect(screen.queryByText('com som') !== null).toBe(true)
  rerender(tela(true))
  expect(screen.queryByText('sem som') !== null).toBe(true)
  expect(pausar).toHaveBeenCalledTimes(1)
  rerender(tela(false))
  expect(screen.queryByText('com som') !== null).toBe(true)
  soltar()
})
