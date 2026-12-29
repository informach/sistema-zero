'use client'

import type { AgeBand } from '@sistemazero/core/age-bands'
import { Button } from '@sistemazero/ui/button'
import { Botao, BotaoComFigura, desde, usePecasDoKids } from '@sistemazero/ui/kids'
import { ArrowLeft, ArrowRight, CircleHelp, Cloud, MessageCircle, WifiOff } from 'lucide-react'
import { useCallback, useSyncExternalStore } from 'react'
import type { LessonDraftChannel } from '../lib/lesson-draft-cloud'
import { Ladrilho } from './kids'
import { ZappyOuvirButton } from './zappy-ouvir-button'

/**
 * Os três botões do pé da aula. No Kids são as peças do design system; no Família, na Escola e no
 * ensaio do admin, os botões da casa. As classes `sz-lesson-nav-*` são ganchos dos temas.
 */

export function BotaoAnterior({ parado, onClick }: { parado: boolean; onClick: () => void }) {
  const comum = { className: 'sz-lesson-nav-prev', disabled: parado, onClick }
  return usePecasDoKids() ? (
    <Botao papel="outro" icone={ArrowLeft} emPeNoCelular {...comum}>
      Anterior
    </Botao>
  ) : (
    <Button variant="outline" {...comum}>
      <ArrowLeft className="size-4" />
      Anterior
    </Button>
  )
}

/**
 * O pedido de ajuda, sempre ao lado do botão de seguir (25/12/2026): "Me ajuda" até o Explorador,
 * "Preciso de ajuda" depois. A figura amarela vai até o Inventor.
 */
export function BotaoDeAjuda({
  faixa,
  aberta,
  onClick,
}: {
  faixa?: AgeBand | null
  aberta: boolean
  onClick: () => void
}) {
  const comum = { className: 'sz-lesson-nav-help', 'aria-expanded': aberta, onClick }
  const pecas = usePecasDoKids()
  if (pecas && (faixa === 'faisca' || faixa === 'explorador'))
    return <BotaoComFigura acao="ajuda" emPeNoCelular {...comum} />
  if (pecas && faixa && !desde(faixa, 'arquiteto'))
    return (
      <BotaoComFigura acao="ajuda" emPeNoCelular="Ajuda" {...comum}>
        Preciso de ajuda
      </BotaoComFigura>
    )
  return pecas ? (
    <Botao papel="outro" icone={CircleHelp} emPeNoCelular="Ajuda" {...comum}>
      Preciso de ajuda
    </Botao>
  ) : (
    <Button variant="ghost" {...comum}>
      <MessageCircle className="size-4" />
      Preciso de ajuda
    </Button>
  )
}

export function BotaoProxima({
  rotulo,
  guardando,
  parado,
  descritoPor,
  onClick,
}: {
  rotulo: string
  /** O que está sendo guardado antes de seguir: "Guardando seu jogo". */
  guardando: string | null
  parado: boolean
  descritoPor?: string
  onClick: () => void
}) {
  const comum = {
    className: 'sz-lesson-nav-next',
    disabled: parado,
    'aria-busy': guardando !== null || undefined,
    'aria-describedby': descritoPor,
    onClick,
  }
  return usePecasDoKids() ? (
    <Botao
      papel="terminar"
      icone={guardando ? Cloud : ArrowRight}
      iconeNoFim={!guardando}
      {...comum}
    >
      {guardando ?? rotulo}
    </Botao>
  ) : (
    <Button {...comum}>
      {guardando ?? (
        <>
          {rotulo}
          <ArrowRight className="size-4" />
        </>
      )}
    </Button>
  )
}

const semAviso = () => false

/** Só a fila de um Estúdio desta parte pode confirmar que a cópia ficou neste aparelho. */
export function AvisoDoEstudioOffline({
  faixa,
  canal,
  blocos,
}: {
  faixa: AgeBand
  canal: LessonDraftChannel
  blocos: readonly string[]
}) {
  const assinar = useCallback((avisar: () => void) => canal.subscribe(avisar), [canal])
  const local = useSyncExternalStore(
    assinar,
    () =>
      blocos.some((id) => {
        const estado = canal.getState(id)
        return estado.status === 'offline' && !estado.outdated && !estado.migrating
      }),
    semAviso,
  )
  if (!local) return null
  const titulo = desde(faixa, 'arquiteto')
    ? 'A internet caiu. O seu projeto está guardado neste aparelho.'
    : 'A internet caiu. O seu jogo está guardado neste aparelho.'
  const frase =
    faixa === 'explorador'
      ? 'Você pode continuar mexendo.'
      : 'Você pode continuar. Quando ela voltar, ele vai para a sua conta.'
  return (
    <section className="kz-internet kz-internet--aula" role="status">
      <Ladrilho icone={WifiOff} cor="noite" />
      <span className="kz-internet__texto">
        <b className="kz-nome">{titulo}</b>
        <span className="kz-apoio">{frase}</span>
      </span>
      <ZappyOuvirButton textos={[titulo, frase]} compacto />
    </section>
  )
}
