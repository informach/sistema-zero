'use client'

import type { LiveCatalogView } from '@sistemazero/core/live'
import { Check, Users, Video } from 'lucide-react'
import Link from 'next/link'
import { NaoDeuParaLer } from '@/components/familia/crianca/partes'
import { Vazio } from '@/components/familia/estados'
import {
  agendaDoAdulto,
  apoioDoEncontro,
  blocoDaData,
  dataDoEncontro,
  type EncontroDaAgenda,
  encontroNDeM,
  SALA_ABRE_MINUTOS_ANTES,
  salaAberta,
  salaHref,
} from '@/lib/aprender-oficinas'
import { cn } from '@/lib/cn'
import { FAMILIA_ROUTES } from '@/lib/familia-routes'
import type { Read } from '@/lib/home-data'

/**
 * Oficinas ao vivo em Aprender (Mesa da família, lote 4, prancha Oficinas): o próximo encontro com
 * a data em bloco e quando a sala abre, os seguintes, os anteriores numa tabela com "Você esteve"
 * e o atalho para as oficinas das crianças, que moram em Minha família › Fazer junto. Sem botão de
 * compra. A sala (`/oficinas/aulas/<id>`) abre por navegação completa (`<a>`): câmera e microfone
 * dependem dos cabeçalhos dela.
 */
export function Oficinas({
  agenda,
  temCrianca,
  now,
}: {
  agenda: Read<LiveCatalogView>
  temCrianca: boolean
  /** O relógio (a prova fixa um). */
  now?: Date
}) {
  if (agenda.state !== 'ok')
    return (
      <div className="flex flex-col gap-5">
        <section aria-label="Seus encontros" className="sz-card p-5">
          <NaoDeuParaLer>Os seus encontros continuam marcados.</NaoDeuParaLer>
        </section>
        {temCrianca ? <OficinasDasCriancas /> : null}
      </div>
    )
  const { proximo, depois, anteriores, temPresenca } = agendaDoAdulto(agenda.value, now)
  return (
    <div className="flex flex-col gap-5">
      {proximo ? (
        <ProximoEncontro encontro={proximo} />
      ) : (
        <Vazio
          cartao
          nivel={2}
          icone={Video}
          titulo="Nenhum encontro marcado agora"
          texto={
            temCrianca
              ? 'Se você se inscrever em uma oficina, o encontro aparece aqui. As oficinas das crianças ficam em Fazer junto.'
              : 'Se você se inscrever em uma oficina, a data e o link da sala vão aparecer aqui. Enquanto isso, você pode seguir com seus cursos.'
          }
          acao={
            temCrianca
              ? { rotulo: 'Ir para Fazer junto', href: FAMILIA_ROUTES.fazerJunto }
              : { rotulo: 'Ver meus cursos', href: `${FAMILIA_ROUTES.aprender}?acesso=liberados` }
          }
        />
      )}
      {depois.length ? (
        <Tabela id="oficinas-depois" titulo="Depois deste" encontros={depois} presenca={false} />
      ) : null}
      {anteriores.length ? (
        <Tabela
          id="oficinas-anteriores"
          titulo="Encontros anteriores"
          encontros={anteriores}
          presenca={temPresenca}
        />
      ) : null}
      {temCrianca ? <OficinasDasCriancas /> : null}
    </div>
  )
}

function ProximoEncontro({ encontro }: { encontro: EncontroDaAgenda }) {
  const data = blocoDaData(encontro)
  const aberta = salaAberta(encontro)
  const nDeM = encontroNDeM(encontro)
  const apoio = apoioDoEncontro(encontro)
  return (
    <section
      aria-labelledby="oficinas-proximo"
      className="sz-card grid overflow-hidden p-0 md:grid-cols-[12.5rem_minmax(0,1fr)]"
    >
      <div className="flex items-center justify-center gap-x-4 gap-y-0.5 bg-(--parte-aprender) p-5 text-(--pen-cartao) max-md:flex-wrap md:flex-col md:p-6">
        <span className="sz-kicker text-(--pen-cartao)! opacity-90">{data.diaDaSemana}</span>
        <span className="font-black text-[3.1rem] leading-none max-md:text-[2.4rem]">
          {data.dia}
        </span>
        <span className="font-extrabold">{data.mes}</span>
        <span className="sz-tag bg-(--pen-cartao) text-(--parte-aprender) md:mt-2">
          {data.hora}
        </span>
      </div>
      <div className="flex min-w-0 flex-col gap-3 p-5 md:px-7 md:py-6">
        <div className="flex flex-wrap gap-2">
          {encontro.estado === 'live' ? (
            <span className="sz-tag sz-tag-erro">Ao vivo agora</span>
          ) : (
            <span className="sz-tag sz-tag-azul">Próximo encontro</span>
          )}
        </div>
        <h2 id="oficinas-proximo" className="sz-h2 [overflow-wrap:anywhere]">
          {encontro.oficina}
          {nDeM ? ` · ${nDeM}` : ''}
        </h2>
        {apoio ? <p className="text-muted-foreground">{apoio}</p> : null}
        <div className="flex flex-wrap items-center gap-3">
          {aberta ? (
            // Navegação completa: a sala libera câmera e microfone pelos cabeçalhos DELA.
            <a href={salaHref(encontro.id)} className="sz-btn min-h-11">
              <Video aria-hidden />
              Entrar na sala
            </a>
          ) : (
            <button type="button" className="sz-btn min-h-11" disabled>
              <Video aria-hidden />
              Entrar na sala
            </button>
          )}
          <span className="text-[0.9rem] text-muted-foreground">
            {aberta
              ? 'A sala está aberta.'
              : `A sala abre ${SALA_ABRE_MINUTOS_ANTES} minutos antes.`}
          </span>
        </div>
      </div>
    </section>
  )
}

