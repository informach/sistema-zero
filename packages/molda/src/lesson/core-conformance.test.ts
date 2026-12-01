/**
 * O core copia os modelos prontos e as faixas de ferramenta do Molda para validar o bloco de aula
 * sem importar este pacote (o core não depende de pacote nenhum). O teste mora AQUI e lê o core
 * por caminho relativo, porque só este lado consegue importar os dois.
 */
import { expect, test } from 'bun:test'
import {
  MOLDA_LESSON_TOOL_TIERS as CORE_TIERS,
  MOLDA_LESSON_MAX_TRIANGLES,
  MOLDA_LESSON_TEMPLATE_IDS,
} from '../../../core/src/learning/molda-block'
import { MOLDA_LESSON_TOOL_TIERS, MOLDA_MAX_TRIANGLES, MOLDA_TEMPLATE_IDS } from './sceneDocument'

test('o bloco de Molda do core usa os mesmos modelos prontos, faixas e teto do Molda', () => {
  expect([...MOLDA_LESSON_TEMPLATE_IDS]).toEqual([...MOLDA_TEMPLATE_IDS])
  expect([...CORE_TIERS]).toEqual([...MOLDA_LESSON_TOOL_TIERS])
  expect(MOLDA_LESSON_MAX_TRIANGLES).toBe(MOLDA_MAX_TRIANGLES)
})
