import { afterEach, expect, test } from 'bun:test'
import { AGE_BANDS } from '@sistemazero/core/age-bands'
import { creatorPedagogicalPresentation } from '@sistemazero/core/creator-tools'
import { CreatorPresentationProvider } from '@sistemazero/ui/creator-presentation'
import { cleanup, render } from '@testing-library/react'
import { BoardCanvas } from './BoardCanvas'
import { faiscaEmptyBoard, faiscaSlots, setFaiscaItem } from './faisca/model'

afterEach(cleanup)

test('a história da Faísca conserva figuras e ações quando a criança passa ao quadro livre', () => {
  let doc = faiscaEmptyBoard()
  const who = setFaiscaItem(doc, faiscaSlots(doc)!, 'quem', { figure: 'sapo' })
  doc = setFaiscaItem(who.doc, faiscaSlots(who.doc)!, 'primeiro', { action: 'pular' }).doc
  const saved = structuredClone(doc)
  for (const band of AGE_BANDS.slice(1)) {
    const canvas = (list: boolean) => (
      <CreatorPresentationProvider value={creatorPedagogicalPresentation('pensa', band)}>
        <BoardCanvas
          document={doc}
          selection={null}
          drawing={false}
          blocked={false}
          list={list}
          filter=""
          onSelect={() => {}}
          onMove={() => {}}
          onStroke={() => {}}
        />
      </CreatorPresentationProvider>
    )
    const view = render(canvas(false))
    expect(view.container.querySelectorAll('image')).toHaveLength(2)
    expect(view.getByRole('button', { name: /sapo/i })).toBeTruthy()
    expect(view.container.textContent).not.toContain('figura:sapo')
    view.rerender(canvas(true))
    expect(view.getByRole('button', { name: /sapo/i })).toBeTruthy()
    expect(view.getByRole('button', { name: /pular/i })).toBeTruthy()
    view.unmount()
    expect(doc).toEqual(saved)
  }
})
