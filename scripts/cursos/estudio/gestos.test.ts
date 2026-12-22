import { integrar } from './integracao'

await integrar('gestos', () => import('./gestos.integracao'))
