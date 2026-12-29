'use client'

import { Gamepad2, Loader2, UserRound } from 'lucide-react'
import { type ComponentType, createContext, type PropsWithChildren, useContext } from 'react'
import { cn } from '../../lib/cn'

type MascotProps = { expression?: 'thinking' | 'celebrating' | 'sleeping'; className?: string }
type AvatarProps = { photoUrl?: string | null; size?: 'lg'; className?: string }
export interface CosmeticsPresentation {
  Mascot: ComponentType<MascotProps>
  Avatar: ComponentType<AvatarProps>
}
const Context = createContext<CosmeticsPresentation>({
  Mascot: ({ className, expression }) =>
    expression === 'thinking' ? (
      <Loader2 aria-hidden="true" className={cn('size-8 motion-safe:animate-spin', className)} />
    ) : (
      <Gamepad2 aria-hidden="true" className={className} />
    ),
  Avatar: ({ photoUrl, className }) =>
    photoUrl ? (
      <img src={photoUrl} alt="Seu avatar" className={cn('rounded-full', className)} />
    ) : (
      <UserRound aria-label="Seu avatar" className={className} />
    ),
})
export function CosmeticsPresentationProvider({
  value,
  children,
}: PropsWithChildren<{ value: CosmeticsPresentation }>) {
  return <Context.Provider value={value}>{children}</Context.Provider>
}
// Compatibility names stay inside the extracted renderers; the host supplies their presentation.
export function KidsMascot(props: MascotProps) {
  const { Mascot } = useContext(Context)
  return <Mascot {...props} />
}
export function KidsAvatar(props: AvatarProps) {
  const { Avatar } = useContext(Context)
  return <Avatar {...props} />
}
