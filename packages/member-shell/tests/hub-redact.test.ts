import { describe, expect, test } from 'bun:test'
import {
  attachAdultPublicIdentities,
  attachAuthorAvatars,
  collectAuthorIds,
  redactAuthors,
} from '../src/lib/hub-redact'

const ME = 'user-me'
const OTHER = 'user-other'

describe('redactAuthors', () => {
  test('item único: mantém o authorId do PRÓPRIO viewer', () => {
    const out = redactAuthors({ id: 't1', authorId: ME, isOwn: true, title: 'oi' }, ME)
    expect(out.authorId).toBe(ME)
  })

  test('item único: redige (null) o authorId de TERCEIRO, preservando o resto', () => {
    const out = redactAuthors({ id: 't1', authorId: OTHER, title: 'oi' }, ME)
    expect(out.authorId).toBeNull()
    expect(out.title).toBe('oi')
  })

  test('viewer null (sem sessão) → redige TUDO, inclusive o que seria próprio', () => {
    expect(redactAuthors({ authorId: ME }, null).authorId).toBeNull()
    expect(redactAuthors({ authorId: OTHER }, null).authorId).toBeNull()
  })

  test('página: redige cada item e preserva os metadados do cursor', () => {
    const out = redactAuthors(
      {
        items: [
          { id: 'a', authorId: ME, isOwn: true },
          { id: 'b', authorId: OTHER },
        ],
        nextCursor: 'cur',
        hasMore: true,
      },
      ME,
    )
    expect(out.items[0]?.authorId).toBe(ME)
    expect(out.items[1]?.authorId).toBeNull()
    expect(out.nextCursor).toBe('cur')
    expect(out.hasMore).toBe(true)
  })

  test('envelope de erro (sem authorId/items) passa intacto', () => {
    const err = { error: { code: 'POSTING_NOT_ALLOWED' } }
    expect(redactAuthors(err, ME)).toEqual(err)
  })

  test('body null/undefined/primitivo → devolve como veio', () => {
    expect(redactAuthors(null, ME)).toBeNull()
    expect(redactAuthors(undefined, ME)).toBeUndefined()
    expect(redactAuthors('x', ME)).toBe('x')
  })

  test('NÃO muta o input ao redigir (cópia rasa, original intacto)', () => {
    const input = { authorId: OTHER }
    const out = redactAuthors(input, ME)
    expect(input.authorId).toBe(OTHER)
    expect(out).not.toBe(input)
  })

  test('item já do viewer volta por referência (sem cópia desnecessária)', () => {
    const input = { authorId: ME, isOwn: true }
    expect(redactAuthors(input, ME)).toBe(input)
  })

  test('vitrine: autor terceiro privado perde authorId e authorDisplayName', () => {
    const out = redactAuthors(
      {
        id: 'p1',
        authorId: OTHER,
        isShowcase: true,
        authorPublic: false,
        authorDisplayName: 'Sofia',
        title: 'Meu Jogo',
      },
      ME,
    ) as {
      authorId: string | null
      authorProfileId?: string | null
      authorDisplayName?: string | null
      title: string
    }
    expect(out.authorId).toBeNull()
    expect(out.authorProfileId).toBeNull()
    expect(out.authorDisplayName).toBeNull()
    expect(out.title).toBe('Meu Jogo')
  })

  test('vitrine do Estúdio: o playId sobrevive à redação (alimenta o "Acessar")', () => {
    const out = redactAuthors(
      { id: 'p1', authorId: OTHER, isShowcase: true, playId: 'play-uuid' },
      ME,
    )
    expect(out.authorId).toBeNull()
    expect(out.playId).toBe('play-uuid')
  })

  test('playsCount e challengeKey (estruturais) sobrevivem à redação', () => {
    const out = redactAuthors(
      {
        id: 'p1',
        authorId: OTHER,
        isShowcase: true,
        playId: 'play-uuid',
        playsCount: 42,
        challengeKey: 'm:2026-07',
      },
      ME,
    )
    expect(out.authorId).toBeNull()
    expect(out.playsCount).toBe(42)
    expect(out.challengeKey).toBe('m:2026-07')
  })

  test('studioMeta (estrutural — selo de nível do remix) sobrevive à redação', () => {
    const out = redactAuthors(
      {
        id: 'p1',
        authorId: OTHER,
        isShowcase: true,
        playId: 'play-uuid',
        studioMeta: { pro: false, extensions: ['world-3d'] },
      },
      ME,
    )
    expect(out.authorId).toBeNull()
    expect(out.studioMeta).toEqual({ pro: false, extensions: ['world-3d'] })
  })

  test('autor PÚBLICO (opt-in dos pais): expõe authorProfileId (alvo do link) + nome', () => {
    const out = redactAuthors(
      {
        id: 't1',
        authorId: OTHER as string | null,
        authorKind: 'learner_profile',
        authorPublic: true,
        authorDisplayName: 'Lia',
      },
      ME,
    ) as { authorId: string | null; authorProfileId?: string | null; authorDisplayName?: string }
    // authorId cru some, mas o id do perfil sai como alvo do link p/ /crianca/[id].
    expect(out.authorId).toBeNull()
    expect(out.authorProfileId).toBe(OTHER)
    expect(out.authorDisplayName).toBe('Lia')
  })

  test('autor NÃO público: sem authorProfileId e sem authorDisplayName', () => {
    const out = redactAuthors(
      {
        id: 't1',
        authorId: OTHER as string | null,
        authorKind: 'learner_profile',
        authorPublic: false,
        authorDisplayName: 'Lia',
      },
      ME,
    ) as {
      authorId: string | null
      authorProfileId?: string | null
      authorDisplayName?: string | null
    }
    expect(out.authorId).toBeNull()
    expect(out.authorProfileId).toBeNull()
    expect(out.authorDisplayName).toBeNull()
  })

  test('autor público SENDO o próprio viewer → volta intacto (a UI mostra "Você", sem link)', () => {
    const input = {
      authorId: ME,
      isOwn: true,
      authorKind: 'learner_profile',
      authorPublic: true,
      authorDisplayName: 'Eu',
    }
    expect(redactAuthors(input, ME)).toBe(input)
  })

  // ── revealNames (Clube kids): 1º nome de TODOS, link ainda gated no opt-in ──
  test('revealNames: autor NÃO público mantém o 1º nome, mas SEM authorProfileId (link)', () => {
    const out = redactAuthors(
      {
        id: 't1',
        authorId: OTHER as string | null,
        authorKind: 'learner_profile',
        authorPublic: false,
        authorDisplayName: 'Lia',
      },
      ME,
      true,
    ) as {
      authorId: string | null
      authorProfileId?: string | null
      authorDisplayName?: string | null
    }
    expect(out.authorId).toBeNull() // id cru segue redigido
    expect(out.authorDisplayName).toBe('Lia') // nome revelado (kids)
    expect(out.authorProfileId).toBeNull() // link ao perfil público SÓ com opt-in
  })

  test('revealNames: autor público mantém nome E o alvo do link (authorProfileId)', () => {
    const out = redactAuthors(
      {
        id: 't1',
        authorId: OTHER as string | null,
        authorKind: 'learner_profile',
        authorPublic: true,
        authorDisplayName: 'Lia',
      },
      ME,
      true,
    ) as { authorId: string | null; authorProfileId?: string | null; authorDisplayName?: string }
    expect(out.authorProfileId).toBe(OTHER)
    expect(out.authorDisplayName).toBe('Lia')
  })
})

