import { SystemLogo } from '@sistemazero/ui/system-logo'

/**
 * A barra marinho das boas-vindas (Mesa da família, lote 7, prancha `BoasVindas`): a logo e o lembrete sobre as preferências.
 */
export function BoasVindasTopo() {
  return (
    <header className="sz-palco">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-4 sm:px-10">
        <SystemLogo system="familia" surface="escuro" priority className="w-[10rem] sm:w-[12rem]" />
        <p className="m-0 text-(--muted-foreground) text-xs max-sm:hidden">
          Suas preferências podem ser alteradas em Conta.
        </p>
      </div>
    </header>
  )
}
