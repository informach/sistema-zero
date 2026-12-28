'use client'

import type {
  ActivityAttemptCard,
  LearnerLibraryCard,
  SharedLearningSessionView,
} from '@sistemazero/core/activity-attempts'
import {
  ActivityAttemptCardSchema,
  type ActivityCatalogueCursor,
  LearnerLibraryAccessSchema,
  LearnerLibraryPageSchema,
  type SharedLearningSessionCursor,
  SharedLearningSessionListSchema,
} from '@sistemazero/core/activity-attempts'
import { activityLearnerTitle } from '@sistemazero/core/activity-library/activity-title'
import {
  cataloguePageQuery,
  useCataloguePage,
} from '@sistemazero/member-shell/components/activity-library/catalogue-page'
import { EsperaDaFaixa } from '@sistemazero/member-shell/components/estados/estados-da-faixa'
import {
  AvisoDeFalha,
  Botao,
  Cartao,
  Grade,
  Recado,
  TituloDaParte,
} from '@sistemazero/member-shell/components/kids'
import { sessionFetch as fetch } from '@sistemazero/member-shell/lib/session-fetch'
import { ChevronDown, Users } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useCallback, useLayoutEffect, useRef, useState } from 'react'
import { z } from 'zod'
import { NaoAbriu } from '@/components/kids/moldura/nao-abriu'
import { ToDoList } from './to-do-list'

type Home = {
  attempts: ActivityAttemptCard[]
}
const PARTE = 'flex flex-col gap-[calc(var(--fx-vao)*0.6)]'
const SEM_BIBLIOTECA =
  'Quando houver bibliotecas disponíveis para você, elas aparecem nesta página.'
const OPEN = new Set(['created', 'in_progress', 'paused', 'ready_for_review'])

/**
 * Kids → Atividades (proposta Família, Etapa 3): Minhas bibliotecas, Para fazer (o que os
 * responsáveis sugeriram), Continuar e os convites de dupla.
 */
