import { Mountain } from 'lucide-react'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { ItemCover } from '@/components/kids/band-tracks/track-parts'
import { KidsBand } from '@/components/kids/kids-band'
import { KidsPageHeader } from '@/components/kids/kids-page-header'
import { areaName, challengeGroups, itemHref, itemStatus } from '@/lib/band-tracks'
import { ageBandsReadonly, bandTracksReadonly } from '@/server/members'
import { getSession } from '@/server/session'

export const dynamic = 'force-dynamic'

/**
 * Trilhas por faixa (U1, tela "Desafio"): os itens marcados como desafio nas trilhas da faixa
 * seguinte. `?trilha=` escolhe a trilha de origem (uma por área); sem ela, a primeira. As outras
 * áreas com desafio aparecem embaixo. O dobro de XP e moedas é do Members.
 */
export default async function DesafioPage({
  searchParams,
}: {
  searchParams: Promise<{ trilha?: string }>
}) {
  const session = await getSession()
  if (!session) redirect('/login')
  const [{ trilha }, view, catalog] = await Promise.all([
    searchParams,
    bandTracksReadonly(),
    ageBandsReadonly(),
  ])
  if (!view) throw new Error('Não foi possível abrir os desafios agora. Tente de novo.')
  const groups = challengeGroups(view)
  if (groups.length === 0) redirect('/trilhas')
  const current = groups.find((group) => group.trackId === trilha) ?? groups[0]
  if (!current) redirect('/trilhas')
  const others = groups.filter((group) => group.trackId !== current.trackId)
  const area = areaName(current.areaSlug, catalog) ?? current.trackName
  return (
    <>
      <KidsBand tone="amarelo">
        <KidsPageHeader
          back={{ href: '/trilhas', label: 'Trilhas' }}
          eyebrow={`Desafio · ${area}`}
          eyebrowIcon={Mountain}
          title="Para quem quer ir além"
          subtitle="Estes desafios vêm da próxima faixa. São um pouco mais difíceis, e tudo bem tentar, parar e voltar outro dia."
        />
      </KidsBand>
      <KidsBand tone="branco" innerClassName="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="flex flex-col gap-4">
          <ul className="m-0 flex list-none flex-col gap-3 p-0">
            {current.items.map((item) => {
              const href = itemHref(item, current.trackId)
              const status = itemStatus(item)
              return (
                <li
                  key={`${item.kind}:${item.id}`}
                  className="flex items-center gap-4 rounded-3xl bg-white p-4 shadow-sm"
                >
                  <ItemCover item={item} />
                  <div className="flex min-w-0 flex-1 flex-col">
                    <span className="font-extrabold">{item.title}</span>
                    <span className="text-muted-foreground text-sm">{status.line}</span>
                  </div>
                  {href ? (
                    <Link href={href} className="sz-btn-gradient sz-btn-suave shrink-0 px-5">
                      {status.action}
                    </Link>
                  ) : null}
                </li>
              )
            })}
          </ul>
          <div className="flex flex-col gap-1 rounded-3xl bg-(--band-menta) p-5">
            <span className="font-extrabold">O que você fizer aqui não se perde.</span>
            <span>
              Quando você chegar na próxima faixa, estes desafios já aparecem prontos na sua trilha
              nova.
            </span>
          </div>
        </div>
        <aside className="flex flex-col gap-4">
          <div className="flex flex-col gap-2 rounded-3xl bg-(--band-ceu) p-5">
            <h2 className="sz-display text-xl">Como funciona</h2>
            <ul className="m-0 flex list-disc flex-col gap-1 pl-5">
              <li>Você escolhe se quer fazer. Ninguém cobra.</li>
              <li>Ficou difícil? Peça ajuda em Como fazer ou para quem está com você.</li>
              <li>Pode parar no meio. Sua criação fica guardada.</li>
            </ul>
          </div>
          {others.length > 0 ? (
            <div className="flex flex-col gap-2 rounded-3xl bg-white p-5 shadow-sm">
              <h2 className="sz-display text-xl">Outros desafios</h2>
              {others.map((group) => (
                <div key={group.trackId} className="flex items-center justify-between gap-3">
                  <span className="flex flex-col">
                    <span className="font-extrabold">
                      Desafio · {areaName(group.areaSlug, catalog) ?? group.trackName}
                    </span>
                    <span className="text-muted-foreground text-sm">
                      {group.items.length === 1 ? '1 desafio' : `${group.items.length} desafios`}
                    </span>
                  </span>
                  <Link
                    href={`/trilhas/desafio?trilha=${group.trackId}`}
                    className="sz-btn-gradient sz-btn-suave shrink-0 px-4"
                  >
                    Ver
                  </Link>
                </div>
              ))}
            </div>
          ) : null}
        </aside>
      </KidsBand>
    </>
  )
}
