import {
  isSchoolWallCursor,
  normalizeSchoolWallQuery,
  normalizeSchoolWallReason,
  SCHOOL_WALL_AUTHORS_MAX,
  SCHOOL_WALL_DECISIONS,
  SCHOOL_WALL_POST_STATUSES,
  SCHOOL_WALL_TITLE_MAX,
  type SchoolWallHubCounts,
  type SchoolWallHubPage,
  type SchoolWallHubPost,
} from '@sistemazero/core/institutions'
import { z } from 'zod'
import { ValidationError } from '../../domain/shared/errors'
import type { SchoolWallRepository } from '../../domain/space/school-wall'

const Uuid = z.uuid().transform((value) => value.toLowerCase())
const Fingerprint = z.string().regex(/^v[12]:[a-f0-9]{64}$/)
const Revision = z.number().int().positive().max(2_147_483_647)
const Authors = z
  .array(Uuid)
  .max(SCHOOL_WALL_AUTHORS_MAX)
  .transform((ids) => [...new Set(ids)])
const Role = z.enum(['gestao', 'coordenacao', 'professor'])

const SubmitSchema = z.strictObject({
  institutionId: Uuid,
  profileId: Uuid,
  classId: Uuid,
  lessonId: Uuid,
  blockId: Uuid,
  revision: Revision,
  contentFingerprint: Fingerprint,
  title: z
    .string()
    .transform((value) => value.normalize('NFC').replace(/\s+/g, ' ').trim())
    .pipe(z.string().min(1))
    .refine((value) => [...value].length <= SCHOOL_WALL_TITLE_MAX),
  requestId: Uuid,
})

const Statuses = z
  .array(z.enum(SCHOOL_WALL_POST_STATUSES))
  .min(1)
  .max(SCHOOL_WALL_POST_STATUSES.length)
  .transform((statuses) => [...new Set(statuses)])

const QuerySchema = z.strictObject({
  institutionId: Uuid,
  authors: Authors,
  statuses: Statuses,
  postId: Uuid.optional(),
  q: z.string().max(200).optional(),
  // Revisão do C4: o cursor torto é 400, nunca "sem cursor" (a primeira página de novo).
  cursor: z.string().refine(isSchoolWallCursor).optional(),
  latestPerGame: z.boolean().optional(),
  limit: z.number().int().min(1).max(100),
})

const CountSchema = z.strictObject({
  institutionId: Uuid,
  authors: Authors,
  statuses: Statuses,
})

const DecideSchema = z.strictObject({
  institutionId: Uuid,
  postId: Uuid,
  authors: Authors,
  decision: z.enum(SCHOOL_WALL_DECISIONS),
  revision: Revision,
  contentFingerprint: Fingerprint,
  reason: z.string().max(2000).nullable(),
  actor: z.strictObject({ accountId: Uuid, role: Role }),
})

const WithdrawSchema = z.strictObject({
  institutionId: Uuid,
  postId: Uuid,
  profileId: Uuid,
})

function parse<S extends z.ZodType>(schema: S, body: unknown, message: string): z.output<S> {
  const parsed = schema.safeParse(body)
  if (!parsed.success) throw new ValidationError(message)
  return parsed.data
}

/**
 * C4 (Sistema Zero Escola, S03): o mural da escola no hub. Só o serviço das escolas chega aqui
 * (`/hub/internal/school-wall/*`, HMAC do consumidor `institutions` pela borda), já com a
 * autoridade de agora resolvida: a escola, o perfil do aluno ou a pessoa da equipe e a lista de
 * autores que essa autoridade alcança. O hub guarda o envio e a decisão e só filtra pelo que veio.
 *
 * - O título vem da aula (lido no Members pelo serviço das escolas): a criança não escreve.
 * - A decisão prende a revisão e a impressão do jogo. Aprovar não guarda motivo.
 */
export class SchoolWallService {
  constructor(
    private readonly repo: SchoolWallRepository,
    private readonly clock: () => Date,
    private readonly newId: () => string,
  ) {}

  submit(body: unknown): Promise<{ post: SchoolWallHubPost; created: boolean }> {
    const input = parse(SubmitSchema, body, 'Envio ao mural inválido.')
    return this.repo.submit({ ...input, id: this.newId(), now: this.clock() })
  }

  query(body: unknown): Promise<SchoolWallHubPage> {
    const input = parse(QuerySchema, body, 'Consulta do mural inválida.')
    const q = normalizeSchoolWallQuery(input.q)
    return this.repo.query({
      institutionId: input.institutionId,
      authors: input.authors,
      statuses: input.statuses,
      limit: input.limit,
      ...(input.postId ? { postId: input.postId } : {}),
      ...(q ? { q } : {}),
      ...(input.cursor ? { cursor: input.cursor } : {}),
      ...(input.latestPerGame ? { latestPerGame: true } : {}),
    })
  }

  /** Revisão do C4: a conta exata por autor (o P1 e o P2), com o mesmo filtro da consulta. */
  count(body: unknown): Promise<SchoolWallHubCounts> {
    const input = parse(CountSchema, body, 'Conta do mural inválida.')
    return this.repo.count(input)
  }

  decide(body: unknown): Promise<SchoolWallHubPost> {
    const input = parse(DecideSchema, body, 'Decisão do mural inválida.')
    const reason = normalizeSchoolWallReason(input.reason)
    if (reason === undefined) throw new ValidationError('O motivo passou do tamanho.')
    return this.repo.decide({
      ...input,
      reason: input.decision === 'aprovar' ? null : reason,
      now: this.clock(),
    })
  }

  withdraw(body: unknown): Promise<SchoolWallHubPost> {
    const input = parse(WithdrawSchema, body, 'Pedido do mural inválido.')
    return this.repo.withdraw({ ...input, now: this.clock() })
  }
}
