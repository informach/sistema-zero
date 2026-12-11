import { afterEach, expect, mock, test } from 'bun:test'
import { cleanup, render } from '@testing-library/react'
import { faiscaTabletBar } from '../src/components/kids/faisca/faisca-nav'
import { PlatformSupports } from '../src/components/kids/platform-supports'
import { homeModel } from '../src/lib/home-model'
import { emptyHome, homeCourse, homeCreation } from './fixtures/home-data'

const navigation = await import('next/navigation')
mock.module('next/navigation', () => ({ ...navigation, useRouter: () => ({ refresh() {} }) }))
const { FaiscaHome } = await import('../src/components/kids/home/faisca-home')
afterEach(cleanup)

function renderHome(sources = emptyHome()) {
  const model = homeModel(sources)
  return render(
    <PlatformSupports viewerId="viewer" band="faisca" readOnly={false}>
      <FaiscaHome
        greetName="Lia"
        pintaAvailable
        model={model}
        creations={sources.creations.flatMap((read) => read.items)}
      />
    </PlatformSupports>,
  )
}

test('primeira vez: o Zappy se apresenta e o Começar leva à primeira proposta', () => {
  const view = renderHome()
  expect(view.getByRole('heading', { level: 1, name: 'Oi, Lia!' })).toBeTruthy()
  expect(view.getByText('Eu sou o Zappy! Vamos fazer o gato andar?')).toBeTruthy()
  expect(view.getByRole('link', { name: 'Começar' }).getAttribute('href')).toBe('/pinta')
  expect(view.getByRole('link', { name: 'Quero desenhar' }).getAttribute('href')).toBe('/pinta')
  expect(view.getByText('Um adulto fica com você.')).toBeTruthy()
})

test('retomar: o Continuar abre o trabalho e as criações aparecem com a ferramenta', () => {
  const view = renderHome({
    ...emptyHome(),
    creations: [{ items: [homeCreation], complete: true }],
  })
  expect(view.getByRole('link', { name: 'Continuar' }).getAttribute('href')).toBe(homeCreation.href)
  expect(view.getByRole('heading', { name: 'Suas criações' })).toBeTruthy()
  const blocos = view.getByRole('navigation', { name: 'Escolha o que fazer' })
  expect(blocos.querySelectorAll('a')).toHaveLength(3)
})

test('curso: as estrelas mostram a parte de 3 das aulas concluídas', () => {
  const view = renderHome({ ...emptyHome(), courses: [homeCourse(1, 'aula-2')] })
  expect(view.getByRole('img', { name: '1 de 3 estrelas acesas' })).toBeTruthy()
})

test('o tablet em pé usa a barra de baixo só nas páginas da Faísca', () => {
  expect(faiscaTabletBar('faisca', '/')).toBe(true)
  expect(faiscaTabletBar('faisca', '/trilhas')).toBe(true)
  expect(faiscaTabletBar('explorador', '/')).toBe(false)
  expect(faiscaTabletBar(null, '/')).toBe(false)
  expect(faiscaTabletBar('faisca', '/cursos/oi-gato/aulas/a1')).toBe(false)
  expect(faiscaTabletBar('faisca', '/estudio')).toBe(false)
  expect(faiscaTabletBar('faisca', '/quarto')).toBe(false)
})
