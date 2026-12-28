import { type KeyboardEvent, useState } from 'react'

// Tab entra e sai da malha. As setas percorrem as células sem alterar o desenho.
export function useGrade(lado: number) {
  const [atual, marcar] = useState(0)
  return (i: number) => ({
    tabIndex: atual === i ? 0 : -1,
    onFocus: () => marcar(i),
    onKeyDown(e: KeyboardEvent<HTMLButtonElement>) {
      if (e.altKey || e.metaKey || e.ctrlKey) return
      const coluna = i % lado
      const destino: Record<string, number> = {
        ArrowLeft: coluna > 0 ? i - 1 : i,
        ArrowRight: coluna < lado - 1 ? i + 1 : i,
        ArrowUp: i - lado,
        ArrowDown: i + lado,
        Home: i - coluna,
        End: i - coluna + lado - 1,
      }
      const j = destino[e.key]
      if (j === undefined) return
      e.preventDefault()
      if (j < 0 || j >= lado * lado) return
      const cell = e.currentTarget.parentElement?.children.item(j)
      if (cell instanceof HTMLButtonElement) cell.focus()
    },
  })
}
