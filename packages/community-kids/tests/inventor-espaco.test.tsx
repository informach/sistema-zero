import { afterEach, expect, test } from 'bun:test'
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react'
import { ComoPrefiroAjuda, MeuDiario } from '../src/components/kids/inventor/inventor-espaco'
import { chaveDoDiario } from '../src/lib/diario-de-testes'

afterEach(() => {
  cleanup()
  window.localStorage.clear()
})

const entrada = (id: string, estado: 'aberta' | 'confirmada' | 'ainda-nao', caso: string) => ({
  id,
  quando: '2026-12-11T10:00:00Z',
  onde: 'Aula',
  caso,
  esperava: '',
  hipotese: 'h',
  rotulo: 'suponho',
  mudanca: '',
  resultado: '',
  estado,
})

test('o diário do Meu espaço: os números e as últimas investigações com o estado', async () => {
  window.localStorage.setItem(
    chaveDoDiario('v') as string,
    JSON.stringify([
      entrada('a', 'confirmada', 'Drone 2 atravessa a parede'),
      entrada('b', 'ainda-nao', 'Placar conta duas vezes'),
      entrada('c', 'aberta', 'Robô pula alto demais'),
    ]),
  )
  const view = render(<MeuDiario viewerId="v" />)
  await waitFor(() => expect(view.getByText('2 testes · 1 confirmada')).toBeTruthy())
  expect(view.getByText('Drone 2 atravessa a parede')).toBeTruthy()
  expect(view.getByText('Ainda não')).toBeTruthy()
  expect(view.getByText('Em aberto')).toBeTruthy()
})

test('o diário vazio explica o que vai aparecer', async () => {
  const view = render(<MeuDiario viewerId="v" />)
  await waitFor(() =>
    expect(view.getByText(/Suas investigações das aulas aparecem aqui/)).toBeTruthy(),
  )
})

test('como prefiro receber ajuda grava cada escolha nas preferências da plataforma', async () => {
  const calls: string[] = []
  const original = globalThis.fetch
  globalThis.fetch = (async (_url: string, init?: RequestInit) => {
    calls.push(String(init?.body ?? ''))
    return new Response('{}', { status: 200 })
  }) as typeof fetch
  try {
    const view = render(<ComoPrefiroAjuda viewerId="v" inicial={{ helpPrivate: true }} />)
    const privada = view.getByRole('switch', { name: /Ajuda só por mensagem/ }) as HTMLInputElement
    expect(privada.checked).toBe(true)
    fireEvent.click(view.getByRole('switch', { name: /Primeiro um exemplo/ }))
    await waitFor(() => expect(calls.length).toBe(1))
    expect(JSON.parse(calls[0] ?? 'null')).toEqual({
      platform: { version: 1, helpExampleFirst: true },
    })
  } finally {
    globalThis.fetch = original
  }
})
