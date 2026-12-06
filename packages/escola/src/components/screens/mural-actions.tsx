'use client'

import {
  SCHOOL_WALL_REASON_MAX,
  SCHOOL_WALL_STAFF_TEXTS,
  type SchoolWallDecision,
  type SchoolWallReviewItemView,
} from '@sistemazero/core/institutions'
import {
  type SchoolWallRuntimeSend,
  schoolWallRuntimeFailureText,
} from '@sistemazero/member-shell/lib/school-wall-runtime-host'
import dynamic from 'next/dynamic'
import { useRouter } from 'next/navigation'
import { useCallback, useState } from 'react'
import { escolaFetch } from '@/lib/escola-api'
import { wallDecisionDone, wallErrorText, wallItemActions } from '@/lib/school-wall'

const SchoolWallPlayer = dynamic(
  () =>
    import('@sistemazero/member-shell/components/studio/school-wall-player').then(
      (module) => module.SchoolWallPlayer,
    ),
  {
    ssr: false,
    loading: () => (
      <p className="escola-sm escola-sub" role="status">
        Carregando o jogo…
      </p>
    ),
  },
)

type Message = { tone: 'ok' | 'error'; text: string } | null
type Playing =
  | { kind: 'loading' }
  | {
      kind: 'ready'
      project: unknown
      /** D2: quem joga (a pessoa da equipe) e a versão do envio, para o Python e o Pro. */
      viewerId: string | null
    }
  | { kind: 'error'; text: string }
  | null

const FAILED = 'Não deu certo agora. Tente de novo.'
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/

/**
 * C4, P2 Mural da turma: jogar, aprovar, não aprovar (com o motivo que o aluno lê) e tirar do mural.
 * A decisão leva a revisão e a impressão do envio que a pessoa vê: se o aluno mudou o jogo depois,
 * o serviço recusa aprovar e a tela diz em texto. Revisão do C4: o jogo que mudou pode ser não
 * aprovado (ou tirado do mural, se estava lá). Depois de decidir, a página lê de novo.
 *
 * D2: o jogo de Python roda no ambiente que o BFF pede ao Members para esta pessoa (`/ambiente`) e
 * o do Pro no artefato que o BFF compila da versão do envio (`/pro`), no quadro isolado da aula.
 */
