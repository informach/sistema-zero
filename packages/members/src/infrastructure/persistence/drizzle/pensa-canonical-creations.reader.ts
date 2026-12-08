import { canonicalCreationObjectKey } from '@sistemazero/core/creations/canonical-object-retirement'
import type { LearningStorageIdentity } from '@sistemazero/core/learning-identity'
import { and, desc, eq } from 'drizzle-orm'
import {
  type CreationDownloadTicket,
  projectCreationDownload,
} from '../../../application/creations/creation-application-rules'
import type {
  CreationRecord,
  CreationSummary,
  CreationTool,
} from '../../../domain/creations/creation'
import { aliveCommittedCreations } from './creation-draft-state-store'
import { canonicalCreationSqlStore } from './creation-sql-store'
import { readCreationRecord } from './creations.repository'
import type { Database } from './db'
import { learningAudience, learningSubjectCoordinates } from './learning-subject-coordinates'
import { assertIndividualPinta } from './pinta-causal-scope'
import { learningCreations } from './schema'

/**
 * Virada, lote V6b: o que o contexto da equipe do Pensa lê do armazenamento canônico, com a fonte em
 * `canonical` (o contexto da IA, as listas de artes, o jogo e a baixa de uma arte entregue). Os
 * mesmos recortes das leituras V1 de antes (`CreationsRepository.list`/`get` e
 * `GetCreationDownloadService`), pela seleção canônica do sujeito; as chaves do R2 pelas funções
 * fixas do core (`canonicalCreationObjectKey`). Quem escolhe o modo é a carga do projeto.
 */
export class DrizzlePensaCanonicalCreations {
  constructor(private readonly db: Database) {}

  /** As criações vivas e confirmadas da ferramenta, as mais novas primeiro (até 200). */
  async list(identity: LearningStorageIdentity, tool: CreationTool): Promise<CreationSummary[]> {
    const selection = canonicalCreationSqlStore(identity),
      owner = learningSubjectCoordinates(identity),
      audience = learningAudience(identity.kind)
    const rows = await this.db
      .select({
        tool: learningCreations.tool,
        itemId: learningCreations.itemId,
        name: learningCreations.name,
        kind: learningCreations.kind,
        itemUpdatedAt: learningCreations.itemUpdatedAt,
        revision: learningCreations.revision,
        formatVersion: learningCreations.formatVersion,
        bytes: learningCreations.bytes,
        thumb: learningCreations.thumb,
        syncedAt: learningCreations.syncedAt,
        deletedAt: learningCreations.deletedAt,
      })
      .from(learningCreations)
      .where(
        and(
          eq(learningCreations.userId, owner.userId),
          eq(learningCreations.audience, audience),
          eq(learningCreations.tool, tool),
          aliveCommittedCreations(selection),
        ),
      )
      .orderBy(desc(learningCreations.itemUpdatedAt))
      .limit(200)
    await assertIndividualPinta(this.db, owner.userId, audience, tool, undefined, selection)
    return rows.map((row) => {
      const summary: CreationSummary = { ...row }
      if (row.deletedAt === null) delete summary.deletedAt
      return summary
    })
  }

  get(
    identity: LearningStorageIdentity,
    tool: CreationTool,
    itemId: string,
  ): Promise<CreationRecord | null> {
    const owner = learningSubjectCoordinates(identity)
    return readCreationRecord(
      this.db,
      owner.userId,
      tool,
      itemId,
      learningAudience(identity.kind),
      canonicalCreationSqlStore(identity),
    )
  }

  /** O bilhete de baixa: o arquivo principal da linha e as partes nos endereços canônicos. */
  async download(
    identity: LearningStorageIdentity,
    tool: CreationTool,
    itemId: string,
  ): Promise<CreationDownloadTicket> {
    const owner = learningSubjectCoordinates(identity)
    return projectCreationDownload(await this.get(identity, tool, itemId), tool, itemId, {
      userId: owner.userId,
      audience: learningAudience(identity.kind),
      physicalKey: (key) => canonicalCreationObjectKey(identity, key),
    })
  }
}
