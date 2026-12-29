import { describe, expect, test } from 'bun:test'
import {
  appendStudioBlockVersion,
  STUDIO_BLOCK_VERSIONS_MAX,
  STUDIO_BLOCK_VERSIONS_MAX_CHARS,
  type StudioBlockVersion,
  StudioBlockVersionsSchema,
} from '../src/studio/block-versions'

/**
 * As versões nomeadas dos blocos dentro do projeto (Construtor e Explorador, 11/12/2026): a forma
 * que o documento guarda e os tetos (10 versões, 256 KB somados), tirando as mais antigas.
 */
const versao = (id: string, extra = ''): StudioBlockVersion => ({
  id,
  name: `Versão ${id}`,
  createdAt: 1_765_000_000_000,
  blocksState: { blocks: { languageVersion: 0, blocks: [] }, nota: extra },
})

describe('versões dos blocos no documento', () => {
  test('a forma: id, nome, data e os blocos; sem campo a mais nem id repetido', () => {
    expect(StudioBlockVersionsSchema.safeParse([versao('a'), versao('b')]).success).toBe(true)
    expect(StudioBlockVersionsSchema.safeParse([]).success).toBe(true)
    expect(StudioBlockVersionsSchema.safeParse([versao('a'), versao('a')]).success).toBe(false)
    expect(StudioBlockVersionsSchema.safeParse([{ ...versao('a'), extra: 1 }]).success).toBe(false)
    expect(StudioBlockVersionsSchema.safeParse([{ ...versao('a'), name: '  ' }]).success).toBe(
      false,
    )
    expect(
      StudioBlockVersionsSchema.safeParse([{ ...versao('a'), blocksState: null }]).success,
    ).toBe(false)
    expect(
      StudioBlockVersionsSchema.safeParse(
        Array.from({ length: STUDIO_BLOCK_VERSIONS_MAX + 1 }, (_, i) => versao(`v${i}`)),
      ).success,
    ).toBe(false)
  })

  test('guardar além dos tetos tira as mais antigas; uma versão grande demais não entra', () => {
    let lista: StudioBlockVersion[] = []
    for (let i = 0; i < STUDIO_BLOCK_VERSIONS_MAX + 2; i++)
      lista = appendStudioBlockVersion(lista, versao(`v${i}`)) ?? lista
    expect(lista).toHaveLength(STUDIO_BLOCK_VERSIONS_MAX)
    expect(lista[0]?.id).toBe('v2')
    expect(StudioBlockVersionsSchema.safeParse(lista).success).toBe(true)

    const grande = 'x'.repeat(STUDIO_BLOCK_VERSIONS_MAX_CHARS / 3)
    let pesadas: StudioBlockVersion[] = []
    for (const id of ['a', 'b', 'c', 'd'])
      pesadas = appendStudioBlockVersion(pesadas, versao(id, grande)) ?? pesadas
    expect(pesadas.map((v) => v.id)).toEqual(['c', 'd'])
    expect(
      appendStudioBlockVersion([], versao('enorme', 'x'.repeat(STUDIO_BLOCK_VERSIONS_MAX_CHARS))),
    ).toBeNull()
  })
})
