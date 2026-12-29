'use client'

import {
  SCHOOL_ROOM_REASON_TEXT_MAX,
  type SchoolRoomActionReason,
  type SchoolStaffRoom,
} from '@sistemazero/core/multiplayer/school-rooms'
import { useModalA11y } from '@sistemazero/ui/use-modal-a11y'
import { useRouter } from 'next/navigation'
import { useId, useState } from 'react'
import { escolaFetch, resultMessage } from '@/lib/escola-api'
import {
  ACTION_REASONS,
  actionBody,
  closeDialogText,
  removeDialogText,
} from '@/lib/school-game-rooms'

type Pedido =
  | { kind: 'close'; room: SchoolStaffRoom }
  | { kind: 'remove'; room: SchoolStaffRoom; profileId: string; label: string }

/**
 * Multiplayer na escola (pranchas Escola-Encerrar e Escola-Tirar): os botões "Encerrar a sala" e
 * "Tirar da sala" e a janela com o motivo obrigatório (três opções; "Outro motivo" abre um campo
 * de até 200 caracteres). O motivo fica no registro da turma, com o nome de quem fez e a hora. A
 * página lê de novo depois de encerrar ou tirar.
 */
export function GameRoomCloseButton({ classId, room }: { classId: string; room: SchoolStaffRoom }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button
        type="button"
        className="escola-btn2"
        data-tone="danger"
        data-size="sm"
        onClick={() => setOpen(true)}
      >
        Encerrar a sala
      </button>
      {open ? (
        <GameRoomDialog
          classId={classId}
          pedido={{ kind: 'close', room }}
          onClose={() => setOpen(false)}
        />
      ) : null}
    </>
  )
}

export function GameRoomRemoveButton({
  classId,
  room,
  profileId,
  label,
}: {
  classId: string
  room: SchoolStaffRoom
  profileId: string
  label: string
}) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button
        type="button"
        className="escola-btn2"
        data-tone="danger"
        data-size="sm"
        onClick={() => setOpen(true)}
      >
        Tirar da sala
      </button>
      {open ? (
        <GameRoomDialog
          classId={classId}
          pedido={{ kind: 'remove', room, profileId, label }}
          onClose={() => setOpen(false)}
        />
      ) : null}
    </>
  )
}

