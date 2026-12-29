import { describe, expect, test } from 'bun:test'
import { XP_VALUES } from '../../members/src/domain/gamification/gamification'
import { TRACK_REWARDS } from '../../members/src/domain/gamification/track-rewards'
import { XP_SOURCE_VALUES, xpSources } from '../src/lib/xp-sources'

/**
 * Os cartões "quanto vale cada coisa" do Ranking mostram números do SERVIDOR. O kids não
 * depende do members (package.json), mas `gamification.ts` e `track-rewards.ts` são módulos puros
 * (só o core e tipos), então os alcançamos pelo caminho, no molde do `badge-conformance`. Mudou o
 * valor lá e não aqui, a tela mente para a criança.
 */
describe('placar (kids): quanto vale cada coisa, conforme o members', () => {
  test('cada número da tela é o que o servidor credita', () => {
    expect(XP_SOURCE_VALUES).toEqual({
      aula: XP_VALUES.LESSON_COMPLETE,
      atividade: TRACK_REWARDS.ACTIVITY_COMPLETE.xp,
      publicar: XP_VALUES.STUDIO_PUBLISH_DAY,
      trilha: TRACK_REWARDS.TRACK_COMPLETE.xp,
      desafio: 2,
    })
  })

  test('aula e atividade valem o mesmo (o cartão fala das duas juntas)', () => {
    expect(XP_SOURCE_VALUES.aula).toBe(XP_SOURCE_VALUES.atividade)
  })

  test('o jogo publicado só vira caminho para quem abre o Estúdio livre', () => {
    // O Estúdio é vendido à parte: sem ele, o cartão levaria a uma porta trancada.
    expect(xpSources({ canPublish: false }).map((s) => s.id)).toEqual(['aula', 'trilha', 'desafio'])
    expect(xpSources({ canPublish: true }).map((s) => s.id)).toEqual([
      'aula',
      'publicar',
      'trilha',
      'desafio',
    ])
  })
})
