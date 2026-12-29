import { expect, it, mock } from 'bun:test'
import { fireEvent, render, screen } from '@testing-library/react'
import { fingirNavegacao } from './support/rota'

const refresh = mock(() => {})
await fingirNavegacao({ useRouter: () => ({ refresh }) })

const { ProfilesUnavailable } = await import('../src/components/kids/profiles-unavailable')

it('os perfis não vieram: dá para tentar de novo ou sair, e nunca oferece criar um perfil', () => {
  render(<ProfilesUnavailable />)

  expect(screen.getByRole('heading', { name: 'Não foi possível carregar os perfis' })).toBeTruthy()
  expect(screen.queryByText('Adicionar') === null).toBe(true)
  expect(screen.getByRole('button', { name: 'Sair' })).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }))
  expect(refresh).toHaveBeenCalledTimes(1)
})
