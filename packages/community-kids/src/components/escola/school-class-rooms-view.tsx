'use client'

import type { AdmissionRequestView } from '@sistemazero/core/multiplayer/invitation'
import type { SchoolClassRoom } from '@sistemazero/core/multiplayer/school-rooms'
import {
  Botao,
  Cabecalho,
  Cartao,
  Ladrilho,
  Recado,
  Selo,
  Voltar,
} from '@sistemazero/member-shell/components/kids'
import {
  JanelaDoPedidoDeJogo,
  PedidoDeJogoDaCrianca,
} from '@sistemazero/member-shell/components/multiplayer-pedido'
import { sessionFetch } from '@sistemazero/member-shell/lib/session-fetch'
import { ArrowLeft, DoorOpen, Gamepad2, Users } from 'lucide-react'
import Link from 'next/link'
import { useEffect, useState } from 'react'

/** As salas da turma são relidas a cada 5 s enquanto a página está visível. */
const RELER_A_CADA_MS = 5_000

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
        if (body.enabled === false) {
          // Para já: a limpeza do efeito só vem depois da tela, e um evento no meio consultaria de novo.
          ativo = false
          setDesligou(true)
        } else if (Array.isArray(body.rooms)) setRooms(body.rooms)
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
      <Recado
        daPagina="roxo"
        titulo="As salas de jogo da turma estão desligadas"
        ouvir={null}
        acoes={
          <Botao como={Link} papel="outro" icone={ArrowLeft} href="/escola" prefetch={false}>
            Voltar para o Início
          </Botao>
        }
      >
        A escola desligou as salas de jogo desta turma.
      </Recado>
    )

  return (
    <>
      <Cabecalho
        voltar={
          <Voltar como={Link} href="/escola" prefetch={false} rotulo="Voltar para o Início" />
        }
        titulo={`Salas da turma ${className}`}
        frase="Os colegas que abriram uma sala agora. Peça para entrar, e quem abriu a sala aprova."
        ouvir={null}
      />
      {rooms.length === 0 ? (
        <Recado titulo="Nenhum colega abriu uma sala agora." ouvir={null} />
      ) : (
        <ul className="kz-lista" aria-label="Salas abertas da turma">
          {rooms.map((room) => (
            <Cartao
              key={room.roomId}
              como="li"
              className="flex flex-col gap-[calc(var(--fx-vao)*0.6)] sm:flex-row sm:items-center"
            >
              <Ladrilho icone={Gamepad2} cor="roxo" />
              <div className="flex min-w-0 flex-1 flex-col items-start gap-1.5">
                <b className="kz-nome">{`Sala de ${room.hostLabel}`}</b>
                {room.title ? <span className="kz-apoio">{room.title}</span> : null}
                <Selo tipo={room.full ? 'neutro' : 'feito'} icone={Users}>
                  {`Na sala: ${room.players} de 4`}
                </Selo>
              </div>
              {room.full ? (
                <Botao papel="outro" disabled>
                  Sala cheia
                </Botao>
              ) : (
                <Botao
                  papel="seguir"
                  icone={DoorOpen}
                  disabled={fase.tipo !== 'lista'}
                  aria-busy={(fase.tipo === 'pedindo' && fase.roomId === room.roomId) || undefined}
                  onClick={() => void pedir(room.roomId)}
                >
                  Pedir para entrar
                </Botao>
              )}
            </Cartao>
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
