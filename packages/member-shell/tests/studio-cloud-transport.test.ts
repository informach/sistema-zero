import { expect, test } from 'bun:test'
import { createHash, randomUUID } from 'node:crypto'
import { gunzipSync } from 'node:zlib'
import {
  STUDIO_SEALED_STORAGE_PROTOCOL,
  STUDIO_SEALED_STORAGE_READER,
} from '@sistemazero/core/creations/studio-sealed-storage'
import {
  StudioSealedReserveSchema,
  type StudioSealedTicket,
  StudioSealedTicketSchema,
} from '@sistemazero/core/creations/studio-sealed-writer'
import { canonicalJson, sha256Hex } from '../src/lib/creations-cloud'
import { buildStudioCloudSnapshot, resolveStudioCloudDocument } from '../src/lib/studio-cloud'
import { createStudioCloudTransport } from '../src/lib/studio-cloud-transport'
import { studioSealedFixture } from './fixtures/studio-sealed.fixture'

for (const ticketOwner of ['profile', 'account'] as const) {
  test(`titular: o bilhete selado de ${ticketOwner} é correlacionado ao histórico`, async () => {
    const fixture = await studioSealedFixture()
    const accountId = randomUUID(),
      profileId = fixture.ticket.scope.userId
    const calls: string[] = []
    const staged = new Map<string, Uint8Array>()
    let ticket: StudioSealedTicket = fixture.ticket
    const hash = (bytes: Uint8Array) => createHash('sha256').update(bytes).digest('hex')
    const cloud = createStudioCloudTransport({
      viewerId: accountId,
      audience: 'adult',
      selectedProfileId: profileId,
      source: 'canonical',
      fetch: async (input, init) => {
        const url = String(input)
        calls.push(url)
        if (url.startsWith('https://storage.test/')) {
          expect(new Headers(init?.headers).has('x-sz-viewer')).toBe(false)
          if (!(init?.body instanceof Uint8Array)) throw new Error('Blob ausente.')
          staged.set(url, new Uint8Array(init.body))
          return new Response(null, { status: 200 })
        }
        expect(new Headers(init?.headers).get('x-sz-viewer')).toBe(accountId)
        expect(url.startsWith('/api/criacoes/livres/studio/')).toBe(true)
        if (url.endsWith('/head'))
          return Response.json({
            studioHead: {
              protocol: STUDIO_SEALED_STORAGE_PROTOCOL,
              generation: null,
              revision: 0,
              exists: false,
              adopted: false,
            },
          })
        if (url.endsWith('/reserve')) {
          const {
            itemId: _itemId,
            thumb: _thumb,
            ...reservation
          } = StudioSealedReserveSchema.parse(JSON.parse(String(init?.body)))
          ticket = StudioSealedTicketSchema.parse({
            ...reservation,
            scope: {
              ...fixture.ticket.scope,
              userId: ticketOwner === 'profile' ? profileId : accountId,
            },
            nonce: randomUUID(),
            expiresAt: new Date(Date.now() + 600_000).toISOString(),
            revision: 1,
            parts: [],
          })
          return Response.json({
            ticket,
            uploadUrl: 'https://storage.test/project',
            method: 'PUT',
            headers: { 'content-type': 'application/gzip', 'if-none-match': '*' },
            parts: [],
          })
        }
        if (!url.endsWith('/commit')) throw new Error(`Operação inesperada: ${url}`)
        const bytes = staged.get('https://storage.test/project')
        if (!bytes) throw new Error('Manifesto ausente.')
        return Response.json({
          studioHead: {
            protocol: STUDIO_SEALED_STORAGE_PROTOCOL,
            generation: randomUUID(),
            revision: 1,
            exists: true,
            adopted: true,
          },
          item: {
            itemId: fixture.project.id,
            revision: 1,
            kind: ticket.kind,
            formatVersion: ticket.requirements.projectFormat,
            itemUpdatedAt: ticket.itemUpdatedAt,
          },
          studioSealReceipt: {
            protocol: STUDIO_SEALED_STORAGE_PROTOCOL,
            nonce: ticket.nonce,
            requirements: ticket.requirements,
            jsonSha256: hash(gunzipSync(bytes)),
            gzipSha256: hash(bytes),
            manifestBytes: bytes.length,
          },
        })
      },
    })
    try {
      const { project } = fixture
      const snapshot = await buildStudioCloudSnapshot(project)
      const result = cloud.upload(
        {
          itemId: project.id,
          name: project.name,
          kind: project.kind,
          updatedAt: project.updatedAt,
          formatVersion: project.formatVersion,
          baseRevision: 0,
        },
        snapshot.json,
        snapshot.parts ?? [],
      )
      if (ticketOwner === 'profile') {
        await expect(result).resolves.toEqual({ revision: 1 })
        expect(staged.size).toBe(1)
        expect(calls.at(-1)).toEndWith('/commit')
      } else {
        await expect(result).rejects.toMatchObject({ code: 'STUDIO_SEALED_CONTENT_INVALID' })
        expect(staged.size).toBe(0)
        expect(calls.length).toBe(2)
      }
    } finally {
      cloud.dispose()
    }
  })
}

test('material regional privado não gera manifesto multipart para o espelho', async () => {
  await expect(
    buildStudioCloudSnapshot({
      id: 'project',
      name: 'Mapa',
      updatedAt: 0,
      assets: [{ regional: {} }],
    }),
  ).rejects.toThrow('O original foi preservado')
})

