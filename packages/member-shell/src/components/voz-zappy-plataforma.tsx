'use client'

import { createContext, type ReactNode, useContext } from 'react'
import { sessionFetch } from '../lib/session-fetch'
import {
  VOZ_PLATAFORMA_MAX_CARACTERES,
  VOZ_PLATAFORMA_MAX_TEXTOS,
} from '../lib/voz-zappy-plataforma'
import type { ZappyGreeting } from '../lib/zappy-greeting'

/** Fora dos hosts (prévia isolada), não há rota de voz. Dentro deles, false
 * desliga a narração sem trocar o narrador por uma voz do sistema. */
const VozDaPlataformaContext = createContext<boolean | null>(null)
const FallbackNavegador = createContext(false)
export function useFallbackNavegador() {
  return useContext(FallbackNavegador)
}
export function usePoliticaDeVoz() {
  return useContext(VozDaPlataformaContext)
}

export function VozDoZappyNaPlataforma({
  ativa,
  fallbackNavegador = false,
  children,
}: {
  /** O layout decide pela sessão: perfil de criança (ou equipe), nunca o suporte em leitura. */
  fallbackNavegador?: boolean
  ativa: boolean
  children: ReactNode
}) {
  return (
    <VozDaPlataformaContext.Provider value={ativa}>
      <FallbackNavegador.Provider value={ativa && fallbackNavegador}>
        {children}
      </FallbackNavegador.Provider>
    </VozDaPlataformaContext.Provider>
  )
}

export function useVozDoZappyNaPlataforma(): boolean {
  return usePoliticaDeVoz() === true
}

/**
 * O que já foi resolvido NESTA página: `roteiro → URL`. É o que deixa o segundo clique tocar NA HORA, dentro
 * do gesto, sem esperar a rede (o Safari do iOS só libera o áudio assim).
 */
const resolvidas = new Map<string, string>()
export type FalaDaPlataforma = string | ZappyGreeting

const chaveDaFala = (fala: FalaDaPlataforma) =>
  typeof fala === 'string' ? `texto:${fala}` : `saudacao:${fala.saudacao}:${fala.nome}`
/** Parágrafos de aulas são maiores que uma fala. Mantém as palavras inteiras
 * e usa o mesmo limite da rota. Não recebe texto livre nem dados da conta. */
export function dividirRoteiros(roteiros: readonly string[]): string[] {
  const partes: string[] = []
  for (let resto of roteiros) {
    while (resto.length > VOZ_PLATAFORMA_MAX_CARACTERES) {
      const limite = resto.lastIndexOf(' ', VOZ_PLATAFORMA_MAX_CARACTERES)
      if (limite <= 0) return []
      const trecho = resto.slice(0, limite)
      const ponto = Math.max(
        trecho.lastIndexOf('. '),
        trecho.lastIndexOf('! '),
        trecho.lastIndexOf('? '),
      )
      const corte = ponto >= VOZ_PLATAFORMA_MAX_CARACTERES / 2 ? ponto + 1 : limite
      partes.push(resto.slice(0, corte))
      resto = resto.slice(corte).trimStart()
    }
    if (resto) partes.push(resto)
  }
  return partes
}
/** Depois de a rota falhar (fora do ar, sem a chave), um tempo sem perguntar: o clique não espera à toa. */
let pausadaAte = 0
const PAUSA_DEPOIS_DA_FALHA_MS = 60_000

/** Só para testes: o bun roda os arquivos no mesmo processo. */
export function resetVozDoZappyNaPlataformaForTests(): void {
  resolvidas.clear()
  pausadaAte = 0
}

/**
 * A fila de MP3 da fala INTEIRA, se a memória já sabe: as URLs na ordem; `null` se algum trecho
 * não tem voz; `undefined` se falta perguntar à rota.
 */
export function vozesJaResolvidas(
  roteiros: readonly FalaDaPlataforma[],
): readonly string[] | null | undefined {
  if (!roteiros.length) return null
  const urls: string[] = []
  let falta = false
  for (const roteiro of roteiros) {
    const key = chaveDaFala(roteiro)
    if (!resolvidas.has(key)) {
      falta = true
      continue
    }
    const url = resolvidas.get(key)
    if (!url) return null
    urls.push(url)
  }
  if (!falta) return urls
  return Date.now() < pausadaAte ? null : undefined
}

/**
 * Pergunta à rota as URLs da fala inteira (em lotes de `VOZ_PLATAFORMA_MAX_TEXTOS`, em paralelo) e
 * devolve a fila na ordem, ou `null` quando algum trecho fica sem voz ou a rota falha.
 *
 * ⚠️⚠️ Tudo ou nada, como `filaDeVoz`: nunca metade Zappy, metade navegador.
 */
export async function resolverVozesDaPlataforma(
  roteiros: readonly FalaDaPlataforma[],
  signal?: AbortSignal,
): Promise<readonly string[] | null> {
  const ja = vozesJaResolvidas(roteiros)
  if (ja !== undefined) return ja
  const faltam = [...new Map(roteiros.map((fala) => [chaveDaFala(fala), fala]))]
    .filter(([key]) => !resolvidas.has(key))
    .map(([, fala]) => fala)
  const lotes: FalaDaPlataforma[][] = []
  for (let i = 0; i < faltam.length; i += VOZ_PLATAFORMA_MAX_TEXTOS)
    lotes.push(faltam.slice(i, i + VOZ_PLATAFORMA_MAX_TEXTOS))
  try {
    for (const lote of lotes) {
      if (signal?.aborted) return null
      const resposta = await sessionFetch('/api/voz-zappy/falas', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ textos: lote }),
        signal,
      })
      if (!resposta.ok) throw new Error(`VOZ_PLATAFORMA_${resposta.status}`)
      const corpo = (await resposta.json()) as { audios?: unknown }
      const audios = Array.isArray(corpo.audios) ? corpo.audios : []
      if (audios.length !== lote.length) throw new Error('VOZ_PLATAFORMA_FORMATO')
      for (const [i, roteiro] of lote.entries()) {
        const url = audios[i]
        if (typeof url === 'string' && url.startsWith('https://'))
          resolvidas.set(chaveDaFala(roteiro), url)
      }
      if (lote.some((texto) => !resolvidas.has(chaveDaFala(texto)))) return null
    }
  } catch (erro) {
    // A criança cancelou: nada a lembrar. Qualquer outra falha pausa a rota por um tempo.
    if (!signal?.aborted) pausadaAte = Date.now() + PAUSA_DEPOIS_DA_FALHA_MS
    if (erro instanceof Error && !signal?.aborted)
      console.warn('[voz-zappy] narração indisponível', erro.message)
    return null
  }
  return vozesJaResolvidas(roteiros) ?? null
}
