import { expect, test } from 'bun:test'
import {
  abrirProjeto,
  CHAVE_REGRA,
  comEvento,
  criarDocumentoVazio,
  executarLote,
  inverterLote,
  salvarProjeto,
} from '../src/v2'

const praca = criarDocumentoVazio('praca', 'Praça')
const m = {
  id: 'luz',
  nome: 'Luz',
  grupo: null,
  oculto: false,
  bloqueado: false,
  posicao: { x: 1, y: 0, z: 2 },
  giro: 0,
  noChao: true,
  objeto: null,
  propriedades: { cor: 'azul' },
}
test('praça sem regra preserva o documento', () => {
  const leitura = abrirProjeto(salvarProjeto(praca))
  expect(leitura.objetivos).toEqual([])
  expect(leitura.documento).toEqual(praca)
})
test('regra continua vinculada ao ID na gravação, reabertura e inversão', () => {
  const antes = { ...praca, marcadores: [m] }
  const depois = executarLote(
    { documento: antes, revisao: 0 },
    {
      revisaoEsperada: 0,
      comandos: [{ tipo: 'marcador.definir', marcador: comEvento(m, 'usar') }],
    },
  )
  const jogo = abrirProjeto(salvarProjeto(depois.documento))
  expect(jogo.atende('luz', 'usar')).toBe(true)
  expect(jogo.atende('luz', 'chegar')).toBe(false)
  expect(jogo.atende('outra', 'usar')).toBe(false)
  expect(comEvento(jogo.documento.marcadores[0]!, null)).toEqual(m)
  expect(
    executarLote(depois, { revisaoEsperada: 1, comandos: inverterLote(antes, depois.documento) })
      .documento,
  ).toEqual(antes)
})
test('versão futura ou evento desconhecido não entra silenciosamente', () => {
  expect(() => abrirProjeto(JSON.stringify({ ...praca, versao: 99 }))).toThrow()
  expect(() =>
    salvarProjeto({ ...praca, marcadores: [{ ...m, propriedades: { [CHAVE_REGRA]: 'script' } }] }),
  ).toThrow()
})
