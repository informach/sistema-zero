'use client'
import {
  type AccessTopic,
  accessTopics,
  type HelpStatus,
} from '@sistemazero/core/family-identity/access-help'
import { Botao, desde } from '@sistemazero/member-shell/components/kids'
import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import { sessionFetch } from '@sistemazero/member-shell/lib/session-fetch'
import { CircleHelp, RefreshCw, Send, Users } from 'lucide-react'
import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { useFaixa } from './faixa'

const path = '/api/ajuda-acesso'
type State = HelpStatus | { state: 'error' | 'sent' }
async function read(
  input?: { binding: string; topic: AccessTopic },
  signal?: AbortSignal,
): Promise<HelpStatus> {
  const r = await sessionFetch(path, {
    cache: 'no-store',
    signal,
    ...(input
      ? {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(input),
        }
      : {}),
  })
  if (r.status === 403) return { state: 'unavailable' }
  if (!r.ok) throw Error()
  const state = await r.json()
  if (!state?.state || (state.state === 'ready' && (!state.recipient || !state.binding)))
    throw Error()
  return state
}
export function PedirAjuda({ topic }: { topic: AccessTopic }) {
  const faixa = useFaixa()
  const [current, setCurrent] = useState<State | null>(null)
  const [busy, setBusy] = useState(false)
  const lock = useRef(false)
  const small = faixa === 'faisca' || faixa === 'explorador'
  const pending = current?.state === 'pending' || current?.state === 'sent'
  useEffect(() => {
    if (!pending) return
    const controller = new AbortController()
    let reading = false
    async function check() {
      if (document.hidden || reading) return
      reading = true
      const result = await read(undefined, controller.signal).catch(() => null)
      reading = false
      if (!controller.signal.aborted && result && result.state !== 'pending')
        setCurrent(result.state === 'ready' ? null : result)
    }
    const timer = setInterval(check, 30000)
    document.addEventListener('visibilitychange', check)
    return () => {
      controller.abort()
      clearInterval(timer)
      document.removeEventListener('visibilitychange', check)
    }
  }, [pending])
  async function check(send = false) {
    if (lock.current) return
    lock.current = true
    setBusy(true)
    try {
      const input =
        send && current?.state === 'ready' && current.binding
          ? { binding: current.binding, topic }
          : undefined
      const result = await read(input)
      setCurrent(input && result.state === 'pending' ? { state: 'sent' } : result)
    } catch {
      // Uma resposta perdida nunca repete o envio. O próximo toque só consulta.
      setCurrent({ state: 'error' })
    } finally {
      lock.current = false
      setBusy(false)
    }
  }
  if (!faixa) return null
  if (faixa === 'realizador')
    return (
      <Botao como={Link} href="/como-fazer" icone={CircleHelp} papel="outro">
        Consultar ajuda
      </Botao>
    )
  if (!current)
    return (
      <Botao
        icone={Users}
        papel="outro"
        ocupado={busy && 'Conferindo'}
        onClick={() => void check()}
      >
        {small
          ? 'Pedir ajuda'
          : desde(faixa, 'arquiteto')
            ? 'Avisar meu responsável'
            : 'Pedir ajuda à minha família'}
      </Botao>
    )
  const text =
    current.state === 'ready'
      ? `Posso avisar ${current.recipient}? O recado vai dizer “Quero ${accessTopics[topic]}. Pode me ajudar?”`
      : current.state === 'sent'
        ? 'Pedido enviado. Você pode voltar ao início enquanto espera.'
        : current.state === 'pending'
          ? 'Sua família já recebeu seu pedido. Você pode voltar ao início enquanto espera.'
          : current.state === 'checked'
            ? 'Sua família já conferiu o pedido. Vamos tentar abrir de novo?'
            : current.state === 'later'
              ? 'Por enquanto, essa opção continua fechada. Vamos fazer outra coisa?'
              : current.state === 'unavailable'
                ? 'Mostre esta tela a um adulto de confiança para pedir ajuda.'
                : 'Não consegui conferir o pedido. Tente de novo quando a conexão voltar.'
  return (
    <div className="flex min-w-0 max-w-full flex-col gap-3 text-left [overflow-wrap:anywhere]">
      <div className="flex items-center gap-2">
        <p className="kz-apoio m-0" role="status">
          {text}
        </p>
        {small ? (
          <ZappyOuvirButton
            textoLivre={current.state === 'ready'}
            compacto
            rotulo="Ouvir recado"
            textos={[text]}
          />
        ) : null}
      </div>
      <div className="kz-acoes flex-wrap">
        {current.state === 'ready' ? (
          <>
            <Botao
              papel="seguir"
              icone={Send}
              ocupado={busy && 'Enviando'}
              onClick={() => void check(true)}
            >
              Sim, avisar
            </Botao>
            <Botao
              papel="outro"
              onClick={() => {
                if (!lock.current) setCurrent(null)
              }}
            >
              Voltar
            </Botao>
          </>
        ) : current.state === 'error' ? (
          <Botao papel="denovo" ocupado={busy && 'Conferindo'} onClick={() => void check()}>
            Conferir pedido
          </Botao>
        ) : current.state === 'checked' || pending ? (
          <Botao papel="outro" icone={RefreshCw} onClick={() => window.location.reload()}>
            Conferir acesso
          </Botao>
        ) : null}
      </div>
    </div>
  )
}
