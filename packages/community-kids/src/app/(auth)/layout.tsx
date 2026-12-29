import type { ReactNode } from 'react'
import { PortaDoKids } from '@/components/kids/entrada/porta'

export default function AuthLayout({ children }: { children: ReactNode }) {
  return <PortaDoKids>{children}</PortaDoKids>
}
