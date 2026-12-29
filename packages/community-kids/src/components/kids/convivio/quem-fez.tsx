'use client'

import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import { cn } from '@/lib/cn'
import { KidsAvatar } from '../kids-avatar'
import { type AuthorItem, authorText } from '../space-author'

/** O Ouvir do que uma pessoa escreveu: fica na voz do aparelho, nunca vai ao serviço de voz. */
export function OuvirTexto({ texto, rotulo = 'Ouvir' }: { texto: string; rotulo?: string }) {
  return <ZappyOuvirButton textos={[texto]} rotulo={rotulo} textoLivre compacto />
}

/** O nome público de quem fez; `null` quando a pessoa não tem um. */
export const nomeDeQuem = (item: AuthorItem) => item.authorDisplayName?.trim() || null

/** O personagem de quem fez ou escreveu, ou a primeira letra do nome. O tamanho vem de quem usa. */
export function Rosto({
  item,
  viewerId,
  className,
}: {
  item: AuthorItem
  viewerId: string
  className?: string
}) {
  return (
    <KidsAvatar
      photoUrl={item.authorAvatarUrl}
      name={nomeDeQuem(item)}
      label={`Personagem de ${authorText(item, viewerId)}`}
      className={cn('size-(--fx-ouvir)', className)}
    />
  )
}
