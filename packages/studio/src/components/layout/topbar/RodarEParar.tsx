import { Botao, IconeParar } from '@sistemazero/ui/kids'
import { Play, RotateCw } from 'lucide-react'
import type { JSX } from 'react'
import { useShallow } from 'zustand/react/shallow'
import { proRunLabelKey, useProRun, useProRunApi } from '../../../state/proRun'
import { useT } from '../../../studio/i18n'

/** Roda e traz o jogo à vista: o palco escondido, ou a aba dele no celular. */
function useRodar() {
  const api = useProRunApi()
  return () => {
    const { actions, revealStage } = api.getState()
    actions?.run()
    revealStage?.()
  }
}

function useComoRoda() {
  return useProRun(
    useShallow((s) => ({
      chave: proRunLabelKey(s.state ? { phase: s.state.phase, held: s.state.held === true } : null),
      podeRodar: Boolean(s.actions && s.state?.canRun),
      podeParar: Boolean(s.actions && s.state?.canStop),
    })),
  )
}

/** O Rodar do Construtor em diante: azul, com o play. Também flutua por cima dos blocos no celular. */
export function BotaoDeRodar({ className, alvo = true }: { className?: string; alvo?: boolean }) {
  const t = useT()
  const rodar = useRodar()
  const { chave, podeRodar } = useComoRoda()
  return (
    <Botao
      papel="projeto"
      icone={chave === 'run.runAgain' ? RotateCw : Play}
      className={className}
      data-live-target={alvo ? 'studio-run' : undefined}
      disabled={!podeRodar}
      onClick={rodar}
    >
      {t(chave)}
    </Botao>
  )
}

/**
 * Rodar e Parar do design system, do Construtor em diante: na barra do alto e, no celular, embaixo
 * do jogo. O Parar fica sempre à vista e acende quando o jogo roda. `alvo`: carrega os
 * `data-live-target` do cursor da professora (só um par por vez pode tê-los).
 */
export function RodarEParar({ alvo = true }: { alvo?: boolean }): JSX.Element {
  const t = useT()
  const api = useProRunApi()
  const { podeParar } = useComoRoda()
  return (
    <fieldset className="sz-rodar">
      <legend className="sr-only">{t('run.controls')}</legend>
      <BotaoDeRodar alvo={alvo} />
      <Botao
        papel="tirar"
        icone={IconeParar}
        data-live-target={alvo ? 'studio-stop' : undefined}
        disabled={!podeParar}
        onClick={() => api.getState().actions?.stop()}
      >
        {t('run.stop')}
      </Botao>
    </fieldset>
  )
}
