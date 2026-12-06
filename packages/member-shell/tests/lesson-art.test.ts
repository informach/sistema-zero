import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { gzipSync } from 'node:zlib'
import { pintaLessonDeliveryKey } from '@sistemazero/core/learning'
import { createLessonAsset } from '@sistemazero/pinta/assets'
import { writePintaLessonDocument } from '@sistemazero/pinta/assets/lesson'
import type { Project } from '@sistemazero/studio'
import type { FetchLike } from '../src/lib/creations-cloud'
import { loadLessonArt } from '../src/lib/lesson-art-load'
import { applyLessonArt, type LessonArtSlot } from '../src/lib/lesson-art-slots'

/** O desenho da vaga de arte entrando no jogo do bloco de Estúdio (etapa 5). */

const PNG = 'data:image/png;base64,AAAA'
const DESENHO = 'data:image/png;base64,DESENHO'

function projeto(assets: Project['assets'] = []): Project {
  return {
    id: 'sz-lesson-studio-bloco-perfil',
    name: 'Chave do Farol',
    files: { 'index.html': '', 'style.css': '', 'script.js': '' },
    assets,
  } as Project
}

const chaveDourada = {
  id: 'chave-dourada',
  name: 'chave-dourada',
  kind: 'image' as const,
  dataUrl: PNG,
  width: 32,
  height: 32,
  source: 'library' as const,
}

const vaga = (over: Partial<LessonArtSlot> = {}): LessonArtSlot => ({
  name: 'minha-chave',
  mode: 'add',
  replaces: 'chave-dourada',
  image: { dataUrl: DESENHO, width: 64, height: 64 },
  ...over,
})

describe('o desenho entra no jogo', () => {
  test('modo materiais: a imagem com o nome da vaga entra, marcada como desenho da aula', () => {
    const out = applyLessonArt(projeto([chaveDourada]), [vaga()])
    expect(out.assets?.map((a) => a.name)).toEqual(['chave-dourada', 'minha-chave'])
    expect(out.assets?.[1]).toMatchObject({
      id: 'lesson-art-minha-chave',
      kind: 'image',
      dataUrl: DESENHO,
      width: 64,
      height: 64,
      source: 'lesson-art',
    })
  })

  test('redesenhar atualiza a mesma imagem (mesmo id), sem duplicar', () => {
    const uma = applyLessonArt(projeto(), [vaga()])
    const duas = applyLessonArt(uma, [
      vaga({ image: { dataUrl: 'data:image/png;base64,NOVO', width: 64, height: 64 } }),
    ])
    expect(duas.assets).toHaveLength(1)
    expect(duas.assets?.[0]).toMatchObject({
      id: 'lesson-art-minha-chave',
      dataUrl: 'data:image/png;base64,NOVO',
    })
  })

  test('sem mudança, o MESMO projeto volta (abrir não marca como alterado)', () => {
    const uma = applyLessonArt(projeto(), [vaga()])
    expect(applyLessonArt(uma, [vaga()])).toBe(uma)
    const semDesenho = projeto([chaveDourada])
    expect(applyLessonArt(semDesenho, [vaga({ image: null })])).toBe(semDesenho)
  })

  test('uma imagem da CRIANÇA com o nome da vaga nunca é trocada', () => {
    const daCrianca = { ...chaveDourada, id: 'x', name: 'minha-chave', source: 'upload' as const }
    const base = projeto([daCrianca])
    expect(applyLessonArt(base, [vaga()])).toBe(base)
  })

  test('modo trocar: a imagem do jogo passa a mostrar o desenho, com o mesmo id e nome', () => {
    const out = applyLessonArt(projeto([chaveDourada]), [vaga({ mode: 'replace' })])
    expect(out.assets).toHaveLength(1)
    expect(out.assets?.[0]).toMatchObject({
      id: 'chave-dourada',
      name: 'chave-dourada',
      dataUrl: DESENHO,
      source: 'lesson-art',
    })
  })

  test('modo trocar sem a imagem no jogo, ou sem `replaces`, não acrescenta nada', () => {
    const base = projeto()
    expect(applyLessonArt(base, [vaga({ mode: 'replace' })])).toBe(base)
    const outra = projeto([chaveDourada])
    expect(applyLessonArt(outra, [vaga({ mode: 'replace', replaces: null })])).toBe(outra)
  })

  test('vaga vazia não tira o desenho que já entrou numa abertura anterior', () => {
    const comDesenho = applyLessonArt(projeto(), [vaga()])
    expect(applyLessonArt(comDesenho, [vaga({ image: null })])).toBe(comDesenho)
  })

  test('o candidato também leva imagens para Pro e Python antes da admissão do destino', () => {
    const pro = { ...projeto(), kind: 'pro' } as unknown as Project
    expect(applyLessonArt(pro, [vaga()]).assets?.[0]?.source).toBe('lesson-art')
    const python = { ...projeto(), programmingLanguage: 'python' } as unknown as Project
    expect(applyLessonArt(python, [vaga()]).assets?.[0]?.source).toBe('lesson-art')
  })

  test('as animações do desenho viajam junto (o seletor por nome no bloco Animar sprite)', () => {
    const sprite = {
      frameW: 32,
      frameH: 32,
      animations: [{ name: 'brilho', from: 0, to: 1, fps: 4, loop: true }],
    }
    const out = applyLessonArt(projeto(), [
      vaga({ image: { dataUrl: DESENHO, width: 64, height: 32, sprite } }),
    ])
    expect(out.assets?.[0]?.sprite).toEqual(sprite as never)
  })
})

