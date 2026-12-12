import type {
  CurrentAccountFamilyMembership,
  FamilyAdultLicenseCoverage,
  FamilyAdultLicenseSelection,
  FamilyAdultLicenseSnapshot,
} from '../access-rights/family-adult-license'

export interface FamilyAdultLicenseReader {
  capture(
    membership: CurrentAccountFamilyMembership,
    at: () => number,
  ): Promise<FamilyAdultLicenseSnapshot>
  read(
    selection: FamilyAdultLicenseSelection,
    membership: CurrentAccountFamilyMembership,
    at: () => number,
  ): Promise<FamilyAdultLicenseCoverage>
}
