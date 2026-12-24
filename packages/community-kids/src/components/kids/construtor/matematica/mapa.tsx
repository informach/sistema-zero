'use client'
import type { ActivityCataloguePage } from '@sistemazero/core/activity-attempts'
import { EsperaDaFaixa } from '@sistemazero/member-shell/components/estados/estados-da-faixa'
import { useNarracaoZappy } from '@sistemazero/member-shell/components/use-narracao-zappy'
import { useRouter } from 'next/navigation'
import { type ReactNode, useEffect, useRef, useState } from 'react'
import { KidsAccessUnavailable } from '@/components/kids/kids-access-unavailable'
import { activityAttemptHref } from '@/lib/activity-return'
import { gameDocument, levelNames, mathBand } from './tela'
import { connect, constructorLevel } from './tentativas'

export function ConstructorMap({
  library,
  subject,
  items,
  extra,
  jogo = null,
}: {
  library: string
  subject: string
  items: ActivityCataloguePage['items']
  extra?: ReactNode
  /** Abrir direto neste jogo do Básico do Construtor, do Inventor, do Arquiteto, do Visionário ou do Realizador (1–25), vindo do "Treinar" do simulado. */
  jogo?: number | null
}) {
  const level = constructorLevel(items)
  const band = mathBand(level)
  const router = useRouter()
  const { falar, parar, hospedada, temVoz } = useNarracaoZappy()
  const narracao = hospedada && temVoz
  const frame = useRef<HTMLIFrameElement>(null)
  const [failure, fail] = useState(false)
  const [pronto, setPronto] = useState(false)
  const [retry, reload] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    const channel = new MessageChannel()
    const host = frame.current
    const key =
      (band === 'Construtor'
        ? 'sz.matematica.construtor.v2:'
        : `sz.matematica.${band.toLowerCase()}.v1:`) +
      subject +
      ':' +
      library
    if (!host) return
    async function run(node: HTMLIFrameElement) {
      const [markup, session] = await Promise.all([
        gameDocument(signal, level),
        connect(library, items, signal),
      ])
      if (signal.aborted) return
      let progress = null,
        stored = true
      try {
        progress = JSON.parse(localStorage.getItem(key) ?? 'null')
      } catch {
        stored = false
      }
      let busy = false
      const labs = session.labs
      channel.port1.onmessage = async ({ data }) => {
        if (signal.aborted || !data) return
        // Porta privada do documento local, apenas instruções e alternativas
        // editoriais. O iframe nunca recebe credenciais ou a sessão da criança.
        if (data.type === 'narrate') {
          if (narracao && typeof data.text === 'string' && data.text.length <= 2000)
            falar([data.text])
          return
        }
        if (data.type === 'stopNarration') {
          parar()
          return
        }
        if (data.type === 'save') {
          try {
            localStorage.setItem(key, JSON.stringify(data.book))
          } catch {
            stored = false
            if (band === 'Realizador') channel.port1.postMessage({ type: 'storageUnavailable' })
          }
          return
        }
        // O diário sai como texto local. O iframe continua sem permissão de download.
        if (data.type === 'exportDiary' && (band === 'Visionário' || band === 'Realizador')) {
          if (
            typeof data.text !== 'string' ||
            // Os dois níveis com histórico de testes permitem exportar o diário completo.
            data.text.length >
              (level === 'realizador-intermediario' || level === 'realizador-avancado'
                ? 2_000_000
                : 20_000) ||
            !Number.isInteger(data.game) ||
            data.game < 1 ||
            data.game > (level === 'visionario-intermediario' ? 35 : 25)
          )
            return
          const link = document.createElement('a')
          link.href = URL.createObjectURL(
            new Blob([data.text], { type: 'text/plain;charset=utf-8' }),
          )
          link.download = `${band === 'Realizador' ? 'Realizador' : 'Visionario'}-${data.game}-registro.txt`
          link.click()
          setTimeout(() => URL.revokeObjectURL(link.href), 2000)
          return
        }
        if (data.type === 'lab') {
          const id = labs.get(data.id)
          if (id) router.push(activityAttemptHref(id, undefined))
          return
        }
        if (
          busy ||
          data.type !== 'submit' ||
          !Number.isInteger(data.id) ||
          typeof data.answer !== 'string'
        )
          return
        busy = true
        try {
          const result = await session.submit(data)
          if (result.lab) labs.set(data.id, result.lab)
          channel.port1.postMessage({
            passed: result.passed,
            feedback: result.feedback,
            lab: !!result.lab,
          })
        } catch {
          channel.port1.postMessage({ error: true })
        } finally {
          busy = false
        }
      }
      node.onload = () => {
        if (signal.aborted) return
        node.onload = null
        setPronto(true)
        node.contentWindow?.postMessage(
          {
            progress,
            stored,
            narracao,
            completed: session.completed,
            labs: [...labs.keys()],
            // Só os mapas do Básico do Construtor, do Inventor, do Arquiteto, do Visionário e do
            // Realizador sabem abrir um jogo pelo número (o `jogos.js` da raiz, o de `inventor/`, o
            // de `arquiteto-basico/`, o de `visionario-basico/` e o de `realizador-basico/`).
            ...(jogo !== null &&
            (level === 'basico' ||
              level === 'inventor' ||
              level === 'arquiteto-basico' ||
              level === 'visionario-basico' ||
              level === 'realizador-basico')
              ? { jogo }
              : {}),
          },
          '*',
          [channel.port2],
        )
      }
      node.srcdoc = markup
    }
    void run(host).catch(() => {
      if (!signal.aborted) fail(true)
    })
    return () => {
      controller.abort()
      setPronto(false)
      parar()
      host.onload = null
      channel.port1.close()
      channel.port2.close()
    }
  }, [items, library, subject, retry, router, level, band, falar, parar, narracao, jogo])
  if (failure)
    return (
      <KidsAccessUnavailable
        title="Não deu para abrir o mapa agora."
        onRetry={() => {
          fail(false)
          reload((n) => n + 1)
        }}
      />
    )
  return (
    <>
      <div className="relative overflow-hidden">
        {pronto ? null : <EsperaDaFaixa ferramenta="mapa" />}
        {/* Só invisível enquanto carrega: escondido, o quadro teria largura zero e o mapa mediria
            errado (a mesma regra do mapa de Computação). */}
        <iframe
          ref={frame}
          sandbox="allow-scripts"
          title={`Matemática · ${band} · ${levelNames[level]}`}
          className={`w-full border-0 h-[calc(100dvh-9.5rem)] md:h-dvh ${pronto ? 'block' : 'invisible absolute inset-0'}`}
        />
      </div>
      {extra}
    </>
  )
}
