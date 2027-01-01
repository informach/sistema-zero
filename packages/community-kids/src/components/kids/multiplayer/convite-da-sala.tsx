'use client'

import { PedidoDeJogoDaCrianca } from '@sistemazero/member-shell/components/multiplayer-pedido'
import { sessionFetch } from '@sistemazero/member-shell/lib/session-fetch'
import { Botao } from '@sistemazero/ui/kids'
import { Gamepad2, Link2 } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import {
  ateQuando,
  type Buscar,
  consultarConvite,
  esquecerConvite,
  fraseDaRecusa,
  lerConviteDoEndereco,
  pedirParaEntrar,
  type RecusaDoConvite,
} from './convite-api'
import {
  Apoio,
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
  familiaOrigem = null,
  buscar = sessionFetch as Buscar,
}: {
  /** A sessão de convidado deste aparelho (as rotas e a sala dele). */
  convidado?: boolean
  /**
   * MP-45/MP-46: a origem do app Família, para o adulto que recebeu o link seguir para o convite de
   * lá (`/sala#<código>`), com a conta dele. Sem ela, o caminho não aparece.
   */
  familiaOrigem?: string | null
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
    const consulta = new AbortController()
    void consultarConvite(base, lido, buscar, consulta.signal).then((resposta) => {
      if (consulta.signal.aborted) return
      if (resposta.ok) setFase({ tipo: 'convite', expiresAt: resposta.expiresAt })
      else if (resposta.motivo === 'sessao-mudou') recarregarUmaVez()
      else if (resposta.motivo === 'sem-sessao') setFase({ tipo: 'sem-sessao' })
      else setFase({ tipo: 'recusa', motivo: resposta.motivo })
    })
    return () => consulta.abort()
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
          focar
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
            <Frase>{fraseDaRecusa(fase.motivo)}</Frase>
          )}
          <Botoes>
            <Botao como="a" href={voltar} papel="outro">
              {convidado ? 'Voltar' : 'Voltar para o Estúdio'}
            </Botao>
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
              <Botao como="a" href="/login?next=%2Fsala" papel="projeto">
                Entrar com a minha conta
              </Botao>
              <Botao como="a" href="/convidado" papel="outro">
                Entrar como convidado
              </Botao>
            </Botoes>
            {familiaOrigem && codigo ? (
              <Apoio>
                É adulto?{' '}
                <a
                  href={`${familiaOrigem}/sala#${encodeURIComponent(codigo)}`}
                  className="inline-flex min-h-11 items-center font-extrabold underline underline-offset-4 outline-none focus-visible:outline-3 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring"
                  data-convite-adulto=""
                >
                  Entrar pelo Sistema Zero Família
                </a>
              </Apoio>
            ) : null}
          </>
        ) : (
          <Botoes>
            <Botao
              type="button"
              papel="projeto"
              disabled={fase.tipo !== 'convite'}
              aria-busy={fase.tipo === 'pedindo' || fase.tipo === 'lendo' || undefined}
              onClick={() => void pedir()}
            >
              Pedir para entrar
            </Botao>
            <Botao como="a" href={voltar} papel="outro">
              Agora não
            </Botao>
          </Botoes>
        )}
      </JanelaDaSala>
    </TelaDaSala>
  )
}
