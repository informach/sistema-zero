'use client'

import { useEffect } from 'react'
import { FAMILY_LOCKED_PATH, onFamilyLock } from '@/lib/family-lock'

/**
 * Montado na casca logada do Família: quando OUTRA aba entrega o aparelho à criança, esta sai da
 * área adulta na hora (`replace`, para o voltar do navegador não reabrir a página com os dados).
 */
export function FamilyLockListener() {
  useEffect(() => onFamilyLock(() => window.location.replace(FAMILY_LOCKED_PATH)), [])
  return null
}
