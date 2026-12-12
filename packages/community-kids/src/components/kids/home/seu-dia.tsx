import { Check, Flame, Target, Trophy, Zap } from 'lucide-react'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'
import { escadinhaDaLiga, knownTier, nextTier, prevTier, tierInfo } from '@/lib/league-info'
import type { MetaDoDia } from '@/lib/meta-do-dia'
import { missionLabel } from '@/lib/mission-label'
import type { LeagueMeView, MissionView } from '@/lib/types'

const DIAS = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'] as const
const DIAS_NOME = ['segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado', 'domingo'] as const
const BARRA = ['#2fbf71', '#ffc02e', '#6e9bff'] as const

/** A sequência de dias do cartão: os dias seguidos e a semana (0 = segunda … 6 = domingo). */
export interface SeuDiaDias {
  readonly dias: number
  readonly semana: readonly boolean[] | undefined
  readonly hoje: number
}

/**
 * O cartão único da direita do Início (Marco C, C2; pranchas EX-8, CO-8, IN-8 e AQ-8): "Seu dia"
 * (no Arquiteto, "Sua semana") com três partes separadas por divisórias: a sequência de dias com a
 * semana, as missões do dia (até 3) e a liga (a divisão, a posição, a escadinha com quem está logo
 * acima e logo abaixo, até onde se sobe, quantos sobem e descem e "Ver liga"). A parte sem dado (ou
 * escondida pelos pais: a sequência, a liga) some sem deixar buraco; sem nenhuma, o cartão some.
 */
export function SeuDia({
  titulo = 'Seu dia',
  arquiteto = false,
  dias,
  xpSemana = null,
  missoes,
  liga,
  meta = null,
  extra,
}: {
  titulo?: string
  /** O desenho mais denso do Arquiteto (`aq-*`): os números da semana e a lista compacta. */
  arquiteto?: boolean
  /** `null` = sem a leitura ou os pais esconderam a sequência. */
  dias: SeuDiaDias | null
  /** O XP da semana (Arquiteto). */
  xpSemana?: number | null
  missoes: readonly MissionView[]
  /** `null` = sem a leitura, ou os pais esconderam a liga e o ranking. */
  liga: LeagueMeView | null
  /** A meta do dia do Inventor: a primeira parte, junto da sequência (decisão da dona, 12/12). */
  meta?: MetaDoDia | null
  /** O que vem antes das partes. */
  extra?: ReactNode
}) {
  const partes: { id: string; corpo: ReactNode }[] = []
  if (extra) partes.push({ id: 'extra', corpo: extra })
  if (dias || xpSemana !== null || meta)
    partes.push({
      id: 'dias',
      corpo: (
        <>
          <Sequencia titulo={titulo} dias={dias} xpSemana={xpSemana} arquiteto={arquiteto} />
          {meta ? <MetaDoDiaAnel meta={meta} /> : null}
        </>
      ),
    })
  if (missoes.length)
    partes.push({ id: 'missoes', corpo: <Missoes missoes={missoes} arquiteto={arquiteto} /> })
  if (liga && knownTier(liga.tier)) partes.push({ id: 'liga', corpo: <Liga liga={liga} /> })
  if (!partes.length) return null
  const temTitulo = partes.some((parte) => parte.id === 'dias')
  return (
    <aside
      aria-label={titulo}
      className={cn(
        arquiteto ? 'aq-carta' : 'fx-carta',
        'flex flex-col divide-y-2 divide-(--sz-line) xl:w-[21.25rem] xl:shrink-0',
      )}
    >
      {temTitulo ? null : <h2 className="sr-only">{titulo}</h2>}
      {partes.map((parte) => (
        <div key={parte.id} className="flex flex-col gap-3 p-5" data-parte={parte.id}>
          {parte.corpo}
        </div>
      ))}
    </aside>
  )
}

