'use client'

import { TrustedPlayLinksSchema } from '@sistemazero/core/multiplayer/invitation'
import { sessionFetch } from '@sistemazero/member-shell/lib/session-fetch'
import { Gamepad2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { NaoDeuParaLer } from '@/components/familia/crianca/partes'
import {
  diaPorExtenso,
  fraseDaRecusa,
  MULTIPLAYER_RESPONSAVEL_ROTAS,
} from '@/lib/multiplayer-responsavel'

type Amigo = { id: string; friendLabel: string; createdAt: string }
type Leitura =
  | { state: 'lendo' }
  | { state: 'ok'; amigos: readonly Amigo[] }
  | { state: 'falhou' }
  | { state: 'fechado' }

/**
 * "Amigos de jogo de <nome>" na aba Limites e aparelhos (prancha "Família: Limites e aparelhos"):
 * os vínculos de confiança da criança (5.3b), só pelo apelido da criança amiga, com "Desfazer".
 * Desfazer vale na hora e o serviço reconfere os lugares de quem está jogando. Só monta com o
 * Multiplayer aberto para as famílias.
 */
export function AmigosDeJogo({ profileId, name }: { profileId: string; name: string }) {
  const [leitura, setLeitura] = useState<Leitura>({ state: 'lendo' })
  const [relendo, setRelendo] = useState(false)
  const [desfazendo, setDesfazendo] = useState<string | null>(null)
  const [aviso, setAviso] = useState('')
  const [erro, setErro] = useState('')

  async function ler(signal?: AbortSignal): Promise<Leitura> {
    try {
      const response = await sessionFetch(
        MULTIPLAYER_RESPONSAVEL_ROTAS.amigosDaCrianca(profileId),
        {
          cache: 'no-store',
          signal,
        },
      )
      if (response.status === 404) return { state: 'fechado' }
      if (!response.ok) return { state: 'falhou' }
      const parsed = TrustedPlayLinksSchema.safeParse(await response.json())
      if (!parsed.success) return { state: 'falhou' }
      return {
        state: 'ok',
        amigos: parsed.data.links.filter(
          (link) => link.profileId.toLowerCase() === profileId.toLowerCase(),
        ),
      }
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

  async function desfazer(amigo: Amigo) {
    if (desfazendo) return
    setDesfazendo(amigo.id)
    setErro('')
    setAviso('')
    try {
      const response = await sessionFetch(MULTIPLAYER_RESPONSAVEL_ROTAS.desfazerAmigo(amigo.id), {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: '{}',
      })
      if (!response.ok) {
        setErro(await fraseDaRecusa(response, 'Não deu para desfazer agora. Tente de novo.'))
        return
      }
      setLeitura((atual) =>
        atual.state === 'ok'
          ? { state: 'ok', amigos: atual.amigos.filter((item) => item.id !== amigo.id) }
          : atual,
      )
      setAviso(
        `Pronto: ${amigo.friendLabel} saiu dos amigos de jogo de ${name}. Os próximos pedidos voltam a passar por você.`,
      )
    } catch {
      setErro('Não deu para desfazer agora. Tente de novo.')
    } finally {
      setDesfazendo(null)
    }
  }

  if (leitura.state === 'lendo' || leitura.state === 'fechado') return null
  return (
    <section
      aria-labelledby="limites-amigos-de-jogo"
      className="sz-card sz-parte-comunidade flex min-w-0 flex-col gap-3 p-5 max-md:p-4"
    >
      <div className="flex items-center gap-2.5">
        <span className="sz-ico">
          <Gamepad2 aria-hidden />
        </span>
        <h2 id="limites-amigos-de-jogo" className="sz-h2 [overflow-wrap:anywhere]">
          Amigos de jogo de {name}
        </h2>
      </div>
      <p className="text-[0.85rem] text-muted-foreground">
        Com um amigo de jogo, {name} joga sem você aprovar cada pedido. Eles aparecem aqui quando
        você marca essa opção ao aprovar um pedido.
      </p>
      {leitura.state === 'falhou' ? (
        <NaoDeuParaLer
          parte="os amigos de jogo"
          onRetry={() => void lerDeNovo()}
          retrying={relendo}
        />
      ) : leitura.amigos.length ? (
        <ul className="flex list-none flex-col gap-2 p-0">
          {leitura.amigos.map((amigo) => (
            <li key={amigo.id} className="sz-flat flex items-center gap-3 px-3.5 py-3">
              <span
                aria-hidden
                className="grid size-9 shrink-0 place-items-center rounded-full bg-(--parte-suave) font-black text-(--parte)"
              >
                {amigo.friendLabel.slice(0, 1).toUpperCase()}
              </span>
              <div className="flex min-w-0 flex-1 flex-col">
                <strong className="[overflow-wrap:anywhere]">{amigo.friendLabel}</strong>
                <span className="text-[0.85rem] text-muted-foreground">
                  Desde {diaPorExtenso(amigo.createdAt)}
                </span>
              </div>
              <button
                type="button"
                className="sz-btn-quiet min-h-11 px-3"
                disabled={desfazendo !== null}
                aria-label={`Desfazer a amizade de jogo com ${amigo.friendLabel}`}
                onClick={() => void desfazer(amigo)}
              >
                {desfazendo === amigo.id ? 'Desfazendo…' : 'Desfazer'}
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="sz-flat text-[0.9rem]">{name} ainda não tem amigos de jogo.</p>
      )}
      {aviso ? (
        <p role="status" className="sz-linha-ok px-4 py-3 font-bold text-[0.9rem]">
          {aviso}
        </p>
      ) : null}
      {erro ? (
        <p role="alert" className="font-bold text-(--erro) text-[0.9rem]">
          {erro}
        </p>
      ) : null}
      <p className="text-[0.85rem] text-muted-foreground">
        Desfazer vale na hora. Se {name} estiver jogando com essa criança, {name} sai da sala em até
        5 minutos.
      </p>
    </section>
  )
}
