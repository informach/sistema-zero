'use client'

import type { MoldeDoVestuario } from '@sistemazero/arquipelago-contracts'
import { useRef } from 'react'
import { toast } from 'sonner'
import type { AvatarReturnPath } from '../../../lib/avatar-return'
import { ADULT_AVATAR_EXIT_UNSAVED, AVATAR_MESSAGES } from '../skin'
import { AdultAvatarConfigurator } from './configurator-adult'
import { SeasonalAvatarChoices } from './seasonal-choices'
import { useAvatarEditor } from './use-avatar-editor'

/**
 * A porta da tela ADULTA do configurador: a mesma lógica do Kids (`use-avatar-editor`) com a tela
 * adulta. Mora num módulo à parte para o Kids, que carrega só o `configurator`, não a baixar.
 */
export function AdultAvatarConfiguratorEntry({
  dark,
  returnTo,
  onReturn,
  festa,
}: {
  dark: boolean
  returnTo: AvatarReturnPath
  onReturn?: (saved: boolean) => void
  festa?: MoldeDoVestuario['festa']
}) {
  const editor = useAvatarEditor({ messages: AVATAR_MESSAGES.adult, community: 'adult' })
  // Sair = gravar o que falta e só então navegar. Navegação DURA (não `router.push`): a foto nova
  // aparece no menu e na barra, que moram no layout e não são relidos numa navegação SPA. Se a
  // gravação falhar, a tela avisa e fica; o segundo toque sai assim mesmo.
  const sairMesmoAssim = useRef(false)
  const sair = async () => {
    if (editor.busy || editor.photoBusy) return
    const fim = await editor.finishBeforeExit()
    if (!fim.ok && !sairMesmoAssim.current) {
      sairMesmoAssim.current = true
      toast.error(ADULT_AVATAR_EXIT_UNSAVED)
      return
    }
    if (onReturn) onReturn(fim.saved)
    else window.location.assign(returnTo)
  }
  return (
    <AdultAvatarConfigurator
      editor={editor}
      returnTo={returnTo}
      onExit={() => void sair()}
      embedded={Boolean(onReturn)}
      seasonalChoices={
        festa ? (
          <SeasonalAvatarChoices
            festa={festa}
            owned={editor.owned}
            disabled={Boolean(editor.busy)}
            onSelect={editor.chooseById}
          />
        ) : null
      }
      dark={dark}
    />
  )
}
