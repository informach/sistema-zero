'use client'

import {
  SCHOOL_ACTIVITY_INSTRUCTION_MAX,
  type SchoolActivityJoinerView,
  type SchoolActivityResultRowView,
} from '@sistemazero/core/institutions'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { escolaFetch, resultMessage } from '@/lib/escola-api'
import { plural } from '@/lib/escola-format'
import { resultsCsv } from '@/lib/teaching'

/**
 * As ações do P7 Resultado da atividade: mudar o prazo, baixar a planilha (montada no navegador com
 * as linhas da tela), atribuir ou descartar o rascunho, encerrar, mudar a instrução (versão nova) e
 * enviar para quem entrou depois na turma. Cada uma chama o BFF e depois `router.refresh()`.
 */

function useAction() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  async function run(
    path: string,
    init: { method?: 'POST' | 'PATCH'; body?: unknown },
    fallback: string,
  ): Promise<boolean> {
    setLoading(true)
    setError(null)
    const result = await escolaFetch(path, init)
    setLoading(false)
    if (!result.ok) {
      setError(resultMessage(result, fallback))
      return false
    }
    router.refresh()
    return true
  }
  return { loading, error, run }
}

function ErrorLine({ error }: { error: string | null }) {
  return error ? (
    <p className="escola-alert" data-tone="error" role="alert">
      {error}
    </p>
  ) : null
}

