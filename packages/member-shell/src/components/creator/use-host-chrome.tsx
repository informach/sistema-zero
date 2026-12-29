'use client'

import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useMemo, useState } from 'react'
import { CLOUD_ACCOUNT_COPY, cloudStatusView } from '../../lib/cloud-status'
import type { CloudSyncState, CreationsCloud } from '../../lib/creations-cloud'
import type {
  HostChrome,
  HostChromeAccount,
  HostChromeBack,
  HostChromeHelp,
  HostChromeStatus,
  HostEditorFrame,
  HostEditorFrameData,
} from '../../lib/host-chrome'

type BackDestination = { href: string; label: string } | null

function backToCreation(pathname: string): BackDestination {
  return ['/estudio', '/pinta', '/molda', '/pensa', '/sonora'].some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  )
    ? { href: '/criar', label: 'Voltar para Criar' }
    : null
}

/** O estado da fila da nuvem, reativo (era o subscribe do antigo `cloud-save-badge.tsx`). */
export function useCloudSyncState(cloud: CreationsCloud | null): CloudSyncState | null {
  const [state, setState] = useState<CloudSyncState | null>(() => cloud?.getState() ?? null)
  useEffect(() => {
    if (!cloud) {
      setState(null)
      return
    }
    setState(cloud.getState())
    return cloud.subscribe(setState)
  }, [cloud])
  return cloud ? state : null
}

/**
 * Monta o contrato `hostChrome` que as ferramentas embarcadas desenham na própria barra:
 * o selo da nuvem (da fila de `creations-cloud`), a seta das galerias de volta à seção-mãe
 * (do `backToSection` do menu) e o sinal de que a nuvem da conta está ligada.
 * Tudo memoizado: o valor só troca
 * quando algo VISÍVEL muda, senão cada autosave re-renderizaria a barra da ferramenta.
 * O controle do menu lateral pertence ao shell Kids e nunca é duplicado aqui.
 *
 * `announcement` é o texto da região viva do HOST (`HostChromeAnnouncer`), que fica fora
 * da ferramenta e sempre montada — trocar `aria-live` no mesmo commit em que o texto muda
 * pode não anunciar.
 */
export function useHostChrome({
  cloud,
  syncing = false,
  resolveBack = backToCreation,
  askHelp = null,
  askGuidance = null,
  frame = null,
  hostBack = true,
}: {
  cloud: CreationsCloud | null
  syncing?: boolean
  resolveBack?: (pathname: string) => BackDestination
  /** O "Me ajuda" da barra (só a tela da Faísca pede). Passe um objeto estável ou `null`. */
  askHelp?: { href: string; label: string; onNavigate?: () => void } | null
  /** O "Pedir orientação à equipe" do Visionário no Pinta. Objeto estável ou `null`. */
  askGuidance?: { href: string; label: string } | null
  /** A moldura do Família (só a página adulta manda). Objeto estável da página ou `null`. */
  frame?: HostEditorFrameData | null
  /**
   * `false` tira a seta de voltar da barra da ferramenta: o host já a mostra por cima (o
   * cabeçalho do Família, 18/12/2026). Padrão `true`.
   */
  hostBack?: boolean
}): { chrome: HostChrome; announcement: string } {
  const state = useCloudSyncState(cloud)
  const router = useRouter()
  const pathname = usePathname() ?? ''
  const view = useMemo(() => cloudStatusView(state, syncing), [state, syncing])
  const status = useMemo<HostChromeStatus | null>(
    () => (view ? { tone: view.tone, icon: view.icon, label: view.label, text: view.text } : null),
    [view],
  )
  // A seta volta para a página principal da parte (Criar, para as ferramentas). O
  // `router` do App Router é estável, e a rota não muda entre a galeria e o editor (a troca
  // é estado de dentro da ferramenta), então o objeto só nasce de novo se a rota mudar.
  const section = useMemo(
    () => (hostBack ? resolveBack(pathname) : null),
    [hostBack, pathname, resolveBack],
  )
  const back = useMemo<HostChromeBack | null>(
    () =>
      section
        ? {
            label: section.label,
            href: section.href,
            onNavigate: () => router.push(section.href),
          }
        : null,
    [section, router],
  )
  // Ligada = existe a fila (há perfil e a ferramenta guarda na conta) e o navegador consegue
  // guardar. É um BOOLEANO de propósito: o guardando↔guardado de cada autosave muda o
  // `status`, não a conta, e não pode trocar a identidade deste objeto.
  const accountOn = state !== null && state.status !== 'unsupported'
  const account = useMemo<HostChromeAccount | null>(
    () => (accountOn ? { label: CLOUD_ACCOUNT_COPY.label } : null),
    [accountOn],
  )
  const helpHref = askHelp?.href ?? null
  const helpLabel = askHelp?.label ?? null
  const onHelp = askHelp?.onNavigate
  const help = useMemo<HostChromeHelp | null>(
    () =>
      helpHref && helpLabel
        ? { label: helpLabel, href: helpHref, onNavigate: onHelp ?? (() => router.push(helpHref)) }
        : null,
    [helpHref, helpLabel, onHelp, router],
  )
  const guidanceHref = askGuidance?.href ?? null
  const guidanceLabel = askGuidance?.label ?? null
  const guidance = useMemo<HostChromeHelp | null>(
    () =>
      guidanceHref && guidanceLabel
        ? { label: guidanceLabel, href: guidanceHref, onNavigate: () => router.push(guidanceHref) }
        : null,
    [guidanceHref, guidanceLabel, router],
  )
  const frameInfo = useMemo<HostEditorFrame | null>(
    () => (frame ? { ...frame, onNavigate: (href: string) => router.push(href) } : null),
    [frame, router],
  )
  const chrome = useMemo<HostChrome>(
    () => ({
      menu: null,
      status,
      back,
      account,
      askHelp: help,
      // Só com o botão: sem ele, o objeto fica como antes (a chave nem aparece).
      ...(guidance ? { askGuidance: guidance } : {}),
      frame: frameInfo,
    }),
    [status, back, account, help, guidance, frameInfo],
  )
  return { chrome, announcement: view?.announce ? view.text : '' }
}

/** Região viva do host: sempre montada, vazia fora de offline/erro. Irmã do app, nunca dentro. */
export function HostChromeAnnouncer({ text }: { text: string }) {
  return (
    <span aria-live="polite" className="sr-only">
      {text}
    </span>
  )
}
