'use client'

import './preferencias.css'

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
    texto: 'Aumenta o tamanho do texto nas páginas e nas aulas.',
    padrao: false,
  },
  {
    key: 'listen',
    titulo: 'Mostrar o botão Ouvir',
    texto: 'Mostra a opção de escutar os trechos com leitura em voz alta.',
    padrao: true,
  },
  {
    key: 'captions',
    titulo: 'Legendas nos vídeos',
    texto: 'Ativa as legendas nos vídeos das aulas que oferecem esse recurso.',
    padrao: false,
  },
  {
    key: 'reducedMotion',
    titulo: 'Menos movimento',
    texto: 'Reduz animações e transições entre telas.',
    padrao: false,
  },
  {
    key: 'voiceInput',
    titulo: 'Falar em vez de escrever',
    texto:
      'Mostra o botão de ditado onde estiver disponível, inclusive em Recados. O microfone só é usado quando você inicia a gravação.',
    padrao: true,
  },
]

/** As opções pedidas, na ordem da Conta (uma fonte só para o nome e a frase de cada escolha). */
export function opcoesDeUso(keys: readonly PreferenciaDeUso[]): OpcaoDeUso[] {
  return OPCOES_DE_USO.filter((opcao) => keys.includes(opcao.key))
}

// Uma leitura iniciada no layout antes de uma edição não deve desfazê-la.
let revisaoDeUso = 0

const Resposta = z.object({ platform: KidsPlatformPreferencesSchema.nullable().optional() })

// A escolha é o padrão ao abrir o vídeo. O controle nativo continua disponível.
function ativarLegenda(video: HTMLVideoElement) {
  if (document.documentElement.dataset.szLegendas !== 'true') return
  const faixas = Array.from(video.textTracks).filter(
    (t) => t.kind === 'captions' || t.kind === 'subtitles',
  )
  if (faixas.some((t) => t.mode === 'showing')) return
  const faixa = faixas.find((t) => t.language?.startsWith('pt')) ?? faixas[0]
  if (faixa) faixa.mode = 'showing'
}

/** Aplica as escolhas no <html>: a letra maior e o menos movimento valem em todas as telas. */
export function aplicarPreferenciasDeUso(prefs: PreferenciasDeUso) {
  const html = document.documentElement
  if (prefs.listen === false) html.dataset.szOcultarOuvir = 'true'
  else delete html.dataset.szOcultarOuvir
  if (prefs.voiceInput === false) html.dataset.szOcultarDitado = 'true'
  else delete html.dataset.szOcultarDitado
  if (prefs.captions) {
    html.dataset.szLegendas = 'true'
    for (const video of document.querySelectorAll('video'))
      if (video.readyState >= 1) ativarLegenda(video)
  } else delete html.dataset.szLegendas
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
  const [falhaLeitura, setFalhaLeitura] = useState(false)
  const [tentativa, tentar] = useState(0)
  const [salva, setSalva] = useState(false)

  useEffect(() => {
    let vivo = true
    setFalhaLeitura(false)
    setPrefs(null)
    void tentativa
    lerPreferenciasDeUso(viewerId).then((lidas) => {
      if (!vivo) return
      setPrefs(lidas)
      setFalhaLeitura(!lidas)
      if (lidas && !readOnly) aplicarPreferenciasDeUso(lidas)
    })
    return () => {
      vivo = false
    }
  }, [viewerId, tentativa, readOnly])

  async function trocar(key: PreferenciaDeUso, valor: boolean) {
    if (readOnly || salvando || !prefs) return
    setSalva(false)
    setSalvando(true)
    const anterior = prefs
    const proximas = { ...prefs, [key]: valor }
    revisaoDeUso++
    setPrefs(proximas)
    aplicarPreferenciasDeUso(proximas)
    setErro(false)
    if (!(await gravarPreferenciasDeUso(viewerId, { [key]: valor }))) {
      setPrefs(anterior)
      aplicarPreferenciasDeUso(anterior)
      setErro(true)
    } else setSalva(true)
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
          {readOnly
            ? 'Nesta sessão, você pode apenas consultar as preferências.'
            : 'Cada ajuste é salvo automaticamente na sua conta do Família.'}
        </p>
        {falhaLeitura ? (
          <div className="mt-3">
            <p role="alert">
              Não foi possível consultar suas preferências. Nenhum ajuste foi alterado.
            </p>
            <button
              type="button"
              className="sz-btn-outline min-h-11 mt-3"
              onClick={() => tentar((t) => t + 1)}
            >
              Tentar de novo
            </button>
          </div>
        ) : prefs ? (
          <PreferenciasDeUsoCampos
            opcoes={OPCOES_DE_USO}
            valores={prefs}
            onChange={(key, valor) => void trocar(key, valor)}
            disabled={readOnly || salvando}
          />
        ) : (
          <p role="status">Consultando preferências…</p>
        )}
        <p role="status" className="text-[0.85rem] font-bold">
          {salvando ? 'Salvando…' : salva ? 'Preferência salva.' : ''}
        </p>
        {erro ? (
          <p role="alert" className="text-[0.85rem] text-destructive">
            Não foi possível salvar. Restauramos a opção anterior. Tente de novo.
          </p>
        ) : null}
      </div>
      <div className="sz-flat flex flex-col gap-3 self-start p-5">
        <span className="sz-kicker">Assim fica o texto</span>
        <p className="text-[17px] leading-[1.55] [html[data-sz-texto-maior=true]_&]:text-[19px]">
          Ao terminar uma aula, anote uma ideia que você gostaria de experimentar. Volte à sua
          anotação depois e veja o que funcionou.
        </p>
        <hr className="border-border" />
        <p className="text-[0.85rem] text-muted-foreground">
          Ative ou desative “Texto maior” para comparar a leitura deste trecho.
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
    const revisao = revisaoDeUso
    const legenda = (e: Event) => {
      if (e.target instanceof HTMLVideoElement) ativarLegenda(e.target)
    }
    document.addEventListener('loadedmetadata', legenda, true)
    lerPreferenciasDeUso(viewerId).then((prefs) => {
      if (vivo && prefs && revisao === revisaoDeUso) aplicarPreferenciasDeUso(prefs)
    })
    return () => {
      vivo = false
      document.removeEventListener('loadedmetadata', legenda, true)
      aplicarPreferenciasDeUso({})
    }
  }, [viewerId])
  return null
}