describe('collectAuthorIds', () => {
  test('coleta os authorId CRUS distintos de uma página (ignora null/ausente)', () => {
    const ids = collectAuthorIds({
      items: [{ authorId: ME }, { authorId: OTHER }, { authorId: OTHER }, { authorId: null }, {}],
    })
    expect([...ids].sort()).toEqual([ME, OTHER].sort())
  })

  test('item único / envelope de erro / primitivo → não explode', () => {
    expect([...collectAuthorIds({ authorId: OTHER })]).toEqual([OTHER])
    expect([...collectAuthorIds({ error: { code: 'X' } })]).toEqual([])
    expect([...collectAuthorIds(null)]).toEqual([])
  })
})

describe('attachAuthorAvatars', () => {
  const AVATARS = {
    [ME]: { photoUrl: 'https://r2/me.webp' },
    [OTHER]: { photoUrl: 'https://r2/other.webp' },
  }

  test('anexa o avatar pelo authorId CRU; sobrevive à redação posterior', () => {
    const enriched = attachAuthorAvatars(
      { id: 't', authorId: OTHER, authorKind: 'learner_profile' },
      AVATARS,
    ) as {
      authorAvatarUrl?: string | null
    }
    expect(enriched.authorAvatarUrl).toBe('https://r2/other.webp')
    expect(enriched).not.toHaveProperty('authorLevel')
    // Depois de redigir, o avatar continua (é estrutural, `...item`).
    const redacted = redactAuthors(enriched, ME, true) as {
      authorId: string | null
      authorAvatarUrl?: string | null
    }
    expect(redacted.authorId).toBeNull()
    expect(redacted.authorAvatarUrl).toBe('https://r2/other.webp')
  })

  test('página: enriquece cada item; autor fora do mapa fica intacto', () => {
    const out = attachAuthorAvatars(
      {
        items: [
          { authorId: ME, authorKind: 'learner_profile' },
          { authorId: 'desconhecido', authorKind: 'unknown' },
        ],
      },
      AVATARS,
    ) as { items: { authorAvatarUrl?: string | null }[] }
    expect(out.items[0]?.authorAvatarUrl).toBe('https://r2/me.webp')
    expect(out.items[1]?.authorAvatarUrl).toBeUndefined()
  })
})

