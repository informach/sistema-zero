'use client'
import {
  type PlatformActivityProps,
  type PlatformActivityScreens,
  PlatformScreens,
} from '@sistemazero/member-shell/components/platform-activity'
import { Component, type ComponentType, lazy, type ReactNode, Suspense, useState } from 'react'
import type { Suggestion } from '../course-tools/profiles'
import { ChildSuggestions } from './suggestions'

class Boundary extends Component<{ children: ReactNode; retry: () => void }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    return this.state.failed ? (
      <div role="alert">
        Não deu pra abrir a atividade agora.{' '}
        <button className="sz-btn-outline" type="button" onClick={this.props.retry}>
          Tentar de novo
        </button>
      </div>
    ) : (
      this.props.children
    )
  }
}
function screen(load: () => Promise<{ default: ComponentType<PlatformActivityProps> }>) {
  return function Screen(props: PlatformActivityProps) {
    const [{ attempt, Page }, set] = useState(() => ({ attempt: 0, Page: lazy(load) }))
    return (
      <Boundary
        key={attempt}
        retry={() => set(({ attempt }) => ({ attempt: attempt + 1, Page: lazy(load) }))}
      >
        <Suspense
          fallback={
            <div style={{ minHeight: 420 }} role="status">
              Abrindo atividade…
            </div>
          }
        >
          <Page {...props} />
        </Suspense>
      </Boundary>
    )
  }
}
const screens: PlatformActivityScreens = {
  'tres-jeitos-de-ajudar': screen(() => import('./tres-jeitos-de-ajudar')),
  'o-que-entrou-em-acao': screen(() => import('./o-que-entrou-em-acao')),
}
export function FamilyActivities({
  children,
  suggestions = [],
}: {
  children: ReactNode
  suggestions?: Suggestion[]
}) {
  return (
    <ChildSuggestions.Provider value={suggestions}>
      <PlatformScreens.Provider value={screens}>{children}</PlatformScreens.Provider>
    </ChildSuggestions.Provider>
  )
}
