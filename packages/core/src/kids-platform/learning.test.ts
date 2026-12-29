import { expect, test } from 'bun:test'
import { AGE_BANDS } from '../age-bands'
import { kidsLearningGuidance } from './learning'

test('orientação cresce por faixa sem remover apoio e fundamentos do Realizador', () => {
  expect(new Set(AGE_BANDS.map((band) => kidsLearningGuidance(band).title)).size).toBe(7)
  for (const band of AGE_BANDS) expect(kidsLearningGuidance(band).steps).toHaveLength(3)
  expect(kidsLearningGuidance('realizador').steps.join(' ')).toContain('fundamentos')
  expect(kidsLearningGuidance('realizador').steps.join(' ')).toContain('apoio')
  expect(kidsLearningGuidance(null).title).toBe('Escolha seu próximo passo')
})
