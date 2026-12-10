import { permanentRedirect } from 'next/navigation'

/**
 * As Maestrias eram da Jornada do Criador, que saiu com as trilhas por faixa (U1): o endereço antigo
 * (favoritos, links de recado) leva para as trilhas.
 */
export default function MaestriasPage(): never {
  permanentRedirect('/trilhas')
}
