import type {
  CurrentAccountFamilyMembership,
  FamilyAdultLicenseCoverage,
  FamilyAdultLicenseSelection,
} from '../access-rights/family-adult-license'

export interface FamilyAdultLicenseReader {
  read(
    selection: FamilyAdultLicenseSelection,
    membership: CurrentAccountFamilyMembership,
    at: () => number,
  ): Promise<FamilyAdultLicenseCoverage>
}
