import { expect, test } from 'bun:test'
import { renderToStaticMarkup } from 'react-dom/server'
import { PedagogicalGuideReference } from '../src/components/admin/pedagogical-guide-reference'

test('a consulta conserva contexto e estados do guia sem controles de edição', () => {
  const html = renderToStaticMarkup(<PedagogicalGuideReference band="faisca" query="computacao" />)
  expect(html).toContain('Computação')
  expect(html).toContain('Com autonomia nesta situação')
  expect(html).toContain('Como consultar o guia')
  expect(html).toContain('Como registrar a aprendizagem')
  expect(html).toContain('06/12/2026')
  expect(html).not.toContain('<textarea')
  expect(html).not.toContain('<script')
})

test('busca sem resultado continua mostrando as condições da observação', () => {
  const html = renderToStaticMarkup(
    <PedagogicalGuideReference band="realizador" query="zzzinexistente" />,
  )
  expect(html).toContain('Nenhuma seção desta faixa corresponde')
  expect(html).toContain('Com pista durante a tarefa')
})
