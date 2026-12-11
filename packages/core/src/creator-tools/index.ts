/**
 * Ferramentas de criação: o vocabulário das capacidades (`capabilities.ts`) e as ferramentas de quem
 * aprende pela faixa etária (`learner-tools.ts`). Oferta, presets e preferências de apresentação
 * recebem essa autorização pronta; não mudam a política de direitos.
 */
export * from './capabilities'
export {
  AGE_GATED_CAPABILITIES,
  ageBlockedCapabilities,
  bandTools,
  CREATIVE_TOOL_CAPABILITIES,
  type CreativeTool,
  type CreativeToolState,
  capabilityOpensAt,
  creativeToolState,
  type LearnerToolsView,
  LearnerToolsViewSchema,
  learnerToolsView,
  pintaEdition,
  type UpcomingBandTools,
} from './learner-tools'
export * from './pedagogical-presentation'
export * from './presentation'
export * from './presentation-presets'
export * from './tool-policy'
