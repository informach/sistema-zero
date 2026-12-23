import { afterEach, expect, test } from 'bun:test'
import type { ProjectCheckOutcome } from '@sistemazero/member-shell/components/lesson-player-context'
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react'
import { ConstrutorRespostaFaixa } from '../src/components/kids/construtor/construtor-aula'
import {
  InventorAprendi,
  InventorInvestigacao,
  investigacaoDaAula,
  resultadoDaVerificacao,
} from '../src/components/kids/inventor/inventor-aula'
import { chaveDoDiario, lerDiario } from '../src/lib/diario-de-testes'

afterEach(() => {
  cleanup()
  window.localStorage.clear()
})

const verificacao = (passed: boolean): ProjectCheckOutcome =>
  ({
    passed,
    objectives: [
      { label: 'O drone vira antes da parede', passed, optional: false },
      { label: 'O drone 1 continua virando', passed: true, optional: false },
      { label: 'Extra', passed: false, optional: true },
    ],
  }) as unknown as ProjectCheckOutcome

const props = {
  viewerId: 'v',
  lessonId: 'aula-3',
  lessonTitle: 'Uma mudança de cada vez',
  lessonHref: '/cursos/investigar/aulas/aula-3',
  parte: { id: 'p1', title: 'O drone 2' },
  voz: false,
}

test('o diário respeita a pontuação dos objetivos que já terminam em ponto ou pergunta', () => {
  for (const label of ['Recolha o regador.', 'A flor abriu?']) {
    const resultado = verificacao(false)
    const objectives = resultado.objectives.map((caso) => ({ ...caso, label }))
    expect(resultadoDaVerificacao({ ...resultado, objectives }).texto).toBe(
      `O jogo passou em 1 de 2 testes. Falta conferir “${label}”`,
    )
  }
})

test('o resultado da verificação vira texto do diário', () => {
  expect(resultadoDaVerificacao(verificacao(true))).toEqual({
    estado: 'confirmada',
    texto: 'Os 2 casos bateram.',
  })
  expect(resultadoDaVerificacao(verificacao(false))).toEqual({
    estado: 'ainda-nao',
    texto: 'O jogo passou em 1 de 2 testes. Falta conferir “O drone vira antes da parede.”',
  })
})

test('os quatro passos, a hipótese guardada e o registro no diário quando o teste chega', async () => {
  const view = render(<InventorInvestigacao {...props} verificacao={null} />)
  expect(view.getByRole('heading', { name: 'Uma mudança de cada vez' })).toBeTruthy()
  const agora = () => view.container.querySelector('[aria-current="step"]')?.textContent ?? ''
  expect(agora()).toContain('Reproduza o erro')
  fireEvent.change(view.getByLabelText('Qual caso falha?'), {
    target: { value: 'Drone 2 com velocidade 6' },
  })
  expect(agora()).toContain('Escreva sua hipótese')
  fireEvent.change(view.getByLabelText('Por que você acha que acontece?'), {
    target: { value: 'Com 6 ele pula a parede' },
  })
  fireEvent.click(view.getByRole('button', { name: 'Vou verificar' }))
  expect(view.getByRole('button', { name: 'Vou verificar' }).getAttribute('aria-pressed')).toBe(
    'true',
  )
  fireEvent.change(view.getByLabelText('O que você mudou?'), {
    target: { value: 'Confiro antes de andar' },
  })
  expect(agora()).toContain('Teste o mesmo caso')
  fireEvent.click(view.getByRole('button', { name: /Guardar a hipótese/ }))
  const chave = chaveDoDiario('v')
  const aberta = lerDiario(window.localStorage, chave)
  expect(aberta).toHaveLength(1)
  expect(aberta[0]).toMatchObject({ estado: 'aberta', rotulo: 'vou-verificar' })
  expect(aberta[0]?.id.startsWith('aula-3:p1:')).toBe(true)

  view.rerender(<InventorInvestigacao {...props} verificacao={verificacao(true)} />)
  await waitFor(() =>
    expect(view.getByRole('heading', { name: 'Registrado no seu diário' })).toBeTruthy(),
  )
  expect(view.getByText('Confirmada')).toBeTruthy()
  expect(view.getByText('Os 2 casos bateram.')).toBeTruthy()
  const diario = lerDiario(window.localStorage, chave)
  expect(diario).toHaveLength(1)
  expect(diario[0]).toMatchObject({ estado: 'confirmada', mudanca: 'Confiro antes de andar' })
  expect(investigacaoDaAula(diario, 'aula-3')).toEqual({ testes: 1, confirmadas: 1 })
  expect(investigacaoDaAula(diario, 'outra')).toEqual({ testes: 0, confirmadas: 0 })

  fireEvent.click(view.getByRole('button', { name: 'Investigar outro caso' }))
  expect(view.getByRole('heading', { name: 'Uma mudança de cada vez' })).toBeTruthy()
})

test('sem hipótese escrita a verificação não inventa entrada no diário', () => {
  const view = render(<InventorInvestigacao {...props} verificacao={null} />)
  view.rerender(<InventorInvestigacao {...props} verificacao={verificacao(false)} />)
  expect(lerDiario(window.localStorage, chaveDoDiario('v'))).toEqual([])
})

