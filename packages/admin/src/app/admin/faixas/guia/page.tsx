import { AGE_BAND_DEFINITIONS, AGE_BANDS, isAgeBand } from '@sistemazero/core/age-bands'
import { Button } from '@sistemazero/ui/button'
import { Input } from '@sistemazero/ui/input'
import Link from 'next/link'
import { AdminHeader } from '@/components/admin/admin-header'
import { PedagogicalGuideReference } from '@/components/admin/pedagogical-guide-reference'
import { getSession } from '@/server/session'
import { FAIXAS_COMMUNITY, FaixasHeader, Panel } from '../faixas-shared'

export const metadata = { title: 'Referencial pedagógico por faixa' }

export default async function GuidePage({
  searchParams,
}: {
  searchParams: Promise<{ faixa?: string; busca?: string }>
}) {
  const params = await searchParams
  const teacher = (await getSession())?.role === 'professor'
  const band = isAgeBand(params.faixa) ? params.faixa : 'faisca'
  const query = typeof params.busca === 'string' ? params.busca.trim().slice(0, 200) : ''
  return (
    <div className="space-y-6">
      {teacher ? (
        <AdminHeader
          title="Referencial pedagógico"
          description="Orientações para planejar tarefas e acompanhar a aprendizagem em cada faixa."
          community={FAIXAS_COMMUNITY}
        />
      ) : (
        <FaixasHeader />
      )}
      <Panel title="Referencial pedagógico">
        <nav aria-label="Faixa do referencial" className="mb-4 flex flex-wrap gap-2">
          {AGE_BANDS.map((value) => (
            <Link
              key={value}
              href={`?faixa=${value}`}
              aria-current={value === band ? 'page' : undefined}
              className={`rounded-lg border border-border px-3 py-2 text-sm font-semibold ${value === band ? 'bg-muted' : ''}`}
            >
              {AGE_BAND_DEFINITIONS[value].defaultName}
            </Link>
          ))}
        </nav>
        <h2 className="mb-2 font-display text-xl font-bold">
          {AGE_BAND_DEFINITIONS[band].defaultName} · {AGE_BAND_DEFINITIONS[band].ageLabel}
        </h2>
        <p className="mb-4 text-sm text-muted-foreground">
          Faixa pela idade orienta a oferta e as proteções. A faixa da turma pode orientar a
          proposta pedagógica. Dificuldade e apoios são definidos para a tarefa observada.
        </p>
        <form className="mb-6 flex flex-wrap items-end gap-3">
          <input type="hidden" name="faixa" value={band} />
          <label className="grid gap-1 text-sm font-semibold">
            Buscar nas orientações desta faixa
            <Input name="busca" defaultValue={query} maxLength={200} />
          </label>
          <Button type="submit" variant="outline">
            Buscar
          </Button>
          {teacher ? null : (
            <>
              <Link href="/admin/faixas/matriz" className="py-2 text-sm underline">
                Consultar trilhas
              </Link>
              <Link href="/admin/faixas/cobertura" className="py-2 text-sm underline">
                Consultar cobertura curricular
              </Link>
            </>
          )}
        </form>
        <PedagogicalGuideReference band={band} query={query} />
      </Panel>
    </div>
  )
}
