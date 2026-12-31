import type { AgeBand } from '@sistemazero/core/age-bands'
import { ParentChildBandsSchema } from '@sistemazero/core/family-identity/parent-dashboard'
import { parentDirectoryProfileId } from '@sistemazero/core/family-identity/parent-directory'
import Link from 'next/link'
import { PageBody } from '@/components/community/page'
import { CabecalhoAprender } from '@/components/familia/aprender/cabecalho-aprender'
import { Acompanhamento } from '@/components/familia/learn/libraries/acompanhamento/painel'
import { LibrariesClient } from '@/components/familia/learn/libraries/libraries-client'
import { LIBRARY_PROMISE } from '@/components/familia/learn/libraries/library-promise'
import { VisaoBibliotecas } from '@/components/familia/learn/libraries/visao-bibliotecas'
import { chosenLibraryChild, type LibraryChild } from '@/lib/activity-libraries'
import { FAMILIA_ROUTES } from '@/lib/familia-routes'
import { canViewParentArea } from '@/lib/parent-view-session'
import { readParentLearnerDirectory } from '@/server/parent-learner-directory'
import { getSession } from '@/server/session'
import { shell } from '@/server/shell-context'
import { NEW_CHILD_HREF } from '../../minha-familia/parent-routes'

export const dynamic = 'force-dynamic'

/**
 * Aprender › Bibliotecas de atividades (proposta Família, Etapa 3): "Em cada biblioteca incluída ou
 * comprada: escolher o filho com direito, consultar o catálogo e sugerir uma atividade sem entrar na
 * conta da criança." As crianças vêm do diretório da guarda (Auth); a escolha (`?crianca=`) é só
 * navegação: o servidor confere guarda e licença em cada leitura e gravação.
 */
export default async function LibrariesPage({
  searchParams,
}: {
  searchParams: Promise<{ crianca?: string | string[]; visao?: string | string[] }>
}) {
  const [session, { crianca: requested, visao }] = await Promise.all([getSession(), searchParams])
  const acompanhar = visao === 'acompanhamento'
  const parent = canViewParentArea(session)
  const viewerId = session?.id ?? null
  const directory = parent ? await readParentLearnerDirectory().catch(() => null) : null
  const children: LibraryChild[] =
    directory?.kind === 'ok'
      ? directory.value.map((entry) => ({
          id: parentDirectoryProfileId(entry),
          name: entry.kind === 'legacy_profile' ? entry.profile.name : entry.profile.label,
        }))
      : []
  const child = chosenLibraryChild(children, typeof requested === 'string' ? requested : null)
  // O acompanhamento usa o relatório da criança e não precisa dos dados de apresentação do catálogo.
  const catalogo = !acompanhar && child !== null
  // Os nomes das áreas (editáveis no admin): as etiquetas "Matemática · Explorador" das atividades.
  // A faixa de cada criança dá a cor do chip "Olhando para" (melhor esforço: sem ela, o marinho).
  const [bands, childBands] = await Promise.all([
    catalogo ? shell.members.ageBandsReadonly().catch(() => null) : null,
    catalogo ? readChildBands(children.map((kid) => kid.id)) : {},
  ])
  const areaNames = Object.fromEntries((bands?.areas ?? []).map((area) => [area.slug, area.name]))

  return (
    <>
      <CabecalhoAprender
        atual="bibliotecas"
        titulo="Bibliotecas de atividades"
        lead={
          acompanhar
            ? 'Veja as habilidades praticadas no Kids e descubra como continuar em casa.'
            : `Escolha uma atividade para fazer em família ou envie uma sugestão ao Kids. ${LIBRARY_PROMISE}`
        }
        temCrianca={children.length > 0 || directory?.kind !== 'ok'}
      />
      <PageBody>
        {!parent || !viewerId ? (
          <section role="status" className="sz-card flex flex-col gap-2 p-6">
            <p>As bibliotecas de atividades são acompanhadas pela conta do próprio responsável.</p>
          </section>
        ) : directory?.kind !== 'ok' ? (
          <section role="alert" className="sz-card flex flex-col items-start gap-3 p-6">
            <p>Não deu para carregar as crianças da família agora.</p>
            <a href={FAMILIA_ROUTES.bibliotecas} className="sz-btn-outline min-h-11">
              Tentar novamente
            </a>
          </section>
        ) : !child ? (
          <section className="sz-card flex flex-col items-start gap-3 p-6">
            <h2 className="sz-h3">Nenhuma criança na família ainda</h2>
            <p className="text-muted-foreground">
              As atividades das bibliotecas são feitas pela criança, no Kids. Cadastre uma criança
              em Minha família para consultar o catálogo e sugerir atividades.
            </p>
            <Link href={NEW_CHILD_HREF} prefetch={false} className="sz-btn min-h-11">
              Cadastrar uma criança
            </Link>
          </section>
        ) : (
          <div className="flex min-w-0 flex-col gap-5">
            <VisaoBibliotecas id={child.id} acompanhar={acompanhar} />
            {acompanhar ? (
              <Acompanhamento
                key={`${viewerId}:${child.id}`}
                viewerId={viewerId}
                child={child}
                kids={children}
              />
            ) : (
              <LibrariesClient
                key={`${viewerId}:${child.id}`}
                viewerId={viewerId}
                kids={children}
                child={child}
                areaNames={areaNames}
                bands={childBands}
              />
            )}
          </div>
        )}
      </PageBody>
    </>
  )
}

/** A faixa de cada criança (`GET /members/parents/children-bands`), em melhor esforço. */
async function readChildBands(ids: string[]): Promise<Record<string, AgeBand | null>> {
  const response = await shell.members.getChildBandsReadonly(ids).catch(() => null)
  const parsed = response?.status === 200 ? ParentChildBandsSchema.safeParse(response.body) : null
  if (!parsed?.success) return {}
  const byId = new Map(parsed.data.bands.map((fact) => [fact.profileId.toLowerCase(), fact.band]))
  return Object.fromEntries(ids.map((id) => [id, byId.get(id.toLowerCase()) ?? null]))
}
