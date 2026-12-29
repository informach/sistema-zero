'use client'

import { sessionFetch } from '@sistemazero/member-shell/lib/session-fetch'
import { Clock, ShieldCheck } from 'lucide-react'
import { useEffect, useId, useState } from 'react'
import { NaoDeuParaLer } from '@/components/familia/crianca/partes'
import {
  ateQuando,
  fraseDaRecusa,
  lerPedidosDeJogo,
  MULTIPLAYER_RESPONSAVEL_ROTAS,
  type PedidoDeJogo,
} from '@/lib/multiplayer-responsavel'

type Leitura =
  | { state: 'lendo' }
  | { state: 'ok'; pedidos: readonly PedidoDeJogo[] }
  | { state: 'falhou' }
  /** A borda ainda não abriu o Multiplayer para esta conta (404): nada aparece. */
  | { state: 'fechado' }

/**
 * O pedido de jogo de outra família na aba Autorizações (prancha "Família: o pedido em
 * Autorizações"): o mesmo cartão "Precisa de você", com o apelido de quem chamou, o prazo do pedido
 * (10 minutos), "Deixar jogar", "Agora não" e "outras vezes sem me perguntar" (aprovar com
 * `{trust: true}`, que cria o amigo de jogo). Só monta com o Multiplayer aberto para as famílias.
 * Sem pedido esperando, nada aparece.
 */
export function PedidosDeJogo({ profileId, name }: { profileId: string; name: string }) {
  const [leitura, setLeitura] = useState<Leitura>({ state: 'lendo' })
  const [relendo, setRelendo] = useState(false)

  async function ler(signal?: AbortSignal): Promise<Leitura> {
    try {
      const response = await sessionFetch(
        MULTIPLAYER_RESPONSAVEL_ROTAS.pedidosDaCrianca(profileId),
        {
          cache: 'no-store',
          signal,
        },
      )
      if (response.status === 404) return { state: 'fechado' }
      if (!response.ok) return { state: 'falhou' }
      return { state: 'ok', pedidos: lerPedidosDeJogo(profileId, await response.json()) }
    } catch {
      return { state: 'falhou' }
    }
  }

  // biome-ignore lint/correctness/useExhaustiveDependencies: lê uma vez por criança.
  useEffect(() => {
    const controller = new AbortController()
    void ler(controller.signal).then((lida) => {
      if (!controller.signal.aborted) setLeitura(lida)
    })
    return () => controller.abort()
  }, [profileId])

  async function lerDeNovo() {
    setRelendo(true)
    setLeitura(await ler())
    setRelendo(false)
  }

  if (leitura.state === 'lendo' || leitura.state === 'fechado') return null
  if (leitura.state === 'falhou')
    return (
      <section aria-label="Pedidos para jogar" className="sz-card flex min-w-0 flex-col gap-3 p-5">
        <NaoDeuParaLer
          parte="os pedidos para jogar"
          onRetry={() => void lerDeNovo()}
          retrying={relendo}
        >
          Nenhum pedido é aprovado sem você.
        </NaoDeuParaLer>
      </section>
    )
  if (!leitura.pedidos.length) return null
  return (
    <>
      {leitura.pedidos.map((pedido) => (
        <CartaoDoPedido key={pedido.id} pedido={pedido} name={name} />
      ))}
    </>
  )
}

type Desfecho =
  | { kind: 'aprovado'; amigos: boolean }
  | { kind: 'recusado' }
  | { kind: 'vencido'; texto: string }