export function WallPostActions({
  item,
  list,
}: {
  item: SchoolWallReviewItemView
  list: 'pending' | 'onWall'
}) {
  const router = useRouter()
  const actions = wallItemActions(item, list)
  const [asking, setAsking] = useState<'recusar' | 'retirar' | null>(null)
  const [reason, setReason] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState<Message>(null)
  const [playing, setPlaying] = useState<Playing>(null)
  // Revisão do D2: o jogo que demorou demais pede para tentar de novo, e a extensão em construção
  // diz a regra; o resto fica com a frase da equipe.
  const onPlayError = useCallback(
    (cause?: Error) =>
      setPlaying({
        kind: 'error',
        text: schoolWallRuntimeFailureText(cause) ?? SCHOOL_WALL_STAFF_TEXTS.playUnavailable,
      }),
    [],
  )
  // D2: o pedido do ambiente (Python) e do jogo do Pro deste envio, sempre com o corpo vazio.
  const send = useCallback<SchoolWallRuntimeSend>(
    async (operation, signal) => {
      const result = await escolaFetch(`/api/escola/mural/${item.id}/${operation}`, {
        body: {},
        signal,
      })
      return { status: result.status, body: result.body }
    },
    [item.id],
  )

  async function decide(decision: SchoolWallDecision) {
    setLoading(true)
    setMessage(null)
    const motive = reason.trim()
    const result = await escolaFetch(`/api/escola/mural/${item.id}/decisao`, {
      body: {
        decision,
        revision: item.revision,
        contentFingerprint: item.contentFingerprint,
        ...(decision !== 'aprovar' && motive ? { reason: motive } : {}),
      },
    })
    setLoading(false)
    if (!result.ok) return setMessage({ tone: 'error', text: wallErrorText(result, FAILED) })
    setAsking(null)
    setReason('')
    setPlaying(null)
    setMessage({ tone: 'ok', text: wallDecisionDone(decision, item.title) })
    router.refresh()
  }

  async function play() {
    setPlaying({ kind: 'loading' })
    const result = await escolaFetch<{ project?: unknown; viewerId?: unknown }>(
      `/api/escola/mural/${item.id}/jogar`,
      { body: {} },
    )
    if (!result.ok || !result.body?.project)
      return setPlaying({
        kind: 'error',
        text: wallErrorText(result, SCHOOL_WALL_STAFF_TEXTS.playUnavailable),
      })
    const viewerId = result.body.viewerId
    setPlaying({
      kind: 'ready',
      project: result.body.project,
      viewerId: typeof viewerId === 'string' && UUID.test(viewerId) ? viewerId : null,
    })
  }

  const reasonId = `mural-motivo-${item.id}`
  return (
    <div className="escola-form" style={{ gap: 10 }}>
      <div className="escola-wrap">
        {actions.play ? (
          <button
            type="button"
            className="escola-btn2"
            data-size="sm"
            disabled={playing?.kind === 'loading'}
            onClick={play}
          >
            {SCHOOL_WALL_STAFF_TEXTS.play}
          </button>
        ) : null}
        {actions.approve ? (
          <button
            type="button"
            className="escola-btn"
            data-size="sm"
            disabled={loading}
            onClick={() => decide('aprovar')}
          >
            {SCHOOL_WALL_STAFF_TEXTS.approve}
          </button>
        ) : null}
        {actions.reject ? (
          <button
            type="button"
            className="escola-btn2"
            data-size="sm"
            aria-expanded={asking === 'recusar'}
            onClick={() => setAsking(asking === 'recusar' ? null : 'recusar')}
          >
            {SCHOOL_WALL_STAFF_TEXTS.reject}
          </button>
        ) : null}
        {actions.remove ? (
          <button
            type="button"
            className="escola-btn2"
            data-size="sm"
            data-tone="danger"
            aria-expanded={asking === 'retirar'}
            onClick={() => setAsking(asking === 'retirar' ? null : 'retirar')}
          >
            {SCHOOL_WALL_STAFF_TEXTS.remove}
          </button>
        ) : null}
      </div>
      {asking ? (
        <div className="escola-form" style={{ gap: 8 }}>
          <label className="escola-sm escola-b" htmlFor={reasonId}>
            {SCHOOL_WALL_STAFF_TEXTS.reasonLabel}
          </label>
          <textarea
            id={reasonId}
            className="escola-input"
            rows={2}
            maxLength={SCHOOL_WALL_REASON_MAX}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
          />
          <div className="escola-wrap">
            <button
              type="button"
              className="escola-btn2"
              data-size="sm"
              data-tone={asking === 'retirar' ? 'danger' : undefined}
              disabled={loading}
              onClick={() => decide(asking)}
            >
              {asking === 'retirar'
                ? `Sim, ${SCHOOL_WALL_STAFF_TEXTS.remove.toLowerCase()}`
                : `Sim, ${SCHOOL_WALL_STAFF_TEXTS.reject.toLowerCase()}`}
            </button>
            <button type="button" className="escola-link" onClick={() => setAsking(null)}>
              Voltar
            </button>
          </div>
        </div>
      ) : null}
      {playing?.kind === 'loading' ? (
        <p className="escola-sm escola-sub" role="status">
          Carregando o jogo…
        </p>
      ) : null}
      {playing?.kind === 'error' ? (
        <p className="escola-alert" data-tone="error" role="alert">
          {playing.text}
        </p>
      ) : null}
      {playing?.kind === 'ready' ? (
        <div className="escola-form" style={{ gap: 8 }}>
          <div
            style={{
              width: '100%',
              aspectRatio: '4 / 3',
              maxHeight: 520,
              borderRadius: 12,
              overflow: 'hidden',
            }}
          >
            <SchoolWallPlayer
              project={playing.project}
              title={item.title}
              className="h-full w-full"
              onError={onPlayError}
              runtime={
                playing.viewerId
                  ? {
                      postId: item.id,
                      userId: playing.viewerId,
                      // A versão da linha é a que o BFF confere (o jogo que mudou não abre).
                      version: {
                        revision: item.revision,
                        contentFingerprint: item.contentFingerprint,
                      },
                      send,
                    }
                  : undefined
              }
            />
          </div>
          <button type="button" className="escola-link" onClick={() => setPlaying(null)}>
            Fechar o jogo
          </button>
        </div>
      ) : null}
      {message ? (
        <p
          className="escola-alert"
          data-tone={message.tone}
          role={message.tone === 'error' ? 'alert' : 'status'}
        >
          {message.text}
        </p>
      ) : null}
    </div>
  )
}
