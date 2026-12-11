import { afterEach, expect, test } from 'bun:test'
import { cleanup, fireEvent, render } from '@testing-library/react'
import { ComoParticipar } from '../src/components/kids/inventor/como-participar'

afterEach(() => {
  cleanup()
  window.localStorage.clear()
})

test('o jeito de participar fica guardado no aparelho e volta marcado', () => {
  const view = render(<ComoParticipar viewerId="v" />)
  expect(view.getByText(/começa com a câmera e o microfone desligados/)).toBeTruthy()
  expect(view.getByText(/Pedir ajuda chama só quem está conduzindo/)).toBeTruthy()
  fireEvent.click(view.getByRole('button', { name: /Sem câmera/ }))
  expect(window.localStorage.getItem('sz:oficina:jeito:v')).toBe('sem-camera')
  cleanup()
  const de_novo = render(<ComoParticipar viewerId="v" />)
  expect(de_novo.getByRole('button', { name: /Sem câmera/ }).getAttribute('aria-pressed')).toBe(
    'true',
  )
})
