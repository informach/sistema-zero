import type { JSX } from 'react'
import { primeSpeech, speak } from '../../core/deviceSpeech'
import { useStudioHostChrome } from '../../studio/host-chrome'

/** O alto-falante de linha (o mesmo traço dos ícones da galeria). */
export function IconeOuvir({ size = 24 }: { size?: number }): JSX.Element {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M11 5 6 9H2v6h4l5 4V5z" />
      <path d="M15.5 8.5a5 5 0 0 1 0 7" />
      <path d="M19 5a10 10 0 0 1 0 14" />
    </svg>
  )
}

/**
 * O "Ouvir" da galeria da Faísca: o do host (a voz do Zappy no Kids) ou, sem host, um botão com a
 * voz do aparelho. `textoLivre` = texto escrito pela criança (o nome de um jogo): nunca vai ao
 * serviço de voz (o host cuida disso; aqui a voz do aparelho sempre).
 */
export function FaiscaListen({
  textos,
  rotulo = 'Ouvir',
  textoLivre = false,
  compacto = false,
  className = '',
}: {
  textos: readonly string[]
  rotulo?: string
  textoLivre?: boolean
  compacto?: boolean
  className?: string
}): JSX.Element {
  const host = useStudioHostChrome()
  const pele = `fx-ouvir sz-fx-ouvir${compacto ? ' sz-fx-ouvir--compacto' : ''}${className ? ` ${className}` : ''}`
  if (host?.listen)
    return <>{host.listen({ textos, rotulo, textoLivre, compacto, className: pele })}</>
  return (
    <button
      type="button"
      className={pele}
      aria-label={rotulo}
      onClick={() => {
        primeSpeech()
        speak(textos.join(' '))
      }}
    >
      <IconeOuvir size={compacto ? 22 : 24} />
      {compacto ? null : <span>Ouvir</span>}
    </button>
  )
}
