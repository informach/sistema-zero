import 'server-only'
import { parentDirectoryProfileId } from '@sistemazero/core/family-identity/parent-directory'
import { createParentLearnerDirectoryReader } from './parent-learner-directory'

export type FamilyLearner = {
  id: string
  name: string
  /** `pending` = a entrada ainda em preparação (o perfil não abre). */
  admissionState: 'pending' | 'ready'
}
export type FamilyLearnerList = () => Promise<
  | { status: 200; body: { profiles: FamilyLearner[] } }
  | { status: 401 | 403 | 503; body: { error: { code: string; message: string } } }
>

/**
 * As crianças da família vistas pelo responsável, nos dois formatos: o perfil antigo e o da guarda
 * nova (desde a passagem das famílias para o modelo novo, 07/12/2026). A leitura antiga
 * (`profiles.list()`) só traz o perfil antigo: com ela, a criança convertida sumia das
 * estatísticas, das fotos e dos cartões do jogo. Os ids saem do diretório do Auth, nunca do pedido;
 * quem lê o dado de cada criança confere a autorização dela.
 */
export function createFamilyLearnerList(
  deps: Parameters<typeof createParentLearnerDirectoryReader>[0],
): FamilyLearnerList {
  return familyLearnersFromDirectory(createParentLearnerDirectoryReader(deps).list)
}

/** No render, a listagem do diretório já tem cache restrito à requisição. */
export function familyLearnersFromDirectory(
  list: ReturnType<typeof createParentLearnerDirectoryReader>['list'],
): FamilyLearnerList {
  return async () => {
    const read = await list()
    if (read.kind === 'ok')
      return {
        status: 200,
        body: {
          // A criança da guarda nova só entra para quem acompanha o progresso dela; quem lê os dados
          // de cada uma confere de novo, e uma recusa derrubaria o lote dos irmãos.
          profiles: read.value
            .filter(
              (entry) =>
                entry.kind === 'legacy_profile' ||
                entry.profile.guardian.permissions.includes('read_progress'),
            )
            .map((entry) => ({
              id: parentDirectoryProfileId(entry),
              name: entry.kind === 'legacy_profile' ? entry.profile.name : entry.profile.label,
              admissionState:
                entry.kind === 'legacy_profile'
                  ? entry.profile.admissionState
                  : entry.profile.admission,
            })),
        },
      }
    const status = read.kind === 'unauthorized' ? 401 : read.kind === 'forbidden' ? 403 : 503
    return {
      status,
      body: {
        error: {
          code:
            status === 503 ? 'SERVICE_UNAVAILABLE' : status === 401 ? 'UNAUTHORIZED' : 'FORBIDDEN',
          message: 'Não foi possível conferir as crianças da família.',
        },
      },
    }
  }
}
