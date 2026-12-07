import {
  SCHOOL_AI_CHAT_REASON_LABELS,
  type SchoolAiChatReason,
} from '@sistemazero/core/institutions'
import { BookOpen, MessageCircleOff } from 'lucide-react'
import Link from 'next/link'
import { KidsRecado } from './kids-recado'
import { KidsMascot } from './mascot'

/**
 * O Pensa com a conversa com o Zappy desligada. Pelos responsáveis (aba Limites da área dos pais;
 * Famílias e Escolas, lote 2) ou, com `schoolReason`, pela regra do Zappy da escola (Sistema Zero
 * Escola, revisão da E6), com a frase do core que diz o motivo. O motivo é da família ou da escola,
 * não um posto que falta: o recado não manda continuar a Jornada.
 */
export function KidsPensaAiOff({ schoolReason }: { schoolReason?: SchoolAiChatReason } = {}) {
  return (
    <KidsRecado
      art={<KidsMascot expression="sleeping" className="kid-float size-24" />}
      chip={schoolReason ? 'Combinado da escola' : 'Combinado da família'}
      chipIcon={MessageCircleOff}
      title="A conversa com o Zappy está desligada"
      actions={
        <Link href="/trilhas" className="sz-btn-gradient">
          <BookOpen className="size-4" aria-hidden /> Ver as minhas trilhas
        </Link>
      }
    >
      {schoolReason ? (
        <>
          <p>
            {SCHOOL_AI_CHAT_REASON_LABELS[schoolReason]} O Pensa usa essa conversa para montar as
            missões do seu jogo.
          </p>
          <p className="text-[0.9375rem]">Os seus cursos continuam abertos.</p>
        </>
      ) : (
        <>
          <p>
            Seus responsáveis desligaram a conversa com o Zappy por enquanto, e o Pensa usa essa
            conversa para montar as missões do seu jogo.
          </p>
          <p className="text-[0.9375rem]">
            Se quiser usar o Pensa, converse com eles. Os seus cursos continuam abertos.
          </p>
        </>
      )}
    </KidsRecado>
  )
}
