import type {
  FamilyShowcaseRosterV2,
  FamilyShowcaseRosterV2Request,
} from '@sistemazero/core/family-membership'
export interface FamilyShowcaseRosterV2Repository {
  read(request: FamilyShowcaseRosterV2Request): Promise<FamilyShowcaseRosterV2>
}
