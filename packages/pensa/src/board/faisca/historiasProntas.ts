/**
 * As histórias prontas do "Começar de uma história" (galeria da Faísca, decisão 2, 19/12/2026,
 * canvas "Galerias do Pensa e do Molda da Faísca"). Cada uma é um quadro da Faísca com os cinco
 * lugares cheios, só com figuras, lugares e ações que o Pensa da Faísca já tem. Escolher cria uma
 * ideia NOVA com ela; a criança troca o que quiser.
 */
import {
  FAISCA_DEFAULT_TITLE,
  faiscaAction,
  faiscaStoryTitle,
  faiscaTitleIsAuto,
  type PensaBoardDocument,
  pensaFaiscaSummary,
} from '@sistemazero/core/pensa'
import { faiscaActionCaption, faiscaEmptyBoard, faiscaSlots, setFaiscaItem } from './model'

export interface FaiscaHistoriaPronta {
  id: string
  quem: string
  onde: string
  /** As ações de Primeiro, Depois e No final (`FAISCA_ACTIONS`). */
  passos: readonly [string, string, string]
}

export const FAISCA_HISTORIAS_PRONTAS: readonly FaiscaHistoriaPronta[] = [
  { id: 'sapo-lagoa', quem: 'sapo', onde: 'lagoa', passos: ['pular', 'encontrar', 'feliz'] },
  { id: 'gato-praia', quem: 'gato', onde: 'praia', passos: ['andar', 'som', 'estrela'] },
  { id: 'foguete-noite', quem: 'foguete', onde: 'noite', passos: ['aparecer', 'crescer', 'sumir'] },
  {
    id: 'cachorro-floresta',
    quem: 'cachorro',
    onde: 'floresta',
    passos: ['andar', 'triste', 'feliz'],
  },
]

/** O nome da história ("O sapo na lagoa"): o mesmo que a ideia ganha. */
export function nomeDaHistoria(historia: FaiscaHistoriaPronta): string {
  return faiscaStoryTitle({ quem: historia.quem, onde: historia.onde })
}

/** O rótulo de cada passo ("Pular", "Ir até", "Ficar feliz"). */
export function passosDaHistoria(historia: FaiscaHistoriaPronta): string[] {
  return historia.passos.map((id) => faiscaAction(id)?.label ?? id)
}

/** O quadro da história: os cinco lugares cheios, com o nome que nasce dela. */
export function quadroDaHistoria(historia: FaiscaHistoriaPronta): PensaBoardDocument {
  let doc = faiscaEmptyBoard(FAISCA_DEFAULT_TITLE)
  const colocar = (
    slot: 'quem' | 'onde' | 'primeiro' | 'depois' | 'final',
    input: { figure?: string; action?: string },
  ) => {
    const view = faiscaSlots(doc)
    if (!view) throw new Error('quadro da Faísca torto')
    const who = view.items.quem
    const caption = input.action ? faiscaActionCaption(input.action, who) : ''
    doc = setFaiscaItem(doc, view, slot, { ...input, caption }).doc
  }
  colocar('quem', { figure: historia.quem })
  colocar('onde', { figure: historia.onde })
  colocar('primeiro', { action: historia.passos[0] })
  colocar('depois', { action: historia.passos[1] })
  colocar('final', { action: historia.passos[2] })
  return { ...doc, title: nomeDaHistoria(historia) }
}

/**
 * O nome que acompanha a história (decisão 3, 19/12/2026): enquanto o nome ainda é o automático
 * ("Minha ideia" ou o que a história de antes daria), ele vira o da história de agora ("O gato na
 * praia"). O nome que alguém escreveu fica. Devolve o MESMO documento quando nada muda.
 */
export function comNomeDaHistoria(
  antes: PensaBoardDocument | null,
  depois: PensaBoardDocument,
): PensaBoardDocument {
  const anterior = antes ? pensaFaiscaSummary(antes) : null
  if (!faiscaTitleIsAuto(depois.title, anterior)) return depois
  const titulo = faiscaStoryTitle(pensaFaiscaSummary(depois))
  return titulo === depois.title ? depois : { ...depois, title: titulo }
}
