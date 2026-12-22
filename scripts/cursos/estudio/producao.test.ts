import { integrar } from './integracao'

await integrar('producao', () => import('./producao.integracao'))
