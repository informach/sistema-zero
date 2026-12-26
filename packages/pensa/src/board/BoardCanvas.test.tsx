import { afterEach, expect, test } from 'bun:test'
import { AGE_BANDS, type AgeBand } from '@sistemazero/core/age-bands'
import { emptyPensaBoard, pensaBoardNode } from '@sistemazero/core/pensa'
import { cleanup, render } from '@testing-library/react'
import { BoardCanvas } from './BoardCanvas'
import { faiscaEmptyBoard, faiscaSlots, setFaiscaItem } from './faisca/model'
import { IdeiasEmLista } from './QuadroEmLista'

afterEach(cleanup)

test('a história da Faísca conserva figuras e ações quando a criança passa ao quadro livre', () => {
  let doc = faiscaEmptyBoard()
  const who = setFaiscaItem(doc, faiscaSlots(doc)!, 'quem', { figure: 'sapo' })
  doc = setFaiscaItem(who.doc, faiscaSlots(who.doc)!, 'primeiro', { action: 'pular' }).doc
  const saved = structuredClone(doc)
  const props = { document: doc, selection: null, filter: '', vazio: '', onSelect() {} }
  for (const faixa of AGE_BANDS.slice(1)) {
    const quadro = render(
      <BoardCanvas
        {...props}
        faixa={faixa}
        drawing={false}
        blocked={false}
        onMove={() => {}}
        onStroke={() => {}}
      />,
    )
    expect(quadro.container.querySelectorAll('img')).toHaveLength(2)
    expect(quadro.getByRole('button', { name: /sapo/i })).toBeTruthy()
    expect(quadro.container.textContent).not.toContain('figura:sapo')
    quadro.unmount()
    const lista = render(<IdeiasEmLista {...props} faixa={faixa} />)
    expect(lista.getByRole('button', { name: /sapo/i })).toBeTruthy()
    expect(lista.getByRole('button', { name: /pular/i })).toBeTruthy()
    lista.unmount()
    expect(doc).toEqual(saved)
  }
})

test('do Construtor em diante a dúvida, a possibilidade e a decisão dizem o que são', () => {
  const ideia = { ...pensaBoardNode('text'), text: 'A chave' }
  const duvida = { ...ideia, id: crypto.randomUUID(), role: 'question' as const, resolved: true }
  const no = (faixa: AgeBand) =>
    render(
      <BoardCanvas
        document={{ ...emptyPensaBoard(), nodes: [ideia, duvida] }}
        faixa={faixa}
        selection={null}
        drawing={false}
        blocked={false}
        filter=""
        vazio=""
        onSelect={() => {}}
        onMove={() => {}}
        onStroke={() => {}}
      />,
    )
  const nomes = (faixa: AgeBand) => {
    const quadro = no(faixa)
    const cartoes = [...quadro.container.querySelectorAll('[data-node-id]')]
    const legenda = quadro.queryByRole('list', { name: 'Tipos de registro' })
    const saida = [cartoes.map((c) => c.getAttribute('aria-label')), legenda !== null]
    quadro.unmount()
    return saida
  }
  expect(nomes('explorador')).toEqual([['A chave', 'A chave'], false])
  expect(nomes('construtor')).toEqual([['A chave', 'Dúvida: A chave'], false])
  // Só o Arquiteto tem a legenda, a etiqueta também na Ideia e a dúvida resolvida.
  expect(nomes('arquiteto')).toEqual([['Ideia: A chave', 'Dúvida resolvida: A chave'], true])
})