function CartaoDoPedido({ pedido, name }: { pedido: PedidoDeJogo; name: string }) {
  const tituloId = useId()
  const [amigos, setAmigos] = useState(false)
  const [enviando, setEnviando] = useState<'aprovar' | 'recusar' | null>(null)
  const [erro, setErro] = useState('')
  const [desfecho, setDesfecho] = useState<Desfecho | null>(null)
  const quem = pedido.hostLabel
  const crianca = pedido.audience === 'kids'

  async function decidir(decisao: 'aprovar' | 'recusar') {
    if (enviando) return
    setEnviando(decisao)
    setErro('')
    try {
      const response = await sessionFetch(
        MULTIPLAYER_RESPONSAVEL_ROTAS.decidir(pedido.id, decisao),
        {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(decisao === 'aprovar' && amigos ? { trust: true } : {}),
        },
      )
      if (response.ok) {
        setDesfecho(decisao === 'aprovar' ? { kind: 'aprovado', amigos } : { kind: 'recusado' })
        return
      }
      if (response.status === 404 || response.status === 409 || response.status === 410) {
        setDesfecho({
          kind: 'vencido',
          texto: await fraseDaRecusa(response, 'Este pedido não vale mais.'),
        })
        return
      }
      setErro(await fraseDaRecusa(response, 'Não deu para responder agora. Tente de novo.'))
    } catch {
      setErro('Não deu para responder agora. Tente de novo.')
    } finally {
      setEnviando(null)
    }
  }

  return (
    <section
      aria-labelledby={tituloId}
      className="sz-card sz-parte-familia flex min-w-0 flex-col overflow-hidden p-0"
      data-sz-pedido-de-jogo={pedido.id}
    >
      <div className="flex flex-col gap-1.5 border-border border-b bg-(--parte-suave) px-6 py-5 max-md:px-4">
        <span className="sz-kicker text-(--parte)">Precisa de você</span>
        <h2 id={tituloId} className="sz-h2 [overflow-wrap:anywhere]">
          {quem} chamou {name} para jogar
        </h2>
        <span className="sz-tinta-parte-escura flex items-center gap-1.5 text-[0.95rem]">
          <Clock className="size-5 shrink-0" aria-hidden />O pedido vale{' '}
          {ateQuando(pedido.expiresAt)}
        </span>
      </div>
      <div className="flex flex-col gap-4 px-6 py-5 max-md:px-4">
        {desfecho ? (
          <p role="status" className="sz-linha-ok px-4 py-3 font-bold">
            {desfecho.kind === 'aprovado'
              ? desfecho.amigos
                ? `Pronto: ${name} pode entrar na sala de ${quem}. Vocês viraram amigos de jogo, e você desfaz isso em Limites e aparelhos.`
                : `Pronto: ${name} pode entrar na sala de ${quem}.`
              : desfecho.kind === 'recusado'
                ? `Pedido recusado. ${quem} não fica sabendo quem recusou nem por quê.`
                : desfecho.texto}
          </p>
        ) : (
          <>
            <p className="text-[1rem] leading-relaxed">
              {quem} abriu uma sala de jogo e quer jogar com {name}.{' '}
              {crianca
                ? `${quem} é o apelido de uma criança de outra família. Vocês não veem o nome nem a escola dela, e ela não vê os de ${name}.`
                : `${quem} é o apelido de um adulto de outra família. Vocês não veem o nome dessa pessoa, e ela não vê os de ${name}.`}
            </p>
            <div className="sz-flat flex items-start gap-3 text-[0.95rem]">
              <ShieldCheck className="mt-0.5 size-5 shrink-0 text-muted-foreground" aria-hidden />
              <p>
                Na sala só existem reações prontas. Não tem conversa escrita, voz nem câmera. {name}{' '}
                pode sair quando quiser. Se você desligar "Entrar em salas de jogo de outras
                pessoas", {name} sai da sala em até 5 minutos.
              </p>
            </div>
            <label className="flex cursor-pointer items-start gap-3 text-[0.95rem]">
              <input
                type="checkbox"
                className="mt-0.5 size-[1.375rem] shrink-0 accent-(--link)"
                checked={amigos}
                disabled={enviando !== null}
                onChange={(event) => setAmigos(event.currentTarget.checked)}
              />
              <span>
                <strong>
                  Deixar {name} jogar com {quem} outras vezes sem me perguntar.
                </strong>
                <br />
                <span className="text-muted-foreground">
                  Vocês viram amigos de jogo. Você vê e desfaz isso em Limites e aparelhos.
                </span>
              </span>
            </label>
            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                className="sz-btn min-h-11"
                disabled={enviando !== null}
                onClick={() => void decidir('aprovar')}
              >
                {enviando === 'aprovar' ? 'Enviando…' : 'Deixar jogar'}
              </button>
              <button
                type="button"
                className="sz-btn-outline min-h-11"
                disabled={enviando !== null}
                onClick={() => void decidir('recusar')}
              >
                {enviando === 'recusar' ? 'Enviando…' : 'Agora não'}
              </button>
            </div>
            {erro ? (
              <p role="alert" className="font-bold text-(--erro) text-[0.9rem]">
                {erro}
              </p>
            ) : null}
          </>
        )}
      </div>
    </section>
  )
}
