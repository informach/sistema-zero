import {
  AREA_TEXTS,
  type InstitutionAttendedChildView,
  type InstitutionSpaceSummaryView,
} from '@sistemazero/core/institutions'
import { notFound } from 'next/navigation'
import { shell } from '@/server/shell'
import { planNoticeText } from './area-format'
import { AreaBody, AreaHead, AreaNotice } from './area-ui'
import { AttendedChildren, ChildFile } from './attended-children'

/**
 * A E4 do profissional (lote 19, seção 3.5.2), lida no servidor: a lista e a ficha da criança
 * escolhida. A ficha de criança que a pessoa não atende (ou que saiu) é 404 (`CHILD_NOT_FOUND`),
 * sem revelar nada; com `notFoundWhenMissing`, a página inteira vira 404 (o endereço digitado).
 */
export async function ProfessionalChildrenView({
  space,
  attended,
  selectedId,
  notice,
  notFoundWhenMissing = false,
}: {
  space: InstitutionSpaceSummaryView
  attended: readonly InstitutionAttendedChildView[]
  selectedId: string | null
  /** O `?recado=` que o E3 deixa ao voltar à ficha. */
  notice?: string
  notFoundWhenMissing?: boolean
}) {
  const now = new Date()
  const read = selectedId ? await shell.institutionSpace.readChildFile(space.id, selectedId) : null
  if (read?.kind === 'not-found' && notFoundWhenMissing) notFound()
  const file =
    read === null ? null : read.kind === 'ok' ? (
      <ChildFile view={read.value} now={now} />
    ) : (
      <AreaNotice tone="error">
        {read.kind === 'forbidden' ? read.message : AREA_TEXTS.readFailed}
      </AreaNotice>
    )
  const childName =
    read?.kind === 'ok'
      ? read.value.child.name
      : (attended.find((child) => child.profileId === selectedId)?.name ?? '')
  return (
    <>
      <AreaHead title={AREA_TEXTS.attendedTitle} />
      <AreaBody>
        <AttendedChildren
          institutionId={space.id}
          attended={attended}
          selectedId={selectedId}
          file={file}
          notice={planNoticeText(notice, childName)}
          now={now}
        />
      </AreaBody>
    </>
  )
}
