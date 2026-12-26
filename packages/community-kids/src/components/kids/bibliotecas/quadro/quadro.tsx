'use client'

import {
  type ComponentProps,
  type RefObject,
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'
import { cn } from '@/lib/cn'
import { BibliotecaComMapa } from '../biblioteca-com-mapa'
import { type ContaDoJogo, type JanelaDoMapa, lerRecado, type RecadoAoJogo } from './contrato'

const pronta = ({ paradas }: ContaDoJogo) => paradas.every((p) => p.estrelas === 3 && !p.falta)

/** O estado do quadro: onde a pessoa está e o que o jogo contou das paradas. */
export function useQuadro() {
  const porta = useRef<MessagePort | null>(null)
  const quadro = useRef<HTMLIFrameElement>(null)
  const [conta, setConta] = useState<ContaDoJogo | null>(null)
  const [tela, setTela] = useState<'mapa' | 'jogo' | 'janela'>('mapa')
  const [coberta, setCoberta] = useState(false)
  const [terminou, setTerminou] = useState(false)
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
      porta.current?.postMessage({ type: 'janela', qual: pendente.current } satisfies RecadoAoJogo)
      pendente.current = null
    }
    if (!coberta) return
    // Ao tornar o mapa inerte, o navegador pode devolver o foco ao body no fim
    // do clique. Confira ao receber a confirmação de abertura do diálogo.
    const id = requestAnimationFrame(() => {
      if (document.activeElement === document.body) alvo.focus({ preventScroll: true })
    })
    return () => cancelAnimationFrame(id)
  }, [tela, coberta])

  /** A porta do jogo que acabou de abrir, ou `null` quando ele sai. */
  const ligar = useCallback((nova: MessagePort | null) => {
    porta.current = nova
    anterior.current = null
    setConta(null)
    setTela('mapa')
    setCoberta(false)
    setTerminou(false)
  }, [])
  /** Devolve `true` quando o recado era do quadro. */
  const receber = useCallback((dados: unknown): boolean => {
    const recado = lerRecado(dados)
    if (!recado) return false
    if (recado.type === 'jogo') setTela('jogo')
    else if (recado.type === 'janela') {
      setCoberta(recado.aberta)
      if (!recado.aberta) setTela((antes) => (antes === 'janela' ? 'mapa' : antes))
    } else {
      setTerminou(Boolean(anterior.current && !pronta(anterior.current) && pronta(recado)))
      anterior.current = recado
      setConta(recado)
      setTela('mapa')
    }
    return true
  }, [])
  const jogar = useCallback((parada: number) => {
    setTela('jogo')
    porta.current?.postMessage({ type: 'jogar', jogo: parada - 1 } satisfies RecadoAoJogo)
  }, [])
  const abrirJanela = useCallback((qual: JanelaDoMapa) => {
    if (document.activeElement instanceof HTMLElement) origem.current = document.activeElement
    pendente.current = qual
    setTela('janela')
  }, [])
  return { quadro, conta, tela, coberta, terminou, ligar, receber, jogar, abrirJanela }
}

type DoMapa = Omit<
  ComponentProps<typeof BibliotecaComMapa>,
  'jogos' | 'ultimo' | 'abrir' | 'terminou' | 'adulto' | 'caderno'
>

/**
 * O mapa da plataforma e o jogo em quadro, um de cada vez no mesmo lugar, com o menu sempre à vista.
 * O quadro nunca fica com `display: none`: sem largura, o jogo mediria errado.
 */
export function BibliotecaNoQuadro({
  estado: { quadro, conta, tela, coberta, terminou, jogar, abrirJanela },
  nome,
  diario,
  semMapa = false,
  ...mapa
}: DoMapa & {
  estado: ReturnType<typeof useQuadro>
  nome: string
  /** O nome do caderno desta faixa, onde os jogos têm um. */
  diario?: 'Caderno' | 'Diário' | null
  /** Enquanto os níveis passam para a moldura: o que ainda não passou desenha o próprio mapa. */
  semMapa?: boolean
}) {
  const jogando = semMapa || tela === 'jogo'
  return (
    <>
      {jogando ? null : (
        <div inert={tela === 'janela'}>
          <BibliotecaComMapa
            {...mapa}
            jogos={conta?.paradas ?? null}
            ultimo={conta?.ultima ?? null}
            terminou={terminou}
            abrir={(parada) => ({ onClick: () => jogar(parada) })}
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
          jogando && coberta && 'kz-quadro-do-jogo--na-frente',
          tela === 'janela' && 'kz-quadro-do-jogo--por-cima',
          !jogando && tela === 'mapa' && 'kz-quadro-do-jogo--escondido',
        )}
      />
    </>
  )
}
