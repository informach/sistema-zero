import { integrar } from './integracao'

await integrar('editavel', () => import('./editavel.integracao'))
