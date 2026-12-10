import { ArrowUp, ChevronDown, ChevronUp } from 'lucide-react'
import Link from 'next/link'
import { AvatarWithAura } from '@/components/kids/avatar-with-aura'
import { cn } from '@/lib/cn'
import { nextTier, tierInfo } from '@/lib/league-info'
import type { LeagueMeView } from '@/lib/types'

/**
 * A liga da semana (prancha GK-Liga da proposta de gamificação de 06/12/2026), apresentacional:
 * - o cartão da divisão, com o avatar da própria criança na cor dela, a posição, quantos criadores
 *   da faixa estão na liga e "Termina no domingo";
 * - a coorte ranqueada pela XP da semana, com o rosto e o 1º nome de cada colega (igual ao
 *   Clube/Mural) e a própria criança com o "você". O nome vira LINK para o perfil público só
 *   quando o colega é público (opt-in dos pais). Setas nas zonas de subida (topo, verde) e de
 *   descida (base, vermelho); semana amistosa (pouca gente) → sem zonas;
 * - o aviso de quantos sobem e para qual divisão.
 */
export function LeagueBoard({
  league,
  bandLabel = null,
}: {
  league: LeagueMeView
  /** O nome da faixa da liga ("Explorador"); `null` sem a faixa. */
  bandLabel?: string | null
}) {
  const info = tierInfo(league.tier)
  const total = league.entries.length
  const friendly = league.promotionCount === 0 && league.relegationCount === 0
  const me = league.entries.find((entry) => entry.isMe) ?? null
  const above = nextTier(league.tier)
  const criadores = `${total} ${total === 1 ? 'criador' : 'criadores'}${bandLabel ? ` da faixa ${bandLabel}` : ''}`

  return (
    <div className="flex flex-col gap-6">
      <section
        aria-labelledby="minha-liga"
        className="kids-carta flex flex-wrap items-center gap-4 p-5 md:px-6"
      >
        <AvatarWithAura
          photoUrl={me?.photoUrl ?? null}
          name={me?.firstName ?? null}
          division={league.tier}
          size="lg"
          className="size-16"
          label="Seu avatar"
        />
        <div className="min-w-0 flex-1">
          <h2 id="minha-liga" className="sz-display text-2xl md:text-[1.75rem]">
            Liga {info.labelPt}
          </h2>
          <p className="mt-1 font-medium text-muted-foreground text-[0.9375rem]">
            Você está em {league.myPosition}º · {criadores} nesta liga
          </p>
        </div>
        <span className="rounded-full bg-background px-3.5 py-1.5 font-extrabold text-sm">
          Termina no domingo
        </span>
      </section>

      <ol className="space-y-2 rounded-[1.75rem] bg-card px-4 py-6 md:px-7 md:py-7">
        {league.entries.map((e, i) => {
          const promo = !friendly && e.position <= league.promotionCount
          const releg = !friendly && e.position > total - league.relegationCount
          // O 1º nome do colega (ausente → "Colega"); a própria criança sem nome é "Você".
          const name = e.firstName ?? (e.isMe ? 'Você' : 'Colega')
          return (
            <li
              // Ranking estático (server-rendered, sem reordenação/estado no cliente) e a
              // posição empata (competition ranking) → o índice é a chave estável correta.
              // biome-ignore lint/suspicious/noArrayIndexKey: ver acima
              key={i}
              className={cn(
                'flex min-h-[3.75rem] items-center gap-3 rounded-2xl px-3.5 py-2 md:px-[1.125rem]',
                e.isMe ? 'bg-(--band-ceu) ring-2 ring-primary ring-inset' : 'bg-background',
              )}
            >
              <span className="sz-display w-7 shrink-0 text-lg tabular-nums">{e.position}</span>
              {promo ? (
                // `--success-foreground` (ciano no dark / verde no light): no dark o
                // `--success` é a cor de FUNDO do badge (quase preta) → seta invisível.
                <ChevronUp
                  className="size-4 shrink-0 text-(--success-foreground)"
                  aria-label="Sobe"
                />
              ) : releg ? (
                <ChevronDown className="size-4 shrink-0 text-(--sz-hot)" aria-label="Desce" />
              ) : (
                <span className="size-4 shrink-0" />
              )}
              <AvatarWithAura
                photoUrl={e.photoUrl}
                // A inicial é do NOME de verdade: com "Colega" de reserva, a liga inteira
                // ficava com bolinhas "C" iguais, que não é a inicial de ninguém (full review
                // de 11/09/2026). Sem nome, vale o personagem padrão.
                name={e.firstName ?? null}
                division={e.division ?? league.tier}
                size="sm"
                className="size-9"
                label={e.isMe ? 'Seu avatar' : `Avatar de ${name}`}
              />
              <div className="flex min-w-0 flex-1 items-center gap-2">
                {e.profileId ? (
                  // Colega PÚBLICO (opt-in dos pais) → nome clicável p/ o perfil público.
                  <Link
                    href={`/crianca/${e.profileId}`}
                    className="truncate font-extrabold text-base hover:underline"
                  >
                    {name}
                  </Link>
                ) : (
                  <span className="truncate font-extrabold text-base">{name}</span>
                )}
                {e.isMe && e.firstName ? (
                  <span className="shrink-0 font-extrabold text-primary text-sm">você</span>
                ) : null}
              </div>
              <span className="shrink-0 font-extrabold text-[0.9375rem] tabular-nums">
                {e.weeklyXp} XP
              </span>
            </li>
          )
        })}
      </ol>

      <p className="flex items-center gap-3 rounded-[1.25rem] bg-(--band-amarelo) px-5 py-4 font-medium text-sm">
        <ArrowUp className="size-5 shrink-0" aria-hidden="true" />
        {friendly
          ? 'Semana tranquila! Quando mais colegas estiverem competindo, começa a subida de divisão.'
          : above
            ? `Os ${league.promotionCount} primeiros sobem para a Liga ${tierInfo(above).labelPt} no domingo. Bora pro topo!`
            : `A Liga ${info.labelPt} é a mais alta. Bora pro topo!`}
      </p>
    </div>
  )
}
