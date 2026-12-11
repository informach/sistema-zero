import type { AuthGateway } from '../../domain/ports/auth-gateway.port'
import type { LiveClassmatesReader } from '../../domain/ports/live-classmates.port'

export interface MyClassView {
  /** A turma da oficina ao vivo; `null` = a criança não está em nenhuma (só "Toda a faixa"). */
  classroom: {
    cohortId: string
    title: string
    classmates: Array<{ profileId: string; firstName: string | null }>
  } | null
}

/**
 * "Nossa turma" (proposta visual do Arquiteto, pranchas C5 e C1): a turma da oficina ao vivo e os
 * colegas, com o primeiro nome (o mesmo que a sala ao vivo mostra). Só a própria turma.
 */
export class MyClassService {
  constructor(private readonly deps: { reader: LiveClassmatesReader; auth: AuthGateway | null }) {}
  async read(profileId: string): Promise<MyClassView> {
    const [first] = await this.deps.reader.classroomsOf(profileId)
    if (!first) return { classroom: null }
    const names = this.deps.auth
      ? await this.deps.auth.getProfileIdentities(first.classmateIds).catch(() => new Map())
      : new Map()
    return {
      classroom: {
        cohortId: first.cohortId,
        title: first.title,
        classmates: first.classmateIds.slice(0, 40).map((profileId) => ({
          profileId,
          firstName: names.get(profileId)?.firstName ?? null,
        })),
      },
    }
  }
  /** Os perfis da turma (com quem pediu): o filtro "Minha turma" do Mural. */
  async memberIds(profileId: string): Promise<string[]> {
    const [first] = await this.deps.reader.classroomsOf(profileId)
    return first ? [profileId, ...first.classmateIds] : []
  }
}