test('apelido público qualificado não é substituído pelo nome legado do Members', () => {
  const row = {
    authorId: OTHER,
    authorKind: 'adult_account',
    authorPublic: true,
    authorDisplayName: 'Lua Criadora',
  }
  const metadata = {
    nickname: 'Lua Atual',
    displayName: 'Mariana Costa Nome Privado',
    photoUrl: 'https://cdn/avatar.png',
  }
  const result = attachAdultPublicIdentities(row, new Map([[OTHER, metadata]]))
  expect(result).toMatchObject({ authorDisplayName: 'Lua Atual', authorPublic: true })
  expect(JSON.stringify(result)).not.toContain(metadata.displayName)
  expect(
    attachAdultPublicIdentities(row, new Map([[OTHER, { ...metadata, nickname: null }]])),
  ).toMatchObject({ authorDisplayName: 'Criador(a)' })
})

test('perfil adulto privado não volta a ser público por snapshot antigo do Hub', () => {
  const snapshot = {
    authorId: OTHER,
    authorKind: 'adult_account',
    authorPublic: true,
    authorDisplayName: 'Nome antigo',
  }
  expect(redactAuthors(attachAdultPublicIdentities(snapshot, new Map()), ME)).toMatchObject({
    authorId: null,
    authorPublic: false,
    authorProfileId: null,
    authorDisplayName: null,
  })
  expect(
    redactAuthors(
      attachAdultPublicIdentities(snapshot, new Map([[OTHER, { nickname: 'Nome escolhido' }]])),
      ME,
      false,
      'adult_account',
    ),
  ).toMatchObject({
    authorId: null,
    authorPublic: true,
    authorProfileId: OTHER,
    authorDisplayName: 'Nome escolhido',
    authorAvatarUrl: null,
  })
})

test('adulto: foto só de quem mostra o perfil, nunca de um retrato antigo do Hub; sem etapa', () => {
  const page = {
    items: [
      {
        authorId: OTHER,
        authorKind: 'adult_account',
        authorPublic: true,
        authorAvatarUrl: 'https://cdn/velha.png',
      },
      { authorId: 'user-public', authorKind: 'adult_account' },
    ],
  }
  const out = attachAdultPublicIdentities(
    page,
    new Map([['user-public', { nickname: 'Ana', photoUrl: 'https://cdn/ana.png' }]]),
  ) as { items: Record<string, unknown>[] }
  expect(out.items[0]).toMatchObject({ authorPublic: false, authorAvatarUrl: null })
  expect(out.items[1]).toMatchObject({
    authorPublic: true,
    authorDisplayName: 'Ana',
    authorAvatarUrl: 'https://cdn/ana.png',
  })
  // O adulto é da faixa Realizador (lote FA): nenhuma etapa da Jornada adulta vai ao Mural.
  expect(out.items.some((item) => 'authorJourney' in item)).toBe(false)
})

