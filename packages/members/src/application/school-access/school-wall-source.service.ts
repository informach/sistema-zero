import { DomainError, ValidationError } from '@sistemazero/core/errors'
import {
  SCHOOL_WALL_SOURCES_MAX,
  type SchoolWallSourceKey,
  type SchoolWallSourcesView,
} from '@sistemazero/core/institutions'
import { STUDIO_RECORDED_VOICE_VIEWER_REFUSAL } from '@sistemazero/core/studio/recorded-voice'
import { STUDIO_UNRELEASED_EXTENSION_REFUSAL } from '@sistemazero/core/studio/unreleased-extensions'
import { z } from 'zod'
import {
  isSchoolWallSourceRecord,
  type SchoolWallSourceReader,
  type SchoolWallSourceRecord,
} from '../../domain/ports/school-wall-source.port'

/** 409 `SCHOOL_WALL_SOURCE_CHANGED`: o jogo de agora não é a versão pedida (ou sumiu). */
export class SchoolWallSourceChangedError extends DomainError {
  readonly code = 'SCHOOL_WALL_SOURCE_CHANGED'
  constructor() {
    super('O jogo mudou depois do envio ou não está mais guardado.')
  }
}

/**
 * D2: 409 `SCHOOL_WALL_UNRELEASED_EXTENSION`: o jogo usa uma extensão ainda em construção (hoje, o
 * Multiplayer escondido, que só a equipe instala). Não vai ao mural nem ganha ambiente nele.
 */
export class SchoolWallUnreleasedExtensionError extends DomainError {
  readonly code = 'SCHOOL_WALL_UNRELEASED_EXTENSION'
  constructor() {
    super(STUDIO_UNRELEASED_EXTENSION_REFUSAL)
  }
}

/**
 * Proteção do menor (07/12/2026): 409 `SCHOOL_WALL_RECORDED_VOICE`, o jogo tem a voz gravada da
 * criança (as falas da Cena Viva) e não ganha ambiente no mural. O BFF já recusa antes (defesa em
 * profundidade); quem pede o ambiente só vê o jogo, então a frase é a neutra (a de quem só vê).
 */
export class SchoolWallRecordedVoiceError extends DomainError {
  readonly code = 'SCHOOL_WALL_RECORDED_VOICE'
  constructor() {
    super(STUDIO_RECORDED_VOICE_VIEWER_REFUSAL)
  }
}

const Uuid = z.uuid().transform((value) => value.toLowerCase())
const Key = z.strictObject({ profileId: Uuid, lessonId: Uuid, blockId: Uuid })
const SourcesBody = z.strictObject({ items: z.array(Key).min(1).max(SCHOOL_WALL_SOURCES_MAX) })
const DownloadBody = z.strictObject({
  profileId: Uuid,
  lessonId: Uuid,
  blockId: Uuid,
  revision: z.number().int().positive(),
  contentFingerprint: z.string().regex(/^v[12]:[a-f0-9]{64}$/),
})

/**
 * O que o BFF lê para abrir o jogo aprovado de um colega: a revisão confirmada, as partes e a
 * geração do autor (o BFF deriva sozinho os endereços e confere os bytes contra a impressão).
 */
export interface SchoolWallDownloadView {
  profileId: string
  lessonId: string
  blockId: string
  item: {
    revision: number
    contentFingerprint: string
    formatVersion: number
    kind: string
    bytes: number
  }
  storageRef: string
  parts: SchoolWallSourceRecord['parts']
  generationCreatedAt: string
}

/**
 * C4 (Sistema Zero Escola, S03): a fonte do jogo para o mural da escola, só para o serviço das
 * escolas (que já resolveu a autoridade de agora). O Members não decide quem vê: só atesta que o
 * jogo do autor naquele bloco é o objeto canônico confirmado do rascunho da aula, numa aula
 * publicada com a vitrine ligada, e devolve a revisão e a impressão de agora.
 *
 * - `sources`: até `SCHOOL_WALL_SOURCES_MAX` jogos de uma vez, na ordem do pedido.
 * - `download`: só a versão pedida (a mesma revisão e a mesma impressão); outra é 409.
 *
 * Revisão do D2: o bloco com a extensão em construção segue, para o serviço das escolas, como
 * antes (fonte `null` e o download "mudou"); só o ambiente do Python diz o motivo.
 */
export class SchoolWallSourceService {
  constructor(private readonly reader: SchoolWallSourceReader) {}

  async sources(body: unknown): Promise<SchoolWallSourcesView> {
    const parsed = SourcesBody.safeParse(body)
    if (!parsed.success) throw new ValidationError('Pedido das fontes do mural inválido.')
    const keys: SchoolWallSourceKey[] = parsed.data.items
    const records = await this.reader.read(keys)
    if (records.length !== keys.length) throw new SchoolWallSourceChangedError()
    return {
      items: keys.map((key, index) => {
        const record = records[index]
        return {
          ...key,
          source: isSchoolWallSourceRecord(record)
            ? {
                revision: record.revision,
                contentFingerprint: record.contentFingerprint,
                title: record.title,
              }
            : null,
        }
      }),
    }
  }

  async download(body: unknown): Promise<SchoolWallDownloadView> {
    const parsed = DownloadBody.safeParse(body)
    if (!parsed.success) throw new ValidationError('Pedido do jogo do mural inválido.')
    const { revision, contentFingerprint, ...key } = parsed.data
    const [record] = await this.reader.read([key])
    if (
      !isSchoolWallSourceRecord(record) ||
      record.revision !== revision ||
      record.contentFingerprint !== contentFingerprint
    )
      throw new SchoolWallSourceChangedError()
    return {
      ...key,
      item: {
        revision: record.revision,
        contentFingerprint: record.contentFingerprint,
        formatVersion: record.formatVersion,
        kind: record.kind,
        bytes: record.bytes,
      },
      storageRef: record.storageRef,
      parts: record.parts.map((part) => ({ ...part })),
      generationCreatedAt: record.generationCreatedAt,
    }
  }
}
