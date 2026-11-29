import { BookOpen, MessageCircleOff } from 'lucide-react'
import Link from 'next/link'
import { KidsRecado } from './kids-recado'
import { KidsMascot } from './mascot'

/**
 * O Pensa com a conversa com o Zappy desligada pelos responsáveis (aba Limites da área dos pais;
 * Famílias e Escolas, lote 2). O motivo é da família, não um posto que falta: o recado não manda
 * continuar a Jornada.
 */
export function KidsPensaAiOff() {
  return (
    <KidsRecado
      art={<KidsMascot expression="sleeping" className="kid-float size-24" />}
      chip="Combinado da família"
      chipIcon={MessageCircleOff}
      title="A conversa com o Zappy está desligada"
      actions={
        <Link href="/cursos" className="sz-btn-gradient">
          <BookOpen className="size-4" aria-hidden /> Ver os meus cursos
        </Link>
      }
    >
      <p>
        Seus responsáveis desligaram a conversa com o Zappy por enquanto, e o Pensa usa essa
        conversa para montar as missões do seu jogo.
      </p>
      <p className="text-[0.9375rem]">
        Se quiser usar o Pensa, converse com eles. Os seus cursos continuam abertos.
      </p>
    </KidsRecado>
  )
}
