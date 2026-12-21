import { describe, expect, mock, test } from 'bun:test'
import { moldaContentFingerprint } from '@sistemazero/core/creations/molda-content-fingerprint'
import type { Project } from '@sistemazero/studio'
import {
  type MoldaLessonStore,
  moldaDraftProducer,
  prepareMoldaLessonDraft,
  resolveMoldaConflict,
  type StoredMoldaModel,
  swapOtherModel,
} from '../src/components/molda/lesson-molda-draft'
import { loadMoldaLessonModule } from '../src/components/molda/molda-loader'
import { loadLessonArt } from '../src/lib/lesson-art-load'
import { applyLessonArt, type LessonArtSlot } from '../src/lib/lesson-art-slots'
import {
  LESSON_DRAFT_OUTDATED,
  type LessonDraftChannel,
  type LessonDraftRemote,
  lessonMoldaDeclaredFormatVersion,
} from '../src/lib/lesson-draft-cloud'
import {
  MOLDA_LESSON_GLB_MAX_BYTES,
  MOLDA_LESSON_JSON_MAX_CHARS,
  moldaLessonDocumentId,
  moldaLessonNamespace,
  prepareMoldaSubmission,
  resolveMoldaLessonSeed,
} from '../src/lib/molda-lesson'

/** O bloco de Molda da aula (29/11/2026): as regras puras, o rascunho na conta e a vaga 3D. */

describe('identidade e banco do bloco', () => {
  test('um banco por bloco + perfil e a mesma identidade de modelo em todas as visitas', () => {
    expect(moldaLessonNamespace('b1', 'p1')).toBe('aula-b1-p1')
    expect(moldaLessonNamespace('b1', null)).toBe('aula-b1')
    const id = moldaLessonDocumentId('22222222-2222-4222-8222-222222222222')
    expect(id).toBe('aula-22222222-2222-4222-8222-222222222222')
    expect(/^[A-Za-z0-9_-]{1,64}$/.test(id)).toBe(true)
    expect(/^[A-Za-z0-9_-]{1,64}$/.test(moldaLessonDocumentId(`x:${'y'.repeat(80)}`))).toBe(true)
  })
})

describe('qual modelo o banco vazio recebe', () => {
  test('com entrega: a entrega; sem ela (ou falhou a rede): o começo do professor', async () => {
    const start = () => ({ comeco: true })
    expect(
      await resolveMoldaLessonSeed({
        submitted: true,
        loadSubmission: async () => ({ enviado: true }),
        start,
      }),
    ).toEqual({ enviado: true })
    expect(
      await resolveMoldaLessonSeed({
        submitted: true,
        loadSubmission: async () => {
          throw new Error('offline')
        },
        start,
      }),
    ).toEqual({ comeco: true })
    const loadSubmission = mock(async () => ({ enviado: true }))
    expect(await resolveMoldaLessonSeed({ submitted: false, loadSubmission, start })).toEqual({
      comeco: true,
    })
    expect(loadSubmission).not.toHaveBeenCalled()
  })
})

