'use client'

import { PedidoDeJogoDaCrianca } from '@sistemazero/member-shell/components/multiplayer-pedido'
import { cn } from '@sistemazero/member-shell/lib/cn'
import { sessionFetch } from '@sistemazero/member-shell/lib/session-fetch'
import { Gamepad2, Link2 } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import {
  ateQuando,
  type Buscar,
  consultarConvite,
  esquecerConvite,
  FRASE_DA_RECUSA,
  lerConviteDoEndereco,
  pedirParaEntrar,
  type RecusaDoConvite,
} from './convite-api'
import {
  Apoio,
  BOTAO,
  BOTAO_CTA,
  Botoes,
  Frase,
  JanelaDaSala,
  TelaDaSala,
  TopoConvidado,
  TopoEstudio,
} from './sala-pecas'

/**
 * A página do convite (`/sala`, MP-45; pranchas "Criança: abriu o link do convite" e "o convite não
 * vale mais"). Sem nome de quem chamou antes da aprovação: o convite só diz o público e o prazo.
 * "Pedir para entrar" abre as janelas já aprovadas (Pedido enviado, Seu responsável deixou, Desta
 * vez não deu). Sem login, a página oferece entrar com a conta da criança ou, para o convidado, a
 * tela do código de entrada. O convidado com sessão usa as rotas próprias dele (MP-46).
 */
/** A página abriu antes de a sessão ser renovada: recarrega uma vez, já com a prova dela. */
function recarregarUmaVez() {
  try {
    if (window.sessionStorage.getItem('sz:convite-recarregou')) return
    window.sessionStorage.setItem('sz:convite-recarregou', '1')
  } catch {
    return
  }
  window.location.reload()
}

type Fase =
  | { tipo: 'lendo' }
  | { tipo: 'convite'; expiresAt: string }
  | { tipo: 'sem-sessao' }
  | { tipo: 'recusa'; motivo: RecusaDoConvite }
  | { tipo: 'pedindo' }
  | { tipo: 'pedido'; id: string; status: 'pending' | 'guardian_pending' }

export function ConviteDaSala({
  convidado = false,
  buscar = sessionFetch as Buscar,
}: {
  /** A sessão de convidado deste aparelho (as rotas e a sala dele). */
  convidado?: boolean
  buscar?: Buscar
}) {
  const router = useRouter()
  const base = convidado ? '/api/convidado' : '/api/multiplayer'
  const voltar = convidado ? '/convidado' : '/estudio'
  const [codigo, setCodigo] = useState<string | null>(null)
  const [fase, setFase] = useState<Fase>({ tipo: 'lendo' })

  useEffect(() => {
    const lido = lerConviteDoEndereco()
    setCodigo(lido)
    if (!lido) {
      setFase({ tipo: 'recusa', motivo: 'convite-invalido' })
      return
    }
    let vivo = true
    void consultarConvite(base, lido, buscar).then((resposta) => {
      if (!vivo) return
      if (resposta.ok) setFase({ tipo: 'convite', expiresAt: resposta.expiresAt })
      else if (resposta.motivo === 'sessao-mudou') recarregarUmaVez()
      else if (resposta.motivo === 'sem-sessao') setFase({ tipo: 'sem-sessao' })
      else setFase({ tipo: 'recusa', motivo: resposta.motivo })
    })
    return () => {
      vivo = false
    }
  }, [base, buscar])

  async function pedir() {
    if (!codigo) return
    setFase({ tipo: 'pedindo' })
    const resposta = await pedirParaEntrar(base, codigo, buscar)
    if (!resposta.ok) {
      setFase(
        resposta.motivo === 'sem-sessao'
          ? { tipo: 'sem-sessao' }
          : { tipo: 'recusa', motivo: resposta.motivo },
      )
      return
    }
    const { pedido } = resposta
    if (pedido.status === 'approved' && pedido.room) return entrar(pedido.room)
    if (pedido.status === 'pending' || pedido.status === 'guardian_pending')
      setFase({ tipo: 'pedido', id: pedido.id, status: pedido.status })
    else setFase({ tipo: 'recusa', motivo: 'outra' })
  }

  function entrar(room: { roomId: string; generation: number }) {
    esquecerConvite()
    const sala = convidado ? '/convidado/sala' : '/sala'
    router.push(`${sala}/${encodeURIComponent(room.roomId)}?g=${room.generation}`)
  }

  const topo = convidado ? <TopoConvidado /> : <TopoEstudio titulo="Convite" />

  if (fase.tipo === 'pedido')
    return (
      <TelaDaSala topo={topo}>
        <PedidoDeJogoDaCrianca
          requestId={fase.id}
          situacaoInicial={fase.status}
          base={base}
          buscar={buscar}
          onAprovado={entrar}
          onCancelar={() => router.push(voltar)}
          onVoltar={() => router.push(voltar)}
        />
      </TelaDaSala>
    )

  if (fase.tipo === 'recusa') {
    const invalido = fase.motivo === 'convite-invalido'
    return (
      <TelaDaSala topo={topo}>
        <JanelaDaSala
          modal={false}
          icone={<Link2 className="size-9" aria-hidden />}
          cor="bg-muted-foreground text-white"
          titulo={invalido ? 'Este convite não vale mais' : 'Desta vez não deu'}
        >
          {invalido ? (
            <>
              <Frase>Ele passou do prazo ou foi trocado por um novo.</Frase>
              <Apoio>Peça um convite novo para quem chamou você.</Apoio>
            </>
          ) : (
            <Frase>
              {
                FRASE_DA_RECUSA[
                  fase.motivo === 'sem-sessao' || fase.motivo === 'sessao-mudou'
                    ? 'outra'
                    : fase.motivo
                ]
              }
            </Frase>
          )}
          <Botoes>
            <a href={voltar} className={BOTAO}>
              {convidado ? 'Voltar' : 'Voltar para o Estúdio'}
            </a>
          </Botoes>
        </JanelaDaSala>
      </TelaDaSala>
    )
  }

  const prazo = fase.tipo === 'convite' ? ateQuando(fase.expiresAt) : null
  return (
    <TelaDaSala topo={topo}>
      <JanelaDaSala
        modal={false}
        icone={<Gamepad2 className="size-9" aria-hidden />}
        titulo="Você recebeu um convite para jogar"
      >
        <Frase>
          Alguém chamou você para uma sala de jogo do Sistema Zero. Cada pessoa joga no próprio
          aparelho, e a conversa é só com reações prontas.
        </Frase>
        {prazo ? <Apoio>O convite vale até {prazo}.</Apoio> : null}
        {fase.tipo === 'sem-sessao' ? (
          <>
            <Apoio>Para pedir para entrar, entre com a sua conta.</Apoio>
            <Botoes>
              <a href="/login?next=%2Fsala" className={cn(BOTAO, BOTAO_CTA)}>
                Entrar com a minha conta
              </a>
              <a href="/convidado" className={BOTAO}>
                Entrar como convidado
              </a>
            </Botoes>
          </>
        ) : (
          <Botoes>
            <button
              type="button"
              className={cn(BOTAO, BOTAO_CTA)}
              disabled={fase.tipo !== 'convite'}
              aria-busy={fase.tipo === 'pedindo' || fase.tipo === 'lendo' || undefined}
              onClick={() => void pedir()}
            >
              Pedir para entrar
            </button>
            <a href={voltar} className={BOTAO}>
              Agora não
            </a>
          </Botoes>
        )}
      </JanelaDaSala>
    </TelaDaSala>
  )
}
