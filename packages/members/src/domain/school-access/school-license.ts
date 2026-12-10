import type { AccessAction, AccessGrant, ResourceRef } from '@sistemazero/core/access-rights'
import type { SchoolContractLicenseCommand } from '@sistemazero/core/institutions'
import { saoPauloMidnight } from '@sistemazero/core/time'
import { stableAccessId } from '../access-rights/stable-id'

/**
 * Sistema Zero Escola, lote E6: as fontes de acesso da escola, montadas aqui, PURAS. O repositório
 * só grava o que sai daqui (`applyAccessSourceInTransaction`, a mesma porta da compra e da bolsa).
 *
 * - A Jornada da escola: fonte `institution_contract` com o id do contrato, beneficiária a escola,
 *   capacidade igual às vagas e a concessão da Jornada no público Kids.
 * - A Biblioteca Escolar: fonte irmã (`institution_contract`, id derivado do contrato), com a mesma
 *   capacidade e a concessão da biblioteca no catálogo das instituições. Só os alunos das turmas
 *   cobertas recebem a vaga dela.
 * - A Jornada do professor: fonte `institution_link` por pessoa e escola (id derivado), beneficiária
 *   a escola, capacidade 1 e a concessão da Jornada no público adulto. Nenhuma conta adulta entra em
 *   `profile_allocations`: a leitura é pelo id da fonte, nunca pelo perfil.
 */

export const SCHOOL_LICENSE_POLICY = 'sistema-zero-escola-e6-v1'

/** O que a vaga da escola deixa fazer: estudar e guardar, nunca publicar nem mediar. */
export const SCHOOL_LICENSE_ACTIONS: readonly AccessAction[] = Object.freeze([
  'read',
  'start',
  'continue',
  'edit',
  'execute',
  'export',
])

export const SCHOOL_JOURNEY_RESOURCE: ResourceRef = Object.freeze({
  kind: 'journey',
  audience: 'kids',
})
export const SCHOOL_STAFF_JOURNEY_RESOURCE: ResourceRef = Object.freeze({
  kind: 'journey',
  audience: 'adult',
})

export function schoolLibraryResource(libraryId: string): ResourceRef {
  return { kind: 'activity_library', libraryId, catalogAudience: 'institution' }
}

export type SchoolSourceRef = Readonly<{
  kind: 'institution_contract' | 'institution_link'
  id: string
}>

/** A fonte da Jornada da escola: o próprio id do contrato. */
export function schoolJourneySource(contractId: string): SchoolSourceRef {
  return { kind: 'institution_contract', id: contractId }
}

/** A fonte da Biblioteca Escolar do contrato (id estável derivado do contrato). */
export function schoolLibrarySource(contractId: string): SchoolSourceRef {
  return { kind: 'institution_contract', id: stableAccessId('school-library', contractId) }
}

/**
 * A fonte da Jornada do professor (id estável derivado da escola e da pessoa). Os ids entram
 * normalizados (sem espaços, em minúsculas): a escrita chega pelo Core em minúsculas e a leitura
 * vem dos cabeçalhos como chegaram; sem isso, o mesmo professor teria duas fontes.
 */
export function schoolStaffSource(institutionId: string, userId: string): SchoolSourceRef {
  return {
    kind: 'institution_link',
    id: stableAccessId(
      'school-staff',
      institutionId.trim().toLowerCase(),
      userId.trim().toLowerCase(),
    ),
  }
}

/**
 * A vigência do contrato em instantes: do começo do primeiro dia ao fim do último dia de São Paulo
 * (`endsOn` é o último dia que vale). Sem fim combinado, `null`.
 */
export function schoolContractWindow(
  command: Pick<SchoolContractLicenseCommand, 'startsOn' | 'endsOn'>,
): {
  startsAt: Date
  endsAt: Date | null
} {
  const startsAt = saoPauloMidnight(command.startsOn)
  if (command.endsOn === null) return { startsAt, endsAt: null }
  const next = new Date(`${command.endsOn}T00:00:00.000Z`)
  next.setUTCDate(next.getUTCDate() + 1)
  return { startsAt, endsAt: saoPauloMidnight(next.toISOString().slice(0, 10)) }
}

/** A concessão de uma revisão da fonte (id estável: o retry da mesma revisão acha o mesmo). */
export function schoolGrant(input: {
  source: SchoolSourceRef
  version: number
  institutionId: string
  resource: ResourceRef
  startsAt: Date
  endsAt: Date | null
}): AccessGrant {
  return {
    id: stableAccessId(
      'school-grant',
      input.source.kind,
      input.source.id,
      String(input.version),
      JSON.stringify(input.resource),
    ),
    beneficiary: { kind: 'institution', institutionId: input.institutionId },
    source: { kind: input.source.kind, id: input.source.id, version: input.version },
    resource: input.resource,
    actions: [...SCHOOL_LICENSE_ACTIONS],
    startsAt: input.startsAt.toISOString(),
    endsAt: input.endsAt === null ? null : input.endsAt.toISOString(),
    policyVersion: SCHOOL_LICENSE_POLICY,
    status: 'active',
  }
}

/**
 * O estado gravado de uma fonte da escola, para decidir se o pedido muda alguma coisa. Repetir o
 * mesmo contrato não abre revisão nova (nem concessões novas).
 */
export interface SchoolSourceState {
  version: number
  state: 'confirmed' | 'revoked'
  capacity: number | null
  /** A concessão ativa da revisão de agora (recurso e vigência), quando há. */
  grant: { resource: ResourceRef; startsAt: Date; endsAt: Date | null } | null
}

/** A fonte já está como o pedido quer? (mesma capacidade, recurso e vigência, confirmada). */
export function schoolSourceMatches(
  current: SchoolSourceState | null,
  wanted: { capacity: number; resource: ResourceRef; startsAt: Date; endsAt: Date | null },
): boolean {
  return Boolean(
    current &&
      current.state === 'confirmed' &&
      current.capacity === wanted.capacity &&
      current.grant &&
      JSON.stringify(current.grant.resource) === JSON.stringify(wanted.resource) &&
      current.grant.startsAt.getTime() === wanted.startsAt.getTime() &&
      (current.grant.endsAt?.getTime() ?? null) === (wanted.endsAt?.getTime() ?? null),
  )
}

/**
 * A capacidade de um contrato nunca fica abaixo das vagas já alocadas: o serviço das escolas já
 * recusa baixar as vagas abaixo das matrículas ativas, e o Members guarda a maior das duas para
 * não expulsar ninguém em silêncio (a próxima conciliação das vagas acerta).
 */
export function schoolSourceCapacity(seats: number, allocated: number): number {
  return Math.max(seats, allocated, 1)
}
