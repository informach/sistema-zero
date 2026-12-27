'use client'

import type { LiveRoomView } from '@sistemazero/core/live'
import { CalendarDays, Download, FileText, LockKeyhole, Pin, Send } from 'lucide-react'
import { useId } from 'react'
import type { LiveLessonOutline } from '../../../lib/live/lesson-slot'
import {
  AvisoDeFalha,
  Botao,
  Campo,
  Interruptor,
  Ladrilho,
  Lembrete,
  Linha,
  Lista,
  PainelDoEditor,
} from '../../kids'
import { useSalaDoKids } from '../live-room-options'
import type { PropsDoPainel } from '../telas-da-sala'
import { useBaixarMaterial, useConversa } from '../use-sala'

/**
 * A conversa ou os materiais, ao lado da aula: a sala continua à vista, por isso não é janela. No
 * celular, sobe do pé da tela, até onde a tela deixa.
 */
const LUGAR =
  'kz-sala__painel [--pe:calc(var(--sz-lesson-nav-height,0px)+var(--sz-lesson-tabs-height,0px)+var(--sz-live-bar-height,0px))] fixed inset-x-0 bottom-(--pe) z-40 h-auto max-h-[min(62dvh,100dvh-var(--pe)-0.5rem)] rounded-t-(--fx-raio-carta) shadow-2xl md:inset-x-auto md:top-4 md:right-4 md:mb-4 md:max-h-none md:rounded-(--fx-raio-carta) md:w-[27rem]'

export function Painel(props: PropsDoPainel) {
  const { panel, onPanel, room, outline } = props
  if (!panel) return null
  const fechar = () => onPanel(null)
  return panel === 'chat' ? (
    <Conversa {...props} onFechar={fechar} />
  ) : (
    <PainelDoEditor titulo="Materiais" onFechar={fechar} className={LUGAR}>
      <Materiais room={room} outline={outline} />
    </PainelDoEditor>
  )
}

