'use client'

import { AGE_BAND_DEFINITIONS } from '@sistemazero/core/age-bands'
import { type CorDeFuncao, Placa, passo, Voltar } from '@sistemazero/ui/kids'
import {
  BarraDoJogo,
  LugarDoJogo,
  type LugarDoPalco,
  OndeEsta,
  PeDoJogo,
  TelaDoJogo,
} from '@sistemazero/ui/kids/jogo'
import {
  type ReactNode,
  type RefCallback,
  type RefObject,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react'
import { ZappyOuvirButton } from '../../../zappy-ouvir-button'
import type { FaixaDoSimulado } from '../estado'
import type { Simulado } from '../modelo'
import { ehDeFinancas } from '../modelo-realizador'

/**
 * A moldura da prova: a mesma dos jogos (barra, fala, palco e pé), nas seis faixas. O que muda de
 * uma faixa para a outra vem de quem chama; o que muda com a largura vem do `TamanhoDaTela`.
 */

/**
 * `grande`: o plano da prova fica ao lado e os apoios, na barra. `medio` e `celular`: os dois descem
 * para o pé.
 */
export type TamanhoDaTela = 'grande' | 'medio' | 'celular'

const COM_PLANO_AO_LADO = 1100
const CELULAR = 640

/** Cada tela e cada questão começam pelo alto, mesmo quando a anterior estava rolada. */
function useComecarPeloAlto(chave: string | number) {
  // biome-ignore lint/correctness/useExhaustiveDependencies: a chave é o que manda voltar ao alto
  useEffect(() => {
    window.scrollTo?.({ top: 0 })
  }, [chave])
}

/** A largura medida na própria tela: o menu lateral também conta. Sem medida, é o computador. */
export function useTamanhoDaTela(): readonly [
  RefCallback<HTMLElement>,
  TamanhoDaTela,
  RefObject<HTMLElement | null>,
] {
  const [largura, setLargura] = useState(0)
  const tela = useRef<HTMLElement | null>(null)
  const observador = useRef<ResizeObserver | null>(null)
  const ref = useCallback((elemento: HTMLElement | null) => {
    tela.current = elemento
    observador.current?.disconnect()
    if (!elemento) return
    const medir = () => setLargura(elemento.clientWidth)
    medir()
    if (typeof ResizeObserver === 'undefined') return
    observador.current = new ResizeObserver(medir)
    observador.current.observe(elemento)
  }, [])
  return [
    ref,
    !largura || largura > COM_PLANO_AO_LADO ? 'grande' : largura < CELULAR ? 'celular' : 'medio',
    tela,
  ]
}

const MATERIA = {
  matematica: ['Matemática', 'azul'],
  financas: ['Educação financeira', 'verde'],
  computacao: ['Computação', 'roxo'],
} as const satisfies Record<string, readonly [string, CorDeFuncao]>

const materiaDaProva = (simulado: Simulado) =>
  simulado.materia === 'computacao'
    ? 'computacao'
    : ehDeFinancas(simulado)
      ? 'financas'
      : 'matematica'

/** O lugar desenhado no palco da questão, do plano e da correção. */
export function lugarDaProva(simulado: Simulado, faixa: FaixaDoSimulado): LugarDoPalco {
  const materia = materiaDaProva(simulado)
  if (materia === 'computacao') return faixa === 'explorador' ? 'sala' : 'oficina'
  if (materia === 'financas')
    return passo<LugarDoPalco>(faixa, {
      faisca: 'feira',
      inventor: 'festival',
      arquiteto: 'sala',
      visionario: 'lab',
      realizador: 'sala',
    })
  return passo<LugarDoPalco>(faixa, { faisca: 'atelie', inventor: 'lab' })
}

/** O que o Zappy lê na tela. A chave muda com a tela: o botão começa de novo, sem voz antiga. */
export type Leitura = Readonly<{
  textos: readonly string[]
  chave: string
  /** Cada toque que PEDE a leitura (não o que para nem o que chega carregando). */
  aoOuvir?: () => void
}>

export function OuvirDaProva({ textos, chave, aoOuvir }: Leitura) {
  return (
    <span
      key={chave}
      className="contents"
      onClickCapture={(event) => {
        const botao = (event.target as Element | null)?.closest?.('button')
        if (!botao || botao.disabled) return
        if (
          botao.getAttribute('aria-busy') === 'true' ||
          botao.getAttribute('aria-label') === 'Parar'
        )
          return
        aoOuvir?.()
      }}
    >
      <ZappyOuvirButton textos={textos} compacto />
    </span>
  )
}

/** O meio da barra na questão, na pausa e na correção. No celular o trecho some. */
export function QuestaoDaVez({
  trecho,
  questao,
  total,
  tamanho,
  mais,
}: Readonly<{
  /** "Trecho 2 de 3", quando a prova tem trechos; "Correção", depois de entregue. */
  trecho?: string | null
  /** Depois da questão, no computador: "segunda volta". */
  mais?: string | null
  questao: number
  total: number
  tamanho: TamanhoDaTela
}>) {
  useComecarPeloAlto(questao)
  const texto = `Questão ${questao} de ${total}`
  return (
    <OndeEsta feito={questao} total={total} barrinha={tamanho !== 'grande'}>
      {tamanho === 'celular' ? texto : [trecho, texto, mais].filter((parte) => !!parte).join(' · ')}
    </OndeEsta>
  )
}

export function TelaDaProva({
  faixa,
  simulado,
  tela,
  tamanho,
  refDaTela,
  onSair,
  saindo = false,
  meio,
  apoios,
  leitura,
  fala,
  pe,
  janela,
  children,
}: Readonly<{
  faixa: FaixaDoSimulado
  simulado: Simulado
  /** `ficha`: a abertura antes de existir uma prova começada. */
  tela: string
  tamanho: TamanhoDaTela
  refDaTela: RefCallback<HTMLElement>
  onSair: () => void
  saindo?: boolean
  /** Onde a pessoa está: `OndeEsta` ou o nome da tela. */
  meio?: ReactNode
  /** No computador: a consulta e o tempo. */
  apoios?: ReactNode
  /** Só quando a tela não tem balão nem título com o Ouvir. */
  leitura?: Leitura | null
  /** O que acabou de acontecer ("Marcado. Você pode mudar até entregar."), para o leitor de tela. */
  fala?: string
  pe?: ReactNode
  janela?: ReactNode
  children: ReactNode
}>) {
  const [materia, cor] = MATERIA[materiaDaProva(simulado)]
  useComecarPeloAlto(tela)
  return (
    <>
      <TelaDoJogo
        ref={refDaTela}
        {...{ [`data-simulado-${faixa}`]: '' }}
        data-tela={tela}
        data-tamanho={tamanho}
        barra={
          <BarraDoJogo
            rotulo="Esta prova"
            voltar={
              <Voltar
                como="button"
                rotulo={tela === 'ficha' ? 'Voltar' : 'Sair e continuar depois'}
                disabled={saindo}
                onClick={onSair}
              />
            }
            placa={
              <Placa
                // "Simulado final de Computação", "Segunda prova de Computação": a matéria já está embaixo.
                nome={simulado.titulo.replace(/ de Computação$/, '')}
                lugar={
                  <LugarDoJogo materia={materia} faixa={AGE_BAND_DEFINITIONS[faixa].defaultName} />
                }
                cor={cor}
              />
            }
            rodadas={meio}
          >
            {apoios}
            {leitura ? <OuvirDaProva {...leitura} /> : null}
          </BarraDoJogo>
        }
        pe={pe}
      >
        {children}
        <p className="kz-so-leitor" aria-live="polite">
          {fala}
        </p>
      </TelaDoJogo>
      {janela}
    </>
  )
}

/**
 * O pé da prova: à esquerda as marcas e os apoios; à direita o que sai da questão (Pular) e a ação.
 * No celular cada botão ocupa a metade da linha, e a ação fica com a que sobra.
 */
export function PeDaProva({
  tamanho,
  saida,
  acao,
  emPilha,
  children,
}: Readonly<{
  tamanho: TamanhoDaTela
  saida?: ReactNode
  acao?: ReactNode
  emPilha?: boolean
  children?: ReactNode
}>) {
  const celular = tamanho === 'celular'
  return (
    <PeDoJogo
      emPilha={emPilha}
      acao={
        celular ? (
          acao
        ) : (
          <>
            {saida}
            {acao}
          </>
        )
      }
    >
      {children}
      {celular ? saida : null}
    </PeDoJogo>
  )
}
