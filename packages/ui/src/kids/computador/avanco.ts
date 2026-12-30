import type { KeyboardEvent } from 'react'

/** O próprio botão (ou link) trata Enter. Segurar a tecla não pode saltar duas etapas. */
export const enterDaDigitacao = {
  'aria-keyshortcuts': 'Enter',
  'data-avanco-digitacao': '',
  onKeyDown(e: KeyboardEvent<HTMLElement>) {
    if (e.key === 'Enter' && (e.repeat || e.nativeEvent.isComposing)) e.preventDefault()
  },
} as const

/** Só a rodada recém-digitada entrega o foco. Não o roube ao reabrir ou se a criança
 * foi para outro cartão enquanto a resposta do servidor não vinha. */
export const avancoDaDigitacao = {
  ...enterDaDigitacao,
  ref(botao: HTMLElement | null) {
    if (!botao || botao.matches(':disabled, [aria-disabled="true"]')) return
    const rodada = document.activeElement
    if (!rodada?.matches('.kz-dig[data-fim]')) return
    const casa = rodada.closest('.kz-programa, .kz-missao-na-aula, .kz-jogo')
    if (!casa?.contains(botao)) return
    botao.focus()
    // O balão de acerto e a indicação de Enter podem mudar a altura do rodapé.
    requestAnimationFrame(() => {
      if (document.activeElement === botao) botao.scrollIntoView?.({ block: 'nearest' })
    })
  },
}
