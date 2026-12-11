'use client'

import { createContext, type ReactNode, useContext } from 'react'
import { sessionFetch } from '../lib/session-fetch'
import { VOZ_PLATAFORMA_MAX_TEXTOS } from '../lib/voz-zappy-plataforma'

/**
 * A voz do Zappy no "Ouvir" da PLATAFORMA (11/12/2026): o lado do navegador.
 *
 * O `ZappyOuvirButton` sem MP3 no dicionário pergunta a `POST /api/voz-zappy/falas` (member-shell,
 * `routes/voz-zappy-plataforma.ts`) a URL de cada trecho. Só o Kids liga isto, pelo provedor no
 * layout da área da criança: o Família, o Escola e o tablet não têm a rota e seguem na voz do
 * navegador sem pedir nada. Desenho completo em `docs/voz-do-zappy.md`.
 */
const VozDaPlataformaContext = createContext(false)

export function VozDoZappyNaPlataforma({
  ativa,
  children,
}: {
  /** O layout decide pela sessão: perfil de criança (ou equipe), nunca o suporte em leitura. */
  ativa: boolean
  children: ReactNode
}) {
  return <VozDaPlataformaContext.Provider value={ativa}>{children}</VozDaPlataformaContext.Provider>
}

export function useVozDoZappyNaPlataforma(): boolean {
  return useContext(VozDaPlataformaContext)
}

/**
 * O que já foi resolvido NESTA página: `roteiro → URL` (ou `null`, quando a rota disse que aquela
 * fala não ganha voz: longa demais, cota do dia). É o que deixa o segundo clique tocar NA HORA, dentro
 * do gesto, sem esperar a rede (o Safari do iOS só libera o áudio assim).
 */
const resolvidas = new Map<string, string | null>()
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
 * não tem voz (a fala vai para o navegador); `undefined` se falta perguntar à rota.
 */
export function vozesJaResolvidas(
  roteiros: readonly string[],
): readonly string[] | null | undefined {
  if (Date.now() < pausadaAte) return null
  const urls: string[] = []
  let falta = false
  for (const roteiro of roteiros) {
    if (!resolvidas.has(roteiro)) {
      falta = true
      continue
    }
    const url = resolvidas.get(roteiro)
    if (!url) return null
    urls.push(url)
  }
  return falta ? undefined : urls
}

/**
 * Pergunta à rota as URLs da fala inteira (em lotes de `VOZ_PLATAFORMA_MAX_TEXTOS`, em paralelo) e
 * devolve a fila na ordem, ou `null` quando algum trecho fica sem voz ou a rota falha.
 *
 * ⚠️⚠️ Tudo ou nada, como `filaDeVoz`: nunca metade Zappy, metade navegador.
 */
export async function resolverVozesDaPlataforma(
  roteiros: readonly string[],
  signal?: AbortSignal,
): Promise<readonly string[] | null> {
  const ja = vozesJaResolvidas(roteiros)
  if (ja !== undefined) return ja
  const faltam = [...new Set(roteiros.filter((roteiro) => !resolvidas.has(roteiro)))]
  const lotes: string[][] = []
  for (let i = 0; i < faltam.length; i += VOZ_PLATAFORMA_MAX_TEXTOS)
    lotes.push(faltam.slice(i, i + VOZ_PLATAFORMA_MAX_TEXTOS))
  try {
    await Promise.all(
      lotes.map(async (lote) => {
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
        lote.forEach((roteiro, i) => {
          const url = audios[i]
          // Só `https://`, como o dicionário das aulas: o MP3 mora no R2 público.
          resolvidas.set(
            roteiro,
            typeof url === 'string' && url.startsWith('https://') ? url : null,
          )
        })
      }),
    )
  } catch (erro) {
    // A criança cancelou: nada a lembrar. Qualquer outra falha pausa a rota por um tempo.
    if (!signal?.aborted) pausadaAte = Date.now() + PAUSA_DEPOIS_DA_FALHA_MS
    if (erro instanceof Error && !signal?.aborted)
      console.warn('[voz-zappy] a voz da plataforma ficou para o navegador', erro.message)
    return null
  }
  return vozesJaResolvidas(roteiros) ?? null
}
