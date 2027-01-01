import { expect, test } from 'bun:test'
import { avaliarAlteracao, projetarMovel } from '../src/aventura/construcao/alteracao'
import { casaInicial } from '../src/aventura/construcao/inicial'
import { abrirLivro } from '../src/aventura/jornada'
import { planta } from '../src/aventura/motor'
import { prepararEdicao } from '../src/aventura/oficinas/abrir'
import { paginasDoDiario } from '../src/aventura/oficinas/paginas'
import { simularOficina } from '../src/aventura/oficinas/quadro'
import { restaurarProgresso } from '../src/aventura/sessao/progresso'
import { loteDaCasa } from '../src/sistemas/construcao/lote'

test('uma recusa preserva a versão anterior e o limite do lote é inclusivo', () => {
  const lote = loteDaCasa(1),
    casa = casaInicial(lote, 0)
  const plano = planta(casa.obra, lote)
  const item = casa.decor[0]!
  casa.decor = Array.from({ length: 119 }, () => item)
  const antes = structuredClone(casa)
  const nova = projetarMovel(casa, item, -1, plano, () => undefined)
  if (!nova.ok) throw Error(nova.mensagem)
  expect(nova.casa.decor).toHaveLength(120)
  expect(projetarMovel(nova.casa, item, -1, plano, () => undefined).ok).toBeFalse()
  expect(projetarMovel(nova.casa, item, 119, plano, () => undefined).ok).toBeTrue()
  expect(
    projetarMovel(casa, item, 0, plano, () => 'Esse espaço já tem outro objeto.').ok,
  ).toBeFalse()
  const alterada = { ...casa, obra: structuredClone(casa.obra) }
  expect(
    avaliarAlteracao(casa, alterada, lote, plano, (_, c) =>
      c === casa ? undefined : 'O objeto encosta na parede ou na cerca.',
    ).ok,
  ).toBeFalse()
  expect(casa).toEqual(antes)
})
test('abrir uma versão inválida não substitui o rascunho e a travessia respeita pausa e movimento reduzido', () => {
  const g = restaurarProgresso({ faixa: 'faisca' }, loteDaCasa(1))
  const livro = abrirLivro(g)
  const { pagina } = paginasDoDiario(g, () => false)
  const abrir = (v?: string) => prepararEdicao(5, v, undefined, 'faisca', pagina, livro)
  const antes = structuredClone(g)
  expect(abrir('rascunho')).toBeUndefined()
  expect(abrir('inexistente')).toBeUndefined()
  const a = abrir('novo')!.ativo
  a.travessia = 'copa'
  a.tempo = 6.95
  a.pausa = true
  simularOficina(a, 0.1, false, () => {})
  expect(a.tempo).toBe(6.95)
  expect(a.chegou).toBeFalsy()
  a.pausa = false
  simularOficina(a, 0.1, false, () => {})
  expect(a.chegou).toBeTrue()
  a.tempo = 0
  a.chegou = false
  simularOficina(a, 1 / 60, true, () => {})
  expect(a.elevador).toBe(1)
  expect(a.chegou).toBeTrue()
  expect(g).toEqual(antes)
})