/** "Mudar o prazo" e "Baixar a planilha" (o cabeçalho). */
export function ResultHeaderActions({
  activityId,
  dueOn,
  title,
  rows,
  editable,
}: {
  activityId: string
  dueOn: string | null
  title: string
  rows: SchoolActivityResultRowView[] | null
  editable: boolean
}) {
  const [editing, setEditing] = useState(false)
  const [value, setValue] = useState(dueOn ?? '')
  const { loading, error, run } = useAction()

  function download() {
    if (!rows) return
    const blob = new Blob([resultsCsv(title, rows)], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'resultado-da-atividade.csv'
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
  }

  async function save(event: React.FormEvent) {
    event.preventDefault()
    const ok = await run(
      `/api/escola/atividades/${activityId}`,
      { method: 'PATCH', body: { dueOn: value || null } },
      'O prazo não mudou agora. Tente de novo.',
    )
    if (ok) setEditing(false)
  }

  return (
    <div className="escola-wrap" style={{ alignItems: 'flex-start' }}>
      {editable && !editing ? (
        <button type="button" className="escola-btn2" onClick={() => setEditing(true)}>
          Mudar o prazo
        </button>
      ) : null}
      {editing ? (
        <form className="escola-wrap" onSubmit={save} style={{ alignItems: 'flex-end' }}>
          <div className="escola-field">
            <label htmlFor="p7-prazo">Novo prazo</label>
            <input
              id="p7-prazo"
              type="date"
              className="escola-input"
              value={value}
              onChange={(e) => setValue(e.target.value)}
            />
          </div>
          <button type="submit" className="escola-btn" disabled={loading}>
            {loading ? 'Salvando...' : value ? 'Salvar o prazo' : 'Tirar o prazo'}
          </button>
          <button type="button" className="escola-btn2" onClick={() => setEditing(false)}>
            Cancelar
          </button>
          <ErrorLine error={error} />
        </form>
      ) : null}
      <button type="button" className="escola-btn2" disabled={!rows} onClick={download}>
        Baixar a planilha
      </button>
    </div>
  )
}

/** O rascunho: atribuir agora ou descartar. */
export function DraftActions({ activityId }: { activityId: string }) {
  const { loading, error, run } = useAction()
  const [confirming, setConfirming] = useState(false)
  return (
    <section className="escola-card" aria-labelledby="p7-rascunho">
      <h2 id="p7-rascunho">Rascunho guardado</h2>
      <p className="escola-sub">
        Os alunos ainda não receberam. Atribuir prende a versão publicada da aula ou da atividade de
        agora e manda para os alunos com a matrícula ativa.
      </p>
      <ErrorLine error={error} />
      <div className="escola-wrap">
        <button
          type="button"
          className="escola-btn"
          disabled={loading}
          onClick={() =>
            run(
              `/api/escola/atividades/${activityId}/atribuir`,
              {},
              'A atividade não foi atribuída agora. Tente de novo.',
            )
          }
        >
          Atribuir agora
        </button>
        {confirming ? (
          <>
            <button
              type="button"
              className="escola-btn2"
              data-tone="danger"
              disabled={loading}
              onClick={() =>
                run(
                  `/api/escola/atividades/${activityId}/encerrar`,
                  {},
                  'O rascunho não foi descartado agora. Tente de novo.',
                )
              }
            >
              Sim, descartar
            </button>
            <button type="button" className="escola-btn2" onClick={() => setConfirming(false)}>
              Manter
            </button>
          </>
        ) : (
          <button type="button" className="escola-btn2" onClick={() => setConfirming(true)}>
            Descartar o rascunho
          </button>
        )}
      </div>
    </section>
  )
}

/** Encerrar a atividade aberta (com a confirmação na linha). */
export function CloseActivity({ activityId }: { activityId: string }) {
  const { loading, error, run } = useAction()
  const [confirming, setConfirming] = useState(false)
  return (
    <div className="escola-wrap" style={{ flexDirection: 'column', alignItems: 'flex-start' }}>
      {confirming ? (
        <>
          <p className="escola-sm">
            Encerrar fecha a atividade para os alunos. O que cada um fez e os recados continuam
            aqui.
          </p>
          <div className="escola-wrap">
            <button
              type="button"
              className="escola-btn2"
              data-tone="danger"
              disabled={loading}
              onClick={() =>
                run(
                  `/api/escola/atividades/${activityId}/encerrar`,
                  {},
                  'A atividade não foi encerrada agora. Tente de novo.',
                )
              }
            >
              Sim, encerrar
            </button>
            <button type="button" className="escola-btn2" onClick={() => setConfirming(false)}>
              Manter aberta
            </button>
          </div>
        </>
      ) : (
        <button type="button" className="escola-btn2" onClick={() => setConfirming(true)}>
          Encerrar a atividade
        </button>
      )}
      <ErrorLine error={error} />
    </div>
  )
}

/** Mudar a instrução: cada instrução nova é uma versão nova (o aluno vê a de agora quando abre). */
export function InstructionForm({ activityId, current }: { activityId: string; current: string }) {
  const [editing, setEditing] = useState(false)
  const [value, setValue] = useState(current)
  const { loading, error, run } = useAction()
  const tooLong = [...value].length > SCHOOL_ACTIVITY_INSTRUCTION_MAX
  if (!editing)
    return (
      <button type="button" className="escola-link" onClick={() => setEditing(true)}>
        Mudar a instrução
      </button>
    )
  return (
    <form
      className="escola-form"
      onSubmit={async (event) => {
        event.preventDefault()
        if (!value.trim() || tooLong) return
        const ok = await run(
          `/api/escola/atividades/${activityId}`,
          { method: 'PATCH', body: { instruction: value } },
          'A instrução não mudou agora. Tente de novo.',
        )
        if (ok) setEditing(false)
      }}
    >
      <div className="escola-field">
        <label htmlFor="p7-instrucao">Nova instrução</label>
        <textarea
          id="p7-instrucao"
          className="escola-input"
          value={value}
          aria-invalid={tooLong ? 'true' : undefined}
          onChange={(e) => setValue(e.target.value)}
        />
      </div>
      <ErrorLine error={error} />
      <div className="escola-wrap">
        <button type="submit" className="escola-btn" disabled={loading || !value.trim() || tooLong}>
          {loading ? 'Salvando...' : 'Salvar a instrução'}
        </button>
        <button type="button" className="escola-btn2" onClick={() => setEditing(false)}>
          Cancelar
        </button>
      </div>
    </form>
  )
}

/** Quem entrou na turma depois de atribuir: recebe só com a confirmação. */
export function JoinersCard({
  activityId,
  joiners,
}: {
  activityId: string
  joiners: SchoolActivityJoinerView[]
}) {
  const { loading, error, run } = useAction()
  return (
    <section className="escola-card" aria-labelledby="p7-entraram">
      <h3 id="p7-entraram">Entraram na turma depois</h3>
      <p className="escola-sm escola-sub">
        {`${joiners.map((j) => j.name).join(', ')}. Quem entra depois só recebe se você confirmar.`}
      </p>
      <ErrorLine error={error} />
      <button
        type="button"
        className="escola-btn"
        data-size="sm"
        disabled={loading}
        onClick={() =>
          run(
            `/api/escola/atividades/${activityId}/quem-entrou`,
            { body: { enrollmentIds: joiners.map((j) => j.enrollmentId) } },
            'A atividade não foi enviada agora. Tente de novo.',
          )
        }
      >
        {`Enviar para ${plural(joiners.length, 'aluno', 'alunos')}`}
      </button>
    </section>
  )
}
