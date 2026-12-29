import { Bloco } from '@/components/familia/estados'

// Chaves estáveis dos cards-fantasma (evita usar o índice do array como key).
const CARD_KEYS = ['s1', 's2', 's3']

/**
 * Esqueleto de carregamento das páginas (fallback de Suspense do Next, enquanto o Server Component
 * busca os dados): o padrão "Carregando" da prancha `Estados` (Mesa da família, lote 7), com os
 * blocos do `Bloco` (sem pulso com "Menos movimento"). A faixa do topo e a grade de cartões no
 * tamanho das páginas prontas. `aria-busy` + aviso sr-only.
 */
export default function AppLoading() {
  return (
    <div aria-busy="true">
      <span className="sr-only" role="status">
        Carregando…
      </span>
      <div className="sz-band">
        <div className="sz-page flex flex-col gap-3 pt-10 pb-9 md:pt-12 md:pb-11">
          <Bloco className="h-5 w-56 max-w-full" />
          <Bloco className="h-11 w-96 max-w-full" />
          <Bloco className="h-6 w-[28rem] max-w-full" />
        </div>
      </div>
      <div className="sz-page grid gap-5 pt-10 pb-16 sm:grid-cols-2 lg:grid-cols-3">
        {CARD_KEYS.map((key) => (
          <div key={key} className="sz-card-sm overflow-hidden">
            <Bloco className="aspect-video w-full rounded-none" />
            <div className="flex flex-col gap-3 p-5">
              <Bloco className="h-6 w-3/4" />
              <Bloco className="h-5 w-1/2" />
              <Bloco className="h-3 w-full rounded-full" />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
