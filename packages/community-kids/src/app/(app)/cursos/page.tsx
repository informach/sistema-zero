import { permanentRedirect } from 'next/navigation'

/**
 * O mapa de cursos da Jornada do Criador saiu com as trilhas por faixa (U1): os cursos são abertos a
 * partir das trilhas. As páginas de cada curso (`/cursos/<slug>`) continuam.
 */
export default function CursosPage(): never {
  permanentRedirect('/trilhas')
}
