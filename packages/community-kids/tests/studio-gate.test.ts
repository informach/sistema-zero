import { describe, expect, test } from 'bun:test'
import { studioGate } from '../src/server/studio-gate'
import { kidsTools, staffTools } from './learner-tools-fixtures'

const ok = (blocks: string[]) => ({ status: 200, body: { blocks } })

describe('a porta do Estúdio livre: os blocos dos cursos decidem', () => {
  test('com blocos conquistados abre, e a paleta é exatamente a lista', () => {
    const gate = studioGate(kidsTools(['studio']), ok(['sz_g2d_setup_stage', 'sz_g2d_on_key']))
    if (gate.kind !== 'open') throw new Error(`esperava aberto, veio ${gate.kind}`)
    expect(gate.tier.allowBlocks).toEqual(['sz_g2d_setup_stage', 'sz_g2d_on_key'])
    expect(gate.tier.allowedExtensions).toEqual(['game-2d'])
  })

  test('⭐ sem curso concluído não há reserva: o recado de concluir um curso', () => {
    // Nenhuma faixa abre o Estúdio livre sem bloco conquistado (desde 02/10/2026 sem reserva).
    for (const tools of [kidsTools(['studio']), kidsTools(['studio', 'pro'], 'arquiteto')]) {
      expect(studioGate(tools, ok([]))).toEqual({
        kind: 'locked',
        reason: 'no-blocks',
      })
    }
  })

  test('lista só com ids que o catálogo não conhece não é paleta', () => {
    // Currículo antigo com blocos que saíram do catálogo: abrir daria uma caixa vazia.
    expect(studioGate(kidsTools(['studio']), ok(['sz_bloco_que_nao_existe'])).kind).toBe('locked')
  })

  test('faixa sem o Estúdio livre continua trancada mesmo com blocos', () => {
    expect(studioGate(kidsTools([]), ok(['sz_g2d_setup_stage']))).toEqual({
      kind: 'locked',
      reason: 'band',
    })
  })

  test('sem o Estúdio na faixa, o recado da faixa mesmo quando a lista não chegou', () => {
    // A lista não a ajudaria: "tente de novo" seria uma promessa falsa.
    expect(studioGate(kidsTools([]), null)).toEqual({
      kind: 'locked',
      reason: 'band',
    })
  })

  test('a lista que não chegou é "tente de novo", nunca "sem blocos"', () => {
    expect(studioGate(kidsTools(['studio', 'pro']), null).kind).toBe('unavailable')
    expect(studioGate(kidsTools(['studio', 'pro']), { status: 502, body: null }).kind).toBe(
      'unavailable',
    )
    expect(studioGate(kidsTools(['studio', 'pro']), { status: 200, body: null }).kind).toBe(
      'unavailable',
    )
  })

  test('a equipe abre com tudo, mesmo sem curso e mesmo sem a lista', () => {
    for (const unlocks of [ok([]), null]) {
      const gate = studioGate(staffTools, unlocks)
      if (gate.kind !== 'open') throw new Error(`esperava aberto, veio ${gate.kind}`)
      expect(gate.tier.allowBlocks).toBeUndefined()
      expect(gate.tier.pro).toBe(true)
    }
  })
})

test('sem as ferramentas (leitura falhou) é indisponível, nunca uma trava de faixa', () => {
  expect(studioGate(null, ok(['sz_g2d_setup_stage']))).toEqual({ kind: 'unavailable' })
})

test('a capacidade decide, não a faixa: uma política editada abre ou fecha', () => {
  expect(studioGate(kidsTools(['studio']), ok(['sz_g2d_setup_stage'])).kind).toBe('open')
  expect(studioGate(kidsTools([]), ok(['sz_g2d_setup_stage']))).toEqual({
    kind: 'locked',
    reason: 'band',
  })
})
