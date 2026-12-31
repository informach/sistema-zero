import { expect, test } from 'bun:test'
import { BoxGeometry, Mesh, Scene } from 'three'
import { residencia } from '../playground/residencia'
import { dependenciasDaCena } from '../src/aventura/diagnostico/dependencias'

test('a última referência libera a decoração, inclusive depois de uma aproximação', async () => {
  const descartes: string[] = []
  const ilha = residencia<string>(
    async (_, instalar) => {
      instalar('jardim')
    },
    (p) => descartes.push(p),
  )
  const aproxima = ilha.reservar(),
    visita = ilha.reservar()
  expect(ilha.estado()).toBe('carregando')
  await aproxima.pronta
  expect(ilha.estado()).toBe('pronta')
  expect(await visita.entrar()).toEqual(['jardim'])
  aproxima.sair()
  expect(ilha.estado()).toBe('ativa')
  visita.sair()
  visita.sair()
  expect(ilha.estado()).toBe('ausente')
  expect(descartes).toEqual(['jardim'])
})
test('falha parcial e resposta após cancelamento não afetam a margem ativa nem a nova tentativa', async () => {
  const descargas: number[] = []
  const espera = Promise.withResolvers<void>()
  let tentativa = 0
  const ilha = residencia<number>(
    async (_, instalar) => {
      const n = ++tentativa
      instalar(n)
      if (n === 1) throw Error('interrupção')
      if (n === 2) {
        await espera.promise
        instalar(4)
      }
    },
    (p) => descargas.push(p),
  )
  const inicial = ilha.reservar()
  await expect(inicial.entrar()).rejects.toThrow('interrupção')
  const antiga = ilha.reservar()
  await Promise.resolve()
  antiga.sair()
  const nova = ilha.reservar()
  expect(await nova.entrar()).toEqual([3])
  espera.resolve()
  await expect(antiga.pronta).rejects.toThrow()
  inicial.sair()
  expect(ilha.estado()).toBe('ativa')
  expect(descargas).toEqual([1, 2, 4])
  nova.sair()
  expect(descargas).toEqual([1, 2, 4, 3])
})
test('material de editor, malha avulsa e objeto não observado nunca são exclusivos', () => {
  const scene = new Scene()
  const geo = new BoxGeometry()
  const ator = new Mesh(geo)
  scene.add(ator)
  const mapa = dependenciasDaCena(
    scene,
    { capi: { frames: [geo] }, bed: { frames: [] }, outro: { frames: [] } },
    {},
  )
  expect(mapa.capi?.usos).toContain('fora-do-lote')
  expect(mapa.bed?.usos).toContain('editor')
  expect(Object.values(mapa).every((d) => d.residencia === 'compartilhado')).toBeTrue()
  geo.dispose()
  if (Array.isArray(ator.material)) for (const m of ator.material) m.dispose()
  else ator.material.dispose()
})
