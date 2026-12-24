'use client'

import { Button, buttonVariants } from '@sistemazero/ui/button'
import { ArrowLeft, RefreshCw, X } from 'lucide-react'
import Link from 'next/link'
import { type ReactNode, useEffect, useState } from 'react'
import { cn } from '../../lib/cn'
import { useMenosMovimento } from '../../lib/use-menos-movimento'

/**
 * As peças sóbrias das esperas (proposta do Explorador, 24/12/2026): o cartão baixo com a linha das
 * partes que acende (do Arquiteto em diante no Kids, o Família e a Escola) e os três pontinhos. As
 * cenas com o Zappy das faixas menores moram no Kids (`components/kids/faixa/cenas-de-espera.tsx`).
 *
 * ⚠️ A animação é SMIL dentro do SVG: um relógio só para tudo o que se mexe na mesma cena e nenhuma
 * regra de CSS para cada app importar. Com "menos movimento", o SVG sai sem animação nenhuma.
 */

/** Uma volta da linha e das cenas, em segundos. */
export const VOLTA_DA_ESPERA = 4.2
/** Depois de quanto tempo a espera diz que está demorando. A leitura continua por trás. */
export const ESPERA_DEMORANDO_MS = 8000

/** `true` depois de 8 s de espera. */
export function useDemorando(): boolean {
  const [demorando, setDemorando] = useState(false)
  useEffect(() => {
    const relogio = window.setTimeout(() => setDemorando(true), ESPERA_DEMORANDO_MS)
    return () => window.clearTimeout(relogio)
  }, [])
  return demorando
}

/** A espera só aparece depois de 0,4 s: a que termina logo não pisca. */
export const APARECE_DEPOIS =
  'opacity-100 transition-opacity delay-[400ms] duration-200 starting:opacity-0'

/** Os três pontinhos que pulam, na cor do texto (ou na de quem usa, por `className`). */
export function Pontinhos({ className }: { className?: string }) {
  const parado = useMenosMovimento()
  return (
    <svg viewBox="0 0 48 24" aria-hidden className={cn('h-6 w-12 shrink-0', className)}>
      {[0, 1, 2].map((i) => (
        <circle key={i} cx={8 + i * 16} cy={16} r={5.5} fill="currentColor">
          {parado ? null : (
            <>
              <animate
                attributeName="cy"
                values="16;8;16;16"
                keyTimes="0;0.3;0.6;1"
                dur="1.2s"
                begin={`${i * 0.18}s`}
                repeatCount="indefinite"
              />
              <animate
                attributeName="opacity"
                values="0.35;1;0.35;0.35"
                keyTimes="0;0.3;0.6;1"
                dur="1.2s"
                begin={`${i * 0.18}s`}
                repeatCount="indefinite"
              />
            </>
          )}
        </circle>
      ))}
    </svg>
  )
}

/** A linha das partes: os pontos acendem um por um, sem dizer em qual a pessoa está. */
export function LinhaDasPartes({ partes = 7, className }: { partes?: number; className?: string }) {
  const parado = useMenosMovimento()
  const largura = 696
  const passo = (largura - 28) / (partes - 1)
  const d = `M14 14H${largura - 14}`
  return (
    <svg
      viewBox={`0 0 ${largura} 28`}
      aria-hidden
      className={cn('block w-full text-primary', className)}
    >
      <path d={d} stroke="currentColor" strokeOpacity="0.2" strokeWidth="4" fill="none" />
      <path
        d={d}
        pathLength={1}
        stroke="currentColor"
        strokeWidth="4"
        fill="none"
        strokeDasharray="1"
        strokeDashoffset={parado ? 0.5 : 1}
      >
        {parado ? null : (
          <animate
            attributeName="stroke-dashoffset"
            values="1;0;0"
            keyTimes="0;0.85;1"
            calcMode="spline"
            keySplines="0.45 0.1 0.55 0.9;0 0 1 1"
            dur={`${VOLTA_DA_ESPERA}s`}
            repeatCount="indefinite"
          />
        )}
      </path>
      {Array.from({ length: partes }, (_, i) => {
        const cx = 14 + passo * i
        return (
          // biome-ignore lint/suspicious/noArrayIndexKey: os pontos da linha não mudam de ordem.
          <g key={i}>
            <circle cx={cx} cy={14} r={12} fill="#fff" />
            <circle
              cx={cx}
              cy={14}
              r={12}
              fill="none"
              stroke="currentColor"
              strokeOpacity="0.35"
              strokeWidth="4"
            />
            <circle
              cx={cx}
              cy={14}
              r={14}
              fill="currentColor"
              opacity={parado && i / (partes - 1) <= 0.5 ? 1 : 0}
            >
              {parado ? null : (
                <animate
                  attributeName="opacity"
                  values="0;1;1;0"
                  keyTimes="0;0.12;0.78;1"
                  dur={`${VOLTA_DA_ESPERA}s`}
                  begin={`${((i / (partes - 1)) * VOLTA_DA_ESPERA * 0.73).toFixed(2)}s`}
                  repeatCount="indefinite"
                />
              )}
            </circle>
          </g>
        )
      })}
    </svg>
  )
}

