'use client'

import { Check } from 'lucide-react'
import type { ReactNode } from 'react'
// ⚠️ Caminho relativo, e não o alias `@/`: o ensaio visual do kids compila o editor pelo CAMINHO.
import {
  type Conferencia,
  type RegraConferida,
  recadoDaMissaoPronta,
} from '../../lib/missoes-do-computador/conferir'

export const CARTAO = 'rounded-2xl border border-border bg-card p-5 text-card-foreground'
export const TITULO = 'font-display text-lg font-bold'

/** As regras em palavras. Verde: cumprida. Com `!`: o exemplo não cumpre. */
export function Regras({
  regras,
  comProblema = false,
}: {
  regras: readonly RegraConferida[]
  comProblema?: boolean
}) {
  return (
    <ol className="divide-y divide-border">
      {regras.map((r, i) => (
        <li key={r.chave + r.texto} className="flex gap-3 py-3.5 first:pt-1 last:pb-0">
          <span
            className={`grid size-7 shrink-0 place-items-center rounded-full text-sm font-bold ${
              r.certa
                ? 'bg-success text-white'
                : comProblema
                  ? 'bg-warning text-white'
                  : 'bg-muted text-foreground'
            }`}
          >
            {r.certa ? <Check className="size-4" strokeWidth={3} /> : comProblema ? '!' : i + 1}
            <span className="sr-only">{r.certa ? 'Feita' : 'Falta'}</span>
          </span>
          <div className="min-w-0 space-y-0.5">
            <p className="break-words font-semibold leading-snug">{r.texto}</p>
            {comProblema && r.noExemplo ? (
              <p className="break-words text-sm font-semibold text-warning">{r.noExemplo}</p>
            ) : null}
            <p className="break-words text-sm text-muted-foreground">Dica do Zappy: {r.dica}</p>
          </div>
        </li>
      ))}
    </ol>
  )
}

function Recado({
  tom,
  titulo,
  children,
}: {
  tom: 'pronta' | 'problema'
  titulo: string
  children: ReactNode
}) {
  const certo = tom === 'pronta'
  return (
    <div
      role={certo ? 'status' : 'alert'}
      className={`flex items-center gap-4 rounded-2xl p-4 sm:px-5 ${
        certo ? 'bg-(--kz-guardado-suave)' : 'bg-warning-tint'
      }`}
    >
      <span
        aria-hidden
        className={`grid size-9 shrink-0 place-items-center rounded-full text-lg font-bold text-white ${
          certo ? 'bg-success' : 'bg-warning'
        }`}
      >
        {certo ? <Check className="size-5" strokeWidth={3} /> : '!'}
      </span>
      <div>
        <p className="font-bold">{titulo}</p>
        <p>{children}</p>
      </div>
    </div>
  )
}

/** Os dados, as regras e o exemplo da missão. `null`: os dados nem formam uma missão. */
export function ConferirMissao({
  conferencia,
  hints,
}: {
  conferencia: Conferencia | null
  hints: readonly string[]
}) {
  if (!conferencia)
    return (
      <Recado tom="problema" titulo="Revise os dados e a solução desta missão.">
        Falta uma parte no manifesto. A missão só pode ir para a aula depois do ajuste.
      </Recado>
    )
  const { pronta, problema, regras, exemplo, solution } = conferencia
  return (
    <div className="space-y-5">
      {pronta ? (
        <Recado tom="pronta" titulo="Pronta para usar">
          {recadoDaMissaoPronta(conferencia)}
        </Recado>
      ) : (
        <Recado tom="problema" titulo="Revise os dados e a solução desta missão.">
          {problema} A missão só pode ir para a aula depois do ajuste.
        </Recado>
      )}
      <div className="grid items-start gap-5 lg:grid-cols-2">
        <section className={CARTAO}>
          <h2 className={`${TITULO} mb-2`}>As regras e as dicas</h2>
          <Regras regras={regras} comProblema />
        </section>
        <section className={CARTAO}>
          <h2 className={`${TITULO} mb-2`}>O caminho do exemplo</h2>
          <ol className="list-decimal space-y-2 break-words pl-6">
            {exemplo.map((acao, i) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: a lista nunca muda de ordem, e a mesma ação pode vir duas vezes.
              <li key={i}>{acao}</li>
            ))}
          </ol>
        </section>
        <section className={CARTAO}>
          <h2 className={`${TITULO} mb-2`}>
            {hints.length > 1 ? 'As dicas, na ordem' : 'A primeira dica'}
          </h2>
          {hints.map((dica) => (
            <p key={dica} className="mt-1">
              {dica}
            </p>
          ))}
        </section>
        <section className={CARTAO}>
          <h2 className={`${TITULO} mb-2`}>O que o Zappy diz no acerto</h2>
          <p>{solution.explanation}</p>
        </section>
      </div>
    </div>
  )
}