function Sequencia({
  titulo,
  dias,
  xpSemana,
  arquiteto,
}: {
  titulo: string
  dias: SeuDiaDias | null
  xpSemana: number | null
  arquiteto: boolean
}) {
  return (
    <>
      <h2 className={arquiteto ? 'sz-display text-[1.1875rem]' : 'sz-display text-2xl'}>
        {titulo}
      </h2>
      {arquiteto ? (
        <div className="flex gap-6">
          {xpSemana !== null ? (
            <div className="aq-kpi">
              <b className="text-(--sz-action)">{xpSemana.toLocaleString('pt-BR')}</b>
              <span>XP na semana</span>
            </div>
          ) : null}
          {dias ? (
            <div className="aq-kpi">
              <b className="text-[#e8590c]">{dias.dias}</b>
              <span>{dias.dias === 1 ? 'dia seguido' : 'dias seguidos'}</span>
            </div>
          ) : null}
        </div>
      ) : dias ? (
        <p className="flex items-center gap-2 font-extrabold text-lg">
          <Flame
            className="size-6 text-[#ff7a00]"
            fill="currentColor"
            strokeWidth={1.5}
            aria-hidden
          />
          {dias.dias === 1 ? '1 dia seguido' : `${dias.dias} dias seguidos`}
        </p>
      ) : null}
      {dias?.semana && dias.semana.length === 7 ? (
        <ol aria-label="Dias da semana" className="m-0 flex list-none justify-between p-0">
          {DIAS.map((letra, index) => {
            const feito = dias.semana?.[index] === true
            return (
              <li
                // biome-ignore lint/suspicious/noArrayIndexKey: os sete dias fixos da semana
                key={index}
                className="flex flex-col items-center gap-1"
                aria-label={`${DIAS_NOME[index]}: ${feito ? 'feito' : 'ainda não'}`}
              >
                <span
                  aria-hidden
                  className={cn(
                    'grid place-items-center rounded-full',
                    arquiteto ? 'size-[1.875rem]' : 'size-9',
                    feito ? 'bg-[#ff9600] text-white' : 'bg-(--sz-surface-2) text-[#b9c6d9]',
                    index === dias.hoje && 'ring-[#ff9600] ring-[3px] ring-offset-2',
                  )}
                >
                  <Flame className="size-4" fill="currentColor" strokeWidth={1.5} />
                </span>
                <b aria-hidden className="text-(--sz-ink-muted) text-xs">
                  {letra}
                </b>
              </li>
            )
          })}
        </ol>
      ) : null}
      {dias && !arquiteto ? (
        <p className="font-bold text-(--sz-ink-muted) text-sm">
          Faça uma parte por dia para manter o fogo aceso.
        </p>
      ) : null}
    </>
  )
}

function Missoes({ missoes, arquiteto }: { missoes: readonly MissionView[]; arquiteto: boolean }) {
  const feitas = missoes.filter((missao) => missao.completed || missao.progress >= missao.target)
  return (
    <>
      <div className="flex items-center gap-3">
        <h2 className={arquiteto ? 'font-black text-[1.0625rem]' : 'font-black text-xl'}>
          Missões do dia
        </h2>
        {arquiteto ? (
          <span className="ml-auto font-bold text-(--sz-ink-muted) text-sm">
            {feitas.length} de {Math.min(3, missoes.length)}
          </span>
        ) : (
          <Link
            href="/perfil#missoes"
            prefetch={false}
            className="ml-auto inline-flex min-h-11 items-center font-black text-(--sz-action) text-sm uppercase tracking-[0.06em]"
          >
            Ver tudo
          </Link>
        )}
      </div>
      <ul className={cn('m-0 flex list-none flex-col p-0', arquiteto ? 'gap-2.5' : 'gap-3')}>
        {missoes.slice(0, 3).map((missao, index) => {
          const feita = missao.completed || missao.progress >= missao.target
          const parte = Math.min(missao.progress, missao.target)
          const pct = Math.max(4, Math.round((parte / Math.max(1, missao.target)) * 100))
          return (
            <li key={missao.slug} className="flex items-center gap-3">
              <span
                aria-hidden
                className={cn(
                  'grid shrink-0 place-items-center rounded-lg',
                  arquiteto ? 'size-7' : 'size-9',
                  feita ? 'bg-[#2fbf71] text-white' : 'bg-(--sz-yellow-surface) text-[#8a6100]',
                )}
              >
                {feita ? (
                  <Check className="size-4" strokeWidth={3} />
                ) : (
                  <Target className="size-4" />
                )}
              </span>
              {arquiteto ? (
                <>
                  <span className="min-w-0 flex-1 font-extrabold text-[0.9375rem] leading-tight">
                    {missionLabel(missao)}
                  </span>
                  <b className="shrink-0 text-(--sz-ink-muted) text-sm">
                    {parte} de {missao.target}
                  </b>
                </>
              ) : (
                <span className="flex min-w-0 flex-1 flex-col gap-1.5">
                  <span className="font-extrabold leading-tight">{missionLabel(missao)}</span>
                  <span className="flex items-center gap-2.5">
                    <span
                      className="fx-barra h-2.5 flex-1"
                      role="img"
                      aria-label={`${parte} de ${missao.target}`}
                    >
                      <i
                        style={{
                          width: `${pct}%`,
                          ['--fx-cor' as string]: BARRA[index % BARRA.length],
                        }}
                      />
                    </span>
                    <b aria-hidden className="text-(--sz-ink-muted) text-xs">
                      {parte} de {missao.target}
                    </b>
                  </span>
                </span>
              )}
            </li>
          )
        })}
      </ul>
    </>
  )
}

