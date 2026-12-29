'use client'

import { useLearningRequestInstance } from '@sistemazero/member-shell/lib/learning-request-instance'
import { useTeacherUnread } from '@sistemazero/member-shell/lib/teacher-unread'
import { usePathname } from 'next/navigation'
import { createContext, type ReactNode, useCallback, useContext, useState } from 'react'

const TeacherUnreadContext = createContext<number | null>(null)

/** Uma única leitura por documento/perfil alimenta os menus desktop e móvel. */
export function KidsTeacherUnreadProvider({
  viewerId,
  children,
}: {
  viewerId: string
  children: ReactNode
}) {
  return (
    <UnreadSource key={viewerId} viewerId={viewerId}>
      {children}
    </UnreadSource>
  )
}

function UnreadSource({ viewerId, children }: { viewerId: string; children: ReactNode }) {
  const pathname = usePathname()
  const [ended, setEnded] = useState(false)
  const onSessionChange = useCallback(() => setEnded(true), [])
  useLearningRequestInstance(`teacher-unread:${viewerId}`, onSessionChange)
  const count = useTeacherUnread(`${viewerId}:${pathname}`, !ended)
  return (
    <TeacherUnreadContext.Provider value={ended ? null : count}>
      {children}
    </TeacherUnreadContext.Provider>
  )
}

/** Prévia sem provedor não inicia rede nem afirma que existem recados não lidos. */
export function useKidsTeacherUnread() {
  return useContext(TeacherUnreadContext)
}
