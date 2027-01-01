import { Bloco } from '@/components/familia/estados'

// Chaves estáveis das aulas-fantasma.
const LESSON_KEYS = ['a', 'b', 'c', 'd', 'e']

/**
 * Esqueleto do curso (fallback de Suspense do Next), na forma da prancha Curso (Mesa da família,
 * lote 4): o caminho, o cabeçalho em cartão, a lista de aulas e a coluna de apoio ao lado.
 * `aria-busy` + sr-only.
 */
export default function CourseLoading() {
  return (
    <div aria-busy="true" className="sz-page flex flex-col gap-6 pt-6 pb-16 md:pt-8">
      <span className="sr-only" role="status">
        Carregando…
      </span>
      <Bloco className="h-6 w-40" />
      <div className="sz-card grid overflow-hidden p-0 md:grid-cols-[minmax(0,1fr)_13rem] xl:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="flex flex-col gap-4 bg-(--escuro) p-8 max-md:p-5">
          <Bloco className="h-6 w-48" />
          <Bloco className="h-11 w-3/4" />
          <Bloco className="h-5 w-full max-w-lg" />
          <Bloco className="h-2 w-full max-w-[29rem] rounded-full" />
          <Bloco className="h-11 w-64 rounded-[0.6rem]" />
        </div>
        <Bloco className="min-h-56 rounded-none lg:min-h-80" />
      </div>
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="sz-card flex flex-col gap-3 p-6">
          <Bloco className="h-8 w-32" />
          {LESSON_KEYS.map((key) => (
            <div key={key} className="flex items-center gap-3.5 border-border border-b px-3 py-3">
              <Bloco className="size-8 shrink-0 rounded-full" />
              <Bloco className="h-5 w-full max-w-xs" />
              <Bloco className="ml-auto h-9 w-20" />
            </div>
          ))}
        </div>
        <div className="sz-card flex flex-col gap-3 p-5">
          <Bloco className="h-6 w-48" />
          <Bloco className="h-24 w-full" />
          <Bloco className="h-11 w-full" />
        </div>
      </div>
    </div>
  )
}
