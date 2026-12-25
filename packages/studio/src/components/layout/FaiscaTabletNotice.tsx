import { Ladrilho, Recado } from '@sistemazero/ui/kids'
import { Smartphone } from 'lucide-react'
import { type JSX, useEffect, useState } from 'react'
import { OuvirFrase } from '../OuvirFrase'

/**
 * Faísca: o tablet DEITADO, com o palco ao lado dos blocos. Em pé (e estreito), o Estúdio separa
 * Blocos e Jogo em abas, e a criança perde de vista o efeito do que montou, que é o centro do que
 * o guia pede para a faixa. Então o editor pede para deitar o tablet, com a figura e a voz
 * (prancha `EdDeite`). Cobre só o Estúdio: dentro da aula, o resto da página continua livre.
 *
 * A8 da proposta do canvas da Faísca (15/12/2026): o aviso fica acima da paleta e do flyout do
 * Blockly (z-index 70 e 20 na folha dele; a busca do Estúdio usa 90). Com 50, as gavetas
 * pintavam por cima do aviso e o toque nelas não fazia nada.
 */
const PORTRAIT = '(orientation: portrait)'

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

export function FaiscaTabletNotice({ narrow }: { narrow: boolean }): JSX.Element | null {
  const portrait = usePortrait()
  if (!narrow || !portrait) return null
  return (
    <div className="sz-deite">
      <Recado
        falha
        figura={<Ladrilho icone={Smartphone} cor="azul" />}
        figuraEhZappy={false}
        titulo="Deite o tablet"
        ouvir={<OuvirFrase texto="Deite o tablet. Assim cabe tudo na tela." />}
      >
        Assim cabe tudo na tela.
      </Recado>
    </div>
  )
}
