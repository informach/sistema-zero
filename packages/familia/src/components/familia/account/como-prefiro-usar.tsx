'use client'

import { KidsPlatformPreferencesSchema } from '@sistemazero/core/kids-platform'
import { sessionFetch as fetch } from '@sistemazero/member-shell/lib/session-fetch'
import { useEffect, useId, useState } from 'react'
import { z } from 'zod'

/** As escolhas de "Como prefiro usar" (guia de Perfis, Realizador: áudio, letra e acesso). */
export type PreferenciaDeUso = 'largeText' | 'listen' | 'captions' | 'reducedMotion' | 'voiceInput'
export type PreferenciasDeUso = Partial<Record<PreferenciaDeUso, boolean>>

export interface OpcaoDeUso {
  key: PreferenciaDeUso
  titulo: string
  texto: string
  padrao: boolean
}

/** As escolhas de Conta, na ordem da tela. As boas-vindas usam três delas (`opcoesDeUso`). */
export const OPCOES_DE_USO: readonly OpcaoDeUso[] = [
  {
    key: 'largeText',
    titulo: 'Texto maior',
    texto: 'Todas as letras sobem um pouco, inclusive nas aulas.',
    padrao: false,
  },
  {
    key: 'listen',
    titulo: 'Mostrar o botão Ouvir',
    texto: 'Lê em voz alta os textos das páginas e das aulas.',
    padrao: true,
  },
  {
    key: 'captions',
    titulo: 'Legendas nos vídeos',
    texto: 'Ligadas sempre que o vídeo tiver legenda.',
    padrao: false,
  },
  {
    key: 'reducedMotion',
    titulo: 'Menos movimento',
    texto: 'Tira as animações de comemoração e as transições entre telas.',
    padrao: false,
  },
  {
    key: 'voiceInput',
    titulo: 'Falar em vez de escrever',
    texto: 'Nos campos de texto das aulas e dos recados.',
    padrao: false,
  },
]

/** As opções pedidas, na ordem da Conta (uma fonte só para o nome e a frase de cada escolha). */
export function opcoesDeUso(keys: readonly PreferenciaDeUso[]): OpcaoDeUso[] {
  return OPCOES_DE_USO.filter((opcao) => keys.includes(opcao.key))
}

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
 * Grava as escolhas na conta (`PUT /api/members/preferences`, o mesmo corpo da Conta: só as chaves
 * que mudaram). `true` quando o servidor guardou.
 */
export async function gravarPreferenciasDeUso(
  viewerId: string,
  prefs: PreferenciasDeUso,
): Promise<boolean> {
  const response = await fetch('/api/members/preferences', {
    method: 'PUT',
    headers: { 'content-type': 'application/json', 'x-sz-viewer': viewerId },
    body: JSON.stringify({ platform: { version: 1, ...prefs } }),
  }).catch(() => null)
  return Boolean(response?.ok)
}

/**
 * Os interruptores de "Como prefiro usar", sem o cartão nem a gravação (Mesa da família, lote 7):
 * a Conta os usa em lista (`lista`, com "Ligado"/"Desligado") e as boas-vindas em caixas
 * (`caixas`, prancha `BoasVindas`). `valores` `null` = ainda lendo (os interruptores esperam).
 */
