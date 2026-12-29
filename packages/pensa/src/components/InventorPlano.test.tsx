import { afterEach, expect, test } from 'bun:test'
import { fireEvent, render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import { dependenciasDasEtapas } from '../core/planView'
import { type PensaUi, PensaUiProvider } from './context'
import { chaveDoPlano, InventorPlano, lerNotasDoPlano } from './InventorPlano'
import { PROJECT_ID, projectFixture } from './pensa.fixture'

function comUi(children: ReactNode, readOnly = false) {
  return <PensaUiProvider value={{ readOnly } as PensaUi}>{children}</PensaUiProvider>
}

afterEach(() => window.localStorage.clear())

test('a etapa depende da outra quando uma missão dela depende de uma missão da outra', () => {
  const plan = projectFixture().revision!.plan
  const deps = dependenciasDasEtapas(plan)
  const [preparar, conferir] = [...plan.stages].sort((a, b) => a.position - b.position)
  expect(deps.get(preparar!.id)).toEqual([])
  expect(deps.get(conferir!.id)).toEqual(['Preparar o jogo'])
})

test('Inventor: etapas com "depende de", estimativa revista e o que aprender guardados no aparelho', () => {
  const view = projectFixture()
  const revision = view.revision!
  const ui = render(
    comUi(
      <InventorPlano
        projectId={PROJECT_ID}
        plan={revision.plan}
        progress={view.progress}
        availability={view.availability}
        ideas={[{ id: 'i1', text: 'Um placar de vidas', origin: 'zappy' }]}
      />,
    ),
  )
  try {
    expect(screen.getByText('depende de: Preparar o jogo')).toBeTruthy()
    expect(screen.getByText('ideia do Zappy')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Estimei mais: Preparar o jogo' }))
    fireEvent.click(screen.getByRole('button', { name: 'Revisei mais: Preparar o jogo' }))
    expect(lerNotasDoPlano(PROJECT_ID).estimativas).toEqual({
      [[...revision.plan.stages].sort((a, b) => a.position - b.position)[0]!.id]: {
        estimei: 1,
        revisei: 2,
      },
    })
    fireEvent.change(screen.getByRole('textbox', { name: 'O que você precisa aprender' }), {
      target: { value: 'Mensagens entre partes' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Anotar' }))
    expect(lerNotasDoPlano(PROJECT_ID).aprender).toEqual(['Mensagens entre partes'])
  } finally {
    ui.unmount()
  }
})

test('notas fora do formato viram vazio e a leitura só não grava', () => {
  window.localStorage.setItem(chaveDoPlano(PROJECT_ID), '{"estimativas":{"x":{"estimei":99}}}')
  expect(lerNotasDoPlano(PROJECT_ID).estimativas).toEqual({
    x: { estimei: undefined, revisei: undefined },
  })
  const view = projectFixture()
  const ui = render(
    comUi(
      <InventorPlano
        projectId={PROJECT_ID}
        plan={view.revision!.plan}
        progress={view.progress}
        availability={view.availability}
        ideas={[]}
      />,
      true,
    ),
  )
  try {
    expect(screen.queryByRole('button', { name: /Estimei mais/ }) === null).toBe(true)
  } finally {
    ui.unmount()
  }
})
