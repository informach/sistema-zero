'use client'

import { Cabecalho, Voltar } from '@sistemazero/member-shell/components/kids'
import type { ZappyGreeting } from '@sistemazero/member-shell/lib/zappy-greeting'
import Link from 'next/link'
import { type ReactNode, useEffect, useRef } from 'react'
import { ApoiosDaPagina } from './apoios-da-pagina'

/** Para onde o Voltar leva: um endereço ou, numa tela aberta na mesma página, o que ele faz. */
export type Volta = { label: string } & (
  | { href: string; onClick?: never }
  | { onClick: () => void; href?: never }
)

/**
 * O alto de toda página do Kids, o mesmo nas sete faixas: Voltar, título, Ouvir, a ação da página e
 * Apoios. A frase aparece do Construtor em diante; antes dele, quem a diz é o Ouvir.
 */
export function AltoDaPagina({
  titulo,
  tituloDeCurso,
  frase,
  fala,
  saudacao,
  voltar,
  numeros,
  semApoios = false,
  levaOFoco = false,
  ladoDesce,
  children,
}: {
  /** `null` quando o título mora no destaque da página (a trilha) ou ainda não se sabe. */
  titulo: string | null
  tituloDeCurso?: 'medio' | 'longo'
  frase?: ReactNode
  /** O que o Ouvir lê. Só frase da plataforma, nunca o que uma criança escreveu. */
  fala: readonly string[] | null
  saudacao?: ZappyGreeting | null
  voltar?: Volta | null
  numeros?: ReactNode
  semApoios?: boolean
  /** Uma tela aberta dentro da mesma página: o foco vai para o título, e a página volta ao alto. */
  levaOFoco?: boolean
  /** A ação da página. */
  children?: ReactNode
  /** O nome da ação é comprido: no tablet ela fica embaixo do título. */
  ladoDesce?: boolean
}) {
  const tituloRef = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    if (!levaOFoco) return
    tituloRef.current?.focus({ preventScroll: true })
    window.scrollTo?.({ top: 0 })
  }, [levaOFoco])

  const volta = !voltar ? null : voltar.href === undefined ? (
    <Voltar como="button" onClick={voltar.onClick} rotulo={voltar.label} />
  ) : (
    <Voltar como={Link} href={voltar.href} rotulo={voltar.label} prefetch={false} />
  )
  return (
    <Cabecalho
      className={
        saudacao !== undefined
          ? 'kz-cabecalho--saudacao'
          : tituloDeCurso && `kz-curso--${tituloDeCurso}`
      }
      titulo={titulo}
      frase={frase}
      ouvir={fala}
      saudacao={saudacao}
      voltar={volta}
      numeros={numeros}
      apoios={semApoios ? null : <ApoiosDaPagina />}
      tituloRef={levaOFoco ? tituloRef : undefined}
      ladoDesce={ladoDesce}
    >
      {children}
    </Cabecalho>
  )
}
