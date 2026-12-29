import { expect, test } from 'bun:test'
import { MAPAS } from '../../src/components/kids/bibliotecas/mapas'
import { moduloDeComputacao } from '../../src/components/kids/bibliotecas/mapas/modulo-de-computacao'

test('a etapa e o mapa compartilham a importação em curso só para a sua faixa', async () => {
  const { default: niveis } = await MAPAS.inventor.computacao()
  const carregar = Promise.withResolvers<{ default: typeof niveis }>()
  const etapa = moduloDeComputacao('inventor', () => carregar.promise)
  const mapa = moduloDeComputacao('inventor', () => {
    throw new Error('Segundo download')
  })
  expect(mapa).toBe(etapa)
  const outra = moduloDeComputacao('visionario', MAPAS.visionario.computacao)
  expect(outra).not.toBe(etapa)
  carregar.resolve({ default: niveis })
  expect((await mapa).default).toBe(niveis)
  expect((await outra).default).not.toBe(niveis)
})

test('um erro no módulo antecipado permite tentar novamente', async () => {
  await expect(
    moduloDeComputacao('arquiteto', async () => {
      throw new Error('rede')
    }),
  ).rejects.toThrow('rede')
  const { default: niveis } = await moduloDeComputacao('arquiteto', MAPAS.arquiteto.computacao)
  expect(niveis.basico.lugares.length).toBeGreaterThan(0)
})
