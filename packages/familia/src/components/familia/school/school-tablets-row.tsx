import { School, Tablet } from 'lucide-react'

/**
 * Os tablets da escola na aba Aparelhos (lote F, F4): o filho entra neles com o crachá, só na escola.
 * A família não autoriza nem desliga esses tablets (é a escola que cuida deles), e o tempo neles não
 * entra no limite de casa.
 */
export function SchoolTabletsRow({ name }: { name: string }) {
  return (
    <section
      aria-label="Tablets da escola"
      className="sz-card mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 p-5"
    >
      <Tablet className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
      <span className="min-w-0 flex-1 basis-56">
        <span className="block font-bold">Tablets da escola</span>
        <span className="block text-muted-foreground text-sm">
          {name} entra com o crachá, só na escola. O tempo nos tablets da escola não entra no limite
          de casa.
        </span>
      </span>
      <span className="sz-chip sz-chip-acao">
        <School aria-hidden="true" />
        Da escola
      </span>
    </section>
  )
}
