import { afterEach, expect, mock, test } from 'bun:test'
import type { SectionProgressView } from '@sistemazero/core/learning'
import { cleanup, fireEvent, render } from '@testing-library/react'
import { useState } from 'react'
import {
  estrelasDestaAula,
  FaiscaAulaConcluida,
  FaiscaRespostaFaixa,
  partesFeitas,
} from '../src/components/kids/faisca/faisca-aula'

afterEach(cleanup)

const secao = (
  status: 'locked' | 'available' | 'completed',
): SectionProgressView['sections'][number] => ({
  id: status,
  title: status,
  status,
  pending: [],
  pendingItems: [],
})
const progress: SectionProgressView = {
  revision: 'r',
  completed: 1,
  total: 2,
  percent: 50,
  sections: [secao('completed'), secao('available')],
}

test('as estrelas da aula seguem os fatos confirmados', () => {
  expect(estrelasDestaAula({ progress, resposta: null, concluida: false })).toBe(1)
  expect(
    estrelasDestaAula({ progress, resposta: { passed: true, objectives: [] }, concluida: false }),
  ).toBe(2)
  expect(estrelasDestaAula({ progress, resposta: null, concluida: true })).toBe(3)
})

test('o progresso conta as partes feitas e a de agora pela metade', () => {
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
      continuationAction={<button type="button">Continuar</button>}
    />,
  )
  expect(ok.getByRole('status').textContent).toContain('Isso! O gato chegou na estrela')
  expect(ok.getByRole('button', { name: 'Continuar' })).toBeTruthy()
  cleanup()
  const falta = render(
    <FaiscaRespostaFaixa
      resposta={{ passed: false, objectives: [objetivo(false)] }}
      onFechar={fechar}
      continuationAction={null}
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

test('a resposta usa a ação recebida do player sem procurar outro botão na página', () => {
  const continuar = mock(() => {})
  const view = render(
    <FaiscaRespostaFaixa
      resposta={{ passed: true, objectives: [] }}
      onFechar={() => {}}
      continuationAction={
        <button type="button" onClick={continuar}>
          Continuar
        </button>
      }
    />,
  )
  fireEvent.click(view.getByRole('button', { name: 'Continuar' }))
  expect(continuar).toHaveBeenCalledTimes(1)
})

test('a celebração mantém foco no diálogo, fecha com Escape e devolve ao gatilho', () => {
  function Fixture() {
    const [open, setOpen] = useState(false)
    return (
      <>
        <button type="button" onClick={() => setOpen(true)}>
          Comemorar
        </button>
        {open ? (
          <FaiscaAulaConcluida
            feitos={[]}
            proximaHref={null}
            cursoHref="/curso"
            onFechar={() => setOpen(false)}
          />
        ) : null}
      </>
    )
  }
  const view = render(<Fixture />)
  const trigger = view.getByRole('button', { name: 'Comemorar' })
  trigger.focus()
  fireEvent.click(trigger)
  const dialog = view.getByRole('dialog', { name: 'Você conseguiu!' })
  expect(document.activeElement === dialog).toBe(true)
  const continueLink = view.getByRole('link', { name: 'Continuar' })
  continueLink.focus()
  fireEvent.keyDown(continueLink, { key: 'Tab' })
  expect(dialog.contains(document.activeElement)).toBe(true)
  fireEvent.keyDown(dialog, { key: 'Escape' })
  expect(view.queryByRole('dialog') === null).toBe(true)
  expect(document.activeElement === trigger).toBe(true)
})
