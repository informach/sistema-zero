import type {
  FamilyShowcaseRosterV2,
  FamilyShowcaseRosterV2Request,
} from '@sistemazero/core/family-membership'
export interface FamilyShowcaseRosterV2Source {
  read(
    request: FamilyShowcaseRosterV2Request,
    window: { assertCurrent(): number },
  ): Promise<FamilyShowcaseRosterV2>
}
