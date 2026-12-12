'use client'

/**
 * CONHEÇA A AULA (11/12/2026): a experiência guiada. Escurece a aula em volta do controle REAL
 * da vez (quatro faixas em volta de um buraco), mostra o Zappy com a fala do passo e espera a
 * criança usar o controle de verdade. O jeito muda pela faixa (`estiloConheca`):
 * - `mostra` (Faísca): o dedo do Zappy faz o gesto; tocar fora é "Quase!";
 * - `tenta` (Explorador): o botão brilha sem dedo; "Mostrar como" (ou um "Quase!") traz o dedo;
 * - `dicas` (demais e adultos): véu leve que não segura o toque, "Próxima dica" e "Pular tudo".
 *
 * ⚠️ Desenha DENTRO do que estiver por cima (tela cheia, atividade ampliada) para continuar
 * visível e clicável (`hospedeDoTour`). Não é `aria-modal`: o vídeo flutuante se esconde quando
 * vê um modal de fora, e ele é alvo de um passo.
 */
import {
  CONHECA_FIM,
  CONHECA_ROTEIROS,
  type ConhecaAlvo,
  type ConhecaEstilo,
  type ConhecaIcone,
  type ConhecaTema,
} from '@sistemazero/core/learning'
import {
  ArrowLeft,
  CircleHelp,
  type LucideIcon,
  Maximize2,
  Minimize2,
  Minus,
  Pause,
  Plus,
  RotateCcw,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react'
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  EXPANDED_ACTIVITY,
  encontrarAlvo,
  hospedeDoTour,
  observarPasso,
  passoPossivel,
  passoSemAlvo,
} from '../../lib/conheca-alvos'
import { type ConhecaBox, conhecaCardLayout } from '../../lib/conheca-layout'
import { ZappyStill } from '../lesson-ui/mascot'
import { ZappyOuvirButton } from '../zappy-ouvir-button'

const ICONES: Record<ConhecaIcone, LucideIcon> = {
  expand: Maximize2,
  shrink: Minimize2,
  volume: Volume2,
  pause: Pause,
  help: CircleHelp,
  back: ArrowLeft,
  plus: Plus,
  minus: Minus,
  sparkles: Sparkles,
}
const NOME_DO_ICONE: Record<ConhecaIcone, string> = {
  expand: 'Deixar grande',
  shrink: 'Deixar pequeno',
  volume: 'Som',
  pause: 'Pausar',
  help: 'Pedir ajuda',
  back: 'Voltar',
  plus: 'Aumentar',
  minus: 'Diminuir',
  sparkles: 'Descobrir',
}

type Caixa = ConhecaBox
type Fase = 'passo' | 'isso' | 'fim' | 'vazio'

const caixaDe = (el: Element | null): Caixa | null => {
  if (!el) return null
  const r = el.getBoundingClientRect()
  return r.width > 0 && r.height > 0 ? { x: r.left, y: r.top, w: r.width, h: r.height } : null
}
const mesmaCaixa = (a: Caixa | null, b: Caixa | null) =>
  a === b ||
  (!!a &&
    !!b &&
    Math.abs(a.x - b.x) < 0.5 &&
    Math.abs(a.y - b.y) < 0.5 &&
    Math.abs(a.w - b.w) < 0.5 &&
    Math.abs(a.h - b.h) < 0.5)

/** O próximo passo que dá para fazer agora, a partir de `de`. `-1`: acabaram. */
export function proximoPassoPossivel(
  alvos: readonly ConhecaAlvo[],
  de: number,
  possivel: (alvo: ConhecaAlvo) => boolean,
): number {
  for (let i = de; i < alvos.length; i++) {
    const alvo = alvos[i]
    if (alvo && possivel(alvo)) return i
  }
  return -1
}