describe('preparar o envio', () => {
  const documento = { id: 'aula-b', formatVersion: 2 }
  const handle = (json: string) => ({ flush: async () => ({ document: documento, json }) })

  test('sem confirmar no armazenamento, não envia', async () => {
    expect(await prepareMoldaSubmission({ flush: async () => null })).toEqual({
      ok: false,
      reason: 'not-saved',
    })
    expect(
      await prepareMoldaSubmission({
        flush: async () => {
          throw new Error('quota')
        },
      }),
    ).toEqual({ ok: false, reason: 'not-saved' })
  })

  test('o JSON acima do teto da aula não vai à rede', async () => {
    const json = JSON.stringify({ formatVersion: 2, pad: 'x'.repeat(MOLDA_LESSON_JSON_MAX_CHARS) })
    expect(await prepareMoldaSubmission(handle(json))).toEqual({ ok: false, reason: 'too-big' })
  })

  test('o GLB (vaga de arte) acima do teto da aula não vai à rede; sem medida, segue', async () => {
    const json = JSON.stringify(documento)
    const grande = await prepareMoldaSubmission(handle(json), {
      measureGlb: async () => MOLDA_LESSON_GLB_MAX_BYTES + 1,
    })
    expect(grande).toEqual({ ok: false, reason: 'too-big' })
    expect(
      await prepareMoldaSubmission(handle(json), { measureGlb: async () => 'too-big' }),
    ).toEqual({ ok: false, reason: 'too-big' })
    const semMedida = await prepareMoldaSubmission(handle(json), { measureGlb: async () => null })
    expect(semMedida).toMatchObject({ ok: true, scene: documento, document: documento })
    const cabe = await prepareMoldaSubmission(handle(json), {
      measureGlb: async () => MOLDA_LESSON_GLB_MAX_BYTES,
    })
    expect(cabe.ok).toBe(true)
  })

  test('o GLB que o codificador não fez nunca abriria no Estúdio: não vai à rede', async () => {
    const json = JSON.stringify(documento)
    expect(
      await prepareMoldaSubmission(handle(json), { measureGlb: async () => 'failed' }),
    ).toEqual({ ok: false, reason: 'glb-failed' })
    // A medida que LANÇA é falha passageira: segue, como sem medida.
    const lancou = await prepareMoldaSubmission(handle(json), {
      measureGlb: async () => {
        throw new Error('worker caiu')
      },
    })
    expect(lancou.ok).toBe(true)
  })
})

test('o módulo do Molda é carregado sob demanda e a falha do chunk vira resultado', async () => {
  const falha = await loadMoldaLessonModule(async () => {
    throw new Error('chunk')
  })
  expect(falha.module).toBe(null)
  const ok = await loadMoldaLessonModule(async () => ({ MoldaLesson: 'x' }) as never)
  expect(ok.module).toEqual({ MoldaLesson: 'x' } as never)
})

// ── O rascunho na conta ──────────────────────────────────────────────────────────────────────

const cena = (name: string, updatedAt: number, extra: Record<string, unknown> = {}) => ({
  formatVersion: 2,
  id: 'aula-b',
  name,
  updatedAt,
  nodes: [name],
  ...extra,
})

function banco(inicial: ReturnType<typeof cena> | null = null): MoldaLessonStore & {
  atual: () => StoredMoldaModel | null
} {
  let guardado: StoredMoldaModel | null = inicial
    ? { wire: inicial, name: inicial.name, updatedAt: inicial.updatedAt }
    : null
  return {
    atual: () => guardado,
    read: async () => guardado,
    write: async (wire) => {
      const raw = wire as ReturnType<typeof cena>
      if (raw.formatVersion !== 2) {
        const error = new Error('outra geração') as Error & { code: string }
        error.code = LESSON_DRAFT_OUTDATED
        throw error
      }
      guardado = { wire: { ...raw, id: 'aula-b' }, name: raw.name, updatedAt: raw.updatedAt }
      return guardado
    },
  }
}

function canal(
  remote: LessonDraftRemote | null,
  mark: { revision: number; updatedAt: number } | null,
) {
  let marca = mark
  return {
    marca: () => marca,
    channel: {
      supported: true,
      mark: () => marca,
      setMark: (_: string, next: { revision: number; updatedAt: number }) => {
        marca = next
      },
      peek: async () => remote,
    } as unknown as LessonDraftChannel,
  }
}

const remoto = (doc: unknown, fingerprint: string | null, revision = 4): LessonDraftRemote => ({
  revision,
  syncedAt: Date.now() + 60_000,
  fingerprint,
  serverNow: Date.now(),
  load: async () => doc,
})