function Liga({ liga }: { liga: LeagueMeView }) {
  const info = tierInfo(liga.tier)
  const acima = nextTier(liga.tier)
  const abaixo = prevTier(liga.tier)
  // Na primeira divisão ninguém desce, mesmo que a semana marque os últimos.
  const desce = abaixo !== null ? liga.relegationCount : 0
  const sobe = acima !== null ? liga.promotionCount : 0
  const escadinha = escadinhaDaLiga(liga)
  const regra = [
    sobe > 0
      ? `${sobe === 1 ? 'O primeiro sobe' : `Os ${sobe} primeiros sobem`} para a Liga ${tierInfo(acima ?? '').labelPt}.`
      : acima
        ? null
        : 'Esta é a liga mais alta.',
    desce > 0 ? (desce === 1 ? 'O último desce.' : `Os ${desce} últimos descem.`) : null,
  ]
    .filter(Boolean)
    .join(' ')
  return (
    <>
      <div className="flex items-center gap-3">
        <span
          aria-hidden
          className="grid size-12 shrink-0 place-items-center rounded-xl text-white shadow-[inset_0_-4px_0_rgb(0_0_0/0.2)]"
          style={{ background: info.color }}
        >
          <Trophy className="size-6" />
        </span>
        <div className="flex min-w-0 flex-col">
          <h2 className="font-black text-xl">Liga {info.labelPt}</h2>
          <p className="font-bold text-(--sz-ink-muted) text-sm">
            Você está em {liga.myPosition}º. Termina no domingo.
          </p>
        </div>
      </div>
      {escadinha.length ? (
        <ol
          aria-label="Sua posição na liga"
          className="m-0 flex list-none flex-col overflow-hidden rounded-xl p-0 shadow-[0_0_0_1.5px_var(--sz-line)]"
        >
          {escadinha.map((degrau) =>
            degrau.kind === 'sobem' ? (
              <li
                key="sobem"
                className="flex items-center gap-2 px-3 py-1.5 font-black text-[#0b7a54] text-xs uppercase tracking-[0.08em]"
              >
                <span aria-hidden className="h-0.5 flex-1 bg-[#2fbf71]" />
                Sobem até o {degrau.ate}º
                <span aria-hidden className="h-0.5 flex-1 bg-[#2fbf71]" />
              </li>
            ) : (
              <li
                key={degrau.position}
                aria-current={degrau.eu ? 'true' : undefined}
                className={cn(
                  'flex items-center gap-3 px-3 py-2 font-bold text-sm',
                  degrau.eu && 'bg-[#e8eeff] font-black text-(--sz-action)',
                )}
              >
                <span className="w-7 shrink-0">{degrau.position}º</span>
                <span className="min-w-0 flex-1 truncate">{degrau.nome}</span>
                <span className="shrink-0">{degrau.xp.toLocaleString('pt-BR')} XP</span>
              </li>
            ),
          )}
        </ol>
      ) : null}
      <div className="flex items-end gap-3">
        <p className="min-w-0 flex-1 font-bold text-(--sz-ink-muted) text-xs">{regra}</p>
        <Link
          href="/ranking#liga"
          prefetch={false}
          className="inline-flex min-h-11 shrink-0 items-center font-black text-(--sz-action) text-sm uppercase tracking-[0.06em]"
        >
          Ver liga
        </Link>
      </div>
    </>
  )
}

/** A meta do dia do Inventor em anel (XP de hoje contra a meta), dentro da parte da sequência. */
function MetaDoDiaAnel({ meta }: { meta: MetaDoDia }) {
  const raio = 24
  const volta = 2 * Math.PI * raio
  return (
    <div className="flex items-center gap-3" data-meta-do-dia>
      <svg
        width="64"
        height="64"
        viewBox="0 0 64 64"
        role="img"
        aria-label={`Meta do dia: ${meta.feito} de ${meta.meta} XP hoje`}
        className="shrink-0"
      >
        <circle cx="32" cy="32" r={raio} fill="none" stroke="#dde5f0" strokeWidth="9" />
        <circle
          cx="32"
          cy="32"
          r={raio}
          fill="none"
          stroke="#ffc02e"
          strokeWidth="9"
          strokeLinecap="round"
          strokeDasharray={`${(volta * meta.percentual) / 100} ${volta}`}
          transform="rotate(-90 32 32)"
        />
        <g transform="translate(23 23)" className="text-[#b98100]">
          <Zap width="18" height="18" fill="currentColor" stroke="none" aria-hidden />
        </g>
      </svg>
      <div>
        <p className="m-0 font-black text-lg">
          Meta do dia: {meta.feito} de {meta.meta} XP
        </p>
        <p className="m-0 font-bold text-(--sz-ink-muted) text-sm">{meta.frase}</p>
      </div>
    </div>
  )
}