export function ConhecaTour({
  tema,
  estilo,
  onConcluir,
  onFechar,
}: {
  tema: ConhecaTema
  estilo: ConhecaEstilo
  /** Chegou ao fim (o bloco grava o "feito"). Chamado uma vez. */
  onConcluir: () => void
  onFechar: () => void
}) {
  const roteiro = CONHECA_ROTEIROS[tema]
  const alvos = useMemo(() => roteiro.passos.map((p) => p.alvo), [roteiro])
  const [indice, setIndice] = useState(() =>
    proximoPassoPossivel(alvos, 0, (a) => passoPossivel(a)),
  )
  // Nenhum passo dá para fazer nesta parte (o controle não está aqui): diz isso e NÃO grava feito.
  const [fase, setFase] = useState<Fase>(indice === -1 ? 'vazio' : 'passo')
  const [quase, setQuase] = useState(false)
  const [mostrar, setMostrar] = useState(estilo === 'mostra')
  const [demo, setDemo] = useState(0)
  const [caixa, setCaixa] = useState<Caixa | null>(null)
  const [host, setHost] = useState<HTMLElement | null>(null)
  const [viewport, setViewport] = useState(() => ({
    width: typeof window === 'undefined' ? 1280 : window.innerWidth,
    height: typeof window === 'undefined' ? 800 : window.innerHeight,
  }))
  const [resposta, setResposta] = useState<number | null>(null)
  const concluiu = useRef(false)
  const [cartaoAltura, setCartaoAltura] = useState(220)
  const measureCard = useCallback((element: HTMLDivElement | null) => {
    if (!element) return
    const measure = () => {
      const height = element.scrollHeight
      setCartaoAltura((current) => (Math.abs(height - current) > 1 ? height : current))
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    return () => observer.disconnect()
  }, [])
  const passo = indice >= 0 ? roteiro.passos[indice] : undefined
  const alvoAtual: ConhecaAlvo | 'proxima' | null =
    fase === 'fim'
      ? 'proxima'
      : fase !== 'vazio' && passo && !passoSemAlvo(passo.alvo)
        ? passo.alvo
        : null
  const bloqueia = estilo !== 'dicas'

  const avancar = useCallback(() => {
    setQuase(false)
    setMostrar(estilo === 'mostra')
    const proximo = proximoPassoPossivel(alvos, indice + 1, (a) => passoPossivel(a))
    if (proximo === -1) setFase('fim')
    else {
      setIndice(proximo)
      setFase('passo')
    }
  }, [alvos, indice, estilo])
  // A pausa do "Isso!" não recomeça a cada desenho (o alvo se mexendo ao abrir um painel).
  const avancarAgora = useRef(avancar)
  avancarAgora.current = avancar

  // O fim grava o "feito" uma vez só.
  useEffect(() => {
    if (fase !== 'fim' || concluiu.current) return
    concluiu.current = true
    onConcluir()
  }, [fase, onConcluir])

  // Espera o gesto da criança no controle de verdade.
  useEffect(() => {
    if (fase !== 'passo' || !passo) return
    return observarPasso(passo.alvo, () => {
      setFase('isso')
      setQuase(false)
    })
  }, [fase, passo])
  useEffect(() => {
    if (fase !== 'isso') return
    const id = window.setTimeout(() => avancarAgora.current(), 900)
    return () => window.clearTimeout(id)
  }, [fase])

  // Mede o controle e o lugar de desenhar a cada quadro (o player muda de layout ao ampliar).
  useLayoutEffect(() => {
    let quadro = 0
    let el: HTMLElement | null = null
    let ultimaBusca = 0
    const medir = (agora: number) => {
      const proximoHost = hospedeDoTour()
      setHost((atual) => (atual === proximoHost ? atual : proximoHost))
      // Procurar o controle varre os botões da página: no máximo a cada 250 ms, ou quando ele sai.
      if (alvoAtual && (!el?.isConnected || agora - ultimaBusca > 250)) {
        el = encontrarAlvo(alvoAtual)
        ultimaBusca = agora
      }
      const nova = caixaDe(alvoAtual ? el : null)
      setCaixa((atual) => (mesmaCaixa(atual, nova) ? atual : nova))
      quadro = window.requestAnimationFrame(medir)
    }
    const resize = () => {
      setViewport((current) =>
        current.width === window.innerWidth && current.height === window.innerHeight
          ? current
          : { width: window.innerWidth, height: window.innerHeight },
      )
      // O alvo acompanha o mesmo resize da janela, antes de um desenho com a posição antiga.
      window.cancelAnimationFrame(quadro)
      el = null
      medir(performance.now())
    }
    medir(performance.now())
    window.addEventListener('resize', resize)
    return () => {
      window.cancelAnimationFrame(quadro)
      window.removeEventListener('resize', resize)
    }
  }, [alvoAtual])

  // O foco vai para o controle que brilha (teclado e leitor de tela chegam direto nele).
  useEffect(() => {
    if (!alvoAtual) return
    const el = encontrarAlvo(alvoAtual)
    if (!el) return
    el.scrollIntoView?.({ block: 'nearest', inline: 'nearest' })
    if (el.matches('button, a[href], [tabindex], [role="separator"]'))
      el.focus({ preventScroll: true })
  }, [alvoAtual])

  // No fim, tocar no Próxima parte de verdade fecha a experiência (a aula segue sozinha).
  useEffect(() => {
    if (fase !== 'fim') return
    const aoTocar = (event: Event) => {
      const el = event.target instanceof Element ? event.target : null
      const proxima = encontrarAlvo('proxima')
      if (el && proxima?.contains(el)) onFechar()
    }
    document.addEventListener('click', aoTocar, true)
    return () => document.removeEventListener('click', aoTocar, true)
  }, [fase, onFechar])

  useEffect(() => {
    const aoTeclar = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      // Com algo ampliado, o Esc é a resposta do passo (sair da tela cheia, reduzir o editor,
      // voltar da experiência): não fecha o passeio.
      if (
        document.fullscreenElement ||
        document.querySelector(EXPANDED_ACTIVITY) ||
        document.querySelector('[data-sz-expanded-exit="editor"]')
      )
        return
      onFechar()
    }
    document.addEventListener('keydown', aoTeclar)
    return () => document.removeEventListener('keydown', aoTeclar)
  }, [onFechar])

  if (!host) return null
  const folga = 12
  const buraco = caixa
    ? {
        x: caixa.x - folga,
        y: caixa.y - folga,
        w: caixa.w + folga * 2,
        h: caixa.h + folga * 2,
      }
    : null

  const cardStyle = conhecaCardLayout(viewport, buraco, cartaoAltura)

  const fechaOuQuase = () => {
    if (fase === 'fim' || fase === 'vazio') return onFechar()
    if (!bloqueia) return
    setQuase(true)
    setMostrar(true)
    setDemo((d) => d + 1)
  }
  const faixas = buraco
    ? [
        { left: 0, top: 0, width: '100%', height: Math.max(0, buraco.y) },
        { left: 0, top: buraco.y + buraco.h, width: '100%', bottom: 0 },
        { left: 0, top: buraco.y, width: Math.max(0, buraco.x), height: buraco.h },
        { left: buraco.x + buraco.w, top: buraco.y, right: 0, height: buraco.h },
      ]
    : []

  const total = roteiro.passos.length
  const fala =
    fase === 'vazio'
      ? 'Nesta parte da aula não tem o que este passeio mostra.'
      : fase === 'fim'
        ? CONHECA_FIM[estilo]
        : fase === 'isso'
          ? 'Isso!'
          : quase
            ? 'Quase! Toque no botão que brilha.'
            : (passo?.fala[estilo] ?? '')
  const pose =
    fase === 'vazio'
      ? 'thinking'
      : fase === 'passo'
        ? quase
          ? 'thinking'
          : 'speaking'
        : 'celebrating'

  return createPortal(
    <div
      className={`sz-conheca sz-conheca--${estilo}`}
      data-sz-conheca=""
      data-fase={fase}
      data-alvo={fase === 'fim' ? 'proxima' : fase === 'vazio' ? '' : (passo?.alvo ?? '')}
      role="region"
      aria-label={roteiro.titulo}
    >
      {buraco &&
        faixas.map((estiloFaixa, i) => (
          <div
            // biome-ignore lint/suspicious/noArrayIndexKey: as quatro faixas têm posição fixa
            key={i}
            className="sz-conheca-veu"
            data-bloqueia={bloqueia || fase === 'fim' ? '' : undefined}
            style={estiloFaixa}
            onClick={fechaOuQuase}
            aria-hidden="true"
          />
        ))}
      {buraco && (
        <span
          className="sz-conheca-anel"
          aria-hidden="true"
          style={{ left: buraco.x, top: buraco.y, width: buraco.w, height: buraco.h }}
        />
      )}
      {buraco && mostrar && fase === 'passo' && (
        <span
          key={demo}
          className="sz-conheca-dedo"
          aria-hidden="true"
          style={{ left: buraco.x + buraco.w / 2, top: buraco.y + buraco.h / 2 }}
        >
          <svg viewBox="0 0 24 24" width="72" height="72" aria-hidden="true">
            <path d="M10 3.5a2 2 0 0 1 4 0V11l3.6.7a3 3 0 0 1 2.4 3.3l-.6 4.3A4 4 0 0 1 15.4 23h-4.1a4 4 0 0 1-3.2-1.6L4.3 16.3a2 2 0 0 1 3-2.6L10 16.2z" />
          </svg>
        </span>
      )}
      <div className="sz-conheca-cartao" style={cardStyle}>
        <div ref={measureCard} className="sz-conheca-cartao-conteudo">
          <div className="sz-conheca-cartao-topo">
            <ZappyStill expression={pose} className="sz-conheca-zappy" />
            <div className="sz-conheca-cartao-texto">
              {fase === 'fim' ? (
                <p className="sz-conheca-adesivo">
                  <Sparkles aria-hidden="true" className="size-5" /> {roteiro.adesivo}!
                </p>
              ) : estilo === 'mostra' || fase === 'vazio' ? null : (
                <p className="sz-conheca-passo">
                  {estilo === 'dicas' ? 'Dica' : 'Passo'} {Math.max(1, indice + 1)} de {total}
                </p>
              )}
              <p className="sz-conheca-fala" aria-live="polite">
                {fala}
              </p>
            </div>
            <ZappyOuvirButton textos={[fala]} rotulo="Ouvir o Zappy" />
          </div>

          {fase === 'fim' && estilo === 'tenta' && (
            <fieldset className="sz-conheca-pergunta">
              <legend>{roteiro.pergunta.texto}</legend>
              <div className="sz-conheca-opcoes">
                {roteiro.pergunta.opcoes.map((opcao, i) => {
                  const Icone = ICONES[opcao.icone]
                  const escolhida = resposta === i
                  return (
                    <button
                      // biome-ignore lint/suspicious/noArrayIndexKey: as opções do roteiro são fixas
                      key={i}
                      type="button"
                      className="sz-conheca-opcao"
                      aria-pressed={escolhida}
                      data-certa={resposta !== null && opcao.certa ? '' : undefined}
                      onClick={() => setResposta(i)}
                    >
                      <Icone aria-hidden="true" className="size-7" />
                      <span className="sr-only">{NOME_DO_ICONE[opcao.icone]}</span>
                    </button>
                  )
                })}
              </div>
              {resposta !== null && (
                <p className="sz-conheca-resposta" role="status">
                  {roteiro.pergunta.opcoes[resposta]?.certa
                    ? 'Isso!'
                    : 'Quase! É o botão marcado em verde.'}
                </p>
              )}
            </fieldset>
          )}

          <div className="sz-conheca-acoes">
            {estilo === 'mostra' && fase === 'passo' && (
              <span
                className="sz-conheca-bolinhas"
                role="img"
                aria-label={`Passo ${indice + 1} de ${total}`}
              >
                {roteiro.passos.map((p, i) => (
                  <i key={p.alvo} data-on={i <= indice ? '' : undefined} />
                ))}
              </span>
            )}
            <span className="sz-conheca-espaco" />
            {fase === 'passo' && estilo !== 'dicas' && buraco && (
              <button
                type="button"
                className="sz-conheca-botao"
                onClick={() => {
                  setMostrar(true)
                  setDemo((d) => d + 1)
                }}
              >
                <RotateCcw aria-hidden="true" className="size-4" />
                {estilo === 'mostra' ? 'Mostrar de novo' : 'Mostrar como'}
              </button>
            )}
            {fase === 'passo' && estilo === 'dicas' && (
              <button type="button" className="sz-conheca-botao" onClick={avancar}>
                Próxima dica
              </button>
            )}
            {fase === 'passo' && (
              <button
                type="button"
                className="sz-conheca-link"
                onClick={estilo === 'dicas' ? onFechar : avancar}
              >
                {estilo === 'mostra'
                  ? 'Pular (adulto)'
                  : estilo === 'tenta'
                    ? 'Já sei, pular'
                    : 'Pular tudo'}
              </button>
            )}
            {(fase === 'fim' || fase === 'vazio') && (
              <button type="button" className="sz-conheca-botao" onClick={onFechar}>
                <X aria-hidden="true" className="size-4" /> Fechar
              </button>
            )}
          </div>
        </div>
      </div>
    </div>,
    host,
  )
}