describe('prepareMoldaLessonDraft', () => {
  test('nada guardado em lugar nenhum: segue a ordem de sempre (banco vazio)', async () => {
    const store = banco()
    const { channel } = canal(null, null)
    const preparo = await prepareMoldaLessonDraft({
      channel,
      blockId: 'b',
      store,
      backup: banco(),
      submission: null,
      readSubmission: async () => null,
    })
    expect(preparo).toEqual({ stored: false, upload: false, other: false, fingerprint: null })
  })

  test('só a conta tem: o modelo da conta vai para o banco e a marca adota a revisão', async () => {
    const store = banco()
    const daConta = cena('da-conta', 20)
    const { channel, marca } = canal(remoto(daConta, 'v1:x', 4), null)
    const preparo = await prepareMoldaLessonDraft({
      channel,
      blockId: 'b',
      store,
      backup: banco(),
      submission: null,
      readSubmission: async () => null,
    })
    expect(preparo.stored).toBe(true)
    expect(store.atual()?.name).toBe('da-conta')
    expect(marca()).toEqual({ revision: 4, updatedAt: 20 })
    expect(preparo.fingerprint).toBe(await moldaContentFingerprint(daConta))
  })

  test('só a entrega tem (envio com impressão): ela vai para o banco e sobe para a conta', async () => {
    const store = banco()
    const enviado = cena('enviado', 30)
    const { channel } = canal(null, null)
    const preparo = await prepareMoldaLessonDraft({
      channel,
      blockId: 'b',
      store,
      backup: banco(),
      submission: { at: Date.now(), fingerprint: 'v1:enviado' },
      readSubmission: async () => enviado,
    })
    expect(store.atual()?.name).toBe('enviado')
    expect(preparo).toMatchObject({ stored: true, upload: true })
  })

  test('o modelo do Construtor, do Inventor e do Arquiteto (3, 4 e 5) da conta abre (17/12/2026)', async () => {
    for (const formatVersion of [3, 4, 5]) {
      const gravados: unknown[] = []
      const store: MoldaLessonStore = {
        read: async () => null,
        write: async (wire) => {
          gravados.push(wire)
          const raw = wire as ReturnType<typeof cena>
          return { wire: raw, name: raw.name, updatedAt: raw.updatedAt }
        },
      }
      const { channel } = canal(
        { ...remoto(cena('da-conta', 20, { formatVersion }), 'v1:f'), formatVersion },
        null,
      )
      const preparo = await prepareMoldaLessonDraft({
        channel,
        blockId: 'b',
        store,
        backup: banco(),
        submission: null,
        readSubmission: async () => null,
      })
      expect(preparo.stored).toBe(true)
      expect(gravados).toEqual([cena('da-conta', 20, { formatVersion })])
    }
  })

  test('a conta guarda outra geração do formato: página desatualizada, nada é gravado', async () => {
    const local = cena('local', 15)
    const store = banco(local)
    const backup = banco()
    // 3 (Construtor), 4 (Inventor), 5 (Arquiteto) e 6 (Visionário, 18/12/2026) voltam; o futuro
    // é o 7.
    const { channel } = canal(remoto(cena('futura', 20, { formatVersion: 7 }), 'v1:f'), {
      revision: 2,
      updatedAt: 10,
    })
    await expect(
      prepareMoldaLessonDraft({
        channel,
        blockId: 'b',
        store,
        backup,
        submission: null,
        readSubmission: async () => null,
      }),
    ).rejects.toMatchObject({ code: LESSON_DRAFT_OUTDATED })
    expect(store.atual()?.name).toBe('local')
  })

  test('sem conseguir perguntar à conta: abre o local e não promete subir', async () => {
    const store = banco(cena('local', 15))
    const channel = {
      supported: true,
      mark: () => null,
      setMark: () => {},
      peek: async () => {
        throw new Error('offline')
      },
    } as unknown as LessonDraftChannel
    const preparo = await prepareMoldaLessonDraft({
      channel,
      blockId: 'b',
      store,
      backup: banco(),
      submission: null,
      readSubmission: async () => null,
    })
    expect(preparo).toMatchObject({ stored: true, upload: false })
  })
})

