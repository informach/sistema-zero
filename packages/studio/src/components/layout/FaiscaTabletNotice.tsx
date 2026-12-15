import { type JSX, useEffect, useState } from 'react'

/**
 * Faísca: o tablet DEITADO, com o palco ao lado dos blocos. Em pé (e estreito), o Estúdio separa
 * Blocos e Jogo em abas, e a criança perde de vista o efeito do que montou, que é o centro do que
 * o guia pede para a faixa. Então o editor pede para deitar o tablet com uma figura (quem ainda
 * não lê entende pela figura; a frase é para o adulto).
 *
 * A8 da proposta do canvas da Faísca (15/12/2026): o aviso fica acima da paleta e do flyout do
 * Blockly (z-index 70 e 20 na folha dele; a busca do Estúdio usa 90). Com `z-50` as gavetas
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
    <div
      role="alert"
      className="absolute inset-0 z-[110] flex flex-col items-center justify-center gap-6 bg-sz-bg/95 p-8 text-center"
    >
      <svg viewBox="0 0 200 160" width="220" height="176" aria-hidden="true">
        {/* O tablet em pé, a seta que gira e o tablet deitado. */}
        <rect
          x="18"
          y="20"
          width="56"
          height="88"
          rx="10"
          fill="none"
          stroke="currentColor"
          strokeWidth="6"
          opacity="0.45"
        />
        <path
          d="M84 52c22-18 46-14 58 4"
          fill="none"
          stroke="#e8a317"
          strokeWidth="7"
          strokeLinecap="round"
        />
        <path
          d="M146 40l-2 20-19-4"
          fill="none"
          stroke="#e8a317"
          strokeWidth="7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <rect
          x="98"
          y="84"
          width="88"
          height="56"
          rx="10"
          fill="#e8a317"
          fillOpacity="0.15"
          stroke="#e8a317"
          strokeWidth="6"
        />
      </svg>
      <p className="text-xl font-extrabold text-sz-fg">Deite o tablet</p>
    </div>
  )
}
