import { expect, test } from 'bun:test'
import { renderToStaticMarkup } from 'react-dom/server'
import {
  LiveContentPlanNotice,
  LiveContentPlanParts,
} from '../src/components/live/live-content-plan-notice'

test('o aviso de plano desatualizado só aparece quando o members manda', () => {
  expect(renderToStaticMarkup(<LiveContentPlanNotice room={{}} />)).toBe('')
  expect(renderToStaticMarkup(<LiveContentPlanNotice room={{ contentPlanStale: false }} />)).toBe(
    '',
  )
  expect(
    renderToStaticMarkup(<LiveContentPlanNotice room={{ contentPlanStale: true }} />),
  ).toContain('publicada de novo depois do plano')
})

test('a família vê as partes do encontro, na ordem, com a finalidade', () => {
  const html = renderToStaticMarkup(
    <LiveContentPlanParts
      plan={{
        parts: [
          { sectionId: 'a', title: 'Abertura', purpose: 'required' },
          { sectionId: 'c', title: 'Desafio extra', purpose: 'enrichment' },
        ],
      }}
    />,
  )
  expect(html).toContain('2 partes neste encontro')
  expect(html.indexOf('Abertura')).toBeLessThan(html.indexOf('Desafio extra'))
  expect(html).toContain('Obrigatória')
  expect(html).toContain('Enriquecimento')
  expect(renderToStaticMarkup(<LiveContentPlanParts plan={{ parts: [] }} />)).toBe('')
})
