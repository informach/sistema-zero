'use client'

import type { BandCelebrationView, TrackRewardView } from '@sistemazero/core/age-bands'
import type { AgeBandsCatalog } from '@sistemazero/core/band-authoring'
import type { LearnerTracksView } from '@sistemazero/core/band-tracks'
import { sessionFetch as fetch } from '@sistemazero/member-shell/lib/session-fetch'
import { useEffect, useRef, useState } from 'react'
import { bandName, mainTrack } from '@/lib/band-tracks'
import {
  diffDrawerSnapshots,
  isDrawerSnapshotList,
  parseToolsSnapshot,
  type StoredToolsSnapshot,
  type ToolsGain,
  toolsSnapshot,
} from '@/lib/tools-gain'
import {
  dadosDaTrilha,
  dadosDoDesafio,
  type PendingCelebration,
  parseSeen,
  pendingCelebrations,
  seenStorageKey,
  serializeSeen,
} from '@/lib/track-celebrations'
import type { GamificationMeView } from '@/lib/types'
import { useChildOverlayState } from './platform-renovation-notice'

interface DrawerSnapshotResponse {
  drawers: unknown
}

async function detectToolsGain(
  profileKey: string,
  revision: string | null,
  ownsStudio: boolean | null,
  signal: AbortSignal,
): Promise<ToolsGain | null> {
  // Desconhecido e sem produto são estados explícitos: nenhum deles pode apagar o
  // snapshot anterior. Sem mudança de revisão, não há payload nem trabalho adicional.
  if (ownsStudio !== true || !revision) return null

  const key = `sz:kids:tools:${profileKey}`
  let before: StoredToolsSnapshot | null
  try {
    before = parseToolsSnapshot(localStorage.getItem(key))
  } catch {
    return null
  }
  if (before?.revision === revision) return null

  const response = await fetch('/api/members/studio-unlock-drawers', {
    cache: 'no-store',
    signal,
  })
  if (!response.ok) return null
  const body: unknown = await response.json()
  if (!body || typeof body !== 'object' || Array.isArray(body)) return null
  const drawers = (body as DrawerSnapshotResponse).drawers
  if (!isDrawerSnapshotList(drawers)) return null

  const gain = before ? diffDrawerSnapshots(before.blockIds, drawers) : null
  try {
    localStorage.setItem(key, JSON.stringify(toolsSnapshot(revision, drawers)))
  } catch {
    // As festas das trilhas são independentes; quota/privacidade aqui não pode engoli-las.
  }
  return gain
}

/** Os vazios estáveis dos padrões (um `[]` novo a cada render dispararia o efeito sem fim). */
const NO_REWARDS: readonly TrackRewardView[] = []
const NO_BADGES: GamificationMeView['badges'] = []

function readSeen(profileKey: string): Set<string> {
  try {
    return parseSeen(localStorage.getItem(seenStorageKey(profileKey)))
  } catch {
    return new Set()
  }
}

function markSeen(profileKey: string, keys: readonly string[]) {
  try {
    const key = seenStorageKey(profileKey)
    localStorage.setItem(key, serializeSeen(parseSeen(localStorage.getItem(key)), keys))
  } catch {
    // Privacidade/quota: a festa pode voltar na próxima visita, nunca some sem aparecer.
  }
}

/**
 * As festas que chegam pelo servidor, uma por vez (trilhas por faixa, U1):
 * - a faixa nova, a trilha completa e o desafio feito (`bandCelebration` e `trackRewards` do
 *   `/gamification/me`), cada uma uma vez por aparelho (`track-celebrations.ts`);
 * - as ferramentas novas do Estúdio (as gavetas que os cursos liberam). A revisão curta chega no
 *   chrome; os ids só são buscados quando ela muda.
 * A subida de nível da Jornada saiu com ela.
 */
