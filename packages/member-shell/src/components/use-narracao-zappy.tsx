'use client'

import { filaDeVoz, type SceneVozes } from '@sistemazero/core/learning/voice'
import {
  assinaturaDoCacheDaVozDoZappy,
  keyDaVozDoZappyPeloHash,
  ZAPPY_VOZ_MODELO,
  ZAPPY_VOZ_PADRAO,
} from '@sistemazero/core/learning/voice-synthesis'
import { useCallback, useEffect, useRef, useState } from 'react'
import type { ZappyGreeting } from '../lib/zappy-greeting'
import { trechosDaFala, useSceneVoice } from './use-scene-voice'
import {
  dividirRoteiros,
  resolverVozesDaPlataforma,
  useFallbackNavegador,
  usePoliticaDeVoz,
  vozesJaResolvidas,
} from './voz-zappy-plataforma'

/** Aproveita os arquivos da autoria sem consultar a rota apenas quando a
 * chave confere com voz, modelo, pronúncia e texto. Um MP3 antigo não basta. */
async function arquivosDaAutoria(
  roteiros: readonly string[],
  arquivos: readonly string[] | null,
): Promise<readonly string[] | null> {
  if (!arquivos?.length || arquivos.length !== roteiros.length || !globalThis.crypto?.subtle)
    return null
  try {
    const confere = await Promise.all(
      roteiros.map(async (roteiro, i) => {
        const url = new URL(arquivos[i] ?? '')
        if (url.protocol !== 'https:') return false
        const assinatura = assinaturaDoCacheDaVozDoZappy({
          voiceId: ZAPPY_VOZ_PADRAO,
          model: ZAPPY_VOZ_MODELO,
          roteiro,
        })
        const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(assinatura))
        const hex = Array.from(new Uint8Array(hash), (n) => n.toString(16).padStart(2, '0')).join(
          '',
        )
        return url.pathname.endsWith(`/${keyDaVozDoZappyPeloHash(hex)}`)
      }),
    )
    return confere.every(Boolean) ? arquivos : null
  } catch {
    return null
  }
}

/** Narração editorial. A rota escolhe o áudio da voz atual mesmo quando o
 * dicionário da aula contém uma gravação antiga. O texto pessoal nunca entra
 * nessa rota. Uma fila incompleta não pode ser ouvida com vozes diferentes. */
export function useNarracaoZappy(
  textoLivre = false,
  onPart?: (index: number) => void,
  resolverPrivada?: (signal: AbortSignal) => Promise<readonly string[] | null>,
  saudacao?: ZappyGreeting,
) {
  const voz = useSceneVoice(onPart)
  const politica = usePoliticaDeVoz()
  const fallbackNavegador = useFallbackNavegador()
  const hospedada = politica !== null && !textoLivre
  const [carregando, setCarregando] = useState(false)
  const [indisponivel, setIndisponivel] = useState(false)
  const pedido = useRef<AbortController | null>(null)
  const { parar: pararVoz, prepararAudio, tocarArquivos, falar: falarLocal } = voz
  const parar = useCallback(() => {
    pedido.current?.abort()
    pedido.current = null
    setCarregando(false)
    setIndisponivel(false)
    pararVoz()
  }, [pararVoz])
  useEffect(() => {
    if (politica === false && !textoLivre) parar()
    return () => pedido.current?.abort()
  }, [politica, textoLivre, parar])
  const falar = useCallback(
    (
      textos: readonly string[],
      vozes?: SceneVozes,
      roteiros?: readonly string[],
      audioUrl?: string,
    ) => {
      parar()
      if (resolverPrivada && politica === true) {
        prepararAudio()
        const controle = new AbortController()
        pedido.current = controle
        setCarregando(true)
        void resolverPrivada(controle.signal)
          .catch(() => null)
          .then((urls) => {
            if (pedido.current !== controle || controle.signal.aborted) return
            pedido.current = null
            setCarregando(false)
            if (urls?.length) tocarArquivos(urls)
            else if (voz.temVoz) falarLocal(textos)
            else setIndisponivel(true)
          })
        return
      }
      if (!hospedada) {
        falarLocal(textos, vozes, roteiros)
        return
      }
      if (!politica) return
      // Só antes de começar, sem dicionário antigo e sem misturar narradores.
      const semFila = () => {
        if ((fallbackNavegador || saudacao) && voz.temVoz) falarLocal(textos)
        else setIndisponivel(true)
      }
      const efetivos = trechosDaFala(textos, roteiros).roteiros
      const restantes = saudacao ? efetivos.slice(1) : efetivos
      const trechos = dividirRoteiros(restantes)
      if (saudacao && restantes.length && !trechos.length) return semFila()
      const partes = saudacao ? [saudacao, ...trechos] : trechos
      const arquivos = saudacao ? null : audioUrl ? [audioUrl] : filaDeVoz(efetivos, vozes)
      const prontas = vozesJaResolvidas(partes)
      if (prontas) return tocarArquivos(prontas)
      if (prontas === null && !arquivos) return semFila()
      prepararAudio()
      const controle = new AbortController()
      pedido.current = controle
      setCarregando(true)
      const resolver = async () => {
        const conferidos = await arquivosDaAutoria(efetivos, arquivos)
        if (conferidos || controle.signal.aborted) return conferidos
        return resolverVozesDaPlataforma(partes, controle.signal)
      }
      void resolver().then((urls) => {
        if (pedido.current !== controle || controle.signal.aborted) return
        pedido.current = null
        setCarregando(false)
        if (urls) tocarArquivos(urls)
        else semFila()
      })
    },
    [
      parar,
      hospedada,
      politica,
      falarLocal,
      prepararAudio,
      tocarArquivos,
      fallbackNavegador,
      resolverPrivada,
      saudacao,
      voz.temVoz,
    ],
  )
  return {
    ...voz,
    falar,
    parar,
    hospedada,
    carregando,
    indisponivel,
    temVoz: hospedada || (resolverPrivada && politica === true) ? politica === true : voz.temVoz,
  }
}
