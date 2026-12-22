import { integrar } from './integracao'

await integrar('modelos', () => import('./modelos.integracao'))
