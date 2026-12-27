'use client'
import type { ActivityCataloguePage } from '@sistemazero/core/activity-attempts'
import { createActivityPlayerApi } from '@sistemazero/member-shell/components/activity-library/activity-player-api'
import { desde } from '@sistemazero/member-shell/components/kids'
import { useLearningEntry } from '@sistemazero/member-shell/components/learning-entry'
import { useNarracaoZappy } from '@sistemazero/member-shell/components/use-narracao-zappy'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useMemo, useState } from 'react'
import { EstadoDoMapa } from '@/components/kids/bibliotecas/estado-do-mapa'
import {
  type EstrelasDaBiblioteca,
  estrelasDosCartoes,
  semNada,
} from '@/components/kids/bibliotecas/estrelas'
import type { DaBiblioteca } from '@/components/kids/bibliotecas/mapa-das-missoes'
import { BibliotecaNoQuadro, useQuadro } from '@/components/kids/bibliotecas/quadro/quadro'
import {
  enderecoDaAtividade,
  enderecoDaTentativa,
} from '@/components/kids/explorador/volta-ao-mapa'
import { jogosDoAno, PRIMEIRO_JOGO_DO_ANO } from './jogos-do-ano'
import {
  faixaDaMatematica,
  gameDocument,
  mathBand,
  mathLibraryName,
  nivelDaMatematica,
} from './tela'
import { connect, constructorLevel, impedimentoDoJogo } from './tentativas'

export function ConstructorMap({
  libraryId: library,
  subject,
  items,
  voltar,
  jogo: pedido = null,
  origin,
  ...daBiblioteca
}: DaBiblioteca & {
  subject: string
  items: ActivityCataloguePage['items']
  /** Abrir direto neste jogo do mapa, vindo do "Treinar" do simulado. */
  jogo?: number | null
  /** De onde o mapa abriu (`mapa-<trilha>`): o laboratório volta para ele. */
  origin?: string
}) {
  const level = constructorLevel(items)
  const band = mathBand(level)
  const router = useRouter()
  const entry = useLearningEntry()
  const { falar, parar, hospedada, temVoz } = useNarracaoZappy()
  const narracao = hospedada && temVoz
  const estado = useQuadro()
  const { quadro: frame, ligar, receber } = estado
  const [failure, fail] = useState(false)
  const [pronto, setPronto] = useState(false)
  const [retry, reload] = useState(0)
  // No Construtor, depois dos 25 jogos do quadro vêm os do conteúdo do ano, que abrem na página deles.
  const doAno = useMemo(() => jogosDoAno(level, items), [level, items])
  const [estrelas, setEstrelas] = useState<EstrelasDaBiblioteca | null>(null)
  const enderecoDoAno = (n: number) => {
    const item = doAno[n - 1]
    return item && enderecoDaAtividade(library, item, origin)
  }
  const pedidoDoAno = pedido === null ? undefined : enderecoDoAno(pedido - PRIMEIRO_JOGO_DO_ANO + 1)
  const jogo = pedidoDoAno ? null : pedido
  useEffect(() => {
    if (pedidoDoAno) router.replace(pedidoDoAno)
  }, [pedidoDoAno, router])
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
    // Com um jogo do ano pedido no endereço, a página já está indo para ele.
    if (!host || pedidoDoAno) return
    async function run(node: HTMLIFrameElement) {
      const [markup, session] = await Promise.all([
        gameDocument(signal, level),
        connect(library, items, signal),
      ])
      if (signal.aborted) return
      if (doAno.length)
        void estrelasDosCartoes(session.partidas, doAno, signal)
          .catch(() => semNada(doAno, null))
          .then((lidas) => {
            if (!signal.aborted) setEstrelas(lidas)
          })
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
        if (signal.aborted || !data || receber(data)) return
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
          if (id) {
            entry?.startAttempt(id, (signal) =>
              createActivityPlayerApi('/api/bibliotecas').get(id, signal),
            )
            router.push(enderecoDaTentativa(id, origin))
          }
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
            novaVersao: result.novaVersao,
            feedback: result.feedback,
            lab: !!result.lab,
          })
        } catch (erro) {
          channel.port1.postMessage({ error: true, impedimento: impedimentoDoJogo(erro) })
        } finally {
          busy = false
        }
      }
      node.onload = () => {
        if (signal.aborted) return
        node.onload = null
        ligar(channel.port1)
        setPronto(true)
        node.contentWindow?.postMessage(
          {
            progress,
            stored,
            narracao,
            completed: session.completed,
            labs: [...labs.keys()],
            ...(jogo !== null ? { jogo } : {}),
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
      setEstrelas(null)
      ligar(null)
      parar()
      host.onload = null
      channel.port1.close()
      channel.port2.close()
    }
  }, [
    items,
    doAno,
    pedidoDoAno,
    library,
    subject,
    retry,
    router,
    entry,
    level,
    band,
    falar,
    parar,
    narracao,
    jogo,
    origin,
    frame,
    ligar,
    receber,
  ])
  if (failure)
    return (
      <EstadoDoMapa
        titulo={mathLibraryName(level).title}
        faixa={faixaDaMatematica(level)}
        nivel={nivelDaMatematica(level)}
        materia="matematica"
        voltar={voltar}
        falha={() => {
          fail(false)
          reload((n) => n + 1)
        }}
      />
    )
  const faixa = faixaDaMatematica(level)
  return (
    <BibliotecaNoQuadro
      {...daBiblioteca}
      estado={estado}
      semMapa={pronto && !estado.conta}
      depois={
        doAno.length
          ? {
              estrelas,
              abrir: (n) => ({ como: Link, prefetch: false, href: enderecoDoAno(n) ?? '' }),
            }
          : null
      }
      nome={mathLibraryName(level).title}
      libraryId={library}
      voltar={voltar}
      faixa={faixa}
      materia="matematica"
      nivel={nivelDaMatematica(level)}
      diario={desde(faixa, 'inventor') ? 'Diário' : null}
    />
  )
}