describe('produtor, troca e conflito', () => {
  test('o produtor relê o banco e declara o formato (do JSON, com o piso do passo) e a impressão', async () => {
    const doc = cena('nave', 40)
    const onFingerprint = mock(() => {})
    const upload = await moldaDraftProducer({ store: banco(doc) }, onFingerprint)()
    const fingerprint = await moldaContentFingerprint(doc)
    expect(upload).toEqual({
      document: doc,
      name: 'nave',
      kind: 'model',
      updatedAt: 40,
      fingerprint,
      // 17/12/2026: a do JSON (2 aqui), nunca abaixo do passo publicado dos interruptores.
      formatVersion: lessonMoldaDeclaredFormatVersion(doc),
    })
    expect(upload?.formatVersion).toBeGreaterThanOrEqual(2)
    expect(onFingerprint).toHaveBeenCalledWith(fingerprint)
    await expect(moldaDraftProducer({ store: banco() })()).rejects.toThrow()
  })

  test('trocar pela outra versão troca as duas de lugar; sem outra, não faz nada', async () => {
    const store = banco(cena('agora', 1))
    const backup = banco(cena('outra', 2))
    expect(await swapOtherModel({ store, backup })).toBe(true)
    expect(store.atual()?.name).toBe('outra')
    expect(backup.atual()?.name).toBe('agora')
    expect(await swapOtherModel({ store, backup: banco() })).toBe(false)
  })

  test('conflito com o MESMO conteúdo só adota a revisão (não gasta a outra versão)', async () => {
    const local = cena('mesmo', 5)
    const backup = banco()
    const desfecho = await resolveMoldaConflict(
      { store: banco(local), backup },
      remoto({ ...local, updatedAt: 99 }, await moldaContentFingerprint(local)),
      true,
    )
    expect(desfecho).toEqual({ kept: false, opened: false, adoptedAt: 5 })
    expect(backup.atual()).toBe(null)
  })

  test.each([
    [false, 'daqui'],
    [true, 'da-conta'],
  ] as const)('conteúdo diferente: a da conta vira a outra; no primeiro contato (%s) ela vai para cima', async (firstContact, aberto) => {
    const store = banco(cena('daqui', 5))
    const backup = banco()
    const daConta = cena('da-conta', 9)
    const desfecho = await resolveMoldaConflict(
      { store, backup },
      remoto(daConta, await moldaContentFingerprint(daConta)),
      firstContact,
    )
    expect(desfecho.kept).toBe(true)
    expect(desfecho.opened).toBe(firstContact)
    expect(store.atual()?.name).toBe(aberto)
    expect(backup.atual()?.name).toBe(firstContact ? 'daqui' : 'da-conta')
  })
})

// ── A vaga de arte com modelo 3D ─────────────────────────────────────────────────────────────

const GLB = 'data:model/gltf-binary;base64,Z0xURg=='

function projeto(assets: Project['assets'] = []): Project {
  return {
    id: 'sz-lesson-studio-bloco-perfil',
    name: 'Jogo 3D',
    files: { 'index.html': '', 'style.css': '', 'script.js': '' },
    assets,
  } as Project
}

const vagaModelo = (over: Partial<LessonArtSlot> = {}): LessonArtSlot => ({
  name: 'minha-nave',
  mode: 'add',
  replaces: null,
  image: { kind: 'model3d', dataUrl: GLB, originalFileName: 'minha-nave.glb' },
  ...over,
})

