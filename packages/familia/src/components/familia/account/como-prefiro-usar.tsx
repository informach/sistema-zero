'use client'

import { KidsPlatformPreferencesSchema } from '@sistemazero/core/kids-platform'
import { sessionFetch as fetch } from '@sistemazero/member-shell/lib/session-fetch'
import { Captions, Mic, Sparkles, Type, Volume2 } from 'lucide-react'
import { useEffect, useId, useState } from 'react'
import { z } from 'zod'

/** As escolhas de "Como prefiro usar" (guia de Perfis, Realizador: áudio, letra e acesso). */
export type PreferenciaDeUso = 'largeText' | 'listen' | 'captions' | 'reducedMotion' | 'voiceInput'
export type PreferenciasDeUso = Partial<Record<PreferenciaDeUso, boolean>>

const OPCOES: readonly {
  key: PreferenciaDeUso
  titulo: string
  texto: string
  icon: typeof Type
  padrao: boolean
}[] = [
  {
    key: 'largeText',
    titulo: 'Texto maior',
    texto: 'Aumenta as letras de toda a plataforma, também nas aulas.',
    icon: Type,
    padrao: false,
  },
  {
    key: 'listen',
    titulo: 'Mostrar o botão Ouvir',
    texto: 'Lê em voz alta os textos das páginas e das aulas.',
    icon: Volume2,
    padrao: true,
  },
  {
    key: 'captions',
    titulo: 'Legendas nos vídeos',
    texto: 'Ligadas sempre que o vídeo tiver legenda.',
    icon: Captions,
    padrao: false,
  },
  {
    key: 'reducedMotion',
    titulo: 'Menos movimento',
    texto: 'Tira as animações de comemoração e de troca de tela.',
    icon: Sparkles,
    padrao: false,
  },
  {
    key: 'voiceInput',
    titulo: 'Falar em vez de escrever',
    texto: 'Nos campos de texto das aulas e dos recados.',
    icon: Mic,
    padrao: false,
  },
]

const Resposta = z.object({ platform: KidsPlatformPreferencesSchema.nullable().optional() })

/** Aplica as escolhas no <html>: a letra maior e o menos movimento valem em todas as telas. */
export function aplicarPreferenciasDeUso(prefs: PreferenciasDeUso) {
  const html = document.documentElement
  if (prefs.largeText) html.dataset.szTextoMaior = 'true'
  else delete html.dataset.szTextoMaior
  if (prefs.reducedMotion) html.dataset.szReducedMotion = 'true'
  else delete html.dataset.szReducedMotion
}

/** Lê as escolhas da conta (melhor esforço: sem leitura, ficam os padrões). */
export async function lerPreferenciasDeUso(viewerId: string): Promise<PreferenciasDeUso | null> {
  const response = await fetch('/api/members/preferences', {
    headers: { 'x-sz-viewer': viewerId },
    cache: 'no-store',
  }).catch(() => null)
  if (!response?.ok) return null
  const parsed = Resposta.safeParse(await response.json().catch(() => null))
  return parsed.success ? (parsed.data.platform ?? {}) : null
}

/**
 * "Como prefiro usar", em Conta (redesenho do Família pelo perfil Realizador, 12/12/2026): texto
 * maior, o botão Ouvir, legendas, menos movimento e falar em vez de escrever. Fica salvo na conta
 * e vale em qualquer aparelho em que a pessoa entrar.
 */
export function ComoPrefiroUsar({ viewerId, readOnly }: { viewerId: string; readOnly: boolean }) {
  const titulo = useId()
  const [prefs, setPrefs] = useState<PreferenciasDeUso | null>(null)
  const [erro, setErro] = useState(false)

  useEffect(() => {
    let vivo = true
    lerPreferenciasDeUso(viewerId).then((lidas) => {
      if (vivo) setPrefs(lidas ?? {})
    })
    return () => {
      vivo = false
    }
  }, [viewerId])

  async function trocar(key: PreferenciaDeUso, valor: boolean) {
    const anterior = prefs
    const proximas = { ...(prefs ?? {}), [key]: valor }
    setPrefs(proximas)
    aplicarPreferenciasDeUso(proximas)
    setErro(false)
    const response = await fetch('/api/members/preferences', {
      method: 'PUT',
      headers: { 'content-type': 'application/json', 'x-sz-viewer': viewerId },
      body: JSON.stringify({ platform: { version: 1, [key]: valor } }),
    }).catch(() => null)
    if (!response?.ok) {
      setPrefs(anterior)
      if (anterior) aplicarPreferenciasDeUso(anterior)
      setErro(true)
    }
  }

  return (
    <section
      id="como-prefiro-usar"
      aria-labelledby={titulo}
      className="sz-card flex scroll-mt-28 flex-col gap-2 p-6 md:p-8"
    >
      <h2 id={titulo} className="sz-h3">
        Como prefiro usar
      </h2>
      <p className="text-[0.9rem] text-muted-foreground">
        Vale para você, em qualquer aparelho em que você entrar.
      </p>
      <ul className="mt-2 flex flex-col">
        {OPCOES.map(({ key, titulo: nome, texto, icon: Icon, padrao }) => {
          const ligado = prefs ? (prefs[key] ?? padrao) : padrao
          return (
            <li
              key={key}
              className="flex items-center gap-3.5 border-border border-b py-3 last:border-b-0"
            >
              <span className="grid size-10 shrink-0 place-items-center rounded-[0.6rem] bg-muted">
                <Icon className="size-5" aria-hidden />
              </span>
              <span className="flex min-w-0 flex-1 flex-col">
                <strong>{nome}</strong>
                <span className="text-muted-foreground text-sm">{texto}</span>
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={ligado}
                aria-label={nome}
                disabled={readOnly || prefs === null}
                onClick={() => trocar(key, !ligado)}
                className="relative h-7 w-12 shrink-0 rounded-full bg-muted transition-colors aria-checked:bg-primary disabled:opacity-50"
              >
                <span
                  aria-hidden
                  className={`absolute top-1 left-1 size-5 rounded-full bg-white shadow transition-transform ${ligado ? 'translate-x-5' : ''}`}
                />
              </button>
            </li>
          )
        })}
      </ul>
      {erro ? (
        <p role="alert" className="text-destructive text-sm">
          Não deu para guardar agora. Tente de novo.
        </p>
      ) : null}
    </section>
  )
}

/**
 * Aplica as escolhas da conta ao abrir o app (a letra maior e o menos movimento). Não desenha
 * nada; a leitura falha calada e a página segue no padrão.
 */
export function PreferenciasDeUsoNoHtml({ viewerId }: { viewerId: string }) {
  useEffect(() => {
    let vivo = true
    lerPreferenciasDeUso(viewerId).then((prefs) => {
      if (vivo && prefs) aplicarPreferenciasDeUso(prefs)
    })
    return () => {
      vivo = false
    }
  }, [viewerId])
  return null
}
