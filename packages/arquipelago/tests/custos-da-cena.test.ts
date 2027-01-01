import { expect, test } from 'bun:test'
import { InstancedMesh, Matrix4 } from 'three'
import { atualizarMatriz, enviarFaixa } from '../src/aventura/apresentacao/matrizes'
import { custosDaCena } from '../src/aventura/diagnostico/custos'

test('lotes estáticos não reenviam rotações ou posições já representadas em Float32', () => {
  const lote = new InstancedMesh(undefined, undefined, 6)
  const pose = new Matrix4().makeRotationY(0.42).setPosition(0.32, 3, -8)
  expect(atualizarMatriz(lote, 3, pose)).toBeTrue()
  expect(enviarFaixa(lote, 3, 4)).toBe(1)
  const versao = lote.instanceMatrix.version
  expect(atualizarMatriz(lote, 3, pose)).toBeFalse()
  expect(enviarFaixa(lote, Infinity, 0)).toBe(0)
  expect(lote.instanceMatrix.version).toBe(versao)
  pose.setPosition(8, 4, -1)
  expect(atualizarMatriz(lote, 3, pose)).toBeTrue()
  expect(atualizarMatriz(lote, 1, pose)).toBeTrue()
  expect(enviarFaixa(lote, 1, 2)).toBe(3)
  expect(lote.instanceMatrix.updateRanges).toEqual([{ start: 16, count: 48 }])
  lote.instanceMatrix.clearUpdateRanges()
  expect(enviarFaixa(lote, 4, 5)).toBe(1)
  expect(lote.instanceMatrix.updateRanges).toEqual([{ start: 64, count: 16 }])
  lote.dispose()
})
test('o diagnóstico distingue solicitação de sombra, execução e trabalho por setor', () => {
  const c = custosDaCena()
  c.setor(24, -24, 11, 3)
  c.setor(24, -24, 8, 2)
  c.sombra('avatar', false)
  c.sombra('contexto', true)
  expect(c.quadro).toMatchObject({ examinados: 19, visiveis: 5 })
  c.iniciar()
  expect(c.quadro.examinados).toBe(0)
  expect(c.resumo()).toEqual({
    setores: { '24/-24': { examinados: 19, visiveis: 5 } },
    sombras: { avatar: 1, contexto: 1 },
    atualizacoes: 1,
  })
})
