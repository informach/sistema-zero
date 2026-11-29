import { randomInt } from 'node:crypto'
import {
  contractModesFor,
  type InstitutionCodeView,
  type InstitutionContractMode,
  type InstitutionDetailView,
  type InstitutionKind,
  type InstitutionStaffEntryView,
  type InstitutionStatus,
  type InstitutionView,
  institutionMuralDefaultOn,
  isInstitutionContractMode,
  isInstitutionKind,
  isInstitutionStatus,
  normalizeCnpj,
  normalizeInstitutionCode,
  normalizeInstitutionName,
  normalizeStaffEntryReason,
} from '@sistemazero/core/institutions'
import {
  InstitutionCodeTakenError,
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
}

/** Sem letras e números que se confundem lidos em voz alta (0/O, 1/I/L). */
const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
const SLUG_ATTEMPTS = 8
const CODE_ATTEMPTS = 5

function randomSuffix(length: number): string {
  let out = ''
  for (let i = 0; i < length; i++) out += CODE_ALPHABET[randomInt(CODE_ALPHABET.length)]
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

/** Proposta de código a partir do nome: a primeira palavra útil e quatro caracteres sorteados. */
export function codeFromName(name: string): string {
  const words = name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toUpperCase()
    .split(/[^A-Z0-9]+/)
    .filter(
      (w) => w.length >= 3 && !['CLINICA', 'ESCOLA', 'COLEGIO', 'PROJETO', 'ATELIE'].includes(w),
    )
  const base = (words[0] ?? 'ESPACO').slice(0, 20)
  return `${base}-${randomSuffix(4)}`
}

function contractModes(kind: InstitutionKind, raw: string[]): InstitutionContractMode[] {
  const modes = [...new Set(raw)]
  if (modes.length === 0)
    throw new InstitutionValidationError('Escolha como a instituição contrata.')
  const allowed = contractModesFor(kind)
  for (const mode of modes) {
    if (!isInstitutionContractMode(mode) || !allowed.includes(mode)) {
      throw new InstitutionValidationError(
        mode === 'grade'
          ? 'A grade paga pela escola só existe para escolas.'
          : 'Modo de contratação inválido.',
      )
    }
  }
  return modes as InstitutionContractMode[]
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
        // Lote 17 (regra 10): escola e parceira com o mural ligado; a clínica, desligada.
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
    if (input.contractModes !== undefined) {
      const current = await this.repo.findInstitution(id)
      if (!current) throw new InstitutionNotFoundError()
      patch.contractModes = contractModes(current.kind, input.contractModes)
    }
    const updated = await this.repo.updateInstitution(id, patch)
    if (!updated) throw new InstitutionNotFoundError()
    // Lote 17: o repositório marcou a sincronização do mural na mesma transação; o empurrão vem
    // depois do commit (falhou: o ciclo tenta de novo).
    if (patch.name !== undefined || patch.status !== undefined) await this.opts.syncMural?.(id)
    return updated
  }

  /** Cria o código da instituição: o escolhido pela equipe ou um proposto a partir do nome. */
  async createCode(
    id: string,
    raw: string | undefined,
    actor: StaffActor,
  ): Promise<InstitutionCodeView> {
    if (raw !== undefined && raw.trim() !== '') {
      const code = normalizeInstitutionCode(raw)
      if (!code) {
        throw new InstitutionValidationError(
          'O código precisa ter de 4 a 32 letras, números ou hífens, sem hífen nas pontas.',
        )
      }
      const created = await this.repo.createCode(id, code, actor.id)
      if (!created) throw new InstitutionNotFoundError()
      return created
    }
    const institution = await this.repo.findInstitution(id)
    if (!institution) throw new InstitutionNotFoundError()
    for (let attempt = 0; attempt < CODE_ATTEMPTS; attempt++) {
      try {
        const created = await this.repo.createCode(id, codeFromName(institution.name), actor.id)
        if (!created) throw new InstitutionNotFoundError()
        return created
      } catch (error) {
        if (!(error instanceof InstitutionCodeTakenError)) throw error
      }
    }
    throw new InstitutionCodeTakenError()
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
