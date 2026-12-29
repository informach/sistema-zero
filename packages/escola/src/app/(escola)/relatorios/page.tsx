import { RelatoriosView, SOCIO_FILTER } from '@/components/screens/relatorios-screen'
import { defaultPeriod, reportPeriods } from '@/lib/school-report'
import { readBandCatalog } from '@/server/band-catalog'
import { requireEscolaSection } from '@/server/escola'
import { loadSchoolReport, readPeriod } from '@/server/report'
import { currentYear, readClasses, readClassGameRoomsLog, readYears } from '@/server/school-reads'
import { shell } from '@/server/shell-context'
import { isUuid } from '@/server/space-bff'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Relatórios' }

type Search = Record<'turma' | 'de' | 'ate' | 'componente', string | string[] | undefined>

/**
 * G12 Relatórios (gestão e coordenação): a turma, o período e o filtro das habilidades
 * (`?componente=`, um componente da BNCC ou `socioemocionais`) no endereço.
 */
export default async function RelatoriosPage({ searchParams }: { searchParams: Promise<Search> }) {
  const access = await requireEscolaSection('relatorios')
  if (!access) return null
  const id = access.link.institutionId
  const params = await searchParams
  const text = (v: string | string[] | undefined) => (typeof v === 'string' ? v : null)
  const asked = text(params.componente)
  const filter = asked && (asked === SOCIO_FILTER || /^[\p{L} ]{1,40}$/u.test(asked)) ? asked : null
  const [years, bandCatalog] = await Promise.all([readYears(id), readBandCatalog()])
  const year = years.ok ? currentYear(years.data.years) : null
  const classes = year ? await readClasses(id, year.id) : null
  const list = !years.ok
    ? null
    : !year
      ? []
      : classes?.ok
        ? classes.data.classes
            .filter((c) => c.status === 'ativa')
            .map((c) => ({ id: c.id, name: c.name, ageBand: c.ageBand }))
        : null
  const turma = text(params.turma)
  const classId =
    list && isUuid(turma) && list.some((c) => c.id === turma.toLowerCase())
      ? turma.toLowerCase()
      : (list?.[0]?.id ?? null)
  const period =
    readPeriod(text(params.de), text(params.ate)) ??
    defaultPeriod(new Date(), year?.startsOn ?? null)
  const [read, rooms] = classId
    ? await Promise.all([
        loadSchoolReport(shell.gateway.gatewayFetchReadonly, id, { classId, ...period }),
        // Multiplayer na escola: o registro completo das salas de jogo da turma no período.
        readClassGameRoomsLog(id, classId, period.from, period.to),
      ])
    : [null, null]
  return (
    <RelatoriosView
      data={{
        classes: list,
        classId,
        ...period,
        filter,
        bandCatalog,
        periods: year ? reportPeriods(new Date(), year.startsOn) : null,
        report: read?.ok ? read.report : null,
        ...(rooms ? { gameRoomsLog: rooms.ok ? rooms.data : null } : {}),
        error:
          read && !read.ok
            ? 'O relatório não carregou agora. Recarregue a página em instantes.'
            : null,
      }}
    />
  )
}
