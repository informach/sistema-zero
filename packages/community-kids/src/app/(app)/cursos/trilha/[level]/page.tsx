import { permanentRedirect } from 'next/navigation'

/** A trilha de um posto da Jornada (saiu com as trilhas por faixa): leva para as trilhas. */
export default function JourneyTrailPage(): never {
  permanentRedirect('/trilhas')
}