describe('o modelo 3D da vaga entra no jogo', () => {
  test('a leitura converte a vaga model3d pelo caminho do Molda e a de imagem pelo do Pinta', async () => {
    const convertImage = mock(async () => ({
      dataUrl: 'data:image/png;base64,A',
      width: 1,
      height: 1,
    }))
    const convertModel = mock(async (_scene: unknown, slot: string) => ({
      kind: 'model3d' as const,
      dataUrl: GLB,
      originalFileName: `${slot}.glb`,
    }))
    const art = await loadLessonArt(
      async () => ({
        slots: [
          {
            name: 'desenho',
            mode: 'add',
            replaces: null,
            asset: { pinta: true },
            assetKind: 'image',
          },
          {
            name: 'nave',
            mode: 'add',
            replaces: null,
            asset: { formatVersion: 2 },
            assetKind: 'model3d',
          },
          { name: 'vazia', mode: 'add', replaces: null, asset: null, assetKind: null },
        ],
      }),
      convertImage,
      {},
      convertModel,
    )
    expect(convertImage).toHaveBeenCalledTimes(1)
    expect(convertModel).toHaveBeenCalledWith({ formatVersion: 2 }, 'nave')
    expect(art.failed).toBe(false)
    expect(art.failedModel === undefined).toBe(true)
    expect(art.slots.map((s) => (s.image ? (s.image.kind ?? 'image') : null))).toEqual([
      'image',
      'model3d',
      null,
    ])
  })

  test('o modelo que não chegou agora deixa a vaga vazia e liga o recado passageiro', async () => {
    const vaga = { name: 'nave', mode: 'add' as const, replaces: null, asset: {} }
    const art = await loadLessonArt(
      async () => ({ slots: [{ ...vaga, assetKind: 'model3d' }] }),
      async () => null,
      {},
      async () => null,
    )
    expect(art.slots[0]?.image).toBe(null)
    expect(art.failed).toBe(false)
    expect(art.failedModel).toBe('temporary')
    // A conversão que LANÇA (o chunk do Molda não baixou, o worker caiu) também é passageira.
    const lancou = await loadLessonArt(
      async () => ({ slots: [{ ...vaga, assetKind: 'model3d' }] }),
      async () => null,
      {},
      async () => {
        throw new Error('rede')
      },
    )
    expect(lancou.failedModel).toBe('temporary')
  })

  test('o modelo que nunca vira GLB (teto, codificador, documento que não abre) é definitivo e vence', async () => {
    const vaga = (name: string) => ({
      name,
      mode: 'add' as const,
      replaces: null,
      asset: { name },
      assetKind: 'model3d' as const,
    })
    const art = await loadLessonArt(
      async () => ({ slots: [vaga('passageira'), vaga('grande')] }),
      async () => null,
      {},
      async (scene) => ((scene as { name: string }).name === 'grande' ? 'unusable' : null),
    )
    expect(art.slots.map((slot) => slot.image)).toEqual([null, null])
    expect(art.failedModel).toBe('permanent')
  })

  test('add: o modelo entra como model3d com o nome da vaga, marcado como da aula', () => {
    const out = applyLessonArt(projeto(), [vagaModelo()])
    expect(out.assets?.[0]).toEqual({
      id: 'lesson-art-minha-nave',
      name: 'minha-nave',
      kind: 'model3d',
      dataUrl: GLB,
      originalFileName: 'minha-nave.glb',
      source: 'lesson-art',
    })
    // Sem mudança, o MESMO projeto volta.
    expect(applyLessonArt(out, [vagaModelo()])).toBe(out)
  })

  test('same() compara o tipo: uma imagem da aula com o nome da vaga não é trocada por modelo', () => {
    const imagem = {
      id: 'lesson-art-minha-nave',
      name: 'minha-nave',
      kind: 'image' as const,
      dataUrl: GLB,
      width: 1,
      height: 1,
      source: 'lesson-art' as const,
    }
    const base = projeto([imagem])
    expect(applyLessonArt(base, [vagaModelo()])).toBe(base)
  })

  test('replace: só troca um modelo do jogo, mantendo id e nome', () => {
    const doJogo = {
      id: 'nave-do-jogo',
      name: 'nave',
      kind: 'model3d' as const,
      dataUrl: 'data:model/gltf-binary;base64,VELHO',
      originalFileName: 'nave.glb',
      source: 'library' as const,
    }
    const out = applyLessonArt(projeto([doJogo]), [
      vagaModelo({ mode: 'replace', replaces: 'nave' }),
    ])
    expect(out.assets?.[0]).toMatchObject({
      id: 'nave-do-jogo',
      name: 'nave',
      kind: 'model3d',
      dataUrl: GLB,
      source: 'lesson-art',
    })
  })

  test('o teto de materiais do Estúdio vale para o modelo também', () => {
    const tooBig = mock(() => {})
    const base = projeto()
    expect(
      applyLessonArt(base, [vagaModelo()], {
        maxAssetsTotalChars: GLB.length - 1,
        onTooBig: tooBig,
      }),
    ).toBe(base)
    expect(tooBig).toHaveBeenCalledWith('minha-nave')
  })
})
