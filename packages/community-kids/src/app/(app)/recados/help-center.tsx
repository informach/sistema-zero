'use client'

import { VoiceInputButton } from '@sistemazero/member-shell/components/voice-input/voice-input-button'
import { HeartHandshake, MessageCircleQuestion, RotateCcw, X } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { FaiscaPedacoNaoVeio } from '@/components/kids/faisca/faisca-estados'
import { corDa } from '@/components/kids/faisca/faisca-parts'
import {
  FaiscaRetornoDoPedido,
  PEDIDO_TEXTO_CONTINUA,
  PEDIDOS_NAO_VIERAM,
  type RetornoDoPedido,
  SeloDoPedido,
} from '@/components/kids/faisca/faisca-recados'
import {
  AJUDA_VAZIA,
  type AjudaEmTresPartes,
  PARTES_DA_AJUDA,
  textoDaAjuda,
} from '@/lib/ajuda-em-tres-partes'
import { type ApiError, apiGet, apiSend } from '@/lib/api'
import { type BandVisual, tamanhoFx } from '@/lib/band-visual'

type HelpRequest = {
  id: string
  title: string
  state: 'route_pending' | 'delivering' | 'delivered' | 'canceled'
  body: string | null
  version: number
}
type HelpResult =
  | { state: 'delivered'; requestId: string; conversationId: string }
  | { state: 'route_pending'; requestId: string; version: number }
  | { state: 'canceled'; requestId: string }

const ABOUT = [
  { value: 'adult', label: 'Uma pessoa adulta' },
  { value: 'child', label: 'Outra criança' },
  { value: 'content', label: 'Algo que vi aqui' },
  { value: 'other', label: 'Outra coisa' },
] as const

// F1: ninguém escolhe destino ainda (a escolha da família chega com a P1-02/F2). Só o que acontece.
const PENDING_TEXT =
  'Ela ficou guardada aqui e ainda não foi enviada para ninguém. Um adulto da sua família consegue ver.'

function messageOf(error: unknown, fallback: string) {
  const known = error as Partial<ApiError> | null
  return known && typeof known.status === 'number' && known.status < 500 && known.message
    ? known.message
    : fallback
}

/**
 * "Preciso de ajuda" da criança fora da aula (P1-14). A dúvida geral vai para quem o servidor
 * decidir; com vínculo e sem escolha da família ela fica guardada aqui. "Quero contar algo"
 * vai direto ao canal protegido e só mostra a confirmação: nada fica listado neste aparelho.
 */
/** As classes dos botões e cartões no jeito da faixa (redesenho por faixa, 11/12/2026). */
function estilosDaFaixa(visual: BandVisual | null) {
  const tam = tamanhoFx(visual) ? ` fx-botao--${tamanhoFx(visual)}` : ''
  return visual
    ? {
        principal: `fx-botao${tam} text-(--sz-ink)`,
        principalCor: corDa('ajuda'),
        secundario: `fx-botao fx-botao--branco${tam}`,
        enviar: `fx-botao${tam} min-h-12 px-6 text-lg`,
        enviarCor: corDa('aprender'),
        carta: 'fx-carta space-y-3 p-5',
      }
    : {
        principal: 'sz-btn-gradient h-[3.125rem] gap-2.5 px-6 text-base',
        principalCor: undefined,
        secundario:
          'kids-carta inline-flex h-[3.125rem] items-center gap-2.5 rounded-full px-6 text-base font-semibold',
        enviar: 'sz-btn-gradient h-11 px-6 text-base',
        enviarCor: undefined,
        carta: 'kids-carta space-y-3 rounded-[1.25rem] p-5',
      }
}

