import { randomInt } from 'node:crypto'
import {
  type InstitutionContractMode,
  type InstitutionDetailView,
  type InstitutionKind,
  type InstitutionStaffEntryView,
  type InstitutionStatus,
  type InstitutionView,
  institutionMuralDefaultOn,
  isCreatableInstitutionContractMode,
  isCreatableInstitutionKind,
  isInstitutionKind,
  isInstitutionStatus,
  normalizeCnpj,
  normalizeInstitutionName,
  normalizeSchoolUnitName,
  normalizeStaffEntryReason,
} from '@sistemazero/core/institutions'
import {
  InstitutionNotFoundError,
  type InstitutionPatch,
  InstitutionValidationError,
  type StaffActor,
  type StaffInstitutionRepository,
} from '../domain/institution'

export interface CreateInstitutionInput {
  kind: string
  name: string
  contractModes: string[]
  document?: string | null
}

export interface UpdateInstitutionInput {
  name?: string
  status?: string
  contractModes?: string[]
  /** E2: o nome da unidade ("Unidade Centro"); `null` ou vazio apaga. */
  unitName?: string | null
}

/** Sem letras e números que se confundem lidos em voz alta (0/O, 1/I/L). */
const SUFFIX_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
const SLUG_ATTEMPTS = 8

function randomSuffix(length: number): string {
  let out = ''
  for (let i = 0; i < length; i++) out += SUFFIX_ALPHABET[randomInt(SUFFIX_ALPHABET.length)]
  return out
}

/** O nome em minúsculas, sem acento, só letras, números e hífen (o slug interno). */
export function slugFromName(name: string): string {
  const slug = name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48)
    .replace(/-+$/g, '')
  return slug.length >= 3 ? slug : `instituicao-${slug}`.replace(/-+$/g, '')
}

/** E1: o Sistema Zero atende só escolas (a clínica e a parceira antigas ficam como histórico). */
const ONLY_SCHOOLS = 'O Sistema Zero atende só escolas.'

/**
 * Os modos de contratação que a escola pode ter (E1: só a grade). A instituição antiga que não é
 * escola não muda de modo.
 */
function contractModes(kind: InstitutionKind, raw: string[]): InstitutionContractMode[] {
  if (!isCreatableInstitutionKind(kind)) throw new InstitutionValidationError(ONLY_SCHOOLS)
  const modes = [...new Set(raw)]
  if (modes.length === 0)
    throw new InstitutionValidationError('Escolha como a instituição contrata.')
  const out: InstitutionContractMode[] = []
  for (const mode of modes) {
    if (!isCreatableInstitutionContractMode(mode))
      throw new InstitutionValidationError('A escola contrata pela grade.')
    out.push(mode)
  }
  return out
}

/** E2: o nome da unidade, só na escola. Vazio ou `null` apaga. */
function unitName(kind: InstitutionKind, raw: string | null): string | null {
  if (!isCreatableInstitutionKind(kind)) throw new InstitutionValidationError(ONLY_SCHOOLS)
  if (raw === null || !raw.trim()) return null
  const name = normalizeSchoolUnitName(raw)
  if (!name)
    throw new InstitutionValidationError('O nome da unidade precisa ter de 2 a 120 caracteres.')
  return name
}

export interface InstitutionAdminOptions {
  /**
   * Lote 17: o empurrão da sincronização do mural ao hub DEPOIS do commit (melhor esforço; nunca
   * lança). Mudar o nome ou a situação muda o mural da instituição.
   */
  syncMural?: (institutionId: string) => Promise<unknown>
}

/** O que a equipe do Sistema Zero faz com as instituições (Admin, grupo Instituições). */
export class InstitutionAdminService {
  constructor(
    private readonly repo: StaffInstitutionRepository,
    private readonly opts: InstitutionAdminOptions = {},
  ) {}

  async create(input: CreateInstitutionInput, actor: StaffActor): Promise<InstitutionView> {
    if (!isInstitutionKind(input.kind)) throw new InstitutionValidationError('Tipo inválido.')
    if (!isCreatableInstitutionKind(input.kind)) throw new InstitutionValidationError(ONLY_SCHOOLS)
    const name = normalizeInstitutionName(input.name)
    if (!name) throw new InstitutionValidationError('O nome precisa ter de 2 a 160 caracteres.')
    const modes = contractModes(input.kind, input.contractModes)
    let document: string | null = null
    if (input.document?.trim()) {
      document = normalizeCnpj(input.document)
      if (!document) throw new InstitutionValidationError('CNPJ inválido.')
    }
    const base = slugFromName(name)
    for (let attempt = 0; attempt < SLUG_ATTEMPTS; attempt++) {
      const slug = attempt === 0 ? base : `${base}-${randomSuffix(4).toLowerCase()}`
      const created = await this.repo.createInstitution({
        kind: input.kind,
        name,
        slug,
        contractModes: modes,
        document,
        createdBy: actor.id,
        // Lote 17 (regra 10): a escola nasce com o mural ligado.
        muralOn: institutionMuralDefaultOn(input.kind),
      })
      if (created) return created
    }
    throw new Error('Não foi possível escolher um endereço interno para a instituição')
  }

  list(filter: { kind?: string } = {}): Promise<InstitutionView[]> {
    if (filter.kind !== undefined && !isInstitutionKind(filter.kind)) {
      throw new InstitutionValidationError('Tipo inválido.')
    }
    return this.repo.listInstitutions({ kind: filter.kind as InstitutionKind | undefined })
  }

  async get(id: string): Promise<InstitutionDetailView> {
    const found = await this.repo.findInstitution(id)
    if (!found) throw new InstitutionNotFoundError()
    return found
  }

  async update(id: string, input: UpdateInstitutionInput): Promise<InstitutionView> {
    const patch: InstitutionPatch = {}
    if (input.name !== undefined) {
      const name = normalizeInstitutionName(input.name)
      if (!name) throw new InstitutionValidationError('O nome precisa ter de 2 a 160 caracteres.')
      patch.name = name
    }
    if (input.status !== undefined) {
      if (!isInstitutionStatus(input.status))
        throw new InstitutionValidationError('Situação inválida.')
      patch.status = input.status as InstitutionStatus
    }
    if (input.contractModes !== undefined || input.unitName !== undefined) {
      const current = await this.repo.findInstitution(id)
      if (!current) throw new InstitutionNotFoundError()
      if (input.contractModes !== undefined)
        patch.contractModes = contractModes(current.kind, input.contractModes)
      if (input.unitName !== undefined) patch.unitName = unitName(current.kind, input.unitName)
    }
    const updated = await this.repo.updateInstitution(id, patch)
    if (!updated) throw new InstitutionNotFoundError()
    // Lote 17: o repositório marcou a sincronização do mural na mesma transação; o empurrão vem
    // depois do commit (falhou: o ciclo tenta de novo).
    if (patch.name !== undefined || patch.status !== undefined) await this.opts.syncMural?.(id)
    return updated
  }

  /** Registra que alguém da equipe entrou no espaço da instituição, sempre com o motivo. */
  async recordEntry(
    id: string,
    rawReason: string,
    actor: StaffActor,
  ): Promise<InstitutionStaffEntryView> {
    const reason = normalizeStaffEntryReason(rawReason)
    if (!reason) {
      throw new InstitutionValidationError('Escreva o motivo da entrada, com 10 a 500 caracteres.')
    }
    const entry = await this.repo.recordStaffEntry(id, actor, reason)
    if (!entry) throw new InstitutionNotFoundError()
    return entry
  }
}
