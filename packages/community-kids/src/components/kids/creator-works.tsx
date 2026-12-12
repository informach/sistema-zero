import type { CreativeToolId } from '@sistemazero/core/journey'
import { PensaBoardListSchema } from '@sistemazero/core/pensa'
import { ArrowUpRight } from 'lucide-react'
import Link from 'next/link'
import { z } from 'zod'
import { KidsSectionHeader } from '@/components/kids/kids-section-header'
import { type BandVisual, jeitoDeProjeto } from '@/lib/band-visual'
import { TOOL_SIGNATURE } from '@/lib/tool-signature'
import { listOwnCreationIndex } from '@/server/own-creation-index'
import { getSession } from '@/server/session'
import { shell } from '@/server/shell-context'
import { ArchiveItems } from './archive-items'
import { CreatorGalleryCard as GaleriaCard } from './creator-gallery-card'

const workspaces: {
  id: CreativeToolId
  tool: 'studio' | 'pinta' | 'molda'
  title: string
  parameter: string
}[] = [
  { id: 'estudio-completo', tool: 'studio', title: 'Jogos do Estúdio', parameter: 'projeto' },
  { id: 'pinta', tool: 'pinta', title: 'Desenhos do Pinta', parameter: 'desenho' },
  { id: 'molda', tool: 'molda', title: 'Criações do Molda', parameter: 'criacao' },
]

/** A pílula de um trabalho: cinza-clara, o nome à esquerda e a seta à direita. */
const PILULA =
  'flex min-h-11 items-center justify-between gap-3 rounded-[0.625rem] bg-background px-4 py-2 font-semibold text-[0.9375rem] transition-colors hover:bg-muted'

export async function CreatorWorks({
  available,
  plannerAvailable = false,
  visual = null,
}: {
  available: CreativeToolId[]
  plannerAvailable?: boolean
  /** A faixa da proposta visual (redesenho por faixa, 11/12/2026). */
  visual?: BandVisual | null
}) {
  const [groups, plans, session, boardResponse] = await Promise.all([
    Promise.all(
      workspaces.map(async (space) => {
        const result = await listOwnCreationIndex(space.tool, 24).catch(() => null)
        const parsed = z
          .object({
            items: z.array(
              z.union([
                z.object({
                  itemId: z.string(),
                  name: z.string(),
                  deletedAt: z.string().nullable().optional(),
                  thumb: z.string().nullable().optional(),
                }),
                z.object({ itemId: z.string(), deletedAt: z.string() }),
              ]),
            ),
            nextCursor: z.string().nullable().optional(),
          })
          .safeParse(result?.status === 200 ? result.body : null)
        const response = parsed.success ? { status: 200, body: parsed.data } : null
        return { ...space, response }
      }),
    ),
    plannerAvailable
      ? shell.gateway
          .gatewayFetchReadonly<import('@sistemazero/core/pensa').PensaProjectListItem[]>(
            '/members/pensa/projects',
            { timeoutMs: 1500, query: { status: 'active' } },
          )
          .catch(() => null)
      : null,
    getSession(),
    shell.gateway
      .gatewayFetchReadonly('/members/pensa/boards', { timeoutMs: 1500 })
      .catch(() => null),
  ])
  const boards = PensaBoardListSchema.safeParse(
    boardResponse?.status === 200 ? boardResponse.body : null,
  )
  return (
    <section aria-labelledby="creator-works-heading">
      {visual ? (
        <div className="mb-5 flex flex-col gap-1">
          <h2
            id="creator-works-heading"
            className={visual === 'faisca' ? 'sz-display text-4xl' : 'sz-display text-3xl'}
          >
            {jeitoDeProjeto(visual) ? 'Por ferramenta' : 'Minhas criações'}
          </h2>
          <p className="font-bold text-(--sz-ink-muted) text-lg">
            {visual === 'faisca'
              ? 'O que você guardou em cada lugar.'
              : 'O que está guardado na conta, em cada ferramenta.'}
          </p>
        </div>
      ) : (
        <KidsSectionHeader
          id="creator-works-heading"
          title="Minhas criações"
          subtitle="Criações guardadas na conta e seus planos. O que ainda está só neste aparelho fica na galeria de cada ferramenta."
        />
      )}
      <div className="grid gap-6 md:grid-cols-2">
        {groups.map((space) => {
          const items =
            space.response?.status === 200 && space.response.body
              ? space.response.body.items.filter((item) => 'name' in item && !item.deletedAt)
              : null
          return (
            <GaleriaCard
              visual={visual}
              key={space.id}
              id={space.id}
              title={space.title}
              linkLabel="Abrir galeria"
              editable={available.includes(space.id)}
            >
              {items === null ? (
                <p
                  role="status"
                  className="mt-5 mb-1.5 font-semibold text-muted-foreground text-sm"
                >
                  Não conseguimos consultar as criações agora. Abra Criar novamente para tentar de
                  novo.
                </p>
              ) : session ? (
                <ArchiveItems
                  key={`${session.id}:${space.tool}`}
                  viewerId={session.id}
                  tool={space.tool}
                  initialItems={items.flatMap((item) =>
                    'name' in item
                      ? [{ itemId: item.itemId, name: item.name, thumb: item.thumb ?? null }]
                      : [],
                  )}
                  grande={visual === 'faisca'}
                  nextCursor={space.response?.body?.nextCursor}
                  editorHref={available.includes(space.id) ? TOOL_SIGNATURE[space.id].href : null}
                  parameter={space.parameter}
                />
              ) : null}
            </GaleriaCard>
          )
        })}
        <GaleriaCard
          visual={visual}
          id="pensa"
          title="Ideias do Pensa"
          linkLabel="Abrir minhas ideias"
          editable={available.includes('pensa')}
        >
          {boards.success && session ? (
            <ArchiveItems
              key={`${session.id}:boards`}
              viewerId={session.id}
              tool="pensa"
              initialItems={boards.data.map((board) => ({
                itemId: board.id,
                name: board.title,
                thumb: board.thumb ?? null,
              }))}
              grande={visual === 'faisca'}
              editorHref={available.includes('pensa') ? '/pensa' : null}
              parameter="quadro"
            />
          ) : (
            <p role="status">
              Não conseguimos consultar suas ideias agora. Abra Criar novamente para tentar de novo.
            </p>
          )}
        </GaleriaCard>
        {plannerAvailable ? (
          <GaleriaCard
            visual={visual}
            id="pensa"
            title="Planos do Pensa"
            linkLabel="Abrir meus planos"
            href="/pensa?modo=planos"
          >
            {plans?.status !== 200 || !plans.body ? (
              <p role="status" className="mt-5 mb-1.5 font-semibold text-muted-foreground text-sm">
                Não conseguimos consultar seus planos agora.
              </p>
            ) : plans.body.length ? (
              <ul className="mt-5 mb-1.5 space-y-1">
                {plans.body.slice(0, 4).map((plan) => (
                  <li key={plan.project.id}>
                    <Link
                      href={`/pensa?plano=${encodeURIComponent(plan.project.id)}`}
                      prefetch={false}
                      className={PILULA}
                    >
                      <span className="break-words">
                        {plan.project.name} · {plan.completedMissions} de {plan.totalMissions}{' '}
                        missões
                      </span>
                      <ArrowUpRight className="size-4 shrink-0" aria-hidden />
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-5 mb-1.5 font-semibold text-muted-foreground text-sm">
                Sua próxima ideia pode começar com um plano.
              </p>
            )}
          </GaleriaCard>
        ) : null}
      </div>
    </section>
  )
}
