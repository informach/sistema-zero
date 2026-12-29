import type { PensaBoardDocument } from '@sistemazero/core/pensa'
import { faiscaEmptyBoard } from './faisca/model'

/**
 * O quadro que a Faísca recebe ao começar uma ideia nova: nunca a tela vazia. Desde o redesenho
 * de 15/12/2026 (canvas "Pensa Faísca"), são os cinco lugares fixos (Quem?, Onde?, Primeiro,
 * Depois e No final), cada um um grupo marcado `faisca:<lugar>`, sem ligações: a ordem é a dos
 * lugares. A criança põe uma figura, uma ação, um desenho ou um balão em cada lugar
 * (`board/faisca`).
 */
export function faiscaStarterBoard(): PensaBoardDocument {
  return faiscaEmptyBoard()
}
