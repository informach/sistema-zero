import { describe, expect, test } from 'bun:test'
import type { StudioRemixRequirement } from '@sistemazero/member-shell/lib/studio-tier'
import { type RemixTier, remixLockMessage, remixLockOf } from '../src/lib/remix-lock'

const tier: RemixTier = {
  pro: false,
  javascript: true,
  allowedExtensions: ['jogo-2d'],
  python: [],
  codeBandName: 'Arquiteto',
}
const req = (over: Partial<StudioRemixRequirement>): StudioRemixRequirement => ({
  pro: false,
  extensions: ['jogo-2d'],
  programmingLanguage: 'javascript',
  ...over,
})

describe('o cadeado do "Fazer a minha versão"', () => {
  test('o que cabe nas ferramentas dela não tem cadeado', () => {
    expect(remixLockOf(tier, req({}))).toBeNull()
  })

  test('o jogo feito com código: a faixa em que o código chega', () => {
    const lock = remixLockOf(tier, req({ pro: true }))
    expect(lock).toEqual({ bandName: 'Arquiteto' })
    expect(remixLockMessage(lock ?? { bandName: null })).toBe(
      'Esse jogo usa código, que chega na faixa Arquiteto. Você pode jogar e se inspirar nele à vontade!',
    )
  })

  test('falta bloco das trilhas (não o código): sem faixa prometida', () => {
    const lock = remixLockOf(tier, req({ extensions: ['jogo-3d'] }))
    expect(lock).toEqual({ bandName: null })
    expect(remixLockMessage({ bandName: null })).not.toContain('faixa')
  })
})

describe('a faixa do código só quando é o que falta', () => {
  test('com o código e também um bloco que falta, sem faixa prometida', () => {
    expect(remixLockOf(tier, req({ pro: true, extensions: ['jogo-3d'] }))).toEqual({
      bandName: null,
    })
  })
})
