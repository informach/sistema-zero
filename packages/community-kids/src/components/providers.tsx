'use client'

import { Zappy } from '@sistemazero/member-shell/components/kids'
import { StudioPreviewShellProvider } from '@sistemazero/studio/preview-shell'
import { type JeitoDoZappy, PecasDoKids } from '@sistemazero/ui/kids'
import { Toaster } from 'sonner'
import { ChamarAdulto } from './kids/moldura/chamar-adulto'

const chamarAdulto = ({ cheio }: { cheio?: boolean }) => <ChamarAdulto cheio={cheio} />
const zappy = (jeito: JeitoDoZappy) => <Zappy pose={jeito} />

/**
 * A cor da plataforma NÃO passa mais por aqui.
 *
 * Até 17/09/2026 este arquivo montava o `next-themes` com os dois temas (Padrão e Pink). Ele
 * saiu inteiro: o valor dele era do APARELHO (localStorage) enquanto a preferência é do PERFIL,
 * e o script de "no-flash" dele lê um armazenamento que o servidor não enxerga — era daí que
 * vinha o flash medido no F5. Hoje quem decide a cor é o servidor, que emite `data-sz-palette`
 * no `<html>` a partir de um espelho em cookie hidratado pelo proxy.
 */
export function Providers({
  children,
  previewShellUrl = null,
}: {
  children: React.ReactNode
  /** A casca canônica da prévia do Clássico, com entrega escolhida pelo servidor (`classicShellUrlForHost`). */
  previewShellUrl?: string | null
}) {
  return (
    <StudioPreviewShellProvider value={previewShellUrl}>
      <PecasDoKids chamarAdulto={chamarAdulto} zappy={zappy}>
        {children}
      </PecasDoKids>
      <Toaster position="top-right" richColors closeButton />
    </StudioPreviewShellProvider>
  )
}