function Conversa({
  quieto,
  onPanel,
  room,
  canSendChat,
  busy,
  perform,
  deviceId,
  admitted,
  onFechar,
}: PropsDoPainel & { onFechar(): void }) {
  const { Rosto } = useSalaDoKids()
  const conversa = useConversa({ room, canSend: canSendChat, perform, deviceId })
  const { messages, pinned, message, setMessage, closedReason, end, enviar, reservada } = conversa
  const idDoMotivo = useId()
  if (!admitted)
    return (
      <PainelDoEditor titulo="Conversa da turma" onFechar={onFechar} className={LUGAR}>
        <Lembrete icone={CalendarDays}>A conversa aparece quando você entrar na sala.</Lembrete>
      </PainelDoEditor>
    )
  return (
    <PainelDoEditor
      titulo="Conversa da turma"
      quieto={quieto}
      // Ao começar a escrever, mantenha a conversa e o rascunho mesmo se a janela estreitar.
      onFocusCapture={quieto ? () => onPanel('chat') : undefined}
      onFechar={onFechar}
      className={LUGAR}
      pe={
        <form
          // Em tela baixa ou estreita o Enviar fica ao lado da caixa, para as mensagens caberem.
          className="flex flex-col gap-[calc(var(--fx-vao)*.5)] max-md:flex-row max-md:flex-wrap max-md:items-end [@media(height<48rem)]:flex-row [@media(height<48rem)]:flex-wrap [@media(height<48rem)]:items-end"
          onSubmit={(event) => void enviar(event)}
        >
          {closedReason ? (
            <p id={idDoMotivo} className="kz-apoio m-0 basis-full">
              {closedReason}
            </p>
          ) : null}
          <Campo
            rotulo="Sua mensagem"
            placeholder="Escreva para a turma"
            className="min-w-0 max-md:flex-[1_1_9rem] [@media(height<48rem)]:flex-[1_1_9rem]"
            linhas={2}
            maxLength={500}
            value={message}
            disabled={Boolean(closedReason) || busy}
            onChange={(event) => setMessage(event.currentTarget.value)}
          />
          {reservada ? (
            <Lista className="basis-full">
              <Interruptor
                icone={LockKeyhole}
                cor="roxo"
                nome="Só para quem conduz"
                frase="A turma não vê."
                ligado={reservada.ligada}
                onMudar={reservada.mudar}
              />
            </Lista>
          ) : null}
          <Botao
            type="submit"
            papel="terminar"
            icone={Send}
            className="self-end"
            disabled={Boolean(closedReason) || busy || !message.trim()}
          >
            Enviar
          </Botao>
        </form>
      }
    >
      {pinned.map((item) => (
        <Lembrete key={item.id} icone={Pin} tom="mudou">
          <span className="whitespace-pre-wrap [overflow-wrap:anywhere]">{item.text}</span>
        </Lembrete>
      ))}
      <ol
        aria-label="Mensagens da turma"
        className="m-0 flex min-h-0 list-none flex-col gap-[calc(var(--fx-vao)*.6)] overflow-y-auto p-0"
      >
        {messages.length === 0 ? <li className="kz-apoio">Ainda não há mensagens.</li> : null}
        {messages.map((item) => {
          const minha = item.authorId === room.actorId
          return (
            <li key={item.id} className="flex items-start gap-3">
              {item.role === 'teacher' ? (
                <Rosto nome={item.authorName} />
              ) : (
                <Inicial nome={minha ? 'Você' : item.authorName} minha={minha} />
              )}
              <span className="flex min-w-0 flex-1 flex-col">
                <b className="kz-nome">
                  {minha ? 'Você' : item.authorName}
                  {item.role === 'teacher' ? (
                    <span className="kz-apoio font-extrabold"> conduz a turma</span>
                  ) : null}
                </b>
                {item.toTeacher ? <span className="kz-apoio">Só para quem conduz</span> : null}
                <span className="whitespace-pre-wrap font-bold [overflow-wrap:anywhere]">
                  {item.text}
                </span>
              </span>
            </li>
          )
        })}
        <li ref={end} aria-hidden />
      </ol>
    </PainelDoEditor>
  )
}

/** O servidor manda só o nome dos colegas, sem o rosto. */
function Inicial({ nome, minha }: { nome: string; minha: boolean }) {
  return (
    <span
      aria-hidden
      className={`kz-nome grid size-[calc(var(--fx-ladrilho)*1.3)] flex-none place-items-center rounded-full ${minha ? 'bg-(--kz-acao-suave)' : 'bg-(--sz-ground-alt)'}`}
    >
      {nome.charAt(0).toUpperCase()}
    </span>
  )
}

function Materiais({ room, outline }: { room: LiveRoomView; outline: LiveLessonOutline | null }) {
  const { problem, pending, download } = useBaixarMaterial(room.lesson)
  const materiais = room.lesson ? (outline?.attachments ?? []) : []
  if (!materiais.length)
    return (
      <p className="m-0 flex items-center gap-3 font-extrabold">
        <Ladrilho icone={FileText} cor="cinza" />
        <span>
          Este encontro não tem arquivos para baixar. Tudo o que você vai usar já está na aula.
        </span>
      </p>
    )
  return (
    <>
      {problem ? <AvisoDeFalha>{problem}</AvisoDeFalha> : null}
      <Lista>
        {materiais.map(({ id, label }) => (
          <Linha
            key={id}
            icone={FileText}
            cor="azul"
            nome={label}
            lado={
              <Botao
                papel="outro"
                icone={Download}
                aria-label={`Baixar ${label}`}
                disabled={pending !== null}
                ocupado={pending === id && 'Baixando'}
                onClick={() => void download(id, label)}
              >
                Baixar
              </Botao>
            }
          />
        ))}
      </Lista>
    </>
  )
}