const libraryKey = (item: LearnerLibraryCard) => item.libraryId
const pairKey = (item: SharedLearningSessionView) => item.id
export function LibrariesHome({ subjectKey }: { subjectKey: string }) {
  const router = useRouter()
  const current = useRef<{
    subjectKey: string
    epoch: number
    mounted: boolean
    request: AbortController | null
  }>({ subjectKey, epoch: 0, mounted: false, request: null })
  // Close the old operation during render, before even layout/passive effects can run (A→B→A too).
  if (current.current.subjectKey !== subjectKey) {
    current.current.subjectKey = subjectKey
    current.current.epoch++
  }
  const [mutation, setMutation] = useState<{
    subjectKey: string
    joining: string | null
    message: string | null
  }>({ subjectKey, joining: null, message: null })
  const joining = mutation.subjectKey === subjectKey ? mutation.joining : null
  const message = mutation.subjectKey === subjectKey ? mutation.message : null
  useLayoutEffect(() => {
    current.current.mounted = true
    return () => {
      current.current.mounted = false
      current.current.epoch++
      current.current.request?.abort()
    }
  }, [])
  useLayoutEffect(() => {
    current.current.request?.abort()
    current.current.request = null
    setMutation({ subjectKey, joining: null, message: null })
  }, [subjectKey])
  const loadPage = useCallback(
    async (cursor: ActivityCatalogueCursor | null, signal: AbortSignal) => {
      const response = await fetch(`/api/bibliotecas?${cataloguePageQuery(cursor)}`, {
        cache: 'no-store',
        signal,
      })
      if (!response.ok) throw new Error('Não deu para abrir as bibliotecas agora.')
      const body: unknown = await response.json()
      const parsed = z
        .object({
          libraries: LearnerLibraryPageSchema,
          attempts: ActivityAttemptCardSchema.array(),
        })
        .parse(body)
      return { ...parsed.libraries, metadata: { attempts: parsed.attempts } }
    },
    [],
  )
  const catalog = useCataloguePage<LearnerLibraryCard, Home>(subjectKey, loadPage, libraryKey)
  const home = catalog.page?.metadata
  const load = catalog.reload

  async function join(pair: SharedLearningSessionView) {
    if (!current.current.mounted || current.current.subjectKey !== subjectKey) return
    const subject = subjectKey,
      epoch = ++current.current.epoch,
      request = new AbortController()
    current.current.request?.abort()
    current.current.request = request
    const isCurrent = () =>
      current.current.mounted &&
      current.current.subjectKey === subject &&
      current.current.epoch === epoch &&
      !request.signal.aborted
    setMutation({ subjectKey: subject, joining: pair.id, message: null })
    try {
      const access = await fetch(`/api/bibliotecas/acesso/${pair.libraryId}`, {
        cache: 'no-store',
        signal: request.signal,
      })
      if (!isCurrent()) return
      if (!access.ok)
        throw new Error(
          access.status === 403
            ? 'A biblioteca desta dupla não está liberada para você.'
            : 'Não deu para conferir o acesso agora.',
        )
      const license = LearnerLibraryAccessSchema.parse(await access.json())
      if (!isCurrent()) return
      const response = await fetch(`/api/bibliotecas/duplas/${pair.id}/entrar`, {
        method: 'POST',
        signal: request.signal,
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          operationId: crypto.randomUUID(),
          libraryLicenseId: license.libraryLicenseId,
        }),
      })
      const body = (await response.json().catch(() => null)) as {
        attempt?: { id: string }
        error?: { message?: string }
      } | null
      if (!isCurrent()) return
      if (!response.ok || !body?.attempt)
        throw new Error(body?.error?.message ?? 'Não deu para entrar na dupla agora.')
      router.push(`/bibliotecas/tentativa/${body.attempt.id}`)
    } catch (error) {
      if (isCurrent())
        setMutation({
          subjectKey: subject,
          joining: pair.id,
          message: error instanceof Error ? error.message : 'Não deu para entrar na dupla agora.',
        })
    } finally {
      if (isCurrent()) setMutation((old) => ({ ...old, joining: null }))
    }
  }

  if (catalog.error && !catalog.page)
    return (
      <NaoAbriu
        titulo="As bibliotecas não vieram agora"
        frase="Suas estrelas estão guardadas."
        saida="aprender"
        tentarDeNovo={() => void load()}
      />
    )
  if (!home || !catalog.page)
    return <EsperaDaFaixa ferramenta="mapa" frase="Abrindo as bibliotecas" />
  const continuing = home.attempts.filter((attempt) => OPEN.has(attempt.state))
  return (
    <div className="flex flex-col gap-(--fx-vao)">
      {message ? <AvisoDeFalha>{message}</AvisoDeFalha> : null}
      <section aria-labelledby="acervo-titulo" className={PARTE}>
        <TituloDaParte id="acervo-titulo" ouvir={null}>
          Minhas bibliotecas
        </TituloDaParte>
        {catalog.page.items.length ? (
          <Grade>
            {catalog.page.items.map((library) => (
              <li key={library.libraryId}>
                <Cartao como={Link} prefetch={false} href={`/bibliotecas/${library.libraryId}`}>
                  {library.label ? <span className="kz-apoio">{library.label}</span> : null}
                  <span className="kz-nome">{library.title}</span>
                  {library.description ? (
                    <span className="kz-apoio">{library.description}</span>
                  ) : null}
                </Cartao>
              </li>
            ))}
          </Grade>
        ) : catalog.page.hasMore ? (
          <p role="status">Ainda há bibliotecas para conferir.</p>
        ) : (
          <Recado
            titulo="Ainda não há biblioteca por aqui"
            ouvir={['Ainda não há biblioteca por aqui.', SEM_BIBLIOTECA]}
          >
            {SEM_BIBLIOTECA}
          </Recado>
        )}
        {catalog.error ? <AvisoDeFalha>{catalog.error}</AvisoDeFalha> : null}
        {catalog.page.hasMore ? (
          <Botao
            papel="outro"
            icone={ChevronDown}
            className="self-center"
            disabled={catalog.loading}
            onClick={() => void catalog.more()}
          >
            Ver mais bibliotecas
          </Botao>
        ) : null}
      </section>
      <ToDoList subjectKey={subjectKey} />
      {continuing.length ? (
        <section aria-labelledby="continuar-titulo" className={PARTE}>
          <TituloDaParte id="continuar-titulo" ouvir={null}>
            Continuar
          </TituloDaParte>
          <Grade colunas={2}>
            {continuing.map((attempt) => (
              <li key={attempt.attemptId}>
                <Cartao
                  como={Link}
                  prefetch={false}
                  href={`/bibliotecas/tentativa/${attempt.attemptId}`}
                >
                  <span className="kz-nome">{activityLearnerTitle(attempt.activityTitle)}</span>
                  <span className="kz-apoio">
                    {attempt.state === 'paused' ? 'Em pausa' : 'Em construção'}
                  </span>
                </Cartao>
              </li>
            ))}
          </Grade>
        </section>
      ) : null}
      <PairInvitations key={subjectKey} subjectKey={subjectKey} joining={joining} onJoin={join} />
    </div>
  )
}

