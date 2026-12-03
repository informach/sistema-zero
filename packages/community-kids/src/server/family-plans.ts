// Shim: as leituras da Conta e da tela Planos (lote 15) vivem no @sistemazero/member-shell
// (`server/family-plans.ts`, os planos da conta pelo funil; `server/family-plan-reads.ts`, as
// ofertas do catálogo), parametrizadas pelos cookies deste app via `shell.ts`.
import { shell } from './shell'

export const { readFamilyPlanOptions, readCodePlanOffers, readCommunityOffer } = shell.familyPlans
