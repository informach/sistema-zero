import 'server-only'
import type { RegularSessionApp } from '@sistemazero/core/security'
import { sessionCookieNames } from '../lib/cookies'
import { paletteCookieName } from '../lib/palette-cookie'
import {
  createAuthClient,
  createHubClient,
  createMembersClient,
  createPaymentsClient,
  createProfilesClient,
  type MembersAudience,
} from './clients'
import { createFamilyPlanAccountReads } from './family-plan-reads'
import { createGatewayModule } from './gateway'
import { createSchoolTabletModule } from './school-tablet'
import { createSessionModule } from './session'
import { createStudyAccessClient } from './study-access'

export interface ShellConfig {
  learningProfileSelection?: true
  /**
   * Base dos cookies de sessão (`sz_member` no community, `sz_kids` no kids) —
   * compile-time por app: cookies não escopam por porta em dev e os dois apps
   * podem rodar lado a lado (localhost:3007/:3008) com jars independentes.
   */
  cookieBase: string
  /** Vitrine do members deste app (`adult` | `kids`) — só afeta as LISTAGENS. */
  audience: MembersAudience
  /** Nome do app p/ logs/erros (ex.: `@sistemazero/familia`). */
  serviceName: string
  /**
   * Jornada única (J4b): o app da sessão regular que o login pede ao Auth (`escola` no app
   * Escola). Ausente = Família. O Kids não usa (a sessão dele é do Kids pelo contexto).
   */
  app?: RegularSessionApp
  /**
   * Família (#32): vende os cursos para pais (produto do Kids) pela própria conta adulta, pela
   * oferta de venda de cada curso do catálogo dos pais. Só o Família liga.
   */
  parentCourseSales?: boolean
  /** A conexão do Estúdio com o OpenRouter neste app; ausente = os caminhos do Família (#32). */
  studioOpenRouterPaths?: { callback: string; returnTo: string }
}

/** Sessão e leituras compartilhadas; o grafo de handlers e editores entra só na composição das rotas. */
export function createShellContext(cfg: ShellConfig) {
  // process.env DIRETO (não o zod do lib/env): createShell roda em MODULE SCOPE
  // (wrapper shell.ts de cada app) — o getEnv() validaria a env inteira no
  // import e quebraria o `next build` (page data collection roda com
  // NODE_ENV=production sobre a .env de dev). Mesma técnica do lib/cookies
  // original; o zod continua validando no PRIMEIRO USO real.
  const prod = process.env.NODE_ENV === 'production'
  const cookies = sessionCookieNames(cfg.cookieBase, prod)
  const paletteCookie = paletteCookieName(cfg.cookieBase, prod)
  const session = createSessionModule(cookies, paletteCookie, cfg.audience)
  const gateway = createGatewayModule(session, {
    app: cfg.app,
    learningProfileSelection: cfg.learningProfileSelection,
  })
  const study = createStudyAccessClient(cfg.cookieBase, gateway)
  // Lote K (Sistema Zero Escola): o tablet da escola, com cookies próprios fora da sessão do app.
  // Só o Kids reexporta as rotas (`/api/escola/*`); nos outros apps elas nem existem.
  const schoolTablet = createSchoolTabletModule(cfg.cookieBase)
  const auth = createAuthClient(gateway)
  const members = createMembersClient(gateway, { audience: cfg.audience })
  const payments = createPaymentsClient(gateway)
  const profiles = createProfilesClient(gateway)
  const hub = createHubClient(gateway, { audience: cfg.audience })
  // As leituras diretas do plano da família (o plano, as ofertas do plano pelo código e a da
  // Comunidade Kids). A troca de plano pela sessão do responsável no Kids saiu (corte da área dos
  // pais, camada 3).
  const familyPlans = createFamilyPlanAccountReads({ gateway })
  return {
    config: cfg,
    cookies,
    paletteCookie,
    session,
    gateway,
    study,
    schoolTablet,
    auth,
    members,
    payments,
    profiles,
    hub,
    familyPlans,
  }
}

export type ShellContext = ReturnType<typeof createShellContext>
