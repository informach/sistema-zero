import {
  ActivityAttemptCardSchema,
  LearnerLibraryPageSchema,
} from '@sistemazero/core/activity-attempts'
import { redirect } from 'next/navigation'
import { z } from 'zod'
import { ActivitiesView, activityTabOf } from '@/components/escola/activities-view'
import { KidsBand } from '@/components/kids/kids-band'
import { LearningOrientation } from '@/components/kids/learning-orientation'
import { getKidsPlatformContext } from '@/server/platform-context'
import { getSession } from '@/server/session'
import { shell } from '@/server/shell-context'

export const dynamic = 'force-dynamic'

/** A leitura do Members conferida pela régua do core; falha ou forma torta = `null`. */
async function readList<T>(path: string, schema: z.ZodType<T>): Promise<T[] | null> {
  const response = await shell.gateway.gatewayFetchReadonly(path)
  const parsed = z.array(schema).safeParse(response.body)
  return response.status === 200 && parsed.success ? parsed.data : null
}

/**
 * As bibliotecas vêm em páginas (`{items, nextCursor, hasMore}`, a régua do catálogo, até
 * `ACTIVITY_CATALOGUE_PAGE_LIMIT` = 20 por vez; a criança não tem teto de bibliotecas): aqui só o
 * primeiro lote, e com `hasMore` a tela leva à lista inteira (`/bibliotecas`, com a paginação
 * própria). Antes esta página lia a resposta como lista e dizia a toda criança que "uma parte das
 * atividades não carregou".
 */
async function readLibraries() {
  const response = await shell.gateway.gatewayFetchReadonly('/members/activity-libraries')
  const parsed = LearnerLibraryPageSchema.safeParse(response.body)
  return response.status === 200 && parsed.success ? parsed.data : null
}

/**
 * Lote K (K7): Atividades em casa, com Para fazer, Minhas bibliotecas e Continuar. O "Da escola" e
 * o "De casa" do Para fazer dependem da frente Família (a leitura em casa e o combinado da família)
 * e não aparecem até lá; as bibliotecas e o "Continuar" são os da família (P1-11).
 */
export default async function ActivitiesPage({
  searchParams,
}: {
  searchParams: Promise<{ parte?: string }>
}) {
  const session = await getSession()
  if (!session) redirect('/login')
  const platform = await getKidsPlatformContext()
  const [libraries, continuing, { parte }] = await Promise.all([
    readLibraries(),
    readList('/members/activity-attempts', ActivityAttemptCardSchema),
    searchParams,
  ])
  return (
    <KidsBand tone="ceu" innerClassName="flex flex-col gap-6">
      <LearningOrientation band={platform.presentationBand} />
      <ActivitiesView
        sections={{
          school: null,
          home: null,
          libraries: libraries?.items ?? [],
          librariesMoreHref: libraries?.hasMore ? '/bibliotecas' : null,
          continuing: continuing ?? [],
        }}
        tab={activityTabOf(parte)}
        basePath="/atividades"
        schoolHref={(id) => `/escola/atividades/${id}`}
        atHome
      />
      {libraries === null || continuing === null ? (
        <p role="status" className="rounded-2xl bg-(--band-creme) px-4 py-3 font-bold">
          Uma parte das atividades não carregou agora. Tente abrir de novo daqui a pouco.
        </p>
      ) : null}
    </KidsBand>
  )
}
