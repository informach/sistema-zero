'use client'

import {
  COMBINADOS_DO_MURAL,
  DecisaoPedidoMuralFeitaSchema,
  PEDIDO_MURAL_RECADO_MAX,
  type PedidosMuralDoResponsavel,
  PedidosMuralDoResponsavelSchema,
} from '@sistemazero/core/mural/pedidos'
import { sessionFetch as fetch } from '@sistemazero/member-shell/lib/session-fetch'
import { Gamepad2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { PRIMARY_ACTION, SECONDARY_ACTION } from './parent-actions'

type Pedido = PedidosMuralDoResponsavel['pedidos'][number]
type Read =
  | { profileId: string; status: 'loading' | 'unavailable' | 'hidden' }
  | { profileId: string; status: 'ready'; pedidos: readonly Pedido[] }

/** Os combinados numa frase, para o responsável conferir antes de aprovar. */
const COMBINADOS = COMBINADOS_DO_MURAL.map((item) => item.titulo.toLowerCase()).join('; ')

/**
 * Os pedidos do Mural (Mural do Explorador, 11/12/2026): a criança pediu para mostrar um jogo do
 * Estúdio no Mural dos Criadores e marcou os três combinados. O responsável vê a capa e o nome e
 * aprova ou recusa. Aprovar libera a criança a colocar aquele jogo no Mural pelo Estúdio; recusar
 * mostra para ela "Não foi desta vez", com o recado curto, se houver. Sem pedidos esperando, o cartão
 * não aparece; quem não decide pela criança também não o vê.
 */
export function GuardianMuralPedidosCard({ profileId }: { profileId: string }) {
  const [read, setRead] = useState<Read>({ profileId, status: 'loading' })
  const [recusando, setRecusando] = useState<string | null>(null)
  const [recado, setRecado] = useState('')
  const [enviando, setEnviando] = useState<string | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  const [aviso, setAviso] = useState<string | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    setRead({ profileId, status: 'loading' })
    fetch(`/api/familia/children/${encodeURIComponent(profileId)}/mural-pedidos`, {
      cache: 'no-store',
      signal: controller.signal,
    })
      .then(async (response) => {
        // Sem a guarda para decidir (403/404), o cartão some; a falha passageira avisa.
        if (response.status === 403 || response.status === 404) {
          setRead({ profileId, status: 'hidden' })
          return
        }
        const parsed = PedidosMuralDoResponsavelSchema.safeParse(
          response.ok ? await response.json() : null,
        )
        setRead(
          parsed.success && parsed.data.profileId === profileId
            ? { profileId, status: 'ready', pedidos: parsed.data.pedidos }
            : { profileId, status: 'unavailable' },
        )
      })
      .catch(() => {
        if (!controller.signal.aborted) setRead({ profileId, status: 'unavailable' })
      })
    return () => controller.abort()
  }, [profileId])

  async function decidir(pedido: Pedido, decisao: 'aprovar' | 'recusar') {
    if (enviando) return
    setEnviando(pedido.id)
    setErro(null)
    const texto = recado.trim()
    try {
      const response = await fetch(
        `/api/familia/children/${encodeURIComponent(profileId)}/mural-pedidos/${encodeURIComponent(pedido.id)}/decisao`,
        {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(
            decisao === 'aprovar' ? { decisao } : { decisao, recado: texto || null },
          ),
        },
      )
      const body = (await response.json().catch(() => null)) as {
        error?: { message?: string }
      } | null
      const feita = DecisaoPedidoMuralFeitaSchema.safeParse(response.ok ? body : null)
      if (!feita.success || feita.data.id !== pedido.id) {
        setErro(body?.error?.message ?? 'Não foi possível registrar a decisão. Tente de novo.')
        return
      }
      setRead((atual) =>
        atual.status === 'ready'
          ? { ...atual, pedidos: atual.pedidos.filter((item) => item.id !== pedido.id) }
          : atual,
      )
      setRecusando(null)
      setRecado('')
      setAviso(
        decisao === 'aprovar'
          ? `"${pedido.titulo}" aprovado. A criança já pode colocar o jogo no Mural pelo Estúdio.`
          : `"${pedido.titulo}" recusado. A criança vai ver "Não foi desta vez" no Mural.`,
      )
    } catch {
      setErro('Não foi possível registrar a decisão. Tente de novo.')
    } finally {
      setEnviando(null)
    }
  }

  if (read.profileId !== profileId) return null
  if (read.status === 'loading' || read.status === 'hidden') return null
  if (read.status !== 'ready')
    return (
      <section className="sz-card flex flex-col gap-2 p-6" aria-label="Pedidos do Mural">
        <h2 className="sz-display text-xl">Pedidos do Mural</h2>
        <p role="status" className="text-muted-foreground text-sm">
          Não foi possível mostrar os pedidos agora. Abra esta página de novo daqui a pouco.
        </p>
      </section>
    )
  if (!read.pedidos.length && !aviso) return null
  return (
    <section className="sz-card flex flex-col gap-4 p-6" aria-labelledby="pedidos-do-mural">
      <div>
        <h2 id="pedidos-do-mural" className="sz-display text-xl">
          Pedidos do Mural
        </h2>
        <p className="text-muted-foreground text-sm">
          A criança quer mostrar estes jogos no Mural dos Criadores, onde outras crianças da
          plataforma veem e jogam. Antes de aprovar, confira com ela: {COMBINADOS}.
        </p>
      </div>
      {aviso ? (
        <p role="status" className="rounded-xl bg-muted/50 px-4 py-3 font-semibold text-sm">
          {aviso}
        </p>
      ) : null}
      {erro ? (
        <p role="alert" className="text-destructive text-sm">
          {erro}
        </p>
      ) : null}
      <ul className="flex flex-col gap-3">
        {read.pedidos.map((pedido) => (
          <li key={pedido.id} className="flex flex-col gap-3 rounded-xl bg-muted/50 p-4">
            <div className="flex items-center gap-4">
              <span className="grid h-16 w-24 shrink-0 place-items-center overflow-hidden rounded-lg bg-muted">
                {pedido.capa ? (
                  <img src={pedido.capa} alt="" className="size-full object-cover" />
                ) : (
                  <Gamepad2 className="size-6 text-muted-foreground" aria-hidden />
                )}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{pedido.titulo}</p>
                {pedido.descricao ? (
                  <p className="break-words text-sm">“{pedido.descricao}”</p>
                ) : null}
                <p className="text-muted-foreground text-xs">
                  Pedido em{' '}
                  {new Date(pedido.criadoEm).toLocaleDateString('pt-BR', {
                    day: 'numeric',
                    month: 'short',
                  })}
                </p>
              </div>
            </div>
            {recusando === pedido.id ? (
              <div className="flex flex-col gap-2">
                <label className="font-semibold text-sm" htmlFor={`recado-${pedido.id}`}>
                  Recado para a criança (opcional)
                </label>
                <textarea
                  id={`recado-${pedido.id}`}
                  value={recado}
                  maxLength={PEDIDO_MURAL_RECADO_MAX}
                  rows={2}
                  onChange={(event) => setRecado(event.target.value)}
                  placeholder="Por exemplo: vamos tirar o seu nome do título antes."
                  className="w-full rounded-lg border border-input bg-card px-3 py-2 text-sm"
                />
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    className={PRIMARY_ACTION}
                    disabled={enviando !== null}
                    onClick={() => decidir(pedido, 'recusar')}
                  >
                    {enviando === pedido.id ? 'Enviando…' : 'Recusar'}
                  </button>
                  <button
                    type="button"
                    className={SECONDARY_ACTION}
                    disabled={enviando !== null}
                    onClick={() => {
                      setRecusando(null)
                      setRecado('')
                    }}
                  >
                    Voltar
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  className={PRIMARY_ACTION}
                  disabled={enviando !== null}
                  onClick={() => decidir(pedido, 'aprovar')}
                >
                  {enviando === pedido.id ? 'Enviando…' : 'Aprovar'}
                </button>
                <button
                  type="button"
                  className={SECONDARY_ACTION}
                  disabled={enviando !== null}
                  onClick={() => {
                    setRecusando(pedido.id)
                    setRecado('')
                    setErro(null)
                  }}
                >
                  Recusar
                </button>
              </div>
            )}
          </li>
        ))}
      </ul>
    </section>
  )
}
