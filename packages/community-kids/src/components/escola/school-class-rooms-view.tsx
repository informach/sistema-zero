'use client'

import type { AdmissionRequestView } from '@sistemazero/core/multiplayer/invitation'
import type { SchoolClassRoom } from '@sistemazero/core/multiplayer/school-rooms'
import {
  JanelaDoPedidoDeJogo,
  PedidoDeJogoDaCrianca,
} from '@sistemazero/member-shell/components/multiplayer-pedido'
import { sessionFetch } from '@sistemazero/member-shell/lib/session-fetch'
import { Gamepad2 } from 'lucide-react'
import { useEffect, useState } from 'react'

/** As salas da turma são relidas a cada 5 s enquanto a página está visível. */
const RELER_A_CADA_MS = 5_000
const CARD =
  'flex flex-col gap-4 rounded-[20px] border-2 border-border bg-card p-5 shadow-sm sm:flex-row sm:items-center'
const BOTAO =
  'inline-flex min-h-[3.25rem] items-center justify-center gap-2 rounded-2xl border-2 px-6 font-extrabold text-[1.06rem] outline-none focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-55'

type Fase =
  | { tipo: 'lista' }
  | { tipo: 'pedindo'; roomId: string }
  | { tipo: 'pedido'; id: string }
  | { tipo: 'nao-deu' }

/**
 * Multiplayer na escola (proposta de 23/12/2026, prancha "Aluno: salas da turma"): as salas que os
 * colegas da turma abriram agora, cada uma com "Pedir para entrar" (cheia: "Sala cheia"). Pedir abre
 * as janelas já aprovadas ("Pedido enviado", "Desta vez não deu") com "quem abriu a sala" no lugar
 * do nome; aprovado, o aluno vai para a sala. A lista é relida a cada 5 s. Combinado desligado:
 * a página não existe (o servidor manda de volta ao Início).
 */
export function SchoolClassRoomsView({
  className,
  rooms: initial,
  navigate = (href: string) => window.location.assign(href),
  buscar = sessionFetch,
}: {
  className: string
  rooms: readonly SchoolClassRoom[]
  /** Só testes: a navegação para a sala. */
  navigate?: (href: string) => void
  /** Só testes: a rede (a página usa o `sessionFetch`, com a prova da sessão do crachá). */
  buscar?: (input: string, init?: RequestInit) => Promise<Response>
}) {
  const [rooms, setRooms] = useState(initial)
  const [fase, setFase] = useState<Fase>({ tipo: 'lista' })
  const [desligou, setDesligou] = useState(false)

  useEffect(() => {
    if (desligou) return
    let ativo = true
    let consulta: AbortController | undefined
    async function atualizar() {
      // Em uma rede lenta a resposta anterior não pode sobrescrever as vagas mais recentes.
      if (!ativo || document.hidden || consulta) return
      const controller = new AbortController()
      consulta = controller
      const limite = setTimeout(() => controller.abort(), 3 * RELER_A_CADA_MS)
      try {
        const response = await buscar('/api/escola/salas', {
          cache: 'no-store',
          signal: controller.signal,
        })
        if (!response.ok) return
        const body = (await response.json()) as { enabled?: boolean; rooms?: SchoolClassRoom[] }
        if (controller.signal.aborted) return
        if (body.enabled === false) setDesligou(true)
        else if (Array.isArray(body.rooms)) setRooms(body.rooms)
      } catch {
        // A próxima consulta visível tenta novamente.
      } finally {
        clearTimeout(limite)
        consulta = undefined
      }
    }
    const timer = setInterval(atualizar, RELER_A_CADA_MS)
    document.addEventListener('visibilitychange', atualizar)
    return () => {
      ativo = false
      clearInterval(timer)
      document.removeEventListener('visibilitychange', atualizar)
      consulta?.abort()
    }
  }, [buscar, desligou])

  function entrar(room: { roomId: string; generation: number }) {
    navigate(`/escola/sala/${encodeURIComponent(room.roomId)}?g=${room.generation}`)
  }

  async function pedir(roomId: string) {
    setFase({ tipo: 'pedindo', roomId })
    try {
      const response = await buscar(`/api/escola/salas/${encodeURIComponent(roomId)}/pedir`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: '{}',
      })
      const body = (await response.json().catch(() => null)) as AdmissionRequestView | null
      const request = response.ok ? body?.request : null
      if (request?.status === 'approved' && request.room) return entrar(request.room)
      if (request?.status === 'pending') return setFase({ tipo: 'pedido', id: request.id })
    } catch {}
    setFase({ tipo: 'nao-deu' })
  }

  if (desligou)
    return (
      <section className="flex flex-col gap-3 rounded-3xl border border-border bg-card p-6">
        <h1 className="sz-display text-3xl">As salas de jogo da turma estão desligadas</h1>
        <p className="text-muted-foreground">A escola desligou as salas de jogo desta turma.</p>
        <a href="/escola" className="self-start font-bold underline">
          Voltar para o Início
        </a>
      </section>
    )

  return (
    <>
      <div className="flex flex-col gap-1.5">
        <h1 className="sz-display font-black text-[2rem] tracking-tight">{`Salas da turma ${className}`}</h1>
        <p className="text-[1.13rem] text-muted-foreground">
          Os colegas que abriram uma sala agora. Peça para entrar, e quem abriu a sala aprova.
        </p>
      </div>
      {rooms.length === 0 ? (
        <p className="rounded-[20px] border-2 border-border border-dashed p-6 text-center font-bold text-lg text-muted-foreground">
          Nenhum colega abriu uma sala agora.
        </p>
      ) : (
        <ul className="flex flex-col gap-4" aria-label="Salas abertas da turma">
          {rooms.map((room) => (
            <li key={room.roomId} className={CARD}>
              <span
                aria-hidden
                className="grid size-[3.25rem] shrink-0 place-items-center rounded-2xl bg-[#e6f0ff] text-[#0062d6]"
              >
                <Gamepad2 className="size-7" />
              </span>
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <strong className="text-[1.19rem]">{`Sala de ${room.hostLabel}`}</strong>
                {room.title ? (
                  <span className="text-[0.94rem] text-muted-foreground">{room.title}</span>
                ) : null}
                <span
                  className={`font-extrabold text-[0.94rem] ${room.full ? 'text-muted-foreground' : 'text-success'}`}
                >{`Na sala: ${room.players} de 4`}</span>
              </div>
              {room.full ? (
                <button type="button" className={`${BOTAO} border-border bg-card`} disabled>
                  Sala cheia
                </button>
              ) : (
                <button
                  type="button"
                  className={`${BOTAO} border-primary bg-primary text-primary-foreground`}
                  disabled={fase.tipo !== 'lista'}
                  aria-busy={(fase.tipo === 'pedindo' && fase.roomId === room.roomId) || undefined}
                  onClick={() => void pedir(room.roomId)}
                >
                  Pedir para entrar
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      {fase.tipo === 'pedido' ? (
        <PedidoDeJogoDaCrianca
          escola
          requestId={fase.id}
          situacaoInicial="pending"
          base="/api/escola"
          buscar={buscar}
          onAprovado={entrar}
          onCancelar={() => setFase({ tipo: 'lista' })}
          onVoltar={() => setFase({ tipo: 'lista' })}
        />
      ) : null}
      {fase.tipo === 'nao-deu' ? (
        <JanelaDoPedidoDeJogo escola janela="nao-deu" onBotao={() => setFase({ tipo: 'lista' })} />
      ) : null}
    </>
  )
}