export function PreferenciasDeUsoCampos({
  opcoes,
  valores,
  onChange,
  disabled = false,
  variante = 'lista',
}: {
  opcoes: readonly OpcaoDeUso[]
  valores: PreferenciasDeUso | null
  onChange: (key: PreferenciaDeUso, valor: boolean) => void
  disabled?: boolean
  variante?: 'lista' | 'caixas'
}) {
  const caixas = variante === 'caixas'
  return (
    <ul className={caixas ? 'm-0 flex list-none flex-col gap-3 p-0' : 'flex flex-col'}>
      {opcoes.map(({ key, titulo: nome, texto, padrao }) => {
        const ligado = valores ? (valores[key] ?? padrao) : padrao
        return (
          <li
            key={key}
            className={
              caixas
                ? 'grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 rounded-[14px] border border-border bg-card px-4 py-3'
                : 'grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 border-border border-t py-3.5'
            }
          >
            <span className="flex min-w-0 flex-col gap-0.5 [overflow-wrap:anywhere]">
              <strong>{nome}</strong>
              <span
                className={
                  caixas ? 'text-muted-foreground text-xs' : 'text-[0.85rem] text-muted-foreground'
                }
              >
                {texto}
              </span>
            </span>
            <span className="flex items-center gap-2.5">
              {caixas ? null : (
                <span
                  aria-hidden
                  className="font-extrabold text-[0.85rem] text-muted-foreground max-sm:hidden"
                >
                  {ligado ? 'Ligado' : 'Desligado'}
                </span>
              )}
              {/* O alvo de toque tem 44 px; o desenho do interruptor fica no meio. */}
              <button
                type="button"
                role="switch"
                aria-checked={ligado}
                aria-label={nome}
                disabled={disabled || valores === null}
                onClick={() => onChange(key, !ligado)}
                className="group relative grid min-h-11 min-w-11 shrink-0 place-items-center rounded-full disabled:cursor-not-allowed disabled:opacity-50"
              >
                <span
                  aria-hidden
                  className="sz-switch group-aria-checked:bg-(--ok) group-aria-checked:after:translate-x-[1rem]"
                />
              </button>
            </span>
          </li>
        )
      })}
    </ul>
  )
}

/**
 * "Como prefiro usar", em Conta (redesenho do Família pelo perfil Realizador, 12/12/2026): texto
 * maior, o botão Ouvir, legendas, menos movimento e falar em vez de escrever. Fica salvo na conta
 * e vale em qualquer aparelho em que a pessoa entrar.
 *
 * Mesa da família, lote 6 (prancha `Conta`): a PRIMEIRA parte da conta, com a prévia "Assim fica o
 * texto" ao lado (17 px; 19 px com "Texto maior", pelo `html[data-sz-texto-maior]`, que a troca
 * aplica na hora).
 */
export function ComoPrefiroUsar({ viewerId, readOnly }: { viewerId: string; readOnly: boolean }) {
  const titulo = useId()
  const [prefs, setPrefs] = useState<PreferenciasDeUso | null>(null)
  const [salvando, setSalvando] = useState(false)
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
    if (salvando || !prefs) return
    setSalvando(true)
    const anterior = prefs
    const proximas = { ...prefs, [key]: valor }
    setPrefs(proximas)
    aplicarPreferenciasDeUso(proximas)
    setErro(false)
    if (!(await gravarPreferenciasDeUso(viewerId, { [key]: valor }))) {
      setPrefs(anterior)
      aplicarPreferenciasDeUso(anterior)
      setErro(true)
    }
    setSalvando(false)
  }

  return (
    <section
      id="como-prefiro-usar"
      aria-labelledby={titulo}
      className="sz-card grid scroll-mt-28 gap-7 p-6 md:p-7 [grid-template-columns:repeat(auto-fit,minmax(min(18rem,100%),1fr))]"
    >
      <div className="flex min-w-0 flex-col gap-1">
        <h2 id={titulo} className="sz-h2">
          Como prefiro usar
        </h2>
        <p className="mb-1.5 text-[0.85rem] text-muted-foreground">
          Vale para todas as telas da Família, neste e nos outros aparelhos em que você entrar.
        </p>
        <PreferenciasDeUsoCampos
          opcoes={OPCOES_DE_USO}
          valores={prefs}
          onChange={(key, valor) => void trocar(key, valor)}
          disabled={readOnly || salvando}
        />
        {erro ? (
          <p role="alert" className="text-[0.85rem] text-destructive">
            Não deu para guardar agora. Tente de novo.
          </p>
        ) : null}
      </div>
      <div className="sz-flat flex flex-col gap-3 self-start p-5">
        <span className="sz-kicker">Assim fica o texto</span>
        <p className="text-[17px] leading-[1.55] [html[data-sz-texto-maior=true]_&]:text-[19px]">
          Hoje tem aula nova no seu curso. Abra quando tiver uns minutos e anote uma ideia para
          testar em casa.
        </p>
        <hr className="border-border" />
        <p className="text-[0.85rem] text-muted-foreground">
          Com “Texto maior” desligado, este trecho fica em 17 px. Ligado, em 19 px.
        </p>
      </div>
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