describe('buscar e converter os desenhos', () => {
  const wire = { id: 'asset', kind: 'vector-sprite' }

  test('converte cada entrega e deixa vazia a vaga sem entrega', async () => {
    const vistos: unknown[] = []
    const out = await loadLessonArt(
      async () => ({
        slots: [
          { name: 'minha-chave', mode: 'add', replaces: 'chave-dourada', asset: wire },
          { name: 'meu-farol', mode: 'replace', replaces: null, asset: null },
        ],
      }),
      async (w) => {
        vistos.push(w)
        return { dataUrl: DESENHO, width: 64, height: 64 }
      },
    )
    expect(vistos).toEqual([wire])
    expect(out.failed).toBe(false)
    expect(out.slots).toEqual([
      {
        name: 'minha-chave',
        mode: 'add',
        replaces: 'chave-dourada',
        image: { dataUrl: DESENHO, width: 64, height: 64 },
      },
      { name: 'meu-farol', mode: 'replace', replaces: null, image: null },
    ])
  })

  test('revisão do C2b: a vaga cuja cópia não veio fica vazia com o aviso; as outras abrem', async () => {
    const out = await loadLessonArt(
      async () => ({
        slots: [
          { name: 'minha-chave', mode: 'add', replaces: null, asset: wire },
          { name: 'meu-farol', mode: 'replace', replaces: 'farol', asset: null, unavailable: true },
          { name: 'meu-mar', mode: 'add', replaces: null, asset: null },
        ],
      }),
      async () => ({ dataUrl: DESENHO, width: 64, height: 64 }),
    )
    expect(out.failed).toBe(true)
    expect(out.slots).toEqual([
      {
        name: 'minha-chave',
        mode: 'add',
        replaces: null,
        image: { dataUrl: DESENHO, width: 64, height: 64 },
      },
      { name: 'meu-farol', mode: 'replace', replaces: 'farol', image: null },
      { name: 'meu-mar', mode: 'add', replaces: null, image: null },
    ])
  })

  test('leitura que falha não derruba nada: sem vagas e com o aviso', async () => {
    const out = await loadLessonArt(async () => {
      throw { status: 503, code: 'X', message: 'fora' }
    })
    expect(out).toEqual({ slots: [], failed: true })
  })

  test('desenho que não converte (ou lança) deixa a vaga vazia e liga o aviso', async () => {
    const read = async () => ({
      slots: [{ name: 'minha-chave', mode: 'add' as const, replaces: null, asset: wire }],
    })
    for (const convert of [async () => null, async () => Promise.reject(new Error('canvas'))]) {
      const out = await loadLessonArt(read, convert)
      expect(out.failed).toBe(true)
      expect(out.slots[0]?.image).toBeNull()
    }
  })
})