/** O cartão baixo: a figura (ou a capa), a frase, o detalhe, a linha e as ações. */
export function CartaoDeEspera({
  titulo,
  detalhe,
  figura,
  partes = 7,
  semLinha = false,
  acoes,
  falhou = false,
  className,
}: {
  titulo: string
  detalhe?: string | null
  figura?: ReactNode
  partes?: number
  semLinha?: boolean
  acoes?: ReactNode
  falhou?: boolean
  className?: string
}) {
  return (
    <section
      role={falhou ? 'alert' : 'status'}
      aria-busy={falhou ? undefined : true}
      data-espera={falhou ? 'falhou' : 'cartao'}
      className={cn(
        'mx-auto flex w-full max-w-[47.5rem] flex-col gap-6 rounded-3xl border border-border bg-card p-6 text-card-foreground sm:p-8',
        !falhou && APARECE_DEPOIS,
        className,
      )}
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-6">
        {figura}
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <h2 className="m-0 font-black text-2xl leading-tight sm:text-[1.75rem]">{titulo}</h2>
          {detalhe ? <p className="m-0 text-lg text-muted-foreground">{detalhe}</p> : null}
        </div>
      </div>
      {semLinha ? null : <LinhaDasPartes partes={partes} />}
      {acoes ? <div className="flex flex-wrap gap-3">{acoes}</div> : null}
    </section>
  )
}

/** A espera de um pedaço da tela em qualquer app: a frase e os pontinhos. */
export function EsperaSimples({ frase, className }: { frase: string; className?: string }) {
  return (
    <div
      role="status"
      aria-busy="true"
      data-espera="simples"
      className={cn(
        'flex h-full min-h-24 w-full items-center justify-center gap-3 p-6 text-center font-bold',
        className,
      )}
    >
      <span>{frase}</span>
      <Pontinhos className="text-primary" />
    </div>
  )
}

/** A tela da retomada: "Sair da aula" e o nome da aula em cima, e a peça no meio. */
export function PaginaDaRetomada({
  aula,
  voltar,
  children,
}: {
  aula: string
  /** O endereço do curso. Sem ele, só o nome. */
  voltar?: string
  children: ReactNode
}) {
  return (
    <div className="flex min-h-[calc(100dvh-9rem)] w-full flex-col gap-6 px-4 py-4">
      <div className="mx-auto flex w-full max-w-[58.75rem] items-center gap-3">
        {voltar ? (
          <Link
            href={voltar}
            prefetch={false}
            aria-label="Sair da aula"
            className="grid size-12 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-muted"
          >
            <X className="size-7" strokeWidth={3} aria-hidden />
          </Link>
        ) : null}
        <p className="m-0 min-w-0 truncate font-black text-lg">{aula}</p>
      </div>
      <div className="grid flex-1 place-items-center">{children}</div>
    </div>
  )
}

export type RetomarAulaProps = Readonly<{
  estado: 'lendo' | 'falhou'
  aula: string
  /** Quantas partes a aula tem. O desenho não diz em qual a pessoa parou. */
  partes: number
  voltar?: string
  /** A capa da aula ou do curso, quando a tela de quem usa a tem. */
  capa?: string | null
  tentarDeNovo: () => void
}>

const RETOMAR = {
  titulo: 'Retomando sua aula de onde você parou',
  detalhe: 'Seu progresso está guardado na sua conta.',
} as const

/** A retomada sóbria: o Família, a Escola e, no Kids, do Arquiteto em diante. */
export function RetomarAulaSobria({
  estado,
  aula,
  partes,
  voltar,
  capa,
  tentarDeNovo,
  titulo = RETOMAR.titulo,
  figura,
  className,
}: RetomarAulaProps & { titulo?: string; figura?: ReactNode; className?: string }) {
  const demorando = useDemorando() && estado === 'lendo'
  const falhou = estado === 'falhou'
  const acoes =
    demorando || falhou ? (
      <>
        <Button type="button" className="min-h-11 px-4 text-base" onClick={tentarDeNovo}>
          <RefreshCw className="size-4" aria-hidden />
          Tentar de novo
        </Button>
        {voltar ? (
          <Link
            href={voltar}
            prefetch={false}
            className={buttonVariants({ variant: 'outline', className: 'min-h-11 px-4 text-base' })}
          >
            <ArrowLeft className="size-4" aria-hidden />
            Voltar para o curso
          </Link>
        ) : null}
      </>
    ) : null
  return (
    <PaginaDaRetomada aula={aula} voltar={voltar}>
      <CartaoDeEspera
        titulo={
          falhou
            ? 'Não deu para carregar seu progresso'
            : demorando
              ? 'Está demorando mais que o normal'
              : titulo
        }
        detalhe={
          falhou
            ? 'Ele continua guardado. Tente de novo para abrir a aula de onde você parou.'
            : demorando
              ? 'Pode ser a sua internet. Seu progresso continua guardado.'
              : RETOMAR.detalhe
        }
        figura={
          capa ? (
            <img
              src={capa}
              alt=""
              className="h-32 w-full shrink-0 rounded-2xl object-cover sm:w-48"
            />
          ) : (
            figura
          )
        }
        partes={Math.min(8, Math.max(4, partes))}
        semLinha={falhou}
        falhou={falhou}
        acoes={acoes}
        className={className}
      />
    </PaginaDaRetomada>
  )
}
