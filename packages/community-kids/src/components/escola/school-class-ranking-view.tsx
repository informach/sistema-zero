import { rankingMonthName } from '@sistemazero/core/age-bands'
import type { SchoolClassRankingStudentView } from '@sistemazero/core/institutions'
import Link from 'next/link'
import { cn } from '@/lib/cn'

const CARD = 'flex flex-col gap-3 rounded-3xl border border-border bg-card p-5 shadow-sm'

/**
 * Trilhas por faixa (U3, prancha GE-Tablet): o ranking da turma no tablet da escola. O XP do mês de
 * cada colega pelo apelido do crachá, a linha do próprio aluno em destaque ("você") e como ganhar
 * mais XP. Desligado (ou o aluno fora do ranking), a tela diz isso sem mostrar ninguém.
 */
export function SchoolClassRankingView({
  ranking,
}: {
  /** `null` quando a leitura não veio agora. */
  ranking: SchoolClassRankingStudentView | null
}) {
  const on = ranking?.enabled === true ? ranking : null
  const me = on?.entries.find((entry) => entry.isMe) ?? null
  const month = on ? rankingMonthName(on.monthKey) : null
  const subtitle = on
    ? `${on.className} · o XP de ${month ?? 'este mês'}.${me ? ` Você está em ${me.position}º!` : ''}`
    : null
  return (
    <>
      <div className="flex flex-col gap-2">
        <h1 className="sz-display text-[clamp(2rem,4vw,2.75rem)]">Ranking da turma</h1>
        {subtitle ? <p className="text-muted-foreground text-xl">{subtitle}</p> : null}
      </div>
      {ranking === null ? (
        <p role="status" className={CARD}>
          O ranking da turma não abriu agora. Tente de novo daqui a pouco.
        </p>
      ) : !on ? (
        <p role="status" className={CARD}>
          O ranking da turma não está aparecendo para você agora.
        </p>
      ) : on.entries.length === 0 ? (
        <p role="status" className={CARD}>
          Ninguém da turma ganhou XP neste mês ainda. Que tal começar?
        </p>
      ) : (
        <section className={CARD} aria-label={`Ranking da turma ${on.className}`}>
          <ol className="m-0 flex list-none flex-col gap-1.5 p-0">
            {on.entries.map((entry, index) => (
              <li
                // O tablet não recebe id de ninguém (só o apelido e `isMe`), e a lista não muda de
                // ordem depois de pronta: a posição na lista é a chave estável.
                // biome-ignore lint/suspicious/noArrayIndexKey: sem id por desenho (privacidade)
                key={index}
                aria-current={entry.isMe ? 'true' : undefined}
                className={cn(
                  'flex min-h-14 items-center gap-4 rounded-2xl px-4',
                  entry.isMe
                    ? 'border-2 border-(--sz-kids-azul) bg-(--band-ceu)'
                    : index % 2 === 0
                      ? 'bg-(--band-ceu)'
                      : '',
                )}
              >
                <span className="w-6 text-center font-extrabold text-lg">{entry.position}</span>
                <span
                  aria-hidden="true"
                  className="grid size-9 shrink-0 place-items-center rounded-full bg-card font-extrabold"
                >
                  {entry.firstName.charAt(0).toUpperCase()}
                </span>
                <span className="flex min-w-0 flex-1 items-center gap-2 font-bold">
                  <span className="truncate">{entry.firstName}</span>
                  {entry.isMe ? (
                    <span className="font-extrabold text-(--sz-kids-azul-texto) text-sm">você</span>
                  ) : null}
                </span>
                <span className="font-extrabold tabular-nums">
                  {`${entry.xp.toLocaleString('pt-BR')} XP`}
                </span>
              </li>
            ))}
          </ol>
        </section>
      )}
      <section className={cn(CARD, 'flex-row flex-wrap items-center justify-between')}>
        <div className="flex min-w-0 flex-col gap-1">
          <strong>Como ganhar mais XP</strong>
          <span className="text-muted-foreground">
            Termine as atividades da professora, complete trilhas e tente os desafios. Desafio vale
            em dobro!
          </span>
        </div>
        <Link
          href="/escola/atividades"
          prefetch={false}
          className="kids-marca inline-flex min-h-11 items-center rounded-full px-5 font-bold"
        >
          Ver atividades
        </Link>
      </section>
    </>
  )
}
