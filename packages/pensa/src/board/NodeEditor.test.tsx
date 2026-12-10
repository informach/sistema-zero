import { afterEach, expect, test } from 'bun:test'
import { emptyPensaBoard, type PensaBoardNode, pensaBoardNode } from '@sistemazero/core/pensa'
import { cleanup, fireEvent, render } from '@testing-library/react'
import { NodeEditor } from './NodeEditor'

afterEach(cleanup)
test('confirmação do quadro não apaga texto ainda não aplicado', () => {
  const node = pensaBoardNode('text'),
    doc = { ...emptyPensaBoard(), nodes: [node] },
    drafts: boolean[] = [],
    patches: Partial<PensaBoardNode>[] = []
  const props = {
    node,
    document: doc,
    expanded: false,
    blocked: false,
    onDraftChange: (value: boolean) => drafts.push(value),
    onApply: (patch: Partial<PensaBoardNode>) => patches.push(patch),
    onMove: () => {},
    onRemove: () => {},
    onDuplicate: () => {},
    onConnect: () => {},
    onDisconnect: () => {},
  }
  const view = render(<NodeEditor {...props} />)
  fireEvent.change(view.getByLabelText('O que você está pensando?'), {
    target: { value: 'Minha floresta' },
  })
  view.rerender(
    <NodeEditor {...props} blocked node={structuredClone(node)} document={structuredClone(doc)} />,
  )
  expect((view.getByLabelText('O que você está pensando?') as HTMLTextAreaElement).disabled).toBe(
    false,
  )
  view.rerender(
    <NodeEditor {...props} node={structuredClone(node)} document={structuredClone(doc)} />,
  )
  expect((view.getByLabelText('O que você está pensando?') as HTMLTextAreaElement).value).toBe(
    'Minha floresta',
  )
  expect(drafts.at(-1)).toBe(true)
  for (const label of ['Duplicar', 'Remover']) {
    const button = [...view.container.querySelectorAll('button')].find(
      (item) => item.textContent === label,
    )
    expect(button?.disabled).toBe(true)
  }
  fireEvent.click(view.getByRole('button', { name: 'Aplicar' }))
  expect(patches[0]?.text).toBe('Minha floresta')
})
