'use client'

import {
  type AdultLearnerDelegablePermission,
  AdultLearnerDelegationReceiptSchema,
  type AdultLearnerPreferences,
  AdultLearnerPreferencesSchema,
} from '@sistemazero/core/family-continuity'
import { useLearningRequestInstance } from '@sistemazero/member-shell/lib/learning-request-instance'
import { useCallback, useEffect, useRef, useState } from 'react'
import { apiGet, apiSend } from '@/lib/api'
import { continuityFailure } from './continuity-errors'

type Guardian = AdultLearnerPreferences['guardians'][number]
const BASE = '/api/familia/continuidade'

function sameProfile(left: AdultLearnerPreferences, right: AdultLearnerPreferences) {
  return (
    left.ownership.profileId === right.ownership.profileId &&
    left.ownership.userId === right.ownership.userId &&
    left.ownership.version === right.ownership.version &&
    left.label === right.label &&
    left.stage === right.stage &&
    left.dependentUntil === right.dependentUntil
  )
}

/** Leitura paginada e CAS. Resposta incerta exige conferir o estado antes de outra escrita. */
export function useContinuityPreferences(
  userId: string,
  profileId: string,
  initial: AdultLearnerPreferences | null,
) {
  const [pages, setPages] = useState<AdultLearnerPreferences[]>(initial ? [initial] : [])
  const pagesRef = useRef(pages)
  const install = useCallback((next: AdultLearnerPreferences[]) => {
    pagesRef.current = next
    setPages(next)
  }, [])
  const [busy, setBusy] = useState(false)
  const [needsReload, setNeedsReload] = useState(false)
  const needsReloadRef = useRef(false)
  const requireReload = useCallback((value: boolean) => {
    needsReloadRef.current = value
    setNeedsReload(value)
  }, [])
  const [error, setError] = useState<ReturnType<typeof continuityFailure> | null>(null)
  const [notice, setNotice] = useState('')
  const [changed, setChanged] = useState(false)
  const pending = useRef<AbortController | null>(null)
  const ended = useRef(false)
  const capture = useLearningRequestInstance(
    `continuity-preferences:${userId}:${profileId}`,
    () => {
      ended.current = true
      pending.current?.abort()
      install([])
      setNotice('')
      setError(null)
      setChanged(true)
      setBusy(false)
    },
  )
  const read = useCallback(
    async (signal: AbortSignal, cursor: string | null = null) => {
      const params = new URLSearchParams({ profileId })
      if (cursor) params.set('cursor', cursor)
      const value = AdultLearnerPreferencesSchema.parse(
        await apiGet<unknown>(`${BASE}/preferencias?${params}`, undefined, { signal }),
      )
      signal.throwIfAborted()
      if (
        value.ownership.userId !== userId ||
        value.ownership.profileId !== profileId ||
        Date.parse(value.checkedAt) > Date.now() ||
        Date.parse(value.validUntil) <= Date.now()
      )
        throw new Error('Preferências fora do perfil atual.')
      return value
    },
    [userId, profileId],
  )
  const load = useCallback(
    async (append = false) => {
      const previous = pagesRef.current
      const cursor = append ? (previous.at(-1)?.nextCursor ?? null) : null
      if (pending.current || ended.current || (append && (!cursor || needsReloadRef.current)))
        return
      const controller = new AbortController()
      const current = capture()
      const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(20_000)])
      pending.current = controller
      setBusy(true)
      setError(null)
      try {
        const value = await read(signal, cursor)
        if (!current()) return
        if (
          append &&
          previous[0] &&
          (!sameProfile(previous[0], value) ||
            value.guardians.some((row) =>
              previous.some((page) => page.guardians.some((old) => old.userId === row.userId)),
            ))
        )
          throw new Error('O perfil mudou durante a paginação. Atualize a leitura.')
        install(append ? [...previous, value] : [value])
        requireReload(false)
      } catch (cause) {
        if (current() && !controller.signal.aborted) setError(continuityFailure(cause))
      } finally {
        if (pending.current === controller) pending.current = null
        if (current() && !controller.signal.aborted) setBusy(false)
      }
    },
    [read, capture, install, requireReload],
  )
  useEffect(() => {
    if (!initial) void load()
    return () => {
      pending.current?.abort()
      pending.current = null
    }
  }, [initial, load])

  async function save(row: Guardian, permissions: AdultLearnerDelegablePermission[]) {
    if (
      pending.current ||
      ended.current ||
      needsReloadRef.current ||
      (!row.canDelegate && permissions.length > 0)
    )
      return
    const controller = new AbortController()
    const current = capture()
    const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(20_000)])
    pending.current = controller
    setBusy(true)
    setError(null)
    setNotice('')
    let confirmed = false
    try {
      const receipt = AdultLearnerDelegationReceiptSchema.parse(
        await apiSend<unknown>(
          `${BASE}/permissoes`,
          'PUT',
          {
            profileId,
            guardianUserId: row.userId,
            expectedVersion: row.version,
            permissions,
          },
          undefined,
          { signal },
        ),
      )
      signal.throwIfAborted()
      if (!current()) return
      if (
        receipt.version !== row.version + 1 &&
        !(row.version === 0 && permissions.length === 0 && receipt.version === 0)
      )
        throw new Error('Recibo fora da versão solicitada.')
      confirmed = true
      const value = await read(signal)
      if (!current()) return
      install([value])
      requireReload(false)
      setNotice(permissions.length ? 'Acompanhamento atualizado.' : 'Acompanhamento retirado.')
    } catch (cause) {
      if (current() && !controller.signal.aborted) {
        requireReload(true)
        setError(
          confirmed
            ? {
                message:
                  'A alteração foi confirmada, mas não conseguimos atualizar a tela. Confira o estado atual antes de continuar.',
                reauthenticate: false,
              }
            : continuityFailure(cause),
        )
      }
    } finally {
      if (pending.current === controller) pending.current = null
      if (current() && !controller.signal.aborted) setBusy(false)
    }
  }
  return {
    view: pages[0] ?? null,
    guardians: pages.flatMap((page) => page.guardians),
    cursor: pages.at(-1)?.nextCursor,
    busy,
    error,
    notice,
    changed,
    needsReload,
    load,
    save,
  }
}
