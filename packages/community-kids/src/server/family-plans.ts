// Shim: a leitura dos planos da conta (Conta e Planos, lote 15) vive no @sistemazero/member-shell
// (`server/family-plans.ts`), parametrizada pelos cookies deste app via `shell.ts`.
import { shell } from './shell'

export const { readFamilyPlanOptions } = shell.familyPlans
