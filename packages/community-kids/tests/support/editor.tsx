import { mock } from 'bun:test'

/**
 * O editor rico vira uma caixa de texto com o mesmo nome acessível: o de verdade não recebe
 * digitação no happy-dom. `mock.module` vale para a rodada inteira, então o duplo espalha o módulo
 * real e troca só o `RichEditor`. Importe antes das telas.
 */
const deVerdade = await import('@sistemazero/member-shell/components/rich-editor')
mock.module('@sistemazero/member-shell/components/rich-editor', () => ({
  ...deVerdade,
  RichEditor: ({
    value,
    onChange,
    ariaLabel,
  }: {
    value: string
    onChange: (next: string) => void
    ariaLabel: string
  }) => (
    <textarea
      aria-label={ariaLabel}
      value={value}
      onChange={(event) => onChange(event.target.value)}
    />
  ),
}))
