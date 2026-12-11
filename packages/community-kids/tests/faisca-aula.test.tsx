import { afterEach, expect, mock, test } from 'bun:test'
import { cleanup, fireEvent, render } from '@testing-library/react'
import {
  estrelasDestaAula,
  FaiscaAulaConcluida,
  FaiscaRespostaFaixa,
  partesFeitas,
} from '../src/components/kids/faisca/faisca-aula'

afterEach(cleanup)

const secao = (status: 'locked' | 'available' | 'completed') =>
  ({ id: status, status, pendingItems: [] }) as never

test('as estrelas da aula seguem os fatos confirmados', () => {
  const progress = { revision: 'r', sections: [secao('completed'), secao('available')] } as never
  expect(estrelasDestaAula({ progress, resposta: null, concluida: false })).toBe(1)
  expect(
    estrelasDestaAula({ progress, resposta: { passed: true, objectives: [] }, concluida: false }),
  ).toBe(2)
  expect(estrelasDestaAula({ progress, resposta: null, concluida: true })).toBe(3)
})

test('o progresso conta as partes feitas e a de agora pela metade', () => {
  const progress = { revision: 'r', sections: [secao('completed'), secao('available')] } as never
  expect(partesFeitas(progress, { index: 1, total: 2 })).toBe(75)
  expect(partesFeitas(undefined, { index: 0, total: 2 })).toBe(25)
})

test('a faixa diz Isso! com o objetivo cumprido e Quase! com a dica do que falta', () => {
  const objetivo = (passed: boolean) => ({
    label: 'O gato chegou na estrela',
    hint: 'Use a seta para a direita',
    optional: false,
    passed,
  })
  const fechar = mock(() => {})
  const ok = render(
    <FaiscaRespostaFaixa
      resposta={{ passed: true, objectives: [objetivo(true)] }}
      onFechar={fechar}
    />,
  )
  expect(ok.getByRole('status').textContent).toContain('Isso! O gato chegou na estrela')
  expect(ok.getByRole('button', { name: 'Continuar' })).toBeTruthy()
  cleanup()
  const falta = render(
    <FaiscaRespostaFaixa
      resposta={{ passed: false, objectives: [objetivo(false)] }}
      onFechar={fechar}
    />,
  )
  expect(falta.getByRole('status').textContent).toContain('Quase! Use a seta para a direita')
  fireEvent.click(falta.getByRole('button', { name: 'Tentar de novo' }))
  expect(fechar).toHaveBeenCalledTimes(1)
})

test('a festa do fim mostra o que a criança fez e leva à próxima aula', () => {
  const view = render(
    <FaiscaAulaConcluida
      feitos={['O gato chegou na estrela']}
      proximaHref="/cursos/c/aulas/2"
      cursoHref="/cursos/c"
      onFechar={() => {}}
    />,
  )
  expect(view.getByRole('dialog', { name: 'Você conseguiu!' })).toBeTruthy()
  expect(view.getByRole('img', { name: '3 de 3 estrelas acesas' })).toBeTruthy()
  expect(view.getByText('O gato chegou na estrela')).toBeTruthy()
  expect(view.getByRole('link', { name: 'Continuar' }).getAttribute('href')).toBe(
    '/cursos/c/aulas/2',
  )
})
