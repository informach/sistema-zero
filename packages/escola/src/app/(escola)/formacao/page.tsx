import { FormacaoView } from '@/components/screens/formacao-screen'
import { stageProgress } from '@/lib/teaching'
import { requireEscolaSection } from '@/server/escola'
import { readImplantation } from '@/server/school-reads'
import { readFormation, readJourney, readOwnCertificates } from '@/server/teaching-reads'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Formação' }

/**
 * P9 Formação (A3): as trilhas da formação (cursos específicos do Escola, destino `escola`), os
 * encontros da implantação (o professor lê só os encontros), a Jornada do professor no primeiro
 * posto e os certificados das trilhas, pela leitura própria de certificados do member-shell.
 */
export default async function FormacaoPage() {
  const access = await requireEscolaSection('formacao')
  if (!access) return null
  const [formation, implantation, journey, certificates] = await Promise.all([
    readFormation(),
    readImplantation(access.link.institutionId),
    readJourney(),
    readOwnCertificates(),
  ])
  const slugs = new Set(formation.ok ? formation.data.courses.map((course) => course.slug) : [])
  const stage = journey.ok ? journey.data.stage : null
  return (
    <FormacaoView
      data={{
        courses: formation.ok ? formation.data.courses : null,
        meetings: implantation.ok
          ? implantation.data.steps.filter((step) => step.kind === 'encontro')
          : null,
        journey: stage ? { stage: stage.title, ...stageProgress(stage) } : null,
        certificates: certificates.ok
          ? certificates.data.certificates.filter((certificate) => slugs.has(certificate.courseRef))
          : null,
      }}
    />
  )
}
