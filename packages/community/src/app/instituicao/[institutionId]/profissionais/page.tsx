import { AREA_TEXTS, institutionPhrase } from '@sistemazero/core/institutions'
import { notFound } from 'next/navigation'
import { AreaReadProblem, problemOf } from '@/components/institution/area-read-problem'
import { AreaBody, AreaHead } from '@/components/institution/area-ui'
import { CoordinationProfessionals } from '@/components/institution/coordination-professionals'
import { areaPageSpace } from '@/server/institution-area'
import { shell } from '@/server/shell'

export const dynamic = 'force-dynamic'

/** Profissionais da coordenação e da visita (lote 19, seção 3.4.3); o profissional recebe 404. */
export default async function InstitutionProfessionalsPage({
  params,
}: {
  params: Promise<{ institutionId: string }>
}) {
  const space = await areaPageSpace(params)
  if (!space) return null
  if (space.role === 'profissional') notFound()
  const read = await shell.institutionSpace.readProfessionals(space.id)
  return (
    <>
      <AreaHead
        title={AREA_TEXTS.professionalsTitle}
        lead={`Quem atende as crianças ${institutionPhrase(space.name, 'de')}. Cada profissional vê só as crianças que atende.`}
      />
      {read.kind === 'ok' ? (
        <AreaBody>
          <CoordinationProfessionals
            institution={{ id: space.id, name: space.name }}
            rows={read.value.professionals}
            canInvite={space.role === 'coordenacao' && read.value.canInvite}
            visit={space.role === null}
            nowIso={new Date().toISOString()}
          />
        </AreaBody>
      ) : (
        <AreaReadProblem problem={problemOf(read)} />
      )}
    </>
  )
}
