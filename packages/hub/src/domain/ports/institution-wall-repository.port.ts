import type {
  InstitutionKind,
  InstitutionWallStatus,
  WallSegment,
} from '@sistemazero/core/institutions'

/** O servidor de uma instituição como a sincronização o enxerga (lote 17). */
export interface InstitutionWallRecord {
  spaceId: string
  slug: string
  /** A última sincronização aplicada (ms do pedido no `institutions`). */
  syncVersion: number
}

export interface CreateInstitutionWallInput {
  spaceId: string
  slug: string
  institutionId: string
  kind: InstitutionKind
  name: string
  status: Extract<InstitutionWallStatus, 'em_uso' | 'pausada'>
  open: boolean
  version: number
  channels: ReadonlyArray<{ id: string; slug: string; name: string; segment: WallSegment | null }>
  now: Date
}

export interface UpdateInstitutionWallInput {
  spaceId: string
  kind: InstitutionKind
  name: string
  status: InstitutionWallStatus
  open: boolean
  version: number
  now: Date
}

/** O que a sincronização faz DENTRO da transação, com o servidor travado. */
export interface InstitutionWallTransaction {
  /** O servidor da instituição com `FOR UPDATE` (ou `null` quando ainda não nasceu). */
  findByInstitution(institutionId: string): Promise<InstitutionWallRecord | null>
  /** Cria o servidor (marca `instituicao`, acesso "ninguém") e os canais. */
  createWall(input: CreateInstitutionWallInput): Promise<void>
  /** Nome, tipo, situação (`encerrada` → servidor arquivado), interruptor e versão. */
  updateWall(input: UpdateInstitutionWallInput): Promise<void>
  /** Troca a lista inteira de participantes (só a clínica tem; nas outras, vazia). */
  replaceParticipants(spaceId: string, profileIds: readonly string[], now: Date): Promise<void>
}

/**
 * Persistência do mural de cada instituição (Famílias e Escolas, lote 17). A sincronização roda
 * numa transação por instituição (trava por instituição + `FOR UPDATE` do servidor), e o acesso
 * lê o participante fora dela.
 */
export interface InstitutionWallRepository {
  inTransaction<T>(
    institutionId: string,
    work: (tx: InstitutionWallTransaction) => Promise<T>,
  ): Promise<T>
  /** O perfil está em `wall_participants` deste servidor (a clínica). */
  isParticipant(spaceId: string, profileId: string): Promise<boolean>
}
