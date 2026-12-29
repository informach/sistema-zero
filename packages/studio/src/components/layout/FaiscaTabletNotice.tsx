import { Ladrilho, Recado } from '@sistemazero/ui/kids'
import { Smartphone } from 'lucide-react'
import { type JSX, useEffect, useState } from 'react'
import { OuvirFrase } from '../OuvirFrase'

/**
 * Faísca: o tablet DEITADO, com o palco ao lado dos blocos. No tablet em pé, o Estúdio separa
 * Blocos e Jogo em abas, e a criança perde de vista o efeito do que montou, que é o centro do que
 * o guia pede para a faixa. Então o editor pede para deitar o tablet, com a figura e a voz
 * (prancha `EdDeite`). Só no estreito (`NarrowLayout`). Cobre a área de trabalho e deixa a barra
 * livre: dentro da aula é nela que fica o "Reduzir".
 *
 * Na folha, o aviso passa por cima das gavetas do Blockly (70) e fica por baixo dos painéis da
 * barra (80).
 */
// No celular a criança usa as abas Blocos e Jogo, inclusive em pé.
const PORTRAIT = '(min-width: 600px) and (orientation: portrait)'

function usePortrait(): boolean {
  const [portrait, setPortrait] = useState(
    () => typeof window !== 'undefined' && !!window.matchMedia?.(PORTRAIT).matches,
  )
  useEffect(() => {
    const query = window.matchMedia?.(PORTRAIT)
    if (!query) return
    const update = () => setPortrait(query.matches)
    update()
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])
  return portrait
}

export function FaiscaTabletNotice(): JSX.Element | null {
  if (!usePortrait()) return null
  return (
    <div className="sz-deite">
      <Recado
        falha
        figura={<Ladrilho icone={Smartphone} cor="azul" />}
        figuraEhZappy={false}
        titulo="Deite o tablet"
        ouvir={<OuvirFrase redondo={false} texto="Deite o tablet. Assim cabe tudo na tela." />}
      >
        Assim cabe tudo na tela.
      </Recado>
    </div>
  )
}
