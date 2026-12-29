import { describe, expect, test } from 'bun:test'
import { ACTIVITY_STUDIO_LEVELS } from '@sistemazero/core/activity-library'
import { BLOCK_LEVELS } from './levels'

/** O core guarda uma CÓPIA dos degraus para a configuração do Estúdio da variante (Jogo de Treino). */
describe('degraus da paleta na variante de atividade', () => {
  test('a cópia do core é igual à escada do Estúdio', () => {
    expect([...ACTIVITY_STUDIO_LEVELS]).toEqual([...BLOCK_LEVELS])
  })
})
