import Link from 'next/link'
import { FalhaParcial } from '@/components/familia/estados/falha-parcial'
import { comunidadeCanalHref, FAMILIA_ROUTES } from '@/lib/familia-routes'
import type { HomeData } from '@/lib/home-data'
import { desdeDia } from '@/lib/inicio'

const LINK = 'inline-flex min-h-11 items-center self-start font-bold text-(--parte) text-[0.85rem]'

/**
 * "Na comunidade" no pé do Início (Mesa da família, lote 2): o canal do fórum adulto com mais
 * conversas novas nos últimos 7 dias ("4 conversas novas desde sexta"). Sem conversa nova, "Nada
 * novo"; a leitura que falhou diz "Não deu para ler agora", nunca zero.
 */
export function ComunidadeCard({
  community,
  now,
}: {
  community: HomeData['community']
  now: Date
}) {
  const canal = community.state === 'ok' ? community.value : null
  return (
    <section
      aria-labelledby="na-comunidade"
      className="sz-cartao-parte sz-parte-comunidade flex flex-col gap-2 p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 id="na-comunidade" className="sz-h3 text-(--parte)">
          Na comunidade
        </h3>
        {community.state === 'fechado' ? (
          <span className="text-[0.85rem] text-muted-foreground">
            Conversas incluídas na assinatura
          </span>
        ) : community.state !== 'ok' ? null : canal ? null : (
          <span className="text-[0.85rem] text-muted-foreground">
            Sem novas conversas nesta semana
          </span>
        )}
      </div>
      {community.state === 'falhou' ? <FalhaParcial parte="as conversas novas" compacta /> : null}
      {canal ? (
        <>
          <p className="text-[0.85rem]">
            <b>{canal.name}</b> · {canal.more ? 'mais de ' : ''}
            {canal.newThreads} {canal.newThreads === 1 ? 'conversa nova' : 'conversas novas'}{' '}
            {desdeDia(canal.since, now) ?? 'nesta semana'}
          </p>
          <Link href={comunidadeCanalHref(canal.slug)} prefetch={false} className={LINK}>
            Ver as conversas
          </Link>
        </>
      ) : (
        <Link href={FAMILIA_ROUTES.comunidade} prefetch={false} className={LINK}>
          {community.state === 'fechado' ? 'Conhecer a Comunidade' : 'Ir para a Comunidade'}
        </Link>
      )}
    </section>
  )
}
