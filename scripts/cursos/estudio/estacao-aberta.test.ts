import { integrar } from './integracao'

await integrar('estação aberta', () => import('./estacao-aberta.integracao'))
