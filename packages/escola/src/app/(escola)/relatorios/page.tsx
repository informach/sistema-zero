import { RelatoriosView, type ReportTab } from '@/components/screens/relatorios-screen'
import { defaultPeriod } from '@/lib/school-report'
import { requireEscolaSection } from '@/server/escola'
import { loadSchoolReport, readPeriod } from '@/server/report'
import { currentYear, readClasses, readYears } from '@/server/school-reads'
import { shell } from '@/server/shell'
import { isUuid } from '@/server/space-bff'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Relatórios' }

type Search = Record<'turma' | 'de' | 'ate' | 'aba', string | string[] | undefined>
const TABS: readonly ReportTab[] = ['uso', 'habilidades']

/** G12 Relatórios (gestão e coordenação): a turma e o período no endereço. */
export default async function RelatoriosPage({ searchParams }: { searchParams: Promise<Search> }) {
  const access = await requireEscolaSection('relatorios')
  if (!access) return null
  const id = access.link.institutionId
  const params = await searchParams
  const text = (v: string | string[] | undefined) => (typeof v === 'string' ? v : null)
  const tab = (TABS as readonly string[]).includes(text(params.aba) ?? '')
    ? (text(params.aba) as ReportTab)
    : 'bncc'
  const years = await readYears(id)
  const year = years.ok ? currentYear(years.data.years) : null
  const classes = year ? await readClasses(id, year.id) : null
  const list = !years.ok
    ? null
    : !year
      ? []
      : classes?.ok
        ? classes.data.classes
            .filter((c) => c.status === 'ativa')
            .map((c) => ({ id: c.id, name: c.name }))
        : null
  const asked = text(params.turma)
  const classId =
    list && isUuid(asked) && list.some((c) => c.id === asked.toLowerCase())
      ? asked.toLowerCase()
      : (list?.[0]?.id ?? null)
  const period =
    readPeriod(text(params.de), text(params.ate)) ??
    defaultPeriod(new Date(), year?.startsOn ?? null)
  const read = classId
    ? await loadSchoolReport(shell.gateway.gatewayFetchReadonly, id, { classId, ...period })
    : null
  return (
    <RelatoriosView
      data={{
        classes: list,
        classId,
        ...period,
        tab,
        report: read?.ok ? read.report : null,
        error:
          read && !read.ok
            ? 'O relatório não carregou agora. Recarregue a página em instantes.'
            : null,
      }}
    />
  )
}
