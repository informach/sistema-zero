import type { CreativeToolId } from '@sistemazero/core/journey'
import { ChevronRight, Gamepad2, type LucideIcon } from 'lucide-react'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { TOOL_SIGNATURE } from '@/lib/tool-signature'

/**
 * O ícone do cartão é o da oficina (`TOOL_SIGNATURE`), salvo onde a tela-modelo mostra
 * o que ESTÁ dentro dela: os jogos do Estúdio levam o controle, e não o ladrilho da
 * oficina, que continua no cartão "Prontas para criar".
 */
const ICONE_DOS_TRABALHOS: Partial<Record<CreativeToolId, LucideIcon>> = {
  'estudio-completo': Gamepad2,
}

/**
 * Uma galeria da criança, vestindo a COR da oficina — a mesma do card no Criar. No
 * desenho das telas-modelo (11/09/2026) a cor é um ladrilho SÓLIDO ao lado do título
 * (ícone na tinta da oficina, escura no âmbar do Pensa), os trabalhos são pílulas
 * cinza-claras com a seta, e o link do rodapé é o azul dos links.
 */
export function CreatorGalleryCard({
  id,
  title,
  linkLabel,
  children,
  editable = true,
  href,
}: {
  id: CreativeToolId
  title: string
  linkLabel: string
  editable?: boolean
  href?: string
  children: ReactNode
}) {
  const oficina = TOOL_SIGNATURE[id]
  const Icone = ICONE_DOS_TRABALHOS[id] ?? oficina.icone
  return (
    <div className="kids-carta flex flex-col p-6">
      <h3 className="sz-display flex items-center gap-3 text-[1.375rem]">
        <span
          aria-hidden="true"
          className="grid size-10 shrink-0 place-items-center rounded-[0.625rem]"
          style={{ backgroundColor: oficina.fundo, color: oficina.fg }}
        >
          <Icone className="size-5" />
        </span>
        {title}
      </h3>
      <div className="flex-1">{children}</div>
      {/* 32px com mouse e 44px no toque: no modelo o link encosta nas pílulas (17px de
          tinta a tinta), e a altura de toque cheia só faz sentido para o dedo. */}
      {editable ? (
        <Link
          prefetch={false}
          href={href ?? oficina.href}
          className="inline-flex min-h-8 w-fit items-center gap-1 font-extrabold text-[0.9375rem] text-primary hover:underline any-pointer-coarse:min-h-11"
        >
          {linkLabel}
          <ChevronRight className="size-4" aria-hidden />
        </Link>
      ) : (
        <p className="mt-3 text-sm text-muted-foreground">
          Seu acervo continua guardado. A edição depende do acesso à ferramenta.
        </p>
      )}
    </div>
  )
}
