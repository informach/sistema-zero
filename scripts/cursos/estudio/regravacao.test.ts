import { integrar } from './integracao'

await integrar('regravacao', () => import('./regravacao.integracao'))
