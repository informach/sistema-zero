import { expect, test } from 'bun:test'
import { resolve } from 'node:path'
import { ACTIVITY_LAB_CATALOG } from '@sistemazero/core/activity-labs'
import { createActivityLabInteraction } from '@sistemazero/core/activity-labs/editorial'
import type { LabToolProps, ToolFamilyId } from '@sistemazero/core/activity-labs/types'
import { createElement, type ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { AlgebraTool } from '../src/components/activity-library/labs/algebra/components'
import { ElementaryTool } from '../src/components/activity-library/labs/elementary/components'
import { CountingTool } from '../src/components/activity-library/labs/elementary/counting-component'
import { insertAnswerSymbol, MathAnswer } from '../src/components/activity-library/labs/math-answer'
import { ReasoningTool } from '../src/components/activity-library/labs/reasoning/components'
import { LogicTool } from '../src/components/activity-library/labs/reasoning/logic-component'

function renderer(family: ToolFamilyId): (props: LabToolProps) => ReactNode {
  if (['L08', 'L09', 'L10', 'L11', 'L18'].includes(family)) return AlgebraTool
  if (['L12', 'L13', 'L14', 'L15', 'L16', 'L17'].includes(family)) return ReasoningTool
  return ElementaryTool
}

test('todos os 379 modos oferecem uma representação em ambos os casos, inclusive com resultados ocultos', () => {
  let count = 0
  for (const family of ACTIVITY_LAB_CATALOG) {
    for (const mode of family.modes) {
      const grade = mode.grades[0]
      if (grade === undefined) throw new Error('Modo sem ano de referência.')
      const definition = createActivityLabInteraction({
        family: family.family,
        mode: mode.id,
        grade,
        variant: 0,
      })
      for (const entry of [definition.config, definition.config.transfer]) {
        for (const hideResults of [false, true]) {
          const html = renderToStaticMarkup(
            createElement(renderer(family.family), {
              launch: entry.launch,
              state: entry.initialState,
              onChange: () => {},
              disabled: true,
              hideResults,
            }),
          )
          expect(html.length, `${family.family}.${mode.id}`).toBeGreaterThan(150)
          expect(html).not.toMatch(/(?:[=>"]NaN|="Infinity|="-Infinity)/)
          expect(html).not.toContain('type="submit"')
          expect(html).not.toContain('dangerouslySetInnerHTML')
          count++
        }
      }
    }
  }
  expect(count).toBe(1_516)
}, 15_000)

test('montagem com resultados ocultos mantém os dados e controles sem devolver a solução ou rubrica', () => {
  const counting = createActivityLabInteraction({
    family: 'L01',
    mode: 'agrupar-e-contar',
    grade: 2,
    variant: 0,
  })
  const html = renderToStaticMarkup(
    createElement(CountingTool, {
      launch: counting.config.launch,
      state: counting.config.initialState,
      onChange: () => {},
      hideResults: true,
    }),
  )
  expect(html).toContain('Primeira coleção: 17 fichas')
  expect(html).toContain('Aumentar Fichas em cada grupo')
  expect(html).not.toContain('4 grupos de 4 + 1 soltas')
  expect(html).not.toContain('role="status"')
  const proof = createActivityLabInteraction({
    family: 'L15',
    mode: 'inducao-somas-desigualdades',
    // No 12º ano vale a prova própria do Visionário, conferida abaixo.
    grade: 11,
    variant: 1,
  })
  const proofHtml = renderToStaticMarkup(
    createElement(LogicTool, {
      launch: proof.config.launch,
      state: proof.config.initialState,
      onChange: () => {},
      hideResults: true,
    }),
  )
  expect(proofHtml).toContain('Para todo inteiro n')
  expect(proofHtml).not.toContain('Usar a hipótese somente para n')
  expect(proofHtml).not.toContain('Comparar 2n + 2 com n + 2 usando o domínio')
  expect(proofHtml).not.toContain('Acrescentar:')
  const doVisionario = createActivityLabInteraction({
    family: 'L15',
    mode: 'inducao-somas-desigualdades',
    grade: 12,
    variant: 1,
  })
  const htmlDoVisionario = renderToStaticMarkup(
    createElement(LogicTool, {
      launch: doVisionario.config.launch,
      state: doVisionario.config.initialState,
      onChange: () => {},
      hideResults: true,
    }),
  )
  expect(htmlDoVisionario).toContain('2ⁿ ≥ n + 1 para todo n a partir de 1.')
  for (const ponto of doVisionario.solution.rubric) expect(htmlDoVisionario).not.toContain(ponto)
})

test('símbolos matemáticos mantêm seleção e cursor sem executar expressões', () => {
  expect(insertAnswerSymbol('9+4', 2, 3, 'root')).toEqual({ value: '9+sqrt(4)', cursor: 8 })
  expect(insertAnswerSymbol('1+2', 0, 3, 'parentheses')).toEqual({ value: '(1+2)', cursor: 4 })
  expect(insertAnswerSymbol('12', 1, 1, 'fraction')).toEqual({ value: '1/2', cursor: 2 })
  const html = renderToStaticMarkup(
    createElement(MathAnswer, {
      id: 'test-answer',
      value: '',
      keys: ['fraction', 'root'],
      onChange: () => {},
      hintId: 'test-hint',
      className: 'input',
    }),
  )
  expect(html).toContain('aria-describedby="test-hint"')
  expect(html).toContain('aria-label="Inserir barra de fração"')
  expect(html).toContain('aria-label="Inserir raiz quadrada"')
  expect(html).toContain('type="button"')
})

test('bundle do player carrega famílias sob demanda e não inclui motor privado ou rubricas editoriais', async () => {
  const child = Bun.spawn(
    [
      process.execPath,
      '--no-env-file',
      resolve(import.meta.dirname, 'fixtures/activity-public-bundle.ts'),
      'labs',
    ],
    { cwd: resolve(import.meta.dirname, '..'), stdout: 'pipe', stderr: 'pipe', windowsHide: true },
  )
  const timer = setTimeout(() => child.kill(), 12_000)
  try {
    const [code, out, err] = await Promise.all([
      child.exited,
      new Response(child.stdout).text(),
      new Response(child.stderr).text(),
    ])
    expect(code, out + err).toBe(0)
    expect(out).toContain('activity-bundle-labs: ok')
  } finally {
    clearTimeout(timer)
    if (child.exitCode === null) child.kill()
  }
}, 15_000)
