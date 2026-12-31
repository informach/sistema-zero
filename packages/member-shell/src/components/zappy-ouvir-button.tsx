'use client'

import { filaDeVoz, roteiroDoZappy, type SceneVozes } from '@sistemazero/core/learning/voice'
import { Button } from '@sistemazero/ui/button'
import { Ouvir, useInterativo, usePecasDoKids } from '@sistemazero/ui/kids'
import { Loader2, Square, Volume2 } from 'lucide-react'
import { type CSSProperties, useEffect, useRef } from 'react'
import { cn } from '../lib/cn'
import { registerLessonMedia, requestLessonMediaFocus } from '../lib/lesson-media-focus'
import type { ZappyGreeting } from '../lib/zappy-greeting'
import { useNarracaoZappy } from './use-narracao-zappy'
import { usePoliticaDeVoz } from './voz-zappy-plataforma'

/**
 * O botão da plataforma, das bibliotecas e das aulas. No Kids, o desenho é a peça `Ouvir` do design
 * system; no Família e na Escola, o botão da casa.
 */
export function ZappyOuvirButton({
  textos,
  roteiros,
  vozes,
  audioUrl,
  rotulo = 'Ouvir',
  textoLivre = false,
  resolverPrivada,
  saudacao,
  compacto = false,
  falarAoAbrir = false,
  className,
  style,
}: {
  /** Texto visível da narração. */
  textos: readonly string[]
  /** Roteiros efetivos do Zappy, na ordem de `textos`; localizam o MP3 no dicionário. */
  roteiros?: readonly string[]
  vozes?: SceneVozes
  /** MP3 já resolvido (a explicação do quiz chega assim, na correção). */
  audioUrl?: string
  /** Nome acessível do botão, quando há vários na mesma tela ("Ouvir a pergunta 2"). */
  rotulo?: string
  /**
   * Texto escrito por uma pessoa. Usa a voz do navegador ou a rota privada quando o host
   * fornece uma referência. Nunca entra na rota editorial.
   */
  textoLivre?: boolean
  resolverPrivada?: (signal: AbortSignal) => Promise<readonly string[] | null>
  /** Usa uma saudação do catálogo, ou a voz do aparelho para um nome fora dele. */
  saudacao?: ZappyGreeting | null | undefined
  /**
   * Só o ícone, num círculo (o "Ouvir" ao lado de um nome ou de um título). A palavra fica para
   * o leitor de tela, que já lê o `rotulo`.
   */
  compacto?: boolean
  /** Fala assim que aparece: quem o abriu já pediu para ouvir (o "Rever" da Faísca). */
  falarAoAbrir?: boolean
  className?: string
  /** Medidas que o host calcula (o alvo de 56 px do Explorador dentro do palco que encolhe). */
  style?: CSSProperties
}) {
  const pecasDoKids = usePecasDoKids()
  const interativo = useInterativo()
  const politica = usePoliticaDeVoz()
  const voz = useNarracaoZappy(
    textoLivre || saudacao === null,
    undefined,
    resolverPrivada,
    saudacao ?? undefined,
  )
  const { carregando, parar } = voz
  const owner = useRef(Symbol('zappy-ouvir'))
  useEffect(() => registerLessonMedia(owner.current, parar, { tipo: 'fala' }), [parar])
  const temArquivo =
    !voz.hospedada &&
    (Boolean(audioUrl) ||
      filaDeVoz(roteiros ?? textos.map((t) => roteiroDoZappy(t)), vozes) !== null)
  // `temVoz` só fica pronto depois da montagem, então a fala espera por ele, uma vez só. Tudo
  // acontece logo depois do clique que abriu a caixa: o navegador não barra o áudio.
  const pronto = (saudacao !== null || politica !== false) && (temArquivo || voz.temVoz)
  const falarRef = useRef<() => void>(() => {})
  const jaFalou = useRef(false)
  useEffect(() => {
    if (!falarAoAbrir || !pronto || jaFalou.current) return
    jaFalou.current = true
    falarRef.current()
  }, [falarAoAbrir, pronto])
  if (!pronto) return null
  const ocupado = carregando || voz.falando
  const falar = () => {
    // ⚠️ Sem `await`: o Safari do iOS só libera o áudio dentro do gesto (ver o balão).
    void requestLessonMediaFocus(owner.current)
    if (!voz.hospedada && audioUrl) voz.tocarArquivos([audioUrl])
    else voz.falar(textos, vozes, roteiros, audioUrl)
  }
  falarRef.current = falar
  const tocar = () => (ocupado ? parar() : falar())
  if (pecasDoKids)
    return (
      <Ouvir
        disabled={!interativo}
        estado={
          !interativo || carregando
            ? 'carregando'
            : voz.falando
              ? 'falando'
              : voz.indisponivel
                ? 'indisponivel'
                : 'parado'
        }
        rotulo={rotulo}
        redondo={compacto}
        className={cn('sz-zappy-ouvir', className)}
        style={style}
        onClick={tocar}
      />
    )
  return (
    <Button
      type="button"
      variant="outline"
      // O alvo de toque do público infantil (o ui desenha 36px), como no balão.
      // `sz-zappy-ouvir`: o gancho para o app pintar o botão no jeito da faixa.
      className={cn(
        'sz-zappy-ouvir min-h-11 gap-2 rounded-full',
        compacto && 'size-12 shrink-0 p-0',
        className,
      )}
      style={style}
      aria-label={
        carregando
          ? 'Carregando…'
          : voz.falando
            ? 'Parar'
            : voz.indisponivel
              ? 'Voz indisponível. Tentar ouvir novamente'
              : rotulo
      }
      aria-busy={carregando || undefined}
      onClick={tocar}
    >
      {carregando ? (
        <Loader2 size={compacto ? 22 : 16} aria-hidden className="animate-spin" />
      ) : voz.falando ? (
        <Square size={compacto ? 22 : 16} aria-hidden />
      ) : (
        <Volume2 size={compacto ? 24 : 16} aria-hidden />
      )}
      <span className={compacto ? 'sr-only' : undefined}>
        {carregando
          ? 'Carregando…'
          : voz.falando
            ? 'Parar'
            : voz.indisponivel
              ? 'Tentar ouvir'
              : 'Ouvir'}
      </span>
    </Button>
  )
}
