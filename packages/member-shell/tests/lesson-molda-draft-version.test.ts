import { afterEach, describe, expect, test } from 'bun:test'
import {
  ARQUITETO_FORMATO,
  CONSTRUTOR_FORMATO,
  INVENTOR_FORMATO,
  VISIONARIO_FORMATO,
} from '@sistemazero/core/creations/named-versions'
import { MOLDA_MAX_READ_VERSION } from '@sistemazero/molda/assets'
import {
  keepRemoteModelAsOther,
  type MoldaLessonStore,
  moldaDraftProducer,
} from '../src/components/molda/lesson-molda-draft'
import {
  LESSON_MOLDA_FORMAT_VERSION,
  LESSON_MOLDA_MAX_READ_VERSION,
  LessonDraftOutdatedError,
  type LessonDraftRemote,
  lessonMoldaDeclaredFormatVersion,
  lessonMoldaWriteFormatVersion,
} from '../src/lib/lesson-draft-cloud'

/**
 * O rascunho do Molda da aula (17/12/2026): até 16/12 a página declarava sempre 2 e recusava
 * baixar qualquer modelo acima de 2, então um modelo do Construtor (3) ou do Inventor (4) feito na
 * aula não voltava. Agora lê até o teto do Molda e declara a versão do documento, nunca abaixo do
 * passo publicado.
 */
const publicado = {
  construtor: CONSTRUTOR_FORMATO.grava,
  inventor: INVENTOR_FORMATO.grava,
  arquiteto: ARQUITETO_FORMATO.grava,
  visionario: VISIONARIO_FORMATO.grava,
}
afterEach(() => {
  CONSTRUTOR_FORMATO.grava = publicado.construtor
  INVENTOR_FORMATO.grava = publicado.inventor
  ARQUITETO_FORMATO.grava = publicado.arquiteto
  VISIONARIO_FORMATO.grava = publicado.visionario
})
// O Visionário fica no passo A nestes casos (o 6 tem o caso próprio no fim).
const passo = (construtor: boolean, inventor: boolean, arquiteto: boolean) => {
  CONSTRUTOR_FORMATO.grava = construtor
  INVENTOR_FORMATO.grava = inventor
  ARQUITETO_FORMATO.grava = arquiteto
  VISIONARIO_FORMATO.grava = false
}

function remoto(declarada: number | undefined, documento: unknown): LessonDraftRemote {
  return {
    revision: 3,
    ...(declarada === undefined ? {} : { formatVersion: declarada }),
    syncedAt: 1000,
    fingerprint: null,
    serverNow: 1000,
    load: async () => documento,
  }
}

function bancoFalso(wire?: Record<string, unknown>) {
  const gravados: unknown[] = []
  const store: MoldaLessonStore = {
    read: async () => (wire ? { wire, name: 'peca', updatedAt: 1000 } : null),
    write: async (raw) => {
      gravados.push(raw)
      return { wire: raw as Record<string, unknown>, name: 'peca', updatedAt: 1000 }
    },
  }
  return { store, gravados }
}

async function recusa(promessa: Promise<unknown>): Promise<unknown> {
  try {
    await promessa
    return null
  } catch (error) {
    return error
  }
}

describe('o teto de leitura do rascunho do Molda da aula', () => {
  test('é a cópia do teto do Molda', () => {
    expect(LESSON_MOLDA_MAX_READ_VERSION).toBe(MOLDA_MAX_READ_VERSION)
    expect(LESSON_MOLDA_MAX_READ_VERSION).toBe(6)
  })

  test('3, 4, 5 e 6 voltam da conta; 7 pede a página nova', async () => {
    for (const versao of [2, 3, 4, 5, 6]) {
      const { store, gravados } = bancoFalso()
      await keepRemoteModelAsOther({ backup: store }, remoto(versao, { formatVersion: versao }))
      expect(gravados).toEqual([{ formatVersion: versao }])
    }
    // Declarada acima do teto: nem baixa.
    let baixou = false
    const acima = remoto(LESSON_MOLDA_MAX_READ_VERSION + 1, {})
    acima.load = async () => {
      baixou = true
      return {}
    }
    const { store, gravados } = bancoFalso()
    expect(await recusa(keepRemoteModelAsOther({ backup: store }, acima))).toBeInstanceOf(
      LessonDraftOutdatedError,
    )
    expect(baixou).toBe(false)
    // Declarada dentro do teto, mas o JSON é de um editor mais novo.
    expect(
      await recusa(keepRemoteModelAsOther({ backup: store }, remoto(6, { formatVersion: 7 }))),
    ).toBeInstanceOf(LessonDraftOutdatedError)
    expect(gravados).toEqual([])
  })
})

describe('a versão que a subida declara', () => {
  test('o piso é o passo publicado, nunca o conteúdo', () => {
    passo(false, false, false)
    expect(lessonMoldaWriteFormatVersion()).toBe(LESSON_MOLDA_FORMAT_VERSION)
    passo(true, false, false)
    expect(lessonMoldaWriteFormatVersion()).toBe(3)
    passo(true, true, false)
    expect(lessonMoldaWriteFormatVersion()).toBe(4)
    passo(true, true, true)
    expect(lessonMoldaWriteFormatVersion()).toBe(5)
  })

  test('a do documento, sem descer do passo (a conta recusa quem declara menos)', () => {
    passo(false, false, false)
    expect(lessonMoldaDeclaredFormatVersion({ formatVersion: 2 })).toBe(2)
    expect(lessonMoldaDeclaredFormatVersion({ formatVersion: 4 })).toBe(4)
    passo(true, true, false)
    // Apagou as versões e o trabalho do Inventor: o JSON volta a 2, a declaração fica em 4.
    expect(lessonMoldaDeclaredFormatVersion({ formatVersion: 2 })).toBe(4)
    expect(lessonMoldaDeclaredFormatVersion({ formatVersion: 4 })).toBe(4)
    // Torto ou acima do teto: o passo.
    for (const torto of [
      null,
      {},
      { formatVersion: '3' },
      { formatVersion: 2.5 },
      { formatVersion: 9 },
    ])
      expect(lessonMoldaDeclaredFormatVersion(torto)).toBe(4)
  })

  test('o produtor declara pela mesma régua', async () => {
    passo(false, false, false)
    const { store } = bancoFalso({ formatVersion: 3, kind: 'scene' })
    expect((await moldaDraftProducer({ store })())?.formatVersion).toBe(3)
    passo(true, true, true)
    expect((await moldaDraftProducer({ store })())?.formatVersion).toBe(5)
  })

  test('Visionário: o passo B dele declara 6', async () => {
    passo(true, true, true)
    VISIONARIO_FORMATO.grava = true
    expect(lessonMoldaWriteFormatVersion()).toBe(6)
    expect(lessonMoldaDeclaredFormatVersion({ formatVersion: 2 })).toBe(6)
    const { store } = bancoFalso({ formatVersion: 3, kind: 'scene' })
    expect((await moldaDraftProducer({ store })())?.formatVersion).toBe(6)
  })
})
