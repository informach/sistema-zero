import { afterEach, expect, test } from 'bun:test'
import type { AgeBand } from '@sistemazero/core/age-bands'
import { cleanup } from '@testing-library/react'
import { Comunidade } from '../src/components/kids/comunidade/comunidade'
import { NossaTurma } from '../src/components/kids/comunidade/turma'
import { renderNaFaixa } from './support/plataforma'

afterEach(cleanup)

const comunidade = (faixa: AgeBand, naoLidos = 0, comMural = true) =>
  renderNaFaixa(faixa)(<Comunidade faixa={faixa} naoLidos={naoLidos} comMural={comMural} />)
const portas = (view: ReturnType<typeof comunidade>) =>
  view
    .getAllByRole('link')
    .map((link) => link.getAttribute('href'))
    .filter((href) => href !== null)

test('as portas da Comunidade: a Nossa turma é só do Arquiteto', () => {
  const comuns = ['/mural-dos-criadores', '/clube-dos-criadores', '/recados']
  expect(portas(comunidade('construtor'))).toEqual(comuns)
  cleanup()
  expect(portas(comunidade('arquiteto'))).toEqual(['/comunidade/turma', ...comuns])
  cleanup()
  expect(portas(comunidade('realizador'))).toEqual(comuns)
})

test('sem o Mural no plano da conta, a porta dele sai', () => {
  expect(portas(comunidade('visionario', 0, false))).toEqual(['/clube-dos-criadores', '/recados'])
})

test('a porta dos Recados conta os que faltam ler', () => {
  expect(comunidade('construtor', 1).getByText('1 recado não lido')).toBeTruthy()
  cleanup()
  expect(comunidade('construtor', 2).getByText('2 recados não lidos')).toBeTruthy()
  cleanup()
  expect(comunidade('construtor').queryByText(/recados? não/) === null).toBe(true)
})

test('o bom comentário muda com a faixa, e o lembrete de segurança vai até o Arquiteto', () => {
  expect(comunidade('construtor').getByText('Diga do que gostou')).toBeTruthy()
  cleanup()
  expect(comunidade('inventor').getByText('Discordar pode')).toBeTruthy()
  cleanup()
  const arquiteto = comunidade('arquiteto')
  expect(arquiteto.getByText('Sugira um caso que pode quebrar a regra.')).toBeTruthy()
  expect(arquiteto.getByText('Sem nomes completos, fotos ou endereços.')).toBeTruthy()
  cleanup()
  const visionario = comunidade('visionario')
  expect(visionario.getByText('Uma ideia para melhorar')).toBeTruthy()
  expect(visionario.queryByText(/nomes completos/) === null).toBe(true)
})

test('Nossa turma: o próximo encontro, os colegas pelo primeiro nome e o convite de quem não tem', () => {
  const render = renderNaFaixa('arquiteto')
  const view = render(
    <NossaTurma
      turma={{
        nome: 'Turma do robô',
        colegas: [{ profileId: 'a', firstName: 'Rafa' }, { profileId: 'b' }],
        proximo: { quando: 'sábado, 15:00', titulo: null },
      }}
    />,
  )
  expect(view.getByText('Próximo encontro: sábado, 15:00')).toBeTruthy()
  expect(view.getAllByRole('listitem').map((item) => item.querySelector('b')?.textContent)).toEqual(
    ['Rafa', 'Colega'],
  )
  cleanup()
  const sem = render(<NossaTurma turma={null} />)
  expect(sem.getByRole('link', { name: 'Ver as oficinas' }).getAttribute('href')).toBe('/oficinas')
})
