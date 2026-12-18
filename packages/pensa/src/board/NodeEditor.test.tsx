import { afterEach, expect, test } from 'bun:test'
import { emptyPensaBoard, type PensaBoardNode, pensaBoardNode } from '@sistemazero/core/pensa'
import { cleanup, fireEvent, render } from '@testing-library/react'
import { NodeEditor } from './NodeEditor'

afterEach(cleanup)
test('confirmação do quadro não apaga texto ainda não aplicado', () => {
  const node = { ...pensaBoardNode('text'), labels: ['decisão, etapa 1'] },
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
  expect(patches.at(-1)?.labels).toEqual(['decisão, etapa 1'])
  expect(patches[0]?.text).toBe('Minha floresta')
})

test('no Arquiteto a Dúvida pode ser marcada como resolvida; nas outras faixas não aparece', async () => {
  const { CreatorPresentationProvider } = await import('@sistemazero/ui/creator-presentation')
  const node: PensaBoardNode = { ...pensaBoardNode('text'), role: 'question', text: 'Sobe?' },
    doc = { ...emptyPensaBoard(), nodes: [node] },
    patches: Partial<PensaBoardNode>[] = []
  const editor = (
    <NodeEditor
      node={node}
      document={doc}
      expanded
      blocked={false}
      onDraftChange={() => {}}
      onApply={(patch) => patches.push(patch)}
      onMove={() => {}}
      onRemove={() => {}}
      onDuplicate={() => {}}
      onConnect={() => {}}
      onDisconnect={() => {}}
    />
  )
  const view = render(
    <CreatorPresentationProvider value={{ band: 'arquiteto' } as never}>
      {editor}
    </CreatorPresentationProvider>,
  )
  fireEvent.click(view.getByLabelText('Dúvida resolvida'))
  expect(patches.at(-1)).toEqual({ resolved: true })
  view.unmount()
  const outra = render(
    <CreatorPresentationProvider value={{ band: 'inventor' } as never}>
      {editor}
    </CreatorPresentationProvider>,
  )
  expect(outra.queryByLabelText('Dúvida resolvida') === null).toBe(true)
})
