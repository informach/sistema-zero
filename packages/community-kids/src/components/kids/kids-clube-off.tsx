import { CLUBE_OFF_BY_PARENT_MESSAGE } from '@sistemazero/core/parent-controls'
import { BookOpen, MessageCircleOff } from 'lucide-react'
import Link from 'next/link'
import { KidsRecado } from './kids-recado'
import { KidsMascot } from './mascot'

/**
 * O Clube dos Criadores desligado pelos responsáveis (aba Limites da área dos pais; Famílias e
 * Escolas, lote 17, regra adotada 71). O hub devolve o servidor fechado com `lockReason: 'parent'`
 * e a página mostra esta tela no lugar do teaser: o motivo é da família, então não há compra, nem
 * plano, nem convite a liberar o Clube.
 */
export function KidsClubeOffByParent() {
  return (
    <KidsRecado
      art={<KidsMascot expression="sleeping" className="kid-float size-24" />}
      chip="Combinado da família"
      chipIcon={MessageCircleOff}
      title="Clube dos Criadores"
      actions={
        <Link href="/trilhas" className="sz-btn-gradient">
          <BookOpen className="size-4" aria-hidden /> Ver as minhas trilhas
        </Link>
      }
    >
      <p>{CLUBE_OFF_BY_PARENT_MESSAGE}</p>
      <p className="text-[0.9375rem]">
        Essa é uma escolha da sua família. Se quiser voltar ao Clube, converse com seus
        responsáveis. Os seus cursos continuam abertos.
      </p>
    </KidsRecado>
  )
}
