import { afterEach, expect, test } from 'bun:test'
import { cleanup, render } from '@testing-library/react'
import {
  ExploradorAulaConcluida,
  ExploradorAulaTopo,
  ExploradorPlano,
  planoDaParte,
} from '../src/components/kids/explorador/explorador-aula'

afterEach(cleanup)

const objetivos = [
  { id: 'o1', label: 'Troque os 3 blocos por um Repetir' },
  { id: 'o2', label: 'O gato anda 3 casas' },
  { id: 'o3', label: 'Pegue a estrela' },
  { id: 'extra', label: 'Mude a cor', optional: true },
]

test('o plano: o guardado e o verificado agora ficam feitos, o próximo é o de agora', () => {
  expect(
    planoDaParte({ objetivos, guardados: [{ id: 'o1', passed: true }], resposta: null }).map(
      (p) => p.estado,
    ),
  ).toEqual(['feito', 'agora', 'depois'])
  const resposta = {
    passed: false,
    objectives: [
      { label: 'Troque os 3 blocos por um Repetir', hint: null, optional: false, passed: true },
      { label: 'O gato anda 3 casas', hint: null, optional: false, passed: true },
      { label: 'Pegue a estrela', hint: 'Olhe o se', optional: false, passed: false },
    ],
  }
  expect(planoDaParte({ objetivos, guardados: undefined, resposta }).map((p) => p.estado)).toEqual([
    'feito',
    'feito',
    'agora',
  ])
})

test('o plano aparece com o passo de agora marcado', () => {
  const view = render(
    <ExploradorPlano
      passos={planoDaParte({ objetivos, guardados: [{ id: 'o1', passed: true }], resposta: null })}
    />,
  )
  const plano = view.getByRole('region', { name: 'Seu plano' })
  expect(plano.querySelectorAll('li')).toHaveLength(3)
  expect(plano.querySelector('[aria-current="step"]')?.textContent).toContain('O gato anda 3 casas')
})

test('topo: sair volta ao curso, moedas e Me ajuda à vista', () => {
  const view = render(
    <ExploradorAulaTopo cursoHref="/cursos/c" cursoNome="Curso" percentual={50} moedas={120} />,
  )
  expect(view.getByRole('link', { name: 'Sair da aula e voltar ao curso Curso' })).toBeTruthy()
  expect(view.getByRole('progressbar').getAttribute('aria-valuenow')).toBe('50')
  expect(view.getByText('moedas Zappy', { exact: false })).toBeTruthy()
  expect(view.getByRole('link', { name: /Me ajuda/ }).getAttribute('href')).toBe('/como-fazer')
})

test('fim: XP, moedas, previsões e o Continuar para a próxima aula', () => {
  const view = render(
    <ExploradorAulaConcluida
      ganhos={{
        xpAwarded: 40,
        totalXp: 380,
        streak: { current: 5, best: 5, extended: true },
        badgesUnlocked: [],
        unitCompleted: false,
        coinsAwarded: 20,
      }}
      previsoes={{ certas: 2, total: 3 }}
      proximaHref="/cursos/c/aulas/2"
      cursoHref="/cursos/c"
      onFechar={() => {}}
    />,
  )
  expect(view.getByRole('heading', { name: 'Aula concluída!' })).toBeTruthy()
  expect(view.getByText('+40')).toBeTruthy()
  expect(view.getByText('+20')).toBeTruthy()
  expect(view.getByText('2 de 3')).toBeTruthy()
  expect(view.getByRole('link', { name: 'Continuar' }).getAttribute('href')).toBe(
    '/cursos/c/aulas/2',
  )
})
