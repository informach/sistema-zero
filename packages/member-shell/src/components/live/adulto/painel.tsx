import type { LiveRoomView } from '@sistemazero/core/live'
import { Button } from '@sistemazero/ui'
import { Download, Send, X } from 'lucide-react'
import { useEffect, useId, useRef } from 'react'
import type { LiveLessonOutline } from '../../../lib/live/lesson-slot'
import type { PainelDaSala, PropsDoPainel } from '../telas-da-sala'
import { useBaixarMaterial, useConversa } from '../use-sala'

/** Esc fecha o painel, e o foco vai para o título dele ao abrir. */
function usePainelAberto(panel: PainelDaSala, onPanel: (panel: PainelDaSala) => void) {
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    if (panel) heading.current?.focus()
  }, [panel])
  useEffect(() => {
    if (!panel) return
    const close = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onPanel(null)
    }
    window.addEventListener('keydown', close)
    return () => window.removeEventListener('keydown', close)
  }, [panel, onPanel])
  return heading
}

/** A conversa e os materiais, ao lado da aula. */
export function Painel({
  room,
  panel,
  onPanel,
  canSendChat,
  busy,
  perform,
  deviceId,
  admitted,
  outline,
}: PropsDoPainel) {
  const titleId = useId()
  const heading = usePainelAberto(panel, onPanel)
  if (!panel) return null
  return (
    <aside
      aria-labelledby={titleId}
      className="fixed inset-x-0 bottom-0 z-40 flex max-h-[80dvh] flex-col rounded-t-[1.5rem] border bg-card shadow-2xl md:inset-y-4 md:right-4 md:left-auto md:max-h-none md:w-[24rem] md:rounded-[1.5rem]"
    >
      <div className="flex items-center justify-between gap-2 border-b p-4">
        <h2 id={titleId} ref={heading} tabIndex={-1} className="sz-display text-xl outline-none">
          {panel === 'chat' ? 'Conversa da turma' : 'Materiais'}
        </h2>
        <Button
          variant="ghost"
          className="min-h-11 min-w-11"
          aria-label="Fechar"
          onClick={() => onPanel(null)}
        >
          <X className="size-5" />
        </Button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto p-4">
        {panel === 'chat' ? (
          <Chat
            room={room}
            canSend={canSendChat}
            busy={busy}
            perform={perform}
            deviceId={deviceId}
            admitted={admitted}
          />
        ) : (
          <Materials room={room} outline={outline} />
        )}
      </div>
    </aside>
  )
}

function Chat({
  room,
  canSend,
  busy,
  perform,
  deviceId,
  admitted,
}: {
  room: LiveRoomView
  canSend: boolean
  busy: boolean
  perform(path: string, body: unknown): Promise<boolean>
  deviceId: string
  admitted: boolean
}) {
  const { messages, pinned, message, setMessage, closedReason, end, enviar, reservada } =
    useConversa({ room, canSend, perform, deviceId })
  if (!admitted)
    return (
      <p className="font-medium text-muted-foreground">
        A conversa aparece quando você entrar na sala.
      </p>
    )
  return (
    <div className="flex h-full flex-col gap-3">
      {pinned.length ? (
        <div className="space-y-2 rounded-2xl bg-muted p-3">
          <p className="font-extrabold text-xs uppercase tracking-wide">Recado fixado</p>
          {pinned.map((item) => (
            <p key={item.id} className="whitespace-pre-wrap break-words font-semibold">
              {item.text}
            </p>
          ))}
        </div>
      ) : null}
      <ol className="space-y-2.5" aria-label="Mensagens da turma">
        {messages.length === 0 ? (
          <li className="font-medium text-muted-foreground">Ainda não há mensagens.</li>
        ) : null}
        {messages.map((item) => {
          const mine = item.authorId === room.actorId
          return (
            <li
              key={item.id}
              className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 ${mine ? 'ml-auto bg-primary text-primary-foreground' : 'bg-muted'}`}
            >
              <p className="font-extrabold text-xs">
                {mine
                  ? 'Você'
                  : item.role === 'teacher'
                    ? `${item.authorName} · conduz a turma`
                    : item.authorName}
                {item.toTeacher ? ' · só para quem conduz' : ''}
              </p>
              <p className="whitespace-pre-wrap break-words">{item.text}</p>
            </li>
          )
        })}
        <li ref={end} aria-hidden />
      </ol>
      <form className="mt-auto space-y-2" onSubmit={(event) => void enviar(event)}>
        <label htmlFor="live-message" className="sr-only">
          Mensagem para a turma
        </label>
        {closedReason ? (
          <p id="live-message-closed" className="font-medium text-muted-foreground text-sm">
            {closedReason}
          </p>
        ) : null}
        <textarea
          id="live-message"
          maxLength={500}
          rows={2}
          placeholder="Escreva para a turma…"
          aria-describedby={closedReason ? 'live-message-closed' : undefined}
          className="w-full rounded-xl border bg-background p-3 font-medium"
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          disabled={Boolean(closedReason) || busy}
        />
        {reservada ? (
          <label className="flex items-center gap-2 font-semibold text-sm">
            <input
              type="checkbox"
              checked={reservada.ligada}
              onChange={(event) => reservada.mudar(event.target.checked)}
              className="size-4"
            />
            Só para quem conduz (a turma não vê)
          </label>
        ) : null}
        <Button
          type="submit"
          className="min-h-11 w-full"
          disabled={Boolean(closedReason) || busy || !message.trim()}
        >
          <Send className="size-4" />
          Enviar
        </Button>
      </form>
    </div>
  )
}

function Materials({ room, outline }: { room: LiveRoomView; outline: LiveLessonOutline | null }) {
  const lesson = room.lesson
  const { problem, pending, download } = useBaixarMaterial(lesson)
  const materials = lesson ? (outline?.attachments ?? []) : []
  if (!materials.length || !lesson)
    return (
      <p className="font-medium text-muted-foreground">
        Este encontro não tem arquivos para baixar. Tudo o que você vai usar já está na aula.
      </p>
    )
  return (
    <div className="space-y-3">
      {problem ? (
        <p role="alert" className="rounded-xl bg-destructive/10 p-3 font-semibold text-sm">
          {problem}
        </p>
      ) : null}
      <ul className="space-y-2">
        {materials.map((material) => (
          <li key={material.id}>
            <button
              type="button"
              disabled={pending !== null}
              onClick={() => void download(material.id, material.label)}
              className="sz-card-sm flex min-h-12 w-full items-center gap-3 p-3 text-left font-bold disabled:opacity-60"
            >
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                <Download className="size-4" aria-hidden />
              </span>
              <span className="min-w-0 flex-1 truncate">{material.label}</span>
              <span className="text-primary text-sm">
                {pending === material.id ? 'Baixando…' : 'Baixar'}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
