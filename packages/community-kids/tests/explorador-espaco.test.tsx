import { describe, expect, test } from 'bun:test'
import { screen } from '@testing-library/react'
import { Agenda } from '../src/components/kids/explorador/espaco/oficinas'
import { renderNoExplorador } from './support/no-explorador'

const nada = () => {}

describe('oficinas do Explorador', () => {
  const encontro = (state: string) =>
    ({
      id: state,
      title: 'Um jogo de pular',
      when: 'Hoje, às 16h',
      day: 'Hoje',
      teacher: 'Helena',
      state,
      recordingPublished: false,
      href: '/oficinas/aulas/a',
    }) as never
  const abrir = (state: string) =>
    renderNoExplorador(
      <Agenda
        agenda={
          {
            meetings: [encontro(state)],
            error: null,
            hasMore: false,
            loadingMore: false,
            reload: nada,
            loadMore: nada,
          } as never
        }
      />,
    )
  test('"Entrar na sala" só existe com a sala aberta', () => {
    const { unmount } = abrir('upcoming')
    expect(screen.queryByText('Entrar na sala') === null).toBe(true)
    unmount()
    abrir('live')
    expect(screen.getByText('Entrar na sala')).toBeDefined()
  })
})
