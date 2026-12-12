'use client'

import type {
  CreatorPresentationTool,
  CreatorToolPreference,
} from '@sistemazero/core/creator-tools'
import type { ApoiosDeUso, KidsPlatformPreferences } from '@sistemazero/core/kids-platform'
import { useCallback, useEffect, useRef, useState } from 'react'
import { avisarApoios, ouvirApoios } from '../../lib/apoios-evento'
import {
  CREATOR_TOOL_PREFERENCES_PATH,
  type CreatorToolPreferencesEndpoint,
  CreatorToolPreferencesRequestError,
  creatorPreferencesRequirePageReload,
  type PreferencesSnapshot,
  readPreferencesSnapshotForViewer,
  saveCreatorToolPreferenceForViewer,
  savePlatformApoiosForViewer,
} from '../../lib/creator-tool-preferences-client'

type PreferenceStatus = 'loading' | 'ready' | 'saving' | 'error'
type PreferenceErrorKind = 'load' | 'save' | null

interface PreferenceState {
  scopeKey: string
  preference: CreatorToolPreference | null
  /** Os apoios de uso do perfil (namespace `platform`), da mesma leitura. */
  platform: KidsPlatformPreferences | null
  status: PreferenceStatus
  error: string | null
  errorCode: string | null
  errorKind: PreferenceErrorKind
  loaded: boolean
  saved: boolean
}

interface RequestScope {
  key: string
  alive: boolean
  loaded: boolean
  read: AbortController
  write: AbortController | null
}

export interface CreatorToolPreferenceController {
  readonly viewerId: string | null
  readonly tool: CreatorPresentationTool
  readonly endpoint: CreatorToolPreferencesEndpoint
  readonly scopeKey: string
  /** Só a resposta confirmada; nunca o rascunho do seletor. */
  readonly preference: CreatorToolPreference | null
  /** Os apoios de uso guardados no perfil (12/12/2026), confirmados pelo servidor. */
  readonly platform: KidsPlatformPreferences | null
  readonly status: PreferenceStatus
  readonly error: string | null
  readonly errorCode: string | null
  readonly errorKind: PreferenceErrorKind
  readonly readOnly: boolean
  readonly canSave: boolean
  /** Só fica true depois de um PUT confirmado no escopo atual. */
  readonly saved: boolean
  readonly save: (next: CreatorToolPreference | null) => Promise<boolean>
  /** Grava apoios de uso no perfil, na hora: valem para a plataforma e as quatro ferramentas. */
  readonly savePlatform: (patch: Partial<ApoiosDeUso>) => Promise<boolean>
  readonly reload: () => void
}

function initialState(scopeKey: string): PreferenceState {
  return {
    scopeKey,
    preference: null,
    platform: null,
    status: 'loading',
    error: null,
    errorCode: null,
    errorKind: null,
    loaded: false,
    saved: false,
  }
}

function errorMessage(cause: unknown, saving: boolean): string {
  return cause instanceof CreatorToolPreferencesRequestError
    ? cause.message
    : saving
      ? 'Não consegui confirmar sua escolha agora. Tente de novo.'
      : 'Não consegui ler sua escolha agora. Tente de novo.'
}

/**
 * Uma escolha por pessoa e ferramenta. O GET nunca provoca escrita de defaults.
 * O abort economiza rede; a identidade do escopo também protege contra respostas
 * que chegam apesar dele, inclusive uma ida e volta rápida ao mesmo perfil.
 */
