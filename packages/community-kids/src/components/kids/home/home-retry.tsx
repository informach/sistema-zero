'use client'

import { useRouter } from 'next/navigation'

export function HomeRetry({ className }: { className?: string }) {
  const router = useRouter()
  return (
    <button
      type="button"
      onClick={() => router.refresh()}
      className={className ?? 'inline-flex min-h-11 items-center font-bold underline'}
    >
      Tentar de novo
    </button>
  )
}
