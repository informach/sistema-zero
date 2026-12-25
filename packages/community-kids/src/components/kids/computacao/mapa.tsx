'use client'

import { EsperaDaFaixa } from '@sistemazero/member-shell/components/estados/estados-da-faixa'
import { useNarracaoZappy } from '@sistemazero/member-shell/components/use-narracao-zappy'
import { useFallbackNavegador } from '@sistemazero/member-shell/components/voz-zappy-plataforma'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useRef, useState } from 'react'
import { KidsAccessUnavailable } from '@/components/kids/kids-access-unavailable'
import { faixaDeComputacao, type Item, mapaDeComputacao, type Nivel } from './catalogo'
import { carregarTela } from './tela'
import { conectar } from './tentativas'

const nomes: Record<Nivel, string> = {
  'realizador-basico': 'Realizador · Básico',
  'realizador-intermediario': 'Realizador · Intermediário',
  'realizador-avancado': 'Realizador · Avançado',

  'visionario-avancado': 'Visionário · Avançado',
  'visionario-intermediario': 'Visionário · Intermediário',
  'visionario-basico': 'Visionário · Básico',
  'arquiteto-avancado': 'Arquiteto · Avançado',
  'arquiteto-intermediario': 'Arquiteto · Intermediário',
  'arquiteto-basico': 'Arquiteto · Básico',
  'inventor-intermediario': 'Inventor · Intermediário',
  'inventor-avancado': 'Inventor · Avançado',
  'inventor-basico': 'Inventor · Básico',
  basico: 'Faísca · Básico',
  intermediario: 'Faísca · Intermediário',
  avancado: 'Faísca · Avançado',
  'explorador-basico': 'Explorador · Básico',
  'explorador-intermediario': 'Explorador · Intermediário',
  'explorador-avancado': 'Explorador · Avançado',
  'construtor-basico': 'Construtor · Básico',
  'construtor-avancado': 'Construtor · Avançado',
  'construtor-intermediario': 'Construtor · Intermediário',
}
const arquivos: Partial<Record<Nivel, string>> = {
  'realizador-basico': 'Realizador-basico',
  'realizador-intermediario': 'Realizador-intermediario',
  'realizador-avancado': 'Realizador-avancado',

  'visionario-avancado': 'Mostra-Sustentavel',
  'visionario-intermediario': 'Cidade-em-Movimento',
  'visionario-basico': 'Festival-em-Dados',
  'arquiteto-avancado': 'Mostra-em-Movimento',
  'arquiteto-intermediario': 'Estudio-em-Rede',
  'arquiteto-basico': 'Festival-em-Codigo',
  'inventor-avancado': 'Horta-em-Rede',
  'inventor-intermediario': 'Missao-Orbita',
  'inventor-basico': 'Rali-Lunar',
  'construtor-avancado': 'Feira-em-Cena',
}
export function MapaComputacao({
  items,
  library,
  subject,
  jogo = null,
  voltar,
}: {
  items: Item[]
  library: string
  subject: string
  /** O mapa abre direto neste jogo (1, 2, 3…): o "Treinar" do simulado. */
  jogo?: number | null
  voltar: string
}) {
  const nivel = mapaDeComputacao(items)
  const active = useRef<{ id: number; port: MessagePort; partes: number[] } | null>(null)
  const onPart = useCallback((index: number) => {
    const request = active.current
    request?.port.postMessage({ type: 'voice', id: request.id, index: request.partes[index] })
  }, [])
  const voice = useNarracaoZappy(false, onPart)
  const narracao = voice.hospedada && voice.temVoz
  const fallback = useFallbackNavegador()
  const latest = useRef(voice)
  latest.current = voice
  const [request, setRequest] = useState<number | null>(null)
  useEffect(() => {
    const current = active.current
    if (!current || current.id !== request || voice.carregando || voice.falando) return
    current.port.postMessage({ type: 'voice', id: current.id, done: true })
    active.current = null
  }, [request, voice.carregando, voice.falando])
  const frame = useRef<HTMLIFrameElement>(null)
  const router = useRouter()
  const [failure, fail] = useState(false)
  const [pronto, setPronto] = useState(false)
  // Explorador: enquanto um jogo está aberto, o menu do Kids sai e o jogo ocupa a tela toda
  // (a mesma marca no <html> da `useTelaCheia` dos jogos de Matemática).
  const doExplorador = nivel?.startsWith('explorador-') ?? false
  const [jogando, setJogando] = useState(false)
  const telaCheia = doExplorador && jogando && !failure
  useEffect(() => {
    if (!telaCheia) return
    const raiz = document.documentElement
    raiz.setAttribute('data-faisca-tela-cheia', '')
    return () => raiz.removeAttribute('data-faisca-tela-cheia')
  }, [telaCheia])

  useEffect(() => {
    const node = frame.current
    if (!node || failure || !nivel) return
    const controller = new AbortController()
    const { signal } = controller
    const channel = new MessageChannel()
    const rali = nivel === 'inventor-basico'
    const orbita = nivel === 'inventor-intermediario'
    const cidade = nivel === 'visionario-intermediario'
    const sustentavel = nivel === 'visionario-avancado'
    const visionario = sustentavel || cidade || nivel === 'visionario-basico'
    const arquiteto = nivel.startsWith('arquiteto-')
    const horta = nivel === 'inventor-avancado'
    const inventor = rali || orbita || horta
    const feira = nivel.startsWith('construtor-')
    const arquivo = arquivos[nivel]
    const key = [
      `sz.computacao.${faixaDeComputacao(nivel)}.v1`,
      subject,
      library,
      ...items.map((i) => i.revisionId),
    ].join(':')
    const open = async (host: HTMLIFrameElement) => {
      const [{ html, falas, pacote, material }, session] = await Promise.all([
        carregarTela(signal, nivel),
        conectar(library, items, signal),
      ])
      if (signal.aborted) return
      let auto = true,
        slow = false,
        storage = true,
        last = 0,
        drafts = {}
      try {
        const progress = JSON.parse(localStorage.getItem(key) ?? 'null')
        auto = progress?.auto !== false
        slow = progress?.slow === true
        if (Number.isInteger(progress?.last) && items[progress.last]) last = progress.last
        if (
          progress?.drafts &&
          typeof progress.drafts === 'object' &&
          !Array.isArray(progress.drafts)
        )
          drafts = progress.drafts
      } catch {
        storage = false
      }
      let busy = false
      channel.port1.onmessage = async ({ data }) => {
        if (!data || signal.aborted) return
        if (data.type === 'stopNarration') {
          active.current = null
          latest.current.parar()
          return
        }
        if (data.type === 'narrate') {
          const { texts, id } = data
          const textos: unknown[] = Array.isArray(texts) && texts.length <= 40 ? texts : []
          // O que não é texto do jogo fica de fora, e o resto da fala continua.
          const partes = textos.flatMap((t, i) =>
            typeof t === 'string' && falas.has(t) ? [i] : [],
          )
          if (!narracao || !Number.isSafeInteger(id) || !partes.length) {
            channel.port1.postMessage({ type: 'voice', id, done: true })
            return
          }
          active.current = { id, port: channel.port1, partes }
          setRequest(id)
          latest.current.falar(partes.map((i) => String(textos[i])))
          return
        }
        const mostra = nivel === 'arquiteto-avancado'
        if (cidade && data.type === 'fonte') {
          window.open('https://data.seattle.gov/d/65db-xm6k', '_blank', 'noopener,noreferrer')
          return
        }
        if (cidade && data.type === 'csv') {
          const link = document.createElement('a')
          link.download = 'Fremont.csv'
          link.href = '/computacao-visionario/intermediario/Fremont.csv'
          link.click()
          return
        }
        if (mostra && data.type === 'fonte') {
          window.open('https://sidra.ibge.gov.br/tabela/9587', '_blank', 'noopener,noreferrer')
          return
        }
        if (
          arquivo &&
          (data.type === 'observacoes' ||
            (mostra && data.type === 'proposta') ||
            ((inventor || arquiteto || visionario || nivel.startsWith('realizador-')) &&
              data.type === 'diario')) &&
          typeof data.text === 'string' &&
          data.text.length <=
            (data.type === 'diario' ? (mostra || visionario ? 160000 : 85000) : 12000)
        ) {
          const link = document.createElement('a')
          const url = URL.createObjectURL(
            new Blob([data.text], { type: 'text/plain;charset=utf-8' }),
          )
          link.href = url
          link.download =
            data.type === 'proposta'
              ? 'Proposta-de-acesso.txt'
              : data.type === 'diario'
                ? `${arquivo}-Diario.txt`
                : `Observacoes-${arquivo}.txt`
          link.click()
          setTimeout(() => URL.revokeObjectURL(url), 30000)
          return
        }
        if (horta && data.type === 'reference') {
          const sources = [
            'https://abree.org.br/pontos-de-recebimento',
            'https://greeneletron.org.br/onde-descartar/',
            'https://sinir.gov.br/perfis/logistica-reversa/logistica-reversa/eletroeletronicos-e-seus-componentes/',
          ]
          const href = Number.isInteger(data.index) && sources[data.index]
          if (href) window.open(href, '_blank', 'noopener,noreferrer')
          return
        }
        if (horta && data.type === 'boletim') {
          try {
            const { baixarBoletim } = await import('./boletim')
            await baixarBoletim(
              data,
              signal,
              !narracao ? 'desativada' : fallback ? 'com-fallback' : 'zappy',
            )
          } catch {
            if (!signal.aborted) channel.port1.postMessage({ type: 'boletimErro' })
          }
          return
        }
        if (material && data.type === 'material') {
          const file = material(data)
          if (!file) return
          const link = document.createElement('a')
          const url = URL.createObjectURL(file)
          link.href = url
          link.download = file.name
          link.click()
          setTimeout(() => URL.revokeObjectURL(url), 30000)
          return
        }
        if (data.type === 'pacote' && pacote) {
          // O arquivo contém apenas os três documentos da atividade, sem conteúdo enviado pelo iframe.
          const link = document.createElement('a')
          const url = URL.createObjectURL(pacote)
          link.href = url
          link.download = 'missao.zip'
          link.click()
          setTimeout(() => URL.revokeObjectURL(url), 30000)
          return
        }
        const cartaz = sustentavel && data.type === 'cartaz'
        if (cartaz || ((feira || rali || visionario) && data.type === 'manual')) {
          const file = cartaz ? data.svg : data.png
          // A moldura envia o arquivo gerado no dispositivo. O host define o tipo aceito e o nome.
          if (
            !(file instanceof Blob) ||
            file.type !== (cartaz ? 'image/svg+xml' : 'image/png') ||
            file.size > 4 * 1024 * 1024
          )
            return
          const link = document.createElement('a')
          const url = URL.createObjectURL(file)
          link.href = url
          link.download = sustentavel
            ? cartaz
              ? 'Cartaz-da-mostra.svg'
              : 'Cartaz-da-mostra.png'
            : cidade
              ? 'Ponte-Fremont.png'
              : visionario
                ? 'Fila-do-festival.png'
                : rali
                  ? 'Rali-Lunar-Chegada.png'
                  : nivel === 'construtor-avancado'
                    ? data.game === 0
                      ? 'Meu-piso.png'
                      : data.game === 6
                        ? 'Tirinha-da-Helena.png'
                        : 'Guia-do-visitante.png'
                    : nivel === 'construtor-intermediario'
                      ? 'Creditos-do-mural.png'
                      : 'Manual-da-feira.png'
          link.click()
          setTimeout(() => URL.revokeObjectURL(url), 30000)
          return
        }
        if (data.type === 'storyFile' && nivel === 'explorador-avancado') {
          // A moldura não pode baixar arquivos nem fornecer uma URL.
          const { fruit, format, text } = data
          if (!['apple', 'banana', 'grape'].includes(fruit)) return
          const link = document.createElement('a')
          if (format === 'text' && falas.has(text)) {
            link.href = 'data:text/plain;charset=utf-8,' + encodeURIComponent(text)
            link.download = 'Historia-do-tucano.txt'
          } else if (format === 'picture' || format === 'sound') {
            const ext = format === 'picture' ? 'png' : 'mp3'
            link.href = '/computacao-explorador/avancado/' + fruit + '.' + ext
            link.download = 'Historia-do-tucano.' + ext
          } else return
          link.click()
          return
        }
        if (
          data.type === 'bncc' &&
          (visionario ||
            arquiteto ||
            inventor ||
            feira ||
            nivel === 'explorador-intermediario' ||
            nivel === 'explorador-avancado')
        ) {
          // A matriz só é carregada ao abrir a área do adulto.
          try {
            const response = await fetch('/computacao-explorador/bncc.html', {
              signal,
            })
            if (!response.ok || response.redirected) throw Error()
            const panel = await response.text()
            if (!signal.aborted) channel.port1.postMessage({ type: 'bncc', html: panel })
          } catch {
            if (!signal.aborted) channel.port1.postMessage({ type: 'bncc' })
          }
          return
        }
        if (data.type === 'tela' && nivel.startsWith('explorador-')) {
          setJogando(data.jogo === true)
          return
        }
        if (data.type === 'exit') {
          router.push(voltar)
          return
        }
        if (data.type === 'draft') {
          try {
            localStorage.setItem(
              key,
              JSON.stringify({
                last: data.last,
                drafts: data.drafts,
                auto: data.auto,
                slow: data.slow === true,
              }),
            )
          } catch {
            channel.port1.postMessage({ type: 'storage' })
          }
          return
        }
        if (data.type !== 'submit' || busy) return
        busy = true
        const { game, round } = data
        try {
          const saved = await session.submit(data)
          channel.port1.postMessage({
            round,
            game,
            saved,
            invalid: !saved,
            signs: session.signs,
            vila: session.vila,
            estacao: session.estacao,
            parque: session.parque,
          })
        } catch {
          if (!signal.aborted) channel.port1.postMessage({ round, game, saved: false })
        } finally {
          busy = false
        }
      }
      host.onload = () => {
        if (signal.aborted) return
        host.onload = null
        setPronto(true)
        host.contentWindow?.postMessage(
          {
            stars: session.stars,
            cartaz: session.cartaz,
            slow,
            auto,
            vila: session.vila,
            estacao: session.estacao,
            parque: session.parque,
            invite: session.invite,
            signs: session.signs,
            last,
            drafts,
            storage,
            narracao,
            jogo: jogo && items[jogo - 1] ? jogo - 1 : null,
          },
          '*',
          [channel.port2],
        )
      }
      host.srcdoc = html
    }
    void open(node).catch(() => {
      if (!signal.aborted) fail(true)
    })
    return () => {
      active.current = null
      latest.current.parar()
      controller.abort()
      setJogando(false)
      setPronto(false)
      node.onload = null
      channel.port1.close()
      channel.port2.close()
    }
  }, [items, library, subject, failure, router, voltar, narracao, fallback, nivel, jogo])
  if (failure)
    return (
      <KidsAccessUnavailable
        title={
          nivel?.startsWith('realizador-')
            ? 'Não foi possível abrir a oficina. Tente de novo.'
            : nivel === 'visionario-avancado'
              ? 'Não deu para abrir a Mostra Sustentável agora.'
              : nivel === 'visionario-intermediario'
                ? 'Não deu para abrir a Cidade em Movimento agora.'
                : nivel === 'visionario-basico'
                  ? 'Não deu para abrir o Festival em Dados agora.'
                  : nivel === 'arquiteto-avancado'
                    ? 'Não deu para abrir a Mostra em Movimento agora.'
                    : nivel === 'arquiteto-intermediario'
                      ? 'Não deu para abrir o Estúdio em Rede agora.'
                      : nivel === 'arquiteto-basico'
                        ? 'Não deu para abrir o Festival em Código agora.'
                        : nivel === 'inventor-avancado'
                          ? 'Não deu para abrir a Horta em Rede agora.'
                          : nivel === 'inventor-intermediario'
                            ? 'Não deu para abrir a Missão Órbita agora.'
                            : nivel === 'inventor-basico'
                              ? 'Não deu para abrir o Rali Lunar agora.'
                              : nivel?.startsWith('construtor-')
                                ? 'Não deu para abrir a feira agora.'
                                : nivel === 'explorador-avancado'
                                  ? 'Não deu para abrir o parque agora.'
                                  : nivel === 'explorador-intermediario'
                                    ? 'Não deu para abrir a estação agora.'
                                    : nivel === 'explorador-basico'
                                      ? 'Não deu para abrir a vila agora.'
                                      : 'Não deu para abrir as ilhas agora.'
        }
        onRetry={() => {
          fail(false)
        }}
      />
    )
  return (
    <div className="relative overflow-hidden">
      {pronto ? null : <EsperaDaFaixa ferramenta="mapa" />}
      {/* Enquanto os desenhos chegam, a tela é a espera da faixa. O quadro fica só invisível: escondido,
          ele teria largura zero e o mapa mediria errado. */}
      <iframe
        ref={frame}
        sandbox="allow-scripts"
        title={nivel ? 'Computação · ' + nomes[nivel] : 'Computação'}
        className={`w-full border-0 ${pronto ? 'block' : 'invisible absolute inset-0'} ${telaCheia ? 'h-dvh' : 'h-[calc(100dvh-9.5rem)] md:h-dvh'} ${nivel?.startsWith('realizador-') || nivel?.startsWith('visionario-') || nivel?.startsWith('arquiteto-') || nivel?.startsWith('inventor-') || nivel?.startsWith('construtor-') || nivel === 'explorador-avancado' ? 'portrait:min-h-[568px] landscape:min-h-[320px]' : ''}`}
      />
    </div>
  )
}
