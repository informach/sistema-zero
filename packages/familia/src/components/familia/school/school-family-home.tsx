import { FAMILY_PACKAGE_BOARD, FAMILY_PACKAGE_BOARD_TEXT } from '@sistemazero/core/family-commerce'
import { Check, X } from 'lucide-react'
import Link from 'next/link'
import { childHref } from '@/app/(app)/minha-familia/parent-routes'
import { BandLabel, ChildAvatar, ChildTone } from '@/components/familia/child-tone'
import { FalhaParcial } from '@/components/familia/estados/falha-parcial'
import { activityState, firstName, mainEnrollment } from '@/lib/child-school'
import { FAMILIA_ROUTES } from '@/lib/familia-routes'
import type { SchoolHomeChild } from '@/lib/home-data'
import { atividadePedida, atividadesDaEscola, atividadeTitulo, naDia } from '@/lib/inicio'

const LINK = 'inline-flex min-h-11 items-center font-bold text-(--link) text-[0.85rem]'

/**
 * O Início da família que só tem o acesso da escola (lote F, F7; Mesa da família, prancha
 * InicioEscola): o cartão de cada criança com "Em casa | Na escola", as atividades da escola
 * desta semana e o recado da professora (só leitura); ao lado, o que a escola vê e não vê e o
 * pacote da família com o preço do quadro único (`FAMILY_PACKAGE_BOARD_TEXT`). O cartão do pacote
 * é o mesmo para qualquer adulto sem assinatura e não usa nada do que a escola sabe do aluno.
 */
export function SchoolFamilySection({
  items,
  now,
}: {
  items: readonly SchoolHomeChild[]
  now: Date
}) {
  if (!items.length) return null
  const only = items.length === 1 ? items[0] : null
  return (
    <div className="grid items-start gap-5 max-md:gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
      <div className="flex min-w-0 flex-col gap-5 max-md:gap-4">
        {items.map((item) => (
          <SchoolWeekCard key={item.id} item={item} now={now} />
        ))}
      </div>
      <div className="flex flex-col gap-5 max-md:gap-4">
        <EscolaVe name={only ? firstName(only.name) : null} profileId={only?.id ?? null} />
        <PacoteDaFamilia />
      </div>
    </div>
  )
}

function SchoolWeekCard({ item, now }: { item: SchoolHomeChild; now: Date }) {
  const enrollment = mainEnrollment(item.school)
  const name = firstName(item.name)
  const titleId = `escola-${item.id}`
  if (!enrollment) return null
  const semana = atividadesDaEscola(item.school, now)
  const recado = item.recado.state === 'ok' ? item.recado.value : null
  return (
    <ChildTone
      as="article"
      band={item.band}
      aria-labelledby={titleId}
      className="sz-card flex flex-col overflow-hidden"
    >
      <div className="flex flex-wrap items-center gap-3.5 bg-(--parte-suave) px-5 py-4 max-md:px-4 max-md:py-3">
        <ChildAvatar name={item.name} band={item.band} photoUrl={item.photoUrl} />
        <div className="flex min-w-0 flex-1 basis-40 flex-col gap-0.5">
          <h2 id={titleId} className="sz-h3 [overflow-wrap:anywhere]">
            {name}
          </h2>
          <span className="font-extrabold text-(--parte) text-[0.85rem]">
            <BandLabel band={item.band} />
            {item.band ? ' · ' : ''}Turma {enrollment.className}
          </span>
        </div>
        <nav aria-label={`Onde: ${name}`} className="flex gap-1.5">
          <Link href={childHref(item.id)} prefetch={false} className="sz-filtro text-[0.85rem]">
            Em casa
          </Link>
          <span aria-current="true" className="sz-filtro text-[0.85rem]">
            Na escola
          </span>
        </nav>
      </div>
      <div className="flex flex-col gap-4.5 p-5 max-md:gap-3.5 max-md:p-4">
        {semana ? (
          <div className="flex flex-col gap-1">
            <h3 className="font-extrabold text-[0.95rem]">{semana.titulo}</h3>
            <ul className="flex flex-col">
              {semana.atividades.map((activity) => {
                const state = activityState(activity)
                const pedida = atividadePedida(activity, now)
                return (
                  <li
                    key={activity.activityId}
                    className="flex items-center justify-between gap-3 border-border border-t py-2.5 first:border-t-0"
                  >
                    <div className="flex min-w-0 flex-col">
                      <b className="[overflow-wrap:anywhere]">{atividadeTitulo(activity)}</b>
                      <span className="text-[0.85rem] text-muted-foreground">
                        {[pedida, state.detail].filter(Boolean).join(' · ')}
                      </span>
                    </div>
                    <span
                      className={
                        state.tone === 'run' ? 'sz-tag sz-tag-azul shrink-0' : 'sz-tag shrink-0'
                      }
                    >
                      {state.label}
                    </span>
                  </li>
                )
              })}
            </ul>
          </div>
        ) : null}
        {recado ? (
          <div className="sz-flat flex flex-col gap-1.5 p-4">
            <div className="flex flex-wrap items-center justify-between gap-x-3">
              <span className="sz-kicker text-(--ok)">Recado da professora</span>
              <span className="text-[0.85rem] text-muted-foreground">
                Só leitura{naDia(recado.createdAt, now) ? ` · ${naDia(recado.createdAt, now)}` : ''}
              </span>
            </div>
            <p className="line-clamp-4">“{recado.body}”</p>
            <span className="text-[0.85rem] text-muted-foreground">
              Prof. da turma {recado.className}
            </span>
          </div>
        ) : item.recado.state === 'falhou' ? (
          <FalhaParcial parte="os recados da professora" compacta />
        ) : null}
        <div className="flex flex-wrap items-center justify-between gap-x-3 text-[0.85rem]">
          <span className="text-muted-foreground">
            Registros mostram o que {name} fez, e não medem o quanto sabe.
          </span>
          <Link href={childHref(item.id, 'escola')} prefetch={false} className={LINK}>
            Ver a semana de {name}
          </Link>
        </div>
      </div>
    </ChildTone>
  )
}

