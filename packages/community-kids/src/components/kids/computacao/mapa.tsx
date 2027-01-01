'use client'

import { EsperaDaFaixa } from '@sistemazero/member-shell/components/estados/estados-da-faixa'
import { desde } from '@sistemazero/member-shell/components/kids'
import { useNarracaoZappy } from '@sistemazero/member-shell/components/use-narracao-zappy'
import { useFallbackNavegador } from '@sistemazero/member-shell/components/voz-zappy-plataforma'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useEdicaoDoMapa } from '@/components/kids/bibliotecas/edicao-do-mapa'
import { EstadoDoMapa } from '@/components/kids/bibliotecas/estado-do-mapa'
import type { DaBiblioteca } from '@/components/kids/bibliotecas/mapa-das-missoes'
import { BibliotecaNoQuadro, useQuadro } from '@/components/kids/bibliotecas/quadro/quadro'
import { MapaNaoAbriu } from '@/components/kids/moldura/nao-abriu'
import { faixaDeComputacao, type Item, mapaDeComputacao, type Nivel, nivelDoMapa } from './catalogo'
import { primeirasParadas, type RoteiroDoMapa } from './primeiras-paradas'
import { carregarTela, nomeDaBiblioteca } from './tela'
import { conectar } from './tentativas'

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
type DadosDoMapa = DaBiblioteca & {
  roteiro?: RoteiroDoMapa
  items: Item[]
  subject: string
  /** O mapa abre direto neste jogo (1, 2, 3…): o "Treinar" do simulado. */
  jogo?: number | null
}

/** O HTML inicial já pode carregar o módulo. O jogo e a conexão só montam
 * depois de o catálogo completo confirmar a edição. */
export function MapaComputacao(props: DadosDoMapa | { espera: true }) {
  if ('espera' in props) return <EsperaDaFaixa ferramenta="mapa" />
  return <MapaComCatalogo {...props} />
}

function MapaComCatalogo({
  roteiro,
  items,
  libraryId: library,
  subject,
  jogo = null,
  voltar,
  ...daBiblioteca
}: DadosDoMapa) {
  const nivel = mapaDeComputacao(items)
  const edicao = useEdicaoDoMapa(items)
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
  const estado = useQuadro()
  const { quadro: frame, ligar, receber } = estado
  const router = useRouter()
  const [failure, fail] = useState(false)
  const [pronto, setPronto] = useState(false)
  // biome-ignore lint/correctness/useExhaustiveDependencies: edicao contém todos os dados de items. Uma lista equivalente não reinicia o jogo nem a leitura da licença.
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
      const carregar = () =>
        Promise.all([carregarTela(signal, nivel), import('../bibliotecas/quadro/documento')])
      // Com roteiro no HTML, esperar a leitura conjunta do perfil e das paradas
      // antes de disputar a conexão com os arquivos do jogo.
      const tela = roteiro && jogo === null ? null : carregar()
      void tela?.catch(() => undefined)
      const session = await conectar(library, items, signal)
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
      const inicio = primeirasParadas(roteiro, nivel, items, session.stars, last, drafts, jogo)
      // O MessageChannel enfileira os toques até a outra ponta ser entregue
      // ao quadro. A criança pode escolher uma parada enquanto o jogo carrega.
      if (inicio) {
        ligar(channel.port1, inicio)
        // Dar à tela uma oportunidade de pintar antes da montagem do jogo.
        // A aba oculta não recebe quadros; não deixar a abertura pendurada.
        await new Promise<void>((resolve) => {
          const limite = setTimeout(resolve, 80)
          requestAnimationFrame(() => {
            clearTimeout(limite)
            resolve()
          })
        })
        if (signal.aborted) return
      }
      const [montar, { documentoDoJogo }] = await (tela ?? carregar())
      if (signal.aborted) return
      const { html, falas, pacote, material } = montar(documentoDoJogo)
      let busy = false
      channel.port1.onmessage = async ({ data }) => {
        if (!data || signal.aborted || receber(data)) return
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
                ? `${arquivo}-${faixaDeComputacao(nivel) === 'realizador' ? 'Registro' : 'Diario'}.txt`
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
        if (data.type === 'exit') {
          router.push(voltar.href)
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
        if (!inicio) ligar(channel.port1)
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
      ligar(null)
      setPronto(false)
      node.onload = null
      channel.port1.close()
      channel.port2.close()
    }
  }, [
    edicao,
    roteiro,
    library,
    subject,
    failure,
    router,
    voltar.href,
    narracao,
    fallback,
    nivel,
    jogo,
    frame,
    ligar,
    receber,
  ])
  if (!nivel) return <MapaNaoAbriu voltar={voltar.href} tentarDeNovo={() => fail(false)} />
  const nome = nomeDaBiblioteca(nivel).title
  const faixa = faixaDeComputacao(nivel)
  if (failure)
    return (
      <EstadoDoMapa
        faixa={faixa}
        nivel={nivelDoMapa(nivel)}
        titulo={nome}
        materia="computacao"
        voltar={voltar}
        falha={() => fail(false)}
      />
    )
  return (
    <BibliotecaNoQuadro
      {...daBiblioteca}
      estado={estado}
      semMapa={pronto && !estado.conta}
      nome={nome}
      libraryId={library}
      voltar={voltar}
      faixa={faixa}
      materia="computacao"
      nivel={nivelDoMapa(nivel)}
      diario={desde(faixa, 'inventor') && faixa !== 'realizador' ? 'Diário' : null}
    />
  )
}
