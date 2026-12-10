import { afterEach, describe, expect, test } from 'bun:test'
import { SCHOOL_AI_CHAT_REASON_LABELS } from '@sistemazero/core/institutions'
import { cleanup, render } from '@testing-library/react'
import { KidsPensaAiOff } from '../src/components/kids/kids-pensa-ai-off'

/**
 * O Pensa com a conversa com o Zappy desligada (revisão da E6): a tela diz quem desligou. Os pais
 * (aba Limites) ou a regra do Zappy da escola, com a frase do core para o motivo da escola.
 */

afterEach(() => {
  cleanup()
})

describe('o Pensa com a conversa com o Zappy desligada', () => {
  test('pelos pais: o combinado da família', () => {
    render(<KidsPensaAiOff />)
    const text = document.body.textContent ?? ''
    expect(text).toContain('Combinado da família')
    expect(text).toContain('Seus responsáveis desligaram a conversa com o Zappy')
    expect(text.includes('escola')).toBe(false)
  })

  test('pela escola: a frase da regra da escola, sem pôr a culpa nos pais', () => {
    render(<KidsPensaAiOff schoolReason="faixa" />)
    const text = document.body.textContent ?? ''
    expect(text).toContain('Combinado da escola')
    expect(text).toContain(SCHOOL_AI_CHAT_REASON_LABELS.faixa)
    expect(text.includes('responsáveis')).toBe(false)
  })
})
