import { afterAll, expect, test } from 'bun:test'
import { criarHostEmMemoria } from '../../molda-cenarios/src/oficina/host-memoria'
import { createEmptyProject } from '../../studio/src/core/project'
import { jogosDoPerfil } from '../src/lib/cenarios-jogos'
import type { CreationMeta } from '../src/lib/creations-cloud'

test('admin publica na própria conta com revisão esperada e não cruza espaços', async () => {
  const host = criarHostEmMemoria({ equipe: true, administrador: true })
  const uploads: CreationMeta[] = []
  const dados = { itemId: 'p', name: 'Projeto', kind: 'classic', revision: 12, thumb: null }
  const destinos = jogosDoPerfil(host, {
    async list() {
      return [dados, { ...dados, deletedAt: 1 }]
    },
    async download() {
      return { summary: dados, json: JSON.stringify(createEmptyProject('p', 'Projeto')), parts: [] }
    },
    async upload(meta: CreationMeta) {
      uploads.push(meta)
      return { revision: 13 }
    },
  } as unknown as Parameters<typeof jogosDoPerfil>[1])
  const sinal = new AbortController().signal
  expect(await destinos.listar(sinal)).toEqual([dados])
  for (const id of ['equipe', 'oficial', 'conta']) {
    const mundo = await host.criarMundo(id, 'Mundo')
    const c = await host.criarCenario(mundo.id, 'Praça')
    const comparar = () => destinos.comparar('p', c.id, c.revisao, sinal)
    if (id !== 'conta') {
      await expect(comparar()).rejects.toThrow()
      continue
    }
    const plano = await comparar()
    expect(uploads).toHaveLength(0)
    expect(await plano.confirmar()).toBe(13)
    expect(uploads[0]?.baseRevision).toBe(12)
    const vencida = await comparar()
    await host.editarCenario(
      c.id,
      c.revisao,
      [{ tipo: 'cenario.renomear', nome: 'Outra praça' }],
      'edicao-concorrente',
    )
    await expect(vencida.confirmar()).rejects.toThrow('mudou')
    expect(uploads).toHaveLength(1)
  }
})
const semFileReader = !('FileReader' in globalThis)
if (semFileReader)
  Object.assign(globalThis, {
    FileReader: class {
      result: ArrayBuffer | string | null = null
      onloadend: (() => void) | null = null
      readAsArrayBuffer(blob: Blob) {
        void blob.arrayBuffer().then((bytes) => {
          this.result = bytes
          this.onloadend?.()
        })
      }
      readAsDataURL(blob: Blob) {
        void blob.arrayBuffer().then((bytes) => {
          this.result = `data:${blob.type};base64,${Buffer.from(bytes).toString('base64')}`
          this.onloadend?.()
        })
      }
    },
  })
afterAll(() => {
  if (semFileReader) Reflect.deleteProperty(globalThis, 'FileReader')
})
