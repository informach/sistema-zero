'use client'

import {
  PublicationRoomSection,
  type RoomProGame,
  type RoomPythonRuntime,
} from '@sistemazero/studio/multiplayer-room'
import { ArrowLeft } from 'lucide-react'
import { useMemo } from 'react'
import { createMultiplayerOnlineAdapter, kidsInvitationLink } from '../../lib/multiplayer-online'
import { sessionFetch } from '../../lib/session-fetch'

/**
 * MP-45: a sala do jogo publicado no Mural, aberta na página do jogo (`/jogar/<id>/sala`, Kids e
 * Família) pelo autor ou, desde 28/12/2026, por quem joga o jogo de outra pessoa do Mural. A tela
 * é a da aba "Jogar junto" do Estúdio (a mesma sessão, o convite como link, os pedidos, quem está
 * na sala, começar e encerrar), com a sala nascendo da publicação (origem `publication`: o BFF
 * prende a revisão ativa no studio-runtime, MP-27, e o serviço de salas confere o post visível no
 * Mural). Quem decide se a sala abre é o servidor das salas (a regra de hospedagem de quem abre,
 * as chaves dos responsáveis e o limite do dia).
 *
 * O convite leva à página do convite do app Kids (`/sala#<código>`): quem é chamado (a criança, o
 * convidado) entra por lá. No Kids, a origem da própria página; no Família, a do Kids deste
 * ambiente (`conviteOrigem`).
 */
export function SalaDoJogoPublicado({
  playId,
  conviteOrigem,
  deOutraPessoa = false,
  buscar = sessionFetch,
}: {
  playId: string
  /** A origem do app Kids, onde fica a página do convite (sem ela, a da própria página). */
  conviteOrigem?: string
  /**
   * MP-45 (28/12/2026): quem abre não é o autor do jogo publicado. A página diz que o jogo é de
   * outra pessoa do Mural e que o crédito continua com ela (a sala guarda o autor no vínculo).
   */
  deOutraPessoa?: boolean
  /** Só provas: a rede (a página usa o `sessionFetch`, com a prova da sessão). */
  buscar?: typeof sessionFetch
}) {
  const online = useMemo(
    () =>
      createMultiplayerOnlineAdapter(buscar, {
        publication: { playId },
        invitationLink: conviteOrigem
          ? (code: string) => `${conviteOrigem}/sala#${encodeURIComponent(code)}`
          : kidsInvitationLink,
      }),
    [buscar, playId, conviteOrigem],
  )
  // O jogo Python da sala pede o ambiente pela rota da sala (só quem tem lugar).
  const pythonRuntime = useMemo<RoomPythonRuntime>(
    () => async (room, signal) => {
      const resposta = await buscar(
        `/api/multiplayer/salas/${encodeURIComponent(room.roomId)}/ambiente-python`,
        {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ generation: room.generation }),
          cache: 'no-store',
          signal,
        },
      )
      const corpo: unknown = await resposta.json().catch(() => null)
      if (!resposta.ok)
        throw Object.assign(new Error('O ambiente do jogo da sala não abriu.'), {
          status: resposta.status,
        })
      return corpo
    },
    [buscar],
  )
  // MP-50: o jogo Pro da sala, compilado pelo BFF a partir do jogo da sala (só quem tem lugar).
  const proGame = useMemo<RoomProGame>(
    () => async (room, signal) => {
      const resposta = await buscar(
        `/api/multiplayer/salas/${encodeURIComponent(room.roomId)}/jogo-pro`,
        {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ generation: room.generation }),
          cache: 'no-store',
          signal,
        },
      )
      const corpo: unknown = await resposta.json().catch(() => null)
      if (!resposta.ok)
        throw Object.assign(new Error('O jogo da sala não compilou.'), { status: resposta.status })
      return corpo
    },
    [buscar],
  )
  return (
    <main
      className="mx-auto flex min-h-dvh w-full max-w-5xl flex-col gap-4 px-4 py-6 sm:px-6"
      data-sala-do-jogo-publicado=""
    >
      <a
        href={`/jogar/${encodeURIComponent(playId)}`}
        className="inline-flex min-h-11 w-fit items-center gap-2 rounded-xl px-2 font-bold outline-none focus-visible:outline-3 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        <ArrowLeft aria-hidden="true" className="size-5" />
        Voltar ao jogo
      </a>
      {deOutraPessoa ? (
        <p className="text-base text-muted-foreground" data-sala-credito="">
          Este jogo é de outra pessoa do Mural. Na sala, o crédito continua com quem criou.
        </p>
      ) : null}
      <PublicationRoomSection
        online={online}
        publicationId={playId}
        pythonRuntime={pythonRuntime}
        proGame={proGame}
      />
    </main>
  )
}
