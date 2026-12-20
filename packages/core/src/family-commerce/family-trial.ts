export type FamilyTrialAction = 'read' | 'show' | 'activate'
export type FamilyTrialState =
  | { state: 'hidden' | 'expired' }
  | { state: 'available'; invite: boolean }
  | { state: 'active'; startedAt: string; endsAt: string }