function PairInvitations({
  subjectKey,
  joining,
  onJoin,
}: {
  subjectKey: string
  joining: string | null
  onJoin: (pair: SharedLearningSessionView) => Promise<void>
}) {
  const loadPairs = useCallback(
    async (cursor: SharedLearningSessionCursor | null, signal: AbortSignal) => {
      const response = await fetch(`/api/bibliotecas/duplas?${cataloguePageQuery(cursor)}`, {
        cache: 'no-store',
        signal,
      })
      if (!response.ok) throw new Error('Não deu para conferir os convites de dupla agora.')
      const page = SharedLearningSessionListSchema.parse(await response.json())
      return { ...page, items: page.sessions }
    },
    [],
  )
  const pairs = useCataloguePage<SharedLearningSessionView, undefined, SharedLearningSessionCursor>(
    subjectKey,
    loadPairs,
    pairKey,
  )

  return (
    <section aria-labelledby="duplas-titulo" className={PARTE}>
      <TituloDaParte id="duplas-titulo" ouvir={null}>
        Atividades em dupla
      </TituloDaParte>
      <Grade colunas={2}>
        {pairs.page?.items.map((pair) => (
          <Cartao key={pair.id} como="li">
            <span className="kz-nome">{activityLearnerTitle(pair.activityTitle)}</span>
            <span className="kz-apoio">
              Cada um tem a sua parte. Quem estiver mexendo no projeto fica registrado.
            </span>
            <Botao
              papel="outro"
              icone={Users}
              disabled={joining === pair.id}
              onClick={() => onJoin(pair)}
            >
              Fazer em dupla
            </Botao>
          </Cartao>
        ))}
      </Grade>
      {pairs.error ? (
        <>
          <AvisoDeFalha>{pairs.error}</AvisoDeFalha>
          <Botao papel="denovo" className="self-start" onClick={() => void pairs.reload()}>
            Tentar ver as duplas novamente
          </Botao>
        </>
      ) : null}
      {!pairs.page && !pairs.error ? <p role="status">Conferindo os convites de dupla...</p> : null}
      {pairs.page && !pairs.page.items.length && !pairs.page.hasMore ? (
        <p>Nenhum convite de dupla por aqui.</p>
      ) : null}
      {pairs.page?.hasMore ? (
        <Botao
          papel="outro"
          icone={ChevronDown}
          className="self-center"
          disabled={pairs.loading}
          onClick={() => void pairs.more()}
        >
          Ver mais duplas
        </Botao>
      ) : null}
    </section>
  )
}
