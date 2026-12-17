import Link from 'next/link'
import { FalhaParcial } from '@/components/familia/estados/falha-parcial'
import { FAMILIA_ROUTES } from '@/lib/familia-routes'
import type { HomeData } from '@/lib/home-data'
import { desdeDia } from '@/lib/inicio'

const LINK = 'inline-flex min-h-11 items-center self-start font-bold text-(--parte) text-[0.85rem]'

/**
 * "No Mural" no Início sem criança e no sem curso (pranchas InicioSemCrianca e InicioSemCurso):
 * quantos jogos de adultos entraram no Mural nos últimos 7 dias ("3 jogos novos de adultos desde terça passada") e "Ver o Mural".
 * Sem jogo novo, "Nada novo"; a leitura que falhou diz "Não deu para ler agora", nunca zero.
 */
export function MuralCard({ mural, now }: { mural: NonNullable<HomeData['mural']>; now: Date }) {
  const lido = mural.state === 'ok' ? mural.value : null
  const desde = lido ? desdeDia(lido.since, now) : null
  return (
    <section
      aria-labelledby="no-mural"
      className="sz-cartao-parte sz-parte-criar flex flex-col gap-2 p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 id="no-mural" className="sz-h3 text-(--parte)">
          No Mural
        </h3>
        {mural.state === 'fechado' ? (
          <span className="text-[0.85rem] text-muted-foreground">
            Acesso fechado para esta conta
          </span>
        ) : !lido ? null : lido.novos === 0 ? (
          <span className="text-[0.85rem] text-muted-foreground">Nada novo</span>
        ) : null}
      </div>
      {mural.state === 'falhou' ? <FalhaParcial parte="os jogos novos" compacta /> : null}
      {lido && lido.novos > 0 ? (
        <p className="text-[0.85rem]">
          <b>
            {lido.mais ? 'Mais de ' : ''}
            {lido.novos} {lido.novos === 1 ? 'jogo novo' : 'jogos novos'}
          </b>{' '}
          de adultos {desde ?? 'nesta semana'}.
        </p>
      ) : null}
      <Link href={FAMILIA_ROUTES.mural} prefetch={false} className={LINK}>
        Ver o Mural
      </Link>
    </section>
  )
}