export function GameRoomDialog({
  classId,
  pedido,
  onClose,
}: {
  classId: string
  pedido: Pedido
  onClose: () => void
}) {
  const router = useRouter()
  const titleId = useId()
  const textId = useId()
  const [reason, setReason] = useState<SchoolRoomActionReason | null>(null)
  const [text, setText] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const ref = useModalA11y<HTMLDivElement>({ open: true, onClose: saving ? () => {} : onClose })
  const copy =
    pedido.kind === 'close' ? closeDialogText(pedido.room) : removeDialogText(pedido.label)
  const body = actionBody(reason, text)
  const base = `/api/escola/turmas/${classId}/salas-de-jogo/${pedido.room.roomId}`

  async function confirm() {
    if (!body) return
    setSaving(true)
    setError(null)
    const result = await escolaFetch(
      pedido.kind === 'close' ? `${base}/encerrar` : `${base}/alunos/${pedido.profileId}/tirar`,
      { method: 'POST', body },
    )
    setSaving(false)
    if (!result.ok) {
      setError(
        resultMessage(
          result,
          pedido.kind === 'close'
            ? 'Não deu para encerrar a sala agora.'
            : 'Não deu para tirar da sala agora.',
        ),
      )
      return
    }
    onClose()
    router.refresh()
  }

  return (
    <div
      role="presentation"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 60,
        background: 'rgba(15, 26, 51, 0.5)',
        display: 'grid',
        placeItems: 'center',
        padding: 16,
      }}
    >
      <div
        ref={ref}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={textId}
        className="escola-card"
        style={{ width: 'min(100%, 540px)', gap: 16 }}
      >
        <h2 id={titleId}>{copy.title}</h2>
        <p id={textId}>{copy.text}</p>
        <fieldset style={{ margin: 0, padding: 0, border: 0, display: 'grid', gap: 8 }}>
          <legend className="escola-b" style={{ marginBottom: 8 }}>
            Motivo
          </legend>
          {ACTION_REASONS.map((option) => (
            <label key={option.value} className="escola-radio">
              <input
                type="radio"
                name={`motivo-${titleId}`}
                value={option.value}
                checked={reason === option.value}
                onChange={() => setReason(option.value)}
              />
              <span>{option.label}</span>
            </label>
          ))}
        </fieldset>
        {reason === 'other' ? (
          <div className="escola-field">
            <label htmlFor={`${titleId}-texto`}>Escreva o motivo</label>
            <textarea
              id={`${titleId}-texto`}
              className="escola-input"
              rows={3}
              maxLength={SCHOOL_ROOM_REASON_TEXT_MAX}
              value={text}
              onChange={(event) => setText(event.target.value)}
            />
            <p className="escola-xs escola-sub">{`${[...text].length} de ${SCHOOL_ROOM_REASON_TEXT_MAX} caracteres`}</p>
          </div>
        ) : null}
        <p className="escola-sm escola-sub">
          O motivo fica no registro da turma, com o seu nome e a hora.
        </p>
        {error ? (
          <p className="escola-alert" data-tone="error" role="alert">
            {error}
          </p>
        ) : null}
        <div className="escola-wrap" style={{ justifyContent: 'flex-end' }}>
          <button type="button" className="escola-btn2" onClick={onClose} disabled={saving}>
            Voltar
          </button>
          <button
            type="button"
            className="escola-btn2"
            data-tone="danger"
            disabled={!body || saving}
            aria-busy={saving || undefined}
            onClick={() => void confirm()}
          >
            {pedido.kind === 'close' ? 'Encerrar a sala' : 'Tirar da sala'}
          </button>
        </div>
      </div>
    </div>
  )
}

/**
 * Multiplayer na escola (prancha Escola-Combinados): o combinado "Os alunos jogam juntos online".
 * Quem dá aula na turma e a coordenação ligam e desligam; desligar encerra na hora as salas abertas
 * da turma. A página lê de novo depois de salvar.
 */
export function GameRoomsSwitch({ classId, enabled }: { classId: string; enabled: boolean }) {
  const router = useRouter()
  const [on, setOn] = useState(enabled)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function change(next: boolean) {
    setSaving(true)
    setError(null)
    const result = await escolaFetch(`/api/escola/turmas/${classId}/salas-de-jogo`, {
      method: 'PUT',
      body: { enabled: next },
    })
    setSaving(false)
    if (!result.ok) {
      setError(resultMessage(result, 'Não deu para mudar as salas de jogo da turma agora.'))
      return
    }
    setOn(next)
    router.refresh()
  }

  return (
    <>
      <div className="escola-spread" style={{ alignItems: 'flex-start', flexWrap: 'nowrap' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0 }}>
          <p className="escola-b" id="salas-de-jogo-rotulo">
            Os alunos jogam juntos online
          </p>
          <p className="escola-sm escola-sub" id="salas-de-jogo-texto">
            Desligado: os alunos desta turma não abrem nem entram em salas de jogo. Ligado: eles
            abrem salas com os próprios jogos e jogam só com colegas da turma, cada um no próprio
            tablet.
          </p>
        </div>
        <button
          type="button"
          role="switch"
          className="escola-switch"
          aria-checked={on}
          aria-labelledby="salas-de-jogo-rotulo"
          aria-describedby="salas-de-jogo-texto"
          disabled={saving}
          onClick={() => void change(!on)}
        />
      </div>
      {error ? (
        <p className="escola-alert" data-tone="error" role="alert">
          {error}
        </p>
      ) : null}
    </>
  )
}
