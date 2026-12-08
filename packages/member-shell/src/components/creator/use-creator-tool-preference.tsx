'use client'

import type {
  CreatorPresentationTool,
  CreatorToolPreference,
} from '@sistemazero/core/creator-tools'
import { useCallback, useEffect, useRef, useState } from 'react'
import {
  CREATOR_TOOL_PREFERENCES_PATH,
  type CreatorToolPreferencesEndpoint,
  CreatorToolPreferencesRequestError,
  creatorPreferencesRequirePageReload,
  readCreatorToolPreferencesForViewer,
  saveCreatorToolPreferenceForViewer,
} from '../../lib/creator-tool-preferences-client'

type PreferenceStatus = 'loading' | 'ready' | 'saving' | 'error'
type PreferenceErrorKind = 'load' | 'save' | null

interface PreferenceState {
  scopeKey: string
  preference: CreatorToolPreference | null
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
  readonly status: PreferenceStatus
  readonly error: string | null
  readonly errorCode: string | null
  readonly errorKind: PreferenceErrorKind
  readonly readOnly: boolean
  readonly canSave: boolean
  /** Só fica true depois de um PUT confirmado no escopo atual. */
  readonly saved: boolean
  readonly save: (next: CreatorToolPreference | null) => Promise<boolean>
  readonly reload: () => void
}

function initialState(scopeKey: string): PreferenceState {
  return {
    scopeKey,
    preference: null,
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
    }))
    if (!viewerId) {
      setState({
        ...initialState(scopeKey),
        status: 'error',
        error: 'Abra seu perfil para guardar sua escolha.',
        errorKind: 'load',
      })
    } else {
      void readCreatorToolPreferencesForViewer(viewerId, request.read.signal, endpoint)
        .then((preferences) => {
          if (!current() || request.read.signal.aborted) return
          request.loaded = true
          setState({
            ...initialState(scopeKey),
            preference: preferences.tools[tool] ?? null,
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

  const save = useCallback(
    async (next: CreatorToolPreference | null): Promise<boolean> => {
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
        const preferences = await saveCreatorToolPreferenceForViewer(
          viewerId,
          tool,
          next,
          controller.signal,
          endpoint,
        )
        if (!current()) return false
        setState({
          ...initialState(scopeKey),
          preference: preferences.tools[tool] ?? null,
          status: 'ready',
          loaded: true,
          saved: true,
        })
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
    [scopeKey, viewerId, tool, readOnly, endpoint],
  )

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
    status: view.status,
    error: view.error,
    errorCode: view.errorCode,
    errorKind: view.errorKind,
    readOnly,
    canSave: !!viewerId && !readOnly && view.loaded && view.status !== 'saving',
    saved: view.saved,
    save,
    reload,
  }
}
