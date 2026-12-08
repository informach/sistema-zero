import { eq } from 'drizzle-orm'
import type { CourseAudience } from '../../../domain/course/course'
import { SchoolOriginCreationsClosedError } from '../../../domain/creations/creation.errors'
import { creationProfileOrigins } from './creation-profile-origin.schema'
import type { Database } from './db'
import { creationSourceControls } from './schema'

type Reader = Pick<Database, 'select'>

/**
 * Revisão do C3: antes de o gravador V1 tocar as seis tabelas cercadas pela 0285, o perfil de origem
 * institucional (o que a família assumiu da escola) recebe a recusa tipada. Só lê o marcador
 * permanente, sem trava (a 0285 proíbe pegar a trava do perfil depois da trava de quota). A cerca do
 * banco continua a autoridade: uma admissão que chegue entre esta leitura e o INSERT ainda é barrada
 * por ela. O namespace adulto com o mesmo UUID e o perfil da família seguem como antes.
 *
 * Virada, lote V8: a trava existia porque, antes da virada, esse perfil só tinha o armazenamento
 * canônico e a família o V1. Com a fonte em `canonical` há um armazenamento por sujeito, e esse
 * perfil é um perfil como os outros: a recusa tipada sai. A escrita V1 dele recebe o mesmo 409 de
 * reabrir de todo perfil (`refuseLegacyCreationWriteWhenCanonical`, antes deste ponto) e a leitura
 * V1 segue (vazia). Em `legacy` e em `frozen`, a mesma recusa de antes. O modo só é lido para o
 * perfil de origem institucional.
 */
export async function assertLegacyCreationProfileOrigin(
  tx: Reader,
  userId: string,
  audience: CourseAudience,
  beforeSql: () => Promise<void> = async () => {},
) {
  if (audience !== 'kids') return
  await beforeSql()
  const [origin] = await tx
    .select({ origin: creationProfileOrigins.origin })
    .from(creationProfileOrigins)
    .where(eq(creationProfileOrigins.profileId, userId))
    .limit(1)
  if (origin?.origin !== 'institutional') return
  await beforeSql()
  const [control] = await tx
    .select({ mode: creationSourceControls.mode })
    .from(creationSourceControls)
    .where(eq(creationSourceControls.id, 'creations'))
    .limit(1)
  if (control?.mode === 'canonical') return
  throw new SchoolOriginCreationsClosedError()
}