test('a faixa do Inventor só afirma o que a verificação do projeto comprovou', () => {
  const certa = render(
    <ConstrutorRespostaFaixa
      resposta={verificacao(true)}
      onFechar={() => {}}
      inventor
      continuationAction={<button type="button">Continuar</button>}
    />,
  )
  expect(certa.getByText('O projeto passou nos testes!')).toBeTruthy()
  expect(certa.queryByText(/hipótese se confirmou|está no seu diário/i)).toBeNull()
  cleanup()
  const errada = render(
    <ConstrutorRespostaFaixa
      resposta={verificacao(false)}
      onFechar={() => {}}
      inventor
      continuationAction={null}
    />,
  )
  expect(errada.getByText('Ainda não: 1 de 2 casos batem')).toBeTruthy()
  expect(errada.getByRole('button', { name: /Testar de novo/ })).toBeTruthy()
})

test('"Conte o que você aprendeu" em três partes vai para a conta, e o que estava no aparelho sobe', async () => {
  window.localStorage.setItem('sz:aprendi:v:aula-3:sei', 'Velocidade alta pula a checagem.')
  const enviados: { kind: string; text: string }[] = []
  const original = globalThis.fetch
  globalThis.fetch = (async (_url: RequestInfo | URL, init?: RequestInit) => {
    const corpo = JSON.parse(String(init?.body)) as { kind: string; text: string }
    enviados.push(corpo)
    return Response.json({
      note: {
        kind: corpo.kind,
        sectionId: null,
        text: corpo.text,
        spoken: false,
        updatedAt: '2026-12-11T12:00:00.000Z',
      },
    })
  }) as unknown as typeof fetch
  const guardados: string[] = []
  try {
    const view = render(
      <InventorAprendi
        viewerId="v"
        lessonId="aula-3"
        contexto="Aula"
        voz={false}
        textoDe={() => ''}
        aoGuardar={(nota) => guardados.push(nota.kind)}
      />,
    )
    // A subida: o "Sei" do aparelho foi para a conta e saiu do aparelho.
    await waitFor(() => expect(view.queryByLabelText('Sei') !== null).toBe(true))
    expect(enviados[0]).toMatchObject({
      kind: 'aprendi_sei',
      text: 'Velocidade alta pula a checagem.',
    })
    expect(window.localStorage.getItem('sz:aprendi:v:aula-3:sei')).toBe(null)
    expect(guardados).toEqual(['aprendi_sei'])
    fireEvent.change(view.getByLabelText('Suponho'), { target: { value: 'O laço repete rápido' } })
    fireEvent.click(view.getAllByRole('button', { name: 'Guardar' })[1] as HTMLElement)
    await waitFor(() => expect(enviados.length).toBe(2))
    expect(enviados[1]).toMatchObject({ kind: 'aprendi_suponho', text: 'O laço repete rápido' })
    expect(view.getByLabelText('Vou verificar')).toBeTruthy()
  } finally {
    globalThis.fetch = original
  }
})

test('com a hipótese guardada, o teste só vai para o diário depois de uma mudança no projeto', async () => {
  let marcas = 0
  const aoMarcarMudanca = () => {
    marcas++
  }
  const view = render(
    <InventorInvestigacao
      {...props}
      verificacao={null}
      mudou={false}
      aoMarcarMudanca={aoMarcarMudanca}
    />,
  )
  fireEvent.change(view.getByLabelText('Qual caso falha?'), { target: { value: 'Drone 2' } })
  fireEvent.change(view.getByLabelText('Por que você acha que acontece?'), {
    target: { value: 'Com 6 ele pula a parede' },
  })
  fireEvent.click(view.getByRole('button', { name: /Guardar a hipótese/ }))
  expect(marcas).toBe(1)
  expect(view.getByText(/o teste só vale depois de uma mudança/)).toBeTruthy()
  // O teste chega sem mudança: não registra e avisa.
  view.rerender(
    <InventorInvestigacao
      {...props}
      verificacao={verificacao(true)}
      mudou={false}
      aoMarcarMudanca={aoMarcarMudanca}
    />,
  )
  expect(view.getByRole('alert').textContent).toContain('Nada mudou desde a hipótese')
  expect(lerDiario(window.localStorage, chaveDoDiario('v'))[0]?.estado).toBe('aberta')
  // O projeto muda e o próximo teste registra.
  view.rerender(
    <InventorInvestigacao {...props} verificacao={null} mudou aoMarcarMudanca={aoMarcarMudanca} />,
  )
  expect(view.container.querySelector('[data-fx-teste-liberado]') !== null).toBe(true)
  view.rerender(
    <InventorInvestigacao
      {...props}
      verificacao={verificacao(false)}
      mudou
      aoMarcarMudanca={aoMarcarMudanca}
    />,
  )
  await waitFor(() =>
    expect(view.getByRole('heading', { name: 'Registrado no seu diário' })).toBeTruthy(),
  )
})
