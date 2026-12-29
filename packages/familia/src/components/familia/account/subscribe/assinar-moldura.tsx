import { SystemLogo } from '@sistemazero/ui/system-logo'
import { ArrowLeft } from 'lucide-react'
import Link from 'next/link'

/** O cabeçalho branco com a logo e "Voltar", e o título da página. */
export function AssinarMoldura({ volta, children }: { volta: string; children: React.ReactNode }) {
  return (
    <>
      <header className="border-b border-border bg-card">
        <div className="flex w-full flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-3 sm:px-10">
          <SystemLogo
            system="familia"
            surface="claro"
            priority
            className="w-[9rem] sm:w-[13.5rem]"
          />
          <Link prefetch={false} href={volta} className="sz-btn-quiet ml-auto min-h-11">
            <ArrowLeft aria-hidden className="size-4" />
            <span>Voltar</span>
          </Link>
        </div>
      </header>
      <main
        id="conteudo"
        className="mx-auto flex w-full max-w-[64rem] flex-col gap-6 px-4 py-8 sm:px-8"
      >
        <div className="flex flex-col gap-1.5">
          <p className="sz-kicker text-(--parte-conta)">Conta</p>
          <h1 className="sz-h1">Assinatura da família</h1>
          <p className="sz-lead">Estude no Família e adicione as crianças ao Kids quando quiser.</p>
        </div>
        {children}
      </main>
    </>
  )
}
