import { expect, test } from 'bun:test'
import { creationsCloudFor } from '../src/lib/canonical-creations-cloud'

const item = (itemId: string) => ({ itemId, revision: 1, name: itemId })
const reply = (body: unknown, status = 200) => Response.json(body, { status })

test('a página do acervo lê somente a página pedida, sem percorrer toda a conta', async () => {
  const calls: string[] = []
  const cloud = creationsCloudFor('canonical', {
    tool: 'molda',
    fetch: async (input) => {
      calls.push(String(input))
      return reply({ items: [item('casa')], nextCursor: 'seguinte+/' })
    },
  })
  try {
    const first = await cloud.readPage()
    expect(first.items.map((v) => v.itemId)).toEqual(['casa'])
    expect(first.nextCursor).toBe('seguinte+/')
    expect(first.restarted).toBe(false)
    expect(calls).toEqual(['/api/criacoes/livres/molda'])
    await cloud.readPage({ cursor: first.nextCursor })
    expect(calls[1]).toBe('/api/criacoes/livres/molda?cursor=seguinte%2B%2F')
    await cloud.readPage({ limit: 24 })
    expect(calls[2]).toBe('/api/criacoes/livres/molda?limit=24')
    await expect(cloud.readPage({ limit: 0 })).rejects.toThrow()
    expect(calls.length).toBe(3)
  } finally {
    cloud.dispose({ abort: true })
  }
})

test('a virada descarta o cursor antigo e avisa para substituir a página anterior', async () => {
  const calls: string[] = []
  const cloud = creationsCloudFor('legacy', {
    tool: 'molda',
    fetch: async (input) => {
      const path = String(input)
      calls.push(path)
      return path.startsWith('/api/creations/')
        ? reply({ items: [item('ignorado')], creationSource: 'canonical_subject' })
        : reply({ items: [item('atual')], nextCursor: null })
    },
  })
  try {
    const page = await cloud.readPage({ cursor: 'cursor-v1' })
    expect(page.restarted).toBe(true)
    expect(page.items.map((v) => v.itemId)).toEqual(['atual'])
    expect(calls).toEqual(['/api/creations/molda?cursor=cursor-v1', '/api/criacoes/livres/molda'])
  } finally {
    cloud.dispose({ abort: true })
  }
})

test('a lista completa conserva as páginas anteriores sem duplicar as da fonte antiga', async () => {
  let oldReads = 0
  const cloud = creationsCloudFor('legacy', {
    tool: 'molda',
    fetch: async (input) => {
      if (String(input).startsWith('/api/creations/')) {
        oldReads += 1
        return oldReads === 1
          ? reply({ items: [item('antigo')], nextCursor: 'v1' })
          : reply({ items: [], creationSource: 'canonical_subject' })
      }
      return reply({ items: [item('atual')], nextCursor: null })
    },
  })
  try {
    expect((await cloud.list()).map((v) => v.itemId)).toEqual(['atual'])
  } finally {
    cloud.dispose({ abort: true })
  }
})

test('um histórico próprio selecionado nunca troca para o transporte legado', async () => {
  const calls: string[] = []
  const cloud = creationsCloudFor('canonical', {
    tool: 'molda',
    audience: 'adult',
    viewerId: '0d607800-3c42-4db3-a541-af9f2922d18d',
    selectedProfileId: '94144494-72f9-400f-8e17-91f44ab97ec8',
    fetch: async (input) => {
      calls.push(String(input))
      return reply(
        { error: { code: 'CREATION_REOPEN_REQUIRED' }, details: { creationSource: 'legacy' } },
        409,
      )
    },
  })
  try {
    await expect(cloud.readPage()).rejects.toThrow()
    expect(calls).toEqual(['/api/criacoes/livres/molda'])
  } finally {
    cloud.dispose({ abort: true })
  }
})
