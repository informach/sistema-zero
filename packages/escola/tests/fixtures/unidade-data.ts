import type { UnitData } from '../../src/components/screens/unidade-screens'
import * as data from './escola-data'

/** A Visão da unidade de exemplo (G2, G3 e G4), com as variações de cada prova. */
export function unitData(over: Partial<UnitData> = {}): UnitData {
  return {
    now: data.NOW,
    role: 'gestao',
    personName: 'Renata',
    schoolName: 'Escola Ipê Amarelo',
    yearLabel: '2027',
    seats: { contracted: 88, used: 86, reserved: 2, free: 0 },
    teachers: { active: 3, invited: 1, max: 4 },
    counts: { solicitada: 2, ativa: 86, arquivada: 1 },
    classes: data.classes,
    activities: data.activities,
    people: data.people,
    devices: data.devices,
    charges: data.charges,
    contract: data.contract,
    contractRead: true,
    implantation: data.implantation,
    ...over,
  }
}
