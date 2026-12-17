'use client'

import { filaDeVoz, roteiroDoZappy, type SceneVozes } from '@sistemazero/core/learning/voice'
import { Button } from '@sistemazero/ui/button'
import { Loader2, Square, Volume2 } from 'lucide-react'
import { type CSSProperties, useCallback, useEffect, useRef, useState } from 'react'
import { cn } from '../lib/cn'
import { registerLessonMedia, requestLessonMediaFocus } from '../lib/lesson-media-focus'
import { trechosDaFala, useSceneVoice } from './use-scene-voice'
import {
  resolverVozesDaPlataforma,
  useVozDoZappyNaPlataforma,
  vozesJaResolvidas,
} from './voz-zappy-plataforma'

/**
 * "🔊 Ouvir" solto, para um texto que não mora num balão do Zappy: a pergunta do quiz no player
 * adulto, a explicação da correção e os textos da plataforma (cabeçalhos, a fala da Faísca, a
 * trilha).
 *
 * ⭐ Mesmas regras do balão e da cena (`useSceneVoice`): a voz do Zappy quando o MP3 existe, e
 * a do navegador quando não existe — aqui o botão é muleta de quem ainda não lê, e qualquer voz
 * serve. ⚠️ Entra no foco de mídia da aula, senão falaria por cima do vídeo.
 *
 * ⭐⭐ A voz do Zappy na plataforma (11/12/2026): no Kids (`VozDoZappyNaPlataforma` no layout),
 * a fala sem MP3 no dicionário pergunta à rota `POST /api/voz-zappy/falas`, numa chamada com todos
 * os trechos, e toca os MP3 em sequência. Enquanto espera, o botão diz "Carregando…" (um toque
 * cancela). Rota fora do ar, sem a chave ou algum trecho sem voz (`null`): a fala INTEIRA vai para
 * a voz do navegador, nunca metade em cada voz. O que já foi resolvido fica na memória da página e
 * toca na hora no próximo toque.
 */
export function ZappyOuvirButton({
  textos,
  roteiros,
  vozes,
  audioUrl,
  rotulo = 'Ouvir',
  textoLivre = false,
  compacto = false,
  className,
  style,
}: {
  /** O que a voz do navegador lê, e a legenda do MP3. */
  textos: readonly string[]
  /** Roteiros efetivos do Zappy, na ordem de `textos`; localizam o MP3 no dicionário. */
  roteiros?: readonly string[]
  vozes?: SceneVozes
  /** MP3 já resolvido (a explicação do quiz chega assim, na correção). */
  audioUrl?: string
  /** Nome acessível do botão, quando há vários na mesma tela ("Ouvir a pergunta 2"). */
  rotulo?: string
  /**
   * ⚠️⚠️ Texto escrito por uma PESSOA (o que a criança falou, um recado): nunca vai ao ElevenLabs
   * nem vira MP3 público. Fica na voz do navegador, como sempre foi.
   */
  textoLivre?: boolean
  /**
   * Só o ícone, num círculo (o "Ouvir" ao lado de um nome ou de um título). A palavra fica para
   * o leitor de tela, que já lê o `rotulo`.
   */
  compacto?: boolean
  className?: string
  /** Medidas que o host calcula (o alvo de 56 px do Explorador dentro do palco que encolhe). */
  style?: CSSProperties
}) {
  const voz = useSceneVoice()
  const plataforma = useVozDoZappyNaPlataforma() && !textoLivre && !audioUrl
  const owner = useRef(Symbol('zappy-ouvir'))
  const [carregando, setCarregando] = useState(false)
  /** O pedido à rota em andamento; parar ou outra mídia pegar o foco o cancela. */
  const pedido = useRef<AbortController | null>(null)
  const { parar: pararVoz } = voz
  const parar = useCallback(() => {
    pedido.current?.abort()
    pedido.current = null
    setCarregando(false)
    pararVoz()
  }, [pararVoz])
  useEffect(() => registerLessonMedia(owner.current, parar, { tipo: 'fala' }), [parar])
  useEffect(() => () => pedido.current?.abort(), [])
  const temArquivo =
    Boolean(audioUrl) || filaDeVoz(roteiros ?? textos.map((t) => roteiroDoZappy(t)), vozes) !== null
  if (!temArquivo && !voz.temVoz && !plataforma) return null
  const ocupado = carregando || voz.falando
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
      aria-label={carregando ? 'Carregando…' : voz.falando ? 'Parar' : rotulo}
      aria-busy={carregando || undefined}
      onClick={() => {
        if (ocupado) {
          parar()
          return
        }
        // ⚠️ Sem `await`: o Safari do iOS só libera o áudio dentro do gesto (ver o balão).
        void requestLessonMediaFocus(owner.current)
        if (audioUrl) {
          voz.tocarArquivos([audioUrl])
          return
        }
        const { limpos, roteiros: efetivos } = trechosDaFala(textos, roteiros)
        if (!limpos.length) return
        if (!plataforma || filaDeVoz(efetivos, vozes)) {
          voz.falar(textos, vozes, roteiros)
          return
        }
        const ja = vozesJaResolvidas(efetivos)
        if (ja) {
          voz.tocarArquivos(ja)
          return
        }
        if (ja === null) {
          voz.falar(textos, vozes, roteiros)
          return
        }
        // Falta perguntar à rota: o elemento de áudio é destravado AGORA, dentro do gesto.
        voz.prepararAudio()
        const controle = new AbortController()
        pedido.current = controle
        setCarregando(true)
        void resolverVozesDaPlataforma(efetivos, controle.signal).then((fila) => {
          if (pedido.current !== controle || controle.signal.aborted) return
          pedido.current = null
          setCarregando(false)
          if (fila) voz.tocarArquivos(fila)
          else voz.falar(textos, vozes, roteiros)
        })
      }}
    >
      {carregando ? (
        <Loader2 size={compacto ? 22 : 16} aria-hidden className="animate-spin" />
      ) : voz.falando ? (
        <Square size={compacto ? 22 : 16} aria-hidden />
      ) : (
        <Volume2 size={compacto ? 24 : 16} aria-hidden />
      )}
      <span className={compacto ? 'sr-only' : undefined}>
        {carregando ? 'Carregando…' : voz.falando ? 'Parar' : 'Ouvir'}
      </span>
    </Button>
  )
}
