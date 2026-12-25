import { describe, expect, test } from 'bun:test'
import { cenaReadyArt } from '../src/cena-art'
import { CENA_ICONS } from '../src/cena-art/icons'
import { projectObjectiveSymbols } from '../src/learning/objective-symbols'
import {
  lessonObjectiveView,
  projectObjectiveView,
  type SectionObjectiveRule,
} from '../src/learning/section-progression'

const GATO = 'pronta:gato'
const ESTRELA = 'pronta:estrela'
const LAMPADA = 'pronta:lampada'

describe('o objetivo contado em figuras', () => {
  const casos: [string, SectionObjectiveRule, string[]][] = [
    [
      'O gato pula quando você toca nele',
      { type: 'cenaVivaResult', tap: { who: GATO, steps: [{ does: 'jump', who: GATO }] } },
      [GATO, 'toque', 'pular'],
    ],
    [
      'O gato chegou à estrela e ganhou',
      {
        type: 'cenaVivaResult',
        start: [{ does: 'meet', who: GATO, near: ESTRELA }, { does: 'star' }],
      },
      [GATO, 'encostar', ESTRELA, 'acrescentarEstrelas'],
    ],
    [
      'O gato anda e pula, três vezes',
      {
        type: 'cenaVivaResult',
        start: [1, 2, 3].flatMap(() => [
          { does: 'walk' as const, who: GATO },
          { does: 'jump' as const, who: GATO },
        ]),
      },
      [GATO, 'repetir', 'pegadas', 'pular'],
    ],
    [
      'O gato pula quando a luz acende',
      {
        type: 'cenaVivaResult',
        tap: { who: LAMPADA, steps: [{ does: 'light-on' }, { does: 'jump', who: GATO }] },
      },
      [LAMPADA, 'toque', 'luzAcesa', GATO, 'pular'],
    ],
    [
      'O pulo está dentro do Repetir',
      { type: 'usesBlock', blockType: 'sz_cv_pular', withinBlock: 'sz_cv_repetir' },
      ['repetir', 'pular'],
    ],
    [
      'O pássaro some',
      { type: 'usesBlock', blockType: 'sz_cv_mostrar', fields: { MODO: 'sumir' } },
      ['sumir'],
    ],
  ]
  test.each(casos)('%s', (_frase, rule, figuras) => {
    expect(projectObjectiveSymbols(rule)).toEqual(figuras as never)
  })

  test('toda figura existe na arte da Cena Viva', () => {
    for (const [, rule] of casos)
      for (const figura of projectObjectiveSymbols(rule))
        expect(Boolean(figura in CENA_ICONS || cenaReadyArt(figura))).toBe(true)
  })

  test('a seta e a quantidade de casas não saem do servidor', () => {
    const rule: SectionObjectiveRule = {
      type: 'usesBlock',
      blockType: 'sz_cv_andar',
      fields: { SETA: 'cima', CASAS: 3 },
    }
    expect(JSON.stringify(lessonObjectiveView({ id: 'a', label: 'O foguete sobe', rule }))).toBe(
      '{"id":"a","label":"O foguete sobe","kind":"block","symbols":["pegadas"]}',
    )
  })

  test('sem a escolha na regra, a figura não inventa uma', () => {
    expect(projectObjectiveSymbols({ type: 'usesBlock', blockType: 'sz_cv_mostrar' })).toEqual([])
  })

  test('fora da Cena Viva não há figura, e o Arquipélago nunca recebe o campo', () => {
    expect(
      lessonObjectiveView({ id: 'a', label: 'Use um laço', rule: { type: 'usesLoop' } }),
    ).toEqual({ id: 'a', label: 'Use um laço', kind: 'idea' })
    expect(
      projectObjectiveView({
        id: 'a',
        label: 'Pule',
        rule: { type: 'usesBlock', blockType: 'sz_cv_pular' },
      }),
    ).toEqual({ id: 'a', label: 'Pule', kind: 'block' })
  })
})
