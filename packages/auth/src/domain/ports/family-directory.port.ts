import type { FamilyDirectoryDetail, FamilyDirectoryPage } from '@sistemazero/core/family-directory'

/**
 * Leitura da família para a equipe (proposta de melhoria do admin): a busca única e a ficha. Só
 * leitura; a autoridade sobre a família continua nos contratos da P1-02.
 */
export interface FamilyDirectoryReader {
  /** `q` vazio lista as mais recentes; senão acha por nome ou e-mail de responsável e por nome ou apelido de criança. */
  search(input: {
    q: string | null
    limit: number
    offset: number
    today: string
  }): Promise<FamilyDirectoryPage>
  get(familyId: string, today: string): Promise<FamilyDirectoryDetail | null>
  /** As famílias em que a conta é responsável (vínculo ativo) ou titular. */
  familiesOfUser(userId: string): Promise<string[]>
}
