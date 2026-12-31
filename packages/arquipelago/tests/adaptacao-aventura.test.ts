import { expect, test } from 'bun:test'
import { controleVisual, perfisGraficos } from '../src/aventura/apresentacao/resolucao'

for (const [i, p] of perfisGraficos.entries()) {
  test(
    'qualidade ' +
      p.nome +
      ' reduz partículas, sombras e resolução em tempos diferentes e recupera sem oscilar',
    () => {
      const a = controleVisual(i)
      let dpr: number = p.dpr
      function rodar(n: number, dt: number) {
        for (let k = 0; k < n; k++) dpr = a.atualizar(dt, dpr, p.dpr)
      }
      rodar(50, 1 / 30)
      rodar(1, 30)
      expect(a.custo).toEqual({ sombra: p.sombra, gotas: p.gotas })
      rodar(10, 0.1)
      expect(a.custo.gotas).toBeLessThan(p.gotas)
      expect(a.custo.sombra).toBe(p.sombra)
      rodar(6, 0.1)
      expect(a.custo.sombra).toBeGreaterThan(p.sombra)
      expect(dpr).toBe(p.dpr)
      rodar(20, 0.1)
      expect(dpr).toBeLessThan(p.dpr)
      expect(a.custo.gotas).toBeGreaterThanOrEqual(6)
      const antes = { ...a.custo }
      rodar(159, 0.02)
      expect(a.custo.gotas).toBeGreaterThan(antes.gotas)
      expect(a.custo.sombra).toBe(antes.sombra)
      rodar(1000, 0.02)
      expect(a.custo).toEqual({ sombra: p.sombra, gotas: p.gotas })
      expect(dpr).toBe(p.dpr)
    },
  )
}

import { sorteio } from '../src/aventura/ilhas/sementes'
import { acaoLocal, encaminhar } from '../src/aventura/interface/acoes'
import {
  continuar,
  criarDespacho,
  fecharDialogo,
  type Receptores,
} from '../src/aventura/interface/despacho'

test('o comando é consumido uma vez, mesmo quando a ação é recusada ou invoca outro comando', () => {
  const registro: string[] = []
  const receptor =
    (nome: keyof Receptores): Receptores['edicao'] =>
    (id, v) => {
      registro.push([nome, id, v].join('/'))
      if (nome === 'edicao' && id === 'close') return
      if (nome === 'exploracao' && id === 'place') {
        despachar('close')
        return
      }
      return continuar
    }
  const despachar = criarDespacho({
    edicao: receptor('edicao'),
    cuidados: receptor('cuidados'),
    projetos: receptor('projetos'),
    jornada: receptor('jornada'),
    apoios: receptor('apoios'),
    exploracao: receptor('exploracao'),
    agua: receptor('agua'),
    desembarque: receptor('desembarque'),
    descobertas: receptor('descobertas'),
    missao: receptor('missao'),
  })
  const contexto = { ilha: 1, distritos: [[], [{}, {}]], animais: 0, pistas: 0 }
  for (const destino of ['1', '01', '', '2', '-1']) {
    const acao = acaoLocal('place', destino, contexto)
    if (acao) encaminhar(acao, despachar)
  }
  expect(registro).toEqual([
    'edicao/place/1',
    'cuidados/place/1',
    'projetos/place/1',
    'jornada/place/1',
    'apoios/place/1',
    'exploracao/place/1',
    'edicao/close/',
  ])
  registro.length = 0
  for (let i = 0; i < 100; i++) despachar('jump')
  expect(registro.filter((r) => r === 'missao/jump/')).toHaveLength(100)
  expect(registro).toHaveLength(1000)
})
test('ajustes mantêm o diálogo e a seleção de destino o fecha', () => {
  expect(fecharDialogo('mapTab')).toBe(false)
  expect(fecharDialogo('qualidade')).toBe(false)
  expect(fecharDialogo('reduce')).toBe(false)
  expect(fecharDialogo('place')).toBe(true)
  expect(fecharDialogo('close')).toBe(true)
})
test('uma opção de cenário inválida não consome a semente das duas ilhas', () => {
  for (const ilha of ['faisca', 'bosque'] as const) {
    const sorteador = sorteio(ilha)
    expect(() => sorteador.pick([])).toThrow()
    expect(sorteador.rnd()).toBe(sorteio(ilha).rnd())
  }
})

test('índices de sela, planta e móvel recusam valores vazios e inválidos antes de fechar a tela', () => {
  const contexto = { ilha: 0, distritos: [], animais: 0, pistas: 0 }
  for (const id of ['cavalo', 'incluirPlanta', 'usarMovel'] as const) {
    for (const v of [undefined, '', '-1', '2.5', 'NaN', '01', '9007199254740992'])
      expect(acaoLocal(id, v, contexto)).toBeUndefined()
    expect(acaoLocal(id, '0', contexto)).toEqual({ tipo: 'extensao', id, valor: '0' })
  }
  expect(acaoLocal('cavalo', '5', contexto)).toBeDefined()
  expect(acaoLocal('cavalo', '6', contexto)).toBeUndefined()
})
