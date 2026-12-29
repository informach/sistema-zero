import { describe, expect, test } from 'bun:test'
// Catálogo CANÔNICO dos degraus (core) por caminho RELATIVO de módulo puro — o admin
// NÃO depende do core no package.json e não deve passar a depender por causa de teste
// (mesmo precedente do badge-conformance do community-kids). A casa aceita a duplicação
// dos enums de degrau, TRAVADA por conformance.
import { JOURNEY_COURSE_TIERS } from '../../core/src/journey/catalog'
import { COURSE_TIER_OPTIONS } from '../src/lib/types'

// A Jornada do Criador saiu (12/2026) e o formulário do curso não escolhe mais posição: os casos
// das posições por degrau saíram com ela. O nível do curso continua sendo o par (nível, eixo) que
// o members valida, então o seletor segue o catálogo do core.
describe('conformance admin×core — o nível do curso segue os degraus do core', () => {
  test('COURSE_TIER_OPTIONS ≡ JOURNEY_COURSE_TIERS (conjunto E ORDEM)', () => {
    // A ordem do seletor de configuração é preservada (1ª opção = Primeiros Passos 2D).
    expect(COURSE_TIER_OPTIONS.map((o) => `${o.level}-${o.track}`)).toEqual([
      ...JOURNEY_COURSE_TIERS,
    ])
  })
})
