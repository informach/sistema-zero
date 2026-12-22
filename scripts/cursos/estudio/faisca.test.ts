import { integrar } from './integracao'

await integrar('Faísca', () => import('./faisca.integracao'))
