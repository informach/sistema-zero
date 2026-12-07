import { describe, expect, test } from 'bun:test'
import { AGE_BAND_DEFINITIONS } from '@sistemazero/core/age-bands'
import type { LearnerToolsView } from '@sistemazero/core/creator-tools'
import { nextBandToolsLine } from '../src/lib/next-band-tools'

const name = (band: keyof typeof AGE_BAND_DEFINITIONS) => AGE_BAND_DEFINITIONS[band].defaultName
const all = () => true
const tools = (upcoming: LearnerToolsView['upcoming']): LearnerToolsView => ({
  band: 'explorador',
  capabilities: ['studio', 'pinta', 'molda', 'pensa'],
  upcoming,
  catalog: 'earned',
})

describe('o aviso da próxima faixa no Criar', () => {
  test('a frase da prancha: o Zappy primeiro, depois na ordem do catálogo', () => {
    expect(
      nextBandToolsLine(
        tools([
          { band: 'construtor', adds: ['molda-intermediate', 'pinta-complete', 'ai'] },
          { band: 'inventor', adds: ['bridge'] },
        ]),
        name,
        all,
      ),
    ).toBe(
      'Na faixa Construtor chegam mais coisas: o Zappy para ajudar no Estúdio e no Pensa, o Pinta completo e o Molda intermediário.',
    )
  })

  test('só o que a família tem: sem o Molda, o Molda intermediário não entra', () => {
    expect(
      nextBandToolsLine(
        tools([{ band: 'construtor', adds: ['molda-intermediate', 'pinta-complete'] }]),
        name,
        (product) => product !== 'molda',
      ),
    ).toBe('Na faixa Construtor chegam mais coisas: o Pinta completo.')
    expect(
      nextBandToolsLine(
        tools([{ band: 'construtor', adds: ['molda-intermediate'] }]),
        name,
        () => false,
      ),
    ).toBeNull()
  })

  test('sem faixa à frente, sem nada novo ou sem as ferramentas, sem aviso', () => {
    expect(nextBandToolsLine(tools([]), name, all)).toBeNull()
    expect(nextBandToolsLine(tools([{ band: 'construtor', adds: [] }]), name, all)).toBeNull()
    expect(nextBandToolsLine(null, name, all)).toBeNull()
  })
})