describe('o teto de materiais do Estúdio (review de 29/10/2026)', () => {
  test('o desenho que estouraria o teto fica de fora e avisa, sem tirar imagem nenhuma', () => {
    const avisos: string[] = []
    const base = projeto([chaveDourada])
    const out = applyLessonArt(base, [vaga()], {
      maxAssetsTotalChars: chaveDourada.dataUrl.length + 3,
      onTooBig: (nome) => avisos.push(nome),
    })
    expect(out).toBe(base)
    expect(avisos).toEqual(['minha-chave'])
    // Com folga, entra.
    expect(applyLessonArt(base, [vaga()]).assets).toHaveLength(2)
  })

  test('os tetos são os do Estúdio', async () => {
    const { PROJECT_ASSET_LIMITS } = await import('../../studio/src/core/projectAssets')
    const { STUDIO_ASSETS_MAX_COUNT, STUDIO_ASSETS_TOTAL_CHARS } = await import(
      '../src/lib/lesson-art-slots'
    )
    expect(STUDIO_ASSETS_TOTAL_CHARS).toBe(PROJECT_ASSET_LIMITS.maxAssetsTotalChars)
    expect(STUDIO_ASSETS_MAX_COUNT).toBe(PROJECT_ASSET_LIMITS.maxAssetsCount)
  })
})

async function completeArtFixture() {
  const root = createLessonAsset('vector-background', 32, 'ceu-da-aula')
  const file = await writePintaLessonDocument(root, [root])
  if (!file.ok) throw Error(file.reason)
  const userId = randomUUID(),
    blockId = randomUUID(),
    requestId = randomUUID(),
    copyGeneration = randomUUID()
  const key = pintaLessonDeliveryKey(userId, blockId, requestId, copyGeneration)
  const snapshot = {
    kind: 'pinta-lesson-delivery' as const,
    version: 1 as const,
    requestId,
    copyGeneration,
    blockRevision: 'r1',
    source: { itemId: blockId, revision: 1, formatVersion: 8 as const, storageKey: key },
  }
  const slot = {
    name: 'meu-ceu',
    mode: 'add' as const,
    replaces: null,
    asset: snapshot,
    document: { snapshot, downloadUrl: 'https://private.test/' + key + '?signature=private-only' },
  }
  const requests: string[] = []
  let body = Uint8Array.from(gzipSync(file.json))
  const request: FetchLike = async (input) => {
    requests.push(String(input))
    return new Response(Uint8Array.from(body), {
      headers: { 'content-type': 'application/gzip', 'content-length': String(body.length) },
    })
  }
  return {
    userId,
    root,
    file,
    slot,
    requests,
    request,
    setFile(json: string) {
      body = Uint8Array.from(gzipSync(json))
    },
  }
}

describe('entrega nativa completa nas vagas de arte', () => {
  test('abre a cópia do perfil pelo codec e exportador reais sem tentar o leitor de asset parcial', async () => {
    const f = await completeArtFixture()
    let partial = 0
    const out = await loadLessonArt(
      async () => ({ slots: [f.slot] }),
      async () => {
        partial++
        return null
      },
      { viewerId: f.userId, request: f.request },
    )
    expect(out.failed).toBe(false)
    const image = out.slots[0]?.image
    if (!image || image.kind === 'model3d') throw Error('Desenho integral esperado')
    expect(image.id).toBe(f.root.id)
    expect(out.slots[0]?.image?.dataUrl).toStartWith('data:image/svg+xml')
    expect(f.requests).toEqual([f.slot.document.downloadUrl])
    expect(partial).toBe(0)
    expect(JSON.stringify(out)).not.toContain('signature=')
  })
  test('perfil diferente e referências de geração divergentes são recusados antes do download', async () => {
    const f = await completeArtFixture()
    const wrong = structuredClone(f.slot)
    wrong.document.snapshot = {
      ...wrong.document.snapshot,
      source: { ...wrong.document.snapshot.source, revision: 2 },
    }
    for (const [slot, viewerId] of [
      [f.slot, randomUUID()],
      [wrong, f.userId],
    ] as const) {
      const out = await loadLessonArt(async () => ({ slots: [slot] }), undefined, {
        viewerId,
        request: f.request,
      })
      expect(out.failed).toBe(true)
      expect(out.slots[0]?.image).toBeNull()
    }
    expect(f.requests).toEqual([])
  })
  test('arquivo futuro ou cortado deixa a vaga vazia, sem reinterpretar como desenho parcial', async () => {
    const f = await completeArtFixture()
    let partial = 0
    for (const json of [
      JSON.stringify({ ...JSON.parse(f.file.json), version: 2 }),
      f.file.json.slice(0, -5),
    ]) {
      f.setFile(json)
      const out = await loadLessonArt(
        async () => ({ slots: [f.slot] }),
        async () => {
          partial++
          return null
        },
        { viewerId: f.userId, request: f.request },
      )
      expect(out.failed).toBe(true)
      expect(out.slots[0]?.image).toBeNull()
    }
    expect(partial).toBe(0)
  })
})