export function useCreatorToolPreference({
  viewerId,
  tool,
  readOnly = false,
  endpoint = CREATOR_TOOL_PREFERENCES_PATH,
}: {
  viewerId: string | null
  tool: CreatorPresentationTool
  readOnly?: boolean
  /** Só o host de uma sessão escolar já autorizada escolhe o endpoint escolar. */
  endpoint?: CreatorToolPreferencesEndpoint
}): CreatorToolPreferenceController {
  const scopeKey = JSON.stringify([viewerId, tool, readOnly, endpoint])
  const currentKey = useRef(scopeKey)
  currentKey.current = scopeKey
  const scope = useRef<RequestScope | null>(null)
  const [state, setState] = useState(() => initialState(scopeKey))
  const [attempt, setAttempt] = useState(0)

  // biome-ignore lint/correctness/useExhaustiveDependencies: attempt é o pedido explícito de nova leitura.
  useEffect(() => {
    const request: RequestScope = {
      key: scopeKey,
      alive: true,
      loaded: false,
      read: new AbortController(),
      write: null,
    }
    scope.current = request
    const current = () =>
      request.alive && scope.current === request && currentKey.current === request.key
    setState((previous) => ({
      ...initialState(scopeKey),
      // Uma conferência da mesma pessoa mantém o último valor confirmado à vista.
      preference: previous.scopeKey === scopeKey ? previous.preference : null,
      platform: previous.scopeKey === scopeKey ? previous.platform : null,
    }))
    if (!viewerId) {
      setState({
        ...initialState(scopeKey),
        status: 'error',
        error: 'Abra seu perfil para guardar sua escolha.',
        errorKind: 'load',
      })
    } else {
      void readPreferencesSnapshotForViewer(viewerId, request.read.signal, endpoint)
        .then((snapshot) => {
          if (!current() || request.read.signal.aborted) return
          request.loaded = true
          setState({
            ...initialState(scopeKey),
            preference: snapshot.creatorTools.tools[tool] ?? null,
            platform: snapshot.platform,
            status: 'ready',
            loaded: true,
          })
        })
        .catch((cause: unknown) => {
          if (!current() || request.read.signal.aborted) return
          setState((previous) => ({
            ...previous,
            status: 'error',
            error: errorMessage(cause, false),
            errorCode: cause instanceof CreatorToolPreferencesRequestError ? cause.code : null,
            errorKind: 'load',
          }))
        })
    }
    return () => {
      request.alive = false
      request.read.abort()
      request.write?.abort()
      if (scope.current === request) scope.current = null
    }
  }, [scopeKey, viewerId, tool, endpoint, attempt])

  /**
   * Uma gravação por vez no escopo atual. `run` faz o PUT e devolve o retrato confirmado; a
   * leitura anterior é abortada para nunca reaplicar um retrato de antes do PUT.
   */
  const write = useCallback(
    async (
      // Sem `platform`, o PUT não mexeu nos apoios do perfil: ficam os que já estavam.
      run: (signal: AbortSignal) => Promise<
        Omit<PreferencesSnapshot, 'platform'> & {
          platform?: PreferencesSnapshot['platform']
        }
      >,
    ): Promise<boolean> => {
      const request = scope.current
      if (
        !viewerId ||
        readOnly ||
        !request?.alive ||
        !request.loaded ||
        request.write ||
        request.key !== scopeKey ||
        currentKey.current !== scopeKey
      )
        return false
      const controller = new AbortController()
      request.write = controller
      // Uma leitura anterior nunca pode reaplicar um retrato de antes do PUT.
      request.read.abort()
      const current = () =>
        request.alive &&
        scope.current === request &&
        currentKey.current === scopeKey &&
        !controller.signal.aborted
      setState((previous) => ({
        ...previous,
        status: 'saving',
        error: null,
        errorCode: null,
        errorKind: null,
        saved: false,
      }))
      try {
        const snapshot = await run(controller.signal)
        if (!current()) return false
        setState((previous) => ({
          ...initialState(scopeKey),
          preference: snapshot.creatorTools.tools[tool] ?? null,
          platform: snapshot.platform === undefined ? previous.platform : snapshot.platform,
          status: 'ready',
          loaded: true,
          saved: true,
        }))
        return true
      } catch (cause: unknown) {
        if (!current()) return false
        const needsRead =
          cause instanceof CreatorToolPreferencesRequestError &&
          (cause.code === 'INVALID_PREFERENCES_RESPONSE' ||
            cause.code === 'PREFERENCES_NOT_CONFIRMED' ||
            creatorPreferencesRequirePageReload(cause.code))
        if (needsRead) request.loaded = false
        setState((previous) => ({
          ...previous,
          status: 'error',
          error: errorMessage(cause, true),
          errorCode: cause instanceof CreatorToolPreferencesRequestError ? cause.code : null,
          errorKind: needsRead ? 'load' : 'save',
          loaded: request.loaded,
          saved: false,
        }))
        return false
      } finally {
        if (request.write === controller) request.write = null
      }
    },
    [scopeKey, viewerId, tool, readOnly],
  )

  const save = useCallback(
    (next: CreatorToolPreference | null): Promise<boolean> =>
      viewerId
        ? write(async (signal) => ({
            creatorTools: await saveCreatorToolPreferenceForViewer(
              viewerId,
              tool,
              next,
              signal,
              endpoint,
            ),
          }))
        : Promise.resolve(false),
    [write, viewerId, tool, endpoint],
  )

  const savePlatform = useCallback(
    async (patch: Partial<ApoiosDeUso>): Promise<boolean> => {
      if (!viewerId) return false
      let confirmed: KidsPlatformPreferences | null = null
      const ok = await write(async (signal) => {
        const snapshot = await savePlatformApoiosForViewer(viewerId, patch, signal, endpoint)
        confirmed = snapshot.platform
        return snapshot
      })
      // A página (o menu e o `PlatformSupports`) muda junto, sem recarregar.
      if (ok && confirmed) avisarApoios(viewerId, confirmed)
      return ok
    },
    [write, viewerId, endpoint],
  )

  // O menu da página gravou: os apoios das ferramentas seguem o mesmo retrato.
  useEffect(() => {
    if (!viewerId) return
    return ouvirApoios(viewerId, (platform) =>
      setState((previous) =>
        previous.scopeKey === scopeKey && previous.loaded ? { ...previous, platform } : previous,
      ),
    )
  }, [viewerId, scopeKey])

  const reload = useCallback(() => {
    if (currentKey.current !== scopeKey || scope.current?.write) return
    if (scope.current) {
      scope.current.loaded = false
      scope.current.read.abort()
    }
    setState((previous) => ({
      ...previous,
      status: 'loading',
      loaded: false,
      saved: false,
      error: null,
      errorCode: null,
      errorKind: null,
    }))
    setAttempt((value) => value + 1)
  }, [scopeKey])

  // A pessoa anterior some já neste render, sem esperar a limpeza do effect.
  const view = state.scopeKey === scopeKey ? state : initialState(scopeKey)
  return {
    viewerId,
    tool,
    endpoint,
    scopeKey,
    preference: view.preference,
    platform: view.platform,
    status: view.status,
    error: view.error,
    errorCode: view.errorCode,
    errorKind: view.errorKind,
    readOnly,
    canSave: !!viewerId && !readOnly && view.loaded && view.status !== 'saving',
    saved: view.saved,
    save,
    savePlatform,
    reload,
  }
}
