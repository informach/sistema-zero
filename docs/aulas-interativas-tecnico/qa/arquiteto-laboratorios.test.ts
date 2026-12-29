import { expect, test } from 'bun:test'
import {
  calcular,
  contratoFluxo,
  ensaiarLab,
  estatistica,
  executar,
  medir,
  percorrer,
  reproduzir,
  simConfig,
  simSolution,
  testar,
  turma,
} from '../../../packages/core/src/activity-games/explorador/simulador'
import {
  desafio,
  diaDaOficina,
  resolveuOficina,
} from '../../../packages/core/src/activity-games/explorador/simulador/oficina'
import { comMaisUma } from '../../../packages/member-shell/src/components/simulador/registro'
import { ARQUITETO } from '../../aulas-interativas/arquiteto/simuladores/missoes/aulas'
import { montar } from '../computador/missao'

test('Geometria mantém coordenadas, ângulos e rejeita a reta como triângulo', () => {
  const t = medir([
    [0, 0],
    [4, 0],
    [0, 3],
  ])
  expect(t.m).toEqual([2, 0])
  expect(t.area).toBe(6)
  expect(t.perimetro).toBe(12)
  expect(t.alfa + t.beta + t.gama).toBeCloseTo(180)
  expect(testar('triangulo', '[[[0,0],[4,0],[1,0]],3,"triangulo"]')).toBeUndefined()
  expect(testar('mediatriz', '[[[0,0],[4,0],[1,2]],3,"mediatriz"]')).toBeUndefined()
  expect(testar('mediatriz', '[[[0,0],[4,0],[2,2]],3,"mediatriz"]')).toContain('AC = BC')
  expect(testar('poligono', '[[[2,4],[5,4],[2,6]],4,"poligono"]')).toContain('4,243')
})
test('Amostras, classes, moda e eixo usam as mesmas células', () => {
  expect(estatistica(turma, 0, 3)).toMatchObject({ media: 9.5, mediana: 8.5, amplitude: 16 })
  expect(estatistica(turma, 3, 3).amostra).toEqual([2, 6, 9, 18])
  const repetida = estatistica([1, 1, 3, 3, 5, 6, 7, 8, 9, 10, 11, 12], 0, 3)
  expect(repetida.modas).toEqual([1, 3])
  expect(repetida.classes[0]).toEqual([0, 2])
  expect(testar('pesquisa', JSON.stringify([turma, 0, 3, 0, 3]))).toBeUndefined()
  const v: Record<string, string> = {}
  const registrar = (dados: number[], a: number) =>
    ensaiarLab('pesquisa', v, JSON.stringify([dados, a, 3, 2, 0]))
  registrar(turma, 1)
  registrar([...turma].reverse(), 0)
  expect(v.comparou).toBeUndefined()
  registrar(turma, 3)
  registrar(turma, 0)
  expect(v.comparou).toBe('sim')
})
test('Juros só divergem após o primeiro mês e a carteira conserva o capital', () => {
  const serie = calcular('jurosDuplos', [500, 3, 2])
  expect(serie[1]).toEqual([515, 515])
  expect(serie[2]?.[1]).toBeCloseTo(530.45)
  expect(calcular('carteira', [200, -20, 10])[1]?.[0]).toBeCloseTo(160)
  for (const dia of [3, 4]) {
    expect(resolveuOficina('arquiteto', dia, '0,0')).toBe(false)
    expect(resolveuOficina('arquiteto', dia, dia === 3 ? '1,1' : '1,2')).toBe(true)
    const guiada = diaDaOficina({ round: dia + 1 })
    expect(desafio('arquiteto', guiada).meta).toContain('Caixa')
    expect(desafio('arquiteto', guiada).pedido).toContain(dia === 3 ? '48 cadernos' : '72 cadernos')
    expect(diaDaOficina({ round: dia - 2, scenario: 1 })).toBe(dia)
    expect(resolveuOficina('arquiteto', dia, '1,1', 1)).toBe(false)
    expect(resolveuOficina('inventor', dia, '1,1')).toBe(false)
  }
})
test('Estado, cursor, memória, chamadas e proteção contra laços', () => {
  expect(
    percorrer(
      [
        ['mudarEstado', 4, 2, 0],
        ['estado', 4, 3, 0],
        ['guardar', 0, 4, 0],
        ['acumular', 0, 5, 0],
        ['recuperar', 0, 0, 0],
      ],
      5,
    ),
  ).toMatchObject({ valor: 10, estado: 4 })
  expect(
    percorrer(
      [
        ['temItem', 0, 2, 0],
        ['ler', 0, 3, 0],
        ['emitir', 0, 4, 0],
        ['proximo', 0, 1, 0],
      ],
      0,
      [3, 2, 2],
    ),
  ).toMatchObject({ saida: [3, 2, 2] })
  expect(percorrer([['ler', 0, 0, 0]], 0).erro).toContain('acabou')
  expect(percorrer([['chamar', 1, 1, 0]], 1).erro).toContain('parada')
  expect(
    percorrer(
      [
        ['chamar', -1, 2, 0],
        ['somar', 1, 0, 0],
      ],
      1,
    ).erro,
  ).toContain('abertas')
  expect(percorrer([['definir', 0, 1, 0]], 0).erro).toContain('outra vez')
  expect(contratoFluxo.safeParse({ entradas: [0, 1], inicial: [], listas: [[1]] }).success).toBe(
    false,
  )
  const soma = percorrer(
    [
      ['menor', 1, 3, 2],
      ['chamar', -1, 1, 3],
      ['somarRetorno', 0, 0, 0],
    ],
    5,
  )
  expect(soma.valor).toBe(15)
  expect(soma.passos.at(-1)?.pilha).toEqual([])
})
test('Retomar e revisar todas as missões novas via registro público, sem confiar na tela', () => {
  let total = 0
  for (const curso of Object.values(ARQUITETO))
    for (const m of Object.values(curso)) {
      if (!m.lab) continue
      total++
      const tarefa = montar(m, 'arquiteto', 'prova')
      const config = simConfig.parse(tarefa.config)
      const [v1, v2, nota] = simSolution.parse(tarefa.solution).example
      const inicio = reproduzir(config, [v1!])!
      expect(executar(config, inicio, nota!)).not.toBe('')
      expect(executar(config, inicio, ['investigar', '{}'])).not.toBe('')
      expect(executar(config, inicio, v1!)).not.toBe('')
      const passos = comMaisUma(config, [v1!, v2!], nota!)
      const retomada = reproduzir(config, JSON.parse(JSON.stringify(passos)))!
      expect(retomada.values.explicou).toBe('sim')
      expect(retomada.values.laboratorio).toBe(v2![1])
      expect(executar(config, retomada, v1!)).toBe('')
      expect(retomada.values.explicou).toBeUndefined()
      expect(retomada.values.laboratorio).toBe(v1![1])
    }
  expect(total).toBe(29)
})