test('UUID igual sozinho não marca posse e os diretórios não atravessam namespaces', () => {
  expect(
    redactAuthors({ authorId: ME, authorKind: 'adult_account', isOwn: false }, ME).authorId,
  ).toBeNull()
  const both = {
    items: [
      { authorId: ME, authorKind: 'adult_account' },
      { authorId: ME, authorKind: 'learner_profile' },
      { authorId: ME, authorKind: 'unknown' },
    ],
  }
  const enriched = attachAuthorAvatars(
    attachAdultPublicIdentities(
      both,
      new Map([[ME, { nickname: 'Adulto público', photoUrl: 'https://adult.test/photo' }]]),
    ),
    { [ME]: { photoUrl: 'https://child.test/avatar' } },
  )
  expect(enriched).toMatchObject({
    items: [
      { authorAvatarUrl: 'https://adult.test/photo' },
      { authorAvatarUrl: 'https://child.test/avatar' },
      { authorPublic: false, authorAvatarUrl: null },
    ],
  })
  expect([...collectAuthorIds(both, new Set(), 'learner_profile')]).toEqual([ME])
})

describe('o primeiro comentário dentro do post (cartão do Mural do Construtor)', () => {
  const viewer = '00000000-0000-4000-8000-000000000001'
  const autoraDoPost = '00000000-0000-4000-8000-000000000002'
  const comentarista = '00000000-0000-4000-8000-000000000003'
  const adulto = '00000000-0000-4000-8000-000000000004'
  const post = (comentario: Record<string, unknown>, authorId = autoraDoPost) => ({
    id: 't1',
    authorId,
    authorKind: 'learner_profile',
    isOwn: authorId === viewer,
    authorDisplayName: 'Léo',
    authorPublic: false,
    primeiroComentario: { id: 'c1', isOwn: false, texto: 'Gostei!', ...comentario },
  })

  test('no Kids o nome curto fica e o id cru some, até no post do próprio viewer', () => {
    for (const dono of [autoraDoPost, viewer]) {
      const out = redactAuthors(
        post(
          {
            authorId: comentarista,
            authorKind: 'learner_profile',
            authorDisplayName: 'Ana',
            authorPublic: false,
          },
          dono,
        ),
        viewer,
        true,
      )
      expect(out.primeiroComentario).toMatchObject({
        authorId: null,
        authorProfileId: null,
        authorDisplayName: 'Ana',
      })
    }
  })

  test('fora do Kids, nome só de quem mostra o perfil (a mesma régua dos comentários)', () => {
    const out = redactAuthors(
      post({
        authorId: comentarista,
        authorKind: 'learner_profile',
        authorDisplayName: 'Ana',
        authorPublic: false,
      }),
      viewer,
    )
    expect(out.primeiroComentario).toMatchObject({ authorId: null, authorDisplayName: null })
  })

  test('adulto do comentário: o nome vem do perfil que ele mostra agora; e o id entra no lote', () => {
    const body = {
      items: [
        post({
          authorId: adulto,
          authorKind: 'adult_account',
          authorDisplayName: 'Nome antigo',
          authorPublic: true,
        }),
      ],
    }
    expect([...collectAuthorIds(body, new Set(), 'adult_account')]).toEqual([adulto])
    const semOptIn = attachAdultPublicIdentities(body, new Map()) as typeof body
    expect(semOptIn.items[0]?.primeiroComentario).toMatchObject({
      authorDisplayName: null,
      authorPublic: false,
    })
    const comOptIn = attachAdultPublicIdentities(
      body,
      new Map([[adulto, { nickname: 'Tia Bia', photoUrl: 'https://a.test/f.png' }]]),
    ) as typeof body
    expect(comOptIn.items[0]?.primeiroComentario).toMatchObject({
      authorDisplayName: 'Tia Bia',
      authorPublic: true,
    })
  })

  test('o avatar do comentarista entra pelo id cru, antes da redação', () => {
    const out = attachAuthorAvatars(
      post({ authorId: comentarista, authorKind: 'learner_profile', authorDisplayName: 'Ana' }),
      { [comentarista]: { photoUrl: 'https://a.test/ana.png' } },
    )
    expect(out.primeiroComentario).toMatchObject({ authorAvatarUrl: 'https://a.test/ana.png' })
  })
})
