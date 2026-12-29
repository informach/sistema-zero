import 'server-only'
import type { InstitutionStatus } from '@sistemazero/core/institutions'
import type { UnitData } from '@/components/screens/unidade-screens'
import type { EscolaLink } from '@/lib/escola-session'
import {
  readActivities,
  readCharges,
  readClasses,
  readContract,
  readDevices,
  readImplantation,
  readPeople,
  readStudents,
  readUnit,
  readUnitGameRooms,
} from './school-reads'

/**
 * Tudo o que a Visão da unidade (G2, G3 e G4) lê, num pedido só (as leituras correm juntas). A
 * unidade que não carrega derruba a tela (`null`); cada outra parte que falha vira `null` na sua
 * caixa. Só a gestão lê o contrato e as cobranças.
 */
export async function loadUnitData(
  link: EscolaLink,
  personName: string,
  now = new Date(),
): Promise<{ status: InstitutionStatus; data: UnitData } | null> {
  const id = link.institutionId
  const unit = await readUnit(id)
  if (!unit.ok) return null
  const school = unit.data.school
  const yearId = school.activeYear?.id
  const gestao = link.role === 'gestao'
  const [classes, students, activities, people, devices, implantation, contract, charges, rooms] =
    await Promise.all([
      readClasses(id, yearId),
      readStudents(id, undefined, undefined, undefined, 1),
      readActivities(id),
      readPeople(id),
      readDevices(id),
      readImplantation(id),
      gestao ? readContract(id) : Promise.resolve(null),
      gestao ? readCharges(id) : Promise.resolve(null),
      // Multiplayer na escola: o cartão "Salas de jogo agora" (gestão e coordenação).
      readUnitGameRooms(id),
    ])
  return {
    status: school.institution.status,
    data: {
      now: now.toISOString(),
      role: link.role,
      personName,
      schoolName: school.institution.name,
      yearLabel: school.activeYear?.label ?? null,
      seats: school.seats,
      teachers: school.teachers,
      counts: students.ok ? students.data.counts : null,
      classes: classes.ok ? classes.data.classes : null,
      activities: activities.ok ? activities.data.items : null,
      people: people.ok ? people.data.people : null,
      devices: devices.ok ? devices.data.devices : null,
      implantation: implantation.ok ? implantation.data : null,
      gameRooms: rooms.ok ? rooms.data : null,
      ...(gestao
        ? {
            contract: contract?.ok ? contract.data.contract : null,
            contractRead: Boolean(contract?.ok),
            charges: charges?.ok ? charges.data.charges : null,
          }
        : {}),
    },
  }
}
