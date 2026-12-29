import { integrar } from './integracao'

await integrar('unidade', () => import('./unidade.integracao'))
