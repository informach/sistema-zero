'use client'

import { useCallback, useEffect, useState } from 'react'
import { apiGet } from '@/lib/api'
import type { FamilySubscriptionsView } from '@/lib/types'

/** A leitura da assinatura da família (Mesa da família, lote 6). */
type LeituraDaFamilia =
  | { kind: 'desligada' }
  | { kind: 'lendo' }
  | { kind: 'ok'; view: FamilySubscriptionsView }
  | { kind: 'nenhuma' }
  | { kind: 'falhou' }

/** Sem família que veja a cobrança (ex-membro, sem família, assinatura comum): só as da conta. */
const SEM_FAMILIA = new Set(['FAMILY_BILLING_SCOPE_REQUIRED', 'NOT_FOUND', 'OWN_ACCOUNT_REQUIRED'])

export function useAssinaturaDaFamilia(ligada: boolean) {
  const [leitura, setLeitura] = useState<LeituraDaFamilia>(
    ligada ? { kind: 'lendo' } : { kind: 'desligada' },
  )
  const ler = useCallback(async () => {
    if (!ligada) return
    setLeitura({ kind: 'lendo' })
    try {
      const view = await apiGet<FamilySubscriptionsView>('/api/payments/my/family-subscriptions')
      if (!Array.isArray(view?.items) || !Array.isArray(view.adults))
        throw new Error('Leitura torta')
      setLeitura({ kind: 'ok', view })
    } catch (error) {
      const code = error && typeof error === 'object' && 'code' in error ? String(error.code) : ''
      const status = error && typeof error === 'object' && 'status' in error ? error.status : 0
      setLeitura(SEM_FAMILIA.has(code) || status === 404 ? { kind: 'nenhuma' } : { kind: 'falhou' })
    }
  }, [ligada])
  useEffect(() => {
    void ler()
  }, [ler])
  return { leitura, ler }
}