for (const formatVersion of [2, 3]) {
  test(`o cliente atual exclui revisão conhecida de formato ${formatVersion}`, async () => {
    let sent: unknown
    const generation = randomUUID()
    const cloud = createStudioCloudTransport({
      viewerId: 'test-viewer',
      fetch: async (url, init) => {
        expect(init?.method).toBe('POST')
        expect(new Headers(init?.headers).get('x-sz-viewer')).toBe('test-viewer')
        if (String(url).endsWith('/head'))
          return Response.json({
            studioHead: {
              protocol: STUDIO_SEALED_STORAGE_PROTOCOL,
              generation,
              revision: 7,
              exists: true,
              adopted: true,
            },
          })
        const body = JSON.parse(String(init?.body))
        sent = body
        return Response.json({
          deleted: true,
          revision: 0,
          studioHead: {
            protocol: STUDIO_SEALED_STORAGE_PROTOCOL,
            generation: randomUUID(),
            revision: 0,
            exists: false,
            adopted: true,
          },
        })
      },
    })
    try {
      await expect(cloud.remove('test-project', 7)).resolves.toEqual({ revision: 0 })
      expect(sent).toEqual({
        itemId: 'test-project',
        protocol: STUDIO_SEALED_STORAGE_PROTOCOL,
        baseRevision: 7,
        baseGeneration: generation,
      })
    } finally {
      cloud.dispose()
    }
  })
}

test('o cliente não anuncia suporte a um formato futuro desconhecido', async () => {
  const cloud = createStudioCloudTransport({
    fetch: async (_url, init) => {
      const body = JSON.parse(String(init?.body))
      expect(body.maxFormatVersion).toBeLessThan(4)
      return Response.json({ error: { code: 'CREATION_CLIENT_OUTDATED' } }, { status: 409 })
    },
  })
  try {
    await expect(cloud.remove('future-project', 7)).rejects.toMatchObject({
      code: 'CREATION_CLIENT_OUTDATED',
    })
  } finally {
    cloud.dispose()
  }
})

async function simulateSealedRead(
  variant: 'accepted' | 'future' | 'manifest-changed' | 'different-part',
) {
  const itemId = 'sealed-project'
  const asset = { id: 'asset-1', name: 'Nave', dataUrl: 'data:image/png;base64,original' }
  const part = canonicalJson(asset)
  const hash = await sha256Hex(part)
  const requirements = { envelopeVersion: 2, projectFormat: 2, materials: 'legacy' }
  const program = {
    id: itemId,
    kind: 'classic',
    formatVersion: 2,
    files: { js: 'andar()' },
    assets: [],
  }
  const text = JSON.stringify({
    format: 'sz-studio-parts',
    version: 2,
    requirements,
    program,
    assets: [hash],
  })
  const manifestUrl = 'https://storage.test/project'
  const partUrl = 'https://storage.test/asset'
  const requests: string[] = []
  const cloud = createStudioCloudTransport({
    viewerId: 'qa-owner',
    fetch: async (input, init) => {
      const url = String(input)
      requests.push(url)
      if (url === manifestUrl)
        return new Response(Bun.gzipSync(variant === 'manifest-changed' ? `${text} ` : text))
      if (url === partUrl)
        return new Response(Bun.gzipSync(variant === 'different-part' ? `${part} ` : part))
      expect(url).toBe(
        `/api/creations/studio/${itemId}/download?studioReader=${STUDIO_SEALED_STORAGE_READER}`,
      )
      expect(new Headers(init?.headers).get('x-sz-viewer')).toBe('qa-owner')
      return Response.json({
        downloadUrl: manifestUrl,
        revision: 4,
        bytes: 55,
        item: {
          tool: 'studio',
          itemId,
          formatVersion: 2,
          name: 'Nave',
          kind: 'classic',
          revision: 4,
          bytes: 55,
          thumb: null,
          syncedAt: '2026-11-22T00:00:00.000Z',
          itemUpdatedAt: '2026-11-22T00:00:00.000Z',
        },
        parts: [{ hash, bytes: 20, url: partUrl }],
        studioSealReceipt: {
          protocol: STUDIO_SEALED_STORAGE_PROTOCOL,
          requirements:
            variant === 'future' ? { ...requirements, envelopeVersion: 3 } : requirements,
          nonce: '70000000-0000-4000-8000-000000000001',
          gzipSha256: 'e'.repeat(64),
          jsonSha256: await sha256Hex(text),
          manifestBytes: 35,
        },
      })
    },
  })
  try {
    const read = async () => {
      const download = await cloud.download(itemId)
      if (!download) throw new Error('fixture ausente')
      return resolveStudioCloudDocument(download, [])
    }
    if (variant === 'future') {
      await expect(read()).rejects.toMatchObject({ code: 'STUDIO_STORAGE_PROTOCOL_REQUIRED' })
      expect(requests).toHaveLength(1)
    } else if (variant === 'manifest-changed') {
      await expect(read()).rejects.toThrow('O projeto foi preservado')
      expect(requests).toHaveLength(2)
    } else if (variant === 'different-part') {
      await expect(read()).rejects.toMatchObject({ code: 'CREATION_PART_CORRUPT' })
      expect(requests).toHaveLength(3)
    } else {
      await expect(read()).resolves.toEqual({ ...program, assets: [asset] })
      expect(requests.slice(1)).toEqual([manifestUrl, partUrl])
    }
  } finally {
    cloud.dispose()
  }
}

test('a descida selada reconstrói no mesmo port o programa e os materiais na ordem verificada', async () => {
  await simulateSealedRead('accepted')
})

test('uma descida futura ou divergente não apresenta o projeto nem busca partes sem prova', async () => {
  await simulateSealedRead('future')
  await simulateSealedRead('manifest-changed')
  await simulateSealedRead('different-part')
})
