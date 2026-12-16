'use client'

import type { SeloDeSalvarDaFaixaProps } from '@sistemazero/member-shell/components/estados/estados-da-faixa'
import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import { CloudCheck, CloudUpload, Tablet } from 'lucide-react'
import { type CSSProperties, type ReactNode, useEffect, useState } from 'react'
import { KidsMascot } from '../mascot'
import { ChameUmAdulto } from './chame-um-adulto'
import { TentarDeNovo } from './faisca-estados'
import { corDa } from './faisca-parts'

/**
 * O selo de salvar do bloco da aula na Faísca (canvas "Estados da Faísca, parte 2", 16/12/2026).
 * No lugar do "Salvando na sua conta…" em 12 px cinza: uma ou duas palavras e uma nuvem de 32 px,
 * que muda de FORMA junto com a cor (a seta sobe, o certinho, o tablet). Só os dois problemas falam
 * com ela, num cartão com o Zappy pensando, o Ouvir e um botão grande; "Guardando" e "Guardado"
 * não são anunciados (a cada gravação seria ruído).
 */
export const SELO_GUARDANDO = 'Guardando'
export const SELO_GUARDADO = 'Guardado'
export const SELO_AQUI = 'Guardado aqui'
export const SELO_NAO_GUARDOU = 'Não guardou agora'
export const SELO_ATUALIZAR = 'Esta tela precisa atualizar'
export const SELO_NADA_SE_PERDE = 'Nada se perde.'
/** "Guardando" só aparece se a gravação passar disto: a maioria termina antes. */
export const SELO_GUARDANDO_DEPOIS_MS = 1000

const NA_TELA: Readonly<Record<NonNullable<SeloDeSalvarDaFaixaProps['ferramenta']>, string>> = {
  pinta: 'O desenho está aqui na tela.',
  studio: 'O jogo está aqui na tela.',
  molda: 'O modelo está aqui na tela.',
  pensa: 'O plano está aqui na tela.',
}

export function fraseNaTela(ferramenta: SeloDeSalvarDaFaixaProps['ferramenta']): string {
  return ferramenta ? NA_TELA[ferramenta] : 'O trabalho está aqui na tela.'
}

const TONS = {
  guardando: { fundo: '#eaf1ff', borda: '#b8ccff', tinta: '#1343b8' },
  guardado: { fundo: '#e7f7ee', borda: '#a9dcbf', tinta: '#0b6b3a' },
  aqui: { fundo: '#f1f3f7', borda: '#c9d1de', tinta: '#2c3752' },
} as const

function Pilula({
  tom,
  icone,
  children,
}: {
  tom: keyof typeof TONS
  icone: ReactNode
  children: ReactNode
}) {
  const cor = TONS[tom]
  return (
    <span
      data-faisca-selo={tom}
      className="inline-flex min-h-12 items-center gap-2 whitespace-nowrap rounded-full px-4 font-black text-xl"
      style={{ background: cor.fundo, color: cor.tinta, boxShadow: `0 0 0 2px ${cor.borda}` }}
    >
      {icone}
      {children}
    </span>
  )
}

/** O cartão dos dois problemas: o Zappy pensando, a frase com o Ouvir e os botões. */
function CartaoDoSelo({
  titulo,
  detalhe,
  children,
  estado,
}: {
  titulo: string
  detalhe: string
  children: ReactNode
  estado: 'nao-guardou' | 'atualizar'
}) {
  return (
    <span
      role="alert"
      data-faisca-selo={estado}
      className="flex max-w-[44rem] flex-wrap items-center gap-4 rounded-3xl border-2 border-[#f3c98b] bg-[#fff4e5] p-4"
    >
      <KidsMascot expression="thinking" className="size-20 shrink-0" />
      <span className="flex min-w-0 flex-1 basis-56 flex-col gap-1">
        <span className="flex flex-wrap items-center gap-3">
          <span className="sz-display text-(--sz-ink) text-2xl leading-tight md:text-3xl">
            {titulo}
          </span>
          <ZappyOuvirButton textos={[titulo, detalhe]} compacto className="fx-ouvir shrink-0" />
        </span>
        <span className="font-extrabold text-(--sz-ink-muted) text-xl">{detalhe}</span>
      </span>
      <span className="flex flex-wrap items-center gap-3">{children}</span>
    </span>
  )
}

function useDepoisDe(ligado: boolean, ms: number): boolean {
  const [passou, setPassou] = useState(false)
  useEffect(() => {
    if (!ligado) {
      setPassou(false)
      return
    }
    const relogio = window.setTimeout(() => setPassou(true), ms)
    return () => window.clearTimeout(relogio)
  }, [ligado, ms])
  return passou
}

export function FaiscaSelo({
  estado,
  ferramenta,
  tentarDeNovo,
  atualizar,
}: SeloDeSalvarDaFaixaProps) {
  const [ocupado, setOcupado] = useState(false)
  const mostrarGuardando = useDepoisDe(estado === 'guardando', SELO_GUARDANDO_DEPOIS_MS)
  const rodar = (acao: (() => Promise<void> | void) | undefined) => async () => {
    if (!acao || ocupado) return
    setOcupado(true)
    try {
      await acao()
    } finally {
      setOcupado(false)
    }
  }

  if (estado === 'guardando')
    return mostrarGuardando ? (
      <Pilula
        tom="guardando"
        icone={<CloudUpload className="size-8" strokeWidth={2.5} aria-hidden />}
      >
        {SELO_GUARDANDO}
      </Pilula>
    ) : null
  if (estado === 'guardado')
    return (
      <Pilula
        tom="guardado"
        icone={<CloudCheck className="size-8" strokeWidth={2.5} aria-hidden />}
      >
        {SELO_GUARDADO}
      </Pilula>
    )
  if (estado === 'aqui')
    return (
      <Pilula tom="aqui" icone={<Tablet className="size-7" strokeWidth={2.5} aria-hidden />}>
        {SELO_AQUI}
      </Pilula>
    )
  if (estado === 'atualizar')
    return (
      <CartaoDoSelo estado="atualizar" titulo={SELO_ATUALIZAR} detalhe={SELO_NADA_SE_PERDE}>
        {atualizar ? (
          <button
            type="button"
            onClick={rodar(atualizar)}
            disabled={ocupado}
            className="fx-botao disabled:opacity-60"
            style={corDa('estudio') as CSSProperties}
          >
            Atualizar
          </button>
        ) : null}
        <ChameUmAdulto branco grande={false} />
      </CartaoDoSelo>
    )
  return (
    <CartaoDoSelo estado="nao-guardou" titulo={SELO_NAO_GUARDOU} detalhe={fraseNaTela(ferramenta)}>
      {tentarDeNovo ? (
        <TentarDeNovo grande={false} onClick={rodar(tentarDeNovo)} />
      ) : (
        <ChameUmAdulto branco grande={false} />
      )}
    </CartaoDoSelo>
  )
}