const LINHA =
  'max-md:grid max-md:grid-cols-[minmax(0,1fr)_auto] max-md:items-center max-md:gap-x-3 max-md:gap-y-1 max-md:border-border max-md:border-b max-md:py-3 max-md:last:border-b-0'
const CELULA = 'max-md:block max-md:border-0 max-md:p-0'

function Tabela({
  id,
  titulo,
  encontros,
  presenca,
}: {
  id: string
  titulo: string
  encontros: readonly EncontroDaAgenda[]
  /** Mostra a coluna "Você esteve" (algum encontro diz). */
  presenca: boolean
}) {
  return (
    <section aria-labelledby={id} className="sz-card flex min-w-0 flex-col gap-2.5 p-5 max-md:p-4">
      <h2 id={id} className="sz-h3">
        {titulo}
      </h2>
      <table className="sz-tabela max-md:block">
        <thead className="max-md:sr-only">
          <tr>
            <th scope="col">Data</th>
            <th scope="col">Oficina</th>
            {presenca ? <th scope="col">Você esteve</th> : null}
            <th scope="col">
              <span className="sr-only">Abrir</span>
            </th>
          </tr>
        </thead>
        <tbody className="max-md:flex max-md:flex-col">
          {encontros.map((encontro) => {
            const nDeM = encontroNDeM(encontro)
            return (
              <tr key={encontro.id} className={LINHA}>
                <td
                  className={cn(
                    CELULA,
                    'whitespace-nowrap max-md:col-span-2 max-md:text-[0.85rem] max-md:text-muted-foreground',
                  )}
                >
                  {dataDoEncontro(encontro)}
                </td>
                <td className={cn(CELULA, '[overflow-wrap:anywhere]')}>
                  <b>{encontro.oficina}</b>
                  {nDeM ? ` · ${nDeM}` : ''}
                </td>
                {presenca ? (
                  <td className={cn(CELULA, 'max-md:col-start-1')}>
                    {encontro.esteve === true ? (
                      <span className="sz-tag sz-tag-ok">
                        <Check aria-hidden />
                        Sim
                        <span className="sr-only">, você esteve</span>
                      </span>
                    ) : encontro.esteve === false ? (
                      <span className="sz-tag">
                        Não<span className="sr-only">, você não esteve</span>
                      </span>
                    ) : null}
                  </td>
                ) : null}
                <td className={cn(CELULA, 'text-right max-md:col-start-2 max-md:row-start-2')}>
                  <AcaoDoEncontro encontro={encontro} />
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </section>
  )
}

/** O que dá para fazer com o encontro: rever a gravação, abrir a sala ou nada (prazo encerrado). */
function AcaoDoEncontro({ encontro }: { encontro: EncontroDaAgenda }) {
  if (encontro.encerrado || encontro.estado === 'cancelled')
    return (
      <span className="text-[0.85rem] text-muted-foreground">
        {encontro.estado === 'cancelled' ? 'Cancelado' : 'Prazo encerrado'}
      </span>
    )
  const rotulo =
    encontro.estado === 'ended'
      ? encontro.gravacao
        ? 'Rever a gravação'
        : 'Ver o encontro'
      : 'Ver o encontro'
  return (
    <a
      href={salaHref(encontro.id)}
      aria-label={`${rotulo}: ${encontro.oficina}, ${dataDoEncontro(encontro)}`}
      className="sz-btn-quiet sz-btn-sm min-h-11 text-[0.85rem]"
    >
      {rotulo}
    </a>
  )
}

function OficinasDasCriancas() {
  return (
    <section
      aria-labelledby="oficinas-criancas"
      className="sz-cartao-parte sz-parte-familia flex flex-wrap items-center gap-4 p-5"
    >
      <span className="sz-ico sz-ico-forte">
        <Users aria-hidden />
      </span>
      <div className="flex min-w-0 flex-1 basis-[16rem] flex-col gap-0.5">
        <h2 id="oficinas-criancas" className="sz-h3">
          Oficinas das crianças
        </h2>
        <p className="text-[0.9rem]">
          Os encontros das crianças, os lugares da turma e a autorização de gravação ficam em Minha
          família.
        </p>
      </div>
      <Link href={FAMILIA_ROUTES.fazerJunto} prefetch={false} className="sz-btn-outline min-h-11">
        Abrir em Minha família
      </Link>
    </section>
  )
}
