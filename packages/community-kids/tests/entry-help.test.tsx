import { afterEach, describe, expect, mock, test } from 'bun:test'
import { cleanup, render, screen } from '@testing-library/react'

mock.module('server-only', () => ({}))
const { default: EntryHelpPage } = await import('../src/app/(auth)/ajuda/entrar/page')
const originalEnv = process.env.COMMUNITY_URL
afterEach(() => {
  if (originalEnv === undefined) delete process.env.COMMUNITY_URL
  else process.env.COMMUNITY_URL = originalEnv
  cleanup()
})

describe('ajuda para entrar, antes do login', () => {
  test('cita só rótulos reais e o "Esquecer este aparelho"', () => {
    const { container } = render(<EntryHelpPage />)
    const text = container.textContent ?? ''
    expect(screen.getByRole('heading', { name: 'Precisa de ajuda para entrar?' })).toBeTruthy()
    // "Sou aluno. Como entro?" e "Entrar como aluno" não são botões de lugar nenhum.
    expect(text).not.toContain('Sou aluno. Como entro?')
    expect(text).not.toContain('Entrar como aluno')
    for (const linha of [
      'Não tenho o código',
      'Esqueci o número secreto',
      'Meu nome não aparece',
      'Nada abre',
    ])
      expect(text).toContain(linha)
    expect(text).toContain(
      'Use Esquecer este aparelho para retirar o acesso dela neste navegador. Nesse caso, ela vai precisar de outro código.',
    )
    expect(text).toContain(
      'A entrada das crianças mudou: o responsável prepara o acesso uma vez em cada computador.',
    )
    expect(text).not.toMatch(/\btoqu?e\b/i)
  })

  test('o responsável prepara o acesso no Sistema Zero Família', () => {
    // A área dos pais saiu do Kids (proposta Família #32, fase 1): a ajuda aponta o Família.
    process.env.COMMUNITY_URL = 'https://familia.example'
    const { container } = render(<EntryHelpPage />)
    const text = container.textContent ?? ''
    expect(screen.getByRole('link', { name: 'Sistema Zero Família' }).getAttribute('href')).toBe(
      'https://familia.example/login',
    )
    expect(screen.getByRole('link', { name: 'Esqueci minha senha' }).getAttribute('href')).toBe(
      'https://familia.example/esqueci-senha',
    )
    const order = [
      'Minha família',
      'Acesso nos aparelhos',
      'Autorizar aparelho',
      'Gerar código',
    ].map((label) => text.indexOf(label))
    expect(order.every((index) => index >= 0)).toBe(true)
    expect([...order].sort((a, b) => a - b)).toEqual(order)
    expect(text).not.toContain('Na Área dos pais')
    for (const label of ['Renovar prazo', 'Encerrar acesso', 'Trocar de perfil'])
      expect(text).toContain(label)
    // Dois irmãos no mesmo computador, e o acesso encerrado que só volta autorizando de novo.
    expect(text).toContain('André e Débora usam o computador de casa')
    expect(text).toContain('Um acesso encerrado não volta.')
  })

  test('sem o endereço do Família, o nome fica sem link e nada quebra', () => {
    delete process.env.COMMUNITY_URL
    const { container } = render(<EntryHelpPage />)
    expect(container.textContent).toContain('A área do responsável fica no Sistema Zero Família.')
    expect(screen.queryByRole('link', { name: 'Sistema Zero Família' }) === null).toBe(true)
  })

  test('cada pergunta e o link do pé têm alvo de toque de 44px', () => {
    const { container } = render(<EntryHelpPage />)
    const summaries = [...container.querySelectorAll('summary')]
    expect(summaries.length).toBeGreaterThan(3)
    for (const summary of summaries) expect(summary.className).toContain('min-h-11')
    const voltar = screen.getByRole('link', { name: 'Voltar' })
    expect(voltar.getAttribute('href')).toBe('/login/aluno')
    expect(voltar.className).toContain('fx-botao')
  })
})
