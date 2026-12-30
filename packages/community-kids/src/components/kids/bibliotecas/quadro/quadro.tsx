'use client'

import {
  type ComponentProps,
  type RefObject,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'
import { cn } from '@/lib/cn'
import { BibliotecaComMapa } from '../biblioteca-com-mapa'
import type { EstrelasDaBiblioteca } from '../estrelas'
import { AberturaDoQuadro } from './abertura-do-quadro'
import { type ContaDoJogo, type JanelaDoMapa, lerRecado, type RecadoAoJogo } from './contrato'

const pronta = ({ paradas }: ContaDoJogo) => paradas.every((p) => p.estrelas === 3 && !p.falta)

/** O estado do quadro: onde a pessoa está e o que o jogo contou das paradas. */
export function useQuadro() {
  const porta = useRef<MessagePort | null>(null)
  const quadro = useRef<HTMLIFrameElement>(null)
  const [conta, setConta] = useState<ContaDoJogo | null>(null)
  const [tela, setTela] = useState<'mapa' | 'jogo' | 'janela'>('mapa')
  const [pedido, pedir] = useState<{ parada: number; falhou: boolean } | null>(null)
  const cancelado = useRef(false)
  useEffect(() => {
    if (!pedido || pedido.falhou) return
    const timer = setTimeout(() => {
      pedir((atual) => (atual === pedido ? { ...pedido, falhou: true } : atual))
    }, 15000)
    return () => clearTimeout(timer)
  }, [pedido])
  const [coberta, setCoberta] = useState<boolean | 'central'>(false)
  const [terminou, setTerminou] = useState(false)
  /** Nesta visita, um jogo do quadro já abriu: o último jogo é ele. */
  const [jogou, setJogou] = useState(false)
  const anterior = useRef<ContaDoJogo | null>(null)

  // Antes da troca de tela o quadro ainda está escondido. O teclado só chega à
  // janela do jogo depois que o React exibe o quadro e deixa o mapa inerte.
  const origem = useRef<HTMLElement | null>(null)
  const pendente = useRef<JanelaDoMapa | null>(null)
  useLayoutEffect(() => {
    if (tela === 'mapa') {
      origem.current?.focus({ preventScroll: true })
      origem.current = null
      pendente.current = null
      return
    }
    const alvo = quadro.current
    if (!alvo) return
    if (document.activeElement !== alvo) alvo.focus({ preventScroll: true })
    if (tela === 'janela' && pendente.current) {
      // showModal precisa encontrar o quadro já visível, inclusive na segunda abertura.
      porta.current?.postMessage({
        type: 'janela',
        qual: pendente.current,
        jogo: pedido ? pedido.parada - 1 : undefined,
      } satisfies RecadoAoJogo)
      pendente.current = null
    }
    if (!coberta) return
    // Ao tornar o mapa inerte, o navegador pode devolver o foco ao body no fim
    // do clique. Confira ao receber a confirmação de abertura do diálogo.
    const id = requestAnimationFrame(() => {
      if (document.activeElement === document.body) alvo.focus({ preventScroll: true })
    })
    return () => cancelAnimationFrame(id)
  }, [tela, coberta, pedido])

  /** A porta do jogo que acabou de abrir, ou `null` quando ele sai. */
  const antecipada = useRef(false)
  const ligar = useCallback((nova: MessagePort | null, inicio?: ContaDoJogo) => {
    porta.current = nova
    cancelado.current = false
    pedir(null)
    antecipada.current = !!inicio
    anterior.current = inicio ?? null
    setConta(inicio ?? null)
    setTela('mapa')
    setCoberta(false)
    setTerminou(false)
    setJogou(false)
  }, [])
  /** Devolve `true` quando o recado era do quadro. */
  const receber = useCallback((dados: unknown): boolean => {
    const recado = lerRecado(dados)
    if (!recado) return false
    // A primeira confirmação do quadro não é uma volta ao mapa. Preservar
    // a parada, o cancelamento ou a janela que já foi pedida durante a carga.
    if (recado.type === 'mapa' && antecipada.current) {
      antecipada.current = false
      anterior.current = recado
      setConta(recado)
      return true
    }
    if (recado.type === 'jogo') {
      if (cancelado.current) return true
      pedir(null)
      setJogou(true)
      setTela('jogo')
    } else if (recado.type === 'falhou') {
      pedir((atual) => atual && { ...atual, falhou: true })
    } else if (recado.type === 'janela') {
      setCoberta(recado.central ? 'central' : recado.aberta)
      if (!recado.aberta) setTela((antes) => (antes === 'janela' ? 'mapa' : antes))
    } else {
      pedir(null)
      cancelado.current = false
      setTerminou(Boolean(anterior.current && !pronta(anterior.current) && pronta(recado)))
      anterior.current = recado
      setConta(recado)
      setTela('mapa')
    }
    return true
  }, [])
  const jogar = useCallback((parada: number) => {
    cancelado.current = false
    pedir({ parada, falhou: false })
    porta.current?.postMessage({ type: 'jogar', jogo: parada - 1 } satisfies RecadoAoJogo)
  }, [])
  const voltar = useCallback(() => {
    cancelado.current = true
    pedir(null)
    porta.current?.postMessage({ type: 'voltar' } satisfies RecadoAoJogo)
  }, [])
  const abrirJanela = useCallback((qual: JanelaDoMapa) => {
    if (document.activeElement instanceof HTMLElement) origem.current = document.activeElement
    pendente.current = qual
    setTela('janela')
  }, [])
  return {
    quadro,
    conta,
    tela,
    coberta,
    terminou,
    jogou,
    ligar,
    receber,
    jogar,
    abrirJanela,
    pedido,
    voltar,
  }
}

type DoMapa = Omit<
  ComponentProps<typeof BibliotecaComMapa>,
  'jogos' | 'ultimo' | 'abrir' | 'terminou' | 'adulto' | 'caderno'
>
type Comum = ComponentProps<typeof BibliotecaComMapa>

/** Os jogos que não rodam no quadro: vêm depois dos dele, e cada um abre no endereço próprio. */
export type DepoisDoQuadro = Readonly<{
  /** `null` enquanto as estrelas não chegam. */
  estrelas: EstrelasDaBiblioteca | null
  /** O primeiro deles é o 1. */
  abrir: Comum['abrir']
}>

/**
 * O mapa da plataforma e o jogo em quadro, um de cada vez no mesmo lugar, com o menu sempre à vista.
 * O quadro nunca fica com `display: none`: sem largura, o jogo mediria errado.
 */
export function BibliotecaNoQuadro({
  estado: { quadro, conta, tela, coberta, terminou, jogou, jogar, abrirJanela, pedido, voltar },
  nome,
  diario,
  semMapa = false,
  depois,
  ...mapa
}: DoMapa & {
  estado: ReturnType<typeof useQuadro>
  nome: string
  /** O nome do caderno desta faixa, onde os jogos têm um. */
  diario?: 'Caderno' | 'Diário' | null
  /** Enquanto os níveis passam para a moldura: o que ainda não passou desenha o próprio mapa. */
  semMapa?: boolean
  depois?: DepoisDoQuadro | null
}) {
  const jogo = pedido && conta?.paradas[pedido.parada - 1]
  const noQuadro = conta?.paradas.length ?? 0
  const outros = depois?.estrelas
  const jogos = conta && (!depois || outros) ? [...conta.paradas, ...(outros?.jogos ?? [])] : null
  const ultimo =
    outros?.recente && outros.ultimo && !jogou ? noQuadro + outros.ultimo : (conta?.ultima ?? null)
  const jogando = semMapa || tela === 'jogo'
  return (
    <>
      {!semMapa && pedido && jogo ? (
        <div inert={tela === 'janela'}>
          <AberturaDoQuadro
            adulto={() => abrirJanela('adult')}
            faixa={mapa.faixa}
            materia={mapa.materia}
            nivel={mapa.nivel}
            jogo={jogo}
            falhou={pedido.falhou}
            voltar={voltar}
            tentar={() => jogar(pedido.parada)}
          />
        </div>
      ) : jogando ? null : (
        <div inert={tela === 'janela'}>
          <BibliotecaComMapa
            {...mapa}
            jogos={jogos}
            ultimo={ultimo}
            terminou={terminou && (outros?.jogos ?? []).every((j) => j.estrelas === 3)}
            abrir={(parada) =>
              depois && parada > noQuadro
                ? depois.abrir(parada - noQuadro)
                : { onClick: () => jogar(parada) }
            }
            adulto={() => abrirJanela('adult')}
            caderno={diario ? { nome: diario, abrir: () => abrirJanela('journal') } : null}
          />
        </div>
      )}
      {/* Com uma janela do jogo aberta, o menu escurece junto. */}
      {jogando && coberta ? <div aria-hidden className="kz-atras-da-janela" /> : null}
      <iframe
        ref={quadro as RefObject<HTMLIFrameElement>}
        sandbox="allow-scripts"
        title={nome}
        className={cn(
          'kz-quadro-do-jogo',
          jogando && coberta === true && 'kz-quadro-do-jogo--na-frente',
          (tela === 'janela' || coberta === 'central') && 'kz-quadro-do-jogo--por-cima',
          !jogando && tela === 'mapa' && 'kz-quadro-do-jogo--escondido',
        )}
      />
    </>
  )
}
