import {
  type ComebackSubscriptionLike,
  comebackSubscriptionId as comebackSubscriptionIdFor,
  isAdultComunidadeSubscription,
} from '@sistemazero/member-shell/lib/subscription-comeback'
import { packageLockHref } from './package-lock'

/**
 * Qual assinatura de Compras ganha o "Conhecer o pacote da família" (a volta de quem tinha a antiga Comunidade): a mais recente da Comunidade
 * ADULTA, só se estiver Encerrada (a Cancelada ainda tem acesso até o fim do período pago). Com outra
 * adulta ativa, nenhuma. ⚠️ A view pública do payments não traz SKU nem slug da oferta, só o nome do
 * produto: a régua (`member-shell/lib/subscription-comeback`) exige "(adultos)" no nome, para uma
 * assinatura Kids da mesma conta ("Comunidade dos Criadores") não levar à oferta adulta.
 */
export function comebackSubscriptionId(subs: readonly ComebackSubscriptionLike[]): string | null {
  return comebackSubscriptionIdFor(subs, isAdultComunidadeSubscription)
}

/** O botão de um curso bloqueado: para onde leva, o rótulo e a frase que acompanha. */
export interface LockedCourseLink {
  href: string
  label: string
  note: string
}

/**
 * O botão de um curso que a conta ainda não tem: o cadeado que mostra valor (`/pacote`, mesma
 * aba), com o pacote da família, o crédito do curso avulso e, quando o curso tem página de venda,
 * a compra só dele. Sem o curso no catálogo, o cadeado geral.
 */
export function lockedCourseLink(
  course: { courseSlug: string } | null | undefined,
): LockedCourseLink {
  return {
    href: packageLockHref(
      course ? { kind: 'course', slug: course.courseSlug } : { kind: 'general' },
    ),
    label: 'Ver como abrir',
    note: 'Faz parte do pacote da família.',
  }
}