export function HelpCenter({
  visual = null,
  voiceViewerId = null,
}: {
  visual?: BandVisual | null
  voiceViewerId?: string | null
} = {}) {
  const estilo = estilosDaFaixa(visual)
  const router = useRouter()
  const [requests, setRequests] = useState<HelpRequest[] | null>(null)
  const [loadError, setLoadError] = useState(false)
  const [mode, setMode] = useState<'closed' | 'help' | 'report'>('closed')
  const [text, setText] = useState('')
  // O Inventor pede ajuda em três partes (prancha P15); elas viram o texto de sempre.
  const inventor = visual === 'inventor'
  // A Faísca vê o retorno como cartão com figura, frase grande e o Ouvir (canvas parte 2).
  const faisca = visual === 'faisca'
  const [partes, setPartes] = useState<AjudaEmTresPartes>(AJUDA_VAZIA)
  const [about, setAbout] = useState<(typeof ABOUT)[number]['value']>('adult')
  const [dictating, setDictating] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState<{
    tone: 'ok' | 'error'
    text: string
    href?: string
    faisca?: RetornoDoPedido
  } | null>(null)
  const requestsRef = useRef<HelpRequest[] | null>(null)
  requestsRef.current = requests
  // A mesma operação em cada nova tentativa do mesmo texto: o servidor não duplica o pedido.
  const operation = useRef<{ key: string; text: string; mode: 'help' | 'report' } | null>(null)

  const load = async () => {
    setLoadError(false)
    try {
      const page = await apiGet<{ requests: HelpRequest[] }>('/api/members/help-requests')
      setRequests(page.requests)
    } catch {
      setLoadError(true)
    }
  }
  // biome-ignore lint/correctness/useExhaustiveDependencies: carrega uma vez ao abrir a página.
  useEffect(() => {
    void load()
  }, [])

  const keyFor = (current: 'help' | 'report') => {
    const value = text.trim()
    if (operation.current?.text !== value || operation.current.mode !== current)
      operation.current = { key: crypto.randomUUID(), text: value, mode: current }
    return operation.current.key
  }

  async function sendHelp() {
    if (!text.trim() || busy || dictating) return
    setBusy(true)
    setStatus(null)
    try {
      const result = await apiSend<HelpResult>('/api/members/help-requests', 'POST', {
        operationId: keyFor('help'),
        purpose: 'general_help',
        origin: { kind: 'general' },
        body: text.trim(),
      })
      operation.current = null
      setText('')
      setPartes(AJUDA_VAZIA)
      setMode('closed')
      if (result.state === 'delivered') {
        setStatus({
          tone: 'ok',
          text: 'Pedido enviado. A resposta chega neste recado.',
          href: `/recados/${result.conversationId}`,
          faisca: { tipo: 'enviado', href: `/recados/${result.conversationId}` },
        })
        router.refresh()
      } else
        setStatus({
          tone: 'ok',
          text: `Sua pergunta ficou guardada. ${PENDING_TEXT}`,
          faisca: { tipo: 'guardado' },
        })
      await load()
    } catch (error) {
      setStatus({
        tone: 'error',
        text: messageOf(error, 'Não deu para enviar agora. Seu texto continua aqui.'),
        faisca: {
          tipo: 'falhou',
          detalhe: PEDIDO_TEXTO_CONTINUA,
          tentarDeNovo: () => ultimo.current.enviar(),
        },
      })
    } finally {
      setBusy(false)
    }
  }

  async function sendReport() {
    if (!text.trim() || busy) return
    setBusy(true)
    setStatus(null)
    try {
      await apiSend('/api/ajuda/relato', 'POST', {
        idempotencyKey: keyFor('report'),
        body: text.trim(),
        about,
      })
      operation.current = null
      setText('')
      setMode('closed')
      const recebido =
        'Recebemos. A equipe vai cuidar disso com cuidado. Se você estiver em perigo agora, procure um adulto de confiança.'
      setStatus({ tone: 'ok', text: recebido, faisca: { tipo: 'relato', frase: recebido } })
    } catch (error) {
      setStatus({
        tone: 'error',
        text: messageOf(error, 'Não deu para enviar agora. Seu texto continua aqui.'),
        faisca: {
          tipo: 'falhou',
          detalhe: PEDIDO_TEXTO_CONTINUA,
          tentarDeNovo: () => ultimo.current.enviar(),
        },
      })
    } finally {
      setBusy(false)
    }
  }

  async function change(request: HelpRequest, action: 'retry' | 'cancel') {
    if (busy) return
    setBusy(true)
    setStatus(null)
    try {
      const result = await apiSend<HelpResult | HelpRequest>(
        `/api/members/help-requests/${request.id}/${action}`,
        'POST',
        { expectedVersion: request.version },
      )
      if ('conversationId' in result && result.state === 'delivered') {
        setStatus({
          tone: 'ok',
          text: 'Pedido enviado. A resposta chega neste recado.',
          href: `/recados/${result.conversationId}`,
          faisca: { tipo: 'enviado', href: `/recados/${result.conversationId}` },
        })
        router.refresh()
      } else if (action === 'retry')
        setStatus({
          tone: 'ok',
          text: `Ainda guardado. ${PENDING_TEXT}`,
          faisca: { tipo: 'guardado' },
        })
      else setStatus({ tone: 'ok', text: 'Pedido cancelado.', faisca: { tipo: 'cancelado' } })
    } catch (error) {
      setStatus({
        tone: 'error',
        text: messageOf(error, 'Não deu agora. Tente de novo.'),
        faisca: {
          tipo: 'falhou',
          detalhe: null,
          // Relê o pedido pela lista mais nova: a versão dele pode ter mudado.
          tentarDeNovo: () => {
            const atual = requestsRef.current?.find((item) => item.id === request.id)
            if (atual) ultimo.current.mudar(atual, action)
          },
        },
      })
    } finally {
      setBusy(false)
      await load()
    }
  }

  // O "Tentar de novo" do cartão da Faísca chama sempre a versão mais nova (texto e `busy` atuais).
  const ultimo = useRef({
    enviar: () => {},
    mudar: (_request: HelpRequest, _action: 'retry' | 'cancel') => {},
  })
  ultimo.current = {
    enviar: () => void (mode === 'report' ? sendReport() : sendHelp()),
    mudar: (request, action) => void change(request, action),
  }

  const open = (next: 'help' | 'report') => {
    if (busy || dictating || next === mode) return
    setPartes(AJUDA_VAZIA)
    setMode(next)
    setStatus(null)
    setText('')
    operation.current = null
  }

  function updatePart(campo: keyof AjudaEmTresPartes, value: string) {
    const next = { ...partes, [campo]: value.slice(0, 2000) }
    setPartes(next)
    setText(textoDaAjuda(next))
  }

  function microphone(id: string, campo?: keyof AjudaEmTresPartes) {
    if (!voiceViewerId || mode !== 'help') return null
    return (
      <VoiceInputButton
        teamMessage
        viewerId={voiceViewerId}
        textareaId={id}
        value={campo ? partes[campo] : text}
        maxLength={campo ? 2000 : 8000}
        onChange={(value) => (campo ? updatePart(campo, value) : setText(value))}
        onSpoken={() => {}}
        onBusyChange={(recording) =>
          setDictating((active) => (recording ? id : active === id ? null : active))
        }
        disabled={busy || (dictating !== null && dictating !== id)}
        destaque={faisca}
      />
    )
  }

  return (
    <section aria-labelledby="ajuda-heading" className="mb-8 space-y-4">
      <h2 id="ajuda-heading" className="sr-only">
        Pedir ajuda
      </h2>
      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          className={estilo.principal}
          style={estilo.principalCor}
          disabled={busy || Boolean(dictating)}
          onClick={() => open('help')}
          aria-expanded={mode === 'help'}
        >
          <MessageCircleQuestion className="size-[1.125rem]" aria-hidden />
          Preciso de ajuda
        </button>
        <button
          type="button"
          className={estilo.secundario}
          disabled={busy || Boolean(dictating)}
          onClick={() => open('report')}
          aria-expanded={mode === 'report'}
        >
          <HeartHandshake className="size-[1.125rem]" aria-hidden />
          Quero contar algo que me incomodou
        </button>
      </div>

      {mode !== 'closed' ? (
        <form
          className={estilo.carta}
          onSubmit={(event) => {
            event.preventDefault()
            void (mode === 'help' ? sendHelp() : sendReport())
          }}
        >
          <div className="flex items-start justify-between gap-3">
            {inventor && mode === 'help' ? (
              <p className="m-0 block text-lg font-semibold">Conte em três partes</p>
            ) : (
              <label htmlFor="ajuda-texto" className="block text-lg font-semibold">
                {mode === 'help' ? 'Qual é a sua dúvida?' : 'O que aconteceu?'}
              </label>
            )}
            <button
              type="button"
              className="rounded-full p-2 hover:bg-muted"
              onClick={() => setMode('closed')}
              aria-label="Fechar"
            >
              <X className="size-5" aria-hidden />
            </button>
          </div>
          {mode === 'report' ? (
            <fieldset className="space-y-2">
              <legend className="text-sm text-muted-foreground">
                Só a equipe de proteção lê. Seus responsáveis não veem esta mensagem aqui.
              </legend>
              <div className="flex flex-wrap gap-2">
                {ABOUT.map((option) => (
                  <label
                    key={option.value}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-border px-3 py-1.5 text-sm has-[:checked]:border-primary has-[:checked]:font-semibold"
                  >
                    <input
                      type="radio"
                      name="ajuda-sobre"
                      value={option.value}
                      checked={about === option.value}
                      onChange={() => setAbout(option.value)}
                      className="accent-[var(--primary)]"
                    />
                    {option.label}
                  </label>
                ))}
              </div>
            </fieldset>
          ) : null}
          {inventor && mode === 'help' ? (
            <div className="space-y-3" data-ajuda-em-tres-partes="">
              {PARTES_DA_AJUDA.map(({ campo, rotulo }, i) => (
                <div key={campo} className="space-y-1">
                  <label
                    htmlFor={i === 0 ? 'ajuda-texto' : `ajuda-${campo}`}
                    className="block font-semibold text-sm"
                  >
                    {rotulo}
                  </label>
                  <textarea
                    id={i === 0 ? 'ajuda-texto' : `ajuda-${campo}`}
                    value={partes[campo]}
                    onChange={(event) => updatePart(campo, event.target.value)}
                    maxLength={2000}
                    rows={2}
                    className="w-full rounded-lg border border-border bg-background p-3"
                  />
                  {microphone(i === 0 ? 'ajuda-texto' : `ajuda-${campo}`, campo)}
                </div>
              ))}
            </div>
          ) : (
            <textarea
              id="ajuda-texto"
              value={text}
              onChange={(event) => setText(event.target.value)}
              maxLength={mode === 'help' ? 8000 : 4000}
              rows={4}
              className="w-full rounded-lg border border-border bg-background p-3"
            />
          )}
          {!inventor && microphone('ajuda-texto')}
          <button
            type="submit"
            className={estilo.enviar}
            style={estilo.enviarCor}
            disabled={busy || !!dictating || !text.trim()}
          >
            {busy ? 'Enviando…' : 'Enviar'}
          </button>
        </form>
      ) : null}

      {status && faisca && status.faisca ? (
        <FaiscaRetornoDoPedido retorno={status.faisca} />
      ) : status ? (
        <p
          role={status.tone === 'error' ? 'alert' : 'status'}
          className={status.tone === 'error' ? 'text-sm text-destructive' : 'text-sm'}
        >
          {status.text}
          {status.href ? (
            <Link href={status.href} className="ml-2 underline">
              Abrir o recado
            </Link>
          ) : null}
        </p>
      ) : null}

      {loadError && faisca ? (
        <FaiscaPedacoNaoVeio titulo={PEDIDOS_NAO_VIERAM} tentarDeNovo={() => void load()} ouvir />
      ) : loadError ? (
        <p role="alert" className="text-sm text-destructive">
          Não consegui ver seus pedidos guardados agora.
          <button type="button" className="ml-2 underline" onClick={() => void load()}>
            Tentar de novo
          </button>
        </p>
      ) : null}
      {requests && requests.length > 0 ? (
        <div className="space-y-3">
          <h3 className="text-lg font-semibold">Pedidos guardados</h3>
          <ul className="flex flex-col gap-3">
            {requests.map((request) => (
              <li key={request.id} className={estilo.carta}>
                <p className="font-semibold">{request.title}</p>
                {request.body ? (
                  <p className="line-clamp-3 break-words text-sm text-muted-foreground">
                    {request.body}
                  </p>
                ) : null}
                {faisca ? (
                  <SeloDoPedido enviando={request.state === 'delivering'} />
                ) : (
                  <p className="text-sm">
                    {request.state === 'delivering'
                      ? 'Enviando para a equipe. Se demorar, tente de novo.'
                      : PENDING_TEXT}
                  </p>
                )}
                <div className={faisca ? 'flex flex-wrap gap-3' : 'flex flex-wrap gap-2'}>
                  <button
                    type="button"
                    className={
                      faisca
                        ? 'fx-botao'
                        : 'inline-flex items-center gap-1.5 rounded-full border border-border px-4 py-2 text-sm font-semibold'
                    }
                    style={faisca ? corDa('estudio') : undefined}
                    onClick={() => void change(request, 'retry')}
                    disabled={busy}
                  >
                    <RotateCcw className={faisca ? 'size-7' : 'size-4'} aria-hidden />
                    Tentar enviar de novo
                  </button>
                  {request.state === 'route_pending' || request.state === 'delivering' ? (
                    <button
                      type="button"
                      className={
                        faisca
                          ? 'fx-botao fx-botao--branco'
                          : 'rounded-full px-4 py-2 text-sm underline'
                      }
                      onClick={() => void change(request, 'cancel')}
                      disabled={busy}
                    >
                      Cancelar pedido
                    </button>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  )
}