/**
 * O que a escola vê e o que não vê (o mesmo que `SchoolSeesCards` diz na aba Escola), com o
 * caminho para decidir. Com mais de uma criança, a frase fala de cada criança.
 */
function EscolaVe({ name, profileId }: { name: string | null; profileId: string | null }) {
  const quem = name ?? 'cada criança'
  const linha = (ok: boolean, texto: string) => (
    <li key={texto} className="flex items-start gap-2.5">
      {ok ? (
        <Check className="mt-0.5 size-5 shrink-0 text-(--ok)" aria-hidden />
      ) : (
        <X className="mt-0.5 size-5 shrink-0 text-(--erro)" aria-hidden />
      )}
      {texto}
    </li>
  )
  return (
    <section aria-labelledby="escola-ve" className="sz-card flex flex-col gap-3.5 p-5">
      <h3 id="escola-ve" className="sz-h3">
        O que a escola vê
      </h3>
      <ul className="m-0 flex list-none flex-col gap-2 p-0 text-[0.85rem]">
        {linha(true, `O que ${quem} faz nas atividades da escola`)}
        {linha(true, `Os recados entre ${quem} e a professora`)}
      </ul>
      <hr className="h-px border-0 bg-border" />
      <h3 className="sz-h3">O que a escola não vê</h3>
      <ul className="m-0 flex list-none flex-col gap-2 p-0 text-[0.85rem]">
        {linha(false, `O que ${quem} faz em casa por conta própria`)}
        {linha(false, 'Os limites da família e as suas perguntas')}
      </ul>
      <Link
        href={profileId ? childHref(profileId, 'autorizacoes') : FAMILIA_ROUTES.minhaFamilia}
        prefetch={false}
        className={`${LINK} self-start`}
      >
        Decidir o que a escola pode saber
      </Link>
    </section>
  )
}

const board = FAMILY_PACKAGE_BOARD_TEXT
const [mensal, anual] = board.planos

/**
 * "Se quiser também em casa": o pacote da família com o preço do quadro único do Core. O mesmo
 * texto para qualquer adulto: nada da criança nem da escola.
 */
export function PacoteDaFamilia() {
  return (
    <section
      aria-labelledby="pacote-da-familia"
      className="sz-cartao-parte sz-parte-conta flex flex-col gap-3 p-5"
    >
      <span className="sz-kicker text-(--parte)">Se quiser também em casa</span>
      <h3 id="pacote-da-familia" className="sz-h3">
        {board.titulo}
      </h3>
      <p className="text-[0.85rem]">
        Todos os cursos, as bibliotecas, as quatro ferramentas e a Comunidade, para{' '}
        {FAMILY_PACKAGE_BOARD.adults} adultos e {FAMILY_PACKAGE_BOARD.children} crianças. A escola
        continua igual.
      </p>
      {mensal && anual ? (
        <p>
          <b className="text-[1.22rem]">{mensal.preco}</b>
          <span className="text-[0.85rem] text-muted-foreground">
            {' '}
            {mensal.periodo} · ou {anual.preco} {anual.periodo}
          </span>
        </p>
      ) : null}
      <Link href={FAMILIA_ROUTES.pacote} prefetch={false} className="sz-btn-outline self-start">
        Ver o que vem no pacote
      </Link>
      <span className="text-[0.85rem] text-muted-foreground">
        Cancele pela Conta quando quiser, sem telefonema.
      </span>
    </section>
  )
}
