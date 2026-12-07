import type { SchoolClassAgeBand } from '@sistemazero/core/institutions'

/** A turma vigente de um perfil, como o banco a encontrou. */
export interface ActiveClassRow {
  profileId: string
  institutionId: string
  classId: string
  ageBand: SchoolClassAgeBand
  /** Último dia do ano letivo da turma. */
  endsOn: string
}

/** A faixa da última turma que terminou para o perfil (o piso da faixa). */
export interface EndedClassBandRow {
  profileId: string
  ageBand: SchoolClassAgeBand
}

/**
 * A porta do SISTEMA (`withStaff`, todas as escolas) que o members usa para compor a faixa efetiva
 * de cada aluno (trilhas por faixa, lote T3). Só lê.
 *
 * - **Vigente:** matrícula `ativa` e já ativada, turma `ativa`, ano letivo `ativo` e `today` até o
 *   último dia do ano letivo. Com mais de uma (escolas diferentes), vale a ativada por último.
 * - **Encerrada:** matrícula que já foi ativada, num ano letivo que chegou a começar, e que terminou
 *   de verdade (a matrícula, a turma, o ano letivo ou a escola). A turma do ano seguinte, ainda
 *   planejado, NÃO é piso. Vale a que terminou por último.
 *
 * ⚠️ O cadastro da matrícula encerrada some 90 dias depois (`delete_after`): o piso que importa fica
 * guardado no members (o retrato da faixa nunca desce), não aqui.
 */
export interface ProfileClassBandsReader {
  activeClasses(profileIds: readonly string[], today: string): Promise<ActiveClassRow[]>
  lastEndedClassBands(profileIds: readonly string[], today: string): Promise<EndedClassBandRow[]>
}
