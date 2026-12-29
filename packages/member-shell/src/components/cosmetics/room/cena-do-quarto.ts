'use client'

import dynamic from 'next/dynamic'

/** O quarto em 3D, baixado só quando a tela abre. */
export const CenaDoQuarto = dynamic(
  () => import('./morada-room-scene').then((module) => module.MoradaRoomScene),
  { ssr: false },
)
