import { afterEach, expect, test } from 'bun:test'
import { cleanup, render } from '@testing-library/react'
import { CreatorGalleryCard } from '../src/components/kids/creator-gallery-card'

afterEach(cleanup)
test('o rodapé do planejador abre Planos e o quadro livre conserva Ideias', () => {
  const plans = render(
    <CreatorGalleryCard
      id="pensa"
      title="Planos do Pensa"
      linkLabel="Abrir meus planos"
      href="/pensa?modo=planos"
    >
      <p>Meu plano</p>
    </CreatorGalleryCard>,
  )
  expect(plans.getByRole('link', { name: 'Abrir meus planos' }).getAttribute('href')).toBe(
    '/pensa?modo=planos',
  )
  cleanup()
  const ideas = render(
    <CreatorGalleryCard id="pensa" title="Ideias do Pensa" linkLabel="Abrir minhas ideias">
      <p>Minha ideia</p>
    </CreatorGalleryCard>,
  )
  expect(ideas.getByRole('link', { name: 'Abrir minhas ideias' }).getAttribute('href')).toBe(
    '/pensa',
  )
})
test('acervo em consulta não oferece entrada de edição sem permissão', () => {
  const view = render(
    <CreatorGalleryCard id="pinta" title="Desenhos" linkLabel="Abrir" editable={false}>
      <p>Meu desenho</p>
    </CreatorGalleryCard>,
  )
  expect(view.queryByRole('link')).toBeNull()
  expect(view.getByText('Meu desenho')).toBeTruthy()
})

test('na faixa, a galeria é um cartão fx com o ladrilho da ferramenta e o botão de abrir', () => {
  const view = render(
    <CreatorGalleryCard
      id="pinta"
      title="Desenhos do Pinta"
      linkLabel="Abrir galeria"
      visual="explorador"
    >
      <p>itens</p>
    </CreatorGalleryCard>,
  )
  const titulo = view.getByRole('heading', { name: 'Desenhos do Pinta' })
  expect(titulo.closest('.fx-carta') !== null).toBe(true)
  expect(view.getByRole('link', { name: /Abrir galeria/ }).className).toContain('fx-botao')
})
