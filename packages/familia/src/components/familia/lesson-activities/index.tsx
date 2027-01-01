'use client'
import type { ToolGate } from '@sistemazero/core/course-tools'
import {
  type PlatformActivityProps,
  type PlatformActivityScreens,
  PlatformScreens,
} from '@sistemazero/member-shell/components/platform-activity'
import { Component, type ComponentType, lazy, type ReactNode, Suspense, useState } from 'react'
import type { Suggestion } from '../course-tools/profiles'
import { ChildSuggestions, GameGate } from './suggestions'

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
  'o-esconderijo-do-filhote': screen(() => import('./o-esconderijo-do-filhote')),
  'atelie-de-ideias': screen(() => import('./atelie-de-ideias')),
  'tres-jeitos-de-ajudar': screen(() => import('./tres-jeitos-de-ajudar')),
  'o-que-treinar': screen(() => import('./o-que-treinar')),
  'assiste-comigo': screen(() => import('./assiste-comigo')),
  'uma-rodada-do-seu-lado': screen(() => import('./uma-rodada-do-seu-lado')),
  'quem-ta-do-outro-lado': screen(() => import('./quem-ta-do-outro-lado')),
  'da-pra-concluir-isso': screen(() => import('./da-pra-concluir-isso')),
  'o-que-entrou-em-acao': screen(() => import('./o-que-entrou-em-acao')),
}
export function FamilyActivities({
  children,
  suggestions = [],
  gate,
}: {
  children: ReactNode
  gate?: ToolGate
  suggestions?: Suggestion[]
}) {
  return (
    <ChildSuggestions.Provider value={suggestions}>
      <GameGate.Provider value={gate}>
        <PlatformScreens.Provider value={screens}>{children}</PlatformScreens.Provider>
      </GameGate.Provider>
    </ChildSuggestions.Provider>
  )
}
