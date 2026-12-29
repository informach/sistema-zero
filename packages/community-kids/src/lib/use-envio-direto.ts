'use client'
import { useSyncExternalStore } from 'react'

// Apenas apresentação. A decisão sobre cada envio continua nos serviços.
const subscribe = () => () => {}
export const useEnvioDireto = () =>
  useSyncExternalStore(
    subscribe,
    () => window.location.hostname === 'community-kids-staging.up.railway.app',
    () => false,
  )
