/**
 * Os nomes e o desenho do mundo da aventura do Jogo 2D Avançado na partida (MP-35), sem o índice
 * do Core: o compilador (`game2dAdvancedCampaign.ts`) escreve as regras com eles, e a ponte da tela
 * (`game2dAdvancedRuntimeBridge.ts`), que vai ao editor, acha a fase e a posição com eles.
 */
/** Prefixo reservado às definições, ações, campos e fases que a aventura cria. */
export const CAMPAIGN_RULE_PREFIX = 'aventura-'
export const CAMPAIGN_HERO_DEFINITION = 'aventura-heroi'
export const CAMPAIGN_MOVE_ACTION = 'aventura-andar'
export const CAMPAIGN_COIN_DEFINITION = 'aventura-moeda'
export const CAMPAIGN_GEM_DEFINITION = 'aventura-gema'
export const CAMPAIGN_PLATFORM_DEFINITION = 'aventura-plataforma'
export const CAMPAIGN_COINS_GLOBAL = 'aventura-moedas'
export const CAMPAIGN_GEMS_GLOBAL = 'aventura-gemas'
/** O herói volta aqui (o começo da fase ou o último ponto de retorno que ele tocou). */
export const CAMPAIGN_RETURN_X = 'retorno-x'
export const CAMPAIGN_RETURN_Y = 'retorno-y'
export const CAMPAIGN_TAKEN_FIELD = 'pego'

/** A fase das regras de cada fase da aventura (a posição na ordem em que a criança definiu). */
export const campaignPhaseId = (index: number) => `${CAMPAIGN_RULE_PREFIX}fase-${index + 1}`

/**
 * A distância, em tiles, entre o começo de duas fases no mundo do kernel: a fase mais larga (512)
 * mais o vão da queda mais longa (a fase mais alta, 512) cabem dentro dela, e a tela acha a fase
 * pelo número, sem nenhum dado a mais (`campaignStageOffset`).
 */
export const CAMPAIGN_STAGE_STRIDE = 600
export const campaignStageOffset = (index: number) => index * CAMPAIGN_STAGE_STRIDE
/** A posição da fase na aventura a partir do id da fase das regras; -1 se não for da aventura. */
export function campaignStageIndex(phaseId: string): number {
  const match = /^aventura-fase-([1-9][0-9]?)$/.exec(phaseId)
  return match ? Number(match[1]) - 1 : -1
}

/** A margem à esquerda de uma fase que ainda é dela (quem sai pela esquerda e cai). */
const LEFT_MARGIN = 50

/**
 * A fase de uma posição do kernel (o começo da fase menos a margem, até o começo da seguinte):
 * a fase mais larga e o vão dela (no máximo 547 tiles) cabem antes da margem da seguinte.
 */
export function campaignStageOfX(x: number): number {
  return Math.floor((x + LEFT_MARGIN) / CAMPAIGN_STAGE_STRIDE)
}

/** As definições que a aventura cria e a tela não desenha: o chão e os espinhos são do cenário. */
export function isCampaignScenery(definitionId: string): boolean {
  return definitionId.startsWith('map-') || definitionId.startsWith('aventura-espinho-')
}

/** Aparência das definições da aventura na tela da partida (as cores da campanha). */
export const CAMPAIGN_APPEARANCE: Readonly<
  Record<string, { readonly color: string; readonly hiddenWhen?: string }>
> = Object.freeze({
  [CAMPAIGN_COIN_DEFINITION]: { color: '#ffd84a', hiddenWhen: `field.${CAMPAIGN_TAKEN_FIELD}` },
  [CAMPAIGN_GEM_DEFINITION]: { color: '#66f5ff', hiddenWhen: `field.${CAMPAIGN_TAKEN_FIELD}` },
  [CAMPAIGN_PLATFORM_DEFINITION]: { color: '#c7925b' },
  'aventura-retorno': { color: '#55e37b' },
  'aventura-saida': { color: '#63f5ad' },
  'aventura-saida-secreta': { color: '#b96cff' },
})