export function CelebrationWatcher({
  toolsRevision,
  ownsStudio,
  profileKey,
  name = null,
  bandCelebration = null,
  trackRewards = NO_REWARDS,
  badges = NO_BADGES,
  view = null,
  catalog = null,
  rankingShown = true,
}: {
  toolsRevision: string | null
  /** `null` = consulta desconhecida; `false` = produto não adquirido. */
  ownsStudio: boolean | null
  profileKey: string
  /** O nome da criança (o "Feliz aniversário, X!"). */
  name?: string | null
  bandCelebration?: BandCelebrationView | null
  trackRewards?: readonly TrackRewardView[]
  /** As medalhas, para dizer a que nasceu junto do prêmio (o troféu, o Foi além). */
  badges?: GamificationMeView['badges']
  /** As trilhas da criança: os nomes da trilha e do desafio. */
  view?: LearnerTracksView | null
  catalog?: AgeBandsCatalog | null
  rankingShown?: boolean
}) {
  const [queue, setQueue] = useState<PendingCelebration[]>([])
  // O que já foi celebrado nesta aba: com o armazenamento do aparelho bloqueado, a festa fechada
  // não volta a cada leitura nova do servidor.
  const seenHere = useRef<Set<string>>(new Set())
  const [toolsGain, setToolsGain] = useState<ToolsGain | null>(null)
  const { noticePending, guideOpen } = useChildOverlayState()
  // Recalcular é idempotente (o que já foi visto fica de fora): a leitura nova do servidor (o
  // FocusRefresh) só acrescenta o que chegou.
  useEffect(() => {
    if (noticePending) return
    setQueue(
      pendingCelebrations({
        bandCelebration,
        trackRewards,
        seen: new Set([...readSeen(profileKey), ...seenHere.current]),
        now: Date.now(),
      }),
    )
  }, [profileKey, bandCelebration, trackRewards, noticePending])

  useEffect(() => {
    if (noticePending) return
    let cancelled = false
    const controller = new AbortController()
    void (async () => {
      try {
        const gain = await detectToolsGain(profileKey, toolsRevision, ownsStudio, controller.signal)
        if (!cancelled && gain) setToolsGain(gain)
      } catch {
        // Rede/JSON indisponível: sem festa das ferramentas desta vez.
      }
    })()
    return () => {
      cancelled = true
      controller.abort()
    }
  }, [ownsStudio, profileKey, toolsRevision, noticePending])

  // Nas aulas e nos mapas comuns não baixar as janelas, imagens e textos das festas.
  // Um erro nesse arquivo opcional não deve impedir a entrada da criança.
  const pendente = !noticePending && !guideOpen && (queue.length > 0 || !!toolsGain)
  const [festas, carregar] = useState<typeof import('./moldura/festas') | null>(null)
  useEffect(() => {
    if (!pendente || festas) return
    let ativa = true
    void import('./moldura/festas').then(
      (modulo) => {
        if (ativa) carregar(modulo)
      },
      () => {},
    )
    return () => {
      ativa = false
    }
  }, [pendente, festas])

  if (!pendente || !festas) return null
  const { FestaDaFaixaNova, FestaDaFerramenta, FestaDaTrilha, FestaDoDesafio } = festas
  const current = queue[0]
  if (current) {
    const close = () => {
      for (const key of current.keys) seenHere.current.add(key)
      markSeen(profileKey, current.keys)
      setQueue((items) => items.slice(1))
    }
    if (current.kind === 'band') {
      const { band } = current
      const trilha = view?.band.band === band.band ? mainTrack(view) : null
      return (
        <FestaDaFaixaNova
          chegada={band}
          nomeDaFaixa={bandName(band.band, catalog)}
          nome={name}
          trilha={trilha && { nome: trilha.name, feitas: trilha.done }}
          mostraLiga={rankingShown}
          onFechar={close}
        />
      )
    }
    const { reward } = current
    return current.kind === 'track' ? (
      <FestaDaTrilha
        premio={reward}
        {...dadosDaTrilha(reward, view, catalog, badges)}
        onFechar={close}
      />
    ) : (
      <FestaDoDesafio
        premio={reward}
        {...dadosDoDesafio(reward, view, catalog, badges)}
        onFechar={close}
      />
    )
  }
  return toolsGain ? (
    <FestaDaFerramenta ganho={toolsGain} onFechar={() => setToolsGain(null)} />
  ) : null
}
